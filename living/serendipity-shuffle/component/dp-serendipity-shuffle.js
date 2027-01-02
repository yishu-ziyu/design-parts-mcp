/**
 * <dp-serendipity-shuffle> — 安静克制的灵感收藏随机翻卡堆
 *
 * 灵感来源参考：mymind Serendipity 随机翻卡灵感收藏体验
 *   https://x.com/i/status/2119820988569256396
 * 本组件为从零原创编写的零依赖原生 Web Component，不含任何外部依赖或素材。
 *
 * 属性：
 *   spread="organic" | "calm" | "neat"   牌堆微倾散落度（默认 organic）
 *   cards='[...]'                        自定义 JSON 卡片数组
 *   theme="dark"                         深色主题
 *   reduced-motion                       减弱动效
 *
 * 方法：
 *   keep()      保留当前顶卡（向右滑出）
 *   pass()      略过当前顶卡（向左滑出）
 *   shuffle()   随机偶遇（扇展洗牌并翻出新卡）
 *   recall()    回忆上一张（从离场侧拉回顶层）
 *   reset()     重置全部卡片与保留记录
 *   replay()    演示一次保留、略过、回忆与随机偶遇的完整节奏
 *
 * 事件：
 *   dp-decide    detail: { action, card, keptCount, remaining }
 *   dp-shuffle   detail: { card, remaining }
 *   dp-recall    detail: { card, previousAction, keptCount, remaining }
 *   dp-complete  detail: { keptCards, total }
 */

const DEFAULT_CARDS = [
  {
    id: "glaze-palette",
    kind: "swatch",
    category: "色彩笔记",
    date: "2026 · 秋",
    title: "窑变青灰与粗陶纸",
    body: "把饱和度压低到 18% 以下，界面才会给内容本身留出安静的呼吸空间。",
    source: "4 色组合 · 低饱和釉面",
    swatches: [
      { hex: "#5E6F64", name: "松烟青" },
      { hex: "#C8B9A6", name: "粗陶沙" },
      { hex: "#2D3134", name: "墨石" },
      { hex: "#E8E1D5", name: "宣纸白" },
    ],
    seedRot: -2.1,
    seedX: -4,
  },
  {
    id: "pause-quote",
    kind: "quote",
    category: "阅读摘录",
    date: "2026 · 冬",
    title: "留白的节律",
    body: "真正耐看的器物与界面，从不急着把全部信息端到第一眼，而是把余韵留给下一次停顿。",
    source: "《器物与尺幅》· 页边批注",
    seedRot: 2.5,
    seedX: 5,
  },
  {
    id: "damping-note",
    kind: "observation",
    category: "交互观察",
    date: "2027 · 春",
    title: "松手后的 180 毫秒",
    body: "手势离开屏幕后的尾段决定了手感——不是停得越快越利落，而是阻尼曲线刚好接住惯性。",
    source: "手势尾段 · 阻尼收敛",
    figure: "damping",
    seedRot: -1.7,
    seedX: -3,
  },
  {
    id: "limestone-palette",
    kind: "swatch",
    category: "色彩笔记",
    date: "2026 · 冬",
    title: "石灰岩与琥珀暗影",
    body: "深色画布不必纯黑，混入 4% 暖棕底调，夜间阅读时文字边缘的眩光会柔和许多。",
    source: "4 色组合 · 夜间暖炭底",
    swatches: [
      { hex: "#D6CFC4", name: "灰岩" },
      { hex: "#8F6A4A", name: "焦糖木" },
      { hex: "#35302B", name: "暖炭" },
      { hex: "#B95E2B", name: "陶釉橙" },
    ],
    seedRot: 2.0,
    seedX: 4,
  },
  {
    id: "type-rhythm",
    kind: "typography",
    category: "排版尺规",
    date: "2027 · 春",
    title: "中文长段的书页感",
    body: "把正文字距放宽 0.02em、行高抬到 1.65，视觉密度立刻从拥挤墙面变成可停留的纸页。",
    source: "行高 1.65× · 字距 +0.02em",
    figure: "rhythm",
    seedRot: -2.4,
    seedX: -4,
  },
  {
    id: "garden-quote",
    kind: "quote",
    category: "灵感札记",
    date: "2027 · 春",
    title: "偶遇的价值",
    body: "收藏夹不是落灰的仓库，而是随季节生长的花园。按时间倒序只能看见昨天，随机翻起才能让旧念头撞见新问题。",
    source: "工作台随记 · No.14",
    seedRot: 1.8,
    seedX: 3,
  },
];

const SPREAD_PRESETS = {
  organic: { rotMult: 1.0, txMult: 1.0 },
  calm: { rotMult: 0.45, txMult: 0.45 },
  neat: { rotMult: 0.0, txMult: 0.0 },
};

const DEPTH_SLOTS = [
  { ty: 0, scale: 1.0, opacity: 1.0, rotFactor: 0.0, txFactor: 0.0 },
  { ty: 11, scale: 0.96, opacity: 0.88, rotFactor: 1.0, txFactor: 1.0 },
  { ty: 21, scale: 0.92, opacity: 0.64, rotFactor: 1.25, txFactor: 1.3 },
  { ty: 30, scale: 0.88, opacity: 0.36, rotFactor: 0.95, txFactor: 1.05 },
  { ty: 37, scale: 0.84, opacity: 0.0, rotFactor: 0.8, txFactor: 0.9 },
];

const ICONS = {
  pass: '<path d="M15 6l-6 6 6 6"/><path d="M9 12h10"/>',
  keep: '<path d="M5 12h10"/><path d="M11 6l6 6-6 6"/>',
  shuffle: '<path d="M4 7h3.2c1.6 0 2.8.8 3.8 2.2l2 2.8c1 1.4 2.2 2.2 3.8 2.2H20"/><path d="M17.5 11.7 20 14.2l-2.5 2.5"/><path d="M4 17h3.2c1.2 0 2.2-.5 3.1-1.5"/><path d="M13.7 8.5c.9-1 1.9-1.5 3.1-1.5H20"/><path d="M17.5 4.5 20 7l-2.5 2.5"/>',
  recall: '<path d="M7.5 8.5H4V5"/><path d="M4.5 8.3A7.5 7.5 0 1 1 6.3 17"/>',
  check: '<path d="M5.5 12.5 10 17l8.5-9"/>',
};

