// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/number-input.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-number-input>) with press-and-hold repeat, unit suffix, PageUp/Down large step & min/max clamping.

const STYLES = `
:host {
  --ni-bg: var(--dp-surface, #ffffff);
  --ni-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --ni-ink: var(--dp-ink, #17181a);
  --ni-ink-2: var(--dp-ink-2, #3d3d3a);
  --ni-muted: var(--dp-muted, #787874);
  --ni-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --ni-radius: var(--dp-radius, 12px);
  --ni-accent: var(--dp-accent, #2558e8);
  --ni-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --ni-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ni-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ni-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(320px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ni-font);
  color: var(--ni-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ni-bg: var(--dp-surface, #1c1d21);
  --ni-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --ni-ink: var(--dp-ink, #f2f2f0);
  --ni-ink-2: var(--dp-ink-2, #c8c8c2);
  --ni-muted: var(--dp-muted, #92928c);
  --ni-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --ni-accent: var(--dp-accent, #5b8cff);
  --ni-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ni-ink-2);
}

.label[hidden] { display: none; }

.bounds {
  font-family: var(--ni-mono);
  font-size: 11px;
  color: var(--ni-muted);
  font-variant-numeric: tabular-nums;
}

.field {
  display: flex;
  align-items: stretch;
  min-height: 38px;
  border-radius: var(--ni-radius);
  border: 1px solid var(--ni-line);
  background: var(--ni-bg);
  overflow: hidden;
  transition: border-color 160ms var(--ni-ease), box-shadow 160ms var(--ni-ease);
}

:host([size="sm"]) .field { min-height: 32px; }
:host([size="lg"]) .field { min-height: 44px; }

.field:focus-within {
  border-color: var(--ni-accent);
  box-shadow: 0 0 0 3px var(--ni-accent-soft);
}

.step-btn {
  appearance: none;
  border: 0;
  width: 36px;
  flex-shrink: 0;
  background: var(--ni-subtle);
  color: var(--ni-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  transition: background-color 140ms var(--ni-ease), color 140ms var(--ni-ease), transform 120ms var(--ni-ease);
}

.step-btn.dec { border-right: 1px solid var(--ni-line); }
.step-btn.inc { border-left: 1px solid var(--ni-line); }
.step-btn:active:not(:disabled) { transform: scale(0.94); }
.step-btn:disabled { opacity: 0.34; cursor: not-allowed; }
.step-btn:focus-visible { outline: 2px solid var(--ni-accent); outline-offset: -2px; }

.mid {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 0 10px;
  gap: 6px;
}

.prefix, .unit {
  font-family: var(--ni-mono);
  font-size: 12px;
  color: var(--ni-muted);
  flex-shrink: 0;
  user-select: none;
}

.prefix[hidden], .unit[hidden] { display: none; }

.input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ni-ink);
  font-family: var(--ni-mono);
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: center;
  padding: 6px 0;
}

.hint {
  font-size: 11.5px;
  color: var(--ni-muted);
}

.hint[hidden] { display: none; }

@media (hover: hover) and (pointer: fine) {
  .field:hover { border-color: color-mix(in srgb, var(--ni-ink) 24%, var(--ni-line)); }
  .step-btn:not(:disabled):hover { background: color-mix(in srgb, var(--ni-subtle) 150%, var(--ni-line)); color: var(--ni-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .field, .step-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .field,
:host([reduced-motion]) .step-btn { transition-duration: 1ms !important; }
`;

