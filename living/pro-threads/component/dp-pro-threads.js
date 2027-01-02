/**
 * <dp-pro-threads> — 实时 WebGL2 光丝字形着色器组件
 *
 * 移植自 MIT 开源项目 kubai087/pro-threads
 * https://github.com/kubai087/pro-threads
 * Copyright (c) 2026 Kubai087, MIT License（全文见本目录 LICENSE）
 *
 * 零依赖单文件原生 Web Component：内置原版 A–Z 光丝字形几何、9 套色板、7 套氛围预设与
 * WebGL2 片元着色器；无 WebGL2、上下文丢失或 reduced-motion 下优雅降级为矢量/静态帧。
 */

const ASPECT = 2000 / 1293;
const PX = 1 / 1293;
const CELL = 657 * PX;

const SLIT = 6.5 * PX;
const S = SLIT / CELL;
const SWEEP_R = 32 * PX;
const DOME = 80 * PX;
const FOOT = 56 * PX;
const FOOT_TIP = 44 * PX;
const WEDGE = 110 * PX;

const MAX_LETTERS = 10;
const MAX_CELLS = 32;
const MAX_ROWS = 4;
const MAX_SHEETS = 4;
const MAX_FIBRES = 4;
const SHEET_TEXELS = MAX_SHEETS * 3;
const TEXELS = SHEET_TEXELS + MAX_FIBRES * 3;
const ALPHABET = ["ABCDEFGHI", "JKLMNOPQR", "STUVWXYZ"];

const makePalette = (
  key,
  label,
  shadow,
  steel,
  silver,
  highlight,
  glow,
  background,
  fibreCool,
  warmLight,
  warmMid,
  warmDeep
) => ({
  key,
  label,
  shadow,
  steel,
  silver,
  highlight,
  glow,
  background,
  fibreCool,
  warmLight,
  warmMid,
  warmDeep,
});

const PALETTE_LIST = [
  makePalette("xdr-blue", "XDR Blue", "#1a1d24", "#475e7a", "#a3b8d1", "#e6ebf2", "#ffad66", "#000000", "#38a3eb", "#fff2ad", "#f5ba29", "#db3317"),
  makePalette("graphite", "Graphite", "#1b1b1d", "#4b4b51", "#a7a7ae", "#ececef", "#ffb57a", "#000000", "#9db6cf", "#fff0c8", "#ffb347", "#e0533a"),
  makePalette("ember", "Ember", "#2b0c06", "#c2361a", "#ff9a42", "#fff0cf", "#ffe08a", "#040100", "#ffd36b", "#fff6c9", "#ffb22e", "#ff3b6b"),
  makePalette("chroma", "Chroma", "#120c2c", "#6d3df0", "#ff6fb6", "#ffe2b8", "#ffb36b", "#020106", "#62d6ff", "#fff1d6", "#ffa94a", "#ff3d8b"),
  makePalette("violet", "Violet", "#170b33", "#6231e0", "#c890ff", "#fcecff", "#ff9ad6", "#020005", "#7fdcff", "#ffe9f7", "#ff7ac8", "#ff4f6e"),
  makePalette("ocean", "Ocean", "#06123a", "#1f55e6", "#4fd0ff", "#ebfbff", "#8ef3ff", "#000207", "#b0fbff", "#f2fffb", "#7df0d6", "#7a5cff"),
  makePalette("aurora", "Aurora", "#04211f", "#0c8a78", "#57e6c6", "#ecfff9", "#c6ff8f", "#000303", "#9ff6ff", "#fbffe0", "#c8f56a", "#ff7cc4"),
  makePalette("rose-gold", "Rose Gold", "#2a1210", "#b0584a", "#f6b29b", "#fff3ec", "#ffd2a3", "#030101", "#ffe0cf", "#fff1dc", "#ffb16b", "#e0466e"),
  makePalette("paper", "Paper", "#2a2e36", "#6b7a8f", "#bfc8d4", "#fbfcfd", "#ff9c5a", "#e9e6df", "#3f86d6", "#ffe6a3", "#f2a023", "#d6331c"),
];

const PALETTE_BY_KEY = Object.fromEntries(PALETTE_LIST.map((p) => [p.key, p]));

const EFFECTS = {
  original: { speed: 1.6, breathe: 1.5, swell: 2, fibrePace: 1.4, gain: 1.5, reach: 1, floorDim: 0.2, floorLit: 0.52, density: 1, texture: 1, rim: 1, warm: 0.6, sparkle: 1 },
  calm: { speed: 0.4, breathe: 0.6, swell: 0.5, fibrePace: 0.5, gain: 1.45, reach: 1.1, floorDim: 0.2, floorLit: 0.52, density: 1, texture: 0.9, rim: 1, warm: 0.5, sparkle: 0.7 },
  lively: { speed: 2.6, breathe: 2.2, swell: 2.8, fibrePace: 3, gain: 1.55, reach: 1, floorDim: 0.22, floorLit: 0.52, density: 1, texture: 1.1, rim: 1.1, warm: 0.75, sparkle: 1.3 },
  silk: { speed: 0.7, breathe: 1, swell: 1, fibrePace: 0.8, gain: 1.5, reach: 1.4, floorDim: 0.24, floorLit: 0.56, density: 0.7, texture: 0.4, rim: 0.6, warm: 0.5, sparkle: 0.6 },
  "fine-wire": { speed: 1, breathe: 1, swell: 1, fibrePace: 1, gain: 1.45, reach: 0.9, floorDim: 0.16, floorLit: 0.46, density: 2, texture: 1.6, rim: 1.5, warm: 0.6, sparkle: 1 },
  glow: { speed: 0.9, breathe: 1.2, swell: 1.4, fibrePace: 1, gain: 1.9, reach: 1.8, floorDim: 0.26, floorLit: 0.66, density: 1, texture: 0.9, rim: 1.6, warm: 1, sparkle: 1.2 },
  "low-light": { speed: 0.8, breathe: 1, swell: 1, fibrePace: 0.8, gain: 1.1, reach: 0.7, floorDim: 0.08, floorLit: 0.35, density: 1, texture: 1.1, rim: 0.8, warm: 0.4, sparkle: 0.8 },
};

const T = 2 / 1293;
const B = 1291 / 1293;
const STEM = ["L", T, B, "arch", "sweep"];
const THIRD = [
  [0, 1 / 3 - S],
  [1 / 3 + S, 2 / 3 - S],
  [2 / 3 + S, 1],
];
const AGAIN = { restart: true };
const GLOW = { glow: true };
const BOTH = { restart: true, glow: true };