const FIGURES = {
  damping: `
    <svg class="fig-svg" viewBox="0 0 240 66" fill="none" aria-hidden="true">
      <line x1="12" y1="54" x2="228" y2="54" stroke="var(--_line)" stroke-width="1"/>
      <line x1="12" y1="14" x2="228" y2="14" stroke="var(--_line)" stroke-width="1" stroke-dasharray="3 3"/>
      <path d="M12 54 L108 14 L228 14" stroke="var(--_muted)" stroke-width="1.25" stroke-dasharray="3 3" opacity="0.55"/>
      <path d="M12 54 C 46 54, 58 10, 108 12 C 134 13, 152 15, 228 14" stroke="var(--_accent)" stroke-width="2" stroke-linecap="round"/>
      <circle cx="108" cy="12" r="3.2" fill="var(--_surface)" stroke="var(--_accent)" stroke-width="1.8"/>
      <text x="16" y="10" fill="var(--_muted)" font-size="8.5" font-family="inherit">阻尼收敛</text>
      <text x="172" y="48" fill="var(--_muted)" font-size="8.5" font-family="inherit">180ms 尾段</text>
    </svg>
  `,
  rhythm: `
    <svg class="fig-svg" viewBox="0 0 240 66" fill="none" aria-hidden="true">
      <line x1="12" y1="18" x2="228" y2="18" stroke="var(--_line)" stroke-width="1"/>
      <line x1="12" y1="38" x2="228" y2="38" stroke="var(--_line)" stroke-width="1"/>
      <line x1="12" y1="56" x2="228" y2="56" stroke="var(--_line)" stroke-width="1" stroke-dasharray="2.5 2.5"/>
      <text x="16" y="34" fill="var(--_ink)" font-size="22" font-weight="600" font-family="inherit" letter-spacing="0.03em">Aa 永</text>
      <line x1="146" y1="18" x2="146" y2="38" stroke="var(--_accent)" stroke-width="1.5"/>
      <line x1="142" y1="18" x2="150" y2="18" stroke="var(--_accent)" stroke-width="1.5"/>
      <line x1="142" y1="38" x2="150" y2="38" stroke="var(--_accent)" stroke-width="1.5"/>
      <text x="157" y="31" fill="var(--_accent)" font-size="10" font-weight="600" font-family="inherit">1.65×</text>
      <text x="157" y="50" fill="var(--_muted)" font-size="9" font-family="inherit">+0.02em 字距</text>
    </svg>
  `,
};

const THRESHOLD_X = 96;
const VELOCITY_COMMIT = 0.48;
const VELOCITY_MIN_DX = 28;
const MAX_VISIBLE = 4;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function safeColor(hex) {
  return typeof hex === "string" && /^#[0-9a-fA-F]{3,8}$/.test(hex.trim()) ? hex.trim() : "#8a8a86";
}

