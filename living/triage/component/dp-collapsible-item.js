// dp-collapsible-item.js: 零依赖原生自定义组件（列表行归档收起容器）
// 包裹任意插槽行内容；调用 collapse() 时先测量当前高度写入内联样式，触发重排后将高度收到 0
// 并同步水平移出淡出，结束后派发 dp-collapsed 供宿主列表移除节点、下面的行平滑补位。
//
// 属性：
//   direction:      "right" | "left"      （默认 right：向右归档；left：向左移出）
//   theme:          "light" | "dark"      （默认 light）
//   duration:       收起时长，默认 280ms  （同步 --ac-dur）
//   shift:          移出距离，默认 24px   （同步 --ac-shift）
//   fade:           淡出时长，默认 200ms  （同步 --ac-fade）
//   gap:            上下收起留白，默认 2px（同步 --ac-gap，收起时连行距一起收零）
//   collapsed:      收起状态（布尔属性）
//   reduced-motion: 减弱动效（布尔属性，开启后直接收起不播放过渡）
//
// 方法：collapse()、restore()
// 事件：
//   dp-collapsing  开始收起时派发，cancelable，detail: { direction }
//   dp-collapsed   高度收零完成后派发，detail: { direction }
//   dp-restored    恢复展开完成后派发

const STYLE = `
:host {
  display: block;
  overflow-x: clip;
  --_dur: var(--ac-dur, 280ms);
  --_shift: var(--ac-shift, 24px);
  --_fade: var(--ac-fade, 200ms);
  --_gap: var(--ac-gap, 2px);
  --_ease: var(--ac-ease, cubic-bezier(0.4, 0, 0.2, 1));
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_dir-shift: var(--_shift);
  color-scheme: light;
}

:host([theme="dark"]) {
  color-scheme: dark;
}

:host([direction="left"]) {
  --_dir-shift: calc(var(--_shift) * -1);
}

* { box-sizing: border-box; }

.shell {
  padding-block: var(--_gap);
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

.shell.is-leaving {
  height: 0 !important;
  padding-block: 0;
  opacity: 0;
  transform: translate3d(var(--_dir-shift), 0, 0);
  overflow: hidden;
  pointer-events: none;
  will-change: height, opacity, transform;
  transition:
    height var(--_dur) var(--_ease),
    padding-block var(--_dur) var(--_ease),
    transform var(--_dur) var(--_ease),
    opacity var(--_fade) linear;
}

.shell.is-collapsed {
  height: 0;
  padding-block: 0;
  opacity: 0;
  transform: translate3d(var(--_dir-shift), 0, 0);
  overflow: hidden;
  pointer-events: none;
}

.shell.is-restoring {
  overflow: hidden;
  will-change: height, opacity, transform;
  transition:
    height var(--_dur) var(--_ease-out),
    padding-block var(--_dur) var(--_ease-out),
    transform var(--_dur) var(--_ease-out),
    opacity var(--_fade) var(--_ease-out);
}

:host([reduced-motion]) .shell {
  transition: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .shell {
    transition: none !important;
  }
}
`;

export class DpCollapsibleItem extends HTMLElement {
  static observedAttributes = [
    "direction",
    "theme",
    "duration",
    "shift",
    "fade",
    "gap",
    "collapsed",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._state = "idle"; // "idle" | "leaving" | "collapsed" | "restoring"
    this._syncingAttr = false;
    this._timer = 0;
    this._onEnd = null;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="shell" part="shell"><slot></slot></div>
    `;
    this._shell = root.querySelector(".shell");
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get direction() {
    return this.getAttribute("direction") === "left" ? "left" : "right";
  }
  set direction(v) {
    this.setAttribute("direction", v === "left" ? "left" : "right");
  }

  get collapsed() {
    return this._state === "collapsed" || this._state === "leaving";
  }

  connectedCallback() {
    this._syncProps();
    if (this.hasAttribute("collapsed") && this._state === "idle") {
      this._state = "collapsed";
      this._shell.classList.add("is-collapsed");
      this._setHiddenState(true);
    }
  }

  _setHiddenState(hidden) {
    this._shell.inert = Boolean(hidden);
    if (hidden) this._shell.setAttribute("aria-hidden", "true");
    else this._shell.removeAttribute("aria-hidden");
  }

  disconnectedCallback() {
    this._clearPending();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "collapsed") {
      if (this._syncingAttr) return;
      if (newVal !== null && (this._state === "idle" || this._state === "restoring")) this.collapse();
      else if (newVal === null && (this._state === "collapsed" || this._state === "leaving")) this.restore();
      return;
    }
    this._syncProps();
  }

  _reflectCollapsed(on) {
    this._syncingAttr = true;
    this.toggleAttribute("collapsed", Boolean(on));
    this._syncingAttr = false;
  }

  _syncProps() {
    const map = [
      ["duration", "--ac-dur", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["shift", "--ac-shift", (v) => (/^-?\d+(\.\d+)?$/.test(v) ? `${v}px` : v)],
      ["fade", "--ac-fade", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["gap", "--ac-gap", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}px` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }

