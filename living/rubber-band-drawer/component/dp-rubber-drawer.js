// dp-rubber-drawer.js — 零依赖橡皮筋抽屉（原生 Web Component）
// 自写代码，随本仓库以 MIT 许可发布。交互思路参考公开帖子对「橡皮筋、手速、惯性」的描述，
// 未复制任何第三方源码、图片或文案。来源见同目录 README.md。
//
// 属性：
//   detents         露出高度列表，0~1 按容器比例，大于 1 按像素；第一个是收起态（默认 "26px,0.52,0.84"）
//                   可以写 0（完全收起）：把手移出视口，指针点不到，需用 snapTo() 或键盘重新打开
//   detent          当前档位序号（默认 1）
//   rubber          越界阻尼系数，越大越好拉（默认 0.55）
//   momentum        惯性衰减率，越接近 1 甩得越远（默认 0.998）
//   theme           "light" | "dark"
//   plain           对照模式：越界硬停、忽略手速、定时长过渡
//   reduced-motion  松手直接到位
//   handle-label    把手的无障碍名称
// 插槽：默认为背景内容，slot="sheet" 为抽屉内容
// 方法：snapTo(i)、fling(velocity)、getState()
// 事件：dp-drag（逐帧 {height, over, velocity, phase}）、dp-detent-change（{index, velocity, projected}）

const SKIRT = 80;
const BAND_SPAN = 0.35; // 阻尼参照长度（容器高度的比例），决定最多能拽出多远
const RESPONSE = 0.38; // 弹簧周期（秒）
const SLOP = 4;
const DEFAULT_DETENTS = "26px,0.52,0.84";

