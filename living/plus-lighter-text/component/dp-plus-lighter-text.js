/**
 * <dp-plus-lighter-text> — 彩底加色通透文字对照台
 *
 * 并排实时对比普通 rgba / opacity 半透明文字与 mix-blend-mode: plus-lighter
 * 在高饱和渐变、照片色块与玻璃标签上的通透度差异，并交互演示 isolation: isolate
 * 对内层半透明容器混合穿透的截断效果。
 *
 * 属性：
 *   backdrop        "gradient" | "photo" | "glass" (默认 "gradient")
 *   hue             0–360 (默认 225)
 *   saturation      20–100 (默认 86)
 *   alpha           0.2–0.95 (默认 0.58)
 *   isolate         布尔属性，控制内层玻璃胶囊是否设置 isolation: isolate
 *   theme           "light" | "dark"
 *   reduced-motion  布尔属性
 *
 * 方法：setBackdrop(v)、setHue(n)、setSaturation(n)、setAlpha(n)、setIsolate(b)、reset()、getCssSnippet()
 * 事件：dp-change、dp-copy
 */

const BACKDROPS = {
  gradient: { label: "高饱和渐变", tag: "GRADIENT" },
  photo: { label: "照片色块", tag: "PHOTO BLOCKS" },
  glass: { label: "玻璃标签", tag: "GLASS BADGE" },
};

const HUE_SWATCHES = [
  { hue: 225, sat: 86, label: "钴蓝", dot: "hsl(225 86% 52%)" },
  { hue: 348, sat: 84, label: "绯红", dot: "hsl(348 84% 52%)" },
  { hue: 158, sat: 82, label: "翡翠", dot: "hsl(158 82% 40%)" },
  { hue: 26, sat: 90, label: "暖橙", dot: "hsl(26 90% 50%)" },
  { hue: 272, sat: 82, label: "靛紫", dot: "hsl(272 82% 54%)" },
];

const DEFAULTS = {
  backdrop: "gradient",
  hue: 225,
  saturation: 86,
  alpha: 0.58,
  isolate: false,
};

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function hslToRgb(h, sPct, lPct) {
  const s = clamp(sPct, 0, 100) / 100;
  const l = clamp(lPct, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  const m = l - c / 2;
  return [r1 + m, g1 + m, b1 + m];
}

function rgbToHex(r, g, b) {
  const toHex = (v) =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbChromaPct(r, g, b) {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  return Math.round((mx - mn) * 100);
}

function rgbLumaPct(r, g, b) {
  return Math.round((0.2126 * r + 0.7152 * g + 0.0722 * b) * 100);
}

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 780px;
  min-width: 0;
  --_bg: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f6e6a);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --_line: var(--dp-line, rgba(23, 24, 26, 0.1));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 10px 26px -14px rgba(0, 0, 0, 0.16);
  --_h: 225;
  --_s: 86%;
  --_alpha: 0.58;
  --_alpha-sub: 0.49;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1a1b1f);
  --_subtle: var(--dp-surface-subtle, #25262b);
  --_ink: var(--dp-ink, #f2f2ef);
  --_muted: var(--dp-muted, #9a9994);
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.36), 0 16px 32px -14px rgba(0, 0, 0, 0.6);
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
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.shell {
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 14px;
  box-shadow: var(--_shadow);
  container-type: inline-size;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

/* 顶栏：底景切换 + isolation 开关 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.seg {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  border-radius: calc(var(--_radius) * 0.62);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  max-width: 100%;
}

.seg-btn {
  min-height: 30px;
  padding: 0 11px;
  border-radius: calc(var(--_radius) * 0.44);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 110ms ease-out;
}

.seg-btn:active {
  transform: scale(0.97);
}

.seg-btn[aria-selected="true"] {
  background: var(--_bg);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.iso-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 0 10px 0 12px;
  border-radius: calc(var(--_radius) * 0.62);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  font-size: 12px;
  font-weight: 600;
  color: var(--_ink);
  transition: border-color 160ms ease-out, background-color 160ms ease-out, transform 110ms ease-out;
}

.iso-toggle:active {
  transform: scale(0.97);
}

.iso-toggle[aria-checked="true"] {
  border-color: color-mix(in srgb, var(--_accent) 55%, var(--_line));
  background: var(--_accent-soft);
}

.iso-code {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
}

.iso-toggle[aria-checked="true"] .iso-code {
  color: var(--_accent);
}

.switch-track {
  position: relative;
  width: 30px;
  height: 17px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_ink) 20%, transparent);
  transition: background-color 160ms ease-out;
  flex-shrink: 0;
}

.iso-toggle[aria-checked="true"] .switch-track {
  background: var(--_accent);
}

.switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
  transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}

.iso-toggle[aria-checked="true"] .switch-thumb {
  transform: translateX(13px);
}

/* 并排对照双卡 */
.compare-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.compare-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.col-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 2px;
}

.col-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--_ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.col-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_muted);
}

