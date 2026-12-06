// dp-drag-panel.js — 零依赖原生自定义拖动面板组件
// 保留实测物理手感：刚度 490 / 阻尼 42 半隐式欧拉弹簧、松手手速投影选停靠点、
// 越界橡胶阻尼、setPointerCapture 捕获与回弹途中可再次抓住打断。
//
// 属性：
//   variant:          "sheet" | "card"           （默认 sheet：贴底抽屉；card：悬浮圆角卡片）
//   theme:            "light" | "dark"           （默认 light）
//   detent:           "collapsed" | "expanded"   （默认 collapsed）
//   collapsed-height: 收起可见高度，默认 104     （单位 px，最小 44）
//   radius:           面板圆角，默认 24px        （同步 --dp-radius）
//   panel-height:     面板展开高度，默认 330px   （同步 --dp-height）
//   handle-label:     把手无障碍标签
//   reduced-motion:   减弱动效（布尔属性）
//
// 插槽：
//   默认插槽: 背景视图内容
//   title:    抽屉标题栏（收起态始终可见）
//   sheet:    抽屉正文内容（收起态自动 inert，避免键盘聚焦到视口外）
//
// 方法：snapTo(detent, animate)、open()、close()、toggle()、replay()、getState()
// 事件：dp-detent-change（detail: { detent, state, expanded, position, travel }）

const STIFFNESS = 490;
const DAMPING = 42;
const SHEET_SKIRT = 64;
const CARD_GAP = 10;

const STYLE = `
:host {
  display: block;
  width: 100%;
  height: 440px;
  min-height: 180px;
  --_height: var(--dp-height, 330px);
  --_radius: var(--dp-radius, 24px);
  --_outer-radius: var(--dp-outer-radius, 28px);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  /* 浅色主题 */
  --_backdrop: var(--dp-backdrop, #e9e8e4);
  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6b6a66);
  --_handle: color-mix(in srgb, var(--dp-ink, #17181a) 22%, transparent);
  --_handle-hover: color-mix(in srgb, var(--dp-ink, #17181a) 38%, transparent);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.09));
  --_accent: var(--dp-accent, #2558e8);
  --_focus: var(--dp-accent, #2558e8);
  --_outer-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
  --_sheet-shadow:
    0 -0.5px 0 var(--dp-line, rgba(23, 24, 26, 0.09)),
    0 -8px 28px -8px rgba(23, 24, 26, 0.12);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.11)),
    0 2px 6px rgba(23, 24, 26, 0.06),
    0 16px 36px -12px rgba(23, 24, 26, 0.18);
}

:host([theme="dark"]) {
  --_backdrop: var(--dp-backdrop, #141519);
  --_surface: var(--dp-surface, #1c1d21);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_handle: color-mix(in srgb, var(--dp-ink, #f2f2f0) 24%, transparent);
  --_handle-hover: color-mix(in srgb, var(--dp-ink, #f2f2f0) 42%, transparent);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_accent: var(--dp-accent, #5b8cff);
  --_focus: var(--dp-accent, #5b8cff);
  --_outer-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 12px 28px -8px rgba(0, 0, 0, 0.50),
    0 24px 48px -18px rgba(0, 0, 0, 0.58);
  --_sheet-shadow:
    0 -0.5px 0 var(--dp-line, rgba(255, 255, 255, 0.14)),
    0 -10px 30px -8px rgba(0, 0, 0, 0.55);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.14)),
    0 4px 12px rgba(0, 0, 0, 0.40),
    0 18px 40px -12px rgba(0, 0, 0, 0.64);
}

* { box-sizing: border-box; }

.root {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: var(--_outer-radius);
  background: var(--_backdrop);
  color: var(--_ink);
  box-shadow: var(--_outer-shadow);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
}

.backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  isolation: isolate;
  overflow: hidden;
}

/* 底部抽屉变体：下方留出 64px 隐藏裙边，向上过拉时底边始终贴合不露缝 */
.panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -${SHEET_SKIRT}px;
  z-index: 10;
  height: calc(min(var(--_height), 100%) + ${SHEET_SKIRT}px);
  display: flex;
  flex-direction: column;
  background: var(--_surface);
  color: var(--_ink);
  border-radius: var(--_radius) var(--_radius) 0 0;
  box-shadow: var(--_sheet-shadow);
  overflow: hidden;
  will-change: transform;
}

/* 浮卡抽屉变体：四周留边与全圆角，展开后浮在容器底缘上方 */
:host([variant="card"]) .panel {
  left: ${CARD_GAP}px;
  right: ${CARD_GAP}px;
  bottom: ${CARD_GAP}px;
  height: min(var(--_height), calc(100% - ${CARD_GAP * 2}px));
  border-radius: var(--_radius);
  box-shadow: var(--_card-shadow);
}

.handle {
  display: grid;
  place-content: center;
  flex: 0 0 44px;
  width: 100%;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: var(--_radius) var(--_radius) 0 0;
  background: transparent;
  color: inherit;
  cursor: grab;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}

.handle::after {
  content: "";
  width: 38px;
  height: 5px;
  border-radius: 999px;
  background: var(--_handle);
  transition: background-color 140ms var(--_ease-out), transform 140ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .handle:hover::after {
    background: var(--_handle-hover);
    transform: scaleX(1.1);
  }
}

.root[data-state="dragging"] .handle {
  cursor: grabbing;
}
.root[data-state="dragging"] .handle::after {
  background: var(--_handle-hover);
  transform: scaleX(1.14);
}

.handle:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: -4px;
}

.title {
  flex: 0 0 auto;
  padding: 0 20px 10px;
}

.content {
  min-height: 0;
  flex: 1 1 auto;
  padding: 0 20px ${SHEET_SKIRT + 20}px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

:host([variant="card"]) .content {
  padding-bottom: 20px;
}

.content[inert] {
  visibility: hidden;
}

:host([reduced-motion]) .handle::after {
  transition: none !important;
  transform: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .handle::after {
    transition: none !important;
    transform: none !important;
  }
}
`;

