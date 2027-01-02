/**
 * <dp-book-flip-cards> — 悬停与聚焦时 3D 翻开封面与扇展内页的书本卡片
 *
 * 机制灵感来源：Vibe Design Tips 第 006 期（@Kubai087）
 *   https://vibedesign.tips/006-book-cards/
 * 本组件为从零原创编写的零依赖原生 Web Component，吸收其静止零异样、
 * 防抖动静态命中外盒、A * 0.7^n 错峰开合弹簧、预模糊双投影交叉淡化
 * 以及页间动态夹角阴影等工程机制；源码、封面图案与文案均为原创自制。
 *
 * 属性：
 *   variant="showcase" | "paper" | "cloth" | "doc"   封面风格（默认 showcase 三风格同屏）
 *   hinge="left" | "right" | "top"                   书脊铰链方向（默认 left）
 *   intensity="subtle" | "book" | "dramatic"         翻开幅度 24° / 42° / 60°（默认 book）
 *   pages="2" | "4" | "6"                            内页张数（默认 4）
 *   theme="dark"                                     深色主题
 *   reduced-motion                                   减弱动效（取消旋转，改为轻抬 2px + 投影淡换）
 *
 * 事件：
 *   dp-open     detail: { index, title, style, open }
 *   dp-select   detail: { index, title, style, pinned }
 *
 * 方法：
 *   replay()    依次翻开三张卡片展示封面、内页扇展与投影延展
 */

const INTENSITY_ANGLE = {
  subtle: 24,
  book: 42,
  dramatic: 60,
};

const BOOK_DATA = [
  {
    id: "grid",
    defaultStyle: "paper",
    section: "§ 01",
    version: "v1.8",
    title: "网格与留白",
    desc: "版面节奏、列宽约束与视觉呼吸感的实用记录。",
    meta: "14 节 · 排版基础",
    clothBg: "#233c36",
    clothBgDark: "#1b2f2a",
    clothBack: "#162622",
    clothInk: "#f3ece0",
    clothAccent: "#d9b478",
    chapter: "第一章 · 比例与基线",
    diagram: "grid",
    icon: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5" opacity=".45"/>',
  },
  {
    id: "light",
    defaultStyle: "cloth",
    section: "§ 02",
    version: "v2.1",
    title: "光影与材质",
    desc: "顶光落影、细纹纸面与触感层次的对照整理。",
    meta: "硬壳精装 · 第二版",
    clothBg: "#263849",
    clothBgDark: "#1d2c3a",
    clothBack: "#17222d",
    clothInk: "#f4efe6",
    clothAccent: "#e0b679",
    chapter: "第二章 · 软影与高光",
    diagram: "light",
    icon: '<circle cx="12" cy="12" r="5.5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  },
  {
    id: "motion",
    defaultStyle: "doc",
    section: "§ 04",
    version: "v2.4",
    title: "弹簧与时序",
    desc: "刚度阻尼、错峰延迟与中断重算的工程参数。",
    meta: "参考手册 · 动效",
    clothBg: "#472c2a",
    clothBgDark: "#382220",
    clothBack: "#2b1918",
    clothInk: "#f6eee6",
    clothAccent: "#e4b887",
    chapter: "第四章 · 阻尼与回弹",
    diagram: "spring",
    icon: '<path d="M4 17c2.5-10 5.5-10 7.5 0s4.5 4 5.5-2 2.5-3 3 1"/>',
  },
];

const DIAGRAMS = {
  grid: `
    <svg viewBox="0 0 120 52" aria-hidden="true">
      <rect x="6" y="6" width="108" height="40" rx="4" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1"/>
      <line x1="42" y1="6" x2="42" y2="46" stroke="currentColor" stroke-opacity=".18" stroke-width="1"/>
      <line x1="78" y1="6" x2="78" y2="46" stroke="currentColor" stroke-opacity=".18" stroke-width="1"/>
      <line x1="6" y1="26" x2="114" y2="26" stroke="currentColor" stroke-opacity=".18" stroke-width="1"/>
      <rect x="46" y="10" width="28" height="12" rx="2" fill="var(--_accent)" fill-opacity=".85"/>
    </svg>
  `,
  light: `
    <svg viewBox="0 0 120 52" aria-hidden="true">
      <ellipse cx="60" cy="40" rx="34" ry="5" fill="currentColor" fill-opacity=".14"/>
      <circle cx="60" cy="22" r="13" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="1.2"/>
      <path d="M60 9a13 13 0 0 1 0 26" fill="var(--_accent)" fill-opacity=".82"/>
      <line x1="20" y1="10" x2="36" y2="16" stroke="currentColor" stroke-opacity=".26" stroke-width="1" stroke-dasharray="2 2"/>
    </svg>
  `,
  spring: `
    <svg viewBox="0 0 120 52" aria-hidden="true">
      <line x1="8" y1="36" x2="112" y2="36" stroke="currentColor" stroke-opacity=".2" stroke-width="1" stroke-dasharray="3 3"/>
      <path d="M8 44 C 24 44, 28 10, 44 10 C 56 10, 62 28, 74 28 C 84 28, 92 20, 112 22" fill="none" stroke="currentColor" stroke-opacity=".42" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="44" cy="10" r="3.4" fill="var(--_accent)"/>
      <circle cx="74" cy="28" r="2.4" fill="currentColor" fill-opacity=".4"/>
    </svg>
  `,
};

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f3f3f1);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 14px);
  --_shadow-rgb: 28, 30, 36;
  --_page-paper: var(--dp-surface, #ffffff);
  --_page-cream: #f8f2e6;
  --_page-doc: #fafbfc;
  --_page-rule: rgba(24, 24, 27, 0.13);
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  display: block;
  width: 100%;
  max-width: 780px;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #202227);
  --_subtle: var(--dp-surface-subtle, #181a1f);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9aa2);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_shadow-rgb: 0, 0, 0;
  --_page-paper: #2b2e35;
  --_page-cream: #e5dcc9;
  --_page-doc: #252830;
  --_page-rule: rgba(255, 255, 255, 0.14);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shelf {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(216px, 100%), 232px));
  justify-content: center;
  gap: 28px 26px;
  padding: 12px 6px 26px;
  width: 100%;
}

