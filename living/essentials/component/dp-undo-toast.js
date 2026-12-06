// dp-undo-toast.js — 零依赖原生自定义组件（撤销提示条）
// 操作生效后给出一条可反悔的提示：支持单行或双行副文、操作按钮、关闭按钮与倒计时细线；
// 鼠标悬停或键盘聚焦时暂停计时并把多条叠放展开；支持横向或朝边缘甩出关闭；
// 同一条提示可原地更新（如「同步中 → 已同步」）。
//
// 属性：
//   position:       "bottom-center" | "bottom-right" | "top-center" | "center"（默认 bottom-center）
//   variant:        "surface" | "inverse"（默认 inverse：深色条；surface：白色叠卡）
//   theme:          "light" | "dark"（默认 light）
//   peek:           叠放时后层露边高度（px），默认 13
//   gap:            展开后两条间距（px），默认 9
//   radius:         圆角（px），默认 18
//   duration:       默认停留毫秒数，默认 5000；0 表示不自动消失
//   max:            同时可见的条数，默认 3
//   contained:      布尔属性，定位在最近的定位祖先内
//   hotkey:         触发最新一条操作按钮的快捷键，如 "mod+z"
//   reduced-motion: 减弱动效
//
// 方法：
//   show(message | { id?, message, detail?, action?, tone?, duration?, dismissible? }) → id
//   update(id, { message?, detail?, action?, tone?, duration?, dismissible? })
//   dismiss(id?, reason?)
//   setExpanded(on)
// 事件：
//   dp-action   detail: { id }
//   dp-dismiss  detail: { id, reason: "timeout" | "action" | "swipe" | "close" | "api" }

