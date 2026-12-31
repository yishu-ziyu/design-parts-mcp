/*!
 * dp-sketch.js — 手绘抖动笔触盖在原生控件上（零依赖原生 Web Component）
 *
 * 衍生自 drawably（https://github.com/danielwh2/drawably）的 src/rough.ts、src/controls.ts 与 style.css：
 * 抖点 + 中点二次曲线平滑、轮廓双描、三帧轮换、悬停换种子，数值沿用原版。
 *
 * MIT License
 *
 * Copyright (c) 2026 Daniel Belyi
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
/*
 * 用法：<dp-sketch variant="solid"><button>完成</button></dp-sketch>
 * 种类按子元素自动判断：button / checkbox / radio / toggle（checkbox + role="switch"）/ range /
 * input / textarea / select / hr。无原生控件时用 kind="card|underline|highlight|circle|arrow"。
 *
 * 属性：kind、variant(outline|solid|scribble)、tone(neutral|danger)、state(loading|error|success)、
 *       roughness(1)、boil(0.3，0 为不抖)、weight(2)、seed(固定后悬停不换笔)、radius、
 *       theme("dark")、reduced-motion
 * 方法：resketch(seed?)、refresh()（脚本直接改 checked / value 后调用）
 * 主题变量：--dp-accent --dp-ink --dp-muted --dp-line --dp-surface --dp-surface-subtle --dp-radius --dp-font
 */

