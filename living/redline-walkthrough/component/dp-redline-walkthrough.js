/**
 * <dp-redline-walkthrough> — 设计红线标注走查层
 *
 * 在真实 HTML/CSS 界面样卡上方叠加实时测量的 SVG 工程红线走查层，分五类逐笔绘出：
 * 1. spacing    — 间距尺寸线（外边距、组内行距、模块间隔、按钮间隙）
 * 2. radius     — 内外同心圆角弧标（R外 = R内 + 边距，标注共享圆心）
 * 3. typography — 字号行高引线（四级字阶、行盒高度与等宽数字）
 * 4. baseline   — 对齐基线（左侧光学主轴、右缘约束线与按钮中轴）
 * 5. contrast   — 对比度读数（实时读取计算样式按 WCAG 2.1 测算 AAA / AA）
 * 并支持全部叠加（all）、自动巡演、红线模式 / 蓝图模式切换与底部设计决策说明卡。
 *
 * 属性：mode ("redline" | "blueprint")、layer ("spacing" | "radius" | "typography" | "baseline" | "contrast" | "all")、
 *       autoplay (布尔)、theme ("light" | "dark")、reduced-motion (布尔)
 * 方法：setLayer(layer)、setMode(mode)、next()、prev()、play()、pause()、replay()
 * 事件：dp-layer-change、dp-mode-change
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const TOUR_MS = 3200;

const LAYER_ORDER = ["spacing", "radius", "typography", "baseline", "contrast"];

const LAYERS = {
  spacing: {
    id: "spacing",
    index: "01",
    short: "间距",
    label: "间距尺寸线",
    metric: "6 / 12 / 14 / 20px",
    headline: "内紧外松的 4px 基准亲密性梯度",
    reason: "标题与说明收紧到 6px 归为一组，模块间隔拉开至 14px，外框正文留白 20px；一眼分清归属关系，不必靠多余分割线硬隔开。",
    naive: "所有间隙全写死 12px，标题、说明和托盘粘成一团",
    spec: "20px 外留白 > 14px 块间距 > 8px 控件距 > 6px 组内距",
  },
  radius: {
    id: "radius",
    index: "02",
    short: "圆角",
    label: "内外圆角弧标",
    metric: "R外 20 − 边距 12 = R内 8px",
    headline: "同心圆角共享同一几何圆心",
    reason: "外卡圆角 20px、内边距 12px，内嵌托盘与操作按钮取 8px，使内外弧拥有完全重合的圆心，消除转角处「夹角变厚」的光学挤压。",
    naive: "内外全设 16px 圆角，边角缝隙斜向拉宽显得松垮",
    spec: "R外(20) = R内(8) + inset(12) · 徽标 999px 全胶囊",
  },
  typography: {
    id: "typography",
    index: "03",
    short: "字阶",
    label: "字号行高引线",
    metric: "17/24 · 13/20 · 16px mono",
    headline: "四级字阶配 1.54× 中文行高与等宽数字",
    reason: "17px 标题定锚，13px 说明取 20px 行高（1.54×）保证多行中文透气易扫；核心数值启用 tabular-nums 等宽排布，刷新不左右抖动。",
    naive: "字号只差 1px、行高压缩到 1.2，数值更新整行晃动",
    spec: "标题 17/24(650) · 正文 13/20(400) · 指标 16/20 tabular",
  },
  baseline: {
    id: "baseline",
    index: "04",
    short: "基线",
    label: "对齐基线",
    metric: "X = 20px 主轴 · H = 36px 中轴",
    headline: "单一左侧光学主轴收敛扫视路径",
    reason: "徽标、标题、正文与内嵌托盘标签统一落位在 X = 20px 垂直主轴上；底部双按钮锁定 36px 同高水平中轴，视线直落到底零折返。",
    naive: "托盘内边距随手设 16px，文字比上方标题缩进 8px 锯齿错位",
    spec: "外框 12px + 托盘 8px = 20px，与上方文本左缘严丝合缝",
  },
  contrast: {
    id: "contrast",
    index: "05",
    short: "对比度",
    label: "对比度读数",
    metric: "WCAG 2.1 实时测算",
    headline: "按相对亮度实测守住 AA / AAA 门槛",
    reason: "实时读取渲染后的前景与背景 RGB 计算 WCAG 2.1 对比度：标题与指标守住 AAA（≥7:1），次要说明与主按钮守住 AA（≥4.5:1），切深浅主题同步复验。",
    naive: "凭肉眼挑浅灰配白底，换高亮屏幕或深色模式后说明字糊成一片",
    spec: "正文与按钮 ≥ 4.5:1 (AA) · 主标题与核心读数 ≥ 7.0:1 (AAA)",
  },
  all: {
    id: "all",
    index: "ALL",
    short: "全部",
    label: "全部标注叠加",
    metric: "5 层完整走查视图",
    headline: "五维工程规范同屏核验",
    reason: "同时展开间距、同心圆角、字阶、对齐基线与实时对比度，点击任意图层按钮或按数字键 1–5 即可单独聚焦细查。",
    naive: "只给一张静态标满数字的切图，无法分步聚焦也无法验证响应",
    spec: "点击 1–5 单开细查 · 按 B 切换蓝图骨架模式",
  },
};

const MODES = {
  redline: "redline",
  blueprint: "blueprint",
};

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 760px;
  min-width: 0;
  --_bg: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #5c5b57);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 16px);
  --_red: #e11d48;
  --_red-soft: rgba(225, 29, 72, 0.12);
  --_red-fill: rgba(225, 29, 72, 0.08);
  --_ok: #047857;
  --_ok-soft: rgba(4, 120, 87, 0.11);
  --_grid-dot: rgba(23, 24, 26, 0.11);
  --_grid-line: rgba(23, 24, 26, 0.045);
  --_card-shadow:
    0 0 0 0.5px rgba(23, 24, 26, 0.08),
    0 2px 4px rgba(23, 24, 26, 0.04),
    0 12px 28px -10px rgba(23, 24, 26, 0.14);
  --_shell-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04),
    0 10px 26px -14px rgba(0, 0, 0, 0.14);
  --_pill-bg: #17181a;
  --_pill-ink: #ffffff;
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #181a20);
  --_subtle: var(--dp-surface-subtle, #22252d);
  --_ink: var(--dp-ink, #f2f3f5);
  --_muted: var(--dp-muted, #a4a6b0);
  --_accent: var(--dp-accent, #2f62ec);
  --_accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.2));
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_red: #fb7185;
  --_red-soft: rgba(251, 113, 133, 0.18);
  --_red-fill: rgba(251, 113, 133, 0.11);
  --_ok: #34d399;
  --_ok-soft: rgba(52, 211, 153, 0.16);
  --_grid-dot: rgba(255, 255, 255, 0.12);
  --_grid-line: rgba(255, 255, 255, 0.045);
  --_card-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.1),
    0 4px 10px rgba(0, 0, 0, 0.34),
    0 18px 36px -14px rgba(0, 0, 0, 0.62);
  --_shell-shadow:
    0 1px 2px rgba(0, 0, 0, 0.35),
    0 16px 32px -14px rgba(0, 0, 0, 0.62);
  --_pill-bg: #f4f4f6;
  --_pill-ink: #14161a;
}

*, *::before, *::after { box-sizing: border-box; }

button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.shell {
  width: 100%;
  min-width: 0;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 14px;
  box-shadow: var(--_shell-shadow);
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 顶栏：图层筛选 + 模式切换 + 巡演控制 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.layer-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_muted);
  font-size: 12px;
  font-weight: 550;
  white-space: nowrap;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 110ms ease-out;
}

.chip:active { transform: scale(0.96); }

.chip-num {
  font-family: var(--_mono);
  font-size: 10px;
  opacity: 0.72;
  font-variant-numeric: tabular-nums;
}

.chip[aria-pressed="true"] {
  background: var(--_accent);
  border-color: transparent;
  color: #ffffff;
}

.chip[aria-pressed="true"] .chip-num {
  opacity: 0.9;
}

.right-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

/* 红线 / 蓝图 分段器 */
.mode-seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 9px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  gap: 2px;
}

.mode-btn {
  min-height: 26px;
  padding: 0 9px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 550;
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 110ms ease-out;
}

.mode-btn:active { transform: scale(0.96); }

.mode-btn[aria-pressed="true"] {
  background: var(--_bg);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.mode-btn[data-mode="blueprint"][aria-pressed="true"] {
  background: #0f3b6e;
  color: #e0f2fe;
}

.tour-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 110ms ease-out;
}

.icon-btn:active { transform: scale(0.95); }

