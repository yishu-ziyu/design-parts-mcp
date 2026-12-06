/**
 * <dp-trace-waterfall> — 调用链瀑布图
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/trace-waterfall）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 完整时间轴按层级瀑布条呈现主控、子代理、模型与外部动作的耗时与费用，自动标出最慢瓶颈并支持折叠分组。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --tw-bg: var(--dp-surface, #ffffff);
  --tw-subtle: var(--dp-surface-subtle, #f4f5f7);
  --tw-ink: var(--dp-ink, #171717);
  --tw-ink-2: var(--dp-ink-2, #404040);
  --tw-muted: var(--dp-muted, #737373);
  --tw-accent: var(--dp-accent, #2558e8);
  --tw-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --tw-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --tw-radius: var(--dp-radius, 14px);
  --tw-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tw-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --tw-warn: #b45309;
  --tw-warn-soft: rgba(217, 119, 6, 0.15);
  --tw-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--tw-font);
  color: var(--tw-ink);
}

:host([theme="dark"]) {
  --tw-bg: var(--dp-surface, #1d1f24);
  --tw-subtle: var(--dp-surface-subtle, #262930);
  --tw-ink: var(--dp-ink, #f1f3f5);
  --tw-ink-2: var(--dp-ink-2, #cbd5e1);
  --tw-muted: var(--dp-muted, #94a3b8);
  --tw-accent: var(--dp-accent, #60a5fa);
  --tw-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.2));
  --tw-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --tw-warn: #fbbf24;
  --tw-warn-soft: rgba(251, 191, 36, 0.18);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--tw-bg);
  border: 1px solid var(--tw-line);
  border-radius: var(--tw-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--tw-line);
}

.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 12px; color: var(--tw-muted); margin-left: 6px; font-weight: 400; }

.fold-btn {
  appearance: none;
  border: 1px solid var(--tw-line);
  background: var(--tw-subtle);
  color: var(--tw-ink-2);
  font-family: var(--tw-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  cursor: pointer;
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--tw-line);
  background: var(--tw-subtle);
}

@media (max-width: 460px) {
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.st { display: flex; flex-direction: column; gap: 1px; }
.st-l { font-size: 10px; font-weight: 700; color: var(--tw-muted); letter-spacing: 0.04em; }
.st-v { font-family: var(--tw-mono); font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }

.axis {
  display: grid;
  grid-template-columns: 158px 1fr 78px;
  gap: 10px;
  padding: 6px 14px;
  border-bottom: 1px solid var(--tw-line);
  font-family: var(--tw-mono);
  font-size: 10.5px;
  color: var(--tw-muted);
}

@media (max-width: 460px) {
  .axis, .span-row { grid-template-columns: 104px minmax(62px, 1fr) 74px !important; gap: 6px !important; padding-inline: 10px !important; }
  .bar-lbl { font-size: 9.5px !important; }
}

.ticks { display: flex; justify-content: space-between; }

.rows { display: flex; flex-direction: column; }

.span-row {
  appearance: none;
  border: 0;
  border-bottom: 1px solid var(--tw-line);
  background: transparent;
  color: var(--tw-ink);
  font-family: var(--tw-font);
  padding: 8px 14px;
  display: grid;
  grid-template-columns: 158px 1fr 78px;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms var(--tw-ease);
}

.span-row:last-child { border-bottom: 0; }
.span-row.active { background: var(--tw-subtle); }

.s-name {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
}

.s-txt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.slow-tag {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--tw-warn-soft);
  color: var(--tw-warn);
  font-size: 9.5px;
  font-weight: 700;
  flex: none;
}

.track {
  position: relative;
  height: 18px;
  background: var(--tw-subtle);
  border-radius: 5px;
  overflow: hidden;
}

.bar {
  position: absolute;
  top: 2px;
  height: 14px;
  min-width: 6px;
  border-radius: 4px;
}

.bar-lbl {
  font-family: var(--tw-mono);
  font-size: 10.5px;
  color: var(--tw-ink-2);
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}

.detail {
  border-top: 1px solid var(--tw-line);
  background: var(--tw-subtle);
  padding: 9px 14px;
  font-size: 12px;
  color: var(--tw-ink-2);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .span-row:hover { background: var(--tw-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .span-row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .span-row { transition-duration: 1ms !important; }
`;

export class DpTraceWaterfall extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._spans = [];
    this._collapsed = false;
    this._selectedId = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set traceData(arr) {
    this._spans = Array.isArray(arr) ? structuredClone(arr) : [];
    this._collapsed = false;
    this._selectedId = this._spans[0]?.id ?? null;
    this._render();
  }

  get visibleSpanCount() {
    return this._collapsed ? this._spans.filter((s) => s.depth <= 1).length : this._spans.length;
  }

  toggleFold() {
    this._collapsed = !this._collapsed;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-fold", { bubbles: true, composed: true, detail: { collapsed: this._collapsed } }));
  }

  _render() {
    this._card.innerHTML = "";
    if (!this._spans.length) return;

    const totalMs = Math.max(...this._spans.map((s) => s.startMs + s.ms), 1);
    const totalCost = this._spans.reduce((a, x) => a + (x.cost || 0), 0);
    const totalTok = this._spans.reduce((a, x) => a + (x.tokensK || 0), 0);
    const leafSpans = this._spans.filter((s) => s.depth > 0);
    const slowest = [...leafSpans].sort((a, b) => b.ms - a.ms)[0];

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span><span class="title">调用链瀑布</span><span class="sub"></span></span>
      <button class="fold-btn" type="button">${this._collapsed ? "展开全部子层" : "折叠深层调用"}</button>
    `;
    head.querySelector(".sub").textContent = this.getAttribute("title") || "";
    head.querySelector(".fold-btn").addEventListener("click", () => this.toggleFold());
    this._card.appendChild(head);

    const stats = document.createElement("div");
    stats.className = "stats";
    stats.innerHTML = `
      <div class="st"><span class="st-l">总耗时</span><span class="st-v">${(totalMs / 1000).toFixed(1)}s</span></div>
      <div class="st"><span class="st-l">总费用</span><span class="st-v">$${totalCost.toFixed(2)}</span></div>
      <div class="st"><span class="st-l">总 TOKEN</span><span class="st-v">${totalTok.toFixed(1)}k</span></div>
      <div class="st"><span class="st-l">跨度总数</span><span class="st-v">${this._spans.length}</span></div>
    `;
    this._card.appendChild(stats);

    const sec = totalMs / 1000;
    const axis = document.createElement("div");
    axis.className = "axis";
    axis.innerHTML = `<span>SPAN 层级</span><div class="ticks"><span>0s</span><span>${(sec * 0.25).toFixed(1)}s</span><span>${(sec * 0.5).toFixed(1)}s</span><span>${(sec * 0.75).toFixed(1)}s</span><span>${sec.toFixed(1)}s</span></div><span style="text-align:right">耗时/费用</span>`;
    this._card.appendChild(axis);

    const rows = document.createElement("div");
    rows.className = "rows";
    const visible = this._collapsed ? this._spans.filter((s) => s.depth <= 1) : this._spans;

    for (const s of visible) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "span-row" + (this._selectedId === s.id ? " active" : "");
      const lPct = ((s.startMs / totalMs) * 100).toFixed(1);
      const wPct = Math.max(3, ((s.ms / totalMs) * 100)).toFixed(1);
      const isSlow = slowest && slowest.id === s.id;
      btn.innerHTML = `
        <span class="s-name" style="padding-left:${s.depth * 12}px">
          <span class="s-txt"></span>
          ${isSlow ? `<span class="slow-tag">最慢</span>` : ""}
        </span>
        <span class="track">
          <span class="bar" style="left:${lPct}%;width:${wPct}%;background:${s.color}"></span>
        </span>
        <span class="bar-lbl">${s.ms >= 1000 ? `${(s.ms / 1000).toFixed(1)}s` : `${s.ms}ms`}${s.cost ? ` · $${s.cost.toFixed(2)}` : ""}</span>
      `;
      btn.querySelector(".s-txt").textContent = s.name;
      btn.addEventListener("click", () => { this._selectedId = s.id; this._render(); });
      rows.appendChild(btn);
    }
    this._card.appendChild(rows);

    const sel = this._spans.find((x) => x.id === this._selectedId) || this._spans[0];
    const det = document.createElement("div");
    det.className = "detail";
    det.setAttribute("aria-live", "polite");
    det.innerHTML = `<span><b>${sel.name}</b>（${sel.model}）：${sel.note}</span><span>${sel.tokensK}k tokens · $${sel.cost.toFixed(3)}</span>`;
    this._card.appendChild(det);
  }
}

if (!customElements.get("dp-trace-waterfall")) {
  customElements.define("dp-trace-waterfall", DpTraceWaterfall);
}
