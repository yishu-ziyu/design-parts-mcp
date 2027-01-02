// dp-emptiness-vessel-card.js — 空之容器留白推演卡（零依赖原生 Web Component）
// 灵感源自原研哉的「空（Emptiness）」设计哲学：
// 「留白不是省掉，是给人留位置；简是减少元素，空是造一个能装想象的容器。」
// 在同一主题海报上连续推演「填满（0）→ 极简（50）→ 空之容器（100）」，并附实时留白占比、视线热区模拟层与字距呼吸调节。

const MODES = Object.freeze({
  filled: { value: 0, tracking: 0.02, label: "填满" },
  minimal: { value: 50, tracking: 0.05, label: "极简" },
  vessel: { value: 100, tracking: 0.26, label: "空之容器" },
});

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

function modeFromValue(v) {
  if (v <= 24) return "filled";
  if (v < 76) return "minimal";
  return "vessel";
}

function defaultTrackingForValue(v) {
  if (v <= 50) return lerp(0.02, 0.05, v / 50);
  return lerp(0.05, 0.26, (v - 50) / 50);
}

function computeWhitespaceRatio(v, tracking) {
  // 0 → 24%，50 → 62%，100 → 78%；手动调节字距呼吸时微调 ±3%
  const base = v <= 50
    ? lerp(24, 62, smoothstep(0, 50, v))
    : lerp(62, 78, smoothstep(50, 100, v));
  const defTrack = defaultTrackingForValue(v);
  const trackDelta = ((tracking - defTrack) / 0.26) * 3;
  return Math.round(clamp(base + trackDelta, 20, 82));
}

