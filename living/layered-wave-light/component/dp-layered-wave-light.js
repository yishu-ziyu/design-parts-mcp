/**
 * <dp-layered-wave-light> — Bento 卡片组分层波形光（WebGL2 片元着色器 + 8×8 Bayer 抖动点阵 + 外溢微点场）
 *
 * 机制与参数灵感来源：@Kubai087 — Vibe Design Tips 034: Layered Wave Light
 * https://vibedesign.tips/034-bento-cards/
 *
 * 全部着色器、几何计算、交互控制与样式均为原创零依赖实现。
 * 不支持 WebGL2、编译失败或上下文丢失时自动降级为纯 CSS 多层渐变与点阵底纹。
 */

const PALETTES = {
  lagoon: {
    label: "礁湖",
    modeName: "晶格 · Lattice",
    dotMode: 1,
    stain: "#082f55",
    hueA: "#28c8ff",
    hueB: "#ff785a",
    bright: "#ffdcb4",
  },
  aurora: {
    label: "极光",
    modeName: "环波 · Rings",
    dotMode: 0,
    stain: "#16236e",
    hueA: "#508cff",
    hueB: "#ff6eb4",
    bright: "#ffbe8c",
  },
  halo: {
    label: "日晕",
    modeName: "旋臂 · Arms",
    dotMode: 3,
    stain: "#47160a",
    hueA: "#ff963c",
    hueB: "#ff4f8f",
    bright: "#ffe178",
  },
  spark: {
    label: "星火",
    modeName: "晶格 · Lattice",
    dotMode: 1,
    stain: "#26106e",
    hueA: "#8c64ff",
    hueB: "#ffc86e",
    bright: "#ffebaa",
  },
  frost: {
    label: "霜薄",
    modeName: "漫波 · Waves",
    dotMode: 2,
    stain: "#063c3a",
    hueA: "#50dcaf",
    hueB: "#4a8cff",
    bright: "#b4f096",
  },
  citrus: {
    label: "青柠",
    modeName: "旋臂 · Arms",
    dotMode: 3,
    stain: "#2b0f5c",
    hueA: "#aa5aff",
    hueB: "#beff5a",
    bright: "#f0ffbe",
  },
};

const PALETTE_KEYS = Object.keys(PALETTES);

const DEFAULTS = {
  palette: "lagoon",
  intensity: 75,
  hueWidth: 60,
  dotReach: 150,
  flow: 100,
  textGuard: 55,
};

const DEFAULT_CARDS = [
  {
    eyebrow: "色彩引擎 · HDR",
    title: "分层光栅管线",
    desc: "四边平滑距离场与双撞色波段在卡片内缘交错流动，内容区自动压暗保持可读。",
    stats: [
      { k: "采样", v: "8×8 Bayer" },
      { k: "周期", v: "33.6 s 闭环" },
    ],
    badge: "指针跟随 · 边缘高光",
    hero: true,
  },
  {
    eyebrow: "边缘流光",
    title: "双彗星追踪",
    desc: "两枚光斑半圈错峰绕边巡航，靠近指针侧叠加白边高光。",
    badge: "160 ms 渐亮 · 320 ms 退场",
    hero: false,
  },
  {
    eyebrow: "外场点阵",
    title: "参数化微点场",
    desc: "卡片外溢 12 px 微点网格，按色板切换四种波动函数。",
    badge: "__MODE__",
    hero: false,
  },
];

