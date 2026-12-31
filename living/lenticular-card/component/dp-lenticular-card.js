/**
 * <dp-lenticular-card> — 光栅卡：随指针倾斜，两幅画面按细竖条切换
 *
 * 本库自写代码（仓库 LICENSE：MIT）。交互观感参考 X 上 @nono_ai_archive 的演示视频，
 * 没有使用其源码、画面、文案；内置四组画面全部由本文件的 Canvas 路径现画。
 *
 * 属性：art="cat|bloom|night|aura"  src-a / src-b（自带两张图）  pitch（条距 px）
 *      max-tilt（度）  track="page"（整页跟随指针）  heading  theme="dark"  reduced-motion
 * 事件：dp-change { value: 0..1, art }
 * 方法：replay()
 */

const W = 300, H = 420; // 画面逻辑坐标
const TAU = Math.PI * 2;
const REST = { x: -0.6, y: 0.08 };

function blob(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill();
}
function path(c, d, fill, stroke, width) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(p); }
}
function wash(c, stops) {
  const g = c.createLinearGradient(0, 0, 0, H);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function glow(c, x, y, r, color, sx = 1, sy = 1) {
  c.save(); c.translate(x, y); c.scale(sx, sy);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
}
function flower(c, x, y, r, petal, core, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    blob(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, r * 0.4, petal, a);
  }
  blob(c, x, y, r * 0.34, r * 0.34, core);
}
function spark(c, x, y, r, fill) {
  path(c, `M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z`, fill);
}

function cat(c, awake) {
  wash(c, awake ? ["#ff8f7a", "#ffb48a"] : ["#8fb8f2", "#b9d3f7"]);
  blob(c, 150, 205, 128, 128, awake ? "#ffd166" : "#dbe8fb");
  // 坐垫
  blob(c, 150, 368, 112, 34, awake ? "#3f7d6b" : "#e8798f");
  blob(c, 150, 358, 104, 27, awake ? "#56a58c" : "#f59cae");
  const fur = "#f29a3f", deep = "#c96a25", cream = "#fff1dc", line = "#4a2c24";
  path(c, "M205 345C268 350 280 292 250 270C238 262 228 276 240 286C254 300 240 326 205 318Z", fur);
  path(c, "M92 352C78 270 108 232 150 232S222 270 208 352C176 366 124 366 92 352Z", fur);
  blob(c, 150, 310, 34, 46, cream);
  // 头与耳
  path(c, "M82 168L80 84Q84 74 96 82L138 118Z", fur);
  path(c, "M218 168L220 84Q216 74 204 82L162 118Z", fur);
  path(c, "M93 134L92 100L120 122Z", "#f6a5a0");
  path(c, "M207 134L208 100L180 122Z", "#f6a5a0");
  blob(c, 150, 178, 84, 70, fur);
  path(c, "M150 112V134M128 116L134 136M172 116L166 136", null, deep, 7);
  blob(c, 132, 208, 27, 22, cream); blob(c, 168, 208, 27, 22, cream);
  blob(c, 98, 200, 14, 9, "#ff7d6b88"); blob(c, 202, 200, 14, 9, "#ff7d6b88");
  path(c, "M143 194Q150 190 157 194Q154 203 150 203Q146 203 143 194Z", "#d9556a");
  path(c, "M70 196L104 202M72 216L105 213M230 196L196 202M228 216L195 213", null, line, 2.2);
  if (awake) {
    for (const x of [117, 183]) {
      blob(c, x, 176, 14, 17, line);
      blob(c, x - 4, 169, 5.5, 6, "#fff"); blob(c, x + 5, 184, 2.6, 2.6, "#fff");
    }
    path(c, "M138 210Q150 236 162 210Q150 216 138 210Z", "#8d2f3c", line, 2.5);
    // 抬起打招呼的爪
    path(c, "M108 300C74 292 50 268 52 238", null, fur, 34);
    blob(c, 52, 232, 24, 25, cream);
    blob(c, 52, 240, 9, 8, "#f6a5a0");
    for (const [x, y] of [[39, 224], [52, 218], [65, 224]]) blob(c, x, y, 4.6, 5, "#f6a5a0");
    blob(c, 178, 348, 22, 15, cream);
    spark(c, 56, 76, 20, "#fff8e8"); spark(c, 248, 130, 14, "#fff8e8"); spark(c, 258, 56, 24, "#fff");
    path(c, "M246 214C230 200 232 184 242 186Q246 187 247 193Q250 186 256 187C266 190 262 204 246 214Z", "#e8395f");
  } else {
    path(c, "M104 176Q117 188 130 176M170 176Q183 188 196 176", null, line, 4);
    path(c, "M142 211Q146 216 150 211Q154 216 158 211", null, line, 2.6);
    blob(c, 122, 348, 22, 15, cream); blob(c, 178, 348, 22, 15, cream);
    path(c, "M226 116h18l-18 18h18M248 76h24l-24 24h24M230 36h13l-13 13h13", null, "#ffffff", 5);
  }
}

