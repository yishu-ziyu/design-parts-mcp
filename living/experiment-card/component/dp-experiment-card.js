// Visual reference: affectui.com public Experiment Card showcase (https://www.affectui.com/components/experiment-card)
// Implemented from scratch as a zero-dependency native Web Component (<dp-experiment-card>) with metric switcher, linked head mini-bars & one-click winner selection with undo.

const STYLES = `
:host {
  --ec-bg: var(--dp-surface, #ffffff);
  --ec-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --ec-ink: var(--dp-ink, #17181a);
  --ec-ink-2: var(--dp-ink-2, #3d3d3a);
  --ec-muted: var(--dp-muted, #787874);
  --ec-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --ec-radius: var(--dp-radius, 14px);
  --ec-accent: var(--dp-accent, #2558e8);
  --ec-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --ec-good: var(--dp-success, #1f7a4c);
  --ec-good-soft: rgba(31, 122, 76, 0.12);
  --ec-bad: var(--dp-danger, #c93b2b);
  --ec-bad-soft: rgba(201, 59, 43, 0.11);
  --ec-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ec-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ec-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(390px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ec-font);
  color: var(--ec-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ec-bg: var(--dp-surface, #1c1d21);
  --ec-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --ec-ink: var(--dp-ink, #f2f2f0);
  --ec-ink-2: var(--dp-ink-2, #c8c8c2);
  --ec-muted: var(--dp-muted, #92928c);
  --ec-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --ec-accent: var(--dp-accent, #5b8cff);
  --ec-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --ec-good: var(--dp-success, #4ec283);
  --ec-good-soft: rgba(78, 194, 131, 0.16);
  --ec-bad: var(--dp-danger, #f06a5c);
  --ec-bad-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--ec-bg);
  border: 1px solid var(--ec-line);
  border-radius: var(--ec-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.h-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mini-viz {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--ec-subtle);
  border: 1px solid var(--ec-line);
  padding: 6px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
  flex-shrink: 0;
}

.mv-bar {
  width: 5px;
  border-radius: 2px;
  transition: height 240ms var(--ec-ease), opacity 140ms var(--ec-ease);
}

.mini-viz.dimmed .mv-bar:not(.active) { opacity: 0.25; }

.h-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.title { font-size: 13.5px; font-weight: 700; color: var(--ec-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.sub-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ec-muted);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--ec-good);
}

.lead-pill {
  font-family: var(--ec-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 7px;
  background: var(--ec-good-soft);
  color: var(--ec-good);
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.metrics {
  display: inline-flex;
  align-self: flex-start;
  padding: 2px;
  border-radius: 8px;
  background: var(--ec-subtle);
  border: 1px solid var(--ec-line);
  gap: 2px;
}

.m-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ec-muted);
  font-family: var(--ec-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: 6px;
  cursor: pointer;
}

.m-btn[aria-pressed="true"] {
  background: var(--ec-bg);
  color: var(--ec-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.variants {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.v-row {
  appearance: none;
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  padding: 7px 8px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  cursor: pointer;
  font-family: var(--ec-font);
  transition: background-color 140ms var(--ec-ease), border-color 140ms var(--ec-ease);
}

.v-row.winner {
  background: var(--ec-good-soft);
  border-color: color-mix(in srgb, var(--ec-good) 35%, transparent);
}

.v-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.v-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.v-key {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  font-family: var(--ec-mono);
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.v-label { font-size: 12.5px; font-weight: 500; color: var(--ec-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.v-right {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
  font-family: var(--ec-mono);
  font-variant-numeric: tabular-nums;
}

.v-val { font-size: 12.5px; font-weight: 700; color: var(--ec-ink); }

.v-delta {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--ec-subtle);
  color: var(--ec-muted);
}

.v-delta.good { background: var(--ec-good-soft); color: var(--ec-good); }
.v-delta.bad { background: var(--ec-bad-soft); color: var(--ec-bad); }

.track {
  height: 4px;
  border-radius: 999px;
  background: var(--ec-subtle);
  overflow: hidden;
}

.fill {
  height: 100%;
  border-radius: 999px;
  transition: width 280ms var(--ec-ease);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ec-line);
  font-size: 11.5px;
  color: var(--ec-muted);
}

.undo-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ec-accent);
  font-family: var(--ec-font);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .v-row:not(.winner):hover { background: var(--ec-subtle); }
  .undo-btn:hover { background: var(--ec-accent-soft); }
}

@media (prefers-reduced-motion: reduce) {
  .mv-bar, .fill, .v-row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .mv-bar,
:host([reduced-motion]) .fill,
:host([reduced-motion]) .v-row { transition-duration: 1ms !important; }
`;