function hexToRgb01(hex) {
  const s = hex.replace("#", "");
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

const VERT_SRC = `#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

const float TAU = 6.28318530718;
const int MAX_CARDS = 4;
const int MAX_KEEPS = 8;

uniform vec2 uRes;
uniform float uDpr;
uniform float uLoop;
uniform float uDark;
uniform float uIntensity;
uniform float uHueW;
uniform float uReach;
uniform float uGuard;

uniform vec3 uStain;
uniform vec3 uHueA;
uniform vec3 uHueB;
uniform vec3 uBright;
uniform int uModePrev;
uniform int uModeCurr;
uniform float uModeMix;

uniform int uCardCount;
uniform vec4 uCards[MAX_CARDS];
uniform float uCardRadius[MAX_CARDS];
uniform float uCardHover[MAX_CARDS];
uniform vec2 uCardPtr[MAX_CARDS];

uniform int uKeepCount;
uniform vec4 uKeeps[MAX_KEEPS];

out vec4 outColor;

float turn(float n) {
  return TAU * n * uLoop;
}

float breath(float n, float phase) {
  return 0.5 + 0.5 * sin(turn(n) + phase);
}

/* Superellipse (n = 2^1.25 ≈ 2.38) rounded box SDF in CSS pixels */
float sdSuperBox(vec2 p, vec4 rect, float r) {
  vec2 c = 0.5 * (rect.xy + rect.zw);
  vec2 b = 0.5 * (rect.zw - rect.xy);
  float cr = min(r, min(b.x, b.y));
  vec2 q = abs(p - c) - (b - vec2(cr));
  vec2 m = max(q, 0.0);
  float corner = (m.x > 0.0 || m.y > 0.0)
    ? pow(pow(m.x, 2.38) + pow(m.y, 2.38), 0.42016807)
    : 0.0;
  return corner + min(max(q.x, q.y), 0.0) - cr;
}

float sdBox(vec2 p, vec4 rect) {
  vec2 c = 0.5 * (rect.xy + rect.zw);
  vec2 b = 0.5 * (rect.zw - rect.xy);
  vec2 q = abs(p - c) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

/* Smooth 4-side inward depth: eliminates diagonal X crease */
float smoothDepth(vec2 p, vec4 rect) {
  float eL = max(p.x - rect.x, 0.0);
  float eR = max(rect.z - p.x, 0.0);
  float eT = max(p.y - rect.y, 0.0);
  float eB = max(rect.w - p.y, 0.0);
  const float K = 18.0;
  float s = exp(-eL / K) + exp(-eR / K) + exp(-eT / K) + exp(-eB / K);
  return max(-K * log(max(s, 1e-6)), 0.0);
}

vec2 perimPoint(vec4 rect, float s) {
  float w = max(rect.z - rect.x, 1.0);
  float h = max(rect.w - rect.y, 1.0);
  float perim = 2.0 * (w + h);
  float d = fract(s) * perim;
  if (d < w) return vec2(rect.x + d, rect.y);
  d -= w;
  if (d < h) return vec2(rect.z, rect.y + d);
  d -= h;
  if (d < w) return vec2(rect.z - d, rect.w);
  d -= w;
  return vec2(rect.x, rect.w - d);
}

float bayer8(vec2 cell) {
  int x = int(mod(floor(cell.x), 8.0));
  int y = int(mod(floor(cell.y), 8.0));
  int v = 0;
  for (int b = 2; b >= 0; b--) {
    int xb = (x >> b) & 1;
    int yb = (y >> b) & 1;
    v = (v << 2) | ((xb ^ yb) << 1) | yb;
  }
  return (float(v) + 0.5) / 64.0;
}

float dotFormula(int mode, float d, float a, vec2 q) {
  if (mode == 0) {
    /* Rings */
    return 0.5 + 0.5 * sin(0.16 * d - turn(16.0));
  } else if (mode == 1) {
    /* Lattice */
    return 0.5 + 0.5 * sin(0.13 * d - turn(12.0)) * cos(8.0 * a + turn(4.0));
  } else if (mode == 2) {
    /* Waves */
    return clamp(
      0.5 + (
        sin(0.035 * q.x + turn(5.0)) +
        sin(0.050 * q.y - turn(7.0)) +
        sin(0.022 * (q.x + q.y) + turn(4.0))
      ) * 0.25,
      0.0,
      1.0
    );
  }
  /* Arms */
  return 0.5 + 0.5 * sin(0.10 * d + 3.0 * a - turn(11.0));
}

void evalWaveFields(vec2 p, vec4 rect, float hueW, out float stain, out float hue, out vec3 hueCol, out float bright, out float comets, out float depth) {
  depth = smoothDepth(p, rect);

  float stainFront = 22.0 * sin(0.009 * p.x + turn(3.0)) * cos(0.007 * p.y - turn(2.0) + 0.6);
  stain = exp(-max(depth - 10.0 - stainFront, 0.0) / (1.6 * hueW)) * (0.8 + 0.2 * breath(4.0, 0.0));

  float hueFront = 18.0 * sin(0.017 * p.x - turn(7.0) + 1.3) + 12.0 * sin(0.021 * p.y + turn(9.0));
  hue = exp(-max(depth - 4.0 - hueFront, 0.0) / hueW)
      * (0.6 + 0.4 * sin(0.008 * p.x + 0.005 * p.y + turn(5.0)))
      * (0.85 + 0.15 * breath(6.0, 1.0));

  float side = smoothstep(-0.22, 0.22, sin(0.006 * p.x - 0.004 * p.y + turn(3.0)) + 0.4 * sin(0.011 * p.y + turn(4.0)));
  hueCol = mix(uHueA, uHueB, side);

  float bFront = 9.0 * sin(0.030 * p.x + turn(13.0)) + 7.0 * sin(0.034 * p.y - turn(11.0));
  float f1 = 0.5 + 0.5 * sin(0.012 * p.x - 0.006 * p.y - turn(8.0) + 0.7);
  float f2 = 0.5 + 0.5 * sin(0.014 * p.y + 0.004 * p.x + turn(6.0) + 2.0);
  float bField = 0.75 * f1 * f1 + 0.5 * f2 * f2;
  bright = exp(-max(depth - 2.0 - bFront, 0.0) / (0.4 * hueW)) * bField * (0.7 + 0.3 * breath(10.0, 2.0));

  float lap = fract(uLoop * 6.0);
  vec2 c1 = perimPoint(rect, lap);
  vec2 c2 = perimPoint(rect, lap + 0.5);
  float r1 = length(p - c1);
  float r2 = length(p - c2);
  comets = (exp(-(r1 * r1) / 14400.0) + exp(-(r2 * r2) / 14400.0)) * exp(-depth / (0.8 * hueW));
}

float textGuardFactor(vec2 p) {
  if (uKeepCount <= 0) return 1.0;
  float minD = 9999.0;
  for (int i = 0; i < MAX_KEEPS; i++) {
    if (i >= uKeepCount) break;
    minD = min(minD, sdBox(p, uKeeps[i]));
  }
  return smoothstep(-8.0, 64.0, minD);
}

vec3 shadeCard(vec2 p, vec4 rect, float radius, float hover, vec2 ptr, float sd) {
  float hEff = hover * uIntensity;
  vec2 center = 0.5 * (rect.xy + rect.zw);
  vec2 halfSz = 0.5 * (rect.zw - rect.xy);
  float normY = clamp((p.y - center.y) / max(halfSz.y, 1.0), -1.0, 1.0);
  float low = 0.8 + 0.4 * smoothstep(-0.4, 1.0, normY);

  float keepT = textGuardFactor(p);
  float guard = mix(1.0 - uGuard, 1.0, keepT);
  float stainGuard = mix(1.0 - uGuard * 0.4, 1.0, keepT);
  float pixGuard = mix(1.0 - uGuard * 0.6, 1.0, keepT);

  float stain, hue, bright, comets, depth;
  vec3 hueCol;
  evalWaveFields(p, rect, uHueW, stain, hue, hueCol, bright, comets, depth);
  vec3 cometCol = mix(hueCol, vec3(1.0), 0.3);

  float inward = max(-sd, 0.0);
  float halfLong = max(halfSz.x, halfSz.y);
  float ptrDist = length(p - ptr);
  float facing = exp(-pow(ptrDist / max(0.9 * halfLong, 1.0), 2.0));

  float sheenWave = 0.5 + 0.5 * sin(0.020 * p.x + 0.013 * p.y - turn(12.0));
  float sheen = exp(-depth / 7.0)
              * (0.45 + 0.55 * sheenWave * sheenWave + 1.2 * comets)
              * (0.8 + 0.2 * breath(14.0, 0.4));
  float rim = exp(-pow((inward - 0.6) / 0.55, 2.0));
  float whiteEdge = (sheen * (0.35 + 0.5 * facing) + rim * (0.25 + 0.6 * facing + 0.5 * comets)) * hEff * guard;

  /* 8x8 Bayer ordered dither pixels (5px dark / 3.5px light) */
  float cellSizeDark = 5.0;
  vec2 cellD = floor(p / cellSizeDark);
  vec2 cellCenterD = (cellD + 0.5) * cellSizeDark;
  vec2 localD = abs(p - cellCenterD) / cellSizeDark;
  float sqDark = 1.0 - smoothstep(0.32, 0.38, max(localD.x, localD.y));

  float pStainD, pHueD, pBrightD, pCometsD, pDepthD;
  vec3 pHueColD;
  evalWaveFields(cellCenterD, rect, uHueW, pStainD, pHueD, pHueColD, pBrightD, pCometsD, pDepthD);
  float levelDark = clamp((0.55 * pHueD + 0.90 * pBrightD + 0.80 * pCometsD - 0.12) * hEff, 0.0, 1.0);
  float litDark = step(bayer8(cellD) + 0.02, levelDark) * sqDark;

  float cellSizeLight = 3.5;
  vec2 cellL = floor(p / cellSizeLight);
  vec2 cellCenterL = (cellL + 0.5) * cellSizeLight;
  vec2 localL = abs(p - cellCenterL) / cellSizeLight;
  float sqLight = 1.0 - smoothstep(0.31, 0.39, max(localL.x, localL.y));

  float pStainL, pHueL, pBrightL, pCometsL, pDepthL;
  vec3 pHueColL;
  evalWaveFields(cellCenterL, rect, uHueW, pStainL, pHueL, pHueColL, pBrightL, pCometsL, pDepthL);
  float levelLight = clamp((0.35 * pHueL + 1.10 * pBrightL + 0.80 * pCometsL - 0.34) * hEff, 0.0, 1.0);
  float litLight = step(bayer8(cellL) + 0.02, levelLight) * sqLight;

  /* Dark mode shading */
  vec3 darkBase = mix(vec3(0.098, 0.094, 0.137), vec3(0.075, 0.071, 0.110), normY * 0.5 + 0.5);
  darkBase = mix(darkBase, uStain, clamp(stain * 0.85 * hEff * stainGuard, 0.0, 0.85));

  vec3 darkLight = (hueCol * hue * 0.72 + uBright * bright * 0.62 + cometCol * comets * 0.58) * low * guard * hEff;
  vec3 darkCol = darkBase + (vec3(1.0) - exp(-darkLight * 1.25));
  darkCol += mix(pHueColD, vec3(1.0), 0.45) * (litDark * 0.24 * pixGuard * hEff);
  darkCol += vec3(whiteEdge);

  float restPtr = exp(-(ptrDist * ptrDist) / 57600.0);
  float restHairlineDark = rim * mix(0.12, 0.42, restPtr * (0.25 + 0.75 * hover));
  darkCol += vec3(restHairlineDark);

  /* Light mode shading (tint instead of additive washout) */
  vec3 lightBase = mix(vec3(1.0), vec3(0.973, 0.973, 0.984), normY * 0.5 + 0.5);
  vec3 midHue = 0.5 * (uHueA + uHueB);
  lightBase = mix(lightBase, midHue, clamp(stain * 0.22 * hEff * stainGuard, 0.0, 0.24));

  vec3 rawTint = (hueCol * hue * 0.62 + uBright * bright * 0.48 + cometCol * comets * 0.52) * low * guard * hEff;
  float peak = max(rawTint.r, max(rawTint.g, rawTint.b));
  vec3 normTint = peak > 1e-4 ? (rawTint / peak) : vec3(0.0);
  float tintMix = (1.0 - exp(-peak * 1.8)) * 0.86;
  vec3 lightCol = mix(lightBase, normTint, tintMix);
  lightCol = mix(lightCol, pHueColL * 0.85, litLight * 0.16 * pixGuard * hEff);
  lightCol = min(lightCol + vec3(whiteEdge * 0.45), vec3(1.0));
  lightCol = mix(lightCol, vec3(0.15, 0.15, 0.22), rim * mix(0.05, 0.14, restPtr * hover));

  return mix(lightCol, darkCol, uDark);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, (uRes.y - gl_FragCoord.y) / uDpr);

  /* Find nearest card */
  float bestSd = 99999.0;
  int bestIdx = -1;
  float shadowAcc = 0.0;

  for (int i = 0; i < MAX_CARDS; i++) {
    if (i >= uCardCount) break;
    float d = sdSuperBox(p, uCards[i], uCardRadius[i]);
    if (d < bestSd) {
      bestSd = d;
      bestIdx = i;
    }
    /* Subtle close grey shadow on light mode (3px down, 10px falloff) */
    if (uDark < 0.99) {
      float ds = sdSuperBox(p - vec2(0.0, 3.0), uCards[i], uCardRadius[i]);
      if (ds > 0.0 && ds < 16.0) {
        float sh = exp(-ds / 4.2) * 0.045 * (1.0 - uDark);
        shadowAcc = max(shadowAcc, sh);
      }
    }
  }

  /* Outside fine dot field (pitch 12px, skip < 5px from card outline) */
  vec2 dotCell = floor(p / 12.0);
  vec2 q = (dotCell + 0.5) * 12.0;
  float distToDotCenter = length(p - q);
  float dotStrength = 0.0;

  for (int i = 0; i < MAX_CARDS; i++) {
    if (i >= uCardCount) break;
    float h = uCardHover[i];
    if (h <= 0.002) continue;
    float dq = sdSuperBox(q, uCards[i], uCardRadius[i]);
    if (dq >= 5.0 && dq < uReach) {
      vec2 c = 0.5 * (uCards[i].xy + uCards[i].zw);
      float a = atan(q.y - c.y, q.x - c.x);
      float vPrev = dotFormula(uModePrev, dq, a, q);
      float vCurr = dotFormula(uModeCurr, dq, a, q);
      float v = mix(vPrev, vCurr, uModeMix);
      float fade = pow(max(1.0 - dq / uReach, 0.0), 1.6) * h;
      float val = v * fade + 0.05 * fade;
      float rad = 0.35 + 1.05 * val;
      float aa = 1.0 - smoothstep(rad - 0.55, rad + 0.55, distToDotCenter);
      float s = aa * (0.2 + 0.9 * val) * uIntensity;
      dotStrength = max(dotStrength, s);
    }
  }

  /* Compose outside layer (transparent background so CSS --dp-surface-subtle shows through) */
  vec3 dotDarkCol = mix(0.5 * (uHueA + uHueB), vec3(1.0), 0.5);
  vec3 dotCol = mix(vec3(1.0), dotDarkCol, uDark);
  float dotA = clamp(dotStrength * mix(0.95, 0.90, uDark), 0.0, 1.0);

  vec4 outside = vec4(vec3(0.06, 0.06, 0.10) * shadowAcc, shadowAcc);
  /* Layer dot over subtle shadow */
  vec3 outRgb = dotCol * dotA + outside.rgb * (1.0 - dotA);
  float outA = dotA + outside.a * (1.0 - dotA);

  /* Card layer */
  if (bestIdx >= 0 && bestSd < 1.5) {
    vec3 cardRgb = shadeCard(
      p,
      uCards[bestIdx],
      uCardRadius[bestIdx],
      uCardHover[bestIdx],
      uCardPtr[bestIdx],
      bestSd
    );
    float cardMask = 1.0 - smoothstep(-0.75, 0.75, bestSd);
    vec3 finalRgb = cardRgb * cardMask + outRgb * (1.0 - cardMask);
    float finalA = cardMask + outA * (1.0 - cardMask);
    outColor = vec4(finalRgb, finalA);
  } else {
    outColor = vec4(outRgb, outA);
  }
}`;

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #ececf0);
  --_ink: var(--dp-ink, #17171f);
  --_muted: var(--dp-muted, #5c5d6d);
  --_accent: var(--dp-accent, #3b6ef6);
  --_line: var(--dp-line, rgba(20, 20, 36, 0.10));
  --_radius: var(--dp-radius, 14px);
  --_track: var(--dp-surface-subtle, #e2e4ec);
  --_ctrl-chip-bg: var(--dp-surface-subtle, #f2f3f7);
  display: block;
  width: 100%;
  max-width: 720px;
  box-sizing: border-box;
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #14131e);
  --_surface-subtle: var(--dp-surface-subtle, #08080d);
  --_ink: var(--dp-ink, #f2f2f7);
  --_muted: var(--dp-muted, #a1a3b8);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_track: rgba(255, 255, 255, 0.14);
  --_ctrl-chip-bg: rgba(255, 255, 255, 0.06);
  color: var(--_ink);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

/* Bento 舞台区域：直接消费 --dp-surface-subtle 与 --dp-radius */
.arena {
  position: relative;
  width: 100%;
  padding: 24px;
  border-radius: var(--_radius);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  overflow: hidden;
  transition: background-color 420ms ease-out, border-color 420ms ease-out;
}

.wave-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  display: block;
}

.bento-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
  gap: 14px;
}

.bento-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  padding: 8px;
  border-radius: calc(var(--_radius) + 12px);
  background: transparent;
  cursor: pointer;
  outline: none;
  text-align: left;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 320ms ease-out, background-color 320ms ease-out;
}

.bento-card.hero {
  grid-row: span 2;
  min-height: 236px;
}

.bento-card:focus-visible {
  box-shadow: 0 0 0 2px var(--_accent);
}

/* 降级模式：无 WebGL2 时退回多层 CSS 渐变与点阵底纹 */
:host([data-fallback="true"]) .wave-canvas {
  display: none;
}

:host([data-fallback="true"]) .arena {
  background-image: radial-gradient(circle, rgba(255, 255, 255, 0.65) 1px, transparent 1.2px);
  background-size: 12px 12px;
}

:host([data-fallback="true"]) .bento-card {
  background: var(--_surface);
  border: 1px solid var(--_line);
}

:host([data-fallback="true"]) .bento-card[data-lit="true"] {
  background:
    radial-gradient(circle at 86% 14%, var(--lw-fb-a, rgba(40, 200, 255, 0.24)), transparent 58%),
    radial-gradient(circle at 16% 88%, var(--lw-fb-b, rgba(255, 120, 90, 0.22)), transparent 58%),
    var(--_surface);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 6px 0 10px;
}

.eyebrow {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--_muted);
}

.pin-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border-radius: calc(var(--_radius) + 4px);
  border: none;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(20px) saturate(1.4);
  -webkit-backdrop-filter: blur(20px) saturate(1.4);
  color: var(--_ink);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 200ms ease-out, color 200ms ease-out, transform 140ms ease-out;
}

.pin-btn[aria-pressed="true"] {
  background: var(--_accent);
  color: #ffffff;
}

.pin-btn:active {
  transform: scale(0.96);
}

.pin-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 同心圆角亚克力内容片（outer - 8px padding） */
.sheet {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
  border-radius: calc(var(--_radius) + 4px);
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(22px) saturate(1.4);
  -webkit-backdrop-filter: blur(22px) saturate(1.4);
  transition: background-color 420ms ease-out, border-color 420ms ease-out;
}

.card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: var(--_ink);
}

.card-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--_muted);
}

.stat-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 2px;
}