.play-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 110ms ease-out;
}

.play-btn:active { transform: scale(0.96); }

.play-btn[aria-pressed="true"] {
  background: var(--_red);
  border-color: transparent;
  color: #ffffff;
}

/* 走查主舞台 */
.canvas-stage {
  position: relative;
  width: 100%;
  min-width: 0;
  border-radius: calc(var(--_radius) * 0.75);
  border: 1px solid var(--_line);
  background-color: var(--_subtle);
  background-image:
    linear-gradient(to right, var(--_grid-line) 1px, transparent 1px),
    linear-gradient(to bottom, var(--_grid-line) 1px, transparent 1px);
  background-size: 16px 16px;
  padding: 46px 118px 50px 104px;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: background-color 240ms ease-out, border-color 240ms ease-out;
}

.stage-corner-meta {
  position: absolute;
  top: 10px;
  left: 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--_mono);
  font-size: 10.5px;
  font-weight: 500;
  color: var(--_muted);
  letter-spacing: 0.02em;
  pointer-events: none;
  font-variant-numeric: tabular-nums;
}

.stage-corner-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--_red);
}

.stage-step-badge {
  position: absolute;
  top: 10px;
  right: 12px;
  font-family: var(--_mono);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

/* 蓝图模式覆盖 */
.canvas-stage[data-mode="blueprint"] {
  background-color: #0b2545;
  border-color: rgba(125, 211, 252, 0.32);
  background-image:
    linear-gradient(to right, rgba(125, 211, 252, 0.09) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(125, 211, 252, 0.09) 1px, transparent 1px),
    linear-gradient(to right, rgba(125, 211, 252, 0.18) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(125, 211, 252, 0.18) 1px, transparent 1px);
  background-size: 16px 16px, 16px 16px, 64px 64px, 64px 64px;
}

.canvas-stage[data-mode="blueprint"] .stage-corner-meta,
.canvas-stage[data-mode="blueprint"] .stage-step-badge {
  color: rgba(186, 230, 253, 0.78);
}

.canvas-stage[data-mode="blueprint"] .stage-corner-dot {
  background: #38bdf8;
}

/* 真实界面样卡 */
.spec-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 344px;
  background: var(--_bg);
  border: 0;
  border-radius: 20px;
  padding: 12px;
  box-shadow: 0 0 0 1px var(--_line), var(--_card-shadow);
  transition: background-color 240ms ease-out, box-shadow 240ms ease-out;
}

.spec-head {
  padding: 8px 8px 0 8px;
}

.spec-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.spec-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--_ok-soft);
  color: var(--_ok);
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
}

.spec-badge-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: currentColor;
}

.spec-ver {
  font-family: var(--_mono);
  font-size: 11px;
  line-height: 16px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.spec-title {
  margin: 10px 0 0 0;
  font-size: 17px;
  line-height: 24px;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--_ink);
}

.spec-desc {
  margin: 6px 0 0 0;
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--_muted);
}

.spec-tray {
  margin-top: 14px;
  padding: 10px 8px;
  border-radius: 8px;
  background: var(--_subtle);
  border: 0;
  box-shadow: inset 0 0 0 1px var(--_line);
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  transition: background-color 220ms ease-out, box-shadow 220ms ease-out;
}

.spec-metric {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.spec-metric-label {
  font-size: 11px;
  line-height: 16px;
  color: var(--_muted);
  font-weight: 500;
}

.spec-metric-val {
  font-family: var(--_mono);
  font-size: 16px;
  line-height: 20px;
  font-weight: 650;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
}

.spec-metric-delta {
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  color: var(--_ok);
}

.spec-actions {
  margin-top: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
}

.spec-btn {
  height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 20px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 110ms ease-out;
}

.spec-btn:active { transform: scale(0.97); }

.spec-btn.sec {
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_ink);
}

.spec-btn.pri {
  background: var(--_accent);
  border: 1px solid transparent;
  color: #ffffff;
}

/* 蓝图模式下样卡剥离表皮、退为精密线框 */
.canvas-stage[data-mode="blueprint"] .spec-card {
  background: rgba(56, 189, 248, 0.05);
  border: 0;
  box-shadow:
    inset 0 0 0 1px rgba(125, 211, 252, 0.65),
    inset 0 0 0 2px rgba(125, 211, 252, 0.12);
}

.canvas-stage[data-mode="blueprint"] .spec-badge {
  background: rgba(56, 189, 248, 0.12);
  border: 1px dashed rgba(125, 211, 252, 0.55);
  color: #bae6fd;
}

.canvas-stage[data-mode="blueprint"] .spec-ver,
.canvas-stage[data-mode="blueprint"] .spec-desc,
.canvas-stage[data-mode="blueprint"] .spec-metric-label {
  color: rgba(186, 230, 253, 0.78);
}

.canvas-stage[data-mode="blueprint"] .spec-title,
.canvas-stage[data-mode="blueprint"] .spec-metric-val {
  color: #f0f9ff;
}

.canvas-stage[data-mode="blueprint"] .spec-metric-delta {
  color: #7dd3fc;
}

.canvas-stage[data-mode="blueprint"] .spec-tray {
  background: rgba(14, 116, 144, 0.14);
  border: 0;
  box-shadow: none;
  outline: 1px dashed rgba(125, 211, 252, 0.55);
  outline-offset: -1px;
}

.canvas-stage[data-mode="blueprint"] .spec-btn.sec {
  background: rgba(56, 189, 248, 0.08);
  border: 1px solid rgba(125, 211, 252, 0.55);
  color: #e0f2fe;
}

.canvas-stage[data-mode="blueprint"] .spec-btn.pri {
  background: rgba(56, 189, 248, 0.22);
  border: 1px solid rgba(186, 230, 253, 0.85);
  color: #f0f9ff;
}

/* SVG 工程红线叠加层 */
.overlay-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 3;
  pointer-events: none;
  overflow: visible;
}

.rl-draw {
  stroke-dasharray: var(--len, 120);
  stroke-dashoffset: var(--len, 120);
  animation: rl-stroke-in 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: calc(var(--i, 0) * 48ms);
}

.rl-fade {
  opacity: 0;
  animation: rl-fade-in 260ms ease-out forwards;
  animation-delay: calc(var(--i, 0) * 48ms + 60ms);
}

.rl-pill {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0.94);
  animation: rl-pill-in 240ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: calc(var(--i, 0) * 48ms + 110ms);
  pointer-events: auto;
  cursor: pointer;
}

@keyframes rl-stroke-in {
  from { stroke-dashoffset: var(--len, 120); }
  to { stroke-dashoffset: 0; }
}

@keyframes rl-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes rl-pill-in {
  from { opacity: 0; transform: scale(0.94); }
  to { opacity: 1; transform: scale(1); }
}

/* 底部设计决策说明卡 */
.rationale {
  position: relative;
  border-radius: calc(var(--_radius) * 0.72);
  border: 1px solid var(--_line);
  background: var(--_subtle);
  padding: 12px 14px 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tour-bar {
  position: absolute;
  top: 0;
  left: 12px;
  right: 12px;
  height: 2px;
  border-radius: 999px;
  background: var(--_line);
  overflow: hidden;
  opacity: 0;
  transition: opacity 180ms ease-out;
}

.tour-bar[data-active="1"] {
  opacity: 1;
}

.tour-fill {
  height: 100%;
  width: 100%;
  background: var(--_accent);
  transform-origin: left center;
  transform: scaleX(0);
}

.rat-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.rat-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.rat-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--_red-soft);
  color: var(--_red);
  font-family: var(--_mono);
  font-size: 11px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rat-headline {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 650;
  color: var(--_ink);
}

.rat-metric {
  font-family: var(--_mono);
  font-size: 11.5px;
  line-height: 16px;
  font-weight: 550;
  color: var(--_muted);
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: 6px;
  padding: 2px 8px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rat-reason {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--_muted);
}

.rat-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--_line);
}

.rat-compare {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  font-size: 12px;
  line-height: 18px;
}

.rat-tag {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  color: var(--_muted);
}

.rat-tag strong {
  font-weight: 600;
  color: var(--_ink);
  white-space: nowrap;
  flex: none;
}

.rat-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex: none;
  margin-top: 6px;
}

.rat-dot.warn { background: var(--_red); }
.rat-dot.pass { background: var(--_ok); }

