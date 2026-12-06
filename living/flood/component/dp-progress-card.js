// dp-progress-card.js: 零依赖原生自定义组件（卡片即进度）
// 整张卡片的背景灌色与底部细条逐帧同步写入同一个百分比；暂停时灌色退去、细条变深，
// 完成后细条收尾退场并切入完成态，支持外部真实进度驱动 setProgress(0..100) 与内置重播。
//
// 属性：
//   filename:       文件名（默认 "未命名文件"）
//   total-size:     文件总大小数值（如 "2.3"，可选；填写后显示已传/总大小）
//   unit:           大小单位（默认 "MB"）
//   progress:       当前进度 0..100
//   status:         "uploading" | "paused" | "done"
//   tone:           "indigo" | "accent" | "ink"   （默认 indigo）
//   variant:        "flood" | "bar"               （默认 flood：整卡淹没；bar：极简底条）
//   theme:          "light" | "dark"              （默认 light）
//   duration:       内置演示上传总时长（秒，默认 9.5）
//   fade-duration:  灌色退场时长，默认 280ms      （同步 --fl-fade）
//   bar-height:     底部细条高度，默认 5px        （同步 --fl-bar-h）
//   auto-pause:     内置演示是否在 65% 处短暂停顿（布尔属性）
//   autoplay:       挂入页面后自动演示一次（布尔属性）
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：setProgress(p)、pause()、resume()、replay()、reset()
// 事件：dp-pause、dp-resume、dp-complete、dp-reset（cancelable）

