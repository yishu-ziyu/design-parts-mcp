// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/select.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-select>) with icon+description rows, gliding highlight & type-ahead.

const STYLES = `
:host {
  --sel-bg: var(--dp-surface, #ffffff);
  --sel-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --sel-ink: var(--dp-ink, #17181a);
  --sel-ink-2: var(--dp-ink-2, #3d3d3a);
  --sel-muted: var(--dp-muted, #787874);
  --sel-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --sel-radius: var(--dp-radius, 12px);
  --sel-accent: var(--dp-accent, #2558e8);
  --sel-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --sel-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sel-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --sel-shadow: 0 10px 28px -8px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.05);
  display: block;
  width: min(340px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--sel-font);
  color: var(--sel-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --sel-bg: var(--dp-surface, #1c1d21);
  --sel-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --sel-ink: var(--dp-ink, #f2f2f0);
  --sel-ink-2: var(--dp-ink-2, #c8c8c2);
  --sel-muted: var(--dp-muted, #92928c);
  --sel-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --sel-accent: var(--dp-accent, #5b8cff);
  --sel-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --sel-shadow: 0 14px 34px -8px rgba(0, 0, 0, 0.55);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--sel-ink-2);
}

.trigger {
  width: 100%;
  min-height: 38px;
  padding: 6px 10px 6px 12px;
  border-radius: var(--sel-radius);
  border: 1px solid var(--sel-line);
  background: var(--sel-bg);
  color: var(--sel-ink);
  font-family: var(--sel-font);
  font-size: 13.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  text-align: left;
  transition: border-color 160ms var(--sel-ease), box-shadow 160ms var(--sel-ease);
}

:host([size="sm"]) .trigger { min-height: 32px; font-size: 12.5px; }
:host([size="lg"]) .trigger { min-height: 44px; font-size: 14px; }

.trigger:focus-visible,
.trigger[aria-expanded="true"] {
  outline: none;
  border-color: var(--sel-accent);
  box-shadow: 0 0 0 3px var(--sel-accent-soft);
}

.trigger:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.val-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.val-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.val-text.placeholder { color: var(--sel-muted); }

.chev {
  width: 15px;
  height: 15px;
  color: var(--sel-muted);
  flex-shrink: 0;
  transition: transform 200ms var(--sel-ease);
}

.trigger[aria-expanded="true"] .chev { transform: rotate(180deg); }

.list {
  margin-top: 2px;
  background: var(--sel-bg);
  border: 1px solid var(--sel-line);
  border-radius: var(--sel-radius);
  box-shadow: var(--sel-shadow);
  padding: 4px;
  position: relative;
  overflow: hidden;
  animation: sel-in 180ms var(--sel-ease) both;
}

.list[hidden] { display: none; }

.glow {
  position: absolute;
  left: 4px;
  right: 4px;
  top: 0;
  border-radius: calc(var(--sel-radius) - 4px);
  background: var(--sel-subtle);
  pointer-events: none;
  opacity: 0;
  transition: transform 170ms var(--sel-ease), height 170ms var(--sel-ease), opacity 130ms var(--sel-ease);
}

.glow.visible { opacity: 1; }

.opt {
  position: relative;
  z-index: 1;
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 7px 9px;
  border-radius: calc(var(--sel-radius) - 4px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  color: var(--sel-ink);
  font-family: var(--sel-font);
}

.opt[aria-disabled="true"] {
  opacity: 0.42;
  cursor: not-allowed;
}

.opt-left {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.opt-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  margin-top: 5px;
  flex-shrink: 0;
}

.opt-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.opt-label {
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  color: var(--sel-ink);
}

.opt-desc {
  font-size: 11.5px;
  line-height: 16px;
  color: var(--sel-muted);
}

.check {
  width: 15px;
  height: 15px;
  color: var(--sel-accent);
  flex-shrink: 0;
  opacity: 0;
  transform: scale(0.85);
  transition: opacity 150ms var(--sel-ease), transform 180ms var(--sel-ease);
}

.opt[aria-selected="true"] .check {
  opacity: 1;
  transform: scale(1);
}

.hint {
  font-size: 11.5px;
  color: var(--sel-muted);
}

.hint[hidden] { display: none; }

@media (hover: hover) and (pointer: fine) {
  .trigger:not(:disabled):hover {
    border-color: color-mix(in srgb, var(--sel-ink) 24%, var(--sel-line));
  }
}

@keyframes sel-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .list, .glow, .chev, .check, .trigger { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .list,
:host([reduced-motion]) .glow,
:host([reduced-motion]) .chev,
:host([reduced-motion]) .check,
:host([reduced-motion]) .trigger {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

export class DpSelect extends HTMLElement {
  static observedAttributes = ["value", "placeholder", "label", "hint", "size", "open", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._options = [];
    this._open = false;
    this._active = -1;
    this._typed = { text: "", at: 0 };
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <span class="label"></span>
        <button class="trigger" part="surface" type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false">
          <span class="val-wrap">
            <span class="dot" hidden></span>
            <span class="val-text"></span>
          </span>
          <svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>
        </button>
        <div class="list" role="listbox" hidden>
          <span class="glow" aria-hidden="true"></span>
          <div class="rows"></div>
        </div>
        <span class="hint" hidden></span>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._triggerEl = this.shadowRoot.querySelector(".trigger");
    this._dotEl = this.shadowRoot.querySelector(".dot");
    this._valEl = this.shadowRoot.querySelector(".val-text");
    this._listEl = this.shadowRoot.querySelector(".list");
    this._glowEl = this.shadowRoot.querySelector(".glow");
    this._rowsEl = this.shadowRoot.querySelector(".rows");
    this._hintEl = this.shadowRoot.querySelector(".hint");

    this._triggerEl.addEventListener("click", () => {
      if (this.hasAttribute("disabled")) return;
      this._setOpen(!this._open);
    });
    this._triggerEl.addEventListener("keydown", (e) => this._onKeyDown(e));
    this._onDocClick = (e) => {
      if (!this._open) return;
      if (!e.composedPath().includes(this)) this._setOpen(false, false);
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

  get options() {
    return this._options;
  }

  set options(arr) {
    this._options = Array.isArray(arr) ? arr : [];
    this._render();
  }

  get value() {
    return this.getAttribute("value") || "";
  }

  set value(v) {
    if (v == null || v === "") this.removeAttribute("value");
    else this.setAttribute("value", String(v));
  }

  _enabled(i) {
    return i >= 0 && i < this._options.length && !this._options[i].disabled;
  }

  _first() {
    return this._options.findIndex((o) => !o.disabled);
  }

  _step(from, dir) {
    for (let i = from + dir; i >= 0 && i < this._options.length; i += dir) {
      if (!this._options[i].disabled) return i;
    }
    return from;
  }

  _setOpen(next, focusTrigger = true) {
    this._open = Boolean(next);
    if (this._open) {
      const idx = this._options.findIndex((o) => o.value === this.value);
      this._active = this._enabled(idx) ? idx : this._first();
    } else if (focusTrigger) {
      this._triggerEl.focus({ preventScroll: true });
    }
    this._render();
  }

  _pick(i) {
    if (!this._enabled(i)) return;
    const opt = this._options[i];
    const changed = opt.value !== this.value;
    this.setAttribute("value", opt.value);
    this._setOpen(false, true);
    if (changed) {
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: opt.value, option: opt } }));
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
    if (this.hasAttribute("disabled")) return;
    if (!this._open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this._setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this._active = this._step(this._active, 1);
      this._moveGlow(this._active);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this._active = this._step(this._active, -1);
      this._moveGlow(this._active);
    } else if (e.key === "Home") {
      e.preventDefault();
      this._active = this._first();
      this._moveGlow(this._active);
    } else if (e.key === "End") {
      e.preventDefault();
      for (let i = this._options.length - 1; i >= 0; i--) {
        if (!this._options[i].disabled) {
          this._active = i;
          break;
        }
      }
      this._moveGlow(this._active);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._pick(this._active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      this._setOpen(false, true);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      this._typed.text = now - this._typed.at < 600 ? this._typed.text + e.key.toLowerCase() : e.key.toLowerCase();
      this._typed.at = now;
      const hit = this._options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(this._typed.text));
      if (hit !== -1) {
        this._active = hit;
        this._moveGlow(hit);
      }
    }
  }

  _render() {
    const label = this.getAttribute("label") || "";
    const hint = this.getAttribute("hint") || "";
    const placeholder = this.getAttribute("placeholder") || "请选择…";
    const chosen = this._options.find((o) => o.value === this.value) || null;

    this._labelEl.textContent = label;
    this._labelEl.hidden = !label;
    this._hintEl.textContent = hint;
    this._hintEl.hidden = !hint;
    this._triggerEl.disabled = this.hasAttribute("disabled");
    this._triggerEl.setAttribute("aria-expanded", String(this._open));

    if (chosen) {
      this._valEl.textContent = chosen.label;
      this._valEl.classList.remove("placeholder");
      if (chosen.color) {
        this._dotEl.hidden = false;
        this._dotEl.style.background = chosen.color;
      } else {
        this._dotEl.hidden = true;
      }
    } else {
      this._valEl.textContent = placeholder;
      this._valEl.classList.add("placeholder");
      this._dotEl.hidden = true;
    }

    this._listEl.hidden = !this._open;
    if (this._open) {
      this._rowsEl.innerHTML = "";
      this._options.forEach((opt, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt";
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(opt.value === this.value));
        if (opt.disabled) btn.setAttribute("aria-disabled", "true");
        btn.innerHTML = `
          <span class="opt-left">
            ${opt.color ? `<span class="opt-dot" style="background:${opt.color}"></span>` : ""}
            <span class="opt-body">
              <span class="opt-label"></span>
              ${opt.description ? `<span class="opt-desc"></span>` : ""}
            </span>
          </span>
          <svg class="check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>
        `;
        btn.querySelector(".opt-label").textContent = opt.label;
        if (opt.description) btn.querySelector(".opt-desc").textContent = opt.description;
        btn.addEventListener("pointerenter", () => {
          if (opt.disabled) return;
          this._active = i;
          this._moveGlow(i);
        });
        btn.addEventListener("click", () => this._pick(i));
        this._rowsEl.appendChild(btn);
      });
      requestAnimationFrame(() => this._moveGlow(this._active));
    }
  }
}

if (!customElements.get("dp-select")) {
  customElements.define("dp-select", DpSelect);
}