function normalizeCards(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_CARDS.map((c) => ({ ...c }));
  const fallbackRots = [-2.1, 2.4, -1.7, 2.0, -2.3, 1.8];
  const fallbackXs = [-4, 5, -3, 4, -4, 3];
  return raw
    .filter((item) => item && typeof item === "object")
    .map((item, idx) => ({
      id: String(item.id || `card-${idx}`),
      kind: ["swatch", "quote", "observation", "typography"].includes(item.kind) ? item.kind : "quote",
      category: String(item.category || "灵感收藏"),
      date: String(item.date || ""),
      title: String(item.title || `卡片 ${idx + 1}`),
      body: String(item.body || ""),
      source: item.source ? String(item.source) : "",
      swatches: Array.isArray(item.swatches)
        ? item.swatches.slice(0, 4).map((s) => ({
            hex: safeColor(s?.hex),
            name: String(s?.name || ""),
          }))
        : null,
      figure: typeof item.figure === "string" && Object.hasOwn(FIGURES, item.figure) ? item.figure : "",
      seedRot: Number.isFinite(Number(item.seedRot)) ? Number(item.seedRot) : fallbackRots[idx % fallbackRots.length],
      seedX: Number.isFinite(Number(item.seedX)) ? Number(item.seedX) : fallbackXs[idx % fallbackXs.length],
    }));
}

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f2ed);
  --_ink: var(--dp-ink, #1c1b18);
  --_muted: var(--dp-muted, #737068);
  --_accent: var(--dp-accent, #b55427);
  --_line: var(--dp-line, rgba(28, 27, 24, 0.11));
  --_radius: var(--dp-radius, 18px);
  --_font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --_accent-soft: color-mix(in srgb, var(--_accent) 12%, transparent);
  --_accent-line: color-mix(in srgb, var(--_accent) 34%, transparent);
  --_card-shadow:
    0 1px 2px rgba(20, 18, 14, 0.05),
    0 10px 24px -10px rgba(20, 18, 14, 0.12),
    0 22px 42px -22px rgba(20, 18, 14, 0.14);
  --_card-shadow-lift:
    0 2px 6px rgba(20, 18, 14, 0.07),
    0 18px 34px -12px rgba(20, 18, 14, 0.18),
    0 30px 56px -22px rgba(20, 18, 14, 0.18);
  --_card-shadow-back:
    0 1px 2px rgba(20, 18, 14, 0.04),
    0 8px 18px -10px rgba(20, 18, 14, 0.09);
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --_ease-spring: cubic-bezier(0.24, 1.2, 0.38, 1);
  display: block;
  width: 100%;
  max-width: 420px;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1f2023);
  --_subtle: var(--dp-surface-subtle, #151618);
  --_ink: var(--dp-ink, #f1efe9);
  --_muted: var(--dp-muted, #9a978f);
  --_accent: var(--dp-accent, #e07d4f);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_accent-soft: color-mix(in srgb, var(--_accent) 16%, transparent);
  --_accent-line: color-mix(in srgb, var(--_accent) 40%, transparent);
  --_card-shadow:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 14px 28px -12px rgba(0, 0, 0, 0.56),
    0 26px 48px -22px rgba(0, 0, 0, 0.62);
  --_card-shadow-lift:
    0 4px 10px rgba(0, 0, 0, 0.42),
    0 22px 42px -12px rgba(0, 0, 0, 0.72);
  --_card-shadow-back:
    0 1px 2px rgba(0, 0, 0, 0.28),
    0 10px 22px -12px rgba(0, 0, 0, 0.46);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  padding: 14px 14px 16px;
  border-radius: calc(var(--_radius) + 6px);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  overflow-x: clip;
  overflow-y: visible;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 4px 10px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_accent);
  flex: none;
}

.brand-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
  white-space: nowrap;
}

.deck-count {
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.top-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.kept-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  font-size: 11px;
  line-height: 1.2;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  transition: color 180ms var(--_ease-out), border-color 180ms var(--_ease-out), background-color 180ms var(--_ease-out);
}

.kept-pill[data-has-kept="1"] {
  color: var(--_accent);
  border-color: var(--_accent-line);
  background: var(--_accent-soft);
}

.recall-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font: inherit;
  font-size: 11px;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  transition: color 160ms var(--_ease-out), border-color 160ms var(--_ease-out), opacity 160ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.recall-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

.recall-btn:not(:disabled):active {
  transform: scale(0.96);
}

.recall-btn:focus-visible,
.action-btn:focus-visible,
.empty-btn:focus-visible,
.deck-stage:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.ico {
  width: 13px;
  height: 13px;
  flex: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
}

/* 舞台与卡片堆 */
.deck-stage {
  position: relative;
  width: 100%;
  min-height: 318px;
  padding: 12px 12px 38px;
  display: grid;
  place-items: center;
  border-radius: var(--_radius);
  touch-action: pan-y;
}

.cards-layer {
  position: relative;
  width: 100%;
  max-width: 324px;
  height: 268px;
}

.card {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px 18px 16px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_card-shadow-back);
  transform-origin: 50% 78%;
  will-change: transform, opacity;
  transition:
    transform 360ms var(--_ease-out),
    opacity 300ms var(--_ease-out),
    box-shadow 260ms var(--_ease-out),
    border-color 220ms var(--_ease-out);
  touch-action: none;
  pointer-events: none;
}

.card[data-depth="0"] {
  box-shadow: var(--_card-shadow);
  pointer-events: auto;
  cursor: grab;
}

.card[data-dragging="1"] {
  transition: none;
  box-shadow: var(--_card-shadow-lift);
  cursor: grabbing;
}

.card[data-dragging-under="1"] {
  transition: none;
}

.card[data-spring="1"] {
  transition:
    transform 340ms var(--_ease-spring),
    opacity 260ms var(--_ease-out),
    box-shadow 260ms var(--_ease-out);
}

.card[data-exiting="1"] {
  pointer-events: none;
  transition:
    transform 320ms var(--_ease-out),
    opacity 260ms var(--_ease-out);
}

.card[data-fanning="1"] {
  pointer-events: none;
  transition:
    transform 185ms var(--_ease-out),
    opacity 185ms var(--_ease-out);
}

.card[data-hidden="1"] {
  opacity: 0;
  pointer-events: none;
  visibility: hidden;
}

/* 顶卡意向提示胶囊（拖动时在顶栏居中空隙按比例渐显，不遮挡分类标签） */
.intent-pill {
  position: absolute;
  top: 16px;
  left: 50%;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.25;
  opacity: 0;
  pointer-events: none;
  transform: translate3d(-50%, -2px, 0) scale(0.95);
  z-index: 4;
}

.intent-pill--keep {
  background: var(--_accent);
  color: var(--_surface);
}

.intent-pill--pass {
  background: var(--_subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cat-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  font-size: 11px;
  font-weight: 500;
  color: var(--_muted);
  line-height: 1.2;
}

.card-date {
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.card-main {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 10px 0 auto;
}

.card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.card-body {
  margin: 0;
  font-size: 13px;
  line-height: 1.62;
  color: var(--_muted);
}

/* 摘录卡排版 */
.card[data-kind="quote"] .card-main {
  gap: 8px;
}

.quote-mark {
  font-size: 24px;
  line-height: 0.9;
  color: var(--_accent);
  opacity: 0.72;
  font-family: Georgia, "Noto Serif SC", serif;
}

.quote-text {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.68;
  color: var(--_ink);
  letter-spacing: 0.01em;
}

/* 色板卡 */
.swatches {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
  margin-bottom: 2px;
}

.swatch-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.swatch-chip {
  height: 50px;
  border-radius: calc(var(--_radius) * 0.5);
  border: 1px solid var(--_line);
}

.swatch-hex {
  font-size: 9.5px;
  line-height: 1.1;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 观察与排版图示盒 */
.fig-box {
  width: 100%;
  padding: 6px 8px;
  border-radius: calc(var(--_radius) * 0.62);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.fig-svg {
  display: block;
  width: 100%;
  height: 62px;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--_line);
  font-size: 11px;
  color: var(--_muted);
}

.card-source {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-index {
  flex: none;
  font-variant-numeric: tabular-nums;
  opacity: 0.78;
}

/* 全览完毕空态 */
.empty-state {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  padding: 20px 18px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px dashed var(--_line);
  opacity: 0;
  transform: scale(0.96);
  pointer-events: none;
  transition: opacity 240ms var(--_ease-out), transform 280ms var(--_ease-out);
}

.empty-state[data-open="1"] {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}

.empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--_ink);
}

.empty-sub {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--_muted);
}

.kept-summary {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
  max-width: 100%;
}

.kept-chip {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--_accent-soft);
  color: var(--_accent);
  border: 1px solid var(--_accent-line);
  max-width: 132px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-btn {
  appearance: none;
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--_accent);
  background: var(--_accent);
  color: var(--_surface);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 150ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.empty-btn:active {
  transform: scale(0.96);
}

/* 底部克制操作栏 */
.controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.32fr) minmax(0, 1fr);
  gap: 8px;
  margin-top: 2px;
}

.action-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 38px;
  padding: 8px 10px;
  border-radius: calc(var(--_radius) * 0.68);
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 160ms var(--_ease-out),
    border-color 160ms var(--_ease-out),
    color 160ms var(--_ease-out),
    transform 120ms var(--_ease-out),
    opacity 160ms var(--_ease-out);
}