export class DpNumberInput extends HTMLElement {
  static observedAttributes = ["value", "min", "max", "step", "large-step", "unit", "prefix", "label", "hint", "size", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._val = 0;
    this._holdTimeout = null;
    this._holdInterval = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <div class="head">
          <label class="label" for="ni-in" hidden></label>
          <span class="bounds"></span>
        </div>
        <div class="field" part="surface">
          <button class="step-btn dec" type="button" aria-label="减少">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3.5 8h9"/></svg>
          </button>
          <div class="mid">
            <span class="prefix" hidden></span>
            <input id="ni-in" class="input" type="text" inputmode="decimal" role="spinbutton" autocomplete="off" />
            <span class="unit" hidden></span>
          </div>
          <button class="step-btn inc" type="button" aria-label="增加">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>
          </button>
        </div>
        <span class="hint" hidden></span>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._boundsEl = this.shadowRoot.querySelector(".bounds");
    this._decBtn = this.shadowRoot.querySelector(".dec");
    this._incBtn = this.shadowRoot.querySelector(".inc");
    this._prefixEl = this.shadowRoot.querySelector(".prefix");
    this._inputEl = this.shadowRoot.querySelector(".input");
    this._unitEl = this.shadowRoot.querySelector(".unit");
    this._hintEl = this.shadowRoot.querySelector(".hint");

    const bindHold = (btn, dir) => {
      const stop = () => {
        clearTimeout(this._holdTimeout);
        clearInterval(this._holdInterval);
      };
      btn.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || btn.disabled) return;
        e.preventDefault();
        this._nudge(dir * this._step());
        this._holdTimeout = setTimeout(() => {
          this._holdInterval = setInterval(() => this._nudge(dir * this._step()), 75);
        }, 360);
      });
      btn.addEventListener("pointerup", stop);
      btn.addEventListener("pointerleave", stop);
      btn.addEventListener("pointercancel", stop);
    };
    bindHold(this._decBtn, -1);
    bindHold(this._incBtn, 1);

    this._inputEl.addEventListener("focus", () => {
      this._inputEl.value = String(this._val);
      this._inputEl.select();
    });
    this._inputEl.addEventListener("blur", () => this._commitText());
    this._inputEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") { e.preventDefault(); this._nudge(this._step()); }
      else if (e.key === "ArrowDown") { e.preventDefault(); this._nudge(-this._step()); }
      else if (e.key === "PageUp") { e.preventDefault(); this._nudge(this._largeStep()); }
      else if (e.key === "PageDown") { e.preventDefault(); this._nudge(-this._largeStep()); }
      else if (e.key === "Home" && this._min() != null) { e.preventDefault(); this._setVal(this._min(), true); }
      else if (e.key === "End" && this._max() != null) { e.preventDefault(); this._setVal(this._max(), true); }
      else if (e.key === "Enter") { e.preventDefault(); this._commitText(); this._inputEl.blur(); }
    });
  }

  connectedCallback() {
    const attrVal = this.getAttribute("value");
    this._val = attrVal != null && Number.isFinite(Number(attrVal)) ? this._clamp(Number(attrVal)) : (this._min() ?? 0);
    this._render();
  }

  disconnectedCallback() {
    clearTimeout(this._holdTimeout);
    clearInterval(this._holdInterval);
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "value" && next != null && Number.isFinite(Number(next))) {
      this._val = this._clamp(Number(next));
    }
    this._render();
  }

  get value() { return this._val; }
  set value(v) {
    const n = Number(v);
    if (Number.isFinite(n)) this._setVal(n, false);
  }

  _min() { const v = this.getAttribute("min"); return v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null; }
  _max() { const v = this.getAttribute("max"); return v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null; }
  _step() { const v = Number(this.getAttribute("step") || 1); return Number.isFinite(v) && v > 0 ? v : 1; }
  _largeStep() { const v = Number(this.getAttribute("large-step")); return Number.isFinite(v) && v > 0 ? v : this._step() * 10; }

  _clamp(n) {
    const min = this._min(), max = this._max();
    let res = n;
    if (min != null && res < min) res = min;
    if (max != null && res > max) res = max;
    return Math.round(res * 1e6) / 1e6;
  }

  _nudge(delta) {
    this._setVal(this._val + delta, true);
  }

  _setVal(next, emit) {
    const clamped = this._clamp(next);
    const changed = clamped !== this._val;
    this._val = clamped;
    this.setAttribute("value", String(clamped));
    this._render();
    if (emit && changed) {
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: clamped } }));
    }
  }

  _commitText() {
    const raw = this._inputEl.value.normalize("NFKC").replace(/,/g, "").replace(/−/g, "-").trim();
    const n = Number(raw);
    if (raw !== "" && Number.isFinite(n)) this._setVal(n, true);
    else this._render();
  }

  _format(n) {
    const sign = n < 0 ? "−" : "";
    return sign + Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 4 });
  }

  _render() {
    const label = this.getAttribute("label") || "";
    const hint = this.getAttribute("hint") || "";
    const prefix = this.getAttribute("prefix") || "";
    const unit = this.getAttribute("unit") || "";
    const disabled = this.hasAttribute("disabled");
    const min = this._min(), max = this._max();

    this._labelEl.textContent = label;
    this._labelEl.hidden = !label;
    this._boundsEl.textContent = min != null && max != null ? `${this._format(min)} – ${this._format(max)}` : "";
    this._hintEl.textContent = hint;
    this._hintEl.hidden = !hint;
    this._prefixEl.textContent = prefix;
    this._prefixEl.hidden = !prefix;
    this._unitEl.textContent = unit;
    this._unitEl.hidden = !unit;

    this._inputEl.disabled = disabled;
    this._inputEl.setAttribute("aria-valuenow", String(this._val));
    if (min != null) this._inputEl.setAttribute("aria-valuemin", String(min));
    if (max != null) this._inputEl.setAttribute("aria-valuemax", String(max));
    if (this.shadowRoot.activeElement !== this._inputEl) {
      this._inputEl.value = this._format(this._val);
    }

    this._decBtn.disabled = disabled || (min != null && this._val <= min);
    this._incBtn.disabled = disabled || (max != null && this._val >= max);
  }
}

if (!customElements.get("dp-number-input")) {
  customElements.define("dp-number-input", DpNumberInput);
}
