// dp-press-button.js — 零依赖原生自定义按钮组件（按压反馈）
// 保留原生 <button> 的键盘操作、焦点环、禁用态与表单提交行为；
// 按下时以 100ms 强 ease-out 微缩至 0.97，键盘焦点与减弱动效时不缩放。
//
// 属性：
//   variant: "solid" | "soft" | "outline"   （默认 solid）
//   tone:    "ink" | "accent" | "danger"    （默认 ink）
//   size:    "sm" | "md" | "lg"             （默认 md，44px 最小触控高度）
//   theme:   "light" | "dark"               （默认 light）
//   scale:   按压缩放比例，如 "0.97"        （同步 --pf-scale）
//   duration: 按压时长，如 "100" 或 "100ms" （同步 --pf-duration）
//   type:    "button" | "submit" | "reset"  （默认 button）
//   disabled / reduced-motion / aria-pressed / aria-label

const STYLE = `
:host {
  display: inline-flex;
  vertical-align: middle;
  font-family: var(--dp-font, inherit);
  --_ease: var(--pf-ease, cubic-bezier(0.23, 1, 0.32, 1));
  --_dur: var(--pf-duration, 100ms);
  --_scale: var(--pf-scale, 0.97);

  /* 浅色默认（墨黑） */
  --_solid-bg: var(--dp-ink, #17181a);
  --_solid-hover: color-mix(in srgb, var(--dp-ink, #17181a) 84%, var(--dp-surface, #ffffff));
  --_solid-ink: var(--dp-surface, #ffffff);
  --_soft-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.065));
  --_soft-hover: color-mix(in srgb, var(--dp-ink, #17181a) 11.5%, transparent);
  --_soft-ink: var(--dp-ink, #17181a);
  --_outline-border: var(--dp-line, rgba(23, 24, 26, 0.18));
  --_outline-hover: var(--dp-surface-subtle, rgba(23, 24, 26, 0.055));
  --_outline-ink: var(--dp-ink, #17181a);
  --_focus: var(--dp-accent, #2558e8);
}

/* 配色：强调色 */
:host([tone="accent"]) {
  --_solid-bg: var(--dp-accent, #2558e8);
  --_solid-hover: color-mix(in srgb, var(--dp-accent, #2558e8) 86%, #000000);
  --_solid-ink: #ffffff;
  --_soft-bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_soft-hover: color-mix(in srgb, var(--dp-accent, #2558e8) 18%, transparent);
  --_soft-ink: var(--dp-accent, #2558e8);
  --_outline-border: color-mix(in srgb, var(--dp-accent, #2558e8) 40%, transparent);
  --_outline-hover: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_outline-ink: var(--dp-accent, #2558e8);
  --_focus: var(--dp-accent, #2558e8);
}

/* 配色：警示红 */
:host([tone="danger"]) {
  --_solid-bg: var(--dp-danger, #c93b3b);
  --_solid-hover: color-mix(in srgb, var(--dp-danger, #c93b3b) 86%, #000000);
  --_solid-ink: #ffffff;
  --_soft-bg: color-mix(in srgb, var(--dp-danger, #c93b3b) 10%, transparent);
  --_soft-hover: color-mix(in srgb, var(--dp-danger, #c93b3b) 17%, transparent);
  --_soft-ink: var(--dp-danger, #b32d2d);
  --_outline-border: color-mix(in srgb, var(--dp-danger, #c93b3b) 36%, transparent);
  --_outline-hover: color-mix(in srgb, var(--dp-danger, #c93b3b) 8%, transparent);
  --_outline-ink: var(--dp-danger, #b32d2d);
  --_focus: var(--dp-danger, #c93b3b);
}

/* 深色主题 */
:host([theme="dark"]) {
  --_solid-bg: var(--dp-ink, #f2f2f0);
  --_solid-hover: color-mix(in srgb, var(--dp-ink, #f2f2f0) 88%, var(--dp-surface, #141518));
  --_solid-ink: var(--dp-surface, #141518);
  --_soft-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.09));
  --_soft-hover: rgba(255, 255, 255, 0.15);
  --_soft-ink: var(--dp-ink, #f2f2f0);
  --_outline-border: var(--dp-line, rgba(255, 255, 255, 0.22));
  --_outline-hover: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_outline-ink: var(--dp-ink, #f2f2f0);
  --_focus: var(--dp-accent, #5b8cff);
}
:host([theme="dark"][tone="accent"]) {
  --_solid-bg: var(--dp-accent, #5b8cff);
  --_solid-hover: color-mix(in srgb, var(--dp-accent, #5b8cff) 88%, #ffffff);
  --_solid-ink: #ffffff;
  --_soft-bg: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --_soft-hover: color-mix(in srgb, var(--dp-accent, #5b8cff) 24%, transparent);
  --_soft-ink: var(--dp-accent, #8ab0ff);
  --_outline-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 46%, transparent);
  --_outline-hover: var(--dp-accent-soft, rgba(91, 140, 255, 0.14));
  --_outline-ink: var(--dp-accent, #8ab0ff);
  --_focus: var(--dp-accent, #5b8cff);
}
:host([theme="dark"][tone="danger"]) {
  --_solid-bg: var(--dp-danger, #d94c4c);
  --_solid-hover: color-mix(in srgb, var(--dp-danger, #d94c4c) 88%, #ffffff);
  --_solid-ink: #ffffff;
  --_soft-bg: color-mix(in srgb, var(--dp-danger, #e86060) 16%, transparent);
  --_soft-hover: color-mix(in srgb, var(--dp-danger, #e86060) 24%, transparent);
  --_soft-ink: var(--dp-danger, #f59494);
  --_outline-border: color-mix(in srgb, var(--dp-danger, #e86060) 44%, transparent);
  --_outline-hover: color-mix(in srgb, var(--dp-danger, #e86060) 12%, transparent);
  --_outline-ink: var(--dp-danger, #f59494);
  --_focus: var(--dp-danger, #f06c6c);
}

button {
  box-sizing: border-box;
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  min-width: 0;
  padding: var(--pf-padding, 10px 18px);
  border: 0;
  border-radius: var(--pf-radius, var(--dp-radius, 12px));
  appearance: none;
  background: var(--pf-background, var(--_solid-bg));
  color: var(--pf-color, var(--_solid-ink));
  box-shadow: none;
  font-family: inherit;
  font-weight: 500;
  font-size: 14px;
  line-height: 1.35;
  letter-spacing: -0.01em;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, color 120ms ease, box-shadow 120ms ease;
}

/* 尺寸 */
:host([size="sm"]) button {
  min-height: 36px;
  padding: var(--pf-padding, 7px 14px);
  border-radius: var(--pf-radius, var(--dp-radius, 10px));
  font-size: 13px;
}
:host([size="lg"]) button {
  min-height: 50px;
  padding: var(--pf-padding, 12px 22px);
  border-radius: var(--pf-radius, var(--dp-radius, 14px));
  font-size: 15px;
}

/* 样式变体 */
:host([variant="soft"]) button {
  background: var(--pf-background, var(--_soft-bg));
  color: var(--pf-color, var(--_soft-ink));
}
:host([variant="outline"]) button {
  background: var(--pf-background, transparent);
  color: var(--pf-color, var(--_outline-ink));
  box-shadow: inset 0 0 0 1px var(--pf-border, var(--_outline-border));
}

@media (hover: hover) and (pointer: fine) {
  button:enabled:hover {
    background: var(--pf-hover, var(--_solid-hover));
  }
  :host([variant="soft"]) button:enabled:hover {
    background: var(--pf-hover, var(--_soft-hover));
  }
  :host([variant="outline"]) button:enabled:hover {
    background: var(--pf-hover, var(--_outline-hover));
  }
}

button:focus-visible {
  outline: 2px solid var(--pf-focus, var(--_focus));
  outline-offset: 3px;
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) button:enabled:not(:focus-visible) {
    transition:
      transform var(--_dur) var(--_ease),
      background-color 120ms ease,
      color 120ms ease,
      box-shadow 120ms ease;
  }
  :host(:not([reduced-motion])) button:enabled:not(:focus-visible):active {
    transform: scale(var(--_scale));
  }
}
`;

