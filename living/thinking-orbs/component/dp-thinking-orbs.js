// <dp-thinking-orbs>：AI 思考光球（原创 WebGL2 绘制，无 WebGL2 时退回 Canvas 2D）
// 五种状态：idle 静息呼吸 / listening 专注倾听 / thinking 深度推演 / speaking 灵光输出 / alert 阻塞提醒
// 三种形态：form="hero" 大球特写 / "inline" 输入框行内迷你球 / "compare" 五态同屏对比
// 属性：state、form、palette(aurora|ember|mono|theme)、theme="dark"、reduced-motion、level(0-1)、placeholder
// 事件：dp-orb-state { state }、dp-orb-palette { palette }
// 方法：setState(s)、replay()、属性 state / level

const TAG = "dp-thinking-orbs";
const STATE_ORDER = ["idle", "listening", "thinking", "speaking", "alert"];
const FORMS = ["hero", "inline", "compare"];
const PALETTE_ORDER = ["aurora", "ember", "mono", "theme"];

const STATE_META = {
  idle: { name: "静息呼吸", short: "静息", desc: "等待指令，缓慢呼吸，内部几乎静止。" },
  listening: { name: "专注倾听", short: "倾听", desc: "球体随输入的起伏轻轻收放，色调偏冷青。" },
  thinking: { name: "深度推演", short: "推演", desc: "内部旋涡加速，光芯收紧变亮，色调深邃。" },
  speaking: { name: "灵光输出", short: "输出", desc: "暖色脉冲跟着节奏向外送出内容。" },
  alert: { name: "阻塞提醒", short: "提醒", desc: "琥珀红双拍心跳并轻颤，需要你来处理。" },
};
const PALETTE_META = {
  aurora: { name: "极光" },
  ember: { name: "熔岩" },
  mono: { name: "墨灰" },
  theme: { name: "跟随主题" },
};

// 每个状态的连续参数：所有数值在切换时指数平滑，角速度与相位做积分，所以不会跳变
const NUM_KEYS = ["spin", "flow", "freq", "amp", "swirl", "glow", "core", "breath", "breathHz", "beatS", "beatA", "beatHz", "shake", "lvl", "temp"];
const STATES = {
  idle:      { spin: 0.16, flow: 0.32, freq: 1.5, amp: 0.32, swirl: 0.3, glow: 0.5,  core: 0.22, breath: 0.045, breathHz: 0.2,  beatS: 0,     beatA: 0,    beatHz: 1,    shake: 0,     lvl: 0,    temp: 0.3 },
  listening: { spin: 0.4,  flow: 0.6,  freq: 2.0, amp: 0.5,  swirl: 0.8, glow: 0.75, core: 0.4,  breath: 0.015, breathHz: 0.55, beatS: 0,     beatA: 0,    beatHz: 1,    shake: 0,     lvl: 0.07, temp: 0.2 },
  thinking:  { spin: 1.55, flow: 1.7,  freq: 3.7, amp: 1.0,  swirl: 2.8, glow: 0.95, core: 0.85, breath: 0.012, breathHz: 0.9,  beatS: 0,     beatA: 0,    beatHz: 1,    shake: 0,     lvl: 0,    temp: 0.05 },
  speaking:  { spin: 0.85, flow: 1.15, freq: 2.7, amp: 0.72, swirl: 1.3, glow: 1.1,  core: 0.7,  breath: 0.01,  breathHz: 0.7,  beatS: 0.055, beatA: 0,    beatHz: 2.4,  shake: 0,     lvl: 0,    temp: 0.72 },
  alert:     { spin: 0.5,  flow: 0.95, freq: 2.4, amp: 0.62, swirl: 0.6, glow: 1.0,  core: 0.62, breath: 0,     breathHz: 0.5,  beatS: 0,     beatA: 0.06, beatHz: 1.25, shake: 0.012, lvl: 0,    temp: 0.96 },
};
const IDX = {};
NUM_KEYS.forEach((k, i) => { IDX[k] = i; });
const NK = NUM_KEYS.length;
const TAU = 0.42; // 状态切换的平滑时间常数（秒）

// 色板：每个状态三色 [深处, 中段, 光芯]
const PALETTES = {
  aurora: {
    idle: ["#1b2a6b", "#5a7bff", "#b9d4ff"],
    listening: ["#0b4a5e", "#1fc2c9", "#b8fff0"],
    thinking: ["#2a1070", "#8a4dff", "#ff9af0"],
    speaking: ["#8a4a1a", "#ffb347", "#fff1c2"],
    alert: ["#7a1020", "#ff5a4a", "#ffd2a0"],
  },
  ember: {
    idle: ["#4a1d22", "#c4523a", "#ffc9a0"],
    listening: ["#5a2a10", "#e8893a", "#ffe0a8"],
    thinking: ["#3a0f2a", "#d0407a", "#ffb0c8"],
    speaking: ["#6a4a10", "#f2c14e", "#fff6d0"],
    alert: ["#6a0f14", "#ff3b30", "#ffd0b0"],
  },
  mono: {
    idle: ["#2a2d35", "#8b93a5", "#e6eaf2"],
    listening: ["#30343d", "#a0a8b9", "#f0f3f8"],
    thinking: ["#15171c", "#6d7488", "#ffffff"],
    speaking: ["#3a3d45", "#b7bdcc", "#ffffff"],
    alert: ["#2a2d35", "#d49a94", "#fff0ec"],
  },
};
const THEME_HUE = { idle: 0, listening: -32, thinking: 34, speaking: 72, alert: null };
const DEFAULT_ACCENT = [0.145, 0.388, 0.922];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function parseColor(str) {
  const s = String(str || "").trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return hexToRgb("#" + m[1].split("").map((c) => c + c).join(""));
  m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) return hexToRgb("#" + m[1]);
  m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
  if (m) return [Math.min(1, m[1] / 255), Math.min(1, m[2] / 255), Math.min(1, m[3] / 255)];
  return DEFAULT_ACCENT.slice();
}
function rgbToHsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
function themeColors(accent, state) {
  const [h, s0] = rgbToHsl(accent);
  const s = Math.max(0.55, Math.min(0.92, s0));
  const hue = THEME_HUE[state] == null ? 10 : h + THEME_HUE[state];
  return [hslToRgb(hue, s, 0.27), hslToRgb(hue + 8, s, 0.55), hslToRgb(hue + 18, Math.min(1, s + 0.05), 0.84)];
}
function stateColors(palette, state, accent) {
  if (palette === "theme") return themeColors(accent, state);
  const p = Object.hasOwn(PALETTES, palette) ? PALETTES[palette] : PALETTES.aurora;
  return p[state].map(hexToRgb);
}
const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);
const css = (rgb, a = 1) => `rgba(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)},${a})`;

