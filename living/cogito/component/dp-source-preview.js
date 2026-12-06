// dp-source-preview.js — 零依赖原生自定义组件（源码与预览同窗切换）
// 将同一份内容的源码（slot="source"）与渲染预览（slot="preview"）叠在同一扇裁切窗口内，
// 默认图层瞬时替换、零版面跳动，仅分段滑块以 200ms ease-out 滑移。
//
// 属性：
//   mode:          "source" | "preview"   （默认 source）
//   chrome:        "window" | "clean"     （默认 window：带窗口顶栏；clean：无窗极简）
//   theme:         "light" | "dark"       （默认 light）
//   source-label:  左段标签，默认 "源码"
//   preview-label: 右段标签，默认 "预览"
//   window-title:  窗口顶栏标题（仅 chrome="window" 显示）
//   duration:      滑块时长，默认 200ms   （同步 --cg-dur）
//   fade:          图层淡入，默认 0ms     （同步 --cg-fade）
//   crop:          裁切比例，默认 64.5%   （同步 --cg-crop）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：slot="source"、slot="preview"、slot="sidebar"（可选，仅 window 变体展示）
// 方法：toggle()、setMode(mode, opts)
// 事件：dp-mode-change（detail: { mode }）

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 404px;
  --_dur: var(--cg-dur, 200ms);
  --_fade: var(--cg-fade, 0ms);
  --_crop: var(--cg-crop, 70%);
  --_ease-knob: cubic-bezier(0, 0, 0.2, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_canvas: var(--dp-surface, #fdfcfb);
  --_win-bg: var(--dp-surface, #ffffff);
  --_side-bg: var(--dp-surface-subtle, #f6f6f5);
  --_strong: var(--dp-ink, #0a0a0a);
  --_soft: var(--dp-ink-2, #5c5c5c);
  --_faint: var(--dp-muted, #858585);
  --_accent: var(--dp-accent, #2558e8);
  --_track: var(--dp-surface-subtle, rgba(0, 0, 0, 0.06));
  --_knob: var(--dp-surface, #ffffff);
  --_knob-shadow: 0 1px 3px rgba(0, 0, 0, 0.10), 0 1px 2px -1px rgba(0, 0, 0, 0.10);
  --_hair: var(--dp-line, rgba(0, 0, 0, 0.08));
  --_rule-strong: var(--dp-line, rgba(0, 0, 0, 0.16));
  --_dot: #e2e1de;
  --_dot-ring: rgba(0, 0, 0, 0.08);
  --_win-shadow:
    0 0 0 0.5px var(--dp-line, rgba(0, 0, 0, 0.14)),
    0 2px 6px rgba(0, 0, 0, 0.05),
    0 18px 40px -16px rgba(0, 0, 0, 0.18);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
}

:host([theme="dark"]) {
  --_canvas: var(--dp-surface, #1c1d21);
  --_win-bg: var(--dp-surface, #23252b);
  --_side-bg: var(--dp-surface-subtle, #1b1c21);
  --_strong: var(--dp-ink, #f2f2f0);
  --_soft: var(--dp-ink-2, #c4c4be);
  --_faint: var(--dp-muted, #8b8b85);
  --_accent: var(--dp-accent, #5b8cff);
  --_track: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_knob: #333640;
  --_knob-shadow:
    inset 0 0.5px 0 rgba(255, 255, 255, 0.14),
    0 1px 3px rgba(0, 0, 0, 0.36),
    0 2px 6px rgba(0, 0, 0, 0.24);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.09));
  --_rule-strong: var(--dp-line, rgba(255, 255, 255, 0.18));
  --_dot: rgba(255, 255, 255, 0.16);
  --_dot-ring: rgba(255, 255, 255, 0.08);
  --_win-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.13)),
    0 2px 8px rgba(0, 0, 0, 0.32),
    0 18px 40px -16px rgba(0, 0, 0, 0.62);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);
}

* { box-sizing: border-box; }

.card {
  width: 100%;
  padding: 20px 16px 0;
  border-radius: var(--cg-radius, var(--dp-radius, 20px));
  background: var(--_canvas);
  box-shadow: var(--cg-shadow, var(--_card-shadow));
  overflow: hidden;
  container-type: inline-size;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  color: var(--_strong);
  -webkit-font-smoothing: antialiased;
}

.seg {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: max-content;
  min-width: 145px;
  margin: 0 auto 16px;
  padding: 3px;
  border-radius: 999px;
  background: var(--_track);
}

.knob {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc(50% - 3px);
  border-radius: 999px;
  background: var(--_knob);
  box-shadow: var(--_knob-shadow);
  pointer-events: none;
  will-change: transform;
  transition: transform var(--_dur) var(--_ease-knob);
}

.card[data-mode="preview"] .knob {
  transform: translateX(100%);
}

.seg button {
  position: relative;
  z-index: 1;
  height: 22px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: none;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 22px;
  white-space: nowrap;
  color: var(--_faint);
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: color 120ms var(--_ease-out), transform 100ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .seg button:not([aria-selected="true"]):hover {
    color: var(--_soft);
  }
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .seg button:active {
    transform: scale(0.97);
  }
}

.seg button[aria-selected="true"] {
  color: var(--_strong);
}

.seg button:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

.crop {
  position: relative;
  height: 0;
  padding-bottom: var(--_crop);
  overflow: hidden;
}

.crop::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 28px;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(to bottom, transparent, var(--_win-bg));
}

.crop::after {
  content: "";
  position: absolute;
  left: -16px;
  right: -16px;
  bottom: 0;
  height: 1px;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    to right,
    transparent,
    var(--_rule-strong) 5%,
    var(--_rule-strong) 95%,
    transparent
  );
}

.win {
  position: absolute;
  inset: 0 0 auto;
  min-height: 100%;
  height: 420px;
  display: flex;
  flex-direction: column;
  border-radius: 12px 12px 0 0;
  background: var(--_win-bg);
  box-shadow: var(--_win-shadow);
}

.titlebar {
  height: 32px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 12px;
  flex: none;
  border-bottom: 0.5px solid var(--_hair);
}

.titlebar i {
  width: 9.5px;
  height: 9.5px;
  border-radius: 50%;
  background: var(--_dot);
  box-shadow: inset 0 0 0 0.5px var(--_dot-ring);
}

.title-text {
  margin-left: auto;
  margin-right: auto;
  padding-right: 48px;
  font-size: 12px;
  font-weight: 450;
  color: var(--_faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

:host([chrome="clean"]) .titlebar {
  display: none;
}

.body {
  flex: 1;
  display: flex;
  min-height: 0;
}

.side {
  width: 104px;
  flex: none;
  padding: 8px 6px;
  background: var(--_side-bg);
  border-right: 0.5px solid var(--_hair);
}

.side[hidden],
:host([chrome="clean"]) .side {
  display: none;
}

@container (max-width: 330px) {
  .side {
    display: none;
  }
  .title-text {
    padding-right: 36px;
  }
}

.editor {
  position: relative;
  flex: 1;
  min-width: 0;
}

.pane {
  position: absolute;
  inset: 0;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity var(--_fade) var(--_ease-out), visibility 0s var(--_fade);
}

.card[data-mode="source"] .pane.source,
.card[data-mode="preview"] .pane.preview {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transition: opacity var(--_fade) var(--_ease-out), visibility 0s;
}

:host([reduced-motion]) .knob,
:host([reduced-motion]) .pane,
:host([reduced-motion]) .seg button {
  transition-duration: 0s !important;
  transition-delay: 0s !important;
}

@media (prefers-reduced-motion: reduce) {
  .knob,
  .pane,
  .seg button {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }
}
`;

export class DpSourcePreview extends HTMLElement {
  static observedAttributes = [
    "mode",
    "chrome",
    "theme",
    "source-label",
    "preview-label",
    "window-title",
    "duration",
    "fade",
    "crop",
    "reduced-motion",
  ];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <article class="card" part="card" data-mode="source">
        <div class="seg" part="segmented" role="tablist" aria-label="视图切换">
          <span class="knob" part="thumb" aria-hidden="true"></span>
          <button type="button" role="tab" part="tab" data-mode="source" aria-selected="true" aria-controls="panel">源码</button>
          <button type="button" role="tab" part="tab" data-mode="preview" aria-selected="false" aria-controls="panel" tabindex="-1">预览</button>
        </div>
        <div class="crop" part="crop">
          <div class="win" part="frame">
            <div class="titlebar" part="titlebar" aria-hidden="true">
              <i></i><i></i><i></i>
              <span class="title-text"></span>
            </div>
            <div class="body">
              <div class="side" part="sidebar" hidden>
                <slot name="sidebar"></slot>
              </div>
              <div class="editor" id="panel" part="viewport" role="tabpanel">
                <div class="pane source" part="source-pane" aria-label="源码视图">
                  <slot name="source"></slot>
                </div>
                <div class="pane preview" part="preview-pane" aria-label="预览视图">
                  <slot name="preview"></slot>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;

    this._card = root.querySelector(".card");
    this._seg = root.querySelector(".seg");
    this._tabs = [...root.querySelectorAll(".seg button")];
    this._titleEl = root.querySelector(".title-text");
    this._sideWrap = root.querySelector(".side");
    this._sideSlot = root.querySelector('slot[name="sidebar"]');

    this._sideSlot.addEventListener("slotchange", () => this._syncSidebar());

    this._tabs.forEach((btn) => {
      btn.addEventListener("click", () => this.setMode(btn.dataset.mode, { emit: true }));
    });

    this._seg.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const next =
        e.key === "Home"
          ? "source"
          : e.key === "End"
            ? "preview"
            : this.mode === "source"
              ? "preview"
              : "source";
      this.setMode(next, { emit: true, focus: true });
    });
  }

  get mode() {
    return this.getAttribute("mode") === "preview" ? "preview" : "source";
  }
  set mode(val) {
    const next = val === "preview" ? "preview" : "source";
    this.setAttribute("mode", next);
  }

  connectedCallback() {
    this._syncSidebar();
    this._sync();
  }

  attributeChangedCallback() {
    this._sync();
  }

  setMode(mode, { emit = true, focus = false } = {}) {
    const next = mode === "preview" ? "preview" : "source";
    const changed = next !== this.mode;
    this.setAttribute("mode", next);
    if (focus) {
      const activeBtn = this._tabs.find((b) => b.dataset.mode === next);
      activeBtn?.focus();
    }
    if (emit && changed) {
      this.dispatchEvent(
        new CustomEvent("dp-mode-change", {
          bubbles: true,
          composed: true,
          detail: { mode: next },
        })
      );
    }
  }

  toggle() {
    this.setMode(this.mode === "source" ? "preview" : "source", { emit: true });
  }

  _syncSidebar() {
    const hasSide = this._sideSlot.assignedNodes({ flatten: true }).some((n) => {
      if (n.nodeType === Node.ELEMENT_NODE) return true;
      return n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0;
    });
    this._sideWrap.hidden = !hasSide;
  }

  _sync() {
    const mode = this.mode;
    this._card.dataset.mode = mode;

    const srcLabel = this.getAttribute("source-label") || "源码";
    const preLabel = this.getAttribute("preview-label") || "预览";
    this._tabs[0].textContent = srcLabel;
    this._tabs[1].textContent = preLabel;
    this._tabs.forEach((b) => {
      const on = b.dataset.mode === mode;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });

    this._titleEl.textContent = this.getAttribute("window-title") ?? "";

    const map = [
      ["duration", "--cg-dur", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["fade", "--cg-fade", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["crop", "--cg-crop", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}%` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }
}

if (!customElements.get("dp-source-preview")) {
  customElements.define("dp-source-preview", DpSourcePreview);
}