const STYLE = `
:host {
  --_pen: var(--dp-accent, #2724d1);
  --_ink: var(--dp-ink, #1c1b19);
  --_muted: var(--dp-muted, #6e675f);
  --_line: var(--dp-line, rgba(28, 27, 25, .2));
  --_paper: var(--dp-surface, #fffdf8);
  --_well: var(--dp-surface-subtle, transparent);
  --_error: var(--dp-error, #c92a27);
  --_success: var(--dp-success, #1d7f43);
  --_ease: cubic-bezier(.2, 0, 0, 1);
  position: relative;
  isolation: isolate;
  display: inline-grid;
  vertical-align: middle;
  color: var(--_ink);
  font-family: var(--dp-font, "Chalkboard SE", "Comic Neue", "Hannotate SC", "PingFang SC", system-ui, sans-serif);
  font-weight: 300;
  border-radius: var(--dp-radius, 8px);
  -webkit-tap-highlight-color: transparent;
}
:host([theme="dark"]) {
  --_pen: var(--dp-accent, #9a98ff);
  --_ink: var(--dp-ink, #efebe3);
  --_muted: var(--dp-muted, #aaa297);
  --_line: var(--dp-line, rgba(239, 235, 227, .24));
  --_paper: var(--dp-surface, #1d1c1a);
  --_error: var(--dp-error, #ff7a72);
  --_success: var(--dp-success, #5fd08a);
}
:host([hidden]) { display: none; }
:host([tone="neutral"]) { --_pen: var(--_muted); }
:host([tone="danger"]) { --_pen: var(--_error); }
:host([state="error"]) { --_pen: var(--_error); }
:host([state="success"]) { --_pen: var(--_success); }

svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: -1; }
path { fill: none; stroke: var(--_pen); stroke-width: var(--_w, 2); stroke-linecap: round; stroke-linejoin: round; }
.blob { fill: var(--_pen); stroke-width: calc(var(--_w, 2) * 2); }
.scribble { stroke-width: 1.5; opacity: .32; }
.paper { stroke: none; fill: var(--_well); }
.focus { visibility: hidden; stroke-width: 1.5; }
svg[data-focus] .focus { visibility: visible; }
.outline { transition: stroke-width 120ms ease, fill 120ms ease; }

::slotted(*) { font: inherit; }

/* 按钮 */
:host([data-kind="button"]) { color: var(--_pen); transition: transform 120ms ease, opacity 120ms ease; }
:host([data-kind="button"][variant="solid"]) { color: var(--_paper); }
::slotted(button) {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 39px; margin: 0; padding: 6px 16px; border: 0; background: none;
  color: var(--_pen); cursor: pointer; outline: none !important; font-size: 16px;
}
:host([variant="solid"]) ::slotted(button) { color: var(--_paper); }
:host([variant="scribble"]) ::slotted(button) { font-weight: 700; }
:host([data-kind="button"]:active) { transform: translateY(1px) scale(.98); }
:host([data-kind="button"]:active) .outline { stroke-width: calc(var(--_w, 2) * 1.4); }
:host([state="loading"]) { opacity: .6; }
:host([state="loading"]) ::slotted(button) { cursor: progress; }
:host([data-disabled]) { opacity: .45; }
::slotted(:disabled) { cursor: not-allowed !important; }

/* 勾选 / 单选 / 开关 / 滑块：原生控件透明铺满，交互与语义全部保留 */
:host([data-kind="checkbox"]), :host([data-kind="radio"]) { width: 23px; height: 23px; flex: none; }
:host([data-kind="toggle"]) { width: 44px; height: 24px; flex: none; }
:host([data-kind="range"]) { width: 200px; height: 28px; }
:host([data-kind="checkbox"]) ::slotted(input),
:host([data-kind="radio"]) ::slotted(input),
:host([data-kind="toggle"]) ::slotted(input),
:host([data-kind="range"]) ::slotted(input) {
  position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer;
}
:host([data-kind="range"]) ::slotted(input) { touch-action: pan-y; }
.check { stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset 240ms var(--_ease), opacity 0s 240ms; }
svg[data-checked] .check { stroke-dashoffset: 0; opacity: 1; transition: stroke-dashoffset 240ms var(--_ease); }
.dot { fill: var(--_pen); visibility: hidden; transform: scale(.5); transform-box: fill-box; transform-origin: center; transition: transform 160ms var(--_ease); }
svg[data-checked] .dot { visibility: visible; transform: none; }
.knob { transition: transform 160ms var(--_ease); }
svg[data-kind="range"] .knob { transition: none; }
svg[data-kind="toggle"][data-checked] .knob { transform: translateX(20px); }
svg[data-kind="toggle"][data-checked] .outline { fill: color-mix(in srgb, var(--_pen) 16%, transparent); }
.rail { stroke: var(--_line); }
.run { stroke-width: calc(var(--_w, 2) * 2); }

/* 文本框与下拉框 */
:host([data-kind="input"]), :host([data-kind="textarea"]), :host([data-kind="select"]) { min-width: 0; border-radius: var(--dp-radius, 6px); }
::slotted(input:not([type="checkbox"]):not([type="radio"]):not([type="range"])), ::slotted(textarea), ::slotted(select) {
  box-sizing: border-box; width: 100%; min-height: 45px; margin: 0; padding: 8px 14px;
  border: 0; background: none; color: var(--_ink); outline: none !important; font-size: 16px;
}
::slotted(textarea) { display: block; resize: vertical; min-height: 64px; }
::slotted(select) { appearance: none; -webkit-appearance: none; padding-right: 36px; cursor: pointer; }

/* 版面标记 */
:host([data-kind="card"]) { display: grid; padding: 16px; }
:host([data-kind="divider"]) { display: block; height: 10px; }
::slotted(hr) { border: 0; margin: 0; height: 10px; }
:host([data-kind="underline"]), :host([data-kind="highlight"]), :host([data-kind="circle"]) { display: inline-block; vertical-align: baseline; }
:host([data-kind="arrow"]) { width: 40px; height: 64px; }
:host([data-kind="underline"]) path, :host([data-kind="circle"]) path { stroke-width: 1.5; }
.wash { stroke-width: 6; stroke-opacity: .28; }

@media (forced-colors: active) {
  :host(:focus-within) { outline: 2px solid CanvasText; outline-offset: 2px; }
}
@media (hover: hover) and (pointer: fine) {
  :host([data-kind="button"]:hover:not([data-disabled]):not([state="loading"]):not(:active)) { transform: translateY(-1px); }
  :host([data-kind="button"]:not([variant="solid"]):not([data-disabled]):hover) .outline { fill: color-mix(in srgb, var(--_pen) 10%, transparent); }
}
:host([reduced-motion]), :host([reduced-motion]) * { transition: none !important; }
:host([reduced-motion][data-kind="button"]) { transform: none !important; }
@media (prefers-reduced-motion: reduce) {
  :host, * { transition: none !important; }
  :host([data-kind="button"]) { transform: none !important; }
}
`;

/* ---------- 笔触几何（衍生自 drawably src/rough.ts） ---------- */

const STEP = 8;
const INSET = 3;
const TAU = Math.PI * 2;

