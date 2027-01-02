// <dp-iso-wireframe-anatomy> — 可旋转拆层的 4 层等距线框解剖图
// 零外部依赖原生 Web Component，纯 CSS 3D + 精细 SVG 线框，支持视角拖拽、Z 轴拆层、层选解剖与三风格切换。

const DEFAULT_YAW = -34;
const DEFAULT_PITCH = 56;
const EXPLODED_SPREAD = 46;
const COLLAPSED_SPREAD = 4;
const MIN_PITCH = 18;
const MAX_PITCH = 78;
const MIN_SPREAD = 0;
const MAX_SPREAD = 72;

const STYLE_MODES = {
  wireframe: { id: "wireframe", label: "极简线框" },
  blueprint: { id: "blueprint", label: "工程蓝图" },
  translucent: { id: "translucent", label: "半透实面" },
};

const VIEW_MODES = {
  exploded: { id: "exploded", label: "爆炸图" },
  collapsed: { id: "collapsed", label: "收合" },
};

const LAYERS = [
  {
    id: "base",
    index: 0,
    code: "01",
    short: "BASE",
    name: "底板层",
    en: "Foundation Grid",
    role: "空间基准与断点约束",
    summary:
      "承托整套界面的坐标原点、12 列栅格与安全边距，为上方所有图层提供统一的对齐标尺与响应式缩放边界。",
    specs: [
      { label: "坐标系", value: "12列 · 8px" },
      { label: "职责边界", value: "纯几何占位" },
      { label: "耦合层级", value: "L0 静态基准" },
    ],
    primitives: ["安全区角标", "列槽虚线", "基线刻度", "断点标尺"],
  },
  {
    id: "state",
    index: 1,
    code: "02",
    short: "STATE",
    name: "状态引擎层",
    en: "State & Signal Bus",
    role: "状态机流转与数据调度",
    summary:
      "维护视图状态节点、事件总线与派生计算，把交互输入归约成确定的状态快照，不直接掺杂任何视觉样式细节。",
    specs: [
      { label: "调度节拍", value: "16ms / rAF" },
      { label: "职责边界", value: "单向状态流" },
      { label: "耦合层级", value: "L1 逻辑中枢" },
    ],
    primitives: ["状态节点", "45° 总线", "流向箭头", "队列遥测"],
  },
  {
    id: "surface",
    index: 2,
    code: "03",
    short: "SURF",
    name: "表面材质层",
    en: "Surface & Tokens",
    role: "容器层次与主题令牌",
    summary:
      "将状态数据映射为圆角卡片、发丝描边、字阶排版与明暗令牌，承担视觉层次表达与陌生主题换肤响应。",
    specs: [
      { label: "令牌口径", value: "8 项令牌" },
      { label: "职责边界", value: "材质与层次" },
      { label: "耦合层级", value: "L2 表现表层" },
    ],
    primitives: ["圆角容器", "斜线景深", "发丝描边", "色板令牌"],
  },
  {
    id: "feedback",
    index: 3,
    code: "04",
    short: "FX",
    name: "交互反馈层",
    en: "Interaction & Motion",
    role: "指针命中与物理微动效",
    summary:
      "覆盖在最上层的指针热区、焦点双环、拖拽轨迹与瞬时波纹反馈，保证每次按压、悬停与键盘切换都有即时回响。",
    specs: [
      { label: "响应曲线", value: "220ms 弹簧" },
      { label: "职责边界", value: "指针与键盘" },
      { label: "耦合层级", value: "L3 触控顶层" },
    ],
    primitives: ["命中波纹", "贝塞尔轨", "焦点双环", "弹簧曲线"],
  },
];

