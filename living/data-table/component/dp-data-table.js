// Visual reference: affectui.com public Data Table showcase (https://www.affectui.com/components/data-table)
// Implemented from scratch as a zero-dependency native Web Component (<dp-data-table>) with cell/range selection, inline editing, tag picker, TSV copy/paste, sort & 100-step undo/redo.

const STYLES = `
:host {
  --dt-bg: var(--dp-surface, #ffffff);
  --dt-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --dt-ink: var(--dp-ink, #17181a);
  --dt-ink-2: var(--dp-ink-2, #3d3d3a);
  --dt-muted: var(--dp-muted, #787874);
  --dt-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --dt-radius: var(--dp-radius, 14px);
  --dt-accent: var(--dp-accent, #2558e8);
  --dt-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --dt-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dt-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --dt-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(620px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--dt-font);
  color: var(--dt-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --dt-bg: var(--dp-surface, #1c1d21);
  --dt-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --dt-ink: var(--dp-ink, #f2f2f0);
  --dt-ink-2: var(--dp-ink-2, #c8c8c2);
  --dt-muted: var(--dp-muted, #92928c);
  --dt-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --dt-accent: var(--dp-accent, #5b8cff);
  --dt-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.20));
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  min-width: 0;
  background: var(--dt-bg);
  border: 1px solid var(--dt-line);
  border-radius: var(--dt-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--dt-line);
}

.h-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.h-icon {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--dt-accent-soft);
  color: var(--dt-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--dt-ink);
}

.sel-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--dt-accent-soft);
  color: var(--dt-accent);
  font-variant-numeric: tabular-nums;
}

.sel-badge[hidden] { display: none; }

.tools {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.tool-btn {
  appearance: none;
  border: 0;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: transparent;
  color: var(--dt-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.tool-btn:disabled { opacity: 0.32; cursor: default; }

.scroller {
  width: 100%;
  overflow-x: auto;
  outline: none;
}

table {
  width: 100%;
  min-width: 460px;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 13px;
}

thead th {
  text-align: left;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--dt-muted);
  border-bottom: 1px solid var(--dt-line);
  padding: 0;
  user-select: none;
}

.th-btn {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 8px 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--dt-muted);
  font-family: var(--dt-font);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}

.sort-arrow {
  width: 11px;
  height: 11px;
  opacity: 0;
  transition: transform 160ms var(--dt-ease), opacity 140ms var(--dt-ease);
}

.th-btn[data-sort="asc"] .sort-arrow { opacity: 1; transform: rotate(0deg); color: var(--dt-accent); }
.th-btn[data-sort="desc"] .sort-arrow { opacity: 1; transform: rotate(180deg); color: var(--dt-accent); }

th.chk-col, td.chk-col {
  width: 38px;
  text-align: center;
  padding: 0;
}

.chk {
  width: 15px;
  height: 15px;
  accent-color: var(--dt-accent);
  cursor: pointer;
  vertical-align: middle;
}

tbody tr {
  border-bottom: 1px solid var(--dt-line);
}

tbody tr:last-child { border-bottom: 0; }
tbody tr.checked { background: color-mix(in srgb, var(--dt-accent-soft) 40%, transparent); }

td.cell {
  position: relative;
  padding: 8px 10px;
  color: var(--dt-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: cell;
  user-select: none;
}

td.cell.in-range {
  background: var(--dt-accent-soft);
}

td.cell.active {
  box-shadow: inset 0 0 0 1.8px var(--dt-accent);
  background: color-mix(in srgb, var(--dt-accent-soft) 65%, transparent);
}

td.cell.num {
  font-family: var(--dt-mono);
  font-variant-numeric: tabular-nums;
}

.c-title { font-weight: 600; color: var(--dt-ink); }
.c-link { color: var(--dt-ink-2); text-decoration: underline; text-decoration-color: var(--dt-line); text-underline-offset: 2px; }

.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  background: var(--dt-subtle);
  color: var(--dt-ink-2);
}

.tag[data-tone="blue"] { background: rgba(37, 88, 232, 0.12); color: var(--dt-accent); }
.tag[data-tone="violet"] { background: rgba(124, 58, 237, 0.12); color: #7c3aed; }
.tag[data-tone="green"] { background: rgba(22, 163, 74, 0.12); color: #15803d; }
.tag[data-tone="amber"] { background: rgba(217, 119, 6, 0.13); color: #b45309; }
.tag[data-tone="pink"] { background: rgba(219, 39, 119, 0.12); color: #be185d; }

:host([theme="dark"]) .tag[data-tone="violet"] { color: #b794f4; }
:host([theme="dark"]) .tag[data-tone="green"] { color: #4ade80; }
:host([theme="dark"]) .tag[data-tone="amber"] { color: #fbbf24; }
:host([theme="dark"]) .tag[data-tone="pink"] { color: #f472b6; }

.edit-in {
  width: 100%;
  border: 0;
  outline: 0;
  background: var(--dt-bg);
  color: var(--dt-ink);
  font-family: inherit;
  font-size: 13px;
  padding: 0;
  margin: 0;
}

.tag-select {
  width: 100%;
  border: 0;
  outline: 0;
  background: var(--dt-bg);
  color: var(--dt-ink);
  font-family: var(--dt-font);
  font-size: 12.5px;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 14px;
  border-top: 1px solid var(--dt-line);
  background: var(--dt-subtle);
  font-size: 11.5px;
  color: var(--dt-muted);
}

.add-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dt-ink-2);
  font-family: var(--dt-font);
  font-size: 12px;
  font-weight: 500;
  padding: 3px 6px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.add-btn[hidden] { display: none; }

@media (hover: hover) and (pointer: fine) {
  .tool-btn:not(:disabled):hover { background: var(--dt-subtle); color: var(--dt-ink); }
  .th-btn:hover { color: var(--dt-ink); }
  .add-btn:hover { background: var(--dt-line); color: var(--dt-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .sort-arrow { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .sort-arrow { transition-duration: 1ms !important; }
`;