.book-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

/* 静态命中外盒：仅在此监听指针与焦点，内部所有旋转层均 pointer-events: none 防抖动 */
.book-hit {
  position: relative;
  appearance: none;
  border: 0;
  padding: 0;
  margin: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  width: 100%;
  aspect-ratio: 1 / 1;
  max-width: 232px;
  border-radius: var(--_radius);
  cursor: pointer;
  perspective: 1100px;
  perspective-origin: 30% 50%;
  outline: none;
}

:host([hinge="right"]) .book-hit {
  perspective-origin: 70% 50%;
}

:host([hinge="top"]) .book-hit {
  perspective-origin: 50% 30%;
}

.book-hit:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 5px;
}

/* 双组预模糊阴影：blur 静态预烘焙，动效仅改 opacity 与 transform */
.shadow-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  will-change: opacity, transform;
}

.shadow-open {
  opacity: 0;
  transform-origin: 50% 90%;
}

.sh-contact-rest {
  position: absolute;
  left: 5px;
  right: 5px;
  top: 52%;
  bottom: -2px;
  border-radius: var(--_radius);
  background: rgba(var(--_shadow-rgb), 0.20);
  filter: blur(4px);
  transform: translate3d(0, 2px, 0);
}

.sh-ambient-rest {
  position: absolute;
  left: 2px;
  right: 2px;
  top: 8px;
  bottom: -5px;
  border-radius: var(--_radius);
  background: rgba(var(--_shadow-rgb), 0.11);
  filter: blur(13px);
  transform: translate3d(0, 5px, 0);
}

.sh-contact-open {
  position: absolute;
  left: 4px;
  right: 4px;
  top: 46%;
  bottom: -8px;
  border-radius: var(--_radius);
  background: rgba(var(--_shadow-rgb), 0.22);
  filter: blur(11px);
  transform: translate3d(0, 8px, 0);
}