const LETTERS = {
  A: [["L", T, 0.6, "arch", "sweep"], ["R", T, 0.6, "arch", "sweep"], [[0, 0.36], 0.6, B, "round", "round", AGAIN], [[0.64, 1], 0.6, B, "round", "round", AGAIN]],
  B: [STEM, ["R", T, 0.47, "arch", "sweep"], ["R", 0.53, B, "sweep", "sweep", BOTH]],
  C: [STEM, ["R", T, 0.3, "arch", "sweep", GLOW], ["R", 0.7, B, "sweep", "sweep", BOTH]],
  D: [STEM, ["R", T, B, "dome", "dome", GLOW]],
  E: [STEM, ["R", T, 0.28, "arch", "sweep", GLOW], ["R", 0.42, 0.58, "sweep", "sweep", BOTH], ["R", 0.72, B, "sweep", "sweep", BOTH]],
  F: [STEM, ["R", T, 0.28, "arch", "sweep", GLOW], ["R", 0.42, 0.58, "sweep", "sweep", BOTH]],
  G: [STEM, ["R", T, 0.28, "arch", "sweep", GLOW], ["R", 0.48, B, "sweep", "sweep", BOTH]],
  H: [["L", T, 0.5, "round", "sweep"], ["R", T, 0.5, "round", "sweep"], ["L", 0.5, B, "sweep", "round", AGAIN], ["R", 0.5, B, "sweep", "round", AGAIN]],
  I: [[[0.24, 0.76], T, B, "round", "round"]],
  J: [["R", T, B, "round", "sweep", GLOW], ["L", 0.62, B, "round", "sweep", { restart: true, lit: true }]],
  K: [["L", T, B, "round", "sweep"], ["R", T, 0.5, "round", "wedge"], ["R", 0.5, B, "wedge", "foot", BOTH]],
  L: [STEM, ["R", 0.72, B, "sweep", "sweep", BOTH]],
  M: [[THIRD[0], T, B, "arch", "round"], [THIRD[1], T, B, "arch", "round"], [THIRD[2], T, B, "arch", "round"]],
  N: [["L", T, B, "arch", "round"], ["R", T, B, "arch", "round", GLOW]],
  O: [STEM, ["R", T, B, "arch", "sweep", GLOW]],
  P: [STEM, ["R", T, 968 / 1293, "arch", "sweep", GLOW]],
  Q: [STEM, ["R", T, 0.8, "arch", "sweep"], ["R", 0.8, B, "sweep", "foot", BOTH]],
  R: [STEM, ["R", T, 645 / 1293, "arch", "sweep"], ["R", 645 / 1293, B, "sweep", "foot", BOTH]],
  S: [["L", T, 0.52, "arch", "sweep"], ["R", T, 0.32, "arch", "sweep", GLOW], ["R", 0.4, B, "sweep", "sweep", BOTH], ["L", 0.6, B, "sweep", "sweep", AGAIN]],
  T: [["F", T, 0.27, "round", "round"], [[0.3, 0.7], 0.31, B, "round", "round", AGAIN]],
  U: [["L", T, B, "round", "arch"], ["R", T, B, "round", "arch", GLOW]],
  V: [["L", T, B, "round", "taper"], ["R", T, B, "round", "taper", GLOW]],
  W: [[THIRD[0], T, B, "round", "arch"], [THIRD[1], T, B, "round", "arch"], [THIRD[2], T, B, "round", "arch", GLOW]],
  X: [["L", T, 0.5, "round", "wedge"], ["R", T, 0.5, "round", "wedge"], ["L", 0.5, B, "wedge", "round", AGAIN], ["R", 0.5, B, "wedge", "round", AGAIN]],
  Y: [["L", T, 0.5, "round", "sweep"], ["R", T, 0.5, "round", "sweep"], [[0.28, 0.72], 0.5, B, "round", "round", AGAIN]],
  Z: [["R", T, 0.52, "arch", "sweep"], ["L", T, 0.32, "arch", "sweep"], ["L", 0.4, B, "sweep", "sweep", AGAIN], ["R", 0.6, B, "sweep", "sweep", BOTH]],
  0: [["L", T, B, "arch", "arch"], ["R", T, B, "arch", "arch", GLOW]],
};

const ACCENTS = {
  P: [
    [0.067, 0.04, 0.96, 1, 0.62, 0.93, 0],
    [0.941, 0.08, 0.66, 0, 0.3, 0.61, 0],
  ],
  R: [[0.848, 0.04, 0.99, 0.2, 0.56, 0.84, 1]],
  O: [
    [0.157, 0.05, 0.97, 0.8, 0.52, 0.93, 0],
    [0.6, 0.05, 0.88, 0.1, 0.47, 0.83, 0],
    [0.956, 0.06, 0.99, 0.9, 0.62, 0.95, 0],
    [0.93, 0.12, 0.56, 1, 2, 2, 0],
  ],
};

const COLUMNS = { L: [0, 0.5 - S], R: [0.5 + S, 1], F: [0, 1] };
const FALLBACK_LETTER = LETTERS.O;

