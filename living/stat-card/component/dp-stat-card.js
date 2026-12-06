// Visual reference: affectui.com public Stat Card showcase (https://www.affectui.com/components/stat-card)
// Implemented from scratch as a zero-dependency native Web Component (<dp-stat-card>) with rolling numbers, lower-is-better polarity & interactive mini sparkline/bar charts.

const STYLES = `
:host {
  --sc-bg: var(--dp-surface, #ffffff);
  --sc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --sc-ink: var(--dp-ink, #17181a);
  --sc-ink-2: var(--dp-ink-2, #3d3d3a);
  --sc-muted: var(--dp-muted, #787874);
  --sc-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --sc-radius: var(--dp-radius, 14px);
  --sc-accent: var(--dp-accent, #2558e8);
  --sc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --sc-good: var(--dp-success, #1f7a4c);
  --sc-good-soft: rgba(31, 122, 76, 0.11);
  --sc-bad: var(--dp-danger, #c93b2b);
  --sc-bad-soft: rgba(201, 59, 43, 0.11);
  --sc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --sc-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(560px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--sc-font);
  color: var(--sc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --sc-bg: var(--dp-surface, #1c1d21);
  --sc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --sc-ink: var(--dp-ink, #f2f2f0);
  --sc-ink-2: var(--dp-ink-2, #c8c8c2);
  --sc-muted: var(--dp-muted, #92928c);
  --sc-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --sc-accent: var(--dp-accent, #5b8cff);
  --sc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --sc-good: var(--dp-success, #4ec283);
  --sc-good-soft: rgba(78, 194, 131, 0.15);
  --sc-bad: var(--dp-danger, #f06a5c);
  --sc-bad-soft: rgba(240, 106, 92, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.heading {
  font-size: 13px;
  font-weight: 600;
  color: var(--sc-ink);
}

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--sc-subtle);
  border: 1px solid var(--sc-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--sc-muted);
  font-family: var(--sc-mono);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 150ms var(--sc-ease), color 150ms var(--sc-ease);
}

.seg-btn[aria-pressed="true"] {
  background: var(--sc-bg);
  color: var(--sc-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 460px) {
  .grid { grid-template-columns: 1fr; }
}

.card {
  background: var(--sc-bg);
  border: 1px solid var(--sc-line);
  border-radius: var(--sc-radius);
  padding: 13px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  transition: border-color 160ms var(--sc-ease);
}

.c-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}

.c-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--sc-muted);
}

.c-peek {
  font-family: var(--sc-mono);
  font-size: 11px;
  color: var(--sc-accent);
  font-variant-numeric: tabular-nums;
}

.c-val {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
  color: var(--sc-ink);
}

.delta-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--sc-muted);
}

.delta {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 6px;
  border-radius: 6px;
  font-family: var(--sc-mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.delta.good { background: var(--sc-good-soft); color: var(--sc-good); }
.delta.bad { background: var(--sc-bad-soft); color: var(--sc-bad); }

.spark {
  margin-top: 6px;
  width: 100%;
  height: 38px;
  display: block;
  overflow: visible;
}

.bars {
  margin-top: 6px;
  height: 38px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  align-items: end;
  gap: 5px;
}

.mini-bar {
  border-radius: 3px;
  background: var(--sc-accent);
  opacity: 0.78;
  transition: height 280ms var(--sc-ease), opacity 140ms var(--sc-ease);
  cursor: pointer;
}

.mini-bar.active { opacity: 1; }

@media (hover: hover) and (pointer: fine) {
  .card:hover { border-color: color-mix(in srgb, var(--sc-ink) 22%, var(--sc-line)); }
  .mini-bar:hover { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .card, .seg-btn, .mini-bar { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .card,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .mini-bar { transition-duration: 1ms !important; }
`;

