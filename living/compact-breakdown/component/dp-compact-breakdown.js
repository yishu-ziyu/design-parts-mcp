// Visual reference: affectui.com public Compact Breakdown showcase (https://www.affectui.com/components/compact-breakdown)
// Implemented from scratch as a zero-dependency native Web Component (<dp-compact-breakdown>) with period switch, gliding segmented bar & dynamically re-ranked rows.

const STYLES = `
:host {
  --cb-bg: var(--dp-surface, #ffffff);
  --cb-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --cb-ink: var(--dp-ink, #17181a);
  --cb-ink-2: var(--dp-ink-2, #3d3d3a);
  --cb-muted: var(--dp-muted, #787874);
  --cb-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --cb-radius: var(--dp-radius, 14px);
  --cb-accent: var(--dp-accent, #2558e8);
  --cb-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --cb-good: var(--dp-success, #1f7a4c);
  --cb-good-soft: rgba(31, 122, 76, 0.11);
  --cb-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --cb-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cb-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(360px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--cb-font);
  color: var(--cb-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cb-bg: var(--dp-surface, #1c1d21);
  --cb-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --cb-ink: var(--dp-ink, #f2f2f0);
  --cb-ink-2: var(--dp-ink-2, #c8c8c2);
  --cb-muted: var(--dp-muted, #92928c);
  --cb-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --cb-accent: var(--dp-accent, #5b8cff);
  --cb-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --cb-good: var(--dp-success, #4ec283);
  --cb-good-soft: rgba(78, 194, 131, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--cb-bg);
  border: 1px solid var(--cb-line);
  border-radius: var(--cb-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.title { font-size: 13.5px; font-weight: 600; color: var(--cb-ink); }

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--cb-subtle);
  border: 1px solid var(--cb-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--cb-muted);
  font-family: var(--cb-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 3px 7px;
  border-radius: 6px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] {
  background: var(--cb-bg);
  color: var(--cb-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.total-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.total-val {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--cb-ink);
}

.delta {
  font-family: var(--cb-mono);
  font-size: 11.5px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--cb-good-soft);
  color: var(--cb-good);
}

.sub { font-size: 11.5px; color: var(--cb-muted); margin-top: -8px; }

.bar {
  display: flex;
  height: 7px;
  gap: 2px;
  border-radius: 999px;
  overflow: hidden;
}

.bar-seg {
  height: 100%;
  border-radius: 2px;
  transition: flex-grow 320ms var(--cb-ease), opacity 150ms var(--cb-ease);
  cursor: pointer;
}

.bar.dimmed .bar-seg:not(.active) { opacity: 0.28; }

.rows {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 7px;
  border-radius: 8px;
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color 140ms var(--cb-ease), opacity 150ms var(--cb-ease);
}

.rows.dimmed .row:not(.active) { opacity: 0.48; }
.row.active { background: var(--cb-subtle); }

.r-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dot { width: 8px; height: 8px; border-radius: 2.5px; flex-shrink: 0; }
.name { color: var(--cb-ink); font-weight: 500; }

.r-right {
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  font-family: var(--cb-mono);
  font-variant-numeric: tabular-nums;
}

.val { font-weight: 600; color: var(--cb-ink); }
.pct { width: 34px; text-align: right; color: var(--cb-muted); font-size: 12px; }

.foot {
  padding-top: 8px;
  border-top: 1px solid var(--cb-line);
  font-size: 11.5px;
  color: var(--cb-muted);
}

.foot strong { color: var(--cb-ink); }

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--cb-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .bar-seg, .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .bar-seg,
:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpCompactBreakdown extends HTMLElement {
  static observedAttributes = ["title", "subtitle", "period", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._datasets = {};
    this._period = "7d";
    this._hoverId = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <span class="title"></span>
          <div class="seg" role="group" aria-label="周期"></div>
        </div>
        <div class="total-row">
          <span class="total-val"></span>
          <span class="delta"></span>
        </div>
        <span class="sub"></span>
        <div class="bar"></div>
        <div class="rows"></div>
        <div class="foot"></div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._segEl = this.shadowRoot.querySelector(".seg");
    this._totalEl = this.shadowRoot.querySelector(".total-val");
    this._deltaEl = this.shadowRoot.querySelector(".delta");
    this._subEl = this.shadowRoot.querySelector(".sub");
    this._barEl = this.shadowRoot.querySelector(".bar");
    this._rowsEl = this.shadowRoot.querySelector(".rows");
    this._footEl = this.shadowRoot.querySelector(".foot");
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

  _setHover(id) {
    this._hoverId = id;
    this._barEl.classList.toggle("dimmed", id != null);
    this._rowsEl.classList.toggle("dimmed", id != null);
    this._barEl.querySelectorAll(".bar-seg").forEach((el) => el.classList.toggle("active", el.dataset.id === id));
    this._rowsEl.querySelectorAll(".row").forEach((el) => el.classList.toggle("active", el.dataset.id === id));
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "占比拆解";
    this._subEl.textContent = this.getAttribute("subtitle") || "周期汇总";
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
        this._hoverId = null;
        this.setAttribute("period", k);
        this.dispatchEvent(new CustomEvent("dp-period-change", { bubbles: true, composed: true, detail: { period: k } }));
        this._render();
      });
      this._segEl.appendChild(btn);
    });

    const ds = this._datasets[this._period];
    if (!ds) return;
    const sorted = [...(ds.items || [])].sort((a, b) => b.value - a.value);
    const total = sorted.reduce((a, x) => a + x.value, 0) || 1;
    const prefix = ds.prefix || "";
    this._totalEl.textContent = `${prefix}${total.toLocaleString("en-US")}`;
    this._deltaEl.textContent = ds.delta || "";
    this._deltaEl.hidden = !ds.delta;

    this._barEl.innerHTML = "";
    this._rowsEl.innerHTML = "";
    sorted.forEach((item) => {
      const pct = Math.round((item.value / total) * 100);
      const seg = document.createElement("span");
      seg.className = "bar-seg";
      seg.dataset.id = item.id;
      seg.style.flexGrow = String(item.value);
      seg.style.background = item.color;
      seg.addEventListener("pointerenter", () => this._setHover(item.id));
      seg.addEventListener("pointerleave", () => this._setHover(null));
      this._barEl.appendChild(seg);

      const row = document.createElement("div");
      row.className = "row";
      row.dataset.id = item.id;
      row.innerHTML = `<span class="r-left"><span class="dot" style="background:${item.color}"></span><span class="name"></span></span><span class="r-right"><span class="val">${prefix}${item.value.toLocaleString("en-US")}</span><span class="pct">${pct}%</span></span>`;
      row.querySelector(".name").textContent = item.label;
      row.addEventListener("pointerenter", () => this._setHover(item.id));
      row.addEventListener("pointerleave", () => this._setHover(null));
      this._rowsEl.appendChild(row);
    });
    this._footEl.innerHTML = sorted[0] ? `最大占比：<strong>${sorted[0].label}</strong>（${Math.round((sorted[0].value / total) * 100)}%）` : "";
  }
}

if (!customElements.get("dp-compact-breakdown")) {
  customElements.define("dp-compact-breakdown", DpCompactBreakdown);
}
