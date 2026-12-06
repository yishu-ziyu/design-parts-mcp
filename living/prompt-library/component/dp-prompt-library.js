// Visual reference: affectui.com public Prompt Library showcase (https://www.affectui.com/components/prompt-library)
// Implemented from scratch as a zero-dependency native Web Component (<dp-prompt-library>) with template search, inline sentence variable inputs & live assembled prompt preview.

const STYLES = `
:host {
  --pl-bg: var(--dp-surface, #ffffff);
  --pl-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --pl-ink: var(--dp-ink, #17181a);
  --pl-ink-2: var(--dp-ink-2, #3d3d3a);
  --pl-muted: var(--dp-muted, #787874);
  --pl-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --pl-radius: var(--dp-radius, 15px);
  --pl-accent: var(--dp-accent, #2558e8);
  --pl-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --pl-good: var(--dp-success, #1f7a4c);
  --pl-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --pl-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --pl-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(600px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--pl-font);
  color: var(--pl-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --pl-bg: var(--dp-surface, #1c1d21);
  --pl-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --pl-ink: var(--dp-ink, #f2f2f0);
  --pl-ink-2: var(--dp-ink-2, #c8c8c2);
  --pl-muted: var(--dp-muted, #92928c);
  --pl-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --pl-accent: var(--dp-accent, #5b8cff);
  --pl-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --pl-good: var(--dp-success, #4ec283);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--pl-bg);
  border: 1px solid var(--pl-line);
  border-radius: var(--pl-radius);
  overflow: hidden;
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
}

@media (max-width: 560px) {
  .card { grid-template-columns: 1fr; }
  .side { border-right: 0 !important; border-bottom: 1px solid var(--pl-line); }
}

.side {
  border-right: 1px solid var(--pl-line);
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.s-head { display: flex; align-items: center; justify-content: space-between; padding: 0 4px; font-size: 12.5px; font-weight: 700; }
.s-cnt { font-family: var(--pl-mono); font-size: 11px; color: var(--pl-muted); }

.search {
  width: 100%;
  border: 1px solid var(--pl-line);
  border-radius: 8px;
  background: var(--pl-subtle);
  color: var(--pl-ink);
  font-family: var(--pl-font);
  font-size: 12px;
  padding: 6px 9px;
  outline: 0;
}

.search:focus { border-color: var(--pl-accent); background: var(--pl-bg); }

.tpl-list { display: flex; flex-direction: column; gap: 3px; }

.tpl-btn {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 7px 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-family: var(--pl-font);
  font-size: 12px;
  font-weight: 500;
  color: var(--pl-ink-2);
  cursor: pointer;
  text-align: left;
}

.tpl-btn.active { background: var(--pl-subtle); color: var(--pl-ink); font-weight: 600; }

.cat-pill {
  font-size: 10px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--pl-accent-soft);
  color: var(--pl-accent);
  flex-shrink: 0;
}

.main {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.m-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.m-title { font-size: 14px; font-weight: 700; color: var(--pl-ink); }
.fill-stat { font-family: var(--pl-mono); font-size: 11px; color: var(--pl-muted); font-variant-numeric: tabular-nums; }

.sentence {
  font-size: 13.5px;
  line-height: 2.1;
  color: var(--pl-ink);
}

.var-in {
  display: inline-block;
  field-sizing: content;
  min-width: 52px;
  max-width: 100%;
  border: 1px dashed var(--pl-accent);
  border-radius: 6px;
  background: var(--pl-subtle);
  color: var(--pl-accent);
  font-family: var(--pl-font);
  font-size: 12.5px;
  font-weight: 600;
  padding: 2px 8px;
  margin: 0 3px;
  outline: 0;
  transition: border-color 140ms var(--pl-ease), background-color 140ms var(--pl-ease);
}

.var-in:focus {
  border-color: var(--pl-accent);
  background: var(--pl-bg);
}

.prev-box {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--pl-subtle);
  border: 1px solid var(--pl-line);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.prev-lbl { font-size: 10.5px; font-weight: 700; letter-spacing: 0.04em; color: var(--pl-muted); }
.prev-txt { font-size: 12.5px; line-height: 1.55; color: var(--pl-ink-2); }
.unfilled { color: #dc2626; font-family: var(--pl-mono); font-size: 12px; font-weight: 600; }
:host([theme="dark"]) .unfilled { color: #f87171; }

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 4px;
}

.toks { font-family: var(--pl-mono); font-size: 11px; color: var(--pl-muted); font-variant-numeric: tabular-nums; }

.btns { display: inline-flex; gap: 6px; }

.btn {
  appearance: none;
  border: 1px solid var(--pl-line);
  background: var(--pl-bg);
  color: var(--pl-ink);
  font-family: var(--pl-font);
  font-size: 12px;
  font-weight: 600;
  padding: 6px 11px;
  border-radius: 8px;
  cursor: pointer;
}

.btn.primary {
  background: var(--pl-accent);
  border-color: var(--pl-accent);
  color: #ffffff;
}

.btn.primary:disabled { opacity: 0.42; cursor: not-allowed; }

@media (hover: hover) and (pointer: fine) {
  .tpl-btn:not(.active):hover { background: var(--pl-subtle); }
  .btn:not(.primary):hover { background: var(--pl-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .var-in { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .var-in { transition-duration: 1ms !important; }
`;

