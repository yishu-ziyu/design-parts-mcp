// dp-action-input.js — 零依赖原生自定义组件（输入框三态）
// 空态按钮静音禁用，有内容时主按钮点亮，提交进入加载态并在按钮下沿走一条精确进度线；
// 保留原生 <input> 与 <form> 的键盘提交、只读锁定与焦点管理。
//
// 属性：
//   variant:      "card" | "pill"              （默认 card：卡片框；pill：胶囊输入框）
//   size:         "md" | "lg"                  （默认 md：52px 高；lg：58px 高）
//   theme:        "light" | "dark"             （默认 light）
//   value:        输入框当前文本
//   placeholder:  占位文案
//   submit-label: 主按钮文字（默认 "读取"）
//   loading:      是否处于加载态（布尔属性）
//   loading-text: 加载态时输入框内显示的只读提示文本（可选）
//   duration:     进度线时长，默认 1200ms      （同步 --go-dur）
//   line-width:   进度线宽度，默认 80px        （同步 --go-line）
//   aria-label:   输入框无障碍标签
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：setLoading(bool, text?), focus(), clear()
// 事件：
//   dp-input   detail: { value: string, ready: boolean }
//   dp-submit  detail: { value: string }

const STYLE = `
:host {
  display: block;
  width: 100%;
  --_dur: var(--go-dur, 1200ms);
  --_line: var(--go-line, 80px);
  --_ease: cubic-bezier(0.2, 0.7, 0.2, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_height: 52px;
  --_btn-h: 40px;
  --_btn-min-w: 84px;
  --_radius: var(--dp-radius, 14px);
  --_btn-radius: max(6px, calc(var(--dp-radius, 14px) - 4px));
  --_pad-l: 14px;
  --_pad-r: 6px;
  --_font-size: 14px;
  --_btn-size: 13px;
  --_line-right: 6px;

  /* 浅色主题 */
  --_field-bg: var(--dp-surface-subtle, #fafaf9);
  --_field-focus-bg: var(--dp-surface, #ffffff);
  --_field-border: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_field-focus-border: rgba(23, 24, 26, 0.22);
  --_field-focus-ring: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #4c4d52);
  --_muted: var(--dp-muted, #8a8a86);
  --_placeholder: var(--dp-muted, #a4a4a0);

  --_btn-idle-bg: color-mix(in srgb, var(--dp-ink, #17181a) 22%, var(--dp-surface, #ffffff));
  --_btn-idle-ink: color-mix(in srgb, var(--dp-surface, #ffffff) 88%, transparent);
  --_btn-ready-bg: var(--dp-ink, #17181a);
  --_btn-ready-hover: color-mix(in srgb, var(--dp-ink, #17181a) 84%, var(--dp-surface, #ffffff));
  --_btn-ready-ink: var(--dp-surface, #ffffff);
  --_btn-busy-bg: var(--dp-ink-2, #585752);
  --_btn-busy-ink: color-mix(in srgb, var(--dp-surface, #ffffff) 78%, transparent);
  --_accent: var(--go-accent, var(--dp-accent, #2558e8));
  --_focus: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_field-bg: var(--dp-surface-subtle, #17181c);
  --_field-focus-bg: var(--dp-surface, #1f2127);
  --_field-border: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_field-focus-border: rgba(255, 255, 255, 0.26);
  --_field-focus-ring: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #b8b8b2);
  --_muted: var(--dp-muted, #8b8b85);
  --_placeholder: var(--dp-muted, #6b6b67);

  --_btn-idle-bg: #32343a;
  --_btn-idle-ink: rgba(242, 242, 240, 0.42);
  --_btn-ready-bg: var(--dp-ink, #f2f2f0);
  --_btn-ready-hover: #deded8;
  --_btn-ready-ink: var(--dp-surface, #141518);
  --_btn-busy-bg: #45464c;
  --_btn-busy-ink: rgba(242, 242, 240, 0.74);
  --_accent: var(--go-accent, var(--dp-accent, #5b8cff));
  --_focus: var(--dp-accent, #5b8cff);
}

:host([size="lg"]) {
  --_height: 58px;
  --_btn-h: 44px;
  --_btn-min-w: 92px;
  --_radius: 16px;
  --_btn-radius: 11px;
  --_pad-l: 16px;
  --_pad-r: 7px;
  --_font-size: 15px;
  --_btn-size: 14px;
  --_line-right: 7px;
}

:host([variant="pill"]) {
  --_radius: 999px;
  --_btn-radius: 999px;
  --_pad-l: 18px;
  --_pad-r: 6px;
  --_line-right: 20px;
}

:host([variant="pill"][size="lg"]) {
  --_pad-l: 20px;
  --_pad-r: 7px;
  --_line-right: 24px;
}

* {
  box-sizing: border-box;
}

form {
  position: relative;
  display: flex;
  align-items: center;
  height: var(--_height);
  padding: 0 var(--_pad-r) 0 var(--_pad-l);
  border-radius: var(--_radius);
  background: var(--_field-bg);
  box-shadow: inset 0 0 0 1px var(--_field-border);
  transition:
    background-color 200ms var(--_ease-out),
    box-shadow 200ms var(--_ease-out),
    border-radius 200ms var(--_ease-out);
}

form:focus-within {
  background: var(--_field-focus-bg);
  box-shadow:
    inset 0 0 0 1px var(--_field-focus-border),
    0 0 0 4px var(--_field-focus-ring);
}

.icon {
  flex: none;
  display: inline-grid;
  place-items: center;
  color: var(--_muted);
  transition: color 180ms var(--_ease-out);
}

form:focus-within .icon {
  color: var(--_ink-2);
}

input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  padding: 0 8px 0 10px;
  font-family: var(--dp-font, inherit);
  font-weight: 400;
  font-size: var(--_font-size);
  line-height: 1.4;
  color: var(--_ink);
  caret-color: var(--_ink);
  text-overflow: ellipsis;
}

input::placeholder {
  color: var(--_placeholder);
}

form.busy input {
  color: var(--_ink-2);
  caret-color: transparent;
}

button {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: var(--_btn-min-w);
  height: var(--_btn-h);
  padding: 0 14px;
  border: 0;
  border-radius: var(--_btn-radius);
  appearance: none;
  background: var(--_btn-idle-bg);
  color: var(--_btn-idle-ink);
  font-family: var(--dp-font, inherit);
  font-weight: 500;
  font-size: var(--_btn-size);
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: default;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 150ms var(--_ease-out),
    color 150ms var(--_ease-out),
    transform 120ms var(--_ease-out),
    border-radius 200ms var(--_ease-out);
}

form.ready button {
  background: var(--_btn-ready-bg);
  color: var(--_btn-ready-ink);
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  form.ready button:hover {
    background: var(--_btn-ready-hover);
  }
}

form.ready button:active,
form.ready button.is-pressed {
  transform: scale(0.97);
}

form.busy button {
  background: var(--_btn-busy-bg);
  color: var(--_btn-busy-ink);
  cursor: wait;
}

button:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

.arrow {
  flex: none;
  transition: transform 150ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  form.ready button:hover .arrow {
    transform: translateX(1.5px);
  }
}

/* 按钮下沿进度线：从左向右平滑长出 */
.progress {
  position: absolute;
  right: var(--_line-right);
  bottom: -1px;
  width: min(var(--_line), calc(100% - var(--_line-right) * 2));
  height: 2px;
  border-radius: 2px;
  background: var(--_accent);
  transform-origin: left center;
  transform: scaleX(0);
  opacity: 0;
  pointer-events: none;
}

form.busy .progress {
  opacity: 1;
  animation: dp-go-load var(--_dur) var(--_ease) both;
}

@keyframes dp-go-load {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

:host([reduced-motion]) form,
:host([reduced-motion]) .icon,
:host([reduced-motion]) button,
:host([reduced-motion]) .arrow {
  transition: none !important;
}
:host([reduced-motion]) form.busy .progress {
  animation: none !important;
  transform: scaleX(1);
}

@media (prefers-reduced-motion: reduce) {
  form,
  .icon,
  button,
  .arrow {
    transition: none !important;
  }
  form.busy .progress {
    animation: none !important;
    transform: scaleX(1);
  }
}
`;

