/**
 * <dp-step-cursor-demo> — 演示光标节奏对照台
 *
 * 在同屏双画布上对比「普通匀速直线光标」与「电影感节奏光标（阶梯跳格 / 平滑缓动 / 快速狙击）」的
 * 路径弧度、速度分布、点击前停顿与压感波纹差异。单文件零依赖原生 Web Component。
 *
 * 属性：rhythm (stepped | smooth | snappy)、speed (0.5–2)、dwell (80–600)、theme="dark"、reduced-motion
 * 方法：play()、pause()、togglePlay()、stepNext()、replay()、jumpTo(index)
 * 事件：dp-rhythm-change、dp-step、dp-play-change、dp-param-change
 */

const RHYTHMS = {
  stepped: {
    label: "阶梯跳格",
    short: "6 帧定格 · 落点收密",
    badge: "12fps 阶梯跳格 · 停顿压感",
    stepsCount: 6,
  },
  smooth: {
    label: "平滑缓动",
    short: "微弧缓停 · 速度倾角",
    badge: "微弧贝塞尔 · 缓起柔停",
    stepsCount: 0,
  },
  snappy: {
    label: "快速狙击",
    short: "极速切入 · 微过冲回正",
    badge: "极速狙击 · 3.5% 微过冲",
    stepsCount: 0,
  },
};

const WAYPOINTS = [
  { id: "scale", code: "01", label: "选 2×", target: "scale-2x", status: "已选 2×", bow: -1 },
  { id: "alpha", code: "02", label: "透明底", target: "alpha-toggle", status: "透明底开", bow: 1 },
  { id: "format", code: "03", label: "选 SVG", target: "fmt-svg", status: "格式 SVG", bow: -1 },
  { id: "export", code: "04", label: "导出", target: "export-btn", status: "已导出", bow: 1 },
];

const MOVE_BASE_MS = 520;
const PRESS_MS = 135;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const x = 1 - clamp(t, 0, 1);
  return 1 - x * x * x;
}

function easeOutPower(t, p) {
  const x = 1 - clamp(t, 0, 1);
  return 1 - Math.pow(x, p);
}

/** 根据节奏模式计算归一化进度 u（snappy 末尾可短暂超过 1 形成微过冲） */
function evalRhythmU(rhythm, progress) {
  const p = clamp(progress, 0, 1);
  if (rhythm === "stepped") {
    if (p >= 0.96) return 1;
    const n = RHYTHMS.stepped.stepsCount;
    const steppedT = Math.floor(p * n) / n;
    return easeOutCubic(steppedT);
  }
  if (rhythm === "snappy") {
    if (p < 0.62) {
      const k = p / 0.62;
      return easeOutPower(k, 4) * 1.035;
    }
    const settle = (p - 0.62) / 0.38;
    return 1.035 - 0.035 * easeOutCubic(settle);
  }
  // smooth
  return easeOutPower(p, 3.2);
}

/** 二次贝塞尔微弧采样（允许 u 略大于 1 沿终点切线自然过冲） */
function sampleArc(p0, pc, p1, u) {
  if (u <= 1) {
    const inv = 1 - u;
    return {
      x: inv * inv * p0.x + 2 * inv * u * pc.x + u * u * p1.x,
      y: inv * inv * p0.y + 2 * inv * u * pc.y + u * u * p1.y,
    };
  }
  const over = u - 1;
  const tx = 2 * (p1.x - pc.x);
  const ty = 2 * (p1.y - pc.y);
  return {
    x: p1.x + tx * over * 0.45,
    y: p1.y + ty * over * 0.45,
  };
}

/** 计算二次贝塞尔微弧控制点 */
function computeControlPoint(p0, p1, bowSign) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
  const nx = -dy / dist;
  const ny = dx / dist;
  const arc = clamp(dist * 0.18, 12, 28) * bowSign;
  return {
    x: (p0.x + p1.x) / 2 + nx * arc,
    y: (p0.y + p1.y) / 2 + ny * arc,
  };
}

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 780px;
  min-width: 0;
  --bg: var(--dp-surface, #ffffff);
  --subtle: var(--dp-surface-subtle, #f4f3ef);
  --ink: var(--dp-ink, #17181a);
  --muted: var(--dp-muted, #6f6e6a);
  --accent: var(--dp-accent, #2558e8);
  --line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --radius: var(--dp-radius, 16px);
  --font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --accent-tint: color-mix(in srgb, var(--accent) 12%, transparent);
  --accent-ring: color-mix(in srgb, var(--accent) 34%, transparent);
  --panel-bg: color-mix(in srgb, var(--subtle) 65%, var(--bg));
  --card-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 8px 20px -10px rgba(0, 0, 0, 0.14);
  --mini-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 6px 16px -8px rgba(0, 0, 0, 0.12);
  --cursor-shadow: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.22));
  font-family: var(--font);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --bg: var(--dp-surface, #1a1b1f);
  --subtle: var(--dp-surface-subtle, #25262b);
  --ink: var(--dp-ink, #f2f2ef);
  --muted: var(--dp-muted, #9a9994);
  --accent: var(--dp-accent, #5b8cff);
  --line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --accent-tint: color-mix(in srgb, var(--accent) 18%, transparent);
  --accent-ring: color-mix(in srgb, var(--accent) 44%, transparent);
  --panel-bg: color-mix(in srgb, var(--subtle) 78%, var(--bg));
  --card-shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 12px 24px -12px rgba(0, 0, 0, 0.55);
  --mini-shadow: 0 1px 2px rgba(0, 0, 0, 0.32), 0 8px 18px -8px rgba(0, 0, 0, 0.5);
  --cursor-shadow: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.48));
}
*, *::before, *::after {
  box-sizing: border-box;
}
button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
button:focus-visible,
input[type="range"]:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.shell {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 16px;
  box-shadow: var(--card-shadow);
  container-type: inline-size;
  min-width: 0;
}

/* 顶部控制栏 */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  background: var(--subtle);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.62);
  max-width: 100%;
  min-width: 0;
}
.seg-btn {
  min-height: 30px;
  padding: 0 11px;
  border-radius: calc(var(--radius) * 0.44);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--muted);
  white-space: nowrap;
  transition: background-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
}
.seg-btn[aria-selected="true"] {
  background: var(--bg);
  color: var(--ink);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.seg-btn:active {
  transform: scale(0.96);
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ctl-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 10px;
  border-radius: calc(var(--radius) * 0.5);
  border: 1px solid var(--line);
  background: var(--subtle);
  color: var(--ink);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}
.ctl-btn[data-primary="true"] {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}
.ctl-btn:active {
  transform: scale(0.96);
}
.ctl-btn svg {
  width: 13px;
  height: 13px;
  flex: none;
}

/* 同屏对照画布区 */
.compare-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.pane {
  display: flex;
  flex-direction: column;
  background: var(--panel-bg);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.78);
  padding: 10px;
  min-width: 0;
}
.pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  min-width: 0;
}
.pane-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
}
.pane-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--muted);
  flex: none;
}
.pane[data-kind="cinema"] .pane-dot {
  background: var(--accent);
}
.pane-meta {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 迷你应用画布容器 */
.stage-canvas {
  position: relative;
  width: 100%;
  min-height: 222px;
  padding: 12px;
  border-radius: calc(var(--radius) * 0.62);
  border: 1px solid var(--line);
  background: var(--subtle);
  background-image: radial-gradient(color-mix(in srgb, var(--ink) 12%, transparent) 1px, transparent 1px);
  background-size: 14px 14px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 迷你导出应用卡片 */
.mini-app {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 296px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.56);
  box-shadow: var(--mini-shadow);
  padding: 10px 11px 11px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  user-select: none;
}
.mini-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
}
.mini-dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.mini-dots i {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--line);
}
.mini-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ink);
  margin-right: auto;
  margin-left: 4px;
}
.mini-badge {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--subtle);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  transition: background-color 160ms ease-out, color 160ms ease-out;
}
.mini-badge[data-done="true"] {
  background: var(--accent-tint);
  color: var(--accent);
}