.step-dots {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.step-dot {
  width: 18px;
  height: 6px;
  border-radius: 999px;
  background: var(--_line);
  transition: background-color 160ms ease-out, width 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.step-dot[aria-current="step"] {
  width: 28px;
  background: var(--_accent);
}

.spec-toast {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--_pill-bg);
  color: var(--_pill-ink);
  font-family: var(--_mono);
  font-size: 10.5px;
  line-height: 16px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 180ms ease-out;
  white-space: nowrap;
  z-index: 4;
}

.spec-toast[data-show="1"] {
  opacity: 0.92;
}

/* 响应式窄屏适配（含 366px 移动视口零溢出） */
@container (max-width: 560px) {
  .canvas-stage {
    padding: 58px 14px 48px 14px;
  }
  .spec-card {
    max-width: 312px;
  }
}

@container (max-width: 420px) {
  .shell {
    padding: 12px;
    gap: 10px;
  }
  .canvas-stage {
    padding: 56px 10px 46px 10px;
  }
  .spec-card {
    max-width: 100%;
  }
  .spec-actions {
    gap: 8px;
  }
  .spec-btn {
    font-size: 12.5px;
    padding: 0 8px;
  }
  .chip {
    padding: 0 7px;
    font-size: 11.5px;
  }
  .rat-metric {
    white-space: normal;
  }
}

/* 所有 :hover 严格隔离在精细指针设备内 */
@media (hover: hover) and (pointer: fine) {
  .chip:hover:not([aria-pressed="true"]) {
    background: var(--_bg);
    color: var(--_ink);
    border-color: color-mix(in srgb, var(--_ink) 22%, transparent);
  }
  .mode-btn:hover:not([aria-pressed="true"]) {
    color: var(--_ink);
  }
  .icon-btn:hover,
  .play-btn:hover:not([aria-pressed="true"]) {
    background: var(--_bg);
    border-color: color-mix(in srgb, var(--_ink) 24%, transparent);
  }
  .spec-btn.sec:hover {
    background: var(--_bg);
  }
  .spec-btn.pri:hover {
    filter: brightness(1.06);
  }
  .step-dot:hover:not([aria-current="step"]) {
    background: color-mix(in srgb, var(--_ink) 30%, transparent);
  }
}

/* 减弱动效：关闭绘线与胶囊动画，直接显示完成态 */
:host([reduced-motion]) .rl-draw,
:host([reduced-motion]) .rl-fade,
:host([reduced-motion]) .rl-pill {
  animation: none !important;
  stroke-dashoffset: 0 !important;
  opacity: 1 !important;
  transform: none !important;
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  transition-duration: 0.01ms !important;
}

@media (prefers-reduced-motion: reduce) {
  .rl-draw,
  .rl-fade,
  .rl-pill {
    animation: none !important;
    stroke-dashoffset: 0 !important;
    opacity: 1 !important;
    transform: none !important;
  }
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
  }
}
`;

// ---------- 实时 WCAG 2.1 对比度计算 ----------

function parseRgba(str) {
  if (!str) return null;
  const m = String(str).match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] === undefined ? 1 : Number(m[4]),
  };
}

function blendOver(fg, bg) {
  const a = Math.max(0, Math.min(1, fg.a));
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function relLuminance(c) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

function contrastRatio(fg, bg) {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function rgbToHex(c) {
  const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}

function wcagGrade(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA+";
  return "低";
}

// ---------- SVG 构造辅助 ----------

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  }
  return el;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

class DpRedlineWalkthrough extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "layer", "autoplay", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._raf = 0;
    this._tourRaf = 0;
    this._toastTimer = null;
    this._mode = "redline";
    this._layer = "spacing";
    this._playing = false;
    this._tourStart = 0;
    this._refs = null;
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._setupObserver();
    this._scheduleDraw(true);
    if (this._playing && !this._isReduced()) {
      this._startTourLoop();
    }
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    if (this._tourRaf) {
      cancelAnimationFrame(this._tourRaf);
      this._tourRaf = 0;
    }
    if (this._toastTimer !== null) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "mode") {
      const next = Object.hasOwn(MODES, newVal) ? newVal : "redline";
      if (next !== this._mode) {
        this._mode = next;
        this._updateUiState();
        this._scheduleDraw(false);
      }
    } else if (name === "layer") {
      const next = Object.hasOwn(LAYERS, newVal) ? newVal : "spacing";
      if (next !== this._layer) {
        this._layer = next;
        this._updateUiState();
        this._scheduleDraw(true);
      }
    } else if (name === "autoplay") {
      const want = newVal !== null && newVal !== "false";
      if (want) this.play();
      else this.pause();
    } else if (name === "theme") {
      // 主题变更后重新计算实时 WCAG 对比度与标线配色
      this._scheduleDraw(false);
    } else if (name === "reduced-motion") {
      if (this._isReduced() && this._playing) {
        this.pause();
      }
      this._scheduleDraw(false);
    }
  }

  // ---------- 公开方法 ----------

  setLayer(layer, { user = false } = {}) {
    if (!Object.hasOwn(LAYERS, layer)) return;
    if (user && this._playing) this.pause();
    this._layer = layer;
    if (this.getAttribute("layer") !== layer) {
      this.setAttribute("layer", layer);
    }
    this._updateUiState();
    this._scheduleDraw(true);
    this.dispatchEvent(
      new CustomEvent("dp-layer-change", {
        bubbles: true,
        composed: true,
        detail: {
          layer: this._layer,
          mode: this._mode,
          index: LAYER_ORDER.indexOf(this._layer),
        },
      })
    );
  }

  setMode(mode) {
    if (!Object.hasOwn(MODES, mode)) return;
    this._mode = mode;
    if (this.getAttribute("mode") !== mode) {
      this.setAttribute("mode", mode);
    }
    this._updateUiState();
    this._scheduleDraw(false);
    this.dispatchEvent(
      new CustomEvent("dp-mode-change", {
        bubbles: true,
        composed: true,
        detail: { mode: this._mode },
      })
    );
  }

  next({ user = true } = {}) {
    const idx = LAYER_ORDER.indexOf(this._layer);
    const nextLayer = idx === -1 ? LAYER_ORDER[0] : LAYER_ORDER[(idx + 1) % LAYER_ORDER.length];
    this.setLayer(nextLayer, { user });
  }

  prev({ user = true } = {}) {
    const idx = LAYER_ORDER.indexOf(this._layer);
    const prevLayer =
      idx === -1 ? LAYER_ORDER[LAYER_ORDER.length - 1] : LAYER_ORDER[(idx - 1 + LAYER_ORDER.length) % LAYER_ORDER.length];
    this.setLayer(prevLayer, { user });
  }

  play() {
    if (this._isReduced()) {
      this._playing = false;
      this._updateUiState();
      this._flashToast("已开启减弱动效，请手动点击切步");
      return;
    }
    this._playing = true;
    if (this._layer === "all") {
      this._layer = LAYER_ORDER[0];
    }
    this._updateUiState();
    this._scheduleDraw(true);
    this._startTourLoop();
  }

  pause() {
    this._playing = false;
    if (this._tourRaf) {
      cancelAnimationFrame(this._tourRaf);
      this._tourRaf = 0;
    }
    this._updateUiState();
  }

  replay() {
    this.setLayer(LAYER_ORDER[0], { user: false });
    if (!this._isReduced()) {
      this.play();
    }
  }

  // ---------- 内部实现 ----------

  _isReduced() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _syncFromAttributes() {
    const m = this.getAttribute("mode");
    this._mode = Object.hasOwn(MODES, m) ? m : "redline";
    const l = this.getAttribute("layer");
    this._layer = Object.hasOwn(LAYERS, l) ? l : "spacing";
    const ap = this.getAttribute("autoplay");
    this._playing = ap !== null && ap !== "false" && !this._isReduced();
    this._updateUiState();
  }

  _buildDom() {
    const root = this.shadowRoot;
    root.textContent = "";

    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const shell = document.createElement("section");
    shell.className = "shell";
    shell.setAttribute("aria-label", "设计红线标注走查器");
    shell.tabIndex = 0;

    // 1. 顶部控制栏
    const topbar = document.createElement("div");
    topbar.className = "topbar";

    const layerTabs = document.createElement("div");
    layerTabs.className = "layer-tabs";
    layerTabs.setAttribute("role", "group");
    layerTabs.setAttribute("aria-label", "标注图层筛选");

    const chipOrder = ["spacing", "radius", "typography", "baseline", "contrast", "all"];
    const chips = {};
    for (const key of chipOrder) {
      const def = LAYERS[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dataset.layer = key;
      btn.setAttribute("aria-pressed", "false");

      const num = document.createElement("span");
      num.className = "chip-num";
      num.textContent = def.index;
      const txt = document.createElement("span");
      txt.textContent = def.short;
      btn.append(num, txt);
      layerTabs.appendChild(btn);
      chips[key] = btn;
    }

    const rightControls = document.createElement("div");
    rightControls.className = "right-controls";

    const modeSeg = document.createElement("div");
    modeSeg.className = "mode-seg";
    modeSeg.setAttribute("role", "group");
    modeSeg.setAttribute("aria-label", "视图模式");

    const btnRedline = document.createElement("button");
    btnRedline.type = "button";
    btnRedline.className = "mode-btn";
    btnRedline.dataset.mode = "redline";
    btnRedline.textContent = "红线";

    const btnBlueprint = document.createElement("button");
    btnBlueprint.type = "button";
    btnBlueprint.className = "mode-btn";
    btnBlueprint.dataset.mode = "blueprint";
    btnBlueprint.textContent = "蓝图";

    modeSeg.append(btnRedline, btnBlueprint);

    const tourGroup = document.createElement("div");
    tourGroup.className = "tour-group";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "icon-btn";
    prevBtn.setAttribute("aria-label", "上一条标注");
    prevBtn.appendChild(this._makeChevronSvg("left"));

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "play-btn";
    playBtn.setAttribute("aria-pressed", "false");
    const playIconWrap = document.createElement("span");
    playIconWrap.style.display = "inline-flex";
    const playLabel = document.createElement("span");
    playLabel.textContent = "自动巡演";
    playBtn.append(playIconWrap, playLabel);

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "icon-btn";
    nextBtn.setAttribute("aria-label", "下一条标注");
    nextBtn.appendChild(this._makeChevronSvg("right"));

    tourGroup.append(prevBtn, playBtn, nextBtn);
    rightControls.append(modeSeg, tourGroup);
    topbar.append(layerTabs, rightControls);

    // 2. 工程画布舞台 + 真实界面样卡 + SVG 叠加层
    const stage = document.createElement("div");
    stage.className = "canvas-stage";
    stage.dataset.mode = "redline";
    stage.setAttribute("data-dp-clip-ok", "1");

    const cornerMeta = document.createElement("div");
    cornerMeta.className = "stage-corner-meta";
    const cornerDot = document.createElement("span");
    cornerDot.className = "stage-corner-dot";
    const cornerTxt = document.createElement("span");
    cornerTxt.textContent = "REDLINE · 1:1 实测";
    cornerMeta.append(cornerDot, cornerTxt);

    const stepBadge = document.createElement("div");
    stepBadge.className = "stage-step-badge";
    stepBadge.textContent = "01 / 05";

    const card = document.createElement("article");
    card.className = "spec-card";
    card.setAttribute("aria-label", "受检界面样卡");

    const head = document.createElement("div");
    head.className = "spec-head";

    const topRow = document.createElement("div");
    topRow.className = "spec-top-row";

    const badge = document.createElement("span");
    badge.className = "spec-badge";
    const badgeDot = document.createElement("span");
    badgeDot.className = "spec-badge-dot";
    const badgeTxt = document.createElement("span");
    badgeTxt.textContent = "稳定通道";
    badge.append(badgeDot, badgeTxt);

    const ver = document.createElement("span");
    ver.className = "spec-ver";
    ver.textContent = "v2.4 · edge";
    topRow.append(badge, ver);

    const title = document.createElement("h3");
    title.className = "spec-title";
    title.textContent = "字体子集构建规则";

    const desc = document.createElement("p");
    desc.className = "spec-desc";
    desc.textContent = "按页面路由切分 WOFF2 字符子集，自动开启 Brotli 压缩并锁定内容指纹。";

    head.append(topRow, title, desc);

    const tray = document.createElement("div");
    tray.className = "spec-tray";

    const m1 = document.createElement("div");
    m1.className = "spec-metric";
    const m1Label = document.createElement("span");
    m1Label.className = "spec-metric-label";
    m1Label.textContent = "产物体积";
    const m1Val = document.createElement("span");
    m1Val.className = "spec-metric-val";
    m1Val.textContent = "42.8 KB";
    const m1Delta = document.createElement("span");
    m1Delta.className = "spec-metric-delta";
    m1Delta.textContent = "−68%";
    m1Val.appendChild(m1Delta);
    m1.append(m1Label, m1Val);

    const m2 = document.createElement("div");
    m2.className = "spec-metric";
    const m2Label = document.createElement("span");
    m2Label.className = "spec-metric-label";
    m2Label.textContent = "边缘命中率";
    const m2Val = document.createElement("span");
    m2Val.className = "spec-metric-val";
    m2Val.textContent = "99.4%";
    m2.append(m2Label, m2Val);

    tray.append(m1, m2);

    const actions = document.createElement("div");
    actions.className = "spec-actions";

    const btnSec = document.createElement("button");
    btnSec.type = "button";
    btnSec.className = "spec-btn sec";
    btnSec.textContent = "构建日志";

    const btnPri = document.createElement("button");
    btnPri.type = "button";
    btnPri.className = "spec-btn pri";
    btnPri.textContent = "发布到边缘";

    actions.append(btnSec, btnPri);
    card.append(head, tray, actions);

    const overlaySvg = svgEl("svg", {
      class: "overlay-svg",
      "aria-hidden": "true",
    });

    const toast = document.createElement("div");
    toast.className = "spec-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");

    stage.append(cornerMeta, stepBadge, card, overlaySvg, toast);

    // 3. 底部设计决策说明卡
    const rationale = document.createElement("div");
    rationale.className = "rationale";
    rationale.setAttribute("aria-live", "polite");

    const tourBar = document.createElement("div");
    tourBar.className = "tour-bar";
    tourBar.setAttribute("data-dp-clip-ok", "1");
    const tourFill = document.createElement("div");
    tourFill.className = "tour-fill";
    tourBar.appendChild(tourFill);

    const ratHead = document.createElement("div");
    ratHead.className = "rat-head";

    const ratTitleWrap = document.createElement("div");
    ratTitleWrap.className = "rat-title-wrap";

    const ratIndex = document.createElement("span");
    ratIndex.className = "rat-index";

    const ratHeadline = document.createElement("h4");
    ratHeadline.className = "rat-headline";

    ratTitleWrap.append(ratIndex, ratHeadline);

    const ratMetric = document.createElement("span");
    ratMetric.className = "rat-metric";

    ratHead.append(ratTitleWrap, ratMetric);

    const ratReason = document.createElement("p");
    ratReason.className = "rat-reason";

    const ratFoot = document.createElement("div");
    ratFoot.className = "rat-foot";

    const ratCompare = document.createElement("div");
    ratCompare.className = "rat-compare";

    const naiveTag = document.createElement("span");
    naiveTag.className = "rat-tag";
    const naiveDot = document.createElement("span");
    naiveDot.className = "rat-dot warn";
    const naiveStrong = document.createElement("strong");
    naiveStrong.textContent = "常见误区：";
    const naiveText = document.createElement("span");
    naiveTag.append(naiveDot, naiveStrong, naiveText);

    const specTag = document.createElement("span");
    specTag.className = "rat-tag";
    const specDot = document.createElement("span");
    specDot.className = "rat-dot pass";
    const specStrong = document.createElement("strong");
    specStrong.textContent = "决策基准：";
    const specText = document.createElement("span");
    specTag.append(specDot, specStrong, specText);

    ratCompare.append(naiveTag, specTag);

    const stepDots = document.createElement("div");
    stepDots.className = "step-dots";
    stepDots.setAttribute("role", "group");
    stepDots.setAttribute("aria-label", "走查步骤指示");

    const dots = {};
    for (const key of LAYER_ORDER) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "step-dot";
      dot.dataset.layer = key;
      dot.setAttribute("aria-label", `切到 ${LAYERS[key].label}`);
      stepDots.appendChild(dot);
      dots[key] = dot;
    }

    ratFoot.append(ratCompare, stepDots);
    rationale.append(tourBar, ratHead, ratReason, ratFoot);

    shell.append(topbar, stage, rationale);
    root.appendChild(shell);

    this._refs = {
      shell,
      chips,
      btnRedline,
      btnBlueprint,
      prevBtn,
      playBtn,
      playIconWrap,
      playLabel,
      nextBtn,
      stage,
      cornerTxt,
      stepBadge,
      card,
      head,
      badge,
      title,
      desc,
      tray,
      m1,
      m1Label,
      m1Val,
      actions,
      btnSec,
      btnPri,
      overlaySvg,
      toast,
      tourBar,
      tourFill,
      ratIndex,
      ratHeadline,
      ratMetric,
      ratReason,
      naiveText,
      specText,
      dots,
    };
  }

  _makeChevronSvg(dir) {
    const svg = svgEl("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none" });
    const d = dir === "left" ? "M8.5 3.25L4.75 7L8.5 10.75" : "M5.5 3.25L9.25 7L5.5 10.75";
    svg.appendChild(
      svgEl("path", {
        d,
        stroke: "currentColor",
        "stroke-width": "1.6",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      })
    );
    return svg;
  }

  _makePlaySvg(isPlaying) {
    const svg = svgEl("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "currentColor" });
    if (isPlaying) {
      svg.appendChild(svgEl("rect", { x: "2.2", y: "2", width: "2.6", height: "8", rx: "0.7" }));
      svg.appendChild(svgEl("rect", { x: "7.2", y: "2", width: "2.6", height: "8", rx: "0.7" }));
    } else {
      svg.appendChild(svgEl("path", { d: "M3 2.1L10 6L3 9.9V2.1Z" }));
    }
    return svg;
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const sig = { signal: this._ac.signal };
    const r = this._refs;

    for (const [key, btn] of Object.entries(r.chips)) {
      btn.addEventListener("click", () => this.setLayer(key, { user: true }), sig);
    }
    for (const [key, dot] of Object.entries(r.dots)) {
      dot.addEventListener("click", () => this.setLayer(key, { user: true }), sig);
    }

    r.btnRedline.addEventListener("click", () => this.setMode("redline"), sig);
    r.btnBlueprint.addEventListener("click", () => this.setMode("blueprint"), sig);
    r.prevBtn.addEventListener("click", () => this.prev({ user: true }), sig);
    r.nextBtn.addEventListener("click", () => this.next({ user: true }), sig);
    r.playBtn.addEventListener("click", () => (this._playing ? this.pause() : this.play()), sig);

    // 真实样卡按钮可交互，强化「真实界面」触感
    r.btnSec.addEventListener(
      "click",
      () => this._flashToast("样卡交互正常 · 按钮高 36px · 内圆角 8px"),
      sig
    );
    r.btnPri.addEventListener(
      "click",
      () => this._flashToast("已验证主按钮命中区 · 间隔 8px · 实测对比度达标"),
      sig
    );

    // 叠加层标注胶囊点击可聚焦对应图层
    r.overlaySvg.addEventListener(
      "click",
      (ev) => {
        const target = ev.target instanceof Element ? ev.target.closest("[data-focus-layer]") : null;
        if (!target) return;
        const focusLayer = target.getAttribute("data-focus-layer");
        if (focusLayer && Object.hasOwn(LAYERS, focusLayer)) {
          this.setLayer(focusLayer, { user: true });
        }
      },
      sig
    );

    // 键盘快捷键
    r.shell.addEventListener(
      "keydown",
      (ev) => {
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        if (ev.key === "ArrowRight") {
          ev.preventDefault();
          this.next({ user: true });
        } else if (ev.key === "ArrowLeft") {
          ev.preventDefault();
          this.prev({ user: true });
        } else if (ev.key === " " && ev.target === r.shell) {
          ev.preventDefault();
          if (this._playing) this.pause();
          else this.play();
        } else if (ev.key === "b" || ev.key === "B") {
          ev.preventDefault();
          this.setMode(this._mode === "redline" ? "blueprint" : "redline");
        } else if (ev.key >= "1" && ev.key <= "5") {
          ev.preventDefault();
          this.setLayer(LAYER_ORDER[Number(ev.key) - 1], { user: true });
        } else if (ev.key === "0") {
          ev.preventDefault();
          this.setLayer("all", { user: true });
        }
      },
      sig
    );
  }

  _setupObserver() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver(() => {
        this._scheduleDraw(false);
      });
      this._ro.observe(this._refs.stage);
      this._ro.observe(this._refs.card);
    }
  }

  _flashToast(msg) {
    const r = this._refs;
    if (!r) return;
    r.toast.textContent = msg;
    r.toast.dataset.show = "1";
    if (this._toastTimer !== null) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toastTimer = null;
      if (this._refs) this._refs.toast.dataset.show = "0";
    }, 2000);
  }

  _updateUiState() {
    const r = this._refs;
    if (!r) return;

    for (const [key, btn] of Object.entries(r.chips)) {
      btn.setAttribute("aria-pressed", key === this._layer ? "true" : "false");
    }
    for (const [key, dot] of Object.entries(r.dots)) {
      if (key === this._layer) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    }

    r.btnRedline.setAttribute("aria-pressed", this._mode === "redline" ? "true" : "false");
    r.btnBlueprint.setAttribute("aria-pressed", this._mode === "blueprint" ? "true" : "false");
    r.stage.dataset.mode = this._mode;
    r.cornerTxt.textContent =
      this._mode === "blueprint" ? "BLUEPRINT · 骨架几何" : "REDLINE · 1:1 实测";

    const stepIdx = LAYER_ORDER.indexOf(this._layer);
    r.stepBadge.textContent =
      stepIdx === -1 ? "ALL · 5 LAYERS" : `0${stepIdx + 1} / 0${LAYER_ORDER.length}`;

    r.playBtn.setAttribute("aria-pressed", this._playing ? "true" : "false");
    r.playIconWrap.textContent = "";
    r.playIconWrap.appendChild(this._makePlaySvg(this._playing));
    r.playLabel.textContent = this._playing ? "暂停巡演" : "自动巡演";

    r.tourBar.dataset.active = this._playing ? "1" : "0";
    if (!this._playing) {
      r.tourFill.style.transform = "scaleX(0)";
    }

    const def = Object.hasOwn(LAYERS, this._layer) ? LAYERS[this._layer] : LAYERS.spacing;
    r.ratIndex.textContent = `${def.index} · ${def.label}`;
    r.ratHeadline.textContent = def.headline;
    r.ratMetric.textContent = def.metric;
    r.ratReason.textContent = def.reason;
    r.naiveText.textContent = def.naive;
    r.specText.textContent = def.spec;
  }

  _startTourLoop() {
    if (this._tourRaf) {
      cancelAnimationFrame(this._tourRaf);
      this._tourRaf = 0;
    }
    this._tourStart = performance.now();
    const tick = (now) => {
      if (!this._playing || !this.isConnected) {
        this._tourRaf = 0;
        return;
      }
      const elapsed = now - this._tourStart;
      const p = Math.min(1, elapsed / TOUR_MS);
      if (this._refs) {
        this._refs.tourFill.style.transform = `scaleX(${p.toFixed(4)})`;
      }
      if (elapsed >= TOUR_MS) {
        this._tourStart = now;
        this.next({ user: false });
      }
      this._tourRaf = requestAnimationFrame(tick);
    };
    this._tourRaf = requestAnimationFrame(tick);
  }

  _scheduleDraw(animate = true) {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this._renderOverlay(animate);
    });
  }

  _palette() {
    if (this._mode === "blueprint") {
      return {
        stroke: "#7dd3fc",
        strokeStrong: "#f0f9ff",
        fill: "rgba(56, 189, 248, 0.16)",
        fillAlt: "rgba(186, 230, 253, 0.14)",
        guide: "rgba(125, 211, 252, 0.72)",
        pillBg: "#071a33",
        pillStroke: "rgba(125, 211, 252, 0.75)",
        pillText: "#f0f9ff",
        passBg: "#064e3b",
        passText: "#a7f3d0",
      };
    }
    const dark = this.getAttribute("theme") === "dark";
    return dark
      ? {
          stroke: "#fb7185",
          strokeStrong: "#fda4af",
          fill: "rgba(251, 113, 133, 0.16)",
          fillAlt: "rgba(91, 140, 255, 0.16)",
          guide: "rgba(251, 113, 133, 0.78)",
          pillBg: "#2a1219",
          pillStroke: "rgba(251, 113, 133, 0.6)",
          pillText: "#ffe4e6",
          passBg: "#064e3b",
          passText: "#6ee7b7",
        }
      : {
          stroke: "#e11d48",
          strokeStrong: "#be123c",
          fill: "rgba(225, 29, 72, 0.12)",
          fillAlt: "rgba(37, 88, 232, 0.11)",
          guide: "rgba(225, 29, 72, 0.72)",
          pillBg: "#18181b",
          pillStroke: "rgba(225, 29, 72, 0.55)",
          pillText: "#ffffff",
          passBg: "#065f46",
          passText: "#ecfdf5",
        };
  }

  _measureContrast(el, bgEl) {
    const csFg = getComputedStyle(el);
    const csBg = getComputedStyle(bgEl);
    const csCard = getComputedStyle(this._refs.card);
    const base = parseRgba(csCard.backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    const opaqueBase = base.a < 1 ? blendOver(base, { r: 255, g: 255, b: 255, a: 1 }) : base;

    let bg = parseRgba(csBg.backgroundColor) || opaqueBase;
    if (bg.a < 1) bg = blendOver(bg, opaqueBase);

    let fg = parseRgba(csFg.color) || { r: 23, g: 24, b: 26, a: 1 };
    if (fg.a < 1) fg = blendOver(fg, bg);

    const ratio = contrastRatio(fg, bg);
    return {
      ratio,
      label: `${ratio.toFixed(1)}:1`,
      grade: wcagGrade(ratio),
      fgHex: rgbToHex(fg),
      bgHex: rgbToHex(bg),
    };
  }

  _renderOverlay(animate) {
    const r = this._refs;
    if (!r || !this.isConnected) return;

    const svg = r.overlaySvg;
    const sr = r.stage.getBoundingClientRect();
    if (sr.width < 20 || sr.height < 20) return;

    const W = sr.width;
    const H = sr.height;
    const compact = W < 500;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.textContent = "";

    const rel = (el) => {
      const b = el.getBoundingClientRect();
      return {
        l: b.left - sr.left,
        t: b.top - sr.top,
        r: b.right - sr.left,
        b: b.bottom - sr.top,
        w: b.width,
        h: b.height,
        cx: b.left - sr.left + b.width / 2,
        cy: b.top - sr.top + b.height / 2,
      };
    };

    const m = {
      card: rel(r.card),
      badge: rel(r.badge),
      title: rel(r.title),
      desc: rel(r.desc),
      tray: rel(r.tray),
      m1Label: rel(r.m1Label),
      m1Val: rel(r.m1Val),
      actions: rel(r.actions),
      btnSec: rel(r.btnSec),
      btnPri: rel(r.btnPri),
    };

    const pal = this._palette();
    const shouldAnim = animate && !this._isReduced();
    let seq = 0;

    const nextIdx = () => seq++;

    const addLine = (parent, x1, y1, x2, y2, opts = {}) => {
      const len = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      const attrs = {
        x1: x1.toFixed(1),
        y1: y1.toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: opts.stroke || pal.stroke,
        "stroke-width": opts.width || 1.25,
        "stroke-linecap": "round",
      };
      if (opts.dash) attrs["stroke-dasharray"] = opts.dash;
      const line = svgEl("line", attrs);
      if (shouldAnim && !opts.dash) {
        line.classList.add("rl-draw");
        line.style.setProperty("--len", `${len.toFixed(1)}`);
        line.style.setProperty("--i", String(opts.i ?? nextIdx()));
      } else if (shouldAnim) {
        line.classList.add("rl-fade");
        line.style.setProperty("--i", String(opts.i ?? nextIdx()));
      }
      parent.appendChild(line);
      return line;
    };

    const addPath = (parent, d, lenHint, opts = {}) => {
      const attrs = {
        d,
        fill: opts.fill || "none",
        stroke: opts.stroke || pal.stroke,
        "stroke-width": opts.width || 1.5,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      };
      if (opts.dash) attrs["stroke-dasharray"] = opts.dash;
      const p = svgEl("path", attrs);
      if (shouldAnim && !opts.dash && lenHint > 0) {
        p.classList.add("rl-draw");
        p.style.setProperty("--len", `${lenHint.toFixed(1)}`);
        p.style.setProperty("--i", String(opts.i ?? nextIdx()));
      } else if (shouldAnim) {
        p.classList.add("rl-fade");
        p.style.setProperty("--i", String(opts.i ?? nextIdx()));
      }
      parent.appendChild(p);
      return p;
    };

    const addBand = (parent, x, y, w, h, opts = {}) => {
      if (w <= 0 || h <= 0) return;
      const rect = svgEl("rect", {
        x: x.toFixed(1),
        y: y.toFixed(1),
        width: w.toFixed(1),
        height: h.toFixed(1),
        rx: opts.rx || 0,
        fill: opts.fill || pal.fill,
        stroke: opts.stroke || "none",
        "stroke-width": opts.stroke ? 1 : 0,
      });
      if (shouldAnim) {
        rect.classList.add("rl-fade");
        rect.style.setProperty("--i", String(opts.i ?? nextIdx()));
      }
      parent.appendChild(rect);
    };

    const addPill = (parent, cx, cy, text, opts = {}) => {
      const txt = String(text);
      // 估算中英文混合宽度，防止胶囊裁切
      let charUnits = 0;
      for (const ch of txt) charUnits += ch.charCodeAt(0) > 127 ? 1.65 : 1;
      const padX = opts.swatches ? 26 : 12;
      const pw = Math.max(36, Math.round(charUnits * 6.3 + padX));
      const ph = 20;
      const x = clamp(cx - pw / 2, 6, W - pw - 6);
      const y = clamp(cy - ph / 2, 6, H - ph - 6);

      const g = svgEl("g", {
        class: shouldAnim ? "rl-pill" : "",
        "data-focus-layer": opts.layer || "",
      });
      if (shouldAnim) g.style.setProperty("--i", String(opts.i ?? nextIdx()));

      g.appendChild(
        svgEl("rect", {
          x: x.toFixed(1),
          y: y.toFixed(1),
          width: pw,
          height: ph,
          rx: 5,
          fill: opts.bg || pal.pillBg,
          stroke: opts.border || pal.pillStroke,
          "stroke-width": "1",
        })
      );

      let textX = x + pw / 2;
      if (opts.swatches) {
        const [fgHex, bgHex] = opts.swatches;
        g.appendChild(
          svgEl("circle", {
            cx: (x + 10).toFixed(1),
            cy: (y + ph / 2).toFixed(1),
            r: "3.6",
            fill: bgHex,
            stroke: "rgba(255,255,255,0.45)",
            "stroke-width": "0.8",
          })
        );
        g.appendChild(
          svgEl("circle", {
            cx: (x + 15.5).toFixed(1),
            cy: (y + ph / 2).toFixed(1),
            r: "3.6",
            fill: fgHex,
            stroke: "rgba(255,255,255,0.55)",
            "stroke-width": "0.8",
          })
        );
        textX = x + 23 + (pw - 25) / 2;
      }

      const label = svgEl("text", {
        x: textX.toFixed(1),
        y: (y + ph / 2 + 3.6).toFixed(1),
        "text-anchor": "middle",
        fill: opts.color || pal.pillText,
        "font-family": '"Geist Mono", ui-monospace, monospace',
        "font-size": "10.5",
        "font-weight": "600",
      });
      label.textContent = txt;
      g.appendChild(label);
      parent.appendChild(g);
      return { x, y, w: pw, h: ph, cx: x + pw / 2, cy: y + ph / 2 };
    };

    const drawIBeamV = (parent, x, y1, y2, idx) => {
      addLine(parent, x, y1, x, y2, { i: idx });
      addLine(parent, x - 3.5, y1, x + 3.5, y1, { i: idx });
      addLine(parent, x - 3.5, y2, x + 3.5, y2, { i: idx });
    };

    const drawIBeamH = (parent, x1, x2, y, idx) => {
      addLine(parent, x1, y, x2, y, { i: idx });
      addLine(parent, x1, y - 3.5, x1, y + 3.5, { i: idx });
      addLine(parent, x2, y - 3.5, x2, y + 3.5, { i: idx });
    };

    const showLayer = (id) => this._layer === "all" || this._layer === id;
    const dimOther = this._layer === "all";

    // ========== 1. SPACING 间距尺寸线 ==========
    if (showLayer("spacing")) {
      const g = svgEl("g", { opacity: dimOther ? "0.92" : "1" });
      const topPad = Math.round(m.badge.t - m.card.t);
      const leftPad = Math.round(m.title.l - m.card.l);
      const gapTitleDesc = Math.round(m.desc.t - m.title.b);
      const gapDescTray = Math.round(m.tray.t - m.desc.b);
      const gapTrayAct = Math.round(m.actions.t - m.tray.b);
      const gapBtns = Math.round(m.btnPri.l - m.btnSec.r);

      // 顶部留白条
      addBand(g, m.card.l + 12, m.card.t, m.card.w - 24, topPad, { i: 0 });
      drawIBeamV(g, m.card.cx, m.card.t, m.badge.t, 0);
      addPill(g, m.card.cx, m.card.t - 15, `上留白 ${topPad}px`, { layer: "spacing", i: 0 });

      // 左侧留白条
      addBand(g, m.card.l, m.title.t, leftPad, m.title.h, { i: 1 });
      drawIBeamH(g, m.card.l, m.title.l, m.title.cy, 1);
      if (!compact) {
        addLine(g, m.card.l, m.title.cy, m.card.l - 18, m.title.cy, { i: 1, dash: "2 2" });
        addPill(g, m.card.l - 46, m.title.cy, `${leftPad}px`, { layer: "spacing", i: 1 });
      } else {
        addPill(g, m.card.l + 24, m.card.t + topPad / 2, `左 ${leftPad}px`, { layer: "spacing", i: 1 });
      }

      // 标题 -> 说明间距
      addBand(g, m.title.l, m.title.b, m.desc.w, gapTitleDesc, { i: 2 });
      const rx1 = compact ? m.card.r - 22 : m.card.r + 14;
      drawIBeamV(g, rx1, m.title.b, m.desc.t, 2);
      addPill(g, compact ? m.card.r - 44 : m.card.r + 48, (m.title.b + m.desc.t) / 2, `${gapTitleDesc}px`, {
        layer: "spacing",
        i: 2,
      });

      // 说明 -> 托盘间距
      addBand(g, m.tray.l, m.desc.b, m.tray.w, gapDescTray, { i: 3 });
      drawIBeamV(g, m.card.cx, m.desc.b, m.tray.t, 3);
      addPill(g, compact ? m.card.cx + 34 : m.card.r + 50, (m.desc.b + m.tray.t) / 2, `块距 ${gapDescTray}px`, {
        layer: "spacing",
        i: 3,
      });
      if (!compact) {
        addLine(g, m.tray.r, (m.desc.b + m.tray.t) / 2, m.card.r + 14, (m.desc.b + m.tray.t) / 2, {
          i: 3,
          dash: "2 2",
        });
      }

      // 托盘 -> 按钮组间距
      addBand(g, m.tray.l, m.tray.b, m.tray.w, gapTrayAct, { i: 4 });
      drawIBeamV(g, m.card.cx, m.tray.b, m.actions.t, 4);
      if (!compact) {
        addLine(g, m.card.l, (m.tray.b + m.actions.t) / 2, m.card.l - 16, (m.tray.b + m.actions.t) / 2, {
          i: 4,
          dash: "2 2",
        });
        addPill(g, m.card.l - 48, (m.tray.b + m.actions.t) / 2, `${gapTrayAct}px`, { layer: "spacing", i: 4 });
      }

      // 按钮水平间隙
      addBand(g, m.btnSec.r, m.btnSec.t, gapBtns, m.btnSec.h, { i: 5 });
      drawIBeamH(g, m.btnSec.r, m.btnPri.l, m.btnSec.b + 10, 5);
      addLine(g, m.btnSec.r, m.btnSec.b, m.btnSec.r, m.btnSec.b + 13, { i: 5, dash: "2 2" });
      addLine(g, m.btnPri.l, m.btnPri.b, m.btnPri.l, m.btnPri.b + 13, { i: 5, dash: "2 2" });
      addPill(g, (m.btnSec.r + m.btnPri.l) / 2, m.card.b + 20, `按钮距 ${gapBtns}px`, {
        layer: "spacing",
        i: 5,
      });

      svg.appendChild(g);
    }

    // ========== 2. RADIUS 内外同心圆角弧标 ==========
    if (showLayer("radius")) {
      const g = svgEl("g", { opacity: dimOther ? "0.92" : "1" });
      const R_OUT = 20;
      const R_IN = 8;
      const INSET = Math.round(m.btnSec.l - m.card.l);

      // 左下角：外卡 20px 与 按钮 8px 的同心几何圆心！
      const cx = m.card.l + R_OUT;
      const cy = m.card.b - R_OUT;

      // 同心环扇区高亮（外弧到内弧之间 12px 环形带）
      const ringD = [
        `M ${m.card.l.toFixed(1)} ${cy.toFixed(1)}`,
        `A ${R_OUT} ${R_OUT} 0 0 0 ${cx.toFixed(1)} ${m.card.b.toFixed(1)}`,
        `L ${cx.toFixed(1)} ${(m.card.b - INSET).toFixed(1)}`,
        `A ${R_IN} ${R_IN} 0 0 1 ${(m.card.l + INSET).toFixed(1)} ${cy.toFixed(1)}`,
        "Z",
      ].join(" ");
      addPath(g, ringD, 0, { fill: pal.fill, stroke: "none", i: 0 });

      // 外圆角四分之一弧
      const outerArcD = `M ${m.card.l.toFixed(1)} ${cy.toFixed(1)} A ${R_OUT} ${R_OUT} 0 0 0 ${cx.toFixed(1)} ${m.card.b.toFixed(1)}`;
      addPath(g, outerArcD, (Math.PI * R_OUT) / 2, { width: 2.2, stroke: pal.strokeStrong, i: 0 });

      // 内圆角四分之一弧
      const innerArcD = `M ${(m.card.l + INSET).toFixed(1)} ${cy.toFixed(1)} A ${R_IN} ${R_IN} 0 0 0 ${cx.toFixed(1)} ${(m.card.b - INSET).toFixed(1)}`;
      addPath(g, innerArcD, (Math.PI * R_IN) / 2, { width: 2.2, stroke: pal.stroke, i: 1 });

      // 共享圆心十字准星与半径矢量
      addLine(g, cx - 5, cy, cx + 5, cy, { width: 1.1, i: 1 });
      addLine(g, cx, cy - 5, cx, cy + 5, { width: 1.1, i: 1 });
      g.appendChild(
        svgEl("circle", {
          cx: cx.toFixed(1),
          cy: cy.toFixed(1),
          r: "2.4",
          fill: pal.strokeStrong,
        })
      );
      const radX = cx - R_OUT * Math.SQRT1_2;
      const radY = cy + R_OUT * Math.SQRT1_2;
      addLine(g, cx, cy, radX, radY, { dash: "2 2", width: 1.1, i: 2 });

      // 左下引线 + 同心公式胶囊
      const tagX = compact ? m.card.l + 82 : m.card.l - 12;
      const tagY = m.card.b + 22;
      addLine(g, radX, radY, radX - (compact ? 0 : 12), tagY - 10, { i: 2 });
      addPill(g, tagX, tagY, `同心 ${R_OUT} − ${INSET} = ${R_IN}px`, { layer: "radius", i: 2 });

      // 右上角外圆角弧标
      const trx = m.card.r - R_OUT;
      const tryY = m.card.t + R_OUT;
      const topRightArc = `M ${trx.toFixed(1)} ${m.card.t.toFixed(1)} A ${R_OUT} ${R_OUT} 0 0 1 ${m.card.r.toFixed(1)} ${tryY.toFixed(1)}`;
      addPath(g, topRightArc, (Math.PI * R_OUT) / 2, { width: 2.2, stroke: pal.strokeStrong, i: 3 });
      addLine(g, trx, tryY, trx + R_OUT * Math.SQRT1_2, tryY - R_OUT * Math.SQRT1_2, {
        dash: "2 2",
        width: 1.1,
        i: 3,
      });
      g.appendChild(svgEl("circle", { cx: trx.toFixed(1), cy: tryY.toFixed(1), r: "2.2", fill: pal.stroke }));
      addPill(g, compact ? m.card.r - 36 : m.card.r + 42, m.card.t - 15, `R外 ${R_OUT}px`, {
        layer: "radius",
        i: 3,
      });

      // 托盘右上内圆角 8px
      const trayArc = `M ${(m.tray.r - R_IN).toFixed(1)} ${m.tray.t.toFixed(1)} A ${R_IN} ${R_IN} 0 0 1 ${m.tray.r.toFixed(1)} ${(m.tray.t + R_IN).toFixed(1)}`;
      addPath(g, trayArc, (Math.PI * R_IN) / 2, { width: 2, stroke: pal.stroke, i: 4 });
      if (!compact) {
        addLine(g, m.tray.r, m.tray.t + 4, m.card.r + 20, m.tray.t + 4, { i: 4 });
        addPill(g, m.card.r + 56, m.tray.t + 4, `托盘 R内 ${R_IN}px`, { layer: "radius", i: 4 });
      }

      // 徽标全圆角 999px
      addPill(g, compact ? m.badge.cx + 10 : m.card.l - 48, compact ? m.card.t - 15 : m.badge.cy, "徽标 999px", {
        layer: "radius",
        i: 5,
      });
      if (!compact) {
        addLine(g, m.badge.l, m.badge.cy, m.card.l - 12, m.badge.cy, { i: 5 });
      }

      svg.appendChild(g);
    }

    // ========== 3. TYPOGRAPHY 字号行高引线 ==========
    if (showLayer("typography")) {
      const g = svgEl("g", { opacity: dimOther ? "0.92" : "1" });

      // 标题行盒
      addBand(g, m.title.l, m.title.t, m.title.w, m.title.h, { fill: pal.fill, rx: 3, i: 0 });
      addLine(g, m.title.l, m.title.t, m.title.r, m.title.t, { width: 0.9, dash: "3 2", i: 0 });
      addLine(g, m.title.l, m.title.b, m.title.r, m.title.b, { width: 0.9, dash: "3 2", i: 0 });
      if (!compact) {
        addLine(g, m.title.r + 2, m.title.cy, m.card.r + 16, m.title.cy, { i: 0 });
        addPill(g, m.card.r + 62, m.title.cy, "17/24px · 650", { layer: "typography", i: 0 });
      } else {
        addPill(g, m.card.cx, m.card.t - 16, "标题 17/24px · 650", { layer: "typography", i: 0 });
      }

      // 正文行盒
      addBand(g, m.desc.l, m.desc.t, m.desc.w, m.desc.h, { fill: pal.fillAlt, rx: 3, i: 1 });
      if (!compact) {
        addLine(g, m.desc.l - 2, m.desc.cy, m.card.l - 14, m.desc.cy, { i: 1 });
        addPill(g, m.card.l - 58, m.desc.cy, "13/20 · 1.54×", { layer: "typography", i: 1 });
      } else {
        addPill(g, m.card.r - 58, m.desc.t - 2, "正文 13/20px", { layer: "typography", i: 1 });
      }

      // 等宽指标数字行盒
      addBand(g, m.m1Val.l, m.m1Val.t, m.m1Val.w, m.m1Val.h, { fill: pal.fill, rx: 3, i: 2 });
      if (!compact) {
        addLine(g, m.m1Val.l - 2, m.m1Val.cy, m.card.l - 14, m.m1Val.cy, { i: 2 });
        addPill(g, m.card.l - 56, m.m1Val.cy, "16px 等宽数字", { layer: "typography", i: 2 });
      } else {
        addPill(g, m.card.cx, m.card.b + 20, "指标 16/20px · tabular", { layer: "typography", i: 2 });
      }

      // 徽标微字号
      if (!compact) {
        addLine(g, m.badge.cx, m.badge.t, m.badge.cx, m.card.t - 8, { i: 3 });
        addPill(g, m.badge.cx + 12, m.card.t - 18, "徽标 11/16px · 600", { layer: "typography", i: 3 });
      }

      svg.appendChild(g);
    }

    // ========== 4. BASELINE 对齐基线 ==========
    if (showLayer("baseline")) {
      const g = svgEl("g", { opacity: dimOther ? "0.92" : "1" });
      const leftRailX = m.title.l;
      const rightRailX = m.tray.r;
      const railTop = Math.max(24, m.card.t - 14);
      const railBot = Math.min(H - 22, m.card.b + 16);

      // 主左对齐光学轴（贯穿徽标、标题、正文、托盘标签）
      addLine(g, leftRailX, railTop, leftRailX, railBot, { width: 1.5, stroke: pal.strokeStrong, i: 0 });
      const anchors = [m.badge.cy, m.title.cy, m.desc.t + 10, m.m1Label.cy, m.m1Val.cy];
      for (const ay of anchors) {
        const d = `M ${leftRailX} ${ay - 3.5} L ${leftRailX + 3.5} ${ay} L ${leftRailX} ${ay + 3.5} L ${leftRailX - 3.5} ${ay} Z`;
        addPath(g, d, 0, { fill: pal.strokeStrong, stroke: "none", i: 1 });
      }
      addPill(g, leftRailX + (compact ? 42 : 0), m.card.t - 18, `左主轴 X = ${Math.round(m.title.l - m.card.l)}px`, {
        layer: "baseline",
        i: 1,
      });

      // 右缘结构对齐轴（托盘右缘 + 主按钮右缘）
      addLine(g, rightRailX, m.card.t - 8, rightRailX, railBot, {
        width: 1.15,
        stroke: pal.guide,
        dash: "4 3",
        i: 2,
      });
      if (!compact) {
        addPill(g, rightRailX + 44, m.card.t - 18, `右约束 12px`, { layer: "baseline", i: 2 });
      }

      // 按钮组 36px 水平中轴线
      const btnAxisY = m.btnSec.cy;
      const axL = compact ? m.card.l - 4 : m.card.l - 22;
      const axR = compact ? m.card.r + 4 : m.card.r + 22;
      addLine(g, axL, btnAxisY, axR, btnAxisY, { width: 1.3, stroke: pal.stroke, dash: "5 3", i: 3 });
      g.appendChild(svgEl("circle", { cx: m.btnSec.cx.toFixed(1), cy: btnAxisY.toFixed(1), r: "2.8", fill: pal.strokeStrong }));
      g.appendChild(svgEl("circle", { cx: m.btnPri.cx.toFixed(1), cy: btnAxisY.toFixed(1), r: "2.8", fill: pal.strokeStrong }));
      addPill(g, m.card.cx, m.card.b + 20, `按钮同高 H = ${Math.round(m.btnSec.h)}px 中轴对齐`, {
        layer: "baseline",
        i: 3,
      });

      svg.appendChild(g);
    }

    // ========== 5. CONTRAST 实时 WCAG 对比度读数 ==========
    if (showLayer("contrast")) {
      const g = svgEl("g", { opacity: dimOther ? "0.95" : "1" });
      const samples = [
        {
          el: r.title,
          bgEl: r.card,
          box: m.title,
          tag: "标题",
          anchorX: Math.min(m.title.r - 4, m.title.l + 144),
          anchorY: m.title.cy,
          pillX: compact ? m.card.cx : m.card.r + 64,
          pillY: compact ? m.card.t - 17 : m.title.cy,
        },
        {
          el: r.desc,
          bgEl: r.card,
          box: m.desc,
          tag: "正文",
          anchorX: m.desc.l + 5,
          anchorY: m.desc.t + 10,
          pillX: compact ? m.card.l + 68 : m.card.l - 60,
          pillY: compact ? m.desc.b + 10 : m.desc.cy,
        },
        {
          el: r.btnPri,
          bgEl: r.btnPri,
          box: m.btnPri,
          tag: "按钮",
          anchorX: m.btnPri.r - 14,
          anchorY: m.btnPri.cy,
          pillX: compact ? m.card.cx : m.card.r + 64,
          pillY: compact ? m.card.b + 21 : m.btnPri.cy,
        },
      ];

      samples.forEach((s, idx) => {
        const res = this._measureContrast(s.el, s.bgEl);
        const pass = res.ratio >= 4.5;

        // 采样准星点
        g.appendChild(
          svgEl("circle", {
            cx: s.anchorX.toFixed(1),
            cy: s.anchorY.toFixed(1),
            r: "5",
            fill: "none",
            stroke: pal.strokeStrong,
            "stroke-width": "1.4",
          })
        );
        g.appendChild(
          svgEl("circle", {
            cx: s.anchorX.toFixed(1),
            cy: s.anchorY.toFixed(1),
            r: "2",
            fill: pal.strokeStrong,
          })
        );

        // 引线
        const midX = compact ? s.anchorX : s.pillX > s.anchorX ? m.card.r + 14 : m.card.l - 14;
        if (!compact) {
          addLine(g, s.anchorX + (s.pillX > s.anchorX ? 5 : -5), s.anchorY, midX, s.pillY, { i: idx });
        } else {
          addLine(g, s.anchorX, s.anchorY, s.anchorX, s.pillY, { dash: "2 2", i: idx });
        }

        addPill(g, s.pillX, s.pillY, `${s.tag} ${res.label} ${res.grade}`, {
          layer: "contrast",
          i: idx,
          swatches: [res.fgHex, res.bgHex],
          bg: pass ? pal.passBg : pal.pillBg,
          color: pass ? pal.passText : pal.pillText,
          border: pass ? "rgba(52, 211, 153, 0.55)" : pal.pillStroke,
        });
      });

      // 当单开对比度图层时，把实时测算值同步写入底部说明卡指标胶囊
      if (this._layer === "contrast") {
        const tRes = this._measureContrast(r.title, r.card);
        const dRes = this._measureContrast(r.desc, r.card);
        const bRes = this._measureContrast(r.btnPri, r.btnPri);
        r.ratMetric.textContent = `标题 ${tRes.label} · 正文 ${dRes.label} · 按钮 ${bRes.label}`;
      }

      svg.appendChild(g);
    }
  }
}

if (!customElements.get("dp-redline-walkthrough")) {
  customElements.define("dp-redline-walkthrough", DpRedlineWalkthrough);
}
export { DpRedlineWalkthrough };
