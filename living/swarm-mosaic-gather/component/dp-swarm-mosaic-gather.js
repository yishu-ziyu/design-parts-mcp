/**
 * <dp-swarm-mosaic-gather> — 纯 Canvas 120 枚几何徽章星云汇聚组件
 *
 * 交互形态参考 X 收藏中 Magpie 贡献者头像聚合成图形的历程回放，
 * 全部 Canvas 引擎、120 枚原创几何徽章、飞鸟/菱星/脉冲环剪影采样与控制栏均独立原创编写，零外部资源与依赖。
 */

const NODE_COUNT = 120;

const SHAPES = {
  bird: { id: "bird", label: "飞鸟", desc: "展翅掠空的折纸飞鸟剪影" },
  star: { id: "star", label: "菱星", desc: "四向锋芒的对称菱星剪影" },
  ring: { id: "ring", label: "脉冲环", desc: "内外双层共振的同心脉冲环" },
};
const SHAPE_KEYS = Object.keys(SHAPES);

const GLYPH_NAMES = [
  "新月",
  "棱钻",
  "同心",
  "斜囊",
  "四分扇",
  "折翼",
  "双柱",
  "三星",
];

// 10 套柔和多彩编辑色板（浅色 / 深色自适应）
const BADGE_PALETTE_LIGHT = [
  { bg: "#e86f68", rim: "#c9534c", fg: "rgba(255,255,255,0.92)" },
  { bg: "#ea954b", rim: "#cb7832", fg: "rgba(255,255,255,0.94)" },
  { bg: "#dfba4b", rim: "#be9930", fg: "rgba(255,255,255,0.95)" },
  { bg: "#55ae83", rim: "#3c9168", fg: "rgba(255,255,255,0.92)" },
  { bg: "#3ea3a0", rim: "#2a8482", fg: "rgba(255,255,255,0.92)" },
  { bg: "#4e8be2", rim: "#356fc4", fg: "rgba(255,255,255,0.93)" },
  { bg: "#7077e3", rim: "#555cc7", fg: "rgba(255,255,255,0.93)" },
  { bg: "#9970db", rim: "#7c54bf", fg: "rgba(255,255,255,0.93)" },
  { bg: "#d46ba3", rim: "#b55086", fg: "rgba(255,255,255,0.93)" },
  { bg: "#77889c", rim: "#5b6c80", fg: "rgba(255,255,255,0.92)" },
];

const BADGE_PALETTE_DARK = [
  { bg: "#ef7e78", rim: "#ffaaa5", fg: "rgba(24,22,26,0.88)" },
  { bg: "#f2a55e", rim: "#ffc791", fg: "rgba(24,22,26,0.88)" },
  { bg: "#ecc961", rim: "#ffe18c", fg: "rgba(24,22,26,0.88)" },
  { bg: "#64c295", rim: "#96dfc0", fg: "rgba(20,26,24,0.88)" },
  { bg: "#4dbab7", rim: "#86dcd9", fg: "rgba(18,26,26,0.88)" },
  { bg: "#67a2f0", rim: "#9ec4fa", fg: "rgba(18,22,30,0.88)" },
  { bg: "#8990f2", rim: "#b7bbfa", fg: "rgba(20,20,32,0.88)" },
  { bg: "#b08be8", rim: "#d1b8f5", fg: "rgba(24,20,32,0.88)" },
  { bg: "#e382b6", rim: "#f5b0d4", fg: "rgba(28,18,24,0.88)" },
  { bg: "#8ea0b5", rim: "#b8c7d9", fg: "rgba(20,24,28,0.88)" },
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function thinToExact(pts, count) {
  if (pts.length <= count) return pts;
  const arr = pts.slice();
  while (arr.length > count) {
    let bestIdx = 0;
    let bestScore = Infinity;
    for (let i = 0; i < arr.length; i++) {
      let d1 = Infinity;
      let d2 = Infinity;
      for (let j = 0; j < arr.length; j++) {
        if (i === j) continue;
        const dx = arr[i][0] - arr[j][0];
        const dy = arr[i][1] - arr[j][1];
        const d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
      const score = d1 + d2;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    arr.splice(bestIdx, 1);
  }
  return arr;
}

function normalizePoints(pts, maxSpan = 0.85) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const span = Math.max(maxX - minX, maxY - minY) / 2 || 1;
  const scale = maxSpan / span;
  return pts.map(([x, y]) => [(x - cx) * scale, (y - cy) * scale]);
}

function computeMinDist(pts) {
  let minD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (d > 1e-4 && d < minD) minD = d;
    }
  }
  return Number.isFinite(minD) ? minD : 0.12;
}

function sampleHexSilhouette(testFn, count) {
  let lo = 0.04;
  let hi = 0.36;
  let best = [];
  for (let iter = 0; iter < 24; iter++) {
    const step = (lo + hi) / 2;
    const pts = [];
    const dy = step * 0.8660254;
    const rows = Math.ceil(1.0 / dy);
    const cols = Math.ceil(1.0 / step);
    for (let r = -rows; r <= rows; r++) {
      const y = r * dy;
      const ox = (Math.abs(r) % 2) * (step * 0.5);
      for (let c = -cols; c <= cols; c++) {
        const x = c * step + ox;
        if (testFn(x, y)) pts.push([x, y]);
      }
    }
    if (pts.length >= count) {
      best = pts;
      lo = step;
    } else {
      hi = step;
    }
  }
  const norm = normalizePoints(thinToExact(best, count), 0.86);
  // 从核心向外排序，使时序汇聚时核心先落位、边梢顺势扫入
  norm.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  return { points: norm, spacing: computeMinDist(norm) };
}

