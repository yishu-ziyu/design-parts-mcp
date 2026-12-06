// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/time-picker.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-time-picker>) with natural-language parser (930 / 9:30 pm / 下午3:30) & gliding option list.

const STYLES = `
:host {
  --tpk-bg: var(--dp-surface, #ffffff);
  --tpk-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --tpk-ink: var(--dp-ink, #17181a);
  --tpk-ink-2: var(--dp-ink-2, #3d3d3a);
  --tpk-muted: var(--dp-muted, #787874);
  --tpk-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --tpk-radius: var(--dp-radius, 12px);
  --tpk-accent: var(--dp-accent, #2558e8);
  --tpk-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --tpk-danger: var(--dp-danger, #c93b2b);
  --tpk-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --tpk-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tpk-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  --tpk-shadow: 0 10px 28px -8px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.05);
  display: block;
  width: min(296px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--tpk-font);
  color: var(--tpk-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --tpk-bg: var(--dp-surface, #1c1d21);
  --tpk-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --tpk-ink: var(--dp-ink, #f2f2f0);
  --tpk-ink-2: var(--dp-ink-2, #c8c8c2);
  --tpk-muted: var(--dp-muted, #92928c);
  --tpk-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --tpk-accent: var(--dp-accent, #5b8cff);
  --tpk-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --tpk-danger: var(--dp-danger, #f06a5c);
  --tpk-shadow: 0 14px 34px -8px rgba(0, 0, 0, 0.55);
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
  color: var(--tpk-ink-2);
}

.label[hidden] { display: none; }

.field {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 10px 0 11px;
  border-radius: var(--tpk-radius);
  border: 1px solid var(--tpk-line);
  background: var(--tpk-bg);
  transition: border-color 160ms var(--tpk-ease), box-shadow 160ms var(--tpk-ease);
}

.field:focus-within {
  border-color: var(--tpk-accent);
  box-shadow: 0 0 0 3px var(--tpk-accent-soft);
}

.field.invalid {
  border-color: var(--tpk-danger);
}

.clock { color: var(--tpk-muted); flex-shrink: 0; }

.input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--tpk-ink);
  font-family: var(--tpk-mono);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  padding: 7px 0;
}

.input::placeholder { color: var(--tpk-muted); font-family: var(--tpk-font); }

.toggle {
  appearance: none;
  border: 0;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: transparent;
  color: var(--tpk-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.list-wrap {
  background: var(--tpk-bg);
  border: 1px solid var(--tpk-line);
  border-radius: var(--tpk-radius);
  box-shadow: var(--tpk-shadow);
  padding: 4px;
  max-height: 196px;
  overflow-y: auto;
  position: relative;
  animation: tpk-in 180ms var(--tpk-ease) both;
}

.list-wrap[hidden] { display: none; }

.list {
  position: relative;
}

.glow {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  border-radius: calc(var(--tpk-radius) - 4px);
  background: var(--tpk-subtle);
  pointer-events: none;
  opacity: 0;
  transition: transform 160ms var(--tpk-ease), height 160ms var(--tpk-ease), opacity 130ms var(--tpk-ease);
}

.glow.visible { opacity: 1; }

.opt {
  position: relative;
  z-index: 1;
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  height: 32px;
  padding: 0 10px;
  border-radius: calc(var(--tpk-radius) - 4px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--tpk-ink);
  font-family: var(--tpk-mono);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.check {
  width: 14px;
  height: 14px;
  color: var(--tpk-accent);
  opacity: 0;
}

.opt[aria-selected="true"] .check { opacity: 1; }
.opt[aria-selected="true"] { font-weight: 600; color: var(--tpk-accent); }

.msg {
  font-size: 11.5px;
  color: var(--tpk-muted);
  min-height: 16px;
}

.msg.error { color: var(--tpk-danger); }

@media (hover: hover) and (pointer: fine) {
  .field:hover {
    border-color: color-mix(in srgb, var(--tpk-ink) 24%, var(--tpk-line));
  }
  .toggle:hover { background: var(--tpk-subtle); color: var(--tpk-ink); }
}

@keyframes tpk-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .list-wrap, .glow, .field { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .list-wrap,
:host([reduced-motion]) .glow,
:host([reduced-motion]) .field {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

const pad = (n) => String(n).padStart(2, "0");
const fromHHMM = (s) => {
  const m = typeof s === "string" ? s.trim().match(/^(\d{1,2}):(\d{2})$/) : null;
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  return h < 24 && mi < 60 ? h * 60 + mi : null;
};
const toHHMM = (t) => `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;

function formatTime(mins, cycle) {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  if (cycle === 12) {
    const p = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return `${h12}:${pad(m)} ${p}`;
  }
  return `${pad(h24)}:${pad(m)}`;
}