const STYLE_CSS = `
:host {
  --_surface: #ffffff;
  --_surface-subtle: #f4f3ef;
  --_ink: #17181a;
  --_muted: #6e6d68;
  --_accent: #2558e8;
  --_line: rgba(23, 24, 26, 0.12);
  --_poster-sky-top: rgba(23, 24, 26, 0.015);
  --_poster-ground: rgba(23, 24, 26, 0.035);
  --_shadow:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 10px 28px -12px rgba(23, 24, 26, 0.10);
  display: block;
  width: 100%;
  max-width: 680px;
  color: var(--dp-ink, var(--_ink));
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}

:host([theme="dark"]) {
  --_surface: #1b1c20;
  --_surface-subtle: #22242a;
  --_ink: #f1f0ec;
  --_muted: #9a9992;
  --_accent: #5b8cff;
  --_line: rgba(255, 255, 255, 0.12);
  --_poster-sky-top: rgba(255, 255, 255, 0.02);
  --_poster-ground: rgba(0, 0, 0, 0.22);
  --_shadow:
    0 1px 2px rgba(0, 0, 0, 0.36),
    0 16px 36px -14px rgba(0, 0, 0, 0.56);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.card {
  width: 100%;
  background: var(--dp-surface, var(--_surface));
  border: 1px solid var(--dp-line, var(--_line));
  border-radius: var(--dp-radius, 18px);
  box-shadow: var(--_shadow);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* 顶栏：三态哲学分段 + 视线热区开关 */
.hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.seg {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(3, minmax(0, auto));
  padding: 3px;
  border-radius: 11px;
  background: var(--dp-surface-subtle, var(--_surface-subtle));
  border: 1px solid var(--dp-line, var(--_line));
  gap: 2px;
}

.seg-btn {
  position: relative;
  z-index: 1;
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dp-muted, var(--_muted));
  font: 500 12.5px/1 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  padding: 7px 11px;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: color 180ms ease-out, background-color 180ms ease-out, transform 140ms ease-out;
}

.seg-btn[aria-selected="true"] {
  color: var(--dp-ink, var(--_ink));
  background: var(--dp-surface, var(--_surface));
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 0 0 0.5px var(--dp-line, var(--_line));
}

.seg-btn:active {
  transform: scale(0.97);
}

.seg-idx {
  font-size: 10.5px;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}

.seg-btn[aria-selected="true"] .seg-idx {
  color: var(--dp-accent, var(--_accent));
  opacity: 1;
}

.overlay-btn {
  appearance: none;
  border: 1px solid var(--dp-line, var(--_line));
  background: var(--dp-surface-subtle, var(--_surface-subtle));
  color: var(--dp-ink, var(--_ink));
  font: 500 12px/1 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  padding: 7px 11px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  transition: border-color 180ms ease-out, background-color 180ms ease-out, color 180ms ease-out, transform 140ms ease-out;
}

.overlay-btn:active {
  transform: scale(0.97);
}

.overlay-btn[aria-checked="true"] {
  border-color: var(--dp-accent, var(--_accent));
  color: var(--dp-accent, var(--_accent));
}

.dot-ind {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--dp-muted, var(--_muted));
  opacity: 0.55;
  transition: background-color 180ms ease-out, opacity 180ms ease-out, transform 180ms ease-out;
}

.overlay-btn[aria-checked="true"] .dot-ind {
  background: var(--dp-accent, var(--_accent));
  opacity: 1;
  transform: scale(1.15);
}

/* 核心海报画布舞台 */
.poster-stage {
  position: relative;
  width: 100%;
  height: 368px;
  border-radius: calc(var(--dp-radius, 18px) - 4px);
  border: 1px solid var(--dp-line, var(--_line));
  background: var(--dp-surface-subtle, var(--_surface-subtle));
  overflow: hidden;
  user-select: none;
  isolation: isolate;
}

/* 空气纵深渐变层（仅在空之容器态渐渐显现） */
.vessel-atmosphere {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: var(--w-vessel, 1);
  background:
    linear-gradient(
      180deg,
      var(--dp-surface, var(--_surface)) 0%,
      var(--dp-surface-subtle, var(--_surface-subtle)) 66%,
      var(--_poster-ground) 66.2%,
      var(--dp-surface-subtle, var(--_surface-subtle)) 100%
    );
}

/* 填满态底纹噪音网格 */
.clutter-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: calc(var(--w-fill, 0) * 0.55);
  background-image:
    linear-gradient(to right, var(--dp-line, var(--_line)) 1px, transparent 1px),
    linear-gradient(to bottom, var(--dp-line, var(--_line)) 1px, transparent 1px);
  background-size: 24px 24px;
}

/* 填满态装饰外框与四角折线 */
.clutter-frame {
  position: absolute;
  inset: 10px;
  border: 1px dashed var(--dp-line, var(--_line));
  border-radius: 8px;
  pointer-events: none;
  opacity: var(--w-fill, 0);
  transform: scale(calc(0.95 + 0.05 * var(--w-fill, 0)));
}

.clutter-frame::before,
.clutter-frame::after {
  content: "";
  position: absolute;
  width: 14px;
  height: 14px;
  border-color: var(--dp-accent, var(--_accent));
  border-style: solid;
  opacity: 0.7;
}

.clutter-frame::before {
  top: -1px;
  left: -1px;
  border-width: 2px 0 0 2px;
}

.clutter-frame::after {
  right: -1px;
  bottom: -1px;
  border-width: 0 2px 2px 0;
}

/* 填满态顶部促销条 + 徽章堆叠 */
.clutter-top {
  position: absolute;
  top: 18px;
  left: 18px;
  right: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  opacity: var(--w-fill, 0);
  transform: translateY(calc((1 - var(--w-fill, 0)) * -10px)) scale(calc(0.95 + 0.05 * var(--w-fill, 0)));
  pointer-events: none;
}

.promo-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 7px;
  background: var(--dp-accent, var(--_accent));
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.promo-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.22);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.badge-cluster {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.noise-badge {
  padding: 3px 7px;
  border-radius: 5px;
  border: 1px solid var(--dp-line, var(--_line));
  background: var(--dp-surface, var(--_surface));
  color: var(--dp-ink, var(--_ink));
  font-size: 10.5px;
  font-weight: 500;
  white-space: nowrap;
}

.noise-badge.accent-pill {
  border-color: var(--dp-accent, var(--_accent));
  color: var(--dp-accent, var(--_accent));
}

/* 填满态底部密集规格卡片与抢眼 CTA */
.clutter-bottom {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  opacity: var(--w-fill, 0);
  transform: translateY(calc((1 - var(--w-fill, 0)) * 12px)) scale(calc(0.95 + 0.05 * var(--w-fill, 0)));
  pointer-events: none;
}

.spec-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.spec-box {
  padding: 7px 8px;
  border-radius: 7px;
  border: 1px solid var(--dp-line, var(--_line));
  background: var(--dp-surface, var(--_surface));
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.spec-k {
  font-size: 10px;
  color: var(--dp-muted, var(--_muted));
}

.spec-v {
  font-size: 12px;
  font-weight: 600;
  color: var(--dp-ink, var(--_ink));
  font-variant-numeric: tabular-nums;
}

.clutter-actions {
  display: flex;
  gap: 7px;
}

.clutter-cta {
  flex: 1;
  padding: 8px 10px;
  border-radius: 7px;
  background: var(--dp-ink, var(--_ink));
  color: var(--dp-surface, var(--_surface));
  font-size: 11.5px;
  font-weight: 600;
  text-align: center;
}

.clutter-subcta {
  padding: 8px 10px;
  border-radius: 7px;
  border: 1px solid var(--dp-line, var(--_line));
  background: var(--dp-surface, var(--_surface));
  color: var(--dp-ink, var(--_ink));
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
}

/* 极简态：机械居中的冷淡短线与空洞边框按钮 */
.minimal-decor {
  position: absolute;
  left: 50%;
  top: 63%;
  transform: translate(-50%, 0) scale(calc(0.95 + 0.05 * var(--w-min, 0)));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  opacity: var(--w-min, 0);
  pointer-events: none;
}

.minimal-rule {
  width: 28px;
  height: 1px;
  background: var(--dp-line, var(--_line));
}

.minimal-ghost-btn {
  padding: 6px 16px;
  border: 1px solid var(--dp-line, var(--_line));
  border-radius: 4px;
  font-size: 11.5px;
  color: var(--dp-muted, var(--_muted));
  letter-spacing: 0.06em;
}

/* 空之容器：左上极克制编号、66% 地平线与单枚微锚点 */
.vessel-kicker {
  position: absolute;
  top: 22px;
  left: 26px;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: calc(0.16em + var(--track-em, 0.26em) * 0.35);
  color: var(--dp-muted, var(--_muted));
  opacity: calc(var(--w-vessel, 1) * 0.72);
  transform: translateY(calc((1 - var(--w-vessel, 1)) * -6px));
  pointer-events: none;
  font-variant-numeric: tabular-nums;
}

.vessel-horizon {
  position: absolute;
  left: 26px;
  right: 26px;
  top: 66%;
  height: 1px;
  background: var(--dp-line, var(--_line));
  transform-origin: 64% 50%;
  transform: scaleX(calc(0.14 + 0.86 * var(--w-vessel, 1)));
  opacity: var(--w-vessel, 1);
  pointer-events: none;
}

.vessel-anchor {
  position: absolute;
  left: 64%;
  top: 66%;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent));
  transform: translate(-50%, -50%) scale(calc(0.92 + 0.08 * var(--w-vessel, 1)));
  opacity: var(--w-vessel, 1);
  pointer-events: none;
}

.vessel-anchor::before {
  content: "";
  position: absolute;
  inset: -9px;
  border-radius: 999px;
  border: 1px solid var(--dp-accent, var(--_accent));
  opacity: 0.26;
}

.vessel-anchor::after {
  content: "";
  position: absolute;
  inset: -24px;
  border-radius: 999px;
  border: 1px solid var(--dp-line, var(--_line));
  opacity: 0.55;
}

/* 同一主题文字载体（随滑块在三态间连续位移、缩放与呼吸） */
.poster-copy {
  position: absolute;
  left: var(--copy-left, 26px);
  top: var(--copy-top, 73%);
  width: var(--copy-width, calc(100% - 52px));
  transform: translate(var(--copy-tx, 0%), var(--copy-ty, 0%));
  text-align: var(--copy-align, left);
  pointer-events: none;
}

.poster-title {
  margin: 0;
  color: var(--dp-ink, var(--_ink));
  font-size: var(--title-size, 20px);
  font-weight: var(--title-weight, 500);
  line-height: 1.25;
  letter-spacing: var(--track-em, 0.26em);
}

.poster-sub {
  margin: 7px 0 0;
  color: var(--dp-muted, var(--_muted));
  font-size: var(--sub-size, 12px);
  line-height: 1.5;
  letter-spacing: calc(var(--track-em, 0.26em) * 0.28);
}

.poster-meta {
  position: absolute;
  right: 26px;
  bottom: 24px;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: var(--dp-muted, var(--_muted));
  opacity: calc(var(--w-vessel, 1) * 0.85);
  transform: translateY(calc((1 - var(--w-vessel, 1)) * 6px));
  pointer-events: none;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

/* 实时留白与视线落点热区模拟层 */
.heatmap-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: 0;
  transition: opacity 220ms ease-out;
  z-index: 4;
}

.poster-stage[data-overlay="on"] .heatmap-layer {
  opacity: 1;
}

.space-callout {
  position: absolute;
  left: 26px;
  top: 22px;
  z-index: 5;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--dp-accent, var(--_accent));
  background: var(--dp-surface, var(--_surface));
  color: var(--dp-accent, var(--_accent));
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  opacity: 0;
  transform: translateY(-4px);
  transition: opacity 200ms ease-out, transform 200ms ease-out;
  pointer-events: none;
}

.poster-stage[data-overlay="on"] .space-callout {
  opacity: 1;
  transform: translateY(0);
}

/* 下方控制与实时诊断台 */
.deck {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.metric {
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--dp-surface-subtle, var(--_surface-subtle));
  border: 1px solid var(--dp-line, var(--_line));
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.metric-k {
  font-size: 11px;
  color: var(--dp-muted, var(--_muted));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.metric-v {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--dp-ink, var(--_ink));
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ratio-bar {
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--dp-line, var(--_line));
  overflow: hidden;
}

.ratio-fill {
  height: 100%;
  width: 78%;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent));
  transition: width 120ms ease-out;
}

/* 滑块控制区 */
.sliders {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.ctrl {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--dp-line, var(--_line));
  background: var(--dp-surface, var(--_surface));
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.ctrl-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.ctrl-label {
  color: var(--dp-ink, var(--_ink));
  font-weight: 500;
}

.ctrl-val {
  color: var(--dp-accent, var(--_accent));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

input[type="range"] {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 20px;
  margin: 0;
  background: transparent;
  cursor: pointer;
}

input[type="range"]::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--dp-accent, var(--_accent)) 0%,
    var(--dp-accent, var(--_accent)) var(--pct, 100%),
    var(--dp-line, var(--_line)) var(--pct, 100%),
    var(--dp-line, var(--_line)) 100%
  );
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 15px;
  height: 15px;
  margin-top: -5.5px;
  border-radius: 999px;
  background: var(--dp-surface, var(--_surface));
  border: 2px solid var(--dp-accent, var(--_accent));
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  transition: transform 140ms ease-out;
}

input[type="range"]::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--dp-line, var(--_line));
}

input[type="range"]::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent));
}

input[type="range"]::-moz-range-thumb {
  width: 15px;
  height: 15px;
  border-radius: 999px;
  background: var(--dp-surface, var(--_surface));
  border: 2px solid var(--dp-accent, var(--_accent));
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  transition: transform 140ms ease-out;
}

.ticks {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}

.tick-btn {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--dp-muted, var(--_muted));
  font: 400 11px/1.2 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  cursor: pointer;
  transition: color 160ms ease-out;
}

.tick-btn[data-active="true"] {
  color: var(--dp-ink, var(--_ink));
  font-weight: 600;
}

.note {
  margin: 0;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--dp-surface-subtle, var(--_surface-subtle));
  color: var(--dp-muted, var(--_muted));
  font-size: 12px;
  line-height: 1.55;
}

.note strong {
  color: var(--dp-ink, var(--_ink));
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

button:focus-visible,
input[type="range"]:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent));
  outline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--dp-ink, var(--_ink));
  }
  .overlay-btn:hover {
    border-color: var(--dp-accent, var(--_accent));
  }
  .tick-btn:hover {
    color: var(--dp-ink, var(--_ink));
  }
  input[type="range"]:hover::-webkit-slider-thumb {
    transform: scale(1.12);
  }
  input[type="range"]:hover::-moz-range-thumb {
    transform: scale(1.12);
  }
}

@media (max-width: 560px) {
  .card {
    padding: 12px;
    gap: 11px;
  }
  .seg-btn {
    padding: 6px 8px;
    font-size: 11.5px;
  }
  .poster-stage {
    height: 332px;
  }
  .poster-meta {
    right: 16px;
    bottom: 14px;
    font-size: 10px;
  }
  .vessel-kicker {
    left: 16px;
    top: 16px;
  }
  .vessel-horizon {
    left: 16px;
    right: 16px;
  }
  .clutter-top {
    top: 12px;
    left: 12px;
    right: 12px;
    gap: 6px;
  }
  .clutter-bottom {
    left: 12px;
    right: 12px;
    bottom: 12px;
    gap: 6px;
  }
  .promo-bar {
    font-size: 10px;
    padding: 5px 8px;
  }
  .noise-badge {
    font-size: 10px;
    padding: 2px 6px;
  }
  .spec-box {
    padding: 5px 6px;
  }
  .spec-v {
    font-size: 11px;
  }
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .metric:last-child {
    grid-column: span 2;
  }
  .sliders {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .seg-btn,
  .overlay-btn,
  .dot-ind,
  .heatmap-layer,
  .space-callout,
  .ratio-fill,
  .tick-btn,
  input[type="range"]::-webkit-slider-thumb,
  input[type="range"]::-moz-range-thumb {
    transition: none !important;
  }
}

:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .overlay-btn,
:host([reduced-motion]) .dot-ind,
:host([reduced-motion]) .heatmap-layer,
:host([reduced-motion]) .space-callout,
:host([reduced-motion]) .ratio-fill,
:host([reduced-motion]) .tick-btn,
:host([reduced-motion]) input[type="range"]::-webkit-slider-thumb,
:host([reduced-motion]) input[type="range"]::-moz-range-thumb {
  transition: none !important;
}
`;