function sampleSymmetricGrid(testFn, count) {
  let lo = 0.04;
  let hi = 0.36;
  let best = [];
  for (let iter = 0; iter < 24; iter++) {
    const step = (lo + hi) / 2;
    const pts = [];
    const n = Math.ceil(1.0 / step);
    for (let r = -n; r <= n; r++) {
      const y = r * step;
      for (let c = -n; c <= n; c++) {
        const x = c * step;
        if (testFn(x, y)) pts.push([x, y]);
      }
    }
    if (pts.length >= count) {
      best = pts;
      lo = step;
    } else {
      hi = step;
    }
  }
  const norm = normalizePoints(thinToExact(best, count), 0.86);
  norm.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  return { points: norm, spacing: computeMinDist(norm) };
}

function buildSilhouetteCache() {
  const birdPoly = [
    [0.86, -0.20],
    [0.64, -0.30],
    [0.48, -0.38],
    [0.30, -0.26],
    [0.14, -0.46],
    [-0.06, -0.88],
    [-0.24, -0.72],
    [-0.20, -0.28],
    [-0.46, -0.68],
    [-0.64, -0.40],
    [-0.40, -0.02],
    [-0.90, 0.36],
    [-0.56, 0.34],
    [-0.76, 0.68],
    [-0.24, 0.38],
    [0.10, 0.32],
    [0.38, 0.14],
    [0.56, -0.02],
    [0.66, -0.10],
  ];

  const bird = sampleHexSilhouette((x, y) => pointInPoly(x, y, birdPoly), NODE_COUNT);
  const star = sampleSymmetricGrid(
    (x, y) => Math.pow(Math.abs(x) / 0.88, 0.66) + Math.pow(Math.abs(y) / 0.88, 0.66) <= 1.0,
    NODE_COUNT
  );

  // 脉冲环：6 层同心极坐标环（内核心 22 + 外脉冲环 98 = 120）
  const ringPts = [];
  const ringLayers = [
    { r: 0.0, n: 1, phase: 0 },
    { r: 0.14, n: 7, phase: 0 },
    { r: 0.27, n: 14, phase: Math.PI / 14 },
    { r: 0.56, n: 26, phase: 0 },
    { r: 0.71, n: 34, phase: Math.PI / 34 },
    { r: 0.86, n: 38, phase: 0 },
  ];
  for (const layer of ringLayers) {
    for (let i = 0; i < layer.n; i++) {
      const a = (i / layer.n) * Math.PI * 2 - Math.PI / 2 + layer.phase;
      ringPts.push([Math.cos(a) * layer.r, Math.sin(a) * layer.r]);
    }
  }
  const ring = { points: ringPts, spacing: computeMinDist(ringPts) };

  return { bird, star, ring };
}

const SILHOUETTES = buildSilhouetteCache();

