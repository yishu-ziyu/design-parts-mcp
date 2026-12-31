/**
 * <dp-snapcn-motion> — 两段动效：句中小图撑满全屏（scene="portal"）/ 弧形片墙（scene="wall"）
 *
 * 移植自 shadcn-labs/snapcn（https://github.com/shadcn-labs/snapcn，提交 757991e）
 *   registry/snap-cn/portal-intro/index.tsx
 *   registry/snap-cn/reel-wall/index.tsx
 * 时间表、几何参数和缓动沿用原文件；React / Remotion 改写为零依赖原生 Web Component。
 * 占位画面、占位标记和文案为本库自绘自写。
 *
 * MIT License
 *
 * Copyright (c) 2026 Sri Nath (snap-cn)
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

// ── portal：原片 714×402，30fps ─────────────────────────────
const REF = { w: 714, h: 402 };
const PIVOT_X = 345.17, PIVOT_Y = 198.93, CENTRE_A = 357, CENTRE_B = 360.27, BASELINE = 206.46;
const LINE = { size: 26.834, weight: 450, track: -0.01 };
const TITLE = { size: 30.29, weight: 500, track: -0.02, centre: 357.415 };
const BRAND = { size: 38.19, weight: 450, track: -0.03, gap: 3.25, centre: 356.86, drop: 10.74 };
const STAGGER = 6, CHIP_RADIUS = 4.4, FIRST_LINE_TO = 22, SECOND_LINE_TO = 46, OPEN_AT = 49;
const TITLE_FROM = 48, TITLE_TO = 70, MARK_FROM = 71, BRAND_FROM = 73, BRAND_STAGGER = 2;
const MARK_SIZE = 29.22, MARK_REST = 199, MARK_SETTLE = 0.88, BLEED = 1.5, DURATION = 108;
// 原组件到 108 帧结束；库版多停一会儿再淡出重播。
const HOLD_TO = 150, LOOP = 162;

const SCALE = {
  from: -1,
  v: [0.948789, 0.948789, 0.948789, 0.949727, 0.9491, 0.94994, 0.950745, 0.950887, 0.95062, 0.951965, 0.952448, 0.953167, 0.95334, 0.954234, 0.955356, 0.956136, 0.957932, 0.959057, 0.961321, 0.963993, 0.96696, 0.970379, 0.97696, 0.985827, 1.00001, 1.01553, 1.02495, 1.03178, 1.0374, 1.04274, 1.04826, 1.05222, 1.05734, 1.06323, 1.06908, 1.07466, 1.08109, 1.08821, 1.09531, 1.10385, 1.1126, 1.12312, 1.13474, 1.14857, 1.16463, 1.18435, 1.21107, 1.26697],
};
const PAN = {
  from: -1,
  v: [-57, -44.2, -34.069, -25.946, -20.352, -15.946, -12.41, -9.611, -7.358, -5.421, -3.863, -2.598, -1.655, -0.897, -0.338, 0.013, 0.226, 0.236, 0.249, 0.225, 0.19, 0.086, 0.055, -0.045],
};
const WORD_OPACITY = {
  from: -1,
  v: [0, 0.15, 0.317, 0.457, 0.563, 0.642, 0.706, 0.754, 0.804, 0.812, 0.871, 0.888, 0.909, 0.933, 0.949, 0.964, 0.981, 0.996, 0.988, 0.993, 0.994, 0.999, 1, 1],
};
const WORD_RISE = {
  from: -1,
  v: [4.58, 3.907, 3.314, 2.797, 2.348, 1.962, 1.632, 1.354, 1.12, 0.926, 0.764, 0.629, 0.516, 0.418, 0.333, 0.261, 0.2, 0.148, 0.104, 0.066, 0.034, 0.005, 0, 0],
};
const SLOT = {
  from: 23,
  v: [60.732, 65.134, 67.143, 68.482, 69.546, 70.405, 71.05, 71.649, 72.167, 72.54, 72.803, 73.062, 73.292, 73.382, 73.481, 73.663, 74.218, 75.148, 76.582, 78.659, 81.609, 85.948, 92.559, 109.382],
};
const CHIP_W = {
  from: 23,
  v: [44.508, 45.945, 46.76, 47.144, 47.798, 47.894, 48.001, 48.454, 48.466, 48.546, 48.653, 48.693, 48.885, 49.032, 49.904, 51.058, 52.22, 54.09, 56.437, 59.433, 63.447, 69.108, 77.2, 96.579],
};
const CHIP_H = {
  from: 23,
  v: [25.253, 26.036, 26.521, 26.778, 26.907, 27.012, 27.039, 27.174, 27.431, 27.515, 27.597, 27.85, 28.043, 28.097, 28.312, 28.967, 29.719, 30.467, 31.741, 33.415, 35.677, 38.81, 43.202, 54.168],
};
const CHIP_DX = {
  from: 23,
  v: [-0.662, -1.12, -1.266, -1.491, -1.497, -1.626, -1.705, -1.681, -1.744, -1.766, -1.773, -1.828, -1.882, -1.924, -1.888, -1.869, -1.95, -1.931, -2.032, -2.236, -2.339, -2.701, -3.151, -4.166],
};
const CHIP_DY = {
  from: 23,
  v: [0.241, 0.197, 0.166, 0.154, 0.169, 0.179, 0.195, 0.171, 0.192, 0.177, 0.155, 0.17, 0.16, 0.091, 0.078, 0.107, 0.088, 0.081, 0.074, 0.113, 0.045, 0.09, 0.022, 0.055],
};
const CHIP_ZOOM = {
  from: 23,
  v: [1.3053, 1.2221, 1.1553, 1.1025, 1.062, 1.0324, 1.0126, 1.002, 1, 1.0065, 1.0215, 1.045, 1.0777, 1.12, 1.1728, 1.2372, 1.3146, 1.4068, 1.5158, 1.6442, 1.7952, 1.9726, 2.1809, 2.4258],
};
const BG_SCALE = {
  from: 47,
  v: [0.6285, 0.7741, 0.8335, 0.8644, 0.8844, 0.9068, 0.9271, 0.9434, 0.9558, 0.9633, 0.9687, 0.9745, 0.9804, 0.9861, 0.993, 0.9972, 1.0004, 1.0028, 1.0046, 1.0061, 1.0076, 1.0073, 1.0072, 1.0069, 1.0065, 1.0053, 1.0045, 1.0037, 1.0023, 1.0019, 1.0018, 1.0016, 1.0011, 1.001, 1.0009, 1.0006, 1.0004, 1.0001, 1, 1],
};
const BG_X = {
  from: 47,
  v: [18, 13.45, 9.15, 7.91, 6.79, 4.8494, 3.6476, 3.2565, 1.8995, 1.3861, 0.971, 1.751, 1.4813, 1.494, 0.9013, 0.7599, 0.5335, 0.4651, 0.3116, 0.215, 0.12, 0.129, 0.134, 0.143, 0.143, 0.095, 0.092, 0.061, 0.03, 0.028, 0.033, 0.03, 0.039, 0.038, 0.032, 0.024, 0.008, -0.001, -0.002, -0],
};
const BG_Y = {
  from: 47,
  v: [-0.68, -0.7, -0.14, 0.34, 0.36, 0.4344, 0.4116, 0.3287, 0.1941, -0.0261, 0.0106, -0.1763, -0.3804, -0.3697, -0.3417, -0.3645, -0.2931, -0.2826, -0.2109, -0.209, -0.211, -0.19, -0.181, -0.158, -0.115, -0.055, -0.031, 0.01, 0.054, 0.071, 0.065, 0.069, 0.052, 0.044, 0.036, 0.024, 0.025, 0.015, 0.005, -0],
};
const BG_BLUR = {
  from: 47,
  v: [14.91, 15.45, 14.33, 10.26, 6.93, 11.7455, 9.8469, 7.6187, 4.426, 3.187, 1.9011, 1.3233, 0.6, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};
const TITLE_Y = {
  from: 48,
  v: [212.158, 212.105, 212.085, 212.085, 212.085, 212.085, 212.085, 212.085, 212.085, 212.085, 212.043, 211.919, 211.741, 211.499, 211.188, 210.801, 210.33, 209.769, 209.094, 208.213, 207.02, 205.165, 201.343],
};
const LETTER_RISE = {
  from: 0,
  v: [2.104, 1.661, 1.283, 0.964, 0.7, 0.486, 0.317, 0.187, 0.091, 0.026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};
const LETTER_OPACITY = {
  from: 0,
  v: [0.372, 0.53, 0.64, 0.722, 0.791, 0.851, 0.892, 0.927, 0.953, 0.97, 0.981, 0.988, 0.995, 0.998, 0.998, 0.995, 0.997, 1, 1, 1, 1, 0.999, 0.995],
};
const MARK_Y = {
  from: 71,
  v: [204.337, 203.041, 202.271, 201.782, 201.431, 201.121, 200.837, 200.584, 200.368, 200.191, 200.046, 199.925, 199.819, 199.717, 199.612, 199.494],
};
const MARK_OPACITY = {
  from: 71,
  v: [0.642, 0.845, 0.916, 0.949, 0.975, 0.987, 0.998, 0.998, 0.997, 0.997, 1, 1, 1, 0.999, 1, 1],
};
const BRAND_RISE = {
  from: 0,
  v: [3.059, 2.205, 1.602, 1.188, 0.904, 0.693, 0.528, 0.388, 0.255, 0.13, 0.02, 0, 0, 0],
};
const OPENING = {
  47: [108.9, 50.8, 637.35, 347.11, 13.1],
  48: [38.69, 14.06, 698.6, 383.87, 15.9],
};

const at = (t, x) => {
  const n = t.v.length, i = x - t.from;
  if (i <= 0) return t.v[0];
  if (i >= n - 1) return t.v[n - 1];
  const i0 = Math.floor(i), a = t.v[i0];
  return a + (t.v[i0 + 1] - a) * (i - i0);
};

// ── wall：原片 716×398，24fps，一拍二 ───────────────────────
const CARD = { w: 201.92, h: 349.09 };
const RING_R = 1837.36, PERSPECTIVE = 446.54, PITCH = 0.1328, ORIGIN = { x: 356.76, y: 197.99 };
const CRUISE_AT = 52;

function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < x) lo = m; else hi = m; }
    return f(y1, y2, (lo + hi) / 2);
  };
}
const curve = bezier(0.344, 0.0049, 0.7833, 1.3384);
const easeTurn = (step) => -0.0497 + (-0.2656 + 0.0497) * curve(Math.min(1, Math.max(0, step / 67.8)));
const CRUISE = easeTurn(CRUISE_AT) - easeTurn(CRUISE_AT - 1);
const wallTurn = (step) => step <= CRUISE_AT ? easeTurn(step) : easeTurn(CRUISE_AT) + (step - CRUISE_AT) * CRUISE;
const veil = (f) => f >= 9 ? 0 : 0.142 * (1 - Math.max(f, 0) / 9) ** 3.7;
const onTwos = (f) => f < 1 ? 0 : Math.floor((f - 1) / 2) * 2 + 1;

// ── 自绘占位画面（不含任何外部素材）────────────────────────
function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

function gradient(g, h, stops) {
  const l = g.createLinearGradient(0, 0, 0, h);
  stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c));
  return l;
}

function glow(g, x, y, rx, ry, color, alpha) {
  g.save(); g.translate(x, y); g.scale(rx, ry);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  r.addColorStop(0, "rgba(" + color + "," + alpha + ")");
  r.addColorStop(1, "rgba(" + color + ",0)");
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
}

let skyURL;
function sky() {
  if (skyURL) return skyURL;
  const [c, g] = canvas(1280, 720), rnd = seeded(7);
  g.fillStyle = gradient(g, 720, ["#8295b1", "#9aa9bd", "#b9b6b8", "#c7b4ab"]);
  g.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 420; i++) {
    const band = rnd(), y = 130 + band * 520 + (rnd() - 0.5) * 90;
    const x = rnd() * 1500 - 110;
    const warm = band > 0.45;
    glow(g, x, y - x * 0.07, 40 + rnd() * 150, 8 + rnd() * 34, warm ? "226,196,180" : "208,212,222", 0.05 + rnd() * 0.13);
  }
  glow(g, 220, 620, 520, 190, "232,188,160", 0.34);
  glow(g, 1100, 80, 520, 260, "104,128,166", 0.4);
  return (skyURL = c.toDataURL("image/jpeg", 0.92));
}

const CAPTIONS = ["日落之前", "开灯", "潮水", "晚高峰", "午后两点", "单曲循环"];
let artURLs;
function art() {
  if (artURLs) return artURLs;
  const W = 404, H = 698;
  const paint = [
    (g) => { // 晚霞与远山
      g.fillStyle = gradient(g, H, ["#2b2350", "#a6485f", "#f0975a", "#f6c98a"]); g.fillRect(0, 0, W, H);
      glow(g, 250, 330, 190, 190, "255,214,150", 0.8);
      g.fillStyle = "#ffe3b4"; g.beginPath(); g.arc(250, 340, 62, 0, 7); g.fill();
      [["#6c3550", 430, 46], ["#43243f", 500, 62], ["#1f142a", 580, 40]].forEach(([col, y, a], i) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 4) g.lineTo(x, y + Math.sin(x / (58 + i * 17) + i * 2.1) * a);
        g.lineTo(W, H); g.fill();
      });
    },
    (g) => { // 台灯
      g.fillStyle = gradient(g, H, ["#140f0d", "#3a251a", "#1a110d"]); g.fillRect(0, 0, W, H);
      glow(g, 200, 330, 300, 330, "255,176,92", 0.75);
      g.fillStyle = "#1d1410"; g.fillRect(0, 520, W, H - 520);
      glow(g, 200, 522, 190, 40, "255,190,110", 0.7);
      g.strokeStyle = "#0f0a08"; g.lineWidth = 10; g.beginPath(); g.moveTo(200, 520); g.lineTo(200, 300); g.stroke();
      g.fillStyle = "#e9a35c"; g.beginPath(); g.moveTo(152, 210); g.lineTo(248, 210); g.lineTo(292, 312); g.lineTo(108, 312); g.fill();
    },
    (g) => { // 海面
      g.fillStyle = gradient(g, H, ["#b9d6de", "#e9e4d6"]); g.fillRect(0, 0, W, H);
      g.fillStyle = gradient(g, H, ["#1f6f80", "#1f6f80", "#2a7f8c", "#0c3442"]); g.fillRect(0, 290, W, H - 290);
      const rnd = seeded(31);
      for (let i = 0; i < 240; i++) { const t = rnd(); glow(g, rnd() * W, 296 + t * t * 390, 6 + t * 46, 1 + t * 4, "226,244,238", 0.25 + rnd() * 0.45); }
    },
    (g) => { // 城市夜窗
      g.fillStyle = gradient(g, H, ["#0b1026", "#27315a", "#6a4a6e"]); g.fillRect(0, 0, W, H);
      const rnd = seeded(53);
      for (let x = -10; x < W; ) {
        const w = 44 + rnd() * 56, top = 200 + rnd() * 250;
        g.fillStyle = "#0d0f1c"; g.fillRect(x, top, w, H - top);
        for (let yy = top + 14; yy < H - 10; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 17) {
          if (rnd() > 0.62) { g.fillStyle = rnd() > 0.3 ? "#ffd58a" : "#9fd0ff"; g.fillRect(xx, yy, 8, 11); }
        }
        x += w + 4;
      }
    },
    (g) => { // 墙上的叶影
      g.fillStyle = gradient(g, H, ["#efe2cb", "#d9bd97"]); g.fillRect(0, 0, W, H);
      g.save(); g.filter = "blur(7px)"; g.fillStyle = "rgba(92,66,40,.34)";
      const rnd = seeded(91);
      for (let i = 0; i < 70; i++) {
        g.save(); g.translate(120 + rnd() * 330, rnd() * 470); g.rotate(rnd() * 6.28);
        g.beginPath(); g.ellipse(0, 0, 40 + rnd() * 26, 13 + rnd() * 8, 0, 0, 7); g.fill(); g.restore();
      }
      g.restore();
      g.fillStyle = "#8d5d3e"; g.fillRect(0, 590, W, 108);
    },
    (g) => { // 唱片
      g.fillStyle = gradient(g, H, ["#c4532f", "#7c2b25"]); g.fillRect(0, 0, W, H);
      g.fillStyle = "#171312"; g.beginPath(); g.arc(202, 320, 160, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = 1.5;
      for (let r = 66; r < 154; r += 7) { g.beginPath(); g.arc(202, 320, r, 0, 7); g.stroke(); }
      glow(g, 140, 250, 110, 110, "255,240,220", 0.14);
      g.fillStyle = "#f1c27b"; g.beginPath(); g.arc(202, 320, 52, 0, 7); g.fill();
      g.fillStyle = "#171312"; g.beginPath(); g.arc(202, 320, 6, 0, 7); g.fill();
    },
  ];
  return (artURLs = paint.map((p, i) => {
    const [c, g] = canvas(W, H);
    p(g);
    g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 14;
    g.fillStyle = "#fff"; g.textAlign = "center";
    g.font = '600 30px -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif';
    g.fillText(CAPTIONS[i], W / 2, 628);
    return c.toDataURL("image/jpeg", 0.9);
  }));
}

const NS = "http://www.w3.org/2000/svg";
const MARK_PATH = "M2 6a4 4 0 0 1 4-4h13a11 11 0 0 1 11 11v13a4 4 0 0 1-4 4H13A11 11 0 0 1 2 19Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z";

const STYLES = `
:host {
  display: block; width: 100%; max-width: 760px; min-width: 0;
  --sm-bg: var(--dp-surface, #fbfaf7);
  --sm-ink: var(--dp-ink, #1c1a18);
  --sm-wall: var(--dp-wall-bg, #0e0e0e);
  --sm-card: var(--dp-card, #1a1a1a);
  --sm-overlay: var(--dp-overlay, #ffffff);
  --sm-line: var(--dp-line, rgba(40, 30, 20, .1));
  --sm-accent: var(--dp-accent, #c9713d);
  --sm-radius: var(--dp-radius, 14px);
  --sm-font: var(--dp-font, "Geist", "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
}
:host([hidden]) { display: none; }
:host([theme="dark"]) {
  --sm-bg: var(--dp-surface, #141311);
  --sm-ink: var(--dp-ink, #f3efe9);
  --sm-line: var(--dp-line, rgba(255, 245, 235, .11));
  --sm-accent: var(--dp-accent, #e59a66);
}
* { box-sizing: border-box; }
.frame {
  position: relative; overflow: hidden; width: 100%; aspect-ratio: 16 / 9; isolation: isolate;
  border-radius: var(--sm-radius); background: var(--sm-bg);
  box-shadow: 0 0 0 1px var(--sm-line);
}
:host([scene="wall"]) .frame { background: var(--sm-wall); }
.stage { position: absolute; left: 0; top: 0; width: 714px; height: 402px; transform-origin: 0 0; }
.layer { position: absolute; inset: 0; }
.chip, .open { position: absolute; overflow: hidden; display: none; }
.chip img { width: 100%; height: 100%; object-fit: cover; display: block; }
.back { position: absolute; }
.back img { width: 100%; height: 100%; object-fit: cover; display: block; }
svg.type { position: absolute; inset: 0; overflow: visible; font-family: var(--sm-font); text-rendering: geometricPrecision; }
.ink { fill: var(--sm-ink); }
.over { fill: var(--sm-overlay); }
.wall { position: absolute; left: 0; top: 0; width: 716px; height: 398px; }
.shade { position: absolute; inset: 0; background: radial-gradient(ellipse 60% 75% at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,.45) 70%, rgba(0,0,0,.92) 100%); }
.card { position: absolute; overflow: hidden; background: var(--sm-card); }
.card > * { width: 100%; height: 100%; object-fit: cover; display: block; max-width: none; }
.veil { position: absolute; inset: 0; background: #000; pointer-events: none; }
button {
  position: absolute; right: 10px; bottom: 10px; z-index: 2; width: 30px; height: 30px; padding: 0;
  display: grid; place-items: center; border: 0; border-radius: 999px; cursor: pointer;
  color: #fff; background: rgba(20, 16, 12, .42); opacity: .72;
  transition: opacity .16s ease-out, transform .16s cubic-bezier(.22, 1, .36, 1);
}
button:active { transform: scale(.94); }
button:focus-visible { opacity: 1; outline: 2px solid var(--sm-accent); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) { button:hover { opacity: 1; } }
:host([reduced-motion]) button, :host([frame]) button { display: none; }
@media (prefers-reduced-motion: reduce) { button { display: none; } }
slot { display: none; }
`;

class DpSnapcnMotion extends HTMLElement {
  static get observedAttributes() {
    return ["scene", "theme", "speed", "paused", "frame", "reduced-motion", "lead", "trail", "heading", "brand", "image"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._t = 0;
    this._last = 0;
    this._raf = 0;
    this._visible = true;
    this._tick = this._tick.bind(this);
  }

  connectedCallback() {
    this._mq = matchMedia("(prefers-reduced-motion: reduce)");
    this._onMq = () => this._sync();
    this._mq.addEventListener("change", this._onMq);
    this._build();
    this._ro = new ResizeObserver(() => this._fit());
    this._ro.observe(this);
    this._io = new IntersectionObserver(([e]) => { this._visible = e.isIntersecting; this._sync(); });
    this._io.observe(this);
    document.fonts?.ready.then(() => { if (this.isConnected) { this._metrics = null; this._draw(); } });
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._ro?.disconnect();
    this._io?.disconnect();
    this._mq?.removeEventListener("change", this._onMq);
  }

  attributeChangedCallback(name, old, value) {
    if (!this._frame || old === value) return;
    if (name === "scene") { this._t = 0; this._build(); }
    else if (name === "paused") this._sync();
    else if (name === "frame" || name === "reduced-motion") this._sync();
    else if (name === "speed") return;
    else if (name === "theme") this._draw();
    else this._build();
  }

  get scene() { return this.getAttribute("scene") === "wall" ? "wall" : "portal"; }
  get reduced() { return this.hasAttribute("reduced-motion") || !!this._mq?.matches; }

  /** 从头播放。 */
  replay() { this._t = 0; this.removeAttribute("paused"); this.removeAttribute("frame"); this._sync(); }

  _build() {
    const root = this.shadowRoot, wall = this.scene === "wall";
    this._metrics = null;
    root.innerHTML = "<style>" + STYLES + "</style>" +
      '<div class="frame" part="frame" role="img"><div class="stage" aria-hidden="true"></div></div>';
    this._frame = root.querySelector(".frame");
    this._stage = root.querySelector(".stage");
    this._button = document.createElement("button");
    this._button.type = "button";
    this._button.addEventListener("click", () => this.toggleAttribute("paused"));
    this._frame.after(this._button);
    const holder = document.createElement("div");
    holder.style.position = "relative";
    this._frame.replaceWith(holder);
    holder.append(this._frame, this._button);
    wall ? this._buildWall() : this._buildPortal();
    this._frame.setAttribute("aria-label", this.getAttribute("label") || (wall
      ? "一圈竖版画面组成的弧形墙，缓缓转动"
      : [this._lead, this._trail].join(" ") + "。句中小图放大铺满画面，依次出现 " + this._heading + " 与 " + this._brand));
    this._fit();
    this._sync();
  }

  _buildPortal() {
    this._lead = this.getAttribute("lead") ?? "your launch video";
    this._trail = this.getAttribute("trail") ?? "in code";
    this._heading = this.getAttribute("heading") ?? "Introducing";
    this._brand = this.getAttribute("brand") ?? "yourbrand";
    const image = this.getAttribute("image") || sky();
    this._stage.innerHTML =
      '<div class="layer scene"><div class="chip"><img alt=""></div>' +
      '<div class="open"><div class="back"><img alt=""></div></div>' +
      '<svg class="type" viewBox="0 0 714 402" width="714" height="402"></svg></div>';
    const q = (s) => this._stage.querySelector(s);
    this._el = { scene: q(".scene"), chip: q(".chip"), chipImg: q(".chip img"), open: q(".open"), back: q(".back"), type: q("svg") };
    this._el.chipImg.src = image;
    q(".back img").src = image;
  }

  _buildWall() {
    const slotted = [...this.querySelectorAll(":scope > img, :scope > video")];
    this._media = slotted.length ? slotted : art().map((src) => Object.assign(new Image(), { src, alt: "" }));
    this._stage.style.width = "716px";
    this._stage.innerHTML = '<div class="wall"><div class="shade"></div></div><div class="veil"></div>';
    const wall = this._stage.firstChild;
    wall.style.perspective = PERSPECTIVE + "px";
    wall.style.perspectiveOrigin = ORIGIN.x + "px " + ORIGIN.y + "px";
    this._cards = Array.from({ length: 10 }, () => {
      const d = document.createElement("div");
      d.className = "card";
      Object.assign(d.style, { left: ORIGIN.x - CARD.w / 2 + "px", top: ORIGIN.y - CARD.h / 2 + "px", width: CARD.w + "px", height: CARD.h + "px" });
      wall.append(d);
      return d;
    });
    this._veil = this._stage.querySelector(".veil");
  }

  _fit() {
    if (!this._frame) return;
    const w = this._frame.clientWidth, h = this._frame.clientHeight;
    if (!w) return;
    const rw = this.scene === "wall" ? 716 : REF.w, rh = this.scene === "wall" ? 398 : REF.h;
    const k = Math.max(w / rw, h / rh);
    this._stage.style.transform = "translate(" + (w - rw * k) / 2 + "px," + (h - rh * k) / 2 + "px) scale(" + k + ")";
  }

  _sync() {
    if (!this._frame) return;
    const paused = this.hasAttribute("paused");
    const still = this.reduced || this.hasAttribute("frame");
    this._button.setAttribute("aria-label", paused ? "播放动效" : "暂停动效");
    this._button.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="' +
      (paused ? "M3 1.5 10.5 6 3 10.5Z" : "M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z") + '"/></svg>';
    this._draw();
    const run = !paused && !still && this._visible && this.isConnected;
    for (const v of this.shadowRoot.querySelectorAll("video")) {
      v.muted = true; v.loop = true; v.playsInline = true;
      run ? v.play().catch(() => {}) : v.pause();
    }
    if (run && !this._raf) { this._last = 0; this._raf = requestAnimationFrame(this._tick); }
    if (!run) { cancelAnimationFrame(this._raf); this._raf = 0; }
  }

  _tick(now) {
    if (this._last) this._t += Math.min(0.1, (now - this._last) / 1000) * (Number(this.getAttribute("speed")) || 1);
    this._last = now;
    this._draw();
    this._raf = requestAnimationFrame(this._tick);
  }

  _draw() {
    if (!this._frame) return;
    const fixed = this.hasAttribute("frame") ? Number(this.getAttribute("frame")) || 0 : null;
    if (this.scene === "wall") {
      this._drawWall(fixed ?? (this.reduced ? 60 : this._t * 24));
    } else {
      let f = fixed ?? (this.reduced ? DURATION - 1 : this._t * 30);
      let fade = 1;
      if (fixed === null && !this.reduced) {
        if (this.getAttribute("loop") === "false") f = Math.min(f, HOLD_TO);
        else {
          f %= LOOP;
          if (f > HOLD_TO) fade = 1 - (f - HOLD_TO) / (LOOP - HOLD_TO);
        }
      }
      this._el.scene.style.opacity = fade;
      this._drawPortal(f);
    }
  }

  _drawWall(frame) {
    const held = onTwos(Math.floor(frame));
    const theta = wallTurn((held + 1) / 2);
    const first = Math.floor((-theta - 0.6) / PITCH);
    const n = this._media.length;
    for (let i = 0; i < 10; i++) {
      const k = first + i, el = this._cards[((k % 10) + 10) % 10];
      const m = ((k % n) + n) % n;
      if (el.dataset.media !== String(m)) {
        el.dataset.media = String(m);
        const node = this._media[m].cloneNode(true);
        node.removeAttribute("slot");
        if (node.tagName === "VIDEO") { node.muted = true; node.loop = true; if (this._raf) node.play().catch(() => {}); }
        el.replaceChildren(node);
      }
      el.style.transform = "translateZ(" + -RING_R + "px) rotateY(" + (theta + k * PITCH) + "rad) translateZ(" + RING_R + "px)";
    }
    this._veil.style.opacity = this.reduced ? 0 : veil(frame);
  }

  _measure() {
    const family = getComputedStyle(this._el.type).fontFamily;
    const ctx = document.createElement("canvas").getContext("2d");
    const width = (text, f) => {
      ctx.font = f.weight + " " + f.size + "px " + family;
      return ctx.measureText(text).width + f.track * f.size * text.length;
    };
    const line = (text) => {
      const words = text.split(/\s+/).filter(Boolean);
      let used = "";
      const starts = words.map((w) => { const x = width(used, LINE); used += w + " "; return x; });
      return { words, starts, width: width(words.join(" "), LINE), withSpace: width(used, LINE) };
    };
    const chars = (text, f) => ({ width: width(text, f), chars: [...text].map((c, i, a) => ({ c, x: width(a.slice(0, i).join(""), f) })) });
    return { lead: line(this._lead), trail: line(this._trail), title: chars(this._heading, TITLE), brand: chars(this._brand, BRAND) };
  }

  _drawPortal(frame) {
    const { chip, chipImg, open, back, type: svg } = this._el;
    const family = getComputedStyle(svg).fontFamily;
    if (this._metrics?.family !== family) this._metrics = { family, ...this._measure() };
    const type = this._metrics;
    const r = frame - 1;
    const s = at(SCALE, Math.min(r, SECOND_LINE_TO));
    const toX = (x) => PIVOT_X + s * (x - PIVOT_X);
    const toY = (y) => PIVOT_Y + s * (y - PIVOT_Y);
    let used = 0;
    const text = (str, x, y, f, scale, cls, opacity) => {
      let t = svg.querySelectorAll("text")[used];
      if (!t) t = svg.appendChild(document.createElementNS(NS, "text"));
      used++;
      t.textContent = str;
      t.setAttribute("x", x);
      t.setAttribute("y", y);
      t.setAttribute("font-size", f.size * scale);
      t.setAttribute("font-weight", f.weight);
      t.setAttribute("letter-spacing", f.track * f.size * scale);
      t.setAttribute("class", cls);
      t.setAttribute("opacity", opacity);
      t.style.display = "";
    };

    chip.style.display = "none";
    if (r < FIRST_LINE_TO + 0.5) {
      const l = type.lead, x0 = CENTRE_A - l.withSpace / 2 + at(PAN, r);
      l.words.forEach((w, i) => {
        const k = r - STAGGER * i;
        if (k >= WORD_OPACITY.from) text(w, toX(x0 + l.starts[i]), toY(BASELINE + at(WORD_RISE, k)), LINE, s, "ink", at(WORD_OPACITY, k));
      });
    } else if (r < SECOND_LINE_TO + 0.5) {
      const l = type.lead, t = type.trail, slot = at(SLOT, r);
      const x0 = CENTRE_B - (l.withSpace + slot + t.width) / 2;
      const slotAt = x0 + l.withSpace;
      l.words.forEach((w, i) => text(w, toX(x0 + l.starts[i]), toY(BASELINE), LINE, s, "ink", 1));
      t.words.forEach((w, i) => text(w, toX(slotAt + slot + t.starts[i]), toY(BASELINE), LINE, s, "ink", 1));
      const cw = at(CHIP_W, r) * s, ch = at(CHIP_H, r) * s;
      Object.assign(chip.style, {
        display: "block", width: cw + "px", height: ch + "px", borderRadius: CHIP_RADIUS * s + "px",
        left: toX(slotAt + slot / 2 + at(CHIP_DX, r)) - cw / 2 + "px",
        top: toY(PIVOT_Y + at(CHIP_DY, r)) - ch / 2 + "px",
      });
      chipImg.style.transform = "scale(" + at(CHIP_ZOOM, r) + ")";
    }

    open.style.display = "none";
    if (r >= SECOND_LINE_TO + 0.5) {
      const o = OPENING[Math.round(r)];
      const [l, t, right, bottom, rad] = o && r < OPEN_AT - 0.5 ? o : [0, 0, REF.w, REF.h, 0];
      Object.assign(open.style, { display: "block", left: l + "px", top: t + "px", width: right - l + "px", height: bottom - t + "px", borderRadius: rad + "px" });
      const blur = at(BG_BLUR, r);
      Object.assign(back.style, {
        left: -l - (REF.w * (BLEED - 1)) / 2 + "px",
        top: -t - (REF.h * (BLEED - 1)) / 2 + "px",
        width: REF.w * BLEED + "px",
        height: REF.h * BLEED + "px",
        transform: "translate(" + at(BG_X, r) + "px," + at(BG_Y, r) + "px) scale(" + at(BG_SCALE, r) + ")",
        filter: blur > 0.05 ? "blur(" + blur + "px)" : "none",
      });
    }

    if (r >= TITLE_FROM && r < TITLE_TO + 0.5) {
      const x0 = TITLE.centre - type.title.width / 2, base = at(TITLE_Y, r);
      type.title.chars.forEach(({ c, x }, i) => {
        const k = r - TITLE_FROM - i;
        if (k >= 0 && c !== " ") text(c, x0 + x, base + at(LETTER_RISE, k), TITLE, 1, "over", at(LETTER_OPACITY, k));
      });
    }

    let mark = svg.querySelector("path");
    if (!mark) {
      mark = svg.appendChild(document.createElementNS(NS, "path"));
      mark.setAttribute("d", MARK_PATH);
      mark.setAttribute("fill-rule", "evenodd");
      mark.setAttribute("class", "over");
    }
    mark.style.display = "none";
    if (r >= MARK_FROM) {
      const last = MARK_Y.from + MARK_Y.v.length - 1;
      const y = r <= last ? at(MARK_Y, r) : MARK_REST + (at(MARK_Y, last) - MARK_REST) * MARK_SETTLE ** (r - last);
      const left = BRAND.centre - (MARK_SIZE + BRAND.gap + type.brand.width) / 2;
      mark.style.display = "";
      mark.setAttribute("transform", "translate(" + left + " " + (y - MARK_SIZE / 2) + ") scale(" + MARK_SIZE / 32 + ")");
      mark.setAttribute("opacity", at(MARK_OPACITY, r));
      type.brand.chars.forEach(({ c, x }, i) => {
        const k = r - BRAND_FROM - BRAND_STAGGER * i;
        if (k >= 0 && c !== " ") text(c, left + MARK_SIZE + BRAND.gap + x, y + BRAND.drop + at(BRAND_RISE, k), BRAND, 1, "over", 1);
      });
    }

    const all = svg.querySelectorAll("text");
    for (let i = used; i < all.length; i++) all[i].style.display = "none";
  }
}

if (!customElements.get("dp-snapcn-motion")) customElements.define("dp-snapcn-motion", DpSnapcnMotion);
