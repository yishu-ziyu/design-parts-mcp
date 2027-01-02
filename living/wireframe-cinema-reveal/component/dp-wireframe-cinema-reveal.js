// dp-wireframe-cinema-reveal.js — 零依赖原生 Web Component
// 电影感四幕线框揭示：构造网格 → SVG 线框逐笔勾勒 → 中心光影体积晕染 → 镜头回正落定为可交互产品工作台

const DURATION_MS = 3800;

const CAMERAS = Object.freeze({
  dolly: { label: "推轨", title: "推轨运镜", rx: 32, ry: -22, rz: 7, tx: -10, ty: 12, scaleMin: 0.86, wireLift: 16, mode: "dolly" },
  orbit: { label: "环绕", title: "环绕摇臂", rx: 26, ry: 30, rz: -8, tx: 14, ty: 8, scaleMin: 0.85, wireLift: 22, mode: "orbit" },
  blueprint: { label: "俯冲", title: "正交俯冲", rx: 42, ry: 0, rz: -14, tx: 0, ty: 16, scaleMin: 0.84, wireLift: 18, mode: "blueprint" },
});

const ACTS = Object.freeze({
  grid: { index: 1, key: "grid", tag: "01", label: "构造网格", target: 14, desc: "第一幕 · 三维透视网格与尺寸十字标" },
  wireframe: { index: 2, key: "wireframe", tag: "02", label: "线框勾勒", target: 40, desc: "第二幕 · SVG 矢量线框逐笔绘制骨架" },
  bloom: { index: 3, key: "bloom", tag: "03", label: "晕染叠合", target: 65, desc: "第三幕 · 光影体积由中心向外晕染叠合" },
  settled: { index: 4, key: "settled", tag: "04", label: "落定工作台", target: 100, desc: "第四幕 · 镜头回正为可交互工作台卡片" },
});

const ACT_LIST = [ACTS.grid, ACTS.wireframe, ACTS.bloom, ACTS.settled];

const PIPELINE_NODES = Object.freeze({
  geo: { name: "几何构建", ms: "2.4 ms", load: "38%", note: "顶点法线与倒角圆弧采样完成", cx: 46, cy: 52 },
  wire: { name: "线框采样", ms: "1.9 ms", load: "54%", note: "矢量路径按等弧长步进输出", cx: 148, cy: 36 },
  shade: { name: "光影合成", ms: "4.8 ms", load: "82%", note: "中心径向波面与双层环境遮蔽混合", cx: 256, cy: 22 },
  aa: { name: "抗锯齿输出", ms: "2.3 ms", load: "94%", note: "4× MSAA 合成落帧 · 60fps 稳定", cx: 364, cy: 28 },
});

const MATERIAL_FLAGS = Object.freeze({
  specular: { label: "边缘高光", meta: "Fresnel 1.45" },
  depth: { label: "景深散焦", meta: "f/2.8 柔焦" },
  gamut: { label: "广色域 P3", meta: "10-bit 渲染" },
});