.col-dot.accent {
  background: var(--_accent);
}

.col-tag {
  font-family: var(--_mono);
  font-size: 11px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.col-tag.accent {
  color: var(--_accent);
  background: var(--_accent-soft);
  border-color: color-mix(in srgb, var(--_accent) 28%, transparent);
}

/* 彩色画布（外层始终 isolation: isolate，防止向页面浅色底外溢） */
.canvas-card {
  position: relative;
  isolation: isolate;
  border-radius: calc(var(--_radius) * 0.85);
  padding: 18px 16px 16px;
  min-height: 218px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
}

.backdrop-art {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  pointer-events: none;
}

/* 底景 1：高饱和渐变 */
.shell[data-backdrop="gradient"] .backdrop-art {
  background:
    radial-gradient(circle at 86% 16%, hsl(calc(var(--_h) - 26) var(--_s) 54% / 0.78), transparent 56%),
    radial-gradient(circle at 14% 88%, hsl(calc(var(--_h) + 52) var(--_s) 48% / 0.76), transparent 54%),
    linear-gradient(
      135deg,
      hsl(var(--_h) var(--_s) 36%) 0%,
      hsl(calc(var(--_h) + 28) var(--_s) 44%) 52%,
      hsl(calc(var(--_h) + 64) var(--_s) 34%) 100%
    );
}

/* 底景 2：程序化照片色块（暖冷互补虚焦光斑 + 色彩切面） */
.shell[data-backdrop="photo"] .backdrop-art {
  background:
    radial-gradient(ellipse 68% 58% at 78% 24%, hsl(calc(var(--_h) + 146) var(--_s) 52% / 0.86), transparent 64%),
    radial-gradient(ellipse 62% 62% at 22% 76%, hsl(calc(var(--_h) - 22) var(--_s) 42% / 0.92), transparent 62%),
    radial-gradient(circle at 52% 48%, hsl(calc(var(--_h) + 38) var(--_s) 48% / 0.74), transparent 52%),
    linear-gradient(
      160deg,
      hsl(calc(var(--_h) - 10) var(--_s) 26%) 0%,
      hsl(var(--_h) var(--_s) 38%) 48%,
      hsl(calc(var(--_h) + 128) var(--_s) 34%) 100%
    );
}

.backdrop-art::before,
.backdrop-art::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 220ms ease-out;
}

.shell[data-backdrop="photo"] .backdrop-art::before {
  opacity: 1;
  background:
    radial-gradient(circle at 18% 22%, rgba(255, 255, 255, 0.24), transparent 32%),
    radial-gradient(circle at 72% 82%, hsl(calc(var(--_h) + 178) var(--_s) 56% / 0.56), transparent 44%);
}

/* 底景 3：玻璃标签多色色带 */
.shell[data-backdrop="glass"] .backdrop-art {
  background:
    linear-gradient(
      115deg,
      hsl(var(--_h) var(--_s) 38%) 0%,
      hsl(var(--_h) var(--_s) 42%) 28%,
      hsl(calc(var(--_h) + 46) var(--_s) 46%) 28.5%,
      hsl(calc(var(--_h) + 46) var(--_s) 40%) 62%,
      hsl(calc(var(--_h) + 138) var(--_s) 46%) 62.5%,
      hsl(calc(var(--_h) + 138) var(--_s) 38%) 100%
    );
}

.shell[data-backdrop="glass"] .backdrop-art::after {
  opacity: 1;
  background:
    radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.22), transparent 58%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(0, 0, 0, 0.14) 100%);
}