.sh-ambient-open {
  position: absolute;
  left: -2px;
  right: -2px;
  top: 12px;
  bottom: -14px;
  border-radius: var(--_radius);
  background: rgba(var(--_shadow-rgb), 0.15);
  filter: blur(26px);
  transform: translate3d(0, 14px, 0);
}

.book-hit[data-style="paper"] .sh-contact-rest { opacity: 0.55; }
.book-hit[data-style="paper"] .sh-ambient-rest { opacity: 0.55; }
.book-hit[data-style="paper"] .sh-contact-open { opacity: 0.65; }
.book-hit[data-style="paper"] .sh-ambient-open { opacity: 0.65; }

.book-hit[data-style="cloth"] .sh-contact-rest { opacity: 1; }
.book-hit[data-style="cloth"] .sh-ambient-rest { opacity: 1; }

.book-body {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  pointer-events: none;
  z-index: 1;
}

.layer {
  position: absolute;
  pointer-events: none;
  backface-visibility: hidden;
  transform-origin: 0% 50%;
  will-change: transform;
}

:host([hinge="right"]) .layer {
  transform-origin: 100% 50%;
}

:host([hinge="top"]) .layer {
  transform-origin: 50% 0%;
}

/* 封底：纸面/文档内缩 6px 防边角露底；布面精装齐平并压暗 28% */
.back-board {
  inset: 6px;
  border-radius: max(3px, calc(var(--_radius) - 5px));
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.book-hit[data-style="cloth"] .back-board {
  inset: 0;
  border-radius: var(--_radius);
  background: var(--_cloth-back, #162622);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

/* 内页：书口三边内缩 8px，书脊侧内缩 4px */
.page {
  top: 8px;
  bottom: 8px;
  left: 4px;
  right: 8px;
  border-radius: max(2px, calc(var(--_radius) - 6px));
  background: var(--_page-paper);
  border: 1px solid var(--_line);
  overflow: hidden;
  padding: 16px 15px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

:host([hinge="right"]) .page {
  left: 8px;
  right: 4px;
}

:host([hinge="top"]) .page {
  top: 4px;
  bottom: 8px;
  left: 8px;
  right: 8px;
}

.book-hit[data-style="cloth"] .page {
  background:
    repeating-linear-gradient(
      90deg,
      rgba(120, 96, 62, 0.025) 0 2px,
      transparent 2px 5px
    ),
    var(--_page-cream);
  border-color: rgba(84, 66, 40, 0.16);
  color: #3d3326;
}

.book-hit[data-style="doc"] .page {
  background: var(--_page-doc);
}

.page-head {
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--_muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.book-hit[data-style="cloth"] .page-head {
  font-family: Georgia, "Noto Serif SC", serif;
  font-style: italic;
  color: #6a5a44;
}

.page-lines {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 2px;
}

.page-line {
  height: 5px;
  border-radius: 3px;
  background: var(--_page-rule);
}

.book-hit[data-style="cloth"] .page-line {
  background: rgba(68, 54, 38, 0.16);
}

.page-foot {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 9px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  opacity: 0.72;
}

.book-hit[data-style="cloth"] .page-foot {
  color: #7c6b54;
}

/* 页间夹角遮影层：由每帧 gap 角度差公式更新透明度 */
.page-shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  background: linear-gradient(90deg, rgba(20, 16, 12, 0.30) 0%, rgba(20, 16, 12, 0.08) 55%, transparent 85%);
}

:host([hinge="right"]) .page-shade {
  background: linear-gradient(270deg, rgba(20, 16, 12, 0.30) 0%, rgba(20, 16, 12, 0.08) 55%, transparent 85%);
}

:host([hinge="top"]) .page-shade {
  background: linear-gradient(180deg, rgba(20, 16, 12, 0.30) 0%, rgba(20, 16, 12, 0.08) 55%, transparent 85%);
}

/* 封面层 */
.cover {
  inset: 0;
  border-radius: var(--_radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 风格一：纸面默认卡（静止时与常规产品卡零差异） */
.book-hit[data-style="paper"] .cover {
  background: var(--_surface);
  border: 1px solid var(--_line);
  padding: 18px;
}

.paper-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.paper-icon {
  width: 40px;
  height: 40px;
  border-radius: max(6px, calc(var(--_radius) - 4px));
  background: var(--_subtle);
  border: 1px solid var(--_line);
  display: grid;
  place-items: center;
  color: var(--_accent);
}

.paper-icon svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.paper-arrow {
  font-size: 14px;
  line-height: 1;
  color: var(--_muted);
  transition: transform 200ms var(--_ease-out), color 180ms var(--_ease-out);
}

.paper-title {
  margin: 16px 0 6px;
  font-size: 18px;
  font-weight: 620;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--_ink);
}

.paper-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.48;
  color: var(--_muted);
}

.paper-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--_line);
  font-size: 11.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

/* 风格二：布面精装书（斜纹织布底纹 + 顶缘高光 + 压凹书脊线 + 衬线书名） */
.book-hit[data-style="cloth"] .cover {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, transparent 24%, transparent 78%, rgba(0, 0, 0, 0.24) 100%),
    repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.035) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.06) 0 1px, transparent 1px 3px),
    var(--_cloth-bg, #233c36);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -1px 0 rgba(0, 0, 0, 0.28);
  padding: 20px 20px 20px 26px;
  color: var(--_cloth-ink, #f3ece0);
}

.cloth-groove {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 12px;
  width: 2px;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.34), rgba(255, 255, 255, 0.14));
  pointer-events: none;
}