.stat-cell {
  padding: 8px 10px;
  border-radius: var(--_radius);
  background: rgba(20, 20, 40, 0.045);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-k {
  font-size: 10.5px;
  color: var(--_muted);
}

.stat-v {
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
}

.badge-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 2px;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--_radius);
  background: rgba(20, 20, 40, 0.045);
  font-size: 11.5px;
  font-weight: 500;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
}

.pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_accent);
  flex: none;
}

/* 控制调参栏：直接消费 --dp-surface, --dp-line, --dp-radius, --dp-accent */
.controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  transition: background-color 420ms ease-out, border-color 420ms ease-out;
}

:host([hide-controls]) .controls {
  display: none;
}

.ctrl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.ctrl-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
}

.ctrl-hint {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--_muted);
}

.reset-btn {
  appearance: none;
  padding: 4px 10px;
  border-radius: var(--_radius);
  border: 1px solid var(--_line);
  background: var(--_ctrl-chip-bg);
  color: var(--_ink);
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transform: scale(0.96);
  transition: opacity 180ms ease-out, transform 180ms ease-out, border-color 180ms ease-out;
}

.reset-btn[data-dirty="true"] {
  opacity: 1;
  pointer-events: auto;
  transform: scale(1);
}

.reset-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.palette-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pal-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: var(--_radius);
  border: 1px solid var(--_line);
  background: var(--_ctrl-chip-bg);
  color: var(--_ink);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 200ms ease-out, background-color 200ms ease-out, transform 140ms ease-out;
}

