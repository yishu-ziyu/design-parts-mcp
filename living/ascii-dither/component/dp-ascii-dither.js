/**
 * <dp-ascii-dither> — 纯 Canvas 实时 ASCII 字符画与有序/误差扩散像素抖色滤镜
 *
 * 机制与参数曲线参考 Vibe Design Tips #003 (https://vibedesign.tips/003-ascii-dither/, @Kubai087)，
 * 全部代码、程序化自绘样本图形、Floyd-Steinberg 蛇形误差扩散与交互面板由本库原创编写，零外部图片与依赖。
 */

const CHARS = "  .,:;-=+xX08S#&@";
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const PALETTES = {
  original: { label: "原色", stops: null },
  meadow: { label: "草甸", stops: ["#2B361F", "#677D45", "#AEBA78", "#E5E1BD"] },
  blue: { label: "钴蓝", stops: ["#192A4D", "#326AC5", "#A2C2F1", "#EDF3FC"] },
  amber: { label: "琥珀", stops: ["#3C200F", "#A74C15", "#EF9A46", "#F7E7CA"] },
  lavender: { label: "薰衣", stops: ["#292144", "#6552AB", "#B3A5E4", "#F0ECFB"] },
  mono: { label: "素墨", stops: ["#151515", "#575757", "#A6A6A6", "#ECECEC"] },
};
const PALETTE_KEYS = Object.keys(PALETTES);
const PALETTE_STOPS_POS = [0, 0.4, 0.74, 1];

const SAMPLES = [
  { id: "sphere", label: "球体光影" },
  { id: "ridge", label: "山峦波纹" },
  { id: "poster", label: "几何海报" },
];

const FILTERS = [
  { id: "ascii", label: "ASCII" },
  { id: "bayer", label: "Bayer 抖色" },
  { id: "floyd", label: "Floyd 扩散" },
];