.mini-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 26px;
}
.mini-lbl {
  font-size: 11.5px;
  color: var(--muted);
  white-space: nowrap;
}

/* 迷你分段倍率控件 */
.mini-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 7px;
  background: var(--subtle);
  border: 1px solid var(--line);
}
.mini-seg-item {
  min-width: 30px;
  height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 110ms ease-out, box-shadow 140ms ease-out;
}
.mini-seg-item[data-active="true"] {
  background: var(--bg);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

/* 迷你开关控件 */
.mini-switch {
  position: relative;
  width: 36px;
  height: 20px;
  padding: 2px;
  border-radius: 999px;
  background: var(--subtle);
  border: 1px solid var(--line);
  display: inline-flex;
  align-items: center;
  transition: background-color 180ms ease-out, border-color 180ms ease-out, transform 110ms ease-out, box-shadow 140ms ease-out;
}
.mini-switch[data-on="true"] {
  background: var(--accent);
  border-color: var(--accent);
}
.mini-knob {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: var(--bg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  transform: translateX(0);
  transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.mini-switch[data-on="true"] .mini-knob {
  transform: translateX(16px);
  background: #ffffff;
}

/* 迷你格式芯片 */
.mini-chips {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.mini-chip {
  height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--line);
  background: var(--subtle);
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out, transform 110ms ease-out, box-shadow 140ms ease-out;
}
.mini-chip[data-active="true"] {
  background: var(--accent-tint);
  border-color: var(--accent);
  color: var(--accent);
}

/* 迷你主导出按钮 */
.mini-cta {
  width: 100%;
  height: 30px;
  border-radius: 8px;
  background: var(--ink);
  color: var(--bg);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: background-color 180ms ease-out, color 180ms ease-out, transform 110ms ease-out, box-shadow 140ms ease-out;
}
.mini-cta[data-done="true"] {
  background: var(--accent);
  color: #ffffff;
}

/* 电影感目标悬停态 & 下压态（由光标同步触发） */
[data-hovered="true"] {
  box-shadow: 0 0 0 2px var(--accent-ring);
}
[data-pressed="true"] {
  transform: scale(0.95);
}

/* SVG 轨迹层 + 光标层 + 压感波纹层 */
.trail-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
  overflow: visible;
}
.trail-base {
  fill: none;
  stroke: var(--muted);
  stroke-opacity: 0.24;
  stroke-width: 1.25;
  stroke-dasharray: 3 4;
}
.pane[data-kind="cinema"] .trail-base {
  stroke: var(--accent);
  stroke-opacity: 0.26;
}
.trail-active {
  fill: none;
  stroke: var(--muted);
  stroke-opacity: 0.55;
  stroke-width: 1.6;
  stroke-linecap: round;
}
.pane[data-kind="cinema"] .trail-active {
  stroke: var(--accent);
  stroke-opacity: 0.72;
  stroke-width: 1.8;
}
.trail-tick {
  fill: var(--muted);
  fill-opacity: 0.48;
}
.pane[data-kind="cinema"] .trail-tick {
  fill: var(--accent);
  fill-opacity: 0.65;
}
.trail-ghost {
  fill: var(--accent);
}

.ripple-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 3;
}
.ripple-ring {
  position: absolute;
  left: 0;
  top: 0;
  width: 38px;
  height: 38px;
  margin-left: -19px;
  margin-top: -19px;
  border-radius: 999px;
  border: 2px solid var(--accent);
  background: var(--accent-tint);
  opacity: 0;
  transform: translate3d(-999px, -999px, 0) scale(0.35);
  will-change: transform, opacity;
}
.ripple-core {
  position: absolute;
  left: 0;
  top: 0;
  width: 18px;
  height: 18px;
  margin-left: -9px;
  margin-top: -9px;
  border-radius: 999px;
  background: var(--accent);
  opacity: 0;
  transform: translate3d(-999px, -999px, 0) scale(0.45);
  will-change: transform, opacity;
}

.cursor-sprite {
  position: absolute;
  left: 0;
  top: 0;
  margin-left: -4px;
  margin-top: -2.5px;
  z-index: 4;
  width: 24px;
  height: 24px;
  pointer-events: none;
  transform-origin: 4px 2.5px;
  will-change: transform;
}
.pane[data-kind="cinema"] .cursor-sprite {
  filter: var(--cursor-shadow);
}
.cursor-svg {
  display: block;
  width: 22px;
  height: 22px;
  overflow: visible;
}
.cursor-fill-linear {
  fill: var(--muted);
  stroke: var(--bg);
  stroke-width: 1.6;
  stroke-linejoin: round;
}
.cursor-fill-cinema {
  fill: var(--ink);
  stroke: var(--bg);
  stroke-width: 1.8;
  stroke-linejoin: round;
}
.cursor-sprite[data-clicking="true"] .cursor-fill-cinema {
  fill: var(--accent);
}

/* 画布底栏：实时位移曲线对照 */
.pane-foot {
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 8px;
  border-radius: calc(var(--radius) * 0.44);
  background: var(--bg);
  border: 1px solid var(--line);
}
.phase-text {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pane[data-kind="cinema"] .phase-text strong {
  color: var(--accent);
  font-weight: 600;
}
.spark-svg {
  width: 68px;
  height: 20px;
  flex: none;
  overflow: visible;
}
.spark-grid {
  stroke: var(--line);
  stroke-width: 1;
}
.spark-line {
  fill: none;
  stroke: var(--muted);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.pane[data-kind="cinema"] .spark-line {
  stroke: var(--accent);
}
.spark-head {
  fill: var(--muted);
}
.pane[data-kind="cinema"] .spark-head {
  fill: var(--accent);
}

/* 动作点时间轴条 */
.stepper-bar {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.step-pill {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px 9px;
  border-radius: calc(var(--radius) * 0.5);
  background: var(--subtle);
  border: 1px solid var(--line);
  text-align: left;
  min-width: 0;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}
.step-pill[aria-current="step"] {
  background: var(--bg);
  border-color: var(--accent);
}
.step-pill:active {
  transform: scale(0.97);
}
.step-pill-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.step-code {
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
.step-pill[aria-current="step"] .step-code {
  color: var(--accent);
}
.step-name {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.step-track {
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--line);
  overflow: hidden;
}
.step-fill {
  height: 100%;
  width: 100%;
  border-radius: 999px;
  background: var(--accent);
  transform-origin: left center;
  transform: scaleX(0.001);
}

/* 底部参数微调栏 */
.controls-row {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.slider-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}
.slider-lbl {
  color: var(--muted);
  font-weight: 500;
}
.slider-val {
  color: var(--ink);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.slider-input {
  width: 100%;
  height: 20px;
  margin: 0;
  accent-color: var(--accent);
  cursor: pointer;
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

/* 窄屏响应（兼容容器查询与视口查询） */
@container (max-width: 560px) {
  .compare-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .stepper-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .controls-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 600px) {
  .shell {
    padding: 12px;
  }
  .compare-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .stepper-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .controls-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .seg-btn {
    padding: 0 9px;
    font-size: 12px;
  }
}

/* 全部悬停样式收口至精细指针环境 */
@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--ink);
  }
  .ctl-btn:hover {
    border-color: var(--accent);
  }
  .ctl-btn[data-primary="true"]:hover {
    filter: brightness(1.06);
  }
  .step-pill:hover {
    border-color: var(--muted);
  }
  .step-pill[aria-current="step"]:hover {
    border-color: var(--accent);
  }
}

/* 减弱动效适配（属性与系统偏好双支持） */
:host([reduced-motion]) .mini-seg-item,
:host([reduced-motion]) .mini-switch,
:host([reduced-motion]) .mini-knob,
:host([reduced-motion]) .mini-chip,
:host([reduced-motion]) .mini-cta,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .ctl-btn,
:host([reduced-motion]) .step-pill {
  transition-duration: 0ms;
}
:host([reduced-motion]) .ripple-ring,
:host([reduced-motion]) .ripple-core {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .mini-seg-item,
  .mini-switch,
  .mini-knob,
  .mini-chip,
  .mini-cta,
  .seg-btn,
  .ctl-btn,
  .step-pill {
    transition-duration: 0ms;
  }
  .ripple-ring,
  .ripple-core {
    display: none;
  }
}
`;

function createCursorSvg(kind) {
  const cls = kind === "cinema" ? "cursor-fill-cinema" : "cursor-fill-linear";
  return `
    <svg class="cursor-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path class="${cls}" d="M4.2 2.6 L19.4 12.1 L12.4 13.7 L9.2 20.4 Z" />
    </svg>
  `;
}

function createMiniCanvasMarkup(kind) {
  const isCinema = kind === "cinema";
  const title = isCinema ? "电影感节奏光标" : "普通匀速直线";
  const meta = isCinema ? RHYTHMS.stepped.badge : "匀速直线 · 无停顿 · 瞬切";
  return `
    <section class="pane" data-kind="${kind}">
      <div class="pane-head">
        <span class="pane-title"><i class="pane-dot" aria-hidden="true"></i>${title}</span>
        <span class="pane-meta" data-role="${kind}-meta">${meta}</span>
      </div>
      <div class="stage-canvas" data-role="${kind}-stage" data-dp-clip-ok="1">
        <div class="mini-app" aria-hidden="true">
          <div class="mini-bar">
            <span class="mini-dots"><i></i><i></i><i></i></span>
            <span class="mini-title">画面导出</span>
            <span class="mini-badge" data-role="${kind}-badge">待命</span>
          </div>
          <div class="mini-row">
            <span class="mini-lbl">缩放倍率</span>
            <div class="mini-seg">
              <span class="mini-seg-item" data-role="${kind}-scale-1x" data-active="true">1×</span>
              <span class="mini-seg-item" data-target="${kind}-scale-2x" data-role="${kind}-scale-2x">2×</span>
              <span class="mini-seg-item" data-role="${kind}-scale-3x">3×</span>
            </div>
          </div>
          <div class="mini-row">
            <span class="mini-lbl">透明底色</span>
            <div class="mini-switch" data-target="${kind}-alpha-toggle" data-role="${kind}-alpha-toggle" data-on="false">
              <span class="mini-knob"></span>
            </div>
          </div>
          <div class="mini-row">
            <span class="mini-lbl">输出格式</span>
            <div class="mini-chips">
              <span class="mini-chip" data-role="${kind}-fmt-png" data-active="true">PNG</span>
              <span class="mini-chip" data-target="${kind}-fmt-svg" data-role="${kind}-fmt-svg">SVG</span>
              <span class="mini-chip" data-role="${kind}-fmt-webp">WebP</span>
            </div>
          </div>
          <div class="mini-cta" data-target="${kind}-export-btn" data-role="${kind}-export-btn" data-done="false">
            <span data-role="${kind}-export-txt">导出成图</span>
          </div>
        </div>
        <svg class="trail-svg" data-role="${kind}-trail" aria-hidden="true"></svg>
        <div class="ripple-layer" aria-hidden="true">
          <div class="ripple-ring" data-role="${kind}-ripple-ring"></div>
          <div class="ripple-core" data-role="${kind}-ripple-core"></div>
        </div>
        <div class="cursor-sprite" data-role="${kind}-cursor" aria-hidden="true">
          ${createCursorSvg(kind)}
        </div>
      </div>
      <div class="pane-foot">
        <span class="phase-text" data-role="${kind}-phase">匀速滑行</span>
        <svg class="spark-svg" viewBox="0 0 68 20" aria-hidden="true">
          <line class="spark-grid" x1="2" y1="17" x2="66" y2="17" />
          <path class="spark-line" data-role="${kind}-spark-line" d="M 2 17 L 66 3" />
          <circle class="spark-head" data-role="${kind}-spark-head" cx="2" cy="17" r="2.6" />
        </svg>
      </div>
    </section>
  `;
}

class DpStepCursorDemo extends HTMLElement {
  static get observedAttributes() {
    return ["rhythm", "speed", "dwell", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._rafId = 0;
    this._measureRafId = 0;
    this._lastTs = 0;

    this._rhythm = "stepped";
    this._speed = 1.0;
    this._dwell = 280;
    this._playing = true;
    this._singleStepMode = false;

    this._stepIndex = 0;
    this._stepElapsed = 0;
    this._coords = { linear: [], cinema: [] };
    this._home = { linear: { x: 26, y: 26 }, cinema: { x: 26, y: 26 } };
    this._ghosts = [];
    this._lastStepBucket = -1;
    this._lastAppliedState = { linear: -1, cinema: -1 };
    this._prevCinemaPos = null;
    this._mediaReduced = null;
  }

  get rhythm() {
    return this._rhythm;
  }
  set rhythm(val) {
    const v = String(val);
    if (Object.hasOwn(RHYTHMS, v)) {
      this.setAttribute("rhythm", v);
    }
  }

  get speed() {
    return this._speed;
  }
  set speed(val) {
    const n = Number(val);
    if (Number.isFinite(n)) {
      this.setAttribute("speed", String(clamp(Math.round(n * 10) / 10, 0.5, 2.0)));
    }
  }

  get dwell() {
    return this._dwell;
  }
  set dwell(val) {
    const n = Number(val);
    if (Number.isFinite(n)) {
      this.setAttribute("dwell", String(clamp(Math.round(n / 20) * 20, 80, 600)));
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._observeSizes();
    this._scheduleMeasure();
    this._startLoop();
  }

  disconnectedCallback() {
    this._stopLoop();
    if (this._measureRafId) {
      cancelAnimationFrame(this._measureRafId);
      this._measureRafId = 0;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    this._mediaReduced = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "rhythm" && newVal && Object.hasOwn(RHYTHMS, newVal)) {
      this._rhythm = newVal;
      if (this._built) {
        this._syncRhythmUI();
        this._rebuildTrails();
        this._renderFrame(true);
      }
    } else if (name === "speed") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._speed = clamp(n, 0.5, 2.0);
        if (this._built) this._syncSlidersUI();
      }
    } else if (name === "dwell") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._dwell = clamp(Math.round(n), 80, 600);
        if (this._built) {
          this._syncSlidersUI();
          this._renderFrame(true);
        }
      }
    } else if (name === "reduced-motion") {
      if (this._built) {
        this._rebuildTrails();
        this._renderFrame(true);
      }
    }
  }

  /** 公开方法 */
  play() {
    this._singleStepMode = false;
    if (!this._playing) {
      this._playing = true;
      this._lastTs = 0;
      this._syncPlayButton();
      this._announce("已开始播放光标节奏对照");
      this.dispatchEvent(new CustomEvent("dp-play-change", { detail: { playing: true }, bubbles: true, composed: true }));
    }
    this._startLoop();
  }

  pause() {
    this._singleStepMode = false;
    if (this._playing) {
      this._playing = false;
      this._syncPlayButton();
      this._announce("已暂停播放");
      this.dispatchEvent(new CustomEvent("dp-play-change", { detail: { playing: false }, bubbles: true, composed: true }));
    }
  }

  togglePlay() {
    if (this._playing && !this._singleStepMode) {
      this.pause();
    } else {
      this.play();
    }
  }

  stepNext() {
    const nextIdx = (this._stepIndex + 1) % WAYPOINTS.length;
    this._stepIndex = nextIdx;
    this._stepElapsed = 0;
    this._ghosts = [];
    this._lastStepBucket = -1;
    this._singleStepMode = true;
    this._playing = true;
    this._lastTs = 0;
    this._syncPlayButton();
    this._rebuildTrails();
    this._renderFrame(true);
    const wp = WAYPOINTS[nextIdx];
    this._announce(`单步演示动作点 ${wp.code}：${wp.label}`);
    this.dispatchEvent(new CustomEvent("dp-step", { detail: { index: nextIdx, id: wp.id, label: wp.label }, bubbles: true, composed: true }));
    this._startLoop();
  }

  jumpTo(index) {
    const idx = ((Number(index) % WAYPOINTS.length) + WAYPOINTS.length) % WAYPOINTS.length;
    this._stepIndex = idx;
    this._stepElapsed = 0;
    this._ghosts = [];
    this._lastStepBucket = -1;
    this._lastTs = 0;
    this._rebuildTrails();
    this._renderFrame(true);
    const wp = WAYPOINTS[idx];
    this._announce(`跳转到动作点 ${wp.code}：${wp.label}`);
    this.dispatchEvent(new CustomEvent("dp-step", { detail: { index: idx, id: wp.id, label: wp.label }, bubbles: true, composed: true }));
  }

  replay() {
    this._singleStepMode = false;
    this._stepIndex = 0;
    this._stepElapsed = 0;
    this._ghosts = [];
    this._lastStepBucket = -1;
    this._lastAppliedState = { linear: -1, cinema: -1 };
    this._playing = true;
    this._lastTs = 0;
    this._syncPlayButton();
    this._rebuildTrails();
    this._renderFrame(true);
    this._announce("已从头重播光标节奏对照");
    this._startLoop();
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return Boolean(this._mediaReduced && this._mediaReduced.matches);
  }

  _getSlotDuration() {
    const postHold = Math.max(180, Math.round(this._dwell * 0.72));
    return MOVE_BASE_MS + this._dwell + PRESS_MS + postHold;
  }

  _build() {
    const rhythmButtons = Object.entries(RHYTHMS)
      .map(
        ([key, item]) =>
          `<button class="seg-btn" type="button" role="tab" data-rhythm="${key}" aria-selected="${key === this._rhythm}">${item.label}</button>`
      )
      .join("");

    const stepPills = WAYPOINTS.map(
      (wp, i) => `
        <button class="step-pill" type="button" data-step-idx="${i}" aria-current="${i === 0 ? "step" : "false"}">
          <span class="step-pill-top">
            <span class="step-code">${wp.code}</span>
            <span class="step-name">${wp.label}</span>
          </span>
          <span class="step-track"><span class="step-fill" data-role="step-fill-${i}"></span></span>
        </button>
      `
    ).join("");

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <div class="toolbar">
          <div class="seg" role="tablist" aria-label="光标路径节奏">
            ${rhythmButtons}
          </div>
          <div class="actions">
            <button class="ctl-btn" type="button" data-action="toggle-play" data-primary="true" aria-pressed="true">
              <svg data-role="play-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="3.5" y="2.5" width="3.2" height="11" rx="1"></rect>
                <rect x="9.3" y="2.5" width="3.2" height="11" rx="1"></rect>
              </svg>
              <span data-role="play-label">暂停</span>
            </button>
            <button class="ctl-btn" type="button" data-action="step-next" title="单步跳到下一个动作点">
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M3.2 2.8 L9.8 8 L3.2 13.2 Z"></path>
                <rect x="11" y="3" width="2.2" height="10" rx="0.8"></rect>
              </svg>
              <span>下一步</span>
            </button>
            <button class="ctl-btn" type="button" data-action="replay" title="从头重播">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.2 7.8 A4.8 4.8 0 1 1 4.6 11.4"></path>
                <path d="M3.2 4.2 V7.8 H6.8"></path>
              </svg>
              <span>重播</span>
            </button>
          </div>
        </div>

        <div class="compare-grid">
          ${createMiniCanvasMarkup("linear")}
          ${createMiniCanvasMarkup("cinema")}
        </div>

        <div class="stepper-bar" aria-label="演示动作点">
          ${stepPills}
        </div>

        <div class="controls-row">
          <label class="slider-box">
            <span class="slider-head">
              <span class="slider-lbl">点击停顿</span>
              <span class="slider-val" data-role="dwell-val">280 ms</span>
            </span>
            <input class="slider-input" type="range" min="80" max="600" step="20" value="280" data-role="dwell-slider" aria-label="点击停顿毫秒数" />
          </label>
          <label class="slider-box">
            <span class="slider-head">
              <span class="slider-lbl">移动速度</span>
              <span class="slider-val" data-role="speed-val">1.0×</span>
            </span>
            <input class="slider-input" type="range" min="0.5" max="2.0" step="0.1" value="1.0" data-role="speed-slider" aria-label="移动速度倍率" />
          </label>
        </div>

        <div class="sr-only" aria-live="polite" data-role="live"></div>
      </div>
    `;

    this._cacheNodes();
  }

  _cacheNodes() {
    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      rhythmTabs: [...this.shadowRoot.querySelectorAll("[data-rhythm]")],
      stepPills: [...this.shadowRoot.querySelectorAll("[data-step-idx]")],
      stepFills: WAYPOINTS.map((_, i) => q(`[data-role="step-fill-${i}"]`)),
      playBtn: q('[data-action="toggle-play"]'),
      playIcon: q('[data-role="play-icon"]'),
      playLabel: q('[data-role="play-label"]'),
      stepBtn: q('[data-action="step-next"]'),
      replayBtn: q('[data-action="replay"]'),
      dwellSlider: q('[data-role="dwell-slider"]'),
      dwellVal: q('[data-role="dwell-val"]'),
      speedSlider: q('[data-role="speed-slider"]'),
      speedVal: q('[data-role="speed-val"]'),
      live: q('[data-role="live"]'),
      panes: {
        linear: this._cachePane("linear"),
        cinema: this._cachePane("cinema"),
      },
    };
  }

  _cachePane(kind) {
    const q = (sel) => this.shadowRoot.querySelector(sel);
    return {
      meta: q(`[data-role="${kind}-meta"]`),
      stage: q(`[data-role="${kind}-stage"]`),
      trail: q(`[data-role="${kind}-trail"]`),
      cursor: q(`[data-role="${kind}-cursor"]`),
      rippleRing: q(`[data-role="${kind}-ripple-ring"]`),
      rippleCore: q(`[data-role="${kind}-ripple-core"]`),
      phase: q(`[data-role="${kind}-phase"]`),
      sparkLine: q(`[data-role="${kind}-spark-line"]`),
      sparkHead: q(`[data-role="${kind}-spark-head"]`),
      badge: q(`[data-role="${kind}-badge"]`),
      scale1x: q(`[data-role="${kind}-scale-1x"]`),
      scale2x: q(`[data-role="${kind}-scale-2x"]`),
      scale3x: q(`[data-role="${kind}-scale-3x"]`),
      alphaToggle: q(`[data-role="${kind}-alpha-toggle"]`),
      fmtPng: q(`[data-role="${kind}-fmt-png"]`),
      fmtSvg: q(`[data-role="${kind}-fmt-svg"]`),
      fmtWebp: q(`[data-role="${kind}-fmt-webp"]`),
      exportBtn: q(`[data-role="${kind}-export-btn"]`),
      exportTxt: q(`[data-role="${kind}-export-txt"]`),
      targets: WAYPOINTS.map((wp) => q(`[data-target="${kind}-${wp.target}"]`)),
    };
  }

  _syncFromAttributes() {
    const r = this.getAttribute("rhythm");
    if (r && Object.hasOwn(RHYTHMS, r)) this._rhythm = r;
    const sp = Number(this.getAttribute("speed"));
    if (Number.isFinite(sp) && sp > 0) this._speed = clamp(sp, 0.5, 2.0);
    const dw = Number(this.getAttribute("dwell"));
    if (Number.isFinite(dw) && dw > 0) this._dwell = clamp(Math.round(dw), 80, 600);
    this._syncRhythmUI();
    this._syncSlidersUI();
    this._syncPlayButton();
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    const tablist = this.shadowRoot.querySelector('[role="tablist"]');
    if (tablist) {
      tablist.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-rhythm]");
        if (!btn) return;
        const val = btn.dataset.rhythm;
        if (!Object.hasOwn(RHYTHMS, val)) return;
        this._selectRhythm(val);
      }, { signal });

      tablist.addEventListener("keydown", (e) => {
        const keys = Object.keys(RHYTHMS);
        const curIdx = keys.indexOf(this._rhythm);
        let next = curIdx;
        if (e.key === "ArrowRight") next = (curIdx + 1) % keys.length;
        else if (e.key === "ArrowLeft") next = (curIdx - 1 + keys.length) % keys.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = keys.length - 1;
        else return;
        e.preventDefault();
        this._selectRhythm(keys[next]);
        const targetBtn = this._els.rhythmTabs[next];
        if (targetBtn) targetBtn.focus();
      }, { signal });
    }

    this._els.playBtn.addEventListener("click", () => this.togglePlay(), { signal });
    this._els.stepBtn.addEventListener("click", () => this.stepNext(), { signal });
    this._els.replayBtn.addEventListener("click", () => this.replay(), { signal });

    for (const pill of this._els.stepPills) {
      pill.addEventListener("click", () => {
        const idx = Number(pill.dataset.stepIdx);
        this._singleStepMode = !this._playing;
        this.jumpTo(idx);
        if (!this._playing) {
          this._singleStepMode = true;
          this._playing = true;
          this._lastTs = 0;
          this._syncPlayButton();
          this._startLoop();
        }
      }, { signal });
    }

    this._els.dwellSlider.addEventListener("input", (e) => {
      const val = clamp(Math.round(Number(e.target.value)), 80, 600);
      this._dwell = val;
      this._els.dwellVal.textContent = `${val} ms`;
      this._renderFrame(true);
      this.dispatchEvent(new CustomEvent("dp-param-change", { detail: { dwell: val, speed: this._speed }, bubbles: true, composed: true }));
    }, { signal });

    this._els.speedSlider.addEventListener("input", (e) => {
      const val = clamp(Math.round(Number(e.target.value) * 10) / 10, 0.5, 2.0);
      this._speed = val;
      this._els.speedVal.textContent = `${val.toFixed(1)}×`;
      this.dispatchEvent(new CustomEvent("dp-param-change", { detail: { dwell: this._dwell, speed: val }, bubbles: true, composed: true }));
    }, { signal });

    if (typeof window !== "undefined" && window.matchMedia) {
      this._mediaReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._mediaReduced.addEventListener("change", () => {
        this._rebuildTrails();
        this._renderFrame(true);
      }, { signal });
    }
  }

  _selectRhythm(val) {
    if (!Object.hasOwn(RHYTHMS, val)) return;
    this._rhythm = val;
    this._ghosts = [];
    this._lastStepBucket = -1;
    this.setAttribute("rhythm", val);
    this._syncRhythmUI();
    this._rebuildTrails();
    this._renderFrame(true);
    this._announce(`已切换光标路径节奏为${RHYTHMS[val].label}`);
    this.dispatchEvent(new CustomEvent("dp-rhythm-change", { detail: { rhythm: val }, bubbles: true, composed: true }));
  }

  _syncRhythmUI() {
    for (const btn of this._els.rhythmTabs) {
      const active = btn.dataset.rhythm === this._rhythm;
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    }
    const info = RHYTHMS[this._rhythm];
    this._els.panes.cinema.meta.textContent = info.badge;
    this._updateSparklinePath();
  }

  _syncSlidersUI() {
    this._els.dwellSlider.value = String(this._dwell);
    this._els.dwellVal.textContent = `${this._dwell} ms`;
    this._els.speedSlider.value = String(this._speed);
    this._els.speedVal.textContent = `${this._speed.toFixed(1)}×`;
  }

  _syncPlayButton() {
    const activePlay = this._playing && !this._singleStepMode;
    this._els.playBtn.setAttribute("aria-pressed", activePlay ? "true" : "false");
    this._els.playLabel.textContent = activePlay ? "暂停" : "播放";
    if (activePlay) {
      this._els.playIcon.innerHTML =
        '<rect x="3.5" y="2.5" width="3.2" height="11" rx="1"></rect><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"></rect>';
    } else {
      this._els.playIcon.innerHTML = '<path d="M4 2.6 L13.2 8 L4 13.4 Z"></path>';
    }
  }

  _announce(msg) {
    if (this._els && this._els.live) {
      this._els.live.textContent = msg;
    }
  }

  _observeSizes() {
    if (this._ro) this._ro.disconnect();
    if (typeof ResizeObserver === "undefined") return;
    this._ro = new ResizeObserver(() => {
      this._scheduleMeasure();
    });
    this._ro.observe(this._els.panes.linear.stage);
    this._ro.observe(this._els.panes.cinema.stage);
  }

  _scheduleMeasure() {
    if (this._measureRafId) cancelAnimationFrame(this._measureRafId);
    this._measureRafId = requestAnimationFrame(() => {
      this._measureRafId = 0;
      this._measureAll();
      this._rebuildTrails();
      this._renderFrame(true);
    });
  }

  _measureAll() {
    for (const kind of ["linear", "cinema"]) {
      const pane = this._els.panes[kind];
      const sr = pane.stage.getBoundingClientRect();
      if (sr.width < 10 || sr.height < 10) continue;
      this._home[kind] = { x: Math.round(sr.width * 0.14), y: Math.round(sr.height * 0.18) };
      this._coords[kind] = pane.targets.map((el) => {
        if (!el) return { x: sr.width * 0.5, y: sr.height * 0.5 };
        const r = el.getBoundingClientRect();
        return {
          x: r.left - sr.left + r.width * 0.5,
          y: r.top - sr.top + r.height * 0.5,
        };
      });
    }
  }

  _getSegmentEndpoints(kind, stepIdx) {
    const pts = this._coords[kind];
    if (!pts || pts.length < WAYPOINTS.length) {
      return { p0: { x: 40, y: 40 }, p1: { x: 140, y: 120 }, pc: { x: 90, y: 70 } };
    }
    const p1 = pts[stepIdx];
    const p0 = stepIdx === 0 ? pts[WAYPOINTS.length - 1] : pts[stepIdx - 1];
    const pc = computeControlPoint(p0, p1, WAYPOINTS[stepIdx].bow);
    return { p0, p1, pc };
  }

  _updateSparklinePath() {
    // 左侧固定直线
    this._els.panes.linear.sparkLine.setAttribute("d", "M 2 17 L 66 3");
    // 右侧按当前节奏画位移曲线
    const parts = [];
    const samples = 36;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const u = evalRhythmU(this._rhythm, t);
      const x = 2 + t * 64;
      const y = 17 - clamp(u, 0, 1.08) * 13.5;
      parts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    this._els.panes.cinema.sparkLine.setAttribute("d", parts.join(" "));
  }

  _rebuildTrails() {
    const reduced = this._isReducedMotion();
    for (const kind of ["linear", "cinema"]) {
      const pts = this._coords[kind];
      const svg = this._els.panes[kind].trail;
      if (!pts || pts.length < WAYPOINTS.length) {
        svg.innerHTML = "";
        continue;
      }

      // 全循环淡色底轨
      const baseSegments = [];
      for (let i = 0; i < WAYPOINTS.length; i++) {
        const { p0, p1, pc } = this._getSegmentEndpoints(kind, i);
        if (kind === "linear" || reduced) {
          baseSegments.push(`M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`);
        } else {
          baseSegments.push(`M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${pc.x.toFixed(1)} ${pc.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`);
        }
      }

      // 当前段高亮轨迹与采样刻度点
      const cur = this._getSegmentEndpoints(kind, this._stepIndex);
      const activeD =
        kind === "linear" || reduced
          ? `M ${cur.p0.x.toFixed(1)} ${cur.p0.y.toFixed(1)} L ${cur.p1.x.toFixed(1)} ${cur.p1.y.toFixed(1)}`
          : `M ${cur.p0.x.toFixed(1)} ${cur.p0.y.toFixed(1)} Q ${cur.pc.x.toFixed(1)} ${cur.pc.y.toFixed(1)} ${cur.p1.x.toFixed(1)} ${cur.p1.y.toFixed(1)}`;

      const ticks = [];
      if (!reduced) {
        const count = kind === "cinema" && this._rhythm === "stepped" ? RHYTHMS.stepped.stepsCount : 6;
        for (let k = 1; k < count; k++) {
          const frac = k / count;
          let pt;
          if (kind === "linear") {
            pt = { x: lerp(cur.p0.x, cur.p1.x, frac), y: lerp(cur.p0.y, cur.p1.y, frac) };
          } else {
            const u = evalRhythmU(this._rhythm, frac);
            pt = sampleArc(cur.p0, cur.pc, cur.p1, u);
          }
          const r = kind === "cinema" && this._rhythm === "stepped" ? 2.4 : 1.8;
          ticks.push(`<circle class="trail-tick" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}" />`);
        }
      }

      svg.innerHTML = `
        <path class="trail-base" d="${baseSegments.join(" ")}" />
        <path class="trail-active" d="${activeD}" />
        ${ticks.join("")}
        <g data-role="${kind}-ghosts"></g>
      `;
    }
  }

  _startLoop() {
    if (this._rafId) return;
    this._lastTs = 0;
    const tick = (ts) => {
      this._rafId = 0;
      if (!this.isConnected) return;
      if (this._playing) {
        if (!this._lastTs) this._lastTs = ts;
        const dt = Math.min(ts - this._lastTs, 64);
        this._lastTs = ts;
        const slot = this._getSlotDuration();
        this._stepElapsed += dt * this._speed;

        if (this._stepElapsed >= slot) {
          if (this._singleStepMode) {
            this._stepElapsed = slot - 1;
            this._playing = false;
            this._singleStepMode = false;
            this._syncPlayButton();
            this._renderFrame(false);
            return;
          }
          this._stepElapsed = this._stepElapsed % slot;
          this._stepIndex = (this._stepIndex + 1) % WAYPOINTS.length;
          this._ghosts = [];
          this._lastStepBucket = -1;
          this._rebuildTrails();
        }
        this._renderFrame(false);
        this._rafId = requestAnimationFrame(tick);
      } else {
        this._renderFrame(false);
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  /** 将画布内 4 个迷你控件同步到“已执行完 completedStage 步”的状态（-1 表示初始态） */
  _applyMiniAppState(kind, completedStage) {
    if (this._lastAppliedState[kind] === completedStage) return;
    this._lastAppliedState[kind] = completedStage;
    const p = this._els.panes[kind];
    const hasScale2x = completedStage >= 0;
    const hasAlpha = completedStage >= 1;
    const hasSvg = completedStage >= 2;
    const hasExport = completedStage >= 3;

    p.scale1x.dataset.active = hasScale2x ? "false" : "true";
    p.scale2x.dataset.active = hasScale2x ? "true" : "false";
    p.alphaToggle.dataset.on = hasAlpha ? "true" : "false";
    p.fmtPng.dataset.active = hasSvg ? "false" : "true";
    p.fmtSvg.dataset.active = hasSvg ? "true" : "false";
    p.exportBtn.dataset.done = hasExport ? "true" : "false";
    p.exportTxt.textContent = hasExport ? "已导出 ✓" : "导出成图";

    if (completedStage < 0) {
      p.badge.textContent = "待命";
      p.badge.dataset.done = "false";
    } else {
      p.badge.textContent = WAYPOINTS[completedStage].status;
      p.badge.dataset.done = hasExport ? "true" : "false";
    }
  }

  _setTargetFeedback(kind, activeIdx, hovered, pressed) {
    const targets = this._els.panes[kind].targets;
    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      if (!el) continue;
      el.dataset.hovered = i === activeIdx && hovered ? "true" : "false";
      el.dataset.pressed = i === activeIdx && pressed ? "true" : "false";
    }
  }

  _renderFrame(forceSync) {
    if (!this._coords.linear.length || !this._coords.cinema.length) return;
    const reduced = this._isReducedMotion();
    const slot = this._getSlotDuration();
    const elapsed = clamp(this._stepElapsed, 0, slot);
    const stepFrac = elapsed / slot;
    const idx = this._stepIndex;
    const prevCompleted = idx - 1;

    // 同步顶部/底部步进指示条
    for (let i = 0; i < WAYPOINTS.length; i++) {
      const pill = this._els.stepPills[i];
      const fill = this._els.stepFills[i];
      pill.setAttribute("aria-current", i === idx ? "step" : "false");
      let pct = 0.001;
      if (i < idx) pct = 1;
      else if (i === idx) pct = Math.max(0.02, stepFrac);
      fill.style.transform = `scaleX(${pct.toFixed(3)})`;
    }

    // ---------- 1. 左侧：普通匀速直线 ----------
    const linSeg = this._getSegmentEndpoints("linear", idx);
    const linMoveEnd = 0.86;
    const linProgress = clamp(stepFrac / linMoveEnd, 0, 1);
    const linPos = reduced
      ? (stepFrac < 0.35 ? linSeg.p0 : linSeg.p1)
      : { x: lerp(linSeg.p0.x, linSeg.p1.x, linProgress), y: lerp(linSeg.p0.y, linSeg.p1.y, linProgress) };
    const linClicked = stepFrac >= linMoveEnd;

    this._els.panes.linear.cursor.style.transform = `translate3d(${linPos.x.toFixed(1)}px, ${linPos.y.toFixed(1)}px, 0)`;
    this._applyMiniAppState("linear", linClicked ? idx : prevCompleted);
    this._setTargetFeedback("linear", idx, false, false);

    // 左侧底栏曲线游标
    const linSparkX = 2 + linProgress * 64;
    const linSparkY = 17 - linProgress * 14;
    this._els.panes.linear.sparkHead.setAttribute("cx", linSparkX.toFixed(1));
    this._els.panes.linear.sparkHead.setAttribute("cy", linSparkY.toFixed(1));
    this._els.panes.linear.phase.textContent = linClicked ? "瞬切状态 · 立刻离开" : "匀速滑行 · 无停顿";

    // ---------- 2. 右侧：电影感节奏光标 ----------
    const cinSeg = this._getSegmentEndpoints("cinema", idx);
    const moveEndMs = MOVE_BASE_MS;
    const dwellEndMs = moveEndMs + this._dwell;
    const pressEndMs = dwellEndMs + PRESS_MS;

    let cinPos = cinSeg.p1;
    let cinScale = 1;
    let cinTilt = 0;
    let isHovered = false;
    let isPressed = false;
    let cinCommitted = false;
    let phaseLabel = "停留确认";
    let moveProg = 1;

    if (elapsed < moveEndMs) {
      moveProg = elapsed / moveEndMs;
      if (reduced) {
        cinPos = moveProg < 0.5 ? cinSeg.p0 : cinSeg.p1;
      } else {
        const u = evalRhythmU(this._rhythm, moveProg);
        cinPos = sampleArc(cinSeg.p0, cinSeg.pc, cinSeg.p1, u);

        // 阶梯跳格模式记录离散落点，供渐隐步进点渲染
        if (this._rhythm === "stepped") {
          const bucket = Math.floor(moveProg * RHYTHMS.stepped.stepsCount);
          if (bucket !== this._lastStepBucket && bucket > 0) {
            this._lastStepBucket = bucket;
            this._ghosts.push({ x: cinPos.x, y: cinPos.y, born: elapsed });
            if (this._ghosts.length > 5) this._ghosts.shift();
          }
        } else if (this._prevCinemaPos && !forceSync) {
          const vx = cinPos.x - this._prevCinemaPos.x;
          cinTilt = clamp(vx * 0.55, -6, 6);
        }
      }
      phaseLabel = this._rhythm === "stepped" ? "阶梯跳格" : this._rhythm === "snappy" ? "极速狙击" : "微弧缓动";
    } else if (elapsed < dwellEndMs) {
      // 落点悬停停顿：先让视线锁定目标
      cinPos = cinSeg.p1;
      isHovered = true;
      phaseLabel = `落点停顿 ${this._dwell}ms`;
    } else if (elapsed < pressEndMs) {
      // 点击下压 + 压感波纹
      cinPos = cinSeg.p1;
      const pFrac = (elapsed - dwellEndMs) / PRESS_MS;
      const pressDepth = Math.sin(pFrac * Math.PI);
      cinScale = reduced ? 1 : 1 - 0.16 * pressDepth;
      isHovered = true;
      isPressed = !reduced && pFrac < 0.72;
      cinCommitted = pFrac >= 0.42;
      phaseLabel = "点击压感波纹";
    } else {
      // 确认停留
      cinPos = cinSeg.p1;
      cinCommitted = true;
      isHovered = elapsed < pressEndMs + 90;
      phaseLabel = "落点确认";
    }

    this._prevCinemaPos = cinPos;
    const cinCursor = this._els.panes.cinema.cursor;
    cinCursor.dataset.clicking = isPressed ? "true" : "false";
    cinCursor.style.transform = `translate3d(${cinPos.x.toFixed(1)}px, ${cinPos.y.toFixed(1)}px, 0) rotate(${cinTilt.toFixed(1)}deg) scale(${cinScale.toFixed(3)})`;

    this._applyMiniAppState("cinema", cinCommitted ? idx : prevCompleted);
    this._setTargetFeedback("cinema", idx, isHovered, isPressed);

    // 压感双层波纹（点击起 340ms 内平滑扩散淡出）
    const rippleRing = this._els.panes.cinema.rippleRing;
    const rippleCore = this._els.panes.cinema.rippleCore;
    const rippleAge = elapsed - dwellEndMs;
    const rippleDur = 340;
    if (!reduced && rippleAge >= 0 && rippleAge <= rippleDur) {
      const rp = rippleAge / rippleDur;
      const easedRp = easeOutCubic(rp);
      const ringScale = 0.38 + easedRp * 1.15;
      const ringOpacity = (1 - rp) * 0.82;
      rippleRing.style.opacity = ringOpacity.toFixed(3);
      rippleRing.style.transform = `translate3d(${cinSeg.p1.x.toFixed(1)}px, ${cinSeg.p1.y.toFixed(1)}px, 0) scale(${ringScale.toFixed(3)})`;

      const coreScale = 0.45 + easedRp * 0.85;
      const coreOpacity = Math.max(0, 1 - rp * 1.6) * 0.35;
      rippleCore.style.opacity = coreOpacity.toFixed(3);
      rippleCore.style.transform = `translate3d(${cinSeg.p1.x.toFixed(1)}px, ${cinSeg.p1.y.toFixed(1)}px, 0) scale(${coreScale.toFixed(3)})`;
    } else {
      rippleRing.style.opacity = "0";
      rippleCore.style.opacity = "0";
    }

    // 阶梯跳格渐隐点迹
    const ghostGroup = this._els.panes.cinema.trail.querySelector('[data-role="cinema-ghosts"]');
    if (ghostGroup) {
      if (!reduced && this._rhythm === "stepped" && this._ghosts.length) {
        const circles = [];
        for (const g of this._ghosts) {
          const age = elapsed - g.born;
          if (age < 0 || age > 420) continue;
          const alpha = (1 - age / 420) * 0.52;
          const rad = 3.2 - (age / 420) * 1.2;
          circles.push(`<circle class="trail-ghost" cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${rad.toFixed(1)}" fill-opacity="${alpha.toFixed(2)}" />`);
        }
        ghostGroup.innerHTML = circles.join("");
      } else if (ghostGroup.childNodes.length) {
        ghostGroup.innerHTML = "";
      }
    }

    // 右侧底栏曲线游标与当前节拍
    const cinSparkU = evalRhythmU(this._rhythm, moveProg);
    const cinSparkX = 2 + moveProg * 64;
    const cinSparkY = 17 - clamp(cinSparkU, 0, 1.08) * 13.5;
    this._els.panes.cinema.sparkHead.setAttribute("cx", cinSparkX.toFixed(1));
    this._els.panes.cinema.sparkHead.setAttribute("cy", cinSparkY.toFixed(1));

    const phaseEl = this._els.panes.cinema.phase;
    phaseEl.textContent = "";
    const strong = document.createElement("strong");
    strong.textContent = phaseLabel;
    phaseEl.appendChild(strong);
    phaseEl.appendChild(document.createTextNode(` · ${RHYTHMS[this._rhythm].short}`));
  }
}

if (!customElements.get("dp-step-cursor-demo")) {
  customElements.define("dp-step-cursor-demo", DpStepCursorDemo);
}