export class DpStatCard extends HTMLElement {
  static observedAttributes = ["title", "period", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._datasets = {};
    this._period = "7D";
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <div class="bar">
          <span class="heading"></span>
          <div class="seg" role="group" aria-label="周期切换"></div>
        </div>
        <div class="grid"></div>
      </div>
    `;
    this._headingEl = this.shadowRoot.querySelector(".heading");
    this._segEl = this.shadowRoot.querySelector(".seg");
    this._gridEl = this.shadowRoot.querySelector(".grid");
  }

  connectedCallback() {
    if (this.getAttribute("period")) this._period = this.getAttribute("period");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "period" && next) this._period = next;
    this._render();
  }

  set datasets(map) {
    this._datasets = map && typeof map === "object" ? map : {};
    const keys = Object.keys(this._datasets);
    if (keys.length && !this._datasets[this._period]) this._period = keys[0];
    this._render();
  }

  _buildSparkline(points, uid) {
    const w = 220, h = 38;
    const min = Math.min(...points), max = Math.max(...points);
    const span = max - min || 1;
    const coords = points.map((v, i) => [
      (i / Math.max(1, points.length - 1)) * w,
      h - 4 - ((v - min) / span) * (h - 10),
    ]);
    const line = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const area = `${line} L${w},${h} L0,${h} Z`;
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--sc-accent)" stop-opacity="0.22"/><stop offset="100%" stop-color="var(--sc-accent)" stop-opacity="0.01"/></linearGradient></defs>
      <path d="${area}" fill="url(#${uid})"/>
      <path d="${line}" fill="none" stroke="var(--sc-accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  _render() {
    this._headingEl.textContent = this.getAttribute("title") || "核心指标";
    const keys = Object.keys(this._datasets);
    this._segEl.innerHTML = "";
    keys.forEach((k) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.setAttribute("aria-pressed", String(k === this._period));
      btn.textContent = k;
      btn.addEventListener("click", () => {
        this._period = k;
        this.setAttribute("period", k);
        this.dispatchEvent(new CustomEvent("dp-period-change", { bubbles: true, composed: true, detail: { period: k } }));
        this._render();
      });
      this._segEl.appendChild(btn);
    });

    const cards = this._datasets[this._period] || [];
    this._gridEl.innerHTML = "";
    cards.forEach((c, idx) => {
      const good = c.lowerBetter ? c.delta <= 0 : c.delta >= 0;
      const arrow = c.delta >= 0 ? "▲" : "▼";
      const el = document.createElement("div");
      el.className = "card";
      if (idx === 0) el.setAttribute("part", "surface");
      el.innerHTML = `
        <div class="c-top">
          <span class="c-label"></span>
          <span class="c-peek"></span>
        </div>
        <div class="c-val"></div>
        <div class="delta-row">
          <span class="delta ${good ? "good" : "bad"}">${arrow} ${Math.abs(c.delta).toFixed(1)}%</span>
          <span class="c-cmp"></span>
        </div>
        <div class="chart-slot"></div>
      `;
      el.querySelector(".c-label").textContent = c.label;
      el.querySelector(".c-val").textContent = c.display;
      el.querySelector(".c-cmp").textContent = c.compareText || "较上周期";
      const peekEl = el.querySelector(".c-peek");
      const slot = el.querySelector(".chart-slot");

      if (c.chart === "bars") {
        const max = Math.max(...c.points, 1);
        const bars = document.createElement("div");
        bars.className = "bars";
        c.points.forEach((v, pi) => {
          const b = document.createElement("span");
          b.className = "mini-bar";
          b.style.height = `${Math.max(16, Math.round((v / max) * 100))}%`;
          b.addEventListener("pointerenter", () => {
            peekEl.textContent = c.pointLabels?.[pi] ? `${c.pointLabels[pi]} · ${v}` : String(v);
            b.classList.add("active");
          });
          b.addEventListener("pointerleave", () => {
            peekEl.textContent = "";
            b.classList.remove("active");
          });
          bars.appendChild(b);
        });
        slot.appendChild(bars);
      } else {
        slot.innerHTML = this._buildSparkline(c.points, `sc-g-${idx}`);
      }
      this._gridEl.appendChild(el);
    });
  }
}

if (!customElements.get("dp-stat-card")) {
  customElements.define("dp-stat-card", DpStatCard);
}
