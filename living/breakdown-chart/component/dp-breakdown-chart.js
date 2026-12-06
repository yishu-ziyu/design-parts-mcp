// Visual reference: affectui.com public Breakdown Chart showcase (https://www.affectui.com/components/breakdown-chart)
// Implemented from scratch as a zero-dependency native Web Component (<dp-breakdown-chart>) with measure/slice pickers, stacked bars & bidirectionally linked breakdown table.

const STYLES = `
:host {
  --bc-bg: var(--dp-surface, #ffffff);
  --bc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --bc-ink: var(--dp-ink, #17181a);
  --bc-ink-2: var(--dp-ink-2, #3d3d3a);
  --bc-muted: var(--dp-muted, #787874);
  --bc-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --bc-radius: var(--dp-radius, 14px);
  --bc-accent: var(--dp-accent, #2558e8);
  --bc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --bc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --bc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --bc-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(560px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--bc-font);
  color: var(--bc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --bc-bg: var(--dp-surface, #1c1d21);
  --bc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --bc-ink: var(--dp-ink, #f2f2f0);
  --bc-ink-2: var(--dp-ink-2, #c8c8c2);
  --bc-muted: var(--dp-muted, #92928c);
  --bc-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --bc-accent: var(--dp-accent, #5b8cff);
  --bc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  min-width: 0;
  background: var(--bc-bg);
  border: 1px solid var(--bc-line);
  border-radius: var(--bc-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.title { font-size: 14px; font-weight: 700; color: var(--bc-ink); }
.total { font-family: var(--bc-mono); font-size: 12.5px; color: var(--bc-muted); font-variant-numeric: tabular-nums; }
.total strong { color: var(--bc-ink); }

.pickers {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.picker {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.p-lbl { font-size: 11px; color: var(--bc-muted); }

.p-sel {
  width: 100%;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--bc-line);
  background: var(--bc-subtle);
  color: var(--bc-ink);
  font-family: var(--bc-font);
  font-size: 12.5px;
  font-weight: 500;
  padding: 0 8px;
  cursor: pointer;
}

.bars-area {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  align-items: end;
  gap: 12px;
  height: 128px;
  padding: 8px 6px 4px;
  border-bottom: 1px solid var(--bc-line);
}

.col {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  cursor: pointer;
  transition: opacity 150ms var(--bc-ease);
}

.bars-area.dimmed .col:not(.active) { opacity: 0.36; }

.stack {
  width: min(26px, 70%);
  display: flex;
  flex-direction: column-reverse;
  gap: 1.5px;
  align-items: stretch;
  transition: height 280ms var(--bc-ease);
}

.seg {
  border-radius: 3px;
  min-height: 2px;
}

.c-lbl {
  font-size: 11px;
  color: var(--bc-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.col.active .c-lbl { color: var(--bc-ink); font-weight: 600; }

.tbl-wrap {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 390px;
  border-collapse: collapse;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

th {
  text-align: right;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--bc-muted);
  padding: 5px 6px;
  border-bottom: 1px solid var(--bc-line);
  white-space: nowrap;
}

th:first-child, td:first-child { text-align: left; }

.dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 2px;
  margin-right: 4px;
  vertical-align: middle;
}

td {
  text-align: right;
  padding: 6px;
  border-bottom: 1px solid var(--bc-line);
  color: var(--bc-ink-2);
  font-family: var(--bc-mono);
}

td:first-child { font-family: var(--bc-font); font-weight: 500; color: var(--bc-ink); }
td.sum { font-weight: 600; color: var(--bc-ink); }
tbody tr:last-child td { border-bottom: 0; }
tbody tr { cursor: pointer; transition: background-color 130ms var(--bc-ease); }
tbody tr.active { background: var(--bc-accent-soft); }

@media (hover: hover) and (pointer: fine) {
  tbody tr:hover { background: var(--bc-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .col, .stack, tbody tr { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .col,
:host([reduced-motion]) .stack,
:host([reduced-motion]) tbody tr { transition-duration: 1ms !important; }
`;

