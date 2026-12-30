/**
 * <dp-shader-surfaces> — 温暖质感的着色器背景与材质（玻璃拱 / 暮色地平 / 点阵波 / 网点印刷）
 *
 * 灵感与画面参考：shader-effects-inc/shaders 的开源发布演示
 * https://github.com/shader-effects-inc/shaders
 * Copyright (c) 2026 Shader Effects Inc., MIT License（全文见本目录 README.md）
 *
 * 本文件是自写的 WebGL2 片元着色器，未复制原库源码；原库基于 WebGPU。
 * 零依赖。不支持 WebGL2、编译失败或上下文丢失时显示静态 CSS 渐变。
 */

const SURFACES = ["glass", "horizon", "dots", "print"];

/* 每组四色：底、深、主、光。light / dark 各一套 */
const PALETTES = {
  amber: {
    light: ["#f2a24c", "#d97a2b", "#f7b766", "#fff0d6"],
    dark: ["#5a2a12", "#2a1208", "#b8601f", "#ffd09a"],
  },
  rose: {
    light: ["#ee9a86", "#c9635c", "#f7b9a0", "#fff0e8"],
    dark: ["#4d1f27", "#220c14", "#a84a55", "#ffc2b4"],
  },
  honey: {
    light: ["#e8d98a", "#d8a45c", "#efe39c", "#fffbe4"],
    dark: ["#3a2c0e", "#1c1505", "#a87a24", "#f6d77c"],
  },
  dusk: {
    light: ["#f6e9df", "#5b32b8", "#d9653a", "#fff7ee"],
    dark: ["#0a0509", "#4a17c4", "#f07a55", "#ffd2ae"],
  },
  violet: {
    light: ["#c9b4ee", "#7a55c8", "#e59ac0", "#fbf2ff"],
    dark: ["#060311", "#1c0a52", "#7a3fd0", "#f0b4e4"],
  },
};

const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.0-1.0, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime, uAmt, uGrain, uDark;
uniform vec3 uC0, uC1, uC2, uC3;
out vec4 frag;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.0), f.x), f.y); }
vec3 finish(vec3 c){ return c + (hash(gl_FragCoord.xy)-.5)*uGrain*.16; }
`;

const FRAG = {
  /* 厚圆弧的距离场当高度场：法线做高光与暗边，并折射背后的暖色渐变 */
  glass: `
float arc(vec2 p, vec2 c, float r, float w, float a, float span){
  vec2 q = p - c; float s = sin(a), k = cos(a); q = mat2(k,-s,s,k)*q; q.x = abs(q.x);
  vec2 e = vec2(sin(span), cos(span));
  return (e.y*q.x > e.x*q.y ? length(q - e*r) : abs(length(q)-r)) - w;
}
vec3 back(vec2 p){
  float g = smoothstep(-.9, 1.0, p.x*.5 + p.y*.8 + noise(p*1.3 + uTime*.05)*.5);
  return mix(mix(uC1, uC0, smoothstep(0.0,.55,g)), uC2, smoothstep(.45,1.0,g));
}
vec3 slab(vec3 col, vec2 p, float d){
  float px = 1.5/uRes.y;
  float shade = smoothstep(.17, 0.0, arcShadow);
  col = mix(col, col*mix(vec3(.9,.8,.72), vec3(.55), uDark), shade*.42);
  vec2 n = normalize(vec2(dFdx(d), dFdy(d)) + 1e-6);
  if(d > px) return col;
  float h = clamp(-d/.085, 0.0, 1.0);
  float edge = pow(1.0-h, 2.0);
  vec3 body = back(p - n*edge*.22*uAmt);
  body = mix(body, uC3, .10*uAmt);
  float lit = dot(n, normalize(vec2(-.55,.83)));
  body = mix(body, uC3, clamp(edge*pow(max(lit,0.0),1.5)*.95*uAmt + pow(1.0-h,9.0)*.35, 0.0, 1.0));
  body = mix(body, uC1, edge*max(-lit,0.0)*.55*uAmt);
  body = mix(body, uC3, smoothstep(.9,.0,length(p-vec2(-.35,.45)))*.2*uAmt);
  return mix(body, col, smoothstep(-px, px, d));
}
void main(){
  vec2 p = (gl_FragCoord.xy - .5*uRes)/uRes.y;
  float t = uTime*.16;
  vec3 col = back(p);
  float d;
  #define SLAB(dist, offs) d = dist; arcShadow = offs; col = slab(col, p, d);
  vec2 o = vec2(-.035,.055);
  vec2 c1 = vec2(.34+.04*sin(t), -.3+.03*cos(t*1.3));
  SLAB(arc(p,c1,.66,.1, .42+.07*sin(t*.7), 1.45), arc(p+o,c1,.66,.1, .42+.07*sin(t*.7), 1.45))
  vec2 c2 = vec2(-.12+.05*cos(t*.8), -.62+.04*sin(t));
  SLAB(arc(p,c2,.74,.13, -.5+.06*cos(t), 1.05), arc(p+o,c2,.74,.13, -.5+.06*cos(t), 1.05))
  vec2 c3 = vec2(-.62+.03*sin(t*1.1), .18+.04*cos(t*.9));
  SLAB(arc(p,c3,.36,.085, -1.9+.12*sin(t*.6), 1.25), arc(p+o,c3,.36,.085, -1.9+.12*sin(t*.6), 1.25))
  frag = vec4(finish(col), 1.0);
}`,
  /* 画面下方一颗大球的弧线：内暗外晕，晕色随角度流动 */
  horizon: `