.action-btn:disabled {
  opacity: 0.42;
  cursor: default;
}

.action-btn:not(:disabled):active {
  transform: scale(0.96);
}

.action-btn--shuffle {
  background: var(--_accent-soft);
  border-color: var(--_accent-line);
  color: var(--_accent);
}

.action-btn--keep[data-hot="1"] {
  background: var(--_accent);
  border-color: var(--_accent);
  color: var(--_surface);
  transform: scale(1.03);
}

.action-btn--pass[data-hot="1"] {
  background: var(--_subtle);
  border-color: var(--_muted);
  color: var(--_muted);
  transform: scale(1.03);
}

.kbd-hint {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--_muted);
}

.kbd-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 5px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  font-family: inherit;
  font-size: 10px;
  color: var(--_muted);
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
  .recall-btn:not(:disabled):hover {
    border-color: var(--_muted);
    background: var(--_subtle);
  }
  .action-btn:not(:disabled):hover {
    border-color: var(--_muted);
  }
  .action-btn--shuffle:not(:disabled):hover {
    background: color-mix(in srgb, var(--_accent) 18%, transparent);
    border-color: var(--_accent);
  }
  .action-btn--keep:not(:disabled):hover {
    border-color: var(--_accent);
    color: var(--_accent);
  }
  .empty-btn:hover {
    opacity: 0.9;
  }
}

@media (max-width: 380px) {
  .shell {
    padding: 12px 10px 14px;
  }
  .deck-stage {
    min-height: 306px;
    padding: 10px 8px 34px;
  }
  .cards-layer {
    height: 262px;
  }
  .card {
    padding: 15px 14px 13px;
  }
  .action-btn {
    padding: 7px 6px;
    font-size: 12px;
    gap: 4px;
  }
}