let panelUid = 0;

function rubberBand(value) {
  return (value * 200 * 0.55) / (200 + 0.55 * Math.abs(value));
}

export class DpDragPanel extends HTMLElement {
  static observedAttributes = [
    "variant",
    "theme",
    "detent",
    "collapsed-height",
    "radius",
    "panel-height",
    "handle-label",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._expanded = false;
    this._phase = "collapsed";
    this._position = 0;
    this._velocity = 0;
    this._range = 0;
    this._frame = 0;
    this._lastTime = 0;
    this._drag = null;
    this._ignoreClick = false;
    this._clickTimer = 0;
    this._replayTimer = 0;
    this._contentId = `dp-panel-content-${++panelUid}`;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <section class="root" part="root" data-state="collapsed">
        <div class="backdrop" part="backdrop"><slot></slot></div>
        <section class="panel" part="panel">
          <button
            class="handle"
            part="handle"
            type="button"
            aria-expanded="false"
            aria-controls="${this._contentId}"
            aria-label="切换拖动面板；上箭头展开，下箭头收起"
          ></button>
          <div class="title" part="title"><slot name="title"></slot></div>
          <div class="content" part="content" id="${this._contentId}"><slot name="sheet"></slot></div>
        </section>
      </section>
    `;

    this._rootEl = root.querySelector(".root");
    this._panelEl = root.querySelector(".panel");
    this._handleEl = root.querySelector(".handle");
    this._contentEl = root.querySelector(".content");

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onCancelDrag = this._onCancelDrag.bind(this);
    this._onHandleClick = this._onHandleClick.bind(this);
    this._onHandleKeydown = this._onHandleKeydown.bind(this);
    this._onHostClick = this._onHostClick.bind(this);
    this._onHostKeydown = this._onHostKeydown.bind(this);
    this._onPrefChange = this._onPrefChange.bind(this);
    this._tick = this._tick.bind(this);
    this._measure = this._measure.bind(this);
  }

  get collapsedHeight() {
    const raw = parseFloat(this.getAttribute("collapsed-height"));
    return Number.isFinite(raw) ? Math.max(44, raw) : 104;
  }
  set collapsedHeight(val) {
    const next = Math.max(44, Number(val) || 104);
    this.setAttribute("collapsed-height", String(next));
  }

  get detent() {
    return this._expanded ? "expanded" : "collapsed";
  }
  set detent(val) {
    this.snapTo(val === "expanded" ? "expanded" : "collapsed");
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get _isCard() {
    return this.getAttribute("variant") === "card";
  }

  connectedCallback() {
    this._expanded = this.getAttribute("detent") === "expanded";
    this._phase = this._expanded ? "expanded" : "collapsed";
    this._syncProps();

    this._handleEl.addEventListener("pointerdown", this._onPointerDown);
    this._handleEl.addEventListener("pointermove", this._onPointerMove);
    this._handleEl.addEventListener("pointerup", this._onPointerUp);
    this._handleEl.addEventListener("pointercancel", this._onCancelDrag);
    this._handleEl.addEventListener("lostpointercapture", this._onCancelDrag);
    this._handleEl.addEventListener("click", this._onHandleClick);
    this._handleEl.addEventListener("keydown", this._onHandleKeydown);
    this.addEventListener("click", this._onHostClick);
    this.addEventListener("keydown", this._onHostKeydown);
    this._reducedMQ.addEventListener("change", this._onPrefChange);

    this._ro = new ResizeObserver(this._measure);
    this._ro.observe(this._rootEl);
    this._ro.observe(this._panelEl);

    this._measure(true);
  }

  disconnectedCallback() {
    this._stop();
    this._endCapture();
    clearTimeout(this._clickTimer);
    clearTimeout(this._replayTimer);
    this._handleEl.removeEventListener("pointerdown", this._onPointerDown);
    this._handleEl.removeEventListener("pointermove", this._onPointerMove);
    this._handleEl.removeEventListener("pointerup", this._onPointerUp);
    this._handleEl.removeEventListener("pointercancel", this._onCancelDrag);
    this._handleEl.removeEventListener("lostpointercapture", this._onCancelDrag);
    this._handleEl.removeEventListener("click", this._onHandleClick);
    this._handleEl.removeEventListener("keydown", this._onHandleKeydown);
    this.removeEventListener("click", this._onHostClick);
    this.removeEventListener("keydown", this._onHostKeydown);
    this._reducedMQ.removeEventListener("change", this._onPrefChange);
    this._ro?.disconnect();
    this._ro = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
    if (!this.isConnected) return;
    if (name === "detent") {
      const wantExpanded = newVal === "expanded";
      if (wantExpanded !== this._expanded) this.snapTo(wantExpanded ? "expanded" : "collapsed");
    } else if (name === "collapsed-height" || name === "variant" || name === "panel-height") {
      this._measure(false);
    } else if (name === "reduced-motion") {
      this._onPrefChange();
    }
  }

  _syncProps() {
    const label = this.getAttribute("handle-label");
    this._handleEl.setAttribute("aria-label", label || "切换拖动面板；上箭头展开，下箭头收起");

    const radius = this.getAttribute("radius");
    if (radius !== null && radius !== "") {
      this.style.setProperty("--dp-radius", /^\d+(\.\d+)?$/.test(radius) ? `${radius}px` : radius);
    } else {
      this.style.removeProperty("--dp-radius");
    }

    const panelHeight = this.getAttribute("panel-height");
    if (panelHeight !== null && panelHeight !== "") {
      this.style.setProperty("--dp-height", /^\d+(\.\d+)?$/.test(panelHeight) ? `${panelHeight}px` : panelHeight);
    } else {
      this.style.removeProperty("--dp-height");
    }
  }

  _destination() {
    return this._expanded ? 0 : this._range;
  }

  _draw() {
    this._panelEl.style.transform = `translate3d(0, ${this._position}px, 0)`;
  }

  _syncAccess() {
    const active = document.activeElement;
    const sheetSlot = this._contentEl.querySelector("slot");
    const assigned = sheetSlot ? sheetSlot.assignedElements({ flatten: true }) : [];
    const focusInsideSheet =
      active &&
      (this._contentEl.contains(active) || assigned.some((node) => node === active || node.contains(active)));
    if (!this._expanded && focusInsideSheet) {
      this._handleEl.focus({ preventScroll: true });
    }
    this._contentEl.inert = !this._expanded;
  }

  getState() {
    return {
      detent: this._expanded ? "expanded" : "collapsed",
      state: this._phase,
      expanded: this._expanded,
      position: this._position,
      travel: this._range,
      animating: Boolean(this._frame),
    };
  }

  _announce(nextPhase) {
    this._phase = nextPhase;
    this._rootEl.dataset.state = nextPhase;
    this._handleEl.setAttribute("aria-expanded", String(this._expanded));
    this.dispatchEvent(
      new CustomEvent("dp-detent-change", {
        bubbles: true,
        composed: true,
        detail: this.getState(),
      })
    );
  }

  _stop() {
    if (this._frame) cancelAnimationFrame(this._frame);
    this._frame = 0;
  }

  _endCapture() {
    const id = this._drag?.id;
    this._drag = null;
    if (id !== undefined && this._handleEl.hasPointerCapture(id)) {
      this._handleEl.releasePointerCapture(id);
    }
  }

  _measure(force) {
    const handleH = this._handleEl.offsetHeight || 44;
    const visibleHeight = this._isCard
      ? this._panelEl.offsetHeight + CARD_GAP
      : Math.max(0, this._panelEl.offsetHeight - SHEET_SKIRT);
    const nextRange = Math.max(0, visibleHeight - Math.max(this.collapsedHeight, handleH));
    if (!force && nextRange === this._range) return;
    this._range = nextRange;
    if (this._drag) return;
    this._stop();
    this._velocity = 0;
    this._position = this._destination();
    this._syncAccess();
    this._draw();
    this._announce(this._expanded ? "expanded" : "collapsed");
  }

  _tick(time) {
    const dt = Math.min((time - this._lastTime) / 1000, 0.025);
    this._lastTime = time;
    const dest = this._destination();
    this._velocity += (-STIFFNESS * (this._position - dest) - DAMPING * this._velocity) * dt;
    this._position += this._velocity * dt;
    if (Math.abs(this._position - dest) < 0.15 && Math.abs(this._velocity) < 1) {
      this._position = dest;
      this._velocity = 0;
      this._frame = 0;
      this._draw();
      this._announce(this._expanded ? "expanded" : "collapsed");
    } else {
      this._draw();
      this._frame = requestAnimationFrame(this._tick);
    }
  }

  snapTo(detent, animate = true) {
    clearTimeout(this._replayTimer);
    this._endCapture();
    this._expanded = detent === "expanded" || detent === true;
    this._syncAccess();
    if (!animate || this._isReduced || this._range === 0) {
      this._stop();
      this._velocity = 0;
      this._position = this._destination();
      this._draw();
      this._announce(this._expanded ? "expanded" : "collapsed");
      return;
    }
    if (!this._frame) {
      this._lastTime = performance.now();
      this._frame = requestAnimationFrame(this._tick);
    }
    this._announce("settling");
  }

  open(animate = true) {
    this.snapTo("expanded", animate);
  }

  close(animate = true) {
    this.snapTo("collapsed", animate);
  }

  toggle(animate = true) {
    this.snapTo(this._expanded ? "collapsed" : "expanded", animate);
  }

  replay() {
    clearTimeout(this._replayTimer);
    this.snapTo("collapsed", !this._isReduced);
    this._replayTimer = setTimeout(() => {
      this.snapTo("expanded", !this._isReduced);
    }, this._isReduced ? 80 : 420);
  }

  _onPrefChange() {
    if (!this._drag && this._isReduced) {
      this.snapTo(this._expanded ? "expanded" : "collapsed", false);
    }
  }

  _onPointerDown(e) {
    if (e.button !== 0 || !e.isPrimary || this._drag) return;
    clearTimeout(this._replayTimer);
    this._stop();
    this._velocity = 0;
    this._ignoreClick = false;
    clearTimeout(this._clickTimer);
    this._drag = {
      id: e.pointerId,
      start: e.clientY,
      origin: this._position,
      last: e.clientY,
      time: e.timeStamp,
      moved: false,
    };
    this._handleEl.setPointerCapture(e.pointerId);
    this._announce("dragging");
  }

  _onPointerMove(e) {
    if (!this._drag || e.pointerId !== this._drag.id) return;
    const delta = e.clientY - this._drag.start;
    const raw = this._drag.origin + delta;
    this._position =
      raw < 0 ? rubberBand(raw) : raw > this._range ? this._range + rubberBand(raw - this._range) : raw;
    const dt = e.timeStamp - this._drag.time;
    if (dt > 0) this._velocity = ((e.clientY - this._drag.last) / dt) * 1000;
    this._drag.moved ||= Math.abs(delta) > 4;
    this._drag.last = e.clientY;
    this._drag.time = e.timeStamp;
    this._draw();
  }

  _onPointerUp(e) {
    if (!this._drag || e.pointerId !== this._drag.id) return;
    if (!this._drag.moved) {
      this._velocity = 0;
      this._endCapture();
      this._announce(this._expanded ? "expanded" : "collapsed");
      return;
    }
    if (e.timeStamp - this._drag.time > 100) this._velocity = 0;
    this._ignoreClick = true;
    this._clickTimer = setTimeout(() => {
      this._ignoreClick = false;
    }, 0);
    const projected = this._position + (this._velocity * 0.998) / 1000 / (1 - 0.998);
    this.snapTo(projected <= this._range / 2 ? "expanded" : "collapsed", true);
  }

  _onCancelDrag() {
    if (!this._drag) return;
    this._velocity = 0;
    this.snapTo(this._position <= this._range / 2 ? "expanded" : "collapsed", true);
  }

  _onHandleClick(e) {
    if (this._ignoreClick) {
      this._ignoreClick = false;
      return;
    }
    this.toggle(e.detail !== 0);
  }

  _onHandleKeydown(e) {
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const open = e.key === "ArrowUp" || e.key === "Home";
    this.snapTo(open ? "expanded" : "collapsed", !this._isReduced);
  }

  _onHostClick(e) {
    const trigger = e.target?.closest?.("[data-dp-open], [data-dp-close]");
    if (!trigger || !this.contains(trigger)) return;
    this.snapTo(trigger.hasAttribute("data-dp-open") ? "expanded" : "collapsed", e.detail !== 0);
  }

  _onHostKeydown(e) {
    if (e.key === "Escape" && this._expanded) {
      e.preventDefault();
      this.snapTo("collapsed", !this._isReduced);
      this._handleEl.focus({ preventScroll: true });
    }
  }
}

if (!customElements.get("dp-drag-panel")) {
  customElements.define("dp-drag-panel", DpDragPanel);
}
