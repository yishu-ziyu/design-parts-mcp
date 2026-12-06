// Visual reference: affectui.com public Model Usage showcase (https://www.affectui.com/components/model-usage)
// Implemented from scratch as a zero-dependency native Web Component (<dp-model-usage>) with per-provider stacked model bars, metric switching (Tokens/Cost/Requests) & linked task breakdown.

const STYLES = `
:host {
  --mu-bg: var(--dp-surface, #ffffff);
  --mu-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --mu-ink: var(--dp-ink, #17181a);
  --mu-ink-2: var(--dp-ink-2, #3d3d3a);
  --mu-muted: var(--dp-muted, #787874);
  --mu-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --mu-radius: var(--dp-radius, 14px);
  --mu-accent: var(--dp-accent, #2558e8);
  --mu-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --mu-good: var(--dp-success, #1f7a4c);
  --mu-good-soft: rgba(31, 122, 76, 0.11);
  --mu-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --mu-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --mu-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(520px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--mu-font);
  color: var(--mu-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --mu-bg: var(--dp-surface, #1c1d21);
  --mu-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --mu-ink: var(--dp-ink, #f2f2f0);
  --mu-ink-2: var(--dp-ink-2, #c8c8c2);
  --mu-muted: var(--dp-muted, #92928c);
  --mu-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --mu-accent: var(--dp-accent, #5b8cff);
  --mu-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --mu-good: var(--dp-success, #4ec283);
  --mu-good-soft: rgba(78, 194, 131, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--mu-bg);
  border: 1px solid var(--mu-line);
  border-radius: var(--mu-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.sum {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 7px;
  font-size: 12.5px;
  color: var(--mu-muted);
}

.sum strong {
  font-family: var(--mu-mono);
  font-size: 15px;
  font-weight: 700;
  color: var(--mu-ink);
  font-variant-numeric: tabular-nums;
}

.delta {
  font-family: var(--mu-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--mu-good-soft);
  color: var(--mu-good);
}

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--mu-subtle);
  border: 1px solid var(--mu-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--mu-muted);
  font-family: var(--mu-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] {
  background: var(--mu-bg);
  color: var(--mu-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.bars-row {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  align-items: end;
  gap: 14px;
  height: 154px;
  padding: 18px 8px 6px;
  border-bottom: 1px solid var(--mu-line);
}

.p-col {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  cursor: pointer;
  transition: opacity 150ms var(--mu-ease);
}

.bars-row.selected .p-col:not(.active) { opacity: 0.36; }

.p-total {
  font-family: var(--mu-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--mu-muted);
  font-variant-numeric: tabular-nums;
}

.p-col.active .p-total { color: var(--mu-ink); }

.stack {
  width: min(56px, 84%);
  display: flex;
  flex-direction: column-reverse;
  gap: 2px;
  transition: height 300ms var(--mu-ease);
}

.m-seg {
  border-radius: 4px;
  min-height: 4px;
}

.p-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--mu-ink-2);
}

.p-col.active .p-name { color: var(--mu-ink); }

.tasks-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--mu-muted);
}

.clear-filter {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--mu-accent);
  font-family: var(--mu-font);
  font-size: 11.5px;
  cursor: pointer;
  padding: 0;
}

.tasks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 14px;
}

@media (max-width: 420px) {
  .tasks { grid-template-columns: 1fr; }
}

.t-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.t-name { min-width: 44px; color: var(--mu-ink); font-weight: 500; }

.t-bar {
  display: block;
  flex: 1;
  height: 5px;
  border-radius: 999px;
  background: var(--mu-subtle);
  overflow: hidden;
}

.t-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 280ms var(--mu-ease);
}

.t-pct {
  font-family: var(--mu-mono);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--mu-ink-2);
  width: 34px;
  text-align: right;
}

@media (hover: hover) and (pointer: fine) {
  .p-col:hover .p-total { color: var(--mu-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .p-col, .stack, .t-fill { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .p-col,
:host([reduced-motion]) .stack,
:host([reduced-motion]) .t-fill { transition-duration: 1ms !important; }
`;

