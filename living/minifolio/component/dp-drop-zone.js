// dp-drop-zone.js: 零依赖原生自定义组件（拖放上传区）
// 拖入文件时虚线描边与底色同步加深，箭头轻抬；点击、回车或空格可打开本机文件选择器。
//
// 属性：
//   variant:        "dashed" | "soft"    （默认 dashed）
//   size:           "md" | "compact"     （默认 md）
//   theme:          "light" | "dark"     （默认 light）
//   drag-over:      定格拖入态（布尔属性，便于预览与演示）
//   duration:       变色时长，默认 200ms （同步 --drop-dur）
//   lift:           箭头抬起，默认 3px   （同步 --drop-lift）
//   accept:         透传给原生 file input 的 accept 属性
//   multiple:       是否允许选择多个文件（默认开启，传 "false" 关闭）
//   label:          主文案（未传时用默认插槽）
//   hint:           副说明文案（未传时用 hint 插槽）
//   disabled:       禁用态（布尔属性）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：slot="title"（主文案）、slot="hint"（格式与体积限制说明）
// 方法：reset()、open()、属性 files（读写当前已选文件数组）
// 事件：dp-files（detail: { files, allFiles }）

const STYLE = `
:host {
  display: block;
  width: 100%;
  --_dur: var(--drop-dur, 200ms);
  --_lift: var(--drop-lift, 3px);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);

  /* 浅色默认（自动继承 --dp-* 令牌，强调色默认钴蓝） */
  --_accent: var(--dp-accent, #2558e8);
  --_accent-icon: var(--dp-accent, #2558e8);
  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #767672);
  --_focus: var(--dp-accent, #2558e8);

  --_bg: var(--dp-surface, #ffffff);
  --_bg-hover: color-mix(in srgb, var(--_accent) 4.5%, var(--_surface));
  --_bg-over: color-mix(in srgb, var(--_accent) 9%, var(--_surface));
  --_border: var(--dp-line, rgba(23, 24, 26, 0.16));
  --_border-hover: color-mix(in srgb, var(--_accent) 48%, transparent);
  --_border-over: var(--_accent);

  --_soft-bg: var(--dp-surface-subtle, color-mix(in srgb, var(--_accent) 5.5%, var(--_surface)));
  --_soft-bg-hover: color-mix(in srgb, var(--_accent) 9.5%, var(--_surface));
  --_soft-bg-over: color-mix(in srgb, var(--_accent) 14.5%, var(--_surface));
  --_soft-border: var(--dp-line, color-mix(in srgb, var(--_accent) 16%, transparent));
  --_soft-border-hover: color-mix(in srgb, var(--_accent) 30%, transparent);
  --_soft-border-over: var(--_accent);

  --_icon-bg: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 11%, var(--_surface)));
  --_icon-bg-over: color-mix(in srgb, var(--_accent) 18%, var(--_surface));

  --_chip-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.055));
  --_chip-border: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_chip-ink: var(--dp-ink-2, #2c2d30);
}

:host([theme="dark"]) {
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-icon: var(--dp-accent, #5b8cff);
  --_surface: var(--dp-surface, #1c1d21);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #94948e);
  --_focus: var(--dp-accent, #5b8cff);

  --_bg: var(--dp-surface, #1c1d21);
  --_bg-hover: color-mix(in srgb, var(--_accent) 8%, var(--_surface));
  --_bg-over: color-mix(in srgb, var(--_accent) 15%, var(--_surface));
  --_border: var(--dp-line, rgba(255, 255, 255, 0.18));
  --_border-hover: color-mix(in srgb, var(--_accent) 52%, transparent);
  --_border-over: var(--_accent);

  --_soft-bg: var(--dp-surface-subtle, color-mix(in srgb, var(--_accent) 8%, var(--_surface)));
  --_soft-bg-hover: color-mix(in srgb, var(--_accent) 13%, var(--_surface));
  --_soft-bg-over: color-mix(in srgb, var(--_accent) 20%, var(--_surface));
  --_soft-border: var(--dp-line, rgba(255, 255, 255, 0.14));
  --_soft-border-hover: color-mix(in srgb, var(--_accent) 32%, transparent);
  --_soft-border-over: var(--_accent);

  --_icon-bg: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 16%, transparent));
  --_icon-bg-over: color-mix(in srgb, var(--_accent) 26%, transparent);

  --_chip-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_chip-border: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_chip-ink: var(--dp-ink, #ecece8);
}

* { box-sizing: border-box; }

.zone {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 4px;
  min-height: 156px;
  padding: 18px 16px;
  border-radius: var(--drop-radius, var(--dp-radius, 15px));
  border: 1px dashed var(--_border);
  background: var(--_bg);
  color: var(--_ink);
  text-align: center;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  font-family: var(--dp-font, inherit);
  font-size: 14px;
  line-height: 1.45;
  transition:
    background-color var(--_dur) var(--_ease-out),
    border-color var(--_dur) var(--_ease-out),
    transform 120ms var(--_ease-out);
}

.zone > * {
  pointer-events: none;
}

:host([variant="soft"]) .zone {
  border-style: solid;
  border-color: var(--_soft-border);
  background: var(--_soft-bg);
}

/* 紧凑版式：横向条状，适合表单行内或侧栏 */
:host([size="compact"]) .zone {
  min-height: 68px;
  padding: 12px 14px;
  border-radius: var(--drop-radius, 13px);
  grid-template-columns: 36px minmax(0, 1fr) auto;
  justify-items: start;
  align-items: center;
  column-gap: 12px;
  row-gap: 0;
  text-align: left;
}

@media (hover: hover) and (pointer: fine) {
  .zone:not([aria-disabled="true"]):hover {
    background: var(--_bg-hover);
    border-color: var(--_border-hover);
  }
  :host([variant="soft"]) .zone:not([aria-disabled="true"]):hover {
    background: var(--_soft-bg-hover);
    border-color: var(--_soft-border-hover);
  }
}

.zone:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

.zone[aria-disabled="true"] {
  opacity: 0.48;
  cursor: not-allowed;
}

.zone.is-over {
  background: var(--_bg-over);
  border-color: var(--_border-over);
}
:host([variant="soft"]) .zone.is-over {
  background: var(--_soft-bg-over);
  border-color: var(--_soft-border-over);
}

.icon-wrap {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  margin-bottom: 6px;
  background: var(--_icon-bg);
  color: var(--_accent-icon);
  flex: none;
  transition:
    background-color var(--_dur) var(--_ease-out),
    color var(--_dur) var(--_ease-out),
    transform 320ms var(--_ease-spring);
}
:host([size="compact"]) .icon-wrap {
  width: 36px;
  height: 36px;
  margin-bottom: 0;
}

.icon-wrap svg {
  width: 16px;
  height: 16px;
  display: block;
}

.zone.is-over .icon-wrap {
  background: var(--_icon-bg-over);
  color: var(--_accent);
  transform: translateY(calc(var(--_lift) * -1));
}

.copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
}
:host([size="compact"]) .title {
  font-size: 13.5px;
}

.title em {
  font-style: normal;
  color: var(--_accent);
}

.hint {
  font-size: 12px;
  color: var(--_muted);
}
.hint:empty {
  display: none;
}

.summary {
  margin-top: 8px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--_chip-bg);
  box-shadow: inset 0 0 0 1px var(--_chip-border);
  color: var(--_chip-ink);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  animation: dp-drop-chip 200ms var(--_ease-out) both;
}
:host([size="compact"]) .summary {
  margin-top: 0;
  justify-self: end;
}
.summary[hidden] {
  display: none;
}

.summary-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--_accent);
  flex: none;
}

@keyframes dp-drop-chip {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  overflow: hidden;
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .zone:not([aria-disabled="true"]):active {
    transform: scale(0.99);
  }
}

:host([reduced-motion]) .zone,
:host([reduced-motion]) .icon-wrap {
  transition-property: background-color, border-color, color;
  transition-duration: 0ms;
}
:host([reduced-motion]) .zone.is-over .icon-wrap {
  transform: none;
}
:host([reduced-motion]) .summary {
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .zone,
  .icon-wrap {
    transition-property: background-color, border-color, color;
    transition-duration: 0ms;
  }
  .zone.is-over .icon-wrap {
    transform: none;
  }
  .summary {
    animation: none;
  }
}
`;

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export class DpDropZone extends HTMLElement {
  static observedAttributes = [
    "variant",
    "size",
    "theme",
    "drag-over",
    "duration",
    "lift",
    "accept",
    "multiple",
    "label",
    "hint",
    "disabled",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._depth = 0;
    this._files = [];

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="zone" part="zone" role="button" tabindex="0" aria-describedby="hint">
        <span class="icon-wrap" part="icon" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 12.75V3.5M3.75 7.5 8 3.25l4.25 4.25"/>
          </svg>
        </span>
        <div class="copy" part="copy">
          <span class="title" part="title"><slot name="title">把文件拖到这里，或<em>点击选择</em></slot></span>
          <span class="hint" id="hint" part="hint"><slot name="hint"></slot></span>
        </div>
        <span class="summary" part="summary" hidden aria-live="polite">
          <span class="summary-dot" aria-hidden="true"></span>
          <span class="summary-text"></span>
        </span>
      </div>
      <input class="input" type="file" tabindex="-1" aria-hidden="true" />
    `;

    this._zone = root.querySelector(".zone");
    this._titleSlot = root.querySelector('slot[name="title"]');
    this._hintSlot = root.querySelector('slot[name="hint"]');
    this._summary = root.querySelector(".summary");
    this._summaryText = root.querySelector(".summary-text");
    this._input = root.querySelector(".input");

    this._zone.addEventListener("click", () => {
      if (!this.disabled) this.open();
    });

    this._zone.addEventListener("keydown", (e) => {
      if (this.disabled) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.open();
      }
    });

    this._zone.addEventListener("dragenter", (e) => {
      e.preventDefault();
      if (this.disabled) return;
      this._depth += 1;
      this._syncOver();
    });

    this._zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = this.disabled ? "none" : "copy";
      }
    });

    this._zone.addEventListener("dragleave", () => {
      this._depth = Math.max(0, this._depth - 1);
      this._syncOver();
    });

    this._zone.addEventListener("drop", (e) => {
      e.preventDefault();
      this._depth = 0;
      this._syncOver();
      if (this.disabled) return;
      this._handleFiles(e.dataTransfer?.files);
    });

    this._input.addEventListener("change", () => {
      this._handleFiles(this._input.files);
      this._input.value = "";
    });
  }

  get disabled() {
    return this.hasAttribute("disabled");
  }
  set disabled(v) {
    this.toggleAttribute("disabled", Boolean(v));
  }

  get multiple() {
    return this.getAttribute("multiple") !== "false";
  }
  set multiple(v) {
    if (v) this.setAttribute("multiple", "");
    else this.setAttribute("multiple", "false");
  }

  get files() {
    return [...this._files];
  }
  set files(list) {
    this._files = Array.isArray(list) ? [...list] : [];
    this._renderSummary();
  }

  connectedCallback() {
    this._sync();
  }

  attributeChangedCallback() {
    this._sync();
  }

  open() {
    if (this.disabled) return;
    this._input.click();
  }

  reset() {
    this._depth = 0;
    this._files = [];
    this._input.value = "";
    this._syncOver();
    this._renderSummary();
  }

  _handleFiles(fileList) {
    const incoming = Array.from(fileList ?? []);
    if (!incoming.length) return;
    const picked = this.multiple ? incoming : incoming.slice(0, 1);
    this._files = this.multiple ? [...picked, ...this._files] : picked;
    this._renderSummary();
    this.dispatchEvent(
      new CustomEvent("dp-files", {
        bubbles: true,
        composed: true,
        detail: { files: picked, allFiles: [...this._files] },
      })
    );
  }

  _renderSummary() {
    const count = this._files.length;
    if (!count) {
      this._summary.hidden = true;
      this._summaryText.textContent = "";
      return;
    }
    const compact = this.getAttribute("size") === "compact";
    const totalBytes = this._files.reduce((sum, f) => sum + (Number(f?.size) || 0), 0);
    this._summaryText.textContent = compact
      ? `已选 ${count} 项`
      : `已选 ${count} 个文件 · ${formatSize(totalBytes)}`;
    this._summary.hidden = false;
  }

  _syncOver() {
    const active = !this.disabled && (this._depth > 0 || this.hasAttribute("drag-over"));
    this._zone.classList.toggle("is-over", active);
  }

  _sync() {
    const disabled = this.disabled;
    this._zone.setAttribute("aria-disabled", disabled ? "true" : "false");
    this._zone.tabIndex = disabled ? -1 : 0;

    this._input.multiple = this.multiple;
    const accept = this.getAttribute("accept");
    if (accept !== null && accept !== "") this._input.accept = accept;
    else this._input.removeAttribute("accept");

    const label = this.getAttribute("label");
    if (label !== null && label !== "") {
      this._titleSlot.textContent = label;
    } else if (!this._titleSlot.querySelector("em")) {
      this._titleSlot.innerHTML = "把文件拖到这里，或<em>点击选择</em>";
    }

    const hint = this.getAttribute("hint");
    if (hint !== null) this._hintSlot.textContent = hint;

    const dur = this.getAttribute("duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--drop-dur", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--drop-dur");
    }

    const lift = this.getAttribute("lift");
    if (lift !== null && lift !== "") {
      this.style.setProperty("--drop-lift", /^\d+(\.\d+)?$/.test(lift) ? `${lift}px` : lift);
    } else {
      this.style.removeProperty("--drop-lift");
    }

    this._syncOver();
    this._renderSummary();
  }
}

if (!customElements.get("dp-drop-zone")) {
  customElements.define("dp-drop-zone", DpDropZone);
}
