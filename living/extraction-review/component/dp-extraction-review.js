// Visual reference: affectui.com public Extraction Review showcase (https://www.affectui.com/components/extraction-review)
// Implemented from scratch as a zero-dependency native Web Component (<dp-extraction-review>) with field-to-source quote highlighting & wrong-extraction failure case capture.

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

.f-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.f-key { font-family: var(--er-mono); font-size: 11.5px; font-weight: 600; color: var(--er-ink-2); }
.f-type { font-family: var(--er-mono); font-size: 10px; color: var(--er-muted); margin-left: 5px; }
.f-val { font-family: var(--er-mono); font-size: 12px; font-weight: 700; color: var(--er-ink); }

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
}

.mini.bad { color: var(--er-danger); }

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
  .quote, .f-row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .quote,
:host([reduced-motion]) .f-row { transition-duration: 1ms !important; }
`;

export class DpExtractionReview extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._doc = { source: "", title: "", segments: [] };
    this._fields = [];
    this._cases = [];
    this._activeKey = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <div class="grid">
          <div class="pane" part="surface">
            <div class="p-head"><span class="p-title doc-src"></span><span class="p-sub">原始输入</span></div>
            <p class="doc-body"></p>
          </div>
          <div class="pane">
            <div class="p-head"><span class="p-title">抽取字段核对</span><span class="p-sub">点选溯源</span></div>
            <div class="fields"></div>
          </div>
        </div>
        <div class="cases">
          <div class="p-head"><span class="p-title">已记录失败样例（供后续抽取修正）</span><span class="p-sub case-cnt"></span></div>
          <div class="case-list"></div>
        </div>
      </div>
    `;
    this._docSrc = this.shadowRoot.querySelector(".doc-src");
    this._docBody = this.shadowRoot.querySelector(".doc-body");
    this._fieldsEl = this.shadowRoot.querySelector(".fields");
    this._caseCnt = this.shadowRoot.querySelector(".case-cnt");
    this._caseList = this.shadowRoot.querySelector(".case-list");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set payload(obj) {
    if (!obj || typeof obj !== "object") return;
    this._doc = structuredClone(obj.doc || { source: "", segments: [] });
    this._fields = structuredClone(obj.fields || []);
    this._cases = structuredClone(obj.cases || []);
    this._activeKey = this._fields[0]?.key ?? null;
    this._render();
  }

  get caseCount() { return this._cases.length; }

  markField(key, verdict) {
    const f = this._fields.find((x) => x.key === key);
    if (!f) return;
    f.status = verdict;
    if (verdict === "bad" && !this._cases.some((c) => c.key === key)) {
      this._cases.unshift({ key, wrong: f.value, expected: f.suggestion || "人工修正值", note: "刚记入" });
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-verdict", { bubbles: true, composed: true, detail: { key, verdict } }));
  }

  _render() {
    this._docSrc.textContent = this._doc.source || "原始文档";
    this._docBody.innerHTML = "";
    for (const seg of this._doc.segments || []) {
      if (seg.field) {
        const sp = document.createElement("span");
        sp.className = "quote" + (this._activeKey === seg.field ? " active" : "");
        sp.textContent = seg.text;
        this._docBody.appendChild(sp);
      } else {
        this._docBody.appendChild(document.createTextNode(seg.text));
      }
    }

    this._fieldsEl.innerHTML = "";
    for (const f of this._fields) {
      const row = document.createElement("div");
      row.className = "f-row" + (this._activeKey === f.key ? " active" : "");
      const statusHtml = f.status === "ok"
        ? `<span class="status-tag ok">已确认</span>`
        : f.status === "bad"
          ? `<span class="status-tag bad">已标错</span>`
          : `<span class="p-sub">待核对</span>`;
      row.innerHTML = `
        <div class="f-top">
          <span><span class="f-key">${f.key}</span><span class="f-type">${f.type}</span></span>
          <span class="f-val"></span>
        </div>
        <div class="f-bar">
          ${statusHtml}
          <span class="f-btns">
            <button class="mini ok-btn" type="button">准确</button>
            <button class="mini bad bad-btn" type="button">标错</button>
          </span>
        </div>
      `;
      row.querySelector(".f-val").textContent = String(f.value);
      row.addEventListener("click", () => { this._activeKey = f.key; this._render(); });
      row.querySelector(".ok-btn").addEventListener("click", (e) => { e.stopPropagation(); this.markField(f.key, "ok"); });
      row.querySelector(".bad-btn").addEventListener("click", (e) => { e.stopPropagation(); this.markField(f.key, "bad"); });
      this._fieldsEl.appendChild(row);
    }

    this._caseCnt.textContent = `${this._cases.length} 条`;
    this._caseList.innerHTML = "";
    for (const c of this._cases) {
      const cr = document.createElement("div");
      cr.className = "case-row";
      cr.innerHTML = `<span>${c.key}: <span class="old">${c.wrong}</span>→ <span class="fix">${c.expected}</span></span><span class="p-sub">${c.note}</span>`;
      this._caseList.appendChild(cr);
    }
  }
}

if (!customElements.get("dp-extraction-review")) {
  customElements.define("dp-extraction-review", DpExtractionReview);
}