:host([hinge="right"]) .cloth-groove {
  left: auto;
  right: 12px;
}

:host([hinge="top"]) .cloth-groove {
  left: 0;
  right: 0;
  top: 12px;
  bottom: auto;
  width: auto;
  height: 2px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.34), rgba(255, 255, 255, 0.14));
}

.cloth-emblem {
  width: 52px;
  height: 52px;
  margin-top: 8px;
  color: var(--_cloth-accent, #d9b478);
  opacity: 0.88;
}

.cloth-emblem svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.25;
}

.cloth-title {
  margin-top: auto;
  font-family: Georgia, "Noto Serif SC", "Songti SC", serif;
  font-size: 20px;
  font-weight: 500;
  letter-spacing: 0.01em;
  line-height: 1.22;
  color: var(--_cloth-ink, #f3ece0);
}

.cloth-sub {
  margin-top: 5px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--_cloth-accent, #d9b478);
  opacity: 0.84;
}

/* 风格三：文档卷册（等宽章节编号 + 细线示意图 + 极简标题） */
.book-hit[data-style="doc"] .cover {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.35) 0%, transparent 24%, transparent 82%, rgba(0, 0, 0, 0.04) 100%),
    var(--_subtle);
  border: 1px solid var(--_line);
  padding: 16px 18px;
  color: var(--_ink);
}

:host([theme="dark"]) .book-hit[data-style="doc"] .cover {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, transparent 26%, transparent 80%, rgba(0, 0, 0, 0.24) 100%),
    var(--_subtle);
}

.doc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--_line);
  font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.doc-diagram {
  margin: 14px 0 10px;
  height: 52px;
  color: var(--_ink);
}

.doc-diagram svg {
  width: 100%;
  height: 100%;
  display: block;
}

.doc-title {
  margin: auto 0 6px;
  font-size: 16.5px;
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--_ink);
}

.doc-foot {
  font-size: 11px;
  color: var(--_muted);
}

.style-tag {
  font-size: 11.5px;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.style-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--_accent);
  opacity: 0.72;
}

.style-tag[data-pinned="1"] {
  color: var(--_accent);
}

