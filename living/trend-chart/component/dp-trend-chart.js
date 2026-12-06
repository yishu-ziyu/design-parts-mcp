// Visual reference: affectui.com public Trend Chart showcase (https://www.affectui.com/components/trend-chart)
// Implemented from scratch as a zero-dependency native Web Component (<dp-trend-chart>) supporting line/area/bar switching, previous-period dashed comparison & crosshair hover tooltip.

const STYLES = `
:host {
  --tc-bg: var(--dp-surface, #ffffff);
  --tc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --tc-ink: var(--dp-ink, #17181a);
  --tc-ink-2: var(--dp-ink-2, #3d3d3a);
  --tc-muted: var(--dp-muted, #787874);
  --tc-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --tc-radius: var(--dp-radius, 14px);
  --tc-accent: var(--dp-accent, #2558e8);
  --tc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --tc-good: var(--dp-success, #1f7a4c);
  --tc-good-soft: rgba(31, 122, 76, 0.11);
  --tc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --tc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tc-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(560px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--tc-font);
  color: var(--tc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --tc-bg: var(--dp-surface, #1c1d21);
  --tc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --tc-ink: var(--dp-ink, #f2f2f0);
  --tc-ink-2: var(--dp-ink-2, #c8c8c2);
  --tc-muted: var(--dp-muted, #92928c);
  --tc-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --tc-accent: var(--dp-accent, #5b8cff);
  --tc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --tc-good: var(--dp-success, #4ec283);
  --tc-good-soft: rgba(78, 194, 131, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--tc-bg);
  border: 1px solid var(--tc-line);
  border-radius: var(--tc-radius);
  padding: 15px 16px 13px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.kpi {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.k-title { font-size: 12px; font-weight: 500; color: var(--tc-muted); }

.k-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.k-val {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--tc-ink);
}

.k-delta {
  font-family: var(--tc-mono);
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--tc-good-soft);
  color: var(--tc-good);
}

.controls {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--tc-subtle);
  border: 1px solid var(--tc-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--tc-muted);
  font-family: var(--tc-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] {
  background: var(--tc-bg);
  color: var(--tc-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.plot-wrap {
  position: relative;
  width: 100%;
}

svg.plot {
  width: 100%;
  height: 174px;
  display: block;
  overflow: visible;
}

.axis-lbl {
  font-family: var(--tc-mono);
  font-size: 10.5px;
  fill: var(--tc-muted);
}

.readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--tc-line);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--tc-muted);
}

.r-vals {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.r-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.swatch {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--tc-accent);
}

.swatch.prev {
  background: transparent;
  border: 1.5px dashed var(--tc-muted);
}

.r-item strong { color: var(--tc-ink); font-family: var(--tc-mono); }

@media (hover: hover) and (pointer: fine) {
  .seg-btn:not([aria-pressed="true"]):hover { color: var(--tc-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .seg-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .seg-btn { transition-duration: 1ms !important; }
`;

export class DpTrendChart extends HTMLElement {
  static observedAttributes = ["mode", "period", "title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._mode = "area";
    this._period = "7D";
    this._hoverIdx = null;
    this._datasets = {};
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <div class="kpi">
            <span class="k-title"></span>
            <div class="k-row">
              <span class="k-val"></span>
              <span class="k-delta"></span>
            </div>
          </div>
          <div class="controls">
            <div class="seg modes" role="group" aria-label="图表形态">
              <button class="seg-btn" data-mode="line" type="button">折线</button>
              <button class="seg-btn" data-mode="area" type="button">面积</button>
              <button class="seg-btn" data-mode="bar" type="button">柱状</button>
            </div>
            <div class="seg periods" role="group" aria-label="周期"></div>
          </div>
        </div>
        <div class="plot-wrap">
          <svg class="plot" viewBox="0 0 480 174" preserveAspectRatio="none"></svg>
        </div>
        <div class="readout">
          <span class="r-day"></span>
          <div class="r-vals">
            <span class="r-item"><span class="swatch"></span><span>本期</span><strong class="r-cur"></strong></span>
            <span class="r-item"><span class="swatch prev"></span><span>上期</span><strong class="r-prev"></strong></span>
          </div>
        </div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".k-title");
    this._valEl = this.shadowRoot.querySelector(".k-val");
    this._deltaEl = this.shadowRoot.querySelector(".k-delta");
    this._periodsEl = this.shadowRoot.querySelector(".periods");
    this._svg = this.shadowRoot.querySelector("svg.plot");
    this._rDay = this.shadowRoot.querySelector(".r-day");
    this._rCur = this.shadowRoot.querySelector(".r-cur");
    this._rPrev = this.shadowRoot.querySelector(".r-prev");