const STYLE = `
:host {
  display: contents;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--ut-dur, 340ms);
  --_ease-spring: cubic-bezier(0.22, 1, 0.36, 1);
  --_ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --_h: 58px;
  --_peek: var(--ut-peek, 13px);
  --_gap: var(--ut-gap, 9px);
  --_r: var(--ut-radius, var(--dp-radius, 18px));
  --_edge: var(--ut-offset, 20px);
  --_dir: 1;

  --_bg: var(--dp-ink, #1c1d21);
  --_bg-back: color-mix(in srgb, var(--dp-ink, #1c1d21) 88%, #ffffff);
  --_ink: var(--dp-surface, #f4f4f2);
  --_muted: rgba(255, 255, 255, 0.62);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.22));
  --_act-bg: rgba(255, 255, 255, 0.14);
  --_act-hover: rgba(255, 255, 255, 0.22);
  --_x-ink: rgba(255, 255, 255, 0.50);
  --_x-hover: rgba(255, 255, 255, 0.90);
  --_accent: var(--dp-accent, #5b8cff);
  --_ok: var(--dp-success, #6dd49e);
  --_bad: var(--dp-danger, #f28b82);
  --_info: var(--dp-accent, #9ca3af);
  --_shadow-front:
    0 0 0 1px rgba(255, 255, 255, 0.08),
    0 10px 26px -10px rgba(0, 0, 0, 0.42);
  --_shadow-back:
    0 0 0 1px rgba(255, 255, 255, 0.10);
}
:host([theme="dark"]) {
  --_bg: #27282e;
  --_bg-back: #1f2025;
  --_shadow-front:
    0 0 0 1px rgba(255, 255, 255, 0.12),
    0 14px 32px -10px rgba(0, 0, 0, 0.62);
  --_shadow-back:
    0 0 0 1px rgba(255, 255, 255, 0.08);
}
:host([variant="surface"]) {
  --_bg: var(--dp-surface, #ffffff);
  --_bg-back: color-mix(in srgb, var(--dp-ink, #17181a) 3%, var(--dp-surface, #ffffff));
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #767672);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.14));
  --_act-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.065));
  --_act-hover: color-mix(in srgb, var(--dp-ink, #17181a) 11%, transparent);
  --_x-ink: var(--dp-muted, #9b9b96);
  --_x-hover: var(--dp-ink, #17181a);
  --_accent: var(--dp-accent, #2558e8);
  --_ok: var(--dp-success, #1f8a52);
  --_bad: var(--dp-danger, #dc453a);
  --_info: var(--dp-accent, #2558e8);
  --_shadow-front:
    0 0 0 1px var(--dp-line, rgba(23, 24, 26, 0.06)),
    0 8px 24px -10px rgba(23, 24, 26, 0.14);
  --_shadow-back:
    0 0 0 1px var(--dp-line, rgba(23, 24, 26, 0.065));
}
:host([variant="surface"][theme="dark"]) {
  --_bg: var(--dp-surface, #242529);
  --_bg-back: color-mix(in srgb, var(--dp-surface, #242529) 85%, #000000);
  --_ink: var(--dp-ink, #f3f3f1);
  --_muted: var(--dp-muted, #93938d);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.18));
  --_act-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.10));
  --_act-hover: rgba(255, 255, 255, 0.16);
  --_x-ink: var(--dp-muted, #7b7b76);
  --_x-hover: var(--dp-ink, #f3f3f1);
  --_accent: var(--dp-accent, #5b8cff);
  --_ok: var(--dp-success, #58c98e);
  --_bad: var(--dp-danger, #f2847b);
  --_info: var(--dp-accent, #5b8cff);
  --_shadow-front:
    0 0 0 1px var(--dp-line, rgba(255, 255, 255, 0.09)),
    0 12px 28px -10px rgba(0, 0, 0, 0.56);
  --_shadow-back:
    0 0 0 1px var(--dp-line, rgba(255, 255, 255, 0.07));
}
:host([position^="top"]) { --_dir: -1; }

* { box-sizing: border-box; }

.region {
  position: fixed;
  z-index: var(--ut-z, 70);
  left: 0;
  right: 0;
  bottom: var(--_edge);
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  justify-items: center;
  align-items: end;
  pointer-events: none;
}
:host([contained]) .region { position: absolute; }
:host([position^="top"]) .region { bottom: auto; top: var(--_edge); align-items: start; }
:host([position="bottom-right"]) .region { justify-items: end; padding-right: var(--_edge); }

/* 居中展示模式：外框按展开后完整高度预留热区，悬停展开时前卡不会滑出指针 */
:host([position="center"]) .region {
  position: relative;
  left: auto;
  right: auto;
  bottom: auto;
  top: auto;
  width: min(320px, calc(100vw - 32px));
  height: calc(3 * var(--_h) + 2 * var(--_gap));
  align-items: center;
  justify-items: stretch;
  pointer-events: auto;
}

.toast {
  --n: 0;
  grid-area: 1 / 1;
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  width: min(320px, calc(100vw - 32px));
  min-height: 46px;
  padding: 10px 10px 10px 14px;
  border-radius: var(--_r);
  background: var(--_bg);
  color: var(--_ink);
  box-shadow: var(--_shadow-front);
  font-size: 13.5px;
  line-height: 1.3;
  letter-spacing: -0.01em;
  pointer-events: auto;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  z-index: calc(10 - var(--n));
  transform-origin: center top;
  translate: var(--sx, 0px) calc(var(--n) * var(--_peek) * -1 * var(--_dir) + var(--sy, 0px));
  scale: calc(1 - var(--n) * 0.05);
  opacity: 1;
  transition:
    translate var(--_dur) var(--_ease-spring),
    scale var(--_dur) var(--_ease-spring),
    background-color 220ms ease,
    box-shadow 220ms ease,
    opacity 200ms ease;
}
.toast[data-has-detail="true"] {
  height: var(--_h);
  padding: 0 10px 0 14px;
}
:host([position="center"]) .toast {
  width: 100%;
  translate: var(--sx, 0px) calc((1 - var(--n)) * var(--_peek) + var(--sy, 0px));
}
.toast:not([data-front="true"]) {
  background: var(--_bg-back);
  box-shadow: var(--_shadow-back);
}
.region.expanded .toast {
  background: var(--_bg);
  box-shadow: var(--_shadow-front);
  translate: var(--sx, 0px) calc(var(--n) * (var(--_h) + var(--_gap)) * -1 * var(--_dir) + var(--sy, 0px));
  scale: 1;
}
:host([position="center"]) .region.expanded .toast {
  translate: var(--sx, 0px) calc((1 - var(--n)) * (var(--_h) + var(--_gap)) + var(--sy, 0px));
  scale: 1;
}
/* 展开后相邻两条间的透明垫片，防划过缝隙时收起 */
.region.expanded .toast::after { content: ""; position: absolute; inset: -10px 0; z-index: -1; }
.toast.hidden { opacity: 0; pointer-events: none; }
.toast.enter { translate: 0 calc(20px * var(--_dir)); scale: 0.96; opacity: 0; }
.toast.exit {
  translate: var(--sx, 48px) calc(var(--sy, 0px));
  scale: 0.96;
  opacity: 0;
  pointer-events: none;
  transition:
    translate 210ms var(--_ease-exit),
    scale 210ms var(--_ease-exit),
    opacity 180ms var(--_ease-exit);
}
.toast.swiping { transition: none; }

.ic {
  flex: none;
  display: none;
  width: 18px;
  height: 18px;
}
.ic svg { display: block; width: 18px; height: 18px; }
.toast[data-tone="success"] .ic { display: block; color: var(--_ok); }
.toast[data-tone="error"] .ic { display: block; color: var(--_bad); }
.toast[data-tone="info"] .ic { display: block; color: var(--_info); }
.toast[data-tone="loading"] .ic { display: block; color: var(--_muted); animation: ut-spin 800ms linear infinite; }
@keyframes ut-spin { to { rotate: 360deg; } }

.copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.msg {
  font-size: 13.5px;
  font-weight: 560;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.detail {
  font-size: 12px;
  font-weight: 400;
  color: var(--_muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.detail:empty { display: none; }

.act {
  appearance: none;
  flex: none;
  height: 28px;
  margin: 0;
  padding: 0 11px;
  border: 0;
  border-radius: 999px;
  background: var(--_act-bg);
  color: var(--_ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, scale 100ms var(--_ease-spring);
}
.act:active { scale: 0.95; }
.act:focus-visible { outline: 2px solid var(--_ink); outline-offset: 1px; }
@media (hover: hover) and (pointer: fine) {
  .act:hover { background: var(--_act-hover); }
}

.close {
  appearance: none;
  flex: none;
  width: 24px;
  height: 24px;
  margin: 0 -2px 0 0;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--_x-ink);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease;
}
.close svg { width: 14px; height: 14px; }
@media (hover: hover) and (pointer: fine) {
  .close:hover { color: var(--_x-hover); background: var(--_act-bg); }
}
.close:focus-visible { outline: 2px solid var(--_ink); outline-offset: 1px; }

/* 剩余时间：一根从满到空的细线，用缩放不用宽度；随圆角内缩防穿出圆角 */
.life {
  position: absolute;
  left: max(14px, var(--_r));
  right: max(14px, var(--_r));
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--_hair);
  transform-origin: 0 50%;
}
.life[hidden] { display: none; }

:host([reduced-motion]) .toast,
:host([reduced-motion]) .act { transition-duration: 0s !important; scale: 1 !important; }
:host([reduced-motion]) .toast.enter,
:host([reduced-motion]) .toast.exit { translate: 0 0; }
@media (prefers-reduced-motion: reduce) {
  .toast, .act { transition-duration: 0s !important; scale: 1 !important; }
  .toast.enter, .toast.exit { translate: 0 0; }
}
`;

