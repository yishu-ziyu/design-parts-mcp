// Visual reference: affectui.com public Extraction Review showcase (https://www.affectui.com/components/extraction-review)
// Implemented from scratch as a zero-dependency native Web Component (<dp-extraction-review>) with field-to-source quote highlighting & wrong-extraction failure case capture.
// 补齐键盘可达（非嵌套 button）、读屏语义、重绘后焦点保留、:focus-visible/:active、纯 textContent 安全渲染。

const STYLES = `
:host {
  --er-bg: var(--dp-surface, #ffffff);
  --er-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --er-ink: var(--dp-ink, #17181a);
  --er-ink-2: var(--dp-ink-2, #3d3d3a);
  --er-muted: var(--dp-muted, #787874);
  --er-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --er-radius: var(--dp-radius, 15px);
  --er-accent: var(--dp-accent, #2558e8);
  --er-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --er-good: var(--dp-success, #1f7a4c);
  --er-good-soft: rgba(31, 122, 76, 0.12);
  --er-danger: var(--dp-danger, #c93b2b);
  --er-danger-soft: rgba(201, 59, 43, 0.12);
  --er-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --er-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --er-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(600px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--er-font);
  color: var(--er-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --er-bg: var(--dp-surface, #1c1d21);
  --er-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --er-ink: var(--dp-ink, #f2f2f0);
  --er-ink-2: var(--dp-ink-2, #c8c8c2);
  --er-muted: var(--dp-muted, #92928c);
  --er-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --er-accent: var(--dp-accent, #5b8cff);
  --er-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.20));
  --er-good: var(--dp-success, #4ec283);
  --er-good-soft: rgba(78, 194, 131, 0.16);
  --er-danger: var(--dp-danger, #f06a5c);
  --er-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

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

.wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 10px;
}

@media (max-width: 560px) {
  .grid { grid-template-columns: 1fr; }
}

.pane {
  background: var(--er-bg);
  border: 1px solid var(--er-line);
  border-radius: var(--er-radius);
  padding: 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.p-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.p-title { font-size: 12.5px; font-weight: 700; color: var(--er-ink); }
.p-sub { font-size: 11px; color: var(--er-muted); }

.doc-body {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--er-ink-2);
}

.quote {
  border-radius: 4px;
  padding: 1px 3px;
  background: var(--er-subtle);
  transition: background-color 150ms var(--er-ease), color 150ms var(--er-ease);
}

.quote.active {
  background: var(--er-accent-soft);
  color: var(--er-accent);
  font-weight: 600;
}

.fields { display: flex; flex-direction: column; gap: 5px; }

.f-row {
  border: 1px solid var(--er-line);
  border-radius: 9px;
  padding: 7px 9px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  cursor: pointer;
  transition: border-color 140ms var(--er-ease), background-color 140ms var(--er-ease);
}

.f-row.active {
  border-color: var(--er-accent);
  background: color-mix(in srgb, var(--er-accent-soft) 55%, var(--er-bg));
}

/* 独立语义按钮承担行选择，避免嵌套 button 破坏读屏 */
.f-select {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  margin: 0;
  width: 100%;
  text-align: left;
  color: inherit;
  font: inherit;
  cursor: pointer;
  border-radius: 5px;
}

.f-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.f-key { font-family: var(--er-mono); font-size: 11.5px; font-weight: 600; color: var(--er-ink-2); }
.f-type { font-family: var(--er-mono); font-size: 10px; color: var(--er-muted); margin-left: 5px; }
.f-val { font-family: var(--er-mono); font-size: 12px; font-weight: 700; color: var(--er-ink); text-align: right; overflow-wrap: anywhere; }

.f-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.status-tag {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 5px;
}

.status-tag.ok { background: var(--er-good-soft); color: var(--er-good); }
.status-tag.bad { background: var(--er-danger-soft); color: var(--er-danger); }

.f-btns { display: inline-flex; gap: 5px; }

.mini {
  appearance: none;
  border: 1px solid var(--er-line);
  background: var(--er-bg);
  color: var(--er-ink-2);
  font-family: var(--er-font);
  font-size: 11px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 120ms var(--er-ease), border-color 120ms var(--er-ease), transform 100ms var(--er-ease);
}

.mini.bad { color: var(--er-danger); }

.f-select:focus-visible,
.mini:focus-visible {
  outline: 2px solid var(--er-accent);
  outline-offset: 2px;
}

.mini:active { transform: scale(0.96); }
.f-select:active { opacity: 0.85; }

.cases {
  background: var(--er-bg);
  border: 1px solid var(--er-line);
  border-radius: var(--er-radius);
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.case-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--er-mono);
  font-size: 11.5px;
  color: var(--er-ink-2);
}

.old { color: var(--er-danger); text-decoration: line-through; margin-right: 5px; }
.fix { color: var(--er-good); font-weight: 600; }

@media (hover: hover) and (pointer: fine) {
  .f-row:not(.active):hover { background: var(--er-subtle); }
  .mini:hover { background: var(--er-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .quote, .f-row, .mini { transition-duration: 1ms !important; }
  .mini:active { transform: none; }
}

:host([reduced-motion]) .quote,
:host([reduced-motion]) .f-row,
:host([reduced-motion]) .mini { transition-duration: 1ms !important; }
:host([reduced-motion]) .mini:active { transform: none; }
`;