function bloom(c, open) {
  wash(c, open ? ["#e9557c", "#ff9a8b"] : ["#ffe6a3", "#fff3d1"]);
  const leaf = open ? "#1f6b52" : "#5c9b63";
  path(c, "M150 372C146 320 154 250 150 190", null, leaf, 9);
  path(c, "M150 318C112 316 88 290 84 258C122 260 146 286 150 318Z", leaf);
  path(c, "M151 292C186 288 212 264 218 232C182 232 156 258 151 292Z", leaf);
  if (open) {
    for (let ring = 0; ring < 3; ring++) {
      const n = [10, 8, 6][ring], r = [92, 66, 42][ring];
      const col = ["#fff0e6", "#ffc4c4", "#ff8fa3"][ring];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + ring * 0.3;
        blob(c, 150 + Math.cos(a) * r * 0.6, 162 + Math.sin(a) * r * 0.6, r * 0.52, r * 0.3, col, a);
      }
    }
    blob(c, 150, 162, 25, 25, "#ffb627");
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, r = Math.sqrt(i) * 4.6;
      blob(c, 150 + Math.cos(a) * r, 162 + Math.sin(a) * r, 2, 2, "#8a4b12");
    }
    flower(c, 46, 64, 24, "#fff3d1", "#ffb627");
    flower(c, 258, 302, 30, "#ffd1dc", "#ffb627");
    spark(c, 250, 56, 18, "#fff"); spark(c, 40, 196, 11, "#fff");
  } else {
    path(c, "M150 214C112 208 108 160 126 118Q138 134 144 142Q146 116 150 100Q156 118 157 142Q166 132 176 118C194 160 188 208 150 214Z", "#ef6f86");
    path(c, "M150 214C132 196 134 156 150 130C168 156 168 196 150 214Z", "#f8919f");
    path(c, "M150 222C126 220 116 200 116 182C134 190 146 202 150 214C154 202 166 190 184 182C184 200 174 220 150 222Z", leaf);
  }
  path(c, "M106 352H194L184 404H116Z", open ? "#3552a4" : "#e2764a");
  path(c, "M100 344H200V360H100Z", open ? "#4667c4" : "#f08c5c");
}

