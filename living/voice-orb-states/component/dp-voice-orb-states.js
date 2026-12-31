/**
 * <dp-voice-orb-states> — 语音状态辉光（输入框底部随声音起伏的光，5 种外观）
 *
 * 改写自 Jakubantalik/Libraries.dev 的 packages/voice-glow（MIT，Copyright (c) 2026 Jakub Antalik，
 * https://github.com/Jakubantalik/Libraries.dev）。沿用：colorful 配色（深/浅两组）、七个光团的位置与尺寸、
 * 声音包络参数、4×4 有序抖点网格、指针吸附弹簧参数。渲染器为零依赖重写。
 * mosaic / dots / lines 外观、处理中扫动、情绪染色按公开演示画面自行编写，未使用上游付费版代码与模型。
 *
 * 上游许可全文：
 *
 * MIT License
 *
 * Copyright (c) 2026 Jakub Antalik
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

const LOOKS = ["glow", "dither", "mosaic", "dots", "lines"];
const STATES = ["idle", "listening", "processing"];

/* 上游 voiceLobes：[相对中心 x, 宽, 高, 跟随的频段] */
const LOBES = [[0,74,46,0],[-36,54,40,1],[36,54,40,1],[-72,48,32,2],[72,48,32,2],[-108,42,26,1],[108,42,26,1]];
const SPAN = 36 * LOBES.length * 0.85;
const rgb = (s) => s.split(" ").map((v) => v.split(",").map(Number));
const PALETTES = {
  dark: {
    neutral: rgb("255,70,120 60,190,255 175,70,255 60,220,130 255,150,40 90,100,255 40,200,190"),
    positive: rgb("60,230,130 40,210,190 150,240,90 30,190,150 90,235,170 60,200,120 170,245,140"),
    negative: rgb("255,60,80 255,100,60 230,50,120 255,135,50 255,75,110 210,45,90 255,120,90"),
  },
  light: {
    neutral: rgb("255,201,21 126,196,255 180,40,230 235,100,160 255,176,122 154,160,255 127,217,238"),
    positive: rgb("20,170,90 0,160,150 110,180,30 10,140,110 50,185,125 30,150,80 120,190,70"),
    negative: rgb("220,30,60 235,80,30 190,20,90 240,115,20 230,50,85 170,20,65 235,90,60"),
  },
};
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map((v) => (v + 0.5) / 16);
const PITCH = { dither: 3.2, mosaic: 6, dots: 5.2, lines: 4 };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hash = (c, r) => {
  let h = Math.imul(c, 0x27d4eb2d) ^ Math.imul(r, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
/* 单极跟随：上升用 attack，回落用 release（秒） */
const follow = (prev, to, dt, attack, release) => prev + (to - prev) * (1 - Math.exp(-dt / (to > prev ? attack : release)));

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  wave: '<path d="M6 10v4M10 6v12M14 8.5v7M18 10.5v3"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
};
const btn = (act, icon, label) =>
  `<button type="button" class="btn ${act}" data-act="${act}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg></button>`;

const STYLES = `
:host {
  display: block; width: 100%; max-width: 420px; min-width: 0;
  --vo-surface: var(--dp-surface, #ffffff);
  --vo-chip: var(--dp-surface-subtle, #f1f2f4);
  --vo-ink: var(--dp-ink, #171717);
  --vo-muted: var(--dp-muted, #737373);
  --vo-accent: var(--dp-accent, #2558e8);
  --vo-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --vo-radius: var(--dp-radius, 22px);
  --vo-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  color: var(--vo-ink);
}
:host([theme="dark"]) {
  --vo-surface: var(--dp-surface, #222222);
  --vo-chip: var(--dp-surface-subtle, #333333);
  --vo-ink: var(--dp-ink, #ececec);
  --vo-muted: var(--dp-muted, #8a8a8a);
  --vo-accent: var(--dp-accent, #7aa7ff);
  --vo-line: var(--dp-line, rgba(255, 255, 255, 0.08));
}
*, *::before, *::after { box-sizing: border-box; }
.card {
  position: relative; isolation: isolate; height: 124px;
  background: var(--vo-surface); border: 1px solid var(--vo-line); border-radius: var(--vo-radius);
  display: flex; flex-direction: column; justify-content: space-between; padding: 14px 14px 14px;
}
.fx { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; pointer-events: none; z-index: 0; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.halo { filter: blur(9px); opacity: 0.75; }
:host([look="glow"]) .halo, :host(:not([look])) .halo { opacity: 0; }
:host([look="glow"]) .main, :host(:not([look])) .main { filter: blur(7px); }
.fly { z-index: 3; pointer-events: none; }
input {
  position: relative; z-index: 1; width: 100%; border: 0; background: transparent; padding: 0 2px;
  font: inherit; font-size: 15px; line-height: 22px; color: var(--vo-ink); border-radius: 6px;
}
input::placeholder { color: var(--vo-muted); }
input:focus-visible { outline: 2px solid var(--vo-accent); outline-offset: 3px; }
.row { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; }
.spacer { flex: 1; }
.btn {
  width: 40px; height: 40px; flex: none; display: grid; place-items: center; padding: 0; cursor: pointer;
  border: 1px solid var(--vo-line); border-radius: 999px; color: var(--vo-ink);
  background: color-mix(in srgb, var(--vo-chip) 82%, transparent);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  transition: transform 140ms var(--vo-ease), opacity 200ms var(--vo-ease), background-color 160ms ease;
}
.btn svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.btn:active { transform: scale(0.94); }
.btn:focus-visible { outline: 2px solid var(--vo-accent); outline-offset: 2px; }
.btn:disabled { opacity: 0.4; cursor: default; }
.btn[hidden] { display: none; }
.btn.done, .btn.cancel, .btn.start { animation: vo-in 220ms var(--vo-ease); }
@keyframes vo-in { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: none; } }
@media (hover: hover) and (pointer: fine) {
  .btn:not(:disabled):hover { background: var(--vo-chip); }
}
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
:host([reduced-motion]) .btn { animation: none; transition: none; }
@media (prefers-reduced-motion: reduce) { .btn { animation: none; transition: none; } }
`;

export class DpVoiceOrbStates extends HTMLElement {
  static observedAttributes = ["state", "look", "mood", "theme", "reduced-motion", "source"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="fx" aria-hidden="true"><canvas class="halo"></canvas><canvas class="main"></canvas></div>
        <input type="text" aria-label="消息">
        <div class="row">
          ${btn("add", "plus", "添加附件")}<span class="spacer"></span>
          ${btn("start", "wave", "开始语音输入")}${btn("done", "mic", "说完了，开始处理")}${btn("cancel", "close", "取消语音")}
        </div>
        <canvas class="fly" aria-hidden="true"></canvas>
        <span class="sr" role="status"></span>
      </div>`;
    const q = (s) => root.querySelector(s);
    this._card = q(".card");
    this._input = q("input");
    this._status = q(".sr");
    this._main = q(".main"); this._halo = q(".halo"); this._fly = q(".fly");
    this._g = this._main.getContext("2d"); this._hg = this._halo.getContext("2d"); this._fg = this._fly.getContext("2d");
    this._t = 0; this._presence = 0; this._level = 0; this._bands = [0, 0, 0]; this._phase = 0; this._gather = 0;
    this._cells = new Map(); this._lit = []; this._flyers = []; this._pointer = null; this._colors = null;
    this._extLevel = null; // 直接写字段：此时 _tick 还没绑定，不能经 setter 触发重绘
    this._tick = this._tick.bind(this);
    root.addEventListener("click", (e) => {
      const act = e.target.closest?.("[data-act]")?.dataset.act;
      if (!act) return;
      if (act === "add") return this._emit("dp-voice-add");
      this._user = true;
      this.state = act === "start" ? "listening" : act === "done" ? "processing" : "idle";
    });
    this._card.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.state !== "idle") { this._user = true; this.state = "idle"; }
    });
    this._card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = this._card.getBoundingClientRect();
      this._pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      this._wake();
    });
    this._card.addEventListener("pointerleave", () => { this._pointer = null; });
  }

  /* 宿主可传数值或返回 0–1 的函数 */
  get level() { return this._extLevel; }
  set level(v) { this._extLevel = v; this._wake(); } /* 减弱动效下静止时，新给的音量也要画出来 */
  get state() { const s = this.getAttribute("state"); return STATES.includes(s) ? s : "idle"; }
  set state(v) { this.setAttribute("state", v); }
  get look() { const s = this.getAttribute("look"); return LOOKS.includes(s) ? s : "glow"; }
  set look(v) { this.setAttribute("look", v); }
  get _reduced() { return this.hasAttribute("reduced-motion") || this._mq?.matches; }

  connectedCallback() {
    this._mq = matchMedia("(prefers-reduced-motion: reduce)");
    this._onMq = () => this._wake();
    this._mq.addEventListener("change", this._onMq);
    this._ro = new ResizeObserver(() => this._wake());
    this._ro.observe(this._card);
    this._io = new IntersectionObserver(([en]) => { this._offscreen = !en.isIntersecting; if (en.isIntersecting) this._wake(); });
    this._io.observe(this);
    this._sync(this.state);
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf); this._raf = 0; this._last = 0;
    this._ro?.disconnect(); this._io?.disconnect();
    this._mq?.removeEventListener("change", this._onMq);
    this._stopMic();
  }

  attributeChangedCallback(name, old, val) {
    if (!this.isConnected || old === val) return;
    if (name === "state") this._sync(STATES.includes(old) ? old : "idle");
    else if (name === "source") { this._stopMic(); if (this.state === "listening") this._startMic(); }
    this._wake();
  }

  _emit(name, detail) { this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true })); }

  _sync(prev) {
    const s = this.state;
    const root = this.shadowRoot;
    const show = (sel, on) => { root.querySelector(sel).hidden = !on; };
    const had = root.activeElement?.dataset?.act;
    show(".start", s === "idle"); show(".done", s !== "idle"); show(".cancel", s !== "idle");
    root.querySelector(".done").disabled = s === "processing";
    if (had && this._user) root.querySelector(s === "idle" ? ".start" : s === "listening" ? ".done" : ".cancel").focus();
    this._user = false;
    const text = { idle: this.getAttribute("placeholder") || "想问点什么…", listening: "正在听…", processing: "正在想…" }[s];
    this._input.placeholder = text;
    if (prev !== s) {
      this._status.textContent = s === "idle" ? "语音已结束" : text;
      this._emit("dp-voice-state", { state: s });
    }
    if (s === "listening") { this._startMic(); if (prev === "idle") this._pendingFly = "in"; }
    else this._stopMic();
    if (s === "idle" && prev !== "idle") this._pendingFly = "out";
    if (s === "processing") this._procStart = this._t;
    this._wake();
  }

  async _startMic() {
    if (this.getAttribute("source") !== "mic" || this._mic || this._micBusy) return;
    this._micBusy = true;
    /* 授权弹窗未决时，声源、状态都可能已经变了 */
    const stale = () => this.getAttribute("source") !== "mic" || this.state !== "listening" || !this.isConnected;
    let stream, ac;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (stale()) { stream.getTracks().forEach((t) => t.stop()); return; }
      ac = new AudioContext();
      const an = ac.createAnalyser();
      an.fftSize = 1024;
      ac.createMediaStreamSource(stream).connect(an);
      this._mic = { stream, ac, an, time: new Uint8Array(an.fftSize), freq: new Uint8Array(an.frequencyBinCount) };
      this._wake(); /* 减弱动效下授权前重绘循环已停 */
    } catch (error) {
      stream?.getTracks().forEach((t) => t.stop());
      ac?.close();
      if (stale()) return;
      this._emit("dp-voice-error", { message: error?.message || String(error) });
      this.state = "idle";
      this._status.textContent = "无法使用麦克风";
      this._input.placeholder = "无法使用麦克风";
    } finally { this._micBusy = false; }
  }

  _stopMic() {
    if (!this._mic) return;
    this._mic.stream.getTracks().forEach((t) => t.stop());
    this._mic.ac.close();
    this._mic = null;
  }

  /* 返回 [总音量, 低, 中, 高]，均为 0–1 */
  _sample() {
    if (this.level != null) {
      const v = clamp(Number(typeof this.level === "function" ? this.level() : this.level) || 0);
      return [v, v, v, v];
    }
    if (this.getAttribute("source") === "mic") {
      const m = this._mic;
      if (!m) return [0, 0, 0, 0];
      m.an.getByteTimeDomainData(m.time); m.an.getByteFrequencyData(m.freq);
      let acc = 0;
      for (const v of m.time) acc += ((v - 128) / 128) ** 2;
      const hz = m.ac.sampleRate / m.an.fftSize;
      const band = (lo, hi) => {
        let s = 0, n = 0;
        for (let i = Math.floor(lo / hz); i <= Math.min(m.freq.length - 1, hi / hz); i++) { s += m.freq[i]; n++; }
        return clamp((s / (n || 1) / 255) * 1.6);
      };
      const raw = clamp((Math.sqrt(acc / m.time.length) - 0.015) * 3.1 * 2);
      return [raw, band(80, 400), band(400, 1600), band(1600, 5000)];
    }
    /* 演示声源：音节 × 断句 */
    const t = this._t;
    const phrase = clamp(Math.sin(t * 1.55) * 1.6 + 0.9);
    const syl = 0.55 + 0.45 * Math.sin(t * 9.3) * Math.sin(t * 3.1 + 1);
    const v = clamp(phrase * syl * 1.05);
    return [v, v * (0.75 + 0.25 * Math.sin(t * 4.1)), v * (0.75 + 0.25 * Math.sin(t * 5.7 + 2)), v * (0.7 + 0.3 * Math.sin(t * 7.3 + 4))];
  }

  _wake() {
    this._dirty = true;
    if (!this._raf && this.isConnected) this._raf = requestAnimationFrame(this._tick);
  }

  _resize() {
    const w = this._card.clientWidth, h = this._card.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    for (const [c, g, k] of [[this._main, this._g, dpr], [this._fly, this._fg, dpr], [this._halo, this._hg, 0.25]]) {
      const W = Math.round(w * k), H = Math.round(h * k);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      g.setTransform(k, 0, 0, k, 0, 0);
    }
    this._w = w; this._h = h;
  }

  _tick(now) {
    this._raf = 0;
    const dt = this._last ? Math.min(0.05, (now - this._last) / 1000) : 1 / 60;
    this._last = now;
    const s = this.state, reduced = this._reduced;
    if (!reduced) this._t += dt;
    this._resize();
    if (!this._w) { this._last = 0; return; }

    const on = s === "idle" ? 0 : 1;
    const gatherTo = s === "processing" ? 1 : 0;
    if (reduced) { this._presence = on; this._gather = gatherTo; }
    else {
      this._presence = follow(this._presence, on, dt, 0.16, 0.14);
      this._gather = follow(this._gather, gatherTo, dt, 0.22, 0.22);
    }
    const [raw, ...bands] = s === "listening" ? this._sample() : [0, 0, 0, 0];
    if (reduced) {
      /* 减弱动效只停装饰性运动：真实声源的高度仍跟音量走（保留包络，避免逐帧抖动），只有演示声源取定值 */
      const live = this.level != null || this.getAttribute("source") === "mic";
      this._level = s !== "listening" ? 0 : live ? follow(this._level, raw, dt, 0.11, 0.42) : 0.55;
      this._bands = [0.6, 0.6, 0.6];
    } else {
      this._level = follow(this._level, raw, dt, 0.11, 0.42);
      this._bands = this._bands.map((b, i) => follow(b, bands[i], dt, 0.11, 0.48));
      this._phase = (this._phase + 48 * dt * clamp(this._level * 1.6)) % SPAN;
    }
    this._mixColors(reduced ? 1 : 1 - Math.exp(-dt / 0.35));
    this._draw(dt, now);
    this._drawFlyers(now);

    const settled = s === "idle" && this._presence < 0.004 && !this._flyers.length && !this._pendingFly;
    if (settled) { this._presence = 0; this._g.clearRect(0, 0, this._w, this._h); this._hg.clearRect(0, 0, this._w, this._h); this._last = 0; return; }
    /* 减弱动效下只有真实声源在听时才持续重绘 */
    const moving = !reduced || (s === "listening" && (this.level != null || this._mic));
    if (this._offscreen || (!moving && !this._dirty)) { this._last = 0; return; }
    this._dirty = false;
    this._raf = requestAnimationFrame(this._tick);
  }

  _mixColors(k) {
    const theme = this.getAttribute("theme") === "dark" ? "dark" : "light";
    const mood = this.getAttribute("mood");
    const to = PALETTES[theme][Object.hasOwn(PALETTES[theme], mood) ? mood : "neutral"];
    if (!this._colors || this._theme !== theme) { this._colors = to.map((c) => c.slice()); this._theme = theme; return; }
    this._colors.forEach((c, i) => c.forEach((v, j) => { c[j] = v + (to[i][j] - v) * k; }));
  }

  /* 本帧的光场：七个光团的圆心与半径 */
  _field() {
    const W = this._w, H = this._h;
    const breathe = this._reduced ? 0.5 : 0.5 + 0.5 * Math.sin((Math.PI * 2 * this._t) / 5.2);
    const gather = this._gather;
    const voiced = this._level + (1 - this._level) * 0.18 * breathe;
    const eff = voiced * (1 - gather) + 0.55 * gather;
    const sx = (W / 350) * (0.85 + 0.55 * eff) * (1 - 0.48 * gather);
    const sy = 0.45 + 0.75 * eff;
    /* 处理中：收窄成一团，左右往返扫动 */
    const sweep = this._reduced ? 0 : Math.sin((this._t - (this._procStart || 0)) * 2.5);
    const cx = W / 2 + sweep * W * 0.33 * gather;
    const lobes = LOBES.map(([x, w, h, band], i) => {
      let px = x * 0.85 + this._phase;
      px = ((((px + SPAN / 2) % SPAN) + SPAN) % SPAN) - SPAN / 2;
      const edge = Math.cos((px / SPAN) * Math.PI) ** 2;
      const amp = (0.55 + 0.75 * (this._bands[band] * (1 - gather) + 0.5 * gather)) * (0.25 + 0.75 * edge);
      return { x: cx + px * sx, rx: w * 1.05 * sx, ry: Math.max(4, h * sy * amp), c: this._colors[i] };
    });
    return { W, H, cx, eff, lobes, half: Math.max(40, 150 * sx), tall: 24 + 50 * sy };
  }

  _draw(dt, now) {
    const g = this._g, hg = this._hg, W = this._w, H = this._h;
    g.clearRect(0, 0, W, H); hg.clearRect(0, 0, W, H);
    this._lit.length = 0;
    if (this._presence < 0.004) return;
    const f = this._field();
    const look = this.look, dark = this._theme === "dark";
    if (look === "glow") this._drawGlow(f, dark);
    else this._drawPixels(f, look, dark, dt);
    /* 底边高光线 */
    const line = g.createLinearGradient(f.cx - f.half, 0, f.cx + f.half, 0);
    const white = dark ? "255,255,255" : "190,120,255";
    line.addColorStop(0, `rgba(${white},0)`);
    line.addColorStop(0.5, `rgba(${white},${(0.35 + 0.5 * f.eff) * this._presence})`);
    line.addColorStop(1, `rgba(${white},0)`);
    g.fillStyle = line;
    g.fillRect(f.cx - f.half, H - (look === "glow" ? 6 : 1.5), f.half * 2, look === "glow" ? 6 : 1.5);
    if (look !== "glow") hg.drawImage(this._main, 0, 0, W, H);
    /* 辉光没有像素落点，声音很轻时亮点也凑不够：光升起过半就直接起飞 */
    if (this._pendingFly === "out" || (this._pendingFly === "in" && (this._lit.length > 20 || this._presence > 0.5))) {
      this._launch(this._pendingFly, now, f);
      this._pendingFly = null;
    }
  }

  _drawGlow(f, dark) {
    const g = this._g;
    g.save();
    g.globalCompositeOperation = dark ? "screen" : "source-over";
    const blob = (x, rx, ry, color, a) => {
      g.save();
      g.translate(x, f.H + 2);
      g.scale(rx, ry);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, `rgba(${color},${a})`);
      grad.addColorStop(0.55, `rgba(${color},${a * 0.62})`);
      grad.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = grad;
      g.fillRect(-1, -1, 2, 1);
      g.restore();
    };
    const a = this._presence * (dark ? 1 : 0.8);
    for (const l of f.lobes) blob(l.x, l.rx * 1.25, l.ry * 2.1, l.c.map(Math.round), a);
    blob(f.cx, f.half * 0.45, 18 + 30 * f.eff, dark ? "255,255,255" : "255,170,210", a * 0.65);
    g.restore();
  }

  _drawPixels(f, look, dark, dt) {
    const g = this._g;
    const pitch = PITCH[look];
    const cols = Math.ceil(f.W / pitch), rows = Math.ceil(Math.min(f.H, 100) / pitch);
    if (this._gridKey !== look + cols) { this._gridKey = look + cols; this._cells.clear(); }
    const step = Math.floor(this._t * 7);
    const fade = this._reduced ? 0 : Math.exp(-dt / 0.45);
    /* 指针吸附：只抓最近的 16 颗亮点 */
    const p = this._pointer, caught = new Map();
    if (p && !this._reduced) {
      const near = [];
      for (const [key, c] of this._cells) {
        if (c.v < 0.12) continue;
        const d = Math.hypot(c.hx - p.x, c.hy - p.y);
        if (d < 90) near.push([d, key]);
      }
      near.sort((a, b) => a[0] - b[0]).slice(0, 16).forEach(([d, key]) => caught.set(key, 0.95 * (1 - d / 120)));
    }
    for (let r = 0; r < rows; r++) {
      const y = f.H - (r + 0.5) * pitch;
      for (let c = 0; c < cols; c++) {
        const drift = look === "lines" ? (((this._t * (12 + 20 * hash(1, r)) * (r % 2 ? 1 : -1)) % pitch) + pitch) % pitch : 0;
        const x = (c + 0.5) * pitch + drift;
        const key = r * 1000 + c;
        let dark1 = 1, rr = 0, gg = 0, bb = 0, sum = 0;
        for (const l of f.lobes) {
          const dx = (x - l.x) / l.rx, dy = (f.H - y) / l.ry;
          const d2 = dx * dx + dy * dy;
          if (d2 < 1) dark1 *= 1 - (1 - Math.sqrt(d2)) * 0.92;
          const pull = Math.exp(-d2 / 0.3844);
          rr += l.c[0] * pull; gg += l.c[1] * pull; bb += l.c[2] * pull; sum += pull;
        }
        const mx = (x - f.cx) / f.half, my = (f.H - y) / f.tall;
        const md = Math.hypot(mx, my);
        const mask = md >= 1 ? 0 : md < 0.45 ? 1 - (0.5 * md) / 0.45 : 0.5 * (1 - (md - 0.45) / 0.55);
        let v = clamp((1 - dark1) * mask * 1.7) * this._presence;
        /* 底排常亮的细点，让声场铺到两侧 */
        if (r === 0) v = Math.max(v, clamp(1 - Math.abs(mx) / 1.45) * 0.34 * this._presence);
        let cell = this._cells.get(key);
        if (!cell) {
          if (v < 0.03) continue;
          this._cells.set(key, (cell = { v: 0, dust: 0, ox: 0, oy: 0, vx: 0, vy: 0, rgb: [255, 255, 255], hx: x, hy: y }));
        }
        /* 处理中扫过的地方留下一层渐隐的尘点 */
        cell.dust = Math.max(cell.dust * fade, v * this._gather);
        const dust = this._gather > 0.05 && hash(c, r) > 0.55 ? cell.dust * 0.75 : 0;
        const dusty = dust > v;
        if (dusty) v = dust;
        cell.v = v; cell.hx = x; cell.hy = y;
        if (sum > 0.001 && v >= 0.03 && !dusty) {
          const mean = (rr + gg + bb) / (3 * sum);
          const core = Math.exp(-(((x - f.cx) / (f.half * 0.3)) ** 2) - ((f.H - y) / 16) ** 2) * (dark ? 0.75 : 0);
          cell.rgb = [rr, gg, bb].map((n) => {
            /* 浅色底上加浓、压暗一点，否则糖果色发白 */
            const vivid = clamp((mean + (n / sum - mean) * (dark ? 1.35 : 2)) * (dark ? 1 : 0.9), 0, 255);
            return Math.round(vivid + (255 - vivid) * core);
          });
        }
        const pull = caught.get(key) || 0;
        const tx = pull ? (p.x - x) * pull : 0, ty = pull ? (p.y - y) * pull : 0;
        if (pull || cell.ox || cell.oy) {
          cell.vx += (170 * (tx - cell.ox) - 13 * cell.vx) * dt;
          cell.vy += (170 * (ty - cell.oy) - 13 * cell.vy) * dt;
          cell.ox += cell.vx * dt; cell.oy += cell.vy * dt;
          if (!pull && Math.abs(cell.ox) + Math.abs(cell.oy) < 0.15 && Math.abs(cell.vx) + Math.abs(cell.vy) < 1) cell.ox = cell.oy = cell.vx = cell.vy = 0;
        }
        if (v < 0.03) continue;
        const px = x + cell.ox, py = y + cell.oy;
        const color = cell.rgb.join(",");
        let lit = false, size = 2.4;
        if (look === "dither") {
          lit = v > BAYER[(r % 4) * 4 + (c % 4)] * 0.8 + 0.04;
          g.fillStyle = `rgba(${color},${lit ? 0.6 + 0.4 * v : 0.18 * this._presence})`;
          g.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
        } else if (look === "mosaic") {
          const tw = hash(c + step, r);
          const q = Math.ceil(clamp(v * (0.75 + 0.5 * tw)) * 4) / 4;
          lit = q >= 0.5; size = 4.8;
          g.fillStyle = `rgba(${color},${q * 0.95})`;
          g.beginPath(); g.roundRect(px - 2.4, py - 2.4, 4.8, 4.8, 1.2); g.fill();
        } else if (look === "dots") {
          lit = v > 0.2; size = 1 + 3.4 * Math.sqrt(v);
          g.fillStyle = `rgba(${color},${0.35 + 0.65 * v})`;
          g.beginPath(); g.arc(px, py, size / 2, 0, Math.PI * 2); g.fill();
        } else {
          if (hash(c, r) < 0.18) continue;
          lit = v > 0.2; size = 2;
          const len = 1.4 + pitch * 3 * v * (0.35 + 0.65 * hash(r, c));
          g.fillStyle = `rgba(${color},${0.25 + 0.75 * v})`;
          g.fillRect(px - len / 2, py - 0.9, len, 1.8);
        }
        if (lit) this._lit.push({ x: px, y: py, s: Math.min(size, 4), c: color });
      }
    }
  }

  /* 开启时光点从语音按钮飞入声场，关闭时飞回按钮 */
  _launch(dir, now, f) {
    if (this._reduced) return;
    const b = this.shadowRoot.querySelector(dir === "in" ? ".done" : ".start");
    const card = this._card.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (!r.width) return;
    const port = { x: r.left - card.left + r.width / 2, y: r.top - card.top + r.height * 0.75 };
    const pool = this._lit.length > 20 ? this._lit : Array.from({ length: 26 }, (_, i) => {
      const l = f.lobes[i % f.lobes.length];
      const white = this._theme === "dark" ? 0.6 : 0; /* 深色底的光丘本身很艳，同色光点会糊进去 */
      return {
        x: l.x + (Math.random() - 0.5) * l.rx, y: this._h - 5 - Math.random() * l.ry * 1.5, s: 2.6 + Math.random(), soft: true,
        c: l.c.map((v) => Math.round(v + (255 - v) * white)).join(","),
      };
    });
    this._flyers = Array.from({ length: 26 }, () => {
      const p = pool[Math.floor(Math.random() * pool.length)];
      return {
        dir, p, port, t0: now + Math.random() * 140, dur: 380 + Math.random() * 320,
        cx: port.x + (p.x - port.x) * (0.1 + 0.4 * Math.random()), cy: Math.min(this._h - 4, port.y + 14 + Math.random() * 26),
      };
    });
  }

  _drawFlyers(now) {
    const g = this._fg;
    g.clearRect(0, 0, this._w, this._h);
    this._flyers = this._flyers.filter((f) => {
      const u = clamp((now - f.t0) / f.dur);
      if (u >= 1) return false;
      const ease = (k) => k * k * (2.2 - 1.2 * k);
      const at = (e) => {
        const k = f.dir === "out" ? e : 1 - e, a = 1 - k;
        return [a * a * f.p.x + 2 * a * k * f.cx + k * k * f.port.x, a * a * f.p.y + 2 * a * k * f.cy + k * k * f.port.y];
      };
      const e = f.dir === "out" ? ease(u) : 1 - ease(1 - u);
      const [x, y] = at(e), [px, py] = at(Math.max(0, e - 0.07));
      /* 辉光里没有像素可落，飞入的光点到位前化进光里 */
      const alpha = f.dir === "out" ? clamp((1 - u) / 0.15) : clamp(u / 0.15) * (f.p.soft ? clamp((1 - u) / 0.35) : 1);
      g.strokeStyle = `rgba(${f.p.c},${0.35 * alpha})`;
      g.lineWidth = f.p.s * 0.7;
      g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
      g.fillStyle = `rgba(${f.p.c},${alpha})`;
      if (f.p.soft) { g.beginPath(); g.arc(x, y, f.p.s / 2, 0, Math.PI * 2); g.fill(); }
      else g.fillRect(x - f.p.s / 2, y - f.p.s / 2, f.p.s, f.p.s);
      return true;
    });
  }
}

if (!customElements.get("dp-voice-orb-states")) {
  customElements.define("dp-voice-orb-states", DpVoiceOrbStates);
}
