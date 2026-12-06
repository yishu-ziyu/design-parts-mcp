// Visual reference: affectui.com public Memory Panel showcase (https://www.affectui.com/components/memory-panel)
// Implemented from scratch as a zero-dependency native Web Component (<dp-memory-panel>) with master switch, category filters, inline edit, pause & forget-with-undo tray.

const STYLES = `
:host {
  --mp-bg: var(--dp-surface, #ffffff);
  --mp-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --mp-ink: var(--dp-ink, #17181a);
  --mp-ink-2: var(--dp-ink-2, #3d3d3a);
  --mp-muted: var(--dp-muted, #787874);
  --mp-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --mp-radius: var(--dp-radius, 15px);
  --mp-accent: var(--dp-accent, #2558e8);
  --mp-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --mp-warn: #b45309;
  --mp-warn-soft: rgba(217, 119, 6, 0.13);
  --mp-danger: var(--dp-danger, #c93b2b);
  --mp-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --mp-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --mp-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(440px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--mp-font);
  color: var(--mp-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --mp-bg: var(--dp-surface, #1c1d21);
  --mp-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --mp-ink: var(--dp-ink, #f2f2f0);
  --mp-ink-2: var(--dp-ink-2, #c8c8c2);
  --mp-muted: var(--dp-muted, #92928c);
  --mp-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --mp-accent: var(--dp-accent, #5b8cff);
  --mp-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --mp-warn: #fbbf24;
  --mp-warn-soft: rgba(245, 158, 11, 0.16);
  --mp-danger: var(--dp-danger, #f06a5c);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--mp-bg);
  border: 1px solid var(--mp-line);
  border-radius: var(--mp-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.head {
  padding: 13px 15px 10px;
  border-bottom: 1px solid var(--mp-line);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.h-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.h-left { display: inline-flex; align-items: center; gap: 7px; }
.title { font-size: 14px; font-weight: 700; color: var(--mp-ink); }
.cnt { font-family: var(--mp-mono); font-size: 11px; padding: 1px 6px; border-radius: 999px; background: var(--mp-subtle); color: var(--mp-muted); }

.master {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--mp-ink-2);
  cursor: pointer;
  user-select: none;
}

.sw {
  appearance: none;
  width: 32px;
  height: 18px;
  border-radius: 999px;
  background: var(--mp-line);
  position: relative;
  cursor: pointer;
  transition: background-color 180ms var(--mp-ease);
}

.sw::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: #ffffff;
  transition: transform 200ms var(--mp-ease);
}

.sw:checked { background: var(--mp-accent); }
.sw:checked::after { transform: translateX(14px); }

.off-banner {
  padding: 7px 10px;
  border-radius: 8px;
  background: var(--mp-subtle);
  font-size: 11.5px;
  color: var(--mp-muted);
}

.off-banner[hidden] { display: none; }

.cats { display: flex; gap: 5px; overflow-x: auto; }

.cat-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--mp-muted);
  font-family: var(--mp-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
}

.cat-btn[aria-pressed="true"] {
  background: var(--mp-subtle);
  border-color: var(--mp-line);
  color: var(--mp-ink);
}

.list {
  max-height: 320px;
  overflow-y: auto;
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.list.muted { opacity: 0.55; }

.row {
  padding: 8px 9px;
  border-radius: 9px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: background-color 140ms var(--mp-ease);
}

.row.paused .m-txt { color: var(--mp-muted); }

.m-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.m-txt { font-size: 12.5px; line-height: 1.45; color: var(--mp-ink); font-weight: 500; flex: 1; }

.m-acts { display: inline-flex; gap: 4px; flex-shrink: 0; }

.m-btn {
  appearance: none;
  border: 1px solid var(--mp-line);
  background: var(--mp-bg);
  color: var(--mp-muted);
  font-family: var(--mp-font);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 6px;
  cursor: pointer;
}

.m-btn.del { color: var(--mp-danger); }

.m-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--mp-muted);
}

.p-tag {
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--mp-warn-soft);
  color: var(--mp-warn);
  font-weight: 600;
}

.edit-in {
  width: 100%;
  border: 1px solid var(--mp-accent);
  border-radius: 7px;
  background: var(--mp-bg);
  color: var(--mp-ink);
  font-family: var(--mp-font);
  font-size: 12.5px;
  padding: 5px 8px;
  outline: 0;
}

.add-row {
  padding: 8px 12px;
  border-top: 1px solid var(--mp-line);
  display: flex;
  align-items: center;
  gap: 6px;
}

.add-in {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--mp-ink);
  font-family: var(--mp-font);
  font-size: 12.5px;
}

.add-btn {
  appearance: none;
  border: 1px solid var(--mp-line);
  background: var(--mp-subtle);
  color: var(--mp-ink);
  font-family: var(--mp-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: 7px;
  cursor: pointer;
}

.undo-tray {
  padding: 8px 14px;
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.undo-tray[hidden] { display: none; }

.undo-btn {
  appearance: none;
  border: 0;
  background: var(--mp-accent);
  color: #ffffff;
  font-family: var(--mp-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--mp-subtle); }
  .m-btn:hover { color: var(--mp-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .sw, .sw::after, .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .sw,
:host([reduced-motion]) .sw::after,
:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpMemoryPanel extends HTMLElement {
  static observedAttributes = ["enabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._items = [];
    this._cat = "all";
    this._editId = null;
    this._lastDeleted = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <div class="h-top">
            <span class="h-left"><span class="title">已保存偏好</span><span class="cnt">0</span></span>
            <label class="master"><span>启用记忆</span><input class="sw" type="checkbox" role="switch" checked /></label>
          </div>
          <div class="off-banner" hidden>已暂停读取与写入；下方已有条目不会被删除。</div>
          <div class="cats" role="group" aria-label="分类筛选"></div>
        </div>
        <div class="list"></div>
        <div class="add-row">
          <input class="add-in" type="text" placeholder="+ 新增一条长期偏好并回车…" />
          <button class="add-btn" type="button">添加</button>
        </div>
        <div class="undo-tray" role="status" aria-live="polite" hidden>
          <span class="u-txt"></span>
          <button class="undo-btn" type="button">撤销遗忘</button>
        </div>
      </div>
    `;
    this._cntEl = this.shadowRoot.querySelector(".cnt");
    this._swEl = this.shadowRoot.querySelector(".sw");
    this._offEl = this.shadowRoot.querySelector(".off-banner");
    this._catsEl = this.shadowRoot.querySelector(".cats");
    this._listEl = this.shadowRoot.querySelector(".list");
    this._addIn = this.shadowRoot.querySelector(".add-in");
    this._undoTray = this.shadowRoot.querySelector(".undo-tray");
    this._uTxt = this.shadowRoot.querySelector(".u-txt");

    this._swEl.addEventListener("change", () => {
      this.setAttribute("enabled", this._swEl.checked ? "true" : "false");
      this._render();
      this.dispatchEvent(new CustomEvent("dp-toggle", { bubbles: true, composed: true, detail: { enabled: this._swEl.checked } }));
    });
    const addNow = () => {
      const text = this._addIn.value.trim();
      if (!text) return;
      this._items.unshift({ id: `m-${Date.now()}`, category: this._cat === "all" ? "偏好" : this._cat, text, source: "手动添加", date: "刚刚", paused: false });
      this._addIn.value = "";
      this._render();
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { count: this._items.length } }));
    };
    this.shadowRoot.querySelector(".add-btn").addEventListener("click", addNow);
    this._addIn.addEventListener("keydown", (e) => { if (e.key === "Enter") addNow(); });
    this.shadowRoot.querySelector(".undo-btn").addEventListener("click", () => {
      if (!this._lastDeleted) return;
      this._items.splice(this._lastDeleted.idx, 0, this._lastDeleted.item);
      this._lastDeleted = null;
      this._render();
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set memories(arr) {
    this._items = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }

  get count() { return this._items.length; }

  forget(id) {
    const idx = this._items.findIndex((x) => x.id === id);
    if (idx === -1) return;
    this._lastDeleted = { idx, item: this._items.splice(idx, 1)[0] };
    this._render();
    this.dispatchEvent(new CustomEvent("dp-forget", { bubbles: true, composed: true, detail: { id } }));
  }

  _render() {
    const enabled = this.getAttribute("enabled") !== "false";
    this._swEl.checked = enabled;
    this._offEl.hidden = enabled;
    this._listEl.classList.toggle("muted", !enabled);
    this._cntEl.textContent = String(this._items.length);

    const cats = ["all", ...new Set(this._items.map((x) => x.category))];
    this._catsEl.innerHTML = "";
    for (const c of cats) {
      const cnt = c === "all" ? this._items.length : this._items.filter((x) => x.category === c).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cat-btn";
      b.setAttribute("aria-pressed", String(this._cat === c));
      b.textContent = `${c === "all" ? "全部" : c} ${cnt}`;
      b.addEventListener("click", () => { this._cat = c; this._render(); });
      this._catsEl.appendChild(b);
    }

    const shown = this._cat === "all" ? this._items : this._items.filter((x) => x.category === this._cat);
    this._listEl.innerHTML = "";
    for (const m of shown) {
      const row = document.createElement("div");
      row.className = "row" + (m.paused ? " paused" : "");
      if (this._editId === m.id) {
        row.innerHTML = `<input class="edit-in" type="text" />`;
        const inp = row.querySelector("input");
        inp.value = m.text;
        const save = () => {
          if (inp.value.trim()) m.text = inp.value.trim();
          this._editId = null;
          this._render();
        };
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") save();
          else if (e.key === "Escape") { this._editId = null; this._render(); }
        });
        inp.addEventListener("blur", save);
        requestAnimationFrame(() => inp.focus());
      } else {
        row.innerHTML = `
          <div class="m-top">
            <span class="m-txt"></span>
            <span class="m-acts">
              <button class="m-btn edit" type="button">改</button>
              <button class="m-btn pause" type="button">${m.paused ? "恢复" : "暂停"}</button>
              <button class="m-btn del" type="button">遗忘</button>
            </span>
          </div>
          <div class="m-meta">
            <span>${m.source} · ${m.date}</span>
            ${m.paused ? `<span class="p-tag">已暂停</span>` : ""}
          </div>
        `;
        row.querySelector(".m-txt").textContent = m.text;
        row.querySelector(".edit").addEventListener("click", () => { this._editId = m.id; this._render(); });
        row.querySelector(".pause").addEventListener("click", () => { m.paused = !m.paused; this._render(); });
        row.querySelector(".del").addEventListener("click", () => this.forget(m.id));
      }
      this._listEl.appendChild(row);
    }

    this._undoTray.hidden = !this._lastDeleted;
    if (this._lastDeleted) {
      this._uTxt.textContent = `已遗忘：「${this._lastDeleted.item.text.slice(0, 18)}…」`;
    }
  }
}

if (!customElements.get("dp-memory-panel")) {
  customElements.define("dp-memory-panel", DpMemoryPanel);
}
