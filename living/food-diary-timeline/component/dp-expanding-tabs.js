// dp-expanding-tabs.js — 零依赖原生自定义组件（撑开分段控件）
// 选中段按弹簧曲线撑开并露出文字标签，其余段折叠为图标；
// 滑块（胶囊或底条）逐帧追踪选中段的真实 offsetLeft 与 offsetWidth，与回弹同步落定。
//
// 属性：
//   items:           选项卡 JSON 数组 [{ id, label, icon }]（也可设 JS 属性 el.items）
//   value:           当前选中项 id（或索引）
//   variant:         "pill" | "underline"  （默认 pill：胶囊浮滑；underline：极简底条）
//   size:            "sm" | "md"           （默认 md：50px 高；sm：42px 高）
//   theme:           "light" | "dark"      （默认 light）
//   duration:        撑开与滑动时长，默认 320ms （同步 --tab-dur）
//   bounce:          弹簧曲线回弹系数，默认 1.2  （同步 --tab-bounce）
//   collapsed-width: 未选段宽度，默认 49px      （同步 --tab-w）
//   reduced-motion:  减弱动效（布尔属性）
//
// 方法：select(idOrIndex, opts)、measure()
// 事件：dp-tab-change（detail: { id, index, item }）

const STYLE = `
:host {
  display: block;
  width: 100%;
  --_dur: var(--tab-dur, 320ms);
  --_bounce: var(--tab-bounce, 1.2);
  --_tab-w-default: 49px;
  --_tab-w: var(--tab-w, var(--_tab-w-default));
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_h: 50px;
  --_pad: 3px;
  --_radius: var(--dp-radius, 16px);
  --_item-radius: calc(var(--_radius) - 3px);
  --_font-size: 14.5px;
  --_icon-size: 20px;

  --_accent: var(--tab-accent, var(--dp-accent, #2558e8));
  --_track: var(--dp-surface-subtle, #eceef3);
  --_knob-bg: var(--dp-surface, #ffffff);
  --_knob-shadow:
    0 0 0 0.5px var(--dp-line, rgba(40, 50, 80, 0.08)),
    0 1px 3px rgba(40, 50, 80, 0.10),
    0 4px 10px -4px rgba(40, 50, 80, 0.12);
  --_icon: var(--dp-muted, #6b7280);
  --_ink-hover: var(--dp-ink, #3d3d3a);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.10));
}

:host([size="sm"]) {
  --_h: 42px;
  --_radius: var(--dp-radius, 13px);
  --_item-radius: calc(var(--_radius) - 3px);
  --_font-size: 13.5px;
  --_icon-size: 17px;
  --_tab-w-default: 40px;
}

:host([theme="dark"]) {
  --_accent: var(--tab-accent, var(--dp-accent, #5b8cff));
  --_track: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --_knob-bg: var(--dp-surface, #2c2f38);
  --_knob-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 2px 6px rgba(0, 0, 0, 0.42),
    0 6px 14px -4px rgba(0, 0, 0, 0.48);
  --_icon: var(--dp-muted, #8b8b85);
  --_ink-hover: var(--dp-ink, #d8d8d2);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
}

* { box-sizing: border-box; }

.tabs {
  position: relative;
  display: flex;
  align-items: center;
  height: var(--_h);
  padding: var(--_pad);
  border-radius: var(--_radius);
  background: var(--_track);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  transition: background-color 180ms var(--_ease-out);
}

:host([variant="underline"]) .tabs {
  padding: 0 0 4px;
  border-radius: 0;
  background: transparent;
  box-shadow: inset 0 -1px 0 var(--_hair);
}

.knob {
  position: absolute;
  top: var(--_pad);
  left: 0;
  height: calc(var(--_h) - var(--_pad) * 2);
  width: 0;
  border-radius: var(--_item-radius);
  background: var(--_knob-bg);
  box-shadow: var(--_knob-shadow);
  pointer-events: none;
  will-change: transform, width;
  transition: background-color 180ms var(--_ease-out), box-shadow 180ms var(--_ease-out);
}

:host([variant="underline"]) .knob {
  top: auto;
  bottom: 0;
  height: 2.5px;
  border-radius: 999px;
  background: var(--_accent);
  box-shadow: none;
}

.tab {
  position: relative;
  z-index: 1;
  min-width: 0;
  height: calc(var(--_h) - var(--_pad) * 2);
  flex: 0 0 var(--_eff-w, var(--_tab-w));
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: var(--_item-radius);
  background: none;
  padding: 0 6px;
  color: var(--_icon);
  cursor: pointer;
  font-family: inherit;
  font-size: var(--_font-size);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.01em;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition:
    flex-basis var(--_dur) cubic-bezier(0.22, var(--_bounce), 0.36, 1),
    color 200ms var(--_ease-out);
}

.tab.on {
  flex-basis: calc(100% - var(--_inactive-count, 4) * var(--_eff-w, var(--_tab-w)));
  color: var(--_accent);
}

@media (hover: hover) and (pointer: fine) {
  .tab:not(.on):hover {
    color: var(--_ink-hover);
  }
}

.ico {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: var(--_icon-size);
  height: var(--_icon-size);
  transition: transform 120ms var(--_ease-out);
}

.ico svg {
  width: 100%;
  height: 100%;
  display: block;
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .tab:active .ico {
    transform: scale(0.9);
  }
}

.tab:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: -2px;
}

.lab {
  max-width: 0;
  opacity: 0;
  margin-left: 0;
  white-space: nowrap;
  overflow: hidden;
  transition:
    max-width var(--_dur) var(--_ease-out),
    margin-left var(--_dur) var(--_ease-out),
    opacity 110ms var(--_ease-out);
}

.tab.on .lab {
  max-width: 5em;
  opacity: 1;
  margin-left: 7px;
  transition:
    max-width var(--_dur) var(--_ease-out),
    margin-left var(--_dur) var(--_ease-out),
    opacity 200ms var(--_ease-out) 60ms;
}

:host([reduced-motion]) .tab,
:host([reduced-motion]) .lab,
:host([reduced-motion]) .tab.on .lab,
:host([reduced-motion]) .ico {
  transition-duration: 0s !important;
  transition-delay: 0s !important;
}

@media (prefers-reduced-motion: reduce) {
  .tab,
  .lab,
  .tab.on .lab,
  .ico {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }
}
`;

