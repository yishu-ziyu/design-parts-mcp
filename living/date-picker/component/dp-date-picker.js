// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/date-picker.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-date-picker>) with fixed 6-week grid, today marker, min/max & full keyboard nav.

const STYLES = `
:host {
  --dpk-bg: var(--dp-surface, #ffffff);
  --dpk-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --dpk-ink: var(--dp-ink, #17181a);
  --dpk-ink-2: var(--dp-ink-2, #3d3d3a);
  --dpk-muted: var(--dp-muted, #787874);
  --dpk-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --dpk-radius: var(--dp-radius, 12px);
  --dpk-accent: var(--dp-accent, #2558e8);
  --dpk-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --dpk-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dpk-pop: cubic-bezier(0.34, 1.56, 0.64, 1);
  --dpk-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --dpk-shadow: 0 10px 28px -8px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.05);
  display: block;
  width: min(304px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--dpk-font);
  color: var(--dpk-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --dpk-bg: var(--dp-surface, #1c1d21);
  --dpk-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --dpk-ink: var(--dp-ink, #f2f2f0);
  --dpk-ink-2: var(--dp-ink-2, #c8c8c2);
  --dpk-muted: var(--dp-muted, #92928c);
  --dpk-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --dpk-accent: var(--dp-accent, #5b8cff);
  --dpk-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --dpk-shadow: 0 14px 34px -8px rgba(0, 0, 0, 0.55);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dpk-ink-2);
}

.label[hidden] { display: none; }

.trigger {
  width: 100%;
  min-height: 38px;
  padding: 6px 12px;
  border-radius: var(--dpk-radius);
  border: 1px solid var(--dpk-line);
  background: var(--dpk-bg);
  color: var(--dpk-ink);
  font-family: var(--dpk-font);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  transition: border-color 160ms var(--dpk-ease), box-shadow 160ms var(--dpk-ease);
}

.trigger:focus-visible,
.trigger[aria-expanded="true"] {
  outline: none;
  border-color: var(--dpk-accent);
  box-shadow: 0 0 0 3px var(--dpk-accent-soft);
}

.trigger:disabled { opacity: 0.5; cursor: not-allowed; }

.trig-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.trig-left svg { color: var(--dpk-muted); flex-shrink: 0; }
.val.placeholder { color: var(--dpk-muted); }

.panel {
  background: var(--dpk-bg);
  border: 1px solid var(--dpk-line);
  border-radius: var(--dpk-radius);
  box-shadow: var(--dpk-shadow);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  animation: dpk-open 180ms var(--dpk-ease) both;
}

.panel[hidden] { display: none; }

.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.month-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--dpk-ink);
  font-variant-numeric: tabular-nums;
}

.nav-btn {
  appearance: none;
  border: 0;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: transparent;
  color: var(--dpk-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms var(--dpk-ease), transform 140ms var(--dpk-ease);
}

.nav-btn:active { transform: scale(0.94); }
.nav-btn:focus-visible { outline: 2px solid var(--dpk-accent); outline-offset: 1px; }

.weekdays, .grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
}

.wd {
  height: 24px;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--dpk-muted);
}

.grid.slide-next { animation: dpk-next 200ms var(--dpk-ease) both; }
.grid.slide-prev { animation: dpk-prev 200ms var(--dpk-ease) both; }

.day {
  position: relative;
  appearance: none;
  border: 0;
  height: 34px;
  border-radius: 8px;
  background: transparent;
  color: var(--dpk-ink);
  font-family: var(--dpk-font);
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 140ms var(--dpk-ease), color 140ms var(--dpk-ease);
}

.day.outside { color: var(--dpk-muted); opacity: 0.45; }
.day:disabled { opacity: 0.28; cursor: not-allowed; text-decoration: line-through; }

.day.today::after {
  content: "";
  position: absolute;
  bottom: 4px;
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: var(--dpk-accent);
}

.day.selected {
  background: var(--dpk-accent);
  color: #ffffff;
  font-weight: 600;
  animation: dpk-pick 220ms var(--dpk-pop) both;
}

.day.selected.today::after { background: #ffffff; }

.day:focus-visible {
  outline: 2px solid var(--dpk-accent);
  outline-offset: -1px;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px solid var(--dpk-line);
  font-size: 11.5px;
  color: var(--dpk-muted);
}

.today-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dpk-accent);
  font-family: var(--dpk-font);
  font-size: 12px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 6px;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .trigger:not(:disabled):hover {
    border-color: color-mix(in srgb, var(--dpk-ink) 24%, var(--dpk-line));
  }
  .nav-btn:hover { background: var(--dpk-subtle); }
  .day:not(:disabled):not(.selected):hover { background: var(--dpk-subtle); }
  .today-btn:hover { background: var(--dpk-accent-soft); }
}

@keyframes dpk-open {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes dpk-next {
  from { opacity: 0.35; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes dpk-prev {
  from { opacity: 0.35; transform: translateX(-10px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes dpk-pick {
  0% { transform: scale(0.86); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .panel, .grid, .day, .nav-btn, .trigger { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .panel,
:host([reduced-motion]) .grid,
:host([reduced-motion]) .day,
:host([reduced-motion]) .nav-btn,
:host([reduced-motion]) .trigger {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

const pad = (n) => String(n).padStart(2, "0");
const parseIso = (s) => {
  const m = typeof s === "string" ? s.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
};
const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d, n) => {
  const targetM = d.getMonth() + n;
  const last = new Date(d.getFullYear(), targetM + 1, 0).getDate();
  return new Date(d.getFullYear(), targetM, Math.min(d.getDate(), last));
};

export class DpDatePicker extends HTMLElement {
  static observedAttributes = ["value", "min", "max", "today", "week-starts-on", "label", "placeholder", "open", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = false;
    this._view = new Date();
    this._focused = new Date();
    this._dir = "";
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <span class="label" hidden></span>
        <button class="trigger" part="surface" type="button" aria-haspopup="dialog" aria-expanded="false">
          <span class="trig-left">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
            <span class="val"></span>
          </span>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6l4 4 4-4"/></svg>
        </button>
        <div class="panel" role="dialog" aria-label="选择日期" hidden>
          <div class="nav">
            <button class="nav-btn prev" type="button" aria-label="上个月"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 3.5L5.5 8 10 12.5"/></svg></button>
            <span class="month-title" aria-live="polite"></span>
            <button class="nav-btn next" type="button" aria-label="下个月"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg></button>
          </div>
          <div class="weekdays" aria-hidden="true"></div>
          <div class="grid" role="grid"></div>
          <div class="foot">
            <span class="hint">方向键移动 · 回车选定</span>
            <button class="today-btn" type="button">今天</button>
          </div>
        </div>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._triggerEl = this.shadowRoot.querySelector(".trigger");
    this._valEl = this.shadowRoot.querySelector(".val");
    this._panelEl = this.shadowRoot.querySelector(".panel");
    this._titleEl = this.shadowRoot.querySelector(".month-title");
    this._wdEl = this.shadowRoot.querySelector(".weekdays");
    this._gridEl = this.shadowRoot.querySelector(".grid");

    this._triggerEl.addEventListener("click", () => {
      if (this.hasAttribute("disabled")) return;
      this._open = !this._open;
      if (this._open) {
        const base = this._selected() || this._today();
        this._view = new Date(base.getFullYear(), base.getMonth(), 1);
        this._focused = base;
      }
      this._render();
    });
    this.shadowRoot.querySelector(".prev").addEventListener("click", () => this._shiftMonth(-1));
    this.shadowRoot.querySelector(".next").addEventListener("click", () => this._shiftMonth(1));
    this.shadowRoot.querySelector(".today-btn").addEventListener("click", () => {
      const t = this._today();
      if (!this._isDisabled(t)) this._pick(t);
      else {
        this._view = new Date(t.getFullYear(), t.getMonth(), 1);
        this._dir = "";
        this._render();
      }
    });
    this._gridEl.addEventListener("keydown", (e) => this._onGridKey(e));
    this._onDocClick = (e) => {
      if (this._open && !e.composedPath().includes(this)) {
        this._open = false;
        this._render();
      }
    };
  }

  connectedCallback() {
    document.addEventListener("pointerdown", this._onDocClick);
    if (this.hasAttribute("open")) this._open = true;
    const base = this._selected() || this._today();
    this._view = new Date(base.getFullYear(), base.getMonth(), 1);
    this._focused = base;
    this._render();
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._onDocClick);
  }

  attributeChangedCallback(name) {
    if (name === "open") this._open = this.hasAttribute("open");
    if (name === "value") {
      const s = this._selected();
      if (s) {
        this._view = new Date(s.getFullYear(), s.getMonth(), 1);
        this._focused = s;
      }
    }
    this._render();
  }

  get value() { return this.getAttribute("value") || ""; }
  set value(v) { v ? this.setAttribute("value", v) : this.removeAttribute("value"); }

  _today() {
    return parseIso(this.getAttribute("today")) || new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  }

  _selected() {
    return parseIso(this.getAttribute("value"));
  }

  _weekStart() {
    return this.getAttribute("week-starts-on") === "0" ? 0 : 1;
  }

  _isDisabled(d) {
    const min = parseIso(this.getAttribute("min"));
    const max = parseIso(this.getAttribute("max"));
    if (min && d < min) return true;
    if (max && d > max) return true;
    return false;
  }

  _shiftMonth(delta) {
    this._dir = delta > 0 ? "next" : "prev";
    this._view = new Date(this._view.getFullYear(), this._view.getMonth() + delta, 1);
    this._focused = addMonths(this._focused, delta);
    this._render();
  }

  _pick(d) {
    if (this._isDisabled(d)) return;
    const iso = toIso(d);
    this.setAttribute("value", iso);
    this._focused = d;
    this._view = new Date(d.getFullYear(), d.getMonth(), 1);
    if (!this.hasAttribute("open")) this._open = false;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: iso, date: d } }));
  }

  _onGridKey(e) {
    let next = null;
    const ws = this._weekStart();
    if (e.key === "ArrowLeft") next = addDays(this._focused, -1);
    else if (e.key === "ArrowRight") next = addDays(this._focused, 1);
    else if (e.key === "ArrowUp") next = addDays(this._focused, -7);
    else if (e.key === "ArrowDown") next = addDays(this._focused, 7);
    else if (e.key === "PageUp") next = addMonths(this._focused, e.shiftKey ? -12 : -1);
    else if (e.key === "PageDown") next = addMonths(this._focused, e.shiftKey ? 12 : 1);
    else if (e.key === "Home") next = addDays(this._focused, -((this._focused.getDay() - ws + 7) % 7));
    else if (e.key === "End") next = addDays(this._focused, 6 - ((this._focused.getDay() - ws + 7) % 7));
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._pick(this._focused);
      return;
    } else if (e.key === "Escape") {
      e.preventDefault();
      this._open = false;
      this._render();
      this._triggerEl.focus();
      return;
    }
    if (!next) return;
    e.preventDefault();
    this._dir = next.getMonth() !== this._view.getMonth() ? (next > this._view ? "next" : "prev") : "";
    this._focused = next;
    this._view = new Date(next.getFullYear(), next.getMonth(), 1);
    this._render();
    const targetBtn = this._gridEl.querySelector(`[data-iso="${toIso(next)}"]`);
    targetBtn?.focus();
  }

  _render() {
    const label = this.getAttribute("label") || "";
    const sel = this._selected();
    const today = this._today();
    const ws = this._weekStart();

    this._labelEl.textContent = label;
    this._labelEl.hidden = !label;
    this._triggerEl.disabled = this.hasAttribute("disabled");
    this._triggerEl.setAttribute("aria-expanded", String(this._open));

    if (sel) {
      this._valEl.textContent = `${sel.getFullYear()}年${sel.getMonth() + 1}月${sel.getDate()}日`;
      this._valEl.classList.remove("placeholder");
    } else {
      this._valEl.textContent = this.getAttribute("placeholder") || "选择日期";
      this._valEl.classList.add("placeholder");
    }

    this._panelEl.hidden = !this._open;
    if (!this._open) return;

    this._titleEl.textContent = `${this._view.getFullYear()}年 ${this._view.getMonth() + 1}月`;

    const wdNames = ws === 0 ? ["日", "一", "二", "三", "四", "五", "六"] : ["一", "二", "三", "四", "五", "六", "日"];
    this._wdEl.innerHTML = wdNames.map((w) => `<span class="wd">${w}</span>`).join("");

    const first = new Date(this._view.getFullYear(), this._view.getMonth(), 1);
    const start = addDays(first, -((first.getDay() - ws + 7) % 7));
    this._gridEl.className = "grid" + (this._dir === "next" ? " slide-next" : this._dir === "prev" ? " slide-prev" : "");
    this._dir = "";
    this._gridEl.innerHTML = "";

    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i);
      const iso = toIso(d);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.dataset.iso = iso;
      btn.textContent = String(d.getDate());
      btn.setAttribute("aria-label", `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`);
      if (d.getMonth() !== this._view.getMonth()) btn.classList.add("outside");
      if (sameDay(d, today)) {
        btn.classList.add("today");
        btn.setAttribute("aria-current", "date");
      }
      if (sameDay(d, sel)) {
        btn.classList.add("selected");
        btn.setAttribute("aria-selected", "true");
      }
      btn.disabled = this._isDisabled(d);
      btn.tabIndex = sameDay(d, this._focused) ? 0 : -1;
      btn.addEventListener("click", () => this._pick(d));
      frag.appendChild(btn);
    }
    this._gridEl.appendChild(frag);
  }
}

if (!customElements.get("dp-date-picker")) {
  customElements.define("dp-date-picker", DpDatePicker);
}