/** Understands "9", "930", "9:30 pm", "21.30", "下午3:30", "上午9点30", full-width digits */
function parseNaturalTime(raw) {
  const s = String(raw ?? "").normalize("NFKC").trim().toLowerCase();
  if (!s) return null;
  let period = null;
  let cleaned = s;
  if (/^(上午|凌晨|早上)/.test(cleaned)) {
    period = "am";
    cleaned = cleaned.replace(/^(上午|凌晨|早上)\s*/, "");
  } else if (/^(下午|晚上|傍晚)/.test(cleaned)) {
    period = "pm";
    cleaned = cleaned.replace(/^(下午|晚上|傍晚)\s*/, "");
  }
  if (/(a\.?m\.?|a)$/.test(cleaned)) {
    period = "am";
    cleaned = cleaned.replace(/\s*(a\.?m\.?|a)$/, "");
  } else if (/(p\.?m\.?|p)$/.test(cleaned)) {
    period = "pm";
    cleaned = cleaned.replace(/\s*(p\.?m\.?|p)$/, "");
  }
  cleaned = cleaned.replace(/[点時时]/g, ":").replace(/分$/, "");
  let h, mi = 0;
  const m1 = cleaned.match(/^(\d{1,2})(?:\s*[:.h]\s*(\d{1,2}))?$/);
  const m2 = m1 ? null : cleaned.match(/^(\d{3,4})$/);
  if (m1) {
    h = Number(m1[1]);
    mi = m1[2] != null ? Number(m1[2]) : 0;
  } else if (m2) {
    h = Number(m2[1].slice(0, -2));
    mi = Number(m2[1].slice(-2));
  } else {
    return null;
  }
  if (mi > 59) return null;
  if (period) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (period === "pm" ? 12 : 0);
  } else if (h === 24 && mi === 0) {
    h = 0;
  } else if (h > 23) {
    return null;
  }
  return h * 60 + mi;
}

export class DpTimePicker extends HTMLElement {
  static observedAttributes = ["value", "step", "min", "max", "hour-cycle", "label", "placeholder", "open", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = false;
    this._active = -1;
    this._notice = "";
    this._isErr = false;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <label class="label" for="tp-in" hidden></label>
        <div class="field" part="surface">
          <svg class="clock" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          <input id="tp-in" class="input" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" />
          <button class="toggle" type="button" aria-label="展开时间列表">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6l4 4 4-4"/></svg>
          </button>
        </div>
        <div class="list-wrap" hidden>
          <div class="list" role="listbox">
            <span class="glow" aria-hidden="true"></span>
            <div class="rows"></div>
          </div>
        </div>
        <div class="msg" role="status" aria-live="polite"></div>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._fieldEl = this.shadowRoot.querySelector(".field");
    this._inputEl = this.shadowRoot.querySelector(".input");
    this._toggleEl = this.shadowRoot.querySelector(".toggle");
    this._listWrap = this.shadowRoot.querySelector(".list-wrap");
    this._glowEl = this.shadowRoot.querySelector(".glow");
    this._rowsEl = this.shadowRoot.querySelector(".rows");
    this._msgEl = this.shadowRoot.querySelector(".msg");

    this._inputEl.addEventListener("focus", () => {
      if (this.hasAttribute("disabled")) return;
      this._open = true;
      this._render();
    });
    this._inputEl.addEventListener("blur", () => {
      setTimeout(() => {
        if (!this.shadowRoot.activeElement) {
          this._commitTyped();
        }
      }, 120);
    });
    this._inputEl.addEventListener("keydown", (e) => this._onKeyDown(e));
    this._toggleEl.addEventListener("click", () => {
      if (this.hasAttribute("disabled")) return;
      this._open = !this._open;
      this._render();
      if (this._open) this._inputEl.focus();
    });
    this._onDocClick = (e) => {
      if (this._open && !e.composedPath().includes(this)) {
        this._commitTyped();
        this._open = false;
        this._render();
      }
    };
  }