export class DpPromptLibrary extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._templates = [];
    this._activeId = null;
    this._query = "";
    this._values = {};
    this._copied = false;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="side">
          <div class="s-head"><span>提示词模板</span><span class="s-cnt">0</span></div>
          <input class="search" type="text" placeholder="搜索模板…" aria-label="搜索模板" />
          <div class="tpl-list"></div>
        </div>
        <div class="main">
          <div class="m-head">
            <span class="m-title"></span>
            <span class="fill-stat"></span>
          </div>
          <div class="sentence"></div>
          <div class="prev-box">
            <span class="prev-lbl">实时拼装预览</span>
            <span class="prev-txt"></span>
          </div>
          <div class="foot">
            <span class="toks"></span>
            <div class="btns">
              <button class="btn copy-btn" type="button">复制</button>
              <button class="btn primary use-btn" type="button">使用此提示词 →</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this._cntEl = this.shadowRoot.querySelector(".s-cnt");
    this._searchEl = this.shadowRoot.querySelector(".search");
    this._listEl = this.shadowRoot.querySelector(".tpl-list");
    this._mTitle = this.shadowRoot.querySelector(".m-title");
    this._fillStat = this.shadowRoot.querySelector(".fill-stat");
    this._sentEl = this.shadowRoot.querySelector(".sentence");
    this._prevTxt = this.shadowRoot.querySelector(".prev-txt");
    this._toksEl = this.shadowRoot.querySelector(".toks");
    this._copyBtn = this.shadowRoot.querySelector(".copy-btn");
    this._useBtn = this.shadowRoot.querySelector(".use-btn");

    this._searchEl.addEventListener("input", () => {
      this._query = this._searchEl.value.trim().toLowerCase();
      this._renderList();
    });
    this._copyBtn.addEventListener("click", () => {
      const text = this.assembledText();
      navigator.clipboard?.writeText(text).catch(() => {});
      this._copyBtn.textContent = "已复制";
      setTimeout(() => (this._copyBtn.textContent = "复制"), 1400);
    });
    this._useBtn.addEventListener("click", () => {
      const prompt = this.assembledText();
      this.dispatchEvent(new CustomEvent("dp-use-prompt", { bubbles: true, composed: true, detail: { id: this._activeId, prompt } }));
      this._useBtn.textContent = "已填入 ✓";
      setTimeout(() => (this._useBtn.textContent = "使用此提示词 →"), 1400);
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set templates(arr) {
    this._templates = Array.isArray(arr) ? structuredClone(arr) : [];
    this._activeId = this._templates[0]?.id ?? null;
    this._values = {};
    for (const t of this._templates) {
      this._values[t.id] = { ...(t.defaults || {}) };
    }
    this._render();
  }

  _cur() { return this._templates.find((t) => t.id === this._activeId) || this._templates[0] || null; }

  assembledText() {
    const t = this._cur();
    if (!t) return "";
    const vals = this._values[t.id] || {};
    return t.template.replace(/\{(\w+)\}/g, (_, k) => (vals[k]?.trim() ? vals[k].trim() : `{${k}}`));
  }

  _updatePreview() {
    const t = this._cur();
    if (!t) return;
    const vals = this._values[t.id] || {};
    const keys = [...t.template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    const filled = keys.filter((k) => Boolean(vals[k]?.trim())).length;
    this._fillStat.textContent = `已填 ${filled} / ${keys.length} 个变量`;
    this._useBtn.disabled = filled < keys.length;

    const parts = t.template.split(/(\{\w+\})/g);
    this._prevTxt.innerHTML = "";
    for (const p of parts) {
      const m = p.match(/^\{(\w+)\}$/);
      if (m) {
        const val = vals[m[1]]?.trim();
        if (val) {
          const b = document.createElement("strong");
          b.textContent = val;
          this._prevTxt.appendChild(b);
        } else {
          const sp = document.createElement("span");
          sp.className = "unfilled";
          sp.textContent = `{${t.labels?.[m[1]] || m[1]}}`;
          this._prevTxt.appendChild(sp);
        }
      } else {
        this._prevTxt.appendChild(document.createTextNode(p));
      }
    }
    const chars = this.assembledText().length;
    this._toksEl.textContent = `约 ${Math.max(12, Math.round(chars * 0.7))} tokens`;
  }

  _renderList() {
    const filtered = this._query
      ? this._templates.filter((t) => `${t.title} ${t.category}`.toLowerCase().includes(this._query))
      : this._templates;
    this._cntEl.textContent = String(this._templates.length);
    this._listEl.innerHTML = "";
    for (const t of filtered) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tpl-btn" + (t.id === this._activeId ? " active" : "");
      b.innerHTML = `<span></span><span class="cat-pill"></span>`;
      b.querySelector("span").textContent = t.title;
      b.querySelector(".cat-pill").textContent = t.category;
      b.addEventListener("click", () => { this._activeId = t.id; this._render(); });
      this._listEl.appendChild(b);
    }
  }

  _render() {
    this._renderList();
    const t = this._cur();
    if (!t) return;
    this._mTitle.textContent = t.title;
    const vals = (this._values[t.id] ||= {});
    this._sentEl.innerHTML = "";
    for (const part of t.template.split(/(\{\w+\})/g)) {
      const m = part.match(/^\{(\w+)\}$/);
      if (m) {
        const key = m[1];
        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "var-in";
        inp.placeholder = t.labels?.[key] || key;
        inp.value = vals[key] || "";
        inp.setAttribute("aria-label", inp.placeholder);
        inp.addEventListener("input", () => {
          vals[key] = inp.value;
          this._updatePreview();
        });
        this._sentEl.appendChild(inp);
      } else {
        this._sentEl.appendChild(document.createTextNode(part));
      }
    }
    this._updatePreview();
  }
}

if (!customElements.get("dp-prompt-library")) {
  customElements.define("dp-prompt-library", DpPromptLibrary);
}