.pal-btn[aria-pressed="true"] {
  border-color: var(--_accent);
  background: var(--_surface);
  color: var(--_accent);
}

.pal-btn:active {
  transform: scale(0.96);
}

.pal-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.swatch {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  border: 1px solid var(--_line);
  flex: none;
}

.sliders {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(122px, 1fr));
  gap: 10px 14px;
}

.slider-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.slider-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
}

.slider-label {
  color: var(--_muted);
}

.slider-val {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_ink);
}

.range-input {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--_accent) 0%,
    var(--_accent) var(--pct, 50%),
    var(--_track) var(--pct, 50%),
    var(--_track) 100%
  );
  outline: none;
  cursor: pointer;
  margin: 4px 0;
}

.range-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 16px;
  border-radius: 4px;
  background: var(--_accent);
  border: 1.5px solid var(--_surface);
  cursor: pointer;
  transition: transform 140ms ease-out;
}

.range-input::-moz-range-thumb {
  width: 10px;
  height: 16px;
  border-radius: 4px;
  background: var(--_accent);
  border: 1.5px solid var(--_surface);
  cursor: pointer;
}

.range-input:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 3px;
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

/* 深色主题微调 */
:host([theme="dark"][data-fallback="true"]) .arena {
  background-image: radial-gradient(circle, rgba(160, 200, 255, 0.22) 1px, transparent 1.2px);
}

:host([theme="dark"][data-fallback="true"]) .bento-card[data-lit="true"] {
  background:
    radial-gradient(circle at 86% 14%, var(--lw-fb-a, rgba(40, 200, 255, 0.30)), transparent 58%),
    radial-gradient(circle at 16% 88%, var(--lw-fb-b, rgba(255, 120, 90, 0.26)), transparent 58%),
    var(--_surface);
}

:host([theme="dark"]) .pin-btn {
  background: rgba(34, 33, 47, 0.76);
  border: 1px solid rgba(255, 255, 255, 0.10);
  color: var(--_ink);
}

:host([theme="dark"]) .pin-btn[aria-pressed="true"] {
  background: var(--_accent);
  border-color: transparent;
  color: #ffffff;
}

:host([theme="dark"]) .sheet {
  background: rgba(34, 33, 47, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.085);
}