export class DpActionInput extends HTMLElement {
  static observedAttributes = [
    "variant",
    "size",
    "theme",
    "value",
    "placeholder",
    "submit-label",
    "loading",
    "loading-text",
    "duration",
    "line-width",
    "aria-label",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._rawValue = "";
    this._loadingDisplay = "";
    this._pressTimer = 0;

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <form part="form" autocomplete="off">
        <span class="icon" part="icon" aria-hidden="true">
          <slot name="icon">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6.6 9.4a3 3 0 0 0 4.2 0l2.4-2.4a3 3 0 0 0-4.2-4.2l-.7.7M9.4 6.6a3 3 0 0 0-4.2 0L2.8 9a3 3 0 0 0 4.2 4.2l.7-.7"/>
            </svg>
          </slot>
        </span>
        <input part="input" type="text" spellcheck="false" />
        <button part="submit" type="submit" aria-disabled="true">
          <span class="label" part="label">读取</span>
          <svg class="arrow" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 6h8M6.5 2.5 10 6 6.5 9.5"/>
          </svg>
        </button>
        <span class="progress" part="progress" aria-hidden="true"></span>
      </form>
    `;

    this._form = root.querySelector("form");
    this._input = root.querySelector("input");
    this._btn = root.querySelector("button");
    this._label = root.querySelector(".label");
    this._progress = root.querySelector(".progress");

    this._input.addEventListener("input", () => {
      if (this.loading) return;
      this._rawValue = this._input.value;
      this._syncState();
      this.dispatchEvent(
        new CustomEvent("dp-input", {
          bubbles: true,
          composed: true,
          detail: { value: this._rawValue, ready: this._rawValue.trim().length > 0 },
        })
      );
    });

    this._form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (this.loading) return;
      const val = this._rawValue.trim();
      if (!val) {
        this._input.focus();
        return;
      }
      this.dispatchEvent(
        new CustomEvent("dp-submit", {
          bubbles: true,
          composed: true,
          detail: { value: val },
        })
      );
    });
  }

  get value() {
    return this._rawValue;
  }
  set value(v) {
    const next = String(v ?? "");
    this._rawValue = next;
    if (!this.loading) {
      this._input.value = next;
      this._input.scrollLeft = this._input.scrollWidth;
    }
    this._syncState();
  }

  get placeholder() {
    return this.getAttribute("placeholder") ?? "";
  }
  set placeholder(v) {
    if (v === null || v === undefined) this.removeAttribute("placeholder");
    else this.setAttribute("placeholder", String(v));
  }

  get submitLabel() {
    return this.getAttribute("submit-label") || "读取";
  }
  set submitLabel(v) {
    if (v === null || v === undefined || v === "") this.removeAttribute("submit-label");
    else this.setAttribute("submit-label", String(v));
  }

  get loading() {
    return this.hasAttribute("loading");
  }
  set loading(v) {
    this.setLoading(Boolean(v));
  }

  setLoading(on, text) {
    const next = Boolean(on);
    if (typeof text === "string") this._loadingDisplay = text;
    else if (!next) this._loadingDisplay = "";

    const wasLoading = this.hasAttribute("loading");
    this.toggleAttribute("loading", next);

    if (next) {
      const display = this._loadingDisplay || this.getAttribute("loading-text") || this._rawValue;
      this._input.value = display;
      this._input.scrollLeft = 0;
      this._input.readOnly = true;
      // 重新触发加载态时从头跑一遍进度线
      this._form.classList.remove("busy");
      void this._progress.offsetWidth;
      this._form.classList.add("busy");
    } else if (wasLoading || this._input.readOnly) {
      this._input.readOnly = false;
      this._input.value = this._rawValue;
      this._form.classList.remove("busy");
    }
    this._syncState();
  }

  flashPress(ms = 120) {
    if (!this._form.classList.contains("ready")) return;
    this._btn.classList.add("is-pressed");
    clearTimeout(this._pressTimer);
    this._pressTimer = setTimeout(() => this._btn.classList.remove("is-pressed"), ms);
  }

  focus(options) {
    this._input.focus(options);
  }

  clear() {
    this._loadingDisplay = "";
    this._rawValue = "";
    if (this.hasAttribute("loading")) this.removeAttribute("loading");
    this._input.readOnly = false;
    this._input.value = "";
    this._form.classList.remove("busy");
    this._syncState();
  }

  connectedCallback() {
    if (this.hasAttribute("value")) this._rawValue = this.getAttribute("value") ?? "";
    this._syncAll();
  }

  disconnectedCallback() {
    clearTimeout(this._pressTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "value") {
      this._rawValue = newVal ?? "";
      if (!this.loading) this._input.value = this._rawValue;
    }
    if (name === "loading") {
      const next = newVal !== null;
      if (next) {
        const display = this._loadingDisplay || this.getAttribute("loading-text") || this._rawValue;
        this._input.value = display;
        this._input.scrollLeft = 0;
        this._input.readOnly = true;
      } else {
        this._input.readOnly = false;
        this._input.value = this._rawValue;
      }
    }
    this._syncAll();
  }

  _syncState() {
    const busy = this.loading;
    const ready = !busy && this._rawValue.trim().length > 0;
    this._form.classList.toggle("busy", busy);
    this._form.classList.toggle("ready", ready);
    this._form.setAttribute("aria-busy", String(busy));
    this._btn.setAttribute("aria-disabled", String(!ready));
  }

  _syncAll() {
    this._input.placeholder = this.getAttribute("placeholder") ?? "粘贴文章链接";
    this._input.setAttribute("aria-label", this.getAttribute("aria-label") || this._input.placeholder || "输入框");
    this._label.textContent = this.submitLabel;
    if (!this.loading && this._input.value !== this._rawValue) {
      this._input.value = this._rawValue;
    }

    const dur = this.getAttribute("duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--go-dur", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--go-dur");
    }

    const line = this.getAttribute("line-width");
    if (line !== null && line !== "") {
      this.style.setProperty("--go-line", /^\d+(\.\d+)?$/.test(line) ? `${line}px` : line);
    } else {
      this.style.removeProperty("--go-line");
    }

    this._syncState();
  }
}

if (!customElements.get("dp-action-input")) {
  customElements.define("dp-action-input", DpActionInput);
}
