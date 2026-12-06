// dp-bulk-toolbar.js — 零依赖原生自定义组件（批量操作条）
// 封装三态全选复选框（空 / 半选 / 全选）与错峰弹簧升起的操作栏，
// 可直接挂在任意列表、表格或文件视图上方或底部，不绑定特定业务数据。
//
// 属性：
//   selected:      当前选中条数（>= 1 时展开操作区，0 时收起）
//   total:         列表总条数（用于计算半选与全选状态）
//   variant:       "inline" | "floating"  （默认 inline：表头行内；floating：悬浮深色胶囊）
//   size:          "sm" | "md"            （默认 md）
//   theme:         "light" | "dark"       （默认 light）
//   rise-duration: 弹起时长，默认 400ms   （同步 --tb-rise-dur）
//   stagger:       错峰间隔，默认 50ms    （同步 --tb-stagger）
//   rise:          弹起距离，默认 6px     （同步 --tb-rise）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：默认插槽放入任意 <button data-action="read" aria-label="标为已读">...</button>
// 事件：
//   dp-toggle-all  detail: { checked: boolean }
//   dp-action      detail: { action: string }

const STYLE = `
:host {
  display: block;
  --_dur: var(--tb-rise-dur, 400ms);
  --_stagger: var(--tb-stagger, 50ms);
  --_rise: var(--tb-rise, 6px);
  --_spring: linear(
    0, .0018, .007 1.16%, .0264 2.32%, .065, .1161 5.23%, .2294 7.84%,
    .6219 15.97%, .7307 18.58%, .8142, .8845 23.23%, .9479, .9955 28.45%,
    1.0159, 1.0323 31.35%, 1.0492, 1.0602 35.42%, 1.0666 37.74%,
    1.0679 40.35%, 1.0651 42.68%, 1.059 45.29%, 1.028 54.87%,
    1.0158 59.22%, 1.0071, 1.0011 67.35%, .997 72.29%, .9954 78.1%, .9991 99.87%
  );
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #767672);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_accent: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 10px);
  --_cb-bg: var(--dp-surface, #ffffff);
  --_cb-border: var(--dp-line, rgba(23, 24, 26, 0.20));
  --_cb-border-hover: color-mix(in srgb, var(--dp-ink, #17181a) 36%, transparent);
  --_cb-checked: var(--dp-accent, #2558e8);
  --_cb-mark: #ffffff;
  --_tip-bg: var(--dp-ink, #17181a);
  --_tip-ink: var(--dp-surface, #ffffff);
  --_pill-bg: #1c1d21;
  --_pill-ink: #f2f2f0;
  --_pill-muted: rgba(255, 255, 255, 0.62);
  --_pill-hair: rgba(255, 255, 255, 0.14);
  --_pill-wash: rgba(255, 255, 255, 0.12);
  --_pill-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.10),
    0 8px 22px -6px rgba(17, 18, 20, 0.34),
    0 20px 40px -14px rgba(17, 18, 20, 0.40);
  --_bar-h: 32px;
  --_cb-size: 18px;
  --_btn-size: 32px;
  --_font: 12.5px;
}

:host([theme="dark"]) {
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #94948e);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.09));
  --_accent: var(--dp-accent, #5b8cff);
  --_cb-bg: var(--dp-surface, #25262b);
  --_cb-border: var(--dp-line, rgba(255, 255, 255, 0.24));
  --_cb-border-hover: color-mix(in srgb, var(--dp-ink, #f2f2f0) 42%, transparent);
  --_cb-checked: var(--dp-accent, #5b8cff);
  --_tip-bg: var(--dp-ink, #f2f2f0);
  --_tip-ink: var(--dp-surface, #17181a);
  --_pill-bg: #272930;
  --_pill-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.16),
    0 12px 28px -8px rgba(0, 0, 0, 0.56),
    0 24px 44px -16px rgba(0, 0, 0, 0.64);
}

:host([size="sm"]) {
  --_bar-h: 28px;
  --_cb-size: 16px;
  --_btn-size: 28px;
  --_font: 12px;
}

* { box-sizing: border-box; }

.bar {
  display: inline-flex;
  align-items: center;
  min-height: var(--_bar-h);
  border-radius: var(--_radius);
  font: 400 var(--_font)/1 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  transition: background-color 180ms var(--_ease-out), box-shadow 180ms var(--_ease-out), padding 180ms var(--_ease-out);
}

/* 悬浮胶囊变体：展开时自身浮起成深色胶囊，收起时仅留轻巧主框 */
:host([variant="floating"]) .bar.active {
  padding: 4px 8px 4px 12px;
  border-radius: 999px;
  background: var(--_pill-bg);
  color: var(--_pill-ink);
  box-shadow: var(--_pill-shadow);
  --_muted: var(--_pill-muted);
  --_hair: var(--_pill-hair);
  --_wash: var(--_pill-wash);
  --_ink: var(--_pill-ink);
}

.cb {
  appearance: none;
  -webkit-appearance: none;
  margin: 0;
  flex: none;
  position: relative;
  cursor: pointer;
  width: var(--_cb-size);
  height: var(--_cb-size);
  border-radius: 5px;
  background: var(--_cb-bg);
  box-shadow: 0 0 0 1px var(--_cb-border), 0 1px 2px rgba(0, 0, 0, 0.06);
  transition: background-color 120ms var(--_ease-out), box-shadow 120ms var(--_ease-out), scale 120ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .cb:hover { box-shadow: 0 0 0 1px var(--_cb-border-hover), 0 1px 2px rgba(0, 0, 0, 0.06); }
}
.cb:active { scale: 0.92; }
.cb:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.cb:checked,
.cb:indeterminate {
  background: var(--_cb-checked);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 0 0 1px var(--_cb-checked);
}
.cb::after { content: ""; position: absolute; left: 50%; top: 50%; opacity: 0; }
.cb:checked::after {
  opacity: 1;
  width: 5px;
  height: 9px;
  border: solid var(--_cb-mark);
  border-width: 0 1.75px 1.75px 0;
  border-radius: 0 0 1.5px 0;
  transform: translate(-50%, -62%) rotate(45deg);
  animation: tb-mark 160ms var(--_ease-out);
}
.cb:indeterminate::after {
  opacity: 1;
  width: 9px;
  height: 1.75px;
  border-radius: 1px;
  background: var(--_cb-mark);
  transform: translate(-50%, -50%);
  animation: tb-mark 160ms var(--_ease-out);
}
@keyframes tb-mark { from { opacity: 0; scale: 0.5; } }

.tray {
  display: inline-flex;
  align-items: center;
}
.tray[hidden] { display: none; }

.sep {
  width: 1px;
  height: 16px;
  background: var(--_hair);
  margin: 0 12px;
  flex: none;
  --dp-i: 0;
}

.count {
  font-size: var(--_font);
  color: var(--_muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  margin-right: 8px;
  --dp-i: 1;
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

/* 错峰弹簧进场 & 柔和下沉退场 */
.tray.in .sep,
.tray.in .count,
.tray.in ::slotted(*) {
  animation: tb-rise var(--_dur) var(--_spring) both;
  animation-delay: calc(var(--dp-i, 2) * var(--_stagger));
}
.tray.out .sep,
.tray.out .count,
.tray.out ::slotted(*) {
  animation: tb-sink 140ms var(--_ease-out) both;
  animation-delay: 0ms;
}

@keyframes tb-rise {
  from { opacity: 0; translate: 0 var(--_rise); }
  to { opacity: 1; translate: 0 0; }
}
@keyframes tb-sink {
  from { opacity: 1; translate: 0 0; }
  to { opacity: 0; translate: 0 calc(var(--_rise) * 0.5); }
}

::slotted(button) {
  width: var(--_btn-size);
  height: var(--_btn-size);
  border: 0;
  border-radius: var(--_radius);
  padding: 0;
  background: transparent;
  display: inline-grid;
  place-items: center;
  color: var(--_muted);
  cursor: pointer;
  transition: background-color 120ms var(--_ease-out), color 120ms var(--_ease-out), scale 120ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  ::slotted(button:hover) {
    background: var(--_wash);
    color: var(--_ink);
  }
}
::slotted(button:active) {
  scale: 0.94;
}
::slotted(button:focus-visible) {
  outline: 2px solid var(--_accent);
  outline-offset: 0;
}

.tip {
  position: fixed;
  z-index: 50;
  pointer-events: none;
  white-space: nowrap;
  background: var(--_tip-bg);
  color: var(--_tip-ink);
  font: 500 12px/1 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  padding: 6px 8px;
  border-radius: 8px;
  box-shadow: 0 6px 16px -6px rgba(0, 0, 0, 0.36);
  opacity: 0;
  transform: translate(-50%, -100%) scale(0.95);
  transform-origin: 50% 100%;
  transition: opacity 140ms var(--_ease-out), transform 140ms var(--_ease-out);
}
.tip.show {
  opacity: 1;
  transform: translate(-50%, -100%) scale(1);
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::after,
:host([reduced-motion]) ::slotted(*) {
  animation: none !important;
  transition: none !important;
}
@media (prefers-reduced-motion: reduce) {
  *, *::after, ::slotted(*) {
    animation: none !important;
    transition: none !important;
  }
}
`;