// ---------------- 着色器 ----------------
const VERT = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  v_uv = p * 2.0 - 1.0;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform vec2 u_res;
uniform float u_rot, u_flow, u_swirl, u_freq, u_amp, u_glow, u_core, u_pulse, u_temp;
uniform float u_dark, u_seed, u_shake, u_R, u_halo;
uniform vec3 u_cA, u_cB, u_cC;
uniform vec2 u_light;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm4(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
float fbm3(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

void main() {
  vec2 uv = v_uv;
  uv.x -= u_shake;
  float R = u_R * (1.0 + u_pulse);
  vec2 p = uv / R;
  float r2 = dot(p, p);
  float r = sqrt(r2);
  float px = 2.0 / (u_res.y * R);
  float outer = 1.0 - smoothstep(1.0 - px * 1.2, 1.0 + px * 1.2, r);

  // 外圈柔光：半径越大越淡，画布边缘归零
  float hr = max(r - 1.0, 0.0);
  float fade = 1.0 - smoothstep(0.55, 1.0, length(v_uv));
  float halo = (exp(-hr * 3.4) * 0.5 + exp(-hr * 1.25) * 0.2) * u_glow * u_halo * fade;
  vec3 haloCol = mix(u_cB, u_cC, 0.25 + 0.2 * u_core);
  float dither = (hash(vec3(gl_FragCoord.xy, 3.7)) - 0.5) / 255.0;

  if (r > 1.0 + px * 2.0) {
    o = vec4(haloCol * halo + dither * halo, halo * (u_dark > 0.5 ? 0.7 : 0.8));
    return;
  }

  float z = sqrt(max(1.0 - r2, 0.0));
  vec3 n = vec3(p, z);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 rf = refract(-V, n, 0.72);
  float tw = u_swirl * (1.0 - r2);

  mat3 M1 = rotY(u_rot) * rotX(0.38);
  mat3 M2 = rotY(-u_rot * 1.7 + 1.3) * rotX(-0.5);

  // 外层：折射后采样的液态能量，做两次域扭曲
  vec3 s1 = rotZ(tw) * (n * 0.9 + rf * 0.35);
  vec3 q = (M1 * s1) * u_freq + u_seed;
  float t = u_flow;
  float w1 = fbm3(q + vec3(0.0, t * 0.35, 0.0));
  float w2 = fbm3(q * 1.15 + vec3(5.2, 1.3, -t * 0.3));
  float f = fbm4(q + u_amp * 2.2 * vec3(w1 - 0.5, w2 - 0.5, w1 - w2) + vec3(t * 0.12));

  // 内层：更深的光芯，旋转方向相反
  vec3 s2 = rotZ(-tw * 1.4) * (n * 0.3 + rf * 0.85);
  float g = fbm3((M2 * s2) * u_freq * 0.8 + vec3(t * 0.2, 2.1 + u_seed, -t * 0.15));

  float ridge = pow(1.0 - abs(2.0 * f - 1.0), 3.0);
  vec3 col = mix(u_cA, u_cB, smoothstep(0.22, 0.72, f));
  col *= mix(0.7, 1.15, f);
  col += u_cC * ridge * (0.22 + 0.4 * u_core);
  col = mix(col, col * (0.6 + 0.85 * g), 0.5);

  float cd = exp(-r2 * 4.2);
  float coreMask = cd * (0.25 + 0.95 * u_core) * (0.55 + 0.9 * g);
  col = mix(col, u_cC, clamp(coreMask, 0.0, 1.0) * 0.55);
  col += u_cC * coreMask * 0.28;

  // 玻璃厚度：边缘向深色吸收
  float edge = 1.0 - z;
  col = mix(col, u_cA * 0.6, pow(edge, 2.0) * 0.55);

  // 菲涅尔边缘高光
  float fr = pow(edge, 3.0);
  vec3 rimTint = mix(vec3(0.74, 0.9, 1.0), vec3(1.0, 0.86, 0.7), u_temp);
  col += rimTint * fr * (0.38 + 0.3 * u_dark);
  col += u_cB * pow(edge, 1.6) * 0.22;

  // 主高光与柔和光泽，光源跟随指针
  vec3 L = normalize(vec3(-0.45 + u_light.x, 0.6 + u_light.y, 0.7));
  float sp = pow(max(dot(reflect(-L, n), V), 0.0), 46.0);
  col += vec3(1.0) * sp * 0.85;
  col += rimTint * smoothstep(0.55, 0.95, dot(n, L)) * 0.16;

  // 下方折射回光
  vec3 L2 = normalize(vec3(0.55, -0.65, 0.35));
  col += u_cC * pow(max(dot(n, L2), 0.0), 3.0) * pow(edge, 0.8) * 0.33;

  col = 1.0 - exp(-col * 1.15);
  col = pow(col, vec3(0.95));
  col += dither;

  vec3 haloPart = haloCol * halo * (1.0 - outer);
  float a = outer + halo * (u_dark > 0.5 ? 0.7 : 0.8) * (1.0 - outer);
  o = vec4(col * outer + haloPart, a);
}`;

const UNIFORMS = ["u_res", "u_rot", "u_flow", "u_swirl", "u_freq", "u_amp", "u_glow", "u_core", "u_pulse", "u_temp", "u_dark", "u_seed", "u_shake", "u_R", "u_halo", "u_cA", "u_cB", "u_cC", "u_light"];

// ---------------- 单个光球：状态平滑、相位积分与绘制 ----------------
class Orb {
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.R = opts.R;
    this.halo = opts.halo;
    this.seed = opts.seed;
    this.q = 1;
    this.dark = false;
    this.cur = new Float32Array(NK + 9);
    this.tgt = new Float32Array(NK + 9);
    this.ready = false;
    this.rot = 0.6 + opts.seed * 0.37;
    this.flow = 2.3 + opts.seed;
    this.bph = opts.seed * 0.31;
    this.tph = 0;
    this.pulse = 0;
    this.shakeX = 0;
    this.core = 0.3;
    this.levelS = 0;
    this.levelExt = null;
    this.kick = 0;
    this.lx = 0; this.ly = 0; this.tx = 0; this.ty = 0;
    this.gl = null;
    this.prog = null;
    this.loc = null;
    this.ctx2d = null;
    this.lost = false;
    this.w = 1; this.h = 1;
    this._onLost = (e) => { e.preventDefault(); this.lost = true; };
    this._onRestore = () => { this.lost = false; this._buildProgram(); };
    canvas.addEventListener("webglcontextlost", this._onLost);
    canvas.addEventListener("webglcontextrestored", this._onRestore);
    this._init();
  }

  _init() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) {
      this.ctx2d = this.canvas.getContext("2d");
      return;
    }
    this.gl = gl;
    this._buildProgram();
  }

  _buildProgram() {
    const gl = this.gl;
    if (!gl) return;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("[dp-thinking-orbs] shader", gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      this.prog = null;
      return;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("[dp-thinking-orbs] link", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      this.prog = null;
      return;
    }
    this.prog = prog;
    this.loc = {};
    for (const name of UNIFORMS) this.loc[name] = gl.getUniformLocation(prog, name);
  }

  setTarget(state, cols, snap) {
    const d = STATES[state];
    NUM_KEYS.forEach((k, i) => { this.tgt[i] = d[k]; });
    for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) this.tgt[NK + j * 3 + c] = cols[j][c];
    if (snap || !this.ready) {
      this.cur.set(this.tgt);
      this.ready = true;
    }
  }

  resize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.q;
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.w = w; this.h = h;
  }

  get(k) { return this.cur[IDX[k]]; }

  step(dt, reduced, nowMs) {
    const c = this.cur;
    if (reduced) {
      c.set(this.tgt);
      this.pulse = 0; this.shakeX = 0; this.kick = 0; this.levelS = 0;
      this.core = c[IDX.core];
      this.lx = this.tx; this.ly = this.ty;
      return;
    }
    const k = 1 - Math.exp(-dt / TAU);
    for (let i = 0; i < c.length; i++) c[i] += (this.tgt[i] - c[i]) * k;
    const T2 = Math.PI * 2;
    this.rot += c[IDX.spin] * dt;
    this.flow += c[IDX.flow] * dt;
    this.bph += c[IDX.breathHz] * dt;
    this.tph += c[IDX.beatHz] * dt;

    let pulse = Math.sin(this.bph * T2) * c[IDX.breath];
    const f = this.tph - Math.floor(this.tph);
    const sp = Math.pow(0.5 + 0.5 * Math.sin(this.tph * T2 - 1.2), 2.4);
    const d0 = Math.min(f, 1 - f);
    const d1 = Math.abs(f - 0.24);
    const al = Math.exp(-Math.pow(d0 / 0.07, 2)) + 0.65 * Math.exp(-Math.pow(d1 / 0.07, 2));
    pulse += c[IDX.beatS] * sp + c[IDX.beatA] * al;

    const t = nowMs * 0.001;
    const sim = Math.max(0, Math.min(1, 0.5 + 0.34 * Math.sin(t * 2.3) + 0.26 * Math.sin(t * 5.7 + 1.3) * Math.sin(t * 0.9)));
    const lv = this.levelExt == null ? sim : this.levelExt;
    this.levelS += (lv - this.levelS) * (1 - Math.exp(-dt / 0.09));
    pulse += c[IDX.lvl] * this.levelS;

    this.kick *= Math.exp(-dt * 4.5);
    pulse -= 0.05 * this.kick;
    this.pulse = pulse;
    this.shakeX = c[IDX.shake] * Math.sin(t * 52) * al;
    this.core = c[IDX.core] + c[IDX.lvl] * this.levelS * 4;
    const kl = 1 - Math.exp(-dt / 0.15);
    this.lx += (this.tx - this.lx) * kl;
    this.ly += (this.ty - this.ly) * kl;
  }

  draw() {
    if (this.lost) return;
    if (this.gl) this._drawGL();
    else if (this.ctx2d) this._draw2D();
  }

  _drawGL() {
    const gl = this.gl;
    if (!gl || !this.prog) return;
    const c = this.cur;
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    const L = this.loc;
    gl.uniform2f(L.u_res, this.w, this.h);
    gl.uniform1f(L.u_rot, this.rot);
    gl.uniform1f(L.u_flow, this.flow);
    gl.uniform1f(L.u_swirl, c[IDX.swirl]);
    gl.uniform1f(L.u_freq, c[IDX.freq]);
    gl.uniform1f(L.u_amp, c[IDX.amp]);
    gl.uniform1f(L.u_glow, c[IDX.glow]);
    gl.uniform1f(L.u_core, this.core);
    gl.uniform1f(L.u_pulse, this.pulse);
    gl.uniform1f(L.u_temp, c[IDX.temp]);
    gl.uniform1f(L.u_dark, this.dark ? 1 : 0);
    gl.uniform1f(L.u_seed, this.seed);
    gl.uniform1f(L.u_shake, this.shakeX);
    gl.uniform1f(L.u_R, this.R);
    gl.uniform1f(L.u_halo, this.halo);
    gl.uniform3f(L.u_cA, c[NK], c[NK + 1], c[NK + 2]);
    gl.uniform3f(L.u_cB, c[NK + 3], c[NK + 4], c[NK + 5]);
    gl.uniform3f(L.u_cC, c[NK + 6], c[NK + 7], c[NK + 8]);
    gl.uniform2f(L.u_light, this.lx, this.ly);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // 无 WebGL2 时的退路：几层径向渐变叠出球体，仍随状态变色与旋转
  _draw2D() {
    const ctx = this.ctx2d;
    const w = this.w, h = this.h, c = this.cur;
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) / 2 * this.R * (1 + this.pulse);
    const A = [c[NK], c[NK + 1], c[NK + 2]];
    const B = [c[NK + 3], c[NK + 4], c[NK + 5]];
    const C = [c[NK + 6], c[NK + 7], c[NK + 8]];
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, Math.min(w, h) / 2);
    halo.addColorStop(0, css(B, 0.45 * c[IDX.glow] * this.halo));
    halo.addColorStop(1, css(B, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    const px = cx + this.lx * R * 0.3, py = cy - this.ly * R * 0.3;
    const body = ctx.createRadialGradient(px - R * 0.25, py - R * 0.3, R * 0.05, cx, cy, R);
    body.addColorStop(0, css(C, 1));
    body.addColorStop(0.45, css(B, 1));
    body.addColorStop(1, css(A, 1));
    ctx.beginPath();
    ctx.arc(cx + this.shakeX * w / 2, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const a = this.rot * (1 + i * 0.6) + i * 2.1;
      const bx = cx + Math.cos(a) * R * 0.42, by = cy + Math.sin(a * 1.3) * R * 0.42;
      const blob = ctx.createRadialGradient(bx, by, 0, bx, by, R * (0.55 + 0.1 * Math.sin(this.flow + i)));
      blob.addColorStop(0, css(C, 0.32));
      blob.addColorStop(1, css(C, 0));
      ctx.fillStyle = blob;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
    const rim = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
    rim.addColorStop(0, "rgba(255,255,255,0)");
    rim.addColorStop(1, "rgba(255,255,255,0.42)");
    ctx.beginPath();
    ctx.arc(cx + this.shakeX * w / 2, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = rim;
    ctx.fill();
  }

  destroy() {
    this.canvas.removeEventListener("webglcontextlost", this._onLost);
    this.canvas.removeEventListener("webglcontextrestored", this._onRestore);
    const gl = this.gl;
    if (gl) {
      if (this.prog) gl.deleteProgram(this.prog);
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    }
    this.prog = null;
    this.loc = null;
    this.gl = null;
    this.ctx2d = null;
  }
}

// ---------------- 样式 ----------------
const CSS = `
:host {
  display: block;
  box-sizing: border-box;
  width: 100%;
  max-width: 980px;
  min-width: 0;
  --_bg: var(--dp-surface, #ffffff);
  --_bg2: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_r: var(--dp-radius, 12px);
  --_font: var(--dp-font, system-ui, -apple-system, sans-serif);
  font-family: var(--_font);
  color: var(--_ink);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #16171b);
  --_bg2: var(--dp-surface-subtle, #202228);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #7aa2ff);
  --_line: var(--dp-line, rgba(244, 244, 245, 0.16));
}
*, *::before, *::after { box-sizing: border-box; }
.root { container: orb / inline-size; width: 100%; }
.card {
  background: var(--_bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) + 6px);
  padding: 20px;
  font-family: var(--_font);
  display: grid;
  gap: 18px;
}
.sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0;
  clip-path: inset(50%); white-space: nowrap; border: 0;
}
canvas { display: block; width: 100%; height: 100%; }
.hero { display: grid; gap: 18px; }
.stage {
  position: relative;
  display: grid;
  place-items: center;
  padding: 12px;
  border-radius: var(--_r);
  background: radial-gradient(ellipse at 50% 42%, var(--_bg2), var(--_bg) 78%);
  border: 1px solid var(--_line);
}
.orb-wrap { position: relative; z-index: 1; width: min(100%, 460px); aspect-ratio: 1 / 1; touch-action: manipulation; }
.floor {
  position: absolute; left: 50%; bottom: calc(12px + 6%);
  width: 42%; height: 6%; transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--glow, var(--_accent)) 42%, transparent), transparent);
  filter: blur(8px);
  pointer-events: none;
}
.info { display: grid; gap: 16px; align-content: center; min-width: 0; }
.name { margin: 0; font-size: 1.375rem; font-weight: 600; line-height: 1.25; }
.desc { margin: 4px 0 0; font-size: 0.875rem; line-height: 1.55; color: var(--_muted); }
.lbl { margin: 0 0 8px; font-size: 0.75rem; letter-spacing: 0.04em; color: var(--_muted); }
.meters { display: grid; gap: 10px; margin: 0; }
.m { display: grid; grid-template-columns: 5.5em minmax(0, 1fr) 5.5em; align-items: center; gap: 10px; font-size: 0.8125rem; }
.m dt { color: var(--_muted); }
.m dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; color: var(--_ink); }
.track { position: relative; height: 6px; border-radius: 999px; background: var(--_line); }
.fill { position: absolute; inset: 0; border-radius: 999px; background: var(--_accent); transform-origin: left center; transform: scaleX(0); }
.track.temp { background: linear-gradient(90deg, #6aa5ff, #c9b8ff 40%, #ffb36b 72%, #ff6a55); }
.mark {
  position: absolute; top: 50%; left: calc(var(--p, 0) * 100%);
  width: 12px; height: 12px; margin: -6px 0 0 -6px;
  border-radius: 50%; background: var(--_ink); border: 2px solid var(--_bg);
}
.group { display: flex; flex-wrap: wrap; gap: 8px; }
.chip, .pal, .tile, .send {
  font: inherit; color: var(--_ink); cursor: pointer;
  border: 1px solid var(--_line);
  background: var(--_bg);
  transition: background-color 0.2s ease-out, border-color 0.2s ease-out, color 0.2s ease-out, box-shadow 0.2s ease-out, transform 0.16s ease-out;
}
.chip, .pal {
  display: inline-flex; align-items: center; gap: 8px;
  min-height: 40px; padding: 8px 12px;
  border-radius: var(--_r);
  font-size: 0.8125rem;
}
.dot { width: 10px; height: 10px; border-radius: 50%; background: var(--dot, var(--_accent)); box-shadow: 0 0 8px var(--dot, transparent); flex: none; }
.swatch { width: 22px; height: 12px; border-radius: 999px; background: var(--sw, var(--_accent)); flex: none; }
.chip:active, .pal:active, .tile:active, .send:active { transform: scale(0.97); }
.chip[aria-checked="true"], .pal[aria-checked="true"], .tile[aria-checked="true"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 13%, var(--_bg));
}
.chip:focus-visible, .pal:focus-visible, .tile:focus-visible, .send:focus-visible {
  outline: 2px solid var(--_accent); outline-offset: 2px;
}
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 12px; }
.tile {
  display: grid; justify-items: center; align-content: start; gap: 4px;
  padding: 10px 8px 14px; border-radius: var(--_r);
  background: var(--_bg2); text-align: center; min-width: 0;
}
.tile .orb-wrap { width: min(100%, 150px); }
.tname { font-size: 0.875rem; font-weight: 600; }
.tdesc { font-size: 0.75rem; line-height: 1.45; color: var(--_muted); }
.composer {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 10px 8px 8px;
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) + 22px);
  background: var(--_bg2);
  transition: border-color 0.2s ease-out, box-shadow 0.2s ease-out;
}
.composer:focus-within {
  border-color: var(--_accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 22%, transparent);
}
.mini { flex: none; width: 48px; height: 48px; }
.composer input {
  flex: 1; min-width: 0; border: 0; outline: none; background: transparent;
  font: inherit; font-size: 0.9375rem; color: var(--_ink);
}
.composer input::placeholder { color: var(--_muted); }
.send {
  flex: none; display: grid; place-items: center;
  width: 36px; height: 36px; padding: 0; border-radius: 50%;
  background: var(--_accent); border-color: var(--_accent); color: var(--_bg);
}
.send svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.hint { margin: 0; font-size: 0.8125rem; line-height: 1.5; color: var(--_muted); }
.hint b { color: var(--_ink); font-weight: 600; }
@container orb (min-width: 640px) {
  .hero { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); align-items: center; gap: 24px; }
}
@media (hover: hover) and (pointer: fine) {
  .chip:hover, .pal:hover, .tile:hover { border-color: var(--_accent); }
  .send:hover { transform: scale(1.06); }
}
:host([reduced-motion]) .chip, :host([reduced-motion]) .pal, :host([reduced-motion]) .tile, :host([reduced-motion]) .send, :host([reduced-motion]) .composer { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .chip, .pal, .tile, .send, .composer { transition: none; }
}
`;

const SVG_NS = "http://www.w3.org/2000/svg";
const h = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

class DpThinkingOrbs extends HTMLElement {
  static get observedAttributes() {
    return ["state", "form", "palette", "theme", "reduced-motion", "level", "placeholder"];
  }

  constructor() {
    super();
    this._shadow = this.attachShadow({ mode: "open" });
    this._shadow.innerHTML = `<style>${CSS}</style><div class="root"></div>`;
    this._rootEl = this._shadow.querySelector(".root");
    this._connected = false;
    this._state = "idle";
    this._orbs = [];
    this._raf = 0;
    this._timers = new Set();
    this._ac = null;
    this._cac = null;
    this._ro = null;
    this._io = null;
    this._mq = null;
    this._visible = true;
    this._last = 0;
    this._q = 1;
    this._fAcc = 0;
    this._fN = 0;
    this._frame = 0;
    this._busy = false;
    this._accent = DEFAULT_ACCENT.slice();
    this._accentStr = "";
    this._ui = null;
    this._loopBound = (ts) => this._loop(ts);
  }

  get state() { return this._state; }
  set state(v) { this.setAttribute("state", v); }
  get level() { return this.hasAttribute("level") ? Number(this.getAttribute("level")) : null; }
  set level(v) { if (v == null) this.removeAttribute("level"); else this.setAttribute("level", String(v)); }

  setState(s) { this.setAttribute("state", pick(s, STATE_ORDER, "idle")); }

  replay() {
    this._clearTimers();
    this._busy = false;
    STATE_ORDER.forEach((s, i) => this._later(() => this.setAttribute("state", s), i * 2400));
    this._later(() => this.setAttribute("state", "idle"), STATE_ORDER.length * 2400);
  }

  connectedCallback() {
    if (this._connected) return;
    this._connected = true;
    this._ac = new AbortController();
    const sig = this._ac.signal;
    this._mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    this._mq.addEventListener("change", () => this._onMotionChange(), { signal: sig });
    document.addEventListener("visibilitychange", () => this._kick(), { signal: sig });
    if (typeof IntersectionObserver === "function") {
      this._io = new IntersectionObserver((es) => {
        this._visible = es[es.length - 1].isIntersecting;
        if (this._visible) this._kick();
      });
      this._io.observe(this);
    }
    this._state = pick(this.getAttribute("state"), STATE_ORDER, "idle");
    this._q = 1;
    this._mount();
  }

  disconnectedCallback() {
    this._connected = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._clearTimers();
    this._busy = false;
    if (this._io) this._io.disconnect();
    this._io = null;
    if (this._ac) this._ac.abort();
    this._ac = null;
    this._mq = null;
    this._unmount();
    this._last = 0;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._connected || oldV === newV) return;
    if (name === "state") {
      this._applyState(pick(newV, STATE_ORDER, "idle"));
    } else if (name === "form") {
      this._mount();
    } else if (name === "palette") {
      this._retarget(false);
      this._syncUI();
      this._kick();
    } else if (name === "theme") {
      this._syncDark();
      this._syncAccent(true);
      this._retarget(false);
      this._kick();
    } else if (name === "reduced-motion") {
      this._onMotionChange();
    } else if (name === "level") {
      this._syncLevel();
      this._kick();
    } else if (name === "placeholder") {
      if (this._ui && this._ui.input) this._ui.input.placeholder = this._placeholder();
    }
  }

  // ---------- 内部：计时器、偏好 ----------
  _later(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      if (this._connected) fn();
    }, ms);
    this._timers.add(id);
    return id;
  }
  _clearTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers = new Set();
  }
  _reduced() {
    return this.hasAttribute("reduced-motion") || !!(this._mq && this._mq.matches);
  }
  _palette() { return pick(this.getAttribute("palette"), PALETTE_ORDER, "aurora"); }
  _placeholder() { return this.getAttribute("placeholder") || "问点什么，按回车发送"; }
  _onMotionChange() {
    for (const e of this._orbs) e.orb.setTarget(e.fixed || this._state, this._colors(e.fixed || this._state), true);
    this._last = 0;
    this._kick();
  }
  _syncDark() {
    const dark = this.getAttribute("theme") === "dark";
    for (const e of this._orbs) e.orb.dark = dark;
  }
  _syncLevel() {
    const v = this.level;
    const ext = v == null || Number.isNaN(v) ? null : Math.max(0, Math.min(1, v));
    for (const e of this._orbs) e.orb.levelExt = ext;
  }
  _syncAccent(force) {
    const s = getComputedStyle(this).getPropertyValue("--dp-accent").trim();
    if (!force && s === this._accentStr) return false;
    this._accentStr = s;
    this._accent = s ? parseColor(s) : DEFAULT_ACCENT.slice();
    return true;
  }
  _colors(state) { return stateColors(this._palette(), state, this._accent); }

  _retarget(snap) {
    const sn = snap || this._reduced();
    for (const e of this._orbs) {
      const st = e.fixed || this._state;
      e.orb.setTarget(st, this._colors(st), sn);
    }
  }

  // ---------- 挂载与卸载 ----------
  _mount() {
    this._unmount();
    const form = pick(this.getAttribute("form"), FORMS, "hero");
    this._form = form;
    this._cac = new AbortController();
    const sig = this._cac.signal;
    this._syncAccent(true);
    this._ui = { form, chips: [], pals: [], tiles: [] };
    const card = h("div", "card");
    if (form === "inline") this._buildInline(card, sig);
    else if (form === "compare") this._buildCompare(card, sig);
    else this._buildHero(card, sig);
    this._rootEl.replaceChildren(card);

    this._ro = new ResizeObserver(() => { this._resizeAll(); this._kick(); });
    for (const e of this._orbs) this._ro.observe(e.canvas);
    this._syncDark();
    this._syncLevel();
    this._resizeAll();
    this._retarget(true);
    this._syncUI();
    this._last = 0;
    this._kick();
  }

  _unmount() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._cac) this._cac.abort();
    this._cac = null;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    for (const e of this._orbs) e.orb.destroy();
    this._orbs = [];
    this._ui = null;
    this._rootEl.replaceChildren();
  }

  _resizeAll() {
    for (const e of this._orbs) {
      e.orb.q = this._q;
      const r = e.canvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) e.orb.resize(r.width, r.height);
    }
  }

  _addOrb(canvas, wrap, opts, fixed, sig) {
    const orb = new Orb(canvas, opts);
    const entry = { orb, canvas, wrap, fixed };
    this._orbs.push(entry);
    wrap.addEventListener("pointermove", (ev) => {
      if (ev.pointerType === "touch") return;
      const r = wrap.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0)) return;
      orb.tx = ((ev.clientX - r.left) / r.width - 0.5) * 0.9;
      orb.ty = -((ev.clientY - r.top) / r.height - 0.5) * 0.9;
      this._kick();
    }, { signal: sig });
    wrap.addEventListener("pointerleave", () => { orb.tx = 0; orb.ty = 0; this._kick(); }, { signal: sig });
    wrap.addEventListener("pointerdown", () => { orb.kick = 1; this._kick(); }, { signal: sig });
    return entry;
  }

  // ---------- 三种形态 ----------
  _buildHero(card, sig) {
    card.classList.add("hero");
    const stage = h("div", "stage");
    const floor = h("div", "floor");
    const wrap = h("div", "orb-wrap");
    const canvas = h("canvas");
    canvas.setAttribute("role", "img");
    wrap.append(canvas);
    stage.append(floor, wrap);
    this._addOrb(canvas, wrap, { R: 0.68, halo: 1, seed: 0.0 }, null, sig);

    const info = h("div", "info");
    const head = h("div");
    const name = h("p", "name");
    const desc = h("p", "desc");
    head.append(name, desc);
    const live = h("p", "sr");
    live.setAttribute("aria-live", "polite");

    const meters = h("dl", "meters");
    const mk = (label, cls) => {
      const row = h("div", "m");
      const dt = h("dt", null, label);
      const track = h("div", "track" + (cls ? " " + cls : ""));
      const dd = h("dd");
      row.append(dt, track, dd);
      meters.append(row);
      return { track, dd };
    };
    const mSpin = mk("角速度");
    const fSpin = h("div", "fill");
    mSpin.track.append(fSpin);
    const mFreq = mk("波纹频率");
    const fFreq = h("div", "fill");
    mFreq.track.append(fFreq);
    const mTemp = mk("色温", "temp");
    const mark = h("div", "mark");
    mTemp.track.append(mark);

    info.append(head, meters, this._chipsBlock(sig), this._palBlock(sig), live);
    card.append(stage, info);
    Object.assign(this._ui, { stage, name, desc, live, canvases: [canvas], meters: { fSpin, fFreq, mark, vSpin: mSpin.dd, vFreq: mFreq.dd, vTemp: mTemp.dd }, lastText: "" });
  }

  _buildInline(card, sig) {
    const form = h("form", "composer");
    form.setAttribute("autocomplete", "off");
    const mini = h("div", "mini");
    const canvas = h("canvas");
    canvas.setAttribute("role", "img");
    mini.append(canvas);
    const input = h("input");
    input.type = "text";
    input.placeholder = this._placeholder();
    input.setAttribute("aria-label", "向 AI 提问");
    const send = h("button", "send");
    send.type = "submit";
    send.setAttribute("aria-label", "发送");
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M12 19V5M5 12l7-7 7 7");
    svg.append(path);
    send.append(svg);
    form.append(mini, input, send);
    const hint = h("p", "hint");
    hint.setAttribute("aria-live", "polite");
    this._addOrb(canvas, mini, { R: 0.82, halo: 0.55, seed: 1.7 }, null, sig);

    input.addEventListener("focus", () => { if (!this._busy) this._flowSet("listening"); }, { signal: sig });
    input.addEventListener("blur", () => { if (!this._busy && !input.value.trim()) this._flowSet("idle"); }, { signal: sig });
    input.addEventListener("input", () => { if (!this._busy) this._flowSet(input.value.trim() ? "listening" : "idle"); }, { signal: sig });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (this._busy) return;
      if (!input.value.trim()) {
        this._busy = true;
        this._flowSet("alert");
        this._later(() => { this._busy = false; this._flowSet(this._shadow.activeElement === input ? "listening" : "idle"); }, 1800);
        return;
      }
      this._busy = true;
      this._flowSet("thinking");
      this._later(() => this._flowSet("speaking"), 2200);
      this._later(() => {
        this._busy = false;
        input.value = "";
        this._flowSet("idle");
      }, 4800);
    }, { signal: sig });

    card.append(form, hint, this._chipsBlock(sig), this._palBlock(sig));
    Object.assign(this._ui, { input, hint, canvases: [canvas] });
  }

  _buildCompare(card, sig) {
    const lbl = h("p", "lbl", "五种状态同屏，点选其一");
    const grid = h("div", "grid");
    grid.setAttribute("role", "radiogroup");
    grid.setAttribute("aria-label", "AI 状态");
    STATE_ORDER.forEach((s, i) => {
      const tile = h("button", "tile");
      tile.type = "button";
      tile.setAttribute("role", "radio");
      const wrap = h("div", "orb-wrap");
      const canvas = h("canvas");
      canvas.setAttribute("aria-hidden", "true");
      wrap.append(canvas);
      tile.append(wrap, h("span", "tname", STATE_META[s].name), h("span", "tdesc", STATE_META[s].desc));
      grid.append(tile);
      this._ui.tiles.push(tile);
      this._addOrb(canvas, wrap, { R: 0.7, halo: 0.9, seed: i * 1.9 }, s, sig);
    });
    this._bindRadio(grid, this._ui.tiles, (i) => this._userPick(STATE_ORDER[i]), sig);
    const live = h("p", "sr");
    live.setAttribute("aria-live", "polite");
    card.append(lbl, grid, this._palBlock(sig), live);
    Object.assign(this._ui, { live, lastText: "" });
  }

  _chipsBlock(sig) {
    const box = h("div");
    box.append(h("p", "lbl", "AI 状态"));
    const group = h("div", "group");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-label", "AI 状态");
    for (const s of STATE_ORDER) {
      const b = h("button", "chip");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.append(h("span", "dot"), document.createTextNode(STATE_META[s].short));
      group.append(b);
      this._ui.chips.push(b);
    }
    this._bindRadio(group, this._ui.chips, (i) => this._userPick(STATE_ORDER[i]), sig);
    box.append(group);
    return box;
  }

  _palBlock(sig) {
    const box = h("div");
    box.append(h("p", "lbl", "色板"));
    const group = h("div", "group");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-label", "色板");
    for (const p of PALETTE_ORDER) {
      const b = h("button", "pal");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.append(h("span", "swatch"), document.createTextNode(PALETTE_META[p].name));
      group.append(b);
      this._ui.pals.push(b);
    }
    this._bindRadio(group, this._ui.pals, (i) => {
      const p = PALETTE_ORDER[i];
      this.setAttribute("palette", p);
      this.dispatchEvent(new CustomEvent("dp-orb-palette", { detail: { palette: p }, bubbles: true, composed: true }));
    }, sig);
    box.append(group);
    return box;
  }

  _bindRadio(group, items, onPick, sig) {
    items.forEach((it, i) => it.addEventListener("click", () => onPick(i), { signal: sig }));
    group.addEventListener("keydown", (ev) => {
      const cur = items.indexOf(ev.target);
      if (cur < 0) return;
      const n = items.length;
      let next = -1;
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") next = (cur + 1) % n;
      else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") next = (cur - 1 + n) % n;
      else if (ev.key === "Home") next = 0;
      else if (ev.key === "End") next = n - 1;
      if (next < 0) return;
      ev.preventDefault();
      onPick(next);
      items[next].focus();
    }, { signal: sig });
  }

  // ---------- 状态 ----------
  _userPick(s) {
    this._clearTimers();
    this._busy = false;
    if (this.getAttribute("state") === s) {
      this._applyState(s);
      return;
    }
    this.setAttribute("state", s);
  }

  _flowSet(s) {
    if (this.getAttribute("state") !== s) this.setAttribute("state", s);
  }

  _applyState(s) {
    const changed = s !== this._state;
    this._state = s;
    this._retarget(false);
    this._syncUI();
    this._kick();
    if (changed) this.dispatchEvent(new CustomEvent("dp-orb-state", { detail: { state: s }, bubbles: true, composed: true }));
  }

  _syncUI() {
    const ui = this._ui;
    if (!ui) return;
    const st = this._state;
    const pal = this._palette();
    const setRadio = (items, idx) => items.forEach((it, i) => {
      it.setAttribute("aria-checked", i === idx ? "true" : "false");
      it.tabIndex = i === idx ? 0 : -1;
    });
    setRadio(ui.chips, STATE_ORDER.indexOf(st));
    setRadio(ui.tiles, STATE_ORDER.indexOf(st));
    setRadio(ui.pals, PALETTE_ORDER.indexOf(pal));
    ui.chips.forEach((b, i) => b.style.setProperty("--dot", css(this._colors(STATE_ORDER[i])[1])));
    ui.pals.forEach((b, i) => {
      const p = PALETTE_ORDER[i];
      const c = stateColors(p, "thinking", this._accent);
      const sw = b.firstChild;
      sw.style.setProperty("--sw", `linear-gradient(90deg, ${css(c[0])}, ${css(c[1])}, ${css(c[2])})`);
    });
    const meta = STATE_META[st];
    const text = `${meta.name}：${meta.desc}`;
    if (ui.name) ui.name.textContent = meta.name;
    if (ui.desc) ui.desc.textContent = meta.desc;
    if (ui.hint) {
      ui.hint.textContent = "";
      const b = h("b", null, meta.name);
      ui.hint.append(b, document.createTextNode(`：${meta.desc}`));
    }
    if (ui.live && ui.lastText !== text) {
      ui.lastText = text;
      ui.live.textContent = text;
    }
    ui.tiles.forEach((t, i) => {
      t.setAttribute("aria-label", `${STATE_META[STATE_ORDER[i]].name}，${STATE_META[STATE_ORDER[i]].desc}`);
    });
    if (ui.canvases) ui.canvases.forEach((c) => c.setAttribute("aria-label", `思考光球，当前状态：${meta.name}`));
  }

  _updateMeters() {
    const ui = this._ui;
    if (!ui || !ui.meters || !this._orbs.length) return;
    const orb = this._orbs[0].orb;
    const m = ui.meters;
    const deg = orb.get("spin") * 180 / Math.PI;
    const freq = orb.get("freq");
    const temp = orb.get("temp");
    const kelvin = Math.round((9000 - temp * 5400) / 100) * 100;
    m.fSpin.style.transform = `scaleX(${Math.max(0, Math.min(1, deg / 100)).toFixed(3)})`;
    m.fFreq.style.transform = `scaleX(${Math.max(0, Math.min(1, freq / 4)).toFixed(3)})`;
    m.mark.style.setProperty("--p", Math.max(0, Math.min(1, 1 - (kelvin - 3800) / 5200)).toFixed(3));
    m.vSpin.textContent = `${Math.round(deg)}°/s`;
    m.vFreq.textContent = `${freq.toFixed(1)} 周/圈`;
    m.vTemp.textContent = `${kelvin}K`;
    const c = orb.cur;
    const key = `${Math.round(c[NK + 3] * 255)},${Math.round(c[NK + 4] * 255)},${Math.round(c[NK + 5] * 255)}`;
    if (ui.glowKey !== key) {
      ui.glowKey = key;
      ui.stage.style.setProperty("--glow", `rgb(${key})`);
    }
  }

  // ---------- 渲染循环 ----------
  _kick() {
    if (!this._connected || this._raf || !this._orbs.length) return;
    this._raf = requestAnimationFrame(this._loopBound);
  }

  _loop(ts) {
    this._raf = 0;
    if (!this._connected) return;
    const reduced = this._reduced();
    const dt = this._last ? Math.min(0.05, Math.max(0, (ts - this._last) / 1000)) : 0.016;
    this._last = reduced ? 0 : ts;
    this._frame++;
    if (!reduced && this._frame % 30 === 0 && this._syncAccent(false) && this._palette() === "theme") {
      this._retarget(false);
      this._syncUI();
    }
    for (const e of this._orbs) {
      e.orb.step(dt, reduced, ts);
      e.orb.draw();
    }
    this._updateMeters();
    if (reduced) return;
    this._fAcc += dt;
    this._fN++;
    if (this._fN >= 45) {
      if (this._fAcc / this._fN > 0.04 && this._q > 0.5) {
        this._q = Math.max(0.5, this._q - 0.25);
        this._resizeAll();
      }
      this._fAcc = 0;
      this._fN = 0;
    }
    if (this._visible && !document.hidden) this._raf = requestAnimationFrame(this._loopBound);
    else this._last = 0;
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, DpThinkingOrbs);
export { DpThinkingOrbs };