function parseCssMs(raw, fallback = 320) {
  if (!raw) return fallback;
  const s = String(raw).trim();
  const n = parseFloat(s);
  if (Number.isNaN(n)) return fallback;
  return s.endsWith("ms") ? n : s.endsWith("s") ? n * 1000 : n;
}

function parseSvgSafe(markup) {
  if (!markup || typeof markup !== "string") return null;
  try {
    const doc = new DOMParser().parseFromString(markup.trim(), "text/html");
    const svg = doc.querySelector("svg");
    if (!svg) return null;
    svg.querySelectorAll("script, foreignObject").forEach((n) => n.remove());
    const walk = (el) => {
      for (const attr of [...el.attributes]) {
        if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
      }
      for (const child of el.children) walk(child);
    };
    walk(svg);
    svg.setAttribute("aria-hidden", "true");
    return document.importNode(svg, true);
  } catch {
    return null;
  }
}

export class DpExpandingTabs extends HTMLElement {
  static observedAttributes = [
    "items",
    "value",
    "variant",
    "size",
    "theme",
    "duration",
    "bounce",
    "collapsed-width",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._items = [];
    this._buttons = [];
    this._activeIndex = 0;
    this._kx = 0;
    this._kw = 0;
    this._raf = 0;
    this._mounted = false;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="tabs" part="track" role="tablist" aria-label="视图切换">
        <span class="knob" part="thumb" aria-hidden="true"></span>
      </div>
    `;
    this._tabsEl = root.querySelector(".tabs");
    this._knobEl = root.querySelector(".knob");

    this._tabsEl.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("button.tab");
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      if (idx !== this._activeIndex) this.select(idx, { emit: true });
    });

    this._tabsEl.addEventListener("keydown", (e) => {
      const len = this._buttons.length;
      if (!len) return;
      const map = {
        ArrowRight: this._activeIndex + 1,
        ArrowLeft: this._activeIndex - 1,
        Home: 0,
        End: len - 1,
      };
      if (!(e.key in map)) return;
      e.preventDefault();
      const target = (map[e.key] + len) % len;
      this.select(target, { focus: true, emit: true });
    });

    this._ro = new ResizeObserver(() => {
      if (!this._raf || this._isReduced) this.measure();
    });

    this._tabsEl.addEventListener("transitionend", (e) => {
      if (e.propertyName === "flex-basis" && !this._raf) {
        this.measure();
      }
    });
  }

  get items() {
    return this._items;
  }
  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this._render();
  }

  get value() {
    return this._items[this._activeIndex]?.id ?? String(this._activeIndex);
  }
  set value(val) {
    this.setAttribute("value", String(val));
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._items.length) {
      try {
        const parsed = JSON.parse(script.textContent);
        if (Array.isArray(parsed)) this._items = parsed;
      } catch {}
    }
    this._syncProps();
    this._ro.observe(this._tabsEl);
    this._render();
    document.fonts?.ready?.then(() => {
      if (!this._raf) this.measure();
    });
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._ro.disconnect();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "items" && newVal) {
      try {
        this._items = JSON.parse(newVal);
      } catch {}
      if (this.isConnected) this._render();
      return;
    }
    this._syncProps();
    if (name === "value" && this._buttons.length) {
      const idx = this._resolveIndex(newVal);
      if (idx !== -1 && idx !== this._activeIndex) {
        this._applySelection(idx, { animate: this._mounted, focus: false, emit: false });
      }
      return;
    }
    if ((name === "variant" || name === "size" || name === "collapsed-width") && this._buttons.length) {
      const activeBtn = this._buttons[this._activeIndex];
      if (activeBtn) this._follow(activeBtn);
    }
  }

  _resolveIndex(idOrIndex) {
    if (!this._items.length) return -1;
    if (typeof idOrIndex === "number" && Number.isInteger(idOrIndex)) {
      return idOrIndex >= 0 && idOrIndex < this._items.length ? idOrIndex : -1;
    }
    const str = String(idOrIndex ?? "");
    const byId = this._items.findIndex((it) => String(it.id ?? "") === str);
    if (byId !== -1) return byId;
    const asNum = Number(str);
    if (Number.isInteger(asNum) && asNum >= 0 && asNum < this._items.length) return asNum;
    return -1;
  }

  _syncProps() {
    const map = [
      ["duration", "--tab-dur", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["bounce", "--tab-bounce", (v) => v],
      ["collapsed-width", "--tab-w", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}px` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }

