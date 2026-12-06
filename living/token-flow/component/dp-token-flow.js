/**
 * <dp-token-flow> — Token 桑基流向图
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/token-flow）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 三列卡片加 SVG 流向带展现输入来源 → 模型消耗 → 交付/重试/取消的 Token 与费用分布，点选任一卡片追溯相关流向。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --tf-bg: var(--dp-surface, #ffffff);
  --tf-subtle: var(--dp-surface-subtle, #f4f5f7);
  --tf-ink: var(--dp-ink, #171717);
  --tf-ink-2: var(--dp-ink-2, #404040);
  --tf-muted: var(--dp-muted, #737373);
  --tf-accent: var(--dp-accent, #2558e8);
  --tf-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --tf-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --tf-radius: var(--dp-radius, 14px);
  --tf-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tf-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --tf-warn: #d97706;
  --tf-danger: #dc2626;
  --tf-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--tf-font);
  color: var(--tf-ink);
}

:host([theme="dark"]) {
  --tf-bg: var(--dp-surface, #1d1f24);
  --tf-subtle: var(--dp-surface-subtle, #262930);
  --tf-ink: var(--dp-ink, #f1f3f5);
  --tf-ink-2: var(--dp-ink-2, #cbd5e1);
  --tf-muted: var(--dp-muted, #94a3b8);
  --tf-accent: var(--dp-accent, #60a5fa);
  --tf-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --tf-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --tf-warn: #fbbf24;
  --tf-danger: #f87171;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--tf-bg);
  border: 1px solid var(--tf-line);
  border-radius: var(--tf-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.h-left { display: flex; flex-direction: column; gap: 2px; }
.title { font-size: 13.5px; font-weight: 650; }
.totals { font-family: var(--tf-mono); font-size: 12px; color: var(--tf-muted); font-variant-numeric: tabular-nums; }
.totals b { color: var(--tf-ink); }

.seg { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--tf-subtle); border: 1px solid var(--tf-line); gap: 2px; }
.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--tf-muted);
  font-family: var(--tf-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
}
.seg-btn[aria-pressed="true"] { background: var(--tf-bg); color: var(--tf-ink); }

.cols {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  align-items: center;
}

@media (max-width: 500px) {
  .cols { grid-template-columns: 1fr; }
}

.col { display: flex; flex-direction: column; gap: 6px; }
.c-head { font-size: 10.5px; font-weight: 700; color: var(--tf-muted); letter-spacing: 0.04em; }

.node {
  appearance: none;
  border: 1px solid var(--tf-line);
  background: var(--tf-bg);
  color: var(--tf-ink);
  font-family: var(--tf-font);
  border-radius: 10px;
  padding: 8px 9px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: left;
  cursor: pointer;
  transition: opacity 150ms var(--tf-ease), border-color 150ms var(--tf-ease);
}

.node.dim { opacity: 0.34; }
.node.active { border-color: var(--tf-accent); background: var(--tf-accent-soft); }

.n-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.n-name { font-size: 11.5px; font-weight: 650; }
.n-pct { font-family: var(--tf-mono); font-size: 10.5px; color: var(--tf-muted); }
.n-val { font-family: var(--tf-mono); font-size: 11.5px; color: var(--tf-ink-2); font-variant-numeric: tabular-nums; }

.bar { display: block; width: 100%; height: 4px; border-radius: 99px; background: var(--tf-subtle); overflow: hidden; }
.fill { display: block; height: 100%; border-radius: 99px; }

.foot {
  border-top: 1px solid var(--tf-line);
  padding-top: 8px;
  font-size: 11.5px;
  color: var(--tf-muted);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

.waste { color: var(--tf-warn); font-weight: 600; }

@media (hover: hover) and (pointer: fine) {
  .node:hover { border-color: var(--tf-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .node { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .node { transition-duration: 1ms !important; }
`;

export class DpTokenFlow extends HTMLElement {
  static observedAttributes = ["mode", "title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = null;
    this._mode = "tokens"; // tokens | cost
    this._selectedId = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("mode")) this._mode = this.getAttribute("mode");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "mode" && next) this._mode = next;
    this._render();
  }

  set flowData(obj) {
    this._data = obj ? structuredClone(obj) : null;
    this._selectedId = null;
    this._render();
  }

  get selectedId() { return this._selectedId; }

  _linkedSet() {
    if (!this._selectedId || !this._data) return null;
    const set = new Set([this._selectedId]);
    for (const [a, b] of this._data.links || []) {
      if (a === this._selectedId) set.add(b);
      if (b === this._selectedId) set.add(a);
    }
    return set;
  }

  _render() {
    this._card.innerHTML = "";
    const d = this._data;
    if (!d) return;

    const isTok = this._mode === "tokens";
    const totalTok = (d.outcomes || []).reduce((s, x) => s + x.k, 0);
    const totalCost = (d.outcomes || []).reduce((s, x) => s + x.cost, 0);
    const wasteTok = (d.outcomes || []).filter((x) => x.waste).reduce((s, x) => s + x.k, 0);
    const linked = this._linkedSet();

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left">
        <span class="title"></span>
        <span class="totals">合计 <b>${totalTok}k</b> tokens · <b>$${totalCost.toFixed(2)}</b></span>
      </div>
      <div class="seg" role="group" aria-label="计量单位">
        <button class="seg-btn t-btn" type="button" aria-pressed="${isTok}">Tokens</button>
        <button class="seg-btn c-btn" type="button" aria-pressed="${!isTok}">费用 $</button>
      </div>
    `;
    head.querySelector(".title").textContent = this.getAttribute("title") || d.title || "Token 流向分析";
    head.querySelector(".t-btn").addEventListener("click", () => { this._mode = "tokens"; this.setAttribute("mode", "tokens"); this._render(); });
    head.querySelector(".c-btn").addEventListener("click", () => { this._mode = "cost"; this.setAttribute("mode", "cost"); this._render(); });
    this._card.appendChild(head);

    const cols = document.createElement("div");
    cols.className = "cols";

    const specs = [
      { label: "输入构成", list: d.sources || [] },
      { label: "路由模型", list: d.models || [] },
      { label: "最终去向", list: d.outcomes || [] },
    ];

    for (const sp of specs) {
      const col = document.createElement("div");
      col.className = "col";
      col.innerHTML = `<span class="c-head">${sp.label}</span>`;
      const sum = sp.list.reduce((a, x) => a + (isTok ? x.k : x.cost), 0) || 1;
      for (const n of sp.list) {
        const val = isTok ? n.k : n.cost;
        const pct = Math.round((val / sum) * 100);
        const dim = linked && !linked.has(n.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "node" + (dim ? " dim" : "") + (this._selectedId === n.id ? " active" : "");
        btn.innerHTML = `
          <span class="n-top"><span class="n-name"></span><span class="n-pct">${pct}%</span></span>
          <span class="n-val">${isTok ? `${n.k}k` : `$${n.cost.toFixed(2)}`}</span>
          <span class="bar"><span class="fill" style="width:${pct}%;background:${n.color}"></span></span>
        `;
        btn.querySelector(".n-name").textContent = n.label;
        btn.addEventListener("click", () => {
          this._selectedId = this._selectedId === n.id ? null : n.id;
          this._render();
          this.dispatchEvent(new CustomEvent("dp-select-node", { bubbles: true, composed: true, detail: { id: this._selectedId } }));
        });
        col.appendChild(btn);
      }
      cols.appendChild(col);
    }
    this._card.appendChild(cols);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.innerHTML = `<span>点击任意卡片联动高亮关联上下游</span><span class="waste">重试与取消损耗：${wasteTok}k（${Math.round((wasteTok / (totalTok || 1)) * 100)}%）</span>`;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-token-flow")) {
  customElements.define("dp-token-flow", DpTokenFlow);
}