  connectedCallback() {
    document.addEventListener("pointerdown", this._onDocClick);
    if (this.hasAttribute("open")) this._open = true;
    this._render();
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._onDocClick);
  }

  attributeChangedCallback(name) {
    if (name === "open") this._open = this.hasAttribute("open");
    this._render();
  }

  _cycle() { return this.getAttribute("hour-cycle") === "12" ? 12 : 24; }
  _step() {
    const s = Number(this.getAttribute("step") || 30);
    return Number.isFinite(s) && s >= 5 ? Math.min(60, Math.round(s)) : 30;
  }
  _bounds() {
    const min = fromHHMM(this.getAttribute("min")) ?? 0;
    const max = fromHHMM(this.getAttribute("max")) ?? (24 * 60 - 1);
    return { min, max: max >= min ? max : 24 * 60 - 1 };
  }
  _slots() {
    const { min, max } = this._bounds();
    const step = this._step();
    const out = [];
    for (let t = min; t <= max; t += step) out.push(t);
    return out;
  }

  _commitTyped() {
    const raw = this._inputEl.value.trim();
    if (!raw) return;
    const parsed = parseNaturalTime(raw);
    const { min, max } = this._bounds();
    if (parsed == null) {
      this._isErr = true;
      this._notice = "无法识别，已恢复上一个有效时间";
      this._syncInputText();
      this._renderMsg();
      return;
    }
    if (parsed < min || parsed > max) {
      this._isErr = true;
      this._notice = `需在 ${formatTime(min, this._cycle())} – ${formatTime(max, this._cycle())} 之间`;
      this._syncInputText();
      this._renderMsg();
      return;
    }
    this._isErr = false;
    this._notice = `已解析为 ${formatTime(parsed, this._cycle())}`;
    this._pickMinutes(parsed, false);
  }

  _pickMinutes(mins, closeAfter = true) {
    const val = toHHMM(mins);
    const changed = val !== this.getAttribute("value");
    this.setAttribute("value", val);
    this._isErr = false;
    if (closeAfter && !this.hasAttribute("open")) this._open = false;
    this._render();
    if (changed) {
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: val, minutes: mins } }));
    }
  }

  _moveGlow(i) {
    const btns = [...this._rowsEl.querySelectorAll(".opt")];
    const el = btns[i];
    if (!el || !this._open) {
      this._glowEl.classList.remove("visible");
      return;
    }
    this._glowEl.style.transform = `translateY(${el.offsetTop}px)`;
    this._glowEl.style.height = `${el.offsetHeight}px`;
    this._glowEl.classList.add("visible");
  }

  _onKeyDown(e) {
    const slots = this._slots();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this._open = true;
      this._active = Math.min(slots.length - 1, this._active + 1);
      this._render();
      this._rowsEl.children[this._active]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this._open = true;
      this._active = Math.max(0, this._active - 1);
      this._render();
      this._rowsEl.children[this._active]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      const raw = this._inputEl.value.trim();
      const current = fromHHMM(this.getAttribute("value"));
      if (raw && (current == null || raw !== formatTime(current, this._cycle()))) {
        this._commitTyped();
        if (!this._isErr && !this.hasAttribute("open")) {
          this._open = false;
          this._render();
        }
      } else if (this._open && slots[this._active] != null) {
        this._pickMinutes(slots[this._active], true);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      this._open = false;
      this._syncInputText();
      this._render();
    }
  }

  _syncInputText() {
    const cur = fromHHMM(this.getAttribute("value"));
    this._inputEl.value = cur != null ? formatTime(cur, this._cycle()) : "";
  }

  _renderMsg() {
    this._fieldEl.classList.toggle("invalid", this._isErr);
    this._msgEl.className = "msg" + (this._isErr ? " error" : "");
    this._msgEl.textContent = this._notice || "试试直接输入 930、9:30 pm 或 下午3:30";
  }

  _render() {
    const label = this.getAttribute("label") || "";
    const disabled = this.hasAttribute("disabled");
    const cycle = this._cycle();
    const cur = fromHHMM(this.getAttribute("value"));

    this._labelEl.textContent = label;
    this._labelEl.hidden = !label;
    this._inputEl.disabled = disabled;
    this._toggleEl.disabled = disabled;
    this._inputEl.placeholder = this.getAttribute("placeholder") || (cycle === 12 ? "9:30 AM" : "09:30");
    this._inputEl.setAttribute("aria-expanded", String(this._open));
    if (this.shadowRoot.activeElement !== this._inputEl) {
      this._syncInputText();
    }

    this._listWrap.hidden = !this._open;
    if (this._open) {
      const slots = this._slots();
      const selIdx = cur != null ? slots.findIndex((t) => t >= cur) : 0;
      if (this._active < 0 || this._active >= slots.length) this._active = Math.max(0, selIdx);

      this._rowsEl.innerHTML = "";
      slots.forEach((mins, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt";
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(cur === mins));
        btn.innerHTML = `<span>${formatTime(mins, cycle)}</span><svg class="check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>`;
        btn.addEventListener("pointerenter", () => {
          this._active = i;
          this._moveGlow(i);
        });
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this._notice = "";
          this._pickMinutes(mins, true);
        });
        this._rowsEl.appendChild(btn);
      });
      requestAnimationFrame(() => {
        this._moveGlow(this._active);
        const selEl = this._rowsEl.querySelector('[aria-selected="true"]');
        if (selEl) selEl.scrollIntoView({ block: "nearest" });
      });
    }
    this._renderMsg();
  }
}

if (!customElements.get("dp-time-picker")) {
  customElements.define("dp-time-picker", DpTimePicker);
}