const STYLE = `
:host {
  display: block;
  position: relative;
  width: 100%;
  height: 380px;
  --_bg: var(--dp-surface-subtle, #f4f3f1);
  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #1d1c1a);
  --_muted: var(--dp-muted, #8a8883);
  --_line: var(--dp-line, rgba(29, 28, 26, 0.09));
  --_accent: var(--dp-accent, #2f6fce);
  --_radius: var(--dp-radius, 22px);
  --_scrim: var(--dp-scrim, rgba(20, 19, 17, 0.2));
  --_handle: color-mix(in srgb, var(--_muted) 34%, transparent);
  --_shadow: 0 -10px 28px -6px rgba(29, 28, 26, 0.14), 0 -1px 3px rgba(29, 28, 26, 0.05);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface-subtle, #161719);
  --_surface: var(--dp-surface, #232427);
  --_ink: var(--dp-ink, #efeeea);
  --_muted: var(--dp-muted, #98968f);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_accent: var(--dp-accent, #74a7f5);
  --_scrim: var(--dp-scrim, rgba(0, 0, 0, 0.52));
  --_shadow: 0 -12px 32px -6px rgba(0, 0, 0, 0.55);
}
* { box-sizing: border-box; }
.root {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 100%;
  overflow: hidden;
  overflow: clip; /* 0 档时聚焦视口外的把手，不让容器跟着滚动 */
  border-radius: inherit;
  background: var(--_bg);
  color: var(--_ink);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
}
.scrim { position: absolute; inset: 0; background: var(--_scrim); opacity: 0; pointer-events: none; }
.sheet {
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  display: flex;
  flex-direction: column;
  background: var(--_surface);
  border-radius: var(--_radius) var(--_radius) 0 0;
  box-shadow: 0 0 0 1px var(--_line), var(--_shadow);
  touch-action: none;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  will-change: transform;
}
.root[data-phase="dragging"] .sheet { cursor: grabbing; }
.handle {
  flex: none;
  display: grid;
  place-items: center;
  width: 100%;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: inherit;
  background: transparent;
  cursor: inherit;
  -webkit-tap-highlight-color: transparent;
}
.handle span {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: var(--_handle);
  transition: background-color 140ms ease, transform 140ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (hover: hover) and (pointer: fine) {
  .handle:hover span { background: var(--_muted); }
}
.root[data-phase="dragging"] .handle span { background: var(--_muted); transform: scaleX(1.18); }
.handle:focus-visible { outline: none; }
.handle:focus-visible span { outline: 2px solid var(--_accent); outline-offset: 4px; }
.content { min-height: 0; overflow: hidden; overscroll-behavior: contain; }
/* 只有最高档才交给原生滚动，其余位置整块都能拖 */
.root[data-top] .content { overflow-y: auto; touch-action: pan-y; cursor: auto; }
:host([reduced-motion]) .handle span { transition: none; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .handle span { transition: none; transform: none; }
}
`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class DpRubberDrawer extends HTMLElement {
  static observedAttributes = ["detents", "detent", "handle-label", "reduced-motion", "plain"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLE}</style>
      <div class="root" part="root" data-phase="rest">
        <slot></slot>
        <div class="scrim" part="scrim"></div>
        <div class="sheet" part="sheet">
          <button class="handle" part="handle" type="button"><span></span></button>
          <div class="content" part="content"><slot name="sheet"></slot></div>
        </div>
      </div>`;
    this._root = root.querySelector(".root");
    this._scrim = root.querySelector(".scrim");
    this._sheet = root.querySelector(".sheet");
    this._handle = root.querySelector(".handle");
    this._content = root.querySelector(".content");
    this._heights = [];
    this._h = 0;
    this._v = 0;
    this._index = 1;
    this._frame = 0;
    this._drag = null;
    this._mq = matchMedia("(prefers-reduced-motion: reduce)");

    this._sheet.addEventListener("pointerdown", (e) => this._down(e));
    this._sheet.addEventListener("pointermove", (e) => this._move(e));
    this._sheet.addEventListener("pointerup", (e) => this._up(e, false));
    this._sheet.addEventListener("pointercancel", (e) => this._up(e, true));
    this._sheet.addEventListener("lostpointercapture", (e) => { if (e.target === this._sheet) this._up(e, true); });
    this._handle.addEventListener("click", (e) => {
      if (e.detail === 0) this._cycle(); // 键盘触发；指针点击在 pointerup 里处理
    });
    this._handle.addEventListener("keydown", (e) => {
      const last = this._heights.length - 1;
      const to = { ArrowUp: this._index + 1, ArrowDown: this._index - 1, Home: last, End: 0, Escape: 0 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.snapTo(to);
    });
  }

  connectedCallback() {
    this._index = Number(this.getAttribute("detent") ?? 1) || 0;
    this._syncLabel();
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this);
    this._measure();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    this._drag = null;
    this._ro?.disconnect();
  }

  attributeChangedCallback(name, before, after) {
    if (before === after || !this.isConnected) return;
    if (name === "detents") this._measure();
    else if (name === "detent") this.snapTo(Number(after) || 0);
    else if (name === "handle-label") this._syncLabel();
    else if (this._reduced && this._frame) this.snapTo(this._index);
  }

  get _reduced() {
    return this._mq.matches || this.hasAttribute("reduced-motion");
  }

  get _plain() {
    return this.hasAttribute("plain");
  }

  _num(name, fallback, min, max) {
    const n = parseFloat(this.getAttribute(name));
    return Number.isFinite(n) ? clamp(n, min, max) : fallback;
  }

  _syncLabel() {
    this._handle.setAttribute("aria-label", this.getAttribute("handle-label") || "抽屉把手：上下方向键换档，Esc 收起");
  }

  _measure() {
    const box = this._root.clientHeight;
    if (!box) return;
    this._box = box;
    const list = (this.getAttribute("detents") || DEFAULT_DETENTS)
      .split(",")
      .map((s) => parseFloat(s))
      .filter((n) => Number.isFinite(n) && n >= 0)
      .map((n) => Math.round(Math.min(n <= 1 ? n * box : n, box)))
      .sort((a, b) => a - b);
    const stops = [...new Set(list)]; // 重复档位会让遮罩插值分母为 0
    this._heights = stops.length > 1 ? stops : [26, Math.round(box * 0.6)];
    this._index = clamp(this._index, 0, this._heights.length - 1);
    this._sheet.style.height = `${this._heights.at(-1) + SKIRT}px`;
    this._content.style.height = `${this._heights.at(-1) - 26}px`;
    if (!this._drag) this._settle();
  }

  // —— 橡皮筋：越界量 x 映射为 y，越拉越沉，永远超不过 d ——
  _band(x) {
    const c = this._num("rubber", 0.55, 0.05, 1);
    const d = this._box * BAND_SPAN;
    return (x * d * c) / (d + c * x);
  }

  _unband(y) {
    const c = this._num("rubber", 0.55, 0.05, 1);
    const d = this._box * BAND_SPAN;
    return (y * d) / (c * Math.max(1, d - y));
  }

  _shape(raw) {
    const lo = this._heights[0];
    const hi = this._heights.at(-1);
    if (this._plain) return clamp(raw, lo, hi);
    if (raw > hi) return hi + this._band(raw - hi);
    if (raw < lo) return lo - this._band(lo - raw);
    return raw;
  }

  _unshape(h) {
    const lo = this._heights[0];
    const hi = this._heights.at(-1);
    if (h > hi) return hi + this._unband(h - hi);
    if (h < lo) return lo - this._unband(lo - h);
    return h;
  }

  _down(e) {
    if (this._drag || e.button !== 0 || !this._heights.length) return;
    const path = e.composedPath();
    const onHandle = path.includes(this._handle);
    if (!onHandle) {
      if (path.some((n) => n.matches?.("a,button,input,textarea,select,[data-no-drag]"))) return;
      if (this._root.hasAttribute("data-top") && path.includes(this._content)) return;
    }
    // 回弹途中接住：从眼前的位置继续，不跳
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    // plain 走 CSS 过渡：关掉过渡前先量，否则量到的是终点；量完把画面定在原处
    if (this._plain) this._h = this._box - (this._sheet.getBoundingClientRect().top - this._root.getBoundingClientRect().top) / this._scale();
    this._sheet.style.transition = this._scrim.style.transition = "none";
    if (this._plain) this._paint();
    this._drag = {
      id: e.pointerId,
      y: e.clientY,
      raw: this._unshape(this._h),
      scale: this._scale(),
      moved: false,
      onHandle,
      samples: [[e.timeStamp, e.clientY]],
    };
    this._v = 0;
    // 内容区要等确认是拖动才接管指针，否则里面的列表行、勾选框点不到
    if (onHandle) this._sheet.setPointerCapture?.(e.pointerId);
    else {
      const end = new AbortController();
      const done = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        end.abort();
        this._up(ev, ev.type === "pointercancel");
      };
      window.addEventListener("pointerup", done, { signal: end.signal });
      window.addEventListener("pointercancel", done, { signal: end.signal });
    }
    this._root.dataset.phase = "dragging";
    this._root.removeAttribute("data-top");
    this._emit("dragging");
  }

  _scale() {
    return this._root.getBoundingClientRect().height / this._root.offsetHeight || 1;
  }

  _move(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const dy = (d.y - e.clientY) / d.scale;
    if (Math.abs(dy) > SLOP && !d.moved) {
      d.moved = true;
      if (!d.onHandle) this._sheet.setPointerCapture?.(e.pointerId);
    }
    d.samples.push([e.timeStamp, e.clientY]);
    while (d.samples.length > 2 && e.timeStamp - d.samples[0][0] > 90) d.samples.shift();
    this._v = this._velocity(d, e.timeStamp);
    this._h = this._shape(d.raw + dy);
    this._paint();
    this._emit("dragging");
  }

  // 最近约 90ms 的平均手速（px/s，向上为正）；停住超过 80ms 视为没甩
  _velocity(d, now) {
    const a = d.samples[0];
    const b = d.samples.at(-1);
    if (now - b[0] > 80 || b[0] - a[0] < 8) return 0;
    return clamp(((a[1] - b[1]) / d.scale / (b[0] - a[0])) * 1000, -6000, 6000);
  }

  _up(e, cancelled) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = null;
    if (!cancelled && d.onHandle && !d.moved) return this._cycle();
    this._release(cancelled ? 0 : this._velocity(d, e.timeStamp));
  }

  _release(velocity) {
    const rate = this._num("momentum", 0.998, 0.98, 0.999);
    const v = this._plain ? 0 : velocity;
    const projected = this._h + (v / 1000) * (rate / (1 - rate));
    let index = 0;
    this._heights.forEach((h, i) => {
      if (Math.abs(h - projected) < Math.abs(this._heights[index] - projected)) index = i;
    });
    // 越界区里画面走得比手慢，交给弹簧的初速度按同一斜率折算
    let slope = 1;
    const over = Math.max(this._h - this._heights.at(-1), this._heights[0] - this._h, 0);
    if (over > 0) {
      const c = this._num("rubber", 0.55, 0.05, 1);
      slope = c * (1 - Math.min(1, over / (this._box * BAND_SPAN))) ** 2;
    }
    this._index = index;
    this._v = v * slope;
    this.dispatchEvent(new CustomEvent("dp-detent-change", { bubbles: true, composed: true, detail: { index, velocity, projected } }));
    this._settle();
  }

  snapTo(index) {
    const next = clamp(Math.round(index), 0, this._heights.length - 1);
    this._drag = null;
    const changed = next !== this._index;
    this._index = next;
    if (changed) this.dispatchEvent(new CustomEvent("dp-detent-change", { bubbles: true, composed: true, detail: { index: next, velocity: 0, projected: this._heights[next] } }));
    this._settle();
  }

  /** 模拟一次松手：速度单位 px/s，向上为正 */
  fling(velocity) {
    cancelAnimationFrame(this._frame);
    this._drag = null;
    this._release(velocity);
  }

  getState() {
    return { index: this._index, height: this._h, velocity: this._v, detents: [...this._heights] };
  }

  _cycle() {
    this._v = 0;
    this.snapTo(this._index >= this._heights.length - 1 ? 0 : this._index + 1);
  }

  _settle() {
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    const target = this._heights[this._index];
    this._root.dataset.phase = "settling";
    this._root.removeAttribute("data-top");
    this._handle.setAttribute("aria-expanded", String(this._index > 0));
    this._content.inert = this._index === 0;
    if (this._index < this._heights.length - 1) this._content.scrollTop = 0;

    if (this._plain || this._reduced) {
      const t = this._reduced ? "none" : "transform 300ms ease-out";
      this._sheet.style.transition = t;
      this._scrim.style.transition = this._reduced ? "none" : "opacity 300ms ease-out";
      this._h = target;
      this._v = 0;
      this._paint();
      return this._rest();
    }

    this._sheet.style.transition = this._scrim.style.transition = "none";
    const w = (2 * Math.PI) / RESPONSE;
    // 带着手速的松手允许轻微回弹，慢放和点按则稳稳停住
    const zeta = Math.abs(this._v) > 350 ? 0.8 : 1;
    let last = performance.now();
    const step = (now) => {
      let dt = clamp((now - last) / 1000, 0, 0.064);
      last = now;
      while (dt > 0) {
        const s = Math.min(dt, 0.004);
        this._v += (-w * w * (this._h - target) - 2 * zeta * w * this._v) * s;
        this._h += this._v * s;
        dt -= s;
      }
      if (Math.abs(this._h - target) < 0.3 && Math.abs(this._v) < 6) {
        this._frame = 0;
        this._h = target;
        this._v = 0;
        this._paint();
        return this._rest();
      }
      this._paint();
      this._emit("settling");
      this._frame = requestAnimationFrame(step);
    };
    this._frame = requestAnimationFrame(step);
  }

  _rest() {
    this._root.dataset.phase = "rest";
    this._root.toggleAttribute("data-top", this._index === this._heights.length - 1);
    this._emit("rest");
  }

  _paint() {
    this._sheet.style.transform = `translate3d(0, ${-this._h}px, 0)`;
    const [lo, mid] = this._heights;
    this._scrim.style.opacity = clamp((this._h - lo) / (mid - lo), 0, 1).toFixed(3);
  }

  _emit(phase) {
    const lo = this._heights[0];
    const hi = this._heights.at(-1);
    const over = this._h > hi ? this._h - hi : this._h < lo ? this._h - lo : 0;
    this.dispatchEvent(new CustomEvent("dp-drag", { bubbles: true, composed: true, detail: { height: this._h, over, velocity: this._v, phase, index: this._index } }));
  }
}

if (!customElements.get("dp-rubber-drawer")) customElements.define("dp-rubber-drawer", DpRubberDrawer);
