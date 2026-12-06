// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/switch.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-switch>) with --dp-* theme tokens & tactile thumb stretch.

const STYLES = `
:host {
  --sw-bg: var(--dp-surface, #ffffff);
  --sw-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --sw-ink: var(--dp-ink, #17181a);
  --sw-ink-2: var(--dp-ink-2, #3d3d3a);
  --sw-muted: var(--dp-muted, #787874);
  --sw-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --sw-radius: var(--dp-radius, 12px);
  --sw-accent: var(--dp-accent, #2558e8);
  --sw-off: color-mix(in srgb, var(--sw-ink) 16%, var(--sw-bg));
  --sw-off-hover: color-mix(in srgb, var(--sw-ink) 23%, var(--sw-bg));
  --sw-thumb: #ffffff;
  --sw-thumb-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
  --sw-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --sw-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --w: 34px;
  --h: 20px;
  display: block;
  width: min(380px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--sw-font);
  color: var(--sw-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --sw-bg: var(--dp-surface, #1c1d21);
  --sw-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --sw-ink: var(--dp-ink, #f2f2f0);
  --sw-ink-2: var(--dp-ink-2, #c8c8c2);
  --sw-muted: var(--dp-muted, #92928c);
  --sw-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --sw-accent: var(--dp-accent, #5b8cff);
  --sw-off: rgba(255, 255, 255, 0.20);
  --sw-off-hover: rgba(255, 255, 255, 0.28);
  --sw-thumb: #ffffff;
}

:host([size="sm"]) {
  --w: 28px;
  --h: 16px;
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  background: var(--sw-bg);
  border: 1px solid var(--sw-line);
  border-radius: var(--sw-radius);
  padding: 12px 14px;
  transition: border-color 180ms var(--sw-ease), background-color 180ms var(--sw-ease);
}

:host([plain]) .wrap {
  background: transparent;
  border-color: transparent;
  padding: 4px 0;
}

.row {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

:host([placement="end"]) .row {
  flex-direction: row-reverse;
  justify-content: space-between;
  gap: 16px;
}

:host([disabled]) .row {
  cursor: not-allowed;
  opacity: 0.5;
}

.control {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  height: max(var(--h), 20px);
}

.input {
  position: absolute;
  inset: -6px;
  width: calc(100% + 12px);
  height: calc(100% + 12px);
  margin: 0;
  opacity: 0;
  cursor: inherit;
}

.track {
  position: relative;
  display: block;
  width: var(--w);
  height: var(--h);
  border-radius: 999px;
  background: var(--sw-off);
  pointer-events: none;
  transition: background-color 200ms var(--sw-ease);
}

.thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: calc(var(--h) - 4px);
  height: calc(var(--h) - 4px);
  border-radius: 999px;
  background: var(--sw-thumb);
  box-shadow: var(--sw-thumb-shadow);
  transition: transform 260ms var(--sw-ease), width 160ms var(--sw-ease);
}

.input:checked + .track {
  background: var(--sw-accent);
}

.input:checked + .track .thumb {
  transform: translateX(calc(var(--w) - var(--h)));
}

/* Pressed: thumb stretches forward toward its travel destination */
.input:active:not(:disabled) + .track .thumb {
  width: calc(var(--h) + 1px);
}

.input:active:not(:disabled):checked + .track .thumb {
  transform: translateX(calc(var(--w) - var(--h) - 5px));
}

.input:focus-visible + .track {
  outline: 2px solid var(--sw-accent);
  outline-offset: 2px;
}

.text {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.label {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 20px;
  color: var(--sw-ink);
  overflow-wrap: anywhere;
}

.desc {
  font-size: 12px;
  line-height: 17px;
  color: var(--sw-muted);
  overflow-wrap: anywhere;
}

.desc[hidden] { display: none; }

@media (hover: hover) and (pointer: fine) {
  .wrap:hover {
    background: color-mix(in srgb, var(--sw-subtle) 55%, var(--sw-bg));
  }
  :host([plain]) .wrap:hover {
    background: transparent;
  }
  .row:hover .input:not(:disabled):not(:checked) + .track {
    background: var(--sw-off-hover);
  }
  .row:hover .input:not(:disabled):checked + .track {
    background: color-mix(in srgb, var(--sw-accent) 88%, var(--sw-ink));
  }
}

@media (pointer: coarse) {
  :host { --w: 40px; --h: 24px; }
  :host([size="sm"]) { --w: 34px; --h: 20px; }
  .control { height: max(var(--h), 24px); }
}

@media (prefers-reduced-motion: reduce) {
  .track, .thumb, .wrap { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .track,
:host([reduced-motion]) .thumb,
:host([reduced-motion]) .wrap {
  transition-duration: 1ms !important;
}
`;

export class DpSwitch extends HTMLElement {
  static observedAttributes = ["checked", "disabled", "label", "description", "size", "placement", "theme", "reduced-motion", "plain"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap" part="surface">
        <label class="row">
          <span class="control">
            <input class="input" type="checkbox" role="switch" />
            <span class="track" aria-hidden="true"><span class="thumb"></span></span>
          </span>
          <span class="text">
            <span class="label"></span>
            <span class="desc" hidden></span>
          </span>
        </label>
      </div>
    `;
    this._input = this.shadowRoot.querySelector(".input");
    this._label = this.shadowRoot.querySelector(".label");
    this._desc = this.shadowRoot.querySelector(".desc");
    this._input.addEventListener("change", () => {
      const next = this._input.checked;
      this.toggleAttribute("checked", next);
      this.dispatchEvent(new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: { checked: next },
      }));
    });
  }

  connectedCallback() {
    this._sync();
  }

  attributeChangedCallback() {
    this._sync();
  }

  get checked() {
    return this.hasAttribute("checked");
  }

  set checked(v) {
    this.toggleAttribute("checked", Boolean(v));
  }

  toggle() {
    if (this.hasAttribute("disabled")) return;
    this.checked = !this.checked;
    this.dispatchEvent(new CustomEvent("dp-change", {
      bubbles: true,
      composed: true,
      detail: { checked: this.checked },
    }));
  }

  _sync() {
    const checked = this.hasAttribute("checked");
    const disabled = this.hasAttribute("disabled");
    const label = this.getAttribute("label") ?? "";
    const desc = this.getAttribute("description") ?? "";
    this._input.checked = checked;
    this._input.disabled = disabled;
    this._input.setAttribute("aria-checked", String(checked));
    this._label.textContent = label || "开关选项";
    this._desc.textContent = desc;
    this._desc.hidden = !desc;
  }
}

if (!customElements.get("dp-switch")) {
  customElements.define("dp-switch", DpSwitch);
}