function bend(mode, innerL, innerR, shape) {
  const R = shape.corner * PX;
  const ARCH = shape.arch * PX;
  const TIP = shape.tip * PX;
  if (mode === "arch") return { d: [innerL ? -ARCH : R, innerR ? ARCH : -R], h: 48 * PX };
  if (mode === "dome") return { d: [innerL ? -ARCH : DOME, innerR ? ARCH : -DOME], h: 120 * PX };
  if (mode === "taper") return { d: [innerL ? -ARCH : 2 * DOME, innerR ? ARCH : -2 * DOME], h: 330 * PX };
  if (mode === "sweep" && innerL && !innerR) return { d: [-TIP, -SWEEP_R], h: 46 * PX };
  if (mode === "sweep" && innerR && !innerL) return { d: [SWEEP_R, TIP], h: 46 * PX };
  if (mode === "wedge" && innerL && !innerR) return { d: [-TIP, -WEDGE], h: 220 * PX };
  if (mode === "wedge" && innerR && !innerL) return { d: [WEDGE, TIP], h: 220 * PX };
  if (mode === "foot" && innerL && !innerR) return { d: [FOOT, FOOT_TIP], h: 42 * PX };
  if (mode === "foot" && innerR && !innerL) return { d: [-FOOT_TIP, -FOOT], h: 42 * PX };
  if (mode === "flat") return { d: [0, 0], h: 1 };
  return { d: [R, -R], h: 36 * PX };
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function accentsFor(ch) {
  if (ACCENTS[ch]) return ACCENTS[ch];
  const rand = seeded(ch.codePointAt(0) * 2654435761);
  return Array.from({ length: 2 }, () => {
    const top = 0.03 + rand() * 0.25;
    const bottom = Math.min(0.98, top + 0.5 + rand() * 0.4);
    const from = top + (bottom - top) * (0.35 + rand() * 0.3);
    return [
      0.05 + rand() * 0.9,
      top,
      bottom,
      rand(),
      from,
      from + (bottom - from) * (0.75 + rand() * 0.25),
      rand() < 0.2 ? 1 : 0,
    ];
  });
}

function pack(lines, shape) {
  const gap = shape.gap * PX;
  const rowsOf = lines.slice(0, MAX_ROWS).map((line) => [...line.toUpperCase()]);
  const data = new Float32Array(MAX_CELLS * TEXELS * 4).fill(0);
  const rows = new Float32Array(MAX_ROWS * 4);
  const widthOf = (n) => n * CELL + Math.max(0, n - 1) * gap;
  const width = Math.max(CELL, ...rowsOf.map((r) => widthOf(r.length)));
  let cell = 0;

  rowsOf.forEach((chars, row) => {
    rows.set([(width - widthOf(chars.length)) / 2, cell, chars.length, 0], row * 4);
    chars.forEach((ch, i) => {
      if (cell >= MAX_CELLS) return;
      const x0 = i * (CELL + gap);
      const at = cell++;
      const texel = (k) => (at * TEXELS + k) * 4;
      for (let k = 0; k < MAX_SHEETS; k++) data[texel(k * 3)] = 1e3;
      for (let k = 0; k < MAX_FIBRES; k++) data[texel(SHEET_TEXELS + k * 3)] = 1e3;
      if (ch === " ") return;
      (LETTERS[ch] || FALLBACK_LETTER).slice(0, MAX_SHEETS).forEach(([cols, top, bottom, topEnd, bottomEnd, opt = {}], k) => {
        const [a, b] = typeof cols === "string" ? COLUMNS[cols] : cols;
        const innerL = a > 0.001;
        const innerR = b < 0.999;
        const t = bend(topEnd, innerL, innerR, shape);
        const e = bend(bottomEnd, innerL, innerR, shape);
        const lit = opt.lit ?? (innerL || !innerR);
        const flags = (lit ? 1 : 0) + (opt.restart ? 2 : 0) + (opt.glow ? 4 : 0);
        data.set(
          [x0 + a * CELL, x0 + b * CELL, top, bottom, ...t.d, ...e.d, t.h, e.h, flags, 0],
          texel(k * 3)
        );
      });
      accentsFor(ch).slice(0, MAX_FIBRES).forEach(([ax, top, bottom, blue, from, to, cools], k) => {
        data.set(
          [x0 + ax * CELL, top, bottom, blue, from, to, cools, 0, x0, x0 + CELL, at * 7.3 + k * 1.91, 0],
          texel(SHEET_TEXELS + k * 3)
        );
      });
    });
  });

  const rowPitch = 1 + shape.rowGap;
  const height = rowsOf.length + (rowsOf.length - 1) * shape.rowGap;
  return { data, rows, nRows: rowsOf.length, width, height, rowPitch };
}

const VERT = `#version 300 es
  in vec2 aPos;
  uniform vec4 uTile;
  out vec2 vUv;
  void main() {
    vUv = uTile.xy + vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5) * uTile.zw;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

const FRAG = `#version 300 es
  precision highp float;
  const int SHEET_TEXELS = ${SHEET_TEXELS};
  uniform highp sampler2D uSheetTex;
  uniform vec4 uRows[${MAX_ROWS}];
  uniform int uRowCount;
  uniform float uRowPitch;
  uniform float uAspect;
  uniform vec4 uFrame;
  uniform float uCell;
  uniform float uGap;
  uniform vec2 uPx;
  uniform float uTime;
  uniform float uFibreTime;
  uniform float uDensity;
  uniform float uWarm;
  uniform float uGain;
  uniform vec4 uShape;
  uniform vec2 uEnd;
  uniform vec4 uFall;
  uniform vec4 uMotion;
  uniform float uSparkle;
  uniform vec3 uRamp[5];
  uniform vec3 uGlow;
  uniform vec3 uFibreCool;
  uniform vec3 uFibreWarm[3];
  uniform vec3 uBg;
  in vec2 vUv;
  out vec4 outColor;

  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float vn(float x) {
    float i = floor(x);
    float f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), f);
  }
  float vn2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
               mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  vec3 ramp(float v) {
    v = max(v, 0.0);
    if (v > 0.7) v = 0.7 + 0.3 * (1.0 - exp(-(v - 0.7) / 0.3));
    if (v < 0.25) return mix(uRamp[0], uRamp[1], v / 0.25);
    if (v < 0.5) return mix(uRamp[1], uRamp[2], (v - 0.25) / 0.25);
    if (v < 0.75) return mix(uRamp[2], uRamp[3], (v - 0.5) / 0.25);
    return mix(uRamp[3], uRamp[4], (v - 0.75) / 0.25);
  }

  float bendAt(float t) {
    float s = 1.0 - clamp(t, 0.0, 1.0);
    return 1.0 - sqrt(max(0.0, 1.0 - pow(s, 2.6)));
  }

  vec2 thread(vec4 a, vec4 b, vec4 c, float x, float y) {
    float bt = bendAt((y - a.z) / c.x);
    float bb = bendAt((a.w - y) / c.y);
    float off = b.x * bt + b.z * bb;
    float scale = 1.0 + ((b.y - b.x) * bt + (b.w - b.z) * bb) / (a.y - a.x);
    return vec2(a.x + (x - a.x - off) / scale, scale);
  }

  float strand(float at) {
    float id = floor(at);
    float h0 = hash(id * 1.37 + 3.1);
    float h1 = hash((id + 1.0) * 1.37 + 3.1);
    return mix(h0 * h0, h1 * h1, smoothstep(0.62, 1.0, fract(at)));
  }

  vec3 warmth(float s) {
    s = clamp(s, 0.0, 1.0);
    if (s < 0.18) return mix(vec3(0.98, 0.98, 0.95), uFibreWarm[0], s / 0.18);
    if (s < 0.5) return mix(uFibreWarm[0], uFibreWarm[1], (s - 0.18) / 0.32);
    if (s < 0.85) return mix(uFibreWarm[1], uFibreWarm[2], (s - 0.5) / 0.35);
    return mix(uFibreWarm[2], uFibreWarm[2] * 0.66, (s - 0.85) / 0.15);
  }

  vec3 shade(float psi, float dpsi, float steep, float edge, vec4 a, int flags, float y, float cap, int letter) {
    float side = (flags & 1) != 0 ? 1.0 : 0.0;
    bool restart = (flags & 2) != 0;
    float warmEnd = (flags & 4) != 0 ? 1.0 : 0.0;
    float down = restart ? y - a.z : y;
    float up = max(0.0, a.w - y);

    float k = 880.0 * uDensity / ${ASPECT.toFixed(6)};
    float u = psi * k;
    float du = max(dpsi * k, 1e-4);
    float fineU = u * 1.15;
    float fdu = du * 1.15;
    float thread = 0.0;
    float threadReach = 0.0;
    for (int i = 0; i < 4; i++) {
      float at = fineU + fdu * (float(i) - 1.5) / 4.0;
      thread += strand(at);
      threadReach += pow(hash(floor(at) * 0.71 + 8.3), 4.0);
    }
    thread *= 0.25;
    threadReach *= 0.25;
    float overlap = 1.0 - inversesqrt(1.0 + steep * steep);
    float blend = max(smoothstep(1.5, 5.0, fdu), 0.55 * smoothstep(0.5, 1.0, overlap));
    thread = mix(thread, 1.0 / 3.0, blend);
    threadReach = mix(threadReach, 0.2, blend);
    float fine = mix(vn(u * 0.33 + 13.0), 0.5, smoothstep(2.0, 8.0, du) * 0.7 + 0.3 * blend);
    float s = 0.26 + 0.3 * thread + 0.16 * fine + 0.2 * vn(u * 0.12 + 7.0) + 0.2 * vn(u * 0.05 + 29.0);
    s = 0.64 + (s - 0.64) * uMotion.z;

    float time = uTime;
    float run = down + up;
    float own = vn(u * 0.9 + 17.0);
    float breathe = 1.0 + uMotion.x * 0.52 * (vn2(vec2(u * 0.04, time * 0.22)) - 0.5);
    float swell = 1.0 + 0.12 * uMotion.y * sin(psi * 4.0 - time * 0.7);
    float again = restart ? uFall.z : 1.0;
    float reachTop = mix(uShape.x, uShape.y, side) * again * mix(0.8, 1.2, own) * (1.0 + uFall.w * threadReach) * breathe * swell;
    float floorLight = mix(uShape.z, uShape.w, side);
    float fall = exp(-pow(down / reachTop, mix(uFall.x, uFall.y, side)));
    float reachEnd = uEnd.x * run * mix(0.8, 1.2, vn(u * 0.7 + 41.0)) * (2.0 - breathe);
    float rise = side * uEnd.y * exp(-pow(up / reachEnd, 1.3));
    float light = (floorLight + (1.0 - floorLight) * fall + rise) * (1.0 + 0.3 * cap + 0.15 * overlap);

    float dir = vn(u * 0.07 + 21.0) > 0.5 ? 1.0 : -1.0;
    float pace = mix(0.25, 1.0, vn(u * 0.11 + 5.0));
    float bands = vn2(vec2(u * 0.5, down * 4.0 - time * pace * dir));
    float flow = 0.74 + 0.52 * bands;

    float rim = exp(-max(0.0, edge) / 0.0015) * uMotion.w;

    float v = (s * light * flow + rim * mix(0.45, 0.8, side) * (0.35 + light)) * uGain;
    vec3 col = ramp(v);

    float ftime = uFibreTime;
    float group = floor(u * 0.25);
    float turn = ftime * 0.08 + hash(group * 3.1 + 5.0);
    float pick = hash(group + 91.0 + floor(turn) * 13.7);
    float shown = sin(3.14159 * fract(turn));
    float line = smoothstep(0.2, 0.0, abs(fract(u * 0.25) - 0.5)) * shown * uSparkle;
    float low = smoothstep(0.15, 0.55, down) * (0.4 + 0.8 * bands);
    if (pick > 1.0 - 0.004 * uWarm) {
      col = mix(col, warmth(0.3 + 0.6 * smoothstep(0.3, 0.9, down)), line * low * 0.4);
    } else if (pick < 0.01) {
      col = mix(col, mix(uFibreCool, vec3(1.0), 0.25), line * low * 0.45);
    }

    float squeeze = sqrt(uPx.x / uPx.y);
    for (int i = 0; i < 4; i++) {
      vec4 ac = texelFetch(uSheetTex, ivec2(SHEET_TEXELS + i * 3, letter), 0);
      if (ac.x > 100.0) break;
      vec4 heat = texelFetch(uSheetTex, ivec2(SHEET_TEXELS + i * 3 + 1, letter), 0);
      vec4 home = texelFetch(uSheetTex, ivec2(SHEET_TEXELS + i * 3 + 2, letter), 0);
      float life = ftime * (0.05 + 0.04 * hash(home.z * 7.1)) + 0.2 + 0.55 * hash(home.z * 3.3);
      float lap = floor(life);
      float age = fract(life);
      if (lap > 0.5) {
        float seed = home.z + lap * 1.7;
        ac.x = mix(home.x + 0.03, home.y - 0.03, hash(seed));
        if (abs(psi - ac.x) > 0.008 * squeeze) continue;
        ac.y = mix(0.03, 0.28, hash(seed + 2.9));
        ac.z = min(0.98, ac.y + mix(0.5, 0.9, hash(seed + 4.3)));
        ac.w = hash(seed + 6.1);
        heat.x = mix(ac.y, ac.z, mix(0.35, 0.65, hash(seed + 8.7)));
        heat.y = mix(heat.x, ac.z, mix(0.75, 1.0, hash(seed + 9.9)));
        heat.z = hash(seed + 11.3) < 0.2 ? 1.0 : 0.0;
        if (hash(seed + 13.1) < 0.2) heat.xy = vec2(2.0);
      }
      float d = abs(psi - ac.x) / squeeze;
      if (d > 0.008) continue;
      float fade = smoothstep(0.0, 0.18, age) * smoothstep(1.0, 0.8, age);
      float yy = y - (age - 0.5) * 0.08;
      bool warms = heat.x < 1.5;
      bool cools = heat.z > 0.5;
      float stop = warms && !cools ? heat.y + 0.03 : ac.z;
      float lit = smoothstep(ac.y, ac.y + 0.06, yy) * smoothstep(stop, stop - 0.07, yy) * fade * uSparkle;
      if (lit <= 0.0) continue;
      float t = warms ? (yy - heat.x) / max(0.01, heat.y - heat.x) : -1.0;
      if (cools) t = t < 0.3 ? t / 0.3 * 0.55 : 0.55 * (1.0 - (t - 0.3) / 0.7);
      float sky = ac.w * smoothstep(ac.y, ac.y + 0.18, yy) * (warms ? smoothstep(heat.x, heat.x - 0.14, yy) : 1.0);
      vec3 fibre = mix(mix(uFibreCool, vec3(1.0), 0.85), uFibreCool, sky * 0.85);
      if (t > 0.0) fibre = mix(vec3(0.98, 0.98, 0.95), warmth(t), mix(0.55, 1.0, uWarm));
      float core = 1.0 - smoothstep(0.0007, 0.0021, d);
      float halo = exp(-d / 0.0035) * (1.0 - core);
      col = mix(col, fibre, core * lit) + fibre * halo * lit * 0.3;
    }

    float end = exp(-up / 0.0035);
    col = mix(col, col * vec3(1.06, 1.0, 0.9), warmEnd * exp(-up / 0.05) * uWarm);
    col = mix(col, uGlow, clamp(end * 1.3, 0.0, 1.0) * warmEnd * mix(0.4, 1.0, uWarm) * smoothstep(0.05, 0.2, down));
    return col;
  }

  float luma(vec3 c) { return dot(c, vec3(0.3, 0.6, 0.1)); }

  void addLetter(int letter, float x, float y, inout vec3 col, inout float covered) {
    for (int k = 0; k < 4; k++) {
      vec4 a = texelFetch(uSheetTex, ivec2(k * 3, letter), 0);
      if (a.x > 100.0) break;
      if (y < a.z - uPx.y || y > a.w + uPx.y) continue;
      vec4 b = texelFetch(uSheetTex, ivec2(k * 3 + 1, letter), 0);
      vec4 c = texelFetch(uSheetTex, ivec2(k * 3 + 2, letter), 0);

      vec2 t = thread(a, b, c, x, y);
      float psi = t.x;
      float dx = 1.0 / t.y;
      float dy = (thread(a, b, c, x, y + uPx.y).x - psi) / uPx.y;
      float grad = length(vec2(dx * uPx.x, dy * uPx.y));
      float cover = smoothstep(-1.0, 1.0, (psi - a.x) / grad)
        * smoothstep(-1.0, 1.0, (a.y - psi) / grad)
        * smoothstep(-uPx.y, uPx.y, y - a.z)
        * smoothstep(-uPx.y, uPx.y, a.w - y);
      if (cover <= 0.0) continue;

      float cap = a.z < 0.01 ? exp(-(y - a.z) / 0.02) : 0.0;
      float edge = min(psi - a.x, a.y - psi) / grad * sqrt(uPx.x * uPx.y);
      vec3 sheet = shade(psi, abs(dx) * uPx.x + abs(dy) * uPx.y, abs(dy / dx), edge, a, int(c.z + 0.5), y, cap, letter) * cover;
      float near = min(luma(col), luma(sheet)) / max(max(luma(col), luma(sheet)), 1e-4);
      col = mix(max(col, sheet), (col + sheet) * 0.5, covered * cover * near);
      covered = max(covered, cover);
    }
  }

  void main() {
    float x = (vUv.x * uAspect - uFrame.x) / uFrame.z;
    float y = (vUv.y - uFrame.y) / uFrame.w;
    outColor = vec4(uBg, 1.0);

    int row = int(floor(y / uRowPitch));
    if (row < 0 || row >= uRowCount) return;
    vec4 line = uRows[row];
    y -= float(row) * uRowPitch;
    x -= line.x;
    float pitch = uCell + uGap;
    int slot = int(floor((x + uGap * 0.5) / pitch));
    if (slot < 0 || float(slot) >= line.z) return;

    vec3 col = vec3(0.0);
    float covered = 0.0;
    float left = x - float(slot) * pitch;
    for (int n = -1; n <= 1; n++) {
      int s = slot + n;
      if (s < 0 || float(s) >= line.z) continue;
      if (n == -1 && left > 0.06) continue;
      if (n == 1 && left < uCell - 0.06) continue;
      addLetter(int(line.y) + s, x, y, col, covered);
    }
    outColor = vec4(col + uBg * (1.0 - covered), 1.0);
  }`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const slugify = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function sanitizeText(raw) {
  const cleaned = String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0 ]/g, "");
  return [...cleaned].slice(0, MAX_LETTERS).join("");
}

function resolvePalette(raw) {
  const k = slugify(raw);
  return PALETTE_BY_KEY[k] || PALETTE_BY_KEY["xdr-blue"];
}

function resolveEffect(raw) {
  const k = slugify(raw);
  return EFFECTS[k] ? k : "original";
}

let instanceSeq = 0;

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--_ink);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f4f4f2);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6f706b);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
    --_radius: var(--dp-radius, 16px);
  }
  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #191a1e);
    --_surface-subtle: var(--dp-surface-subtle, #23252b);
    --_ink: var(--dp-ink, #f2f2f0);
    --_muted: var(--dp-muted, #9a9b95);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  }
  *, *::before, *::after {
    box-sizing: border-box;
  }
  .frame {
    width: 100%;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    box-shadow: 0 12px 30px -18px rgba(0, 0, 0, 0.22);
  }
  .stage-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 2000 / 1293;
    min-height: 200px;
    background: #000000;
    border-radius: calc(var(--_radius) - 1px) calc(var(--_radius) - 1px) 0 0;
    overflow: hidden;
  }
  :host([chromeless]) .stage-wrap {
    border-radius: calc(var(--_radius) - 1px);
  }
  .gl-canvas,
  .fallback-layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .fallback-layer {
    display: none;
    align-items: center;
    justify-content: center;
  }
  .stage-wrap[data-fallback="true"] .gl-canvas {
    display: none;
  }
  .stage-wrap[data-fallback="true"] .fallback-layer {
    display: flex;
  }
  .fallback-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .controls {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    background: var(--_surface);
    border-top: 1px solid var(--_line);
    border-radius: 0 0 calc(var(--_radius) - 1px) calc(var(--_radius) - 1px);
  }
  :host([chromeless]) .controls {
    display: none;
  }
  .row-main {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .word-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1 1 148px;
    min-width: 0;
  }
  .word-input {
    appearance: none;
    flex: 1 1 auto;
    min-width: 0;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    font: 600 13px/1 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    transition: border-color 160ms ease-out, background-color 160ms ease-out;
  }
  .word-input::placeholder {
    color: var(--_muted);
    font-weight: 400;
  }
  .word-input:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 1px;
    border-color: var(--_accent);
  }
  .btn {
    appearance: none;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    font: 500 12px/1 var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    white-space: nowrap;
    flex-shrink: 0;
    transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
  }
  .btn[aria-pressed="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }
  .btn:active {
    transform: scale(0.97);
  }
  .btn:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }
  .btn svg {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
    fill: currentColor;
  }
  .motion-group {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 168px;
    min-width: 0;
  }
  .speed-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1 1 auto;
    min-width: 0;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
  }
  .speed-label {
    font-size: 12px;
    color: var(--_muted);
    white-space: nowrap;
  }
  .speed-range {
    flex: 1 1 auto;
    min-width: 48px;
    width: 100%;
    margin: 0;
    accent-color: var(--_accent);
    cursor: pointer;
  }
  .speed-range:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }
  .speed-val {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--_ink);
    min-width: 28px;
    text-align: right;
  }
  .row-palettes {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .swatches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .swatch {
    appearance: none;
    position: relative;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 999px;
    border: 2px solid var(--_line);
    cursor: pointer;
    flex-shrink: 0;
    transition: transform 140ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out;
  }
  .swatch[aria-pressed="true"] {
    border-color: var(--_accent);
    box-shadow: 0 0 0 2px var(--_surface), 0 0 0 3.5px var(--_accent);
  }
  .swatch:active {
    transform: scale(0.94);
  }
  .swatch:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }
  .meta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--_muted);
    white-space: nowrap;
  }
  .meta-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    font-size: 11px;
    color: var(--_muted);
  }
  .meta-badge[hidden] {
    display: none;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  @media (hover: hover) and (pointer: fine) {
    .btn:hover {
      border-color: var(--_accent);
    }
    .word-input:hover {
      border-color: var(--_muted);
    }
    .swatch:hover {
      transform: scale(1.1);
    }
  }
  :host([reduced-motion]) .btn,
  :host([reduced-motion]) .word-input,
  :host([reduced-motion]) .swatch {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .btn,
    .word-input,
    .swatch {
      transition: none;
    }
  }
`;

