// dp-stream-text.js — 零依赖原生自定义组件（AI 答案逐词流式输出 + 过程收起摘要）
// 答案按词淡入（中文自动走 Intl.Segmenter），行内芯片、代码与链接作为原子块整体呈现；
// 块内首词到达时才占位，生成结束后整串思考步骤折叠成一行模糊淡入的摘要并显示来源叠片。
//
// 属性：
//   layout:          "card" | "minimal"        （默认 card；minimal 去掉卡片壳与底部操作栏）
//   theme:           "light" | "dark"          （默认 light）
//   token-fade:      每词淡入时长，默认 180ms  （同步 --tok-fade）
//   stream-duration: 整段流出时长，默认 1400ms
//   summary-blur:    摘要淡入模糊，默认 5px    （同步 --sum-blur）
//   working-label:   生成中文案，默认 "正在整理答案"
//   summary:         完成后的摘要文案
//   reduced-motion:  减弱动效（布尔属性）
//
// JS 属性：steps、blocks、summary、sources、streamDuration
// 方法：replay()、finish()
// 事件：
//   dp-stream-done    detail: { tokenCount, duration }
//   dp-trace-toggle   detail: { open }
//   dp-copy           detail: { text }
//   dp-feedback       detail: { value: "up" | "down" | null }