const ICONS = {
  success:
    '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.2" fill="none" stroke="currentColor" stroke-width="1.65"/><path d="M6.1 9.2 8.1 11.2 12 7.2" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  error:
    '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.2" fill="none" stroke="currentColor" stroke-width="1.65"/><path d="M6.6 6.6 11.4 11.4M11.4 6.6 6.6 11.4" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>',
  info:
    '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.2" fill="none" stroke="currentColor" stroke-width="1.65"/><path d="M9 8.2v3.6" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/><circle cx="9" cy="5.9" r="0.95" fill="currentColor"/></svg>',
  loading:
    '<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="6.5" fill="none" stroke="currentColor" stroke-width="1.65" opacity=".25"/><path d="M9 2.5A6.5 6.5 0 0 1 15.5 9" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>',
};

const CLOSE_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/></svg>';

const rubber = (over, dim = 28) => (1 - 1 / ((over * 0.55) / dim + 1)) * dim;
let seq = 0;

export class DpUndoToast extends HTMLElement {
  static observedAttributes = [
    "position",
    "variant",
    "theme",
    "peek",
    "gap",
    "radius",
    "duration",
    "max",
    "contained",
    "hotkey",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._toasts = [];
    this._paused = false;
    this._pinnedExpand = false;
    this._drag = null;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLE}</style><ol class="region" part="region" role="region" aria-label="操作提示" aria-live="polite"></ol>`;
    this._region = root.querySelector(".region");

    const setHoverOpen = (on) => {
      if (this._pinnedExpand) return;
      this._region.classList.toggle("expanded", on);
      this._setPaused(on);
    };
    this._region.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "touch") setHoverOpen(true);
    });
    this._region.addEventListener("pointerout", (e) => {
      if (e.pointerType === "touch") return;
      const to = e.relatedTarget;
      if ((!to || !this._region.contains(to)) && !this._drag && !this.shadowRoot.activeElement) {
        setHoverOpen(false);
      }
    });
    this._region.addEventListener("focusin", () => setHoverOpen(true));
    this._region.addEventListener("focusout", () => {
      requestAnimationFrame(() => {
        if (!this.shadowRoot.activeElement && !this._region.matches(":hover")) setHoverOpen(false);
      });
    });
    this._region.addEventListener("click", (e) => {
      const closeBtn = e.target.closest?.(".close");
      if (closeBtn) {
        this.dismiss(closeBtn.closest(".toast").dataset.id, "close");
        return;
      }
      const btn = e.target.closest?.(".act");
      if (!btn) return;
      this._act(btn.closest(".toast").dataset.id);
    });
    this._region.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const el = e.target.closest?.(".toast");
      if (el) this.dismiss(el.dataset.id, "close");
    });
    this._region.addEventListener("pointerdown", (e) => this._onDown(e));
    this._region.addEventListener("pointermove", (e) => this._onMove(e));
    this._region.addEventListener("pointerup", (e) => this._onUp(e, false));
    this._region.addEventListener("pointercancel", (e) => this._onUp(e, true));

    this._onDocKey = (e) => {
      const spec = (this.getAttribute("hotkey") || "off").toLowerCase();
      if (spec === "off") return;
      const parts = spec.split("+");
      const key = parts[parts.length - 1];
      const needMod = parts.includes("mod") || parts.includes("meta") || parts.includes("ctrl");
      if (e.key.toLowerCase() !== key || needMod !== (e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      const t = e.composedPath()[0];
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const latest = this._toasts.find((x) => x.action && !x.leaving);
      if (!latest) return;
      e.preventDefault();
      this._act(latest.id);
    };
    this._onVisibility = () => this._setPaused(document.hidden || this._region.classList.contains("expanded"));
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }
  get _defaultDuration() {
    const v = Number(this.getAttribute("duration"));
    return Number.isFinite(v) && this.hasAttribute("duration") ? Math.max(0, v) : 5000;
  }

  connectedCallback() {
    document.addEventListener("keydown", this._onDocKey);
    document.addEventListener("visibilitychange", this._onVisibility);
    this._syncGeometry();
  }

  disconnectedCallback() {
    document.removeEventListener("keydown", this._onDocKey);
    document.removeEventListener("visibilitychange", this._onVisibility);
    for (const t of this._toasts) clearTimeout(t.timer);
  }

  attributeChangedCallback(name) {
    if (name === "max") this._restack();
    if (name === "peek" || name === "gap" || name === "radius") this._syncGeometry();
  }

  _syncGeometry() {
    const setPx = (attr, prop) => {
      const raw = this.getAttribute(attr);
      if (raw !== null && raw !== "") {
        const n = parseFloat(raw);
        if (Number.isFinite(n)) this._region.style.setProperty(prop, `${n}px`);
      } else {
        this._region.style.removeProperty(prop);
      }
    };
    setPx("peek", "--_peek");
    setPx("gap", "--_gap");
    setPx("radius", "--_r");
  }

  setExpanded(on) {
    this._pinnedExpand = Boolean(on);
    this._region.classList.toggle("expanded", this._pinnedExpand);
    this._setPaused(this._pinnedExpand);
  }

  show(input) {
    const opts = typeof input === "string" ? { message: input } : { ...input };
    const id = String(opts.id ?? `t${++seq}`);
    const existing = this._toasts.find((t) => t.id === id && !t.leaving);
    if (existing) {
      this.update(id, opts);
      return id;
    }
    const el = document.createElement("li");
    el.className = "toast enter";
    el.setAttribute("part", "toast");
    el.setAttribute("role", "status");
    el.dataset.id = id;
    el.innerHTML = `<span class="ic" aria-hidden="true"></span><span class="copy"><span class="msg" part="message"></span><span class="detail" part="detail"></span></span><i class="life" part="life" aria-hidden="true" hidden></i>`;
    const toast = { id, el, timer: 0, remaining: 0, startedAt: 0, lifeAnim: null, leaving: false, action: "", duration: 0 };
    this._toasts.unshift(toast);
    this._region.append(el);
    this._paint(toast, opts);
    this._restack();
    void el.offsetHeight;
    el.classList.remove("enter");
    this._startTimer(toast);
    return id;
  }

  update(id, opts = {}) {
    const toast = this._toasts.find((t) => t.id === String(id) && !t.leaving);
    if (!toast) return;
    this._paint(toast, opts);
    this._startTimer(toast);
  }

  dismiss(id, reason = "api") {
    if (id === undefined || id === null) {
      for (const t of [...this._toasts]) this.dismiss(t.id, reason);
      return;
    }
    const toast = this._toasts.find((t) => t.id === String(id) && !t.leaving);
    if (!toast) return;
    toast.leaving = true;
    clearTimeout(toast.timer);
    toast.lifeAnim?.cancel();
    const hadFocus = toast.el.contains(this.shadowRoot.activeElement);
    toast.el.classList.remove("swiping");
    toast.el.classList.add("exit");
    const remove = () => {
      toast.el.remove();
      this._toasts = this._toasts.filter((t) => t !== toast);
      if (!this._toasts.length && !this._pinnedExpand) {
        this._region.classList.remove("expanded");
        this._paused = false;
      }
    };
    setTimeout(remove, this._isReduced ? 0 : 210);
    this._restack();
    if (hadFocus) this._region.querySelector(".toast:not(.exit) .act")?.focus({ preventScroll: true });
    this.dispatchEvent(new CustomEvent("dp-dismiss", { bubbles: true, composed: true, detail: { id: toast.id, reason } }));
  }

  _act(id) {
    const toast = this._toasts.find((t) => t.id === String(id) && !t.leaving);
    if (!toast) return;
    this.dispatchEvent(new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { id: toast.id } }));
    this.dismiss(toast.id, "action");
  }

  _paint(toast, opts) {
    const { el } = toast;
    if (opts.tone !== undefined || !el.dataset.tone) {
      const tone = opts.tone ?? "neutral";
      el.dataset.tone = tone;
      el.querySelector(".ic").innerHTML = ICONS[tone] ?? "";
    }
    if (opts.message !== undefined) el.querySelector(".msg").textContent = String(opts.message);
    if (opts.detail !== undefined) {
      const det = String(opts.detail || "");
      el.querySelector(".detail").textContent = det;
      el.dataset.hasDetail = det ? "true" : "false";
    }
    if (opts.action !== undefined || !("action" in toast.el.dataset)) {
      toast.action = opts.action ? String(opts.action) : "";
      el.dataset.action = toast.action;
      let btn = el.querySelector(".act");
      if (toast.action) {
        if (!btn) {
          btn = document.createElement("button");
          btn.type = "button";
          btn.className = "act";
          btn.setAttribute("part", "action");
          const beforeEl = el.querySelector(".close") || el.querySelector(".life");
          beforeEl.before(btn);
        }
        btn.textContent = toast.action;
      } else btn?.remove();
    }
    if (opts.dismissible !== undefined) {
      let closeBtn = el.querySelector(".close");
      if (opts.dismissible) {
        if (!closeBtn) {
          closeBtn = document.createElement("button");
          closeBtn.type = "button";
          closeBtn.className = "close";
          closeBtn.setAttribute("aria-label", `关闭提示`);
          closeBtn.innerHTML = CLOSE_SVG;
          el.querySelector(".life").before(closeBtn);
        }
      } else {
        closeBtn?.remove();
      }
    }
    const tone = el.dataset.tone;
    const persistent = tone === "loading" || tone === "error";
    toast.duration = opts.duration !== undefined ? Math.max(0, Number(opts.duration) || 0) : persistent ? 0 : this._defaultDuration;
  }

  _startTimer(toast) {
    clearTimeout(toast.timer);
    toast.lifeAnim?.cancel();
    toast.lifeAnim = null;
    const life = toast.el.querySelector(".life");
    life.hidden = toast.duration <= 0;
    toast.remaining = toast.duration;
    if (toast.duration <= 0) return;
    toast.lifeAnim = life.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
      duration: toast.duration,
      easing: "linear",
      fill: "forwards",
    });
    if (this._paused) toast.lifeAnim.pause();
    else this._arm(toast);
  }

  _arm(toast) {
    toast.startedAt = performance.now();
    toast.timer = setTimeout(() => this.dismiss(toast.id, "timeout"), toast.remaining);
  }

  _setPaused(on) {
    if (on === this._paused) return;
    this._paused = on;
    for (const t of this._toasts) {
      if (t.leaving || t.duration <= 0) continue;
      if (on) {
        clearTimeout(t.timer);
        t.remaining = Math.max(0, t.remaining - (performance.now() - t.startedAt));
        t.lifeAnim?.pause();
      } else {
        t.lifeAnim?.play();
        this._arm(t);
      }
    }
  }

  _restack() {
    const max = Math.max(1, Number(this.getAttribute("max")) || 3);
    let n = 0;
    for (const t of this._toasts) {
      if (t.leaving) continue;
      t.el.style.setProperty("--n", String(n));
      t.el.dataset.front = n === 0 ? "true" : "false";
      t.el.classList.toggle("hidden", n >= max);
      n++;
    }
  }

  _onDown(e) {
    if (e.button !== 0 || e.target.closest?.(".act") || e.target.closest?.(".close")) return;
    const el = e.target.closest?.(".toast");
    if (!el || el.classList.contains("exit")) return;
    this._drag = {
      id: e.pointerId,
      el,
      startX: e.clientX,
      startY: e.clientY,
      baseX: parseFloat(getComputedStyle(el).translate) || 0,
      baseY: 0,
      axis: null,
      x: 0,
      y: 0,
      samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
    };
  }

  _onMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const mx = e.clientX - d.startX;
    const my = e.clientY - d.startY;
    if (!d.axis) {
      if (Math.abs(mx) < 6 && Math.abs(my) < 6) return;
      d.axis = Math.abs(mx) >= Math.abs(my) ? "x" : "y";
      try {
        this._region.setPointerCapture(e.pointerId);
      } catch {}
      d.el.classList.add("swiping");
      this._setPaused(true);
    }
    const dir = this.getAttribute("position")?.startsWith("top") ? -1 : 1;
    if (d.axis === "x") {
      d.x = d.baseX + mx;
      d.y = 0;
    } else {
      const along = (d.baseY + my) * dir;
      d.y = along >= 0 ? along * dir : -rubber(-along) * dir;
      d.x = 0;
    }
    d.el.style.setProperty("--sx", `${d.x}px`);
    d.el.style.setProperty("--sy", `${d.y}px`);
    const dist = Math.abs(d.axis === "x" ? d.x : d.y);
    d.el.style.opacity = String(Math.max(0.2, 1 - dist / 180));
    d.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
  }

  _onUp(e, cancelled) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = null;
    if (!d.axis) return;
    const a = d.samples[0];
    const z = d.samples[d.samples.length - 1];
    const dt = Math.max(1, z.t - a.t);
    const still = dt > 120;
    const vx = still ? 0 : (z.x - a.x) / dt;
    const vy = still ? 0 : (z.y - a.y) / dt;
    const dir = this.getAttribute("position")?.startsWith("top") ? -1 : 1;
    const projected = d.axis === "x" ? Math.abs(d.x + vx * 160) : (d.y + vy * 160) * dir;
    const el = d.el;
    if (!cancelled && projected > 56) {
      if (d.axis === "x") el.style.setProperty("--sx", `${Math.sign(d.x || vx || 1) * 220}px`);
      else el.style.setProperty("--sy", `${dir * 60}px`);
      el.style.opacity = "0";
      this.dismiss(el.dataset.id, "swipe");
    } else {
      el.style.opacity = "";
      el.classList.remove("swiping");
      el.style.setProperty("--sx", "0px");
      el.style.setProperty("--sy", "0px");
    }
    if (!this._pinnedExpand && !this._region.matches(":hover") && !this.shadowRoot.activeElement) {
      this._region.classList.remove("expanded");
      this._setPaused(false);
    }
  }
}

if (!customElements.get("dp-undo-toast")) {
  customElements.define("dp-undo-toast", DpUndoToast);
}