export class DpPressButton extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = [
    "variant",
    "tone",
    "size",
    "theme",
    "disabled",
    "type",
    "scale",
    "duration",
    "reduced-motion",
    "aria-pressed",
    "aria-label",
  ];

  constructor() {
    super();
    this._internals = typeof this.attachInternals === "function" ? this.attachInternals() : null;
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `<style>${STYLE}</style><button part="button" type="button"><slot></slot></button>`;
    this._btn = root.querySelector("button");

    this._btn.addEventListener("click", () => {
      if (this.disabled) return;
      const form = this._internals?.form;
      if (!form) return;
      const t = this.getAttribute("type");
      if (t === "submit") form.requestSubmit();
      else if (t === "reset") form.reset();
    });

    this.addEventListener(
      "click",
      (e) => {
        if (this.disabled) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );
  }

  get disabled() {
    return this.hasAttribute("disabled");
  }
  set disabled(v) {
    this.toggleAttribute("disabled", Boolean(v));
  }

  connectedCallback() {
    this._sync();
  }

  attributeChangedCallback() {
    this._sync();
  }

  _sync() {
    this._btn.disabled = this.disabled;
    const type = this.getAttribute("type");
    this._btn.type = type === "submit" || type === "reset" ? type : "button";

    const pressed = this.getAttribute("aria-pressed");
    if (pressed === null) this._btn.removeAttribute("aria-pressed");
    else this._btn.setAttribute("aria-pressed", pressed);

    const label = this.getAttribute("aria-label");
    if (label === null) this._btn.removeAttribute("aria-label");
    else this._btn.setAttribute("aria-label", label);

    const scale = this.getAttribute("scale");
    if (scale !== null && scale !== "") this.style.setProperty("--pf-scale", scale);
    else this.style.removeProperty("--pf-scale");

    const dur = this.getAttribute("duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--pf-duration", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--pf-duration");
    }
  }
}

if (!customElements.get("dp-press-button")) {
  customElements.define("dp-press-button", DpPressButton);
}