:host([reduced-motion]) .card,
:host([reduced-motion]) .empty-state,
:host([reduced-motion]) .action-btn,
:host([reduced-motion]) .recall-btn {
  transition: opacity 140ms ease-out, background-color 140ms ease-out, border-color 140ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .card,
  .empty-state,
  .action-btn,
  .recall-btn {
    transition: opacity 140ms ease-out, background-color 140ms ease-out, border-color 140ms ease-out;
  }
}
`;

class DpSerendipityShuffle extends HTMLElement {
  static get observedAttributes() {
    return ["spread", "cards", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._timers = new Set();
    this._replayRun = 0;

    this._allCards = normalizeCards(DEFAULT_CARDS);
    this._deck = this._allCards.slice();
    this._history = [];
    this._cardEls = new Map();
    this._drag = null;
    this._shuffling = false;
    this._exitingTimers = new Map();
  }

  get cards() {
    return this._allCards.map((c) => ({ ...c }));
  }

  set cards(value) {
    this._allCards = normalizeCards(value);
    this._resetDeckData();
    if (this._built) {
      this._mountCardElements();
      this._syncUI();
    }
  }

  get spread() {
    const raw = this.getAttribute("spread") || "organic";
    return Object.hasOwn(SPREAD_PRESETS, raw) ? raw : "organic";
  }

  set spread(v) {
    const val = Object.hasOwn(SPREAD_PRESETS, v) ? v : "organic";
    this.setAttribute("spread", val);
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._bindEvents();
    this._syncUI();
  }

  disconnectedCallback() {
    this._replayRun++;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    for (const id of this._timers) {
      clearTimeout(id);
    }
    this._timers.clear();
    this._exitingTimers.clear();
    if (this._drag) {
      try {
        this._drag.el.releasePointerCapture(this._drag.pointerId);
      } catch {}
      this._drag = null;
    }
    this._shuffling = false;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "cards" && newVal) {
      try {
        const parsed = JSON.parse(newVal);
        this._allCards = normalizeCards(parsed);
        this._resetDeckData();
        if (this._built) {
          this._mountCardElements();
          this._syncUI();
        }
      } catch {}
      return;
    }
    if (name === "spread" && this._built) {
      this._layoutStack(0, 0, false);
    }
  }

  _isReduced() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _resetDeckData() {
    this._deck = this._allCards.slice();
    this._history = [];
    this._shuffling = false;
    this._drag = null;
  }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = `
      <style>${STYLES}</style>
      <section class="shell" aria-label="灵感偶遇翻卡堆">
        <header class="topbar">
          <div class="brand">
            <span class="brand-dot" aria-hidden="true"></span>
            <span class="brand-title">灵感偶遇</span>
            <span class="deck-count" data-role="count"></span>
          </div>
          <div class="top-actions">
            <span class="kept-pill" data-role="kept" data-has-kept="0">已留 0</span>
            <button type="button" class="recall-btn" data-action="recall" disabled>
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS.recall}</svg>
              <span>回忆上一张</span>
            </button>
          </div>
        </header>

        <div class="deck-stage" data-role="stage" tabindex="0" role="region" aria-roledescription="灵感卡片堆" aria-label="灵感偶遇卡片堆，使用左右方向键保留或略过，空格键随机偶遇">
          <div class="cards-layer" data-role="layer">
            <div class="empty-state" data-role="empty" data-open="0" aria-hidden="true">
              <p class="empty-title">这一轮灵感已翻完</p>
              <p class="empty-sub" data-role="empty-sub"></p>
              <div class="kept-summary" data-role="kept-summary"></div>
              <button type="button" class="empty-btn" data-action="reshuffle">
                <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS.shuffle}</svg>
                <span>再遇一轮</span>
              </button>
            </div>
          </div>
        </div>

        <div class="controls" role="group" aria-label="卡片操作">
          <button type="button" class="action-btn action-btn--pass" data-action="pass">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS.pass}</svg>
            <span>略过</span>
          </button>
          <button type="button" class="action-btn action-btn--shuffle" data-action="shuffle">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS.shuffle}</svg>
            <span>随机偶遇</span>
          </button>
          <button type="button" class="action-btn action-btn--keep" data-action="keep">
            <span>保留</span>
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS.keep}</svg>
          </button>
        </div>

        <div class="kbd-hint" aria-hidden="true">
          <span class="kbd-item"><kbd>←</kbd> 略过</span>
          <span class="kbd-item"><kbd>Space</kbd> 偶遇</span>
          <span class="kbd-item"><kbd>→</kbd> 保留</span>
        </div>

        <div class="sr-only" aria-live="polite" data-role="live"></div>
      </section>
    `;

    this._els = {
      stage: root.querySelector('[data-role="stage"]'),
      layer: root.querySelector('[data-role="layer"]'),
      count: root.querySelector('[data-role="count"]'),
      kept: root.querySelector('[data-role="kept"]'),
      empty: root.querySelector('[data-role="empty"]'),
      emptySub: root.querySelector('[data-role="empty-sub"]'),
      keptSummary: root.querySelector('[data-role="kept-summary"]'),
      live: root.querySelector('[data-role="live"]'),
      btnRecall: root.querySelector('[data-action="recall"]'),
      btnPass: root.querySelector('[data-action="pass"]'),
      btnShuffle: root.querySelector('[data-action="shuffle"]'),
      btnKeep: root.querySelector('[data-action="keep"]'),
      btnReshuffle: root.querySelector('[data-action="reshuffle"]'),
    };

    this._mountCardElements();
  }

  _createCardElement(card, orderIdx) {
    const art = document.createElement("article");
    art.className = "card";
    art.dataset.id = card.id;
    art.dataset.kind = card.kind;

    const pillKeep = document.createElement("span");
    pillKeep.className = "intent-pill intent-pill--keep";
    pillKeep.dataset.intent = "keep";
    pillKeep.textContent = "保留";
    pillKeep.setAttribute("aria-hidden", "true");

    const pillPass = document.createElement("span");
    pillPass.className = "intent-pill intent-pill--pass";
    pillPass.dataset.intent = "pass";
    pillPass.textContent = "略过";
    pillPass.setAttribute("aria-hidden", "true");

    const head = document.createElement("div");
    head.className = "card-head";

    const cat = document.createElement("span");
    cat.className = "cat-tag";
    cat.textContent = card.category;

    const date = document.createElement("span");
    date.className = "card-date";
    date.textContent = card.date;

    head.append(cat, date);

    const main = document.createElement("div");
    main.className = "card-main";

    if (card.kind === "swatch" && Array.isArray(card.swatches) && card.swatches.length) {
      const swWrap = document.createElement("div");
      swWrap.className = "swatches";
      for (const sw of card.swatches) {
        const item = document.createElement("div");
        item.className = "swatch-item";
        const chip = document.createElement("div");
        chip.className = "swatch-chip";
        chip.style.backgroundColor = sw.hex;
        chip.setAttribute("title", sw.name ? `${sw.name} ${sw.hex}` : sw.hex);
        const hex = document.createElement("span");
        hex.className = "swatch-hex";
        hex.textContent = sw.hex;
        item.append(chip, hex);
        swWrap.append(item);
      }
      const title = document.createElement("h3");
      title.className = "card-title";
      title.textContent = card.title;
      const body = document.createElement("p");
      body.className = "card-body";
      body.textContent = card.body;
      main.append(swWrap, title, body);
    } else if (card.kind === "quote") {
      const mark = document.createElement("span");
      mark.className = "quote-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = "“";
      const text = document.createElement("p");
      text.className = "quote-text";
      text.textContent = card.body;
      main.append(mark, text);
    } else {
      if (card.figure && Object.hasOwn(FIGURES, card.figure)) {
        const box = document.createElement("div");
        box.className = "fig-box";
        box.innerHTML = FIGURES[card.figure];
        main.append(box);
      }
      const title = document.createElement("h3");
      title.className = "card-title";
      title.textContent = card.title;
      const body = document.createElement("p");
      body.className = "card-body";
      body.textContent = card.body;
      main.append(title, body);
    }

    const foot = document.createElement("div");
    foot.className = "card-foot";
    const src = document.createElement("span");
    src.className = "card-source";
    src.textContent = card.source || card.title;
    const idx = document.createElement("span");
    idx.className = "card-index";
    idx.textContent = `${String(orderIdx + 1).padStart(2, "0")} / ${String(this._allCards.length).padStart(2, "0")}`;
    foot.append(src, idx);

    art.append(pillKeep, pillPass, head, main, foot);
    return art;
  }

  _mountCardElements() {
    for (const el of this._cardEls.values()) {
      el.remove();
    }
    this._cardEls.clear();
    const layer = this._els.layer;
    const frag = document.createDocumentFragment();
    this._allCards.forEach((card, idx) => {
      const el = this._createCardElement(card, idx);
      this._cardEls.set(card.id, el);
      frag.append(el);
    });
    layer.insertBefore(frag, this._els.empty);
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const sig = { signal: this._ac.signal };

    this._els.btnPass.addEventListener("click", () => {
      this._replayRun++;
      this.pass();
    }, sig);
    this._els.btnKeep.addEventListener("click", () => {
      this._replayRun++;
      this.keep();
    }, sig);
    this._els.btnShuffle.addEventListener("click", () => {
      this._replayRun++;
      this.shuffle();
    }, sig);
    this._els.btnRecall.addEventListener("click", () => {
      this._replayRun++;
      this.recall();
    }, sig);
    this._els.btnReshuffle.addEventListener("click", () => {
      this._replayRun++;
      this.shuffle();
    }, sig);

    const layer = this._els.layer;
    layer.addEventListener("pointerdown", (e) => this._onPointerDown(e), sig);
    layer.addEventListener("pointermove", (e) => this._onPointerMove(e), sig);
    layer.addEventListener("pointerup", (e) => this._onPointerUp(e), sig);
    layer.addEventListener("pointercancel", (e) => this._onPointerCancel(e), sig);

    this.shadowRoot.addEventListener("keydown", (e) => this._onKeyDown(e), sig);
  }

  _onKeyDown(e) {
    if (e.altKey) return;
    const key = e.key;
    const onButton = e.target instanceof HTMLButtonElement;

    if (key === "ArrowRight") {
      e.preventDefault();
      this._replayRun++;
      this.keep();
    } else if (key === "ArrowLeft") {
      e.preventDefault();
      this._replayRun++;
      this.pass();
    } else if (key === " " && !onButton) {
      e.preventDefault();
      this._replayRun++;
      this.shuffle();
    } else if (key === "Backspace" || ((key === "z" || key === "Z") && !e.shiftKey)) {
      if (this._history.length > 0) {
        e.preventDefault();
        this._replayRun++;
        this.recall();
      }
    }
  }

  _onPointerDown(e) {
    if (e.button !== 0 || this._shuffling || this._deck.length === 0) return;
    const topCard = this._deck[0];
    const el = this._cardEls.get(topCard.id);
    if (!el || !el.contains(e.target)) return;

    this._replayRun++;
    const rect = el.getBoundingClientRect();
    const relY = rect.height > 0 ? clamp((e.clientY - rect.top) / rect.height, 0, 1) : 0.5;
    const torque = relY < 0.5 ? 1 : 0.85;

    this._drag = {
      card: topCard,
      el,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      vx: 0,
      dx: 0,
      dy: 0,
      torque,
    };

    try {
      el.setPointerCapture(e.pointerId);
    } catch {}

    el.dataset.dragging = "1";
    delete el.dataset.spring;
    this._setUnderDragState(true);
  }

  _onPointerMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;

    const now = performance.now();
    const dt = Math.max(4, now - d.lastTime);
    const stepX = e.clientX - d.lastX;
    d.vx = d.vx * 0.55 + (stepX / dt) * 0.45;
    d.lastX = e.clientX;
    d.lastTime = now;
    d.dx = e.clientX - d.startX;
    d.dy = e.clientY - d.startY;

    if (!this._rafId) {
      this._rafId = requestAnimationFrame(() => {
        this._rafId = 0;
        if (!this._drag) return;
        this._renderDragFrame(this._drag.dx, this._drag.dy, this._drag.torque);
      });
    }
  }

  _onPointerUp(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this._finishDrag(false);
  }

  _onPointerCancel(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this._finishDrag(true);
  }

  _finishDrag(cancelled) {
    const d = this._drag;
    if (!d) return;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    try {
      d.el.releasePointerCapture(d.pointerId);
    } catch {}

    const { dx, dy, vx, el } = d;
    this._drag = null;
    delete el.dataset.dragging;
    this._setUnderDragState(false);
    this._setButtonHot(0);

    if (!cancelled) {
      const distCommit = Math.abs(dx) >= THRESHOLD_X;
      const velCommit = Math.abs(vx) >= VELOCITY_COMMIT && Math.abs(dx) >= VELOCITY_MIN_DX;
      if (distCommit || velCommit) {
        const dir = dx >= 0 ? 1 : -1;
        this._commitTop(dir === 1 ? "keep" : "pass", dx, dy);
        return;
      }
    }

    // 未达阈值：全堆轻过冲回弹
    this._resetIntentPills(el);
    this._layoutStack(0, 0, true);
  }

  _setUnderDragState(active) {
    for (let i = 1; i < Math.min(this._deck.length, MAX_VISIBLE + 1); i++) {
      const el = this._cardEls.get(this._deck[i].id);
      if (!el) continue;
      if (active) {
        el.dataset.draggingUnder = "1";
        delete el.dataset.spring;
      } else {
        delete el.dataset.draggingUnder;
      }
    }
  }

  _renderDragFrame(dx, dy, torque = 1) {
    if (!this._deck.length) return;
    const topEl = this._cardEls.get(this._deck[0].id);
    if (!topEl) return;

    const reduced = this._isReduced();
    const rot = reduced ? 0 : clamp((dx / 18) * torque, -14, 14);
    const yOff = reduced ? 0 : dy * 0.28;
    topEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${yOff.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;

    // 意向提示按拖距比例渐显
    const keepAlpha = clamp((dx - 16) / 76, 0, 1);
    const passAlpha = clamp((-dx - 16) / 76, 0, 1);
    const pillKeep = topEl.querySelector('[data-intent="keep"]');
    const pillPass = topEl.querySelector('[data-intent="pass"]');
    if (pillKeep) {
      pillKeep.style.opacity = keepAlpha.toFixed(3);
      pillKeep.style.transform = `translate3d(-50%, ${(-2 + keepAlpha * 2).toFixed(1)}px, 0) scale(${(0.95 + keepAlpha * 0.05).toFixed(3)})`;
    }
    if (pillPass) {
      pillPass.style.opacity = passAlpha.toFixed(3);
      pillPass.style.transform = `translate3d(-50%, ${(-2 + passAlpha * 2).toFixed(1)}px, 0) scale(${(0.95 + passAlpha * 0.05).toFixed(3)})`;
    }

    if (dx >= THRESHOLD_X * 0.65) this._setButtonHot(1);
    else if (dx <= -THRESHOLD_X * 0.65) this._setButtonHot(-1);
    else this._setButtonHot(0);

    // 底层卡片随拖距按物理比例渐显上浮
    const progress = clamp(Math.hypot(dx, dy * 0.35) / THRESHOLD_X, 0, 1);
    this._layoutUnderlying(progress);
  }

  _resetIntentPills(el) {
    if (!el) return;
    const pk = el.querySelector('[data-intent="keep"]');
    const pp = el.querySelector('[data-intent="pass"]');
    if (pk) {
      pk.style.opacity = "0";
      pk.style.transform = "translate3d(-50%, -2px, 0) scale(0.95)";
    }
    if (pp) {
      pp.style.opacity = "0";
      pp.style.transform = "translate3d(-50%, -2px, 0) scale(0.95)";
    }
  }

  _setButtonHot(dir) {
    this._els.btnKeep.dataset.hot = dir === 1 ? "1" : "0";
    this._els.btnPass.dataset.hot = dir === -1 ? "1" : "0";
  }

  _slotTransform(card, depthIndex, progress = 0) {
    const preset = SPREAD_PRESETS[this.spread] || SPREAD_PRESETS.organic;
    const reduced = this._isReduced();

    const fromSlot = DEPTH_SLOTS[Math.min(depthIndex, DEPTH_SLOTS.length - 1)];
    const toSlot = DEPTH_SLOTS[Math.max(0, Math.min(depthIndex - 1, DEPTH_SLOTS.length - 1))];

    const ty = lerp(fromSlot.ty, toSlot.ty, progress);
    const scale = lerp(fromSlot.scale, toSlot.scale, progress);
    const opacity = lerp(fromSlot.opacity, toSlot.opacity, progress);
    const rotFactor = lerp(fromSlot.rotFactor, toSlot.rotFactor, progress);
    const txFactor = lerp(fromSlot.txFactor, toSlot.txFactor, progress);

    const rot = reduced ? 0 : card.seedRot * preset.rotMult * rotFactor;
    const tx = reduced ? 0 : card.seedX * preset.txMult * txFactor;

    return {
      transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
      opacity: opacity.toFixed(3),
    };
  }

  _layoutUnderlying(progress) {
    for (let i = 1; i < this._deck.length; i++) {
      const card = this._deck[i];
      const el = this._cardEls.get(card.id);
      if (!el || el.dataset.exiting === "1") continue;
      if (i <= MAX_VISIBLE) {
        delete el.dataset.hidden;
        el.dataset.depth = String(i);
        el.style.zIndex = String(20 - i);
        const st = this._slotTransform(card, i, progress);
        el.style.transform = st.transform;
        el.style.opacity = st.opacity;
      } else {
        el.dataset.hidden = "1";
        el.style.zIndex = "1";
      }
    }
  }

  _layoutStack(progress = 0, _unused = 0, springBack = false) {
    const activeIds = new Set(this._deck.map((c) => c.id));
    for (const [id, el] of this._cardEls.entries()) {
      if (!activeIds.has(id) && el.dataset.exiting !== "1") {
        el.dataset.hidden = "1";
        delete el.dataset.depth;
        el.style.zIndex = "0";
      }
    }

    this._deck.forEach((card, i) => {
      const el = this._cardEls.get(card.id);
      if (!el) return;
      delete el.dataset.exiting;
      delete el.dataset.fanning;
      delete el.dataset.dragging;
      delete el.dataset.draggingUnder;

      if (springBack && !this._isReduced()) {
        el.dataset.spring = "1";
      } else {
        delete el.dataset.spring;
      }

      if (i < MAX_VISIBLE) {
        delete el.dataset.hidden;
        el.dataset.depth = String(i);
        el.style.zIndex = String(20 - i);
        el.setAttribute("aria-hidden", i === 0 ? "false" : "true");
        const st = this._slotTransform(card, i, i === 0 ? 0 : progress);
        el.style.transform = st.transform;
        el.style.opacity = st.opacity;
        if (i === 0) this._resetIntentPills(el);
      } else {
        el.dataset.hidden = "1";
        el.dataset.depth = String(i);
        el.setAttribute("aria-hidden", "true");
        el.style.zIndex = "1";
        const st = this._slotTransform(card, MAX_VISIBLE, 0);
        el.style.transform = st.transform;
        el.style.opacity = "0";
      }
    });
  }

  _commitTop(action, startDx = 0, startDy = 0) {
    if (this._shuffling || this._deck.length === 0) return;
    const card = this._deck.shift();
    const dir = action === "keep" ? 1 : -1;
    this._history.push({ card, action, dir });

    const el = this._cardEls.get(card.id);
    const reduced = this._isReduced();

    if (el) {
      if (this._exitingTimers.has(card.id)) {
        const oldT = this._exitingTimers.get(card.id);
        clearTimeout(oldT);
        this._timers.delete(oldT);
      }
      // 展示对应意向标签
      const pill = el.querySelector(`[data-intent="${action}"]`);
      if (pill) {
        pill.style.opacity = "1";
        pill.style.transform = "translate3d(-50%, 0, 0) scale(1)";
      }

      delete el.dataset.depth;
      delete el.dataset.spring;
      delete el.dataset.dragging;
      el.dataset.exiting = "1";
      el.style.zIndex = "30";
      el.setAttribute("aria-hidden", "true");

      if (reduced) {
        el.style.opacity = "0";
      } else {
        const flyX = dir * Math.max(260, (this._els.layer.clientWidth || 300) * 0.96);
        const flyY = startDy * 0.35 - 10;
        const flyRot = dir * 15;
        // 如果从按钮/键盘触发且尚未有起始偏移，先落一帧再滑出
        if (startDx === 0 && startDy === 0) {
          el.getBoundingClientRect();
        }
        el.style.transform = `translate3d(${flyX.toFixed(1)}px, ${flyY.toFixed(1)}px, 0) rotate(${flyRot}deg)`;
        el.style.opacity = "0";
      }

      const t = this._setTimer(() => {
        this._exitingTimers.delete(card.id);
        if (el.dataset.exiting === "1") {
          delete el.dataset.exiting;
          el.dataset.hidden = "1";
          this._resetIntentPills(el);
        }
      }, reduced ? 160 : 340);
      this._exitingTimers.set(card.id, t);
    }

    this._layoutStack(0, 0, false);
    this._syncUI();

    const keptCount = this._keptCount();
    const label = action === "keep" ? "已保留" : "已略过";
    this._announce(
      this._deck.length > 0
        ? `${label}「${card.title}」，下一张「${this._deck[0].title}」，剩余 ${this._deck.length} 张`
        : `${label}「${card.title}」，本轮 6 张灵感已全部翻完，共保留 ${keptCount} 张`
    );

    this.dispatchEvent(
      new CustomEvent("dp-decide", {
        bubbles: true,
        composed: true,
        detail: {
          action,
          card: { ...card },
          keptCount,
          remaining: this._deck.length,
        },
      })
    );

    if (this._deck.length === 0) {
      this.dispatchEvent(
        new CustomEvent("dp-complete", {
          bubbles: true,
          composed: true,
          detail: {
            keptCards: this._keptCards().map((c) => ({ ...c })),
            total: this._allCards.length,
          },
        })
      );
    }
  }

  keep() {
    this._commitTop("keep", 0, 0);
  }

  pass() {
    this._commitTop("pass", 0, 0);
  }

  recall() {
    if (this._shuffling || this._history.length === 0) return;
    const entry = this._history.pop();
    const { card, action, dir } = entry;
    this._deck.unshift(card);

    const el = this._cardEls.get(card.id);
    const reduced = this._isReduced();

    if (el) {
      if (this._exitingTimers.has(card.id)) {
        const oldT = this._exitingTimers.get(card.id);
        clearTimeout(oldT);
        this._timers.delete(oldT);
        this._exitingTimers.delete(card.id);
      }
      delete el.dataset.hidden;
      delete el.dataset.exiting;
      delete el.dataset.spring;
      this._resetIntentPills(el);

      if (!reduced) {
        // 先放到离场一侧，再滑回顶层
        el.dataset.dragging = "1";
        el.style.zIndex = "25";
        const fromX = dir * Math.max(210, (this._els.layer.clientWidth || 280) * 0.72);
        el.style.transform = `translate3d(${fromX.toFixed(1)}px, -10px, 0) rotate(${(dir * 11).toFixed(1)}deg)`;
        el.style.opacity = "0";
        el.getBoundingClientRect();
        delete el.dataset.dragging;
      }
    }

    this._layoutStack(0, 0, false);
    this._syncUI();
    this._announce(`已回忆上一张「${card.title}」，剩余 ${this._deck.length} 张`);

    this.dispatchEvent(
      new CustomEvent("dp-recall", {
        bubbles: true,
        composed: true,
        detail: {
          card: { ...card },
          previousAction: action,
          keptCount: this._keptCount(),
          remaining: this._deck.length,
        },
      })
    );
  }

  shuffle() {
    if (this._shuffling) return;
    const reduced = this._isReduced();

    if (this._deck.length === 0) {
      this._deck = this._allCards.slice();
      this._history = [];
    }

    const prevTopId = this._deck[0]?.id;

    const doShuffleAndSettle = () => {
      // Fisher-Yates 洗牌，多于 1 张时保证换出新顶卡
      const arr = this._deck.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      if (arr.length > 1 && arr[0].id === prevTopId) {
        const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
        const tmp = arr[0];
        arr[0] = arr[swapIdx];
        arr[swapIdx] = tmp;
      }
      this._deck = arr;
      this._shuffling = false;
      this._layoutStack(0, 0, false);
      this._syncUI();

      const top = this._deck[0];
      if (top) {
        this._announce(`随机偶遇「${top.title}」，剩余 ${this._deck.length} 张`);
        this.dispatchEvent(
          new CustomEvent("dp-shuffle", {
            bubbles: true,
            composed: true,
            detail: { card: { ...top }, remaining: this._deck.length },
          })
        );
      }
    };

    if (reduced || this._deck.length <= 1) {
      doShuffleAndSettle();
      return;
    }

    // 柔和扇展再聚拢
    this._shuffling = true;
    const fanOffsets = [
      { x: -26, y: -6, rot: -5.5 },
      { x: 24, y: 8, rot: 5.2 },
      { x: -18, y: 18, rot: -3.8 },
      { x: 14, y: 26, rot: 3.0 },
    ];
    this._deck.slice(0, MAX_VISIBLE).forEach((card, i) => {
      const el = this._cardEls.get(card.id);
      if (!el) return;
      el.dataset.fanning = "1";
      const f = fanOffsets[i] || fanOffsets[fanOffsets.length - 1];
      const scale = DEPTH_SLOTS[i].scale;
      el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0) scale(${scale}) rotate(${f.rot}deg)`;
    });

    this._setTimer(() => {
      doShuffleAndSettle();
    }, 190);
  }

  reset() {
    this._replayRun++;
    this._resetDeckData();
    this._layoutStack(0, 0, false);
    this._syncUI();
    this._announce(`已重置全部 ${this._deck.length} 张灵感卡片`);
  }

  async replay() {
    const id = ++this._replayRun;
    const wait = (ms) => new Promise((resolve) => this._setTimer(resolve, ms));
    this._resetDeckData();
    this._layoutStack(0, 0, false);
    this._syncUI();

    await wait(380);
    if (id !== this._replayRun) return;
    this.keep();

    await wait(650);
    if (id !== this._replayRun) return;
    this.pass();

    await wait(650);
    if (id !== this._replayRun) return;
    this.recall();

    await wait(680);
    if (id !== this._replayRun) return;
    this.shuffle();
  }

  _keptCards() {
    return this._history.filter((h) => h.action === "keep").map((h) => h.card);
  }

  _keptCount() {
    let n = 0;
    for (const h of this._history) {
      if (h.action === "keep") n++;
    }
    return n;
  }

  _syncUI() {
    if (!this._built) return;
    const total = this._allCards.length;
    const rem = this._deck.length;
    const kept = this._keptCards();

    this._els.count.textContent = rem > 0 ? `${total - rem + 1} / ${total}` : `完成 · ${total}`;
    this._els.kept.textContent = `已留 ${kept.length}`;
    this._els.kept.dataset.hasKept = kept.length > 0 ? "1" : "0";

    this._els.btnRecall.disabled = this._history.length === 0;
    this._els.btnPass.disabled = rem === 0;
    this._els.btnKeep.disabled = rem === 0;

    const isEmpty = rem === 0;
    this._els.empty.dataset.open = isEmpty ? "1" : "0";
    this._els.empty.setAttribute("aria-hidden", isEmpty ? "false" : "true");

    if (isEmpty) {
      this._els.emptySub.textContent =
        kept.length > 0
          ? `本轮保留了 ${kept.length} 条灵感，随时可再遇一轮或回忆上一张。`
          : "本轮暂未保留条目，点击下方按钮可重新随机翻阅。";
      this._els.keptSummary.textContent = "";
      for (const c of kept) {
        const chip = document.createElement("span");
        chip.className = "kept-chip";
        chip.textContent = c.title;
        this._els.keptSummary.append(chip);
      }
    }

    this._layoutStack(0, 0, false);
  }

  _announce(text) {
    if (!this._els?.live) return;
    this._els.live.textContent = "";
    this._setTimer(() => {
      if (this._els?.live) this._els.live.textContent = text;
    }, 20);
  }
}

if (!customElements.get("dp-serendipity-shuffle")) {
  customElements.define("dp-serendipity-shuffle", DpSerendipityShuffle);
}