const INSPECT_ITEMS = Object.freeze({
  align: { label: "矢量线框与实面对齐", badge: "0.0px 偏差" },
  contrast: { label: "双主题对比度核验", badge: "7.4:1 AAA" },
  motion: { label: "减弱动效平面直达", badge: "已适配" },
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const band = (p, a, b) => clamp((p - a) / Math.max(0.0001, b - a), 0, 1);
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const smoothstep = (a, b, x) => {
  const t = band(x, a, b);
  return t * t * (3 - 2 * t);
};

function getActForProgress(pct) {
  if (pct < 24) return ACTS.grid;
  if (pct < 52) return ACTS.wireframe;
  if (pct < 85) return ACTS.bloom;
  return ACTS.settled;
}

const CSS = `
  :host {
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f4f4f2);
    --_ink: var(--dp-ink, #141416);
    --_muted: var(--dp-muted, #686873);
    --_accent: var(--dp-accent, #2563eb);
    --_line: var(--dp-line, rgba(20, 20, 22, 0.12));
    --_radius: var(--dp-radius, 16px);
    --_font: var(--dp-font, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif);
    --_mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;

    --_accent-soft: color-mix(in srgb, var(--_accent) 13%, transparent);
    --_accent-mid: color-mix(in srgb, var(--_accent) 32%, transparent);
    --_accent-glow: color-mix(in srgb, var(--_accent) 52%, transparent);
    --_grid-line: color-mix(in srgb, var(--_ink) 11%, transparent);
    --_grid-accent: color-mix(in srgb, var(--_accent) 34%, transparent);
    --_stage-bg: color-mix(in srgb, var(--_surface-subtle) 86%, var(--_surface));
    --_card-shadow: 0 22px 48px -22px color-mix(in srgb, var(--_ink) 28%, transparent), 0 4px 14px -4px color-mix(in srgb, var(--_ink) 12%, transparent);

    display: block;
    width: 100%;
    max-width: 780px;
    box-sizing: border-box;
    font-family: var(--_font);
    color: var(--_ink);
    -webkit-font-smoothing: antialiased;
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #15171c);
    --_surface-subtle: var(--dp-surface-subtle, #1e2128);
    --_ink: var(--dp-ink, #f2f4f8);
    --_muted: var(--dp-muted, #949aa8);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(242, 244, 248, 0.14));
    --_grid-line: color-mix(in srgb, var(--_ink) 13%, transparent);
    --_stage-bg: color-mix(in srgb, var(--_surface-subtle) 82%, #0c0d10);
    --_card-shadow: 0 28px 60px -24px rgba(0, 0, 0, 0.65), 0 4px 16px -4px rgba(0, 0, 0, 0.42);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    width: 100%;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    box-shadow: 0 12px 32px -20px color-mix(in srgb, var(--_ink) 18%, transparent);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  /* 顶部电影场记条 */
  .hud-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--_line);
    background: var(--_surface);
    flex-wrap: wrap;
  }

  .hud-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .hud-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--_accent);
    box-shadow: 0 0 0 3px var(--_accent-soft);
    flex-shrink: 0;
  }

  .hud-title {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--_ink);
    white-space: nowrap;
  }

  .act-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    font-size: 11px;
    font-weight: 500;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .act-badge strong {
    color: var(--_accent);
    font-family: var(--_mono);
    font-weight: 600;
  }

  /* 三档运镜切换 */
  .cam-switch {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: calc(var(--_radius) * 0.6);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
  }

  .cam-btn {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--_muted);
    font-family: var(--_font);
    font-size: 12px;
    font-weight: 500;
    padding: 4px 10px;
    border-radius: calc(var(--_radius) * 0.45);
    cursor: pointer;
    transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
    white-space: nowrap;
  }

  .cam-btn[aria-pressed="true"] {
    background: var(--_surface);
    color: var(--_ink);
    box-shadow: 0 1px 3px color-mix(in srgb, var(--_ink) 12%, transparent);
  }

  .cam-btn:active {
    transform: scale(0.96);
  }

  /* 3D 透视电影视口 */
  .cinema-viewport {
    position: relative;
    width: 100%;
    padding: 28px 24px 30px;
    background:
      radial-gradient(ellipse 72% 62% at 50% 48%, var(--_accent-soft) 0%, transparent 72%),
      var(--_stage-bg);
    perspective: 1100px;
    perspective-origin: 50% 48%;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 410px;
  }

  .viewport-corner {
    position: absolute;
    width: 14px;
    height: 14px;
    pointer-events: none;
    border-color: color-mix(in srgb, var(--_ink) 22%, transparent);
    border-style: solid;
    border-width: 0;
  }
  .vc-tl { top: 10px; left: 10px; border-top-width: 1.5px; border-left-width: 1.5px; }
  .vc-tr { top: 10px; right: 10px; border-top-width: 1.5px; border-right-width: 1.5px; }
  .vc-bl { bottom: 10px; left: 10px; border-bottom-width: 1.5px; border-left-width: 1.5px; }
  .vc-br { bottom: 10px; right: 10px; border-bottom-width: 1.5px; border-right-width: 1.5px; }

  .cinema-viewport:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: -2px;
  }

  .hud-telemetry {
    position: absolute;
    top: 10px;
    right: 28px;
    font-family: var(--_mono);
    font-size: 10px;
    letter-spacing: 0.04em;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    pointer-events: none;
    opacity: 0.82;
  }

  /* 3D 相机骨架 */
  .camera-rig {
    position: relative;
    width: 100%;
    max-width: 680px;
    transform-style: preserve-3d;
    will-change: transform;
  }

  /* 第一层：三维发光构造网格与尺寸十字标 */
  .layer-grid {
    position: absolute;
    inset: -26px -32px;
    transform: translateZ(-24px);
    pointer-events: none;
    overflow: hidden;
    border-radius: calc(var(--_radius) + 6px);
  }

  .grid-svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .grid-scanline {
    position: absolute;
    left: 0;
    right: 0;
    height: 36px;
    top: 0;
    background: linear-gradient(
      180deg,
      transparent 0%,
      color-mix(in srgb, var(--_accent) 20%, transparent) 50%,
      color-mix(in srgb, var(--_accent) 55%, transparent) 52%,
      transparent 100%
    );
    will-change: transform, opacity;
  }

  /* 第二层：光影体积晕染与真实可交互产品工作台 */
  .layer-solid {
    position: relative;
    z-index: 2;
    width: 100%;
    border-radius: var(--_radius);
    background: var(--_surface);
    border: 1px solid var(--_line);
    box-shadow: var(--_card-shadow);
    overflow: hidden;
    transform: translateZ(0px);
    will-change: clip-path, opacity;
  }

  .layer-solid[data-locked="true"] {
    pointer-events: none;
  }

  /* 中心扩散光环波面 */
  .bloom-wave {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    border-radius: var(--_radius);
    overflow: hidden;
    transform: translateZ(4px);
  }

  .bloom-ring {
    position: absolute;
    left: 50%;
    top: 48%;
    width: 740px;
    height: 740px;
    margin-left: -370px;
    margin-top: -370px;
    border-radius: 50%;
    border: 2px solid var(--_accent);
    background: radial-gradient(
      circle,
      transparent 56%,
      color-mix(in srgb, var(--_accent) 22%, transparent) 68%,
      color-mix(in srgb, var(--_accent) 6%, transparent) 78%,
      transparent 82%
    );
    box-shadow: 0 0 28px var(--_accent-glow), inset 0 0 24px var(--_accent-soft);
    will-change: transform, opacity;
  }

  .specular-sweep {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
    overflow: hidden;
    border-radius: var(--_radius);
  }

  .specular-beam {
    position: absolute;
    top: -35%;
    bottom: -35%;
    width: 48%;
    background: linear-gradient(
      108deg,
      transparent 0%,
      transparent 22%,
      color-mix(in srgb, var(--_surface) 22%, transparent) 44%,
      color-mix(in srgb, var(--_accent) 18%, transparent) 52%,
      transparent 78%,
      transparent 100%
    );
    will-change: transform, opacity;
  }

  /* 第三层：悬浮 SVG 线框骨架 */
  .layer-wire {
    position: absolute;
    inset: 0;
    z-index: 5;
    pointer-events: none;
    transform: translateZ(var(--_wire-z, 0px));
    will-change: transform, opacity;
    overflow: hidden;
    border-radius: var(--_radius);
  }

  .wire-svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .wire-narrow {
    display: none;
  }

  .wf-stroke {
    fill: none;
    stroke: var(--_accent);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 102;
    stroke-dashoffset: calc(102 - var(--_draw, 0) * 102);
  }

  .wf-frame { --_draw: var(--_p-frame, 0); stroke-width: 1.5; }
  .wf-nav { --_draw: var(--_p-nav, 0); stroke-width: 1.15; opacity: 0.9; }
  .wf-main { --_draw: var(--_p-main, 0); stroke-width: 1.25; }
  .wf-detail {
    --_draw: var(--_p-detail, 0);
    stroke-width: 1;
    stroke: color-mix(in srgb, var(--_ink) 52%, var(--_accent));
    opacity: 0.85;
  }

  .wf-fill-tint {
    fill: var(--_accent-soft);
    opacity: var(--_p-nav, 0);
  }

  .wf-nodes {
    opacity: var(--_p-detail, 0);
  }

  .wf-label {
    font-family: var(--_mono);
    font-size: 9px;
    fill: var(--_accent);
    opacity: var(--_p-detail, 0);
  }

  /* ===== 真实可交互产品工作台卡片 ===== */
  .wb-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
    border-bottom: 1px solid var(--_line);
    background: var(--_surface);
  }

  .wb-brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .wb-dots {
    display: inline-flex;
    gap: 5px;
    flex-shrink: 0;
  }

  .wb-dots i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--_ink) 20%, transparent);
    display: block;
  }

  .wb-dots i:first-child {
    background: var(--_accent);
  }

  .wb-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .wb-ver {
    font-family: var(--_mono);
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 999px;
    background: var(--_surface-subtle);
    color: var(--_muted);
    border: 1px solid var(--_line);
    flex-shrink: 0;
  }

  .wb-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .wb-status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
  }

  .wb-status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--_accent);
  }

  .wb-pulse-btn {
    appearance: none;
    border: 1px solid transparent;
    background: var(--_accent);
    color: var(--_surface);
    font-family: var(--_font);
    font-size: 11px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: calc(var(--_radius) * 0.5);
    cursor: pointer;
    transition: opacity 150ms ease-out, transform 120ms ease-out;
    white-space: nowrap;
  }

  .wb-pulse-btn:active {
    transform: scale(0.96);
  }

  .wb-body {
    display: grid;
    grid-template-columns: 152px minmax(0, 1fr);
    min-height: 288px;
  }

  .wb-sidebar {
    padding: 12px 10px;
    border-right: 1px solid var(--_line);
    background: var(--_surface-subtle);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .wb-nav-label {
    font-family: var(--_mono);
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--_muted);
    padding: 2px 8px 4px;
  }

  .wb-tab {
    appearance: none;
    border: 1px solid transparent;
    background: transparent;
    color: var(--_muted);
    font-family: var(--_font);
    font-size: 12px;
    font-weight: 500;
    padding: 7px 10px;
    border-radius: calc(var(--_radius) * 0.5);
    text-align: left;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    transition: background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out;
  }

  .wb-tab[aria-selected="true"] {
    background: var(--_surface);
    color: var(--_ink);
    border-color: var(--_line);
    box-shadow: 0 1px 3px color-mix(in srgb, var(--_ink) 8%, transparent);
  }

  .wb-tab-idx {
    font-family: var(--_mono);
    font-size: 10px;
    color: var(--_accent);
    opacity: 0.85;
  }

  .wb-side-card {
    margin-top: auto;
    padding: 9px 10px;
    border-radius: calc(var(--_radius) * 0.55);
    background: var(--_surface);
    border: 1px solid var(--_line);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .wb-side-k {
    font-size: 10px;
    color: var(--_muted);
  }

  .wb-side-v {
    font-family: var(--_mono);
    font-size: 13px;
    font-weight: 600;
    color: var(--_ink);
    font-variant-numeric: tabular-nums;
  }

  .wb-main {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: var(--_surface);
    min-width: 0;
  }

  .wb-panel[hidden] {
    display: none;
  }

  .kpi-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .kpi-card {
    padding: 9px 10px;
    border-radius: calc(var(--_radius) * 0.55);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .kpi-k {
    font-size: 11px;
    color: var(--_muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .kpi-v {
    font-size: 15px;
    font-weight: 700;
    color: var(--_ink);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }

  .kpi-v em {
    font-style: normal;
    font-size: 11px;
    font-weight: 500;
    color: var(--_accent);
    margin-left: 3px;
  }

  /* 交互波形与节点卡片 */
  .wave-box {
    position: relative;
    padding: 10px 12px;
    border-radius: calc(var(--_radius) * 0.6);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .wave-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    color: var(--_muted);
  }

  .wave-head strong {
    color: var(--_ink);
    font-weight: 600;
  }

  .wave-svg {
    width: 100%;
    height: 66px;
    display: block;
  }

  .node-strip {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }

  .node-pill {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_muted);
    font-family: var(--_font);
    font-size: 11px;
    font-weight: 500;
    padding: 5px 6px;
    border-radius: calc(var(--_radius) * 0.45);
    cursor: pointer;
    text-align: center;
    transition: border-color 150ms ease-out, color 150ms ease-out, background-color 150ms ease-out;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .node-pill[aria-pressed="true"] {
    border-color: var(--_accent);
    background: var(--_accent-soft);
    color: var(--_ink);
    font-weight: 600;
  }

  .node-readout {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    color: var(--_muted);
    padding-top: 2px;
    flex-wrap: wrap;
  }

  .node-readout strong {
    color: var(--_ink);
  }

  .pulse-bar {
    height: 3px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--_ink) 10%, transparent);
    overflow: hidden;
    position: relative;
  }

  .pulse-fill {
    height: 100%;
    width: 100%;
    border-radius: 999px;
    background: var(--_accent);
    transform-origin: left center;
    transform: scaleX(0.72);
    transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .wb-main[data-pulsing="true"] .pulse-fill {
    transform: scaleX(1);
  }

  /* 材质参数面板 */
  .mat-list, .chk-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .mat-row, .chk-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 11px;
    border-radius: calc(var(--_radius) * 0.55);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
  }

  .mat-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .mat-name {
    font-size: 12px;
    font-weight: 600;
    color: var(--_ink);
  }

  .mat-meta {
    font-family: var(--_mono);
    font-size: 10px;
    color: var(--_muted);
  }

  .mini-switch {
    appearance: none;
    width: 34px;
    height: 20px;
    border-radius: 999px;
    border: 1px solid var(--_line);
    background: var(--_surface);
    position: relative;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 180ms ease-out, border-color 180ms ease-out;
  }

  .mini-switch::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--_muted);
    transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease-out;
  }

  .mini-switch[aria-checked="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
  }

  .mini-switch[aria-checked="true"]::after {
    transform: translateX(14px);
    background: var(--_surface);
  }

  .mat-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 11px;
    border-radius: calc(var(--_radius) * 0.5);
    border: 1px dashed var(--_line);
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
  }

  .mat-summary strong {
    color: var(--_accent);
    font-family: var(--_mono);
  }

  /* 发布检视面板 */
  .chk-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_muted);
    width: 22px;
    height: 22px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out;
  }

  .chk-btn[aria-checked="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
    color: var(--_surface);
  }

  .chk-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }

  .chk-badge {
    font-family: var(--_mono);
    font-size: 10px;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--_surface);
    border: 1px solid var(--_line);
    color: var(--_muted);
    flex-shrink: 0;
  }

  /* ===== 底部电影时间轴控制坞 ===== */
  .timeline-dock {
    padding: 12px 16px 14px;
    border-top: 1px solid var(--_line);
    background: var(--_surface);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .dock-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .transport {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .icon-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    font-family: var(--_font);
    font-size: 12px;
    font-weight: 500;
    padding: 5px 10px;
    border-radius: calc(var(--_radius) * 0.5);
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
  }

  .icon-btn.primary {
    background: var(--_accent);
    border-color: var(--_accent);
    color: var(--_surface);
  }

  .icon-btn:active {
    transform: scale(0.96);
  }

  .act-pills {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .act-pill {
    appearance: none;
    border: 1px solid var(--_line);
    background: transparent;
    color: var(--_muted);
    font-family: var(--_font);
    font-size: 11px;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 999px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out;
  }

  .act-pill span {
    font-family: var(--_mono);
    font-size: 10px;
    opacity: 0.72;
  }

  .act-pill[aria-current="step"] {
    background: var(--_accent-soft);
    border-color: var(--_accent);
    color: var(--_ink);
    font-weight: 600;
  }

  .act-pill[aria-current="step"] span {
    color: var(--_accent);
    opacity: 1;
  }

  .scrubber-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
  }

  .scrubber-wrap {
    position: relative;
    height: 26px;
    display: flex;
    align-items: center;
  }

  .scrubber-track {
    position: absolute;
    left: 0;
    right: 0;
    height: 8px;
    border-radius: 999px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    overflow: hidden;
    display: grid;
    grid-template-columns: 24% 28% 33% 15%;
  }

  .track-seg {
    height: 100%;
    border-right: 1px solid var(--_line);
  }
  .track-seg:last-child { border-right: 0; }

  .scrubber-fill {
    position: absolute;
    left: 0;
    height: 8px;
    border-radius: 999px;
    background: linear-gradient(90deg, color-mix(in srgb, var(--_accent) 72%, transparent), var(--_accent));
    pointer-events: none;
    width: var(--_pct, 0%);
  }

  .scrubber-input {
    position: relative;
    z-index: 2;
    width: 100%;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: ew-resize;
    height: 26px;
  }

  .scrubber-input::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--_surface);
    border: 2.5px solid var(--_accent);
    box-shadow: 0 2px 6px color-mix(in srgb, var(--_ink) 26%, transparent);
    cursor: grab;
  }

  .scrubber-input::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--_surface);
    border: 2.5px solid var(--_accent);
    box-shadow: 0 2px 6px color-mix(in srgb, var(--_ink) 26%, transparent);
    cursor: grab;
  }

  .timecode {
    font-family: var(--_mono);
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .timecode strong {
    color: var(--_ink);
    font-weight: 600;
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

  /* 焦点可见 */
  .cam-btn:focus-visible,
  .icon-btn:focus-visible,
  .act-pill:focus-visible,
  .wb-tab:focus-visible,
  .node-pill:focus-visible,
  .wb-pulse-btn:focus-visible,
  .mini-switch:focus-visible,
  .chk-btn:focus-visible,
  .scrubber-input:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .cam-btn:hover {
      color: var(--_ink);
    }
    .icon-btn:hover {
      border-color: color-mix(in srgb, var(--_ink) 28%, transparent);
    }
    .icon-btn.primary:hover {
      opacity: 0.92;
    }
    .act-pill:hover {
      color: var(--_ink);
      border-color: color-mix(in srgb, var(--_accent) 46%, transparent);
    }
    .wb-tab:hover {
      color: var(--_ink);
      background: color-mix(in srgb, var(--_surface) 60%, transparent);
    }
    .node-pill:hover {
      border-color: color-mix(in srgb, var(--_accent) 55%, transparent);
      color: var(--_ink);
    }
    .wb-pulse-btn:hover {
      opacity: 0.9;
    }
  }

  /* 窄屏与 366px 移动端适配 */
  @media (max-width: 560px) {
    .hud-bar {
      padding: 10px 12px;
      gap: 8px;
    }
    .cinema-viewport {
      padding: 18px 12px 20px;
      min-height: 400px;
    }
    .cinema-viewport:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: -2px;
  }

  .hud-telemetry {
      display: none;
    }
    .layer-grid {
      inset: -14px -10px;
    }
    .wire-wide {
      display: none;
    }
    .wire-narrow {
      display: block;
    }
    .wb-header {
      padding: 10px 11px;
    }
    .wb-ver, .wb-status {
      display: none;
    }
    .wb-body {
      grid-template-columns: minmax(0, 1fr);
      min-height: 0;
    }
    .wb-sidebar {
      border-right: 0;
      border-bottom: 1px solid var(--_line);
      flex-direction: row;
      padding: 8px 10px;
      gap: 4px;
    }
    .wb-nav-label, .wb-side-card {
      display: none;
    }
    .wb-tab {
      flex: 1 1 0;
      justify-content: center;
      padding: 6px 6px;
      font-size: 11px;
    }
    .wb-tab-idx {
      display: none;
    }
    .wb-main {
      padding: 11px 11px 12px;
      gap: 10px;
    }
    .kpi-row {
      gap: 6px;
    }
    .kpi-card {
      padding: 7px 8px;
    }
    .kpi-v {
      font-size: 13px;
    }
    .node-strip {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .timeline-dock {
      padding: 10px 12px 12px;
      gap: 8px;
    }
    .act-pill {
      padding: 3px 7px;
      font-size: 10px;
    }
  }

  /* 减弱动效 */
  :host([reduced-motion]) *,
  :host([reduced-motion]) *::before,
  :host([reduced-motion]) *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
    }
  }
`;

function buildTemplate() {
  return `
    <style>${CSS}</style>
    <div class="shell">
      <div class="hud-bar">
        <div class="hud-left">
          <span class="hud-dot" aria-hidden="true"></span>
          <span class="hud-title">Lumen Rig · 电影线框揭示</span>
          <span class="act-badge" data-el="actBadge"><strong data-el="actTag">01</strong><span data-el="actName">构造网格</span></span>
        </div>
        <div class="cam-switch" role="group" aria-label="运镜风格">
          <button type="button" class="cam-btn" data-cam="dolly" aria-pressed="true">推轨</button>
          <button type="button" class="cam-btn" data-cam="orbit" aria-pressed="false">环绕</button>
          <button type="button" class="cam-btn" data-cam="blueprint" aria-pressed="false">俯冲</button>
        </div>
      </div>

      <div class="cinema-viewport" data-dp-clip-ok="1" data-el="viewport" tabindex="0" role="region" aria-label="电影线框揭示舞台，按空格播放或暂停，左右方向键调节进度，数字键 1 到 4 切换幕次">
        <span class="viewport-corner vc-tl" aria-hidden="true"></span>
        <span class="viewport-corner vc-tr" aria-hidden="true"></span>
        <span class="viewport-corner vc-bl" aria-hidden="true"></span>
        <span class="viewport-corner vc-br" aria-hidden="true"></span>
        <div class="hud-telemetry" data-el="camReadout" aria-hidden="true">RX 32° · RY -22° · Z +0px</div>

        <div class="camera-rig" data-el="rig">
          <!-- 第一幕：三维构造网格与尺寸十字标 -->
          <div class="layer-grid" data-dp-clip-ok="1" data-el="layerGrid" aria-hidden="true">
            <svg class="grid-svg" viewBox="0 0 744 420" preserveAspectRatio="none">
              <defs>
                <pattern id="dpWcrGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--_grid-line)" stroke-width="1"/>
                </pattern>
                <pattern id="dpWcrGridMajor" width="96" height="96" patternUnits="userSpaceOnUse">
                  <rect width="96" height="96" fill="url(#dpWcrGrid)"/>
                  <path d="M 96 0 L 0 0 0 96" fill="none" stroke="var(--_grid-accent)" stroke-width="1"/>
                </pattern>
              </defs>
              <rect x="0" y="0" width="744" height="420" fill="url(#dpWcrGridMajor)"/>
              <!-- 四角注册十字标与外缘尺寸标尺 -->
              <g stroke="var(--_accent)" stroke-width="1.2" opacity="0.85">
                <path d="M20 26 h12 M26 20 v12"/>
                <path d="M712 26 h12 M718 20 v12"/>
                <path d="M20 394 h12 M26 388 v12"/>
                <path d="M712 394 h12 M718 388 v12"/>
                <line x1="34" y1="14" x2="710" y2="14" stroke-dasharray="3 4" opacity="0.65"/>
                <line x1="14" y1="34" x2="14" y2="386" stroke-dasharray="3 4" opacity="0.65"/>
              </g>
              <text x="352" y="11" fill="var(--_accent)" font-family="ui-monospace, monospace" font-size="9" text-anchor="middle" opacity="0.9">680 × 356 · R16</text>
              <text x="718" y="210" fill="var(--_accent)" font-family="ui-monospace, monospace" font-size="9" text-anchor="end" opacity="0.75">Z-RIG</text>
            </svg>
            <div class="grid-scanline" data-el="scanline"></div>
          </div>

          <!-- 第三/四幕：光影晕染显现的真实可交互工作台卡片 -->
          <div class="layer-solid" data-dp-clip-ok="1" data-el="layerSolid" data-locked="true">
            <div class="wb-header">
              <div class="wb-brand">
                <span class="wb-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                <span class="wb-name">Lumen Rig · 渲染管线台</span>
                <span class="wb-ver">v2.4</span>
              </div>
              <div class="wb-actions">
                <span class="wb-status"><span class="wb-status-dot" aria-hidden="true"></span><span data-el="wbStatus">60fps 就绪</span></span>
                <button type="button" class="wb-pulse-btn" data-el="pulseBtn">触发脉冲</button>
              </div>
            </div>

            <div class="wb-body">
              <div class="wb-sidebar" role="tablist" aria-label="工作台视图">
                <div class="wb-nav-label">MODULES</div>
                <button type="button" class="wb-tab" role="tab" data-tab="pipeline" aria-selected="true">
                  <span>管线概览</span><span class="wb-tab-idx">01</span>
                </button>
                <button type="button" class="wb-tab" role="tab" data-tab="materials" aria-selected="false">
                  <span>材质参数</span><span class="wb-tab-idx">02</span>
                </button>
                <button type="button" class="wb-tab" role="tab" data-tab="inspect" aria-selected="false">
                  <span>发布检视</span><span class="wb-tab-idx">03</span>
                </button>
                <div class="wb-side-card">
                  <span class="wb-side-k">当前镜头曲线</span>
                  <span class="wb-side-v" data-el="sideCamLabel">推轨运镜</span>
                </div>
              </div>

              <div class="wb-main" data-el="wbMain" data-pulsing="false">
                <!-- 页签 1：管线概览 -->
                <div class="wb-panel" data-panel="pipeline" role="tabpanel">
                  <div class="kpi-row">
                    <div class="kpi-card">
                      <span class="kpi-k">帧耗时</span>
                      <span class="kpi-v"><span data-el="kpiMs">11.4</span><em>ms</em></span>
                    </div>
                    <div class="kpi-card">
                      <span class="kpi-k">着色彩样</span>
                      <span class="kpi-v">4×<em>MSAA</em></span>
                    </div>
                    <div class="kpi-card">
                      <span class="kpi-k">通道吞吐</span>
                      <span class="kpi-v"><span data-el="kpiLoad">94</span><em>%</em></span>
                    </div>
                  </div>

                  <div class="wave-box">
                    <div class="wave-head">
                      <strong>实时帧时序波形</strong>
                      <span data-el="waveStage">当前聚焦：光影合成</span>
                    </div>
                    <svg class="wave-svg" viewBox="0 0 410 66" preserveAspectRatio="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="dpWcrArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="var(--_accent)" stop-opacity="0.28"/>
                          <stop offset="100%" stop-color="var(--_accent)" stop-opacity="0.02"/>
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="22" x2="410" y2="22" stroke="var(--_line)" stroke-dasharray="3 3"/>
                      <line x1="0" y1="46" x2="410" y2="46" stroke="var(--_line)" stroke-dasharray="3 3"/>
                      <path d="M 8 56 C 28 54, 34 52, 46 52 C 78 52, 114 40, 148 36 C 186 31, 218 22, 256 22 C 296 22, 326 30, 364 28 C 384 27, 396 24, 404 22 L 404 64 L 8 64 Z" fill="url(#dpWcrArea)"/>
                      <path d="M 8 56 C 28 54, 34 52, 46 52 C 78 52, 114 40, 148 36 C 186 31, 218 22, 256 22 C 296 22, 326 30, 364 28 C 384 27, 396 24, 404 22" fill="none" stroke="var(--_accent)" stroke-width="2" stroke-linecap="round"/>
                      <circle cx="46" cy="52" r="3.5" fill="var(--_surface)" stroke="var(--_accent)" stroke-width="1.8"/>
                      <circle cx="148" cy="36" r="3.5" fill="var(--_surface)" stroke="var(--_accent)" stroke-width="1.8"/>
                      <circle cx="256" cy="22" r="3.5" fill="var(--_surface)" stroke="var(--_accent)" stroke-width="1.8"/>
                      <circle cx="364" cy="28" r="3.5" fill="var(--_surface)" stroke="var(--_accent)" stroke-width="1.8"/>
                      <circle data-el="waveMarker" cx="256" cy="22" r="6" fill="var(--_accent-soft)" stroke="var(--_accent)" stroke-width="2"/>
                    </svg>
                    <div class="node-strip" role="group" aria-label="管线节点选择">
                      <button type="button" class="node-pill" data-node="geo" aria-pressed="false">几何构建</button>
                      <button type="button" class="node-pill" data-node="wire" aria-pressed="false">线框采样</button>
                      <button type="button" class="node-pill" data-node="shade" aria-pressed="true">光影合成</button>
                      <button type="button" class="node-pill" data-node="aa" aria-pressed="false">抗锯齿输出</button>
                    </div>
                    <div class="node-readout">
                      <span data-el="nodeNote">中心径向波面与双层环境遮蔽混合</span>
                      <strong data-el="nodeStat">4.8 ms · 负载 82%</strong>
                    </div>
                    <div class="pulse-bar" data-dp-clip-ok="1"><div class="pulse-fill" data-el="pulseFill"></div></div>
                  </div>
                </div>

                <!-- 页签 2：材质参数 -->
                <div class="wb-panel" data-panel="materials" role="tabpanel" hidden>
                  <div class="mat-list">
                    <div class="mat-row">
                      <div class="mat-info">
                        <span class="mat-name">边缘高光（Fresnel）</span>
                        <span class="mat-meta">轮廓镜面反射 · 1.45 IOR</span>
                      </div>
                      <button type="button" class="mini-switch" role="switch" data-flag="specular" aria-checked="true" aria-label="边缘高光"></button>
                    </div>
                    <div class="mat-row">
                      <div class="mat-info">
                        <span class="mat-name">景深散焦（DoF）</span>
                        <span class="mat-meta">虚拟光圈 f/2.8 · 背景微柔</span>
                      </div>
                      <button type="button" class="mini-switch" role="switch" data-flag="depth" aria-checked="true" aria-label="景深散焦"></button>
                    </div>
                    <div class="mat-row">
                      <div class="mat-info">
                        <span class="mat-name">广色域 P3 合成</span>
                        <span class="mat-meta">10-bit 色彩空间输出</span>
                      </div>
                      <button type="button" class="mini-switch" role="switch" data-flag="gamut" aria-checked="false" aria-label="广色域 P3"></button>
                    </div>
                  </div>
                  <div class="mat-summary">
                    <span>实时着色器配置</span>
                    <strong data-el="matReadout">2 项开启 · 金属度 0.42</strong>
                  </div>
                </div>

                <!-- 页签 3：发布检视 -->
                <div class="wb-panel" data-panel="inspect" role="tabpanel" hidden>
                  <div class="chk-list">
                    <div class="chk-row">
                      <div class="chk-left">
                        <button type="button" class="chk-btn" role="checkbox" data-chk="align" aria-checked="true" aria-label="矢量线框与实面对齐">✓</button>
                        <span class="mat-name">矢量线框与实面对齐</span>
                      </div>
                      <span class="chk-badge">0.0px 偏差</span>
                    </div>
                    <div class="chk-row">
                      <div class="chk-left">
                        <button type="button" class="chk-btn" role="checkbox" data-chk="contrast" aria-checked="true" aria-label="双主题对比度核验">✓</button>
                        <span class="mat-name">双主题对比度核验</span>
                      </div>
                      <span class="chk-badge">7.4:1 AAA</span>
                    </div>
                    <div class="chk-row">
                      <div class="chk-left">
                        <button type="button" class="chk-btn" role="checkbox" data-chk="motion" aria-checked="true" aria-label="减弱动效平面直达">✓</button>
                        <span class="mat-name">减弱动效平面直达</span>
                      </div>
                      <span class="chk-badge">已适配</span>
                    </div>
                  </div>
                  <div class="mat-summary">
                    <span>发布前自检项</span>
                    <strong data-el="chkReadout">3 / 3 已确认</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 中心光影晕染波前与镜面扫光 -->
          <div class="bloom-wave" data-dp-clip-ok="1" data-el="bloomWave" aria-hidden="true">
            <div class="bloom-ring" data-el="bloomRing"></div>
          </div>
          <div class="specular-sweep" data-dp-clip-ok="1" data-el="specSweep" aria-hidden="true">
            <div class="specular-beam" data-el="specBeam"></div>
          </div>

          <!-- 第二/三幕：悬浮 SVG 线框骨架层（桌面宽屏版） -->
          <div class="layer-wire" data-dp-clip-ok="1" data-el="layerWire" aria-hidden="true">
            <svg class="wire-svg wire-wide" viewBox="0 0 680 342" preserveAspectRatio="none">
              <!-- 外框与顶栏骨架 -->
              <rect class="wf-stroke wf-frame" pathLength="100" x="2" y="2" width="676" height="338" rx="14"/>
              <line class="wf-stroke wf-frame" pathLength="100" x1="2" y1="44" x2="678" y2="44"/>
              <circle class="wf-stroke wf-frame" pathLength="100" cx="18" cy="23" r="3.5"/>
              <circle class="wf-stroke wf-frame" pathLength="100" cx="30" cy="23" r="3.5"/>
              <circle class="wf-stroke wf-frame" pathLength="100" cx="42" cy="23" r="3.5"/>
              <rect class="wf-stroke wf-frame" pathLength="100" x="588" y="12" width="76" height="22" rx="6"/>

              <!-- 左侧导航骨架 -->
              <line class="wf-stroke wf-nav" pathLength="100" x1="152" y1="44" x2="152" y2="340"/>
              <rect class="wf-fill-tint" x="10" y="72" width="132" height="28" rx="6"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="10" y="72" width="132" height="28" rx="6"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="10" y="108" width="132" height="28" rx="6"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="10" y="144" width="132" height="28" rx="6"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="10" y="274" width="132" height="52" rx="8"/>

              <!-- 右侧主区 KPI + 波形骨架 -->
              <rect class="wf-stroke wf-main" pathLength="100" x="168" y="58" width="158" height="54" rx="8"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="334" y="58" width="158" height="54" rx="8"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="500" y="58" width="164" height="54" rx="8"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="168" y="124" width="496" height="202" rx="10"/>
              <path class="wf-stroke wf-main" pathLength="100" d="M 184 226 C 214 222, 232 214, 260 208 C 304 198, 344 176, 396 172 C 446 168, 492 184, 548 178 C 586 174, 622 166, 648 164"/>

              <!-- 细节辅助线与工程标点 -->
              <rect class="wf-stroke wf-detail" pathLength="100" x="182" y="246" width="110" height="26" rx="6"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="300" y="246" width="110" height="26" rx="6"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="418" y="246" width="110" height="26" rx="6"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="536" y="246" width="112" height="26" rx="6"/>
              <line class="wf-stroke wf-detail" pathLength="100" x1="182" y1="308" x2="648" y2="308"/>
              <g class="wf-nodes" fill="var(--_accent)">
                <circle cx="152" cy="44" r="3"/>
                <circle cx="168" cy="124" r="3"/>
                <circle cx="396" cy="172" r="4"/>
                <circle cx="664" cy="326" r="3"/>
              </g>
              <text class="wf-label" x="176" y="142">WAVE.PASS // 03</text>
              <text class="wf-label" x="576" y="74">KPI.GRID</text>
            </svg>

            <!-- 窄屏 366px 专用匹配 SVG 线框 -->
            <svg class="wire-svg wire-narrow" viewBox="0 0 330 398" preserveAspectRatio="none">
              <rect class="wf-stroke wf-frame" pathLength="100" x="2" y="2" width="326" height="394" rx="12"/>
              <line class="wf-stroke wf-frame" pathLength="100" x1="2" y1="45" x2="328" y2="45"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="10" y="54" width="98" height="28" rx="6"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="116" y="54" width="98" height="28" rx="6"/>
              <rect class="wf-stroke wf-nav" pathLength="100" x="222" y="54" width="98" height="28" rx="6"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="12" y="102" width="98" height="50" rx="7"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="116" y="102" width="98" height="50" rx="7"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="220" y="102" width="98" height="50" rx="7"/>
              <rect class="wf-stroke wf-main" pathLength="100" x="12" y="162" width="306" height="222" rx="9"/>
              <path class="wf-stroke wf-main" pathLength="100" d="M 24 252 C 72 246, 114 222, 166 212 C 218 202, 260 214, 304 204"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="24" y="280" width="136" height="26" rx="5"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="170" y="280" width="136" height="26" rx="5"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="24" y="312" width="136" height="26" rx="5"/>
              <rect class="wf-stroke wf-detail" pathLength="100" x="170" y="312" width="136" height="26" rx="5"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- 底部电影时间轴拖轨 -->
      <div class="timeline-dock">
        <div class="dock-top">
          <div class="transport">
            <button type="button" class="icon-btn primary" data-el="playBtn" aria-label="播放或暂停">
              <span data-el="playIcon" aria-hidden="true">❚❚</span>
              <span data-el="playLabel">暂停</span>
            </button>
            <button type="button" class="icon-btn" data-el="replayBtn">重播</button>
          </div>
          <div class="act-pills" role="group" aria-label="跳转至四幕关键帧">
            ${ACT_LIST.map(
              (a) =>
                `<button type="button" class="act-pill" data-act-jump="${a.key}" aria-current="false"><span>${a.tag}</span>${a.label}</button>`
            ).join("")}
          </div>
        </div>

        <div class="scrubber-row">
          <div class="scrubber-wrap">
            <div class="scrubber-track" aria-hidden="true">
              <span class="track-seg"></span>
              <span class="track-seg"></span>
              <span class="track-seg"></span>
              <span class="track-seg"></span>
            </div>
            <div class="scrubber-fill" data-el="scrubberFill" aria-hidden="true"></div>
            <input
              class="scrubber-input"
              type="range"
              min="0"
              max="100"
              step="0.5"
              value="0"
              data-el="scrubber"
              aria-label="揭示时间轴进度"
            >
          </div>
          <div class="timecode" data-el="timecode"><strong data-el="tcPct">0%</strong><span data-el="tcSec"> · 0.00s</span></div>
        </div>
      </div>

      <div class="sr-only" aria-live="polite" data-el="live"></div>
    </div>
  `;
}

class DpWireframeCinemaReveal extends HTMLElement {
  static get observedAttributes() {
    return ["camera", "act", "progress", "autoplay", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._announceRafId = 0;
    this._pulseTimer = null;
    this._lastTs = 0;
    this._progress = 0; // 0..100
    this._playing = false;
    this._camera = "dolly";
    this._activeTab = "pipeline";
    this._activeNode = "shade";
    this._flags = { specular: true, depth: true, gamut: false };
    this._checks = { align: true, contrast: true, motion: true };
    this._hoverNudgeX = 0;
    this._hoverNudgeY = 0;
    this._els = {};
    this._mqlReduced = null;
    this._mqlCompact = null;
  }

  connectedCallback() {
    if (!this._built) {
      this.shadowRoot.innerHTML = buildTemplate();
      this._cacheElements();
      this._built = true;
    }

    this._syncFromAttributes();
    this._bindEvents();
    this._updateWorkbenchUI();

    const actAttr = this.getAttribute("act");
    const progAttr = this.getAttribute("progress");

    if (progAttr !== null && progAttr !== "") {
      const n = Number(progAttr);
      this._progress = Number.isFinite(n) ? clamp(n, 0, 100) : 65;
      this._playing = false;
    } else if (actAttr && Object.hasOwn(ACTS, actAttr)) {
      this._progress = ACTS[actAttr].target;
      this._playing = false;
    } else if (this._isReduced()) {
      this._progress = 100;
      this._playing = false;
    } else if (this.hasAttribute("autoplay") || !actAttr || actAttr === "auto") {
      if (this._progress >= 99.5) this._progress = 0;
      this._playing = true;
    }

    this._renderFrame();
    this._updateTransportUI();
    if (this._playing) {
      this._startLoop();
    }
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._announceRafId) {
      cancelAnimationFrame(this._announceRafId);
      this._announceRafId = 0;
    }
    if (this._pulseTimer !== null) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = null;
    }
    this._lastTs = 0;
    this._hoverNudgeX = 0;
    this._hoverNudgeY = 0;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (!this._built || oldVal === newVal) return;
    if (name === "camera") {
      if (newVal && Object.hasOwn(CAMERAS, newVal)) {
        this._camera = newVal;
        this._syncCameraButtons();
        this._renderFrame();
      }
    } else if (name === "act") {
      if (newVal === "auto") {
        if (this._isReduced()) {
          this.seek(100);
        } else {
          this.replay();
        }
      } else if (newVal && Object.hasOwn(ACTS, newVal)) {
        this.seek(ACTS[newVal].target);
      }
    } else if (name === "progress") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this.seek(n);
    } else if (name === "reduced-motion") {
      if (this._isReduced()) {
        this.pause();
        this._progress = 100;
      }
      this._renderFrame();
      this._updateTransportUI();
    }
  }

  /* 公共实例方法 */
  play() {
    if (this._isReduced()) {
      this.seek(100);
      this._announce("已开启减弱动效，直接定位到落定工作台");
      return;
    }
    if (this._progress >= 99.5) this._progress = 0;
    this._playing = true;
    this._lastTs = 0;
    this._updateTransportUI();
    this._startLoop();
  }

  pause() {
    this._playing = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._lastTs = 0;
    this._updateTransportUI();
  }

  replay() {
    if (this._isReduced()) {
      this._progress = 100;
      this._playing = false;
      this._renderFrame();
      this._updateTransportUI();
      this._announce("减弱动效模式下保持落定工作台");
      return;
    }
    this._progress = 0;
    this._playing = true;
    this._lastTs = 0;
    this._renderFrame();
    this._updateTransportUI();
    this._startLoop();
    this._announce("开始重播四幕电影线框揭示");
  }

  seek(percent) {
    this.pause();
    this._progress = clamp(Number(percent) || 0, 0, 100);
    this._renderFrame();
    this._updateTransportUI();
  }

  _isReduced() {
    if (this.hasAttribute("reduced-motion")) return true;
    if (!this._mqlReduced && typeof window !== "undefined" && window.matchMedia) {
      this._mqlReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    }
    return Boolean(this._mqlReduced && this._mqlReduced.matches);
  }

  _isCompact() {
    if (!this._mqlCompact && typeof window !== "undefined" && window.matchMedia) {
      this._mqlCompact = window.matchMedia("(max-width: 560px)");
    }
    return Boolean(this._mqlCompact && this._mqlCompact.matches);
  }

  _cacheElements() {
    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      viewport: q('[data-el="viewport"]'),
      rig: q('[data-el="rig"]'),
      layerGrid: q('[data-el="layerGrid"]'),
      scanline: q('[data-el="scanline"]'),
      layerSolid: q('[data-el="layerSolid"]'),
      bloomWave: q('[data-el="bloomWave"]'),
      bloomRing: q('[data-el="bloomRing"]'),
      specSweep: q('[data-el="specSweep"]'),
      specBeam: q('[data-el="specBeam"]'),
      layerWire: q('[data-el="layerWire"]'),
      actTag: q('[data-el="actTag"]'),
      actName: q('[data-el="actName"]'),
      camReadout: q('[data-el="camReadout"]'),
      sideCamLabel: q('[data-el="sideCamLabel"]'),
      playBtn: q('[data-el="playBtn"]'),
      playIcon: q('[data-el="playIcon"]'),
      playLabel: q('[data-el="playLabel"]'),
      replayBtn: q('[data-el="replayBtn"]'),
      scrubber: q('[data-el="scrubber"]'),
      scrubberFill: q('[data-el="scrubberFill"]'),
      tcPct: q('[data-el="tcPct"]'),
      tcSec: q('[data-el="tcSec"]'),
      live: q('[data-el="live"]'),
      wbStatus: q('[data-el="wbStatus"]'),
      pulseBtn: q('[data-el="pulseBtn"]'),
      wbMain: q('[data-el="wbMain"]'),
      kpiMs: q('[data-el="kpiMs"]'),
      kpiLoad: q('[data-el="kpiLoad"]'),
      waveStage: q('[data-el="waveStage"]'),
      waveMarker: q('[data-el="waveMarker"]'),
      nodeNote: q('[data-el="nodeNote"]'),
      nodeStat: q('[data-el="nodeStat"]'),
      matReadout: q('[data-el="matReadout"]'),
      chkReadout: q('[data-el="chkReadout"]'),
      camBtns: [...this.shadowRoot.querySelectorAll("[data-cam]")],
      actBtns: [...this.shadowRoot.querySelectorAll("[data-act-jump]")],
      tabBtns: [...this.shadowRoot.querySelectorAll("[data-tab]")],
      panels: [...this.shadowRoot.querySelectorAll("[data-panel]")],
      nodeBtns: [...this.shadowRoot.querySelectorAll("[data-node]")],
      flagBtns: [...this.shadowRoot.querySelectorAll("[data-flag]")],
      chkBtns: [...this.shadowRoot.querySelectorAll("[data-chk]")],
    };
  }

  _syncFromAttributes() {
    const cam = this.getAttribute("camera");
    this._camera = cam && Object.hasOwn(CAMERAS, cam) ? cam : "dolly";
    this._syncCameraButtons();
  }

  _syncCameraButtons() {
    const camObj = Object.hasOwn(CAMERAS, this._camera) ? CAMERAS[this._camera] : CAMERAS.dolly;
    for (const btn of this._els.camBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.cam === this._camera));
    }
    if (this._els.sideCamLabel) {
      this._els.sideCamLabel.textContent = camObj.title;
    }
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    // 运镜切换
    for (const btn of this._els.camBtns) {
      btn.addEventListener(
        "click",
        () => {
          const next = btn.dataset.cam;
          if (!next || !Object.hasOwn(CAMERAS, next)) return;
          this._camera = next;
          this.setAttribute("camera", next);
          this._syncCameraButtons();
          if (this._progress >= 96 && !this._isReduced()) {
            this.replay();
          } else {
            this._renderFrame();
          }
          this._announce(`已切换为${CAMERAS[next].title}`);
        },
        { signal }
      );
    }

    // 播放 / 暂停 / 重播
    this._els.playBtn.addEventListener(
      "click",
      () => {
        if (this._playing) this.pause();
        else this.play();
      },
      { signal }
    );

    this._els.replayBtn.addEventListener("click", () => this.replay(), { signal });

    // 四幕快捷跳帧
    for (const btn of this._els.actBtns) {
      btn.addEventListener(
        "click",
        () => {
          const key = btn.dataset.actJump;
          if (!key || !Object.hasOwn(ACTS, key)) return;
          this.seek(ACTS[key].target);
          this._announce(ACTS[key].desc);
        },
        { signal }
      );
    }

    // 时间轴拖轨
    this._els.scrubber.addEventListener(
      "input",
      (e) => {
        const val = Number(e.target.value);
        this.seek(val);
      },
      { signal }
    );

    // 视口轻微指针视差（仅细指针、非减弱动效、未落定前）
    this._els.viewport.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || this._isReduced() || this._progress >= 88) {
          if (this._hoverNudgeX !== 0 || this._hoverNudgeY !== 0) {
            this._hoverNudgeX = 0;
            this._hoverNudgeY = 0;
            this._renderFrame();
          }
          return;
        }
        const rect = this._els.viewport.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
        const ny = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
        this._hoverNudgeX = -ny * 5;
        this._hoverNudgeY = nx * 6;
        if (!this._playing) this._renderFrame();
      },
      { signal }
    );

    this._els.viewport.addEventListener(
      "pointerleave",
      () => {
        if (this._hoverNudgeX !== 0 || this._hoverNudgeY !== 0) {
          this._hoverNudgeX = 0;
          this._hoverNudgeY = 0;
          if (!this._playing) this._renderFrame();
        }
      },
      { signal }
    );

    // 视口键盘控制：Space 播放/暂停、方向键微调、1-4 跳转四幕、R 重播
    this._els.viewport.addEventListener(
      "keydown",
      (e) => {
        if (e.target !== this._els.viewport) return;
        if (e.key === " " || e.code === "Space") {
          e.preventDefault();
          if (this._playing) this.pause();
          else this.play();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.seek(this._progress - 5);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.seek(this._progress + 5);
        } else if (e.key === "r" || e.key === "R") {
          e.preventDefault();
          this.replay();
        } else if (e.key >= "1" && e.key <= "4") {
          const idx = Number(e.key) - 1;
          const act = ACT_LIST[idx];
          if (act) {
            e.preventDefault();
            this.seek(act.target);
            this._announce(act.desc);
          }
        }
      },
      { signal }
    );

    // 落定工作台内部真实交互：页签
    for (const tab of this._els.tabBtns) {
      tab.addEventListener(
        "click",
        () => {
          const key = tab.dataset.tab;
          if (!key) return;
          this._activeTab = key;
          this._updateWorkbenchUI();
          this._announce(`已切换至工作台${tab.textContent.trim()}视图`);
        },
        { signal }
      );
    }

    // 管线节点点选
    for (const btn of this._els.nodeBtns) {
      btn.addEventListener(
        "click",
        () => {
          const key = btn.dataset.node;
          if (!key || !Object.hasOwn(PIPELINE_NODES, key)) return;
          this._activeNode = key;
          this._updateWorkbenchUI();
        },
        { signal }
      );
    }

    // 材质参数开关
    for (const sw of this._els.flagBtns) {
      sw.addEventListener(
        "click",
        () => {
          const key = sw.dataset.flag;
          if (!key || !Object.hasOwn(MATERIAL_FLAGS, key)) return;
          this._flags[key] = !this._flags[key];
          this._updateWorkbenchUI();
        },
        { signal }
      );
    }

    // 发布检视勾选
    for (const chk of this._els.chkBtns) {
      chk.addEventListener(
        "click",
        () => {
          const key = chk.dataset.chk;
          if (!key || !Object.hasOwn(INSPECT_ITEMS, key)) return;
          this._checks[key] = !this._checks[key];
          this._updateWorkbenchUI();
        },
        { signal }
      );
    }

    // 触发脉冲按钮
    this._els.pulseBtn.addEventListener(
      "click",
      () => {
        if (this._pulseTimer !== null) {
          clearTimeout(this._pulseTimer);
          this._pulseTimer = null;
        }
        this._els.wbMain.setAttribute("data-pulsing", "true");
        this._els.wbStatus.textContent = "脉冲采样中…";
        this._els.kpiMs.textContent = "9.8";
        this._els.kpiLoad.textContent = "98";
        this._announce("已触发渲染脉冲演练");
        this._pulseTimer = setTimeout(() => {
          this._pulseTimer = null;
          this._els.wbMain.setAttribute("data-pulsing", "false");
          this._els.wbStatus.textContent = "60fps 就绪";
          this._els.kpiMs.textContent = "11.4";
          this._els.kpiLoad.textContent = "94";
        }, 720);
      },
      { signal }
    );

    // 媒体查询响应式变化监听
    if (typeof window !== "undefined" && window.matchMedia) {
      this._mqlCompact = window.matchMedia("(max-width: 560px)");
      this._mqlCompact.addEventListener("change", () => this._renderFrame(), { signal });
      this._mqlReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._mqlReduced.addEventListener(
        "change",
        () => {
          if (this._isReduced()) {
            this.pause();
            this._progress = 100;
          }
          this._renderFrame();
          this._updateTransportUI();
        },
        { signal }
      );
    }
  }

  _startLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    const step = (ts) => {
      if (!this._playing) {
        this._rafId = 0;
        return;
      }
      if (!this._lastTs) this._lastTs = ts;
      const dt = Math.min(48, Math.max(0, ts - this._lastTs));
      this._lastTs = ts;

      this._progress = clamp(this._progress + (dt / DURATION_MS) * 100, 0, 100);
      this._renderFrame();
      this._updateTransportUI();

      if (this._progress >= 100) {
        this._playing = false;
        this._rafId = 0;
        this._updateTransportUI();
        this._announce("镜头已回正，产品工作台现可直接交互");
        return;
      }
      this._rafId = requestAnimationFrame(step);
    };
    this._rafId = requestAnimationFrame(step);
  }

  _renderFrame() {
    const p = clamp(this._progress / 100, 0, 1);
    const reduced = this._isReduced();
    const compact = this._isCompact();
    const cam = Object.hasOwn(CAMERAS, this._camera) ? CAMERAS[this._camera] : CAMERAS.dolly;

    // 1. 相机 3D 变换曲线（前两幕保持立体斜角，第三幕中段平滑推近回正，98% 归零）
    const camU = clamp((p - 0.16) / 0.82, 0, 1);
    const camSmooth = camU * camU * (3 - 2 * camU);
    const rem = reduced ? 0 : 1 - camSmooth;
    const amp = compact ? 0.52 : 1;

    let rx = cam.rx * rem * amp;
    let ry = 0;
    let rz = cam.rz * rem * amp;
    let tx = cam.tx * rem * amp;
    let ty = cam.ty * rem * amp;

    if (cam.mode === "dolly") {
      ry = (cam.ry * rem + 6 * Math.sin(camU * Math.PI) * rem) * amp;
    } else if (cam.mode === "orbit") {
      ry = cam.ry * Math.cos(camU * Math.PI * 0.9) * rem * amp;
      tx = cam.tx * Math.sin(camU * Math.PI) * rem * amp;
    } else {
      ry = 0;
    }

    const nudgeScale = reduced ? 0 : rem;
    rx += this._hoverNudgeX * nudgeScale;
    ry += this._hoverNudgeY * nudgeScale;

    const minSc = compact ? Math.max(0.92, cam.scaleMin) : cam.scaleMin;
    const scale = reduced ? 1 : minSc + (1 - minSc) * (1 - rem);

    this._els.rig.style.transform =
      `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0px) ` +
      `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) ` +
      `scale(${scale.toFixed(4)})`;

    // 2. 第一幕：构造网格与扫描线
    const gridIn = 0.65 + 0.35 * smoothstep(0, 0.08, p);
    const gridOut = 1 - smoothstep(0.58, 0.88, p);
    const gridOpacity = gridIn * gridOut;
    this._els.layerGrid.style.opacity = gridOpacity.toFixed(3);

    const scanPos = -40 + band(p, 0, 0.56) * 460;
    const scanOpacity = (1 - smoothstep(0.42, 0.58, p)) * (reduced ? 0 : 0.88);
    this._els.scanline.style.transform = `translateY(${scanPos.toFixed(1)}px)`;
    this._els.scanline.style.opacity = scanOpacity.toFixed(3);

    // 3. 第二幕：SVG 线框逐笔勾勒与 Z 轴悬浮
    const pFrame = easeOutCubic(band(p, 0.06, 0.32));
    const pNav = easeOutCubic(band(p, 0.16, 0.42));
    const pMain = easeOutCubic(band(p, 0.24, 0.54));
    const pDetail = easeOutCubic(band(p, 0.34, 0.58));

    const wireFadeOut = 1 - smoothstep(0.72, 0.94, p);
    const wireOpacity = (p < 0.04 ? p / 0.04 : 1) * wireFadeOut;
    const wireZ = reduced ? 0 : cam.wireLift * amp * Math.sin(clamp(p / 0.92, 0, 1) * Math.PI);

    const lw = this._els.layerWire;
    lw.style.opacity = wireOpacity.toFixed(3);
    lw.style.setProperty("--_wire-z", `${wireZ.toFixed(2)}px`);
    lw.style.setProperty("--_p-frame", pFrame.toFixed(4));
    lw.style.setProperty("--_p-nav", pNav.toFixed(4));
    lw.style.setProperty("--_p-main", pMain.toFixed(4));
    lw.style.setProperty("--_p-detail", pDetail.toFixed(4));

    // 4. 第三幕：光影体积与材质由中心向外晕染
    const bloomT = easeOutCubic(band(p, 0.44, 0.84));
    const clipPct = bloomT * 112;
    const solidOpacity = p < 0.44 ? 0 : clamp(0.18 + bloomT * 0.82, 0, 1);

    const ls = this._els.layerSolid;
    ls.style.opacity = solidOpacity.toFixed(3);
    ls.style.clipPath = bloomT >= 0.995 ? "none" : `circle(${clipPct.toFixed(2)}% at 50% 48%)`;
    ls.setAttribute("data-locked", p >= 0.85 ? "false" : "true");

    // 径向晕染光环波面
    const ringAlpha = Math.sin(bloomT * Math.PI) * (reduced ? 0.3 : 0.92);
    const ringScale = 0.14 + bloomT * 0.92;
    this._els.bloomWave.style.opacity = ringAlpha.toFixed(3);
    this._els.bloomRing.style.transform = `scale(${ringScale.toFixed(4)})`;

    // 镜面斜扫光
    const specT = band(p, 0.56, 0.90);
    const specAlpha = Math.sin(specT * Math.PI) * (reduced ? 0 : 0.72);
    const specX = -55 + specT * 210;
    this._els.specSweep.style.opacity = specAlpha.toFixed(3);
    this._els.specBeam.style.transform = `translateX(${specX.toFixed(1)}%)`;

    // 5. 场记 HUD 读数更新
    const act = getActForProgress(this._progress);
    this._els.actTag.textContent = act.tag;
    this._els.actName.textContent = act.label;
    this._els.camReadout.textContent =
      `RX ${Math.round(rx)}° · RY ${Math.round(ry)}° · Z +${Math.round(wireZ)}px`;

    for (const btn of this._els.actBtns) {
      const isCur = btn.dataset.actJump === act.key;
      btn.setAttribute("aria-current", isCur ? "step" : "false");
    }

    // 时间轴进度与读屏值
    const pctRounded = Math.round(this._progress);
    const secs = ((this._progress / 100) * (DURATION_MS / 1000)).toFixed(2);
    this._els.scrubber.value = String(this._progress);
    this._els.scrubber.setAttribute("aria-valuenow", String(pctRounded));
    this._els.scrubber.setAttribute("aria-valuetext", `${pctRounded}%，${act.desc}`);
    this._els.scrubberFill.style.setProperty("--_pct", `${this._progress.toFixed(1)}%`);
    this._els.tcPct.textContent = `${pctRounded}%`;
    this._els.tcSec.textContent = ` · ${secs}s`;
  }

  _updateTransportUI() {
    this._els.playIcon.textContent = this._playing ? "❚❚" : "▶";
    this._els.playLabel.textContent = this._playing ? "暂停" : this._progress >= 99.5 ? "再播" : "播放";
  }

  _updateWorkbenchUI() {
    // 页签切换
    for (const tab of this._els.tabBtns) {
      const active = tab.dataset.tab === this._activeTab;
      tab.setAttribute("aria-selected", String(active));
    }
    for (const panel of this._els.panels) {
      panel.hidden = panel.dataset.panel !== this._activeTab;
    }

    // 管线节点状态
    const node = Object.hasOwn(PIPELINE_NODES, this._activeNode) ? PIPELINE_NODES[this._activeNode] : PIPELINE_NODES.shade;
    for (const btn of this._els.nodeBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.node === this._activeNode));
    }
    this._els.waveStage.textContent = `当前聚焦：${node.name}`;
    this._els.nodeNote.textContent = node.note;
    this._els.nodeStat.textContent = `${node.ms} · 负载 ${node.load}`;
    this._els.waveMarker.setAttribute("cx", String(node.cx));
    this._els.waveMarker.setAttribute("cy", String(node.cy));

    // 材质参数开关
    let enabledCount = 0;
    for (const sw of this._els.flagBtns) {
      const key = sw.dataset.flag;
      const on = Boolean(key && Object.hasOwn(this._flags, key) && this._flags[key]);
      if (on) enabledCount++;
      sw.setAttribute("aria-checked", String(on));
    }
    const metal = this._flags.specular ? "0.42" : "0.14";
    this._els.matReadout.textContent = `${enabledCount} 项开启 · 金属度 ${metal}`;

    // 发布检视项
    let checkedCount = 0;
    for (const chk of this._els.chkBtns) {
      const key = chk.dataset.chk;
      const on = Boolean(key && Object.hasOwn(this._checks, key) && this._checks[key]);
      if (on) checkedCount++;
      chk.setAttribute("aria-checked", String(on));
      chk.textContent = on ? "✓" : "";
    }
    this._els.chkReadout.textContent = `${checkedCount} / 3 已确认`;
  }

  _announce(msg) {
    if (!this._els.live) return;
    if (this._announceRafId) {
      cancelAnimationFrame(this._announceRafId);
      this._announceRafId = 0;
    }
    this._els.live.textContent = "";
    this._announceRafId = requestAnimationFrame(() => {
      this._announceRafId = 0;
      if (this._els.live) this._els.live.textContent = msg;
    });
  }
}

if (!customElements.get("dp-wireframe-cinema-reveal")) {
  customElements.define("dp-wireframe-cinema-reveal", DpWireframeCinemaReveal);
}
export { DpWireframeCinemaReveal };