@media (hover: hover) and (pointer: fine) {
  .book-hit:hover .paper-arrow {
    color: var(--_accent);
    transform: translate3d(2px, -2px, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cover,
  .shadow-layer {
    transition: transform 180ms var(--_ease-out), opacity 180ms var(--_ease-out);
  }
}

:host([reduced-motion]) .cover,
:host([reduced-motion]) .shadow-layer {
  transition: transform 180ms var(--_ease-out), opacity 180ms var(--_ease-out);
}
`;

const STYLE_LABELS = {
  paper: "纸面默认卡",
  cloth: "布面精装书",
  doc: "文档卷册",
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class DpBookFlipCards extends HTMLElement {
  static observedAttributes = ["variant", "hinge", "intensity", "pages", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cards = [];
    this._rafId = 0;
    this._lastTime = 0;
    this._replayToken = 0;
    this._tick = this._stepAll.bind(this);
  }

  connectedCallback() {
    this._render();
  }

  disconnectedCallback() {
    this._stopRaf();
    this._replayToken++;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "theme") {
      this._syncClothPalette();
      return;
    }
    if (name === "reduced-motion") {
      this._syncReducedStates();
      return;
    }
    if (this.isConnected) {
      this._render();
    }
  }

  get variant() {
    const v = this.getAttribute("variant");
    return v === "paper" || v === "cloth" || v === "doc" ? v : "showcase";
  }

  get hinge() {
    const h = this.getAttribute("hinge");
    return h === "right" || h === "top" ? h : "left";
  }

  get maxAngle() {
    const key = this.getAttribute("intensity");
    return INTENSITY_ANGLE[key] ?? INTENSITY_ANGLE.book;
  }

  get pageCount() {
    const n = Number(this.getAttribute("pages"));
    if (n === 2 || n === 3 || n === 4 || n === 6) return n;
    return 4;
  }

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _coverHtml(book, style) {
    if (style === "cloth") {
      return `
        <div class="cloth-groove" aria-hidden="true"></div>
        <div class="cloth-emblem" aria-hidden="true">
          <svg viewBox="0 0 56 56">
            <rect x="6" y="6" width="44" height="44" rx="22" stroke-opacity=".55"/>
            <rect x="15" y="15" width="26" height="26" rx="4" transform="rotate(45 28 28)"/>
            <circle cx="28" cy="28" r="4" fill="currentColor" stroke="none"/>
          </svg>
        </div>
        <div class="cloth-title">${book.title}</div>
        <div class="cloth-sub">${book.meta}</div>
      `;
    }
    if (style === "doc") {
      return `
        <div class="doc-head">
          <span>${book.section}</span>
          <span>${book.version}</span>
        </div>
        <div class="doc-diagram">${DIAGRAMS[book.diagram]}</div>
        <div class="doc-title">${book.title}</div>
        <div class="doc-foot">${book.meta}</div>
      `;
    }
    return `
      <div class="paper-top">
        <span class="paper-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">${book.icon}</svg>
        </span>
        <span class="paper-arrow" aria-hidden="true">↗</span>
      </div>
      <div class="paper-title">${book.title}</div>
      <p class="paper-desc">${book.desc}</p>
      <div class="paper-foot">${book.meta}</div>
    `;
  }

  _pagesHtml(book, nPages) {
    const widths = [
      ["88%", "94%", "76%", "90%", "64%"],
      ["82%", "96%", "84%", "72%", "58%"],
      ["92%", "78%", "88%", "80%", "52%"],
      ["76%", "92%", "86%", "94%", "60%"],
      ["85%", "90%", "74%", "82%", "48%"],
      ["90%", "84%", "92%", "68%", "56%"],
    ];
    let html = "";
    for (let i = 1; i <= nPages; i++) {
      const ws = widths[(i - 1) % widths.length];
      html += `
        <div class="layer page" data-leaf="${i}" data-dp-clip-ok="1" aria-hidden="true">
          <div class="page-head">${book.chapter}</div>
          <div class="page-lines">
            ${ws.map((w) => `<span class="page-line" style="width:${w}"></span>`).join("")}
          </div>
          <div class="page-foot">
            <span>${book.title}</span>
            <span>0${i}</span>
          </div>
          <div class="page-shade"></div>
        </div>
      `;
    }
    return html;
  }

  _render() {
    this._stopRaf();
    this._cards = [];
    const variant = this.variant;
    const nPages = this.pageCount;
    const isDark = this.getAttribute("theme") === "dark";

    const itemsHtml = BOOK_DATA.map((book, idx) => {
      const style = variant === "showcase" ? book.defaultStyle : variant;
      const clothBg = isDark ? book.clothBgDark : book.clothBg;
      const styleAttr =
        style === "cloth"
          ? `style="--_cloth-bg:${clothBg};--_cloth-back:${book.clothBack};--_cloth-ink:${book.clothInk};--_cloth-accent:${book.clothAccent};"`
          : "";
      return `
        <div class="book-wrap">
          <button
            type="button"
            class="book-hit"
            data-index="${idx}"
            data-style="${style}"
            aria-label="${book.title}（${STYLE_LABELS[style]}），悬停、聚焦或点击翻开内页"
            aria-expanded="false"
            ${styleAttr}
          >
            <div class="shadow-layer shadow-rest" aria-hidden="true">
              <div class="sh-ambient-rest"></div>
              <div class="sh-contact-rest"></div>
            </div>
            <div class="shadow-layer shadow-open" aria-hidden="true">
              <div class="sh-ambient-open"></div>
              <div class="sh-contact-open"></div>
            </div>
            <div class="book-body" aria-hidden="true">
              <div class="layer back-board" data-dp-clip-ok="1"></div>
              ${this._pagesHtml(book, nPages)}
              <div class="layer cover" data-leaf="0" data-dp-clip-ok="1">
                ${this._coverHtml(book, style)}
              </div>
            </div>
          </button>
          <span class="style-tag" data-tag-index="${idx}">
            <span class="style-dot" aria-hidden="true"></span>
            <span>${STYLE_LABELS[style]}</span>
          </span>
        </div>
      `;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shelf" role="list" aria-label="3D 翻页书本卡片组">
        ${itemsHtml}
      </div>
    `;

    const hits = [...this.shadowRoot.querySelectorAll(".book-hit")];
    hits.forEach((hit, idx) => {
      const style = hit.dataset.style;
      const coverEl = hit.querySelector('.layer.cover');
      const pageEls = [...hit.querySelectorAll('.layer.page')];
      const shadeEls = pageEls.map((p) => p.querySelector(".page-shade"));
      const restShadow = hit.querySelector(".shadow-rest");
      const openShadow = hit.querySelector(".shadow-open");
      const tagEl = this.shadowRoot.querySelector(`[data-tag-index="${idx}"]`);

      const leaves = [coverEl, ...pageEls].map((el, n) => ({
        el,
        shadeEl: n > 0 ? shadeEls[n - 1] : null,
        n,
        z: (nPages + 1 - n) * 0.6,
        angle: 0,
        vel: 0,
        target: 0,
        pendingTarget: 0,
        activateAt: 0,
        lastTransform: "",
        lastShade: "",
      }));

      const card = {
        idx,
        book: BOOK_DATA[idx],
        style,
        hit,
        tagEl,
        restShadow,
        openShadow,
        leaves,
        hovered: false,
        focused: false,
        pinned: false,
        demoOpen: false,
        isOpen: false,
        shadowO: 0,
        shadowV: 0,
        shadowTarget: 0,
        lastRestOp: "",
        lastOpenOp: "",
        lastOpenTf: "",
      };

      // 初始化静止层 Z 偏移，防 3D 深度打架
      for (const leaf of leaves) {
        const tf = `translateZ(${leaf.z.toFixed(2)}px)`;
        leaf.el.style.transform = tf;
        leaf.lastTransform = tf;
      }

      const finePointer = () =>
        typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;

      hit.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        if (!finePointer() && e.pointerType !== "mouse") return;
        card.hovered = true;
        this._syncCardOpen(card);
      });

      hit.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "touch") return;
        card.hovered = false;
        this._syncCardOpen(card);
      });

      hit.addEventListener("focus", () => {
        card.focused = true;
        this._syncCardOpen(card);
      });

      hit.addEventListener("blur", () => {
        card.focused = false;
        this._syncCardOpen(card);
      });

      hit.addEventListener("click", () => {
        card.pinned = !card.pinned;
        if (card.tagEl) {
          if (card.pinned) card.tagEl.setAttribute("data-pinned", "1");
          else card.tagEl.removeAttribute("data-pinned");
        }
        this._syncCardOpen(card);
        this.dispatchEvent(
          new CustomEvent("dp-select", {
            bubbles: true,
            composed: true,
            detail: { index: idx, title: card.book.title, style, pinned: card.pinned },
          })
        );
      });

      this._cards.push(card);
    });
  }

  _syncClothPalette() {
    const isDark = this.getAttribute("theme") === "dark";
    for (const card of this._cards) {
      if (card.style === "cloth") {
        card.hit.style.setProperty("--_cloth-bg", isDark ? card.book.clothBgDark : card.book.clothBg);
      }
    }
  }

  _syncReducedStates() {
    for (const card of this._cards) {
      this._applyCardTargets(card, card.isOpen);
    }
  }

  _syncCardOpen(card) {
    const nextOpen = card.hovered || card.focused || card.pinned || card.demoOpen;
    if (nextOpen === card.isOpen) return;
    card.isOpen = nextOpen;
    card.hit.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    this._applyCardTargets(card, nextOpen);
    this.dispatchEvent(
      new CustomEvent("dp-open", {
        bubbles: true,
        composed: true,
        detail: { index: card.idx, title: card.book.title, style: card.style, open: nextOpen },
      })
    );
  }

  _applyCardTargets(card, open) {
    const reduced = this._isReducedMotion();
    const nPages = card.leaves.length - 1;
    const A = this.maxAngle;
    const now = performance.now();

    if (reduced) {
      for (const leaf of card.leaves) {
        leaf.angle = 0;
        leaf.vel = 0;
        leaf.target = 0;
        leaf.pendingTarget = 0;
        leaf.activateAt = 0;
        const lift = leaf.n === 0 && open ? "translate3d(0, -2px, 0) " : "";
        const tf = `${lift}translateZ(${leaf.z.toFixed(2)}px)`;
        if (tf !== leaf.lastTransform) {
          leaf.el.style.transform = tf;
          leaf.lastTransform = tf;
        }
        if (leaf.shadeEl && leaf.lastShade !== "0") {
          leaf.shadeEl.style.opacity = "0";
          leaf.lastShade = "0";
        }
      }
      card.shadowO = card.shadowTarget = open ? 1 : 0;
      card.shadowV = 0;
      this._writeShadow(card, card.shadowO);
      return;
    }

    // 展开：封面先动，内页错开 28ms * n；合上：最里层先合，延迟 28ms * (N - n)
    for (const leaf of card.leaves) {
      const targetAngle = open ? A * Math.pow(0.7, leaf.n) : 0;
      const delayMs = open ? 28 * leaf.n : 28 * (nPages - leaf.n);
      if (delayMs > 0) {
        leaf.pendingTarget = targetAngle;
        leaf.activateAt = now + delayMs;
      } else {
        leaf.target = leaf.pendingTarget = targetAngle;
        leaf.activateAt = 0;
      }
    }
    card.shadowTarget = open ? 1 : 0;
    this._startRaf();
  }

  _startRaf() {
    if (this._rafId) return;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  _stopRaf() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  _writeShadow(card, o) {
    const restOp = (1 - o).toFixed(3);
    const openOp = o.toFixed(3);
    const dy = (o * 12).toFixed(2);
    const sx = (1 + o * 0.04).toFixed(4);
    const openTf = `translate3d(0, ${dy}px, 0) scaleX(${sx})`;

    if (restOp !== card.lastRestOp) {
      card.restShadow.style.opacity = restOp;
      card.lastRestOp = restOp;
    }
    if (openOp !== card.lastOpenOp) {
      card.openShadow.style.opacity = openOp;
      card.lastOpenOp = openOp;
    }
    if (openTf !== card.lastOpenTf) {
      card.openShadow.style.transform = openTf;
      card.lastOpenTf = openTf;
    }
  }

  _stepAll(now) {
    this._rafId = 0;
    const dt = Math.min(0.032, Math.max(0.004, (now - this._lastTime) / 1000));
    this._lastTime = now;

    const hinge = this.hinge;
    const leafK = 240;
    const leafD = 2 * 0.86 * Math.sqrt(leafK);
    const shadowK = 200;
    const shadowD = 2 * 0.9 * Math.sqrt(shadowK);
    let anyActive = false;

    for (const card of this._cards) {
      let cardMoving = false;

      for (const leaf of card.leaves) {
        if (leaf.activateAt > 0) {
          if (now >= leaf.activateAt) {
            leaf.target = leaf.pendingTarget;
            leaf.activateAt = 0;
          } else {
            cardMoving = true;
          }
        }

        const acc = (leaf.target - leaf.angle) * leafK - leaf.vel * leafD;
        leaf.vel += acc * dt;
        leaf.angle += leaf.vel * dt;

        const done =
          leaf.activateAt === 0 &&
          Math.abs(leaf.target - leaf.angle) < 0.04 &&
          Math.abs(leaf.vel) < 0.08;

        if (done) {
          leaf.angle = leaf.target;
          leaf.vel = 0;
        } else {
          cardMoving = true;
        }

        const deg = Math.abs(leaf.angle) < 0.02 ? 0 : leaf.angle;
        let rot = "";
        if (deg !== 0) {
          if (hinge === "right") rot = ` rotateY(${deg.toFixed(2)}deg)`;
          else if (hinge === "top") rot = ` rotateX(${deg.toFixed(2)}deg)`;
          else rot = ` rotateY(${(-deg).toFixed(2)}deg)`;
        }
        const tf = `translateZ(${leaf.z.toFixed(2)}px)${rot}`;
        if (tf !== leaf.lastTransform) {
          leaf.el.style.transform = tf;
          leaf.lastTransform = tf;
        }
      }

      // 逐页夹角遮影：gap 刚掀开时最深，张开后逐渐受光变亮
      for (let i = 1; i < card.leaves.length; i++) {
        const front = card.leaves[i - 1];
        const curr = card.leaves[i];
        const gap = Math.max(0, front.angle - curr.angle);
        const shade = clamp(gap / 6, 0, 1) * Math.max(0, 1 - gap / 30);
        const shadeStr = shade < 0.004 ? "0" : shade.toFixed(3);
        if (curr.shadeEl && shadeStr !== curr.lastShade) {
          curr.shadeEl.style.opacity = shadeStr;
          curr.lastShade = shadeStr;
        }
      }

      // 预模糊投影交叉淡化弹簧
      const sAcc = (card.shadowTarget - card.shadowO) * shadowK - card.shadowV * shadowD;
      card.shadowV += sAcc * dt;
      card.shadowO = clamp(card.shadowO + card.shadowV * dt, 0, 1);

      const shadowDone =
        Math.abs(card.shadowTarget - card.shadowO) < 0.002 && Math.abs(card.shadowV) < 0.01;
      if (shadowDone) {
        card.shadowO = card.shadowTarget;
        card.shadowV = 0;
      } else {
        cardMoving = true;
      }

      this._writeShadow(card, card.shadowO);
      if (cardMoving) anyActive = true;
    }

    if (anyActive) {
      this._rafId = requestAnimationFrame(this._tick);
    }
  }

  async replay() {
    const token = ++this._replayToken;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const c of this._cards) {
      c.pinned = false;
      c.demoOpen = false;
      c.tagEl?.removeAttribute("data-pinned");
      this._syncCardOpen(c);
    }
    await wait(240);
    for (const c of this._cards) {
      if (token !== this._replayToken) return;
      c.demoOpen = true;
      this._syncCardOpen(c);
      await wait(780);
      if (token !== this._replayToken) return;
      c.demoOpen = false;
      this._syncCardOpen(c);
      await wait(260);
    }
  }
}

if (!customElements.get("dp-book-flip-cards")) {
  customElements.define("dp-book-flip-cards", DpBookFlipCards);
}