  _readDurationMs() {
    const raw = getComputedStyle(this).getPropertyValue("--ac-dur").trim();
    const n = parseFloat(raw);
    if (!Number.isFinite(n) || n < 0) return 280;
    return raw.endsWith("s") && !raw.endsWith("ms") ? n * 1000 : n;
  }

  _clearPending() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = 0;
    }
    if (this._onEnd) {
      this._shell.removeEventListener("transitionend", this._onEnd);
      this._onEnd = null;
    }
  }

  collapse() {
    if (this._state === "leaving" || this._state === "collapsed") return false;

    const dir = this.direction;
    const before = new CustomEvent("dp-collapsing", {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { direction: dir },
    });
    this.dispatchEvent(before);
    if (before.defaultPrevented) return false;

    this._clearPending();

    if (this._isReduced) {
      this._state = "collapsed";
      this._shell.classList.remove("is-leaving", "is-restoring");
      this._shell.style.height = "";
      this._shell.style.opacity = "";
      this._shell.style.transform = "";
      this._shell.style.paddingBlock = "";
      this._shell.classList.add("is-collapsed");
      this._setHiddenState(true);
      this._reflectCollapsed(true);
      this.dispatchEvent(
        new CustomEvent("dp-collapsed", {
          bubbles: true,
          composed: true,
          detail: { direction: dir },
        })
      );
      return true;
    }

    // 测量当前实时高度（支持打断恢复动画中途直接收起）
    const currentHeight = this._shell.offsetHeight;
    this._state = "leaving";
    this._setHiddenState(true);
    this._shell.classList.remove("is-collapsed", "is-restoring");
    this._shell.style.opacity = "";
    this._shell.style.transform = "";
    this._shell.style.paddingBlock = "";
    this._shell.style.height = `${currentHeight}px`;
    void this._shell.offsetHeight; // 强制重排，确保高度从实测值开始过渡
    this._shell.classList.add("is-leaving");

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      this._clearPending();
      this._state = "collapsed";
      this._shell.classList.remove("is-leaving");
      this._shell.classList.add("is-collapsed");
      this._shell.style.height = "";
      this._reflectCollapsed(true);
      this.dispatchEvent(
        new CustomEvent("dp-collapsed", {
          bubbles: true,
          composed: true,
          detail: { direction: dir },
        })
      );
    };

    this._onEnd = (ev) => {
      if (ev.target === this._shell && ev.propertyName === "height") finish();
    };
    this._shell.addEventListener("transitionend", this._onEnd);
    this._timer = setTimeout(finish, this._readDurationMs() + 80);
    return true;
  }

  restore() {
    if (this._state === "idle" || this._state === "restoring") return false;
    this._clearPending();
    this._setHiddenState(false);
    this._reflectCollapsed(false);

    if (this._isReduced) {
      this._state = "idle";
      this._shell.classList.remove("is-leaving", "is-collapsed", "is-restoring");
      this._shell.style.height = "";
      this._shell.style.opacity = "";
      this._shell.style.transform = "";
      this._shell.style.paddingBlock = "";
      this.dispatchEvent(new CustomEvent("dp-restored", { bubbles: true, composed: true }));
      return true;
    }

    const cs = getComputedStyle(this._shell);
    const fromHeight = this._shell.offsetHeight;
    const fromOpacity = cs.opacity;
    const fromTransform = cs.transform === "none" ? "translate3d(0, 0, 0)" : cs.transform;
    const fromPadTop = cs.paddingTop;
    const fromPadBottom = cs.paddingBottom;

    this._shell.classList.remove("is-leaving", "is-collapsed", "is-restoring");
    this._shell.style.height = "auto";
    this._shell.style.paddingBlock = "";
    this._shell.style.opacity = "";
    this._shell.style.transform = "";
    const targetHeight = this._shell.offsetHeight;

    // 回到当前采样位置再展开，保证中途打断也不跳帧
    this._state = "restoring";
    this._shell.style.height = `${fromHeight}px`;
    this._shell.style.paddingBlock = `${fromPadTop} ${fromPadBottom}`;
    this._shell.style.opacity = fromHeight === 0 ? "0" : fromOpacity;
    this._shell.style.transform = fromHeight === 0 ? "translate3d(var(--_dir-shift), 0, 0)" : fromTransform;
    void this._shell.offsetHeight;

    this._shell.classList.add("is-restoring");
    this._shell.style.height = `${targetHeight}px`;
    this._shell.style.paddingBlock = "";
    this._shell.style.opacity = "1";
    this._shell.style.transform = "translate3d(0, 0, 0)";

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      this._clearPending();
      this._state = "idle";
      this._shell.classList.remove("is-restoring");
      this._shell.style.height = "";
      this._shell.style.opacity = "";
      this._shell.style.transform = "";
      this._shell.style.paddingBlock = "";
      this.dispatchEvent(new CustomEvent("dp-restored", { bubbles: true, composed: true }));
    };

    this._onEnd = (ev) => {
      if (ev.target === this._shell && ev.propertyName === "height") finish();
    };
    this._shell.addEventListener("transitionend", this._onEnd);
    this._timer = setTimeout(finish, this._readDurationMs() + 80);
    return true;
  }
}

if (!customElements.get("dp-collapsible-item")) {
  customElements.define("dp-collapsible-item", DpCollapsibleItem);
}
