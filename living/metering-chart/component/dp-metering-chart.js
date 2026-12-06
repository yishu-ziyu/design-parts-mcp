// Visual reference: affectui.com public Metering Chart showcase (https://www.affectui.com/components/metering-chart)
// Implemented from scratch as a zero-dependency native Web Component (<dp-metering-chart>) with blue-to-lilac daily gradient bars, pulsing live today bar & hover source breakdown.

const STYLES = `
:host {
  --mc-bg: var(--dp-surface, #ffffff);
  --mc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --mc-ink: var(--dp-ink, #17181a);
  --mc-ink-2: var(--dp-ink-2, #3d3d3a);
  --mc-muted: var(--dp-muted, #787874);
  --mc-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --mc-radius: var(--dp-radius, 14px);
  --mc-accent: var(--dp-accent, #2558e8);
  --mc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --mc-live: #be185d;
  --mc-live-soft: rgba(219, 39, 119, 0.11);
  --mc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --mc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --mc-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(540px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--mc-font);
  color: var(--mc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --mc-bg: var(--dp-surface, #1c1d21);
  --mc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --mc-ink: var(--dp-ink, #f2f2f0);
  --mc-ink-2: var(--dp-ink-2, #c8c8c2);
  --mc-muted: var(--dp-muted, #92928c);
  --mc-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --mc-accent: var(--dp-accent, #5b8cff);
  --mc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --mc-live: #f472b6;
  --mc-live-soft: rgba(244, 114, 182, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--mc-bg);
  border: 1px solid var(--mc-line);
  border-radius: var(--mc-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.title { font-size: 14px; font-weight: 700; color: var(--mc-ink); }

.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mc-live-soft);
  color: var(--mc-live);
  font-size: 11px;
  font-weight: 600;
}

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--mc-live);
  animation: mc-pulse 1500ms var(--mc-ease) infinite;
}

.span { font-size: 12px; color: var(--mc-muted); font-variant-numeric: tabular-nums; }

.totals {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 18px;
  font-size: 12px;
  color: var(--mc-muted);
}

.totals strong {
  font-family: var(--mc-mono);
  font-size: 14px;
  font-weight: 700;
  color: var(--mc-ink);
  margin-left: 5px;
  font-variant-numeric: tabular-nums;
}

.chart {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 8px;
  align-items: end;
}

.y-axis {
  height: 130px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-family: var(--mc-mono);
  font-size: 10.5px;
  color: var(--mc-muted);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.bars {
  height: 130px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  align-items: end;
  gap: 5px;
  padding-bottom: 1px;
  border-bottom: 1px solid var(--mc-line);
}

.bar {
  border-radius: 4px 4px 2px 2px;
  cursor: pointer;
  min-height: 6px;
  transition: height 320ms var(--mc-ease), opacity 150ms var(--mc-ease), transform 150ms var(--mc-ease);
}

.bars.dimmed .bar:not(.active) { opacity: 0.35; }
.bar.today { box-shadow: 0 0 0 1px color-mix(in srgb, var(--mc-accent) 45%, transparent); }

.x-labels {
  padding-left: 42px;
  display: flex;
  justify-content: space-between;
  font-family: var(--mc-mono);
  font-size: 10.5px;
  color: var(--mc-muted);
}

.detail {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  background: var(--mc-subtle);
  font-size: 12px;
  color: var(--mc-ink-2);
  font-variant-numeric: tabular-nums;
}

.d-left { font-weight: 600; color: var(--mc-ink); }
.d-splits { display: inline-flex; flex-wrap: wrap; gap: 10px; font-size: 11.5px; color: var(--mc-muted); }
.d-splits strong { color: var(--mc-ink); font-family: var(--mc-mono); margin-left: 3px; }

@media (hover: hover) and (pointer: fine) {
  .bar:hover { transform: scaleY(1.03); transform-origin: bottom; }
}

@keyframes mc-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.85); }
}

@media (prefers-reduced-motion: reduce) {
  .live-dot, .bar { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .live-dot,
:host([reduced-motion]) .bar { animation: none !important; transition-duration: 1ms !important; }
`;

