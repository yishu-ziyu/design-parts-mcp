// dp-inline-drawer.js — 零依赖原生自定义组件（输入框内抽屉）
// 识别齐了才从输入卡内部向上平滑长高，内容切换或确认后通过 ResizeObserver 自动重新量高，
// 清空或关闭时可打断地收回至 0px。同时支持插槽自定义与属性驱动两种集成方式。
//
// 属性：
//   open:          是否展开抽屉（布尔属性）
//   confirmed:     内置确认态标记（布尔属性）
//   variant:       "attached" | "inset"     （默认 attached：嵌入式底抽屉；inset：内嵌浅灰槽）
//   theme:         "light" | "dark"         （默认 light）
//   duration:      展开/重测时长，默认 420ms （同步 --tp-dur）
//   overshoot:     回弹系数，默认 1.1       （同步 --tp-over）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：
//   slot="drawer"  放入任意自定义确认/预览内容（带 [data-dp-confirm] / [data-dp-clear] 会自动触发事件）
//   默认插槽        放入输入框与工具栏（未提供时展示内置简约输入区）
//
// 方法：open(), close(), toggle(force?), remeasure(), confirm(detail?), clear(detail?), replay()
// 事件：
//   dp-confirm      detail: 确认载荷
//   dp-clear        detail: 清空/撤销载荷
//   dp-open-change  detail: { open: boolean }

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 400px;
  --_dur: var(--tp-dur, 420ms);
  --_over: var(--tp-over, 1.1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  /* 浅色主题 */
  --_surface: var(--dp-surface, #ffffff);
  --_drawer-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.022));
  --_inset-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --_inset-border: var(--dp-line, rgba(23, 24, 26, 0.075));
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.085));
  --_wash: rgba(23, 24, 26, 0.055);
  --_wash-hover: rgba(23, 24, 26, 0.095);
  --_focus: var(--dp-accent, #2558e8);
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_drawer-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.028));
  --_inset-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.058));
  --_inset-border: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_wash: rgba(255, 255, 255, 0.08);
  --_wash-hover: rgba(255, 255, 255, 0.13);
  --_focus: var(--dp-accent, #5b8cff);
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);
}

* {
  box-sizing: border-box;
}

.card {
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border-radius: var(--tp-radius, var(--dp-radius, 20px));
  box-shadow: var(--tp-shadow, var(--_shadow));
  overflow: hidden;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

.drawer {
  height: 0px;
  overflow: hidden;
  background: var(--_drawer-bg);
  transition: height var(--_dur) cubic-bezier(0.22, var(--_over), 0.36, 1), background-color 200ms var(--_ease-out);
}

:host([variant="inset"]) .drawer {
  background: transparent;
}

.drawer-inner {
  padding: 15px 16px 13px;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 200ms var(--_ease-out), transform 220ms var(--_ease-out);
}

.card.is-open .drawer-inner {
  opacity: 1;
  transform: translateY(0);
}

:host([variant="inset"]) .drawer-inner {
  padding: 10px 10px 4px;
}

.drawer-surface {
  border-radius: 0;
  transition: background-color 200ms var(--_ease-out), box-shadow 200ms var(--_ease-out), padding 200ms var(--_ease-out);
}

:host([variant="inset"]) .drawer-surface {
  padding: 13px 14px 12px;
  border-radius: 13px;
  background: var(--_inset-bg);
  box-shadow: inset 0 0 0 1px var(--_inset-border);
}

.input-area {
  border-top: 1px solid transparent;
  transition: border-color 200ms var(--_ease-out);
}

.card.is-open .input-area {
  border-top-color: var(--_hair);
}

:host([variant="inset"]) .card.is-open .input-area {
  border-top-color: transparent;
}

/* 默认插槽未填时的内置极简预览 / 输入回退样式 */
.fallback-drawer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  color: var(--_ink-2);
}
.fallback-actions {
  display: inline-flex;
  gap: 6px;
  flex: none;
}
.fb-btn {
  height: 28px;
  padding: 0 11px;
  border: 0;
  border-radius: 8px;
  background: var(--_wash);
  color: var(--_ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .fb-btn:hover { background: var(--_wash-hover); }
}
.fb-btn:active { transform: scale(0.97); }
.fb-btn:focus-visible { outline: 2px solid var(--_focus); outline-offset: 2px; }

.fallback-input {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px 10px 16px;
}
.fallback-input input {
  flex: 1;
  min-width: 0;
  height: 32px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--_ink);
  font-family: inherit;
  font-size: 14px;
}
.fallback-input input::placeholder {
  color: var(--_muted);
}