void main(){
  vec2 p = (gl_FragCoord.xy - .5*uRes)/uRes.y;
  float t = uTime*.12;
  vec2 q = p - vec2(.05*sin(t), -1.58);
  float r = length(q), a = atan(q.x, q.y);
  float d = r - (1.38 + .015*sin(t*1.7));
  float n = noise(vec2(a*2.0 + t, t*.7));
  float outer = exp(-max(d,0.0)*(5.6 - 2.6*uAmt - n*.8));
  float inner = exp(-d*d*(42.0 - 18.0*uAmt)) * .9 + exp(min(d,0.0)*9.0) * .1;
  float glow = d > 0.0 ? outer : inner;
  float side = exp(-pow((a + .12*sin(t))*1.7, 2.0));
  glow *= mix(.34, 1.06, side);
  vec3 col = uC0;
  col = mix(col, uC1, smoothstep(0.0,.55,glow));
  col = mix(col, uC2, smoothstep(.3,.82,glow));
  col = mix(col, uC3, smoothstep(.66,1.05,glow*(.82+.3*n)));
  col = mix(col, uC1, smoothstep(.75,1.35,length(p*vec2(.62,1.0)))*.35);
  frag = vec4(finish(col), 1.0);
}`,
  /* 透视点阵：行列随正弦场起伏，点色沿横向由暖到冷 */
  dots: `
void main(){
  vec2 p = (gl_FragCoord.xy - .5*uRes)/uRes.y;
  float t = uTime*.22;
  vec2 c = vec2(.18 + .06*sin(t*.7), -.02);
  vec2 q = p - c; float r = length(q);
  vec2 w = q * (1.0 + .5*uAmt*exp(-r*r*5.0)*sin(t*.9) - .42*uAmt*exp(-r*2.6));
  w.y += .11*uAmt*sin(w.x*3.4 + t) + .05*uAmt*sin(w.x*7.0 - t*1.4);
  w.x += .07*uAmt*sin(w.y*4.0 - t*.8);
  float density = max(34.0, min(uRes.y/6.0, 62.0));
  vec2 g = w*density;
  vec2 cell = fract(g) - .5;
  float aa = max(fwidth(g.x), fwidth(g.y));
  float ridge = exp(-pow((w.y - .17*sin(w.x*2.6 + t*.6) - .06)*4.6, 2.0));
  float size = .13 + .2*ridge + .05*sin(w.x*5.0 - t*1.6);
  float dot_ = 1.0 - smoothstep(size-aa, size+aa, length(cell));
  float mx = smoothstep(-.55,.6, p.x + .15*sin(p.y*3.0 + t));
  vec3 ink = mix(uC2, uC1, mx);
  ink = mix(ink, uC3, ridge*(1.0-mx)*.6*uDark);
  float lum = clamp(.3 + .95*ridge + .35*smoothstep(.9,.1,r), 0.0, 1.0);
  float hole = smoothstep(.085,.1, length(p - vec2(.56+.02*cos(t), .02+.03*sin(t))));
  vec3 bg = uDark > .5 ? uC0*.6 : uC3;
  vec3 col = mix(bg, ink, dot_*mix(clamp(lum*1.3+.12, 0.0, 1.0), lum, uDark)*hole);
  col += ink*ridge*.16*hole*uDark;
  frag = vec4(finish(col), 1.0);
}`,
  /* 错行网点 + 缓慢旋转的三角印版遮罩 */
  print: `
float tri(vec2 p, float r){ const float k = 1.7320508; p.x = abs(p.x) - r; p.y += r/k;
  if(p.x + k*p.y > 0.0) p = vec2(p.x - k*p.y, -k*p.x - p.y)/2.0; p.x -= clamp(p.x, -2.0*r, 0.0); return -length(p)*sign(p.y); }