const TEMPLATE_HTML = `
<div class="card" part="card">
  <div class="hd">
    <div class="seg" role="tablist" aria-label="版面哲学预设">
      <button type="button" class="seg-btn" role="tab" data-mode="filled" aria-selected="false">
        <span class="seg-idx">①</span><span>填满</span>
      </button>
      <button type="button" class="seg-btn" role="tab" data-mode="minimal" aria-selected="false">
        <span class="seg-idx">②</span><span>极简</span>
      </button>
      <button type="button" class="seg-btn" role="tab" data-mode="vessel" aria-selected="true">
        <span class="seg-idx">③</span><span>空之容器</span>
      </button>
    </div>
    <button type="button" class="overlay-btn" role="switch" aria-checked="false" data-action="toggle-overlay">
      <span class="dot-ind" aria-hidden="true"></span>
      <span>视线热区</span>
    </button>
  </div>

  <div class="poster-stage" data-dp-clip-ok="1" data-overlay="off" role="img" aria-label="同一主题海报在填满、极简与空之容器三种版面哲学间的对照预览">
    <div class="vessel-atmosphere" aria-hidden="true"></div>
    <div class="clutter-grid" aria-hidden="true"></div>
    <div class="clutter-frame" aria-hidden="true"></div>

    <div class="clutter-top" aria-hidden="true">
      <div class="promo-bar">
        <span>限时早鸟 7 折 · 本周五截止预约</span>
        <span class="promo-tag">已约 1,428</span>
      </div>
      <div class="badge-cluster">
        <span class="noise-badge accent-pill">编辑精选</span>
        <span class="noise-badge">年度必看</span>
        <span class="noise-badge">余票 19 席</span>
        <span class="noise-badge">含纸质图录</span>
        <span class="noise-badge">双人套票</span>
      </div>
    </div>

    <div class="vessel-kicker" aria-hidden="true">EXHIBITION · NO.04</div>
    <div class="vessel-horizon" aria-hidden="true"></div>
    <div class="vessel-anchor" aria-hidden="true"></div>

    <div class="poster-copy">
      <h2 class="poster-title">白地平线</h2>
      <p class="poster-sub">在未被写满的平面上，视线自己找到远方</p>
    </div>

    <div class="minimal-decor" aria-hidden="true">
      <div class="minimal-rule"></div>
      <div class="minimal-ghost-btn">查看详情</div>
    </div>

    <div class="poster-meta" aria-hidden="true">2027.10 — 11 · 东馆三层</div>

    <div class="clutter-bottom" aria-hidden="true">
      <div class="spec-row">
        <div class="spec-box"><span class="spec-k">展品数量</span><span class="spec-v">32 件原作</span></div>
        <div class="spec-box"><span class="spec-k">空间分区</span><span class="spec-v">4 大主题馆</span></div>
        <div class="spec-box"><span class="spec-k">开放时间</span><span class="spec-v">10:00–20:00</span></div>
      </div>
      <div class="clutter-actions">
        <div class="clutter-cta">立即抢票 · 立减 ¥40</div>
        <div class="clutter-subcta">收藏领礼</div>
      </div>
    </div>

    <div class="space-callout" aria-hidden="true">78% 呼吸留白场</div>

    <svg class="heatmap-layer" viewBox="0 0 640 368" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="dp-evc-hot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--dp-accent, #2558e8)" stop-opacity="0.46" />
          <stop offset="48%" stop-color="var(--dp-accent, #2558e8)" stop-opacity="0.18" />
          <stop offset="100%" stop-color="var(--dp-accent, #2558e8)" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="dp-evc-soft" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--dp-accent, #2558e8)" stop-opacity="0.28" />
          <stop offset="60%" stop-color="var(--dp-accent, #2558e8)" stop-opacity="0.08" />
          <stop offset="100%" stop-color="var(--dp-accent, #2558e8)" stop-opacity="0" />
        </radialGradient>
      </defs>

      <!-- 留白呼吸区框线 -->
      <rect class="hm-void-rect" x="26" y="18" width="588" height="218" rx="8"
        fill="var(--dp-accent, #2558e8)" fill-opacity="0.045"
        stroke="var(--dp-accent, #2558e8)" stroke-opacity="0.42"
        stroke-width="1" stroke-dasharray="5 5" />

      <!-- 视线路径 -->
      <path class="hm-path-fill" d="M110 34 L250 74 L488 38 L320 166 L130 278 L490 282 L310 330"
        fill="none" stroke="var(--dp-accent, #2558e8)" stroke-width="1.4" stroke-dasharray="4 4" stroke-opacity="0.58" />
      <path class="hm-path-min" d="M320 96 L320 168 L320 242"
        fill="none" stroke="var(--dp-accent, #2558e8)" stroke-width="1.4" stroke-dasharray="4 4" stroke-opacity="0.48" />
      <path class="hm-path-vessel" d="M220 92 Q 332 152 409 243 T 164 294 L 538 332"
        fill="none" stroke="var(--dp-accent, #2558e8)" stroke-width="1.6" stroke-dasharray="5 4" stroke-opacity="0.65" />

      <!-- 填满态：7 处分散弱焦点 -->
      <g class="hm-group-fill">
        <circle cx="132" cy="34" r="34" fill="url(#dp-evc-soft)" />
        <circle cx="520" cy="34" r="28" fill="url(#dp-evc-soft)" />
        <circle cx="242" cy="72" r="30" fill="url(#dp-evc-soft)" />
        <circle cx="320" cy="166" r="42" fill="url(#dp-evc-soft)" />
        <circle cx="122" cy="278" r="32" fill="url(#dp-evc-soft)" />
        <circle cx="496" cy="278" r="30" fill="url(#dp-evc-soft)" />
        <circle cx="268" cy="330" r="38" fill="url(#dp-evc-soft)" />
        <circle cx="132" cy="34" r="4.5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.5" />
        <circle cx="242" cy="72" r="4.5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.5" />
        <circle cx="320" cy="166" r="5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.5" />
        <circle cx="122" cy="278" r="4.5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.5" />
        <circle cx="496" cy="278" r="4.5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.5" />
        <circle cx="268" cy="330" r="5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.5" />
      </g>

      <!-- 极简态：单点中心停滞 -->
      <g class="hm-group-min">
        <circle cx="320" cy="166" r="68" fill="url(#dp-evc-soft)" />
        <circle cx="320" cy="166" r="18" fill="none" stroke="var(--dp-accent, #2558e8)" stroke-width="1.2" stroke-opacity="0.55" />
        <circle cx="320" cy="166" r="5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.8" />
        <circle cx="320" cy="252" r="24" fill="url(#dp-evc-soft)" />
      </g>

      <!-- 空之容器态：高凝聚单锚牵引与纵深视场 -->
      <g class="hm-group-vessel">
        <circle cx="409.6" cy="243" r="96" fill="url(#dp-evc-hot)" />
        <circle cx="409.6" cy="243" r="34" fill="none" stroke="var(--dp-accent, #2558e8)" stroke-width="1.2" stroke-opacity="0.45" />
        <circle cx="409.6" cy="243" r="7" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="2" />
        <circle cx="136" cy="296" r="46" fill="url(#dp-evc-soft)" />
        <circle cx="136" cy="296" r="5" fill="var(--dp-surface, #fff)" stroke="var(--dp-accent, #2558e8)" stroke-width="1.6" />
        <circle cx="536" cy="332" r="26" fill="url(#dp-evc-soft)" />
      </g>
    </svg>
  </div>

  <div class="deck">
    <div class="metrics" aria-label="实时版面空间读数">
      <div class="metric">
        <span class="metric-k"><span>留白占比</span><span class="metric-hint" data-el="ratio-tag">充沛</span></span>
        <span class="metric-v" data-el="ratio-val">78%</span>
        <div class="ratio-bar" aria-hidden="true"><div class="ratio-fill" data-el="ratio-fill"></div></div>
      </div>
      <div class="metric">
        <span class="metric-k"><span>视线落点</span></span>
        <span class="metric-v" data-el="gaze-val">1 主锚 · 纵深牵引</span>
      </div>
      <div class="metric">
        <span class="metric-k"><span>版面哲学</span></span>
        <span class="metric-v" data-el="diag-val">空之容器</span>
      </div>
    </div>

    <div class="sliders">
      <div class="ctrl">
        <div class="ctrl-hd">
          <label class="ctrl-label" for="evc-philosophy">版面哲学连续推演</label>
          <span class="ctrl-val" data-el="slider-val">100 · 空之容器</span>
        </div>
        <input id="evc-philosophy" type="range" min="0" max="100" step="1" value="100" aria-label="版面哲学连续推演，0为填满，50为极简，100为空之容器">
        <div class="ticks">
          <button type="button" class="tick-btn" data-jump="0">0 填满</button>
          <button type="button" class="tick-btn" data-jump="50">50 极简</button>
          <button type="button" class="tick-btn" data-jump="100" data-active="true">100 空之容器</button>
        </div>
      </div>

      <div class="ctrl">
        <div class="ctrl-hd">
          <label class="ctrl-label" for="evc-tracking">字距呼吸调节</label>
          <span class="ctrl-val" data-el="track-val">0.26em</span>
        </div>
        <input id="evc-tracking" type="range" min="0" max="40" step="1" value="26" aria-label="字距呼吸调节，0到0.40em">
        <div class="ticks">
          <button type="button" class="tick-btn" data-track="2">紧凑</button>
          <button type="button" class="tick-btn" data-track="14">常规</button>
          <button type="button" class="tick-btn" data-track="28">呼吸</button>
        </div>
      </div>
    </div>

    <p class="note" data-el="note"></p>
  </div>

  <div class="sr-only" aria-live="polite" data-el="live"></div>
</div>
`;