const PLAY_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2.1v7.8c0 .5.55.8.98.54l6.2-3.9a.63.63 0 0 0 0-1.08l-6.2-3.9A.64.64 0 0 0 3 2.1Z"/></svg>`;
const PAUSE_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.2" y="2" width="2.7" height="8" rx="0.8"/><rect x="7.1" y="2" width="2.7" height="8" rx="0.8"/></svg>`;

class DpProThreads extends HTMLElement {
  static observedAttributes = [
    "text",
    "view",
    "palette",
    "effect",
    "speed",
    "paused",
    "theme",
    "reduced-motion",
    "fallback",
    "chromeless",
  ];

  constructor() {
    super();
    this._uid = ++instanceSeq;
    this._root = this.attachShadow({ mode: "open" });

    this._text = "PRO";
    this._view = "word";
    this._paletteKey = "xdr-blue";
    this._effectKey = "original";
    this._speed = EFFECTS.original.speed;
    this._paused = false;
    this._forceFallback = false;
    this._glFailed = false;
    this._visible = true;
    this._reducedMedia = false;

    this._lightClock = 3.2;
    this._fibreClock = 3.2;
    this._dirty = true;
    this._raf = 0;
    this._lastTs = null;
    this._nextDue = 0;

    this._gl = null;
    this._program = null;
    this._sheetTex = null;
    this._quadBuf = null;
    this._u = null;
    this._layout = { width: 1, height: 1, nRows: 1, rowPitch: 1 };

    this._onVisibility = () => {
      if (!document.hidden) {
        this._lastTs = null;
        this._dirty = true;
        this._syncLoop();
      }
    };
    this._onMediaChange = (e) => {
      this._reducedMedia = Boolean(e.matches);
      this._dirty = true;
      this._syncUI();
      this._syncLoop();
    };
    this._onContextLost = (e) => {
      e.preventDefault();
      this._glFailed = true;
      this._stopLoop();
      this._renderFallback();
      this._syncUI();
    };
    this._onContextRestored = () => {
      this._glFailed = false;
      this._initGL();
      this._resize();
      this._syncUI();
      this._syncLoop();
    };

    this._buildDom();
  }