function formatIngestTime(index, rng) {
  // 从 2026-06-01 09:00 起按 120 个递增入库时间点排布至 2026-11-27
  const baseMs = Date.UTC(2026, 5, 1, 9, 0, 0);
  const dayStep = (index / (NODE_COUNT - 1)) * 179;
  const jitterMin = Math.floor(rng() * 540);
  const d = new Date(baseMs + Math.round(dayStep * 86400000) + jitterMin * 60000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

function buildNodes() {
  const rng = createRng(20260827);
  const nodes = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NODE_COUNT; i++) {
    // 黄金角星云散落（铺满宽画布并带自然微扰，避免过度堆叠）
    const r = Math.sqrt((i + 0.6) / NODE_COUNT);
    const theta = i * golden + (rng() - 0.5) * 0.42;
    const jitterR = 0.84 + rng() * 0.22;
    const nx = clamp(Math.cos(theta) * r * 1.18 * jitterR, -1.06, 1.06);
    const ny = clamp(Math.sin(theta) * r * 0.90 * jitterR, -0.88, 0.88);
    const idNum = String(i + 1).padStart(3, "0");
    const colorIndex = (i * 3 + Math.floor(rng() * 2)) % BADGE_PALETTE_LIGHT.length;
    const glyphIndex = (i + Math.floor(rng() * 3)) % GLYPH_NAMES.length;
    const startT = (i / (NODE_COUNT - 1)) * 0.48;
    nodes.push({
      index: i,
      id: `#${idNum}`,
      ingestedAt: formatIngestTime(i, rng),
      colorIndex,
      glyphIndex,
      glyphName: GLYPH_NAMES[glyphIndex],
      startT,
      nebulaX: nx,
      nebulaY: ny,
      rot0: (rng() - 0.5) * 0.55,
      sizeMul: 0.9 + rng() * 0.2,
      arcSign: i % 2 === 0 ? 1 : -1,
      arcAmp: 0.08 + rng() * 0.12,
      // 动态渲染态
      cx: 0,
      cy: 0,
      ox: 0,
      oy: 0,
      scaleCur: 1,
      morphFromX: 0,
      morphFromY: 0,
    });
  }
  return nodes;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawGlyph(ctx, glyphIndex, r, fg) {
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const s = r * 0.46;

  switch (glyphIndex) {
    case 0: {
      // 新月
      ctx.beginPath();
      ctx.arc(-s * 0.12, 0, s * 0.92, -Math.PI * 0.62, Math.PI * 0.62, false);
      ctx.arc(s * 0.34, 0, s * 0.72, Math.PI * 0.52, -Math.PI * 0.52, true);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 1: {
      // 棱钻
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.85, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 2: {
      // 同心
      ctx.lineWidth = Math.max(1.1, r * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 3: {
      // 双斜囊
      ctx.lineWidth = Math.max(1.3, r * 0.19);
      ctx.beginPath();
      ctx.moveTo(-s * 0.68, s * 0.12);
      ctx.lineTo(s * 0.16, -s * 0.72);
      ctx.moveTo(-s * 0.16, s * 0.72);
      ctx.lineTo(s * 0.68, -s * 0.12);
      ctx.stroke();
      break;
    }
    case 4: {
      // 四分扇
      ctx.beginPath();
      ctx.moveTo(-s * 0.52, s * 0.52);
      ctx.arc(-s * 0.52, s * 0.52, s * 1.25, -Math.PI * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 5: {
      // 折翼
      ctx.lineWidth = Math.max(1.3, r * 0.18);
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.35);
      ctx.lineTo(0, -s * 0.52);
      ctx.lineTo(s * 0.85, s * 0.35);
      ctx.stroke();
      break;
    }
    case 6: {
      // 双柱
      const bw = Math.max(1.4, s * 0.44);
      drawRoundedRectPath(ctx, -s * 0.72, -s * 0.82, bw, s * 1.64, bw * 0.5);
      ctx.fill();
      drawRoundedRectPath(ctx, s * 0.72 - bw, -s * 0.38, bw, s * 1.2, bw * 0.5);
      ctx.fill();
      break;
    }
    default: {
      // 三星
      const dr = Math.max(1.1, s * 0.32);
      const pts = [
        [0, -s * 0.64],
        [-s * 0.62, s * 0.46],
        [s * 0.62, s * 0.46],
      ];
      for (const [px, py] of pts) {
        ctx.beginPath();
        ctx.arc(px, py, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 680px;
  min-width: 0;
  --smg-surface: var(--dp-surface, #ffffff);
  --smg-subtle: var(--dp-surface-subtle, #f4f3ef);
  --smg-ink: var(--dp-ink, #17181a);
  --smg-muted: var(--dp-muted, #6f7074);
  --smg-accent: var(--dp-accent, #2558e8);
  --smg-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --smg-radius: var(--dp-radius, 18px);
  --smg-font: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --smg-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --smg-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--smg-font);
  color: var(--smg-ink);
}
:host([theme="dark"]) {
  --smg-surface: var(--dp-surface, #1b1c20);
  --smg-subtle: var(--dp-surface-subtle, #25272d);
  --smg-ink: var(--dp-ink, #f2f2f0);
  --smg-muted: var(--dp-muted, #94969e);
  --smg-accent: var(--dp-accent, #6c99ff);
  --smg-line: var(--dp-line, rgba(255, 255, 255, 0.12));
}
*, *::before, *::after { box-sizing: border-box; }

.shell {
  width: 100%;
  min-width: 0;
  background: var(--smg-surface);
  border: 1px solid var(--smg-line);
  border-radius: var(--smg-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--smg-ink);
}

.count-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--smg-subtle);
  border: 1px solid var(--smg-line);
  color: var(--smg-muted);
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.shape-tabs {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  background: var(--smg-subtle);
  border: 1px solid var(--smg-line);
  border-radius: 10px;
  max-width: 100%;
}

.shape-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--smg-muted);
  font: 500 12px/1 var(--smg-font);
  padding: 6px 11px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--smg-ease), color 140ms var(--smg-ease), transform 110ms var(--smg-ease);
}
.shape-btn[aria-selected="true"] {
  background: var(--smg-surface);
  color: var(--smg-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.shape-btn:active { transform: scale(0.96); }
.shape-btn:focus-visible { outline: 2px solid var(--smg-accent); outline-offset: 1px; }

.canvas-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  min-height: 240px;
  border-radius: calc(var(--smg-radius) - 4px);
  border: 1px solid var(--smg-line);
  background: var(--smg-subtle);
  overflow: hidden;
}

.stage-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: manipulation;
  cursor: crosshair;
}
.stage-canvas:focus-visible {
  outline: 2px solid var(--smg-accent);
  outline-offset: -3px;
}

.controls {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 10px 12px;
  min-width: 0;
}

.btn-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
}

.act-btn {
  appearance: none;
  border: 1px solid var(--smg-line);
  background: var(--smg-subtle);
  color: var(--smg-ink);
  font: 500 12px/1 var(--smg-font);
  padding: 8px 12px;
  border-radius: 9px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--smg-ease), border-color 140ms var(--smg-ease), color 140ms var(--smg-ease), transform 110ms var(--smg-ease);
}
.act-btn.primary {
  background: var(--smg-accent);
  border-color: var(--smg-accent);
  color: #ffffff;
}
.act-btn:active { transform: scale(0.96); }
.act-btn:focus-visible { outline: 2px solid var(--smg-accent); outline-offset: 2px; }

.scrubber {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.scrub-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--smg-muted);
  white-space: nowrap;
}

.track-box {
  position: relative;
  height: 28px;
  display: flex;
  align-items: center;
  min-width: 0;
}

.track-bg {
  position: relative;
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: var(--smg-subtle);
  border: 1px solid var(--smg-line);
  overflow: hidden;
  pointer-events: none;
}

.track-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--pct, 100%);
  background: var(--smg-accent);
  border-radius: 999px;
}

.track-mid {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--smg-line);
  pointer-events: none;
}

.range-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
}

.thumb {
  position: absolute;
  left: calc(var(--pct, 100%) - 7px);
  top: 50%;
  width: 14px;
  height: 14px;
  transform: translateY(-50%);
  border-radius: 999px;
  background: var(--smg-surface);
  border: 2px solid var(--smg-accent);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  pointer-events: none;
  transition: transform 120ms var(--smg-ease);
}
.range-input:focus-visible + .thumb {
  outline: 2px solid var(--smg-accent);
  outline-offset: 2px;
}

.pct-readout {
  min-width: 40px;
  text-align: right;
  font-family: var(--smg-mono);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--smg-ink);
}

.telemetry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: calc(var(--smg-radius) - 6px);
  background: var(--smg-subtle);
  border: 1px solid var(--smg-line);
  font-size: 12px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}

.tele-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.tele-swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  background: var(--smg-accent);
  flex: none;
  transition: background-color 140ms var(--smg-ease), transform 140ms var(--smg-ease);
}

.tele-id {
  font-family: var(--smg-mono);
  font-weight: 600;
  color: var(--smg-ink);
}

.tele-time {
  color: var(--smg-muted);
}

.tele-status {
  color: var(--smg-muted);
  font-size: 11px;
  white-space: nowrap;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 520px) {
  .shell { padding: 12px; gap: 10px; }
  .canvas-frame { aspect-ratio: 4 / 3; min-height: 220px; }
  .controls { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .btn-group { width: 100%; }
  .act-btn { flex: 1 1 0; text-align: center; padding: 8px 8px; }
}

@media (hover: hover) and (pointer: fine) {
  .shape-btn:not([aria-selected="true"]):hover { color: var(--smg-ink); }
  .act-btn:not(.primary):hover { border-color: var(--smg-accent); }
  .act-btn.primary:hover { filter: brightness(1.06); }
}

:host([reduced-motion]) .shape-btn,
:host([reduced-motion]) .act-btn,
:host([reduced-motion]) .thumb,
:host([reduced-motion]) .tele-swatch {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .shape-btn, .act-btn, .thumb, .tele-swatch {
    transition: none;
  }
}
`;

export class DpSwarmMosaicGather extends HTMLElement {
  static observedAttributes = ["shape", "progress", "theme", "reduced-motion"];

  constructor() {
    super();
    this._shape = "bird";
    this._progress = 1;
    this._targetProgress = 1;
    this._animStartProgress = 1;
    this._animStartTime = 0;
    this._animDuration = 0;
    this._animatingProgress = false;

    this._morphActive = false;
    this._morphStartTime = 0;
    this._morphDuration = 620;

    this._nodes = buildNodes();
    this._pointer = { active: false, x: 0, y: 0 };
    this._hoveredIndex = -1;
    this._pinnedIndex = -1;
    this._hasActiveSprings = false;

    this._canvasW = 0;
    this._canvasH = 0;
    this._dpr = 1;
    this._ctx = null;
    this._raf = 0;
    this._ro = null;
    this._ac = null;
    this._mql = null;
    this._connected = false;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLES}</style>
      <section class="shell" part="surface" aria-label="星云徽章汇聚画布">
        <header class="topbar">
          <div class="title-group">
            <h2 class="title">星云徽章汇聚</h2>
            <span class="count-pill">120 枚节点</span>
          </div>
          <div class="shape-tabs" role="tablist" aria-label="目标剪影">
            ${SHAPE_KEYS.map((k, idx) => {
              const s = SHAPES[k];
              return `<button type="button" class="shape-btn" role="tab" data-shape="${s.id}" aria-selected="${idx === 0 ? "true" : "false"}">${s.label}</button>`;
            }).join("")}
          </div>
        </header>

        <div class="canvas-frame" data-dp-clip-ok="1">
          <canvas class="stage-canvas" tabindex="0" role="img" aria-label="120 枚柔和多彩几何徽章汇聚画布，按左右方向键可逐枚检视节点"></canvas>
        </div>

        <div class="controls">
          <div class="btn-group">
            <button type="button" class="act-btn" data-act="toggle">散开星云</button>
            <button type="button" class="act-btn" data-act="replay">重播汇聚</button>
          </div>
          <div class="scrubber">
            <span class="scrub-label">历程</span>
            <div class="track-box">
              <div class="track-bg" data-dp-clip-ok="1">
                <div class="track-fill"></div>
                <div class="track-mid" aria-hidden="true"></div>
              </div>
              <input class="range-input" type="range" min="0" max="1000" value="1000" aria-label="汇聚时间进度">
              <div class="thumb" aria-hidden="true"></div>
            </div>
            <span class="pct-readout">100%</span>
          </div>
        </div>

        <footer class="telemetry" part="footer">
          <div class="tele-main">
            <span class="tele-swatch" aria-hidden="true"></span>
            <span class="tele-id">120 枚徽章</span>
            <span class="tele-time">悬停或点击徽章查看编号与入库时间</span>
          </div>
          <span class="tele-status">飞鸟 · 已聚拢</span>
        </footer>

        <div class="sr" aria-live="polite"></div>
      </section>
    `;

    this._frameEl = root.querySelector(".canvas-frame");
    this._canvas = root.querySelector(".stage-canvas");
    this._shapeBtns = [...root.querySelectorAll(".shape-btn")];
    this._toggleBtn = root.querySelector('[data-act="toggle"]');
    this._replayBtn = root.querySelector('[data-act="replay"]');
    this._rangeInput = root.querySelector(".range-input");
    this._trackBox = root.querySelector(".track-box");
    this._pctReadout = root.querySelector(".pct-readout");
    this._teleSwatch = root.querySelector(".tele-swatch");
    this._teleId = root.querySelector(".tele-id");
    this._teleTime = root.querySelector(".tele-time");
    this._teleStatus = root.querySelector(".tele-status");
    this._sr = root.querySelector(".sr");
  }

  get shape() {
    return this._shape;
  }

  set shape(v) {
    this.setShape(v);
  }

  get progress() {
    return this._progress;
  }

  set progress(v) {
    this.setProgress(v);
  }

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (this._mql ? this._mql.matches : false)
    );
  }

  _isDark() {
    return this.getAttribute("theme") === "dark";
  }

  connectedCallback() {
    this._connected = true;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._mql =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    if (this._mql) {
      this._mql.addEventListener(
        "change",
        () => {
          if (this._isReducedMotion()) this._snapSettled();
          this._requestDraw();
        },
        { signal }
      );
    }

    // 1. 绑定剪影切换与键盘方向键
    const tabsEl = this.shadowRoot.querySelector(".shape-tabs");
    tabsEl.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest(".shape-btn");
        if (!btn) return;
        const nextShape = btn.dataset.shape;
        if (!Object.hasOwn(SHAPES, nextShape)) return;
        const wasScattered = this._progress < 0.08 && !this._animatingProgress;
        this.setShape(nextShape, { userAction: true });
        if (wasScattered) this.gather();
      },
      { signal }
    );

    tabsEl.addEventListener(
      "keydown",
      (e) => {
        const idx = SHAPE_KEYS.indexOf(this._shape);
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % SHAPE_KEYS.length;
        else if (e.key === "ArrowLeft")
          nextIdx = (idx - 1 + SHAPE_KEYS.length) % SHAPE_KEYS.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = SHAPE_KEYS.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          const key = SHAPE_KEYS[nextIdx];
          this.setShape(key, { userAction: true });
          const btn = this._shapeBtns[nextIdx];
          if (btn) btn.focus();
        }
      },
      { signal }
    );

    // 2. 一键散开/聚拢 与 重播
    this._toggleBtn.addEventListener(
      "click",
      () => this.toggleGather(),
      { signal }
    );
    this._replayBtn.addEventListener(
      "click",
      () => this.replay(),
      { signal }
    );

    // 3. 时间轴拖轨
    this._rangeInput.addEventListener(
      "input",
      () => {
        const p = Number(this._rangeInput.value) / 1000;
        this.setProgress(p, { emit: true });
      },
      { signal }
    );

    // 4. 画布指针磁力避让与点击钉选
    this._canvas.addEventListener(
      "pointermove",
      (e) => {
        const rect = this._canvas.getBoundingClientRect();
        this._pointer.active = true;
        this._pointer.x = e.clientX - rect.left;
        this._pointer.y = e.clientY - rect.top;
        this._requestDraw();
      },
      { signal }
    );

    this._canvas.addEventListener(
      "pointerleave",
      () => {
        this._pointer.active = false;
        if (this._hoveredIndex !== -1) {
          this._hoveredIndex = -1;
          this._syncTelemetry();
        }
        this._requestDraw();
      },
      { signal }
    );

    this._canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        const rect = this._canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        this._pointer.active = true;
        this._pointer.x = px;
        this._pointer.y = py;
        const hit = this._findClosestNode(px, py);
        if (hit >= 0) {
          this._pinnedIndex = this._pinnedIndex === hit ? -1 : hit;
          this._emitInspect(this._pinnedIndex >= 0 ? hit : this._hoveredIndex);
        } else {
          this._pinnedIndex = -1;
        }
        this._syncTelemetry();
        this._requestDraw();
      },
      { signal }
    );

    // 5. 画布键盘逐枚步进检视
    this._canvas.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ArrowRight" || e.key === "]") {
          e.preventDefault();
          this._pinnedIndex = (this._pinnedIndex + 1 + NODE_COUNT) % NODE_COUNT;
          this._emitInspect(this._pinnedIndex);
          this._announceNode(this._pinnedIndex);
          this._syncTelemetry();
          this._requestDraw();
        } else if (e.key === "ArrowLeft" || e.key === "[") {
          e.preventDefault();
          this._pinnedIndex =
            this._pinnedIndex <= 0 ? NODE_COUNT - 1 : this._pinnedIndex - 1;
          this._emitInspect(this._pinnedIndex);
          this._announceNode(this._pinnedIndex);
          this._syncTelemetry();
          this._requestDraw();
        } else if (e.key === "Escape") {
          if (this._pinnedIndex !== -1) {
            this._pinnedIndex = -1;
            this._syncTelemetry();
            this._requestDraw();
          }
        } else if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          this.toggleGather();
        }
      },
      { signal }
    );

    // 6. 重建渲染上下文并监听画布尺寸（保证断链重挂零白屏）
    this._ctx = this._canvas.getContext("2d");
    this._resizeCanvas();
    if (typeof ResizeObserver !== "undefined") {
      if (this._ro) this._ro.disconnect();
      this._ro = new ResizeObserver(() => {
        this._resizeCanvas();
        this._requestDraw();
      });
      this._ro.observe(this._frameEl);
    }

    if (this._isReducedMotion()) {
      this._snapSettled();
    }
    this._syncUI();
    this._drawFrame(performance.now());
  }

  disconnectedCallback() {
    this._connected = false;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._pointer.active = false;
    this._animatingProgress = false;
    this._morphActive = false;
    this._hasActiveSprings = false;
    this._ctx = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "shape" && newVal && Object.hasOwn(SHAPES, newVal)) {
      this.setShape(newVal);
    } else if (name === "progress" && newVal !== null) {
      const n = Number(newVal);
      if (Number.isFinite(n)) this.setProgress(n);
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion()) {
        this._snapSettled();
      }
      this._syncUI();
      this._requestDraw();
    } else if (name === "theme") {
      this._syncTelemetry();
      this._requestDraw();
    }
  }

  setShape(nextShape, { userAction = false } = {}) {
    if (!Object.hasOwn(SHAPES, nextShape)) return;
    if (this._shape === nextShape) return;

    // 捕捉切换前每个节点的当前屏幕坐标作为跨剪影重组起点
    if (this._connected && !this._isReducedMotion() && this._canvasW > 0) {
      const now = performance.now();
      this._computeBasePositions(now, false);
      for (const node of this._nodes) {
        node.morphFromX = node.cx;
        node.morphFromY = node.cy;
      }
      this._morphActive = true;
      this._morphStartTime = now;
    } else {
      this._morphActive = false;
    }

    this._shape = nextShape;
    this._syncUI();
    this._requestDraw();

    if (userAction) {
      const info = SHAPES[nextShape];
      this._announce(`已切换剪影为${info.label}`);
      this.dispatchEvent(
        new CustomEvent("dp-shape-change", {
          bubbles: true,
          composed: true,
          detail: { shape: nextShape, label: info.label },
        })
      );
    }
  }

  setProgress(val, { emit = false } = {}) {
    const p = clamp(Number(val) || 0, 0, 1);
    this._animatingProgress = false;
    this._progress = p;
    this._targetProgress = p;
    this._syncUI();
    this._requestDraw();
    if (emit) this._emitProgress();
  }

  gather() {
    if (this._isReducedMotion()) {
      this._progress = 1;
      this._targetProgress = 1;
      this._animatingProgress = false;
      this._morphActive = false;
      this._resetOffsets();
      this._syncUI();
      this._announce(`已直达${SHAPES[this._shape].label}落定态`);
      this._emitProgress();
      this._requestDraw();
      return;
    }
    this._startProgressAnim(1, 2200);
    this._announce(`开始汇聚为${SHAPES[this._shape].label}`);
  }

  scatter() {
    if (this._isReducedMotion()) {
      this._progress = 0;
      this._targetProgress = 0;
      this._animatingProgress = false;
      this._morphActive = false;
      this._resetOffsets();
      this._syncUI();
      this._announce("已切换至散落星云态");
      this._emitProgress();
      this._requestDraw();
      return;
    }
    this._startProgressAnim(0, 1250);
    this._announce("节点已散开为星云");
  }

  toggleGather() {
    const effective = this._animatingProgress
      ? this._targetProgress
      : this._progress;
    if (effective >= 0.5) this.scatter();
    else this.gather();
  }

  replay() {
    if (this._isReducedMotion()) {
      this.gather();
      return;
    }
    this._pinnedIndex = -1;
    this._progress = 0;
    this._morphActive = false;
    this._resetOffsets();
    this._startProgressAnim(1, 2500);
    this._announce(`正在重播${SHAPES[this._shape].label}汇聚历程`);
  }

  _startProgressAnim(target, baseDuration) {
    const dist = Math.abs(target - this._progress);
    if (dist < 0.002) {
      this._progress = target;
      this._targetProgress = target;
      this._animatingProgress = false;
      this._syncUI();
      this._emitProgress();
      this._requestDraw();
      return;
    }
    this._animStartProgress = this._progress;
    this._targetProgress = target;
    this._animStartTime = performance.now();
    this._animDuration = Math.max(320, baseDuration * Math.sqrt(dist));
    this._animatingProgress = true;
    this._syncUI();
    this._requestDraw();
  }

  _snapSettled() {
    this._animatingProgress = false;
    this._morphActive = false;
    this._progress = this._targetProgress;
    this._resetOffsets();
  }

  _resetOffsets() {
    for (const node of this._nodes) {
      node.ox = 0;
      node.oy = 0;
      node.scaleCur = 1;
    }
    this._hasActiveSprings = false;
  }

  _announce(msg) {
    if (this._sr) this._sr.textContent = msg;
  }

  _announceNode(index) {
    const n = this._nodes[index];
    if (!n) return;
    this._announce(`节点 ${n.id}，入库时间 ${n.ingestedAt}，图腾 ${n.glyphName}`);
  }

  _emitProgress() {
    const state =
      this._progress >= 0.99
        ? "gathered"
        : this._progress <= 0.01
          ? "scattered"
          : "gathering";
    this.dispatchEvent(
      new CustomEvent("dp-progress-change", {
        bubbles: true,
        composed: true,
        detail: { progress: Number(this._progress.toFixed(3)), state },
      })
    );
  }

  _emitInspect(index) {
    const n = index >= 0 ? this._nodes[index] : null;
    this.dispatchEvent(
      new CustomEvent("dp-node-inspect", {
        bubbles: true,
        composed: true,
        detail: n
          ? {
              id: n.id,
              index: n.index,
              ingestedAt: n.ingestedAt,
              glyph: n.glyphName,
              pinned: this._pinnedIndex === index,
            }
          : { id: null, index: -1, ingestedAt: null, glyph: null, pinned: false },
      })
    );
  }

  _resizeCanvas() {
    if (!this._frameEl || !this._canvas) return;
    const rect = this._frameEl.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this._canvasW && h === this._canvasH && dpr === this._dpr) return;
    this._canvasW = w;
    this._canvasH = h;
    this._dpr = dpr;
    this._canvas.width = Math.round(w * dpr);
    this._canvas.height = Math.round(h * dpr);
  }

  _syncUI() {
    for (const btn of this._shapeBtns) {
      btn.setAttribute(
        "aria-selected",
        btn.dataset.shape === this._shape ? "true" : "false"
      );
    }

    const pct = Math.round(this._progress * 100);
    const rangeVal = Math.round(this._progress * 1000);
    if (this._rangeInput && Number(this._rangeInput.value) !== rangeVal) {
      this._rangeInput.value = String(rangeVal);
    }
    if (this._trackBox) {
      this._trackBox.style.setProperty("--pct", `${(this._progress * 100).toFixed(2)}%`);
    }
    if (this._pctReadout) {
      this._pctReadout.textContent = `${pct}%`;
    }

    const effective = this._animatingProgress
      ? this._targetProgress
      : this._progress;
    if (this._toggleBtn) {
      const willScatter = effective >= 0.5;
      this._toggleBtn.textContent = willScatter ? "散开星云" : "一键聚拢";
      this._toggleBtn.classList.toggle("primary", !willScatter);
    }

    this._syncTelemetry();
  }

  _syncTelemetry() {
    const activeIdx =
      this._hoveredIndex >= 0 ? this._hoveredIndex : this._pinnedIndex;
    const palette = this._isDark() ? BADGE_PALETTE_DARK : BADGE_PALETTE_LIGHT;
    const shapeInfo = SHAPES[this._shape];
    const pct = Math.round(this._progress * 100);

    if (activeIdx >= 0) {
      const node = this._nodes[activeIdx];
      const pal = palette[node.colorIndex];
      const pinTag = this._pinnedIndex === activeIdx ? " · 已钉选" : "";
      this._teleSwatch.style.backgroundColor = pal.bg;
      this._teleId.textContent = `节点 ${node.id}`;
      this._teleTime.textContent = `入库 ${node.ingestedAt} · 图腾「${node.glyphName}」${pinTag}`;
    } else {
      this._teleSwatch.style.backgroundColor = "";
      this._teleId.textContent = "120 枚徽章";
      this._teleTime.textContent = "悬停或点击徽章查看编号与入库时间";
    }

    const stateLabel =
      pct >= 99 ? "已聚拢" : pct <= 1 ? "散落星云" : `汇聚 ${pct}%`;
    this._teleStatus.textContent = `${shapeInfo.label} · ${stateLabel}`;
  }

  _getLayoutMetrics() {
    const w = this._canvasW || 600;
    const h = this._canvasH || 375;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const shapeData = SILHOUETTES[this._shape];
    const scale = Math.min(w * 0.44, h * 0.44);
    const tileRadius = clamp(shapeData.spacing * scale * 0.42, 5.2, 13.5);
    return { w, h, cx, cy, scale, tileRadius, shapeData };
  }

  _computeBasePositions(now, applyMorph = true) {
    const { w, h, cx, cy, scale, shapeData } = this._getLayoutMetrics();
    const pts = shapeData.points;
    const P = this._progress;
    const reduced = this._isReducedMotion();

    let morphT = 1;
    if (applyMorph && this._morphActive) {
      const raw = clamp((now - this._morphStartTime) / this._morphDuration, 0, 1);
      morphT = easeOutQuint(raw);
      if (raw >= 1) this._morphActive = false;
    }

    const spreadX = w * 0.43;
    const spreadY = h * 0.42;

    for (let i = 0; i < NODE_COUNT; i++) {
      const node = this._nodes[i];
      const [txNorm, tyNorm] = pts[i];
      const sx = cx + node.nebulaX * spreadX;
      const sy = cy + node.nebulaY * spreadY;
      const tx = cx + txNorm * scale;
      const ty = cy + tyNorm * scale;

      let bx;
      let by;
      let localE;
      if (reduced) {
        localE = P;
        bx = lerp(sx, tx, localE);
        by = lerp(sy, ty, localE);
      } else {
        const localRaw = clamp((P - node.startT) / 0.52, 0, 1);
        localE = easeOutCubic(localRaw);
        const dx = tx - sx;
        const dy = ty - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const perpX = (-dy / dist) * node.arcSign;
        const perpY = (dx / dist) * node.arcSign;
        const arc = Math.sin(Math.PI * localE) * dist * node.arcAmp;
        bx = lerp(sx, tx, localE) + perpX * arc;
        by = lerp(sy, ty, localE) + perpY * arc;
      }

      if (applyMorph && this._morphActive) {
        bx = lerp(node.morphFromX, bx, morphT);
        by = lerp(node.morphFromY, by, morphT);
      }

      node.cx = bx;
      node.cy = by;
      node._localE = localE;
    }
  }

  _findClosestNode(px, py) {
    const { tileRadius } = this._getLayoutMetrics();
    const hitLimit = Math.max(tileRadius * 1.9, 24);
    let best = -1;
    let bestD = hitLimit;
    for (let i = 0; i < NODE_COUNT; i++) {
      const node = this._nodes[i];
      const d = Math.hypot(node.cx + node.ox - px, node.cy + node.oy - py);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  _requestDraw() {
    if (!this._connected || this._raf) return;
    this._raf = requestAnimationFrame((now) => {
      this._raf = 0;
      this._drawFrame(now);
    });
  }

  _drawFrame(now) {
    if (!this._connected || !this._ctx) return;
    if (this._canvasW === 0 || this._canvasH === 0) this._resizeCanvas();

    const reduced = this._isReducedMotion();

    // 1. 推进聚散进度动画
    if (this._animatingProgress) {
      const raw = clamp((now - this._animStartTime) / this._animDuration, 0, 1);
      const eased = easeOutCubic(raw);
      this._progress = lerp(this._animStartProgress, this._targetProgress, eased);
      if (raw >= 1) {
        this._progress = this._targetProgress;
        this._animatingProgress = false;
        this._emitProgress();
      }
      this._syncUI();
    }

    // 2. 计算全部节点基础位置
    this._computeBasePositions(now, true);

    const { w, h, cx, cy, scale, tileRadius } = this._getLayoutMetrics();

    // 3. 指针命中与局部轻微磁力避让
    let nextHovered = -1;
    if (this._pointer.active) {
      nextHovered = this._findClosestNode(this._pointer.x, this._pointer.y);
    }
    if (nextHovered !== this._hoveredIndex) {
      this._hoveredIndex = nextHovered;
      this._syncTelemetry();
      if (nextHovered >= 0) this._emitInspect(nextHovered);
    }

    const repulseRadius = Math.min(w, h) * 0.22;
    const maxPush = 15;
    let springEnergy = 0;

    for (let i = 0; i < NODE_COUNT; i++) {
      const node = this._nodes[i];
      let targetOx = 0;
      let targetOy = 0;
      let targetScale = 1;

      const isFocused = i === this._hoveredIndex || i === this._pinnedIndex;

      if (!reduced && this._pointer.active) {
        const dx = node.cx - this._pointer.x;
        const dy = node.cy - this._pointer.y;
        const d = Math.hypot(dx, dy);
        if (i === this._hoveredIndex) {
          // 指针正下方的徽章稳住并轻微抬升，不逃离光标
          targetScale = 1.26;
        } else if (d > 0.5 && d < repulseRadius) {
          const falloff = 1 - d / repulseRadius;
          const push = falloff * falloff * maxPush;
          targetOx = (dx / d) * push;
          targetOy = (dy / d) * push;
        }
      } else if (isFocused) {
        targetScale = reduced ? 1.08 : 1.2;
      }

      if (reduced) {
        node.ox = 0;
        node.oy = 0;
        node.scaleCur = targetScale;
      } else {
        node.ox += (targetOx - node.ox) * 0.22;
        node.oy += (targetOy - node.oy) * 0.22;
        node.scaleCur += (targetScale - node.scaleCur) * 0.24;
        springEnergy +=
          Math.abs(targetOx - node.ox) +
          Math.abs(targetOy - node.oy) +
          Math.abs(targetScale - node.scaleCur) * 18;
      }
    }
    this._hasActiveSprings = springEnergy > 0.15;

    // 4. 读取当前主题色（适配深浅色与外部陌生主题换肤）
    const cs = getComputedStyle(this);
    const subtleColor = cs.getPropertyValue("--smg-subtle").trim() || "#f4f3ef";
    const accentColor = cs.getPropertyValue("--smg-accent").trim() || "#2558e8";
    const inkColor = cs.getPropertyValue("--smg-ink").trim() || "#17181a";
    const lineColor =
      cs.getPropertyValue("--smg-line").trim() || "rgba(23,24,26,0.12)";
    const dark = this._isDark();
    const palette = dark ? BADGE_PALETTE_DARK : BADGE_PALETTE_LIGHT;

    const ctx = this._ctx;
    ctx.save();
    ctx.scale(this._dpr, this._dpr);

    // 清空背景并铺柔和底晕
    ctx.fillStyle = subtleColor;
    ctx.fillRect(0, 0, w, h);

    // 极克制的径向光晕与细同心参考轨（随汇聚进度淡显）
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, scale * 1.38);
    if (dark) {
      grad.addColorStop(0, "rgba(255,255,255,0.045)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    } else {
      grad.addColorStop(0, "rgba(255,255,255,0.52)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45;
    for (const factor of [0.46, 0.92]) {
      ctx.beginPath();
      ctx.arc(cx, cy, scale * factor, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 若指针激活且未开启减弱动效，绘制柔和磁力场感应圈
    if (!reduced && this._pointer.active) {
      ctx.save();
      const magGrad = ctx.createRadialGradient(
        this._pointer.x,
        this._pointer.y,
        4,
        this._pointer.x,
        this._pointer.y,
        repulseRadius
      );
      magGrad.addColorStop(0, dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)");
      magGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = magGrad;
      ctx.beginPath();
      ctx.arc(this._pointer.x, this._pointer.y, repulseRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. 先绘普通节点，最后绘悬停/钉选焦点节点，确保焦点徽章居于最顶层
    const activeIdx =
      this._hoveredIndex >= 0 ? this._hoveredIndex : this._pinnedIndex;

    const drawBadge = (node, isTop) => {
      const x = node.cx + node.ox;
      const y = node.cy + node.oy;
      const localE = node._localE ?? this._progress;
      const travelPop =
        !reduced && localE > 0.02 && localE < 0.98
          ? 1 + Math.sin(Math.PI * localE) * 0.09
          : 1;
      const baseScale = lerp(0.84, 1.0, localE) * node.sizeMul * travelPop;
      const r = tileRadius * baseScale * node.scaleCur;
      const rot = reduced ? 0 : node.rot0 * (1 - localE);
      const pal = palette[node.colorIndex];
      const box = r * 1.94;
      const corner = box * 0.34;

      ctx.save();
      ctx.translate(x, y);
      if (rot !== 0) ctx.rotate(rot);

      // 柔和投影
      ctx.shadowColor = dark
        ? "rgba(0, 0, 0, 0.36)"
        : "rgba(20, 24, 34, 0.14)";
      ctx.shadowBlur = isTop ? 12 : 4;
      ctx.shadowOffsetY = isTop ? 4 : 1.5;

      // 徽章主色块
      drawRoundedRectPath(ctx, -box / 2, -box / 2, box, box, corner);
      ctx.fillStyle = pal.bg;
      ctx.fill();

      // 清除阴影后绘制精致描边与内部几何图腾
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.lineWidth = isTop ? 1.5 : 0.9;
      ctx.strokeStyle = isTop ? inkColor : pal.rim;
      ctx.globalAlpha = isTop ? 0.5 : 0.42;
      ctx.stroke();

      ctx.globalAlpha = 1;
      drawGlyph(ctx, node.glyphIndex, r, pal.fg);

      // 焦点外光环
      if (isTop) {
        const ringBox = box + 7;
        drawRoundedRectPath(
          ctx,
          -ringBox / 2,
          -ringBox / 2,
          ringBox,
          ringBox,
          corner + 3
        );
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    };

    for (let i = 0; i < NODE_COUNT; i++) {
      if (i === activeIdx) continue;
      drawBadge(this._nodes[i], false);
    }
    if (activeIdx >= 0) {
      drawBadge(this._nodes[activeIdx], true);
    }

    ctx.restore();

    // 6. 仅在有动画/变形/弹簧残余能量时继续下一帧，静止零消耗
    if (this._animatingProgress || this._morphActive || this._hasActiveSprings) {
      this._requestDraw();
    }
  }
}

if (!customElements.get("dp-swarm-mosaic-gather")) {
  customElements.define("dp-swarm-mosaic-gather", DpSwarmMosaicGather);
}