class DpEmptinessVesselCard extends HTMLElement {
  static get observedAttributes() {
    return ["value", "mode", "overlay", "tracking", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._animRaf = 0;
    this._replayTimers = [];
    this._replayToken = 0;

    this._value = 100;
    this._tracking = 0.26;
    this._trackingManual = false;
    this._overlay = false;
    this._syncingAttr = false;
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._syncInitialAttributes();
    this._bindEvents();
    this._render();
  }

  disconnectedCallback() {
    this._cancelAnimation();
    this._clearReplayTimers();
    this._replayToken += 1;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || this._syncingAttr || !this._built) return;
    if (name === "value") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._value = clamp(n, 0, 100);
        if (!this._trackingManual) {
          this._tracking = defaultTrackingForValue(this._value);
        }
        this._render();
      }
    } else if (name === "mode") {
      if (newVal && Object.hasOwn(MODES, newVal)) {
        this.setMode(newVal, { animate: !this._isReducedMotion(), silent: true });
      }
    } else if (name === "overlay") {
      this._overlay = newVal === "on" || newVal === "true" || newVal === "";
      this._render();
    } else if (name === "tracking") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._tracking = clamp(n, 0, 0.4);
        this._trackingManual = true;
        this._render();
      }
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion()) {
        this._cancelAnimation();
      }
    }
  }

  _buildDom() {
    const style = document.createElement("style");
    style.textContent = STYLE_CSS;
    const tpl = document.createElement("template");
    tpl.innerHTML = TEMPLATE_HTML;
    this.shadowRoot.append(style, tpl.content.cloneNode(true));

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._refs = {
      stage: q(".poster-stage"),
      tabs: [...this.shadowRoot.querySelectorAll(".seg-btn")],
      overlayBtn: q('[data-action="toggle-overlay"]'),
      slider: q("#evc-philosophy"),
      trackSlider: q("#evc-tracking"),
      jumpBtns: [...this.shadowRoot.querySelectorAll("[data-jump]")],
      trackBtns: [...this.shadowRoot.querySelectorAll("[data-track]")],
      ratioVal: q('[data-el="ratio-val"]'),
      ratioTag: q('[data-el="ratio-tag"]'),
      ratioFill: q('[data-el="ratio-fill"]'),
      gazeVal: q('[data-el="gaze-val"]'),
      diagVal: q('[data-el="diag-val"]'),
      sliderVal: q('[data-el="slider-val"]'),
      trackVal: q('[data-el="track-val"]'),
      note: q('[data-el="note"]'),
      live: q('[data-el="live"]'),
      spaceCallout: q(".space-callout"),
      hmVoidRect: q(".hm-void-rect"),
      hmPathFill: q(".hm-path-fill"),
      hmPathMin: q(".hm-path-min"),
      hmPathVessel: q(".hm-path-vessel"),
      hmGroupFill: q(".hm-group-fill"),
      hmGroupMin: q(".hm-group-min"),
      hmGroupVessel: q(".hm-group-vessel"),
    };
  }

  _syncInitialAttributes() {
    const modeAttr = this.getAttribute("mode");
    const valAttr = this.getAttribute("value");
    if (valAttr !== null && Number.isFinite(Number(valAttr))) {
      this._value = clamp(Number(valAttr), 0, 100);
    } else if (modeAttr && Object.hasOwn(MODES, modeAttr)) {
      this._value = MODES[modeAttr].value;
    }

    const trackAttr = this.getAttribute("tracking");
    if (trackAttr !== null && Number.isFinite(Number(trackAttr))) {
      this._tracking = clamp(Number(trackAttr), 0, 0.4);
      this._trackingManual = true;
    } else {
      this._tracking = defaultTrackingForValue(this._value);
      this._trackingManual = false;
    }

    const ovAttr = this.getAttribute("overlay");
    if (ovAttr !== null) {
      this._overlay = ovAttr === "on" || ovAttr === "true" || ovAttr === "";
    }
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;
    const r = this._refs;

    r.tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-mode");
        if (mode && Object.hasOwn(MODES, mode)) {
          this._clearReplayTimers();
          this.setMode(mode, { animate: true });
        }
      }, { signal });

      btn.addEventListener("keydown", (e) => {
        const idx = r.tabs.indexOf(btn);
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + r.tabs.length) % r.tabs.length;
          const nextBtn = r.tabs[nextIdx];
          nextBtn.focus();
          const mode = nextBtn.getAttribute("data-mode");
          if (mode && Object.hasOwn(MODES, mode)) {
            this._clearReplayTimers();
            this.setMode(mode, { animate: true });
          }
        }
      }, { signal });
    });

    r.overlayBtn.addEventListener("click", () => {
      this._clearReplayTimers();
      this.setOverlay(!this._overlay);
    }, { signal });

    r.slider.addEventListener("input", () => {
      this._clearReplayTimers();
      this._cancelAnimation();
      this._value = clamp(Number(r.slider.value), 0, 100);
      if (!this._trackingManual) {
        this._tracking = defaultTrackingForValue(this._value);
      }
      this._render();
      this._emitChange();
    }, { signal });

    r.trackSlider.addEventListener("input", () => {
      this._clearReplayTimers();
      this._trackingManual = true;
      this._tracking = clamp(Number(r.trackSlider.value) / 100, 0, 0.4);
      this._render();
      this._emitChange();
    }, { signal });

    r.jumpBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this._clearReplayTimers();
        const target = clamp(Number(btn.getAttribute("data-jump")), 0, 100);
        this._trackingManual = false;
        this.setValue(target, { animate: true });
      }, { signal });
    });

    r.trackBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this._clearReplayTimers();
        const raw = Number(btn.getAttribute("data-track"));
        if (Number.isFinite(raw)) {
          this.setTracking(raw / 100);
        }
      }, { signal });
    });
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _cancelAnimation() {
    if (this._animRaf) {
      cancelAnimationFrame(this._animRaf);
      this._animRaf = 0;
    }
  }

  _clearReplayTimers() {
    for (const id of this._replayTimers) clearTimeout(id);
    this._replayTimers = [];
  }

  setMode(mode, { animate = true, silent = false } = {}) {
    if (!Object.hasOwn(MODES, mode)) return;
    this._trackingManual = false;
    const preset = MODES[mode];
    this.setValue(preset.value, { animate, targetTracking: preset.tracking, silent });
    if (!silent) {
      this._announce(`已切换到${preset.label}，当前留白占比 ${computeWhitespaceRatio(preset.value, preset.tracking)}%`);
    }
  }

  setValue(target, { animate = true, targetTracking = null, silent = false } = {}) {
    const num = Number(target);
    if (!Number.isFinite(num)) return;
    const nextVal = clamp(num, 0, 100);
    const nextTrack = targetTracking !== null
      ? clamp(targetTracking, 0, 0.4)
      : (this._trackingManual ? this._tracking : defaultTrackingForValue(nextVal));

    this._cancelAnimation();
    if (!animate || this._isReducedMotion() || Math.abs(nextVal - this._value) < 0.5) {
      this._value = nextVal;
      this._tracking = nextTrack;
      this._render();
      if (!silent) this._emitChange();
      return;
    }

    const startVal = this._value;
    const startTrack = this._tracking;
    const duration = 380;
    const startTime = performance.now();

    const step = (now) => {
      const t = clamp((now - startTime) / duration, 0, 1);
      const e = easeOutCubic(t);
      this._value = lerp(startVal, nextVal, e);
      this._tracking = lerp(startTrack, nextTrack, e);
      this._render();
      if (t < 1) {
        this._animRaf = requestAnimationFrame(step);
      } else {
        this._animRaf = 0;
        this._value = nextVal;
        this._tracking = nextTrack;
        this._render();
        if (!silent) this._emitChange();
      }
    };
    this._animRaf = requestAnimationFrame(step);
  }

  setOverlay(on) {
    this._overlay = Boolean(on);
    this._render();
    this._emitChange();
    this._announce(this._overlay ? "已开启留白与视线落点热区模拟层" : "已关闭视线热区模拟层");
  }

  setTracking(em) {
    const num = Number(em);
    if (!Number.isFinite(num)) return;
    this._trackingManual = true;
    this._tracking = clamp(num, 0, 0.4);
    this._render();
    this._emitChange();
  }

  replay() {
    this._clearReplayTimers();
    this._cancelAnimation();
    const token = ++this._replayToken;
    const reduced = this._isReducedMotion();
    const schedule = (fn, delay) => {
      const id = setTimeout(() => {
        if (token !== this._replayToken) return;
        fn();
      }, delay);
      this._replayTimers.push(id);
    };

    this._trackingManual = false;
    this.setOverlay(true);
    this.setMode("filled", { animate: !reduced, silent: true });
    schedule(() => this.setMode("minimal", { animate: !reduced, silent: true }), 1100);
    schedule(() => this.setMode("vessel", { animate: !reduced, silent: true }), 2200);
    schedule(() => this.setOverlay(false), 3600);
  }

  _announce(text) {
    if (this._refs?.live) {
      this._refs.live.textContent = "";
      this._refs.live.textContent = text;
    }
  }

  _emitChange() {
    const mode = modeFromValue(this._value);
    const ratio = computeWhitespaceRatio(this._value, this._tracking);
    this.dispatchEvent(new CustomEvent("dp-change", {
      bubbles: true,
      composed: true,
      detail: {
        value: Math.round(this._value),
        mode,
        whitespaceRatio: ratio,
        tracking: Number(this._tracking.toFixed(2)),
        overlay: this._overlay,
      },
    }));
  }

  _render() {
    if (!this._refs) return;
    const r = this._refs;
    const v = this._value;
    const track = this._tracking;

    // 三个版面哲学平滑权重
    const wFill = 1 - smoothstep(0, 46, v);
    const wMin = v <= 50
      ? smoothstep(8, 50, v)
      : 1 - smoothstep(50, 92, v);
    const wVessel = smoothstep(52, 100, v);

    // 核心文案载体连续坐标与字阶插值
    let copyLeftPct, copyTopPct, copyTx, copyTy, titleSize, subSize, titleWeight, align;
    if (v <= 50) {
      const t = smoothstep(0, 50, v);
      copyLeftPct = 50;
      copyTopPct = lerp(45, 43, t);
      copyTx = -50;
      copyTy = -50;
      titleSize = lerp(24, 34, t);
      subSize = lerp(11.5, 12.5, t);
      titleWeight = Math.round(lerp(700, 600, t));
      align = "center";
    } else {
      const t = smoothstep(50, 100, v);
      copyLeftPct = lerp(50, 4.2, t);
      copyTopPct = lerp(43, 73.5, t);
      copyTx = lerp(-50, 0, t);
      copyTy = lerp(-50, 0, t);
      titleSize = lerp(34, 20, t);
      subSize = lerp(12.5, 11.5, t);
      titleWeight = Math.round(lerp(600, 500, t));
      align = t > 0.55 ? "left" : "center";
    }

    const s = r.stage.style;
    s.setProperty("--w-fill", wFill.toFixed(4));
    s.setProperty("--w-min", wMin.toFixed(4));
    s.setProperty("--w-vessel", wVessel.toFixed(4));
    s.setProperty("--track-em", `${track.toFixed(2)}em`);
    s.setProperty("--copy-left", `${copyLeftPct.toFixed(2)}%`);
    s.setProperty("--copy-top", `${copyTopPct.toFixed(2)}%`);
    s.setProperty("--copy-tx", `${copyTx.toFixed(2)}%`);
    s.setProperty("--copy-ty", `${copyTy.toFixed(2)}%`);
    s.setProperty("--copy-width", v > 75 ? "62%" : "86%");
    s.setProperty("--copy-align", align);
    s.setProperty("--title-size", `${titleSize.toFixed(1)}px`);
    s.setProperty("--sub-size", `${subSize.toFixed(1)}px`);
    s.setProperty("--title-weight", String(titleWeight));

    r.stage.setAttribute("data-overlay", this._overlay ? "on" : "off");
    r.overlayBtn.setAttribute("aria-checked", this._overlay ? "true" : "false");

    // 同步热区 SVG 图层权重与留白测量框
    r.hmGroupFill.setAttribute("opacity", wFill.toFixed(3));
    r.hmPathFill.setAttribute("opacity", (wFill * 0.9).toFixed(3));
    r.hmGroupMin.setAttribute("opacity", wMin.toFixed(3));
    r.hmPathMin.setAttribute("opacity", (wMin * 0.85).toFixed(3));
    r.hmGroupVessel.setAttribute("opacity", wVessel.toFixed(3));
    r.hmPathVessel.setAttribute("opacity", (wVessel * 0.95).toFixed(3));

    // 留白呼吸区框线尺寸随哲学变化
    const voidY = lerp(110, 18, smoothstep(0, 100, v));
    const voidH = v <= 50
      ? lerp(86, 178, smoothstep(0, 50, v))
      : lerp(178, 222, smoothstep(50, 100, v));
    r.hmVoidRect.setAttribute("y", voidY.toFixed(1));
    r.hmVoidRect.setAttribute("height", voidH.toFixed(1));

    // 实时指标与文案
    const ratio = computeWhitespaceRatio(v, track);
    const activeMode = modeFromValue(v);
    r.ratioVal.textContent = `${ratio}%`;
    r.ratioFill.style.width = `${ratio}%`;
    r.ratioTag.textContent = ratio >= 72 ? "呼吸容器" : ratio >= 54 ? "单薄留空" : "拥挤残隙";

    let gazeLabel, diagLabel, calloutLabel, noteLead, noteBody;
    if (v <= 24) {
      gazeLabel = "7 散点 · 频繁跳视";
      diagLabel = "元素过载（填满）";
      calloutLabel = `${ratio}% 零碎残隙 · 视线离散`;
      noteLead = "① 填满：";
      noteBody = "塞满徽章、促销条与装饰边框，信息彼此抢夺权重，视线在 7 个弱焦点间来回跳动、无处落脚。";
    } else if (v < 40) {
      gazeLabel = "4 散点 · 去噪过渡";
      diagLabel = "减法去噪中";
      calloutLabel = `${ratio}% 留白释放中`;
      noteLead = "过渡态（满 → 简）：";
      noteBody = "外围噪音与促销条正在退场，视线开始向画面中部聚拢，但尚未形成空间秩序。";
    } else if (v <= 62) {
      gazeLabel = "1 静点 · 中心停滞";
      diagLabel = "机械极简（简）";
      calloutLabel = `${ratio}% 机械留白 · 平面冷淡`;
      noteLead = "② 极简：";
      noteBody = "机械删剩居中大字与素边框，元素确实变少，但平面缺乏纵深与引导，显得干瘪而封闭。";
    } else if (v < 84) {
      gazeLabel = "地平线成形 · 蓄势";
      diagLabel = "由简入空";
      calloutLabel = `${ratio}% 空间纵深展开中`;
      noteLead = "过渡态（简 → 空）：";
      noteBody = "文字离开死板正中、字距舒展，一条地平线开始划分天与地，留白从「空荡」转为「场域」。";
    } else {
      gazeLabel = "1 主锚 · 纵深牵引";
      diagLabel = "空之容器（空）";
      calloutLabel = `${ratio}% 呼吸留白场 · 单锚牵引`;
      noteLead = "③ 空之容器：";
      noteBody = "留白不是省掉，是给人留位置；一条精准地平线与单枚微锚点，让 78% 呼吸留白成为能装下想象的容器。";
    }

    r.gazeVal.textContent = gazeLabel;
    r.diagVal.textContent = diagLabel;
    r.spaceCallout.textContent = calloutLabel;

    r.note.textContent = "";
    const strong = document.createElement("strong");
    strong.textContent = noteLead;
    r.note.append(strong, document.createTextNode(noteBody));

    const roundedV = Math.round(v);
    r.slider.value = String(roundedV);
    r.slider.style.setProperty("--pct", `${roundedV}%`);
    r.sliderVal.textContent = `${roundedV} · ${MODES[activeMode].label}`;

    const trackInt = Math.round(track * 100);
    r.trackSlider.value = String(trackInt);
    r.trackSlider.style.setProperty("--pct", `${(trackInt / 40) * 100}%`);
    r.trackVal.textContent = `${track.toFixed(2)}em`;

    r.tabs.forEach((btn) => {
      const m = btn.getAttribute("data-mode");
      btn.setAttribute("aria-selected", m === activeMode ? "true" : "false");
    });

    r.jumpBtns.forEach((btn) => {
      const jump = Number(btn.getAttribute("data-jump"));
      const near = Math.abs(roundedV - jump) <= 12;
      btn.setAttribute("data-active", near ? "true" : "false");
    });

    r.stage.setAttribute(
      "aria-label",
      `白地平线海报预览：当前处于${diagLabel}，留白占比 ${ratio}%，字距 ${track.toFixed(2)}em`
    );
  }
}

if (!customElements.get("dp-emptiness-vessel-card")) {
  customElements.define("dp-emptiness-vessel-card", DpEmptinessVesselCard);
}

export { DpEmptinessVesselCard };