function statusLabel(status) {
  if (status === "ok") return "已确认";
  if (status === "bad") return "已标错";
  return "待核对";
}

export class DpExtractionReview extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._doc = { source: "", title: "", segments: [] };
    this._fields = [];
    this._cases = [];
    this._activeKey = null;
    this._liveMsg = "";
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <div class="grid">
          <section class="pane" part="surface" aria-label="原始输入文档">
            <div class="p-head"><span class="p-title doc-src"></span><span class="p-sub">原始输入</span></div>
            <p class="doc-body"></p>
          </section>
          <section class="pane" aria-label="抽取字段核对">
            <div class="p-head"><span class="p-title">抽取字段核对</span><span class="p-sub">点选或 ↑↓ 溯源</span></div>
            <div class="fields" role="group" aria-label="待核对抽取字段列表"></div>
          </section>
        </div>
        <section class="cases" aria-label="已记录失败样例">
          <div class="p-head"><span class="p-title">已记录失败样例（供后续抽取修正）</span><span class="p-sub case-cnt"></span></div>
          <div class="case-list" aria-live="polite"></div>
        </section>
        <div class="sr-only live-status" role="status" aria-live="polite"></div>
      </div>
    `;
    this._docSrc = this.shadowRoot.querySelector(".doc-src");
    this._docBody = this.shadowRoot.querySelector(".doc-body");
    this._fieldsEl = this.shadowRoot.querySelector(".fields");
    this._caseCnt = this.shadowRoot.querySelector(".case-cnt");
    this._caseList = this.shadowRoot.querySelector(".case-list");
    this._liveEl = this.shadowRoot.querySelector(".live-status");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set payload(obj) {
    if (!obj || typeof obj !== "object") return;
    this._doc = structuredClone(obj.doc || { source: "", segments: [] });
    this._fields = structuredClone(obj.fields || []);
    this._cases = structuredClone(obj.cases || []);
    this._activeKey = this._fields[0]?.key ?? null;
    this._liveMsg = "";
    this._render();
  }

  get caseCount() { return this._cases.length; }

  _captureFocus() {
    const ae = this.shadowRoot.activeElement;
    if (!ae || !ae.dataset?.focusKind || !ae.dataset?.fieldKey) return null;
    return { kind: ae.dataset.focusKind, key: ae.dataset.fieldKey };
  }

  _restoreFocus(target) {
    if (!target) return;
    const selector = `[data-focus-kind="${CSS.escape(target.kind)}"][data-field-key="${CSS.escape(target.key)}"]`;
    const el = this._fieldsEl.querySelector(selector);
    if (el) el.focus();
  }

  _selectField(key, focusKind = "select") {
    this._activeKey = key;
    const f = this._fields.find((x) => x.key === key);
    if (f) this._liveMsg = `已定位字段 ${f.key}，类型 ${f.type}，当前状态 ${statusLabel(f.status)}`;
    this._render({ kind: focusKind, key });
  }

  markField(key, verdict) {
    const f = this._fields.find((x) => x.key === key);
    if (!f) return;
    const focusTarget = this._captureFocus();
    f.status = verdict;
    if (verdict === "bad" && !this._cases.some((c) => c.key === key)) {
      this._cases.unshift({ key, wrong: f.value, expected: f.suggestion || "人工修正值", note: "刚记入" });
      this._liveMsg = `已将 ${f.key} 标错并记入失败样例，共 ${this._cases.length} 条`;
    } else {
      this._liveMsg = `已将 ${f.key} 标记为${statusLabel(verdict)}`;
    }
    this._render(focusTarget);
    this.dispatchEvent(new CustomEvent("dp-verdict", { bubbles: true, composed: true, detail: { key, verdict } }));
  }

  _render(focusOverride = undefined) {
    const focusTarget = focusOverride === undefined ? this._captureFocus() : focusOverride;
    this._docSrc.textContent = this._doc.source || "原始文档";
    this._docBody.replaceChildren();
    for (const seg of this._doc.segments || []) {
      if (seg.field) {
        const sp = document.createElement("span");
        const isActive = this._activeKey === seg.field;
        sp.className = "quote" + (isActive ? " active" : "");
        if (isActive) sp.setAttribute("aria-current", "true");
        sp.textContent = String(seg.text ?? "");
        this._docBody.appendChild(sp);
      } else {
        this._docBody.appendChild(document.createTextNode(String(seg.text ?? "")));
      }
    }

    this._fieldsEl.replaceChildren();
    this._fields.forEach((f, idx) => {
      const key = String(f.key ?? "");
      const type = String(f.type ?? "");
      const val = String(f.value ?? "");
      const stText = statusLabel(f.status);
      const isActive = this._activeKey === f.key;

      const row = document.createElement("div");
      row.className = "f-row" + (isActive ? " active" : "");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", `${key}（${type}）：${val}，${stText}`);

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "f-select";
      selectBtn.dataset.focusKind = "select";
      selectBtn.dataset.fieldKey = key;
      selectBtn.setAttribute("aria-pressed", String(isActive));

      const fTop = document.createElement("div");
      fTop.className = "f-top";
      const keyWrap = document.createElement("span");
      const keyEl = document.createElement("span");
      keyEl.className = "f-key";
      keyEl.textContent = key;
      const typeEl = document.createElement("span");
      typeEl.className = "f-type";
      typeEl.textContent = type;
      keyWrap.append(keyEl, typeEl);

      const valEl = document.createElement("span");
      valEl.className = "f-val";
      valEl.textContent = val;
      fTop.append(keyWrap, valEl);
      selectBtn.appendChild(fTop);

      selectBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this._selectField(f.key, "select");
      });
      selectBtn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const nextIdx = (idx + (e.key === "ArrowDown" ? 1 : -1) + this._fields.length) % this._fields.length;
          this._selectField(this._fields[nextIdx].key, "select");
        }
      });

      const bar = document.createElement("div");
      bar.className = "f-bar";
      const stEl = document.createElement("span");
      if (f.status === "ok" || f.status === "bad") {
        stEl.className = `status-tag ${f.status}`;
      } else {
        stEl.className = "p-sub";
      }
      stEl.textContent = stText;

      const btns = document.createElement("span");
      btns.className = "f-btns";

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "mini ok-btn";
      okBtn.dataset.focusKind = "ok";
      okBtn.dataset.fieldKey = key;
      okBtn.textContent = "准确";
      okBtn.setAttribute("aria-label", `标记 ${key} 为准确`);
      okBtn.setAttribute("aria-pressed", String(f.status === "ok"));
      okBtn.addEventListener("click", (e) => { e.stopPropagation(); this.markField(f.key, "ok"); });

      const badBtn = document.createElement("button");
      badBtn.type = "button";
      badBtn.className = "mini bad bad-btn";
      badBtn.dataset.focusKind = "bad";
      badBtn.dataset.fieldKey = key;
      badBtn.textContent = "标错";
      badBtn.setAttribute("aria-label", `标记 ${key} 为错误并记入失败样例`);
      badBtn.setAttribute("aria-pressed", String(f.status === "bad"));
      badBtn.addEventListener("click", (e) => { e.stopPropagation(); this.markField(f.key, "bad"); });

      btns.append(okBtn, badBtn);
      bar.append(stEl, btns);
      row.append(selectBtn, bar);
      row.addEventListener("click", () => this._selectField(f.key, "select"));
      this._fieldsEl.appendChild(row);
    });

    this._caseCnt.textContent = `${this._cases.length} 条`;
    this._caseList.replaceChildren();
    for (const c of this._cases) {
      const cr = document.createElement("div");
      cr.className = "case-row";

      const left = document.createElement("span");
      left.appendChild(document.createTextNode(`${String(c.key ?? "")}: `));
      const oldEl = document.createElement("span");
      oldEl.className = "old";
      oldEl.textContent = String(c.wrong ?? "");
      const fixEl = document.createElement("span");
      fixEl.className = "fix";
      fixEl.textContent = String(c.expected ?? "");
      left.append(oldEl, document.createTextNode("→ "), fixEl);

      const noteEl = document.createElement("span");
      noteEl.className = "p-sub";
      noteEl.textContent = String(c.note ?? "");

      cr.append(left, noteEl);
      this._caseList.appendChild(cr);
    }

    if (this._liveEl) this._liveEl.textContent = this._liveMsg;
    this._restoreFocus(focusTarget);
  }
}

if (!customElements.get("dp-extraction-review")) {
  customElements.define("dp-extraction-review", DpExtractionReview);
}