:host([reduced-motion]) .drawer,
:host([reduced-motion]) .drawer-inner,
:host([reduced-motion]) .drawer-surface,
:host([reduced-motion]) .input-area,
:host([reduced-motion]) .fb-btn {
  transition: none !important;
  transform: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .drawer,
  .drawer-inner,
  .drawer-surface,
  .input-area,
  .fb-btn {
    transition: none !important;
    transform: none !important;
  }
}
`;

export class DpInlineDrawer extends HTMLElement {
  static observedAttributes = [
    "open",
    "variant",
    "theme",
    "duration",
    "overshoot",
    "placeholder",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._isOpen = false;
    this._replayTimer = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="card" part="card">
        <div class="drawer" part="drawer" aria-hidden="true" inert>
          <div class="drawer-inner" part="drawer-inner">
            <div class="drawer-surface" part="drawer-surface">
              <slot name="drawer">
                <div class="fallback-drawer">
                  <span class="fb-prompt">已识别到可确认的改动</span>
                  <span class="fallback-actions">
                    <button type="button" class="fb-btn" data-dp-confirm>确认</button>
                    <button type="button" class="fb-btn" data-dp-clear>取消</button>
                  </span>
                </div>
              </slot>
            </div>
          </div>
        </div>
        <div class="input-area" part="input-area">
          <slot>
            <div class="fallback-input">
              <input type="text" placeholder="描述一处界面改动…" aria-label="输入内容" />
              <button type="button" class="fb-btn" data-dp-clear>清空</button>
            </div>
          </slot>
        </div>
      </div>
    `;

    this._card = root.querySelector(".card");
    this._drawer = root.querySelector(".drawer");
    this._inner = root.querySelector(".drawer-inner");
    this._drawerSlot = root.querySelector('slot[name="drawer"]');
    this._fallbackInput = root.querySelector(".fallback-input input");

    this._ro = new ResizeObserver(() => {
      if (this._isOpen) this.remeasure();
    });

    this._drawerSlot.addEventListener("slotchange", () => {
      if (this._isOpen) this.remeasure();
    });

    // 委托插槽或内置按钮的确认与清空动作（单次监听 ShadowRoot 即可覆盖插槽与回退节点）
    root.addEventListener("click", (e) => {
      const path = e.composedPath();
      for (const node of path) {
        if (node === root || node === this) break;
        if (!(node instanceof Element)) continue;
        if (node.hasAttribute("data-dp-confirm")) {
          this.confirm({ trigger: node });
          return;
        }
        if (node.hasAttribute("data-dp-clear")) {
          this.clear({ trigger: node });
          return;
        }
      }
    });

    this._fallbackInput.addEventListener("input", () => {
      const has = this._fallbackInput.value.trim().length > 0;
      if (has && !this._isOpen) this.open();
      else if (!has && this._isOpen) this.close();
    });
  }

  get isOpen() {
    return this._isOpen;
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    this._ro.observe(this._inner);
    this._syncProps();
    if (this.hasAttribute("open")) {
      this._applyOpen(true, { silent: true, instant: true });
    }
  }

  disconnectedCallback() {
    clearTimeout(this._replayTimer);
    this._ro.disconnect();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
    if (name === "open") {
      const want = newVal !== null;
      if (want !== this._isOpen) this._applyOpen(want, { silent: true });
    }
    if (name === "variant" && this._isOpen) {
      requestAnimationFrame(() => this.remeasure());
    }
  }

  _syncProps() {
    const dur = this.getAttribute("duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--tp-dur", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--tp-dur");
    }

    const over = this.getAttribute("overshoot");
    if (over !== null && over !== "") {
      this.style.setProperty("--tp-over", over);
    } else {
      this.style.removeProperty("--tp-over");
    }

    const ph = this.getAttribute("placeholder");
    if (ph !== null && this._fallbackInput) {
      this._fallbackInput.placeholder = ph;
    }
  }

  _measure() {
    return Math.ceil(this._inner.getBoundingClientRect().height);
  }

  remeasure() {
    if (!this._isOpen) return;
    const h = this._measure();
    if (h > 0) this._drawer.style.height = `${h}px`;
  }

  _applyOpen(next, options = {}) {
    const changed = next !== this._isOpen;
    this._isOpen = next;
    this.toggleAttribute("open", next);
    this._card.classList.toggle("is-open", next);
    this._drawer.setAttribute("aria-hidden", String(!next));
    this._drawer.inert = !next;

    if (next) {
      const target = this._measure();
      if (options.instant || this._isReduced) {
        this._drawer.style.height = `${target}px`;
      } else {
        // 若正从半途关闭状态打断重开，保留当前像素高度做起点，平滑反向展开
        const current = this._drawer.getBoundingClientRect().height;
        this._drawer.style.height = `${current}px`;
        void this._drawer.offsetHeight;
        this._drawer.style.height = `${target}px`;
      }
    } else {
      const current = this._drawer.getBoundingClientRect().height;
      if (options.instant || this._isReduced) {
        this._drawer.style.height = "0px";
      } else {
        this._drawer.style.height = `${current}px`;
        void this._drawer.offsetHeight;
        this._drawer.style.height = "0px";
      }
    }

    if (changed && !options.silent) {
      this.dispatchEvent(
        new CustomEvent("dp-open-change", {
          bubbles: true,
          composed: true,
          detail: { open: next },
        })
      );
    }
  }

  open() {
    this._applyOpen(true);
  }

  close() {
    this._applyOpen(false);
  }

  toggle(force) {
    const next = typeof force === "boolean" ? force : !this._isOpen;
    this._applyOpen(next);
  }

  confirm(detail = {}) {
    this.dispatchEvent(new CustomEvent("dp-confirm", { bubbles: true, composed: true, detail }));
    requestAnimationFrame(() => this.remeasure());
  }

  clear(detail = {}) {
    if (this._fallbackInput && this.children.length === 0) {
      this._fallbackInput.value = "";
    }
    this.dispatchEvent(new CustomEvent("dp-clear", { bubbles: true, composed: true, detail }));
  }

  replay() {
    clearTimeout(this._replayTimer);
    this._applyOpen(false, { silent: true, instant: true });
    this._replayTimer = setTimeout(() => {
      if (this.isConnected) this._applyOpen(true);
    }, this._isReduced ? 20 : 120);
  }
}

if (!customElements.get("dp-inline-drawer")) {
  customElements.define("dp-inline-drawer", DpInlineDrawer);
}