/* 文字层：刻意不设 z-index，避免建立独立合成层阻断 plus-lighter 与底层彩底混合 */
.sample-copy {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.eyebrow {
  font-family: var(--_mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, var(--_alpha-sub));
}

.headline {
  margin: 0;
  font-size: 24px;
  line-height: 1.2;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: rgba(255, 255, 255, var(--_alpha));
}

.body-copy {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  font-weight: 500;
  color: rgba(255, 255, 255, var(--_alpha-sub));
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 2px;
  font-family: var(--_mono);
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, var(--_alpha));
}

.meta-sep {
  opacity: 0.55;
}

/* 右侧加色混合规则 */
.plus-layer .eyebrow,
.plus-layer .headline,
.plus-layer .body-copy,
.plus-layer .meta-row {
  mix-blend-mode: plus-lighter;
}

/* 内层半透明玻璃胶囊：默认不设 z-index 且 isolation: auto，让内部 plus-lighter 穿透到彩底 */
.glass-pill {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: calc(var(--_radius) * 0.56);
  background: rgba(14, 18, 30, 0.44);
  border: 1px solid rgba(255, 255, 255, 0.2);
  isolation: auto;
}

.shell[data-backdrop="glass"] .glass-pill {
  padding: 12px 14px;
  background: rgba(12, 16, 28, 0.48);
  border-color: rgba(255, 255, 255, 0.28);
}

.glass-pill.is-isolated {
  isolation: isolate;
  border-style: dashed;
  border-color: rgba(255, 255, 255, 0.42);
}

.pill-text {
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 255, 255, var(--_alpha));
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.pill-badge {
  font-family: var(--_mono);
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, var(--_alpha-sub));
  white-space: nowrap;
}

.plus-layer .pill-text,
.plus-layer .pill-badge {
  mix-blend-mode: plus-lighter;
}

.pill-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
  flex-shrink: 0;
}

/* 光学数值对照条 */
.readout-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: calc(var(--_radius) * 0.62);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  font-size: 12px;
}

.readout-items {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.readout-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-variant-numeric: tabular-nums;
}

.swatch-chip {
  width: 15px;
  height: 15px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.16);
  flex-shrink: 0;
}

.readout-label {
  color: var(--_muted);
  font-weight: 500;
}

.readout-val {
  font-family: var(--_mono);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_ink);
}

.delta-note {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_accent);
  font-variant-numeric: tabular-nums;
}

/* 调参区：色相、饱和度、透明度 + 色标快选 */
.controls-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  border-radius: calc(var(--_radius) * 0.68);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.swatches-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.swatch-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.swatch-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--_bg);
  border: 1px solid var(--_line);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_muted);
  transition: border-color 140ms ease-out, color 140ms ease-out, transform 110ms ease-out;
}

.swatch-btn:active {
  transform: scale(0.96);
}

.swatch-btn[aria-pressed="true"] {
  color: var(--_ink);
  border-color: var(--_accent);
}

.swatch-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  flex-shrink: 0;
}

.reset-btn {
  min-height: 28px;
  padding: 0 9px;
  border-radius: calc(var(--_radius) * 0.44);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_muted);
  transition: color 140ms ease-out, background-color 140ms ease-out;
}

.sliders-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.slider-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
}

.slider-name {
  font-weight: 600;
  color: var(--_ink);
}

.slider-val {
  font-family: var(--_mono);
  font-size: 11.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.range-input {
  width: 100%;
  margin: 0;
  height: 20px;
  accent-color: var(--_accent);
  cursor: pointer;
}

/* 可复制 CSS 片段 */
.code-panel {
  border-radius: calc(var(--_radius) * 0.68);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  padding: 10px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.code-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--_muted);
}

.copy-btn {
  min-height: 28px;
  padding: 0 11px;
  border-radius: calc(var(--_radius) * 0.44);
  background: var(--_accent);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: opacity 140ms ease-out, transform 110ms ease-out;
}

.copy-btn:active {
  transform: scale(0.96);
}

