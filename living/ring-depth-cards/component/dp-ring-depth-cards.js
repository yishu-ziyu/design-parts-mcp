/**
 * <dp-ring-depth-cards> — 3D 景深环形卡片轮播与流体渐变背景
 *
 * 机制灵感参考 @Kubai087 Vibe Design Tips #021（https://vibedesign.tips/021-ring-cards/），
 * 源码、圆柱环投影算法、流体渐变画布、几何背面徽标与文案均为原创实现（零外部依赖原生 Web Component）。
 *
 * 属性：
 *   view="inside|outside"（内环折射玻璃视角 / 外环景深虚化视角）
 *   flow="0..60"（流体速度百分比，默认 20）
 *   blur="0..24"（外环最大景深模糊 px，默认 12）
 *   rim="0..140"（内环两侧折射玻璃带宽度 px，默认 96）
 *   active="0..11"（当前焦点索引）
 *   theme="light|dark"
 *   reduced-motion（布尔属性）
 *
 * 事件：
 *   dp-change { detail: { index, item, view } }
 *   dp-select { detail: { index, item } }
 *   dp-view   { detail: { view } }
 *
 * 方法：goTo(index), step(delta), setView(view), replay()
 */

const CARDS = [
  { id: "tangerine", name: "琥珀橘", tag: "WARM FLUX",    colors: ["#ff7a3d", "#ff3d77", "#ffc46b", "#7a2cff"], glyph: "rings" },
  { id: "lagoon",    name: "碧海蓝", tag: "DEEP TIDE",    colors: ["#00c2c7", "#2f6bff", "#9ff3e0", "#0b2a6f"], glyph: "waves" },
  { id: "iris",      name: "暮紫鸢", tag: "PRISM ARC",    colors: ["#6a5cff", "#b18cff", "#ff7ad9", "#1b1464"], glyph: "orbit" },
  { id: "aurora",    name: "极光青", tag: "POLAR DRIFT",  colors: ["#2af598", "#009efd", "#b3ffab", "#12123a"], glyph: "prism" },
  { id: "peony",     name: "釉粉霞", tag: "SILK BLOOM",   colors: ["#ff8fb1", "#ffd1dc", "#b84dff", "#ff5a5f"], glyph: "petal" },
  { id: "citrus",    name: "青柠光", tag: "SOLAR PULSE",  colors: ["#ffe14d", "#7ee081", "#ff9f1c", "#2ec4b6"], glyph: "grid" },
  { id: "vermilion", name: "丹砂红", tag: "EMBER GLOW",   colors: ["#ff595e", "#ff924c", "#ffca3a", "#6a1b4d"], glyph: "rings" },
  { id: "glacier",   name: "冰川银", tag: "FROST LENS",   colors: ["#7bdff2", "#b2f7ef", "#3a86ff", "#1d3557"], glyph: "waves" },
  { id: "coral",     name: "珊瑚金", tag: "REEF CHORD",   colors: ["#ff6b6b", "#ffd166", "#f78c6b", "#5e2bff"], glyph: "orbit" },
  { id: "moss",      name: "苔原绿", tag: "FERN CANOPY",  colors: ["#52b788", "#95d5b2", "#2d6a4f", "#1b4332"], glyph: "prism" },
  { id: "cobalt",    name: "钴蓝夜", tag: "ZENITH BEAM",  colors: ["#4361ee", "#4cc9f0", "#7209b7", "#14213d"], glyph: "petal" },
  { id: "sakura",    name: "绯樱雾", tag: "MIST VEIL",    colors: ["#ff758f", "#ffb3c1", "#c77dff", "#480ca8"], glyph: "grid" },
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const CARD_RGBS = CARDS.map((c) => c.colors.map(hexToRgb));

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 4);
}

function wrap(val, halfSpan) {
  const span = halfSpan * 2;
  let r = ((val + halfSpan) % span + span) % span - halfSpan;
  return r;
}

