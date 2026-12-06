// dp-citation-glow.js — 零依赖原生自定义组件（引用互亮）
// 正文流式输出到引用序号 [1] 时，对应来源打一次同色光晕；
// 悬停或键盘聚焦任一端，正文序号与来源行两端同时点亮；点击触发 dp-citation-select 事件。
//
// 属性：
//   question:      问题标题（可选）
//   answer:        带 [1] [2] 标记的正文文本
//   sources:       来源 JSON 数组 [{ id, title, score }]（也可直接设 JS 属性 el.sources）
//   palette:       "multi" | "mono" | "warm"   （默认 multi）
//   layout:        "card" | "compact"          （默认 card）
//   theme:         "light" | "dark"            （默认 light）
//   ping-duration: 脉冲时长，默认 900ms        （同步 --ping-dur）
//   ping-scale:    脉冲放大倍数，默认 2.2      （同步 --ping-scale）
//   lit-scale:     悬停光晕倍数，默认 1.72     （同步 --lit-scale）
//   lit-opacity:   悬停光晕透明度，默认 0.24   （同步 --lit-opacity）
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：replay()、ping(id)、highlight(id, on)
// 事件：dp-citation-select（detail: { id, source }）

const PALETTES = {
  light: {
    multi: ["var(--dp-accent, #2558e8)", "#8250f0", "#e9395f", "#2fb673", "#ee6f2d"],
    mono: ["var(--dp-accent, #2558e8)"],
    warm: ["#c97a16", "#c4542d", "#5e7d3c", "#a36320", "#9e3b2e"],
  },
  dark: {
    multi: ["var(--dp-accent, #5b8cff)", "#a47cff", "#f55d7c", "#47cc89", "#f58c52"],
    mono: ["var(--dp-accent, #5b8cff)"],
    warm: ["#e89e3c", "#e4724c", "#86ad5c", "#d48b42", "#d96052"],
  },
};

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 380px;
  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #232327);
  --_ink-2: var(--dp-ink-2, #2d2d33);
  --_muted: var(--dp-muted, #8a8a86);
  --_incoming: color-mix(in srgb, var(--dp-muted, #8a8a86) 55%, var(--_surface));
  --_track: var(--dp-surface-subtle, #efeff1);
  --_divider: var(--dp-line, #e6e6e8);
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --_caret: var(--dp-ink, #17181a);
  --_focus: var(--dp-accent, #2558e8);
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
  --_incoming: #4b4c53;
  --_track: var(--dp-surface-subtle, rgba(255, 255, 255, 0.10));
  --_divider: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.06));
  --_caret: var(--dp-ink, #f2f2f0);
  --_focus: var(--dp-accent, #5b8cff);
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);
}

* { box-sizing: border-box; }

.card {
  background: var(--_surface);
  border-radius: var(--cg-radius, var(--dp-radius, 20px));
  box-shadow: var(--cg-shadow, var(--_shadow));
  padding: 18px 18px 14px;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 14px;
  line-height: 1.5;
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

.question {
  font-size: 12px;
  color: var(--_muted);
  margin: 0 0 8px;
}
.question:empty { display: none; }

.answer {
  margin: 0;
  min-height: 78px;
  font-size: 14px;
  line-height: 23px;
  color: var(--_ink);
  isolation: isolate;
}
.answer .w { transition: color 0.32s ease; }
.answer .w.new { color: var(--_incoming); }

.docs {
  list-style: none;
  margin: 12px 0 0;
  padding: 10px 0 0;
  border-top: 1px dashed var(--_divider);
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.doc-btn {
  width: 100%;
  min-height: 30px;
  padding: 0 6px;
  margin: 0 -6px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) 58px 34px;
  column-gap: 10px;
  align-items: center;
  cursor: pointer;
  transition: background-color 140ms ease;
}
@media (hover: hover) and (pointer: fine) {
  .doc-btn:hover {
    background: var(--_wash);
  }
}
.doc-btn.row-lit {
  background: var(--_wash);
}
.doc-btn:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 1px;
}

.name {
  font-family: var(--dp-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-size: 11.5px;
  color: var(--_ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bar {
  height: 4px;
  border-radius: 9px;
  background: var(--_track);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  border-radius: 9px;
  background: var(--h);
}

.score {
  font-family: var(--dp-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--h);
  font-size: 11.5px;
}

/* 紧凑版式：省去相关度进度条，适合侧栏与抽屉 */
:host([layout="compact"]) .docs {
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 12px;
}
:host([layout="compact"]) .docs li {
  max-width: 100%;
}
:host([layout="compact"]) .doc-btn {
  width: auto;
  min-height: 28px;
  margin: 0;
  padding: 0 10px 0 6px;
  border-radius: 999px;
  background: var(--_wash);
  grid-template-columns: 18px minmax(0, 1fr);
  column-gap: 7px;
}
:host([layout="compact"]) .bar,
:host([layout="compact"]) .score {
  display: none;
}

/* 核心机制：序号底下一层同色光环，流式到达时 ping 一次，悬停/聚焦两端同时 lit */
.num {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 17px;
  height: 17px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--h);
  color: #ffffff;
  font: 500 10.5px/1 Inter, sans-serif;
  font-variant-numeric: tabular-nums;
  vertical-align: 1px;
  cursor: pointer;
}
.answer .num { margin: 0 2px; }
.answer .num:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

.num::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--h);
  opacity: 0;
  z-index: -1;
  scale: 1;
  pointer-events: none;
}

.num.pinged::after {
  animation: cg-ping var(--ping-dur, 900ms) cubic-bezier(0.2, 0.7, 0.3, 1) backwards;
}

.num.lit::after {
  opacity: var(--lit-opacity, 0.24);
  scale: var(--lit-scale, 1.72);
  transition: opacity 0.15s ease, scale 0.2s cubic-bezier(0.2, 0.8, 0.3, 1.2);
}

@keyframes cg-ping {
  0% { opacity: 0.5; scale: 1; }
  35% { opacity: 0.34; scale: calc(var(--ping-scale, 2.2) * 0.86); }
  100% { opacity: 0; scale: var(--ping-scale, 2.2); }
}

.answer .num.pop {
  animation: cg-pop 0.3s cubic-bezier(0.2, 1.5, 0.4, 1) both;
}
@keyframes cg-pop {
  from { scale: 0.3; opacity: 0; }
  to { scale: 1; opacity: 1; }
}

.caret {
  display: inline-block;
  width: 5px;
  height: 13px;
  background: var(--_caret);
  margin-left: 3px;
  vertical-align: -1px;
  animation: cg-blink 1s steps(2, jump-none) infinite;
}
@keyframes cg-blink { 50% { opacity: 0.25; } }

:host([reduced-motion]) .num.pinged::after,
:host([reduced-motion]) .answer .num.pop,
:host([reduced-motion]) .caret {
  animation: none !important;
}
:host([reduced-motion]) .answer .w,
:host([reduced-motion]) .num.lit::after {
  transition: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .num.pinged::after,
  .answer .num.pop,
  .caret {
    animation: none !important;
  }
  .answer .w,
  .num.lit::after {
    transition: none !important;
  }
}
`;

function tokenize(text) {
  const out = [];
  const parts = String(text ?? "").split(/(\[\d+\])/g);
  for (const part of parts) {
    const m = part.match(/^\[(\d+)\]$/);
    if (m) {
      out.push(Number(m[1]));
      continue;
    }
    const segs = part.match(/[A-Za-z0-9._/-]+\s*|\p{Script=Han}{1,2}[，。；：、！？]?|\s+|./gu) ?? [];
    for (const s of segs) out.push(s);
  }
  return out;
}

export class DpCitationGlow extends HTMLElement {
  static observedAttributes = [
    "question",
    "answer",
    "sources",
    "palette",
    "layout",
    "theme",
    "ping-duration",
    "ping-scale",
    "lit-scale",
    "lit-opacity",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._sources = [];
    this._answer = "";
    this._token = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <article class="card" part="card">
        <div class="question" part="question"></div>
        <p class="answer" part="answer"></p>
        <ul class="docs" part="sources"></ul>
      </article>
    `;
    this._qEl = root.querySelector(".question");
    this._aEl = root.querySelector(".answer");
    this._listEl = root.querySelector(".docs");

    const idOf = (target) => target?.closest?.("[data-n]")?.dataset.n ?? null;
    root.addEventListener("pointerover", (e) => {
      const id = idOf(e.target);
      if (id) this.highlight(id, true);
    });
    root.addEventListener("pointerout", (e) => {
      const id = idOf(e.target);
      if (id) this.highlight(id, false);
    });
    root.addEventListener("focusin", (e) => {
      const id = idOf(e.target);
      if (id) this.highlight(id, true);
    });
    root.addEventListener("focusout", (e) => {
      const id = idOf(e.target);
      if (id) this.highlight(id, false);
    });
    root.addEventListener("click", (e) => {
      const el = e.target?.closest?.("button[data-n]");
      if (!el) return;
      const id = Number(el.dataset.n);
      this.ping(id);
      const source = this._sources.find((s, idx) => (s.id ?? idx + 1) === id) ?? null;
      this.dispatchEvent(new CustomEvent("dp-citation-select", { bubbles: true, composed: true, detail: { id, source } }));
    });
  }

  get sources() {
    return this._sources;
  }
  set sources(list) {
    this._sources = Array.isArray(list) ? list : [];
    this._renderSources();
    if (this.isConnected && this._answer) this.replay();
  }

  get answer() {
    return this._answer;
  }
  set answer(val) {
    this._answer = val ?? "";
    if (this.isConnected) this.replay();
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._sources.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (data.question && !this.hasAttribute("question")) this.setAttribute("question", data.question);
        if (Array.isArray(data.sources)) this._sources = data.sources;
        if (data.answer && !this._answer) this._answer = data.answer;
      } catch {}
    }
    this._syncProps();
    this._renderSources();
    this.replay();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "sources" && newVal) {
      try {
        this._sources = JSON.parse(newVal);
      } catch {}
    }
    if (name === "answer") this._answer = newVal ?? "";
    this._syncProps();
    if (name === "sources" || name === "palette" || name === "theme") {
      this._renderSources();
      this._recolorInline();
    }
    if (name === "answer" && this.isConnected) this.replay();
  }

  _colorFor(id) {
    const mode = this.getAttribute("theme") === "dark" ? "dark" : "light";
    const pal = PALETTES[mode][this.getAttribute("palette")] ?? PALETTES[mode].multi;
    return pal[(Math.max(1, Number(id)) - 1) % pal.length];
  }

  _syncProps() {
    this._qEl.textContent = this.getAttribute("question") ?? "";
    const map = [
      ["ping-duration", "--ping-dur", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["ping-scale", "--ping-scale", (v) => v],
      ["lit-scale", "--lit-scale", (v) => v],
      ["lit-opacity", "--lit-opacity", (v) => v],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }

  _renderSources() {
    this._listEl.replaceChildren();
    this._sources.forEach((src, i) => {
      const id = src.id ?? i + 1;
      const color = this._colorFor(id);
      const score = typeof src.score === "number" ? src.score : null;
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "doc-btn";
      btn.dataset.n = String(id);
      btn.style.setProperty("--h", color);
      btn.setAttribute("aria-label", `来源 ${id}：${src.title}${score !== null ? `，相关度 ${score.toFixed(2)}` : ""}`);

      const num = document.createElement("span");
      num.className = "num";
      num.dataset.n = String(id);
      num.textContent = String(id);

      const name = document.createElement("span");
      name.className = "name";
      name.textContent = src.title ?? "";

      btn.append(num, name);
      if (score !== null) {
        const bar = document.createElement("span");
        bar.className = "bar";
        bar.setAttribute("aria-hidden", "true");
        const fill = document.createElement("i");
        fill.style.width = `${Math.max(0, Math.min(100, score * 100))}%`;
        bar.append(fill);

        const sc = document.createElement("span");
        sc.className = "score";
        sc.textContent = score.toFixed(2);
        btn.append(bar, sc);
      }
      li.append(btn);
      this._listEl.append(li);
    });
  }

  _recolorInline() {
    this._aEl.querySelectorAll(".num[data-n]").forEach((el) => {
      el.style.setProperty("--h", this._colorFor(el.dataset.n));
    });
  }

  _makeInlineBadge(id) {
    const src = this._sources.find((s, i) => (s.id ?? i + 1) === id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "num";
    btn.dataset.n = String(id);
    btn.style.setProperty("--h", this._colorFor(id));
    btn.textContent = String(id);
    btn.setAttribute("aria-label", src ? `引用来源 ${id}：${src.title}` : `引用来源 ${id}`);
    return btn;
  }

  ping(id) {
    const src = this._listEl.querySelector(`.doc-btn[data-n="${id}"] .num`);
    if (!src || this._isReduced) return;
    src.classList.remove("pinged");
    void src.offsetWidth;
    src.classList.add("pinged");
  }

  highlight(id, on) {
    this.shadowRoot.querySelectorAll(`.num[data-n="${id}"]`).forEach((el) => el.classList.toggle("lit", Boolean(on)));
    this._listEl.querySelectorAll(`.doc-btn[data-n="${id}"]`).forEach((el) => el.classList.toggle("row-lit", Boolean(on)));
  }

  async replay() {
    const my = ++this._token;
    const tokens = Array.isArray(this._answer) ? this._answer : tokenize(this._answer);
    this._aEl.replaceChildren();
    if (!tokens.length) return;

    if (this._isReduced) {
      for (const t of tokens) {
        if (typeof t === "number") this._aEl.append(this._makeInlineBadge(t));
        else {
          const span = document.createElement("span");
          span.className = "w";
          span.textContent = t;
          this._aEl.append(span);
        }
      }
      return;
    }

    const caret = document.createElement("span");
    caret.className = "caret";
    caret.setAttribute("aria-hidden", "true");
    this._aEl.append(caret);

    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const t of tokens) {
      if (my !== this._token) return;
      if (typeof t === "number") {
        const badge = this._makeInlineBadge(t);
        badge.classList.add("pop");
        this._aEl.insertBefore(badge, caret);
        this.ping(t);
        await wait(260);
      } else {
        const span = document.createElement("span");
        span.className = "w new";
        span.textContent = t;
        this._aEl.insertBefore(span, caret);
        requestAnimationFrame(() => requestAnimationFrame(() => span.classList.remove("new")));
        await wait(70);
      }
    }
    if (my === this._token) caret.remove();
  }
}

if (!customElements.get("dp-citation-glow")) {
  customElements.define("dp-citation-glow", DpCitationGlow);
}