function formatNumber(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v ?? "");
  const sign = n < 0 ? "−" : "";
  return sign + Math.abs(n).toLocaleString("en-US");
}

export class DpDataTable extends HTMLElement {
  static observedAttributes = ["title", "editable", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._columns = [];
    this._rows = [];
    this._tagTones = {};
    this._checked = new Set();
    this._sort = { key: null, dir: null };
    this._active = { r: 0, c: 0 };
    this._anchor = { r: 0, c: 0 };
    this._editing = null;
    this._dragging = false;
    this._history = [];
    this._future = [];
    this._toast = "";
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <div class="h-left">
            <span class="h-icon" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 6h12M6 6v7.5"/></svg>
            </span>
            <span class="title"></span>
            <span class="sel-badge" hidden></span>
          </div>
          <div class="tools">
            <button class="tool-btn undo" type="button" aria-label="撤销" title="撤销 (⌘Z)" disabled>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6H10a3.5 3.5 0 1 1 0 7H7.5M4 6l2.5-2.5M4 6l2.5 2.5"/></svg>
            </button>
            <button class="tool-btn redo" type="button" aria-label="重做" title="重做 (⌘⇧Z)" disabled>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6H6a3.5 3.5 0 1 0 0 7h2.5M12 6L9.5 3.5M12 6L9.5 8.5"/></svg>
            </button>
          </div>
        </div>
        <div class="scroller" tabindex="0" role="grid">
          <table>
            <thead></thead>
            <tbody></tbody>
          </table>
        </div>
        <div class="foot">
          <button class="add-btn" type="button">+ 新增一行</button>
          <span class="hint">双击单元格编辑 · ⌘C/V 粘贴 · ⌘Z 撤销</span>
        </div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._selBadge = this.shadowRoot.querySelector(".sel-badge");
    this._undoBtn = this.shadowRoot.querySelector(".undo");
    this._redoBtn = this.shadowRoot.querySelector(".redo");
    this._scroller = this.shadowRoot.querySelector(".scroller");
    this._thead = this.shadowRoot.querySelector("thead");
    this._tbody = this.shadowRoot.querySelector("tbody");
    this._addBtn = this.shadowRoot.querySelector(".add-btn");
    this._hintEl = this.shadowRoot.querySelector(".hint");

    this._undoBtn.addEventListener("click", () => this.undo());
    this._redoBtn.addEventListener("click", () => this.redo());
    this._addBtn.addEventListener("click", () => this._addRow());
    this._scroller.addEventListener("keydown", (e) => this._onKeyDown(e));
    this._onPointerUp = () => { this._dragging = false; };
  }

  connectedCallback() {
    window.addEventListener("pointerup", this._onPointerUp);
    this._render();
  }

  disconnectedCallback() {
    window.removeEventListener("pointerup", this._onPointerUp);
  }

