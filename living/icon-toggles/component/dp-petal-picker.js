// dp-petal-picker.js — 零依赖原生自定义开花取色组件
// 色块展开为圆盘，两圈共 19 片花瓣从中心错峰散开并由模糊转清晰，右侧伴随弧形明度滑杆。
//
// 属性：
//   value:          当前十六进制色值，如 "#DF9142"
//   palette:        "botanical" | "studio"   （默认 botanical：植物色盘；studio：工作室色盘）
//   theme:          "light" | "dark"         （默认 light）
//   size:           触发色块直径 20-40（px，默认 30，按 size/50 等比缩放整朵花）
//   petal-duration: 花瓣散开时长，默认 550ms （同步 --dur-petal）
//   bouncy:         强弹曲线（布尔属性）
//   reduced-motion: 减弱动效（布尔属性）
//   hide-input:     隐藏色值输入框（布尔属性）
//
// 方法：open(focusFirst)、close(immediate)、toggle()、replay()
// 事件：
//   dp-color-change  detail: { value, source }
//   dp-open-change   detail: { open }

const PALETTES = {
  botanical: {
    outer: [
      "#E9B949", "#DF9142", "#D96D45", "#C8524B",
      "#BC4868", "#9D4E7B", "#7B5B9A", "#576FA2",
      "#3E8995", "#48997B", "#6BA464", "#9FB156",
    ],
    inner: [
      "#F5E5B8", "#F1CEB4", "#ECC0BE",
      "#DEC5DA", "#C7D8DF", "#CDE0CB",
    ],
    center: "#FAF8F2",
  },
  studio: {
    outer: [
      "#F7C13F", "#F2A23C", "#EE8440", "#E96544",
      "#E84C3F", "#E03E66", "#D23C92", "#A24FC8",
      "#7B5FD4", "#4E72D6", "#3DA1B8", "#5FB95B",
    ],
    inner: [
      "#F6E6A4", "#F4D0B0", "#F1C1C4",
      "#E3C4DE", "#CCC9EC", "#C6E0C9",
    ],
    center: "#FFFFFF",
  },
};

const OUTER_DELAYS = [0.148, 0.192, 0.214, 0.258, 0.28, 0.324, 0.346, 0.368, 0.389, 0.412, 0.434, 0.455];
const INNER_DELAYS = [0.081, 0.104, 0.126, 0.169, 0.236, 0.302];
const A0 = -0.4583;
const A1 = 0.4583;

let pickerUid = 0;

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) {
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
}

function hslToHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function normalizeHex(raw) {
  const v = String(raw || "").trim();
  if (/^#?[0-9a-f]{6}$/i.test(v)) return (v[0] === "#" ? v : `#${v}`).toUpperCase();
  return null;
}

function arcPoint(f) {
  const a = A0 + (A1 - A0) * f;
  return [180 + 170 * Math.cos(a), 180 + 170 * Math.sin(a)];
}

const STYLE = `
:host {
  display: inline-grid;
  place-items: center;
  position: relative;
  --_s: var(--pp-scale, 0.6);
  --_dur-bloom: 450ms;
  --_ease-bloom: cubic-bezier(0.22, 1, 0.36, 1);
  --_dur-dish: 500ms;
  --_ease-dish: cubic-bezier(0.34, 1.3, 0.64, 1);
  --_dur-arc: 500ms;
  --_ease-arc: cubic-bezier(0.25, 0.1, 0.25, 1);
  --_dur-petal: var(--dur-petal, 550ms);
  --_ease-petal: cubic-bezier(0.22, 1, 0.36, 1);
  --_dur-ph: 400ms;
  --_ease-ph: cubic-bezier(0.34, 1.56, 0.64, 1);
  --_dur-press: 300ms;
  --_ease-press: cubic-bezier(0.34, 1.56, 0.64, 1);
  --_ease-exit: cubic-bezier(0.23, 1, 0.32, 1);

  /* 浅色主题 */
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_swatch-ring: var(--dp-surface, #ffffff);
  --_swatch-hair: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_swatch-shadow: rgba(23, 24, 26, 0.12);
  --_input-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --_input-hover: rgba(23, 24, 26, 0.085);
  --_dish-bg: color-mix(in srgb, var(--dp-surface, #ebecef) 90%, transparent);
  --_bloom-shadow: 0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.09)), 0 8px 28px rgba(23, 24, 26, 0.15);
  --_petal-shadow: 0 1px 4px rgba(0, 0, 0, 0.10);
  --_halo: var(--dp-surface, #ffffff);
  --_focus-ring-inner: var(--dp-surface, #ffffff);
  --_focus: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #d2d2cc);
  --_muted: var(--dp-muted, #8b8b85);
  --_swatch-ring: var(--dp-surface, #1c1d21);
  --_swatch-hair: var(--dp-line, rgba(255, 255, 255, 0.22));
  --_swatch-shadow: rgba(0, 0, 0, 0.44);
  --_input-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_input-hover: rgba(255, 255, 255, 0.13);
  --_dish-bg: color-mix(in srgb, var(--dp-surface, #22242a) 92%, transparent);
  --_bloom-shadow: 0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.16)), 0 12px 34px rgba(0, 0, 0, 0.54);
  --_petal-shadow: 0 2px 6px rgba(0, 0, 0, 0.34);
  --_halo: var(--dp-ink, #f2f2f0);
  --_focus-ring-inner: var(--dp-surface, #1c1d21);
  --_focus: var(--dp-accent, #5b8cff);
}

:host([bouncy]) {
  --_dur-bloom: 520ms;
  --_ease-bloom: cubic-bezier(0.3, 1.7, 0.4, 1);
  --_dur-dish: 560ms;
  --_ease-dish: cubic-bezier(0.3, 1.8, 0.4, 1);
  --_dur-arc: 620ms;
  --_ease-arc: cubic-bezier(0.3, 1.9, 0.4, 1);
  --_dur-ph: 440ms;
  --_ease-ph: cubic-bezier(0.3, 1.9, 0.4, 1);
  --_dur-press: 340ms;
  --_ease-press: cubic-bezier(0.3, 1.9, 0.4, 1);
}

* { box-sizing: border-box; }

.shift {
  will-change: transform;
}

.bcp {
  position: relative;
}

.slot {
  position: relative;
  width: calc(50px * var(--_s));
  height: calc(50px * var(--_s));
}

.swatch {
  display: block;
  width: calc(50px * var(--_s));
  height: calc(50px * var(--_s));
  border-radius: 50%;
  border: 0;
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  box-shadow:
    0 0 0 calc(1.5px * var(--_s)) var(--_swatch-ring),
    0 0 0 calc(1.5px * var(--_s) + 0.5px) var(--_swatch-hair),
    0 2px 8px var(--_swatch-shadow);
  transition: transform var(--_dur-press) var(--_ease-press), background-color 220ms var(--_ease-exit);
}

@media (hover: hover) and (pointer: fine) {
  .swatch:hover {
    transform: scale(1.06);
  }
}
.swatch:active {
  transform: scale(0.86);
}
.swatch:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 4px;
}

.iw {
  position: absolute;
  z-index: -1;
  top: 50%;
  left: 0;
  transform: translateY(-50%);
  padding-left: calc(50px * var(--_s) + 12px);
}
:host([hide-input]) .iw {
  display: none;
}

.hex {
  width: 92px;
  height: 32px;
  padding: 0 12px;
  border-radius: var(--dp-radius, 10px);
  border: 0.5px solid var(--_swatch-hair);
  background: var(--_input-bg);
  color: var(--_ink);
  font-family: var(--dp-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-weight: 500;
  font-size: 13px;
  line-height: 32px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  transition: background-color 140ms var(--_ease-exit), color 140ms var(--_ease-exit);
}

@media (hover: hover) and (pointer: fine) {
  .hex:hover {
    background: var(--_input-hover);
  }
}
.hex:focus {
  color: var(--_ink);
  background: var(--_input-hover);
}
.hex:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

.bcp[data-state="open"] .iw,
.bcp[data-state="open"] .swatch {
  visibility: hidden;
}

.arc {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(360px * var(--_s));
  height: calc(360px * var(--_s));
  margin: calc(-180px * var(--_s)) 0 0 calc(-180px * var(--_s));
  z-index: 0;
  pointer-events: none;
  overflow: visible;
  animation: pp-arc-in var(--_dur-arc) var(--_ease-arc) 280ms backwards;
}
.closing .arc {
  animation: pp-arc-out 150ms var(--_ease-exit) forwards;
}

.arc-hit {
  pointer-events: stroke;
  cursor: pointer;
  touch-action: none;
}

.knob {
  pointer-events: auto;
  cursor: grab;
  outline: none;
  touch-action: none;
}
.dragging .knob,
.dragging .arc-hit {
  cursor: grabbing;
}

.halo {
  r: 14.5px;
  fill: var(--_halo);
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.28));
}
.core {
  r: 11.5px;
}
.halo,
.core {
  transition: r 130ms cubic-bezier(0.25, 0.1, 0.25, 1);
}

@media (hover: hover) and (pointer: fine) {
  .knob:hover .halo {
    r: 15.5px;
  }
}
.dragging .halo {
  r: 16.5px;
}
.dragging .core {
  r: 13.5px;
}

.ring {
  fill: none;
  stroke: var(--_focus);
  stroke-width: 2;
  opacity: 0;
  r: 19px;
}
.knob:focus-visible .ring {
  opacity: 1;
}

.bloom {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 50%;
  width: calc(280px * var(--_s));
  height: calc(280px * var(--_s));
  margin: calc(-140px * var(--_s)) 0 0 calc(-140px * var(--_s));
  border-radius: 50%;
  box-shadow: var(--_bloom-shadow);
  animation:
    pp-bloom-in var(--_dur-bloom) var(--_ease-bloom) backwards,
    pp-unblur 260ms var(--_ease-exit) backwards;
  transition: background-color 220ms var(--_ease-exit);
}
.closing .bloom {
  animation: pp-bloom-out 200ms var(--_ease-exit) forwards;
}

.dish {
  position: absolute;
  inset: calc(20px * var(--_s));
  border-radius: 50%;
  background: var(--_dish-bg);
  overflow: hidden;
  animation: pp-dish-in var(--_dur-dish) var(--_ease-dish) backwards;
}

.petal {
  position: absolute;
  z-index: 2;
  border: 0;
  border-radius: 50%;
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  box-shadow: var(--_petal-shadow);
  animation: pp-petal-in var(--_dur-petal) var(--_ease-petal) var(--d) backwards;
  transition: transform var(--_dur-ph) var(--_ease-ph), box-shadow 120ms var(--_ease-exit);
}

@media (hover: hover) and (pointer: fine) {
  .petal:hover {
    transform: scale(1.18);
    z-index: 3;
  }
}
.petal:active {
  transform: scale(0.95);
  transition-duration: 100ms;
}
.petal:focus-visible {
  outline: none;
  z-index: 3;
  box-shadow: 0 0 0 2px var(--_focus-ring-inner), 0 0 0 4px var(--_focus);
}
.closing .petal {
  animation: pp-petal-out 180ms var(--_ease-exit) forwards;
  pointer-events: none;
}

@keyframes pp-petal-in {
  0% {
    transform: translate(var(--fx), var(--fy)) scale(1.5);
    opacity: 0;
    filter: blur(12px);
  }
  100% {
    transform: translate(0, 0) scale(1);
    opacity: 1;
    filter: blur(0);
  }
}
@keyframes pp-petal-out {
  0% {
    transform: translate(0, 0);
    opacity: 1;
  }
  100% {
    transform: translate(var(--fx), var(--fy));
    opacity: 0;
    filter: blur(3px);
  }
}
@keyframes pp-bloom-in {
  0% { transform: scale(0.1786); }
  100% { transform: scale(1); }
}
@keyframes pp-bloom-out {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(0.1786); opacity: 0; filter: blur(3px); }
}
@keyframes pp-dish-in {
  0% { transform: scale(0.86); opacity: 0; filter: blur(8px); }
  100% { transform: scale(1); opacity: 1; filter: blur(0); }
}
@keyframes pp-arc-in {
  0% { opacity: 0; transform: scale(0.32); filter: blur(8px); }
  100% { opacity: 1; transform: scale(1); filter: blur(0); }
}
@keyframes pp-arc-out {
  0% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(0.32); filter: blur(8px); }
}
@keyframes pp-unblur {
  0% { filter: blur(3px); }
  100% { filter: blur(0); }
}

@keyframes pp-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes pp-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

:host([reduced-motion]) :is(.arc, .bloom, .dish, .petal) {
  animation: pp-fade-in 140ms var(--_ease-exit) both !important;
}
:host([reduced-motion]) .closing :is(.arc, .bloom, .petal) {
  animation: pp-fade-out 120ms var(--_ease-exit) forwards !important;
}
:host([reduced-motion]) :is(.petal, .swatch, .halo, .core) {
  transition-duration: 0ms !important;
}
@media (hover: hover) and (pointer: fine) {
  :host([reduced-motion]) .petal:hover,
  :host([reduced-motion]) .swatch:hover {
    transform: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  :is(.arc, .bloom, .dish, .petal) {
    animation: pp-fade-in 140ms var(--_ease-exit) both !important;
  }
  .closing :is(.arc, .bloom, .petal) {
    animation: pp-fade-out 120ms var(--_ease-exit) forwards !important;
  }
  :is(.petal, .swatch, .halo, .core) {
    transition-duration: 0ms !important;
  }
}
@media (prefers-reduced-motion: reduce) and (hover: hover) and (pointer: fine) {
  .petal:hover,
  .swatch:hover {
    transform: none !important;
  }
}
`;

export class DpPetalPicker extends HTMLElement {
  static observedAttributes = [
    "value",
    "palette",
    "theme",
    "size",
    "petal-duration",
    "bouncy",
    "reduced-motion",
    "hide-input",
  ];

  constructor() {
    super();
    this._uid = ++pickerUid;
    this._color = "#DF9142";
    this._hue = 29;
    this._sat = 0.71;
    this._open = false;
    this._shiftX = 0;
    this._shiftStop = () => {};
    this._closeTimer = 0;
    this._replayTimer = 0;
    this._arcDrag = null;
    this._customPalette = null;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="shift" part="shift">
        <div class="bcp" part="root" data-state="closed">
          <div class="slot" part="slot">
            <button
              type="button"
              class="swatch"
              part="swatch"
              aria-label="选择颜色"
              aria-haspopup="dialog"
              aria-expanded="false"
            ></button>
            <div class="iw">
              <input
                class="hex"
                part="input"
                size="7"
                spellcheck="false"
                aria-label="十六进制色值"
                value="${this._color}"
              />
            </div>
          </div>
        </div>
      </div>
    `;

    this._shiftEl = root.querySelector(".shift");
    this._bcpEl = root.querySelector(".bcp");
    this._slotEl = root.querySelector(".slot");
    this._swatchEl = root.querySelector(".swatch");
    this._iwEl = root.querySelector(".iw");
    this._hexEl = root.querySelector(".hex");

    this._onDocPointerDown = this._onDocPointerDown.bind(this);
    this._onDocKeydown = this._onDocKeydown.bind(this);
    this._onSlotClick = this._onSlotClick.bind(this);
    this._onSlotPointerDown = this._onSlotPointerDown.bind(this);
    this._onSlotPointerMove = this._onSlotPointerMove.bind(this);
    this._onSlotPointerUp = this._onSlotPointerUp.bind(this);
    this._onSlotKeydown = this._onSlotKeydown.bind(this);
    this._onHexChange = this._onHexChange.bind(this);
    this._onSwatchClick = this._onSwatchClick.bind(this);
    this._syncClosedShift = this._syncClosedShift.bind(this);
  }

  get value() {
    return this._color;
  }
  set value(v) {
    const norm = normalizeHex(v);
    if (norm) this._applyColor(norm, "api", false);
  }

  get isOpen() {
    return this._open;
  }

  get customPalette() {
    return this._customPalette;
  }
  set customPalette(pal) {
    this._customPalette = pal && Array.isArray(pal.outer) && Array.isArray(pal.inner) ? pal : null;
    if (this._open) this._rebuildFlower();
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  _activePalette() {
    if (this._customPalette) return this._customPalette;
    return PALETTES[this.getAttribute("palette")] || PALETTES.botanical;
  }

  connectedCallback() {
    const attrVal = normalizeHex(this.getAttribute("value"));
    if (attrVal) this._color = attrVal;
    const [h, s] = hexToHsl(this._color);
    if (s > 0.02) {
      this._hue = h;
      this._sat = s;
    }

    this._syncProps();
    this._paintColor(false);

    this._swatchEl.addEventListener("click", this._onSwatchClick);
    this._slotEl.addEventListener("click", this._onSlotClick);
    this._slotEl.addEventListener("pointerdown", this._onSlotPointerDown);
    this._slotEl.addEventListener("pointermove", this._onSlotPointerMove);
    this._slotEl.addEventListener("pointerup", this._onSlotPointerUp);
    this._slotEl.addEventListener("pointercancel", this._onSlotPointerUp);
    this._slotEl.addEventListener("lostpointercapture", this._onSlotPointerUp);
    this._slotEl.addEventListener("keydown", this._onSlotKeydown);
    this._hexEl.addEventListener("change", this._onHexChange);
    document.addEventListener("pointerdown", this._onDocPointerDown);
    document.addEventListener("keydown", this._onDocKeydown);

    this._ro = new ResizeObserver(this._syncClosedShift);
    this._ro.observe(this._iwEl);
    this._syncClosedShift();
  }

  disconnectedCallback() {
    clearTimeout(this._closeTimer);
    clearTimeout(this._replayTimer);
    this._shiftStop();
    this._swatchEl.removeEventListener("click", this._onSwatchClick);
    this._slotEl.removeEventListener("click", this._onSlotClick);
    this._slotEl.removeEventListener("pointerdown", this._onSlotPointerDown);
    this._slotEl.removeEventListener("pointermove", this._onSlotPointerMove);
    this._slotEl.removeEventListener("pointerup", this._onSlotPointerUp);
    this._slotEl.removeEventListener("pointercancel", this._onSlotPointerUp);
    this._slotEl.removeEventListener("lostpointercapture", this._onSlotPointerUp);
    this._slotEl.removeEventListener("keydown", this._onSlotKeydown);
    this._hexEl.removeEventListener("change", this._onHexChange);
    document.removeEventListener("pointerdown", this._onDocPointerDown);
    document.removeEventListener("keydown", this._onDocKeydown);
    this._ro?.disconnect();
    this._ro = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "value") {
      const norm = normalizeHex(newVal);
      if (norm && norm !== this._color) {
        this._color = norm;
        const [h, s] = hexToHsl(norm);
        if (s > 0.02) {
          this._hue = h;
          this._sat = s;
        }
        this._paintColor(false);
      }
      return;
    }
    this._syncProps();
    if (!this.isConnected) return;
    if (name === "palette" && this._open) {
      this._rebuildFlower();
    } else if (name === "size" || name === "hide-input") {
      this._syncClosedShift();
    }
  }

  _syncProps() {
    const px = parseFloat(this.getAttribute("size"));
    if (Number.isFinite(px)) {
      const clamped = Math.max(20, Math.min(40, px));
      this.style.setProperty("--pp-scale", String(clamped / 50));
    } else {
      this.style.removeProperty("--pp-scale");
    }

    const dur = this.getAttribute("petal-duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--dur-petal", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--dur-petal");
    }
  }

  _closedX() {
    if (this.hasAttribute("hide-input")) return 0;
    const iwW = this._iwEl.offsetWidth;
    const swW = this._swatchEl.offsetWidth;
    return iwW > swW ? -(iwW - swW) / 2 : 0;
  }

  _syncClosedShift() {
    if (this._open) return;
    this._shiftStop();
    this._shiftX = this._closedX();
    this._shiftEl.style.transform = `translate3d(${this._shiftX}px, 0, 0)`;
  }

  _springShift(to) {
    this._shiftStop();
    if (this._isReduced) {
      this._shiftX = to;
      this._shiftEl.style.transform = `translate3d(${to}px, 0, 0)`;
      return;
    }
    let x = this._shiftX;
    let v = 0;
    let raf = 0;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      v += (-420 * (x - to) - 38 * v) * dt;
      x += v * dt;
      if (Math.abs(x - to) < 0.05 && Math.abs(v) < 0.5) {
        this._shiftX = to;
        this._shiftEl.style.transform = `translate3d(${to}px, 0, 0)`;
        return;
      }
      this._shiftX = x;
      this._shiftEl.style.transform = `translate3d(${x}px, 0, 0)`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    this._shiftStop = () => cancelAnimationFrame(raf);
  }

  _ringOutline(color) {
    return `color-mix(in srgb, color-mix(in srgb, ${color}, #000 30%) 16%, transparent)`;
  }

  _paintColor(fromKnob) {
    this._swatchEl.style.background = this._color;
    this._hexEl.value = this._color;
    const bloom = this._slotEl.querySelector(".bloom");
    if (bloom) {
      bloom.style.background = this._color;
      bloom.style.outlineColor = this._ringOutline(this._color);
      const dish = bloom.querySelector(".dish");
      if (dish) dish.style.outlineColor = this._ringOutline(this._color);
    }
    if (this._open && !fromKnob) this._drawArc();
    else if (fromKnob) {
      this._slotEl.querySelector(".core")?.setAttribute("fill", this._color);
    }
  }

  _applyColor(hex, source, fromKnob) {
    this._color = hex;
    if (!fromKnob) {
      const [h, s] = hexToHsl(hex);
      if (s > 0.02) {
        this._hue = h;
        this._sat = s;
      }
    }
    this._paintColor(fromKnob);
    this.dispatchEvent(
      new CustomEvent("dp-color-change", {
        bubbles: true,
        composed: true,
        detail: { value: this._color, source },
      })
    );
  }

  _placeKnob(f) {
    const arc = this._slotEl.querySelector(".arc");
    if (!arc) return;
    const [kx, ky] = arcPoint(f);
    arc.querySelectorAll(".halo, .core, .ring").forEach((c) => {
      c.setAttribute("cx", String(kx));
      c.setAttribute("cy", String(ky));
    });
    arc.querySelector(".knob")?.setAttribute("aria-valuenow", String(Math.round((1 - f) * 100)));
  }

  _drawArc() {
    const arc = this._slotEl.querySelector(".arc");
    if (!arc) return;
    const [h, s, l] = hexToHsl(this._color);
    const hue = s > 0.02 ? h : this._hue;
    const base = hslToHex(hue, 1, 0.5);
    const grad = arc.querySelector(`#dp-pp-grad-${this._uid}`);
    if (grad) {
      grad.innerHTML =
        `<stop offset="0" stop-color="#fff"/>` +
        `<stop offset="0.35" stop-color="${base}"/>` +
        `<stop offset="0.65" stop-color="${base}"/>` +
        `<stop offset="1" stop-color="#000"/>`;
    }
    arc.querySelector(".tr")?.setAttribute("stroke", this._ringOutline(this._color));
    arc.querySelector(".core")?.setAttribute("fill", this._color);
    this._placeKnob(1 - l);
  }

  _buildFlowerMarkup() {
    const pal = this._activePalette();
    const [x0, y0] = arcPoint(0);
    const [x1, y1] = arcPoint(1);
    const u = (v) => `calc(${v}px * var(--_s))`;
    const gradId = `dp-pp-grad-${this._uid}`;
    const ringCol = this._ringOutline(this._color);

    let html =
      `<svg class="arc" part="arc" viewBox="0 0 360 360" fill="none">` +
      `<defs><linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="180" y1="${y0}" x2="180" y2="${y1}"></linearGradient></defs>` +
      `<path class="tr" d="M${x0} ${y0}A170 170 0 0 1 ${x1} ${y1}" stroke-width="24" stroke-linecap="round"/>` +
      `<path d="M${x0} ${y0}A170 170 0 0 1 ${x1} ${y1}" stroke="url(#${gradId})" stroke-width="20" stroke-linecap="round"/>` +
      `<path class="arc-hit" d="M${x0} ${y0}A170 170 0 0 1 ${x1} ${y1}" stroke="transparent" stroke-width="34" stroke-linecap="round"/>` +
      `<g class="knob" part="knob" tabindex="0" role="slider" aria-label="明度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">` +
      `<circle class="ring"/><circle class="halo"/><circle class="core"/>` +
      `</g></svg>` +
      `<div class="bloom" part="bloom" style="background:${this._color};outline:calc(2px * var(--_s)) solid ${ringCol};outline-offset:calc(-2px * var(--_s))">` +
      `<div class="dish" part="dish" style="outline:calc(2px * var(--_s)) solid ${ringCol};outline-offset:calc(-2px * var(--_s))"></div></div>`;

    const petal = (c, r, a, d) => {
      const x = r * Math.sin(a);
      const y = -r * Math.cos(a);
      return (
        `<button type="button" class="petal" part="petal" aria-label="${c}" data-c="${c}" ` +
        `style="width:${u(54)};height:${u(54)};margin:${u(-27)} 0 0 ${u(-27)};` +
        `left:calc(50% + ${u(x)});top:calc(50% + ${u(y)});background:${c};` +
        `outline:calc(2px * var(--_s)) solid color-mix(in srgb,color-mix(in srgb,${c},#000 30%) 18%,transparent);` +
        `outline-offset:calc(-2px * var(--_s));--fx:${u(-x)};--fy:${u(-y)};--d:${d}s"></button>`
      );
    };

    pal.outer.forEach((c, i) => {
      html += petal(c, 78, (i * Math.PI) / 6, OUTER_DELAYS[i % OUTER_DELAYS.length]);
    });
    pal.inner.forEach((c, i) => {
      html += petal(c, 42, (i * Math.PI) / 3, INNER_DELAYS[i % INNER_DELAYS.length]);
    });
    html += petal(pal.center || "#FFFFFF", 0, 0, 0.06);
    return html;
  }

  _rebuildFlower() {
    const old = this._slotEl.querySelector(".flower");
    if (old) old.remove();
    const holder = document.createElement("div");
    holder.className = "flower";
    holder.setAttribute("role", "dialog");
    holder.setAttribute("aria-label", "调色盘");
    holder.innerHTML = this._buildFlowerMarkup();
    this._slotEl.append(holder);
    this._drawArc();
  }

  open(focusFirst = false) {
    clearTimeout(this._closeTimer);
    clearTimeout(this._replayTimer);
    if (this._open) return;
    this._open = true;
    this._bcpEl.dataset.state = "open";
    this._bcpEl.classList.remove("closing");
    this._rebuildFlower();
    this._swatchEl.setAttribute("aria-expanded", "true");
    this._springShift(0);
    if (focusFirst) {
      this._slotEl.querySelector(".petal:last-of-type")?.focus();
    }
    this.dispatchEvent(new CustomEvent("dp-open-change", { bubbles: true, composed: true, detail: { open: true } }));
  }

  close(immediate = false) {
    clearTimeout(this._closeTimer);
    if (!this._open) return;
    this._open = false;
    this._arcDrag = null;
    this._bcpEl.classList.remove("dragging");
    const flower = this._slotEl.querySelector(".flower");
    this._swatchEl.setAttribute("aria-expanded", "false");
    this._springShift(this._closedX());

    const done = () => {
      flower?.remove();
      this._bcpEl.dataset.state = "closed";
      this._bcpEl.classList.remove("closing");
    };

    if (immediate) {
      done();
    } else {
      this._bcpEl.classList.add("closing");
      this._closeTimer = setTimeout(done, this._isReduced ? 120 : 200);
    }

    this.dispatchEvent(new CustomEvent("dp-open-change", { bubbles: true, composed: true, detail: { open: false } }));
  }

  toggle() {
    if (this._open) this.close();
    else this.open();
  }

  replay() {
    clearTimeout(this._replayTimer);
    this.close(true);
    this._replayTimer = setTimeout(() => this.open(false), 120);
  }

  _updateLightnessFromPoint(clientX, clientY) {
    const arc = this._slotEl.querySelector(".arc");
    if (!arc) return;
    const rect = arc.getBoundingClientRect();
    const angle = Math.atan2(clientY - (rect.top + rect.height / 2), clientX - (rect.left + rect.width / 2));
    const f = Math.max(0, Math.min(1, (angle - A0) / (A1 - A0)));
    const sat = this._sat > 0.04 ? this._sat : 0.72;
    this._applyColor(hslToHex(this._hue, sat, 1 - f), "slider", true);
    this._placeKnob(f);
  }

  _onSwatchClick(e) {
    e.stopPropagation();
    this.open(e.detail === 0);
  }

  _onDocPointerDown(e) {
    if (!this._open) return;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    const flower = this._slotEl.querySelector(".flower");
    if (flower && path.includes(flower)) return;
    this.close();
  }

  _onDocKeydown(e) {
    if (e.key === "Escape" && this._open) {
      e.preventDefault();
      this.close();
      this._swatchEl.focus();
    }
  }

  _onSlotClick(e) {
    const petal = e.target?.closest?.(".petal");
    if (!petal) return;
    const kb = e.detail === 0;
    this._applyColor(petal.dataset.c, "petal", false);
    this.close();
    if (kb) this._swatchEl.focus();
  }

  _onSlotPointerDown(e) {
    const hit = e.target?.closest?.(".knob, .arc-hit");
    if (!hit || e.button !== 0) return;
    e.preventDefault();
    this._arcDrag = { id: e.pointerId, target: hit };
    this._bcpEl.classList.add("dragging");
    try {
      hit.setPointerCapture(e.pointerId);
    } catch {}
    if (hit.classList.contains("arc-hit")) {
      this._updateLightnessFromPoint(e.clientX, e.clientY);
    }
  }

  _onSlotPointerMove(e) {
    if (!this._arcDrag || e.pointerId !== this._arcDrag.id) return;
    this._updateLightnessFromPoint(e.clientX, e.clientY);
  }

  _onSlotPointerUp(e) {
    if (!this._arcDrag || (e.pointerId !== undefined && e.pointerId !== this._arcDrag.id)) return;
    const { id, target } = this._arcDrag;
    this._arcDrag = null;
    this._bcpEl.classList.remove("dragging");
    try {
      if (target.hasPointerCapture?.(id)) target.releasePointerCapture(id);
    } catch {}
  }

  _onSlotKeydown(e) {
    if (!e.target?.closest?.(".knob")) return;
    let delta = 0;
    let jump = null;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") delta = -0.04;
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") delta = 0.04;
    else if (e.key === "Home") jump = 0.08;
    else if (e.key === "End") jump = 0.88;
    else return;

    e.preventDefault();
    const [, , l] = hexToHsl(this._color);
    const f = jump !== null ? jump : Math.max(0, Math.min(1, 1 - l + delta));
    const sat = this._sat > 0.04 ? this._sat : 0.72;
    this._applyColor(hslToHex(this._hue, sat, 1 - f), "slider", true);
    this._placeKnob(f);
  }

  _onHexChange(e) {
    const norm = normalizeHex(e.target.value);
    if (norm) this._applyColor(norm, "input", false);
    else e.target.value = this._color;
  }
}

if (!customElements.get("dp-petal-picker")) {
  customElements.define("dp-petal-picker", DpPetalPicker);
}