const RECOMMENDED = {
  ascii: { mask: 90, palette: "original", inkTone: "shadows", strength: 100, size: 37, spacing: 0 },
  bayer: { mask: 88, palette: "original", inkTone: "shadows", strength: 100, size: 15, spacing: 0 },
  floyd: { mask: 86, palette: "original", inkTone: "shadows", strength: 88, size: 18, spacing: 65 },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const range = (v, a, b) => a + ((b - a) * v) / 100;
const smoothstep = (t) => t * t * (3 - 2 * t);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const LUT_CACHE = new Map();
function getPaletteLut(key) {
  if (!PALETTES[key]?.stops) return null;
  if (LUT_CACHE.has(key)) return LUT_CACHE.get(key);
  const stops = PALETTES[key].stops.map(hexToRgb);
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let seg = 0;
    while (seg < 2 && t > PALETTE_STOPS_POS[seg + 1]) seg++;
    const a = PALETTE_STOPS_POS[seg];
    const b = PALETTE_STOPS_POS[seg + 1];
    const f = b > a ? clamp((t - a) / (b - a), 0, 1) : 0;
    const c0 = stops[seg];
    const c1 = stops[seg + 1];
    lut[i * 3] = Math.round(c0[0] + (c1[0] - c0[0]) * f);
    lut[i * 3 + 1] = Math.round(c0[1] + (c1[1] - c0[1]) * f);
    lut[i * 3 + 2] = Math.round(c0[2] + (c1[2] - c0[2]) * f);
  }
  LUT_CACHE.set(key, lut);
  return lut;
}

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / d + 2) / 6;
    else h = ((rn - gn) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hsvToRgb(h, s, v) {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r, g, b;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    default: r = v; g = p; b = q; break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

/** 绘制 3 张零外部图片依赖的程序化高反差样本底图 */
function drawProceduralSample(sampleId, w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  if (sampleId === "sphere") {
    // 1. 球体光影：工作室光场 + 雕塑主球体 + 轨道环 + 卫星微球
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#101829");
    bg.addColorStop(0.45, "#233659");
    bg.addColorStop(0.82, "#634c6b");
    bg.addColorStop(1, "#e7bfa3");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 斜向束光
    const beam = ctx.createRadialGradient(w * 0.22, h * 0.14, 10, w * 0.35, h * 0.36, w * 0.85);
    beam.addColorStop(0, "rgba(255, 240, 214, 0.72)");
    beam.addColorStop(0.42, "rgba(184, 206, 255, 0.24)");
    beam.addColorStop(1, "rgba(16, 24, 41, 0)");
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);

    // 地面柔影与地平渐变
    const floor = ctx.createLinearGradient(0, h * 0.68, 0, h);
    floor.addColorStop(0, "rgba(17, 21, 34, 0)");
    floor.addColorStop(0.35, "rgba(17, 21, 34, 0.38)");
    floor.addColorStop(1, "rgba(10, 12, 20, 0.86)");
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);

    // 投影椭圆
    ctx.save();
    ctx.translate(w * 0.54, h * 0.82);
    ctx.scale(1, 0.24);
    const sh = ctx.createRadialGradient(0, 0, w * 0.02, 0, 0, w * 0.34);
    sh.addColorStop(0, "rgba(8, 10, 18, 0.78)");
    sh.addColorStop(0.6, "rgba(8, 10, 18, 0.34)");
    sh.addColorStop(1, "rgba(8, 10, 18, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const cx = w * 0.5;
    const cy = h * 0.48;
    const rad = Math.min(w, h) * 0.31;

    // 轨道后半环
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    ctx.scale(1, 0.34);
    ctx.strokeStyle = "rgba(255, 224, 185, 0.45)";
    ctx.lineWidth = rad * 0.16;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 1.48, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 主球体（强明暗过渡 + 暖色轮廓反光）
    const sp = ctx.createRadialGradient(
      cx - rad * 0.36, cy - rad * 0.36, rad * 0.04,
      cx, cy, rad * 1.05
    );
    sp.addColorStop(0, "#fff8ee");
    sp.addColorStop(0.22, "#f2c49b");
    sp.addColorStop(0.54, "#5f7db8");
    sp.addColorStop(0.84, "#1b2847");
    sp.addColorStop(1, "#3d2f52");
    ctx.fillStyle = sp;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    // 球面高光点与右侧暖缘反光
    const rim = ctx.createRadialGradient(
      cx + rad * 0.46, cy + rad * 0.36, rad * 0.1,
      cx + rad * 0.25, cy + rad * 0.2, rad * 0.96
    );
    rim.addColorStop(0, "rgba(255, 196, 148, 0.48)");
    rim.addColorStop(0.5, "rgba(255, 196, 148, 0)");
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = rim;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    ctx.restore();

    // 轨道前半环
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    ctx.scale(1, 0.34);
    const rg = ctx.createLinearGradient(-rad * 1.5, 0, rad * 1.5, 0);
    rg.addColorStop(0, "#ffd8b0");
    rg.addColorStop(0.5, "#8db4ff");
    rg.addColorStop(1, "#ff9f7f");
    ctx.strokeStyle = rg;
    ctx.lineWidth = rad * 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 1.48, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // 左下和右上两枚小卫星球
    const drawOrb = (ox, oy, or, light, dark) => {
      const g = ctx.createRadialGradient(ox - or * 0.35, oy - or * 0.35, or * 0.08, ox, oy, or);
      g.addColorStop(0, light);
      g.addColorStop(0.65, dark);
      g.addColorStop(1, "#0d1324");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ox, oy, or, 0, Math.PI * 2);
      ctx.fill();
    };
    drawOrb(w * 0.81, h * 0.25, rad * 0.26, "#fff1d9", "#c76c42");
    drawOrb(w * 0.19, h * 0.69, rad * 0.19, "#dff0ff", "#3868b8");
  } else if (sampleId === "ridge") {
    // 2. 山峦波纹：层叠山脊 + 晨雾光晕 + 水面等高波纹
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#14223b");
    sky.addColorStop(0.38, "#3e6596");
    sky.addColorStop(0.62, "#d8a87e");
    sky.addColorStop(0.76, "#f7e5c6");
    sky.addColorStop(1, "#1e2e40");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 发光圆盘
    const sx = w * 0.7;
    const sy = h * 0.27;
    const sr = Math.min(w, h) * 0.16;
    const halo = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 3.2);
    halo.addColorStop(0, "rgba(255, 248, 228, 0.96)");
    halo.addColorStop(0.28, "rgba(255, 214, 165, 0.56)");
    halo.addColorStop(1, "rgba(255, 214, 165, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h * 0.75);

    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // 4 层谐波山峦
    const layers = [
      { y: 0.48, amp1: 0.09, amp2: 0.035, f1: 1.9, f2: 4.3, p1: 0.4, c1: "#6b88ab", c2: "#395275" },
      { y: 0.58, amp1: 0.08, amp2: 0.03, f1: 2.3, f2: 5.1, p1: 1.9, c1: "#476282", c2: "#243752" },
      { y: 0.68, amp1: 0.07, amp2: 0.025, f1: 2.8, f2: 6.2, p1: 3.1, c1: "#2a4159", c2: "#162436" },
      { y: 0.79, amp1: 0.045, amp2: 0.018, f1: 3.4, f2: 7.6, p1: 0.8, c1: "#1a2b3d", c2: "#0d1624" },
    ];
    for (const L of layers) {
      const grad = ctx.createLinearGradient(0, h * (L.y - 0.12), 0, h);
      grad.addColorStop(0, L.c1);
      grad.addColorStop(1, L.c2);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) {
        const u = x / w;
        const y =
          h * L.y -
          Math.sin(u * Math.PI * L.f1 + L.p1) * h * L.amp1 -
          Math.cos(u * Math.PI * L.f2 + L.p1 * 1.6) * h * L.amp2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // 山脊亮缘
      ctx.strokeStyle = "rgba(255, 232, 198, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 底部水平折射波纹
    for (let i = 0; i < 11; i++) {
      const ry = h * (0.76 + i * 0.022);
      ctx.strokeStyle = `rgba(247, 224, 186, ${0.42 - i * 0.032})`;
      ctx.lineWidth = 2.4 - i * 0.12;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const u = x / w;
        const wy = ry + Math.sin(u * 26 + i * 0.9) * (2.5 + i * 0.45);
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  } else {
    // 3. 几何海报：现代主义色块 + 同心拱形 + 斜光柱 + 阶梯构成
    ctx.fillStyle = "#f2ebe0";
    ctx.fillRect(0, 0, w, h);

    // 左侧深蓝大块
    const leftGrad = ctx.createLinearGradient(0, 0, w * 0.56, h);
    leftGrad.addColorStop(0, "#1c3566");
    leftGrad.addColorStop(1, "#2f5da8");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, w * 0.48, h);

    // 右上暖橙圆拱
    const archGrad = ctx.createRadialGradient(w * 0.68, h * 0.36, 12, w * 0.68, h * 0.36, w * 0.36);
    archGrad.addColorStop(0, "#ffba6b");
    archGrad.addColorStop(0.58, "#e35c2c");
    archGrad.addColorStop(1, "#9c2d17");
    ctx.fillStyle = archGrad;
    ctx.beginPath();
    ctx.arc(w * 0.66, h * 0.44, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // 交叉斜光带
    ctx.save();
    ctx.fillStyle = "rgba(255, 245, 224, 0.72)";
    ctx.beginPath();
    ctx.moveTo(w * 0.14, 0);
    ctx.lineTo(w * 0.36, 0);
    ctx.lineTo(w * 0.74, h);
    ctx.lineTo(w * 0.52, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 同心几何环
    ctx.strokeStyle = "#161a24";
    for (let k = 0; k < 5; k++) {
      ctx.lineWidth = 5 - k * 0.7;
      ctx.beginPath();
      ctx.arc(w * 0.34, h * 0.56, Math.min(w, h) * (0.1 + k * 0.065), 0, Math.PI * 2);
      ctx.stroke();
    }

    // 阶梯柱阵列（明暗节奏明显）
    const cols = 6;
    const bw = (w * 0.42) / cols;
    const tones = ["#171b26", "#2c3d59", "#4f6d99", "#8ea7c9", "#d97643", "#f0b467"];
    for (let i = 0; i < cols; i++) {
      const bh = h * (0.18 + i * 0.065);
      ctx.fillStyle = tones[i];
      ctx.fillRect(w * 0.52 + i * bw, h - bh, bw - 3, bh);
    }

    // 顶部与左下对比几何标块
    ctx.fillStyle = "#151923";
    ctx.fillRect(w * 0.07, h * 0.11, w * 0.24, h * 0.055);
    ctx.fillStyle = "#f2ebe0";
    ctx.fillRect(w * 0.07, h * 0.195, w * 0.16, h * 0.025);
    ctx.fillStyle = "#e35c2c";
    ctx.beginPath();
    ctx.arc(w * 0.12, h * 0.82, Math.min(w, h) * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 820px;
  min-width: 0;
  --ad-surface: var(--dp-surface, #ffffff);
  --ad-subtle: var(--dp-surface-subtle, #f3f3f1);
  --ad-ink: var(--dp-ink, #17181a);
  --ad-muted: var(--dp-muted, #6f7074);
  --ad-accent: var(--dp-accent, #2558e8);
  --ad-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --ad-radius: var(--dp-radius, 18px);
  --ad-font: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --ad-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--ad-font);
  color: var(--ad-ink);
}
:host([theme="dark"]) {
  --ad-surface: var(--dp-surface, #1b1c20);
  --ad-subtle: var(--dp-surface-subtle, #26282e);
  --ad-ink: var(--dp-ink, #f2f2f0);
  --ad-muted: var(--dp-muted, #94969e);
  --ad-accent: var(--dp-accent, #6c99ff);
  --ad-line: var(--dp-line, rgba(255, 255, 255, 0.12));
}
*, *::before, *::after { box-sizing: border-box; }

.shell {
  width: 100%;
  background: var(--ad-surface);
  border: 1px solid var(--ad-line);
  border-radius: var(--ad-radius);
  padding: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(280px, 340px);
  gap: 14px;
  align-items: start;
}
.shell.compact {
  grid-template-columns: minmax(0, 1fr);
}
@media (max-width: 720px) {
  .shell { grid-template-columns: minmax(0, 1fr); padding: 12px; gap: 12px; }
}

.stage-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.sample-bar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  background: var(--ad-subtle);
  border: 1px solid var(--ad-line);
  border-radius: 10px;
  max-width: 100%;
}

.sample-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ad-muted);
  font: 500 12px/1 var(--ad-font);
  padding: 6px 10px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--ad-ease), color 140ms var(--ad-ease), transform 110ms var(--ad-ease);
}
.sample-btn[aria-selected="true"] {
  background: var(--ad-surface);
  color: var(--ad-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.sample-btn:active { transform: scale(0.96); }
.sample-btn:focus-visible { outline: 2px solid var(--ad-accent); outline-offset: 1px; }

.peek-btn {
  appearance: none;
  border: 1px solid var(--ad-line);
  background: var(--ad-subtle);
  color: var(--ad-ink);
  font: 500 12px/1 var(--ad-font);
  padding: 7px 10px;
  border-radius: 9px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--ad-ease), border-color 140ms var(--ad-ease), color 140ms var(--ad-ease), transform 110ms var(--ad-ease);
}
.peek-btn[aria-pressed="true"] {
  background: var(--ad-accent);
  border-color: var(--ad-accent);
  color: #ffffff;
}
.peek-btn:active { transform: scale(0.96); }
.peek-btn:focus-visible { outline: 2px solid var(--ad-accent); outline-offset: 2px; }

.canvas-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 11;
  border-radius: calc(var(--ad-radius) - 4px);
  overflow: hidden;
  border: 1px solid var(--ad-line);
  background: var(--ad-subtle);
}
.canvas-frame canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.canvas-prev {
  pointer-events: none;
  opacity: 0;
  transition: opacity 150ms ease-out;
}
.canvas-prev.fading { opacity: 1; }

.badge-readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ad-muted);
  font-variant-numeric: tabular-nums;
  flex-wrap: wrap;
}
.badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--ad-accent);
  flex: none;
}

.panel {
  min-width: 0;
  background: var(--ad-subtle);
  border: 1px solid var(--ad-line);
  border-radius: calc(var(--ad-radius) - 4px);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.row {
  min-height: 40px;
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 3px 0;
}
.row + .row {
  border-top: 1px solid var(--ad-line);
}
.row[hidden] { display: none; }

.label {
  font-size: 12px;
  font-weight: 500;
  color: var(--ad-muted);
  white-space: nowrap;
}

.seg {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 3px;
  padding: 2px;
  border-radius: 9px;
  background: var(--ad-surface);
  border: 1px solid var(--ad-line);
}
.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ad-muted);
  font: 500 12px/1.2 var(--ad-font);
  padding: 6px 4px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--ad-ease), color 140ms var(--ad-ease);
}
.seg-btn[aria-selected="true"] {
  background: var(--ad-accent);
  color: #ffffff;
}
.seg-btn:focus-visible { outline: 2px solid var(--ad-accent); outline-offset: 1px; }

.swatches {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.swatch {
  position: relative;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--ad-line);
  padding: 0;
  cursor: pointer;
  flex: none;
  transition: transform 140ms var(--ad-ease), box-shadow 140ms var(--ad-ease);
}
.swatch[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--ad-subtle), 0 0 0 4px var(--ad-accent);
}
.swatch:active { transform: scale(0.92); }
.swatch:focus-visible { outline: 2px solid var(--ad-accent); outline-offset: 3px; }

.slider-wrap {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 46px;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.track-box {
  position: relative;
  height: 26px;
  display: flex;
  align-items: center;
  min-width: 0;
}
.track-bg {
  position: relative;
  width: 100%;
  height: 20px;
  border-radius: 8px;
  background: var(--ad-surface);
  border: 1px solid var(--ad-line);
  overflow: hidden;
  pointer-events: none;
}
.track-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--pct, 50%);
  background: color-mix(in srgb, var(--ad-accent) 26%, transparent);
  border-right: 2px solid var(--ad-accent);
}
.snap-mark {
  position: absolute;
  left: 50%;
  top: 4px;
  bottom: 4px;
  width: 1px;
  background: var(--ad-line);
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
  left: calc(var(--pct, 50%) - 4.5px);
  top: 50%;
  width: 9px;
  height: 24px;
  transform: translateY(-50%);
  border-radius: 3px;
  background: var(--ad-ink);
  border: 1.5px solid var(--ad-surface);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
  pointer-events: none;
  transition: transform 120ms var(--ad-ease);
}
.range-input:focus-visible + .thumb {
  outline: 2px solid var(--ad-accent);
  outline-offset: 2px;
}

.val-box {
  height: 24px;
  border-radius: 6px;
  background: var(--ad-surface);
  border: 1px solid var(--ad-line);
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--ad-ink);
}

.panel-foot {
  margin-top: 6px;
  padding-top: 8px;
  border-top: 1px solid var(--ad-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.foot-hint {
  font-size: 11px;
  color: var(--ad-muted);
  font-variant-numeric: tabular-nums;
}
.reset-btn {
  appearance: none;
  border: 1px solid var(--ad-line);
  background: var(--ad-surface);
  color: var(--ad-ink);
  font: 500 12px/1 var(--ad-font);
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--ad-ease), border-color 140ms var(--ad-ease), transform 110ms var(--ad-ease);
}
.reset-btn:active { transform: scale(0.96); }
.reset-btn:focus-visible { outline: 2px solid var(--ad-accent); outline-offset: 2px; }

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .sample-btn:not([aria-selected="true"]):hover { color: var(--ad-ink); }
  .seg-btn:not([aria-selected="true"]):hover { color: var(--ad-ink); }
  .peek-btn:not([aria-pressed="true"]):hover { background: var(--ad-surface); }
  .reset-btn:hover { border-color: var(--ad-accent); }
  .swatch:hover { transform: scale(1.1); }
}

:host([reduced-motion]) .canvas-prev,
:host([reduced-motion]) .sample-btn,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .peek-btn,
:host([reduced-motion]) .reset-btn,
:host([reduced-motion]) .swatch,
:host([reduced-motion]) .thumb {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .canvas-prev, .sample-btn, .seg-btn, .peek-btn, .reset-btn, .swatch, .thumb {
    transition: none;
  }
}
`;

export class DpAsciiDither extends HTMLElement {
  static observedAttributes = [
    "filter",
    "sample",
    "palette",
    "mask",
    "strength",
    "size",
    "spacing",
    "ink-tone",
    "theme",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._filter = "ascii";
    this._sample = "sphere";
    this._peekOriginal = false;
    this._stateByFilter = {
      ascii: { ...RECOMMENDED.ascii },
      bayer: { ...RECOMMENDED.bayer },
      floyd: { ...RECOMMENDED.floyd },
    };
    this._sourceCache = new Map();
    this._renderTimer = 0;
    this._fadeTimer = 0;
    this._lastStats = "";

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLES}</style>
      <div class="shell" part="surface">
        <div class="stage-col">
          <div class="stage-head">
            <div class="sample-bar" role="tablist" aria-label="内置图形样本">
              ${SAMPLES.map(
                (s, i) =>
                  `<button type="button" class="sample-btn" role="tab" data-sample="${s.id}" aria-selected="${i === 0 ? "true" : "false"}">${s.label}</button>`
              ).join("")}
            </div>
            <button type="button" class="peek-btn" data-act="peek" aria-pressed="false">查看原图</button>
          </div>
          <div class="canvas-frame" data-dp-clip-ok="1">
            <canvas class="canvas-main" aria-label="实时滤镜画布"></canvas>
            <canvas class="canvas-prev" aria-hidden="true"></canvas>
          </div>
          <div class="badge-readout">
            <span class="badge-pill"><span class="dot" aria-hidden="true"></span><span class="stat-mode"></span></span>
            <span class="stat-detail"></span>
          </div>
        </div>

        <div class="panel" part="panel" aria-label="滤镜控制面板">
          <div class="row">
            <span class="label">滤镜模式</span>
            <div class="seg" role="tablist" aria-label="滤镜模式">
              ${FILTERS.map(
                (f, i) =>
                  `<button type="button" class="seg-btn" role="tab" data-filter="${f.id}" aria-selected="${i === 0 ? "true" : "false"}">${f.label}</button>`
              ).join("")}
            </div>
          </div>

          <div class="row">
            <span class="label">色板映射</span>
            <div class="swatches" role="group" aria-label="色板选择">
              ${PALETTE_KEYS.map((k) => {
                const p = PALETTES[k];
                const bg = p.stops
                  ? `linear-gradient(135deg, ${p.stops[1]} 0%, ${p.stops[2]} 100%)`
                  : "conic-gradient(from 40deg, #2f5da8, #e35c2c, #f2c49b, #5f7db8, #2f5da8)";
                return `<button type="button" class="swatch" data-palette="${k}" title="${p.label}" aria-label="色板：${p.label}" aria-pressed="${k === "original" ? "true" : "false"}" style="background:${bg}"></button>`;
              }).join("")}
            </div>
          </div>

          <div class="row" data-row="inkTone">
            <span class="label">采样明暗</span>
            <div class="seg" role="tablist" aria-label="采样明暗">
              <button type="button" class="seg-btn" role="tab" data-tone="shadows" aria-selected="true">暗部密集</button>
              <button type="button" class="seg-btn" role="tab" data-tone="highlights" aria-selected="false">亮部密集</button>
            </div>
          </div>

          ${this._sliderRow("mask", "面纱遮罩", "%")}
          ${this._sliderRow("strength", "采样强度", "%")}
          ${this._sliderRow("size", "字符密度", "%")}
          ${this._sliderRow("spacing", "网格间距", "%")}

          <div class="panel-foot">
            <span class="foot-hint">切换滤镜自动保留各自参数</span>
            <button type="button" class="reset-btn" data-act="reset">恢复推荐值</button>
          </div>
        </div>
        <span class="sr" aria-live="polite"></span>
      </div>`;

    this._shell = root.querySelector(".shell");
    this._frame = root.querySelector(".canvas-frame");
    this._canvas = root.querySelector(".canvas-main");
    this._prevCanvas = root.querySelector(".canvas-prev");
    this._statMode = root.querySelector(".stat-mode");
    this._statDetail = root.querySelector(".stat-detail");
    this._live = root.querySelector(".sr");
    this._inkToneRow = root.querySelector('[data-row="inkTone"]');
    this._sizeLabel = root.querySelector('[data-label="size"]');
    this._spacingLabel = root.querySelector('[data-label="spacing"]');
    this._peekBtn = root.querySelector('[data-act="peek"]');

    this._bindEvents();
  }

  _sliderRow(key, label, unit) {
    return `<div class="row" data-row="${key}">
      <label class="label" for="r-${key}" data-label="${key}">${label}</label>
      <div class="slider-wrap">
        <div class="track-box" data-box="${key}">
          <div class="track-bg"><div class="track-fill"></div><div class="snap-mark"></div></div>
          <input class="range-input" id="r-${key}" type="range" min="0" max="100" step="1" data-slider="${key}" aria-label="${label}">
          <div class="thumb" aria-hidden="true"></div>
        </div>
        <div class="val-box" data-val="${key}">0${unit}</div>
      </div>
    </div>`;
  }

  _reducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _isDark() {
    return this.getAttribute("theme") === "dark";
  }

  _cur() {
    return this._stateByFilter[this._filter];
  }

  _bindEvents() {
    const root = this.shadowRoot;

    root.addEventListener("click", (e) => {
      const target = e.target.closest("button");
      if (!target) return;

      if (target.dataset.sample) {
        const next = target.dataset.sample;
        if (next !== this._sample) {
          this._sample = next;
          this._syncUI();
          this._triggerCrossfade();
          this.renderNow();
          this._announce(`已切换样本：${SAMPLES.find((s) => s.id === next)?.label ?? next}`);
          this._emit();
        }
        return;
      }

      if (target.dataset.filter) {
        const next = target.dataset.filter;
        if (next !== this._filter) {
          this._filter = next;
          this._syncUI();
          this._triggerCrossfade();
          this.renderNow();
          this._announce(`已切换滤镜：${FILTERS.find((f) => f.id === next)?.label ?? next}`);
          this._emit();
        }
        return;
      }

      if (target.dataset.palette) {
        const next = target.dataset.palette;
        const cur = this._cur();
        if (cur.palette !== next) {
          cur.palette = next;
          this._syncUI();
          this._triggerCrossfade();
          this.renderNow();
          this._announce(`色板已切为：${PALETTES[next]?.label ?? next}`);
          this._emit();
        }
        return;
      }

      if (target.dataset.tone) {
        const cur = this._cur();
        if (cur.inkTone !== target.dataset.tone) {
          cur.inkTone = target.dataset.tone;
          this._syncUI();
          this.renderNow();
          this._emit();
        }
        return;
      }

      if (target.dataset.act === "peek") {
        this._peekOriginal = !this._peekOriginal;
        this._peekBtn.setAttribute("aria-pressed", String(this._peekOriginal));
        this._peekBtn.textContent = this._peekOriginal ? "返回滤镜" : "查看原图";
        this.renderNow();
        return;
      }

      if (target.dataset.act === "reset") {
        this.reset();
      }
    });

    root.querySelectorAll(".range-input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.slider;
        this._cur()[key] = clamp(Number(inp.value) || 0, 0, 100);
        this._syncSlider(key);
        this._scheduleRender();
        this._emit();
      });
    });

    // 键盘左右方向键在 tablist 内切换
    root.querySelectorAll('[role="tablist"]').forEach((bar) => {
      bar.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
        const tabs = [...bar.querySelectorAll('[role="tab"]')];
        const idx = tabs.indexOf(e.target);
        if (idx < 0) return;
        e.preventDefault();
        let next = idx;
        if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        tabs[next].focus();
        tabs[next].click();
      });
    });
  }

  connectedCallback() {
    this._syncUI();
    this._ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width ?? this.clientWidth;
      this._shell.classList.toggle("compact", w > 0 && w < 660);
      this._scheduleRender(24);
    });
    this._ro.observe(this);
    requestAnimationFrame(() => this.renderNow());
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    clearTimeout(this._renderTimer);
    clearTimeout(this._fadeTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "filter" && FILTERS.some((f) => f.id === newVal)) {
      this._filter = newVal;
    } else if (name === "sample" && SAMPLES.some((s) => s.id === newVal)) {
      this._sample = newVal;
    } else if (name === "palette" && PALETTE_KEYS.includes(newVal)) {
      this._cur().palette = newVal;
    } else if (name === "ink-tone" && (newVal === "shadows" || newVal === "highlights")) {
      this._cur().inkTone = newVal;
    } else if (["mask", "strength", "size", "spacing"].includes(name)) {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._cur()[name] = clamp(Math.round(n), 0, 100);
    }
    if (this.isConnected) {
      this._syncUI();
      this._scheduleRender(16);
    }
  }

  reset() {
    this._stateByFilter[this._filter] = { ...RECOMMENDED[this._filter] };
    this._peekOriginal = false;
    this._peekBtn.setAttribute("aria-pressed", "false");
    this._peekBtn.textContent = "查看原图";
    this._syncUI();
    this._triggerCrossfade();
    this.renderNow();
    this._announce("已恢复当前滤镜推荐参数");
    this._emit();
  }

  getSettings() {
    return {
      filter: this._filter,
      sample: this._sample,
      ...this._cur(),
    };
  }

  setSettings(patch = {}) {
    if (patch.filter && FILTERS.some((f) => f.id === patch.filter)) this._filter = patch.filter;
    if (patch.sample && SAMPLES.some((s) => s.id === patch.sample)) this._sample = patch.sample;
    const cur = this._cur();
    if (patch.palette && PALETTE_KEYS.includes(patch.palette)) cur.palette = patch.palette;
    if (patch.inkTone === "shadows" || patch.inkTone === "highlights") cur.inkTone = patch.inkTone;
    for (const k of ["mask", "strength", "size", "spacing"]) {
      if (Number.isFinite(Number(patch[k]))) cur[k] = clamp(Math.round(Number(patch[k])), 0, 100);
    }
    this._syncUI();
    this.renderNow();
    this._emit();
  }

  _announce(msg) {
    if (this._live) this._live.textContent = msg;
  }

  _emit() {
    this.dispatchEvent(new CustomEvent("dp-filter-change", { detail: this.getSettings(), bubbles: true, composed: true }));
  }

  _syncSlider(key) {
    const val = this._cur()[key];
    const box = this.shadowRoot.querySelector(`[data-box="${key}"]`);
    const inp = this.shadowRoot.querySelector(`[data-slider="${key}"]`);
    const out = this.shadowRoot.querySelector(`[data-val="${key}"]`);
    if (box) box.style.setProperty("--pct", `${val}%`);
    if (inp && Number(inp.value) !== val) inp.value = String(val);
    if (out) out.textContent = `${val}%`;
  }

  _syncUI() {
    const root = this.shadowRoot;
    const cur = this._cur();

    root.querySelectorAll("[data-sample]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.sample === this._sample));
    });
    root.querySelectorAll("[data-filter]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.filter === this._filter));
    });
    root.querySelectorAll("[data-palette]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.palette === cur.palette));
    });
    root.querySelectorAll("[data-tone]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.tone === cur.inkTone));
    });

    this._inkToneRow.hidden = this._filter !== "ascii";
    if (this._filter === "ascii") {
      this._sizeLabel.textContent = "字符字号";
      this._spacingLabel.textContent = "网格间距";
    } else if (this._filter === "bayer") {
      this._sizeLabel.textContent = "像素块宽";
      this._spacingLabel.textContent = "矩阵缩放";
    } else {
      this._sizeLabel.textContent = "像素块宽";
      this._spacingLabel.textContent = "扩散强度";
    }

    for (const k of ["mask", "strength", "size", "spacing"]) {
      this._syncSlider(k);
    }
  }

  _triggerCrossfade() {
    if (this._reducedMotion()) return;
    if (!this._canvas.width || !this._canvas.height) return;
    this._prevCanvas.width = this._canvas.width;
    this._prevCanvas.height = this._canvas.height;
    const pctx = this._prevCanvas.getContext("2d");
    pctx.clearRect(0, 0, this._prevCanvas.width, this._prevCanvas.height);
    pctx.drawImage(this._canvas, 0, 0);
    this._prevCanvas.classList.add("fading");
    clearTimeout(this._fadeTimer);
    requestAnimationFrame(() => {
      this._prevCanvas.classList.remove("fading");
    });
  }

  _scheduleRender(delay = 42) {
    clearTimeout(this._renderTimer);
    this._renderTimer = setTimeout(() => this.renderNow(), delay);
  }

  _getSourceCanvas() {
    if (!this._sourceCache.has(this._sample)) {
      this._sourceCache.set(this._sample, drawProceduralSample(this._sample, 640, 440));
    }
    return this._sourceCache.get(this._sample);
  }

  _drawVeil(ctx, w, h, maskVal) {
    if (maskVal <= 0) return;
    const dark = this._isDark();
    const bases = dark ? [44, 20, 50] : [54, 20, 38];
    const calc = (base) => {
      if (maskVal <= 50) return base * Math.pow(maskVal / 50, 1.08);
      return base + (100 - base) * Math.pow((maskVal - 50) / 50, 1.08);
    };
    const [a0, a1, a2] = bases.map((b) => clamp(calc(b) / 100, 0, 0.96));
    const col = dark ? "14, 15, 19" : "255, 255, 255";
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(${col}, ${a0.toFixed(3)})`);
    g.addColorStop(0.42, `rgba(${col}, ${a1.toFixed(3)})`);
    g.addColorStop(1, `rgba(${col}, ${a2.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  renderNow() {
    const rect = this._frame.getBoundingClientRect();
    const boxW = Math.max(240, Math.round(rect.width || 440));
    const boxH = Math.max(165, Math.round(rect.height || 302));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const outW = Math.min(2048, Math.round(boxW * dpr));
    const outH = Math.min(2048, Math.round(boxH * dpr));

    if (this._canvas.width !== outW || this._canvas.height !== outH) {
      this._canvas.width = outW;
      this._canvas.height = outH;
    }

    const ctx = this._canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, boxW, boxH);

    const src = this._getSourceCanvas();
    const cur = this._cur();

    if (this._peekOriginal) {
      this._drawCover(ctx, src, boxW, boxH);
      this._statMode.textContent = "原始底图对照";
      this._statDetail.textContent = `${SAMPLES.find((s) => s.id === this._sample)?.label} · ${boxW}×${boxH}`;
      return;
    }

    // 采样画布（长边约 480px）并按色板重染色
    const scale = 480 / Math.max(boxW, boxH);
    const sw = Math.max(64, Math.round(boxW * scale));
    const sh = Math.max(48, Math.round(boxH * scale));
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = sw;
    sampleCanvas.height = sh;
    const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, sw, sh);
    this._drawCover(sctx, src, sw, sh);

    const imgData = sctx.getImageData(0, 0, sw, sh);
    const data = imgData.data;
    const lut = getPaletteLut(cur.palette);
    if (lut) {
      for (let i = 0; i < data.length; i += 4) {
        const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        const li = clamp(lum, 0, 255) * 3;
        data[i] = lut[li];
        data[i + 1] = lut[li + 1];
        data[i + 2] = lut[li + 2];
      }
      sctx.putImageData(imgData, 0, 0);
    }

    if (this._filter === "ascii") {
      this._renderAscii(ctx, sampleCanvas, data, sw, sh, boxW, boxH, cur);
    } else if (this._filter === "bayer") {
      this._renderBayer(ctx, data, sw, sh, boxW, boxH, cur);
    } else {
      this._renderFloyd(ctx, data, sw, sh, boxW, boxH, cur);
    }
  }

  _drawCover(ctx, src, w, h) {
    const sr = src.width / src.height;
    const tr = w / h;
    let dx = 0, dy = 0, dw = w, dh = h;
    if (sr > tr) {
      dw = h * sr;
      dx = (w - dw) / 2;
    } else {
      dh = w / sr;
      dy = (h - dh) / 2;
    }
    ctx.drawImage(src, dx, dy, dw, dh);
  }

  _renderAscii(ctx, sampleCanvas, data, sw, sh, boxW, boxH, cur) {
    // 1. 底图 + 垂直面纱
    ctx.drawImage(sampleCanvas, 0, 0, boxW, boxH);
    this._drawVeil(ctx, boxW, boxH, cur.mask);

    // 2. 约 12,000 均匀采样计算 8% 与 92% 亮度分位点
    const total = sw * sh;
    const stride = Math.max(1, Math.floor(total / 12000));
    const lums = [];
    for (let idx = 0; idx < total; idx += stride) {
      const p = idx * 4;
      lums.push((0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255);
    }
    lums.sort((a, b) => a - b);
    const low = lums[Math.floor(lums.length * 0.08)] ?? 0;
    const high = lums[Math.min(lums.length - 1, Math.floor(lums.length * 0.92))] ?? 1;
    const span = high - low;

    const maxFont = boxW < 720 ? 22 : 24;
    const fontPx = Math.round(range(cur.size, 7, maxFont));
    ctx.font = `600 ${fontPx}px ui-monospace, "Geist Mono", "SFMono-Regular", Menlo, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const mAt = ctx.measureText("@");
    const widest = Math.max(mAt.width, ctx.measureText("W").width, fontPx * 0.6);
    const glyphH =
      (mAt.actualBoundingBoxAscent || fontPx * 0.72) + (mAt.actualBoundingBoxDescent || fontPx * 0.18);

    const xStep = Math.max(range(cur.spacing, 8, 24), widest * 1.08);
    const yStep = Math.max(range(cur.spacing, 9, 26), glyphH * 1.12, fontPx * 1.04);

    const s = cur.strength / 100;
    const darkInk = cur.inkTone === "shadows";
    const mixRatio = 0.72 + 0.14 * s;
    const black = 0.22 * s;
    const white = 1 - 0.08 * s;

    let drawn = 0;
    const cols = Math.floor(boxW / xStep);
    const rows = Math.floor(boxH / yStep);

    for (let y = yStep * 0.5; y < boxH; y += yStep) {
      const sy = clamp(Math.floor((y / boxH) * sh), 0, sh - 1);
      for (let x = xStep * 0.5; x < boxW; x += xStep) {
        const sx = clamp(Math.floor((x / boxW) * sw), 0, sw - 1);
        const p = (sy * sw + sx) * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        const raw = darkInk ? 1 - L : L;
        const norm =
          span < 0.025
            ? raw
            : clamp(darkInk ? (high - L) / span : (L - low) / span, 0, 1);
        const t = raw * (1 - mixRatio) + norm * mixRatio;
        const lev = white > black ? clamp((t - black) / (white - black), 0, 1) : 0;
        const tone = lev * (1 - s) + smoothstep(lev) * s;

        if (tone <= 0.02) continue;
        const ch = CHARS[Math.round(tone * 16)];
        if (!ch || ch === " ") continue;

        let [hv, sv, vv] = rgbToHsv(r, g, b);
        if (darkInk && !this._isDark()) {
          // 浅底暗部模式下保留足够墨度，同时按规则提升饱和
          vv = clamp(vv * 0.72 + (1 - vv) * (0.12 + 0.1 * s), 0, 0.92);
        } else {
          vv = clamp(vv + (1 - vv) * (0.24 + 0.18 * s + 0.24 * tone), 0, 1);
        }
        sv = clamp(sv * (1 + 0.16 + 0.2 * s), 0, 1);
        const [ir, ig, ib] = hsvToRgb(hv, sv, vv);
        const alpha = clamp((0.12 + 0.7 * tone) * (0.72 + 0.28 * s), 0.06, 0.94);

        ctx.fillStyle = `rgba(${ir}, ${ig}, ${ib}, ${alpha.toFixed(3)})`;
        ctx.fillText(ch, x, y);
        drawn++;
      }
    }

    this._statMode.textContent = `ASCII · ${fontPx}px`;
    this._statDetail.textContent = `${cols}×${rows} 格 · ${drawn} 字符`;
  }

  _renderBayer(ctx, data, sw, sh, boxW, boxH, cur) {
    const maxPx = boxW < 720 ? 7 : 9;
    const pixelSize = Math.max(2, Math.round(range(cur.size, 2, maxPx)));
    const patternScale = Math.max(1, Math.round(range(cur.spacing, 1, 4)));
    const levels = Math.max(2, Math.round(range(cur.strength, 8, 2)));
    const blend = range(cur.strength, 0.32, 1);
    const s = cur.strength / 100;
    const satBoost = 1 + 0.06 + 0.18 * s;

    const gw = Math.max(8, Math.ceil(boxW / pixelSize));
    const gh = Math.max(8, Math.ceil(boxH / pixelSize));
    const off = document.createElement("canvas");
    off.width = gw;
    off.height = gh;
    const octx = off.getContext("2d");
    const outImg = octx.createImageData(gw, gh);
    const out = outImg.data;
    const denom = levels - 1;

    for (let y = 0; y < gh; y++) {
      const sy = clamp(Math.floor(((y + 0.5) / gh) * sh), 0, sh - 1);
      const my = Math.floor(y / patternScale) & 3;
      const rowM = BAYER_4X4[my];
      for (let x = 0; x < gw; x++) {
        const sx = clamp(Math.floor(((x + 0.5) / gw) * sw), 0, sw - 1);
        const sp = (sy * sw + sx) * 4;
        const r0 = data[sp];
        const g0 = data[sp + 1];
        const b0 = data[sp + 2];

        const luma = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        const sr = clamp(luma + (r0 - luma) * satBoost, 0, 255);
        const sg = clamp(luma + (g0 - luma) * satBoost, 0, 255);
        const sb = clamp(luma + (b0 - luma) * satBoost, 0, 255);

        const mx = Math.floor(x / patternScale) & 3;
        const threshold = (rowM[mx] + 0.5) / 16;

        const quant = (c) => {
          const scaled = (c / 255) * denom;
          const base = Math.floor(scaled);
          const q = clamp(base + (scaled - base > threshold ? 1 : 0), 0, denom);
          const qVal = (q / denom) * 255;
          return Math.round(c + (qVal - c) * blend);
        };

        const op = (y * gw + x) * 4;
        out[op] = quant(sr);
        out[op + 1] = quant(sg);
        out[op + 2] = quant(sb);
        out[op + 3] = 255;
      }
    }

    octx.putImageData(outImg, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, boxW, boxH);
    ctx.imageSmoothingEnabled = true;
    this._drawVeil(ctx, boxW, boxH, cur.mask);

    this._statMode.textContent = `Bayer 4×4 · ${pixelSize}px`;
    this._statDetail.textContent = `${levels} 阶/通道 · 矩阵 ×${patternScale}`;
  }

  _renderFloyd(ctx, data, sw, sh, boxW, boxH, cur) {
    const maxPx = boxW < 720 ? 7 : 9;
    const pixelSize = Math.max(2, Math.round(range(cur.size, 2, maxPx)));
    const levels = Math.max(2, Math.round(range(cur.strength, 8, 2)));
    const blend = range(cur.strength, 0.35, 1);
    const diffGain = range(cur.spacing, 0.25, 1);
    const s = cur.strength / 100;
    const satBoost = 1 + 0.06 + 0.16 * s;

    const gw = Math.max(8, Math.ceil(boxW / pixelSize));
    const gh = Math.max(8, Math.ceil(boxH / pixelSize));

    const buf = new Float32Array(gw * gh * 3);
    const orig = new Float32Array(gw * gh * 3);
    for (let y = 0; y < gh; y++) {
      const sy = clamp(Math.floor(((y + 0.5) / gh) * sh), 0, sh - 1);
      for (let x = 0; x < gw; x++) {
        const sx = clamp(Math.floor(((x + 0.5) / gw) * sw), 0, sw - 1);
        const sp = (sy * sw + sx) * 4;
        const r0 = data[sp];
        const g0 = data[sp + 1];
        const b0 = data[sp + 2];
        const luma = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;
        const idx = (y * gw + x) * 3;
        const sr = clamp(luma + (r0 - luma) * satBoost, 0, 255);
        const sg = clamp(luma + (g0 - luma) * satBoost, 0, 255);
        const sb = clamp(luma + (b0 - luma) * satBoost, 0, 255);
        buf[idx] = orig[idx] = sr;
        buf[idx + 1] = orig[idx + 1] = sg;
        buf[idx + 2] = orig[idx + 2] = sb;
      }
    }

    const off = document.createElement("canvas");
    off.width = gw;
    off.height = gh;
    const octx = off.getContext("2d");
    const outImg = octx.createImageData(gw, gh);
    const out = outImg.data;
    const denom = levels - 1;
    const step = 255 / denom;

    const addErr = (nx, ny, er, eg, eb, wgt) => {
      if (nx < 0 || nx >= gw || ny < 0 || ny >= gh) return;
      const ni = (ny * gw + nx) * 3;
      const k = wgt * diffGain;
      buf[ni] += er * k;
      buf[ni + 1] += eg * k;
      buf[ni + 2] += eb * k;
    };

    // 蛇形 Floyd-Steinberg 误差扩散（消除单向条纹）
    for (let y = 0; y < gh; y++) {
      const ltr = (y & 1) === 0;
      const dir = ltr ? 1 : -1;
      for (let stepX = 0; stepX < gw; stepX++) {
        const x = ltr ? stepX : gw - 1 - stepX;
        const idx = (y * gw + x) * 3;
        const or = clamp(buf[idx], 0, 255);
        const og = clamp(buf[idx + 1], 0, 255);
        const ob = clamp(buf[idx + 2], 0, 255);

        const qr = Math.round(or / step) * step;
        const qg = Math.round(og / step) * step;
        const qb = Math.round(ob / step) * step;

        const er = or - qr;
        const eg = og - qg;
        const eb = ob - qb;

        addErr(x + dir, y, er, eg, eb, 7 / 16);
        addErr(x - dir, y + 1, er, eg, eb, 3 / 16);
        addErr(x, y + 1, er, eg, eb, 5 / 16);
        addErr(x + dir, y + 1, er, eg, eb, 1 / 16);

        const op = (y * gw + x) * 4;
        out[op] = Math.round(orig[idx] + (qr - orig[idx]) * blend);
        out[op + 1] = Math.round(orig[idx + 1] + (qg - orig[idx + 1]) * blend);
        out[op + 2] = Math.round(orig[idx + 2] + (qb - orig[idx + 2]) * blend);
        out[op + 3] = 255;
      }
    }

    octx.putImageData(outImg, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, boxW, boxH);
    ctx.imageSmoothingEnabled = true;
    this._drawVeil(ctx, boxW, boxH, cur.mask);

    this._statMode.textContent = `Floyd-Steinberg · ${pixelSize}px`;
    this._statDetail.textContent = `${levels} 阶/通道 · 扩散 ${Math.round(diffGain * 100)}%`;
  }
}

if (!customElements.get("dp-ascii-dither")) {
  customElements.define("dp-ascii-dither", DpAsciiDither);
}