export class DpExperimentCard extends HTMLElement {
  static observedAttributes = ["title", "progress", "metric", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._exp = { metrics: [], variants: [] };
    this._metric = "";
    this._winner = null;
    this._hoverKey = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <div class="h-left">
            <div class="mini-viz" aria-hidden="true"></div>
            <div class="h-meta">
              <span class="title"></span>
              <span class="sub-row"><span class="status-dot"></span><span class="st-txt"></span></span>
            </div>
          </div>
          <span class="lead-pill"></span>
        </div>
        <div class="metrics" role="group" aria-label="评估指标"></div>
        <div class="variants"></div>
        <div class="foot">
          <span class="foot-msg"></span>
          <button class="undo-btn" type="button" hidden>撤销选定</button>
        </div>
      </div>
    `;
    this._vizEl = this.shadowRoot.querySelector(".mini-viz");
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._stTxt = this.shadowRoot.querySelector(".st-txt");
    this._leadPill = this.shadowRoot.querySelector(".lead-pill");
    this._metricsEl = this.shadowRoot.querySelector(".metrics");
    this._variantsEl = this.shadowRoot.querySelector(".variants");
    this._footMsg = this.shadowRoot.querySelector(".foot-msg");
    this._undoBtn = this.shadowRoot.querySelector(".undo-btn");

    this._undoBtn.addEventListener("click", () => {
      this._winner = null;
      this._render();
      this.dispatchEvent(new CustomEvent("dp-winner-change", { bubbles: true, composed: true, detail: { winner: null } }));
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback(name, _old, next) {
    if (name === "metric" && next) this._metric = next;
    this._render();
  }

  set experiment(obj) {
    this._exp = obj && typeof obj === "object" ? obj : { metrics: [], variants: [] };
    if (!this._metric && this._exp.metrics?.[0]) this._metric = this._exp.metrics[0].id;
    this._winner = null;
    this._render();
  }

  pickWinner(key) {
    this._winner = key;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-winner-change", { bubbles: true, composed: true, detail: { winner: key } }));
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || this._exp.title || "A/B 对比实验";
    const metrics = this._exp.metrics || [];
    const variants = this._exp.variants || [];
    if (!metrics.length || !variants.length) return;
    if (!metrics.some((m) => m.id === this._metric)) this._metric = metrics[0].id;
    const curM = metrics.find((m) => m.id === this._metric);

    this._stTxt.textContent = this._winner ? `已选定方案 ${this._winner}` : `运行中 · ${this.getAttribute("progress") || "第 9 / 14 天"}`;

    const vals = variants.map((v) => v.scores[curM.id] ?? 0);
    const baseVal = vals[0] || 1;
    const maxVal = Math.max(...vals, 1);

    // Find leading variant
    let leadIdx = 0;
    vals.forEach((v, i) => {
      if (curM.lowerBetter ? v < vals[leadIdx] : v > vals[leadIdx]) leadIdx = i;
    });
    const leadVar = variants[leadIdx];
    const leadDiff = ((vals[leadIdx] - baseVal) / baseVal) * 100;
    this._leadPill.textContent = this._winner
      ? `胜出：${this._winner}`
      : `${leadVar.key} ${leadDiff >= 0 ? "+" : "−"}${Math.abs(leadDiff).toFixed(1)}%`;

    // Mini header viz
    this._vizEl.innerHTML = "";
    this._vizEl.classList.toggle("dimmed", Boolean(this._hoverKey));
    variants.forEach((v, i) => {
      const b = document.createElement("span");
      b.className = "mv-bar" + (this._hoverKey === v.key ? " active" : "");
      b.style.height = `${Math.max(22, Math.round((vals[i] / maxVal) * 100))}%`;
      b.style.background = v.color;
      this._vizEl.appendChild(b);
    });

    // Metric buttons
    this._metricsEl.innerHTML = "";
    metrics.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "m-btn";
      btn.setAttribute("aria-pressed", String(m.id === curM.id));
      btn.textContent = m.label;
      btn.addEventListener("click", () => {
        this._metric = m.id;
        this.setAttribute("metric", m.id);
        this._render();
      });
      this._metricsEl.appendChild(btn);
    });

    // Variant rows
    this._variantsEl.innerHTML = "";
    variants.forEach((v, i) => {
      const val = vals[i];
      const diffPct = i === 0 ? null : ((val - baseVal) / baseVal) * 100;
      const isGood = diffPct == null ? false : (curM.lowerBetter ? diffPct < 0 : diffPct > 0);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "v-row" + (this._winner === v.key ? " winner" : "");
      const deltaHtml = diffPct == null
        ? `<span class="v-delta">基准</span>`
        : `<span class="v-delta ${isGood ? "good" : "bad"}">${diffPct >= 0 ? "+" : "−"}${Math.abs(diffPct).toFixed(1)}%</span>`;
      const disp = curM.unit === "%" ? `${val.toFixed(1)}%` : curM.unit === "¥" ? `¥${val.toFixed(1)}` : String(val);

      btn.innerHTML = `
        <div class="v-top">
          <span class="v-left">
            <span class="v-key" style="background:${v.soft};color:${v.color};">${v.key}</span>
            <span class="v-label"></span>
          </span>
          <span class="v-right">
            <span class="v-val">${disp}</span>
            ${deltaHtml}
          </span>
        </div>
        <div class="track"><div class="fill" style="width:${Math.round((val / maxVal) * 100)}%;background:${v.color};"></div></div>
      `;
      btn.querySelector(".v-label").textContent = v.label;
      btn.addEventListener("pointerenter", () => {
        this._hoverKey = v.key;
        this._vizEl.classList.add("dimmed");
        [...this._vizEl.children].forEach((bar, j) => bar.classList.toggle("active", j === i));
      });
      btn.addEventListener("pointerleave", () => {
        this._hoverKey = null;
        this._vizEl.classList.remove("dimmed");
        [...this._vizEl.children].forEach((bar) => bar.classList.remove("active"));
      });
      btn.addEventListener("click", () => this.pickWinner(v.key));
      this._variantsEl.appendChild(btn);
    });

    this._footMsg.textContent = this._winner ? `已将方案 ${this._winner} 设为上线版本` : "点击任意变体行即可选定胜出方案";
    this._undoBtn.hidden = !this._winner;
  }
}

if (!customElements.get("dp-experiment-card")) {
  customElements.define("dp-experiment-card", DpExperimentCard);
}