:host([theme="dark"]) .stat-cell,
:host([theme="dark"]) .pill {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

:host([theme="dark"]) .pal-btn[aria-pressed="true"] {
  border-color: var(--_accent);
  background: rgba(91, 140, 255, 0.16);
  color: var(--_accent);
}

/* 悬停态严格包裹在精密指针媒体查询中 */
@media (hover: hover) and (pointer: fine) {
  .pal-btn:hover {
    border-color: var(--_accent);
  }
  .reset-btn:hover {
    border-color: var(--_accent);
  }
  .pin-btn:hover {
    transform: translateY(-1px);
  }
  .range-input:hover::-webkit-slider-thumb {
    transform: scale(1.08);
  }
}

/* 窄屏响应：366px 移动视口单列零溢出 */
@media (max-width: 540px) {
  .arena {
    padding: 14px;
  }
  .bento-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .bento-card.hero {
    grid-row: auto;
    min-height: 0;
  }
  .controls {
    padding: 12px;
  }
  .sliders {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 12px;
  }
}

@media (max-width: 390px) {
  .sliders {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* 减弱动效：静态保留高亮与可读性，关闭过渡 */
:host([reduced-motion]) .arena,
:host([reduced-motion]) .bento-card,
:host([reduced-motion]) .pin-btn,
:host([reduced-motion]) .sheet,
:host([reduced-motion]) .controls,
:host([reduced-motion]) .pal-btn,
:host([reduced-motion]) .reset-btn {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .arena,
  .bento-card,
  .pin-btn,
  .sheet,
  .controls,
  .pal-btn,
  .reset-btn {
    transition: none;
  }
}
`;

export class DpLayeredWaveLight extends HTMLElement {
  static get observedAttributes() {
    return [
      "palette",
      "intensity",
      "hue-width",
      "dot-reach",
      "flow",
      "text-guard",
      "theme",
      "reduced-motion",
      "fallback",
      "hide-controls",
    ];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._state = { ...DEFAULTS };
    this._lockedCard = 0; // 首屏默认微亮主卡，移入卡片后交由指针接管
    this._hoveredCard = -1;
    this._focusedCard = -1;
    this._tuningLock = false;
    this._userInteractedPointer = false;

    this._loop = 0.14;
    this._darkCur = 0;
    this._darkTarget = 0;

    const initPal = PALETTES[DEFAULTS.palette];
    this._palPrev = {
      stain: hexToRgb01(initPal.stain),
      hueA: hexToRgb01(initPal.hueA),
      hueB: hexToRgb01(initPal.hueB),
      bright: hexToRgb01(initPal.bright),
      dotMode: initPal.dotMode,
    };
    this._palCurr = { ...this._palPrev };
    this._palMix = 1;
    this._palDur = 280;

    this._cardHover = [1, 0, 0, 0];
    this._cardPtr = [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    this._cardRects = [];
    this._cardRadii = [26, 26, 26, 26];
    this._keepRects = [];

    this._gl = null;
    this._prog = null;
    this._u = null;
    this._vao = null;
    this._raf = 0;
    this._lastTs = 0;
    this._visible = true;
    this._replayTimer = 0;
    this._mql = null;
    this._ro = null;
    this._io = null;

    this._onTick = this._tick.bind(this);
    this._onMqlChange = () => this._scheduleDraw();
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._syncFromAttributes();
    this._initWebGL();
    this._measure();

    if (typeof matchMedia === "function") {
      this._mql = matchMedia("(prefers-reduced-motion: reduce)");
      this._mql.addEventListener?.("change", this._onMqlChange);
    }

    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => {
        this._measure();
        this._scheduleDraw();
      });
      this._ro.observe(this._arena);
    }

    if (typeof IntersectionObserver !== "undefined") {
      this._io = new IntersectionObserver((entries) => {
        this._visible = entries.some((e) => e.isIntersecting);
        if (this._visible) this._scheduleDraw();
        else this._stopLoop();
      });
      this._io.observe(this);
    }

    this._scheduleDraw();
  }

  disconnectedCallback() {
    this._stopLoop();
    clearTimeout(this._replayTimer);
    this._replayTimer = 0;
    this._mql?.removeEventListener?.("change", this._onMqlChange);
    this._mql = null;
    this._ro?.disconnect();
    this._ro = null;
    this._io?.disconnect();
    this._io = null;
    this._destroyWebGL();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "palette") {
      this._setPalette(newVal, 280, false);
    } else if (name === "intensity") {
      this._setParam("intensity", Number(newVal), false);
    } else if (name === "hue-width") {
      this._setParam("hueWidth", Number(newVal), false);
    } else if (name === "dot-reach") {
      this._setParam("dotReach", Number(newVal), false);
    } else if (name === "flow") {
      this._setParam("flow", Number(newVal), false);
    } else if (name === "text-guard") {
      this._setParam("textGuard", Number(newVal), false);
    } else if (name === "theme") {
      this._darkTarget = newVal === "dark" ? 1 : 0;
      this._scheduleDraw();
    } else if (name === "fallback") {
      if (this.hasAttribute("fallback")) {
        this._destroyWebGL();
        this.setAttribute("data-fallback", "true");
        this._syncFallbackStyles();
      } else {
        this.removeAttribute("data-fallback");
        this._initWebGL();
        this._measure();
        this._scheduleDraw();
      }
    } else if (name === "reduced-motion") {
      this._scheduleDraw();
    }
  }

  _isReduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._mql?.matches);
  }

  _buildDom() {
    const root = this.shadowRoot;
    root.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <div class="arena" data-dp-clip-ok="1">
          <canvas class="wave-canvas" aria-hidden="true"></canvas>
          <div class="bento-grid" role="list" aria-label="分层波形光卡片组">
            ${DEFAULT_CARDS.map((card, i) => `
              <article class="bento-card${card.hero ? " hero" : ""}" role="listitem" tabindex="0" data-card="${i}" data-lit="${i === 0 ? "true" : "false"}" aria-label="${card.title}，按回车或悬停点亮边缘光效">
                <div class="card-top">
                  <span class="eyebrow">${card.eyebrow}</span>
                  ${i === 0 ? `<button type="button" class="pin-btn" data-pin="0" aria-pressed="true" aria-label="切换主卡常亮预览">常亮</button>` : ""}
                </div>
                <div class="sheet" data-keep="1">
                  <h3 class="card-title">${card.title}</h3>
                  <p class="card-desc">${card.desc}</p>
                  ${card.stats ? `
                    <div class="stat-row">
                      ${card.stats.map((st) => `
                        <div class="stat-cell">
                          <span class="stat-k">${st.k}</span>
                          <span class="stat-v">${st.v}</span>
                        </div>
                      `).join("")}
                    </div>
                  ` : ""}
                  <div class="badge-row">
                    <span class="pill" ${card.badge === "__MODE__" ? 'data-mode-pill="1"' : ""}>
                      <span class="pill-dot" aria-hidden="true"></span>
                      <span class="pill-text">${card.badge === "__MODE__" ? PALETTES[DEFAULTS.palette].modeName : card.badge}</span>
                    </span>
                  </div>
                </div>
              </article>
            `).join("")}
          </div>
        </div>

        <section class="controls" aria-label="波形光效控制栏">
          <div class="ctrl-head">
            <div class="ctrl-title">
              <span>分层波形光调参</span>
              <span class="ctrl-hint">悬停、聚焦卡片或调滑块实时生效</span>
            </div>
            <button type="button" class="reset-btn" data-reset="1" data-dirty="false">重置默认</button>
          </div>

          <div class="palette-bar" role="group" aria-label="撞色色板预设">
            ${PALETTE_KEYS.map((k) => {
              const p = PALETTES[k];
              return `
                <button type="button" class="pal-btn" data-pal="${k}" aria-pressed="${k === DEFAULTS.palette}">
                  <span class="swatch" style="background: linear-gradient(135deg, ${p.hueA} 0 50%, ${p.hueB} 50% 100%);" aria-hidden="true"></span>
                  <span>${p.label}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="sliders">
            <label class="slider-row">
              <span class="slider-meta"><span class="slider-label">光效强度</span><span class="slider-val" data-val="intensity">75%</span></span>
              <input class="range-input" type="range" data-param="intensity" min="0" max="100" step="1" value="75" aria-label="光效强度百分比">
            </label>
            <label class="slider-row">
              <span class="slider-meta"><span class="slider-label">色带宽度</span><span class="slider-val" data-val="hueWidth">60px</span></span>
              <input class="range-input" type="range" data-param="hueWidth" min="20" max="120" step="1" value="60" aria-label="色带宽度像素">
            </label>
            <label class="slider-row">
              <span class="slider-meta"><span class="slider-label">点阵扩散</span><span class="slider-val" data-val="dotReach">150px</span></span>
              <input class="range-input" type="range" data-param="dotReach" min="40" max="260" step="5" value="150" aria-label="外场点阵扩散半径">
            </label>
            <label class="slider-row">
              <span class="slider-meta"><span class="slider-label">波动流速</span><span class="slider-val" data-val="flow">100%</span></span>
              <input class="range-input" type="range" data-param="flow" min="0" max="200" step="5" value="100" aria-label="波动流速百分比">
            </label>
            <label class="slider-row">
              <span class="slider-meta"><span class="slider-label">文字保护</span><span class="slider-val" data-val="textGuard">55%</span></span>
              <input class="range-input" type="range" data-param="textGuard" min="0" max="100" step="1" value="55" aria-label="文字区光效压暗保护">
            </label>
          </div>
        </section>

        <div class="sr-only" aria-live="polite" data-live="1"></div>
      </div>
    `;

    this._arena = root.querySelector(".arena");
    this._canvas = root.querySelector(".wave-canvas");
    this._cards = [...root.querySelectorAll("[data-card]")];
    this._keeps = [...root.querySelectorAll("[data-keep]")];
    this._pinBtn = root.querySelector("[data-pin]");
    this._resetBtn = root.querySelector("[data-reset]");
    this._palBtns = [...root.querySelectorAll("[data-pal]")];
    this._sliders = [...root.querySelectorAll("[data-param]")];
    this._modeText = root.querySelector('[data-mode-pill="1"] .pill-text');
    this._live = root.querySelector("[data-live]");

    this._bindEvents();
  }

  _bindEvents() {
    this._cards.forEach((card, idx) => {
      card.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" || e.pointerType === "pen") {
          this._userInteractedPointer = true;
          this._tuningLock = false;
          this._hoveredCard = idx;
          this._updateCardPointer(idx, e.clientX, e.clientY);
          this._syncLitAttrs();
          this._scheduleDraw();
        }
      });

      card.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" || e.pointerType === "pen") {
          this._hoveredCard = idx;
          this._updateCardPointer(idx, e.clientX, e.clientY);
          this._scheduleDraw();
        }
      });

      card.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "mouse" || e.pointerType === "pen") {
          if (this._hoveredCard === idx) this._hoveredCard = -1;
          this._syncLitAttrs();
          this._scheduleDraw();
        }
      });

      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-pin]")) return;
        this._lockedCard = this._lockedCard === idx ? -1 : idx;
        this._tuningLock = false;
        this._setCornerPointer(idx);
        this._syncPinButton();
        this._syncLitAttrs();
        this._scheduleDraw();
      });

      card.addEventListener("focus", () => {
        this._focusedCard = idx;
        this._setCornerPointer(idx);
        this._syncLitAttrs();
        this._scheduleDraw();
      });

      card.addEventListener("blur", () => {
        if (this._focusedCard === idx) this._focusedCard = -1;
        this._syncLitAttrs();
        this._scheduleDraw();
      });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this._lockedCard = this._lockedCard === idx ? -1 : idx;
          this._syncPinButton();
          this._syncLitAttrs();
          this._scheduleDraw();
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = (idx + 1) % this._cards.length;
          this._cards[next].focus();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prev = (idx - 1 + this._cards.length) % this._cards.length;
          this._cards[prev].focus();
        }
      });
    });

    this._pinBtn?.addEventListener("click", () => {
      this._lockedCard = this._lockedCard === 0 ? -1 : 0;
      this._tuningLock = false;
      this._setCornerPointer(0);
      this._syncPinButton();
      this._syncLitAttrs();
      this._announce(this._lockedCard === 0 ? "已开启主卡常亮预览" : "已切换为悬停或聚焦触发");
      this._scheduleDraw();
    });

    this._palBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        clearTimeout(this._replayTimer);
        this._tuningLock = true;
        if (this._lockedCard < 0) {
          this._lockedCard = 0;
          this._syncPinButton();
        }
        this._setCornerPointer(this._lockedCard);
        this._setPalette(btn.dataset.pal, 280, true);
      });
    });

    this._sliders.forEach((input) => {
      input.addEventListener("input", () => {
        clearTimeout(this._replayTimer);
        this._tuningLock = true;
        if (this._lockedCard < 0) {
          this._lockedCard = 0;
          this._syncPinButton();
        }
        this._setCornerPointer(this._lockedCard);
        this._setParam(input.dataset.param, Number(input.value), true);
      });
    });

    this._resetBtn?.addEventListener("click", () => {
      this.reset();
    });
  }

  _syncFromAttributes() {
    const pal = this.getAttribute("palette");
    if (pal && PALETTES[pal]) this._setPalette(pal, 0, false);

    const map = [
      ["intensity", "intensity"],
      ["hue-width", "hueWidth"],
      ["dot-reach", "dotReach"],
      ["flow", "flow"],
      ["text-guard", "textGuard"],
    ];
    for (const [attr, key] of map) {
      if (this.hasAttribute(attr)) {
        const num = Number(this.getAttribute(attr));
        if (Number.isFinite(num)) this._setParam(key, num, false);
      }
    }

    const dark = this.getAttribute("theme") === "dark" ? 1 : 0;
    this._darkCur = dark;
    this._darkTarget = dark;

    if (this.hasAttribute("fallback")) {
      this.setAttribute("data-fallback", "true");
    }
    this._syncFallbackStyles();
    this._syncUi();
  }

  _setPalette(key, durationMs = 280, emit = false) {
    if (!PALETTES[key]) return;
    const p = PALETTES[key];
    this._state.palette = key;

    // 从当前插值色开始过渡，避免连续切色板跳变
    const curMix = this._easeOut(this._palMix);
    const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    this._palPrev = {
      stain: lerp3(this._palPrev.stain, this._palCurr.stain, curMix),
      hueA: lerp3(this._palPrev.hueA, this._palCurr.hueA, curMix),
      hueB: lerp3(this._palPrev.hueB, this._palCurr.hueB, curMix),
      bright: lerp3(this._palPrev.bright, this._palCurr.bright, curMix),
      dotMode: this._palCurr.dotMode,
    };
    this._palCurr = {
      stain: hexToRgb01(p.stain),
      hueA: hexToRgb01(p.hueA),
      hueB: hexToRgb01(p.hueB),
      bright: hexToRgb01(p.bright),
      dotMode: p.dotMode,
    };
    this._palDur = durationMs;
    this._palMix = durationMs > 0 ? 0 : 1;

    this._syncFallbackStyles();
    this._syncUi();
    this._syncLitAttrs();
    this._scheduleDraw();

    if (emit) {
      this._announce(`色板已切换为${p.label}，点阵模式 ${p.modeName}`);
      this._emitChange();
    }
  }

  _setParam(key, rawVal, emit = false) {
    const limits = {
      intensity: [0, 100],
      hueWidth: [20, 120],
      dotReach: [40, 260],
      flow: [0, 200],
      textGuard: [0, 100],
    };
    const lim = limits[key];
    if (!lim || !Number.isFinite(rawVal)) return;
    this._state[key] = clamp(Math.round(rawVal), lim[0], lim[1]);
    this._syncUi();
    this._syncLitAttrs();
    this._scheduleDraw();
    if (emit) this._emitChange();
  }

  reset() {
    this._state = { ...DEFAULTS };
    this._setPalette(DEFAULTS.palette, 280, false);
    this._syncUi();
    this._announce("已恢复全部默认光效参数");
    this._emitChange();
    this._scheduleDraw();
  }

  replay() {
    clearTimeout(this._replayTimer);
    const seq = ["lagoon", "aurora", "halo", "frost", "citrus", "spark"];
    let step = 0;
    const next = () => {
      const cardIdx = step % this._cards.length;
      this._lockedCard = cardIdx;
      this._setCornerPointer(cardIdx);
      this._syncPinButton();
      this._setPalette(seq[step % seq.length], 420, false);
      step++;
      if (step < seq.length) {
        this._replayTimer = setTimeout(next, 1100);
      } else {
        this._replayTimer = setTimeout(() => {
          this._lockedCard = 0;
          this._syncPinButton();
          this._setPalette("lagoon", 420, false);
        }, 1200);
      }
    };
    next();
  }

  _syncPinButton() {
    if (!this._pinBtn) return;
    const on = this._lockedCard === 0;
    this._pinBtn.setAttribute("aria-pressed", String(on));
    this._pinBtn.textContent = on ? "常亮" : "悬停";
  }

  _syncLitAttrs() {
    this._cards.forEach((card, i) => {
      const lit = this._isCardTargetLit(i);
      card.setAttribute("data-lit", String(lit));
    });
  }

  _syncFallbackStyles() {
    const p = PALETTES[this._state.palette] || PALETTES.lagoon;
    this.style.setProperty("--lw-fb-a", `${p.hueA}44`);
    this.style.setProperty("--lw-fb-b", `${p.hueB}40`);
  }

  _syncUi() {
    const s = this._state;
    const pal = PALETTES[s.palette] || PALETTES.lagoon;
    if (this._modeText) this._modeText.textContent = pal.modeName;

    this._palBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.pal === s.palette));
    });

    const units = {
      intensity: "%",
      hueWidth: "px",
      dotReach: "px",
      flow: "%",
      textGuard: "%",
    };
    for (const input of this._sliders) {
      const k = input.dataset.param;
      if (String(input.value) !== String(s[k])) input.value = String(s[k]);
      const min = Number(input.min) || 0;
      const max = Number(input.max) || 100;
      const pct = ((s[k] - min) / Math.max(max - min, 1)) * 100;
      input.style.setProperty("--pct", `${pct.toFixed(1)}%`);
      const valEl = this.shadowRoot.querySelector(`[data-val="${k}"]`);
      if (valEl) valEl.textContent = `${s[k]}${units[k]}`;
    }

    const dirty =
      s.palette !== DEFAULTS.palette ||
      s.intensity !== DEFAULTS.intensity ||
      s.hueWidth !== DEFAULTS.hueWidth ||
      s.dotReach !== DEFAULTS.dotReach ||
      s.flow !== DEFAULTS.flow ||
      s.textGuard !== DEFAULTS.textGuard;
    this._resetBtn?.setAttribute("data-dirty", String(dirty));
  }

  _announce(msg) {
    if (this._live) this._live.textContent = msg;
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: { ...this._state },
      })
    );
  }

  _isCardTargetLit(idx) {
    if (this._hoveredCard >= 0) return this._hoveredCard === idx;
    if (this._focusedCard >= 0) return this._focusedCard === idx;
    if (this._tuningLock && this._lockedCard >= 0) return this._lockedCard === idx;
    return this._lockedCard === idx;
  }

  _updateCardPointer(idx, clientX, clientY) {
    const ar = this._arena.getBoundingClientRect();
    this._cardPtr[idx] = [clientX - ar.left, clientY - ar.top];
  }

  _setCornerPointer(idx) {
    const r = this._cardRects[idx];
    if (r) {
      this._cardPtr[idx] = [r[2] - 24, r[1] + 24];
    }
  }

  _measure() {
    if (!this._arena || !this._canvas) return;
    const ar = this._arena.getBoundingClientRect();
    const w = Math.max(1, ar.width);
    const h = Math.max(1, ar.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._cssW = w;
    this._cssH = h;
    this._dpr = dpr;

    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (this._canvas.width !== pw || this._canvas.height !== ph) {
      this._canvas.width = pw;
      this._canvas.height = ph;
    }

    this._cardRects = this._cards.map((card, i) => {
      const cr = card.getBoundingClientRect();
      const rect = [cr.left - ar.left, cr.top - ar.top, cr.right - ar.left, cr.bottom - ar.top];
      const rad = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 26;
      this._cardRadii[i] = rad;
      if (this._cardPtr[i][0] === 0 && this._cardPtr[i][1] === 0) {
        this._cardPtr[i] = [rect[2] - 24, rect[1] + 24];
      }
      return rect;
    });

    this._keepRects = this._keeps.slice(0, 8).map((el) => {
      const kr = el.getBoundingClientRect();
      return [kr.left - ar.left, kr.top - ar.top, kr.right - ar.left, kr.bottom - ar.top];
    });
  }

  _initWebGL() {
    if (this.hasAttribute("fallback") || !this._canvas) {
      this.setAttribute("data-fallback", "true");
      return;
    }
    this._destroyWebGL();
    let gl = null;
    try {
      gl = this._canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        powerPreference: "default",
      });
    } catch {
      gl = null;
    }
    if (!gl) {
      this.setAttribute("data-fallback", "true");
      return;
    }

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      this.setAttribute("data-fallback", "true");
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      this.setAttribute("data-fallback", "true");
      return;
    }

    const vao = gl.createVertexArray();
    const names = [
      "uRes",
      "uDpr",
      "uLoop",
      "uDark",
      "uIntensity",
      "uHueW",
      "uReach",
      "uGuard",
      "uStain",
      "uHueA",
      "uHueB",
      "uBright",
      "uModePrev",
      "uModeCurr",
      "uModeMix",
      "uCardCount",
      "uCards",
      "uCardRadius",
      "uCardHover",
      "uCardPtr",
      "uKeepCount",
      "uKeeps",
    ];
    const u = {};
    for (const n of names) u[n] = gl.getUniformLocation(prog, n);

    this._gl = gl;
    this._prog = prog;
    this._vao = vao;
    this._u = u;
    this.removeAttribute("data-fallback");

    this._onContextLost = (e) => {
      e.preventDefault();
      this._stopLoop();
      this.setAttribute("data-fallback", "true");
    };
    this._canvas.addEventListener("webglcontextlost", this._onContextLost, { once: true });
  }

  _destroyWebGL() {
    this._stopLoop();
    if (this._canvas && this._onContextLost) {
      this._canvas.removeEventListener("webglcontextlost", this._onContextLost);
      this._onContextLost = null;
    }
    if (this._gl) {
      if (this._vao) this._gl.deleteVertexArray(this._vao);
      if (this._prog) this._gl.deleteProgram(this._prog);
    }
    this._gl = null;
    this._prog = null;
    this._vao = null;
    this._u = null;
  }

  _easeOut(t) {
    const c = clamp(t, 0, 1);
    return 1 - (1 - c) * (1 - c) * (1 - c);
  }

  _scheduleDraw() {
    if (!this._gl || !this._visible || this.hasAttribute("fallback")) return;
    if (!this._raf) {
      this._lastTs = performance.now();
      this._raf = requestAnimationFrame(this._onTick);
    }
  }

  _stopLoop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }

  _tick(ts) {
    this._raf = 0;
    if (!this._gl || !this._visible) return;

    const dt = Math.min(Math.max(ts - this._lastTs, 0), 64);
    this._lastTs = ts;

    const reduced = this._isReduced();
    if (!reduced && this._state.flow > 0) {
      const rate = (this._state.flow / 100) / 33600;
      this._loop = (this._loop + dt * rate) % 1;
    }

    let settling = false;

    // Theme crossfade ~180ms
    const darkDiff = this._darkTarget - this._darkCur;
    if (Math.abs(darkDiff) > 0.002) {
      this._darkCur += darkDiff * (1 - Math.exp(-dt / 85));
      settling = true;
    } else {
      this._darkCur = this._darkTarget;
    }

    // Palette transition
    if (this._palMix < 1) {
      const step = this._palDur > 0 ? dt / this._palDur : 1;
      this._palMix = Math.min(1, this._palMix + step);
      if (this._palMix < 1) settling = true;
    }

    // Per-card hover smoothing: 160ms rise, 320ms fall
    let anyLit = false;
    const count = this._cards.length;
    for (let i = 0; i < count; i++) {
      const target = this._isCardTargetLit(i) ? 1 : 0;
      const cur = this._cardHover[i];
      const diff = target - cur;
      if (Math.abs(diff) > 0.0015) {
        const tau = diff > 0 ? 160 : 320;
        this._cardHover[i] = cur + diff * (1 - Math.exp(-dt / tau));
        settling = true;
      } else {
        this._cardHover[i] = target;
      }
      if (this._cardHover[i] > 0.002) anyLit = true;
    }

    this._renderFrame();

    const shouldContinue = settling || (anyLit && !reduced && this._state.flow > 0);
    if (shouldContinue) {
      this._raf = requestAnimationFrame(this._onTick);
    }
  }

  _renderFrame() {
    const gl = this._gl;
    if (!gl || !this._prog) return;

    const w = this._canvas.width;
    const h = this._canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this._prog);
    gl.bindVertexArray(this._vao);

    const u = this._u;
    const mixT = this._easeOut(this._palMix);
    const lerp3 = (a, b) => [
      a[0] + (b[0] - a[0]) * mixT,
      a[1] + (b[1] - a[1]) * mixT,
      a[2] + (b[2] - a[2]) * mixT,
    ];

    const stain = lerp3(this._palPrev.stain, this._palCurr.stain);
    const hueA = lerp3(this._palPrev.hueA, this._palCurr.hueA);
    const hueB = lerp3(this._palPrev.hueB, this._palCurr.hueB);
    const bright = lerp3(this._palPrev.bright, this._palCurr.bright);

    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uDpr, this._dpr || 1);
    gl.uniform1f(u.uLoop, this._loop);
    gl.uniform1f(u.uDark, this._darkCur);
    gl.uniform1f(u.uIntensity, this._state.intensity / 100);
    gl.uniform1f(u.uHueW, this._state.hueWidth);
    gl.uniform1f(u.uReach, this._state.dotReach);
    gl.uniform1f(u.uGuard, this._state.textGuard / 100);

    gl.uniform3fv(u.uStain, stain);
    gl.uniform3fv(u.uHueA, hueA);
    gl.uniform3fv(u.uHueB, hueB);
    gl.uniform3fv(u.uBright, bright);
    gl.uniform1i(u.uModePrev, this._palPrev.dotMode);
    gl.uniform1i(u.uModeCurr, this._palCurr.dotMode);
    gl.uniform1f(u.uModeMix, mixT);

    const cCount = Math.min(this._cardRects.length, 4);
    gl.uniform1i(u.uCardCount, cCount);
    const flatCards = new Float32Array(16);
    const flatPtrs = new Float32Array(8);
    const flatRadii = new Float32Array(4);
    const flatHover = new Float32Array(4);
    for (let i = 0; i < cCount; i++) {
      const r = this._cardRects[i];
      flatCards[i * 4] = r[0];
      flatCards[i * 4 + 1] = r[1];
      flatCards[i * 4 + 2] = r[2];
      flatCards[i * 4 + 3] = r[3];
      flatRadii[i] = this._cardRadii[i] || 26;
      flatHover[i] = this._cardHover[i] || 0;
      flatPtrs[i * 2] = this._cardPtr[i][0];
      flatPtrs[i * 2 + 1] = this._cardPtr[i][1];
    }
    gl.uniform4fv(u.uCards, flatCards);
    gl.uniform1fv(u.uCardRadius, flatRadii);
    gl.uniform1fv(u.uCardHover, flatHover);
    gl.uniform2fv(u.uCardPtr, flatPtrs);

    const kCount = Math.min(this._keepRects.length, 8);
    gl.uniform1i(u.uKeepCount, kCount);
    const flatKeeps = new Float32Array(32);
    for (let i = 0; i < kCount; i++) {
      const k = this._keepRects[i];
      flatKeeps[i * 4] = k[0];
      flatKeeps[i * 4 + 1] = k[1];
      flatKeeps[i * 4 + 2] = k[2];
      flatKeeps[i * 4 + 3] = k[3];
    }
    gl.uniform4fv(u.uKeeps, flatKeeps);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
}

if (!customElements.get("dp-layered-wave-light")) {
  customElements.define("dp-layered-wave-light", DpLayeredWaveLight);
}