function glyphSvg(kind) {
  if (kind === "rings") {
    return `<svg viewBox="0 0 120 120" fill="none"><circle cx="60" cy="60" r="44" stroke="currentColor" stroke-opacity="0.34" stroke-width="1.2"/><circle cx="60" cy="60" r="30" stroke="currentColor" stroke-opacity="0.58" stroke-width="1.4" stroke-dasharray="4 5"/><circle cx="60" cy="60" r="14" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5"/></svg>`;
  }
  if (kind === "waves") {
    return `<svg viewBox="0 0 120 120" fill="none"><path d="M16 44Q38 26 60 44T104 44" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.6"/><path d="M16 62Q38 44 60 62T104 62" stroke="currentColor" stroke-opacity="0.82" stroke-width="1.8"/><path d="M16 80Q38 62 60 80T104 80" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.4"/></svg>`;
  }
  if (kind === "orbit") {
    return `<svg viewBox="0 0 120 120" fill="none"><ellipse cx="60" cy="60" rx="46" ry="20" transform="rotate(-28 60 60)" stroke="currentColor" stroke-opacity="0.65" stroke-width="1.4"/><ellipse cx="60" cy="60" rx="46" ry="20" transform="rotate(32 60 60)" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.2"/><circle cx="60" cy="60" r="7" fill="currentColor"/></svg>`;
  }
  if (kind === "prism") {
    return `<svg viewBox="0 0 120 120" fill="none"><polygon points="60,18 98,88 22,88" stroke="currentColor" stroke-opacity="0.72" stroke-width="1.5" fill="currentColor" fill-opacity="0.12"/><polygon points="60,34 84,78 36,78" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.2"/></svg>`;
  }
  if (kind === "petal") {
    return `<svg viewBox="0 0 120 120" fill="none"><rect x="34" y="34" width="52" height="52" rx="26" transform="rotate(45 60 60)" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.4"/><rect x="34" y="34" width="52" height="52" rx="14" stroke="currentColor" stroke-opacity="0.7" stroke-width="1.4"/><circle cx="60" cy="60" r="6" fill="currentColor"/></svg>`;
  }
  return `<svg viewBox="0 0 120 120" fill="none"><rect x="26" y="26" width="68" height="68" rx="12" stroke="currentColor" stroke-opacity="0.42" stroke-width="1.2"/><line x1="60" y1="26" x2="60" y2="94" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.2"/><line x1="26" y1="60" x2="94" y2="60" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.2"/><circle cx="60" cy="60" r="18" stroke="currentColor" stroke-opacity="0.78" stroke-width="1.5"/></svg>`;
}

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 720px;
    min-width: 0;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #17181a);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f2f2ef);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6f737d);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
    --_radius: var(--dp-radius, 20px);
    --_rim-w: 92px;
    --_rim-alpha: 1;
  }

  :host([theme="dark"]) {
    color: var(--dp-ink, #f2f2f0);
    --_surface: var(--dp-surface, #18191e);
    --_surface-subtle: var(--dp-surface-subtle, #23252d);
    --_ink: var(--dp-ink, #f2f2f0);
    --_muted: var(--dp-muted, #9499a6);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  }

  *, *::before, *::after { box-sizing: border-box; }

  .shell {
    width: 100%;
    min-width: 0;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    display: flex;
    flex-direction: column;
    box-shadow: 0 14px 36px -20px rgba(15, 18, 28, 0.18);
  }

  :host([theme="dark"]) .shell {
    box-shadow: 0 18px 42px -18px rgba(0, 0, 0, 0.58);
  }

  /* 顶部栏 */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--_line);
  }

  .title-group {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .active-swatch {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
    border: 2px solid var(--_surface);
    box-shadow: 0 0 0 1.5px var(--_accent);
    transition: background-color 280ms ease-out;
  }

  .title-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .title {
    font-size: 14px;
    font-weight: 600;
    color: var(--_ink);
    line-height: 1.25;
  }

  .sub {
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
  }

  /* 内环 / 外环分段切换 */
  .seg {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    gap: 2px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: 999px;
    flex-shrink: 0;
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
    padding: 6px 11px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 180ms ease-out, color 180ms ease-out, transform 120ms ease-out;
  }

  .seg-btn[aria-pressed="true"] {
    background: var(--_surface);
    color: var(--_ink);
    font-weight: 600;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
  }

  .seg-btn:active { transform: scale(0.96); }
  .seg-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .seg-btn:hover { color: var(--_ink); }
  }

  /* 3D 环形轮播舞台（所有溢出严密裁切在此容器内） */
  .ring-viewport {
    position: relative;
    width: 100%;
    height: 360px;
    overflow: hidden;
    cursor: grab;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    outline: none;
    isolation: isolate;
    background: var(--_surface);
  }

  .ring-viewport.dragging {
    cursor: grabbing;
  }

  .ring-viewport:focus-visible {
    box-shadow: inset 0 0 0 2px var(--_accent);
  }

  /* 流体渐变背景 Canvas */
  .fluid-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
    opacity: 0.72;
  }

  :host([theme="dark"]) .fluid-bg {
    opacity: 0.56;
  }

  /* 柔边融入宿主背景 */
  .bg-vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(ellipse 84% 76% at 50% 52%, transparent 32%, var(--_surface) 98%);
  }

  /* 卡片挂载层 */
  .cards-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  /* 单张 3D 投影卡片 */
  .ring-card {
    position: absolute;
    left: 50%;
    top: 50%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    pointer-events: auto;
    perspective: 1100px;
    will-change: transform, opacity, filter;
    outline: none;
  }

  .ring-card:focus-visible .card-inner {
    box-shadow: 0 0 0 2.5px var(--_accent);
  }

  .card-inner {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    border-radius: 22px;
    will-change: transform;
  }

  .card-press {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    border-radius: inherit;
    transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .ring-card.pressing .card-press {
    transform: scale(0.95);
  }

  .card-face {
    position: absolute;
    inset: 0;
    border-radius: 22px;
    overflow: hidden;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 14px;
    text-align: left;
  }

  /* 正面：四色流动渐变 + 顶部微光 */
  .card-front {
    color: #ffffff;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.24);
  }

  .card-front-flow {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(62% 60% at var(--fx1, 24%) var(--fy1, 26%), var(--c0) 0%, transparent 68%),
      radial-gradient(66% 62% at var(--fx2, 78%) var(--fy2, 72%), var(--c1) 0%, transparent 70%),
      radial-gradient(58% 58% at var(--fx3, 74%) var(--fy3, 24%), var(--c2) 0%, transparent 66%),
      linear-gradient(155deg, var(--c0), var(--c3));
  }

  .card-front-sheen {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, transparent 42%);
  }

  .card-front-meta {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    text-shadow: 0 1px 10px rgba(0, 0, 0, 0.24);
  }

  .card-index {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    opacity: 0.85;
    font-variant-numeric: tabular-nums;
  }

  .card-label {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .card-name {
    font-size: 15px;
    font-weight: 700;
    line-height: 1.2;
  }

  .card-tag {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.12em;
    opacity: 0.84;
  }

  /* 背面（外环视角翻面后展示几何徽标画卡） */
  .card-back {
    transform: rotateY(180deg);
    background: linear-gradient(160deg, var(--c3), #11131d 82%);
    color: #f4f5f8;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.18);
  }

  .card-back::before {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(75% 65% at 50% 25%, var(--c2), transparent 72%);
    opacity: 0.28;
    pointer-events: none;
  }

  .card-back-art {
    position: relative;
    z-index: 1;
    flex: 1;
    display: grid;
    place-items: center;
    color: #ffffff;
  }

  .card-back-art svg {
    width: 72%;
    height: 72%;
    max-width: 96px;
    max-height: 96px;
  }

  .card-back-foot {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }

  .card-back-name {
    font-size: 13px;
    font-weight: 600;
  }

  .card-back-id {
    font-size: 10px;
    opacity: 0.72;
    font-variant-numeric: tabular-nums;
  }

  /* 内环左右色散折射玻璃带 */
  .glass-rim {
    position: absolute;
    top: 0;
    bottom: 0;
    width: var(--_rim-w);
    pointer-events: none;
    z-index: 40;
    opacity: var(--_rim-alpha);
    backdrop-filter: blur(8px) saturate(1.35);
    -webkit-backdrop-filter: blur(8px) saturate(1.35);
    transition: opacity 260ms ease-out;
  }

  .glass-rim-left {
    left: 0;
    background: linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.26) 0%,
      rgba(255, 110, 145, 0.08) 38%,
      rgba(90, 195, 255, 0.06) 70%,
      transparent 100%
    );
    -webkit-mask-image: linear-gradient(90deg, #000 0%, rgba(0, 0, 0, 0.65) 55%, transparent 100%);
    mask-image: linear-gradient(90deg, #000 0%, rgba(0, 0, 0, 0.65) 55%, transparent 100%);
    border-right: 1px solid rgba(255, 255, 255, 0.22);
  }

  .glass-rim-right {
    right: 0;
    background: linear-gradient(
      270deg,
      rgba(255, 255, 255, 0.26) 0%,
      rgba(90, 195, 255, 0.08) 38%,
      rgba(255, 110, 145, 0.06) 70%,
      transparent 100%
    );
    -webkit-mask-image: linear-gradient(270deg, #000 0%, rgba(0, 0, 0, 0.65) 55%, transparent 100%);
    mask-image: linear-gradient(270deg, #000 0%, rgba(0, 0, 0, 0.65) 55%, transparent 100%);
    border-left: 1px solid rgba(255, 255, 255, 0.22);
  }

  :host([theme="dark"]) .glass-rim-left {
    background: linear-gradient(
      90deg,
      rgba(20, 22, 30, 0.45) 0%,
      rgba(255, 120, 160, 0.1) 42%,
      rgba(90, 195, 255, 0.08) 74%,
      transparent 100%
    );
    border-right-color: rgba(255, 255, 255, 0.1);
  }

  :host([theme="dark"]) .glass-rim-right {
    background: linear-gradient(
      270deg,
      rgba(20, 22, 30, 0.45) 0%,
      rgba(90, 195, 255, 0.1) 42%,
      rgba(255, 120, 160, 0.08) 74%,
      transparent 100%
    );
    border-left-color: rgba(255, 255, 255, 0.1);
  }

  /* 底部控制与进度条 */
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 16px;
    border-top: 1px solid var(--_line);
  }

  .nav-group {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .nav-btn {
    appearance: none;
    width: 30px;
    height: 30px;
    border-radius: 999px;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    display: grid;
    place-items: center;
    cursor: pointer;
    padding: 0;
    transition: border-color 150ms ease-out, background-color 150ms ease-out, transform 120ms ease-out;
  }

  .nav-btn:active { transform: scale(0.94); }
  .nav-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .nav-btn:hover {
      border-color: var(--_accent);
    }
  }

  .dots {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    flex: 1;
    min-width: 0;
  }

  .dot-btn {
    appearance: none;
    border: 0;
    padding: 0;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--_line);
    cursor: pointer;
    transition: width 220ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease-out;
  }

  .dot-btn[aria-current="true"] {
    width: 20px;
    background: var(--_accent);
  }

  .dot-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .dot-btn:hover { background: var(--_muted); }
    .dot-btn[aria-current="true"]:hover { background: var(--_accent); }
  }

  .hint {
    font-size: 11px;
    color: var(--_muted);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .sr-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 480px) {
    .header { padding: 12px 12px; }
    .footer { padding: 10px 12px; }
    .ring-viewport { height: 296px; }
    .hint { display: none; }
    .card-face { padding: 10px; border-radius: 16px; }
    .card-inner { border-radius: 16px; }
    .card-name { font-size: 13px; }
  }

  /* 减弱动效 */
  :host([reduced-motion]) .seg-btn,
  :host([reduced-motion]) .nav-btn,
  :host([reduced-motion]) .dot-btn,
  :host([reduced-motion]) .glass-rim,
  :host([reduced-motion]) .card-inner {
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .seg-btn,
    .nav-btn,
    .dot-btn,
    .glass-rim,
    .card-inner {
      transition: none;
    }
  }
`;

export class DpRingDepthCards extends HTMLElement {
  static get observedAttributes() {
    return ["view", "flow", "blur", "rim", "active", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._n = CARDS.length;
    this._vw = 640;
    this._vh = 360;
    this._cardW = 148;
    this._cardH = 222;
    this._gap = 18;
    this._step = 166;

    // 运动状态
    this._offset = 0; // 当前弧长位移（px）
    this._activeIndex = 0;
    this._view = "inside";
    this._bend = 1; // +1 Inside, -1 Outside
    this._flip = 0; // 0 正面渐变, 1 外环翻面波
    this._phi = 0;  // 流体相位角

    // 补间动画状态
    this._slideAnim = null;
    this._bendAnim = null;
    this._flipAnim = null;

    // 拖拽与滚轮
    this._dragging = false;
    this._dragMoved = false;
    this._dragStartX = 0;
    this._dragStartOffset = 0;
    this._lastDragX = 0;
    this._lastDragT = 0;
    this._velocity = 0;
    this._wheelTimer = 0;

    // 流体背景插值调色板（4 个 RGB 颜色）
    this._bgRgb = CARD_RGBS[0].map((c) => [...c]);

    this._raf = 0;
    this._lastFrame = 0;
    this._inView = true;
    this._replayTimer = 0;
    this._mql = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

    this._render();
  }

  get _reduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._mql?.matches);
  }

  get _flowSpeed() {
    const v = Number(this.getAttribute("flow"));
    return Number.isFinite(v) ? clamp(v, 0, 60) : 20;
  }

  get _maxBlur() {
    const v = Number(this.getAttribute("blur"));
    return Number.isFinite(v) ? clamp(v, 0, 24) : 12;
  }

  get _rimWidth() {
    const v = Number(this.getAttribute("rim"));
    return Number.isFinite(v) ? clamp(v, 0, 140) : 96;
  }

  connectedCallback() {
    this._syncMetrics();
    this._applyAttributes();
    this._observeSize();
    this._observeVisibility();
    this._drawFrame(performance.now(), 0.016);
    this._startLoop();
    if (this._mql) {
      this._onMql = () => this._drawFrame(performance.now(), 0.016);
      this._mql.addEventListener?.("change", this._onMql);
    }
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    clearTimeout(this._wheelTimer);
    clearTimeout(this._replayTimer);
    this._ro?.disconnect();
    this._io?.disconnect();
    if (this._mql && this._onMql) {
      this._mql.removeEventListener?.("change", this._onMql);
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._viewport) return;
    if (name === "view") {
      const next = newVal === "outside" ? "outside" : "inside";
      if (next !== this._view) this._animateView(next);
      return;
    }
    if (name === "active") {
      const idx = Number(newVal);
      if (Number.isInteger(idx) && idx >= 0 && idx < this._n && idx !== this._activeIndex) {
        this.goTo(idx);
      }
      return;
    }
    this._applyAttributes();
    this._drawFrame(performance.now(), 0.016);
  }

  setView(view) {
    const next = view === "outside" ? "outside" : "inside";
    this.setAttribute("view", next);
    this._animateView(next);
    this.dispatchEvent(new CustomEvent("dp-view", {
      bubbles: true,
      composed: true,
      detail: { view: next },
    }));
    this._announce(next === "inside" ? "已切换至内环折射视角" : "已切换至外环景深视角");
  }

  step(delta) {
    const targetIdx = ((this._activeIndex + delta) % this._n + this._n) % this._n;
    const targetOffset = this._nearestOffsetForIndex(targetIdx, delta);
    this._animateSlideTo(targetOffset, this._reduced ? 160 : 520);
  }

  goTo(index) {
    const idx = ((index % this._n) + this._n) % this._n;
    const targetOffset = this._nearestOffsetForIndex(idx, 0);
    this._animateSlideTo(targetOffset, this._reduced ? 160 : 680);
  }

  replay() {
    clearTimeout(this._replayTimer);
    if (this._reduced) {
      this.step(1);
      this._replayTimer = setTimeout(() => this.setView(this._view === "inside" ? "outside" : "inside"), 400);
      return;
    }
    this.setView("inside");
    this._animateSlideTo(this._offset + this._step * 3, 1200);
    this._replayTimer = setTimeout(() => {
      this.setView("outside");
      this._replayTimer = setTimeout(() => {
        this.step(2);
        this._replayTimer = setTimeout(() => this.setView("inside"), 1200);
      }, 1100);
    }, 1350);
  }

  _announce(text) {
    if (this._live) this._live.textContent = text;
  }

  _nearestOffsetForIndex(idx, hintDir) {
    const span = this._n * this._step;
    const cur = this._offset;
    const base = idx * this._step;
    const k = Math.round((cur - base) / span);
    let best = base + k * span;
    if (hintDir > 0 && best <= cur) best += span;
    if (hintDir < 0 && best >= cur) best -= span;
    return best;
  }

  _animateSlideTo(target, duration) {
    this._slideAnim = {
      from: this._offset,
      to: target,
      start: performance.now(),
      duration: Math.max(80, duration),
    };
    this._startLoop();
  }

  _animateView(next) {
    this._view = next;
    const toBend = next === "inside" ? 1 : -1;
    const toFlip = next === "outside" ? 1 : 0;
    this._syncViewButtons();

    if (this._reduced) {
      this._bend = toBend;
      this._flip = toFlip;
      this._bendAnim = null;
      this._flipAnim = null;
      this._drawFrame(performance.now(), 0.016);
      return;
    }

    const now = performance.now();
    this._bendAnim = { from: this._bend, to: toBend, start: now, duration: 960 };
    this._flipAnim = { from: this._flip, to: toFlip, start: now, duration: 1450 };
    this._startLoop();
  }

  _syncMetrics() {
    const rect = this._viewport.getBoundingClientRect();
    const vw = rect.width || 640;
    const vh = rect.height || 360;
    const prevStep = this._step || 166;
    const ratioOffset = this._offset / prevStep;

    this._vw = vw;
    this._vh = vh;
    this._cardW = Math.round(clamp(vw * 0.255, 96, 152));
    this._cardH = Math.round(this._cardW * 1.48);
    this._gap = Math.round(clamp(this._cardW * 0.13, 12, 20));
    this._step = this._cardW + this._gap;
    this._offset = ratioOffset * this._step;

    // 低分辨率流体画布（1/3 尺寸缩放，柔顺且极省 GPU）
    const cw = Math.max(96, Math.round(vw / 3));
    const ch = Math.max(64, Math.round(vh / 3));
    if (this._canvas.width !== cw || this._canvas.height !== ch) {
      this._canvas.width = cw;
      this._canvas.height = ch;
    }

    const scaledRim = Math.round(clamp(this._rimWidth * (vw / 640), 0, vw * 0.24));
    this.style.setProperty("--_rim-w", `${scaledRim}px`);

    for (const btn of this._cardEls) {
      btn.style.width = `${this._cardW}px`;
      btn.style.height = `${this._cardH}px`;
      btn.style.marginLeft = `${-this._cardW / 2}px`;
      btn.style.marginTop = `${-this._cardH / 2}px`;
    }
  }

  _observeSize() {
    if (typeof ResizeObserver !== "function") return;
    this._ro?.disconnect();
    this._ro = new ResizeObserver(() => {
      this._syncMetrics();
      this._drawFrame(performance.now(), 0.016);
    });
    this._ro.observe(this._viewport);
  }

  _observeVisibility() {
    if (typeof IntersectionObserver !== "function") return;
    this._io?.disconnect();
    this._io = new IntersectionObserver((entries) => {
      const vis = entries.some((e) => e.isIntersecting);
      this._inView = vis;
      if (vis) this._startLoop();
      else {
        cancelAnimationFrame(this._raf);
        this._raf = 0;
      }
    }, { threshold: 0.01 });
    this._io.observe(this);
  }

  _render() {
    const cardsHtml = CARDS.map((c, i) => `
      <button
        type="button"
        class="ring-card"
        data-index="${i}"
        aria-label="${c.name}（第 ${i + 1} 张，共 ${CARDS.length} 张），点击居前"
        style="--c0:${c.colors[0]};--c1:${c.colors[1]};--c2:${c.colors[2]};--c3:${c.colors[3]}"
      >
        <div class="card-press">
          <div class="card-inner">
            <div class="card-face card-front" data-dp-clip-ok="mask">
              <div class="card-front-flow" aria-hidden="true"></div>
              <div class="card-front-sheen" aria-hidden="true"></div>
              <div class="card-front-meta">
                <span class="card-index">${String(i + 1).padStart(2, "0")}</span>
                <div class="card-label">
                  <span class="card-name">${c.name}</span>
                  <span class="card-tag">${c.tag}</span>
                </div>
              </div>
            </div>
            <div class="card-face card-back" data-dp-clip-ok="mask" aria-hidden="true">
              <div class="card-back-art">${glyphSvg(c.glyph)}</div>
              <div class="card-back-foot">
                <span class="card-back-name">${c.name}</span>
                <span class="card-back-id">#${String(i + 1).padStart(2, "0")}</span>
              </div>
            </div>
          </div>
        </div>
      </button>
    `).join("");

    const dotsHtml = CARDS.map((c, i) => `
      <button
        type="button"
        class="dot-btn"
        data-dot="${i}"
        aria-label="切换到${c.name}"
        aria-current="${i === 0 ? "true" : "false"}"
      ></button>
    `).join("");

    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <div class="shell" role="region" aria-roledescription="carousel" aria-label="3D 景深环形卡片轮播">
        <div class="header">
          <div class="title-group">
            <span class="active-swatch" data-ref="swatch" aria-hidden="true"></span>
            <div class="title-text">
              <span class="title" data-ref="title">琥珀橘</span>
              <span class="sub" data-ref="sub">01 / 12 · WARM FLUX</span>
            </div>
          </div>
          <div class="seg" role="group" aria-label="切换内外环视角">
            <button type="button" class="seg-btn" data-view="inside" aria-pressed="true">内环折射</button>
            <button type="button" class="seg-btn" data-view="outside" aria-pressed="false">外环景深</button>
          </div>
        </div>

        <div class="ring-viewport" data-ref="viewport" data-dp-clip-ok="viewport" tabindex="0" aria-label="拖拽、滚轮或按左右方向键旋转环形卡片">
          <canvas class="fluid-bg" data-ref="canvas" aria-hidden="true"></canvas>
          <div class="bg-vignette" aria-hidden="true"></div>
          <div class="cards-layer" data-ref="cards">${cardsHtml}</div>
          <div class="glass-rim glass-rim-left" aria-hidden="true"></div>
          <div class="glass-rim glass-rim-right" aria-hidden="true"></div>
        </div>

        <div class="footer">
          <div class="nav-group">
            <button type="button" class="nav-btn" data-ref="prev" aria-label="上一张">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <button type="button" class="nav-btn" data-ref="next" aria-label="下一张">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>

          <div class="dots" data-ref="dots">${dotsHtml}</div>
          <span class="hint">拖拽 · 滚轮 · 方向键</span>
        </div>

        <span class="sr-live" aria-live="polite" data-ref="live"></span>
      </div>
    `;

    const q = (ref) => this.shadowRoot.querySelector(`[data-ref="${ref}"]`);
    this._viewport = q("viewport");
    this._canvas = q("canvas");
    this._ctx = this._canvas.getContext("2d");
    this._swatch = q("swatch");
    this._title = q("title");
    this._sub = q("sub");
    this._dots = q("dots");
    this._live = q("live");
    this._cardEls = [...this.shadowRoot.querySelectorAll(".ring-card")];
    this._cardInners = this._cardEls.map((el) => el.querySelector(".card-inner"));
    this._segBtns = [...this.shadowRoot.querySelectorAll(".seg-btn")];

    this._bindEvents();
  }

  _bindEvents() {
    this._segBtns.forEach((btn) => {
      btn.addEventListener("click", () => this.setView(btn.dataset.view));
    });

    this.shadowRoot.querySelector('[data-ref="prev"]').addEventListener("click", () => this.step(-1));
    this.shadowRoot.querySelector('[data-ref="next"]').addEventListener("click", () => this.step(1));

    this._dots.addEventListener("click", (e) => {
      const btn = e.target.closest(".dot-btn");
      if (!btn) return;
      this.goTo(Number(btn.dataset.dot));
    });

    // 卡片点击居前 & 按压缩放
    this._cardEls.forEach((el) => {
      el.addEventListener("pointerdown", () => el.classList.add("pressing"));
      const clearPress = () => el.classList.remove("pressing");
      el.addEventListener("pointerup", clearPress);
      el.addEventListener("pointercancel", clearPress);
      el.addEventListener("pointerleave", clearPress);
      el.addEventListener("click", () => {
        if (this._dragMoved) return;
        const idx = Number(el.dataset.index);
        if (idx === this._activeIndex) {
          this.dispatchEvent(new CustomEvent("dp-select", {
            bubbles: true,
            composed: true,
            detail: { index: idx, item: CARDS[idx] },
          }));
        } else {
          this.goTo(idx);
        }
      });
    });

    // 指针拖拽（1:1 跟手 + 松手惯性滑行吸附）
    this._viewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType !== "touch") return;
      this._dragging = true;
      this._dragMoved = false;
      this._slideAnim = null;
      this._dragStartX = e.clientX;
      this._dragStartOffset = this._offset;
      this._lastDragX = e.clientX;
      this._lastDragT = performance.now();
      this._velocity = 0;
      this._viewport.classList.add("dragging");
      try { this._viewport.setPointerCapture(e.pointerId); } catch {}
      this._startLoop();
    });

    this._viewport.addEventListener("pointermove", (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._dragStartX;
      if (Math.abs(dx) > 5) this._dragMoved = true;
      const now = performance.now();
      const dt = Math.max(8, now - this._lastDragT);
      const stepDx = e.clientX - this._lastDragX;
      this._velocity = this._velocity * 0.45 + (stepDx / dt) * 0.55; // px/ms
      this._lastDragX = e.clientX;
      this._lastDragT = now;
      this._offset = this._dragStartOffset - dx;
    });

    const endDrag = () => {
      if (!this._dragging) return;
      this._dragging = false;
      this._viewport.classList.remove("dragging");
      const projected = this._offset - this._velocity * 260;
      const snapped = Math.round(projected / this._step) * this._step;
      const dist = Math.abs(snapped - this._offset);
      const dur = this._reduced ? 140 : clamp(dist * 1.55, 380, 960);
      this._animateSlideTo(snapped, dur);
      setTimeout(() => { this._dragMoved = false; }, 0);
    };

    this._viewport.addEventListener("pointerup", endDrag);
    this._viewport.addEventListener("pointercancel", endDrag);

    // 滚轮旋转 + 停后吸附最近卡片
    this._viewport.addEventListener("wheel", (e) => {
      const primary = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(primary) < 0.5) return;
      e.preventDefault();
      this._slideAnim = null;
      this._offset += primary * 0.72;
      this._startLoop();
      clearTimeout(this._wheelTimer);
      this._wheelTimer = setTimeout(() => {
        const snapped = Math.round(this._offset / this._step) * this._step;
        this._animateSlideTo(snapped, this._reduced ? 140 : 420);
      }, 140);
    }, { passive: false });

    // 键盘左右方向键旋转
    this._viewport.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        this.step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.step(-1);
      } else if (e.key === "Home") {
        e.preventDefault();
        this.goTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        this.goTo(this._n - 1);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.setView(this._view === "inside" ? "outside" : "inside");
      }
    });
  }

  _applyAttributes() {
    const v = this.getAttribute("view");
    this._view = v === "outside" ? "outside" : "inside";
    if (!this._bendAnim) {
      this._bend = this._view === "inside" ? 1 : -1;
      this._flip = this._view === "outside" ? 1 : 0;
    }
    this._syncViewButtons();
    this._syncMetrics();
    this._syncActiveUI(this._activeIndex, false);
  }

  _syncViewButtons() {
    for (const btn of this._segBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.view === this._view));
    }
  }

  _syncActiveUI(idx, emit = true) {
    const item = CARDS[idx];
    this._activeIndex = idx;
    this._swatch.style.backgroundColor = item.colors[0];
    this._title.textContent = item.name;
    this._sub.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(this._n).padStart(2, "0")} · ${item.tag}`;

    for (const dot of this._dots.children) {
      dot.setAttribute("aria-current", String(Number(dot.dataset.dot) === idx));
    }

    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: { index: idx, item, view: this._view },
      }));
    }
  }

  _drawFluidBackground(dt) {
    const ctx = this._ctx;
    if (!ctx) return;
    const w = this._canvas.width;
    const h = this._canvas.height;
    const target = CARD_RGBS[this._activeIndex];
    const rate = this._reduced ? 1 : 1 - Math.exp(-3.8 * dt);

    for (let i = 0; i < 4; i++) {
      for (let ch = 0; ch < 3; ch++) {
        this._bgRgb[i][ch] += (target[i][ch] - this._bgRgb[i][ch]) * rate;
      }
    }

    const rgb = (idx, a) => {
      const [r, g, b] = this._bgRgb[idx];
      return `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${a})`;
    };

    const phi = this._phi;
    ctx.clearRect(0, 0, w, h);

    // 底层柔色渐变
    const baseGrad = ctx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, rgb(0, 0.28));
    baseGrad.addColorStop(0.55, rgb(1, 0.22));
    baseGrad.addColorStop(1, rgb(3, 0.26));
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // 三团沿闭合圆轨缓慢交叠的流体光晕（首尾无缝衔接）
    const blobs = [
      { cx: 0.34 + 0.2 * Math.cos(phi),       cy: 0.42 + 0.18 * Math.sin(phi * 1.1),       r: 0.62, c: 0, a: 0.56 },
      { cx: 0.68 + 0.18 * Math.cos(phi + 2.1), cy: 0.54 + 0.2 * Math.sin(phi + 2.1),       r: 0.64, c: 1, a: 0.52 },
      { cx: 0.50 + 0.22 * Math.sin(phi * 0.8), cy: 0.26 + 0.16 * Math.cos(phi + 1.2),      r: 0.55, c: 2, a: 0.44 },
    ];
    for (const b of blobs) {
      const gx = b.cx * w;
      const gy = b.cy * h;
      const gr = b.r * Math.max(w, h);
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      grad.addColorStop(0, rgb(b.c, b.a));
      grad.addColorStop(0.55, rgb(b.c, b.a * 0.35));
      grad.addColorStop(1, rgb(b.c, 0));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  _drawFrame(now, dt) {
    // 更新补间动画
    if (this._slideAnim) {
      const t = clamp((now - this._slideAnim.start) / this._slideAnim.duration, 0, 1);
      this._offset = mix(this._slideAnim.from, this._slideAnim.to, easeOutQuint(t));
      if (t >= 1) this._slideAnim = null;
    }

    if (this._bendAnim) {
      const t = clamp((now - this._bendAnim.start) / this._bendAnim.duration, 0, 1);
      this._bend = mix(this._bendAnim.from, this._bendAnim.to, easeInOutCubic(t));
      if (t >= 1) this._bendAnim = null;
    }

    if (this._flipAnim) {
      const t = clamp((now - this._flipAnim.start) / this._flipAnim.duration, 0, 1);
      this._flip = mix(this._flipAnim.from, this._flipAnim.to, easeInOutCubic(t));
      if (t >= 1) this._flipAnim = null;
    }

    // 增量推进流体相位（调速永不跳变）
    if (!this._reduced) {
      this._phi += (this._flowSpeed / 100) * 1.45 * dt;
    }

    // 计算当前居前焦点索引
    const rawIdx = Math.round(this._offset / this._step);
    const activeIdx = ((rawIdx % this._n) + this._n) % this._n;
    if (activeIdx !== this._activeIndex) {
      this._syncActiveUI(activeIdx, true);
    }

    // 渲染流体渐变背景
    this._drawFluidBackground(dt);

    // 圆柱环形 3D 投影计算（Tip 021 数学公式）
    const N = this._n;
    const step = this._step;
    const span = N * step;
    const halfSpan = span / 2;
    const R = span / (2 * Math.PI);
    const bend = this._bend;
    const c = bend / R;

    const pIn = R * 1.28;
    const pOut = R * 2.35;
    const P = mix(pIn, pOut, (1 - bend) / 2);

    // 内环左右折射玻璃带透明度（仅在内环态显现）
    const rimAlpha = clamp((bend + 0.15) / 1.15, 0, 1) * (this._rimWidth > 0 ? 1 : 0);
    this.style.setProperty("--_rim-alpha", rimAlpha.toFixed(3));

    const maxBlur = this._maxBlur;
    const outsideWeight = clamp((1 - bend) / 2, 0, 1);
    const halfW = this._vw * 0.5;
    const sharpRadius = Math.min(108, halfW * 0.36);

    for (let i = 0; i < N; i++) {
      const el = this._cardEls[i];
      const inner = this._cardInners[i];
      const s = wrap(i * step - this._offset, halfSpan);

      let x, z, a;
      if (Math.abs(c) < 1e-5) {
        x = s;
        z = 0;
        a = 0;
      } else {
        a = s * c;
        x = Math.sin(a) / c;
        z = (1 - Math.cos(a)) / c;
      }

      const distToEye = P - z;
      // 内环视角下，位于观察者两侧后方（|a| > 82°）或距眼过近的卡片不可见
      const behindViewer = bend > 0.15 && Math.abs(a) > Math.PI * 0.46;
      if (behindViewer || distToEye < R * 0.38) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }

      const proj = P / distToEye;
      const sx = x * proj;
      const halfCardScreen = (this._cardW * 0.52) * proj;

      if (Math.abs(sx) - halfCardScreen > halfW + 40) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }

      // 外环翻面波：从最前卡依次向外波状翻转 180°
      const lag = clamp(Math.abs(s) / (4 * step), 0, 1);
      const turnDeg = 180 * smoothstep(0, 1, this._flip * 1.55 - lag * 0.55);

      // 外环景深虚化 + 远端柔和淡出
      const back = clamp(-z / (2 * R), 0, 1);
      let blurPx = 0;
      let alpha = 1;
      if (outsideWeight > 0.01) {
        const edgeBlur = maxBlur * Math.pow(smoothstep(sharpRadius, halfW, Math.abs(sx)), 1.35);
        const distBlur = maxBlur * Math.pow(smoothstep(0.22, 0.82, back), 1.2);
        blurPx = Math.max(edgeBlur, distBlur) * outsideWeight;
        const farFade = 0.52 * smoothstep(0.28, 1, back) * outsideWeight;
        alpha = clamp(1 - farFade, 0.24, 1);
      }

      const zIndex = Math.round(1000 + z);
      const rotY = (a * 180) / Math.PI + turnDeg;

      el.style.zIndex = String(zIndex);
      el.style.opacity = alpha.toFixed(3);
      el.style.pointerEvents = back > 0.62 && outsideWeight > 0.5 ? "none" : "auto";
      el.style.filter = blurPx > 0.25 ? `blur(${blurPx.toFixed(2)}px)` : "none";
      el.style.transform = `translate3d(${sx.toFixed(2)}px, 0, 0) scale(${proj.toFixed(4)})`;
      inner.style.transform = `rotateY(${rotY.toFixed(2)}deg)`;

      // 更新每张卡正面流体色团轨道坐标
      const seed = i * 1.37;
      const fx1 = 30 + 22 * Math.cos(this._phi + seed);
      const fy1 = 30 + 20 * Math.sin(this._phi + seed);
      const fx2 = 72 + 20 * Math.cos(this._phi + seed + 2.1);
      const fy2 = 70 + 22 * Math.sin(this._phi + seed + 2.1);
      const fx3 = 68 + 18 * Math.sin(this._phi * 0.9 + seed);
      const fy3 = 28 + 18 * Math.cos(this._phi * 0.9 + seed);
      el.style.setProperty("--fx1", `${fx1.toFixed(1)}%`);
      el.style.setProperty("--fy1", `${fy1.toFixed(1)}%`);
      el.style.setProperty("--fx2", `${fx2.toFixed(1)}%`);
      el.style.setProperty("--fy2", `${fy2.toFixed(1)}%`);
      el.style.setProperty("--fx3", `${fx3.toFixed(1)}%`);
      el.style.setProperty("--fy3", `${fy3.toFixed(1)}%`);
    }
  }

  _startLoop() {
    if (this._raf || !this._inView) return;
    this._lastFrame = performance.now();
    const tick = (now) => {
      this._raf = 0;
      if (!this.isConnected || !this._inView) return;
      const dt = clamp((now - this._lastFrame) / 1000, 0.001, 0.05);
      this._lastFrame = now;
      this._drawFrame(now, dt);

      const animating = Boolean(this._slideAnim || this._bendAnim || this._flipAnim || this._dragging);
      const flowing = !this._reduced && this._flowSpeed > 0;
      if (animating || flowing) {
        this._raf = requestAnimationFrame(tick);
      }
    };
    this._raf = requestAnimationFrame(tick);
  }
}

if (!customElements.get("dp-ring-depth-cards")) {
  customElements.define("dp-ring-depth-cards", DpRingDepthCards);
}