  attributeChangedCallback() { this._render(); }

  set columns(cols) {
    this._columns = Array.isArray(cols) ? cols : [];
    this._render();
  }
  get columns() { return this._columns; }

  set rows(arr) {
    this._rows = Array.isArray(arr) ? structuredClone(arr) : [];
    this._history = [];
    this._future = [];
    this._render();
  }
  get rows() { return structuredClone(this._rows); }

  set tagTones(map) {
    this._tagTones = map && typeof map === "object" ? map : {};
    this._render();
  }

  _isEditable() { return this.getAttribute("editable") !== "false"; }

  _pushHistory() {
    this._history.push(structuredClone(this._rows));
    if (this._history.length > 100) this._history.shift();
    this._future = [];
  }

  undo() {
    if (!this._history.length) return;
    this._future.push(structuredClone(this._rows));
    this._rows = this._history.pop();
    this._editing = null;
    this._emitRows();
    this._render();
  }

  redo() {
    if (!this._future.length) return;
    this._history.push(structuredClone(this._rows));
    this._rows = this._future.pop();
    this._editing = null;
    this._emitRows();
    this._render();
  }

  _emitRows() {
    this.dispatchEvent(new CustomEvent("dp-rows-change", { bubbles: true, composed: true, detail: { rows: this.rows } }));
  }

  _rangeBounds() {
    return {
      r0: Math.min(this._anchor.r, this._active.r),
      r1: Math.max(this._anchor.r, this._active.r),
      c0: Math.min(this._anchor.c, this._active.c),
      c1: Math.max(this._anchor.c, this._active.c),
    };
  }

  _sortBy(key) {
    if (this._sort.key === key) {
      this._sort.dir = this._sort.dir === "asc" ? "desc" : this._sort.dir === "desc" ? null : "asc";
      if (!this._sort.dir) this._sort.key = null;
    } else {
      this._sort = { key, dir: "asc" };
    }
    if (this._sort.key) {
      const k = this._sort.key;
      const mult = this._sort.dir === "asc" ? 1 : -1;
      this._pushHistory();
      this._rows.sort((a, b) => {
        const av = a[k] ?? "", bv = b[k] ?? "";
        if (typeof av === "number" && typeof bv === "number") return (av - bv) * mult;
        return String(av).localeCompare(String(bv), "zh-CN") * mult;
      });
    }
    this._render();
  }

  _addRow() {
    if (!this._isEditable()) return;
    this._pushHistory();
    const row = { id: `row-${Date.now()}` };
    for (const col of this._columns) {
      row[col.key] = col.type === "number" ? 0 : col.type === "tag" && col.options?.[0] ? col.options[0] : "";
    }
    this._rows.push(row);
    this._active = { r: this._rows.length - 1, c: 0 };
    this._anchor = { ...this._active };
    this._editing = { ...this._active, init: "" };
    this._emitRows();
    this._render();
  }

  _commitEdit(r, c, rawVal) {
    const col = this._columns[c];
    if (!col || !this._rows[r]) return;
    const nextVal = col.type === "number" ? (rawVal === "" ? "" : Number(String(rawVal).replace(/,/g, "")) || 0) : rawVal;
    if (this._rows[r][col.key] !== nextVal) {
      this._pushHistory();
      this._rows[r][col.key] = nextVal;
      this._emitRows();
    }
    this._editing = null;
    this._render();
  }

