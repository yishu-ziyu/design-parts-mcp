/**
 * <dp-animated-svg-avatar> — 弹簧驱动的有机 SVG 头像
 *
 * 灵感来自「animated SVG avatar」这类有机动态头像的概念（https://bloub.vercel.app/），
 * 造型、弹簧参数、表情与全部代码均为原创自写，未复制其源码或素材。零依赖原生 Web Component。
 *
 * 属性：shape（drop|cloud|cube）/ mood（idle|listen|speak|think|happy）/ follow（window|self|off）
 *       name / lang（zh|en）/ hide-label / theme="dark" / reduced-motion
 * 属性对象：labels（覆写情绪文案）
 * 方法：greet() / blink() / lookAt(clientX, clientY) / releaseLook()
 * 事件：dp-mood（detail.mood）、dp-greet
 * 主题令牌：--dp-surface / --dp-surface-subtle / --dp-ink / --dp-muted / --dp-accent / --dp-line / --dp-radius / --dp-font
 */

const K = 24; // 轮廓点数（闭合 Catmull-Rom 样条）
const CX = 120;
const CY = 126;
const GROUND = 190;

const ring = (fn) => {
  const a = [];
  for (let i = 0; i < K; i++) {
    const [x, y] = fn((i / K) * Math.PI * 2);
    a.push(CX + x, CY + y);
  }
  return a;
};
const CLOUD_CIRCLES = [[0, 4, 43], [-35, 8, 30], [35, 8, 30], [-20, -22, 28], [20, -24, 30]];
const sp = (v, n) => Math.sign(v) * Math.abs(v) ** n;

// 三种造型：都从顶部出发、顺时针取 24 点，所以任意两种之间都能逐点插值变形
const SHAPES = {
  drop: {
    pts: ring((t) => {
      const s = Math.sin(t);
      const h = Math.sin(t / 2);
      return [70 * s * h, -60 * Math.cos(t)];
    }),
    face: { cy: 142, gap: 23, rx: 7, ry: 9.5, mY: 22, glx: 92, gly: 124 },
    gloss: 0.55, cube: 0,
  },
  cloud: {
    // 几个圆的并集，沿射线取最远交点，底部压平
    pts: ring((t) => {
      const dx = Math.sin(t);
      const dy = -Math.cos(t);
      let r = 0;
      for (const [cx, cy, cr] of CLOUD_CIRCLES) {
        const b = dx * cx + dy * cy;
        const disc = b * b - (cx * cx + cy * cy - cr * cr);
        if (disc >= 0) r = Math.max(r, b + Math.sqrt(disc));
      }
      return [dx * r, Math.min(dy * r, 44) + 4];
    }),
    face: { cy: 130, gap: 25, rx: 7.5, ry: 9.5, mY: 22, glx: 84, gly: 104 },
    gloss: 0.4, cube: 0,
  },
  cube: {
    pts: ring((t) => [60 * sp(Math.sin(t), 2 / 4.4), -58 * sp(Math.cos(t), 2 / 4.4)]),
    face: { cy: 128, gap: 25, rx: 7.5, ry: 8.5, mY: 22, glx: 88, gly: 100 },
    gloss: 0, cube: 1,
  },
};

// 五种情绪：眼睛大小、笑意、嘴型、身体倾角等的目标值
const MOODS = {
  idle:   { rot: 0,  ty: 0,  sx: 1,    sy: 1,    open: 1,    happy: 0, listen: 0, think: 0, cheek: 0.3,  mw: 14, ms: 0.55, mo: 0,    mox: 0 },
  listen: { rot: -8, ty: 1,  sx: 0.985, sy: 1.01, open: 1.14, happy: 0, listen: 1, think: 0, cheek: 0.34, mw: 6,  ms: 0,    mo: 0.32, mox: 0 },
  speak:  { rot: 0,  ty: 0,  sx: 1,    sy: 1,    open: 1,    happy: 0, listen: 0, think: 0, cheek: 0.32, mw: 13, ms: 0.35, mo: 0.5,  mox: 0 },
  think:  { rot: 5,  ty: -1, sx: 0.985, sy: 1.01, open: 0.94, happy: 0, listen: 0, think: 1, cheek: 0.2,  mw: 9,  ms: -0.2, mo: 0,    mox: 9 },
  happy:  { rot: 0,  ty: 0,  sx: 1.02, sy: 1.04, open: 1,    happy: 1, listen: 0, think: 0, cheek: 0.85, mw: 19, ms: 1.25, mo: 0.42, mox: 0 },
};