void main(){
  vec2 p = (gl_FragCoord.xy - .5*uRes)/uRes.y;
  float t = uTime*.07;
  float N = 34.0;
  vec2 g = p*N; g.y /= .866;
  float row = floor(g.y);
  g.x += .5*mod(row, 2.0);
  vec2 id = vec2(floor(g.x), row);
  vec2 cell = vec2(fract(g.x)-.5, (fract(g.y)-.5)*.866);
  vec2 center = vec2(id.x + .5 - .5*mod(row,2.0), (row+.5)*.866)/N;
  float m = 0.0;
  for(int i=0;i<6;i++){
    float a = float(i)*1.0471976 + t;
    vec2 q = center - vec2(cos(a), sin(a))*.37;
    float s = sin(-a*1.0 + t*2.0), c = cos(-a*1.0 + t*2.0);
    q = mat2(c,-s,s,c)*q;
    m = max(m, 1.0 - smoothstep(-.004,.004, tri(q, .17)));
  }
  float aa = fwidth(p.y*N);
  float r = .47*mix(.0, 1.0, m);
  float dot_ = (1.0 - smoothstep(r-aa, r+aa, length(cell))) * step(.01, m);
  float under = (1.0 - smoothstep(r-aa, r+aa, length(cell + vec2(-.06,.1)*uAmt*2.0))) * step(.01, m);
  float light = smoothstep(-.8,.9, p.x + p.y);
  vec3 bg = mix(uC0, uC2, light);
  vec3 col = mix(bg, mix(bg, uC1, .45), under);
  col = mix(col, uDark > .5 ? mix(uC3, uC2, light*.5) : mix(uC1, uC0, light*.35), dot_*mix(.82, .7, uDark));
  col *= 1.0 - (noise(gl_FragCoord.xy*.35)*.05 + noise(p*4.0)*.04);
  frag = vec4(finish(col), 1.0);
}`,
};
FRAG.glass = "float arcShadow;\n" + FRAG.glass;

const STYLES = `
:host {
  display: block; width: 100%; min-width: 0;
  --ss-bg: var(--dp-surface, #fffaf3);
  --ss-ink: var(--dp-ink, #33200f);
  --ss-line: var(--dp-line, rgba(60, 35, 12, .12));
  --ss-accent: var(--dp-accent, #b85a1c);
  --ss-radius: var(--dp-radius, 18px);
  --ss-font: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ss-height: 340px;
  font-family: var(--ss-font);
}
:host([theme="dark"]) {
  --ss-bg: var(--dp-surface, #17100b);
  --ss-ink: var(--dp-ink, #fff1e2);
  --ss-line: var(--dp-line, rgba(255, 230, 205, .14));
  --ss-accent: var(--dp-accent, #ffb36b);
}
.frame {
  position: relative; isolation: isolate; overflow: hidden;
  height: var(--ss-height); border-radius: var(--ss-radius);
  background: var(--ss-bg); color: var(--ss-ink);
  display: grid; place-items: center;
}
.fallback, canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: -1; }
canvas[hidden] { display: none; }
.frame::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px var(--ss-line); pointer-events: none; }
.content { padding: 24px; text-align: center; max-width: 100%; }
::slotted(a:focus-visible), ::slotted(button:focus-visible) { outline: 2px solid var(--ss-accent); outline-offset: 3px; }
`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const num = (v, d, min, max) => (v === null || v === "" || Number.isNaN(Number(v)) ? d : Math.min(max, Math.max(min, Number(v))));

export class DpShaderSurfaces extends HTMLElement {
  static observedAttributes = ["surface", "palette", "speed", "intensity", "grain", "theme", "reduced-motion", "fallback"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <div class="frame" part="surface">
        <div class="fallback" aria-hidden="true"></div>
        <canvas aria-hidden="true" hidden></canvas>
        <div class="content"><slot></slot></div>
      </div>`;
    this._canvas = this.shadowRoot.querySelector("canvas");
    this._fallbackEl = this.shadowRoot.querySelector(".fallback");
    this._programs = {};
    this._clock = 7;
    this._visible = true;
    this._tick = this._tick.bind(this);
    this._wake = () => this._schedule();
    this._canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this._lost = true; this._render(); });
    this._canvas.addEventListener("webglcontextrestored", () => { this._lost = false; this._programs = {}; this._render(); });
  }

  /** "webgl2" 或 "fallback" */
  get renderer() { return this._mode || "fallback"; }

  connectedCallback() {
    this._media = matchMedia("(prefers-reduced-motion: reduce)");
    this._media.addEventListener("change", this._wake);
    document.addEventListener("visibilitychange", this._wake);
    this._ro = new ResizeObserver(() => this._render());
    this._ro.observe(this);
    this._io = new IntersectionObserver(([e]) => { this._visible = e.isIntersecting; this._schedule(); });
    this._io.observe(this);
    this._render();
  }

  disconnectedCallback() {
    this._media.removeEventListener("change", this._wake);
    document.removeEventListener("visibilitychange", this._wake);
    this._ro.disconnect();
    this._io.disconnect();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  attributeChangedCallback() { if (this.isConnected) this._render(); }

  /** 回到初始时刻重新播放 */
  replay() { this._clock = 7; this._render(); }

  _state() {
    const surface = SURFACES.includes(this.getAttribute("surface")) ? this.getAttribute("surface") : "glass";
    const fallbackPalette = { glass: "amber", horizon: "violet", dots: "dusk", print: "honey" }[surface];
    const name = Object.hasOwn(PALETTES, this.getAttribute("palette")) ? this.getAttribute("palette") : fallbackPalette;
    const dark = this.getAttribute("theme") === "dark";
    return { surface, dark, colors: PALETTES[name][dark ? "dark" : "light"] };
  }

  _still() {
    return this.hasAttribute("reduced-motion") || this._media?.matches || num(this.getAttribute("speed"), 1, 0, 3) === 0;
  }

  _program(surface) {
    if (surface in this._programs) return this._programs[surface];
    const gl = this._gl;
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + FRAG[surface]]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return (this._programs[surface] = null);
    const u = {};
    for (const k of ["uRes", "uTime", "uAmt", "uGrain", "uDark", "uC0", "uC1", "uC2", "uC3"]) u[k] = gl.getUniformLocation(program, k);
    return (this._programs[surface] = { program, u });
  }

  _paintFallback({ surface, dark, colors: [c0, c1, c2, c3] }) {
    const dotBg = dark ? c0 : c3;
    this._fallbackEl.style.background = {
      glass: `radial-gradient(120% 90% at 20% 0%, ${c3}, transparent 55%), radial-gradient(90% 120% at 75% 110%, transparent 38%, ${c2} 46%, ${c3} 49%, transparent 60%), linear-gradient(25deg, ${c1}, ${c0} 50%, ${c2})`,
      horizon: `radial-gradient(75% 85% at 50% 112%, ${c1} 30%, ${c3} 50%, ${c2} 60%, ${c1} 76%, ${c0} 100%)`,
      dots: `radial-gradient(circle, ${c2} 1.4px, transparent 2px) 0 0 / 9px 9px, radial-gradient(70% 60% at 50% 45%, ${c1}, ${dotBg})`,
      print: `radial-gradient(circle, ${c1} 3px, transparent 3.6px) 0 0 / 11px 10px, linear-gradient(45deg, ${c0}, ${c2})`,
    }[surface];
  }

  _render() {
    const state = this._state();
    this._paintFallback(state);
    let ready = null;
    if (!this.hasAttribute("fallback") && !this._lost) {
      this._gl ||= this._canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
      if (this._gl) ready = this._program(state.surface);
    }
    this._active = ready && { ...state, ...ready };
    this._mode = ready ? "webgl2" : "fallback";
    this._canvas.hidden = !ready;
    this.dataset.renderer = this._mode;
    this._draw();
    this._schedule();
  }

  _draw() {
    const a = this._active;
    if (!a) return;
    const gl = this._gl;
    const scale = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(1, Math.round(this._canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(this._canvas.clientHeight * scale));
    if (this._canvas.width !== w || this._canvas.height !== h) { this._canvas.width = w; this._canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.useProgram(a.program);
    gl.uniform2f(a.u.uRes, w, h);
    gl.uniform1f(a.u.uTime, this._clock);
    gl.uniform1f(a.u.uAmt, num(this.getAttribute("intensity"), 0.8, 0, 1));
    gl.uniform1f(a.u.uGrain, num(this.getAttribute("grain"), 0.35, 0, 1));
    gl.uniform1f(a.u.uDark, a.dark ? 1 : 0);
    a.colors.forEach((c, i) => gl.uniform3fv(a.u["uC" + i], rgb(c)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  _schedule() {
    const run = this.isConnected && this._active && this._visible && !document.hidden && !this._still();
    if (run && !this._raf) { this._last = 0; this._raf = requestAnimationFrame(this._tick); }
    if (!run) { cancelAnimationFrame(this._raf); this._raf = 0; }
    if (!run) this._draw();
  }

  _tick(now) {
    this._raf = 0;
    if (this._last) this._clock += Math.min(0.05, (now - this._last) / 1000) * num(this.getAttribute("speed"), 1, 0, 3);
    this._last = now;
    this._draw();
    if (!this._still() && this._visible && !document.hidden) this._raf = requestAnimationFrame(this._tick);
  }
}

if (!customElements.get("dp-shader-surfaces")) customElements.define("dp-shader-surfaces", DpShaderSurfaces);
