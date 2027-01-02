// <dp-spring-curve-reanimator> — 逆向弹簧手感台
// 零依赖原生 Web Component：直接在曲线画布上拖动「峰值过冲点」与「落定收敛时长手柄」
// 或选择五种目标体感，实时闭式反推 (stiffness, damping, mass)，同步驱动弹窗/滑块/卡片三件预览
// 并一键导出原生 CSS linear(...) 采样曲线与零依赖 JS 弹簧代码。

const PRESETS = {
  crisp: {
    id: "crisp",
    label: "清脆无过冲",
    note: "临界阻尼 · 干脆收住",
    overshoot: 0,
    duration: 340,
    mass: 1.0,
  },
  drawer: {
    id: "drawer",
    label: "iOS 抽屉",
    note: "微呼吸 · 面板与抽屉",
    overshoot: 0.04,
    duration: 480,
    mass: 1.0,
  },
  badge: {
    id: "badge",
    label: "轻弹徽章",
    note: "轻盈弹性 · 弹窗与徽章",
    overshoot: 0.14,
    duration: 560,
    mass: 1.0,
  },
  heavy: {
    id: "heavy",
    label: "厚重阻尼",
    note: "沉稳惯性 · 大卡片与弹层",
    overshoot: 0.02,
    duration: 760,
    mass: 1.8,
  },
  rubber: {
    id: "rubber",
    label: "橡胶回弹",
    note: "高弹性 · 趣味回弹反馈",
    overshoot: 0.28,
    duration: 820,
    mass: 1.0,
  },
};

const PRESET_ORDER = ["crisp", "drawer", "badge", "heavy", "rubber"];

// 固定时间轴上限 1600ms，保证拖动收敛手柄时参照系稳定不漂移
const MAX_TIME_MS = 1600;
const MIN_DUR_MS = 180;
const MAX_DUR_MS = 1600;
const MAX_OVERSHOOT = 0.42;
const MIN_MASS = 0.5;
const MAX_MASS = 3.0;
const SETTLE_EPS = 0.008;