const TEXT = {
  zh: { idle: "待命", listen: "倾听", speak: "说话", think: "思考", happy: "开心", name: "小精灵", hint: "按 Enter 或点击打招呼" },
  en: { idle: "Idle", listen: "Listening", speak: "Speaking", think: "Thinking", happy: "Happy", name: "Sprite", hint: "Press Enter or click to say hi" },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const f = (n) => Math.round(n * 10) / 10;

class Spring {
  constructor(x = 0, k = 120, z = 0.7) { this.x = x; this.v = 0; this.t = x; this.k = k; this.z = z; }
  step(dt, minZ) {
    const c = 2 * Math.sqrt(this.k) * Math.max(this.z, minZ);
    let left = dt;
    while (left > 1e-6) {
      const h = Math.min(left, 1 / 120);
      this.v += (-this.k * (this.x - this.t) - c * this.v) * h;
      this.x += this.v * h;
      left -= h;
    }
  }
  snap() { this.x = this.t; this.v = 0; }
}

const STYLES = `
:host {
  display: block; width: 100%; max-width: 320px; min-width: 0;
  --_surface: var(--dp-surface, #ffffff);
  --_sub: var(--dp-surface-subtle, #f5efe6);
  --_ink: var(--dp-ink, #2b211a);
  --_muted: var(--dp-muted, #7d7165);
  --_accent: var(--dp-accent, #e8743b);
  --_line: var(--dp-line, rgba(43, 33, 26, 0.13));
  --_radius: var(--dp-radius, 28px);
  --_font: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Segoe UI", sans-serif);
  color: var(--_ink);
  font-family: var(--_font);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #25211d);
  --_sub: var(--dp-surface-subtle, #17140f);
  --_ink: var(--dp-ink, #f6ede3);
  --_muted: var(--dp-muted, #a89a8b);
  --_accent: var(--dp-accent, #ff9461);
  --_line: var(--dp-line, rgba(255, 240, 225, 0.14));
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
.wrap { position: relative; width: 100%; }
.plate {
  display: block; position: relative; width: 100%; aspect-ratio: 1 / 1; overflow: hidden;
  background: var(--_sub); border: 1px solid var(--_line); border-radius: var(--_radius);
  cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent; outline: none;
  transition: box-shadow 200ms cubic-bezier(0.23, 1, 0.32, 1);
}
.plate:focus-visible { box-shadow: 0 0 0 2px var(--_surface), 0 0 0 4px var(--_accent); }
svg { display: block; width: 100%; height: 100%; }
@media (hover: hover) and (pointer: fine) {
  .plate:hover { box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 26%, transparent); }
}
.disc { fill: var(--_surface); }
.blob-a { fill: var(--_accent); opacity: 0.1; }
.blob-b { fill: var(--_ink); opacity: 0.05; }
.ground { fill: var(--_ink); }
.body {
  fill: var(--_body); stroke: color-mix(in srgb, var(--_ink) 16%, transparent); stroke-width: 2; stroke-linejoin: round;
  transition: fill 420ms cubic-bezier(0.23, 1, 0.32, 1);
}
.plate[data-shape="drop"] { --_body: color-mix(in srgb, var(--_accent) 72%, var(--_surface)); }
.plate[data-shape="cloud"] { --_body: color-mix(in srgb, var(--_accent) 42%, var(--_surface)); }
.plate[data-shape="cube"] { --_body: color-mix(in srgb, var(--_accent) 24%, var(--_surface)); }
.gloss, .facet { fill: var(--_surface); }
.grain { fill: var(--_ink); opacity: 0.13; }
.eye { fill: var(--_ink); }
.glint { fill: var(--_surface); }
.arc { fill: none; stroke: var(--_ink); stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; }
.mouth { fill: var(--_ink); stroke: var(--_ink); stroke-width: 3.4; stroke-linejoin: round; stroke-linecap: round; }
.tongue, .cheek, .spark { fill: var(--_accent); }
.wave { fill: none; stroke: var(--_accent); stroke-width: 3.4; stroke-linecap: round; }
.dot { fill: var(--_muted); }
.wave, .dot { transform-box: fill-box; transform-origin: center; }
.wave { animation: wave 1.3s cubic-bezier(0.23, 1, 0.32, 1) infinite; }
.wave.w2 { animation-delay: 0.22s; }
.dot { animation: bob 1.6s ease-in-out infinite; }
.dot.d2 { animation-delay: 0.2s; }
.dot.d3 { animation-delay: 0.4s; }
@keyframes wave { 0% { opacity: 0.25; transform: translateX(0); } 55% { opacity: 1; } 100% { opacity: 0.25; transform: translateX(-3px); } }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
.chip {
  position: absolute; left: 10px; bottom: 10px; max-width: calc(100% - 20px); height: 26px; padding: 0 11px 0 9px;
  display: inline-flex; align-items: center; gap: 7px; border-radius: 99px; pointer-events: none;
  background: var(--_surface); border: 1px solid var(--_line); color: var(--_muted);
  font-size: 12px; line-height: 1; letter-spacing: 0.01em; white-space: nowrap;
}
.chip i { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--_accent); }
.chip span { overflow: hidden; text-overflow: ellipsis; }
:host([hide-label]) .chip {
  width: 1px; height: 1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%);
}
@media (prefers-reduced-motion: reduce) {
  .plate, .body { transition: none; }
  .wave, .dot { animation: none; }
}
:host([reduced-motion]) .plate, :host([reduced-motion]) .body { transition: none; }
:host([reduced-motion]) .wave, :host([reduced-motion]) .dot { animation: none; }
`;

const TEMPLATE = `
<div class="wrap">
  <div class="plate" part="plate" role="button" tabindex="0" data-dp-clip-ok="1">
    <svg viewBox="0 0 240 240" aria-hidden="true" focusable="false">
      <defs><clipPath id="mclip"><path id="mclipPath" d=""/></clipPath></defs>
      <g id="bg">
        <circle class="blob-a" cx="58" cy="60" r="46"/>
        <circle class="blob-b" cx="196" cy="188" r="54"/>
        <circle class="disc" cx="120" cy="122" r="98"/>
      </g>
      <ellipse id="ground" class="ground" cx="120" cy="${GROUND}" rx="44" ry="7"/>
      <g id="rig">
        <g id="bodyLayer">
          <path id="body" class="body" d=""/>
          <g id="decoGloss"><ellipse id="gloss" class="gloss" rx="13" ry="7"/></g>
          <g id="decoCube">
            <path class="facet" opacity="0.42" d="M74 78 Q120 66 166 78 L160 94 Q120 86 80 94 Z"/>
            <circle class="grain" cx="86" cy="156" r="2.2"/><circle class="grain" cx="104" cy="170" r="1.6"/>
            <circle class="grain" cx="152" cy="160" r="2"/><circle class="grain" cx="166" cy="134" r="1.5"/>
            <circle class="grain" cx="78" cy="122" r="1.6"/>
          </g>
        </g>
        <g id="ears"><g id="ear">
          <path class="wave" d="M0 -10 Q-7 0 0 10"/>
          <path class="wave w2" d="M11 -16 Q3 0 11 16"/>
        </g></g>
        <g id="face">
          <ellipse id="chL" class="cheek" rx="9" ry="5.5"/><ellipse id="chR" class="cheek" rx="9" ry="5.5"/>
          <g id="eyeL"><ellipse class="eye" id="eL"/><circle class="glint" id="gL" r="2.7"/><path class="arc" id="aL" d="M-7 3 Q0 -8 7 3"/></g>
          <g id="eyeR"><ellipse class="eye" id="eR"/><circle class="glint" id="gR" r="2.7"/><path class="arc" id="aR" d="M-7 3 Q0 -8 7 3"/></g>
          <g id="mouthG">
            <path id="mouth" class="mouth" d=""/>
            <ellipse id="tongue" class="tongue" clip-path="url(#mclip)" rx="6" ry="4"/>
          </g>
        </g>
      </g>
      <g id="think">
        <circle class="dot d1" cx="166" cy="72" r="3.4"/><circle class="dot d2" cx="178" cy="60" r="4.8"/><circle class="dot d3" cx="194" cy="46" r="6.8"/>
      </g>
      <g id="sparks">
        <path id="spA" class="spark" d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8Z"/>
        <path id="spB" class="spark" d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8Z"/>
      </g>
    </svg>
  </div>
  <div class="chip" role="status" aria-live="polite"><i></i><span id="chipText"></span></div>
</div>`;

export class DpAnimatedSvgAvatar extends HTMLElement {
  static get observedAttributes() { return ["shape", "mood", "follow", "lang", "name", "hide-label"]; }

  constructor() {
    super();
    this._built = false;
    this._ac = null;
    this._raf = 0;
    this._io = null;
    this._labels = {};
    this._ptr = null;
    this._manual = null;
    this._happyUntil = 0;
    this._jumpAt = 0;
    this._blinkUntil = 0;
    this._nextBlink = 0;
    this._wanderAt = 0;
    this._wander = { x: 0, y: 0 };
    this._syl = { amp: 0, until: 0 };
    this._listenSide = -1;
    this._now = 0;
    this._last = 0;
    this._gaze = { x: 0, y: 0 };
  }

  connectedCallback() {
    if (!this._built) this._build();
    this._bind();
    this._refreshLabels();
    this._nextBlink = performance.now() + rnd(1400, 3200);
    this._retarget(performance.now());
    for (const s of this._all) s.snap();
    this._draw();
    this._startLoop();
  }

  disconnectedCallback() {
    this._ac?.abort();
    this._ac = null;
    this._stopLoop();
    this._io?.disconnect();
    this._io = null;
    this._ptr = null;
    this._manual = null;
    this._jumpAt = 0;
    this._happyUntil = 0;
    this._blinkUntil = 0;
    this._nextBlink = 0;
    this._wanderAt = 0;
  }

  attributeChangedCallback(name, old, next) {
    if (old === next || !this._built) return;
    if (name === "mood") this._onMood(this._moodOf(old), this._moodOf(next));
    else if (name === "shape") this._retarget(this._now || performance.now());
    else this._refreshLabels();
  }

  /* ---------- 公开接口 ---------- */
  get mood() { return this._moodOf(this.getAttribute("mood")); }
  set mood(v) { this.setAttribute("mood", String(v)); }
  get shape() { return this._shapeOf(this.getAttribute("shape")); }
  set shape(v) { this.setAttribute("shape", String(v)); }
  get labels() { return this._labels; }
  set labels(v) { this._labels = v && typeof v === "object" ? v : {}; if (this._built) this._refreshLabels(); }

  greet() {
    if (!this._built) return;
    const now = performance.now();
    this._happyUntil = now + 1500;
    if (!this._reduced()) {
      const S = this._S;
      S.sy.x = 0.86; S.sx.x = 1.1; S.sy.v = 0; S.sx.v = 0;
      this._jumpAt = now + 110;
      this._jelly(60);
    }
    this.dispatchEvent(new CustomEvent("dp-greet", { bubbles: true, composed: true }));
  }

  blink() { this._blinkUntil = performance.now() + 120; }

  lookAt(x, y) { this._manual = { x: Number(x) || 0, y: Number(y) || 0 }; }
  releaseLook() { this._manual = null; }

  /* ---------- 构建（只做一次） ---------- */
  _build() {
    const root = this.shadowRoot || this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLES;
    const tpl = document.createElement("template");
    tpl.innerHTML = TEMPLATE;
    root.replaceChildren(style, tpl.content.cloneNode(true));
    const $ = (id) => root.getElementById(id);
    this._r = {
      plate: root.querySelector(".plate"), chipText: $("chipText"),
      bg: $("bg"), ground: $("ground"), rig: $("rig"), bodyLayer: $("bodyLayer"), body: $("body"),
      gloss: $("gloss"), decoGloss: $("decoGloss"), decoCube: $("decoCube"), ears: $("ears"), ear: $("ear"),
      face: $("face"), chL: $("chL"), chR: $("chR"), eyeL: $("eyeL"), eyeR: $("eyeR"),
      eL: $("eL"), eR: $("eR"), gL: $("gL"), gR: $("gR"), aL: $("aL"), aR: $("aR"),
      mouthG: $("mouthG"), mouth: $("mouth"), mclip: $("mclipPath"), tongue: $("tongue"),
      think: $("think"), spA: $("spA"), spB: $("spB"),
    };
    this._r.plate.dataset.shape = this.shape;
    this._S = {};
    this._all = [];
    const mk = (n, x, k, z) => { const s = new Spring(x, k, z); this._S[n] = s; this._all.push(s); return s; };
    // 多层视差：眼睛最快、脸中等、身体慢、背景最慢
    for (const [p, k, z] of [["e", 320, 0.62], ["lf", 150, 0.66], ["b", 86, 0.7], ["g", 42, 0.8]]) { mk(p + "x", 0, k, z); mk(p + "y", 0, k, z); }
    mk("rot", 0, 90, 0.5); mk("sx", 1, 150, 0.45); mk("sy", 1, 150, 0.45); mk("ty", 0, 170, 0.4);
    for (const n of ["cy", "gap", "rx", "ry", "mY", "glx", "gly"]) mk(n, SHAPES.drop.face[n], 120, 0.8);
    mk("open", 1, 1500, 0.9); mk("happy", 0, 190, 0.6);
    for (const n of ["listen", "think", "cheek"]) mk(n, 0, 110, 0.7);
    for (const n of ["mw", "ms", "mox", "ls"]) mk(n, 0, 160, 0.7);
    mk("mo", 0, 380, 0.75);
    mk("dGloss", 0, 100, 0.9); mk("dCube", 0, 100, 0.9);
    this._pts = [];
    for (let i = 0; i < K * 2; i++) this._pts.push(new Spring(SHAPES.drop.pts[i], 130, 0.55));
    this._all.push(...this._pts);

    // 事件只绑在随 Shadow DOM 持久存在的节点上，重挂不会重复绑定
    this._r.plate.addEventListener("click", () => this.greet());
    this._r.plate.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.greet(); }
    });
    this._built = true;
  }

  // 全局监听由 AbortController 统一回收，每次挂载重新创建
  _bind() {
    this._ac?.abort();
    const ac = new AbortController();
    this._ac = ac;
    const o = { passive: true, signal: ac.signal };
    const move = (e) => {
      if (this.getAttribute("follow") === "self" && !e.composedPath().includes(this)) { this._ptr = null; return; }
      this._ptr = { x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" };
    };
    window.addEventListener("pointermove", move, o);
    window.addEventListener("pointerdown", move, o);
    window.addEventListener("pointerup", (e) => { if (e.pointerType === "touch") this._ptr = null; }, o);
    window.addEventListener("pointerout", (e) => { if (!e.relatedTarget) this._ptr = null; }, o);
    window.addEventListener("blur", () => { this._ptr = null; }, o);
    if (typeof IntersectionObserver === "function") {
      this._io?.disconnect();
      this._io = new IntersectionObserver((entries) => {
        const vis = entries[entries.length - 1].isIntersecting;
        if (vis) this._startLoop(); else this._stopLoop();
      });
      this._io.observe(this);
    }
  }

  _startLoop() {
    if (this._raf || !this.isConnected) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._frame);
  }
  _stopLoop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }
  _frame = (now) => {
    this._raf = requestAnimationFrame(this._frame);
    const dt = clamp((now - this._last) / 1000, 0, 0.05);
    this._last = now;
    this._now = now;
    this._tick(now, dt);
    this._draw();
  };

  /* ---------- 状态换算 ---------- */
  _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  _moodOf(v) { return typeof v === "string" && Object.hasOwn(MOODS, v) ? v : "idle"; }
  _shapeOf(v) { return typeof v === "string" && Object.hasOwn(SHAPES, v) ? v : "drop"; }
  _lang() { return this.getAttribute("lang") === "en" ? "en" : "zh"; }
  _label(mood) {
    const own = this._labels[mood];
    return typeof own === "string" && own ? own : TEXT[this._lang()][mood];
  }
  _refreshLabels() {
    const mood = this.mood;
    const t = TEXT[this._lang()];
    const name = this.getAttribute("name") || t.name;
    this._r.chipText.textContent = this._label(mood);
    this._r.plate.setAttribute("aria-label", `${name} · ${this._label(mood)}。${t.hint}`);
  }
  _onMood(oldM, newM) {
    const S = this._S;
    if (newM === "listen") this._listenSide = this._gaze.x > 0.2 ? 1 : -1;
    if (newM === "happy" && !this._reduced()) { S.happy.v += 6; S.sy.v += 2.2; this._jelly(36); }
    this._refreshLabels();
    this.dispatchEvent(new CustomEvent("dp-mood", { detail: { mood: newM, previous: oldM }, bubbles: true, composed: true }));
  }
  _effMood(now) {
    const m = this.mood;
    return now < this._happyUntil && m !== "speak" ? "happy" : m;
  }
  _jelly(amount) {
    for (let i = 0; i < K; i++) {
      const sign = i % 2 ? 1 : -1;
      const dx = this._pts[i * 2].x - CX;
      const dy = this._pts[i * 2 + 1].x - CY;
      const len = Math.hypot(dx, dy) || 1;
      this._pts[i * 2].v += (dx / len) * amount * sign;
      this._pts[i * 2 + 1].v += (dy / len) * amount * sign;
    }
  }

  // 指针 → [-1,1] 视线；近处灵敏、远处渐近饱和
  _computeGaze(now, reduced) {
    const rect = this._r.plate.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const src = this._manual || (this.getAttribute("follow") === "off" ? null : this._ptr);
    let gx = 0;
    let gy = 0;
    if (src) {
      const dx = src.x - cx;
      const dy = src.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, (1.25 * d) / (d + rect.width * 0.4));
      gx = (dx / d) * m;
      gy = (dy / d) * m;
    }
    if (!reduced) {
      if (now > this._wanderAt) {
        const amp = src ? 0.05 : 0.45;
        this._wander = { x: rnd(-amp, amp), y: rnd(-amp * 0.7, amp * 0.7) };
        this._wanderAt = now + rnd(900, 2400);
      }
      gx += this._wander.x; gy += this._wander.y;
    }
    const k = reduced ? 0.3 : 1;
    return { x: clamp(gx * k, -1, 1), y: clamp(gy * k, -1, 1) };
  }

  // 只设置弹簧目标，不推进时间
  _retarget(now) {
    const S = this._S;
    const reduced = this._reduced();
    const m = this._effMood(now);
    const cfg = MOODS[m];
    const sh = SHAPES[this.shape];
    const g = this._computeGaze(now, reduced);
    this._gaze = g;
    const tg = m === "think" ? { x: reduced ? 0.2 : 0.55, y: reduced ? -0.3 : -0.9 } : g;
    for (const p of ["e", "lf", "b", "g"]) { S[p + "x"].t = tg.x; S[p + "y"].t = tg.y; }

    for (let i = 0; i < K * 2; i++) this._pts[i].t = sh.pts[i];
    for (const n of ["cy", "gap", "rx", "ry", "mY", "glx", "gly"]) S[n].t = sh.face[n];
    S.dGloss.t = sh.gloss; S.dCube.t = sh.cube;

    // 眨眼：随机间隔，偶尔连眨两下；开心眯眼和减弱动效时不眨
    if (!reduced && m !== "happy" && now > this._nextBlink) {
      this._blinkUntil = now + 120;
      this._nextBlink = now + (Math.random() < 0.2 ? 330 : rnd(2200, 5600));
    }
    const blinking = now < this._blinkUntil && !reduced;
    S.open.t = blinking ? 0.04 : cfg.open;
    S.happy.t = cfg.happy; S.listen.t = cfg.listen; S.think.t = cfg.think; S.cheek.t = cfg.cheek;
    S.mw.t = cfg.mw; S.ms.t = cfg.ms; S.mox.t = cfg.mox; S.ls.t = this._listenSide;

    let amp = cfg.mo;
    let sy = cfg.sy;
    let sx = cfg.sx;
    if (m === "speak") {
      if (now > this._syl.until) {
        const pause = Math.random() < 0.18;
        this._syl = { amp: pause ? 0.04 : rnd(0.25, 1), until: now + (pause ? 260 : rnd(90, 200)) };
      }
      amp = this._syl.amp * (reduced ? 0.6 : 1);
      if (!reduced) { sy += amp * 0.025; sx -= amp * 0.012; }
    }
    S.mo.t = amp;
    S.rot.t = reduced ? cfg.rot * 0.4 : cfg.rot * (m === "listen" ? -this._listenSide : 1);
    S.ty.t = reduced ? 0 : cfg.ty;
    S.sx.t = reduced ? 1 : sx; S.sy.t = reduced ? 1 : sy;
  }

  _tick(now, dt) {
    const reduced = this._reduced();
    if (this._jumpAt && now >= this._jumpAt) {
      this._jumpAt = 0;
      this._S.ty.v = -300; this._S.sy.v += 3.4; this._S.sx.v -= 1.6; this._S.rot.v += 70;
    }
    this._retarget(now);
    const minZ = reduced ? 1 : 0;
    for (const s of this._all) s.step(dt, minZ);
  }

  /* ---------- 渲染 ---------- */
  _draw() {
    const S = this._S;
    const r = this._r;
    const now = this._now || performance.now();
    const reduced = this._reduced();
    const shape = this.shape;
    if (r.plate.dataset.shape !== shape) r.plate.dataset.shape = shape;

    // 1) 身体轮廓：24 点闭合 Catmull-Rom → 三次贝塞尔，叠一层缓慢的果冻抖动
    const P = [];
    for (let i = 0; i < K; i++) {
      const w = reduced ? 0 : Math.sin(now * 0.0014 + i * 0.83) * 0.014 + Math.sin(now * 0.0009 - i * 1.7) * 0.008;
      P.push([CX + (this._pts[i * 2].x - CX) * (1 + w), CY + (this._pts[i * 2 + 1].x - CY) * (1 + w)]);
    }
    let d = `M${f(P[0][0])} ${f(P[0][1])}`;
    for (let i = 0; i < K; i++) {
      const p0 = P[(i + K - 1) % K]; const p1 = P[i]; const p2 = P[(i + 1) % K]; const p3 = P[(i + 2) % K];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    r.body.setAttribute("d", d + "Z");

    // 2) 整体姿态：以脚底为支点的倾斜与挤压拉伸，加呼吸
    const br = reduced ? 0 : Math.sin(now * 0.0019) * 0.012;
    const sx = S.sx.x - br * 0.6;
    const sy = S.sy.x + br;
    r.rig.setAttribute("transform", `translate(0 ${f(S.ty.x)}) rotate(${f(S.rot.x)} ${CX} ${GROUND}) translate(${CX} ${GROUND}) scale(${f(sx * 1000) / 1000} ${f(sy * 1000) / 1000}) translate(${-CX} ${-GROUND})`);
    const air = clamp(-S.ty.x / 40, 0, 1.2);
    r.ground.setAttribute("rx", f(44 * (1 - air * 0.25)));
    r.ground.setAttribute("opacity", f((0.15 - air * 0.06) * 100) / 100);
    r.ground.setAttribute("cx", f(CX - S.bx.x * 7));

    // 3) 双层视差：背景 ← 身体 ← 脸 ← 眼睛，弹簧常数依次变大
    r.bg.setAttribute("transform", `translate(${f(-S.gx.x * 4)} ${f(-S.gy.x * 3)})`);
    r.bodyLayer.setAttribute("transform", `translate(${f(S.bx.x * 5)} ${f(S.by.x * 3.5)})`);
    r.gloss.setAttribute("cx", f(S.glx.x - S.bx.x * 3));
    r.gloss.setAttribute("cy", f(S.gly.x - S.by.x * 2));
    r.gloss.setAttribute("transform", `rotate(-32 ${f(S.glx.x - S.bx.x * 3)} ${f(S.gly.x - S.by.x * 2)})`);
    r.decoGloss.setAttribute("opacity", f(clamp(S.dGloss.x, 0, 1) * 100) / 100);
    r.decoCube.setAttribute("opacity", f(clamp(S.dCube.x, 0, 1) * 100) / 100);

    const fx = S.lfx.x;
    const fy = S.lfy.x;
    const cy = S.cy.x;
    r.face.setAttribute("transform", `translate(${f(fx * 15)} ${f(fy * 11)}) translate(${CX} ${f(cy)}) scale(${f(1 - 0.07 * Math.abs(fx))} ${f(1 - 0.04 * Math.abs(fy))}) translate(${-CX} ${f(-cy)})`);

    // 4) 眼睛：闭合/睁大由 open 控制，开心眯眼由 happy 交叉淡入弧线；远侧眼睛略小
    const ex = S.ex.x;
    const ey = S.ey.x;
    const happy = clamp(S.happy.x, 0, 1);
    const open = clamp(S.open.x, 0, 1.3);
    const eyeAt = (g, e, gl, ar, side) => {
      const x = CX + side * S.gap.x + ex * 4.5;
      const y = cy + ey * 3.5 - (happy > 0.5 ? 1 : 0);
      const s = 1 + side * -0.12 * fx;
      g.setAttribute("transform", `translate(${f(x)} ${f(y)}) scale(${f(s * (1 - 0.2 * Math.abs(fx)) * 100) / 100} ${f(s * 100) / 100})`);
      e.setAttribute("rx", f(S.rx.x));
      e.setAttribute("ry", f(Math.max(0.5, S.ry.x * open)));
      e.setAttribute("opacity", f(1 - happy * 1.1 > 0 ? 1 - happy * 1.1 : 0));
      gl.setAttribute("cx", f(2.4 + ex * 1.8));
      gl.setAttribute("cy", f(-3.4 + ey * 1.8 - (1 - Math.min(open, 1)) * 2));
      gl.setAttribute("opacity", f(clamp((open - 0.3) * 1.4, 0, 1) * (1 - happy)));
      ar.setAttribute("opacity", f(happy));
    };
    eyeAt(r.eyeL, r.eL, r.gL, r.aL, -1);
    eyeAt(r.eyeR, r.eR, r.gR, r.aR, 1);

    const chY = cy + 14 + ey * 2;
    const chGap = S.gap.x + 14;
    r.chL.setAttribute("cx", f(CX - chGap)); r.chL.setAttribute("cy", f(chY));
    r.chR.setAttribute("cx", f(CX + chGap)); r.chR.setAttribute("cy", f(chY));
    r.chL.setAttribute("opacity", f(clamp(S.cheek.x, 0, 1) * 100) / 100);
    r.chR.setAttribute("opacity", f(clamp(S.cheek.x, 0, 1) * 100) / 100);

    // 5) 嘴：两段二次曲线围出开口；上下缘各自弯曲，口腔里藏一条被裁剪的舌头
    const w = Math.max(3, S.mw.x);
    const ms = S.ms.x;
    const mo = clamp(S.mo.x, 0, 1.2);
    const ox = S.mox.x;
    const yc = -ms * 3;
    const uc = yc + ms * 16 - mo * 10;
    const lc = yc + ms * 16 + mo * 34;
    const md = `M${f(-w + ox)} ${f(yc)}Q${f(ox)} ${f(uc)} ${f(w + ox)} ${f(yc)}Q${f(ox)} ${f(lc)} ${f(-w + ox)} ${f(yc)}Z`;
    r.mouth.setAttribute("d", md);
    r.mclip.setAttribute("d", md);
    r.mouth.setAttribute("fill-opacity", f(clamp(mo * 5, 0, 1)));
    r.mouthG.setAttribute("transform", `translate(${f(CX + ex * 2)} ${f(cy + S.mY.x + ey * 1.5)})`);
    r.tongue.setAttribute("cx", f(ox));
    r.tongue.setAttribute("cy", f(yc + (lc - yc) / 2 - 1));
    r.tongue.setAttribute("rx", f(w * 0.55));
    r.tongue.setAttribute("opacity", f(clamp(mo * 1.8 - 0.3, 0, 1) * 0.95));

    // 6) 情绪配件：倾听声波、思考气泡、开心火花
    const ls = S.ls.x;
    const listen = clamp(S.listen.x, 0, 1);
    r.ears.setAttribute("opacity", f(listen * 100) / 100);
    r.ear.setAttribute("transform", `translate(${f(CX + ls * 76)} ${f(cy + ey * 2)}) scale(${f(ls) || 0.01} 1)`);
    r.think.setAttribute("opacity", f(clamp(S.think.x, 0, 1) * 100) / 100);
    const sp = clamp(happy, 0, 1.4);
    const showSp = sp > 0.03;
    r.spA.setAttribute("display", showSp ? "inline" : "none");
    r.spB.setAttribute("display", showSp ? "inline" : "none");
    if (showSp) {
      r.spA.setAttribute("transform", `translate(${CX + 62} 64) scale(${f(sp)})`);
      r.spB.setAttribute("transform", `translate(${CX - 68} 84) scale(${f(sp * 0.7)})`);
    }
  }
}

if (!customElements.get("dp-animated-svg-avatar")) customElements.define("dp-animated-svg-avatar", DpAnimatedSvgAvatar);