export class DpMeteringChart extends HTMLElement {
  static observedAttributes = ["title", "span", "live", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._days = [];
    this._hoverIdx = null;
    this._timer = null;
    this._volumeBase = 0;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <div class="title-wrap">
            <span class="title"></span>
            <span class="live-pill"><span class="live-dot"></span><span>实时</span></span>
          </div>
          <span class="span"></span>
        </div>
        <div class="totals">
          <span>累计费用<strong class="vol"></strong></span>
          <span>累计调用<strong class="evts"></strong></span>
        </div>
        <div class="chart">
          <div class="y-axis"></div>
          <div class="bars"></div>
        </div>
        <div class="x-labels"></div>
        <div class="detail">
          <span class="d-left"></span>
          <span class="d-splits"></span>
        </div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._livePill = this.shadowRoot.querySelector(".live-pill");
    this._spanEl = this.shadowRoot.querySelector(".span");
    this._volEl = this.shadowRoot.querySelector(".vol");
    this._evtsEl = this.shadowRoot.querySelector(".evts");
    this._yEl = this.shadowRoot.querySelector(".y-axis");
    this._barsEl = this.shadowRoot.querySelector(".bars");
    this._xEl = this.shadowRoot.querySelector(".x-labels");
    this._dLeft = this.shadowRoot.querySelector(".d-left");
    this._dSplits = this.shadowRoot.querySelector(".d-splits");
  }

  connectedCallback() { this._render(); this._syncLive(); }
  disconnectedCallback() { clearInterval(this._timer); }
  attributeChangedCallback(name) {
    if (name === "live" || name === "reduced-motion") this._syncLive();
    this._render();
  }

  set days(arr) {
    this._days = Array.isArray(arr) ? structuredClone(arr) : [];
    this._volumeBase = this._days.reduce((a, d) => a + (d.volume || 0), 0);
    this._render();
    this._syncLive();
  }

  tickToday(delta = 85) {
    const last = this._days.at(-1);
    if (!last) return;
    last.events = Math.min(4400, (last.events || 0) + delta);
    last.volume = (last.volume || 0) + Math.round(delta * 1.4);
    this._render();
  }

  _syncLive() {
    clearInterval(this._timer);
    if (this.getAttribute("live") === "false" || this.hasAttribute("reduced-motion")) return;
    this._timer = setInterval(() => this.tickToday(65), 1800);
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "每日接口计量";
    this._spanEl.textContent = this.getAttribute("span") || "";
    this._livePill.hidden = this.getAttribute("live") === "false";
    if (!this._days.length) return;

    const totalVol = this._days.reduce((a, d) => a + (d.volume || 0), 0);
    const totalEvts = this._days.reduce((a, d) => a + (d.events || 0), 0);
    this._volEl.textContent = `¥${totalVol.toLocaleString("en-US")}`;
    this._evtsEl.textContent = totalEvts >= 1000 ? `${(totalEvts / 1000).toFixed(1)}k` : String(totalEvts);

    const maxE = Math.max(4500, ...this._days.map((d) => d.events || 0));
    this._yEl.innerHTML = [maxE, Math.round(maxE * 0.66), Math.round(maxE * 0.33), 0]
      .map((n) => `<span>${n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : n}</span>`)
      .join("");

    this._barsEl.innerHTML = "";
    this._barsEl.classList.toggle("dimmed", this._hoverIdx != null);
    const count = this._days.length;
    this._days.forEach((d, i) => {
      const isLast = i === count - 1;
      const pct = Math.max(6, Math.round(((d.events || 0) / maxE) * 100));
      const hue = Math.round(212 + (i / Math.max(1, count - 1)) * 42);
      const b = document.createElement("div");
      b.className = "bar" + (isLast ? " today" : "") + (this._hoverIdx === i ? " active" : "");
      b.style.height = `${pct}%`;
      b.style.background = isLast
        ? "linear-gradient(180deg, var(--mc-accent), color-mix(in srgb, var(--mc-accent) 60%, #a855f7))"
        : `linear-gradient(180deg, hsla(${hue}, 82%, 72%, 0.72), hsla(${hue}, 76%, 80%, 0.28))`;
      b.addEventListener("pointerenter", () => {
        this._hoverIdx = i;
        this._render();
      });
      b.addEventListener("pointerleave", () => {
        this._hoverIdx = null;
        this._render();
      });
      this._barsEl.appendChild(b);
    });

    const picks = [Math.floor(count * 0.2), Math.floor(count * 0.52), Math.floor(count * 0.82)]
      .filter((i) => this._days[i])
      .map((i) => `<span>${this._days[i].date}</span>`)
      .join("");
    this._xEl.innerHTML = picks;

    const focus = this._days[this._hoverIdx ?? (count - 1)];
    this._dLeft.textContent = `${focus.date}${this._hoverIdx == null ? "（今日实时）" : ""} · ${(focus.events || 0).toLocaleString("en-US")} 次`;
    this._dSplits.innerHTML = (focus.splits || [])
      .map((s) => `<span>${s.name}<strong>${s.pct}%</strong></span>`)
      .join("");
  }
}

if (!customElements.get("dp-metering-chart")) {
  customElements.define("dp-metering-chart", DpMeteringChart);
}