function night(c, dark) {
  wash(c, dark ? ["#1d1b4e", "#3b3486", "#8a5ca8"] : ["#ffb59e", "#ffd9a8", "#fff0c9"]);
  if (dark) {
    glow(c, 196, 118, 100, "#fff2c2");
    path(c, "M205 70A52 52 0 1 0 248 150A44 44 0 0 1 205 70Z", "#fff2c2");
    for (const [x, y, r] of [[40, 52, 12], [96, 108, 7], [62, 176, 9], [268, 60, 8], [130, 40, 6], [252, 208, 6], [30, 122, 4], [156, 168, 4]]) spark(c, x, y, r, "#fff8e0");
  } else {
    glow(c, 110, 172, 130, "#fff3b0");
    blob(c, 110, 172, 56, 56, "#ff6b4a");
    for (const [x, y, s] of [[196, 92, 1], [44, 72, 0.7]]) {
      blob(c, x, y, 34 * s, 15 * s, "#fffaf0"); blob(c, x - 8 * s, y - 10 * s, 19 * s, 17 * s, "#fffaf0");
      blob(c, x + 16 * s, y - 4 * s, 16 * s, 12 * s, "#fffaf0");
    }
    path(c, "M220 160q8 -8 16 0q8 -8 16 0M250 188q6 -6 12 0q6 -6 12 0", null, "#7a3b3b", 2.5);
  }
  path(c, "M0 268C60 218 122 232 178 270S268 262 300 238V420H0Z", dark ? "#4b3f8f" : "#f08a6c");
  path(c, "M0 318C70 270 150 292 204 318S272 326 300 308V420H0Z", dark ? "#2e2a6b" : "#d9605a");
  path(c, "M0 372C80 332 180 340 300 372V420H0Z", dark ? "#17163f" : "#8f3f55");
  path(c, "M180 318h60v48h-60Z", dark ? "#3d376f" : "#fff0d6");
  path(c, "M170 322L210 286L250 322Z", dark ? "#6a4a86" : "#c8453f");
  if (dark) glow(c, 210, 342, 46, "#ffc45c");
  path(c, "M200 334h20v20h-20Z", dark ? "#ffd479" : "#7aa9c9");
  path(c, "M210 334v20M200 344h20", null, dark ? "#a2662c" : "#fff0d6", 2);
  for (const [x, y, s] of [[52, 340, 1], [86, 356, 0.75]]) {
    path(c, `M${x} ${y - 62 * s}L${x + 22 * s} ${y}H${x - 22 * s}Z`, dark ? "#0f2b3a" : "#2f6f5e");
    path(c, `M${x} ${y}v${14 * s}`, null, dark ? "#0f2b3a" : "#5a3a2a", 5 * s);
  }
}

function aura(c, turned) {
  c.fillStyle = "#f6f2ff"; c.fillRect(0, 0, W, H);
  if (turned) {
    glow(c, 40, 210, 190, "#ff7a45", 1, 1.5); glow(c, 260, 210, 190, "#ff4fa0", 1, 1.5);
    glow(c, 150, 20, 160, "#8d6bff"); glow(c, 150, 400, 160, "#8d6bff");
    glow(c, 150, 210, 110, "#ffe45c", 0.55, 1.4); glow(c, 150, 210, 56, "#ffffff", 0.5, 1.6);
  } else {
    glow(c, 150, 60, 180, "#ff3d9a", 1.3, 1); glow(c, 150, 360, 180, "#ff3d9a", 1.3, 1);
    glow(c, 20, 210, 160, "#38e6c8", 1, 1.4); glow(c, 280, 210, 160, "#38e6c8", 1, 1.4);
    glow(c, 150, 210, 110, "#4aa8ff", 1.4, 0.6); glow(c, 150, 210, 58, "#ffffff", 0.6, 1.5);
  }
  c.save(); c.translate(150, 210);
  for (let i = 0; i < 120; i++) {
    c.rotate(TAU / 120);
    c.fillStyle = i % 2 ? "#ffffff24" : "#ffffff00";
    c.beginPath(); c.moveTo(0, 0); c.lineTo(280, -6); c.lineTo(280, 6); c.fill();
  }
  c.restore();
}

export const ARTS = {
  cat: { name: "打盹的猫", draw: cat },
  bloom: { name: "花开", draw: bloom },
  night: { name: "日与夜", draw: night },
  aura: { name: "虹晕", draw: aura },
};

/** 把某组画面的某一面铺满 canvas（缩略图也用它） */
export function paintArt(canvas, art, side = 0) {
  const c = canvas.getContext("2d");
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  (Object.hasOwn(ARTS, art) ? ARTS[art] : ARTS.cat).draw(c, !!side);
}