.code-pre {
  margin: 0;
  padding: 10px 12px;
  border-radius: calc(var(--_radius) * 0.46);
  background: var(--_bg);
  border: 1px solid var(--_line);
  font-family: var(--_mono);
  font-size: 11.5px;
  line-height: 1.58;
  color: var(--_ink);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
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
  .seg-btn:not([aria-selected="true"]):hover {
    color: var(--_ink);
  }
  .iso-toggle:hover {
    border-color: color-mix(in srgb, var(--_accent) 42%, var(--_line));
  }
  .swatch-btn:hover {
    color: var(--_ink);
    border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line));
  }
  .reset-btn:hover {
    color: var(--_ink);
    background: var(--_bg);
  }
  .copy-btn:hover {
    opacity: 0.9;
  }
}

@container (max-width: 560px) {
  .compare-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .sliders-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .canvas-card {
    min-height: 204px;
    padding: 16px 14px;
  }
  .headline {
    font-size: 21px;
  }
}

@media (max-width: 520px) {
  .shell {
    padding: 12px;
  }
  .compare-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .sliders-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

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
  const backdropBtns = Object.entries(BACKDROPS)
    .map(
      ([key, info]) =>
        `<button type="button" class="seg-btn" role="tab" data-backdrop="${key}" aria-selected="${key === DEFAULTS.backdrop ? "true" : "false"}" tabindex="${key === DEFAULTS.backdrop ? "0" : "-1"}">${info.label}</button>`
    )
    .join("");

  const swatchBtns = HUE_SWATCHES.map(
    (sw) =>
      `<button type="button" class="swatch-btn" data-hue="${sw.hue}" data-sat="${sw.sat}" aria-pressed="false"><span class="swatch-dot" style="background:${sw.dot}" aria-hidden="true"></span>${sw.label}</button>`
  ).join("");

  return `
<style>${STYLES}</style>
<div class="shell" data-backdrop="${DEFAULTS.backdrop}">
  <div class="topbar">
    <div class="seg" role="tablist" aria-label="彩色底景类型">
      ${backdropBtns}
    </div>
    <button type="button" class="iso-toggle" role="switch" aria-checked="false" data-role="iso-toggle">
      <span>隔离玻璃层</span>
      <span class="iso-code">isolation: auto</span>
      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
    </button>
  </div>

  <div class="compare-grid">
    <section class="compare-col" aria-label="普通半透明文字对照">
      <div class="col-head">
        <span class="col-title"><span class="col-dot" aria-hidden="true"></span>普通半透明</span>
        <span class="col-tag" data-role="normal-tag">rgba(255,255,255,0.58)</span>
      </div>
      <div class="canvas-card normal-layer">
        <div class="backdrop-art" aria-hidden="true"></div>
        <div class="sample-copy">
          <div class="eyebrow">SOURCE-OVER · NORMAL</div>
          <h3 class="headline">彩底清透文字</h3>
          <p class="body-copy">普通半透明会把底色乘以 (1 − α) 再叠白，彩度被压暗稀释，文字边缘发灰显闷。</p>
          <div class="meta-row">
            <span data-role="normal-chroma">色度 28%</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span data-role="normal-luma">明度 72%</span>
          </div>
        </div>
        <div class="glass-pill">
          <span class="pill-text"><span class="pill-dot" aria-hidden="true"></span>玻璃标签次级文案</span>
          <span class="pill-badge" data-role="normal-pill-badge">rgba 58%</span>
        </div>
      </div>
    </section>

    <section class="compare-col" aria-label="加色混合文字对照">
      <div class="col-head">
        <span class="col-title"><span class="col-dot accent" aria-hidden="true"></span>加色混合</span>
        <span class="col-tag accent">plus-lighter</span>
      </div>
      <div class="canvas-card plus-layer">
        <div class="backdrop-art" aria-hidden="true"></div>
        <div class="sample-copy">
          <div class="eyebrow">ADDITIVE · PLUS-LIGHTER</div>
          <h3 class="headline">彩底清透文字</h3>
          <p class="body-copy">加色公式 min(1, 底色 + α) 直接抬升通道明度，保住底层色相，字形像从彩面透光而出。</p>
          <div class="meta-row">
            <span data-role="plus-chroma">色度 46%</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span data-role="plus-luma">明度 86%</span>
          </div>
        </div>
        <div class="glass-pill" data-role="plus-pill">
          <span class="pill-text"><span class="pill-dot" aria-hidden="true"></span>玻璃标签次级文案</span>
          <span class="pill-badge" data-role="plus-pill-badge">穿透彩底</span>
        </div>
      </div>
    </section>
  </div>

  <div class="readout-bar" aria-label="实时像素混合读数">
    <div class="readout-items">
      <span class="readout-item">
        <span class="swatch-chip" data-role="sw-base" aria-hidden="true"></span>
        <span class="readout-label">中调底色</span>
        <span class="readout-val" data-role="val-base">#143fb8</span>
      </span>
      <span class="readout-item">
        <span class="swatch-chip" data-role="sw-normal" aria-hidden="true"></span>
        <span class="readout-label">普通</span>
        <span class="readout-val" data-role="val-normal">#9db0e2</span>
      </span>
      <span class="readout-item">
        <span class="swatch-chip" data-role="sw-plus" aria-hidden="true"></span>
        <span class="readout-label">plus-lighter</span>
        <span class="readout-val" data-role="val-plus">#a9d4ff</span>
      </span>
    </div>
    <span class="delta-note" data-role="delta-note">色度多保留 +18%</span>
  </div>

  <div class="controls-panel">
    <div class="swatches-row">
      <div class="swatch-list" role="group" aria-label="预设彩底色标">
        ${swatchBtns}
      </div>
      <button type="button" class="reset-btn" data-role="reset-btn">恢复默认</button>
    </div>
    <div class="sliders-grid">
      <label class="slider-field">
        <span class="slider-head">
          <span class="slider-name">底景色相</span>
          <span class="slider-val" data-role="hue-val">225°</span>
        </span>
        <input class="range-input" type="range" min="0" max="360" step="1" value="${DEFAULTS.hue}" data-role="hue-range" aria-label="底景色相角度">
      </label>
      <label class="slider-field">
        <span class="slider-head">
          <span class="slider-name">底景饱和度</span>
          <span class="slider-val" data-role="sat-val">86%</span>
        </span>
        <input class="range-input" type="range" min="20" max="100" step="1" value="${DEFAULTS.saturation}" data-role="sat-range" aria-label="底景饱和度百分比">
      </label>
      <label class="slider-field">
        <span class="slider-head">
          <span class="slider-name">文字透明度</span>
          <span class="slider-val" data-role="alpha-val">58%</span>
        </span>
        <input class="range-input" type="range" min="20" max="95" step="1" value="${Math.round(DEFAULTS.alpha * 100)}" data-role="alpha-range" aria-label="文字透明度百分比">
      </label>
    </div>
  </div>

  <div class="code-panel">
    <div class="code-head">
      <span class="code-title">可直接复用的 CSS 片段</span>
      <button type="button" class="copy-btn" data-role="copy-btn">复制 CSS</button>
    </div>
    <pre class="code-pre"><code data-role="css-code"></code></pre>
  </div>

  <div class="sr-only" role="status" aria-live="polite" data-role="live"></div>
</div>
`;
}

