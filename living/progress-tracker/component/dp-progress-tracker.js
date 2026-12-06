// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/progress-tracker.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-progress-tracker>) with animated progress bar, self-drawing checkmarks & optional auto-play.

const STYLES = `
:host {
  --pt-bg: var(--dp-surface, #ffffff);
  --pt-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --pt-ink: var(--dp-ink, #17181a);
  --pt-ink-2: var(--dp-ink-2, #3d3d3a);
  --pt-muted: var(--dp-muted, #787874);
  --pt-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --pt-radius: var(--dp-radius, 14px);
  --pt-accent: var(--dp-accent, #2558e8);
  --pt-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --pt-success: var(--dp-success, #1f7a4c);
  --pt-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --pt-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --pt-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(370px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--pt-font);
  color: var(--pt-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --pt-bg: var(--dp-surface, #1c1d21);
  --pt-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --pt-ink: var(--dp-ink, #f2f2f0);
  --pt-ink-2: var(--dp-ink-2, #c8c8c2);
  --pt-muted: var(--dp-muted, #92928c);
  --pt-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --pt-accent: var(--dp-accent, #5b8cff);
  --pt-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --pt-success: var(--dp-success, #4ec283);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--pt-bg);
  border: 1px solid var(--pt-line);
  border-radius: var(--pt-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--pt-ink);
}

.pct {
  font-family: var(--pt-mono);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--pt-accent);
}

.bar {
  height: 6px;
  border-radius: 999px;
  background: var(--pt-subtle);
  overflow: hidden;
}

.fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: var(--pt-accent);
  transition: width 320ms var(--pt-ease), background-color 240ms var(--pt-ease);
}

.fill.all { background: var(--pt-success); }

.list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.row {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 7px 8px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--pt-ink);
  font-family: var(--pt-font);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms var(--pt-ease);
}

.row:focus-visible { outline: 2px solid var(--pt-accent); outline-offset: -2px; }

.r-left {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.dot {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 1.5px solid color-mix(in srgb, var(--pt-ink) 26%, var(--pt-line));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #ffffff;
  transition: background-color 180ms var(--pt-ease), border-color 180ms var(--pt-ease);
}

.row[aria-checked="true"] .dot {
  background: var(--pt-accent);
  border-color: var(--pt-accent);
}

.chk-path {
  stroke-dasharray: 20;
  stroke-dashoffset: 20;
  transition: stroke-dashoffset 260ms var(--pt-ease) 40ms;
}

.row[aria-checked="true"] .chk-path { stroke-dashoffset: 0; }

.r-label {
  font-weight: 500;
  color: var(--pt-ink);
  transition: color 180ms var(--pt-ease);
}

.row[aria-checked="true"] .r-label {
  color: var(--pt-muted);
  text-decoration: line-through;
}

.tag {
  font-size: 11px;
  color: var(--pt-muted);
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--pt-subtle);
  flex-shrink: 0;
}

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--pt-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .fill, .dot, .chk-path, .r-label, .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .fill,
:host([reduced-motion]) .dot,
:host([reduced-motion]) .chk-path,
:host([reduced-motion]) .r-label,
:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpProgressTracker extends HTMLElement {
  static observedAttributes = ["title", "auto-play", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._steps = [];
    this._timer = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <span class="title"></span>
          <span class="pct" role="status" aria-live="polite"></span>
        </div>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="fill"></div></div>
        <div class="list"></div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._pctEl = this.shadowRoot.querySelector(".pct");
    this._barEl = this.shadowRoot.querySelector(".bar");
    this._fillEl = this.shadowRoot.querySelector(".fill");
    this._listEl = this.shadowRoot.querySelector(".list");
  }

  connectedCallback() { this._render(); this._syncAutoPlay(); }
  disconnectedCallback() { clearInterval(this._timer); }
  attributeChangedCallback(name) {
    if (name === "auto-play") this._syncAutoPlay();
    this._render();
  }

  set steps(arr) {
    this._steps = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }
  get steps() { return structuredClone(this._steps); }

  toggleStep(id) {
    clearInterval(this._timer);
    const target = this._steps.find((s) => s.id === id);
    if (!target) return;
    target.done = !target.done;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { steps: this.steps, id, done: target.done } }));
  }

  _syncAutoPlay() {
    clearInterval(this._timer);
    if (!this.hasAttribute("auto-play")) return;
    this._timer = setInterval(() => {
      const next = this._steps.find((s) => !s.done);
      if (next) next.done = true;
      else this._steps.forEach((s) => (s.done = false));
      this._render();
    }, 1500);
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "初始化进度";
    const total = this._steps.length;
    const doneCount = this._steps.filter((s) => s.done).length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    this._pctEl.textContent = `${doneCount} / ${total} · ${pct}%`;
    this._barEl.setAttribute("aria-valuenow", String(pct));
    this._fillEl.style.width = `${pct}%`;
    this._fillEl.classList.toggle("all", total > 0 && doneCount === total);

    this._listEl.innerHTML = "";
    for (const s of this._steps) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "row";
      btn.setAttribute("role", "checkbox");
      btn.setAttribute("aria-checked", String(Boolean(s.done)));
      btn.innerHTML = `
        <span class="r-left">
          <span class="dot" aria-hidden="true">
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path class="chk-path" d="M3.5 8.5l3 3 6-6.5"/></svg>
          </span>
          <span class="r-label"></span>
        </span>
        ${s.tag ? `<span class="tag"></span>` : ""}
      `;
      btn.querySelector(".r-label").textContent = s.label;
      if (s.tag) btn.querySelector(".tag").textContent = s.tag;
      btn.addEventListener("click", () => this.toggleStep(s.id));
      this._listEl.appendChild(btn);
    }
  }
}

if (!customElements.get("dp-progress-tracker")) {
  customElements.define("dp-progress-tracker", DpProgressTracker);
}