// SVG 坐标系参数
const VB_W = 440;
const VB_H = 236;
const PAD_L = 40;
const PAD_R = 22;
const PAD_T = 22;
const PAD_B = 30;
const PLOT_W = VB_W - PAD_L - PAD_R;
const PLOT_H = VB_H - PAD_T - PAD_B;
const Y_MIN = -0.08;
const Y_MAX = 1.48;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function roundTo(v, digits = 2) {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

/**
 * 计算全阻尼区间单调光滑的无量纲收敛时间 τs(ζ)，使包络衰减到 SETTLE_EPS。
 * 在 ζ = 1 时精确等于 (1 + τ) * exp(-τ)；欠阻尼时逼近 exp(-ζτ) / sqrt(1 - ζ²)。
 */
function solveTauSettle(zeta) {
  let lo = 1.5;
  let hi = 90.0;
  const oneMinusZ2 = Math.max(0, 1 - zeta * zeta);
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    const denom = Math.sqrt(oneMinusZ2 + 1 / ((1 + zeta * mid) ** 2));
    const env = Math.exp(-zeta * mid) / denom;
    if (env > SETTLE_EPS) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

/**
 * 逆向解算核心：由目标手感 (overshoot O, durationMs Ts, mass m) 反解物理参数。
 */
function solveInverseSpring(overshoot, durationMs, mass) {
  const O = clamp(Number(overshoot) || 0, 0, MAX_OVERSHOOT);
  const Ts = clamp(Number(durationMs) || 560, MIN_DUR_MS, MAX_DUR_MS) / 1000;
  const m = clamp(Number(mass) || 1.0, MIN_MASS, MAX_MASS);

  let zeta = 1.0;
  if (O > 0.0008) {
    const L = -Math.log(O);
    zeta = L / Math.sqrt(Math.PI * Math.PI + L * L);
  }
  const tauS = solveTauSettle(zeta);
  const wn = tauS / Ts;
  const stiffness = m * wn * wn;
  const damping = 2 * zeta * Math.sqrt(stiffness * m);

  let peakTime = Ts * 0.42;
  let hasPeak = false;
  if (zeta < 0.995) {
    const wd = wn * Math.sqrt(1 - zeta * zeta);
    peakTime = Math.PI / wd;
    hasPeak = O >= 0.005;
  }

  return {
    overshoot: O,
    durationMs: Math.round(Ts * 1000),
    durationSec: Ts,
    mass: roundTo(m, 2),
    zeta,
    wn,
    tauS,
    stiffness,
    damping,
    peakTime,
    hasPeak,
  };
}

/**
 * 解析计算弹簧单位阶跃响应 x(t)，零数值漂移。
 */
function evaluateSpring(sol, tSec) {
  if (tSec <= 0) return 0;
  const { zeta, wn } = sol;
  if (zeta < 0.9995) {
    const beta = Math.sqrt(1 - zeta * zeta);
    const wd = wn * beta;
    const decay = Math.exp(-zeta * wn * tSec);
    return 1 - decay * (Math.cos(wd * tSec) + (zeta / beta) * Math.sin(wd * tSec));
  }
  if (zeta <= 1.0005) {
    const wt = wn * tSec;
    return 1 - (1 + wt) * Math.exp(-wt);
  }
  const s = Math.sqrt(zeta * zeta - 1);
  const r1 = -wn * (zeta - s);
  const r2 = -wn * (zeta + s);
  return 1 - (r2 * Math.exp(r1 * tSec) - r1 * Math.exp(r2 * tSec)) / (r2 - r1);
}

/**
 * 计算「峰值过冲点」在画布时间轴上的平稳 X 位置（秒），避免超低过冲时与收敛手柄重叠。
 */
function computePeakHandleTime(sol) {
  const { overshoot, durationSec, peakTime } = sol;
  if (overshoot < 0.002) {
    return durationSec * 0.42;
  }
  if (overshoot < 0.02) {
    const k = (overshoot - 0.002) / (0.02 - 0.002);
    const clampedPeak = Math.min(peakTime, durationSec * 0.78);
    return durationSec * 0.42 * (1 - k) + clampedPeak * k;
  }
  return clamp(peakTime, 0.05, durationSec * 0.84);
}

/**
 * Ramer-Douglas-Peucker 折线简化：将高密度弹簧曲线压缩为紧凑、精确的 CSS linear(...) 采样点。
 */
function rdpSimplify(points, eps) {
  if (points.length <= 2) return points;
  const first = points[0];
  const last = points[points.length - 1];
  const dx = last.u - first.u;
  const dy = last.v - first.v;
  const lenSq = dx * dx + dy * dy;

  let maxDist = -1;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    let dist;
    if (lenSq === 0) {
      dist = Math.hypot(p.u - first.u, p.v - first.v);
    } else {
      const proj = ((p.u - first.u) * dx + (p.v - first.v) * dy) / lenSq;
      const cx = first.u + proj * dx;
      const cy = first.v + proj * dy;
      dist = Math.hypot(p.u - cx, p.v - cy);
    }
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }
  if (maxDist > eps) {
    const left = rdpSimplify(points.slice(0, index + 1), eps);
    const right = rdpSimplify(points.slice(index), eps);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

function buildLinearSamples(sol) {
  const N = 160;
  const dense = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const t = u * sol.durationSec;
    const v = i === 0 ? 0 : i === N ? 1 : evaluateSpring(sol, t);
    dense.push({ u, v });
  }
  let stops = rdpSimplify(dense, 0.0028);
  if (stops.length > 34) {
    stops = rdpSimplify(dense, 0.0052);
  }
  return stops;
}

function formatCssLinear(sol, stops) {
  const parts = stops.map((pt, idx) => {
    if (idx === 0) return "0";
    if (idx === stops.length - 1) return "1";
    const val = roundTo(pt.v, 3);
    const pct = roundTo(pt.u * 100, 1);
    return `${val} ${pct}%`;
  });
  return `transition: transform ${sol.durationMs}ms linear(\n  ${parts.join(", ")}\n);`;
}

function formatJsSpring(sol) {
  const k = Math.round(sol.stiffness);
  const c = roundTo(sol.damping, 1);
  const m = roundTo(sol.mass, 2);
  const osPct = Math.round(sol.overshoot * 100);
  return [
    `// 过冲 ${osPct}% · 收敛 ${sol.durationMs}ms · ζ = ${roundTo(sol.zeta, 2)}`,
    `export const spring = { stiffness: ${k}, damping: ${c}, mass: ${m} };`,
    ``,
    `export function stepSpring(state, target, dt) {`,
    `  const force = -spring.stiffness * (state.x - target) - spring.damping * state.v;`,
    `  state.v += (force / spring.mass) * dt;`,
    `  state.x += state.v * dt;`,
    `  return state.x;`,
    `}`,
  ].join("\n");
}

function timeToX(tMs) {
  return PAD_L + (clamp(tMs, 0, MAX_TIME_MS) / MAX_TIME_MS) * PLOT_W;
}

function xToTimeMs(x) {
  return clamp(((x - PAD_L) / PLOT_W) * MAX_TIME_MS, 0, MAX_TIME_MS);
}

function valToY(val) {
  const norm = (val - Y_MIN) / (Y_MAX - Y_MIN);
  return PAD_T + (1 - norm) * PLOT_H;
}

function yToVal(y) {
  const norm = 1 - (y - PAD_T) / PLOT_H;
  return Y_MIN + norm * (Y_MAX - Y_MIN);
}

const CSS = `
  :host {
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f4f4f6);
    --_ink: var(--dp-ink, #18181b);
    --_muted: var(--dp-muted, #63636e);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
    --_radius: var(--dp-radius, 14px);
    --_font: var(--dp-font, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", sans-serif);
    --_mono: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;

    display: block;
    width: 100%;
    max-width: 920px;
    min-width: 0;
    box-sizing: border-box;
    font-family: var(--_font);
    color: var(--_ink);
    -webkit-font-smoothing: antialiased;
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #161619);
    --_surface-subtle: var(--dp-surface-subtle, #202025);
    --_ink: var(--dp-ink, #f4f4f5);
    --_muted: var(--dp-muted, #a1a1aa);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    width: 100%;
    min-width: 0;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  }

  /* 顶栏与预设 */
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .title-group {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .title {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.01em;
    color: var(--_ink);
  }

  .regime-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    color: var(--_muted);
  }

  .regime-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--_accent);
    flex-shrink: 0;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    font-weight: 550;
    line-height: 1;
    padding: 7px 11px;
    border-radius: calc(var(--_radius) * 0.58);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
  }

  .btn:active {
    transform: scale(0.97);
  }

  .btn:focus-visible,
  .preset-btn:focus-visible,
  .tab-btn:focus-visible,
  .mass-btn:focus-visible,
  .preview-card:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .btn.primary {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  .btn.active-toggle {
    background: color-mix(in srgb, var(--_accent) 12%, var(--_surface));
    border-color: color-mix(in srgb, var(--_accent) 42%, var(--_line));
    color: var(--_accent);
  }

  .presets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .preset-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_muted);
    font-family: inherit;
    font-size: 12px;
    font-weight: 550;
    padding: 6px 11px;
    border-radius: 999px;
    cursor: pointer;
    transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
  }

  .preset-btn:active {
    transform: scale(0.97);
  }

  .preset-btn[aria-pressed="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  /* 主工作区：左曲线反解 + 右三件实物预览 */
  .workspace {
    display: grid;
    grid-template-columns: minmax(0, 1.28fr) minmax(0, 1fr);
    gap: 14px;
    align-items: stretch;
  }

  .panel {
    min-width: 0;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.82);
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }

  .panel-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--_ink);
  }

  .panel-hint {
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
  }

  /* 曲线画布 */
  .canvas-wrap {
    position: relative;
    width: 100%;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.62);
    padding: 4px;
  }

  .curve-svg {
    display: block;
    width: 100%;
    height: auto;
    user-select: none;
    touch-action: none;
    overflow: visible;
  }

  .grid-line {
    stroke: var(--_line);
    stroke-width: 1;
  }

  .target-line {
    stroke: var(--_muted);
    stroke-width: 1;
    stroke-dasharray: 4 4;
    opacity: 0.55;
  }

  .axis-text {
    fill: var(--_muted);
    font-size: 10px;
    font-family: var(--_mono);
    font-variant-numeric: tabular-nums;
  }

  .overshoot-area {
    fill: color-mix(in srgb, var(--_accent) 16%, transparent);
  }

  .curve-path {
    fill: none;
    stroke: var(--_accent);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sample-dot {
    fill: var(--_surface);
    stroke: var(--_accent);
    stroke-width: 1.3;
    opacity: 0.65;
  }

  .settle-guide {
    stroke: var(--_ink);
    stroke-width: 1.1;
    stroke-dasharray: 3 3;
    opacity: 0.45;
  }

  .peak-guide {
    stroke: var(--_accent);
    stroke-width: 1;
    stroke-dasharray: 2 3;
    opacity: 0.5;
  }

  .playhead-halo {
    fill: color-mix(in srgb, var(--_accent) 26%, transparent);
  }

  .playhead-dot {
    fill: var(--_accent);
    stroke: var(--_surface);
    stroke-width: 1.8;
  }

  .handle {
    cursor: grab;
    outline: none;
  }

  .handle.dragging {
    cursor: grabbing;
  }

  .handle-hit {
    fill: transparent;
  }

  .handle-ring {
    fill: color-mix(in srgb, var(--_accent) 18%, transparent);
    transition: opacity 140ms ease-out;
    opacity: 0.7;
  }

  .handle-core {
    fill: var(--_accent);
    stroke: var(--_surface);
    stroke-width: 2.2;
  }

  .handle-settle-core {
    fill: var(--_ink);
    stroke: var(--_surface);
    stroke-width: 2.2;
  }

  .handle:focus-visible .handle-ring {
    opacity: 1;
    stroke: var(--_accent);
    stroke-width: 2;
  }

  .callout-bg {
    fill: var(--_surface);
    stroke: var(--_line);
    stroke-width: 1;
  }

  .callout-text {
    fill: var(--_ink);
    font-size: 10px;
    font-weight: 600;
    font-family: var(--_mono);
    font-variant-numeric: tabular-nums;
  }

  .callout-accent {
    fill: var(--_accent);
  }

  /* 反解物理参数读数条 */
  .metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .metric-card {
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.56);
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .metric-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }

  .metric-k {
    font-size: 11px;
    color: var(--_muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .metric-v {
    font-size: 17px;
    font-weight: 680;
    font-family: var(--_mono);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    color: var(--_ink);
    line-height: 1.25;
  }

  .metric-sub {
    font-size: 10px;
    color: var(--_muted);
    font-family: var(--_mono);
  }

  .metric-val-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }

  .mass-stepper {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }

  .mass-btn {
    appearance: none;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 1px solid var(--_line);
    border-radius: 5px;
    background: var(--_surface-subtle);
    color: var(--_ink);
    font-size: 12px;
    line-height: 1;
    display: inline-grid;
    place-items: center;
    cursor: pointer;
    transition: background-color 120ms ease-out, border-color 120ms ease-out;
  }

  .drag-tip {
    margin: 0;
    font-size: 11px;
    color: var(--_muted);
    line-height: 1.45;
  }

  /* 右侧三件实物预览 */
  .preview-stack {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .preview-card {
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.62);
    padding: 10px 11px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    cursor: pointer;
    text-align: left;
    font-family: inherit;
    color: inherit;
    width: 100%;
    transition: border-color 140ms ease-out, background-color 140ms ease-out;
  }

  .preview-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .preview-name {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--_ink);
  }

  .preview-cue {
    font-size: 10.5px;
    color: var(--_muted);
  }

  /* 1. 弹窗预览 */
  .modal-well {
    height: 76px;
    border-radius: calc(var(--_radius) * 0.48);
    background: var(--_surface-subtle);
    border: 1px dashed var(--_line);
    display: grid;
    place-items: center;
    overflow: hidden;
    padding: 8px;
  }

  .mini-modal {
    width: 100%;
    max-width: 196px;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.54);
    padding: 8px 10px;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
    transform-origin: 50% 65%;
    will-change: transform, opacity;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mini-modal-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .mini-modal-title {
    font-size: 11px;
    font-weight: 620;
    color: var(--_ink);
  }

  .mini-modal-pill {
    font-size: 9.5px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--_accent) 14%, transparent);
    color: var(--_accent);
  }

  .mini-modal-bars {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .mini-skeleton {
    height: 5px;
    border-radius: 99px;
    background: var(--_line);
    flex: 1;
  }

  .mini-modal-cta {
    width: 34px;
    height: 14px;
    border-radius: 4px;
    background: var(--_accent);
    flex-shrink: 0;
  }

  /* 2. 滑块切档预览 */
  .slider-well {
    height: 46px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .slider-track {
    position: relative;
    width: 100%;
    height: 36px;
    padding: 4px;
    border-radius: 999px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    overflow: hidden;
  }

  .slider-thumb {
    position: absolute;
    top: 4px;
    left: 4px;
    width: calc(50% - 4px);
    height: 26px;
    border-radius: 999px;
    background: var(--_accent);
    box-shadow: 0 2px 6px color-mix(in srgb, var(--_accent) 30%, transparent);
    will-change: transform;
  }

  .slider-opt {
    position: relative;
    z-index: 1;
    text-align: center;
    font-size: 11px;
    font-weight: 600;
    color: var(--_muted);
    transition: color 140ms ease-out;
  }

  .slider-opt.on {
    color: #ffffff;
  }

  /* 3. 卡片浮起预览 */
  .card-well {
    height: 62px;
    border-radius: calc(var(--_radius) * 0.48);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    display: flex;
    align-items: center;
    padding: 0 10px;
    overflow: hidden;
  }

  .mini-card {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 10px;
    border-radius: calc(var(--_radius) * 0.5);
    background: var(--_surface);
    border: 1px solid var(--_line);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
    will-change: transform;
    width: 64%;
    min-width: 138px;
  }

  .mini-card-icon {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    background: color-mix(in srgb, var(--_accent) 16%, transparent);
    color: var(--_accent);
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 700;
    flex-shrink: 0;
  }

  .mini-card-meta {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .mini-card-title {
    font-size: 11px;
    font-weight: 620;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mini-card-sub {
    font-size: 10px;
    color: var(--_muted);
    font-family: var(--_mono);
    font-variant-numeric: tabular-nums;
  }

  /* 底部代码导出栏 */
  .export-box {
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.82);
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .export-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .tabs {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px;
    border-radius: calc(var(--_radius) * 0.54);
    background: var(--_surface);
    border: 1px solid var(--_line);
  }

  .tab-btn {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--_muted);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: calc(var(--_radius) * 0.42);
    cursor: pointer;
    transition: background-color 140ms ease-out, color 140ms ease-out;
  }

  .tab-btn[aria-selected="true"] {
    background: var(--_accent);
    color: #ffffff;
  }

  .export-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .stop-meta {
    font-size: 11px;
    color: var(--_muted);
    font-family: var(--_mono);
    font-variant-numeric: tabular-nums;
  }

  .code-pre {
    margin: 0;
    padding: 10px 12px;
    border-radius: calc(var(--_radius) * 0.54);
    background: var(--_surface);
    border: 1px solid var(--_line);
    font-family: var(--_mono);
    font-size: 11.5px;
    line-height: 1.55;
    color: var(--_ink);
    white-space: pre-wrap;
    word-break: break-word;
    overflow-x: auto;
    max-width: 100%;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  @media (hover: hover) and (pointer: fine) {
    .btn:hover {
      background: var(--_surface-subtle);
      border-color: color-mix(in srgb, var(--_ink) 24%, var(--_line));
    }
    .btn.primary:hover {
      background: color-mix(in srgb, var(--_accent) 88%, #000000);
      border-color: color-mix(in srgb, var(--_accent) 88%, #000000);
    }
    .preset-btn:hover {
      color: var(--_ink);
      border-color: color-mix(in srgb, var(--_ink) 24%, var(--_line));
    }
    .preset-btn[aria-pressed="true"]:hover {
      color: #ffffff;
      border-color: var(--_accent);
    }
    .mass-btn:hover {
      background: var(--_surface);
      border-color: var(--_accent);
    }
    .preview-card:hover {
      border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line));
    }
    .tab-btn:hover {
      color: var(--_ink);
    }
    .tab-btn[aria-selected="true"]:hover {
      color: #ffffff;
    }
    .handle:hover .handle-ring {
      opacity: 1;
    }
  }

  @media (max-width: 680px) {
    .shell {
      padding: 12px;
      gap: 12px;
    }
    .workspace {
      grid-template-columns: minmax(0, 1fr);
    }
    .metric-v {
      font-size: 15px;
    }
    .metric-card {
      padding: 7px 8px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .btn,
    .preset-btn,
    .mass-btn,
    .preview-card,
    .tab-btn,
    .slider-opt,
    .handle-ring {
      transition: none;
    }
  }

  :host([reduced-motion]) .btn,
  :host([reduced-motion]) .preset-btn,
  :host([reduced-motion]) .mass-btn,
  :host([reduced-motion]) .preview-card,
  :host([reduced-motion]) .tab-btn,
  :host([reduced-motion]) .slider-opt,
  :host([reduced-motion]) .handle-ring {
    transition: none;
  }
`;

class DpSpringCurveReanimator extends HTMLElement {
  static get observedAttributes() {
    return ["preset", "overshoot", "duration", "mass", "code-format", "speed", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._copyTimer = 0;
    this._drag = null;

    this._preset = "badge";
    this._overshoot = PRESETS.badge.overshoot;
    this._durationMs = PRESETS.badge.duration;
    this._mass = PRESETS.badge.mass;
    this._codeFormat = "css";
    this._speed = 1;

    // 预览交互状态
    this._sliderOn = true;
    this._cardExpanded = true;
    this._animStart = 0;
    this._animActive = false;
    this._sliderFrom = 0;
    this._sliderTo = 1;
    this._cardFrom = 0;
    this._cardTo = 1;
    this._modalActive = true;

    this._solution = solveInverseSpring(this._overshoot, this._durationMs, this._mass);
    this._stops = buildLinearSamples(this._solution);
    this._el = {};
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._bindEvents();
    this._syncFromAttributes();
    this._renderAll(false);
    this.replay();
  }

  disconnectedCallback() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    this._animActive = false;
    this._drag = null;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "preset" && newVal && Object.hasOwn(PRESETS, newVal)) {
      this.setPreset(newVal);
    } else if (name === "overshoot" && newVal !== null) {
      const pct = Number(newVal);
      if (Number.isFinite(pct)) {
        this._overshoot = clamp(pct > 1 ? pct / 100 : pct, 0, MAX_OVERSHOOT);
        this._preset = "custom";
        this._renderAll(true);
      }
    } else if (name === "duration" && newVal !== null) {
      const ms = Number(newVal);
      if (Number.isFinite(ms)) {
        this._durationMs = Math.round(clamp(ms, MIN_DUR_MS, MAX_DUR_MS));
        this._preset = "custom";
        this._renderAll(true);
      }
    } else if (name === "mass" && newVal !== null) {
      const m = Number(newVal);
      if (Number.isFinite(m)) {
        this._mass = roundTo(clamp(m, MIN_MASS, MAX_MASS), 2);
        this._renderAll(true);
      }
    } else if (name === "code-format") {
      this._codeFormat = newVal === "js" ? "js" : "css";
      this._renderCode();
    } else if (name === "speed") {
      const sp = Number(newVal);
      this._speed = sp > 0 && sp < 0.8 ? 0.35 : 1;
      this._renderSpeed();
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion()) {
        this._stopAnimAndSnap();
      }
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _syncFromAttributes() {
    const p = this.getAttribute("preset");
    if (p && Object.hasOwn(PRESETS, p)) {
      this._preset = p;
      this._overshoot = PRESETS[p].overshoot;
      this._durationMs = PRESETS[p].duration;
      this._mass = PRESETS[p].mass;
    }
    const osAttr = this.getAttribute("overshoot");
    if (osAttr !== null && Number.isFinite(Number(osAttr))) {
      const raw = Number(osAttr);
      this._overshoot = clamp(raw > 1 ? raw / 100 : raw, 0, MAX_OVERSHOOT);
      this._preset = "custom";
    }
    const durAttr = this.getAttribute("duration");
    if (durAttr !== null && Number.isFinite(Number(durAttr))) {
      this._durationMs = Math.round(clamp(Number(durAttr), MIN_DUR_MS, MAX_DUR_MS));
      this._preset = "custom";
    }
    const massAttr = this.getAttribute("mass");
    if (massAttr !== null && Number.isFinite(Number(massAttr))) {
      this._mass = roundTo(clamp(Number(massAttr), MIN_MASS, MAX_MASS), 2);
    }
    const fmt = this.getAttribute("code-format");
    if (fmt === "js" || fmt === "css") this._codeFormat = fmt;
    const sp = Number(this.getAttribute("speed"));
    if (Number.isFinite(sp) && sp > 0) this._speed = sp < 0.8 ? 0.35 : 1;
  }

  _build() {
    const presetButtons = PRESET_ORDER.map((key) => {
      const p = PRESETS[key];
      return `<button type="button" class="preset-btn" data-preset="${p.id}" aria-pressed="${p.id === this._preset ? "true" : "false"}">${p.label}</button>`;
    }).join("");

    // SVG 静态网格线
    const yTicks = [0, 0.5, 1.0, 1.25];
    const hLines = yTicks
      .map((val) => {
        const y = valToY(val).toFixed(1);
        const cls = val === 1.0 ? "target-line" : "grid-line";
        const label = val === 1.0 ? "1.0" : val === 0 ? "0" : val.toFixed(2).replace(/0$/, "");
        return `<line class="${cls}" x1="${PAD_L}" y1="${y}" x2="${VB_W - PAD_R}" y2="${y}"></line>
                <text class="axis-text" x="${PAD_L - 6}" y="${(Number(y) + 3.5).toFixed(1)}" text-anchor="end">${label}</text>`;
      })
      .join("");

    const tTicks = [0, 400, 800, 1200, 1600];
    const vLines = tTicks
      .map((ms) => {
        const x = timeToX(ms).toFixed(1);
        const label = ms === 0 ? "0" : `${ms}ms`;
        return `<line class="grid-line" x1="${x}" y1="${PAD_T}" x2="${x}" y2="${VB_H - PAD_B}"></line>
                <text class="axis-text" x="${x}" y="${VB_H - 10}" text-anchor="middle">${label}</text>`;
      })
      .join("");

    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <div class="shell">
        <div class="topbar">
          <div class="title-group">
            <h2 class="title">逆向弹簧手感台</h2>
            <span class="regime-badge" id="regime-badge">
              <span class="regime-dot" aria-hidden="true"></span>
              <span id="regime-text">欠阻尼 · ζ 0.53</span>
            </span>
          </div>
          <div class="actions">
            <button type="button" class="btn" id="speed-btn" aria-pressed="false">1× 常速</button>
            <button type="button" class="btn primary" id="replay-btn">重播三件</button>
          </div>
        </div>

        <div class="presets" role="group" aria-label="目标体感预设">
          ${presetButtons}
        </div>

        <div class="workspace">
          <section class="panel" aria-label="逆向曲线调参画布">
            <div class="panel-head">
              <span class="panel-label">目标曲线 · 直接拖动控点</span>
              <span class="panel-hint" id="canvas-summary">过冲 +14% · 560ms</span>
            </div>

            <div class="canvas-wrap" data-dp-clip-ok="1">
              <svg class="curve-svg" id="curve-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="弹簧阶跃响应曲线与双拖动手柄">
                <g aria-hidden="true">
                  ${hLines}
                  ${vLines}
                </g>

                <path class="overshoot-area" id="overshoot-area" d=""></path>
                <line class="settle-guide" id="settle-guide" x1="0" y1="${PAD_T}" x2="0" y2="${VB_H - PAD_B}"></line>
                <line class="peak-guide" id="peak-guide" x1="0" y1="0" x2="0" y2="0"></line>

                <path class="curve-path" id="curve-path" d=""></path>
                <g id="sample-dots" aria-hidden="true"></g>

                <g id="playhead" aria-hidden="true">
                  <circle class="playhead-halo" id="playhead-halo" cx="${PAD_L}" cy="${valToY(0)}" r="8"></circle>
                  <circle class="playhead-dot" id="playhead-dot" cx="${PAD_L}" cy="${valToY(0)}" r="4"></circle>
                </g>

                <g id="peak-callout" aria-hidden="true">
                  <rect class="callout-bg" id="peak-callout-bg" x="0" y="0" width="76" height="19" rx="5"></rect>
                  <text class="callout-text callout-accent" id="peak-callout-text" x="0" y="0" text-anchor="middle">过冲 +14%</text>
                </g>

                <g id="settle-callout" aria-hidden="true">
                  <rect class="callout-bg" id="settle-callout-bg" x="0" y="0" width="66" height="19" rx="5"></rect>
                  <text class="callout-text" id="settle-callout-text" x="0" y="0" text-anchor="middle">560ms</text>
                </g>

                <g class="handle" id="handle-peak" tabindex="0" role="slider" aria-label="峰值过冲点" aria-valuemin="0" aria-valuemax="42" aria-valuenow="14">
                  <circle class="handle-hit" cx="0" cy="0" r="18"></circle>
                  <circle class="handle-ring" cx="0" cy="0" r="11"></circle>
                  <circle class="handle-core" cx="0" cy="0" r="6"></circle>
                </g>

                <g class="handle" id="handle-settle" tabindex="0" role="slider" aria-label="落定收敛时长手柄" aria-valuemin="${MIN_DUR_MS}" aria-valuemax="${MAX_DUR_MS}" aria-valuenow="560">
                  <circle class="handle-hit" cx="0" cy="0" r="18"></circle>
                  <circle class="handle-ring" cx="0" cy="0" r="11"></circle>
                  <rect class="handle-settle-core" x="-5.5" y="-5.5" width="11" height="11" rx="3" transform="rotate(45)"></rect>
                </g>
              </svg>
            </div>

            <div class="metrics" aria-label="反解物理参数">
              <div class="metric-card">
                <div class="metric-top">
                  <span class="metric-k">刚度 stiffness</span>
                </div>
                <div class="metric-v" id="val-stiffness">285</div>
                <div class="metric-sub" id="sub-wn">ωn 16.9</div>
              </div>

              <div class="metric-card">
                <div class="metric-top">
                  <span class="metric-k">阻尼 damping</span>
                </div>
                <div class="metric-v" id="val-damping">17.9</div>
                <div class="metric-sub" id="sub-zeta">ζ 0.53</div>
              </div>

              <div class="metric-card">
                <div class="metric-top">
                  <span class="metric-k">质量 mass</span>
                </div>
                <div class="metric-val-row">
                  <div class="metric-v" id="val-mass">1.0</div>
                  <span class="mass-stepper">
                    <button type="button" class="mass-btn" id="mass-dec" aria-label="减小质量">−</button>
                    <button type="button" class="mass-btn" id="mass-inc" aria-label="增大质量">+</button>
                  </span>
                </div>
                <div class="metric-sub" id="sub-peak-time">峰 220ms</div>
              </div>
            </div>

            <p class="drag-tip">拖动蓝色圆点改峰值过冲，拖动菱形手柄改收敛时长；方向键可精细微调。</p>
          </section>

          <section class="panel" aria-label="三件同步实物预览">
            <div class="panel-head">
              <span class="panel-label">三件实物同步预览</span>
              <span class="panel-hint" id="preview-clock">点击单件或重播</span>
            </div>

            <div class="preview-stack">
              <button type="button" class="preview-card" id="preview-modal">
                <div class="preview-head">
                  <span class="preview-name">弹窗入场</span>
                  <span class="preview-cue">位移 + 缩放入场</span>
                </div>
                <div class="modal-well" data-dp-clip-ok="1">
                  <div class="mini-modal" id="el-modal">
                    <div class="mini-modal-top">
                      <span class="mini-modal-title">发布新版本</span>
                      <span class="mini-modal-pill">v2.4</span>
                    </div>
                    <div class="mini-modal-bars">
                      <span class="mini-skeleton"></span>
                      <span class="mini-modal-cta"></span>
                    </div>
                  </div>
                </div>
              </button>

              <button type="button" class="preview-card" id="preview-slider">
                <div class="preview-head">
                  <span class="preview-name">滑块切档</span>
                  <span class="preview-cue">点击左右切换</span>
                </div>
                <div class="slider-well">
                  <div class="slider-track" id="slider-track" data-dp-clip-ok="1">
                    <div class="slider-thumb" id="el-thumb"></div>
                    <span class="slider-opt" id="opt-left">静默模式</span>
                    <span class="slider-opt on" id="opt-right">弹性响应</span>
                  </div>
                </div>
              </button>

              <button type="button" class="preview-card" id="preview-card">
                <div class="preview-head">
                  <span class="preview-name">卡片浮起</span>
                  <span class="preview-cue">点击切换落位</span>
                </div>
                <div class="card-well" data-dp-clip-ok="1">
                  <div class="mini-card" id="el-card">
                    <span class="mini-card-icon" aria-hidden="true">S</span>
                    <span class="mini-card-meta">
                      <span class="mini-card-title">动效样本卡</span>
                      <span class="mini-card-sub" id="card-badge-sub">560ms · +14%</span>
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </section>
        </div>

        <section class="export-box" aria-label="代码导出">
          <div class="export-head">
            <div class="tabs" role="tablist" aria-label="导出代码格式">
              <button type="button" class="tab-btn" role="tab" id="tab-css" data-fmt="css" aria-selected="true">CSS linear(...)</button>
              <button type="button" class="tab-btn" role="tab" id="tab-js" data-fmt="js" aria-selected="false">JS 弹簧代码</button>
            </div>
            <div class="export-right">
              <span class="stop-meta" id="stop-meta">22 个采样点</span>
              <button type="button" class="btn" id="copy-btn">复制代码</button>
            </div>
          </div>
          <pre class="code-pre"><code id="code-output"></code></pre>
        </section>

        <div class="sr-only" id="live-region" aria-live="polite"></div>
      </div>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._el = {
      regimeText: q("#regime-text"),
      speedBtn: q("#speed-btn"),
      replayBtn: q("#replay-btn"),
      presetBtns: [...this.shadowRoot.querySelectorAll(".preset-btn")],
      canvasSummary: q("#canvas-summary"),
      svg: q("#curve-svg"),
      overshootArea: q("#overshoot-area"),
      settleGuide: q("#settle-guide"),
      peakGuide: q("#peak-guide"),
      curvePath: q("#curve-path"),
      sampleDots: q("#sample-dots"),
      playheadHalo: q("#playhead-halo"),
      playheadDot: q("#playhead-dot"),
      peakCallout: q("#peak-callout"),
      peakCalloutBg: q("#peak-callout-bg"),
      peakCalloutText: q("#peak-callout-text"),
      settleCallout: q("#settle-callout"),
      settleCalloutBg: q("#settle-callout-bg"),
      settleCalloutText: q("#settle-callout-text"),
      handlePeak: q("#handle-peak"),
      handleSettle: q("#handle-settle"),
      valStiffness: q("#val-stiffness"),
      subWn: q("#sub-wn"),
      valDamping: q("#val-damping"),
      subZeta: q("#sub-zeta"),
      valMass: q("#val-mass"),
      subPeakTime: q("#sub-peak-time"),
      massDec: q("#mass-dec"),
      massInc: q("#mass-inc"),
      previewClock: q("#preview-clock"),
      previewModal: q("#preview-modal"),
      previewSlider: q("#preview-slider"),
      previewCard: q("#preview-card"),
      elModal: q("#el-modal"),
      sliderTrack: q("#slider-track"),
      elThumb: q("#el-thumb"),
      optLeft: q("#opt-left"),
      optRight: q("#opt-right"),
      elCard: q("#el-card"),
      cardBadgeSub: q("#card-badge-sub"),
      tabCss: q("#tab-css"),
      tabJs: q("#tab-js"),
      stopMeta: q("#stop-meta"),
      copyBtn: q("#copy-btn"),
      codeOutput: q("#code-output"),
      liveRegion: q("#live-region"),
    };
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    for (const btn of this._el.presetBtns) {
      btn.addEventListener(
        "click",
        () => {
          const id = btn.getAttribute("data-preset");
          if (id && Object.hasOwn(PRESETS, id)) {
            this.setPreset(id);
          }
        },
        { signal }
      );
    }

    this._el.speedBtn.addEventListener(
      "click",
      () => {
        this._speed = this._speed < 0.8 ? 1 : 0.35;
        this._renderSpeed();
        this.replay();
      },
      { signal }
    );

    this._el.replayBtn.addEventListener("click", () => this.replay(), { signal });

    this._el.massDec.addEventListener(
      "click",
      () => {
        this._mass = roundTo(clamp(this._mass - 0.2, MIN_MASS, MAX_MASS), 2);
        this._renderAll(true);
        this._announce(`质量调整为 ${this._mass}`);
      },
      { signal }
    );

    this._el.massInc.addEventListener(
      "click",
      () => {
        this._mass = roundTo(clamp(this._mass + 0.2, MIN_MASS, MAX_MASS), 2);
        this._renderAll(true);
        this._announce(`质量调整为 ${this._mass}`);
      },
      { signal }
    );

    // 预览点击交互
    this._el.previewModal.addEventListener(
      "click",
      () => {
        this._modalActive = true;
        this._startAnimation(true, false, false);
      },
      { signal }
    );

    this._el.previewSlider.addEventListener(
      "click",
      () => {
        this._sliderFrom = this._sliderOn ? 1 : 0;
        this._sliderOn = !this._sliderOn;
        this._sliderTo = this._sliderOn ? 1 : 0;
        this._startAnimation(false, true, false);
      },
      { signal }
    );

    this._el.previewCard.addEventListener(
      "click",
      () => {
        this._cardFrom = this._cardExpanded ? 1 : 0;
        this._cardExpanded = !this._cardExpanded;
        this._cardTo = this._cardExpanded ? 1 : 0;
        this._startAnimation(false, false, true);
      },
      { signal }
    );

    // 导出格式切换与复制
    const onTab = (fmt) => {
      this._codeFormat = fmt;
      this._renderCode();
    };
    this._el.tabCss.addEventListener("click", () => onTab("css"), { signal });
    this._el.tabJs.addEventListener("click", () => onTab("js"), { signal });
    this._el.copyBtn.addEventListener("click", () => this.copyCode(), { signal });

    // 画布双控点指针拖动
    this._bindHandleDrag(this._el.handlePeak, "peak", signal);
    this._bindHandleDrag(this._el.handleSettle, "settle", signal);

    // 画布控点键盘微调
    this._el.handlePeak.addEventListener(
      "keydown",
      (e) => {
        let handled = true;
        const stepOs = e.shiftKey ? 0.05 : 0.01;
        const stepDur = e.shiftKey ? 60 : 20;
        if (e.key === "ArrowUp") {
          this._overshoot = clamp(roundTo(this._overshoot + stepOs, 3), 0, MAX_OVERSHOOT);
        } else if (e.key === "ArrowDown") {
          this._overshoot = clamp(roundTo(this._overshoot - stepOs, 3), 0, MAX_OVERSHOOT);
        } else if (e.key === "ArrowRight") {
          this._durationMs = Math.round(clamp(this._durationMs + stepDur, MIN_DUR_MS, MAX_DUR_MS));
        } else if (e.key === "ArrowLeft") {
          this._durationMs = Math.round(clamp(this._durationMs - stepDur, MIN_DUR_MS, MAX_DUR_MS));
        } else if (e.key === "Home") {
          this._overshoot = 0;
        } else if (e.key === "End") {
          this._overshoot = MAX_OVERSHOOT;
        } else {
          handled = false;
        }
        if (handled) {
          e.preventDefault();
          this._preset = "custom";
          this._renderAll(true);
          this.replay();
        }
      },
      { signal }
    );

    this._el.handleSettle.addEventListener(
      "keydown",
      (e) => {
        let handled = true;
        const stepDur = e.shiftKey ? 80 : 20;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          this._durationMs = Math.round(clamp(this._durationMs + stepDur, MIN_DUR_MS, MAX_DUR_MS));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          this._durationMs = Math.round(clamp(this._durationMs - stepDur, MIN_DUR_MS, MAX_DUR_MS));
        } else if (e.key === "Home") {
          this._durationMs = MIN_DUR_MS;
        } else if (e.key === "End") {
          this._durationMs = MAX_DUR_MS;
        } else {
          handled = false;
        }
        if (handled) {
          e.preventDefault();
          this._preset = "custom";
          this._renderAll(true);
          this.replay();
        }
      },
      { signal }
    );
  }

  _clientToSvg(clientX, clientY) {
    const rect = this._el.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: PAD_L, y: valToY(1) };
    return {
      x: ((clientX - rect.left) / rect.width) * VB_W,
      y: ((clientY - rect.top) / rect.height) * VB_H,
    };
  }

  _bindHandleDrag(handleEl, type, signal) {
    handleEl.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        handleEl.setPointerCapture(e.pointerId);
        handleEl.classList.add("dragging");
        this._drag = { type, pointerId: e.pointerId };
        this._applyDrag(e.clientX, e.clientY);
      },
      { signal }
    );

    handleEl.addEventListener(
      "pointermove",
      (e) => {
        if (!this._drag || this._drag.type !== type || this._drag.pointerId !== e.pointerId) return;
        e.preventDefault();
        this._applyDrag(e.clientX, e.clientY);
      },
      { signal }
    );

    const endDrag = (e) => {
      if (!this._drag || this._drag.type !== type || this._drag.pointerId !== e.pointerId) return;
      handleEl.classList.remove("dragging");
      try {
        handleEl.releasePointerCapture(e.pointerId);
      } catch {}
      this._drag = null;
      this.replay();
      const osPct = Math.round(this._solution.overshoot * 100);
      this._announce(`已更新为过冲 ${osPct}%，收敛 ${this._solution.durationMs} 毫秒，刚度 ${Math.round(this._solution.stiffness)}，阻尼 ${roundTo(this._solution.damping, 1)}`);
    };

    handleEl.addEventListener("pointerup", endDrag, { signal });
    handleEl.addEventListener("pointercancel", endDrag, { signal });
  }

  _applyDrag(clientX, clientY) {
    if (!this._drag) return;
    const pt = this._clientToSvg(clientX, clientY);
    if (this._drag.type === "settle") {
      const ms = xToTimeMs(pt.x);
      this._durationMs = Math.round(clamp(ms, MIN_DUR_MS, MAX_DUR_MS));
    } else if (this._drag.type === "peak") {
      const rawVal = yToVal(pt.y);
      let os = clamp(rawVal - 1, 0, MAX_OVERSHOOT);
      // 接近目标线 1.0 时轻微磁吸归零，便于精确拖出无过冲
      if (os < 0.008) os = 0;
      this._overshoot = roundTo(os, 3);

      // 水平拖动峰值点时同步缩放收敛时长
      const targetPeakSec = clamp(xToTimeMs(pt.x) / 1000, 0.06, 1.35);
      const probe = solveInverseSpring(this._overshoot, 1000, this._mass);
      const ratio = clamp(computePeakHandleTime(probe), 0.16, 0.82);
      this._durationMs = Math.round(clamp((targetPeakSec / ratio) * 1000, MIN_DUR_MS, MAX_DUR_MS));
    }
    this._preset = "custom";
    this._renderAll(true);
  }

  // ---------- 公开方法 ----------

  setPreset(name) {
    if (!Object.hasOwn(PRESETS, name)) return;
    const p = PRESETS[name];
    this._preset = p.id;
    this._overshoot = p.overshoot;
    this._durationMs = p.duration;
    this._mass = p.mass;
    this._renderAll(true);
    this.replay();
    this._announce(`已切换至${p.label}，刚度 ${Math.round(this._solution.stiffness)}，阻尼 ${roundTo(this._solution.damping, 1)}`);
  }

  setSpring({ overshoot, duration, mass } = {}) {
    if (Number.isFinite(Number(overshoot))) {
      const raw = Number(overshoot);
      this._overshoot = clamp(raw > 1 ? raw / 100 : raw, 0, MAX_OVERSHOOT);
    }
    if (Number.isFinite(Number(duration))) {
      this._durationMs = Math.round(clamp(Number(duration), MIN_DUR_MS, MAX_DUR_MS));
    }
    if (Number.isFinite(Number(mass))) {
      this._mass = roundTo(clamp(Number(mass), MIN_MASS, MAX_MASS), 2);
    }
    this._preset = "custom";
    this._renderAll(true);
    this.replay();
  }

  getCssLinear() {
    return formatCssLinear(this._solution, this._stops);
  }

  getJsCode() {
    return formatJsSpring(this._solution);
  }

  async copyCode() {
    const text = this._codeFormat === "js" ? this.getJsCode() : this.getCssLinear();
    let ok = false;
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {}
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        ok = true;
      } catch {}
    }
    if (this._copyTimer) clearTimeout(this._copyTimer);
    this._el.copyBtn.textContent = ok ? "已复制 ✓" : "请手动复制";
    this._copyTimer = setTimeout(() => {
      this._copyTimer = 0;
      if (this._el.copyBtn) this._el.copyBtn.textContent = "复制代码";
    }, 1600);
    this._announce(ok ? `已复制 ${this._codeFormat === "js" ? "JS 弹簧代码" : "CSS linear 曲线"}` : "复制失败");
    this.dispatchEvent(new CustomEvent("dp-copy", { bubbles: true, composed: true, detail: { format: this._codeFormat, text } }));
  }

  replay() {
    this._modalActive = true;
    this._sliderFrom = this._sliderOn ? 0 : 1;
    this._sliderTo = this._sliderOn ? 1 : 0;
    this._cardFrom = this._cardExpanded ? 0 : 1;
    this._cardTo = this._cardExpanded ? 1 : 0;
    this._startAnimation(true, true, true);
  }

  // ---------- 渲染与动画循环 ----------

  _renderAll(emitEvent) {
    this._solution = solveInverseSpring(this._overshoot, this._durationMs, this._mass);
    this._stops = buildLinearSamples(this._solution);

    this._renderPresets();
    this._renderSpeed();
    this._renderCurveAndHandles();
    this._renderMetrics();
    this._renderCode();

    if (emitEvent) {
      const sol = this._solution;
      this.dispatchEvent(
        new CustomEvent("dp-change", {
          bubbles: true,
          composed: true,
          detail: {
            preset: this._preset,
            overshoot: roundTo(sol.overshoot * 100, 1),
            duration: sol.durationMs,
            mass: sol.mass,
            stiffness: Math.round(sol.stiffness),
            damping: roundTo(sol.damping, 1),
            zeta: roundTo(sol.zeta, 3),
            css: this.getCssLinear(),
            js: this.getJsCode(),
          },
        })
      );
    }
  }

  _renderPresets() {
    for (const btn of this._el.presetBtns) {
      const id = btn.getAttribute("data-preset");
      btn.setAttribute("aria-pressed", id === this._preset ? "true" : "false");
    }
  }

  _renderSpeed() {
    const slow = this._speed < 0.8;
    this._el.speedBtn.textContent = slow ? "0.35× 慢放" : "1× 常速";
    this._el.speedBtn.setAttribute("aria-pressed", slow ? "true" : "false");
    this._el.speedBtn.classList.toggle("active-toggle", slow);
  }

  _renderMetrics() {
    const sol = this._solution;
    const osPct = Math.round(sol.overshoot * 100);
    const regime = sol.overshoot < 0.004 ? "临界阻尼" : sol.overshoot > 0.2 ? "高弹欠阻尼" : "欠阻尼";
    this._el.regimeText.textContent = `${regime} · ζ ${sol.zeta.toFixed(2)}`;
    this._el.canvasSummary.textContent = `过冲 ${osPct > 0 ? `+${osPct}%` : "0%"} · ${sol.durationMs}ms`;

    this._el.valStiffness.textContent = String(Math.round(sol.stiffness));
    this._el.subWn.textContent = `ωn ${sol.wn.toFixed(1)}/s`;
    this._el.valDamping.textContent = sol.damping.toFixed(1);
    this._el.subZeta.textContent = `ζ ${sol.zeta.toFixed(2)}`;
    this._el.valMass.textContent = sol.mass.toFixed(1);
    this._el.subPeakTime.textContent = sol.hasPeak ? `首峰 ${Math.round(sol.peakTime * 1000)}ms` : "无过冲峰";
    this._el.cardBadgeSub.textContent = `${sol.durationMs}ms · ${osPct > 0 ? `+${osPct}%` : "0%"}`;
  }

  _renderCurveAndHandles() {
    const sol = this._solution;
    const steps = 140;
    const pathParts = [];
    const areaParts = [];
    const yOne = valToY(1.0);
    let inOver = false;

    for (let i = 0; i <= steps; i++) {
      const tMs = (i / steps) * MAX_TIME_MS;
      const val = evaluateSpring(sol, tMs / 1000);
      const x = timeToX(tMs);
      const y = valToY(val);
      pathParts.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`);

      if (val > 1.0005 && tMs <= sol.durationMs) {
        if (!inOver) {
          areaParts.push(`M${x.toFixed(2)},${yOne.toFixed(2)} L${x.toFixed(2)},${y.toFixed(2)}`);
          inOver = true;
        } else {
          areaParts.push(`L${x.toFixed(2)},${y.toFixed(2)}`);
        }
      } else if (inOver) {
        areaParts.push(`L${x.toFixed(2)},${yOne.toFixed(2)} Z`);
        inOver = false;
      }
    }
    if (inOver) {
      areaParts.push(`L${timeToX(sol.durationMs).toFixed(2)},${yOne.toFixed(2)} Z`);
    }

    this._el.curvePath.setAttribute("d", pathParts.join(" "));
    this._el.overshootArea.setAttribute("d", areaParts.join(" "));

    // CSS linear() 采样点可视化
    const dotsHtml = this._stops
      .slice(1, -1)
      .map((pt) => {
        const cx = timeToX(pt.u * sol.durationMs).toFixed(1);
        const cy = valToY(pt.v).toFixed(1);
        return `<circle class="sample-dot" cx="${cx}" cy="${cy}" r="2.2"></circle>`;
      })
      .join("");
    this._el.sampleDots.innerHTML = dotsHtml;

    // 峰值过冲点坐标
    const peakTMs = computePeakHandleTime(sol) * 1000;
    const peakX = timeToX(peakTMs);
    const peakY = valToY(1 + sol.overshoot);

    this._el.handlePeak.setAttribute("transform", `translate(${peakX.toFixed(1)}, ${peakY.toFixed(1)})`);
    this._el.handlePeak.setAttribute("aria-valuenow", String(Math.round(sol.overshoot * 100)));
    this._el.handlePeak.setAttribute("aria-valuetext", `过冲 ${Math.round(sol.overshoot * 100)}%，收敛 ${sol.durationMs} 毫秒`);

    this._el.peakGuide.setAttribute("x1", peakX.toFixed(1));
    this._el.peakGuide.setAttribute("y1", peakY.toFixed(1));
    this._el.peakGuide.setAttribute("x2", peakX.toFixed(1));
    this._el.peakGuide.setAttribute("y2", yOne.toFixed(1));

    // 收敛手柄坐标
    const settleX = timeToX(sol.durationMs);
    this._el.handleSettle.setAttribute("transform", `translate(${settleX.toFixed(1)}, ${yOne.toFixed(1)})`);
    this._el.handleSettle.setAttribute("aria-valuenow", String(sol.durationMs));
    this._el.handleSettle.setAttribute("aria-valuetext", `落定收敛时长 ${sol.durationMs} 毫秒`);

    this._el.settleGuide.setAttribute("x1", settleX.toFixed(1));
    this._el.settleGuide.setAttribute("x2", settleX.toFixed(1));

    // 浮动标签自动避边与避重叠
    const osPct = Math.round(sol.overshoot * 100);
    const peakLabel = osPct > 0 ? `过冲 +${osPct}%` : "过冲 0%";
    this._el.peakCalloutText.textContent = peakLabel;
    const pkW = osPct > 0 ? 74 : 58;
    const pkX = clamp(peakX - pkW / 2, PAD_L + 2, VB_W - PAD_R - pkW - 2);
    const pkY = peakY - 30 < 3 ? peakY + 14 : peakY - 30;
    this._el.peakCalloutBg.setAttribute("x", pkX.toFixed(1));
    this._el.peakCalloutBg.setAttribute("y", pkY.toFixed(1));
    this._el.peakCalloutBg.setAttribute("width", String(pkW));
    this._el.peakCalloutText.setAttribute("x", (pkX + pkW / 2).toFixed(1));
    this._el.peakCalloutText.setAttribute("y", (pkY + 13).toFixed(1));

    const stLabel = `${sol.durationMs}ms`;
    this._el.settleCalloutText.textContent = stLabel;
    const stW = sol.durationMs >= 1000 ? 58 : 50;
    const stX = clamp(settleX - stW / 2, PAD_L + 2, VB_W - PAD_R - stW - 2);
    const stY = yOne + 16;
    this._el.settleCalloutBg.setAttribute("x", stX.toFixed(1));
    this._el.settleCalloutBg.setAttribute("y", stY.toFixed(1));
    this._el.settleCalloutBg.setAttribute("width", String(stW));
    this._el.settleCalloutText.setAttribute("x", (stX + stW / 2).toFixed(1));
    this._el.settleCalloutText.setAttribute("y", (stY + 13).toFixed(1));

    if (!this._animActive) {
      this._setPlayhead(sol.durationMs, 1);
    }
  }

  _renderCode() {
    const isJs = this._codeFormat === "js";
    this._el.tabCss.setAttribute("aria-selected", isJs ? "false" : "true");
    this._el.tabJs.setAttribute("aria-selected", isJs ? "true" : "false");
    this._el.stopMeta.textContent = isJs
      ? `k=${Math.round(this._solution.stiffness)} · c=${this._solution.damping.toFixed(1)}`
      : `${this._stops.length} 个采样点 · ${this._solution.durationMs}ms`;
    this._el.codeOutput.textContent = isJs ? this.getJsCode() : this.getCssLinear();
  }

  _setPlayhead(tMs, val) {
    const cx = timeToX(tMs).toFixed(1);
    const cy = valToY(val).toFixed(1);
    this._el.playheadHalo.setAttribute("cx", cx);
    this._el.playheadHalo.setAttribute("cy", cy);
    this._el.playheadDot.setAttribute("cx", cx);
    this._el.playheadDot.setAttribute("cy", cy);
  }

  _applyPreviewPose(progress, runModal, runSlider, runCard) {
    if (runModal) {
      const scale = 0.92 + 0.08 * progress;
      const ty = (1 - progress) * 16;
      const op = clamp(progress * 1.45, 0, 1);
      this._el.elModal.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      this._el.elModal.style.opacity = op.toFixed(3);
    }

    if (runSlider) {
      const pos = this._sliderFrom + (this._sliderTo - this._sliderFrom) * progress;
      const trackW = this._el.sliderTrack.clientWidth || 240;
      const travel = Math.max(0, (trackW - 8) * 0.5);
      const tx = pos * travel;
      this._el.elThumb.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
      const activeRight = pos >= 0.5;
      this._el.optLeft.classList.toggle("on", !activeRight);
      this._el.optRight.classList.toggle("on", activeRight);
    }

    if (runCard) {
      const pos = this._cardFrom + (this._cardTo - this._cardFrom) * progress;
      const wellW = this._el.elCard.parentElement ? this._el.elCard.parentElement.clientWidth : 240;
      const cardW = this._el.elCard.offsetWidth || 150;
      const maxTravel = Math.max(8, wellW - cardW - 22);
      const tx = pos * maxTravel;
      const ty = -pos * 3;
      const sc = 0.96 + 0.04 * pos;
      this._el.elCard.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    }
  }

  _stopAnimAndSnap() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._animActive = false;
    this._setPlayhead(this._solution.durationMs, 1);
    this._applyPreviewPose(1, true, true, true);
    this._el.previewClock.textContent = "已落定";
  }

  _startAnimation(runModal, runSlider, runCard) {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._isReducedMotion()) {
      this._animActive = false;
      this._setPlayhead(this._solution.durationMs, 1);
      this._applyPreviewPose(1, runModal, runSlider, runCard);
      this._el.previewClock.textContent = "减弱动效 · 即时落位";
      return;
    }

    const sol = this._solution;
    const totalMs = Math.max(sol.durationMs, 180);
    this._animStart = performance.now();
    this._animActive = true;

    const tick = (now) => {
      if (!this.isConnected) {
        this._rafId = 0;
        this._animActive = false;
        return;
      }
      const elapsedSimMs = (now - this._animStart) * this._speed;
      if (elapsedSimMs >= totalMs) {
        this._rafId = 0;
        this._animActive = false;
        this._setPlayhead(totalMs, 1);
        this._applyPreviewPose(1, runModal, runSlider, runCard);
        this._el.previewClock.textContent = `${totalMs}ms 落定`;
        return;
      }
      const val = evaluateSpring(sol, elapsedSimMs / 1000);
      this._setPlayhead(elapsedSimMs, val);
      this._applyPreviewPose(val, runModal, runSlider, runCard);
      this._el.previewClock.textContent = `${Math.round(elapsedSimMs)} / ${totalMs}ms`;
      this._rafId = requestAnimationFrame(tick);
    };

    this._applyPreviewPose(0, runModal, runSlider, runCard);
    this._rafId = requestAnimationFrame(tick);
  }

  _announce(msg) {
    if (this._el.liveRegion) {
      this._el.liveRegion.textContent = msg;
    }
  }
}

if (!customElements.get("dp-spring-curve-reanimator")) {
  customElements.define("dp-spring-curve-reanimator", DpSpringCurveReanimator);
}
