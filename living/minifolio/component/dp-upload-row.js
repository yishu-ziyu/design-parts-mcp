// dp-upload-row.js: 零依赖原生自定义组件（上传状态与原位重试行）
// 失败、上传中、已上传三种状态共用同一行几何结构，切换时只换图标格、状态字与右侧动作，版面不跳动。
//
// 属性：
//   status:         "failed" | "uploading" | "done"  （默认 failed）
//   filename:       文件名
//   meta:           辅助信息，如文件体积 "3 MB"
//   kind:           "doc" | "image"                  （内置文件图标，也可用 slot="icon" 替换）
//   variant:        "card" | "row"                   （默认 card：独立卡；row：列表行）
//   theme:          "light" | "dark"                 （默认 light）
//   duration:       重试演示时的上传中时长，默认 900ms
//   swap-duration:  状态文字换场时长，默认 160ms     （同步 --up-swap）
//   retry-label:    重试按钮文案，默认 "重试"
//   manual:         设为布尔属性后，点重试只发 dp-retry 事件，由外部控制状态流转
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：retry()、replay()、reset(status)
// 事件：
//   dp-retry          cancelable，detail: { filename, meta }
//   dp-status-change  detail: { status, previous, filename }

const STYLE = `
:host {
  display: block;
  width: 100%;
  --_swap: var(--up-swap, 160ms);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);

  /* 浅色默认 */
  --_surface: var(--dp-surface, #ffffff);
  --_surface-hover: rgba(23, 24, 26, 0.035);
  --_surface-fail-row: color-mix(in srgb, var(--dp-danger, #d6336c) 4%, transparent);
  --_shadow-card:
    0 0 0 1px var(--dp-line, rgba(23, 24, 26, 0.07)),
    0 2px 6px -2px rgba(23, 24, 26, 0.06);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #7e7e7a);
  --_tile-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --_fail: var(--dp-danger, #d6336c);
  --_fail-bg: color-mix(in srgb, var(--dp-danger, #d6336c) 10%, transparent);
  --_fail-hover: color-mix(in srgb, var(--dp-danger, #d6336c) 9%, transparent);
  --_ok: var(--dp-success, #2f6b4f);
  --_spin-track: var(--dp-line, rgba(23, 24, 26, 0.13));
  --_spin-head: var(--dp-accent, #2558e8);
  --_focus: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #232429);
  --_surface-hover: rgba(255, 255, 255, 0.055);
  --_surface-fail-row: color-mix(in srgb, var(--dp-danger, #f46b98) 7.5%, transparent);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 2px 8px -2px rgba(0, 0, 0, 0.44);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_tile-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --_fail: var(--dp-danger, #f46b98);
  --_fail-bg: color-mix(in srgb, var(--dp-danger, #f46b98) 16%, transparent);
  --_fail-hover: color-mix(in srgb, var(--dp-danger, #f46b98) 14%, transparent);
  --_ok: var(--dp-success, #58b989);
  --_spin-track: var(--dp-line, rgba(255, 255, 255, 0.16));
  --_spin-head: var(--dp-accent, #5b8cff);
  --_focus: var(--dp-accent, #5b8cff);
}

* { box-sizing: border-box; }

.file {
  height: 56px;
  padding: 0 8px 0 10px;
  border-radius: var(--up-radius, var(--dp-radius, 16px));
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: var(--_shadow-card);
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  column-gap: 12px;
  align-items: center;
  font-family: var(--dp-font, inherit);
  transition: background-color 180ms var(--_ease-out), box-shadow 180ms var(--_ease-out);
}

:host([variant="row"]) .file {
  height: 52px;
  padding: 0 6px 0 8px;
  border-radius: var(--up-radius, 12px);
  background: transparent;
  box-shadow: none;
}

:host([variant="row"]) .file[data-state="failed"] {
  background: var(--_surface-fail-row);
}

@media (hover: hover) and (pointer: fine) {
  :host([variant="row"]) .file:hover {
    background: var(--_surface-hover);
  }
  :host([variant="row"]) .file[data-state="failed"]:hover {
    background: var(--_fail-hover);
  }
}

.tile {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  position: relative;
  flex: none;
  background: var(--_tile-bg);
  color: var(--_ink-2);
  transition:
    background-color 240ms var(--_ease-out),
    color 240ms var(--_ease-out);
}

.tile > * {
  grid-area: 1 / 1;
  transition:
    opacity 160ms var(--_ease-out),
    transform 240ms var(--_ease-spring);
}

.tile svg {
  width: 18px;
  height: 18px;
  display: block;
}

.doc {
  display: grid;
  place-items: center;
  opacity: 1;
  transform: scale(1);
}

.warn,
.spin {
  opacity: 0;
  transform: scale(0.95);
}

.spin {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid var(--_spin-track);
  border-top-color: var(--_spin-head);
  animation: dp-up-spin 700ms linear infinite;
}

@keyframes dp-up-spin {
  to { transform: rotate(1turn); }
}

.file[data-state="failed"] .tile {
  background: var(--_fail-bg);
  color: var(--_fail);
}
.file[data-state="failed"] .doc,
.file[data-state="uploading"] .doc {
  opacity: 0;
  transform: scale(0.95);
}
.file[data-state="failed"] .warn {
  opacity: 1;
  transform: scale(1);
}
.file[data-state="uploading"] .spin {
  opacity: 1;
  transform: scale(1);
}

.meta {
  min-width: 0;
  display: grid;
  gap: 1px;
}

.name {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
  letter-spacing: -0.01em;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status {
  font-size: 12px;
  line-height: 1.35;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition:
    opacity var(--_swap) var(--_ease-out),
    color var(--_swap) var(--_ease-out);
}

.status.is-swap {
  opacity: 0;
}

.file[data-state="failed"] .status {
  color: var(--_fail);
  font-weight: 550;
}

.side {
  display: grid;
  justify-items: end;
  align-items: center;
  min-width: 56px;
}

.side > * {
  grid-area: 1 / 1;
}

.retry {
  height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--_fail);
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
  opacity: 1;
  transform: scale(1);
  transition:
    background-color 120ms var(--_ease-out),
    opacity 160ms var(--_ease-out),
    transform 120ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .retry:enabled:hover {
    background: var(--_fail-hover);
  }
}

.retry:focus-visible {
  outline: 2px solid var(--_fail);
  outline-offset: 2px;
}

.file:not([data-state="failed"]) .retry {
  opacity: 0;
  transform: scale(0.95);
  pointer-events: none;
}

.ok {
  width: 20px;
  height: 20px;
  margin-right: 8px;
  color: var(--_ok);
  opacity: 0;
  transform: scale(0.95);
  pointer-events: none;
  transition:
    opacity 160ms var(--_ease-out),
    transform 240ms var(--_ease-spring);
}

.file[data-state="done"] .ok {
  opacity: 1;
  transform: scale(1);
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .retry:enabled:active {
    transform: scale(0.97);
  }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::after {
  transition-duration: 0ms !important;
}
:host([reduced-motion]) .spin {
  animation: none !important;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::after {
    transition-duration: 0ms !important;
  }
  .spin {
    animation: none !important;
  }
}
`;