const STYLE = `
:host {
  display: block;
  width: 100%;
  --_fade: var(--fl-fade, 280ms);
  --_bar-h: var(--fl-bar-h, 5px);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);

  /* 浅色表面与通用语义 */
  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_bytes: var(--dp-muted, #8b8b92);
  --_paused-status: var(--dp-muted, #8b8b92);
  --_paused-bar: #3a3a40;
  --_track: var(--dp-surface-subtle, rgba(23, 24, 26, 0.07));
  --_icon-bg: var(--dp-surface, #ffffff);
  --_icon-border: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_icon-fold: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_icon-cell: var(--dp-ink-2, #3d3d3a);
  --_btn-bg: rgba(23, 24, 26, 0.06);
  --_btn-hover: rgba(23, 24, 26, 0.11);
  --_btn-ink: var(--dp-ink-2, #3a3a40);
  --_focus: var(--dp-accent, #2558e8);
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);

  /* 配色默认：主题强调色（默认钴蓝，自动继承 --dp-accent） */
  --_status: var(--dp-accent, #2558e8);
  --_flood-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #2558e8) 6%, var(--_surface)) 0%, color-mix(in srgb, var(--dp-accent, #2558e8) 12%, var(--_surface)) 78%, color-mix(in srgb, var(--dp-accent, #2558e8) 18%, var(--_surface)) 100%);
  --_flood-shadow: 8px 0 18px color-mix(in srgb, var(--dp-accent, #2558e8) 14%, transparent);
  --_bar-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #2558e8) 76%, #ffffff), var(--dp-accent, #2558e8));
  --_check-bg: var(--dp-ink, #17181a);
  --_check-ink: var(--dp-surface, #ffffff);
}

/* 浅色 · 靛蓝 */
:host([tone="indigo"]) {
  --_status: #6c5cf6;
  --_flood-bg: linear-gradient(90deg, #eef1ff 0%, #e4e8ff 78%, #dcd6ff 100%);
  --_flood-shadow: 8px 0 18px rgba(108, 92, 246, 0.14);
  --_bar-bg: linear-gradient(90deg, #8b7cf8, #6456f0);
  --_check-bg: var(--dp-ink, #17181a);
  --_check-ink: var(--dp-surface, #ffffff);
}

/* 浅色 · 主题强调 */
:host([tone="accent"]) {
  --_status: var(--dp-accent, #2558e8);
  --_flood-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #2558e8) 6%, var(--_surface)) 0%, color-mix(in srgb, var(--dp-accent, #2558e8) 12%, var(--_surface)) 78%, color-mix(in srgb, var(--dp-accent, #2558e8) 18%, var(--_surface)) 100%);
  --_flood-shadow: 8px 0 18px color-mix(in srgb, var(--dp-accent, #2558e8) 14%, transparent);
  --_bar-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #2558e8) 76%, #ffffff), var(--dp-accent, #2558e8));
  --_check-bg: var(--dp-accent, #2558e8);
  --_check-ink: #ffffff;
}

/* 浅色 · 墨灰 */
:host([tone="ink"]) {
  --_status: var(--dp-ink-2, #38393e);
  --_flood-bg: linear-gradient(90deg, #f5f5f6 0%, #ededef 78%, #e4e5e8 100%);
  --_flood-shadow: 8px 0 16px rgba(23, 24, 26, 0.08);
  --_bar-bg: linear-gradient(90deg, #5d5f67, #242529);
  --_check-bg: var(--dp-ink, #17181a);
  --_check-ink: var(--dp-surface, #ffffff);
}

/* 深色外观 */
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_bytes: var(--dp-muted, #8b8b85);
  --_paused-status: var(--dp-muted, #8b8b85);
  --_paused-bar: #6d6e78;
  --_track: var(--dp-surface-subtle, rgba(255, 255, 255, 0.10));
  --_icon-bg: var(--dp-surface-subtle, #26272d);
  --_icon-border: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_icon-fold: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_icon-cell: var(--dp-ink-2, #c8c8c2);
  --_btn-bg: rgba(255, 255, 255, 0.09);
  --_btn-hover: rgba(255, 255, 255, 0.16);
  --_btn-ink: var(--dp-ink-2, #d4d4ce);
  --_focus: var(--dp-accent, #5b8cff);
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);

  --_status: var(--dp-accent, #5b8cff);
  --_flood-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #5b8cff) 8%, var(--_surface)) 0%, color-mix(in srgb, var(--dp-accent, #5b8cff) 16%, var(--_surface)) 78%, color-mix(in srgb, var(--dp-accent, #5b8cff) 24%, var(--_surface)) 100%);
  --_flood-shadow: 8px 0 22px color-mix(in srgb, var(--dp-accent, #5b8cff) 22%, transparent);
  --_bar-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #5b8cff) 78%, #ffffff), var(--dp-accent, #5b8cff));
  --_check-bg: var(--dp-ink, #f2f2f0);
  --_check-ink: var(--dp-surface, #17181a);
}

/* 深色 · 靛蓝 */
:host([theme="dark"][tone="indigo"]) {
  --_status: #a59bff;
  --_flood-bg: linear-gradient(90deg, rgba(114, 99, 246, 0.10) 0%, rgba(114, 99, 246, 0.18) 78%, rgba(139, 124, 248, 0.26) 100%);
  --_flood-shadow: 8px 0 22px rgba(114, 99, 246, 0.24);
  --_bar-bg: linear-gradient(90deg, #9b8eff, #7a6bf8);
  --_check-bg: var(--dp-ink, #f2f2f0);
  --_check-ink: var(--dp-surface, #17181a);
}

/* 深色 · 主题强调 */
:host([theme="dark"][tone="accent"]) {
  --_status: var(--dp-accent, #5b8cff);
  --_flood-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #5b8cff) 8%, var(--_surface)) 0%, color-mix(in srgb, var(--dp-accent, #5b8cff) 16%, var(--_surface)) 78%, color-mix(in srgb, var(--dp-accent, #5b8cff) 24%, var(--_surface)) 100%);
  --_flood-shadow: 8px 0 22px color-mix(in srgb, var(--dp-accent, #5b8cff) 22%, transparent);
  --_bar-bg: linear-gradient(90deg, color-mix(in srgb, var(--dp-accent, #5b8cff) 78%, #ffffff), var(--dp-accent, #5b8cff));
  --_check-bg: var(--dp-accent, #5b8cff);
  --_check-ink: #141518;
}

/* 深色 · 墨灰 */
:host([theme="dark"][tone="ink"]) {
  --_status: #d0d0ca;
  --_flood-bg: linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.08) 78%, rgba(255, 255, 255, 0.12) 100%);
  --_flood-shadow: 8px 0 18px rgba(0, 0, 0, 0.34);
  --_bar-bg: linear-gradient(90deg, #b8b8b2, #f2f2f0);
  --_check-bg: #f2f2f0;
  --_check-ink: #17181a;
}

* { box-sizing: border-box; }

.card {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  container-type: inline-size;
  background: var(--_surface);
  color: var(--_ink);
  border-radius: var(--fl-radius, var(--dp-radius, 18px));
  box-shadow: var(--fl-shadow, var(--_shadow));
  font-family: var(--dp-font, inherit);
  -webkit-font-smoothing: antialiased;
}

.flood {
  position: absolute;
  inset: 0 auto 0 0;
  width: 0;
  z-index: 0;
  pointer-events: none;
  background: var(--_flood-bg);
  box-shadow: var(--_flood-shadow);
  transition: opacity var(--_fade) var(--_ease-out);
}

.card[data-state="uploading"] .flood {
  min-width: 16px;
}

.card:not([data-state="uploading"]) .flood {
  opacity: 0;
  min-width: 0;
}

:host([variant="bar"]) .flood {
  display: none;
}

.body {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  column-gap: 12px;
  align-items: center;
  padding: 16px 16px 12px;
}

.icon {
  width: 40px;
  height: 48px;
  border-radius: 8px;
  position: relative;
  clip-path: polygon(0 0, 66% 0, 100% 24%, 100% 100%, 0 100%);
  background: var(--_icon-bg);
  box-shadow: inset 0 0 0 1px var(--_icon-border);
  display: grid;
  place-items: center;
}

.icon::after {
  content: "";
  position: absolute;
  right: 0;
  top: 0;
  width: 34%;
  height: 24%;
  background: var(--_icon-fold);
}

.cells {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
  width: 18px;
  margin-top: 6px;
}

.cells i {
  aspect-ratio: 1;
  border-radius: 2px;
  background: var(--_icon-cell);
  opacity: 0.8;
}

.meta {
  min-width: 0;
}

.name {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.015em;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status {
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--_status);
  white-space: nowrap;
  transition: color var(--_fade) var(--_ease-out);
}

.card[data-state="paused"] .status {
  color: var(--_paused-status);
}

.card[data-state="done"] .status,
.card[data-state="finishing"] .status {
  color: var(--_ink-2);
}

.verb {
  transition: opacity 180ms var(--_ease-out);
}
.verb.is-swap {
  opacity: 0;
}

.pct,
.bytes {
  font-variant-numeric: tabular-nums;
}

.bytes {
  color: var(--_bytes);
  font-weight: 400;
}

.dot {
  color: var(--_bytes);
  opacity: 0.55;
}

.bytes[hidden],
.dot[hidden] {
  display: none;
}

.check {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--_check-bg);
  color: var(--_check-ink);
  display: none;
  place-items: center;
  flex: none;
}

.check svg {
  width: 10px;
  height: 10px;
  display: block;
}

.card[data-state="done"] .check,
.card[data-state="finishing"] .check {
  display: grid;
  animation: dp-fl-pop 240ms var(--_ease-spring) both;
}

@keyframes dp-fl-pop {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.card[data-state="done"] .pct,
.card[data-state="finishing"] .pct {
  display: none;
}

@container (max-width: 332px) {
  .dot,
  .bytes {
    display: none;
  }
  .card[data-state="done"] .dot:not([hidden]),
  .card[data-state="done"] .bytes:not([hidden]) {
    display: inline;
  }
}

.ops {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ops button {
  width: 32px;
  height: 32px;
  border: 0;
  padding: 0;
  border-radius: 50%;
  cursor: pointer;
  display: grid;
  place-items: center;
  background: var(--_btn-bg);
  color: var(--_btn-ink);
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 120ms var(--_ease-out),
    color 120ms var(--_ease-out),
    transform 120ms var(--_ease-out);
}

.ops button.ghost {
  background: transparent;
  color: var(--_muted);
}

@media (hover: hover) and (pointer: fine) {
  .ops button:hover {
    background: var(--_btn-hover);
    color: var(--_ink);
  }
  .ops button.ghost:hover {
    background: var(--_btn-bg);
    color: var(--_ink);
  }
}

.ops button:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

.ops svg {
  width: 12px;
  height: 12px;
  display: block;
}

.card[data-state="done"] .pause-btn,
.card[data-state="finishing"] .pause-btn {
  display: none;
}

.track {
  position: relative;
  z-index: 1;
  height: var(--_bar-h);
  margin: 0 16px 16px;
  border-radius: 99px;
  background: var(--_track);
  overflow: hidden;
  display: flex;
  transition:
    opacity 280ms var(--_ease-out),
    height 280ms var(--_ease-out),
    margin-bottom 280ms var(--_ease-out);
}

.bar {
  display: block;
  height: 100%;
  width: 0;
  border-radius: 99px;
  background: var(--_bar-bg);
}

.card[data-state="paused"] .bar {
  background: var(--_paused-bar);
}

.card[data-state="finishing"] .track {
  justify-content: flex-end;
}

.card[data-state="finishing"] .bar {
  width: 18% !important;
  opacity: 0.55;
  transition:
    width 420ms var(--_ease-out),
    opacity 420ms var(--_ease-out);
}

.card[data-state="done"] .track {
  opacity: 0;
  height: 0;
  margin-bottom: 4px;
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .ops button:active {
    transform: scale(0.92);
  }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::after {
  animation: none !important;
  transition-duration: 0ms !important;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::after {
    animation: none !important;
    transition-duration: 0ms !important;
  }
}
`;