  _copySelected(cut = false) {
    const { r0, r1, c0, c1 } = this._rangeBounds();
    const lines = [];
    for (let r = r0; r <= r1; r++) {
      const vals = [];
      for (let c = c0; c <= c1; c++) {
        const key = this._columns[c]?.key;
        vals.push(String(this._rows[r]?.[key] ?? ""));
      }
      lines.push(vals.join("\t"));
    }
    navigator.clipboard?.writeText(lines.join("\n")).catch(() => {});
    if (cut && this._isEditable()) {
      this._pushHistory();
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const col = this._columns[c];
          if (col && col.editable !== false && this._rows[r]) this._rows[r][col.key] = "";
        }
      }
      this._emitRows();
      this._render();
    }
    this._toast = cut ? "已剪切选中单元格" : "已复制为制表符格式";
    this._hintEl.textContent = this._toast;
  }

  _onKeyDown(e) {
    if (this._editing) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (mod && e.key.toLowerCase() === "c") {
      e.preventDefault();
      this._copySelected(false);
      return;
    }
    if (mod && e.key.toLowerCase() === "x") {
      e.preventDefault();
      this._copySelected(true);
      return;
    }
    if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      if (this._rows.length && this._columns.length) {
        this._anchor = { r: 0, c: 0 };
        this._active = { r: this._rows.length - 1, c: this._columns.length - 1 };
        this._render();
      }
      return;
    }
    const maxR = Math.max(0, this._rows.length - 1);
    const maxC = Math.max(0, this._columns.length - 1);
    let moved = false;
    if (e.key === "ArrowDown") { this._active.r = mod ? maxR : Math.min(maxR, this._active.r + 1); moved = true; }
    else if (e.key === "ArrowUp") { this._active.r = mod ? 0 : Math.max(0, this._active.r - 1); moved = true; }
    else if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) { this._active.c = mod ? maxC : Math.min(maxC, this._active.c + 1); moved = true; }
    else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) { this._active.c = mod ? 0 : Math.max(0, this._active.c - 1); moved = true; }

    if (moved) {
      e.preventDefault();
      if (!e.shiftKey || e.key === "Tab") this._anchor = { ...this._active };
      this._render();
      return;
    }
    if ((e.key === "Enter" || e.key === "F2") && this._isEditable()) {
      const col = this._columns[this._active.c];
      if (col && col.editable !== false) {
        e.preventDefault();
        this._editing = { ...this._active, init: null };
        this._render();
      }
      return;
    }
    if ((e.key === "Backspace" || e.key === "Delete") && this._isEditable()) {
      e.preventDefault();
      const { r0, r1, c0, c1 } = this._rangeBounds();
      this._pushHistory();
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const col = this._columns[c];
          if (col && col.editable !== false && this._rows[r]) this._rows[r][col.key] = "";
        }
      }
      this._emitRows();
      this._render();
      return;
    }
    if (e.key === "Escape") {
      this._anchor = { ...this._active };
      this._render();
      return;
    }
    if (e.key.length === 1 && !mod && !e.altKey && this._isEditable()) {
      const col = this._columns[this._active.c];
      if (col && col.editable !== false && col.type !== "tag") {
        e.preventDefault();
        this._editing = { ...this._active, init: e.key };
        this._render();
      }
    }
  }

  _render() {
    const editable = this._isEditable();
    this._titleEl.textContent = this.getAttribute("title") || "数据表格";
    this._scroller.setAttribute("aria-label", this._titleEl.textContent);
    this._undoBtn.disabled = this._history.length === 0 || !editable;
    this._redoBtn.disabled = this._future.length === 0 || !editable;
    this._addBtn.hidden = !editable;
    this._selBadge.hidden = this._checked.size === 0;
    this._selBadge.textContent = `已勾 ${this._checked.size} 行`;
    if (!this._toast) this._hintEl.textContent = editable ? "双击单元格编辑 · ⌘C 复制 · ⌘Z 撤销" : "只读模式 · 支持框选与复制";

    // Header
    this._thead.innerHTML = "";
    const htr = document.createElement("tr");
    const chkTh = document.createElement("th");
    chkTh.className = "chk-col";
    const allChk = document.createElement("input");
    allChk.type = "checkbox";
    allChk.className = "chk";
    allChk.setAttribute("aria-label", "全选所有行");
    allChk.checked = this._rows.length > 0 && this._checked.size === this._rows.length;
    allChk.indeterminate = this._checked.size > 0 && this._checked.size < this._rows.length;
    allChk.addEventListener("change", () => {
      if (allChk.checked) this._rows.forEach((r) => this._checked.add(r.id));
      else this._checked.clear();
      this.dispatchEvent(new CustomEvent("dp-selection-change", { bubbles: true, composed: true, detail: { ids: [...this._checked] } }));
      this._render();
    });
    chkTh.appendChild(allChk);
    htr.appendChild(chkTh);

    for (const col of this._columns) {
      const th = document.createElement("th");
      if (col.width) th.style.width = col.width;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "th-btn";
      if (this._sort.key === col.key && this._sort.dir) btn.dataset.sort = this._sort.dir;
      btn.innerHTML = `<span></span><svg class="sort-arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 2.5v7M3 5.5L6 2.5l3 3"/></svg>`;
      btn.querySelector("span").textContent = col.label;
      btn.addEventListener("click", () => this._sortBy(col.key));
      th.appendChild(btn);
      htr.appendChild(th);
    }
    this._thead.appendChild(htr);

    // Body
    const { r0, r1, c0, c1 } = this._rangeBounds();
    this._tbody.innerHTML = "";
    this._rows.forEach((row, r) => {
      const tr = document.createElement("tr");
      if (this._checked.has(row.id)) tr.classList.add("checked");

      const cTd = document.createElement("td");
      cTd.className = "chk-col";
      const rChk = document.createElement("input");
      rChk.type = "checkbox";
      rChk.className = "chk";
      rChk.checked = this._checked.has(row.id);
      rChk.setAttribute("aria-label", `选择第 ${r + 1} 行`);
      rChk.addEventListener("change", () => {
        if (rChk.checked) this._checked.add(row.id);
        else this._checked.delete(row.id);
        this.dispatchEvent(new CustomEvent("dp-selection-change", { bubbles: true, composed: true, detail: { ids: [...this._checked] } }));
        this._render();
      });
      cTd.appendChild(rChk);
      tr.appendChild(cTd);

      this._columns.forEach((col, c) => {
        const td = document.createElement("td");
        td.className = "cell" + (col.type === "number" ? " num" : "");
        const isActive = this._active.r === r && this._active.c === c;
        const inRange = r >= r0 && r <= r1 && c >= c0 && c <= c1;
        if (inRange) td.classList.add("in-range");
        if (isActive) td.classList.add("active");

        const isEdit = this._editing && this._editing.r === r && this._editing.c === c;
        const val = row[col.key] ?? "";

        if (isEdit && col.type === "tag" && Array.isArray(col.options)) {
          const sel = document.createElement("select");
          sel.className = "tag-select";
          col.options.forEach((opt) => {
            const o = document.createElement("option");
            o.value = opt;
            o.textContent = opt;
            o.selected = opt === val;
            sel.appendChild(o);
          });
          sel.addEventListener("change", () => this._commitEdit(r, c, sel.value));
          sel.addEventListener("blur", () => this._commitEdit(r, c, sel.value));
          td.appendChild(sel);
          requestAnimationFrame(() => sel.focus());
        } else if (isEdit) {
          const inp = document.createElement("input");
          inp.className = "edit-in";
          inp.value = this._editing.init != null ? this._editing.init : String(val);
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              this._commitEdit(r, c, inp.value);
              this._active.r = Math.min(this._rows.length - 1, r + 1);
              this._anchor = { ...this._active };
              this._scroller.focus({ preventScroll: true });
            } else if (e.key === "Escape") {
              e.preventDefault();
              this._editing = null;
              this._render();
              this._scroller.focus({ preventScroll: true });
            }
          });
          inp.addEventListener("blur", () => this._commitEdit(r, c, inp.value));
          td.appendChild(inp);
          requestAnimationFrame(() => {
            inp.focus();
            if (this._editing?.init == null) inp.select();
          });
        } else {
          if (col.type === "tag" && val) {
            const sp = document.createElement("span");
            sp.className = "tag";
            sp.dataset.tone = this._tagTones[val] || "gray";
            sp.textContent = String(val);
            td.appendChild(sp);
          } else if (col.type === "title") {
            const sp = document.createElement("span");
            sp.className = "c-title";
            sp.textContent = String(val);
            td.appendChild(sp);
          } else if (col.type === "link") {
            const sp = document.createElement("span");
            sp.className = "c-link";
            sp.textContent = String(val);
            td.appendChild(sp);
          } else if (col.type === "number" && val !== "") {
            td.textContent = formatNumber(val);
          } else {
            td.textContent = String(val);
          }
        }

        td.addEventListener("pointerdown", (e) => {
          if (isEdit) return;
          this._dragging = true;
          this._active = { r, c };
          if (!e.shiftKey) this._anchor = { r, c };
          this._toast = "";
          this._scroller.focus({ preventScroll: true });
          this._render();
        });
        td.addEventListener("pointerenter", () => {
          if (!this._dragging || this._editing) return;
          this._active = { r, c };
          this._render();
        });
        td.addEventListener("dblclick", () => {
          if (!editable || col.editable === false) return;
          this._editing = { r, c, init: null };
          this._render();
        });
        tr.appendChild(td);
      });
      this._tbody.appendChild(tr);
    });
  }
}

if (!customElements.get("dp-data-table")) {
  customElements.define("dp-data-table", DpDataTable);
}