const LAYER_BY_ID = Object.create(null);
for (const layer of LAYERS) {
  LAYER_BY_ID[layer.id] = layer;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildLayerSvg(id) {
  if (id === "base") {
    return `<svg class="plate-svg" viewBox="0 0 240 160" fill="none" aria-hidden="true">
      <rect class="s-frame" x="10" y="10" width="220" height="140" rx="8"/>
      <g class="s-grid">
        <line x1="36" y1="18" x2="36" y2="142"/>
        <line x1="62" y1="18" x2="62" y2="142"/>
        <line x1="88" y1="18" x2="88" y2="142"/>
        <line x1="114" y1="18" x2="114" y2="142"/>
        <line x1="140" y1="18" x2="140" y2="142"/>
        <line x1="166" y1="18" x2="166" y2="142"/>
        <line x1="192" y1="18" x2="192" y2="142"/>
        <line x1="218" y1="18" x2="218" y2="142"/>
        <line x1="18" y1="42" x2="222" y2="42"/>
        <line x1="18" y1="74" x2="222" y2="74"/>
        <line x1="18" y1="106" x2="222" y2="106"/>
        <line x1="18" y1="138" x2="222" y2="138"/>
      </g>
      <g class="s-major">
        <path d="M18 28V18H28M222 28V18H212M18 132V142H28M222 132V142H212"/>
        <line x1="114" y1="66" x2="126" y2="66"/>
        <line x1="120" y1="60" x2="120" y2="72"/>
        <circle cx="120" cy="66" r="14" stroke-dasharray="3 3"/>
      </g>
      <g class="s-accent">
        <rect x="36" y="42" width="156" height="64" rx="4" stroke-dasharray="4 3"/>
        <circle class="s-dot" cx="36" cy="42" r="2.5"/>
        <circle class="s-dot" cx="192" cy="42" r="2.5"/>
        <circle class="s-dot" cx="36" cy="106" r="2.5"/>
        <circle class="s-dot" cx="192" cy="106" r="2.5"/>
      </g>
      <text class="s-label" x="20" y="132">GRID 12×4 · ORIGIN 0,0</text>
      <text class="s-label" x="176" y="29">366 / 1440</text>
    </svg>`;
  }

  if (id === "state") {
    return `<svg class="plate-svg" viewBox="0 0 240 160" fill="none" aria-hidden="true">
      <rect class="s-frame" x="10" y="10" width="220" height="140" rx="8"/>
      <g class="s-grid">
        <line x1="24" y1="80" x2="216" y2="80"/>
        <line x1="120" y1="22" x2="120" y2="138"/>
      </g>
      <g class="s-major">
        <rect class="s-fill-soft" x="24" y="34" width="54" height="30" rx="6"/>
        <rect class="s-fill-soft" x="100" y="34" width="56" height="30" rx="6"/>
        <rect class="s-fill-soft" x="100" y="96" width="56" height="30" rx="6"/>
        <rect class="s-fill-soft" x="172" y="64" width="46" height="32" rx="6"/>
        <path d="M78 49H100"/>
        <path d="M128 64V96"/>
        <path d="M156 49H166L172 72"/>
        <path d="M156 111H166L172 88"/>
        <path d="M51 64V111H100" stroke-dasharray="3 3"/>
      </g>
      <g class="s-accent">
        <path class="s-bus" d="M78 49H100M156 49H166L172 72M128 64V96"/>
        <polygon class="s-dot" points="99,49 93,46 93,52"/>
        <polygon class="s-dot" points="128,95 125,89 131,89"/>
        <circle class="s-dot s-pulse" cx="128" cy="79" r="3"/>
        <circle class="s-dot" cx="51" cy="49" r="2.2"/>
        <circle class="s-dot" cx="195" cy="80" r="2.5"/>
      </g>
      <text class="s-label" x="33" y="52">IDLE</text>
      <text class="s-label" x="110" y="52">ACTIVE</text>
      <text class="s-label" x="114" y="114">SYNC</text>
      <text class="s-label" x="181" y="83">OUT</text>
      <text class="s-label" x="24" y="136">BUS · 16ms TICK · 4 NODES</text>
    </svg>`;
  }

  if (id === "surface") {
    return `<svg class="plate-svg" viewBox="0 0 240 160" fill="none" aria-hidden="true">
      <rect class="s-frame" x="10" y="10" width="220" height="140" rx="8"/>
      <g class="s-major">
        <rect class="s-fill-soft" x="24" y="24" width="192" height="112" rx="12"/>
        <line x1="24" y1="50" x2="216" y2="50"/>
        <rect x="34" y="60" width="84" height="64" rx="8"/>
        <rect x="128" y="60" width="78" height="28" rx="6"/>
        <rect x="128" y="96" width="78" height="28" rx="6"/>
      </g>
      <g class="s-grid">
        <line x1="36" y1="74" x2="48" y2="62"/>
        <line x1="36" y1="88" x2="62" y2="62"/>
        <line x1="36" y1="102" x2="76" y2="62"/>
        <line x1="36" y1="116" x2="90" y2="62"/>
        <line x1="48" y1="122" x2="104" y2="66"/>
        <line x1="62" y1="122" x2="116" y2="68"/>
        <line x1="76" y1="122" x2="116" y2="82"/>
        <line x1="90" y1="122" x2="116" y2="96"/>
      </g>
      <g class="s-accent">
        <path d="M24 36A12 12 0 0 1 36 24"/>
        <circle cx="38" cy="37" r="4"/>
        <circle cx="51" cy="37" r="4" class="s-fill-accent"/>
        <circle cx="64" cy="37" r="4"/>
        <line x1="138" y1="74" x2="188" y2="74"/>
        <line x1="138" y1="110" x2="174" y2="110"/>
      </g>
      <text class="s-label" x="150" y="40">R12 · 1PX</text>
      <text class="s-label" x="138" y="69">CARD · A</text>
      <text class="s-label" x="138" y="105">CARD · B</text>
    </svg>`;
  }

  return `<svg class="plate-svg" viewBox="0 0 240 160" fill="none" aria-hidden="true">
    <rect class="s-frame" x="10" y="10" width="220" height="140" rx="8"/>
    <g class="s-grid">
      <circle cx="76" cy="76" r="36" stroke-dasharray="3 3"/>
      <circle cx="76" cy="76" r="24"/>
      <circle cx="76" cy="76" r="12"/>
    </g>
    <g class="s-major">
      <rect x="134" y="44" width="76" height="34" rx="9"/>
      <rect x="130" y="40" width="84" height="42" rx="12" stroke-dasharray="4 3"/>
      <path d="M138 122C150 96 164 100 176 112C186 122 198 106 208 104"/>
      <line x1="134" y1="126" x2="210" y2="126"/>
    </g>
    <g class="s-accent">
      <path class="s-bus" d="M76 76C98 54 118 50 144 60" stroke-dasharray="4 3"/>
      <circle class="s-dot s-pulse" cx="76" cy="76" r="4"/>
      <circle class="s-dot" cx="144" cy="60" r="3"/>
      <path class="s-fill-accent" d="M79 79L85 96L89 90L96 89Z"/>
    </g>
    <text class="s-label" x="148" y="64">FOCUS RING</text>
    <text class="s-label" x="26" y="134">HIT · SPRING 220ms</text>
  </svg>`;
}

const CSS = `
:host {
  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  color: var(--dp-ink, #17181a);

  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f1);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f6f6a);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 16px);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --_plate-w: 224px;
  --_plate-h: 150px;
  --_spread-scale: 1;
  --_pitch: 56deg;
  --_yaw: -34deg;
  --_spread: 46px;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #18191d);
  --_subtle: var(--dp-surface-subtle, #111216);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #94958e);
  --_accent: var(--dp-accent, #6694ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
}

*, *::before, *::after {
  box-sizing: border-box;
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

.card {
  container-type: inline-size;
  width: 100%;
  max-width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04),
    0 12px 28px -14px rgba(0, 0, 0, 0.12);
}

:host([theme="dark"]) .card {
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.28),
    0 16px 36px -14px rgba(0, 0, 0, 0.52);
}

/* Header bar */
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--_line);
}

.title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.eyebrow {
  font-family: var(--_mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--_muted);
}

.title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--_ink);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.seg {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  gap: 2px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.6);
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 9px;
  border-radius: calc(var(--_radius) * 0.42);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 180ms ease-out, color 180ms ease-out, transform 120ms ease-out;
}

.seg-btn:active {
  transform: scale(0.97);
}

.seg-btn[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.seg-btn:focus-visible,
.reset-btn:focus-visible,
.layer-tab:focus-visible,
.stage-viewport:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* Main workspace split */
.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr);
}

.viewport-col {
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--_line);
  min-width: 0;
}

.stage-viewport {
  position: relative;
  width: 100%;
  height: 382px;
  overflow: hidden;
  background-color: var(--_subtle);
  background-image: radial-gradient(color-mix(in srgb, var(--_ink) 12%, transparent) 1px, transparent 1px);
  background-size: 18px 18px;
  background-position: center center;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  transition: background-color 220ms ease-out;
}

.stage-viewport.is-dragging {
  cursor: grabbing;
}

.card[data-wire-style="blueprint"] .stage-viewport {
  background-color: color-mix(in srgb, var(--_accent) 8%, var(--_subtle));
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--_accent) 11%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--_accent) 11%, transparent) 1px, transparent 1px);
  background-size: 22px 22px;
}

.card[data-wire-style="translucent"] .stage-viewport {
  background-image:
    radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--_accent) 12%, transparent), transparent 64%),
    radial-gradient(color-mix(in srgb, var(--_ink) 9%, transparent) 1px, transparent 1px);
  background-size: 100% 100%, 20px 20px;
}

/* Viewport HUD */
.hud-top {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  z-index: 6;
  pointer-events: none;
}

.hud-readout {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--_muted);
  background: color-mix(in srgb, var(--_surface) 86%, transparent);
  border: 1px solid var(--_line);
  padding: 5px 8px;
  border-radius: 6px;
}

.reset-btn {
  pointer-events: auto;
  appearance: none;
  border: 1px solid var(--_line);
  background: color-mix(in srgb, var(--_surface) 90%, transparent);
  color: var(--_ink);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 5px 9px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
}

.reset-btn:active {
  transform: scale(0.96);
}

.hud-bottom {
  position: absolute;
  left: 12px;
  bottom: 10px;
  z-index: 6;
  pointer-events: none;
  font-size: 11px;
  color: var(--_muted);
  background: color-mix(in srgb, var(--_surface) 80%, transparent);
  padding: 3px 8px;
  border-radius: 6px;
}

/* 3D Camera & World */
.iso-camera {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  perspective: 1100px;
  perspective-origin: 50% 48%;
}

.iso-world {
  position: relative;
  width: var(--_plate-w);
  height: var(--_plate-h);
  transform-style: preserve-3d;
  transform: rotateX(var(--_pitch)) rotateZ(var(--_yaw));
  will-change: transform;
}

/* Ground projection shadow */
.ground-shadow {
  position: absolute;
  inset: -8px;
  border-radius: 14px;
  border: 1px dashed color-mix(in srgb, var(--_ink) 16%, transparent);
  background: radial-gradient(
    ellipse at center,
    color-mix(in srgb, var(--_ink) 11%, transparent) 0%,
    transparent 72%
  );
  transform: translateZ(calc((var(--_spread) * var(--_spread-scale) * -1.5) - 20px));
  pointer-events: none;
}

.card[data-wire-style="blueprint"] .ground-shadow {
  border-color: color-mix(in srgb, var(--_accent) 28%, transparent);
  background: radial-gradient(
    ellipse at center,
    color-mix(in srgb, var(--_accent) 14%, transparent) 0%,
    transparent 72%
  );
}

/* Vertical Z-axis corner alignment pins */
.z-rail {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1.5px;
  height: calc(var(--_spread) * var(--_spread-scale) * 3);
  transform-origin: 0 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    to bottom,
    color-mix(in srgb, var(--_ink) 32%, transparent) 0 3px,
    transparent 3px 7px
  );
  opacity: 0.72;
  transition: opacity 200ms ease-out;
}

.card[data-wire-style="blueprint"] .z-rail {
  background: repeating-linear-gradient(
    to bottom,
    color-mix(in srgb, var(--_accent) 55%, transparent) 0 3px,
    transparent 3px 7px
  );
}

.z-rail[data-corner="tl"] {
  transform:
    translate3d(
      calc(var(--_plate-w) * -0.5 + 10px),
      calc(var(--_plate-h) * -0.5 + 10px),
      calc(var(--_spread) * var(--_spread-scale) * -1.5)
    )
    rotateZ(calc(var(--_yaw) * -1))
    rotateX(90deg);
}

.z-rail[data-corner="tr"] {
  transform:
    translate3d(
      calc(var(--_plate-w) * 0.5 - 10px),
      calc(var(--_plate-h) * -0.5 + 10px),
      calc(var(--_spread) * var(--_spread-scale) * -1.5)
    )
    rotateZ(calc(var(--_yaw) * -1))
    rotateX(90deg);
}

.z-rail[data-corner="bl"] {
  transform:
    translate3d(
      calc(var(--_plate-w) * -0.5 + 10px),
      calc(var(--_plate-h) * 0.5 - 10px),
      calc(var(--_spread) * var(--_spread-scale) * -1.5)
    )
    rotateZ(calc(var(--_yaw) * -1))
    rotateX(90deg);
}

.z-rail[data-corner="br"] {
  transform:
    translate3d(
      calc(var(--_plate-w) * 0.5 - 10px),
      calc(var(--_plate-h) * 0.5 - 10px),
      calc(var(--_spread) * var(--_spread-scale) * -1.5)
    )
    rotateZ(calc(var(--_yaw) * -1))
    rotateX(90deg);
}

/* Individual 3D Layer Plates */
.layer-plate {
  position: absolute;
  inset: 0;
  border-radius: 12px;
  border: 1.5px solid color-mix(in srgb, var(--_ink) 28%, transparent);
  background: color-mix(in srgb, var(--_surface) 80%, transparent);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
  transform-style: preserve-3d;
  cursor: pointer;
  transform: translateZ(calc((var(--layer-idx) - 1.5) * var(--_spread) * var(--_spread-scale)));
  transition:
    opacity 220ms ease-out,
    border-color 220ms ease-out,
    background-color 220ms ease-out,
    box-shadow 220ms ease-out;
}

.layer-plate[data-selected="false"] {
  opacity: 0.44;
}

.layer-plate[data-selected="true"] {
  opacity: 1;
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_surface) 92%, color-mix(in srgb, var(--_accent) 8%, transparent));
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--_accent) 32%, transparent),
    0 8px 24px -6px color-mix(in srgb, var(--_accent) 30%, transparent);
}

/* Blueprint style plate tweaks */
.card[data-wire-style="blueprint"] .layer-plate {
  border-color: color-mix(in srgb, var(--_accent) 42%, transparent);
  background: color-mix(in srgb, var(--_accent) 9%, color-mix(in srgb, var(--_surface) 82%, transparent));
}

.card[data-wire-style="blueprint"] .layer-plate[data-selected="true"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 16%, var(--_surface));
}

/* Translucent style plate tweaks */
.card[data-wire-style="translucent"] .layer-plate {
  border-color: color-mix(in srgb, var(--_ink) 20%, transparent);
  background: color-mix(in srgb, var(--_surface) 64%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff 55%, transparent),
    0 10px 22px -10px rgba(0, 0, 0, 0.22);
}

.card[data-wire-style="translucent"] .layer-plate[data-selected="false"] {
  opacity: 0.58;
}

.card[data-wire-style="translucent"] .layer-plate[data-selected="true"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_surface) 84%, color-mix(in srgb, var(--_accent) 14%, transparent));
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff 70%, transparent),
    0 0 0 1px color-mix(in srgb, var(--_accent) 35%, transparent),
    0 12px 26px -8px color-mix(in srgb, var(--_accent) 35%, transparent);
}

/* Plate Corner Tag */
.plate-tag {
  position: absolute;
  top: -10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-family: var(--_mono);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.3;
  background: var(--_surface);
  color: var(--_muted);
  border: 1px solid var(--_line);
  pointer-events: none;
  transition: background-color 180ms ease-out, color 180ms ease-out, border-color 180ms ease-out;
}

.layer-plate[data-selected="true"] .plate-tag {
  background: var(--_accent);
  color: #ffffff;
  border-color: var(--_accent);
}

/* SVG Wireframe Styles */
.plate-svg {
  display: block;
  width: 100%;
  height: 100%;
}

.plate-svg .s-frame {
  stroke: color-mix(in srgb, var(--_ink) 22%, transparent);
  stroke-width: 1;
}

.plate-svg .s-grid line,
.plate-svg .s-grid circle {
  stroke: color-mix(in srgb, var(--_ink) 14%, transparent);
  stroke-width: 0.85;
}

.plate-svg .s-major rect,
.plate-svg .s-major path,
.plate-svg .s-major line,
.plate-svg .s-major circle {
  stroke: color-mix(in srgb, var(--_ink) 64%, transparent);
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.plate-svg .s-fill-soft {
  fill: color-mix(in srgb, var(--_ink) 5%, transparent);
}

.plate-svg .s-accent path,
.plate-svg .s-accent rect,
.plate-svg .s-accent line,
.plate-svg .s-accent circle {
  stroke: var(--_accent);
  stroke-width: 1.35;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.plate-svg .s-accent .s-dot {
  fill: var(--_accent);
  stroke: none;
}

.plate-svg .s-accent .s-fill-accent {
  fill: color-mix(in srgb, var(--_accent) 22%, transparent);
  stroke: var(--_accent);
}

.plate-svg .s-label {
  font-family: var(--_mono);
  font-size: 7.5px;
  letter-spacing: 0.05em;
  fill: var(--_muted);
}

.card[data-wire-style="blueprint"] .plate-svg .s-frame {
  stroke: color-mix(in srgb, var(--_accent) 40%, transparent);
}

.card[data-wire-style="blueprint"] .plate-svg .s-grid line,
.card[data-wire-style="blueprint"] .plate-svg .s-grid circle {
  stroke: color-mix(in srgb, var(--_accent) 22%, transparent);
}

.card[data-wire-style="blueprint"] .plate-svg .s-major rect,
.card[data-wire-style="blueprint"] .plate-svg .s-major path,
.card[data-wire-style="blueprint"] .plate-svg .s-major line,
.card[data-wire-style="blueprint"] .plate-svg .s-major circle {
  stroke: color-mix(in srgb, var(--_accent) 82%, var(--_ink));
}

.layer-plate[data-selected="true"] .plate-svg .s-pulse {
  animation: dp-iso-pulse 1.8s ease-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}

@keyframes dp-iso-pulse {
  0% { opacity: 1; transform: scale(0.92); }
  50% { opacity: 0.45; transform: scale(1.25); }
  100% { opacity: 1; transform: scale(0.92); }
}

/* Spread Control Bar */
.spread-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-top: 1px solid var(--_line);
  background: var(--_surface);
}

.spread-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--_ink);
  white-space: nowrap;
}

.spread-range {
  flex: 1 1 auto;
  min-width: 0;
  height: 4px;
  accent-color: var(--_accent);
  cursor: pointer;
}

.spread-val {
  font-family: var(--_mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--_accent);
  min-width: 38px;
  text-align: right;
}

/* Right / Bottom Anatomy Inspector */
.inspector-col {
  display: flex;
  flex-direction: column;
  padding: 14px 16px 16px;
  gap: 14px;
  min-width: 0;
}

.inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inspector-caption {
  font-family: var(--_mono);
  font-size: 10.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--_muted);
}

.layer-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}

.layer-tab {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  text-align: left;
  background: var(--_subtle);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.62);
  cursor: pointer;
  transition:
    background-color 180ms ease-out,
    border-color 180ms ease-out,
    transform 120ms ease-out;
}

.layer-tab:active {
  transform: scale(0.98);
}

.layer-tab[aria-selected="true"] {
  background: color-mix(in srgb, var(--_accent) 10%, var(--_surface));
  border-color: var(--_accent);
}

.tab-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.tab-code {
  font-family: var(--_mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--_surface);
  color: var(--_muted);
  border: 1px solid var(--_line);
  flex-shrink: 0;
}

.layer-tab[aria-selected="true"] .tab-code {
  background: var(--_accent);
  color: #ffffff;
  border-color: var(--_accent);
}

.tab-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tab-en {
  font-family: var(--_mono);
  font-size: 10.5px;
  color: var(--_muted);
  flex-shrink: 0;
}

/* Detail Panel */
.detail-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 13px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.72);
}

.detail-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--_ink);
}

.detail-role {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--_accent);
}

.detail-summary {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--_muted);
}

.spec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.spec-cell {
  padding: 7px 8px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.45);
  min-width: 0;
}

.spec-k {
  display: block;
  font-size: 10px;
  color: var(--_muted);
  margin-bottom: 2px;
}

.spec-v {
  display: block;
  font-family: var(--_mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.prim-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.prim-chip {
  font-size: 11px;
  line-height: 1.2;
  color: var(--_ink);
  background: var(--_surface);
  border: 1px solid var(--_line);
  padding: 3px 7px;
  border-radius: 999px;
}

/* Hover rules strictly gated by fine pointer */
@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--_ink);
  }
  .reset-btn:hover {
    border-color: var(--_accent);
    color: var(--_accent);
  }
  .layer-tab:hover {
    border-color: color-mix(in srgb, var(--_accent) 55%, var(--_line));
  }
  .layer-plate[data-selected="false"]:hover {
    opacity: 0.78;
    border-color: color-mix(in srgb, var(--_accent) 60%, var(--_line));
  }
}

/* Responsive narrow layout (mobile 366px and narrow containers) */
@container (max-width: 640px) {
  .header {
    padding: 12px 12px;
    gap: 8px;
  }
  .seg-btn {
    font-size: 11.5px;
    padding: 5px 8px;
  }
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
  .viewport-col {
    border-right: 0;
    border-bottom: 1px solid var(--_line);
  }
  .stage-viewport {
    height: 280px;
    --_plate-w: 162px;
    --_plate-h: 108px;
    --_spread-scale: 0.7;
  }
  .spread-bar {
    padding: 10px 12px;
    gap: 8px;
  }
  .inspector-col {
    padding: 12px;
    gap: 10px;
  }
  .layer-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tab-en {
    display: none;
  }
  .spec-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
  .viewport-col {
    border-right: 0;
    border-bottom: 1px solid var(--_line);
  }
  .stage-viewport {
    height: 280px;
    --_plate-w: 162px;
    --_plate-h: 108px;
    --_spread-scale: 0.7;
  }
  .layer-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tab-en {
    display: none;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .seg-btn,
  .reset-btn,
  .layer-tab,
  .layer-plate,
  .plate-tag,
  .z-rail,
  .stage-viewport {
    transition: none;
  }
  .layer-plate[data-selected="true"] .plate-svg .s-pulse {
    animation: none;
  }
}

:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .reset-btn,
:host([reduced-motion]) .layer-tab,
:host([reduced-motion]) .layer-plate,
:host([reduced-motion]) .plate-tag,
:host([reduced-motion]) .z-rail,
:host([reduced-motion]) .stage-viewport {
  transition: none;
}

:host([reduced-motion]) .layer-plate[data-selected="true"] .plate-svg .s-pulse {
  animation: none;
}
`;

export class DpIsoWireframeAnatomy extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "wire-style", "spread", "selected", "yaw", "pitch", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._raf = 0;
    this._replayTimer = 0;
    this._dragging = false;
    this._dragMoved = false;
    this._dragPointerId = null;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._lastX = 0;
    this._lastY = 0;

    this._mode = "exploded";
    this._wireStyle = "wireframe";
    this._selectedId = "feedback";
    this._curYaw = DEFAULT_YAW;
    this._tgtYaw = DEFAULT_YAW;
    this._curPitch = DEFAULT_PITCH;
    this._tgtPitch = DEFAULT_PITCH;
    this._curSpread = EXPLODED_SPREAD;
    this._tgtSpread = EXPLODED_SPREAD;
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._renderImmediate();
  }

  disconnectedCallback() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    if (this._replayTimer) {
      clearTimeout(this._replayTimer);
      this._replayTimer = 0;
    }
    this._dragging = false;
    this._dragMoved = false;
    this._dragPointerId = null;
    if (this._viewport) {
      this._viewport.classList.remove("is-dragging");
    }
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "mode") {
      this._applyMode(newVal, false);
    } else if (name === "wire-style") {
      this._applyWireStyle(newVal, false);
    } else if (name === "spread") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._applySpread(clamp(n, MIN_SPREAD, MAX_SPREAD), false);
    } else if (name === "selected") {
      this._applySelected(newVal, false);
    } else if (name === "yaw") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._tgtYaw = n;
        this._scheduleFrame();
      }
    } else if (name === "pitch") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._tgtPitch = clamp(n, MIN_PITCH, MAX_PITCH);
        this._scheduleFrame();
      }
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion()) this._snapMotion();
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _build() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = CSS;
    root.appendChild(style);

    const card = document.createElement("section");
    card.className = "card";
    card.setAttribute("data-wire-style", this._wireStyle);
    card.setAttribute("aria-label", "界面四层等距线框解剖图");

    const platesHtml = LAYERS.map(
      (layer) => `
      <div
        class="layer-plate"
        data-layer-id="${layer.id}"
        data-selected="${layer.id === this._selectedId ? "true" : "false"}"
        style="--layer-idx: ${layer.index}"
      >
        <span class="plate-tag">${layer.code} · ${layer.short}</span>
        ${buildLayerSvg(layer.id)}
      </div>`
    ).join("");

    // Inspector tabs ordered top-to-bottom (04 -> 01) matching visual Z-order
    const tabsHtml = [...LAYERS]
      .reverse()
      .map(
        (layer) => `
      <button
        type="button"
        class="layer-tab"
        role="tab"
        id="tab-${layer.id}"
        data-layer-id="${layer.id}"
        aria-selected="${layer.id === this._selectedId ? "true" : "false"}"
        aria-controls="anatomy-detail"
      >
        <span class="tab-left">
          <span class="tab-code">${layer.code}</span>
          <span class="tab-name">${layer.name}</span>
        </span>
        <span class="tab-en">${layer.short}</span>
      </button>`
      )
      .join("");

    card.innerHTML = `
      <header class="header">
        <div class="title-wrap">
          <span class="eyebrow">ISOMETRIC ANATOMY · 4 LAYERS</span>
          <h2 class="title">界面四层等距解剖</h2>
        </div>
        <div class="toolbar">
          <div class="seg" role="group" aria-label="视图展开模式">
            <button type="button" class="seg-btn" data-mode="exploded" aria-pressed="true">爆炸图</button>
            <button type="button" class="seg-btn" data-mode="collapsed" aria-pressed="false">收合</button>
          </div>
          <div class="seg" role="group" aria-label="线框渲染风格">
            <button type="button" class="seg-btn" data-style="wireframe" aria-pressed="true">极简线框</button>
            <button type="button" class="seg-btn" data-style="blueprint" aria-pressed="false">工程蓝图</button>
            <button type="button" class="seg-btn" data-style="translucent" aria-pressed="false">半透实面</button>
          </div>
        </div>
      </header>

      <div class="workspace">
        <div class="viewport-col">
          <div
            class="stage-viewport"
            data-dp-clip-ok="1"
            tabindex="0"
            role="application"
            aria-label="等距三维解剖视口：可拖动或按方向键旋转视角，按数字键 1 到 4 切换图层，按空格切换收合与爆炸图"
          >
            <div class="hud-top">
              <span class="hud-readout" data-role="hud-angles">PITCH 56° · YAW -34°</span>
              <button type="button" class="reset-btn" data-role="reset-view">复位视角</button>
            </div>
            <div class="iso-camera">
              <div class="iso-world" data-role="world">
                <div class="ground-shadow" aria-hidden="true"></div>
                <div class="z-rail" data-corner="tl" aria-hidden="true"></div>
                <div class="z-rail" data-corner="tr" aria-hidden="true"></div>
                <div class="z-rail" data-corner="bl" aria-hidden="true"></div>
                <div class="z-rail" data-corner="br" aria-hidden="true"></div>
                ${platesHtml}
              </div>
            </div>
            <span class="hud-bottom">拖动旋转视角 · 点选图层聚焦</span>
          </div>

          <label class="spread-bar">
            <span class="spread-label">拆层间距</span>
            <input
              type="range"
              class="spread-range"
              min="${MIN_SPREAD}"
              max="${MAX_SPREAD}"
              step="1"
              value="${EXPLODED_SPREAD}"
              aria-label="拆层间距"
            />
            <span class="spread-val" data-role="spread-val">${EXPLODED_SPREAD}px</span>
          </label>
        </div>

        <aside class="inspector-col" aria-label="图层解剖说明">
          <div class="inspector-head">
            <span class="inspector-caption">LAYER STACK · Z-ORDER</span>
            <span class="inspector-caption" data-role="active-code">L04 / 04</span>
          </div>

          <div class="layer-list" role="tablist" aria-label="选择解剖图层">
            ${tabsHtml}
          </div>

          <div class="detail-box" id="anatomy-detail" role="tabpanel" aria-live="polite">
            <div class="detail-top">
              <h3 class="detail-title" data-role="detail-title"></h3>
              <span class="detail-role" data-role="detail-role"></span>
            </div>
            <p class="detail-summary" data-role="detail-summary"></p>
            <div class="spec-grid" data-role="spec-grid"></div>
            <div class="prim-row" data-role="prim-row"></div>
          </div>
        </aside>
      </div>
      <div class="sr-only" aria-live="polite" data-role="live"></div>
    `;

    root.appendChild(card);

    this._card = card;
    this._viewport = card.querySelector(".stage-viewport");
    this._world = card.querySelector('[data-role="world"]');
    this._hudAngles = card.querySelector('[data-role="hud-angles"]');
    this._resetBtn = card.querySelector('[data-role="reset-view"]');
    this._spreadInput = card.querySelector(".spread-range");
    this._spreadVal = card.querySelector('[data-role="spread-val"]');
    this._activeCode = card.querySelector('[data-role="active-code"]');
    this._detailTitle = card.querySelector('[data-role="detail-title"]');
    this._detailRole = card.querySelector('[data-role="detail-role"]');
    this._detailSummary = card.querySelector('[data-role="detail-summary"]');
    this._specGrid = card.querySelector('[data-role="spec-grid"]');
    this._primRow = card.querySelector('[data-role="prim-row"]');
    this._live = card.querySelector('[data-role="live"]');

    this._modeBtns = [...card.querySelectorAll("[data-mode]")];
    this._styleBtns = [...card.querySelectorAll("[data-style]")];
    this._plateEls = [...card.querySelectorAll(".layer-plate")];
    this._tabEls = [...card.querySelectorAll(".layer-tab")];
  }

  _syncFromAttributes() {
    const modeAttr = this.getAttribute("mode");
    if (modeAttr && Object.hasOwn(VIEW_MODES, modeAttr)) {
      this._mode = modeAttr;
      this._tgtSpread = modeAttr === "collapsed" ? COLLAPSED_SPREAD : EXPLODED_SPREAD;
      this._curSpread = this._tgtSpread;
    }

    const styleAttr = this.getAttribute("wire-style");
    if (styleAttr && Object.hasOwn(STYLE_MODES, styleAttr)) {
      this._wireStyle = styleAttr;
    }

    const spreadAttr = this.getAttribute("spread");
    if (spreadAttr !== null && spreadAttr !== "") {
      const n = Number(spreadAttr);
      if (Number.isFinite(n)) {
        this._tgtSpread = clamp(n, MIN_SPREAD, MAX_SPREAD);
        this._curSpread = this._tgtSpread;
        this._mode = this._tgtSpread <= 8 ? "collapsed" : "exploded";
      }
    }

    const selAttr = this.getAttribute("selected");
    if (selAttr) {
      const resolved = this._resolveLayerId(selAttr);
      if (resolved) this._selectedId = resolved;
    }

    const yawAttr = this.getAttribute("yaw");
    if (yawAttr !== null && yawAttr !== "") {
      const n = Number(yawAttr);
      if (Number.isFinite(n)) {
        this._curYaw = n;
        this._tgtYaw = n;
      }
    }

    const pitchAttr = this.getAttribute("pitch");
    if (pitchAttr !== null && pitchAttr !== "") {
      const n = Number(pitchAttr);
      if (Number.isFinite(n)) {
        const clamped = clamp(n, MIN_PITCH, MAX_PITCH);
        this._curPitch = clamped;
        this._tgtPitch = clamped;
      }
    }
  }

  _resolveLayerId(raw) {
    if (!raw) return null;
    const key = String(raw).trim().toLowerCase();
    if (Object.hasOwn(LAYER_BY_ID, key)) return key;
    const num = Number(key);
    if (Number.isInteger(num) && num >= 1 && num <= LAYERS.length) {
      return LAYERS[num - 1].id;
    }
    return null;
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    for (const btn of this._modeBtns) {
      btn.addEventListener(
        "click",
        () => {
          const mode = btn.getAttribute("data-mode");
          this._applyMode(mode, true);
        },
        { signal }
      );
    }

    for (const btn of this._styleBtns) {
      btn.addEventListener(
        "click",
        () => {
          const styleId = btn.getAttribute("data-style");
          this._applyWireStyle(styleId, true);
        },
        { signal }
      );
    }

    this._resetBtn.addEventListener(
      "click",
      (e) => {
        e.stopPropagation();
        this.resetView(true);
      },
      { signal }
    );

    this._spreadInput.addEventListener(
      "input",
      () => {
        const val = clamp(Number(this._spreadInput.value), MIN_SPREAD, MAX_SPREAD);
        this._applySpread(val, true);
      },
      { signal }
    );

    for (const tab of this._tabEls) {
      tab.addEventListener(
        "click",
        () => {
          const id = tab.getAttribute("data-layer-id");
          this._applySelected(id, true);
        },
        { signal }
      );
      tab.addEventListener(
        "keydown",
        (e) => {
          this._handleTabKeydown(e, tab);
        },
        { signal }
      );
    }

    // Orbit drag + plate click on 3D viewport
    this._viewport.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        if (e.target && e.target.closest && e.target.closest(".reset-btn")) return;

        this._dragging = true;
        this._dragMoved = false;
        this._dragPointerId = e.pointerId;
        this._dragStartX = e.clientX;
        this._dragStartY = e.clientY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;
        this._viewport.classList.add("is-dragging");
        try {
          this._viewport.setPointerCapture(e.pointerId);
        } catch {}
      },
      { signal }
    );

    this._viewport.addEventListener(
      "pointermove",
      (e) => {
        if (!this._dragging || e.pointerId !== this._dragPointerId) return;
        const dx = e.clientX - this._lastX;
        const dy = e.clientY - this._lastY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;

        if (!this._dragMoved && Math.hypot(e.clientX - this._dragStartX, e.clientY - this._dragStartY) >= 5) {
          this._dragMoved = true;
        }
        if (this._dragMoved) {
          this._tgtYaw -= dx * 0.48;
          this._tgtPitch = clamp(this._tgtPitch - dy * 0.36, MIN_PITCH, MAX_PITCH);
          this._scheduleFrame();
        }
      },
      { signal }
    );

    const endDrag = (e) => {
      if (!this._dragging || (e.pointerId !== undefined && e.pointerId !== this._dragPointerId)) return;
      const wasClick = !this._dragMoved;
      const pid = this._dragPointerId;
      this._dragging = false;
      this._dragMoved = false;
      this._dragPointerId = null;
      this._viewport.classList.remove("is-dragging");
      try {
        if (pid !== null && this._viewport.hasPointerCapture(pid)) {
          this._viewport.releasePointerCapture(pid);
        }
      } catch {}

      if (wasClick && e.type === "pointerup") {
        // Hit-test topmost layer plate under pointer
        const hit = this.shadowRoot.elementFromPoint
          ? this.shadowRoot.elementFromPoint(e.clientX, e.clientY)
          : e.target;
        const plate = hit && hit.closest ? hit.closest(".layer-plate") : null;
        if (plate) {
          const id = plate.getAttribute("data-layer-id");
          this._applySelected(id, true);
        }
      } else if (!wasClick) {
        this._emit("dp-orbit", {
          yaw: Math.round(this._tgtYaw),
          pitch: Math.round(this._tgtPitch),
        });
      }
    };

    this._viewport.addEventListener("pointerup", endDrag, { signal });
    this._viewport.addEventListener("pointercancel", endDrag, { signal });

    // Keyboard controls on 3D viewport
    this._viewport.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this._tgtYaw += 10;
          this._scheduleFrame();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this._tgtYaw -= 10;
          this._scheduleFrame();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          this._tgtPitch = clamp(this._tgtPitch + 6, MIN_PITCH, MAX_PITCH);
          this._scheduleFrame();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          this._tgtPitch = clamp(this._tgtPitch - 6, MIN_PITCH, MAX_PITCH);
          this._scheduleFrame();
        } else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          this._applySpread(clamp(Math.round(this._tgtSpread + 8), MIN_SPREAD, MAX_SPREAD), true);
        } else if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          this._applySpread(clamp(Math.round(this._tgtSpread - 8), MIN_SPREAD, MAX_SPREAD), true);
        } else if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          this._applyMode(this._mode === "exploded" ? "collapsed" : "exploded", true);
        } else if (e.key === "0" || e.key === "r" || e.key === "R") {
          e.preventDefault();
          this.resetView(true);
        } else if (e.key >= "1" && e.key <= "4") {
          e.preventDefault();
          this._applySelected(e.key, true);
        }
      },
      { signal }
    );
  }

  _handleTabKeydown(e, currentTab) {
    const idx = this._tabEls.indexOf(currentTab);
    if (idx < 0) return;
    let nextIdx = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIdx = (idx + 1) % this._tabEls.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + this._tabEls.length) % this._tabEls.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = this._tabEls.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const target = this._tabEls[nextIdx];
      target.focus();
      const id = target.getAttribute("data-layer-id");
      this._applySelected(id, true);
    }
  }

  _applyMode(mode, fromUser) {
    if (!mode || !Object.hasOwn(VIEW_MODES, mode)) return;
    this._mode = mode;
    this._tgtSpread = mode === "collapsed" ? COLLAPSED_SPREAD : EXPLODED_SPREAD;
    this._syncControlsUi();
    this._scheduleFrame();
    if (fromUser) {
      this._announce(`已切换为${VIEW_MODES[mode].label}模式`);
      this._emit("dp-mode-change", { mode, spread: this._tgtSpread });
    }
  }

  _applyWireStyle(styleId, fromUser) {
    if (!styleId || !Object.hasOwn(STYLE_MODES, styleId)) return;
    this._wireStyle = styleId;
    this._card.setAttribute("data-wire-style", styleId);
    this._syncControlsUi();
    if (fromUser) {
      this._announce(`已切换为${STYLE_MODES[styleId].label}风格`);
      this._emit("dp-style-change", { style: styleId });
    }
  }

  _applySpread(val, fromUser) {
    this._tgtSpread = clamp(val, MIN_SPREAD, MAX_SPREAD);
    this._mode = this._tgtSpread <= 8 ? "collapsed" : "exploded";
    this._syncControlsUi();
    this._scheduleFrame();
    if (fromUser) {
      this._emit("dp-spread-change", { spread: Math.round(this._tgtSpread), mode: this._mode });
    }
  }

  _applySelected(raw, fromUser) {
    const id = this._resolveLayerId(raw);
    if (!id) return;
    this._selectedId = id;
    this._syncSelectionUi();
    const layer = LAYER_BY_ID[id];
    if (fromUser && layer) {
      this._announce(`已聚焦第 ${layer.code} 层：${layer.name}，${layer.role}`);
      this._emit("dp-layer-select", { id: layer.id, index: layer.index, name: layer.name });
    }
  }

  resetView(fromUser = false) {
    this._tgtYaw = DEFAULT_YAW;
    this._tgtPitch = DEFAULT_PITCH;
    this._scheduleFrame();
    if (fromUser) {
      this._announce("已复位默认等距视角");
      this._emit("dp-orbit", { yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH });
    }
  }

  replay() {
    if (this._replayTimer) {
      clearTimeout(this._replayTimer);
      this._replayTimer = 0;
    }
    if (this._isReducedMotion()) {
      this._applyMode("exploded", false);
      this._applySelected("feedback", false);
      this.resetView(false);
      return;
    }
    const steps = [
      () => {
        this._tgtYaw = -54;
        this._tgtPitch = 64;
        this._applyMode("collapsed", false);
        this._applySelected("base", false);
      },
      () => {
        this._applyMode("exploded", false);
        this._tgtYaw = -34;
        this._tgtPitch = 56;
        this._applySelected("state", false);
      },
      () => {
        this._tgtYaw = -16;
        this._tgtPitch = 50;
        this._applySelected("surface", false);
      },
      () => {
        this._tgtYaw = DEFAULT_YAW;
        this._tgtPitch = DEFAULT_PITCH;
        this._applySelected("feedback", false);
      },
    ];
    let i = 0;
    const runNext = () => {
      if (!this.isConnected || i >= steps.length) {
        this._replayTimer = 0;
        return;
      }
      steps[i++]();
      if (i < steps.length) {
        this._replayTimer = setTimeout(runNext, 650);
      } else {
        this._replayTimer = 0;
      }
    };
    runNext();
  }

  _renderImmediate() {
    this._card.setAttribute("data-wire-style", this._wireStyle);
    this._syncControlsUi();
    this._syncSelectionUi();
    this._applyTransforms();
  }

  _syncControlsUi() {
    for (const btn of this._modeBtns) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-mode") === this._mode ? "true" : "false");
    }
    for (const btn of this._styleBtns) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-style") === this._wireStyle ? "true" : "false");
    }
    const rounded = Math.round(this._tgtSpread);
    if (this._spreadInput && Number(this._spreadInput.value) !== rounded) {
      this._spreadInput.value = String(rounded);
    }
    if (this._spreadVal) {
      this._spreadVal.textContent = `${rounded}px`;
    }
  }

  _syncSelectionUi() {
    const layer = Object.hasOwn(LAYER_BY_ID, this._selectedId) ? LAYER_BY_ID[this._selectedId] : LAYERS[3];
    for (const plate of this._plateEls) {
      plate.setAttribute("data-selected", plate.getAttribute("data-layer-id") === layer.id ? "true" : "false");
    }
    for (const tab of this._tabEls) {
      const active = tab.getAttribute("data-layer-id") === layer.id;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.setAttribute("tabindex", active ? "0" : "-1");
    }

    this._activeCode.textContent = `L${layer.code} / 0${LAYERS.length}`;
    this._detailTitle.textContent = `${layer.code} ${layer.name} · ${layer.en}`;
    this._detailRole.textContent = layer.role;
    this._detailSummary.textContent = layer.summary;

    // Safe DOM construction for specs & primitives
    this._specGrid.textContent = "";
    for (const s of layer.specs) {
      const cell = document.createElement("div");
      cell.className = "spec-cell";
      const k = document.createElement("span");
      k.className = "spec-k";
      k.textContent = s.label;
      const v = document.createElement("span");
      v.className = "spec-v";
      v.textContent = s.value;
      cell.append(k, v);
      this._specGrid.appendChild(cell);
    }

    this._primRow.textContent = "";
    for (const p of layer.primitives) {
      const chip = document.createElement("span");
      chip.className = "prim-chip";
      chip.textContent = p;
      this._primRow.appendChild(chip);
    }
  }

  _applyTransforms() {
    const pitchStr = `${this._curPitch.toFixed(2)}deg`;
    const yawStr = `${this._curYaw.toFixed(2)}deg`;
    const spreadStr = `${this._curSpread.toFixed(2)}px`;

    this._world.style.setProperty("--_pitch", pitchStr);
    this._world.style.setProperty("--_yaw", yawStr);
    this._world.style.setProperty("--_spread", spreadStr);

    const normYaw = Math.round(((this._curYaw % 360) + 540) % 360 - 180);
    const normPitch = Math.round(this._curPitch);
    const gap = Math.round(this._curSpread);
    this._hudAngles.textContent = `PITCH ${normPitch}° · YAW ${normYaw}° · Z ${gap}px`;

    // Hide corner guide rails cleanly when collapsed to 0
    const railOpacity = clamp((this._curSpread - 2) / 14, 0, 0.72).toFixed(2);
    for (const rail of this._world.querySelectorAll(".z-rail")) {
      rail.style.opacity = railOpacity;
    }
  }

  _snapMotion() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._curYaw = this._tgtYaw;
    this._curPitch = this._tgtPitch;
    this._curSpread = this._tgtSpread;
    this._applyTransforms();
  }

  _scheduleFrame() {
    if (this._isReducedMotion()) {
      this._snapMotion();
      return;
    }
    if (this._raf) return;
    const tick = () => {
      this._raf = 0;
      const ease = this._dragging ? 0.34 : 0.16;
      const dYaw = this._tgtYaw - this._curYaw;
      const dPitch = this._tgtPitch - this._curPitch;
      const dSpread = this._tgtSpread - this._curSpread;

      this._curYaw += dYaw * ease;
      this._curPitch += dPitch * ease;
      this._curSpread += dSpread * 0.2;

      const settled =
        Math.abs(dYaw) < 0.04 &&
        Math.abs(dPitch) < 0.04 &&
        Math.abs(dSpread) < 0.04;

      if (settled) {
        this._curYaw = this._tgtYaw;
        this._curPitch = this._tgtPitch;
        this._curSpread = this._tgtSpread;
      }

      this._applyTransforms();

      if (!settled && this.isConnected) {
        this._raf = requestAnimationFrame(tick);
      }
    };
    this._raf = requestAnimationFrame(tick);
  }

  _announce(msg) {
    if (this._live) {
      this._live.textContent = "";
      this._live.textContent = msg;
    }
  }

  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }
}

if (!customElements.get("dp-iso-wireframe-anatomy")) {
  customElements.define("dp-iso-wireframe-anatomy", DpIsoWireframeAnatomy);
}