export class DpBulkToolbar extends HTMLElement {
  static observedAttributes = [
    "selected",
    "total",
    "variant",
    "size",
    "theme",
    "rise-duration",
    "stagger",
    "rise",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._outTimer = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="bar" part="bar">
        <input class="cb" part="checkbox" type="checkbox" aria-label="全选" />
        <div class="tray" part="tray" hidden>
          <span class="sep" aria-hidden="true"></span>
          <span class="count" part="count" aria-live="polite">已选 0 项</span>
          <div class="actions" part="actions"><slot></slot></div>
        </div>
      </div>
      <div class="tip" role="tooltip" aria-hidden="true"></div>
    `;
    this._bar = root.querySelector(".bar");
    this._cb = root.querySelector(".cb");
    this._tray = root.querySelector(".tray");
    this._count = root.querySelector(".count");
    this._slot = root.querySelector("slot");
    this._tip = root.querySelector(".tip");

    this._slot.addEventListener("slotchange", () => this._indexActions());

    this._cb.addEventListener("change", () => {
      const checked = this.selected === 0;
      this.dispatchEvent(new CustomEvent("dp-toggle-all", { bubbles: true, composed: true, detail: { checked } }));
    });

    this.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("button[data-action]");
      if (!btn || !this.contains(btn)) return;
      this._hideTip();
      this.dispatchEvent(
        new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { action: btn.dataset.action } })
      );
    });

    const showFor = (e) => {
      const btn = e.target?.closest?.("button");
      if (!btn || !this.contains(btn)) return;
      const text = btn.dataset.tip || btn.getAttribute("aria-label");
      if (!text) return;
      const rect = btn.getBoundingClientRect();
      this._tip.textContent = text;
      this._tip.style.left = `${rect.left + rect.width / 2}px`;
      this._tip.style.top = `${rect.top - 6}px`;
      this._tip.classList.add("show");
    };
    this.addEventListener("pointerover", showFor);
    this.addEventListener("focusin", showFor);
    this.addEventListener("pointerout", () => this._hideTip());
    this.addEventListener("focusout", () => this._hideTip());
  }

  get selected() {
    return Math.max(0, Number(this.getAttribute("selected")) || 0);
  }
  set selected(n) {
    this.setAttribute("selected", String(Math.max(0, Number(n) || 0)));
  }

  get total() {
    return Math.max(0, Number(this.getAttribute("total")) || 0);
  }
  set total(n) {
    this.setAttribute("total", String(Math.max(0, Number(n) || 0)));
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    this._indexActions();
    this._sync();
  }

  attributeChangedCallback() {
    this._sync();
  }

  _hideTip() {
    this._tip.classList.remove("show");
  }

  _indexActions() {
    const els = this._slot.assignedElements();
    els.forEach((el, idx) => el.style.setProperty("--dp-i", String(idx + 2)));
  }

  _setOpen(show) {
    if (show) {
      clearTimeout(this._outTimer);
      this._bar.classList.add("active");
      const reopen = this._tray.hidden || this._tray.classList.contains("out");
      if (reopen) {
        this._tray.hidden = false;
        this._tray.classList.remove("in", "out");
        void this._tray.offsetWidth;
        this._tray.classList.add("in");
      }
    } else if (!this._tray.hidden && !this._tray.classList.contains("out")) {
      this._hideTip();
      this._tray.classList.add("out");
      this._outTimer = setTimeout(() => {
        this._tray.hidden = true;
        this._tray.classList.remove("in", "out");
        this._bar.classList.remove("active");
      }, this._isReduced ? 0 : 140);
    } else if (this._tray.hidden) {
      this._bar.classList.remove("active");
    }
  }

  _sync() {
    const n = this.selected;
    const total = this.total;
    this._cb.checked = n > 0 && total > 0 && n >= total;
    this._cb.indeterminate = n > 0 && (total === 0 || n < total);
    this._cb.setAttribute("aria-label", n === 0 ? "全选" : "取消全部勾选");
    this._count.textContent = `已选 ${n} 项`;
    this._setOpen(n > 0);

    const map = [
      ["rise-duration", "--tb-rise-dur", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["stagger", "--tb-stagger", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["rise", "--tb-rise", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}px` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }
}

if (!customElements.get("dp-bulk-toolbar")) {
  customElements.define("dp-bulk-toolbar", DpBulkToolbar);
}