export class DpBreakdownChart extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._views = {};
    this._viewKey = "";
    this._hoverIdx = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <span class="title"></span>
          <span class="total"></span>
        </div>
        <div class="pickers">
          <label class="picker">
            <span class="p-lbl">统计指标</span>
            <select class="p-sel measure-sel" aria-label="统计指标"></select>
          </label>
          <label class="picker">
            <span class="p-lbl">高亮分项</span>
            <select class="p-sel seg-sel" aria-label="高亮分项"></select>
          </label>
        </div>
        <div class="bars-area"></div>
        <div class="tbl-wrap"><table><thead></thead><tbody></tbody></table></div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._totalEl = this.shadowRoot.querySelector(".total");
    this._measureSel = this.shadowRoot.querySelector(".measure-sel");
    this._segSel = this.shadowRoot.querySelector(".seg-sel");
    this._barsEl = this.shadowRoot.querySelector(".bars-area");
    this._thead = this.shadowRoot.querySelector("thead");
    this._tbody = this.shadowRoot.querySelector("tbody");
    this._segFilter = "all";

    this._measureSel.addEventListener("change", () => {
      this._viewKey = this._measureSel.value;
      this._hoverIdx = null;
      this._render();
      this.dispatchEvent(new CustomEvent("dp-view-change", { bubbles: true, composed: true, detail: { view: this._viewKey } }));
    });
    this._segSel.addEventListener("change", () => {
      this._segFilter = this._segSel.value;
      this._render();
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set views(obj) {
    this._views = obj && typeof obj === "object" ? obj : {};
    const keys = Object.keys(this._views);
    if (keys.length && !this._views[this._viewKey]) this._viewKey = keys[0];
    this._render();
  }

  _setHover(idx) {
    this._hoverIdx = idx;
    this._barsEl.classList.toggle("dimmed", idx != null);
    [...this._barsEl.children].forEach((c, i) => c.classList.toggle("active", i === idx));
    [...this._tbody.children].forEach((r, i) => r.classList.toggle("active", i === idx));
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "维度拆解";
    const keys = Object.keys(this._views);
    if (!keys.length) return;
    if (this._measureSel.options.length !== keys.length) {
      this._measureSel.innerHTML = keys.map((k) => `<option value="${k}">${this._views[k].label}</option>`).join("");
    }
    this._measureSel.value = this._viewKey;

    const view = this._views[this._viewKey];
    const segs = view.segments || [];
    const expectedSegOpts = 1 + segs.length;
    if (this._segSel.options.length !== expectedSegOpts) {
      this._segSel.innerHTML = `<option value="all">全部堆叠</option>` + segs.map((s) => `<option value="${s.key}">${s.label}</option>`).join("");
    }
    this._segSel.value = this._segFilter;

    const rows = view.rows || [];
    const rowSum = (r) => (this._segFilter === "all" ? segs.reduce((a, s) => a + (r.values[s.key] || 0), 0) : (r.values[this._segFilter] || 0));
    const grand = rows.reduce((a, r) => a + rowSum(r), 0);
    const maxSum = Math.max(...rows.map(rowSum), 1);
    this._totalEl.innerHTML = `总计 <strong>${grand.toLocaleString("en-US")}</strong> ${view.unit || ""}`;

    // Bars
    this._barsEl.innerHTML = "";
    this._barsEl.classList.toggle("dimmed", this._hoverIdx != null);
    rows.forEach((r, idx) => {
      const sum = rowSum(r);
      const col = document.createElement("div");
      col.className = "col" + (this._hoverIdx === idx ? " active" : "");
      const stack = document.createElement("div");
      stack.className = "stack";
      const totalPx = Math.max(8, Math.round((sum / maxSum) * 94));
      stack.style.height = `${totalPx}px`;

      const activeSegs = this._segFilter === "all" ? segs : segs.filter((s) => s.key === this._segFilter);
      activeSegs.forEach((s) => {
        const val = r.values[s.key] || 0;
        if (!val) return;
        const el = document.createElement("span");
        el.className = "seg";
        el.style.flex = `${val} 0 0`;
        el.style.background = s.color;
        stack.appendChild(el);
      });
      const lbl = document.createElement("span");
      lbl.className = "c-lbl";
      lbl.textContent = r.name;
      col.append(stack, lbl);
      col.addEventListener("pointerenter", () => this._setHover(idx));
      col.addEventListener("pointerleave", () => this._setHover(null));
      this._barsEl.appendChild(col);
    });

    // Linked table
    this._thead.innerHTML = `<tr><th>${view.sliceLabel || "分组"}</th><th>合计</th>${segs.map((s) => `<th><span class="dot" style="background:${s.color}"></span>${s.label}</th>`).join("")}</tr>`;
    this._tbody.innerHTML = "";
    rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      if (this._hoverIdx === idx) tr.classList.add("active");
      tr.innerHTML = `<td>${r.name}</td><td class="sum">${rowSum(r)}</td>${segs.map((s) => `<td>${r.values[s.key] ?? 0}</td>`).join("")}`;
      tr.addEventListener("pointerenter", () => this._setHover(idx));
      tr.addEventListener("pointerleave", () => this._setHover(null));
      this._tbody.appendChild(tr);
    });
  }
}

if (!customElements.get("dp-breakdown-chart")) {
  customElements.define("dp-breakdown-chart", DpBreakdownChart);
}