  _render() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._buttons.forEach((b) => b.remove());
    this._buttons = [];

    const count = this._items.length;
    const inactive = Math.max(0, count - 1);
    this._tabsEl.style.setProperty("--_inactive-count", String(inactive));
    if (inactive > 0) {
      this._tabsEl.style.setProperty(
        "--_eff-w",
        `min(var(--_tab-w), calc((100% - 88px) / ${inactive}))`
      );
    } else {
      this._tabsEl.style.removeProperty("--_eff-w");
    }

    if (!count) return;

    const initialVal = this.getAttribute("value");
    const resolved = initialVal !== null ? this._resolveIndex(initialVal) : 0;
    this._activeIndex = resolved !== -1 ? resolved : 0;

    this._items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab";
      btn.part.add("tab");
      btn.setAttribute("role", "tab");
      btn.dataset.idx = String(idx);
      btn.setAttribute("aria-label", item.label ?? `选项 ${idx + 1}`);

      const ico = document.createElement("span");
      ico.className = "ico";
      ico.setAttribute("aria-hidden", "true");
      const svg = parseSvgSafe(item.icon);
      if (svg) ico.append(svg);

      const lab = document.createElement("span");
      lab.className = "lab";
      lab.textContent = item.label ?? "";

      btn.append(ico, lab);
      this._tabsEl.append(btn);
      this._buttons.push(btn);
    });

    this._applySelection(this._activeIndex, { animate: false, focus: false, emit: false });
    this._mounted = true;
  }

  _place(x, w) {
    this._kx = x;
    this._kw = w;
    this._knobEl.style.transform = `translateX(${x}px)`;
    this._knobEl.style.width = `${w}px`;
  }

  _liveRect(btn) {
    return [btn.offsetLeft, btn.offsetWidth];
  }

  _currentDuration() {
    const raw = getComputedStyle(this._tabsEl).getPropertyValue("--_dur");
    return parseCssMs(raw, 320);
  }

  _follow(btn) {
    cancelAnimationFrame(this._raf);
    const d = this._currentDuration();
    if (this._isReduced || d <= 0) {
      this._raf = 0;
      requestAnimationFrame(() => this._place(...this._liveRect(btn)));
      return;
    }
    const x0 = this._kx;
    const w0 = this._kw;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / d);
      const e = 1 - Math.pow(1 - t, 4);
      const [x, w] = this._liveRect(btn);
      this._place(x0 + (x - x0) * e, w0 + (w - w0) * e);
      if (now - t0 < d + 90) {
        this._raf = requestAnimationFrame(step);
      } else {
        this._place(...this._liveRect(btn));
        this._raf = 0;
      }
    };
    this._raf = requestAnimationFrame(step);
  }

  _applySelection(idx, { animate = true, focus = false, emit = false } = {}) {
    if (idx < 0 || idx >= this._buttons.length) return;
    this._activeIndex = idx;
    this._buttons.forEach((btn, i) => {
      const on = i === idx;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
    });

    const activeBtn = this._buttons[idx];
    const item = this._items[idx];
    const id = item?.id ?? String(idx);
    if (this.getAttribute("value") !== String(id)) {
      this.setAttribute("value", String(id));
    }

    if (focus) activeBtn.focus();

    if (animate) {
      this._follow(activeBtn);
    } else {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._place(...this._liveRect(activeBtn));
      requestAnimationFrame(() => {
        if (!this._raf) this._place(...this._liveRect(activeBtn));
      });
    }

    if (emit) {
      this.dispatchEvent(
        new CustomEvent("dp-tab-change", {
          bubbles: true,
          composed: true,
          detail: { id, index: idx, item },
        })
      );
    }
  }

  select(idOrIndex, { focus = false, emit = true } = {}) {
    const idx = this._resolveIndex(idOrIndex);
    if (idx === -1) return;
    this._applySelection(idx, { animate: true, focus, emit });
  }

  measure() {
    const activeBtn = this._buttons[this._activeIndex];
    if (!activeBtn) return;
    this._place(...this._liveRect(activeBtn));
  }
}

if (!customElements.get("dp-expanding-tabs")) {
  customElements.define("dp-expanding-tabs", DpExpandingTabs);
}