export class DpModelUsage extends HTMLElement {
  static observedAttributes = ["metric", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = {};
    this._metric = "tokens";
    this._selectedProvider = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <div class="sum">
            <span>本周总量</span>
            <strong class="total-val"></strong>
            <span class="delta"></span>
          </div>
          <div class="seg" role="group" aria-label="计量维度">
            <button class="seg-btn" data-m="tokens" type="button">Token</button>
            <button class="seg-btn" data-m="cost" type="button">费用</button>
            <button class="seg-btn" data-m="requests" type="button">请求数</button>
          </div>
        </div>
        <div class="bars-row"></div>
        <div class="tasks-head">
          <span class="t-scope"></span>
          <button class="clear-filter" type="button" hidden>查看全部厂商</button>
        </div>
        <div class="tasks"></div>
      </div>
    `;
    this._totalEl = this.shadowRoot.querySelector(".total-val");
    this._deltaEl = this.shadowRoot.querySelector(".delta");
    this._barsEl = this.shadowRoot.querySelector(".bars-row");
    this._scopeEl = this.shadowRoot.querySelector(".t-scope");
    this._clearBtn = this.shadowRoot.querySelector(".clear-filter");
    this._tasksEl = this.shadowRoot.querySelector(".tasks");

    this.shadowRoot.querySelectorAll(".seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        this._metric = b.dataset.m;
        this.setAttribute("metric", this._metric);
        this.dispatchEvent(new CustomEvent("dp-metric-change", { bubbles: true, composed: true, detail: { metric: this._metric } }));
        this._render();
      });
    });
    this._clearBtn.addEventListener("click", () => {
      this._selectedProvider = null;
      this._render();
    });
  }

  connectedCallback() {
    if (this.getAttribute("metric")) this._metric = this.getAttribute("metric");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "metric" && next) this._metric = next;
    this._render();
  }

  set usageData(obj) {
    this._data = obj && typeof obj === "object" ? obj : {};
    this._render();
  }

  _fmt(v, unit) {
    if (unit === "$") return `$${v.toLocaleString("en-US")}`;
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
    if (v >= 1000) return `${Math.round(v / 1000)}k`;
    return String(v);
  }

  _render() {
    this.shadowRoot.querySelectorAll(".seg-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.m === this._metric));
    });
    const ds = this._data[this._metric];
    if (!ds) return;
    const providers = ds.providers || [];
    const provSum = (p) => (p.models || []).reduce((a, m) => a + m.value, 0);
    const grand = providers.reduce((a, p) => a + provSum(p), 0);
    const maxP = Math.max(...providers.map(provSum), 1);

    this._totalEl.textContent = this._fmt(grand, ds.unit);
    this._deltaEl.textContent = ds.delta || "";
    this._deltaEl.hidden = !ds.delta;

    this._barsEl.innerHTML = "";
    this._barsEl.classList.toggle("selected", Boolean(this._selectedProvider));
    providers.forEach((p) => {
      const sum = provSum(p);
      const active = this._selectedProvider === p.id;
      const col = document.createElement("div");
      col.className = "p-col" + (active ? " active" : "");
      col.title = (p.models || []).map((m) => `${m.name}: ${this._fmt(m.value, ds.unit)}`).join(" · ");

      const tot = document.createElement("span");
      tot.className = "p-total";
      tot.textContent = this._fmt(sum, ds.unit);

      const stack = document.createElement("div");
      stack.className = "stack";
      stack.style.height = `${Math.max(16, Math.round((sum / maxP) * 96))}px`;
      (p.models || []).forEach((m) => {
        const seg = document.createElement("span");
        seg.className = "m-seg";
        seg.style.flex = `${m.value} 0 0`;
        seg.style.background = m.color;
        stack.appendChild(seg);
      });

      const name = document.createElement("span");
      name.className = "p-name";
      name.textContent = p.name;

      col.append(tot, stack, name);
      col.addEventListener("click", () => {
        this._selectedProvider = this._selectedProvider === p.id ? null : p.id;
        this._render();
      });
      this._barsEl.appendChild(col);
    });

    const chosen = providers.find((p) => p.id === this._selectedProvider);
    const taskList = chosen?.tasks || ds.tasks || [];
    this._scopeEl.textContent = chosen ? `${chosen.name} 任务用途分布` : "全部模型任务用途分布（点击柱体筛选厂商）";
    this._clearBtn.hidden = !chosen;

    this._tasksEl.innerHTML = "";
    for (const t of taskList) {
      const row = document.createElement("div");
      row.className = "t-row";
      row.innerHTML = `<span class="t-name">${t.label}</span><span class="t-bar"><span class="t-fill" style="width:${t.pct}%;background:${t.color};"></span></span><span class="t-pct">${t.pct}%</span>`;
      this._tasksEl.appendChild(row);
    }
  }
}

if (!customElements.get("dp-model-usage")) {
  customElements.define("dp-model-usage", DpModelUsage);
}
