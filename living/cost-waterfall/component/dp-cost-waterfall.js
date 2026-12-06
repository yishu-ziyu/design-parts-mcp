/**
 * <dp-cost-waterfall> — 成本与 Token 瀑布
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/cost-waterfall）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 阶梯式累计瀑布条拆解单次 Agent 运行各步开销，高亮最高开销步骤并支持一键切换费用与 Token 视图。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --cw-bg: var(--dp-surface, #ffffff);
  --cw-subtle: var(--dp-surface-subtle, #f4f5f7);
  --cw-ink: var(--dp-ink, #171717);
  --cw-ink-2: var(--dp-ink-2, #404040);
  --cw-muted: var(--dp-muted, #737373);
  --cw-accent: var(--dp-accent, #2558e8);
  --cw-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --cw-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --cw-radius: var(--dp-radius, 14px);
  --cw-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cw-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --cw-warn: #d97706;
  --cw-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--cw-font);
  color: var(--cw-ink);
}

:host([theme="dark"]) {
  --cw-bg: var(--dp-surface, #1d1f24);
  --cw-subtle: var(--dp-surface-subtle, #262930);
  --cw-ink: var(--dp-ink, #f1f3f5);
  --cw-ink-2: var(--dp-ink-2, #cbd5e1);
  --cw-muted: var(--dp-muted, #94a3b8);
  --cw-accent: var(--dp-accent, #60a5fa);
  --cw-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.2));
  --cw-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --cw-warn: #fbbf24;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--cw-bg);
  border: 1px solid var(--cw-line);
  border-radius: var(--cw-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--cw-line);
}

.h-left { display: inline-flex; align-items: center; gap: 8px; }
.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 12px; color: var(--cw-muted); }

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--cw-subtle);
  border: 1px solid var(--cw-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--cw-muted);
  font-family: var(--cw-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 6px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] { background: var(--cw-bg); color: var(--cw-ink); }

.kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--cw-line);
  background: var(--cw-subtle);
}

@media (max-width: 440px) {
  .kpis { grid-template-columns: 1fr; gap: 6px; }
}

.kpi { display: flex; flex-direction: column; gap: 2px; }
.k-lbl { font-size: 10.5px; font-weight: 700; color: var(--cw-muted); letter-spacing: 0.03em; }
.k-val { font-family: var(--cw-mono); font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
.k-sub { font-size: 11px; color: var(--cw-muted); }

.rows { display: flex; flex-direction: column; }

.row {
  appearance: none;
  border: 0;
  border-bottom: 1px solid var(--cw-line);
  background: transparent;
  color: var(--cw-ink);
  font-family: var(--cw-font);
  padding: 9px 14px;
  display: grid;
  grid-template-columns: 146px 1fr 66px;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms var(--cw-ease);
}

@media (max-width: 460px) {
  .row { grid-template-columns: 112px 1fr 56px; gap: 7px; padding: 8px 11px; }
}

.row:last-child { border-bottom: 0; }
.row.active { background: var(--cw-subtle); }

.r-name { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.r-t { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.r-m { font-size: 10.5px; color: var(--cw-muted); font-family: var(--cw-mono); }

.track {
  position: relative;
  height: 16px;
  background: var(--cw-subtle);
  border-radius: 5px;
  overflow: hidden;
}

.bar {
  position: absolute;
  top: 2px;
  height: 12px;
  min-width: 4px;
  border-radius: 4px;
  transition: left 240ms var(--cw-ease), width 240ms var(--cw-ease);
}

.r-val {
  font-family: var(--cw-mono);
  font-size: 11.5px;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.foot {
  border-top: 1px solid var(--cw-line);
  padding: 9px 14px;
  font-size: 11.5px;
  color: var(--cw-muted);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--cw-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .bar, .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .bar,
:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpCostWaterfall extends HTMLElement {
  static observedAttributes = ["mode", "title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._steps = [];
    this._mode = "cost"; // cost | tokens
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

  set steps(arr) {
    this._steps = Array.isArray(arr) ? structuredClone(arr) : [];
    this._selectedId = this._steps[0]?.id ?? null;
    this._render();
  }

  get mode() { return this._mode; }

  _render() {
    this._card.innerHTML = "";
    const totalCost = this._steps.reduce((s, x) => s + (x.cost || 0), 0);
    const totalIn = this._steps.reduce((s, x) => s + (x.inK || 0), 0);
    const totalOut = this._steps.reduce((s, x) => s + (x.outK || 0), 0);
    const totalTok = totalIn + totalOut;
    const isCost = this._mode === "cost";
    const denom = (isCost ? totalCost : totalTok) || 1;

    const topStep = [...this._steps].sort((a, b) => (isCost ? b.cost - a.cost : (b.inK + b.outK) - (a.inK + a.outK)))[0];

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="title">开销瀑布</span><span class="sub"></span></span>
      <div class="seg" role="group" aria-label="统计口径">
        <button class="seg-btn c-btn" type="button" aria-pressed="${isCost}">费用</button>
        <button class="seg-btn t-btn" type="button" aria-pressed="${!isCost}">Token</button>
      </div>
    `;
    head.querySelector(".sub").textContent = this.getAttribute("title") || "";
    head.querySelector(".c-btn").addEventListener("click", () => { this._mode = "cost"; this.setAttribute("mode", "cost"); this._render(); this.dispatchEvent(new CustomEvent("dp-mode-change", { bubbles: true, composed: true, detail: { mode: "cost" } })); });
    head.querySelector(".t-btn").addEventListener("click", () => { this._mode = "tokens"; this.setAttribute("mode", "tokens"); this._render(); this.dispatchEvent(new CustomEvent("dp-mode-change", { bubbles: true, composed: true, detail: { mode: "tokens" } })); });
    this._card.appendChild(head);

    const kpis = document.createElement("div");
    kpis.className = "kpis";
    kpis.innerHTML = `
      <div class="kpi"><span class="k-lbl">总费用</span><span class="k-val">$${totalCost.toFixed(2)}</span><span class="k-sub">${this._steps.length} 步调用</span></div>
      <div class="kpi"><span class="k-lbl">总 Token</span><span class="k-val">${totalTok.toFixed(1)}k</span><span class="k-sub">${totalIn.toFixed(1)}k 入 · ${totalOut.toFixed(1)}k 出</span></div>
      <div class="kpi"><span class="k-lbl">最高开销步骤</span><span class="k-val" style="font-size:13.5px;line-height:22px">${topStep?.name || "—"}</span><span class="k-sub">${topStep ? (isCost ? `$${topStep.cost.toFixed(2)}` : `${(topStep.inK + topStep.outK).toFixed(1)}k`) : ""}</span></div>
    `;
    this._card.appendChild(kpis);

    const rowsEl = document.createElement("div");
    rowsEl.className = "rows";
    let acc = 0;
    for (const s of this._steps) {
      const val = isCost ? s.cost : (s.inK + s.outK);
      const leftPct = (acc / denom) * 100;
      const widthPct = Math.max(2, (val / denom) * 100);
      acc += val;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "row" + (this._selectedId === s.id ? " active" : "");
      btn.innerHTML = `
        <span class="r-name"><span class="r-t"></span><span class="r-m">${s.model} · ${s.dur}</span></span>
        <span class="track"><span class="bar" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;background:${s.color}"></span></span>
        <span class="r-val">${isCost ? `$${s.cost.toFixed(3)}` : `${(s.inK + s.outK).toFixed(1)}k`}</span>
      `;
      btn.querySelector(".r-t").textContent = s.name;
      btn.addEventListener("click", () => { this._selectedId = s.id; this._render(); });
      rowsEl.appendChild(btn);
    }
    this._card.appendChild(rowsEl);

    const cur = this._steps.find((x) => x.id === this._selectedId) || this._steps[0];
    const foot = document.createElement("div");
    foot.className = "foot";
    foot.innerHTML = cur
      ? `<span><b>${cur.name}</b>：输入 ${cur.inK}k · 输出 ${cur.outK}k · 耗时 ${cur.dur}</span><span>占比 ${Math.round(((isCost ? cur.cost : cur.inK + cur.outK) / denom) * 100)}%</span>`
      : `<span>暂无步骤记录</span>`;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-cost-waterfall")) {
  customElements.define("dp-cost-waterfall", DpCostWaterfall);
}