const DEFAULT_SOURCE_ICONS = {
  chat: {
    color: "#6a87b5",
    svg: '<path d="M3.3 3.3h5.4a.8.8 0 0 1 .8.8v3a.8.8 0 0 1-.8.8H5.6L4.1 9.2V7.9h-.8a.8.8 0 0 1-.8-.8v-3a.8.8 0 0 1 .8-.8z" fill="#fff"/>',
  },
  notes: {
    color: "#84a065",
    svg: '<path d="M3.6 4h4.8M3.6 6h4.8M3.6 8h2.8" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>',
  },
  mail: {
    color: "#c9725f",
    svg: '<rect x="2.7" y="3.5" width="6.6" height="5" rx=".9" fill="none" stroke="#fff" stroke-width="1"/><path d="m3 4 3 2.3L9 4" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>',
  },
  code: {
    color: "var(--_ic-code)",
    svg: '<g fill="none" stroke="#fff" stroke-width="1"><circle cx="4.3" cy="3.6" r=".9"/><circle cx="4.3" cy="8.4" r=".9"/><circle cx="7.8" cy="5.2" r=".9"/><path d="M4.3 4.5v3M7.8 6.1c0 1-1 1.4-2.6 1.7"/></g>',
  },
  issue: {
    color: "#8a78c0",
    svg: '<circle cx="6" cy="6" r="3" fill="none" stroke="#fff" stroke-width="1"/><path d="m4.7 6 .9.9 1.7-1.8" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  doc: {
    color: "#5f8c8a",
    svg: '<path d="M3.7 2.8h3.3l1.7 1.7v4.7H3.7ZM4.9 5.9h2.4M4.9 7.5h1.8" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
};

const STEP_ICONS = {
  search:
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="6.2" cy="6.2" r="3.9"/><path d="m9.2 9.2 2.6 2.6"/></svg>',
  read:
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 1.8h4.7l2.8 2.8v7.1a.6.6 0 0 1-.6.6H3.5a.6.6 0 0 1-.6-.6V2.4a.6.6 0 0 1 .6-.6z"/><path d="M8 1.8v3h3M5 7.4h4M5 9.6h3"/></svg>',
  write:
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path class="wave" d="M2.5 9.5c1.5-2 2.5-2 3 0s1.8 2 3.2 0 1.8-1.8 2.8-.6"/></svg>',
};

const COPY_SVG =
  '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="4.5" y="4.5" width="7" height="7" rx="1.5"/><path d="M9.5 4.5V3.5a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1"/></svg>';
const CHECK_SVG =
  '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 7.5 2.4 2.4 4.8-5.4"/></svg>';

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 400px;
  --_tok-fade: var(--tok-fade, 180ms);
  --_sum-blur: var(--sum-blur, 5px);
  --_ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_icon-muted: var(--dp-muted, #b4b4b0);
  --_live: var(--dp-accent, #2558e8);
  --_accent: var(--dp-accent, #2558e8);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.085));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --_wash-active: color-mix(in srgb, var(--dp-ink, #17181a) 8%, transparent);
  --_chip-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.042));
  --_chip-border: var(--dp-line, rgba(23, 24, 26, 0.07));
  --_code-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --_link-line: color-mix(in srgb, var(--dp-accent, #2558e8) 42%, transparent);
  --_ring: var(--dp-surface, #ffffff);
  --_focus: var(--dp-accent, #2558e8);
  --_radius: var(--stream-radius, var(--dp-radius, 20px));
  --_chip-radius: min(var(--dp-radius, 6px), 8px);
  --_ic-code: #2f3033;
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_ink: var(--dp-ink, #ecece8);
  --_ink-2: var(--dp-ink-2, #d0d0ca);
  --_muted: var(--dp-muted, #8b8b85);
  --_icon-muted: var(--dp-muted, #696a70);
  --_live: var(--dp-accent, #5b8cff);
  --_accent: var(--dp-accent, #5b8cff);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_wash-active: rgba(255, 255, 255, 0.11);
  --_chip-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_chip-border: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_code-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.085));
  --_link-line: color-mix(in srgb, var(--dp-accent, #5b8cff) 48%, transparent);
  --_ring: var(--dp-surface, #1c1d21);
  --_focus: var(--dp-accent, #5b8cff);
  --_ic-code: #4d515c;
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);
}

:host([layout="minimal"]) {
  --_ring: var(--stream-ring, #f1f1f0);
}
:host([layout="minimal"][theme="dark"]) {
  --_ring: var(--stream-ring, #131417);
}

* { box-sizing: border-box; }

.surface {
  background: var(--_surface);
  border-radius: var(--_radius);
  box-shadow: var(--stream-shadow, var(--_shadow));
  padding: 16px 20px 18px;
  min-height: var(--stream-min-height, 0);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 14px;
  line-height: 1.55;
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([layout="minimal"]) .surface {
  background: transparent;
  box-shadow: none;
  border-radius: 0;
  padding: 4px 2px;
  min-height: 0;
}

.hd {
  appearance: none;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  max-width: 100%;
  margin-left: -4px;
  padding: 0 6px 0 4px;
  border-radius: 8px;
  font-family: inherit;
  font-weight: 400;
  font-size: 13px;
  line-height: 1;
  color: var(--_muted);
  white-space: nowrap;
  cursor: pointer;
  text-align: left;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease;
}

@media (hover: hover) and (pointer: fine) {
  button.hd:hover {
    background: var(--_wash);
  }
}
button.hd:active {
  background: var(--_wash-active);
}
button.hd:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 0;
}

.ic {
  width: 14px;
  height: 14px;
  flex: none;
  display: grid;
  place-items: center;
  color: var(--_icon-muted);
}

.ic svg {
  width: 14px;
  height: 14px;
  display: block;
}

.ic .wave {
  stroke-dasharray: 18;
  stroke-dashoffset: 18;
  animation: dp-st-wave 1.1s linear infinite;
}

@keyframes dp-st-wave {
  0% { stroke-dashoffset: 18; }
  50% { stroke-dashoffset: 0; }
  100% { stroke-dashoffset: -18; }
}

.lbl {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.lbl .tail {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chev {
  width: 12px;
  height: 12px;
  flex: none;
  color: var(--_icon-muted);
  transition: transform 250ms var(--_ease);
}

.trace.open > .hd .chev {
  transform: rotate(90deg);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 6px 0 4px;
  flex: none;
  border-radius: var(--_chip-radius);
  background: var(--_chip-bg);
  box-shadow: inset 0 0 0 0.5px var(--_chip-border);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}

.src {
  width: 12px;
  height: 12px;
  flex: none;
  display: block;
}

.trace > .hd .ic {
  color: var(--_live);
}

.trace > .hd .lbl > .v {
  color: var(--_ink);
}

.trace.run > .hd .lbl {
  --_band: linear-gradient(90deg, #000 0, #000 38%, rgba(0, 0, 0, 0.28) 50%, #000 62%, #000 100%);
  -webkit-mask-image: var(--_band);
  mask-image: var(--_band);
  -webkit-mask-size: 260% 100%;
  mask-size: 260% 100%;
  animation: dp-st-sweep 1.5s linear infinite;
}

@keyframes dp-st-sweep {
  from { -webkit-mask-position: 100% 0; mask-position: 100% 0; }
  to { -webkit-mask-position: 0% 0; mask-position: 0% 0; }
}

.trace.summary > .hd .lbl > span {
  color: var(--_muted);
}

.trace.summary > .hd .ic {
  display: none;
}

.stack {
  display: inline-flex;
  align-items: center;
  margin-left: 4px;
  flex: none;
}

.stack .src {
  margin-left: -3px;
  border-radius: 3px;
  box-shadow: 0 0 0 1.5px var(--_ring);
}

.stack .src:first-child {
  margin-left: 0;
}

.blurin {
  animation: dp-st-blurin 500ms var(--_ease);
}

@keyframes dp-st-blurin {
  from {
    opacity: 0;
    filter: blur(var(--_sum-blur));
  }
  to {
    opacity: 1;
    filter: none;
  }
}

.fold {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 340ms var(--_ease), opacity 340ms var(--_ease);
}

.trace.open > .fold {
  grid-template-rows: 1fr;
  opacity: 1;
}

.fold > .in {
  overflow: hidden;
  min-height: 0;
}

.kids {
  margin: 4px 0 2px 6px;
  padding-left: 16px;
  border-left: 1px solid var(--_hair);
}

.kids .step-row {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  font-size: 13px;
  color: var(--_muted);
  white-space: nowrap;
}

/* 答案流式区域：每词淡入，块内首词到达才占位 */
.answer {
  margin-top: 12px;
  font-size: 14px;
  line-height: 22px;
  color: var(--_ink);
}

.answer h4 {
  margin: 12px 0 4px;
  font-size: 13px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
}

.answer h4:first-child {
  margin-top: 0;
}

.answer p {
  margin: 6px 0;
}

.answer ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.answer li {
  position: relative;
  padding-left: 16px;
  margin: 4px 0;
}

.answer li::before {
  content: "";
  position: absolute;
  left: 4px;
  top: 9px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--_ink);
}

.answer code {
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-weight: 500;
  font-size: 12px;
  line-height: 1;
  background: var(--_code-bg);
  color: var(--_ink);
  padding: 2px 5px;
  border-radius: 4px;
}

.answer a {
  color: var(--_ink);
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-color: var(--_link-line);
  transition: text-decoration-color 120ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .answer a:hover {
    text-decoration-color: var(--_ink);
  }
}

.answer a:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
  border-radius: 2px;
}

.answer .chip {
  height: 18px;
  font-size: 12px;
  padding: 0 5px 0 3px;
  margin-left: 4px;
  vertical-align: 1px;
}

.answer .chip .src {
  width: 11px;
  height: 11px;
}

.answer .nb {
  white-space: nowrap;
}

.tok {
  opacity: 0;
  transition: opacity var(--_tok-fade) linear;
}

.tok.on {
  opacity: 1;
}

@starting-style {
  .tok.on {
    opacity: 0;
  }
}

.answer h4:not(:has(.tok.on)),
.answer li:not(:has(.tok.on)),
.answer ul:not(:has(.tok.on)),
.answer p:not(:has(.tok.on)) {
  display: none;
}

.foot {
  display: flex;
  gap: 4px;
  margin: 12px 0 0 -6px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 300ms ease;
}

.foot.on {
  opacity: 1;
  pointer-events: auto;
}

:host([layout="minimal"]) .foot {
  display: none;
}

.foot button {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--_muted);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 120ms ease,
    color 120ms ease,
    transform 100ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .foot button:hover {
    background: var(--_wash);
    color: var(--_ink-2);
  }
}

.foot button:active:not(:focus-visible) {
  transform: scale(0.97);
}

.foot button:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 0;
}

.foot button[aria-pressed="true"],
.foot button.copied {
  color: var(--_accent);
}

.foot svg {
  width: 14px;
  height: 14px;
  display: block;
}

:host([reduced-motion]) .trace.run > .hd .lbl {
  animation: none;
  -webkit-mask-image: none;
  mask-image: none;
}
:host([reduced-motion]) .ic .wave {
  animation: none;
  stroke-dasharray: none;
  stroke-dashoffset: 0;
}
:host([reduced-motion]) .blurin {
  animation: dp-st-fadein 240ms ease;
}
:host([reduced-motion]) .fold {
  transition: opacity 180ms ease;
}
:host([reduced-motion]) .foot button:active {
  transform: none;
}

@keyframes dp-st-fadein {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .trace.run > .hd .lbl {
    animation: none;
    -webkit-mask-image: none;
    mask-image: none;
  }
  .ic .wave {
    animation: none;
    stroke-dasharray: none;
    stroke-dashoffset: 0;
  }
  .blurin {
    animation: dp-st-fadein 240ms ease;
  }
  .fold {
    transition: opacity 180ms ease;
  }
  .foot button:active {
    transform: none;
  }
}
`;

const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("zh", { granularity: "word" })
    : null;

function splitWords(text) {
  if (!text) return [];
  if (segmenter) return [...segmenter.segment(text)].map((s) => s.segment);
  return String(text).split(/(\s+)/);
}

function makeSourceSvg(src, icons = DEFAULT_SOURCE_ICONS) {
  const key = typeof src === "string" ? src : src?.icon || src?.key || "";
  const preset = icons[key] || DEFAULT_SOURCE_ICONS[key];
  const color = (typeof src === "object" && src?.color) || preset?.color || "#6a87b5";
  const inner =
    (typeof src === "object" && src?.svg) ||
    preset?.svg ||
    '<circle cx="6" cy="6" r="2.5" fill="#fff"/>';
  const wrap = document.createElement("span");
  wrap.innerHTML = `<svg class="src" viewBox="0 0 12 12" aria-hidden="true"><rect width="12" height="12" rx="3" fill="${color}"/>${inner}</svg>`;
  return wrap.firstElementChild;
}

function makeChipEl(chip, icons = DEFAULT_SOURCE_ICONS) {
  const key = typeof chip === "string" ? chip : chip?.icon || chip?.key || "";
  const preset = icons[key] || DEFAULT_SOURCE_ICONS[key];
  const label = (typeof chip === "object" && chip?.label) || preset?.label || String(chip ?? "");
  const span = document.createElement("span");
  span.className = "chip";
  span.append(makeSourceSvg(chip, icons), document.createTextNode(label));
  return span;
}

export class DpStreamText extends HTMLElement {
  static registerSourceIcons(map) {
    if (map && typeof map === "object") Object.assign(DEFAULT_SOURCE_ICONS, map);
  }
  static observedAttributes = [
    "layout",
    "theme",
    "token-fade",
    "stream-duration",
    "summary-blur",
    "working-label",
    "summary",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._steps = [];
    this._blocks = [];
    this._sources = [];
    this._sourceIcons = null;
    this._summary = "";
    this._streamDur = 1400;
    this._timers = [];
    this._tokens = [];
    this._copyTimer = 0;
    this._userToggled = false;
    this._feedback = null;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <article class="surface" part="surface">
        <div class="trace" part="trace">
          <button class="hd" part="header" type="button" aria-expanded="true" aria-controls="fold">
            <span class="ic" aria-hidden="true"></span>
            <span class="lbl" role="status" aria-live="polite"></span>
            <svg class="chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4.5 2.5 8 6l-3.5 3.5"/>
            </svg>
          </button>
          <div class="fold" id="fold" part="steps">
            <div class="in"><div class="kids"></div></div>
          </div>
        </div>
        <div class="answer" part="answer"></div>
        <div class="foot" part="actions">
          <button type="button" class="act-copy" aria-label="复制答案">${COPY_SVG}</button>
          <button type="button" class="act-up" aria-label="有帮助" aria-pressed="false">
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5 7 5.5l3 3"/></svg>
          </button>
          <button type="button" class="act-down" aria-label="没帮助" aria-pressed="false">
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5 7 8.5l3-3"/></svg>
          </button>
        </div>
      </article>
    `;

    this._trace = root.querySelector(".trace");
    this._hd = root.querySelector(".hd");
    this._ic = root.querySelector(".ic");
    this._lbl = root.querySelector(".lbl");
    this._kids = root.querySelector(".kids");
    this._answer = root.querySelector(".answer");
    this._foot = root.querySelector(".foot");
    this._copyBtn = root.querySelector(".act-copy");
    this._upBtn = root.querySelector(".act-up");
    this._downBtn = root.querySelector(".act-down");

    this._hd.addEventListener("click", () => {
      this._userToggled = true;
      const open = !this._trace.classList.contains("open");
      this._trace.classList.toggle("open", open);
      this._hd.setAttribute("aria-expanded", String(open));
      this.dispatchEvent(
        new CustomEvent("dp-trace-toggle", {
          bubbles: true,
          composed: true,
          detail: { open },
        })
      );
    });

    this._copyBtn.addEventListener("click", () => {
      const text = this._answer.innerText.trim();
      navigator.clipboard?.writeText(text).catch(() => {});
      this._copyBtn.innerHTML = CHECK_SVG;
      this._copyBtn.classList.add("copied");
      clearTimeout(this._copyTimer);
      this._copyTimer = setTimeout(() => {
        this._copyBtn.innerHTML = COPY_SVG;
        this._copyBtn.classList.remove("copied");
      }, 1200);
      this.dispatchEvent(
        new CustomEvent("dp-copy", {
          bubbles: true,
          composed: true,
          detail: { text },
        })
      );
    });

    const toggleFeedback = (val) => {
      this._feedback = this._feedback === val ? null : val;
      this._upBtn.setAttribute("aria-pressed", String(this._feedback === "up"));
      this._downBtn.setAttribute("aria-pressed", String(this._feedback === "down"));
      this.dispatchEvent(
        new CustomEvent("dp-feedback", {
          bubbles: true,
          composed: true,
          detail: { value: this._feedback },
        })
      );
    };
    this._upBtn.addEventListener("click", () => toggleFeedback("up"));
    this._downBtn.addEventListener("click", () => toggleFeedback("down"));
  }

  get sourceIcons() {
    return this._sourceIcons ? { ...DEFAULT_SOURCE_ICONS, ...this._sourceIcons } : { ...DEFAULT_SOURCE_ICONS };
  }
  set sourceIcons(map) {
    this._sourceIcons = map && typeof map === "object" ? { ...map } : null;
  }

  get steps() {
    return this._steps;
  }
  set steps(list) {
    this._steps = Array.isArray(list) ? list : [];
    this._renderSteps();
  }

  get blocks() {
    return this._blocks;
  }
  set blocks(list) {
    this._blocks = Array.isArray(list) ? list : [];
    if (this.isConnected) this.replay();
  }

  get sources() {
    return this._sources;
  }
  set sources(list) {
    this._sources = Array.isArray(list) ? list : [];
  }

  get summary() {
    return this._summary || this.getAttribute("summary") || "";
  }
  set summary(val) {
    this._summary = val == null ? "" : String(val);
  }

  get streamDuration() {
    return this._streamDur;
  }
  set streamDuration(v) {
    const n = parseFloat(v);
    if (Number.isFinite(n) && n >= 0) this._streamDur = n;
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._blocks.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (Array.isArray(data.steps)) this._steps = data.steps;
        if (Array.isArray(data.blocks)) this._blocks = data.blocks;
        if (Array.isArray(data.sources)) this._sources = data.sources;
        if (typeof data.summary === "string") this._summary = data.summary;
        if (typeof data.workingLabel === "string" && !this.hasAttribute("working-label")) {
          this.setAttribute("working-label", data.workingLabel);
        }
      } catch {}
    }

    this._syncProps();
    this._renderSteps();
    if (this._blocks.length) this.replay();
  }

  disconnectedCallback() {
    this._clearTimers();
    clearTimeout(this._copyTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
  }

  _clearTimers() {
    this._timers.forEach(clearTimeout);
    this._timers = [];
  }

  _syncProps() {
    const tokFade = this.getAttribute("token-fade");
    if (tokFade !== null && tokFade !== "") {
      this.style.setProperty("--tok-fade", /^\d+(\.\d+)?$/.test(tokFade) ? `${tokFade}ms` : tokFade);
    } else {
      this.style.removeProperty("--tok-fade");
    }

    const sumBlur = this.getAttribute("summary-blur");
    if (sumBlur !== null && sumBlur !== "") {
      this.style.setProperty("--sum-blur", /^\d+(\.\d+)?$/.test(sumBlur) ? `${sumBlur}px` : sumBlur);
    } else {
      this.style.removeProperty("--sum-blur");
    }

    const dur = this.getAttribute("stream-duration");
    if (dur !== null && dur !== "") {
      const n = parseFloat(dur);
      if (Number.isFinite(n) && n >= 0) this._streamDur = n;
    } else {
      this._streamDur = 1400;
    }
  }

  _renderSteps() {
    this._kids.replaceChildren();
    this._steps.forEach((step) => {
      const row = document.createElement("div");
      row.className = "step-row";

      const ic = document.createElement("span");
      ic.className = "ic";
      ic.innerHTML = STEP_ICONS[step.kind] || STEP_ICONS.read;

      const lbl = document.createElement("span");
      lbl.className = "lbl";
      if (step.verb) {
        const v = document.createElement("span");
        v.className = "v";
        v.textContent = step.verb;
        lbl.append(v);
      }
      if (step.source) lbl.append(makeChipEl(step.source, this._sourceIcons || DEFAULT_SOURCE_ICONS));
      if (step.tail) {
        const tail = document.createElement("span");
        tail.className = "tail";
        tail.textContent = step.tail;
        lbl.append(tail);
      }

      row.append(ic, lbl);
      this._kids.append(row);
    });
  }

  _appendParts(container, parts) {
    const list = Array.isArray(parts) ? parts : [String(parts ?? "")];
    for (let i = 0; i < list.length; i++) {
      const part = list[i];
      const next = list[i + 1];

      if (typeof part === "string") {
        let text = part;
        let boundPunct = "";
        if (next && typeof next === "object" && next.type === "chip") {
          const m = text.match(/([。，；])$/);
          if (m) {
            boundPunct = m[1];
            text = text.slice(0, -1);
          }
        }

        for (const w of splitWords(text)) {
          if (w.trim()) {
            const span = document.createElement("span");
            span.className = "tok";
            span.textContent = w;
            container.append(span);
          } else {
            container.append(document.createTextNode(w));
          }
        }

        if (boundPunct) {
          const tok = document.createElement("span");
          tok.className = "tok nb";
          tok.append(document.createTextNode(boundPunct), makeChipEl(next, this._sourceIcons || DEFAULT_SOURCE_ICONS));
          container.append(tok);
          i++;
        }
      } else if (part && typeof part === "object") {
        const tok = document.createElement("span");
        tok.className = "tok nb";
        if (part.type === "chip") {
          tok.append(makeChipEl(part, this._sourceIcons || DEFAULT_SOURCE_ICONS));
        } else if (part.type === "code") {
          const code = document.createElement("code");
          code.textContent = part.text ?? "";
          tok.append(code);
        } else if (part.type === "link") {
          const a = document.createElement("a");
          a.textContent = part.text ?? part.href ?? "";
          a.href = part.href || "#";
          if (!part.href || part.href === "#") {
            a.addEventListener("click", (e) => e.preventDefault());
          }
          tok.append(a);
        }
        container.append(tok);
      }
    }
  }

  _buildAnswer() {
    this._answer.replaceChildren();
    let ul = null;
    for (const block of this._blocks) {
      if (block.type === "heading") {
        ul = null;
        const h = document.createElement("h4");
        this._appendParts(h, block.parts ?? block.text ?? "");
        this._answer.append(h);
      } else if (block.type === "paragraph") {
        ul = null;
        const p = document.createElement("p");
        this._appendParts(p, block.parts ?? block.text ?? "");
        this._answer.append(p);
      } else {
        if (!ul) {
          ul = document.createElement("ul");
          this._answer.append(ul);
        }
        const li = document.createElement("li");
        this._appendParts(li, block.parts ?? block.text ?? "");
        ul.append(li);
      }
    }
    this._tokens = [...this._answer.querySelectorAll(".tok")];
  }

  _setHeader(iconKey, nodes, animClass) {
    this._ic.innerHTML = STEP_ICONS[iconKey] || "";
    this._lbl.replaceChildren(...nodes);
    this._lbl.classList.remove("blurin");
    void this._lbl.offsetWidth;
    if (animClass) this._lbl.classList.add(animClass);
  }

  _showSummary() {
    this._trace.classList.remove("run");
    this._trace.classList.add("summary");
    if (!this._userToggled) {
      this._trace.classList.remove("open");
      this._hd.setAttribute("aria-expanded", "false");
    }

    const nodes = [];
    const sumSpan = document.createElement("span");
    sumSpan.textContent = this.summary || `已完成 ${this._steps.length} 个步骤`;
    nodes.push(sumSpan);

    if (this._sources.length) {
      const stack = document.createElement("span");
      stack.className = "stack";
      this._sources.forEach((s) => stack.append(makeSourceSvg(s, this._sourceIcons || DEFAULT_SOURCE_ICONS)));
      nodes.push(stack);
    }

    this._setHeader("", nodes, "blurin");
    this._foot.classList.add("on");
    this.dispatchEvent(
      new CustomEvent("dp-stream-done", {
        bubbles: true,
        composed: true,
        detail: { tokenCount: this._tokens.length, duration: this._streamDur },
      })
    );
  }

  finish() {
    this._clearTimers();
    if (!this._tokens.length) this._buildAnswer();
    this._tokens.forEach((t) => t.classList.add("on"));
    this._showSummary();
  }

  replay() {
    this._clearTimers();
    this._userToggled = false;
    this._feedback = null;
    this._upBtn.setAttribute("aria-pressed", "false");
    this._downBtn.setAttribute("aria-pressed", "false");

    const hasSteps = this._steps.length > 0;
    this._trace.className = hasSteps ? "trace run open" : "trace run";
    this._hd.setAttribute("aria-expanded", String(hasSteps));
    this._foot.classList.remove("on");

    const working = document.createElement("span");
    working.className = "v";
    working.textContent = this.getAttribute("working-label") || "正在整理答案";
    this._setHeader("write", [working], "");

    this._buildAnswer();
    const n = this._tokens.length;
    if (!n) return;

    const start = 560;
    const dur = this._streamDur;
    this._tokens.forEach((tok, idx) => {
      this._timers.push(
        setTimeout(() => {
          tok.classList.add("on");
        }, start + (idx * dur) / n)
      );
    });

    this._timers.push(
      setTimeout(() => {
        this._showSummary();
      }, start + dur + 150)
    );
  }
}

if (!customElements.get("dp-stream-text")) {
  customElements.define("dp-stream-text", DpStreamText);
}