const ICO_PAUSE =
  '<rect x="2.25" y="1.75" width="2.5" height="8.5" rx=".75" fill="currentColor"/><rect x="7.25" y="1.75" width="2.5" height="8.5" rx=".75" fill="currentColor"/>';
const ICO_PLAY =
  '<path d="M3.5 1.9v8.2a.6.6 0 0 0 .9.5l6.3-4.1a.6.6 0 0 0 0-1L4.4 1.4a.6.6 0 0 0-.9.5Z" fill="currentColor"/>';

export class DpProgressCard extends HTMLElement {
  static observedAttributes = [
    "filename",
    "total-size",
    "unit",
    "progress",
    "status",
    "tone",
    "variant",
    "theme",
    "duration",
    "fade-duration",
    "bar-height",
    "auto-pause",
    "autoplay",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._p = 0; // 0..1
    this._state = "uploading";
    this._raf = 0;
    this._t0 = 0;
    this._acc = 0;
    this._scripted = false;
    this._simulating = false;
    this._timers = [];
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <article class="card" part="card" data-state="uploading">
        <div class="flood" part="flood" aria-hidden="true"></div>
        <div class="body" part="body">
          <div class="icon" part="icon" aria-hidden="true">
            <slot name="icon"><span class="cells"><i></i><i></i><i></i><i></i></span></slot>
          </div>
          <div class="meta" part="meta">
            <div class="name" part="filename"></div>
            <div class="status" part="status" role="status" aria-live="polite">
              <span class="check" aria-hidden="true">
                <svg viewBox="0 0 10 10"><path d="M1.75 5.25 4 7.4l4.25-4.65" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </span>
              <span class="verb">上传中</span>
              <span class="pct">0%</span>
              <span class="dot" aria-hidden="true">·</span>
              <span class="bytes"></span>
            </div>
          </div>
          <div class="ops" part="controls">
            <button type="button" class="pause-btn" part="pause-button" aria-label="暂停">
              <svg class="pause-ico" viewBox="0 0 12 12" aria-hidden="true">${ICO_PAUSE}</svg>
            </button>
            <button type="button" class="ghost restart-btn" part="reset-button" aria-label="重新上传">
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2.25 6a3.75 3.75 0 1 0 1.1-2.65M2.25 1.75v2.5h2.5"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="track" part="track" role="progressbar" aria-label="上传进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <i class="bar" part="bar"></i>
        </div>
      </article>
    `;

    this._card = root.querySelector(".card");
    this._flood = root.querySelector(".flood");
    this._bar = root.querySelector(".bar");
    this._track = root.querySelector(".track");
    this._nameEl = root.querySelector(".name");
    this._verbEl = root.querySelector(".verb");
    this._pctEl = root.querySelector(".pct");
    this._dotEl = root.querySelector(".dot");
    this._bytesEl = root.querySelector(".bytes");
    this._pauseBtn = root.querySelector(".pause-btn");
    this._pauseIco = root.querySelector(".pause-ico");
    this._restartBtn = root.querySelector(".restart-btn");

    this._pauseBtn.addEventListener("click", () => {
      this._scripted = false;
      if (this._state === "uploading") this.pause();
      else if (this._state === "paused") this.resume();
    });

    this._restartBtn.addEventListener("click", () => {
      const ev = new CustomEvent("dp-reset", {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { filename: this.filename },
      });
      this.dispatchEvent(ev);
      if (ev.defaultPrevented) return;
      if (this._simulating || this.hasAttribute("autoplay")) this.replay();
      else this.reset();
    });

    this._tick = this._tick.bind(this);
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get filename() {
    return this.getAttribute("filename") || "未命名文件";
  }
  set filename(v) {
    this.setAttribute("filename", v ?? "");
  }

  get totalSize() {
    const raw = parseFloat(this.getAttribute("total-size"));
    return Number.isFinite(raw) && raw > 0 ? raw : null;
  }

  get unit() {
    return this.getAttribute("unit") || "MB";
  }

  get duration() {
    const raw = parseFloat(this.getAttribute("duration"));
    return Number.isFinite(raw) && raw >= 1 ? raw : 9.5;
  }
  set duration(v) {
    this.setAttribute("duration", String(v));
  }

  get autoPause() {
    if (!this.hasAttribute("auto-pause")) return false;
    return this.getAttribute("auto-pause") !== "false";
  }
  set autoPause(v) {
    if (v) this.setAttribute("auto-pause", "");
    else this.removeAttribute("auto-pause");
  }

  get progress() {
    return Math.round(this._p * 100);
  }
  set progress(v) {
    this.setProgress(v);
  }

  get status() {
    return this._state;
  }

  connectedCallback() {
    this._syncProps();
    if (this.hasAttribute("autoplay")) {
      this.replay();
    } else {
      const initP = parseFloat(this.getAttribute("progress"));
      this._renderFill(Number.isFinite(initP) ? initP / 100 : 0);
      const initS = this.getAttribute("status");
      if (initS === "paused") {
        this._setState("paused");
        this._verbEl.textContent = "已暂停";
      } else if (initS === "done" || this._p >= 1) {
        this._setState("done");
        this._verbEl.textContent = "已完成";
        this._renderBytes(true);
      }
    }
  }

  disconnectedCallback() {
    this._stopLoop();
    this._clearTimers();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "duration") {
      const keep = this._p;
      if (this._simulating) {
        this._acc = this._progressInverse(keep);
        if (this._state === "uploading") {
          this._stopLoop();
          this._runLoop();
        }
      }
      return;
    }
    if (name === "progress" && newVal !== null && !this._simulating) {
      const num = parseFloat(newVal);
      if (Number.isFinite(num)) this.setProgress(num);
      return;
    }
    if (name === "status" && !this._simulating) {
      if (newVal === "paused" && this._state === "uploading") this.pause();
      else if (newVal === "uploading" && this._state === "paused") this.resume();
      else if (newVal === "done" && this._state !== "done") this._finish();
      return;
    }
    this._syncProps();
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

  _stopLoop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }

  _ph1() {
    return (this.duration * 1000 * 5) / 9.5;
  }

  _ph2() {
    return (this.duration * 1000 * 4.5) / 9.5;
  }

  _progressAt(ms) {
    const p1 = this._ph1();
    const p2 = this._ph2();
    return ms <= p1 ? (0.65 * ms) / p1 : 0.65 + 0.35 * Math.min(1, (ms - p1) / p2);
  }

  _progressInverse(v) {
    const p1 = this._ph1();
    const p2 = this._ph2();
    return v <= 0.65 ? (v / 0.65) * p1 : p1 + ((v - 0.65) / 0.35) * p2;
  }

  _syncProps() {
    this._nameEl.textContent = this.filename;
    this._renderBytes(this._state === "done");

    const fade = this.getAttribute("fade-duration");
    if (fade !== null && fade !== "") {
      this.style.setProperty("--fl-fade", /^\d+(\.\d+)?$/.test(fade) ? `${fade}ms` : fade);
    } else {
      this.style.removeProperty("--fl-fade");
    }

    const barH = this.getAttribute("bar-height");
    if (barH !== null && barH !== "") {
      this.style.setProperty("--fl-bar-h", /^\d+(\.\d+)?$/.test(barH) ? `${barH}px` : barH);
    } else {
      this.style.removeProperty("--fl-bar-h");
    }
  }

  _renderBytes(isDone) {
    const total = this.totalSize;
    if (total === null) {
      this._dotEl.hidden = true;
      this._bytesEl.hidden = true;
      return;
    }
    this._dotEl.hidden = false;
    this._bytesEl.hidden = false;
    const unit = this.unit;
    if (isDone) {
      this._bytesEl.textContent = `${total.toFixed(1)} ${unit}`;
    } else {
      const done = (Math.round(this._p * total * 10) / 10).toFixed(1);
      this._bytesEl.textContent = `${done} / ${total.toFixed(1)} ${unit}`;
    }
  }

  _renderFill(ratio) {
    this._p = Math.max(0, Math.min(1, ratio));
    const width = `${(this._p * 100).toFixed(3)}%`;
    this._flood.style.width = width;
    this._bar.style.width = width;
    const pct = Math.round(this._p * 100);
    this._pctEl.textContent = `${pct}%`;
    this._track.setAttribute("aria-valuenow", String(pct));
    this._renderBytes(this._state === "done");
  }

  _morphVerb(to) {
    if (this._verbEl.textContent === to) return;
    if (this._isReduced) {
      this._verbEl.classList.remove("is-swap");
      this._verbEl.textContent = to;
      return;
    }
    this._verbEl.classList.add("is-swap");
    this._later(() => {
      this._verbEl.textContent = to;
      this._verbEl.classList.remove("is-swap");
    }, 180);
  }

  _setState(next) {
    this._state = next;
    this._card.dataset.state = next;
    const paused = next === "paused";
    this._pauseIco.innerHTML = paused ? ICO_PLAY : ICO_PAUSE;
    this._pauseBtn.setAttribute("aria-label", paused ? "继续" : "暂停");
  }

  _runLoop() {
    this._t0 = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  }

  _tick(now) {
    const elapsed = this._acc + (now - this._t0);
    if (this._scripted && this.autoPause && elapsed >= this._ph1()) {
      this._acc = this._ph1();
      this._renderFill(0.65);
      this._scripted = false;
      this.pause();
      this._later(() => {
        if (this._state === "paused") this.resume();
      }, 1100);
      return;
    }
    this._renderFill(this._progressAt(elapsed));
    if (this._p >= 1) {
      this._raf = 0;
      this._finish();
      return;
    }
    this._raf = requestAnimationFrame(this._tick);
  }

  _finish() {
    this._stopLoop();
    this._renderFill(1);
    this._setState("finishing");
    this._later(() => {
      this._setState("done");
      this._morphVerb("已完成");
      this._renderBytes(true);
      this.dispatchEvent(
        new CustomEvent("dp-complete", {
          bubbles: true,
          composed: true,
          detail: { filename: this.filename, progress: 100 },
        })
      );
    }, this._isReduced ? 0 : 420);
  }

  setProgress(percent) {
    const num = Number(percent);
    if (!Number.isFinite(num)) return;
    this._stopLoop();
    this._simulating = false;
    this._scripted = false;
    const clamped = Math.max(0, Math.min(100, num));
    if (clamped < 100 && (this._state === "done" || this._state === "finishing")) {
      this._clearTimers();
      this._setState("uploading");
      this._verbEl.classList.remove("is-swap");
      this._verbEl.textContent = "上传中";
    }
    this._renderFill(clamped / 100);
    if (clamped >= 100 && this._state !== "done" && this._state !== "finishing") {
      this._finish();
    }
  }

  pause() {
    if (this._state !== "uploading") return;
    this._stopLoop();
    if (this._simulating) this._acc = this._progressInverse(this._p);
    this._setState("paused");
    this._morphVerb("已暂停");
    this.dispatchEvent(
      new CustomEvent("dp-pause", {
        bubbles: true,
        composed: true,
        detail: { progress: this.progress },
      })
    );
  }

  resume() {
    if (this._state !== "paused") return;
    this._setState("uploading");
    this._morphVerb("上传中");
    if (this._simulating) this._runLoop();
    this.dispatchEvent(
      new CustomEvent("dp-resume", {
        bubbles: true,
        composed: true,
        detail: { progress: this.progress },
      })
    );
  }

  reset() {
    this._stopLoop();
    this._clearTimers();
    this._simulating = false;
    this._scripted = false;
    this._acc = 0;
    this._verbEl.classList.remove("is-swap");
    this._verbEl.textContent = "上传中";
    this._setState("uploading");
    this._renderFill(0);
  }

  replay() {
    this._stopLoop();
    this._clearTimers();
    this._simulating = true;
    this._scripted = true;
    this._acc = 0;
    this._verbEl.classList.remove("is-swap");
    this._verbEl.textContent = "上传中";
    this._setState("uploading");
    this._renderFill(0);
    this._runLoop();
  }
}

if (!customElements.get("dp-progress-card")) {
  customElements.define("dp-progress-card", DpProgressCard);
}