const STYLES = `
:host {
  display: inline-block;
  width: var(--lc-width, 260px);
  max-width: 100%;
  --lc-paper: var(--dp-surface, #ffffff);
  --lc-subtle: var(--dp-surface-subtle, #f4f2ee);
  --lc-ink: var(--dp-ink, #231f1c);
  --lc-muted: var(--dp-muted, #7d746c);
  --lc-accent: var(--dp-accent, #d9486b);
  --lc-line: var(--dp-line, rgba(60, 40, 30, 0.12));
  --lc-radius: var(--dp-radius, 14px);
  --lc-shadow: rgba(84, 52, 36, 0.24);
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  color: var(--lc-ink);
}
:host([theme="dark"]) {
  --lc-paper: var(--dp-surface, #25222a);
  --lc-subtle: var(--dp-surface-subtle, #312d37);
  --lc-ink: var(--dp-ink, #f4efe9);
  --lc-muted: var(--dp-muted, #a79d96);
  --lc-accent: var(--dp-accent, #ff7d9c);
  --lc-line: var(--dp-line, rgba(255, 245, 235, 0.14));
  --lc-shadow: rgba(0, 0, 0, 0.55);
}
* { box-sizing: border-box; }
.scene { perspective: 900px; }
.card {
  position: relative;
  padding: 7px;
  background: var(--lc-paper);
  border: 1px solid var(--lc-line);
  border-radius: var(--lc-radius);
  box-shadow: 0 22px 44px -18px var(--lc-shadow), 0 3px 8px -4px var(--lc-shadow);
  transform-style: preserve-3d;
  touch-action: pan-y;
  cursor: grab;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
}
.card:active { cursor: grabbing; }
.card:focus-visible { outline: 2px solid var(--lc-accent); outline-offset: 5px; }
.face {
  position: relative;
  overflow: hidden;
  aspect-ratio: 5 / 7;
  border-radius: max(0px, calc(var(--lc-radius) - 6px));
  background: var(--lc-subtle);
}
canvas, .ridges, .glare { position: absolute; inset: 0; width: 100%; height: 100%; }
.ridges {
  pointer-events: none;
  background: repeating-linear-gradient(90deg,
    rgba(40, 20, 60, 0.13) 0,
    rgba(255, 255, 255, 0) calc(var(--lc-pitch) * 0.3),
    rgba(255, 255, 255, 0.26) calc(var(--lc-pitch) * 0.55),
    rgba(255, 255, 255, 0) calc(var(--lc-pitch) * 0.8),
    rgba(40, 20, 60, 0.13) var(--lc-pitch));
}
.glare {
  pointer-events: none;
  background: linear-gradient(105deg, transparent 36%, rgba(255, 255, 255, 0.34) 50%, transparent 64%);
  background-size: 300% 100%;
}
.meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 22px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--lc-muted);
}
.name { color: var(--lc-ink); font-weight: 600; }
@media (hover: hover) and (pointer: fine) {
  .card:hover { border-color: var(--lc-muted); }
}
@media (prefers-reduced-motion: reduce) {
  .card { transform: none !important; cursor: pointer; }
  .glare { display: none; }
}
:host([reduced-motion]) .card { transform: none !important; cursor: pointer; }
:host([reduced-motion]) .glare { display: none; }
`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class DpLenticularCard extends HTMLElement {
  static observedAttributes = ["art", "src-a", "src-b", "pitch", "max-tilt", "track", "heading", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>${STYLES}</style>
      <div class="scene">
        <div class="card" part="card" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100">
          <div class="face"><canvas aria-hidden="true"></canvas><div class="ridges"></div><div class="glare"></div></div>
        </div>
      </div>
      <div class="meta" part="meta"><span class="name"></span><span class="hint"></span></div>`;
    const $ = (s) => this.shadowRoot.querySelector(s);
    this._card = $(".card"); this._face = $(".face"); this._canvas = $("canvas");
    this._ridges = $(".ridges"); this._glare = $(".glare");
    this._a = document.createElement("canvas"); this._b = document.createElement("canvas");
    this._pos = { ...REST }; this._vel = { x: 0, y: 0 }; this._to = { ...REST };
    this._raf = 0; this._demo = 0; this._drag = null; this._value = 0;
  }

  get value() { return this._value; }
  get _reduced() {
    return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  connectedCallback() {
    this._off = new AbortController();
    const o = { signal: this._off.signal };
    const card = this._card;
    card.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      this._drag = { x: e.clientX, y: e.clientY, moved: false };
      card.setPointerCapture(e.pointerId);
    }, o);
    card.addEventListener("pointermove", (e) => {
      if (this._drag && Math.hypot(e.clientX - this._drag.x, e.clientY - this._drag.y) > 6) this._drag.moved = true;
      // 触屏要拖开一点才跟手，免得轻点时先转过去、翻面又翻回来
      if (e.pointerType === "mouse" ? this.getAttribute("track") !== "page" : this._drag?.moved) this._aim(e);
    }, o);
    card.addEventListener("pointerup", (e) => {
      // 轻点：触屏或减弱动效下直接翻面
      if (this._drag && !this._drag.moved && (e.pointerType !== "mouse" || this._reduced)) this._flip();
      else this._land(e);
      this._drag = null;
    }, o);
    card.addEventListener("pointercancel", (e) => { this._land(e); this._drag = null; }, o);
    card.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && !this._drag && !this._reduced && this.getAttribute("track") !== "page") this._go(REST.x, REST.y);
    }, o);
    window.addEventListener("pointermove", (e) => {
      if (this.getAttribute("track") === "page" && e.pointerType === "mouse") this._aim(e);
    }, o);
    document.documentElement.addEventListener("pointerleave", (e) => {
      // 手指抬起时浏览器也会派发 pointerleave，只有鼠标真正离开页面才回正
      if (e.pointerType === "mouse" && this.getAttribute("track") === "page" && !this._reduced) this._go(REST.x, REST.y);
    }, o);
    card.addEventListener("keydown", (e) => {
      const k = e.key;
      if (k === "ArrowLeft" || k === "ArrowDown") this._go(clamp(this._to.x - 0.15, -0.6, 0.6), 0);
      else if (k === "ArrowRight" || k === "ArrowUp") this._go(clamp(this._to.x + 0.15, -0.6, 0.6), 0);
      else if (k === "Home" || k === "Escape") this._go(REST.x, REST.y);
      else if (k === "End") this._go(0.6, REST.y);
      else if (k === "Enter" || k === " ") this._flip();
      else return;
      e.preventDefault();
    }, o);
    this._ro = new ResizeObserver(() => this._build());
    this._ro.observe(this._face);
    this._sync();
  }

  disconnectedCallback() {
    this._off?.abort(); this._ro?.disconnect();
    cancelAnimationFrame(this._raf); cancelAnimationFrame(this._demo);
    this._raf = this._demo = 0;
  }

  attributeChangedCallback() { if (this.isConnected && this._ro) this._sync(); }

  /** 自动来回转一次，演示两面切换 */
  replay() {
    if (this._reduced) { this._flip(); return; }
    cancelAnimationFrame(this._demo);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 2600);
      const k = Math.sin(t * Math.PI);
      this._go(REST.x + k * k * 1.2, REST.y - Math.sin(t * TAU) * 0.35, true);
      this._demo = t < 1 ? requestAnimationFrame(step) : 0;
    };
    this._demo = requestAnimationFrame(step);
  }

  _flip() { this._go(this._to.x > 0 ? REST.x : 0.6, REST.y); }

  /** 手指拖完松开：停到离得近的那一面，不留在两面交错的位置 */
  _land(e) {
    if (e.pointerType === "mouse" || this._reduced || !this._drag?.moved) return;
    this._go(this._to.x > 0 ? 0.6 : REST.x, REST.y);
  }

  _aim(e) {
    if (this._reduced) return;
    // 量不带变换的外框，避免倾斜后的投影框让读数抖动
    const r = this.getBoundingClientRect();
    const h = this._card.offsetHeight;
    const page = this.getAttribute("track") === "page" && e.pointerType === "mouse";
    const nx = (e.clientX - r.left - r.width / 2) / (r.width * (page ? 1.1 : 0.5));
    const ny = (e.clientY - r.top - h / 2) / (h * (page ? 0.9 : 0.5));
    this._go(clamp(nx, -1, 1), clamp(ny, -1, 1));
  }

  _go(x, y, fromDemo = false) {
    if (!fromDemo && this._demo) { cancelAnimationFrame(this._demo); this._demo = 0; }
    this._to = { x, y };
    if (this._reduced) { this._pos = { x, y }; this._vel = { x: 0, y: 0 }; this._paint(); return; }
    if (this._raf) return;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      let live = false;
      for (const k of ["x", "y"]) {
        this._vel[k] += (170 * (this._to[k] - this._pos[k]) - 24 * this._vel[k]) * dt;
        this._pos[k] += this._vel[k] * dt;
        if (Math.abs(this._to[k] - this._pos[k]) > 0.001 || Math.abs(this._vel[k]) > 0.005) live = true;
        else { this._pos[k] = this._to[k]; this._vel[k] = 0; }
      }
      this._paint();
      this._raf = live ? requestAnimationFrame(tick) : 0;
    };
    this._raf = requestAnimationFrame(tick);
  }

  _sync() {
    const art = Object.hasOwn(ARTS, this.getAttribute("art")) ? this.getAttribute("art") : "cat";
    this._art = art;
    this.shadowRoot.querySelector(".name").textContent = this.getAttribute("heading") || ARTS[art].name;
    this.shadowRoot.querySelector(".hint").textContent = this._reduced ? "轻点换面" : "转一转看看";
    this._card.setAttribute("aria-label", `光栅卡「${this.getAttribute("heading") || ARTS[art].name}」，左右方向键转动，回车翻面`);
    this._imgs = ["src-a", "src-b"].map((n) => {
      const src = this.getAttribute(n);
      if (!src) return null;
      const img = new Image();
      img.onload = () => this._build();
      img.src = src;
      return img;
    });
    if (this._reduced) this._card.style.transform = "none";
    this._build();
  }

  _build() {
    const w = this._face.clientWidth, h = this._face.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    for (const [i, cv] of [this._a, this._b].entries()) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const img = this._imgs?.[i];
      if (img?.complete && img.naturalWidth) {
        const s = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
        const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        cv.getContext("2d").drawImage(img, (cv.width - iw) / 2, (cv.height - ih) / 2, iw, ih);
      } else paintArt(cv, this._art, i);
    }
    this._canvas.width = this._a.width; this._canvas.height = this._a.height;
    const pitch = clamp(Number(this.getAttribute("pitch")) || 4, 2, 16);
    this._lenses = Math.max(2, Math.round(w / pitch));
    this._pitch = w / this._lenses;
    this._ridges.style.setProperty("--lc-pitch", `${this._pitch}px`);
    this._paint();
  }

  _paint() {
    if (!this._lenses) return;
    const { x, y } = this._pos;
    const c = this._canvas.getContext("2d");
    const W2 = this._canvas.width, H2 = this._canvas.height, n = this._lenses, step = W2 / n;
    c.clearRect(0, 0, W2, H2); // 透明图否则会留下上一帧的残影
    c.drawImage(this._a, 0, 0);
    // 每条透镜里，B 画面占的宽度随角度增加；左右透镜视角略有差，切换像扫过去
    for (let i = 0; i < n; i++) {
      const x0 = Math.round(i * step), w = Math.round((i + 1) * step) - x0;
      const bw = Math.round(w * smooth(-0.24, 0.24, x + (i / (n - 1) - 0.5) * 0.34));
      if (bw > 0) {
        c.clearRect(x0, 0, bw, H2); // B 的透明处不能透出 A
        c.drawImage(this._b, x0, 0, bw, H2, x0, 0, bw, H2);
      }
    }
    if (!this._reduced) {
      const tilt = clamp(Number(this.getAttribute("max-tilt") ?? 20), 0, 35);
      this._card.style.transform = `rotateX(${(-y * tilt * 0.7).toFixed(2)}deg) rotateY(${(x * tilt).toFixed(2)}deg)`;
    }
    this._ridges.style.backgroundPositionX = `${(x * this._pitch * 0.8).toFixed(2)}px`;
    this._glare.style.backgroundPositionX = `${(50 - x * 62).toFixed(1)}%`;
    const v = smooth(-0.24, 0.24, x);
    this._card.setAttribute("aria-valuenow", String(Math.round(v * 100)));
    this._card.setAttribute("aria-valuetext", v <= 0 ? "第一面" : v >= 1 ? "第二面" : "两面交错");
    if (Math.abs(v - this._value) > 0.005 || (v !== this._value && (v === 0 || v === 1))) {
      this._value = v;
      this.dispatchEvent(new CustomEvent("dp-change", { detail: { value: v, art: this._art }, bubbles: true, composed: true }));
    }
  }
}

if (!customElements.get("dp-lenticular-card")) {
  customElements.define("dp-lenticular-card", DpLenticularCard);
}