const ICON_DOC = `<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 3A1.5 1.5 0 0 1 6 1.5h4.5l3 3V15A1.5 1.5 0 0 1 12 16.5H6A1.5 1.5 0 0 1 4.5 15Z" fill="currentColor" opacity=".18"/><path d="M4.5 3A1.5 1.5 0 0 1 6 1.5h4.5l3 3V15A1.5 1.5 0 0 1 12 16.5H6A1.5 1.5 0 0 1 4.5 15ZM10.5 1.5v3h3M7 9.5h4M7 12.5h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_IMAGE = `<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.25" y="3" width="13.5" height="12" rx="2" fill="currentColor" opacity=".18"/><rect x="2.25" y="3" width="13.5" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m2.75 13 3.75-3.75 3 3 2-2 3.75 3.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="11.75" cy="6.75" r="1.25" fill="currentColor"/></svg>`;

const VALID_STATES = new Set(["failed", "uploading", "done"]);

export class DpUploadRow extends HTMLElement {
  static observedAttributes = [
    "status",
    "filename",
    "meta",
    "kind",
    "variant",
    "theme",
    "duration",
    "swap-duration",
    "retry-label",
    "manual",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._timers = [];
    this._state = "failed";
    this._connected = false;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="file" part="row" data-state="failed">
        <div class="tile" part="tile" aria-hidden="true">
          <span class="doc"><slot name="icon">${ICON_DOC}</slot></span>
          <svg class="warn" viewBox="0 0 18 18"><path d="M9 2.75 1.75 15.25h14.5Z" fill="currentColor" opacity=".18"/><path d="M9 2.75 1.75 15.25h14.5ZM9 7.5v3.25M9 13v.01" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span class="spin"></span>
        </div>
        <div class="meta" part="meta">
          <div class="name" part="filename"></div>
          <div class="status" part="status" aria-live="polite"></div>
        </div>
        <div class="side" part="actions">
          <button class="retry" part="retry-button" type="button">重试</button>
          <svg class="ok" part="done-icon" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="7.25" fill="currentColor" opacity=".15"/>
            <path d="m6.75 10.25 2.25 2.25 4.25-4.75" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
    `;

    this._row = root.querySelector(".file");
    this._iconSlot = root.querySelector('slot[name="icon"]');
    this._nameEl = root.querySelector(".name");
    this._statusEl = root.querySelector(".status");
    this._retryBtn = root.querySelector(".retry");

    this._retryBtn.addEventListener("click", () => this.retry());
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get status() {
    return this._state;
  }
  set status(next) {
    const clean = VALID_STATES.has(next) ? next : "failed";
    this.setAttribute("status", clean);
  }

  get filename() {
    return this.getAttribute("filename") ?? "";
  }
  set filename(v) {
    this.setAttribute("filename", v ?? "");
  }

  get meta() {
    return this.getAttribute("meta") ?? "";
  }
  set meta(v) {
    this.setAttribute("meta", v ?? "");
  }

  get duration() {
    const raw = parseFloat(this.getAttribute("duration"));
    return Number.isFinite(raw) && raw >= 0 ? raw : 900;
  }
  set duration(v) {
    this.setAttribute("duration", String(v));
  }

  connectedCallback() {
    this._connected = true;
    const init = this.getAttribute("status");
    this._state = VALID_STATES.has(init) ? init : "failed";
    this._syncMeta();
    this._applyState(this._state, false, false);
  }

  disconnectedCallback() {
    this._clearTimers();
    this._connected = false;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "status") {
      const next = VALID_STATES.has(newVal) ? newVal : "failed";
      if (next !== this._state) {
        this._applyState(next, this._connected, true);
      }
      return;
    }
    this._syncMeta();
  }

  _clearTimers() {
    while (this._timers.length) clearTimeout(this._timers.pop());
  }

  _later(fn, ms) {
    const id = setTimeout(() => {
      const idx = this._timers.indexOf(id);
      if (idx >= 0) this._timers.splice(idx, 1);
      fn();
    }, ms);
    this._timers.push(id);
  }

  _readSwapMs() {
    if (this._isReduced) return 0;
    const raw = getComputedStyle(this).getPropertyValue("--up-swap").trim();
    const n = parseFloat(raw);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return raw.endsWith("s") && !raw.endsWith("ms") ? n * 1000 : n;
  }

  _labelFor(state) {
    const meta = this.meta.trim();
    const text =
      state === "failed"
        ? "上传失败"
        : state === "uploading"
          ? "上传中…"
          : "已上传";
    return meta ? `${meta} · ${text}` : text;
  }

  _syncMeta() {
    const name = this.filename || "未命名文件";
    this._nameEl.textContent = name;

    const retryText = this.getAttribute("retry-label") || "重试";
    this._retryBtn.textContent = retryText;
    this._retryBtn.setAttribute("aria-label", `${retryText}上传 ${name}`);

    const kind = this.getAttribute("kind");
    this._iconSlot.innerHTML = kind === "image" ? ICON_IMAGE : ICON_DOC;

    const swap = this.getAttribute("swap-duration");
    if (swap !== null && swap !== "") {
      this.style.setProperty("--up-swap", /^\d+(\.\d+)?$/.test(swap) ? `${swap}ms` : swap);
    } else {
      this.style.removeProperty("--up-swap");
    }

    if (this._connected && !this._statusEl.classList.contains("is-swap")) {
      this._statusEl.textContent = this._labelFor(this._state);
    }
  }

  _applyState(next, animate, emit) {
    const previous = this._state;
    this._state = next;
    this._row.dataset.state = next;
    const isFailed = next === "failed";
    this._retryBtn.disabled = !isFailed;
    this._retryBtn.tabIndex = isFailed ? 0 : -1;

    const text = this._labelFor(next);
    const swapMs = animate ? this._readSwapMs() : 0;

    if (swapMs > 0) {
      this._statusEl.classList.add("is-swap");
      this._later(() => {
        this._statusEl.textContent = text;
        this._statusEl.classList.remove("is-swap");
      }, swapMs);
    } else {
      this._statusEl.classList.remove("is-swap");
      this._statusEl.textContent = text;
    }

    if (emit && previous !== next) {
      this.dispatchEvent(
        new CustomEvent("dp-status-change", {
          bubbles: true,
          composed: true,
          detail: { status: next, previous, filename: this.filename },
        })
      );
    }
  }

  retry() {
    if (this._state !== "failed") return;
    const ev = new CustomEvent("dp-retry", {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { filename: this.filename, meta: this.meta },
    });
    this.dispatchEvent(ev);
    if (ev.defaultPrevented || this.hasAttribute("manual")) return;

    this._clearTimers();
    this.setAttribute("status", "uploading");
    this._later(() => {
      if (this._state === "uploading") {
        this.setAttribute("status", "done");
      }
    }, this.duration);
  }

  reset(state = "failed") {
    this._clearTimers();
    const clean = VALID_STATES.has(state) ? state : "failed";
    this._state = clean;
    if (this.getAttribute("status") !== clean) {
      this.setAttribute("status", clean);
    }
    this._applyState(clean, false, false);
  }

  replay() {
    this.reset("failed");
    this._later(() => this.retry(), 600);
  }
}

if (!customElements.get("dp-upload-row")) {
  customElements.define("dp-upload-row", DpUploadRow);
}
