// dp-margin-answer.js — 零依赖原生自定义组件（页边回答）
// 将原文高亮句与页边流式解释卡绑定：左右分栏时回答卡与选中行同高并以引线圆点连回原文，
// 紧凑上下版式时在原文下方就地展开；采用「结论高亮 + 正文补全」两段式流式节奏。
//
// 属性：
//   tone:          "amber" | "mint" | "blue"    （默认 amber：暖黄标注）
//   layout:        "split" | "stacked"          （默认 split：左右分栏）
//   theme:         "light" | "dark"             （默认 light）
//   kicker:        顶部小标签（可选）
//   heading:       文章标题（可选）
//   hint:          底部交互提示（可选）
//   active-id:     默认选中的句子 id（可选）
//   lead-ms:       结论流式速度，默认 34ms
//   rest-ms:       正文流式速度，默认 26ms
//   mark-opacity:  高亮底色浓度，默认 28%       （同步 --mk）
//   reduced-motion: 减弱动效（布尔属性）
//
// JS 属性：
//   paragraphs: Array<Array<{ id, paragraph?, text, lead, rest, label? }>>
//   也支持在组件内放置 <script type="application/json">{ kicker, heading, hint, activeId, paragraphs }</script>
//
// 方法：select(id), clear(), replay(id?)
// 事件：dp-highlight-select（detail: { id, item }）

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 420px;
  --_mk: var(--mk, 28%);
  --_ease: cubic-bezier(0.2, 0.7, 0.2, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_serif: var(--ma-serif, Newsreader, "Songti SC", "Noto Serif SC", Georgia, serif);

  /* 浅色表面 */
  --_surface: var(--dp-surface, #ffffff);
  --_card-surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_ans-ink: var(--dp-ink-2, #5f5e59);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.09));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --_focus: var(--dp-accent, #2558e8);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
  --_shadow-pop:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.11)),
    0 2px 6px rgba(23, 24, 26, 0.05),
    0 14px 32px -10px rgba(23, 24, 26, 0.18);

  /* 标注色调默认：自动继承 --dp-accent，未设置时回落暖黄标注 */
  --_pen: var(--dp-accent, #b86b14);
  --_mark-tint: var(--dp-accent, #d89020);
}

:host([tone="mint"]) {
  --_pen: var(--dp-success, #2f6b4f);
  --_mark-tint: var(--dp-success, #2f6b4f);
}

:host([tone="blue"]) {
  --_pen: var(--dp-accent, #2558e8);
  --_mark-tint: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_card-surface: var(--dp-surface-subtle, #23252b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_ans-ink: var(--dp-ink-2, #a8a8a2);
  --_muted: var(--dp-muted, #8b8b85);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_focus: var(--dp-accent, #5b8cff);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);
  --_shadow-pop:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.14)),
    0 4px 12px rgba(0, 0, 0, 0.42),
    0 18px 36px -10px rgba(0, 0, 0, 0.58);

  --_pen: var(--dp-accent, #e5a33e);
  --_mark-tint: var(--dp-accent, #e5a33e);
}

:host([theme="dark"][tone="mint"]) {
  --_pen: var(--dp-success, #58b989);
  --_mark-tint: var(--dp-success, #58b989);
}

:host([theme="dark"][tone="blue"]) {
  --_pen: var(--dp-accent, #5b8cff);
  --_mark-tint: var(--dp-accent, #5b8cff);
}

* {
  box-sizing: border-box;
}

.shell {
  background: var(--_surface);
  border-radius: var(--ma-radius, var(--dp-radius, 20px));
  box-shadow: var(--ma-shadow, var(--_shadow-card));
  padding: 20px 24px 20px 20px;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 14px;
  line-height: 1.5;
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

.kick {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--_muted);
  margin: 0 0 6px;
}
.kick:empty,
.kick.hidden {
  display: none;
}
.kick i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--_pen);
  flex: none;
}

.heading {
  margin: 0 0 12px;
  font-family: var(--_serif);
  font-weight: 600;
  font-size: 17px;
  line-height: 24px;
  letter-spacing: -0.015em;
  color: var(--_ink);
}
.heading:empty {
  display: none;
}

.wrap {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(118px, 42%, 158px);
  column-gap: 26px;
}

:host([layout="stacked"]) .shell {
  padding: 20px;
}
:host([layout="stacked"]) .wrap {
  grid-template-columns: minmax(0, 1fr);
  row-gap: 14px;
}

.passage p {
  margin: 0 0 12px;
  font-family: var(--_serif);
  font-weight: 400;
  font-size: 14px;
  line-height: 24px;
  color: var(--_ink-2);
}
.passage p:last-child {
  margin-bottom: 0;
}

.s {
  border-radius: 3px;
  cursor: pointer;
  transition: background-color 150ms var(--_ease-out), color 150ms var(--_ease-out);
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
@media (hover: hover) and (pointer: fine) {
  .s:hover {
    background: var(--_wash);
  }
}
.s:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 1px;
}
.s.asked {
  background: color-mix(in srgb, var(--_mark-tint) 14%, transparent);
  border-bottom: 1.5px solid var(--_pen);
  color: var(--_ink);
}

.margin {
  position: relative;
  min-height: 1px;
}

:host([layout="stacked"]) .margin:empty {
  display: none;
}

.ans-card {
  position: absolute;
  left: 0;
  right: 0;
  --ly: 14px;
  padding: 10px 11px 12px 12px;
  border-left: 1.6px solid var(--_pen);
  border-radius: 0 10px 10px 0;
  background: var(--_card-surface);
  box-shadow: var(--_shadow-pop);
  transform-origin: left top;
  animation: ma-enter 320ms var(--_ease) both;
  transition: opacity 180ms var(--_ease-out), transform 180ms var(--_ease-out), border-color 180ms var(--_ease-out);
}

.ans-card::before {
  content: "";
  position: absolute;
  left: -23px;
  top: var(--ly);
  width: 21px;
  height: 1px;
  background: var(--_pen);
  opacity: 0.72;
  transition: background-color 180ms var(--_ease-out);
}

.ans-card::after {
  content: "";
  position: absolute;
  left: -26px;
  top: calc(var(--ly) - 1.5px);
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--_pen);
  transition: background-color 180ms var(--_ease-out);
}

:host([layout="stacked"]) .ans-card {
  position: relative;
  top: auto !important;
  border-left: 2px solid var(--_pen);
  border-radius: 0 12px 12px 0;
  padding: 12px 14px 13px;
  transform-origin: top center;
}
:host([layout="stacked"]) .ans-card::before,
:host([layout="stacked"]) .ans-card::after {
  display: none;
}

@keyframes ma-enter {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.ans-card.min {
  opacity: 0.56;
  border-left-color: var(--_hair);
  cursor: pointer;
}
.ans-card.min::before,
.ans-card.min::after {
  background: var(--_muted);
}
.ans-card.min .ans {
  display: none;
}
.ans-card.gone {
  opacity: 0;
  transform: scale(0.96);
  pointer-events: none;
}

.card-head {
  margin: 0 0 5px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 550;
  color: var(--_pen);
}
.ans-card.min .card-head {
  margin-bottom: 0;
}
.card-head .para {
  color: var(--_muted);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.card-head .close {
  margin-left: auto;
  margin-right: -4px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--_muted);
  cursor: pointer;
  transition: background-color 140ms var(--_ease-out), color 140ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .card-head .close:hover {
    background: var(--_wash);
    color: var(--_ink);
  }
}
.card-head .close:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 1px;
}

.ans {
  font-size: 12px;
  line-height: 20px;
  color: var(--_ans-ink);
}
:host([layout="stacked"]) .ans {
  font-size: 13px;
  line-height: 21px;
}

.ans mark {
  background: color-mix(in srgb, var(--_mark-tint) var(--_mk), transparent);
  color: var(--_ink);
  border-radius: 2px;
  padding: 1.5px 1px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

.cur {
  display: inline-block;
  width: 5px;
  height: 12px;
  margin-left: 2px;
  vertical-align: -2px;
  border-radius: 1px;
  background: var(--_pen);
  animation: ma-blink 0.8s steps(2, jump-none) infinite;
}

@keyframes ma-blink {
  50% { opacity: 0; }
}

.hint {
  margin: 12px 0 0;
  font-size: 12px;
  color: var(--_muted);
}
.hint:empty {
  display: none;
}

:host([reduced-motion]) .ans-card,
:host([reduced-motion]) .cur {
  animation: none !important;
}
:host([reduced-motion]) .ans-card,
:host([reduced-motion]) .ans-card::before,
:host([reduced-motion]) .ans-card::after,
:host([reduced-motion]) .s,
:host([reduced-motion]) .card-head .close {
  transition: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .ans-card,
  .cur {
    animation: none !important;
  }
  .ans-card,
  .ans-card::before,
  .ans-card::after,
  .s,
  .card-head .close {
    transition: none !important;
  }
}
`;

function splitTokens(str) {
  const s = String(str ?? "");
  if (!s) return [];
  if (s.includes("|")) return s.split("|").filter(Boolean);
  return s.match(/[A-Za-z0-9._/-]+\s*|\p{Script=Han}{1,2}[，。；：、！？「」]?|\s+|./gu) ?? [s];
}

export class DpMarginAnswer extends HTMLElement {
  static observedAttributes = [
    "tone",
    "layout",
    "theme",
    "kicker",
    "heading",
    "hint",
    "active-id",
    "lead-ms",
    "rest-ms",
    "mark-opacity",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._paragraphs = [];
    this._itemsById = new Map();
    this._cards = [];
    this._token = 0;
    this._activeId = null;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <section class="shell" part="shell">
        <div class="kick hidden" part="kicker"><i></i><span class="kick-text"></span></div>
        <h2 class="heading" part="heading"></h2>
        <div class="wrap" part="wrap">
          <article class="passage" part="passage"></article>
          <div class="margin" part="margin" aria-live="polite"></div>
        </div>
        <p class="hint" part="hint"></p>
      </section>
    `;

    this._kickEl = root.querySelector(".kick");
    this._kickText = root.querySelector(".kick-text");
    this._headEl = root.querySelector(".heading");
    this._wrapEl = root.querySelector(".wrap");
    this._passageEl = root.querySelector(".passage");
    this._marginEl = root.querySelector(".margin");
    this._hintEl = root.querySelector(".hint");

    this._passageEl.addEventListener("click", (e) => {
      const s = e.target?.closest?.(".s[data-id]");
      if (s) this.select(s.dataset.id);
    });

    this._passageEl.addEventListener("keydown", (e) => {
      const s = e.target?.closest?.(".s[data-id]");
      if (s && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.select(s.dataset.id);
      }
    });

    this._ro = new ResizeObserver(() => this._repositionCards());
  }

  get paragraphs() {
    return this._paragraphs;
  }
  set paragraphs(list) {
    this._paragraphs = Array.isArray(list) ? list : [];
    this._renderPassage();
    if (this.isConnected) {
      const target = this.getAttribute("active-id") || this._activeId;
      if (target && this._itemsById.has(String(target))) {
        this.select(String(target), { silent: true });
      }
    }
  }

  get leadMs() {
    const v = parseFloat(this.getAttribute("lead-ms"));
    return Number.isFinite(v) ? Math.max(0, v) : 34;
  }
  set leadMs(v) {
    this.setAttribute("lead-ms", String(v));
  }

  get restMs() {
    const v = parseFloat(this.getAttribute("rest-ms"));
    return Number.isFinite(v) ? Math.max(0, v) : 26;
  }
  set restMs(v) {
    this.setAttribute("rest-ms", String(v));
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get _isStacked() {
    return this.getAttribute("layout") === "stacked";
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._paragraphs.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (data.kicker && !this.hasAttribute("kicker")) this.setAttribute("kicker", data.kicker);
        if (data.heading && !this.hasAttribute("heading")) this.setAttribute("heading", data.heading);
        if (data.hint && !this.hasAttribute("hint")) this.setAttribute("hint", data.hint);
        if (data.activeId && !this.hasAttribute("active-id")) this.setAttribute("active-id", String(data.activeId));
        if (Array.isArray(data.paragraphs)) this._paragraphs = data.paragraphs;
      } catch {}
    }
    this._syncProps();
    this._renderPassage();
    this._ro.observe(this._wrapEl);
  }

  disconnectedCallback() {
    this._token++;
    this._ro.disconnect();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
    if (name === "layout" && this.isConnected) {
      if (this._activeId && this._itemsById.has(this._activeId)) {
        const active = this._activeId;
        this.clear();
        this.select(active, { silent: true, instant: true });
      }
    }
  }

  _syncProps() {
    const kicker = this.getAttribute("kicker") ?? "";
    this._kickText.textContent = kicker;
    this._kickEl.classList.toggle("hidden", !kicker);
    this._headEl.textContent = this.getAttribute("heading") ?? "";
    this._hintEl.textContent = this.getAttribute("hint") ?? "";

    const mk = this.getAttribute("mark-opacity");
    if (mk !== null && mk !== "") {
      this.style.setProperty("--mk", /^\d+(\.\d+)?$/.test(mk) ? `${mk}%` : mk);
    } else {
      this.style.removeProperty("--mk");
    }
  }

  _renderPassage() {
    this._itemsById.clear();
    this._passageEl.replaceChildren();
    this._paragraphs.forEach((para, pIdx) => {
      const p = document.createElement("p");
      const sentences = Array.isArray(para) ? para : [para];
      sentences.forEach((item, sIdx) => {
        const id = String(item.id ?? `${pIdx}-${sIdx}`);
        const rec = {
          id,
          paragraph: item.paragraph ?? pIdx + 1,
          label: item.label ?? "解释",
          text: item.text ?? "",
          lead: item.lead ?? "",
          rest: item.rest ?? "",
        };
        this._itemsById.set(id, rec);

        const span = document.createElement("span");
        span.className = "s";
        span.tabIndex = 0;
        span.setAttribute("role", "button");
        span.dataset.id = id;
        span.textContent = rec.text;
        p.append(span);
      });
      this._passageEl.append(p);
    });
  }

  _lineTop(span) {
    const rect = span.getClientRects()[0] || span.getBoundingClientRect();
    const wrapRect = this._wrapEl.getBoundingClientRect();
    return rect.top - wrapRect.top;
  }

  _repositionCards() {
    if (this._isStacked || !this._cards.length) return;
    const wrapH = this._wrapEl.offsetHeight;
    this._cards.forEach((c) => {
      if (c.dropping || !c.el.isConnected) return;
      const h = c.el.offsetHeight;
      const want = this._lineTop(c.span) - 9;
      const maxTop = Math.max(0, wrapH - h);
      const top = Math.max(0, Math.min(want, maxTop));
      c.el.style.top = `${top}px`;
      c.el.style.setProperty("--ly", `${Math.max(10, 14 + want - top)}px`);
    });
  }

  clear() {
    this._token++;
    this._cards.forEach((c) => c.el.remove());
    this._cards = [];
    this._activeId = null;
    this._passageEl.querySelectorAll(".s.asked").forEach((el) => {
      el.classList.remove("asked");
      el.setAttribute("aria-expanded", "false");
    });
  }

  _dropCard(rec) {
    if (rec.dropping) return;
    rec.dropping = true;
    rec.span.classList.remove("asked");
    rec.span.setAttribute("aria-expanded", "false");
    rec.el.classList.add("gone");
    if (this._activeId === rec.id) this._activeId = null;
    setTimeout(() => rec.el.remove(), this._isReduced ? 0 : 190);
    this._cards = this._cards.filter((x) => x !== rec);
  }

  select(id, options = {}) {
    const key = String(id);
    const item = this._itemsById.get(key);
    const span = this._passageEl.querySelector(`.s[data-id="${CSS.escape(key)}"]`);
    if (!item || !span) return;

    // 若该句已有旧卡片（展开或折行），立刻移除旧节点再重播，避免同位叠影
    const existing = this._cards.find((c) => c.id === key && !c.dropping);
    if (existing) {
      existing.dropping = true;
      existing.el.remove();
      this._cards = this._cards.filter((x) => x !== existing);
    }

    const my = ++this._token;
    this._activeId = key;
    const lead = splitTokens(item.lead);
    const rest = splitTokens(item.rest);

    span.classList.add("asked");
    span.setAttribute("aria-expanded", "true");

    const card = document.createElement("div");
    card.className = "ans-card";
    card.setAttribute("part", "answer-card");
    card.innerHTML = `
      <div class="card-head">
        <span>${item.label}</span>
        <span class="para">¶${item.paragraph}</span>
        <button class="close" type="button" aria-label="关闭回答">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true">
            <path d="m2 2 6 6M8 2 2 8"/>
          </svg>
        </button>
      </div>
      <div class="ans"></div>
    `;
    const ansEl = card.querySelector(".ans");
    const closeBtn = card.querySelector(".close");

    const renderStatic = () => {
      ansEl.replaceChildren();
      if (lead.length) {
        const mark = document.createElement("mark");
        mark.textContent = lead.join("");
        ansEl.append(mark);
      }
      if (rest.length) {
        ansEl.append(document.createTextNode(rest.join("")));
      }
    };

    if (this._isStacked) {
      // 紧凑上下版式：始终只保留当前一条回答，干净利落
      this._cards.forEach((c) => this._dropCard(c));
      this._marginEl.replaceChildren(card);
    } else {
      // 左右分栏：先用完整内容测量高度，放不下时上移但引线仍对准原句
      renderStatic();
      card.style.visibility = "hidden";
      this._marginEl.append(card);
      const h = card.offsetHeight;
      const want = this._lineTop(span) - 9;
      const maxTop = Math.max(0, this._wrapEl.offsetHeight - h);
      const top = Math.max(0, Math.min(want, maxTop));
      card.style.top = `${top}px`;
      card.style.setProperty("--ly", `${Math.max(10, 14 + want - top)}px`);
      card.style.visibility = "";
      ansEl.replaceChildren();

      this._cards.forEach((c) => {
        if (c.dropping) return;
        const cTop = parseFloat(c.el.style.top) || 0;
        const overlap = cTop + 34 > top - 4 && cTop < top + h + 4;
        if (overlap) {
          this._dropCard(c);
        } else {
          c.el.classList.add("min");
          c.min = true;
        }
      });
    }

    const rec = { id: key, el: card, span, min: false, dropping: false };
    this._cards = this._cards.filter((c) => c.el.isConnected && !c.dropping).concat(rec);

    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this._dropCard(rec);
    });
    card.addEventListener("click", () => {
      if (rec.min) this.select(rec.id, { forceNew: true });
    });

    if (!options.silent) {
      this.dispatchEvent(
        new CustomEvent("dp-highlight-select", {
          bubbles: true,
          composed: true,
          detail: { id: key, item },
        })
      );
    }

    if (options.instant || this._isReduced) {
      renderStatic();
      return;
    }

    this._stream(ansEl, lead, rest, my);
  }

  async _stream(host, lead, rest, my) {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const paint = (leadCount, restCount, showCursor) => {
      host.replaceChildren();
      if (leadCount > 0) {
        const mark = document.createElement("mark");
        mark.textContent = lead.slice(0, leadCount).join("");
        host.append(mark);
      }
      if (restCount > 0) {
        host.append(document.createTextNode(rest.slice(0, restCount).join("")));
      }
      if (showCursor) {
        const cur = document.createElement("span");
        cur.className = "cur";
        cur.setAttribute("aria-hidden", "true");
        host.append(cur);
      }
    };

    for (let i = 1; i <= lead.length; i++) {
      if (my !== this._token) {
        paint(lead.length, rest.length, false);
        return;
      }
      paint(i, 0, true);
      await wait(this.leadMs);
    }

    for (let j = 1; j <= rest.length; j++) {
      if (my !== this._token) {
        paint(lead.length, rest.length, false);
        return;
      }
      paint(lead.length, j, j < rest.length);
      await wait(this.restMs);
    }

    if (my === this._token) {
      paint(lead.length, rest.length, false);
    }
  }

  async replay(id) {
    const target = String(id ?? this.getAttribute("active-id") ?? this._activeId ?? [...this._itemsById.keys()][0] ?? "");
    this.clear();
    if (!target || !this._itemsById.has(target)) return;
    const my = ++this._token;
    await new Promise((r) => setTimeout(r, this._isReduced ? 40 : 380));
    if (my !== this._token || !this.isConnected) return;
    this.select(target, { silent: true, forceNew: true });
  }
}

if (!customElements.get("dp-margin-answer")) {
  customElements.define("dp-margin-answer", DpMarginAnswer);
}
