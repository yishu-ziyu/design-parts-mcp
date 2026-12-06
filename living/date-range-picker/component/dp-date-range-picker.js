// Visual reference: affectui.com public Date Range Picker showcase (https://www.affectui.com/components/date-range-picker)
// Implemented from scratch as a zero-dependency native Web Component (<dp-date-range-picker>) with presets, dual calendars, hover preview & previous-period/year comparison bands.

const STYLES = `
:host {
  --dr-bg: var(--dp-surface, #ffffff);
  --dr-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --dr-ink: var(--dp-ink, #17181a);
  --dr-ink-2: var(--dp-ink-2, #3d3d3a);
  --dr-muted: var(--dp-muted, #787874);
  --dr-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --dr-radius: var(--dp-radius, 14px);
  --dr-accent: var(--dp-accent, #2558e8);
  --dr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --dr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --dr-shadow: 0 14px 34px -10px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.05);
  display: block;
  width: min(636px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--dr-font);
  color: var(--dr-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --dr-bg: var(--dp-surface, #1c1d21);
  --dr-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --dr-ink: var(--dp-ink, #f2f2f0);
  --dr-ink-2: var(--dp-ink-2, #c8c8c2);
  --dr-muted: var(--dp-muted, #92928c);
  --dr-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --dr-accent: var(--dp-accent, #5b8cff);
  --dr-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.20));
  --dr-shadow: 0 18px 42px -10px rgba(0, 0, 0, 0.62);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
  width: 100%;
}

.trigger {
  appearance: none;
  border: 1px solid var(--dr-line);
  background: var(--dr-bg);
  color: var(--dr-ink);
  border-radius: calc(var(--dr-radius) - 4px);
  padding: 7px 12px;
  font-family: var(--dr-font);
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  max-width: 100%;
  transition: border-color 160ms var(--dr-ease), box-shadow 160ms var(--dr-ease);
}

.trigger:focus-visible {
  outline: none;
  border-color: var(--dr-accent);
  box-shadow: 0 0 0 3px var(--dr-accent-soft);
}

.panel {
  width: 100%;
  background: var(--dr-bg);
  border: 1px solid var(--dr-line);
  border-radius: var(--dr-radius);
  box-shadow: var(--dr-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: dr-in 180ms var(--dr-ease) both;
}

.panel[hidden] { display: none; }

.body {
  display: flex;
  min-width: 0;
}

.presets {
  width: 128px;
  flex-shrink: 0;
  border-right: 1px solid var(--dr-line);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.preset {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dr-ink-2);
  font-family: var(--dr-font);
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  padding: 6px 9px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--dr-ease), color 140ms var(--dr-ease);
}

.preset[aria-pressed="true"] {
  background: var(--dr-subtle);
  color: var(--dr-ink);
  font-weight: 600;
}

.cals-wrap {
  flex: 1;
  min-width: 0;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.nav-btn {
  appearance: none;
  border: 0;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: transparent;
  color: var(--dr-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.month-labels {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  color: var(--dr-ink);
  font-variant-numeric: tabular-nums;
}

.cals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.month {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.wds, .days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  row-gap: 2px;
}

.wd {
  height: 22px;
  display: grid;
  place-items: center;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--dr-muted);
}

.day {
  position: relative;
  appearance: none;
  border: 0;
  height: 30px;
  padding: 0;
  background: transparent;
  color: var(--dr-ink);
  font-family: var(--dr-font);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0;
}

.day.pad { visibility: hidden; pointer-events: none; }
.day:disabled { opacity: 0.28; cursor: not-allowed; }

.day.in-range { background: var(--dr-subtle); }
.day.preview { background: color-mix(in srgb, var(--dr-subtle) 75%, transparent); }

.day.compare {
  background: var(--dr-accent-soft);
  color: var(--dr-accent);
}

.day.compare-edge {
  border-radius: 6px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dr-accent) 45%, transparent);
}

.day.edge {
  background: var(--dr-ink);
  color: var(--dr-bg);
  font-weight: 600;
  border-radius: 7px;
  z-index: 1;
}

.day.today::after {
  content: "";
  position: absolute;
  bottom: 3px;
  width: 3.5px;
  height: 3.5px;
  border-radius: 999px;
  background: var(--dr-accent);
}

.day.edge.today::after { background: var(--dr-accent); }

.foot {
  border-top: 1px solid var(--dr-line);
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.sum-range { font-weight: 600; color: var(--dr-ink); }
.sum-days { color: var(--dr-muted); }
.sum-cmp { color: var(--dr-accent); font-size: 11.5px; }

.foot-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.cmp-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.cmp-label { font-size: 11.5px; color: var(--dr-muted); margin-right: 2px; }

.cmp-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--dr-muted);
  font-family: var(--dr-font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.cmp-btn[aria-pressed="true"] {
  background: var(--dr-subtle);
  border-color: var(--dr-line);
  color: var(--dr-ink);
  font-weight: 600;
}

.btns {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn {
  appearance: none;
  border: 1px solid var(--dr-line);
  background: var(--dr-bg);
  color: var(--dr-ink);
  font-family: var(--dr-font);
  font-size: 12px;
  font-weight: 500;
  padding: 6px 12px;
  border-radius: 8px;
  cursor: pointer;
}

.btn.primary {
  background: var(--dr-accent);
  border-color: var(--dr-accent);
  color: #ffffff;
  font-weight: 600;
}

@media (hover: hover) and (pointer: fine) {
  .trigger:hover { border-color: color-mix(in srgb, var(--dr-ink) 25%, var(--dr-line)); }
  .preset:hover { background: var(--dr-subtle); }
  .nav-btn:hover { background: var(--dr-subtle); }
  .day:not(:disabled):not(.edge):hover { background: var(--dr-subtle); border-radius: 7px; }
  .cmp-btn:hover { color: var(--dr-ink); }
  .btn:not(.primary):hover { background: var(--dr-subtle); }
}

/* Narrow viewports (including 366px mobile): presets become horizontal chips, show 1 month cleanly */
@media (max-width: 580px) {
  .body { flex-direction: column; min-width: 0; }
  .presets {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    border-right: 0;
    border-bottom: 1px solid var(--dr-line);
    flex-direction: row;
    overflow-x: auto;
    padding: 8px 10px;
    gap: 4px;
  }
  .preset { border: 1px solid var(--dr-line); flex-shrink: 0; }
  .cals-wrap { padding: 10px; }
  .month-labels { grid-template-columns: 1fr; }
  .month-labels .m2-title { display: none; }
  .cals { grid-template-columns: 1fr; }
  .cals .m2 { display: none; }
  .foot { padding: 10px; }
  .foot-actions { flex-direction: column; align-items: stretch; gap: 8px; }
  .btns { justify-content: flex-end; }
}

@keyframes dr-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .panel, .trigger, .preset { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .panel,
:host([reduced-motion]) .trigger,
:host([reduced-motion]) .preset {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, "0");
const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = (s) => {
  const m = typeof s === "string" ? s.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a, b) => a && b && a.getTime() === b.getTime();
const fmtShort = (d) => `${d.getMonth() + 1}月${d.getDate()}日`;
const fmtRange = (s, e) => `${s.getFullYear()}年${fmtShort(s)} – ${e.getFullYear() !== s.getFullYear() ? e.getFullYear() + "年" : ""}${fmtShort(e)}`;

const PRESETS = [
  { id: "today", label: "今天", range: (t) => [t, t] },
  { id: "yesterday", label: "昨天", range: (t) => [addDays(t, -1), addDays(t, -1)] },
  { id: "7d", label: "近 7 天", range: (t) => [addDays(t, -6), t] },
  { id: "30d", label: "近 30 天", range: (t) => [addDays(t, -29), t] },
  { id: "90d", label: "近 90 天", range: (t) => [addDays(t, -89), t] },
  { id: "month", label: "本月", range: (t) => [new Date(t.getFullYear(), t.getMonth(), 1), t] },
  { id: "last-month", label: "上月", range: (t) => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)] },
];

export class DpDateRangePicker extends HTMLElement {
  static observedAttributes = ["start", "end", "today", "compare", "open", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = false;
    this._hoverDay = null;
    this._pickingStart = null;
    this._compare = "off";
    this._applied = null;
    this._draft = null;
    this._baseMonth = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <button class="trigger" part="surface" type="button" aria-haspopup="dialog" aria-expanded="false">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          <span class="trig-text"></span>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6l4 4 4-4"/></svg>
        </button>
        <div class="panel" role="dialog" aria-label="选择日期范围" hidden>
          <div class="body">
            <div class="presets"></div>
            <div class="cals-wrap">
              <div class="cal-head">
                <button class="nav-btn prev" type="button" aria-label="上一个月"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 3.5L5.5 8 10 12.5"/></svg></button>
                <div class="month-labels">
                  <span class="m1-title"></span>
                  <span class="m2-title"></span>
                </div>
                <button class="nav-btn next" type="button" aria-label="下一个月"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg></button>
              </div>
              <div class="cals">
                <div class="month m1"></div>
                <div class="month m2"></div>
              </div>
            </div>
          </div>
          <div class="foot">
            <div class="summary-row">
              <span class="sum-range"></span>
              <span class="sum-days"></span>
              <span class="sum-cmp" hidden></span>
            </div>
            <div class="foot-actions">
              <div class="cmp-group">
                <span class="cmp-label">对比</span>
                <button class="cmp-btn" data-cmp="off" type="button">关闭</button>
                <button class="cmp-btn" data-cmp="previous" type="button">上一周期</button>
                <button class="cmp-btn" data-cmp="year" type="button">去年同期</button>
              </div>
              <div class="btns">
                <button class="btn cancel" type="button">取消</button>
                <button class="btn primary apply" type="button">应用</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    this._trigEl = this.shadowRoot.querySelector(".trigger");
    this._trigText = this.shadowRoot.querySelector(".trig-text");
    this._panelEl = this.shadowRoot.querySelector(".panel");
    this._presetsEl = this.shadowRoot.querySelector(".presets");
    this._m1Title = this.shadowRoot.querySelector(".m1-title");
    this._m2Title = this.shadowRoot.querySelector(".m2-title");
    this._m1El = this.shadowRoot.querySelector(".m1");
    this._m2El = this.shadowRoot.querySelector(".m2");
    this._sumRange = this.shadowRoot.querySelector(".sum-range");
    this._sumDays = this.shadowRoot.querySelector(".sum-days");
    this._sumCmp = this.shadowRoot.querySelector(".sum-cmp");

    this._trigEl.addEventListener("click", () => {
      this._open = !this._open;
      if (this._open) this._draft = [...this._applied];
      this._render();
    });
    this.shadowRoot.querySelector(".prev").addEventListener("click", () => {
      this._baseMonth = new Date(this._baseMonth.getFullYear(), this._baseMonth.getMonth() - 1, 1);
      this._render();
    });
    this.shadowRoot.querySelector(".next").addEventListener("click", () => {
      this._baseMonth = new Date(this._baseMonth.getFullYear(), this._baseMonth.getMonth() + 1, 1);
      this._render();
    });
    this.shadowRoot.querySelectorAll(".cmp-btn").forEach((b) => {
      b.addEventListener("click", () => {
        this._compare = b.dataset.cmp;
        this._render();
      });
    });
    this.shadowRoot.querySelector(".cancel").addEventListener("click", () => {
      this._draft = [...this._applied];
      this._pickingStart = null;
      this._hoverDay = null;
      if (!this.hasAttribute("open")) this._open = false;
      this._render();
    });
    this.shadowRoot.querySelector(".apply").addEventListener("click", () => {
      this._applied = [...this._draft];
      this._pickingStart = null;
      this._hoverDay = null;
      if (!this.hasAttribute("open")) this._open = false;
      this._render();
      const cmp = this._compareRange(this._applied[0], this._applied[1]);
      this.dispatchEvent(new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: {
          start: toIso(this._applied[0]),
          end: toIso(this._applied[1]),
          compareMode: this._compare,
          compare: cmp ? { start: toIso(cmp[0]), end: toIso(cmp[1]) } : null,
        },
      }));
    });
  }

  connectedCallback() {
    this._initDefaults();
    if (this.hasAttribute("open")) this._open = true;
    this._render();
  }

  attributeChangedCallback(name) {
    if (name === "open") this._open = this.hasAttribute("open");
    if (name === "compare") this._compare = this.getAttribute("compare") || "off";
    if (name === "start" || name === "end" || name === "today") this._initDefaults();
    this._render();
  }

  _today() {
    return parseIso(this.getAttribute("today")) || new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  }

  _initDefaults() {
    const t = this._today();
    const s = parseIso(this.getAttribute("start")) || addDays(t, -29);
    const e = parseIso(this.getAttribute("end")) || t;
    this._applied = s <= e ? [s, e] : [e, s];
    this._draft = [...this._applied];
    this._compare = this.getAttribute("compare") || this._compare || "off";
    this._baseMonth = new Date(this._draft[1].getFullYear(), this._draft[1].getMonth() - 1, 1);
  }

  _compareRange(s, e) {
    if (this._compare === "off") return null;
    if (this._compare === "year") {
      return [new Date(s.getFullYear() - 1, s.getMonth(), s.getDate()), new Date(e.getFullYear() - 1, e.getMonth(), e.getDate())];
    }
    const len = Math.round((e - s) / DAY_MS) + 1;
    return [addDays(s, -len), addDays(s, -1)];
  }

  _activeRange() {
    if (this._pickingStart && this._hoverDay) {
      return this._pickingStart <= this._hoverDay ? [this._pickingStart, this._hoverDay] : [this._hoverDay, this._pickingStart];
    }
    return this._draft;
  }

  _renderMonth(container, monthDate) {
    const today = this._today();
    const [s, e] = this._activeRange();
    const cmp = this._compareRange(s, e);
    const isPreview = Boolean(this._pickingStart);

    const y = monthDate.getFullYear(), m = monthDate.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();

    container.innerHTML = `<div class="wds">${["一", "二", "三", "四", "五", "六", "日"].map((w) => `<span class="wd">${w}</span>`).join("")}</div><div class="days"></div>`;
    const daysEl = container.querySelector(".days");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < offset; i++) {
      const p = document.createElement("span");
      p.className = "day pad";
      frag.appendChild(p);
    }
    for (let dNum = 1; dNum <= total; dNum++) {
      const d = new Date(y, m, dNum);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.textContent = String(dNum);
      btn.disabled = d > today;
      if (sameDay(d, today)) btn.classList.add("today");

      const isEdge = sameDay(d, s) || sameDay(d, e);
      const inRange = d > s && d < e;
      if (isEdge) btn.classList.add("edge");
      else if (inRange) btn.classList.add(isPreview ? "preview" : "in-range");
      else if (cmp && d >= cmp[0] && d <= cmp[1]) {
        btn.classList.add("compare");
        if (sameDay(d, cmp[0]) || sameDay(d, cmp[1])) btn.classList.add("compare-edge");
      }

      btn.addEventListener("pointerenter", () => {
        if (this._pickingStart && !btn.disabled) {
          this._hoverDay = d;
          this._renderCalendars();
        }
      });
      btn.addEventListener("click", () => {
        if (!this._pickingStart) {
          this._pickingStart = d;
          this._hoverDay = d;
          this._draft = [d, d];
        } else {
          this._draft = this._pickingStart <= d ? [this._pickingStart, d] : [d, this._pickingStart];
          this._pickingStart = null;
          this._hoverDay = null;
        }
        this._render();
      });
      frag.appendChild(btn);
    }
    daysEl.appendChild(frag);
  }

  _renderCalendars() {
    const m1 = this._baseMonth;
    const m2 = new Date(m1.getFullYear(), m1.getMonth() + 1, 1);
    this._m1Title.textContent = `${m1.getFullYear()}年 ${m1.getMonth() + 1}月`;
    this._m2Title.textContent = `${m2.getFullYear()}年 ${m2.getMonth() + 1}月`;
    this._renderMonth(this._m1El, m1);
    this._renderMonth(this._m2El, m2);
  }

  _render() {
    if (!this._applied) this._initDefaults();
    const today = this._today();
    this._trigText.textContent = fmtRange(this._applied[0], this._applied[1]);
    this._trigEl.setAttribute("aria-expanded", String(this._open));
    this._panelEl.hidden = !this._open;
    if (!this._open) return;

    this._presetsEl.innerHTML = "";
    let matchedPreset = false;
    for (const p of PRESETS) {
      const [ps, pe] = p.range(today);
      const on = sameDay(ps, this._draft[0]) && sameDay(pe, this._draft[1]);
      if (on) matchedPreset = true;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset";
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = p.label;
      btn.addEventListener("click", () => {
        this._draft = [ps, pe];
        this._pickingStart = null;
        this._hoverDay = null;
        this._baseMonth = new Date(pe.getFullYear(), pe.getMonth() - 1, 1);
        this._render();
      });
      this._presetsEl.appendChild(btn);
    }
    const customBtn = document.createElement("button");
    customBtn.type = "button";
    customBtn.className = "preset";
    customBtn.setAttribute("aria-pressed", String(!matchedPreset));
    customBtn.textContent = "自定义";
    this._presetsEl.appendChild(customBtn);

    this._renderCalendars();

    const [ds, de] = this._draft;
    const days = Math.round((de - ds) / DAY_MS) + 1;
    this._sumRange.textContent = fmtRange(ds, de);
    this._sumDays.textContent = `共 ${days} 天`;
    const cmp = this._compareRange(ds, de);
    this._sumCmp.hidden = !cmp;
    if (cmp) this._sumCmp.textContent = `对比：${fmtRange(cmp[0], cmp[1])}`;

    this.shadowRoot.querySelectorAll(".cmp-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.cmp === this._compare));
    });
  }
}

if (!customElements.get("dp-date-range-picker")) {
  customElements.define("dp-date-range-picker", DpDateRangePicker);
}