class DpPlusLighterText extends HTMLElement {
  static get observedAttributes() {
    return ["backdrop", "hue", "saturation", "alpha", "isolate", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._backdrop = DEFAULTS.backdrop;
    this._hue = DEFAULTS.hue;
    this._saturation = DEFAULTS.saturation;
    this._alpha = DEFAULTS.alpha;
    this._isolate = DEFAULTS.isolate;
    this._rendered = false;
    this._ac = null;
    this._copyTimer = 0;
  }

  connectedCallback() {
    if (!this._rendered) {
      this.shadowRoot.innerHTML = buildTemplate();
      this._cacheRefs();
      this._rendered = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._updateView();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "backdrop") {
      if (typeof newVal === "string" && Object.hasOwn(BACKDROPS, newVal)) {
        this._backdrop = newVal;
      }
    } else if (name === "hue") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._hue = Math.round(clamp(n, 0, 360));
    } else if (name === "saturation") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._saturation = Math.round(clamp(n, 20, 100));
    } else if (name === "alpha") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._alpha = clamp(n > 1 ? n / 100 : n, 0.2, 0.95);
      }
    } else if (name === "isolate") {
      this._isolate = newVal !== null && newVal !== "false";
    }
    if (this._rendered) {
      this._updateView();
    }
  }

  _cacheRefs() {
    const r = this.shadowRoot;
    this._el = {
      shell: r.querySelector(".shell"),
      tablist: r.querySelector('[role="tablist"]'),
      tabBtns: [...r.querySelectorAll(".seg-btn")],
      isoBtn: r.querySelector('[data-role="iso-toggle"]'),
      isoCode: r.querySelector(".iso-code"),
      normalTag: r.querySelector('[data-role="normal-tag"]'),
      normalChroma: r.querySelector('[data-role="normal-chroma"]'),
      normalLuma: r.querySelector('[data-role="normal-luma"]'),
      normalPillBadge: r.querySelector('[data-role="normal-pill-badge"]'),
      plusChroma: r.querySelector('[data-role="plus-chroma"]'),
      plusLuma: r.querySelector('[data-role="plus-luma"]'),
      plusPill: r.querySelector('[data-role="plus-pill"]'),
      plusPillBadge: r.querySelector('[data-role="plus-pill-badge"]'),
      swBase: r.querySelector('[data-role="sw-base"]'),
      swNormal: r.querySelector('[data-role="sw-normal"]'),
      swPlus: r.querySelector('[data-role="sw-plus"]'),
      valBase: r.querySelector('[data-role="val-base"]'),
      valNormal: r.querySelector('[data-role="val-normal"]'),
      valPlus: r.querySelector('[data-role="val-plus"]'),
      deltaNote: r.querySelector('[data-role="delta-note"]'),
      swatchBtns: [...r.querySelectorAll(".swatch-btn")],
      resetBtn: r.querySelector('[data-role="reset-btn"]'),
      hueRange: r.querySelector('[data-role="hue-range"]'),
      hueVal: r.querySelector('[data-role="hue-val"]'),
      satRange: r.querySelector('[data-role="sat-range"]'),
      satVal: r.querySelector('[data-role="sat-val"]'),
      alphaRange: r.querySelector('[data-role="alpha-range"]'),
      alphaVal: r.querySelector('[data-role="alpha-val"]'),
      copyBtn: r.querySelector('[data-role="copy-btn"]'),
      cssCode: r.querySelector('[data-role="css-code"]'),
      live: r.querySelector('[data-role="live"]'),
    };
  }

  _syncFromAttributes() {
    const bd = this.getAttribute("backdrop");
    if (bd && Object.hasOwn(BACKDROPS, bd)) this._backdrop = bd;
    const h = this.getAttribute("hue");
    if (h !== null && Number.isFinite(Number(h))) this._hue = Math.round(clamp(Number(h), 0, 360));
    const s = this.getAttribute("saturation");
    if (s !== null && Number.isFinite(Number(s))) this._saturation = Math.round(clamp(Number(s), 20, 100));
    const a = this.getAttribute("alpha");
    if (a !== null && Number.isFinite(Number(a))) {
      const num = Number(a);
      this._alpha = clamp(num > 1 ? num / 100 : num, 0.2, 0.95);
    }
    const iso = this.getAttribute("isolate");
    this._isolate = iso !== null && iso !== "false";
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._el.tabBtns.forEach((btn, idx) => {
      btn.addEventListener(
        "click",
        () => {
          const key = btn.dataset.backdrop;
          if (key && Object.hasOwn(BACKDROPS, key)) {
            this.setBackdrop(key);
          }
        },
        { signal }
      );
      btn.addEventListener(
        "keydown",
        (ev) => {
          const len = this._el.tabBtns.length;
          let next = -1;
          if (ev.key === "ArrowRight") next = (idx + 1) % len;
          else if (ev.key === "ArrowLeft") next = (idx - 1 + len) % len;
          else if (ev.key === "Home") next = 0;
          else if (ev.key === "End") next = len - 1;
          if (next >= 0) {
            ev.preventDefault();
            const target = this._el.tabBtns[next];
            const key = target.dataset.backdrop;
            if (key && Object.hasOwn(BACKDROPS, key)) {
              this.setBackdrop(key);
              target.focus();
            }
          }
        },
        { signal }
      );
    });

    this._el.isoBtn.addEventListener(
      "click",
      () => {
        this.setIsolate(!this._isolate);
        this._announce(
          this._isolate
            ? "已开启内层玻璃隔离 isolation: isolate，文字无法穿透底层彩光"
            : "已关闭内层玻璃隔离 isolation: auto，文字恢复穿透底层彩光"
        );
      },
      { signal }
    );

    this._el.swatchBtns.forEach((btn) => {
      btn.addEventListener(
        "click",
        () => {
          const hue = Number(btn.dataset.hue);
          const sat = Number(btn.dataset.sat);
          if (Number.isFinite(hue)) this._hue = Math.round(clamp(hue, 0, 360));
          if (Number.isFinite(sat)) this._saturation = Math.round(clamp(sat, 20, 100));
          this._updateView();
          this._emitChange();
        },
        { signal }
      );
    });

    this._el.resetBtn.addEventListener("click", () => this.reset(), { signal });

    this._el.hueRange.addEventListener(
      "input",
      () => {
        this._hue = Math.round(clamp(Number(this._el.hueRange.value), 0, 360));
        this._updateView();
        this._emitChange();
      },
      { signal }
    );

    this._el.satRange.addEventListener(
      "input",
      () => {
        this._saturation = Math.round(clamp(Number(this._el.satRange.value), 20, 100));
        this._updateView();
        this._emitChange();
      },
      { signal }
    );

    this._el.alphaRange.addEventListener(
      "input",
      () => {
        const pct = clamp(Number(this._el.alphaRange.value), 20, 95);
        this._alpha = Number((pct / 100).toFixed(2));
        this._updateView();
        this._emitChange();
      },
      { signal }
    );

    this._el.copyBtn.addEventListener("click", () => this._copyCss(), { signal });
  }

  _announce(msg) {
    if (this._el?.live) {
      this._el.live.textContent = "";
      this._el.live.textContent = msg;
    }
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: {
          backdrop: this._backdrop,
          hue: this._hue,
          saturation: this._saturation,
          alpha: this._alpha,
          isolate: this._isolate,
        },
      })
    );
  }

  setBackdrop(name) {
    if (typeof name !== "string" || !Object.hasOwn(BACKDROPS, name)) return;
    if (this._backdrop === name) return;
    this._backdrop = name;
    this._updateView();
    this._emitChange();
  }

  setHue(deg) {
    const n = Number(deg);
    if (!Number.isFinite(n)) return;
    this._hue = Math.round(clamp(n, 0, 360));
    this._updateView();
    this._emitChange();
  }

  setSaturation(pct) {
    const n = Number(pct);
    if (!Number.isFinite(n)) return;
    this._saturation = Math.round(clamp(n, 20, 100));
    this._updateView();
    this._emitChange();
  }

  setAlpha(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    this._alpha = Number(clamp(n > 1 ? n / 100 : n, 0.2, 0.95).toFixed(2));
    this._updateView();
    this._emitChange();
  }

  setIsolate(flag) {
    this._isolate = Boolean(flag);
    this._updateView();
    this._emitChange();
  }

  reset() {
    this._backdrop = DEFAULTS.backdrop;
    this._hue = DEFAULTS.hue;
    this._saturation = DEFAULTS.saturation;
    this._alpha = DEFAULTS.alpha;
    this._isolate = DEFAULTS.isolate;
    this._updateView();
    this._emitChange();
    this._announce("已恢复默认彩底与混合参数");
  }

  getCssSnippet() {
    const a = this._alpha.toFixed(2);
    const isoComment = this._isolate
      ? "/* 隔离后仅混胶囊自身底色，阻断彩底 */"
      : "/* 保持 auto 穿透胶囊叠加底层彩光 */";
    const isoVal = this._isolate ? "isolate" : "auto";
    return [
      `.color-surface { isolation: isolate; } /* 外层封边，防向浅色页底外溢 */`,
      `.luminous-text {`,
      `  color: rgba(255, 255, 255, ${a});`,
      `  mix-blend-mode: plus-lighter;`,
      `}`,
      `.glass-pill {`,
      `  background: rgba(14, 18, 30, 0.44);`,
      `  isolation: ${isoVal}; ${isoComment}`,
      `}`,
    ].join("\n");
  }

  async _copyCss() {
    const css = this.getCssSnippet();
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(css);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = css;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {
        ok = false;
      }
    }
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    if (this._el?.copyBtn) {
      this._el.copyBtn.textContent = ok ? "已复制 CSS" : "复制失败";
      this._copyTimer = setTimeout(() => {
        this._copyTimer = 0;
        if (this._el?.copyBtn) this._el.copyBtn.textContent = "复制 CSS";
      }, 1600);
    }
    this._announce(ok ? "CSS 片段已复制到剪贴板" : "无法访问剪贴板，请手动选中复制");
    this.dispatchEvent(
      new CustomEvent("dp-copy", {
        bubbles: true,
        composed: true,
        detail: { css, ok },
      })
    );
  }

  _updateView() {
    if (!this._rendered || !this._el) return;
    const e = this._el;
    const alpha = this._alpha;
    const alphaSub = Number(clamp(alpha * 0.84, 0.16, 0.92).toFixed(2));
    const alphaPct = Math.round(alpha * 100);

    this.style.setProperty("--_h", String(this._hue));
    this.style.setProperty("--_s", `${this._saturation}%`);
    this.style.setProperty("--_alpha", alpha.toFixed(2));
    this.style.setProperty("--_alpha-sub", alphaSub.toFixed(2));

    e.shell.dataset.backdrop = this._backdrop;

    e.tabBtns.forEach((btn) => {
      const active = btn.dataset.backdrop === this._backdrop;
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
    });

    e.isoBtn.setAttribute("aria-checked", this._isolate ? "true" : "false");
    e.isoCode.textContent = this._isolate ? "isolation: isolate" : "isolation: auto";
    e.plusPill.classList.toggle("is-isolated", this._isolate);
    e.plusPillBadge.textContent = this._isolate ? "已隔离 · 截断成灰" : "穿透彩底";
    e.normalPillBadge.textContent = `rgba ${alphaPct}%`;
    e.normalTag.textContent = `rgba(255,255,255,${alpha.toFixed(2)})`;

    e.hueRange.value = String(this._hue);
    e.hueVal.textContent = `${this._hue}°`;
    e.satRange.value = String(this._saturation);
    e.satVal.textContent = `${this._saturation}%`;
    e.alphaRange.value = String(alphaPct);
    e.alphaVal.textContent = `${alphaPct}%`;

    e.swatchBtns.forEach((btn) => {
      const match =
        Number(btn.dataset.hue) === this._hue && Number(btn.dataset.sat) === this._saturation;
      btn.setAttribute("aria-pressed", match ? "true" : "false");
    });

    // 计算中调参考色在普通 source-over 与 plus-lighter 下的精确 RGB / 色度 / 明度
    const [br, bg, bb] = hslToRgb(this._hue, this._saturation, 42);
    const nr = alpha + (1 - alpha) * br;
    const ng = alpha + (1 - alpha) * bg;
    const nb = alpha + (1 - alpha) * bb;
    const pr = Math.min(1, br + alpha);
    const pg = Math.min(1, bg + alpha);
    const pb = Math.min(1, bb + alpha);

    const baseHex = rgbToHex(br, bg, bb);
    const normHex = rgbToHex(nr, ng, nb);
    const plusHex = rgbToHex(pr, pg, pb);
    const normChroma = rgbChromaPct(nr, ng, nb);
    const plusChroma = rgbChromaPct(pr, pg, pb);
    const normLuma = rgbLumaPct(nr, ng, nb);
    const plusLuma = rgbLumaPct(pr, pg, pb);

    e.swBase.style.background = baseHex;
    e.swNormal.style.background = normHex;
    e.swPlus.style.background = plusHex;
    e.valBase.textContent = baseHex;
    e.valNormal.textContent = normHex;
    e.valPlus.textContent = plusHex;

    e.normalChroma.textContent = `色度 ${normChroma}%`;
    e.normalLuma.textContent = `明度 ${normLuma}%`;
    e.plusChroma.textContent = `色度 ${plusChroma}%`;
    e.plusLuma.textContent = `明度 ${plusLuma}%`;

    const chromaGain = plusChroma - normChroma;
    const lumaGain = plusLuma - normLuma;
    if (chromaGain > 0) {
      e.deltaNote.textContent = `色度多保留 +${chromaGain}% · 明度 +${lumaGain}%`;
    } else {
      e.deltaNote.textContent = `明度多提亮 +${Math.max(0, lumaGain)}%（高通道趋近纯白）`;
    }

    e.cssCode.textContent = this.getCssSnippet();
  }
}

if (!customElements.get("dp-plus-lighter-text")) {
  customElements.define("dp-plus-lighter-text", DpPlusLighterText);
}

export default DpPlusLighterText;