function mulberry32(a) {
  return () => {
    let t = (a = (a + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const line = (x1, y1, x2, y2, step = STEP) => {
  const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
  return Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
};
const arc = (cx, cy, rx, ry, a0, a1, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

function roundRect(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const q = Math.PI / 2;
  return [
    ...line(x + r, y, x + w - r, y), ...arc(x + w - r, y + r, r, r, -q, 0, 4),
    ...line(x + w, y + r, x + w, y + h - r), ...arc(x + w - r, y + h - r, r, r, 0, q, 4),
    ...line(x + w - r, y + h, x + r, y + h), ...arc(x + r, y + h - r, r, r, q, 2 * q, 4),
    ...line(x, y + h - r, x, y + r), ...arc(x + r, y + r, r, r, 2 * q, 3 * q, 4),
  ];
}
function ellipse(cx, cy, rx, ry) {
  const n = Math.max(8, Math.ceil((Math.PI * (rx + ry)) / STEP));
  return arc(cx, cy, rx, ry, 0, TAU, n).slice(0, -1);
}
function scribblePoints(x, y, w, h, gap = 6) {
  const pts = [];
  let flip = false;
  for (let t = gap; t < w + h; t += gap) {
    const a = [x + Math.max(0, t - h), y + Math.min(t, h)];
    const b = [x + Math.min(t, w), y + Math.max(0, t - w)];
    pts.push(...(flip ? [b, a] : [a, b]));
    flip = !flip;
  }
  return pts;
}

const jitter = (pts, rand, amp) => pts.map(([x, y]) => [x + (rand() * 2 - 1) * amp, y + (rand() * 2 - 1) * amp]);
const xy = (p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
function toPath(p, close) {
  if (p.length < 2) return "";
  let d = `M${xy(p[0])}`;
  for (let i = 1; i < p.length - 1; i++) {
    d += `Q${xy(p[i])} ${xy([(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2])}`;
  }
  d += `L${xy(p[p.length - 1])}`;
  return close ? d + "Z" : d;
}

/* 一个形状描两遍（第二遍抖得更开）；细节只描一遍。boil 是在同一张底稿上的逐帧微扰 */
function stroke(shape, o, frame) {
  const rand = mulberry32(o.seed);
  const pass = (amp) => {
    let p = jitter(shape.pts, rand, amp * o.roughness);
    if (o.boil) p = jitter(p, mulberry32(o.seed + (frame + 1) * 7919), o.boil);
    return toPath(p, shape.close);
  };
  if (shape.single) return pass(1.2);
  return pass(1.5) + pass(2.1);
}

/* ---------- 各种类的图层 ---------- */

const closed = (cls, pts) => ({ cls, pts, close: true });
const open = (cls, pts) => ({ cls, pts });
const detail = (cls, pts) => ({ cls, pts, single: true });

function layers(kind, w, h, radius, variant, value) {
  const rect = (r, cls = "outline") => closed(cls, roundRect(INSET, INSET, w - 2 * INSET, h - 2 * INSET, r));
  const focusRect = (r) => closed("focus", roundRect(-1, -1, w + 2, h + 2, r));
  const ring = (cls, cx, cy, r) => closed(cls, ellipse(cx, cy, r, r));
  switch (kind) {
    case "button": {
      const r = radius ?? 8;
      const list = [];
      if (variant === "solid") list.push(rect(r, "blob"));
      if (variant === "scribble") list.push(detail("scribble", scribblePoints(INSET + 2, INSET + 2, w - 10, h - 10)));
      list.push(rect(r), focusRect(r + 2));
      return list;
    }
    case "checkbox": {
      const r = radius ?? 5;
      const x = w * 0.24, y = h * 0.2, cw = w * 0.52, ch = h * 0.5, cx = x + cw * 0.35;
      return [rect(r), detail("check", [...line(x, y + ch * 0.6, cx, y + ch, 4), ...line(cx, y + ch, x + cw, y, 4)]), focusRect(r + 2)];
    }
    case "radio":
      return [
        ring("outline", w / 2, h / 2, Math.min(w, h) / 2 - INSET),
        ring("blob dot", w / 2, h / 2, Math.min(w, h) * 0.18),
        ring("focus", w / 2, h / 2, Math.min(w, h) / 2 + 1),
      ];
    case "toggle":
      return [rect((h - 2 * INSET) / 2), ring("blob knob", h / 2, h / 2, h / 2 - INSET - 3), focusRect(12)];
    case "range": {
      const r = 8;
      const x = r + (w - 2 * r) * value;
      return [
        open("rail", line(r - 4, h / 2, w - r + 4, h / 2)),
        open("run", line(r - 4, h / 2, Math.max(r - 3, x), h / 2)),
        ring("blob knob", x, h / 2, r - 1.5),
        focusRect(radius ?? 8),
      ];
    }
    case "input":
    case "textarea":
      return [rect(radius ?? 6, "paper"), rect(radius ?? 6), focusRect((radius ?? 6) + 2)];
    case "select": {
      const x = w - 24, y = h / 2;
      return [
        rect(radius ?? 6, "paper"), rect(radius ?? 6),
        detail("chevron", [...line(x, y - 3, x + 6, y + 3, 4), ...line(x + 6, y + 3, x + 12, y - 3, 4)]),
        focusRect((radius ?? 6) + 2),
      ];
    }
    case "divider":
      return [open("outline", line(2, h / 2, w - 2, h / 2))];
    case "underline":
      return [open("outline", line(1, h - 1, w - 1, h - 1))];
    case "highlight":
      return [detail("wash", scribblePoints(0, h * 0.14, w, h * 0.74))];
    case "circle":
      return [closed("outline", ellipse(w / 2, h / 2, w / 2 + 8, h / 2 + 3))];
    case "arrow": {
      const x1 = w - 6, y1 = 3, x2 = 8, y2 = h - 4;
      const a = Math.atan2(y2 - y1, x2 - x1);
      const wing = (d) => detail("outline", line(x2, y2, x2 - 12 * Math.cos(a + d), y2 - 12 * Math.sin(a + d), 4));
      return [open("outline", line(x1, y1, x2, y2)), wing(Math.PI / 6), wing(-Math.PI / 6)];
    }
    default:
      return [rect(radius ?? 10, "paper"), rect(radius ?? 10)];
  }
}

/* ---------- 全页共用一只时钟：三帧同步轮换，后台标签页不会闪空 ---------- */

const boiling = new Set();
let clock = 0;
function watch(el, on) {
  if (on) boiling.add(el);
  else boiling.delete(el);
  if (boiling.size && !clock) {
    clock = setInterval(() => {
      if (document.hidden) return;
      const now = performance.now();
      for (const item of boiling) item._tick(now);
    }, 50);
  } else if (!boiling.size && clock) {
    clearInterval(clock);
    clock = 0;
  }
}

const SVG = "http://www.w3.org/2000/svg";
const newSeed = () => (Math.random() * 2 ** 31) | 0;
const INTERACTIVE = new Set(["button", "checkbox", "radio", "toggle"]);

export class DpSketch extends HTMLElement {
  static observedAttributes = ["kind", "variant", "state", "roughness", "boil", "weight", "seed", "radius", "theme", "reduced-motion"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLE}</style><svg aria-hidden="true" focusable="false"></svg><slot></slot>`;
    this._svg = root.querySelector("svg");
    this._paths = [];
    this._frame = 0;
    this._seed = newSeed();
    this._reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
    root.querySelector("slot").addEventListener("slotchange", () => this._adopt());
    this._sync = () => this.refresh();
    this._onReset = () => setTimeout(this._sync);
    this._onPointer = (e) => {
      if (e.type === "pointerenter" && e.pointerType !== "mouse") return;
      if (this._reduced || this.hasAttribute("seed") || this._control?.disabled) return;
      if (INTERACTIVE.has(this._kind)) this.resketch();
    };
    this._onFocus = (e) => this._svg.toggleAttribute("data-focus", e.type === "focusin" && e.target.matches(":focus-visible"));
    this._onMotion = () => this._draw();
  }

  get _reduced() {
    return this._reduceMQ.matches || this.hasAttribute("reduced-motion");
  }

  _number(name, fallback) {
    const v = parseFloat(this.getAttribute(name));
    return Number.isFinite(v) ? v : fallback;
  }

  connectedCallback() {
    this.addEventListener("pointerenter", this._onPointer);
    this.addEventListener("pointerdown", this._onPointer);
    this.addEventListener("focusin", this._onFocus);
    this.addEventListener("focusout", this._onFocus);
    this.addEventListener("input", this._sync);
    // 单选框被同组兄弟取消时自身不发事件，所以在根节点上听 change
    this._root = this.getRootNode();
    this._root.addEventListener("change", this._sync);
    this._root.addEventListener("reset", this._onReset, true);
    this._reduceMQ.addEventListener("change", this._onMotion);
    this._ro = new ResizeObserver(() => this._draw());
    this._ro.observe(this);
    this._mo = new MutationObserver(this._sync);
    this._mo.observe(this, { subtree: true, attributes: true, attributeFilter: ["disabled", "checked", "value", "min", "max"] });
    this._adopt();
  }

  disconnectedCallback() {
    this.removeEventListener("pointerenter", this._onPointer);
    this.removeEventListener("pointerdown", this._onPointer);
    this.removeEventListener("focusin", this._onFocus);
    this.removeEventListener("focusout", this._onFocus);
    this.removeEventListener("input", this._sync);
    this._root?.removeEventListener("change", this._sync);
    this._root?.removeEventListener("reset", this._onReset, true);
    this._reduceMQ.removeEventListener("change", this._onMotion);
    this._ro?.disconnect();
    this._mo?.disconnect();
    watch(this, false);
  }

  attributeChangedCallback(name) {
    if (name === "seed") this._seed = this._number("seed", newSeed());
    if (this.isConnected) this._adopt();
  }

  _adopt() {
    this._control = this.querySelector(":scope > :is(button, input, textarea, select, hr)");
    const c = this._control;
    let kind = this.getAttribute("kind");
    if (!kind) {
      if (!c) kind = "card";
      else if (c.localName === "input") {
        if (c.type === "checkbox") kind = c.getAttribute("role") === "switch" ? "toggle" : "checkbox";
        else if (c.type === "radio" || c.type === "range") kind = c.type;
        else if (c.type === "button" || c.type === "submit") kind = "button";
        else kind = "input";
      } else kind = c.localName === "hr" ? "divider" : c.localName;
    }
    this._kind = kind;
    if (this.dataset.kind !== kind) this.dataset.kind = kind;
    this._svg.dataset.kind = kind;
    if (c && kind === "button") {
      if (this.getAttribute("state") === "loading") c.setAttribute("aria-busy", "true");
      else c.removeAttribute("aria-busy");
    }
    this.refresh();
  }

  refresh() {
    const c = this._control;
    if (!this._svg) return;
    this._svg.toggleAttribute("data-checked", Boolean(c?.checked));
    this.toggleAttribute("data-disabled", Boolean(c?.disabled));
    this._draw();
  }

  resketch(seed) {
    this._seed = seed ?? newSeed();
    this._draw();
  }

  _draw() {
    const w = this.offsetWidth;
    const h = this.offsetHeight;
    if (!this.isConnected || !w || !h) return;
    const c = this._control;
    let value = 0;
    if (this._kind === "range" && c) {
      const min = Number(c.min || 0), max = Number(c.max || 100);
      value = max > min ? (Number(c.value) - min) / (max - min) : 0;
    }
    const radiusVar = parseFloat(this.getAttribute("radius") ?? getComputedStyle(this).getPropertyValue("--dp-radius"));
    const shapes = layers(this._kind, w, h, Number.isFinite(radiusVar) ? radiusVar : null, this.getAttribute("variant"), value);
    const loading = this.getAttribute("state") === "loading";
    const o = {
      seed: this._seed,
      roughness: this._number("roughness", 1),
      boil: this._reduced ? 0 : this._number("boil", 0.3),
    };
    this._period = loading ? 150 : 400;
    this._svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    this._svg.style.setProperty("--_w", this._number("weight", 2));
    this._ds = shapes.map((s) => (o.boil ? [0, 1, 2] : [0]).map((f) => stroke(s, o, f)));
    // 图层结构不变时复用 path，勾选与滑块的过渡才接得上
    const key = shapes.map((s) => s.cls).join("|");
    if (key !== this._key) {
      this._key = key;
      this._paths = shapes.map((s) => {
        const p = document.createElementNS(SVG, "path");
        p.setAttribute("class", s.cls);
        if (s.cls === "check") p.setAttribute("pathLength", "1");
        return p;
      });
      this._svg.replaceChildren(...this._paths);
    }
    this._paint();
    watch(this, o.boil > 0);
  }

  _paint() {
    this._paths.forEach((p, i) => p.setAttribute("d", this._ds[i][this._frame % this._ds[i].length]));
  }

  _tick(now) {
    const frame = Math.floor(now / this._period) % 3;
    if (frame !== this._frame) {
      this._frame = frame;
      this._paint();
    }
  }
}

if (!customElements.get("dp-sketch")) customElements.define("dp-sketch", DpSketch);