  _buildDom() {
    const swatchesHtml = PALETTE_LIST.map((p) => {
      const bg = `linear-gradient(135deg, ${p.shadow} 0%, ${p.steel} 46%, ${p.highlight} 84%, ${p.glow} 100%)`;
      return `<button type="button" class="swatch" data-palette="${p.key}" aria-label="色板 ${p.label}" title="${p.label}" aria-pressed="${p.key === this._paletteKey}" style="background:${bg}"></button>`;
    }).join("");

    this._root.innerHTML = `
      <style>${CSS}</style>
      <div class="frame">
        <div class="stage-wrap" data-dp-clip-ok="1" data-fallback="false">
          <canvas class="gl-canvas" aria-hidden="true"></canvas>
          <div class="fallback-layer" aria-hidden="true"></div>
          <span class="sr-only" part="sr-summary"></span>
        </div>
        <div class="controls" role="region" aria-label="光丝字形控制栏">
          <div class="row-main">
            <div class="word-group">
              <input class="word-input" type="text" maxlength="${MAX_LETTERS}" spellcheck="false" autocomplete="off" value="${this._text}" placeholder="PRO" aria-label="输入短词（A 到 Z，最多 10 个字母）">
              <button type="button" class="btn btn-az" aria-pressed="false" aria-label="切换 A–Z 全字母表视图">A–Z</button>
            </div>
            <div class="motion-group">
              <button type="button" class="btn btn-play" aria-pressed="false" aria-label="暂停动画">${PAUSE_ICON}<span>暂停</span></button>
              <label class="speed-wrap">
                <span class="speed-label">速度</span>
                <input class="speed-range" type="range" min="0" max="4" step="0.1" value="${this._speed}" aria-label="光丝流动速度">
                <span class="speed-val">${this._speed.toFixed(1)}×</span>
              </label>
            </div>
          </div>
          <div class="row-palettes">
            <div class="swatches" role="group" aria-label="9 套光丝色板">${swatchesHtml}</div>
            <div class="meta">
              <span class="palette-name">XDR Blue</span>
              <span class="meta-badge" hidden></span>
            </div>
          </div>
        </div>
      </div>
    `;

    this._stageWrap = this._root.querySelector(".stage-wrap");
    this._canvas = this._root.querySelector(".gl-canvas");
    this._fallbackLayer = this._root.querySelector(".fallback-layer");
    this._srSummary = this._root.querySelector(".sr-only");
    this._wordInput = this._root.querySelector(".word-input");
    this._btnAz = this._root.querySelector(".btn-az");
    this._btnPlay = this._root.querySelector(".btn-play");
    this._speedRange = this._root.querySelector(".speed-range");
    this._speedVal = this._root.querySelector(".speed-val");
    this._paletteName = this._root.querySelector(".palette-name");
    this._metaBadge = this._root.querySelector(".meta-badge");
    this._swatches = [...this._root.querySelectorAll(".swatch")];

    this._wordInput.addEventListener("input", () => {
      const next = sanitizeText(this._wordInput.value);
      if (this._wordInput.value !== next) this._wordInput.value = next;
      this._text = next;
      if (this._view === "alphabet") {
        this._view = "word";
      }
      this._relayout();
      this._syncUI();
      this._dispatchState();
    });

    this._btnAz.addEventListener("click", () => {
      this._view = this._view === "alphabet" ? "word" : "alphabet";
      this._relayout();
      this._syncUI();
      this._dispatchState();
    });

    this._btnPlay.addEventListener("click", () => {
      if (this._isReduced()) return;
      this._paused = !this._paused;
      this._dirty = true;
      this._syncUI();
      this._syncLoop();
      this._dispatchState();
    });

    this._speedRange.addEventListener("input", () => {
      this._speed = clamp(parseFloat(this._speedRange.value) || 0, 0, 4);
      this._dirty = true;
      this._syncUI();
      this._syncLoop();
      this._dispatchState();
    });

    for (const sw of this._swatches) {
      sw.addEventListener("click", () => {
        this._paletteKey = sw.dataset.palette;
        this._applyUniforms();
        if (this._useFallback()) this._renderFallback();
        this._dirty = true;
        this._syncUI();
        this._drawOnceIfStatic();
        this._dispatchState();
      });
    }
  }