    this.shadowRoot.querySelectorAll(".modes .seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        this._mode = b.dataset.mode;
        this.setAttribute("mode", this._mode);
        this._render();
        this.dispatchEvent(new CustomEvent("dp-mode-change", { bubbles: true, composed: true, detail: { mode: this._mode } }));
      });
    });

    this._svg.addEventListener("pointermove", (e) => {
      const ds = this._datasets[this._period];
      if (!ds?.current?.length) return;
      const r = this._svg.getBoundingClientRect();
      const padL = 44 / 480 * r.width, padR = 12 / 480 * r.width;
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left - padL) / Math.max(1, r.width - padL - padR)));
      const idx = Math.round(ratio * (ds.current.length - 1));
      if (idx !== this._hoverIdx) {
        this._hoverIdx = idx;
        this._renderPlot();
      }
    });
    this._svg.addEventListener("pointerleave", () => {
      this._hoverIdx = null;
      this._renderPlot();
    });
  }

  connectedCallback() {
    if (this.getAttribute("mode")) this._mode = this.getAttribute("mode");
    if (this.getAttribute("period")) this._period = this.getAttribute("period");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "mode" && next) this._mode = next;
    if (name === "period" && next) this._period = next;
    this._render();
  }

  set datasets(map) {
    this._datasets = map && typeof map === "object" ? map : {};
    const keys = Object.keys(this._datasets);
    if (keys.length && !this._datasets[this._period]) this._period = keys[0];
    this._render();
  }

  _fmt(v, unit) {
    return unit === "$" ? `$${v.toLocaleString("en-US")}` : `${v.toLocaleString("en-US")}${unit || ""}`;
  }

  _renderPlot() {
    const ds = this._datasets[this._period];
    if (!ds) return;
    const cur = ds.current || [];
    const prev = ds.previous || [];
    const labels = ds.labels || [];
    const maxV = Math.ceil(Math.max(...cur, ...prev, 1) * 1.15);
    const W = 480, H = 174, padL = 44, padR = 12, padT = 12, padB = 26;
    const pw = W - padL - padR, ph = H - padT - padB;
    const xAt = (i) => padL + (i / Math.max(1, cur.length - 1)) * pw;
    const yAt = (v) => padT + ph - (v / maxV) * ph;

    const grids = [0, 0.5, 1].map((t) => {
      const y = padT + ph - t * ph;
      const val = Math.round(maxV * t);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--tc-line)" stroke-width="1"/>
        <text class="axis-lbl" x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${this._fmt(val, ds.unit)}</text>`;
    }).join("");

    const xTicks = [0, Math.floor((labels.length - 1) / 2), labels.length - 1]
      .filter((v, i, a) => a.indexOf(v) === i && labels[v])
      .map((i) => `<text class="axis-lbl" x="${xAt(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"}">${labels[i]}</text>`)
      .join("");

    let body = "";
    if (this._mode === "bar") {
      const slotW = pw / Math.max(1, cur.length);
      const bw = Math.max(8, Math.min(24, slotW * 0.44));
      body = cur.map((v, i) => {
        const cx = padL + slotW * (i + 0.5);
        const h1 = (v / maxV) * ph;
        const h2 = ((prev[i] || 0) / maxV) * ph;
        const hi = this._hoverIdx === i;
        return `<rect x="${(cx - bw * 0.55).toFixed(1)}" y="${(padT + ph - h2).toFixed(1)}" width="${(bw * 0.48).toFixed(1)}" height="${h2.toFixed(1)}" rx="3" fill="var(--tc-line)"/>
          <rect x="${(cx + bw * 0.05).toFixed(1)}" y="${(padT + ph - h1).toFixed(1)}" width="${(bw * 0.55).toFixed(1)}" height="${h1.toFixed(1)}" rx="3" fill="var(--tc-accent)" opacity="${hi || this._hoverIdx == null ? 0.92 : 0.45}"/>`;
      }).join("");
    } else {
      const curLine = cur.map((v, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(" ");
      const prevLine = prev.map((v, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(" ");
      const area = this._mode === "area"
        ? `<defs><linearGradient id="tc-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--tc-accent)" stop-opacity="0.22"/><stop offset="100%" stop-color="var(--tc-accent)" stop-opacity="0.01"/></linearGradient></defs>
           <path d="${curLine} L${xAt(cur.length - 1).toFixed(1)},${padT + ph} L${padL},${padT + ph} Z" fill="url(#tc-grad)"/>`
        : "";
      body = `${area}
        <path d="${prevLine}" fill="none" stroke="var(--tc-muted)" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.65"/>
        <path d="${curLine}" fill="none" stroke="var(--tc-accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    const activeIdx = this._hoverIdx ?? (cur.length - 1);
    const hx = this._mode === "bar" ? padL + (pw / Math.max(1, cur.length)) * (activeIdx + 0.5) : xAt(activeIdx);
    const crosshair = this._hoverIdx != null
      ? `<line x1="${hx.toFixed(1)}" y1="${padT}" x2="${hx.toFixed(1)}" y2="${padT + ph}" stroke="var(--tc-accent)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7"/>
         ${this._mode !== "bar" ? `<circle cx="${hx.toFixed(1)}" cy="${yAt(cur[activeIdx]).toFixed(1)}" r="4" fill="var(--tc-bg)" stroke="var(--tc-accent)" stroke-width="2.2"/>` : ""}`
      : "";

    this._svg.innerHTML = `${grids}${xTicks}${body}${crosshair}`;
    this._rDay.textContent = `${labels[activeIdx] || ""} ${this._hoverIdx != null ? "· 悬停明细" : "· 最新一天"}`;
    this._rCur.textContent = this._fmt(cur[activeIdx] ?? 0, ds.unit);
    this._rPrev.textContent = this._fmt(prev[activeIdx] ?? 0, ds.unit);
  }

  _render() {
    const ds = this._datasets[this._period];
    this._titleEl.textContent = this.getAttribute("title") || ds?.title || "趋势指标";
    this._valEl.textContent = ds?.totalDisplay || "—";
    this._deltaEl.textContent = ds?.deltaDisplay || "";
    this._deltaEl.hidden = !ds?.deltaDisplay;

    this.shadowRoot.querySelectorAll(".modes .seg-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.mode === this._mode));
    });

    this._periodsEl.innerHTML = "";
    Object.keys(this._datasets).forEach((k) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.setAttribute("aria-pressed", String(k === this._period));
      btn.textContent = k;
      btn.addEventListener("click", () => {
        this._period = k;
        this._hoverIdx = null;
        this.setAttribute("period", k);
        this._render();
      });
      this._periodsEl.appendChild(btn);
    });
    this._renderPlot();
  }
}

if (!customElements.get("dp-trend-chart")) {
  customElements.define("dp-trend-chart", DpTrendChart);
}