  connectedCallback() {
    this._mql = window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
    this._reducedMedia = Boolean(this._mql?.matches);
    this._mql?.addEventListener?.("change", this._onMediaChange);
    document.addEventListener("visibilitychange", this._onVisibility);

    this._canvas.addEventListener("webglcontextlost", this._onContextLost);
    this._canvas.addEventListener("webglcontextrestored", this._onContextRestored);

    this._readInitialAttributes();
    this._initGL();

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this._stageWrap);

    if (typeof IntersectionObserver !== "undefined") {
      this._io = new IntersectionObserver(([entry]) => {
        this._visible = entry ? entry.isIntersecting : true;
        if (this._visible) {
          this._lastTs = null;
          this._syncLoop();
        }
      });
      this._io.observe(this._stageWrap);
    }

    this._resize();
    this._syncUI();
    this._syncLoop();
  }

  disconnectedCallback() {
    this._stopLoop();
    this._ro?.disconnect();
    this._io?.disconnect();
    this._mql?.removeEventListener?.("change", this._onMediaChange);
    document.removeEventListener("visibilitychange", this._onVisibility);
    this._canvas.removeEventListener("webglcontextlost", this._onContextLost);
    this._canvas.removeEventListener("webglcontextrestored", this._onContextRestored);
    this._disposeGL();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "text") {
      const cleaned = sanitizeText(newVal ?? "PRO");
      this._text = cleaned || "PRO";
      if (this._wordInput && this._wordInput.value !== this._text) {
        this._wordInput.value = this._text;
      }
      this._relayout();
    } else if (name === "view") {
      this._view = newVal === "alphabet" || newVal === "az" ? "alphabet" : "word";
      this._relayout();
    } else if (name === "palette") {
      this._paletteKey = resolvePalette(newVal).key;
      this._applyUniforms();
    } else if (name === "effect") {
      this._effectKey = resolveEffect(newVal);
      if (!this.hasAttribute("speed")) {
        this._speed = EFFECTS[this._effectKey].speed;
      }
      this._applyUniforms();
    } else if (name === "speed") {
      const parsed = parseFloat(newVal);
      if (Number.isFinite(parsed)) this._speed = clamp(parsed, 0, 4);
    } else if (name === "paused") {
      this._paused = this.hasAttribute("paused") && newVal !== "false";
    } else if (name === "fallback") {
      this._forceFallback = this.hasAttribute("fallback") && newVal !== "false";
    }

    this._dirty = true;
    if (this._useFallback()) this._renderFallback();
    this._syncUI();
    this._syncLoop();
  }

  replay() {
    this._lightClock = 0;
    this._fibreClock = 0;
    this._paused = false;
    this.removeAttribute("paused");
    this._dirty = true;
    this._syncUI();
    if (this._useFallback()) {
      this._renderFallback();
    } else {
      this._draw();
      this._syncLoop();
    }
  }

  _readInitialAttributes() {
    if (this.hasAttribute("text")) {
      const cleaned = sanitizeText(this.getAttribute("text"));
      this._text = cleaned || "PRO";
    }
    if (this.hasAttribute("view")) {
      const v = this.getAttribute("view");
      this._view = v === "alphabet" || v === "az" ? "alphabet" : "word";
    }
    if (this.hasAttribute("palette")) {
      this._paletteKey = resolvePalette(this.getAttribute("palette")).key;
    }
    if (this.hasAttribute("effect")) {
      this._effectKey = resolveEffect(this.getAttribute("effect"));
      this._speed = EFFECTS[this._effectKey].speed;
    }
    if (this.hasAttribute("speed")) {
      const parsed = parseFloat(this.getAttribute("speed"));
      if (Number.isFinite(parsed)) this._speed = clamp(parsed, 0, 4);
    }
    this._paused = this.hasAttribute("paused") && this.getAttribute("paused") !== "false";
    this._forceFallback = this.hasAttribute("fallback") && this.getAttribute("fallback") !== "false";
  }

  _isReduced() {
    return this._reducedMedia || this.hasAttribute("reduced-motion");
  }

  _useFallback() {
    return this._forceFallback || this._glFailed || !this._gl;
  }

  _activeText() {
    return this._text.trim() ? this._text : "PRO";
  }

  _activeLines() {
    return this._view === "alphabet" ? ALPHABET : [this._activeText()];
  }

  _activePalette() {
    return PALETTE_BY_KEY[this._paletteKey] || PALETTE_BY_KEY["xdr-blue"];
  }

  _activeEffect() {
    return EFFECTS[this._effectKey] || EFFECTS.original;
  }

  _initGL() {
    if (this._gl) return;
    try {
      const gl = this._canvas.getContext("webgl2", {
        antialias: false,
        alpha: false,
        premultipliedAlpha: false,
        powerPreference: "default",
      });
      if (!gl) {
        this._glFailed = true;
        return;
      }

      const compile = (type, source) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        this._glFailed = true;
        return;
      }

      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        this._glFailed = true;
        return;
      }
      gl.useProgram(program);

      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const u = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(program, i);
        if (!info) continue;
        const name = info.name.replace(/\[0\]$/, "");
        u[name] = gl.getUniformLocation(program, name);
      }

      const sheetTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sheetTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(u.uSheetTex, 0);
      gl.uniform4f(u.uTile, 0, 0, 1, 1);

      this._gl = gl;
      this._program = program;
      this._sheetTex = sheetTex;
      this._quadBuf = quad;
      this._u = u;

      this._applyUniforms();
      this._relayout();
      if (gl.getError() !== gl.NO_ERROR) {
        this._disposeGL();
        this._glFailed = true;
      }
    } catch {
      this._disposeGL();
      this._glFailed = true;
    }
  }

  _disposeGL() {
    const gl = this._gl;
    if (gl) {
      try {
        if (this._sheetTex) gl.deleteTexture(this._sheetTex);
        if (this._quadBuf) gl.deleteBuffer(this._quadBuf);
        if (this._program) gl.deleteProgram(this._program);
      } catch {
        // Ignore cleanup errors on lost context
      }
    }
    this._gl = null;
    this._program = null;
    this._sheetTex = null;
    this._quadBuf = null;
    this._u = null;
  }

  _relayout() {
    const alphabet = this._view === "alphabet";
    const shape = {
      corner: 28,
      arch: 40,
      tip: 66,
      gap: alphabet ? 90 : 15,
      rowGap: alphabet ? 0.22 : 0,
    };
    this._layout = pack(this._activeLines(), shape);

    if (this._gl && !this._gl.isContextLost()) {
      const gl = this._gl;
      const u = this._u;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this._sheetTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TEXELS, MAX_CELLS, 0, gl.RGBA, gl.FLOAT, this._layout.data);
      gl.uniform4fv(u.uRows, this._layout.rows);
      gl.uniform1i(u.uRowCount, this._layout.nRows);
      gl.uniform1f(u.uRowPitch, this._layout.rowPitch);
      gl.uniform1f(u.uCell, CELL);
      gl.uniform1f(u.uGap, shape.gap * PX);
      this._placeLetters();
    }

    if (this._useFallback()) this._renderFallback();
    this._dirty = true;
    this._drawOnceIfStatic();
  }

  _placeLetters() {
    if (!this._gl || this._gl.isContextLost()) return;
    const gl = this._gl;
    const u = this._u;
    const w = Math.max(1, this._canvas.width);
    const h = Math.max(1, this._canvas.height);
    const aspect = w / h;
    const lw = Math.max(CELL, this._layout.width);
    const lh = Math.max(1, this._layout.height);
    const margin = this._view === "alphabet" ? 0.88 : 0.94;
    const fit = Math.min(margin, (aspect * margin) / lw, margin / lh);
    gl.uniform1f(u.uAspect, aspect);
    gl.uniform4f(u.uFrame, (aspect - lw * fit) / 2, (1 - lh * fit) / 2, fit, fit);
    gl.uniform2f(u.uPx, 1 / (h * fit), 1 / (h * fit));
  }

  _applyUniforms() {
    const pal = this._activePalette();
    this._stageWrap.style.background = pal.background;
    if (!this._gl || this._gl.isContextLost()) return;
    const gl = this._gl;
    const u = this._u;
    const fx = this._activeEffect();

    gl.uniform1f(u.uDensity, fx.density);
    gl.uniform1f(u.uWarm, fx.warm);
    gl.uniform1f(u.uGain, fx.gain);
    gl.uniform1f(u.uSparkle, fx.sparkle);
    gl.uniform4f(u.uMotion, fx.breathe, fx.swell, fx.texture, fx.rim);
    gl.uniform4f(u.uShape, 0.285 * fx.reach, 0.144 * fx.reach, fx.floorDim, fx.floorLit);
    gl.uniform2f(u.uEnd, 0.152, 0.35);
    gl.uniform4f(u.uFall, 1.3, 1.17, 0.84, 0.69);

    const shadow = rgb(pal.shadow);
    gl.uniform3fv(u.uRamp, [
      ...shadow.map((c) => c * 0.16),
      ...shadow,
      ...rgb(pal.steel),
      ...rgb(pal.silver),
      ...rgb(pal.highlight),
    ]);
    gl.uniform3fv(u.uGlow, rgb(pal.glow));
    gl.uniform3fv(u.uFibreCool, rgb(pal.fibreCool));
    gl.uniform3fv(u.uFibreWarm, [...rgb(pal.warmLight), ...rgb(pal.warmMid), ...rgb(pal.warmDeep)]);
    gl.uniform3fv(u.uBg, rgb(pal.background));
  }

  _resize() {
    const rect = this._stageWrap.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || 560);
    const cssH = Math.max(1, rect.height || Math.round(cssW / ASPECT));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const targetW = Math.max(2, Math.round(cssW * dpr));
    const targetH = Math.max(2, Math.round(cssH * dpr));

    if (this._canvas.width !== targetW || this._canvas.height !== targetH) {
      this._canvas.width = targetW;
      this._canvas.height = targetH;
    }

    if (this._gl && !this._gl.isContextLost()) {
      this._gl.viewport(0, 0, this._canvas.width, this._canvas.height);
      this._placeLetters();
      this._dirty = true;
      this._draw();
    }
    if (this._useFallback()) {
      this._renderFallback();
    }
  }

  _draw() {
    if (this._useFallback() || !this._gl || this._gl.isContextLost()) return;
    const gl = this._gl;
    const u = this._u;
    gl.uniform1f(u.uTime, this._lightClock);
    gl.uniform1f(u.uFibreTime, this._fibreClock);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this._dirty = false;
  }

  _drawOnceIfStatic() {
    if (this._useFallback()) return;
    if (this._isReduced() || this._paused || this._speed <= 0) {
      this._draw();
    }
  }

  _shouldAnimate() {
    return (
      this.isConnected &&
      !this._useFallback() &&
      !this._isReduced() &&
      !this._paused &&
      this._speed > 0 &&
      this._visible &&
      !document.hidden
    );
  }

  _syncLoop() {
    if (this._useFallback()) {
      this._stopLoop();
      this._renderFallback();
      return;
    }
    if (this._shouldAnimate()) {
      if (!this._raf) {
        this._lastTs = null;
        this._raf = requestAnimationFrame((ts) => this._tick(ts));
      }
    } else {
      this._stopLoop();
      if (this._dirty) this._draw();
    }
  }

  _stopLoop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._lastTs = null;
  }

  _tick(now) {
    if (!this._shouldAnimate()) {
      this._raf = 0;
      return;
    }
    this._raf = requestAnimationFrame((ts) => this._tick(ts));
    const dt = this._lastTs === null ? 0 : Math.min(0.1, (now - this._lastTs) / 1000);
    this._lastTs = now;

    const fx = this._activeEffect();
    this._lightClock += dt * this._speed;
    this._fibreClock += dt * this._speed * fx.fibrePace;

    const interval = 1000 / 60;
    if (now < this._nextDue - 4 && !this._dirty) return;
    this._nextDue = this._nextDue < now - interval ? now + interval : this._nextDue + interval;
    this._draw();
  }

  _renderFallback() {
    const pal = this._activePalette();
    const lines = this._activeLines();
    const alphabet = this._view === "alphabet";
    const gap = (alphabet ? 90 : 15) * PX;
    const rowGap = alphabet ? 0.22 : 0;
    const rowPitch = 1 + rowGap;
    const widthOf = (n) => n * CELL + Math.max(0, n - 1) * gap;
    const contentW = Math.max(CELL, ...lines.map((l) => widthOf(l.length)));
    const contentH = lines.length + (lines.length - 1) * rowGap;

    const padX = contentW * 0.08;
    const padY = contentH * 0.1;
    const vbW = contentW + padX * 2;
    const vbH = contentH + padY * 2;

    const idLit = `dp-pt-lit-${this._uid}`;
    const idDim = `dp-pt-dim-${this._uid}`;
    const idGlow = `dp-pt-glow-${this._uid}`;
    const idPattern = `dp-pt-threads-${this._uid}`;

    const shapes = [];
    lines.forEach((line, row) => {
      const chars = [...line.toUpperCase()];
      const rowShiftX = (contentW - widthOf(chars.length)) / 2;
      const yBase = padY + row * rowPitch;
      chars.forEach((ch, idx) => {
        if (ch === " ") return;
        const xBase = padX + rowShiftX + idx * (CELL + gap);
        const sheets = (LETTERS[ch] || FALLBACK_LETTER).slice(0, MAX_SHEETS);
        sheets.forEach(([cols, top, bottom, , , opt = {}]) => {
          const [a, b] = typeof cols === "string" ? COLUMNS[cols] : cols;
          const innerL = a > 0.001;
          const innerR = b < 0.999;
          const lit = opt.lit ?? (innerL || !innerR);
          const x = xBase + a * CELL;
          const w = (b - a) * CELL;
          const y = yBase + top;
          const h = Math.max(0.01, bottom - top);
          const r = Math.min(w * 0.28, h * 0.18, 0.075);

          shapes.push(
            `<rect x="${x.toFixed(4)}" y="${y.toFixed(4)}" width="${w.toFixed(4)}" height="${h.toFixed(4)}" rx="${r.toFixed(4)}" fill="url(#${lit ? idLit : idDim})"/>`,
            `<rect x="${x.toFixed(4)}" y="${y.toFixed(4)}" width="${w.toFixed(4)}" height="${h.toFixed(4)}" rx="${r.toFixed(4)}" fill="url(#${idPattern})" opacity="0.55"/>`
          );
          if (opt.glow) {
            const gh = Math.min(0.06, h * 0.14);
            shapes.push(
              `<rect x="${x.toFixed(4)}" y="${(y + h - gh).toFixed(4)}" width="${w.toFixed(4)}" height="${gh.toFixed(4)}" rx="${(gh * 0.45).toFixed(4)}" fill="url(#${idGlow})" opacity="0.88"/>`
            );
          }
        });

        accentsFor(ch).slice(0, 2).forEach(([ax, top, bottom, blue]) => {
          const fx = xBase + ax * CELL;
          const stroke = blue > 0.5 ? pal.fibreCool : pal.warmMid;
          shapes.push(
            `<line x1="${fx.toFixed(4)}" y1="${(yBase + top).toFixed(4)}" x2="${fx.toFixed(4)}" y2="${(yBase + bottom).toFixed(4)}" stroke="${stroke}" stroke-width="${(0.007).toFixed(4)}" stroke-linecap="round" opacity="0.72"/>`
          );
        });
      });
    });

    this._fallbackLayer.innerHTML = `
      <svg class="fallback-svg" viewBox="0 0 ${vbW.toFixed(4)} ${vbH.toFixed(4)}" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="${idLit}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${pal.highlight}"/>
            <stop offset="28%" stop-color="${pal.silver}"/>
            <stop offset="68%" stop-color="${pal.steel}"/>
            <stop offset="100%" stop-color="${pal.shadow}"/>
          </linearGradient>
          <linearGradient id="${idDim}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${pal.silver}"/>
            <stop offset="35%" stop-color="${pal.steel}"/>
            <stop offset="82%" stop-color="${pal.shadow}"/>
            <stop offset="100%" stop-color="${pal.background}"/>
          </linearGradient>
          <linearGradient id="${idGlow}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${pal.glow}" stop-opacity="0"/>
            <stop offset="100%" stop-color="${pal.glow}" stop-opacity="1"/>
          </linearGradient>
          <pattern id="${idPattern}" width="0.016" height="1" patternUnits="userSpaceOnUse">
            <line x1="0.004" y1="0" x2="0.004" y2="1" stroke="${pal.highlight}" stroke-width="0.0028" opacity="0.45"/>
            <line x1="0.011" y1="0" x2="0.011" y2="1" stroke="${pal.shadow}" stroke-width="0.0032" opacity="0.5"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="${vbW.toFixed(4)}" height="${vbH.toFixed(4)}" fill="${pal.background}"/>
        ${shapes.join("")}
      </svg>
    `;
  }

  _syncUI() {
    const pal = this._activePalette();
    const isFallback = this._useFallback();
    const isReduced = this._isReduced();
    const effectivelyPaused = isReduced || this._paused || this._speed <= 0;

    this._stageWrap.dataset.fallback = String(isFallback);
    this._stageWrap.style.background = pal.background;

    if (this._wordInput && document.activeElement !== this._wordInput && this._root.activeElement !== this._wordInput) {
      this._wordInput.value = this._text;
    }

    const isAz = this._view === "alphabet";
    this._btnAz.setAttribute("aria-pressed", String(isAz));

    this._btnPlay.setAttribute("aria-pressed", String(effectivelyPaused));
    this._btnPlay.setAttribute("aria-label", effectivelyPaused ? "继续播放光丝动画" : "暂停光丝动画");
    this._btnPlay.innerHTML = effectivelyPaused
      ? `${PLAY_ICON}<span>播放</span>`
      : `${PAUSE_ICON}<span>暂停</span>`;
    this._btnPlay.disabled = isReduced;

    this._speedRange.value = String(this._speed);
    this._speedRange.disabled = isReduced;
    this._speedVal.textContent = `${this._speed.toFixed(1)}×`;

    for (const sw of this._swatches) {
      sw.setAttribute("aria-pressed", String(sw.dataset.palette === pal.key));
    }

    this._paletteName.textContent = pal.label;
    if (isFallback) {
      this._metaBadge.textContent = "矢量回退";
      this._metaBadge.hidden = false;
    } else if (isReduced) {
      this._metaBadge.textContent = "静止帧";
      this._metaBadge.hidden = false;
    } else {
      this._metaBadge.hidden = true;
    }

    const descText = isAz ? "A 到 Z 全字母表" : `短词 ${this._activeText()}`;
    this._srSummary.textContent = `光丝字形画布：当前显示${descText}，色板 ${pal.label}，${
      isFallback ? "矢量静态回退模式" : effectivelyPaused ? "已静止" : `流动速度 ${this._speed.toFixed(1)} 倍`
    }。`;
  }

  _dispatchState() {
    this.dispatchEvent(
      new CustomEvent("dp-threads-change", {
        bubbles: true,
        composed: true,
        detail: {
          text: this._activeText(),
          view: this._view,
          palette: this._paletteKey,
          effect: this._effectKey,
          speed: this._speed,
          paused: this._paused,
        },
      })
    );
  }
}

if (!customElements.get("dp-pro-threads")) {
  customElements.define("dp-pro-threads", DpProThreads);
}
