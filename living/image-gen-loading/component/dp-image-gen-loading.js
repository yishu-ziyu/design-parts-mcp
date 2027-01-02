/**
 * <dp-image-gen-loading> · AI 生图点阵等待与光学显影
 * 交互与光学机制参考 Vibe Design Tips 024（https://vibedesign.tips/024-image-loading/，作者 @Kubai087）。
 * 组件源码、WebGL2 着色器、Canvas 2D 回退渲染、三幅程序化插画与示例文案均由本库原创自写，零外部依赖与外链图片。
 *
 * 属性：
 *   pattern("fbm"|"ripple"|"helix"|"grain"|"spiral"|"warp"|"plasma"|"band"|"snow")
 *   reveal("halftone"|"denoise"|"fisheye"|"unzip"|"spiral"|"dissolve"|"interference"|"stream"|"cell")
 *   aspect("4:3"|"1:1"|"3:4"|"16:9")  wait(ms)  reveal-duration(ms)
 *   scene("0"|"1"|"2")  locale("zh"|"en")  theme("light"|"dark")  reduced-motion
 *   controls("full"|"compact"|"none")
 * 方法：replay()  regenerate()  pause()  resume()  seek(p)  simulateError()
 * 事件：dp-phase-change  dp-complete  dp-config-change
 */

const PATTERNS = [
  { id: "fbm", zh: "fBm 呼吸", en: "fBm breath", pair: "halftone", defaults: { revealMs: 1600, zoom: 8, blur: 30, bend: 8 } },
  { id: "grain", zh: "静态颗粒", en: "Static grain", pair: "denoise", defaults: { pitch: 16, dot: 13, revealMs: 1800, zoom: 12, blur: 30, dispersion: 25, bend: 8 } },
  { id: "ripple", zh: "水波涟漪", en: "Ripple", pair: "fisheye", defaults: { breathing: 90, revealMs: 1600, zoom: 6, dispersion: 35 } },
  { id: "helix", zh: "双螺旋", en: "Double helix", pair: "unzip", defaults: { pitch: 18, breathing: 110, dispersion: 25 } },
  { id: "spiral", zh: "螺旋臂", en: "Spiral arms", pair: "spiral", defaults: { breathing: 120, revealMs: 1500, dispersion: 35 } },
  { id: "warp", zh: "烟雾域扭", en: "Domain warp", pair: "dissolve", defaults: { scale: 220, breathing: 120, revealMs: 1600, blur: 70 } },
  { id: "plasma", zh: "正弦等离子", en: "Sine plasma", pair: "interference", defaults: { scale: 200, revealMs: 1600 } },
  { id: "band", zh: "斜向光带", en: "Light band", pair: "stream", defaults: { breathing: 110, revealMs: 1300, zoom: 8, bend: 8 } },
  { id: "snow", zh: "六角雪花", en: "Snowflakes", pair: "cell", defaults: { pitch: 15, dot: 14, revealMs: 1800, dispersion: 35, bend: 8 } },
];

const REVEALS = [
  { id: "halftone", zh: "半调生长", en: "Halftone grow", shock: true },
  { id: "denoise", zh: "逆向去噪", en: "Denoise", shock: true },
  { id: "fisheye", zh: "鱼眼透镜", en: "Fisheye lens", shock: false },
  { id: "unzip", zh: "波纹拉开", en: "Unzip", shock: false },
  { id: "spiral", zh: "螺旋扫入", en: "Spiral wipe", shock: false },
  { id: "dissolve", zh: "噪点溶解", en: "Noise dissolve", shock: false },
  { id: "interference", zh: "干涉波纹", en: "Interference", shock: false },
  { id: "stream", zh: "自上流式", en: "Top-down stream", shock: false },
  { id: "cell", zh: "晶格绽放", en: "Cell bloom", shock: true },
];

const BASE_PARAMS = {
  breathing: 100,
  revealMs: 1400,
  pitch: 20,
  dot: 15,
  scale: 180,
  zoom: 10,
  blur: 50,
  dispersion: 30,
  bend: 6,
  edgeGlow: 30,
  dotGlow: 40,
};

const ASPECTS = {
  "4:3": { w: 4, h: 3, cw: 720, ch: 540 },
  "1:1": { w: 1, h: 1, cw: 640, ch: 640 },
  "3:4": { w: 3, h: 4, cw: 540, ch: 720 },
  "16:9": { w: 16, h: 9, cw: 768, ch: 432 },
};

const WAIT_PRESETS = [200, 1400, 2200, 3400];

const SCENES = [
  { id: 0, zh: "玻璃温室 · 晨雾蕨影", en: "Glasshouse Mist & Ferns" },
  { id: 1, zh: "陶土光庭 · 午后拱影", en: "Terracotta Arched Courtyard" },
  { id: 2, zh: "穹顶天文台 · 暮色星环", en: "Twilight Geodesic Observatory" },
];

const COPY = {
  zh: {
    draft: "构图采样中…",
    refine: "逐层去噪细化…",
    reveal: "清晰落定中…",
    done: "已生成",
    fast: "缓存直出",
    error: "生图请求中断，点阵已停在当前帧",
    retry: "重新尝试",
    regen: "重新生成",
    pause: "暂停观察",
    resume: "继续播放",
    tune: "光学调参",
    reset: "恢复默认",
    failTest: "模拟失败",
    stageDraft: "点阵呼吸",
    stageRefine: "去噪细化",
    stageDone: "清晰落定",
    aspect: "画幅",
    wait: "等待",
    pattern: "点阵",
    revealLbl: "显影",
    pausedTag: "已暂停 · 拖动滑轨观察任意中间态",
    fastHint: "≤300ms 跳过点阵直接淡入",
    scrubAria: "生图阶段进度滑轨",
    sliders: [
      ["waitMs", "等待时长", 200, 4500, 100, "ms"],
      ["revealMs", "显影时长", 400, 3000, 50, "ms"],
      ["breathing", "呼吸速率", 0, 300, 5, "%"],
      ["pitch", "点阵间距", 12, 34, 1, "px"],
      ["bend", "边缘折射", 0, 20, 1, "px"],
      ["dispersion", "色散强度", 0, 100, 5, "%"],
    ],
  },
  en: {
    draft: "Making the first draft…",
    refine: "Refining the details…",
    reveal: "Settling sharp…",
    done: "Done",
    fast: "Instant ready",
    error: "Generation interrupted; dots held in place",
    retry: "Retry",
    regen: "Regenerate",
    pause: "Pause",
    resume: "Resume",
    tune: "Optics",
    reset: "Reset",
    failTest: "Simulate error",
    stageDraft: "Dot wait",
    stageRefine: "Denoise",
    stageDone: "Settled",
    aspect: "Ratio",
    wait: "Wait",
    pattern: "Pattern",
    revealLbl: "Reveal",
    pausedTag: "Paused · drag timeline to inspect any frame",
    fastHint: "≤300ms skips dots & crossfades",
    scrubAria: "Generation phase timeline",
    sliders: [
      ["waitMs", "Wait time", 200, 4500, 100, "ms"],
      ["revealMs", "Reveal time", 400, 3000, 50, "ms"],
      ["breathing", "Breathing", 0, 300, 5, "%"],
      ["pitch", "Dot pitch", 12, 34, 1, "px"],
      ["bend", "Edge bend", 0, 20, 1, "px"],
      ["dispersion", "Dispersion", 0, 100, 5, "%"],
    ],
  },
};

const ICON = {
  regen: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.35-3.42M13 2.75v2.75h-2.75"/></svg>',
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3.2" width="2.8" height="9.6" rx="1" class="fill"/><rect x="9.2" y="3.2" width="2.8" height="9.6" rx="1" class="fill"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.6 3.4l8 4.6-8 4.6z" class="fill"/></svg>',
  sliders: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/><circle cx="5.5" cy="4.5" r="1.4" class="knob"/><circle cx="10.5" cy="8" r="1.4" class="knob"/><circle cx="7" cy="11.5" r="1.4" class="knob"/></svg>',
  reset: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 5.2A4.6 4.6 0 1 1 3.4 8M3.3 2.8v2.8h2.8"/></svg>',
  alert: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.4L14 13H2L8 2.4z"/><path d="M8 6.4v3.2M8 11.2h.01"/></svg>',
};

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/** cubic-bezier(0.16, 1, 0.3, 1) — fast in, long settle */
function easeReveal(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const x1 = 0.16, y1 = 1.0, x2 = 0.3, y2 = 1.0;
  let t = x;
  for (let i = 0; i < 6; i++) {
    const mt = 1 - t;
    const bx = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t;
    const dx = 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(dx) < 1e-5) break;
    t = clamp(t - (bx - x) / dx, 0, 1);
  }
  const mt = 1 - t;
  return clamp(3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t, 0, 1);
}

function parseRgb(str, fallback) {
  if (!str) return fallback;
  const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
  if (!m) return fallback;
  return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
}

// ---------- 原创程序化三幅插画（离屏 Canvas 绘制，零外链图片） ----------

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addFineGrain(ctx, w, h, seed, alpha = 0.035) {
  const rand = mulberry32(seed);
  const gCanvas = document.createElement("canvas");
  const gw = Math.min(256, w);
  const gh = Math.min(256, h);
  gCanvas.width = gw;
  gCanvas.height = gh;
  const gctx = gCanvas.getContext("2d");
  const img = gctx.createImageData(gw, gh);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(rand() * 255);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = Math.floor(alpha * 255);
  }
  gctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  const pat = ctx.createPattern(gCanvas, "repeat");
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function drawFernFrond(ctx, x, y, len, angle, spread, color, highlight) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, len * 0.015);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -spread * 0.22, len, -spread * 0.08);
  ctx.stroke();

  const pairs = 15;
  for (let i = 2; i <= pairs; i++) {
    const t = i / pairs;
    const px = len * t;
    const py = -spread * 0.22 * 2 * (1 - t) * t - spread * 0.08 * t * t;
    const leafLen = Math.sin(t * Math.PI) * len * 0.23 + len * 0.03;
    const leafW = Math.max(2.5, leafLen * 0.24);
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(dir * (0.95 - t * 0.32));
      ctx.fillStyle = dir === -1 ? highlight : color;
      ctx.beginPath();
      ctx.ellipse(leafLen * 0.5, 0, leafLen * 0.52, leafW, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawConservatory(ctx, w, h) {
  const rand = mulberry32(1024);
  // 晨雾天光底色
  const bg = ctx.createLinearGradient(0, 0, w * 0.85, h);
  bg.addColorStop(0, "#e6efe8");
  bg.addColorStop(0.32, "#bfd5c9");
  bg.addColorStop(0.68, "#4c7468");
  bg.addColorStop(1, "#17312c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 顶部柔和暖光晕
  const sun = ctx.createRadialGradient(w * 0.72, h * 0.16, 8, w * 0.72, h * 0.16, Math.max(w, h) * 0.72);
  sun.addColorStop(0, "rgba(255, 247, 224, 0.92)");
  sun.addColorStop(0.3, "rgba(242, 226, 186, 0.45)");
  sun.addColorStop(0.7, "rgba(118, 168, 152, 0.12)");
  sun.addColorStop(1, "rgba(20, 44, 39, 0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // 玻璃温室铁艺拱顶
  ctx.save();
  const cx = w * 0.5;
  const archBaseY = h * 0.62;
  const archR = Math.min(w * 0.44, h * 0.5);
  ctx.strokeStyle = "rgba(31, 58, 52, 0.36)";
  ctx.lineWidth = Math.max(2, w * 0.005);
  for (let i = 0; i < 4; i++) {
    const r = archR * (1 - i * 0.16);
    ctx.beginPath();
    ctx.arc(cx, archBaseY - i * h * 0.015, r, Math.PI, 0);
    ctx.stroke();
  }
  // 放射状玻璃窗肋
  ctx.lineWidth = Math.max(1.2, w * 0.0025);
  ctx.strokeStyle = "rgba(255, 252, 242, 0.36)";
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * archR * 0.38, archBaseY + Math.sin(a) * archR * 0.38);
    ctx.lineTo(cx + Math.cos(a) * archR * 1.18, archBaseY + Math.sin(a) * archR * 1.18);
    ctx.stroke();
  }
  // 竖向窗棂
  for (let i = -3; i <= 3; i++) {
    const lx = cx + i * w * 0.14;
    ctx.strokeStyle = "rgba(25, 49, 44, 0.25)";
    ctx.beginPath();
    ctx.moveTo(lx, h * 0.18);
    ctx.lineTo(lx, h);
    ctx.stroke();
  }
  ctx.restore();

  // 斜向丁达尔晨光束
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) {
    const bx = w * (0.48 + i * 0.14);
    const beam = ctx.createLinearGradient(bx, 0, bx - w * 0.38, h * 0.95);
    beam.addColorStop(0, "rgba(255, 244, 212, 0.28)");
    beam.addColorStop(0.55, "rgba(235, 242, 218, 0.10)");
    beam.addColorStop(1, "rgba(200, 230, 215, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.04, 0);
    ctx.lineTo(bx + w * 0.06, 0);
    ctx.lineTo(bx - w * 0.26, h);
    ctx.lineTo(bx - w * 0.44, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 远景薄雾蕨类剪影
  drawFernFrond(ctx, w * 0.12, h * 0.95, h * 0.66, -1.25, 42, "rgba(37, 74, 65, 0.55)", "rgba(74, 122, 108, 0.52)");
  drawFernFrond(ctx, w * 0.88, h * 0.92, h * 0.62, -1.92, -38, "rgba(34, 68, 60, 0.56)", "rgba(88, 138, 120, 0.48)");
  drawFernFrond(ctx, w * 0.44, h * 0.98, h * 0.58, -1.45, 24, "rgba(28, 61, 53, 0.62)", "rgba(63, 114, 96, 0.55)");

  // 中景石台与手工陶罐
  const plinthY = h * 0.72;
  const plinthW = w * 0.28;
  const plinthX = w * 0.5 - plinthW * 0.5;
  const stoneGrad = ctx.createLinearGradient(plinthX, plinthY, plinthX + plinthW, h);
  stoneGrad.addColorStop(0, "#e7dfd1");
  stoneGrad.addColorStop(0.5, "#c9bead");
  stoneGrad.addColorStop(1, "#8c8172");
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.roundRect(plinthX, plinthY, plinthW, h - plinthY + 12, [8, 8, 0, 0]);
  ctx.fill();

  // 石台高光边缘
  ctx.fillStyle = "rgba(255, 251, 242, 0.55)";
  ctx.fillRect(plinthX + 4, plinthY, plinthW - 8, 3);

  // 釉面陶瓶
  const vx = w * 0.5;
  const vy = plinthY;
  const vr = Math.min(w, h) * 0.115;
  const vaseGrad = ctx.createRadialGradient(vx + vr * 0.32, vy - vr * 0.95, vr * 0.12, vx, vy - vr * 0.7, vr * 1.4);
  vaseGrad.addColorStop(0, "#f2b78a");
  vaseGrad.addColorStop(0.35, "#c9744a");
  vaseGrad.addColorStop(0.75, "#7e3d28");
  vaseGrad.addColorStop(1, "#451e16");
  ctx.fillStyle = vaseGrad;
  ctx.beginPath();
  ctx.moveTo(vx - vr * 0.42, vy);
  ctx.bezierCurveTo(vx - vr * 1.12, vy - vr * 0.35, vx - vr * 1.05, vy - vr * 1.25, vx - vr * 0.34, vy - vr * 1.65);
  ctx.lineTo(vx - vr * 0.42, vy - vr * 1.92);
  ctx.lineTo(vx + vr * 0.42, vy - vr * 1.92);
  ctx.lineTo(vx + vr * 0.34, vy - vr * 1.65);
  ctx.bezierCurveTo(vx + vr * 1.05, vy - vr * 1.25, vx + vr * 1.12, vy - vr * 0.35, vx + vr * 0.42, vy);
  ctx.closePath();
  ctx.fill();

  // 陶瓶接触阴影
  ctx.fillStyle = "rgba(20, 32, 28, 0.35)";
  ctx.beginPath();
  ctx.ellipse(vx - vr * 0.08, vy + 2, vr * 0.62, vr * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // 前景浓绿龟背竹与蕨叶框架
  drawFernFrond(ctx, -w * 0.03, h * 0.88, h * 0.56, -0.78, 36, "#13332c", "#2d6a58");
  drawFernFrond(ctx, w * 1.04, h * 0.84, h * 0.58, -2.35, -36, "#112b25", "#295e4d");
  drawFernFrond(ctx, w * 0.18, h * 1.04, h * 0.42, -1.12, 22, "#183e35", "#3c7e68");

  // 空中微尘光斑
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 28; i++) {
    const px = rand() * w;
    const py = rand() * h * 0.78;
    const pr = 1.5 + rand() * 5.5;
    const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
    g.addColorStop(0, `rgba(255, 248, 224, ${(0.22 + rand() * 0.35).toFixed(2)})`);
    g.addColorStop(1, "rgba(255, 248, 224, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  addFineGrain(ctx, w, h, 303);
}

function drawCourtyard(ctx, w, h) {
  // 午后钴蓝晴空
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, "#1c4a8a");
  sky.addColorStop(0.55, "#467fc2");
  sky.addColorStop(1, "#a7cce8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 远侧石灰暖墙
  const farWall = ctx.createLinearGradient(0, h * 0.18, w, h * 0.68);
  farWall.addColorStop(0, "#f5e3cc");
  farWall.addColorStop(0.55, "#e6bfa0");
  farWall.addColorStop(1, "#cf926e");
  ctx.fillStyle = farWall;
  ctx.fillRect(w * 0.08, h * 0.24, w * 0.84, h * 0.46);

  // 三联拱门凹槽与阴影
  const archCount = 3;
  const wallX = w * 0.15;
  const wallW = w * 0.70;
  const step = wallW / archCount;
  const archTop = h * 0.36;
  const archBot = h * 0.68;
  for (let i = 0; i < archCount; i++) {
    const ax = wallX + step * (i + 0.5);
    const r = step * 0.33;
    // 内壁深陶土暗面
    const inner = ctx.createLinearGradient(ax - r, archTop, ax + r, archBot);
    inner.addColorStop(0, "#6d3426");
    inner.addColorStop(0.6, "#9a4f38");
    inner.addColorStop(1, "#c27350");
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(ax, archTop + r, r, Math.PI, 0);
    ctx.lineTo(ax + r, archBot);
    ctx.lineTo(ax - r, archBot);
    ctx.closePath();
    ctx.fill();

    // 拱内右侧阳光切面
    ctx.fillStyle = "rgba(255, 224, 186, 0.32)";
    ctx.beginPath();
    ctx.arc(ax + r * 0.2, archTop + r, r * 0.88, -Math.PI * 0.48, 0);
    ctx.lineTo(ax + r, archBot);
    ctx.lineTo(ax + r * 0.32, archBot);
    ctx.closePath();
    ctx.fill();
  }

  // 左侧前景高墙（深陶土橙）
  const leftWall = ctx.createLinearGradient(0, h * 0.08, w * 0.26, h * 0.85);
  leftWall.addColorStop(0, "#d97a54");
  leftWall.addColorStop(0.6, "#b95738");
  leftWall.addColorStop(1, "#8b3b26");
  ctx.fillStyle = leftWall;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.06);
  ctx.lineTo(w * 0.22, h * 0.14);
  ctx.lineTo(w * 0.22, h * 0.78);
  ctx.lineTo(0, h * 0.92);
  ctx.closePath();
  ctx.fill();

  // 墙面斜切建筑投射影
  ctx.fillStyle = "rgba(63, 28, 32, 0.26)";
  ctx.beginPath();
  ctx.moveTo(w * 0.22, h * 0.24);
  ctx.lineTo(w * 0.52, h * 0.24);
  ctx.lineTo(w * 0.22, h * 0.68);
  ctx.closePath();
  ctx.fill();

  // 前景石板地与镜面水池
  const floor = ctx.createLinearGradient(0, h * 0.68, 0, h);
  floor.addColorStop(0, "#e9d4bc");
  floor.addColorStop(1, "#c8a98c");
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.68, w, h * 0.32);

  // 碧蓝水池
  const poolX = w * 0.18;
  const poolY = h * 0.72;
  const poolW = w * 0.68;
  const poolH = h * 0.24;
  const poolGrad = ctx.createLinearGradient(poolX, poolY, poolX, poolY + poolH);
  poolGrad.addColorStop(0, "#1c6e78");
  poolGrad.addColorStop(0.45, "#2b8f96");
  poolGrad.addColorStop(1, "#144954");
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.moveTo(poolX + w * 0.04, poolY);
  ctx.lineTo(poolX + poolW, poolY);
  ctx.lineTo(poolX + poolW + w * 0.08, poolY + poolH);
  ctx.lineTo(poolX - w * 0.04, poolY + poolH);
  ctx.closePath();
  ctx.fill();

  // 水面拱门暖色倒影与柔波纹
  ctx.save();
  ctx.globalAlpha = 0.28;
  for (let i = 0; i < 3; i++) {
    const rx = wallX + step * (i + 0.5);
    const rg = ctx.createLinearGradient(rx, poolY, rx, poolY + poolH * 0.8);
    rg.addColorStop(0, "#f5d3ac");
    rg.addColorStop(1, "rgba(245, 211, 172, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(rx - step * 0.28, poolY + 4, step * 0.56, poolH * 0.75);
  }
  ctx.strokeStyle = "rgba(224, 248, 250, 0.34)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    const ry = poolY + 10 + i * (poolH / 13);
    const rx = poolX + w * 0.04 + ((i * 73) % Math.floor(poolW * 0.6));
    const rw = w * (0.08 + (i % 3) * 0.05);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }
  ctx.restore();

  // 右侧修长丝柏剪影
  ctx.fillStyle = "#233c32";
  ctx.beginPath();
  ctx.moveTo(w * 0.88, h * 0.72);
  ctx.quadraticCurveTo(w * 0.82, h * 0.44, w * 0.895, h * 0.16);
  ctx.quadraticCurveTo(w * 0.96, h * 0.44, w * 0.92, h * 0.72);
  ctx.closePath();
  ctx.fill();

  addFineGrain(ctx, w, h, 404, 0.04);
}

function drawObservatory(ctx, w, h) {
  const rand = mulberry32(2048);
  // 暮色靛蓝至暖紫天际
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.85);
  sky.addColorStop(0, "#0b1124");
  sky.addColorStop(0.38, "#1b2448");
  sky.addColorStop(0.68, "#4c3b68");
  sky.addColorStop(0.88, "#a6646d");
  sky.addColorStop(1, "#e2a47c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 细腻星场
  for (let i = 0; i < 95; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.62;
    const sr = 0.6 + rand() * 1.4;
    const alpha = 0.25 + rand() * 0.75;
    ctx.fillStyle = `rgba(244, 246, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 巨型轨道光环与星体辉光
  const px = w * 0.68;
  const py = h * 0.26;
  const pr = Math.min(w, h) * 0.14;
  const pHalo = ctx.createRadialGradient(px, py, pr * 0.5, px, py, pr * 3.1);
  pHalo.addColorStop(0, "rgba(255, 224, 186, 0.36)");
  pHalo.addColorStop(0.45, "rgba(155, 168, 255, 0.14)");
  pHalo.addColorStop(1, "rgba(155, 168, 255, 0)");
  ctx.fillStyle = pHalo;
  ctx.fillRect(0, 0, w, h);

  // 星体本体
  const planet = ctx.createRadialGradient(px - pr * 0.38, py - pr * 0.32, pr * 0.1, px, py, pr);
  planet.addColorStop(0, "#fff2dc");
  planet.addColorStop(0.45, "#d8a88d");
  planet.addColorStop(0.85, "#594872");
  planet.addColorStop(1, "#1c1f3d");
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();

  // 斜向星环
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.34);
  ctx.strokeStyle = "rgba(255, 232, 204, 0.55)";
  ctx.lineWidth = Math.max(2, pr * 0.11);
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 2.15, pr * 0.42, 0, -0.15, Math.PI + 0.15);
  ctx.stroke();
  ctx.strokeStyle = "rgba(164, 186, 255, 0.32)";
  ctx.lineWidth = Math.max(1, pr * 0.045);
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 2.52, pr * 0.52, 0, -0.1, Math.PI + 0.1);
  ctx.stroke();
  ctx.restore();

  // 远山层峦
  const drawRidge = (yBase, amp, freq, phase, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      const t = x / w;
      const y = yBase - Math.sin(t * freq + phase) * amp - Math.cos(t * freq * 2.1 - phase) * amp * 0.42;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };
  drawRidge(h * 0.72, h * 0.07, 4.2, 0.8, "#312c52");
  drawRidge(h * 0.80, h * 0.06, 5.4, 2.5, "#1f203d");
  drawRidge(h * 0.88, h * 0.05, 3.6, 4.2, "#13162b");

  // 穹顶天文台底座与圆顶
  const dx = w * 0.38;
  const dy = h * 0.79;
  const dr = Math.min(w, h) * 0.16;

  // 底座建筑
  const baseGrad = ctx.createLinearGradient(dx - dr, dy, dx + dr, dy + dr * 0.6);
  baseGrad.addColorStop(0, "#cfd4e6");
  baseGrad.addColorStop(0.55, "#6e7494");
  baseGrad.addColorStop(1, "#2a2d47");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(dx - dr * 1.05, dy, dr * 2.1, dr * 0.62);

  // 球形穹顶
  const domeGrad = ctx.createRadialGradient(dx + dr * 0.42, dy - dr * 0.48, dr * 0.08, dx, dy, dr * 1.2);
  domeGrad.addColorStop(0, "#f9e7d4");
  domeGrad.addColorStop(0.35, "#c5b6c4");
  domeGrad.addColorStop(0.75, "#4c5174");
  domeGrad.addColorStop(1, "#1e223b");
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(dx, dy, dr, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // 天文台观测缝暖光
  ctx.save();
  ctx.fillStyle = "#ffcb8a";
  ctx.shadowColor = "rgba(255, 198, 120, 0.9)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(dx + dr * 0.14, dy - dr * 0.96);
  ctx.lineTo(dx + dr * 0.34, dy - dr * 0.92);
  ctx.lineTo(dx + dr * 0.50, dy);
  ctx.lineTo(dx + dr * 0.28, dy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 穹顶网格肋线
  ctx.strokeStyle = "rgba(25, 29, 52, 0.32)";
  ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, Math.abs(i * dr * 0.35) + dr * 0.12, dr, 0, Math.PI, 0);
    ctx.stroke();
  }

  addFineGrain(ctx, w, h, 505, 0.04);
}

const ART_CACHE = new Map();

function getArtworkCanvas(sceneIdx, aspectKey) {
  const key = `${sceneIdx}:${aspectKey}`;
  if (ART_CACHE.has(key)) return ART_CACHE.get(key);
  const spec = ASPECTS[aspectKey] || ASPECTS["4:3"];
  const c = document.createElement("canvas");
  c.width = spec.cw;
  c.height = spec.ch;
  const ctx = c.getContext("2d");
  if (sceneIdx === 1) drawCourtyard(ctx, spec.cw, spec.ch);
  else if (sceneIdx === 2) drawObservatory(ctx, spec.cw, spec.ch);
  else drawConservatory(ctx, spec.cw, spec.ch);

  // 为 2D 回退渲染预生成 6 级金字塔（模拟 mipmap 逐层去噪与模糊落定）
  const mips = [c];
  let prev = c;
  for (let lvl = 1; lvl <= 5; lvl++) {
    const mc = document.createElement("canvas");
    mc.width = Math.max(8, Math.round(prev.width * 0.5));
    mc.height = Math.max(8, Math.round(prev.height * 0.5));
    const mctx = mc.getContext("2d");
    mctx.imageSmoothingEnabled = true;
    mctx.imageSmoothingQuality = "high";
    mctx.drawImage(prev, 0, 0, mc.width, mc.height);
    mips.push(mc);
    prev = mc;
  }

  // 生成半尺寸 2-octave 噪点图供溶解显影复用（只算一次）
  const nw = Math.max(64, Math.round(spec.cw * 0.25));
  const nh = Math.max(64, Math.round(spec.ch * 0.25));
  const noiseCanvas = document.createElement("canvas");
  noiseCanvas.width = nw;
  noiseCanvas.height = nh;
  const nctx = noiseCanvas.getContext("2d");
  const nimg = nctx.createImageData(nw, nh);
  const nd = nimg.data;
  const hash2 = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy);
    const c1 = hash2(ix, iy + 1), d1 = hash2(ix + 1, iy + 1);
    return mix(mix(a, b, ux), mix(c1, d1, ux), uy);
  };
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const nx = (x / nw) * 6.0;
      const ny = (y / nh) * 6.0;
      const v = clamp(vnoise(nx, ny) * 0.68 + vnoise(nx * 2.1 + 3.1, ny * 2.1 + 1.7) * 0.32, 0, 1);
      const byte = Math.round(v * 255);
      const idx = (y * nw + x) * 4;
      nd[idx] = byte;
      nd[idx + 1] = byte;
      nd[idx + 2] = byte;
      nd[idx + 3] = 255;
    }
  }
  nctx.putImageData(nimg, 0, 0);

  const bundle = { canvas: c, mips, noiseCanvas, width: spec.cw, height: spec.ch };
  ART_CACHE.set(key, bundle);
  return bundle;
}

// ---------- WebGL 2 双通道渲染器（Pass 1 点阵场 FBO → Pass 2 光学显影合成） ----------

const VS_QUAD = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FS_DOTS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform vec2 uGrid;
uniform vec2 uOrigin;
uniform float uPitch;
uniform float uScale;
uniform float uTime;
uniform int uPattern;

const float PI = 3.14159265359;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.02 + vec2(13.7, 7.3);
    a *= 0.5;
  }
  return v;
}

float evalSnow(vec2 p, float t, float n) {
  float z = max(0.27 * uRes.y, 11.0 * uPitch);
  vec2 pf = vec2(p.x + sin(t * 0.65 + p.y * 0.01) * 14.0, p.y - t * 18.0);
  vec2 cell = floor(pf / z);
  float best = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 c = cell + vec2(float(dx), float(dy));
      float h1 = hash21(c + 1.3);
      float h2 = hash21(c + 9.7);
      vec2 center = (c + vec2(0.2 + 0.6 * h1, 0.2 + 0.6 * h2)) * z;
      vec2 d = pf - center;
      float rot = t * (0.28 + 0.22 * h1) * (h2 > 0.5 ? 1.0 : -1.0) + h1 * 6.2831;
      float cs = cos(rot), sn = sin(rot);
      d = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);
      float arm = mix(0.37, 0.5, h2) * z;
      float ang = atan(d.y, d.x);
      float sector = PI / 3.0;
      float a = abs(mod(ang + sector * 0.5, sector) - sector * 0.5);
      float r = length(d);
      vec2 q = vec2(r * cos(a), r * sin(a));
      // 主臂
      float dMain = length(vec2(max(q.x - arm, 0.0), q.y));
      float inMain = q.x >= 0.0 ? dMain : length(q);
      // 半臂处的侧枝
      vec2 b0 = vec2(arm * 0.52, 0.0);
      vec2 bd = q - b0;
      float ba = 0.85;
      vec2 bdir = vec2(cos(ba), sin(ba));
      float proj = clamp(dot(bd, bdir), 0.0, arm * 0.36);
      float dBranch = length(bd - bdir * proj);
      float dist = min(inMain, dBranch);
      float flake = smoothstep(uPitch * 0.95, uPitch * 0.12, dist);
      best = max(best, flake);
    }
  }
  // 背景单点细雪
  float zs = 0.4 * z;
  vec2 ps = vec2(p.x, p.y - t * 36.0);
  vec2 cs2 = floor(ps / zs);
  float hs1 = hash21(cs2 + 31.1);
  float hs2 = hash21(cs2 + 47.9);
  vec2 sc = (cs2 + vec2(0.15 + 0.7 * hs1, 0.15 + 0.7 * hs2)) * zs;
  float grain = smoothstep(uPitch * 0.75, 0.0, length(ps - sc)) * mix(0.35, 0.6, hs1);
  return clamp(max(max(best, grain), n * 0.14), 0.0, 1.0);
}

void main() {
  vec2 idx = floor(gl_FragCoord.xy);
  vec2 p = uOrigin + idx * uPitch;
  vec2 center = uRes * 0.5;
  vec2 q = p / uScale;
  float n = fbm(q + vec2(uTime * 0.32, -uTime * 0.19));
  float v = 0.0;

  if (uPattern == 0) {
    // fBm breath
    v = smoothstep(0.28, 0.74, n);
  } else if (uPattern == 1) {
    // Static grain
    float off = hash21(idx * 1.13 + 3.7);
    float ph = uTime * 2.5 + off * 17.0;
    float k = floor(ph);
    float f = smoothstep(0.0, 1.0, fract(ph));
    float g0 = hash21(idx + vec2(k * 13.1, k * 7.7));
    float g1 = hash21(idx + vec2((k + 1.0) * 13.1, (k + 1.0) * 7.7));
    v = mix(n, mix(g0, g1, f), 0.42);
    v = smoothstep(0.16, 0.84, v);
  } else if (uPattern == 2) {
    // Ripple
    float r = length(p - center) / uScale;
    float w = 0.5 + 0.5 * sin(r * 5.2 * (PI * 0.5) - 2.6 * uTime);
    v = smoothstep(0.15, 0.85, mix(n, w, 0.6) * (0.55 + 0.6 * n));
  } else if (uPattern == 3) {
    // Double helix
    float unit = max(uRes.y / 306.0, 0.5);
    float hx = (p.x - center.x) / unit;
    float hy = (p.y - center.y) / unit;
    float phase = hx / 44.0 - 1.8 * uTime;
    float s = sin(phase);
    float c = cos(phase);
    float y1 = 72.0 * s;
    float y2 = -72.0 * s;
    float g1 = exp(-pow((hy - y1) / 11.5, 2.0)) * (0.65 + 0.35 * c);
    float g2 = exp(-pow((hy - y2) / 11.5, 2.0)) * (0.65 - 0.35 * c);
    float colMod = mod(idx.x, 2.0) < 0.5 ? 1.0 : 0.0;
    float between = step(min(y1, y2), hy) * step(hy, max(y1, y2));
    float rung = colMod * between * 0.42 * (1.0 - smoothstep(0.85, 1.0, abs(hy) / max(abs(y1), 1.0)));
    v = clamp(max(max(g1, g2), rung) + n * 0.12, 0.0, 1.0);
  } else if (uPattern == 4) {
    // Spiral arms
    vec2 dp = p - center;
    float r = length(dp) / uScale;
    float th = atan(dp.y, dp.x);
    float sp = 0.5 + 0.5 * sin(3.0 * th + 5.5 * r - 2.2 * uTime);
    v = smoothstep(0.12, 0.85, mix(n, sp, 0.55) * (0.6 + 0.5 * n));
  } else if (uPattern == 5) {
    // Domain warp
    vec2 drift = vec2(0.22 * uTime, -0.1 * uTime);
    vec2 w = vec2(fbm(q * 1.1 + drift), fbm(q * 1.1 + drift + vec2(5.2, 2.8)));
    v = smoothstep(0.34, 0.70, fbm(q + 4.0 * (w - 0.5) + 1.6 * drift));
  } else if (uPattern == 6) {
    // Sine plasma
    vec2 np = (p - center) / uScale;
    float r = length(np);
    float sum = sin(2.6 * np.x + 0.9 * uTime)
      + sin(3.1 * np.y - 1.1 * uTime)
      + sin(2.2 * (np.x + np.y) + 0.7 * uTime)
      + sin(4.4 * r - 1.5 * uTime);
    v = smoothstep(0.20, 0.80, mix(0.5 + 0.125 * sum, n, 0.35));
  } else if (uPattern == 7) {
    // Light band
    vec2 uv = p / uRes;
    float diag = (uv.x + uv.y) * 0.5;
    float sweep = mod(uTime / 3.3, 1.45) - 0.22;
    float band = exp(-pow((diag - sweep) / 0.15, 2.0));
    v = clamp(band * 0.92 + n * 0.45, 0.0, 1.0);
  } else {
    // Snowflakes
    v = evalSnow(p, uTime, n);
  }

  fragColor = vec4(v, 0.0, 0.0, 1.0);
}`;

const FS_MAIN = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uDotTex;
uniform sampler2D uImgTex;
uniform sampler2D uNoiseTex;

uniform vec2 uRes;
uniform vec2 uGrid;
uniform vec2 uOrigin;
uniform float uPitch;
uniform float uDotScale;
uniform float uScale;
uniform float uTime;
uniform float uWaitP;
uniform float uR;
uniform float uRawR;
uniform float uFastMode;
uniform float uDark;
uniform float uReduced;
uniform float uZoom;
uniform float uBlur;
uniform float uDisp;
uniform float uBend;
uniform float uEdgeGlow;
uniform float uDotGlow;
uniform float uRadius;
uniform int uReveal;
uniform vec3 uBoxBg;
uniform vec3 uDotCol;

const float PI = 3.14159265359;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float readDot(vec2 cell) {
  if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= uGrid.x || cell.y >= uGrid.y) return 0.0;
  return texelFetch(uDotTex, ivec2(cell), 0).r;
}

vec3 shockColor(float x) {
  // #508CFF -> #A06EFF -> #FF6EB4 -> #FFBE8C
  float t = clamp(x * 0.5 + 0.5, 0.0, 1.0);
  vec3 c0 = vec3(0.314, 0.549, 1.000);
  vec3 c1 = vec3(0.627, 0.431, 1.000);
  vec3 c2 = vec3(1.000, 0.431, 0.706);
  vec3 c3 = vec3(1.000, 0.745, 0.549);
  if (t < 0.333) return mix(c0, c1, t * 3.0);
  if (t < 0.666) return mix(c1, c2, (t - 0.333) * 3.0);
  return mix(c2, c3, (t - 0.666) * 3.0);
}

void main() {
  // 像素坐标（左上角为 (0,0)）
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 px = uv * uRes;
  vec2 halfRes = uRes * 0.5;
  float halfDiag = length(halfRes);
  float dEdge = max(0.0, -sdRoundBox(px - halfRes, halfRes, uRadius));

  // 快速通道（≤300ms 跳过点阵直接淡入）或减弱动效
  if (uFastMode > 0.5) {
    vec3 imgFast = textureLod(uImgTex, uv, 0.0).rgb;
    fragColor = vec4(mix(uBoxBg, imgFast, clamp(uR, 0.0, 1.0)), 1.0);
    return;
  }

  // ---------- 1. 绘制点阵等待层（Pass 1 读回） ----------
  vec2 rel = (px - uOrigin) / uPitch;
  vec2 cell = floor(rel + 0.5);
  vec2 dotCenter = uOrigin + cell * uPitch;
  float v = readDot(cell);

  float vig = 0.45 + 0.55 * smoothstep(8.0, 72.0, dEdge);
  float dotFadeIn = smoothstep(0.0, 0.24, max(uWaitP, 0.24));
  // 阶段 2（逐层细化）时点阵微微吸收最粗层潜色
  float latentAmt = smoothstep(0.50, 0.98, uWaitP) * (1.0 - smoothstep(0.0, 0.25, uR));
  vec3 latentCol = textureLod(uImgTex, clamp(dotCenter / uRes, 0.002, 0.998), 5.0).rgb;
  vec3 activeDotCol = mix(uDotCol, latentCol, latentAmt * 0.58);

  float rDot = mix(0.55, uPitch * uDotScale, v);
  float distDot = length(px - dotCenter);
  float circle = 1.0 - smoothstep(rDot - 0.65, rDot + 0.65, distDot);
  float dotAlpha = mix(0.10, 1.0, v) * vig * dotFadeIn;

  vec3 col = uBoxBg;

  // 深色模式点阵 3x3 邻域无接缝高斯光晕
  if (uDark > 0.001 && uDotGlow > 0.001 && uR < 0.99) {
    float sigma = 0.30 * uPitch;
    float inv2s2 = 1.0 / (2.0 * sigma * sigma);
    float halo = 0.0;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 nc = cell + vec2(float(dx), float(dy));
        float nv = readDot(nc);
        vec2 np = uOrigin + nc * uPitch;
        vec2 dd = px - np;
        halo += nv * nv * exp(-dot(dd, dd) * inv2s2);
      }
    }
    col += activeDotCol * halo * uDotGlow * 0.55 * uDark * vig * dotFadeIn;
  }

  col = mix(col, activeDotCol, circle * dotAlpha);

  // 深色模式双层反向呼吸边缘光晕（在显影前 1/3 淡出）
  if (uDark > 0.001 && uEdgeGlow > 0.001 && uR < 0.35 && uReduced < 0.5) {
    float ang = atan(px.y - halfRes.y, px.x - halfRes.x);
    float fadeG = (1.0 - smoothstep(0.0, 0.33, uR)) * dotFadeIn * uDark * uEdgeGlow;
    float bOut = 0.65 + 0.35 * sin(uTime * (2.0 * PI / 2.4));
    float arcOut = 0.55 + 0.45 * pow(0.5 + 0.5 * cos(2.0 * (ang - uTime * (2.0 * PI / 8.0))), 2.0);
    float outerG = (exp(-dEdge / 12.0) * 0.24 + exp(-dEdge / 2.5) * 0.42) * bOut * arcOut;

    float bIn = 0.65 + 0.35 * sin(uTime * (2.0 * PI / 3.7) + PI);
    float arcIn = 0.55 + 0.45 * pow(0.5 + 0.5 * cos(3.0 * (ang + uTime * (2.0 * PI / 11.0))), 2.0);
    float innerG = (exp(-pow((dEdge - 6.0) / 3.5, 2.0)) * 0.18 + exp(-dEdge / 22.0) * 0.10) * bIn * arcIn;

    vec3 glowTint = mix(vec3(0.75, 0.84, 1.0), vec3(0.95, 0.86, 1.0), 0.5 + 0.5 * sin(ang));
    col += glowTint * (outerG + innerG) * fadeG;
  }

  // 未进入显影阶段直接输出点阵
  if (uR <= 0.0005) {
    fragColor = vec4(col, 1.0);
    return;
  }

  // 减弱动效：不做缩放、折射、色散或冲击波，仅平滑淡入清晰原图
  if (uReduced > 0.5) {
    vec3 cleanImg = textureLod(uImgTex, uv, 0.0).rgb;
    fragColor = vec4(mix(col, cleanImg, clamp(uR, 0.0, 1.0)), 1.0);
    return;
  }

  // ---------- 2. 光学显影（九种显影 + 缩放 + 玻璃折射 + 色散 + 冲击波） ----------
  float R = clamp(uR, 0.0, 1.0);
  float zoomScale = 1.0 + uZoom * (1.0 - R);
  vec2 baseUv = (uv - 0.5) / zoomScale + 0.5;
  vec2 dispPx = vec2(0.0);

  // 盒体边缘玻璃倒角折射（最外 26px）
  if (dEdge < 26.0 && uBend > 0.001) {
    vec2 inward = normalize(halfRes - px + vec2(1e-4));
    float f = 1.0 - dEdge / 26.0;
    dispPx += inward * (uBend * 2.0 * pow(1.0 - R, 0.7) * f * f);
  }

  float maskA = 0.0;
  float dFront = 999.0;
  float mipBias = (3.0 * (uBlur * 2.0)) * pow(1.0 - R, 0.8);
  bool useShock = false;
  vec3 customImg = vec3(0.0);
  bool hasCustomImg = false;
  float grainOverlay = 0.0;

  if (uReveal == 0) {
    // Halftone grow + shockwave
    useShock = true;
    float pCell = uPitch;
    float grow = smoothstep(0.0, 0.62, R);
    float focus = smoothstep(0.45, 1.0, R);
    float rad = mix(rDot, pCell * 0.78, grow);
    float dotMask = 1.0 - smoothstep(rad - 0.8, rad + 0.8, distDot);
    maskA = clamp(mix(dotMask * smoothstep(0.0, 0.14, R), 1.0, focus), 0.0, 1.0);
    mipBias = 4.5 * pow(1.0 - focus, 1.1) * max(uBlur * 1.4, 0.35);
    if (focus < 0.99) {
      vec2 cellUv = clamp((dotCenter - halfRes) / (uRes * zoomScale) + 0.5, 0.002, 0.998);
      vec3 cellCol = textureLod(uImgTex, cellUv, 3.5).rgb;
      customImg = cellCol;
      hasCustomImg = true;
    }
    dFront = abs(distDot - rad);
  } else if (uReveal == 1) {
    // Denoise (diffusion backward) + shockwave
    useShock = true;
    maskA = smoothstep(0.0, 0.22, R);
    mipBias = 6.0 * pow(1.0 - R, 1.4);
    float tick = floor(uRawR * 34.0);
    vec2 gCell = floor(px / 1.5);
    float gr = hash21(gCell + vec2(tick * 17.3, tick * 29.1)) * 2.0 - 1.0;
    grainOverlay = gr * 0.45 * pow(1.0 - R, 2.0);
  } else if (uReveal == 2) {
    // Fisheye lens
    float front = (1.3 * R - 0.1) * halfDiag;
    vec2 dp = px - halfRes;
    float dist = length(dp);
    dFront = front - dist;
    maskA = smoothstep(-2.0, 2.0, dFront);
    if (front > 1.0 && dist < front) {
      float u = dist / front;
      float k = 0.5 * (1.0 - R);
      vec2 bulged = halfRes + dp * (1.0 - k + k * u * u);
      dispPx += (bulged - px);
      float wave = sin((front - dist) * 0.22) * exp(-(front - dist) * 0.05) * (1.0 - R) * uBend * 0.9;
      dispPx += normalize(dp + vec2(1e-4)) * wave;
    }
  } else if (uReveal == 3) {
    // Unzip synced with helix
    float unit = max(uRes.y / 306.0, 0.5);
    float hx = (px.x - halfRes.x) / unit;
    float wave = 22.0 * sin(hx / 44.0 - 1.8 * uTime) * (1.0 - R) * unit;
    float limit = R * (halfRes.y + 30.0) + wave;
    dFront = limit - abs(px.y - halfRes.y);
    maskA = smoothstep(-2.0, 2.0, dFront);
  } else if (uReveal == 4) {
    // Spiral wipe
    vec2 dp = px - halfRes;
    float rN = length(dp) / halfDiag;
    float aN = (atan(dp.y, dp.x) + PI) / (2.0 * PI);
    float key = 0.72 * rN + 0.28 * aN;
    float thresh = 1.12 * R - 0.06;
    dFront = (thresh - key) * halfDiag * 0.6;
    maskA = smoothstep(-0.025, 0.025, thresh - key);
  } else if (uReveal == 5) {
    // Noise dissolve
    float nMap = texture(uNoiseTex, uv).r;
    float thresh = 1.3 * R - 0.15;
    dFront = (thresh - nMap) * 140.0;
    maskA = smoothstep(-0.03, 0.03, thresh - nMap);
  } else if (uReveal == 6) {
    // Interference wipe
    vec2 np = (px - halfRes) / uScale;
    float r = length(np);
    float sum = sin(2.6 * np.x + 0.9 * uTime)
      + sin(3.1 * np.y - 1.1 * uTime)
      + sin(2.2 * (np.x + np.y) + 0.7 * uTime)
      + sin(4.4 * r - 1.5 * uTime);
    float key = 0.5 + 0.125 * sum;
    float thresh = 1.25 * R - 0.10;
    dFront = (thresh - key) * 120.0;
    maskA = smoothstep(-0.04, 0.04, thresh - key);
  } else if (uReveal == 7) {
    // Top-down stream with coarse-to-fine pixel blocks in the 16% band above front
    float frontY = (1.22 * R - 0.06) * uRes.y;
    dFront = frontY - px.y;
    maskA = smoothstep(-2.0, 2.0, dFront);
    float bandH = uRes.y * 0.16;
    if (dFront > 0.0 && dFront < bandH) {
      float tBand = 1.0 - dFront / bandH;
      float blk = mix(2.0, 16.0, tBand * tBand);
      vec2 snapPx = (floor(px / blk) + 0.5) * blk;
      dispPx += (snapPx - px);
    }
  } else {
    // Cell bloom (Voronoi) + shockwave
    useShock = true;
    float cellSize = max(40.0, uRes.y * 0.20);
    vec2 gc = floor(px / cellSize);
    float bestD = 1e6;
    vec2 bestSeed = vec2(0.0);
    float bestStart = 0.0;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 c = gc + vec2(float(dx), float(dy));
        vec2 seed = (c + vec2(0.18 + 0.64 * hash21(c + 2.1), 0.18 + 0.64 * hash21(c + 7.9))) * cellSize;
        float dist = length(px - seed);
        if (dist < bestD) {
          bestD = dist;
          bestSeed = seed;
          bestStart = hash21(c + 19.3) * 0.55;
        }
      }
    }
    float localR = clamp((R - bestStart) / 0.45, 0.0, 1.0);
    float rad = localR * cellSize * 1.15;
    dFront = rad - bestD;
    maskA = smoothstep(-2.0, 2.0, dFront);
  }

  // 沿显影前沿内侧 20px 的玻璃折射
  float frontFade = 1.0 - smoothstep(0.85, 1.0, R);
  if (dFront > 0.0 && dFront < 24.0 && uReveal != 1 && uReveal != 0 && uBend > 0.001) {
    float wobble = 1.0 + 0.67 * sin(px.x * 0.04 + px.y * 0.03 + uTime * 1.6);
    float push = uBend * exp(-pow(dFront / 14.0, 2.0)) * wobble * frontFade;
    vec2 dir = normalize(halfRes - px + vec2(1e-4));
    dispPx += dir * push;
  }

  // 冲击波（Halftone / Denoise / Cell bloom）
  float shockGlowAmt = 0.0;
  float shockX = 0.0;
  if (useShock) {
    float ringR = 1.25 * halfDiag * R;
    float width = max(14.0, 0.12 * halfDiag);
    float distC = length(px - halfRes);
    shockX = (distC - ringR) / width;
    float z = 0.75 * shockX;
    float A = smoothstep(0.0, 0.08, R) * (1.0 - smoothstep(0.55, 1.0, R));
    float push = uBend * 1.6 * 2.33 * z * exp(-z * z) * A;
    dispPx += normalize(px - halfRes + vec2(1e-4)) * push;
    shockGlowAmt = A * exp(-0.5 * shockX * shockX);
  }

  // 位移转 UV，并仅在发生弯曲处施加色散（R +disp, B -disp）
  vec2 dispUv = dispPx / uRes;
  vec2 uvG = clamp(baseUv + dispUv, 0.001, 0.999);
  vec2 uvR = clamp(baseUv + dispUv * (1.0 + uDisp), 0.001, 0.999);
  vec2 uvB = clamp(baseUv + dispUv * (1.0 - uDisp), 0.001, 0.999);

  float rCh = textureLod(uImgTex, uvR, mipBias).r;
  float gCh = textureLod(uImgTex, uvG, mipBias).g;
  float bCh = textureLod(uImgTex, uvB, mipBias).b;
  vec3 imgCol = vec3(rCh, gCh, bCh);

  if (hasCustomImg) {
    float focusMix = smoothstep(0.45, 1.0, R);
    imgCol = mix(customImg, imgCol, focusMix);
  }
  imgCol = clamp(imgCol + grainOverlay, 0.0, 1.0);

  // 冲击波四色柔光（仅叠加在已显影图像上，绝不照亮点阵）
  if (useShock && shockGlowAmt > 0.001) {
    vec3 sCol = shockColor(shockX);
    float str = shockGlowAmt * mix(0.12, 0.16, uDark);
    vec3 darkBlend = 1.0 - (1.0 - imgCol) * (1.0 - sCol * str);
    vec3 lightBlend = mix(imgCol, sCol, str);
    imgCol = mix(lightBlend, darkBlend, uDark);
  }

  vec3 outCol = mix(col, imgCol, maskA);

  // 显影前沿细白线（纯白不着色，R > 0.85 淡出）
  if (uReveal != 1 && uReveal != 0) {
    float line = exp(-pow(dFront / 1.4, 2.0)) * mix(0.22, 0.55, uDark) * frontFade * smoothstep(0.0, 0.06, R);
    outCol = mix(outCol, vec3(1.0), clamp(line, 0.0, 0.7));
  }

  fragColor = vec4(outCol, 1.0);
}`;

class GlRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
    if (!this.gl) throw new Error("no-webgl2");
    this.init();
  }

  compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error("shader: " + log);
    }
    return s;
  }

  link(vsSrc, fsSrc) {
    const gl = this.gl;
    const vs = this.compile(gl.VERTEX_SHADER, vsSrc);
    const fs = this.compile(gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("link: " + gl.getProgramInfoLog(p));
    }
    return p;
  }

  init() {
    const gl = this.gl;
    this.progDots = this.link(VS_QUAD, FS_DOTS);
    this.progMain = this.link(VS_QUAD, FS_MAIN);

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.dotFbo = gl.createFramebuffer();
    this.dotTex = gl.createTexture();
    this.imgTex = gl.createTexture();
    this.noiseTex = gl.createTexture();
    this.dotGridW = 0;
    this.dotGridH = 0;
    this.artKey = "";

    const getLocs = (prog, names) => {
      const m = {};
      for (const n of names) m[n] = gl.getUniformLocation(prog, n);
      return m;
    };
    this.uDots = getLocs(this.progDots, ["uRes", "uGrid", "uOrigin", "uPitch", "uScale", "uTime", "uPattern"]);
    this.uMain = getLocs(this.progMain, [
      "uDotTex", "uImgTex", "uNoiseTex", "uRes", "uGrid", "uOrigin", "uPitch", "uDotScale",
      "uScale", "uTime", "uWaitP", "uR", "uRawR", "uFastMode", "uDark", "uReduced",
      "uZoom", "uBlur", "uDisp", "uBend", "uEdgeGlow", "uDotGlow", "uRadius", "uReveal",
      "uBoxBg", "uDotCol",
    ]);
  }

  uploadArtwork(bundle, key) {
    if (this.artKey === key) return;
    this.artKey = key;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.imgTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bundle.canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bundle.noiseCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  ensureDotTex(cols, rows) {
    if (this.dotGridW === cols && this.dotGridH === rows) return;
    this.dotGridW = cols;
    this.dotGridH = rows;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.dotTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dotFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.dotTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  render(st) {
    const gl = this.gl;
    const { cssW, cssH, dpr, pitch } = st;
    const pw = Math.max(2, Math.round(cssW * dpr));
    const ph = Math.max(2, Math.round(cssH * dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }

    const cols = Math.max(2, Math.floor((cssW - pitch) / pitch) + 1);
    const rows = Math.max(2, Math.floor((cssH - pitch) / pitch) + 1);
    const originX = (cssW - (cols - 1) * pitch) * 0.5;
    const originY = (cssH - (rows - 1) * pitch) * 0.5;

    this.ensureDotTex(cols, rows);
    gl.bindVertexArray(this.vao);

    // Pass 1：每点只算一次点阵形态写入极小纹理
    if (st.R < 0.995 && !st.fastMode) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.dotFbo);
      gl.viewport(0, 0, cols, rows);
      gl.useProgram(this.progDots);
      gl.uniform2f(this.uDots.uRes, cssW, cssH);
      gl.uniform2f(this.uDots.uGrid, cols, rows);
      gl.uniform2f(this.uDots.uOrigin, originX, originY);
      gl.uniform1f(this.uDots.uPitch, pitch);
      gl.uniform1f(this.uDots.uScale, st.scale);
      gl.uniform1f(this.uDots.uTime, st.breathTime);
      gl.uniform1i(this.uDots.uPattern, st.patternIdx);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // Pass 2：全分辨率合成点阵、微光与光学显影
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, pw, ph);
    gl.useProgram(this.progMain);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.dotTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.imgTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.noiseTex);

    gl.uniform1i(this.uMain.uDotTex, 0);
    gl.uniform1i(this.uMain.uImgTex, 1);
    gl.uniform1i(this.uMain.uNoiseTex, 2);
    gl.uniform2f(this.uMain.uRes, cssW, cssH);
    gl.uniform2f(this.uMain.uGrid, cols, rows);
    gl.uniform2f(this.uMain.uOrigin, originX, originY);
    gl.uniform1f(this.uMain.uPitch, pitch);
    gl.uniform1f(this.uMain.uDotScale, st.dot / 100);
    gl.uniform1f(this.uMain.uScale, st.scale);
    gl.uniform1f(this.uMain.uTime, st.breathTime);
    gl.uniform1f(this.uMain.uWaitP, st.waitP);
    gl.uniform1f(this.uMain.uR, st.R);
    gl.uniform1f(this.uMain.uRawR, st.rawR);
    gl.uniform1f(this.uMain.uFastMode, st.fastMode ? 1 : 0);
    gl.uniform1f(this.uMain.uDark, st.darkAmt);
    gl.uniform1f(this.uMain.uReduced, st.reduced ? 1 : 0);
    gl.uniform1f(this.uMain.uZoom, st.zoom / 100);
    gl.uniform1f(this.uMain.uBlur, st.blur / 100);
    gl.uniform1f(this.uMain.uDisp, st.dispersion / 100);
    gl.uniform1f(this.uMain.uBend, st.bend);
    gl.uniform1f(this.uMain.uEdgeGlow, st.edgeGlow / 100);
    gl.uniform1f(this.uMain.uDotGlow, st.dotGlow / 100);
    gl.uniform1f(this.uMain.uRadius, st.radius);
    gl.uniform1i(this.uMain.uReveal, st.revealIdx);
    gl.uniform3fv(this.uMain.uBoxBg, st.boxBg);
    gl.uniform3fv(this.uMain.uDotCol, st.dotCol);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy() {
    const gl = this.gl;
    if (!gl) return;
    gl.deleteProgram(this.progDots);
    gl.deleteProgram(this.progMain);
    gl.deleteTexture(this.dotTex);
    gl.deleteTexture(this.imgTex);
    gl.deleteTexture(this.noiseTex);
    gl.deleteFramebuffer(this.dotFbo);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
  }
}

// ---------- Canvas 2D 回退渲染器（无 WebGL2 时无缝接管） ----------

class Canvas2DRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.bundle = null;
  }

  uploadArtwork(bundle) {
    this.bundle = bundle;
  }

  render(st) {
    const ctx = this.ctx;
    if (!ctx || !this.bundle) return;
    const { cssW, cssH, dpr, pitch, R, waitP, breathTime, darkAmt, reduced } = st;
    const pw = Math.max(2, Math.round(cssW * dpr));
    const ph = Math.max(2, Math.round(cssH * dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bgRgb = st.boxBg.map((c) => Math.round(c * 255));
    const dotRgb = st.dotCol.map((c) => Math.round(c * 255));
    ctx.fillStyle = `rgb(${bgRgb[0]},${bgRgb[1]},${bgRgb[2]})`;
    ctx.fillRect(0, 0, cssW, cssH);

    if (!st.fastMode && R < 0.995) {
      const cols = Math.max(2, Math.floor((cssW - pitch) / pitch) + 1);
      const rows = Math.max(2, Math.floor((cssH - pitch) / pitch) + 1);
      const ox = (cssW - (cols - 1) * pitch) * 0.5;
      const oy = (cssH - (rows - 1) * pitch) * 0.5;
      const cx = cssW * 0.5;
      const cy = cssH * 0.5;
      const fadeIn = smoothstep(0, 0.24, Math.max(waitP, 0.24));
      for (let r = 0; r < rows; r++) {
        const y = oy + r * pitch;
        for (let c = 0; c < cols; c++) {
          const x = ox + c * pitch;
          const dist = Math.hypot(x - cx, y - cy) / st.scale;
          const v = clamp(0.5 + 0.5 * Math.sin(dist * 3.8 - breathTime * 2.1 + Math.sin(x * 0.02 + y * 0.02)), 0, 1);
          const dEdge = Math.min(x, y, cssW - x, cssH - y);
          const vig = 0.45 + 0.55 * smoothstep(8, 72, dEdge);
          const rad = mix(0.55, pitch * (st.dot / 100), v);
          const alpha = mix(0.1, 1, v) * vig * fadeIn;
          ctx.fillStyle = `rgba(${dotRgb[0]},${dotRgb[1]},${dotRgb[2]},${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (darkAmt > 0.2 && R < 0.33 && !reduced) {
        ctx.strokeStyle = `rgba(180,205,255,${((1 - R / 0.33) * 0.22 * darkAmt).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, cssW - 2, cssH - 2);
      }
    }

    if (R > 0.001) {
      const mips = this.bundle.mips;
      const mipLevel = reduced || st.fastMode ? 0 : Math.min(mips.length - 1, Math.round((1 - R) * 4));
      const src = mips[mipLevel];
      const scale = reduced || st.fastMode ? 1 : 1 + (st.zoom / 100) * (1 - R);
      const dw = cssW * scale;
      const dh = cssH * scale;
      const dx = (cssW - dw) * 0.5;
      const dy = (cssH - dh) * 0.5;
      ctx.save();
      ctx.globalAlpha = clamp(R, 0, 1);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(src, dx, dy, dw, dh);
      ctx.restore();
    }
  }

  destroy() {}
}

// ---------- 组件样式（严格遵守 --dp-* 令牌、@media hover 与三条 CSS 禁令） ----------

const CSS = `
:host {
  display: block;
  container-type: inline-size;
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f5);
  --_ink: var(--dp-ink, #161618);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(22, 22, 24, 0.11));
  --_radius: var(--dp-radius, 20px);
  --_inner-radius: max(8px, calc(var(--_radius) - 6px));
  --_box-bg: var(--dp-surface-subtle, #f2f2f3);
  --_dot-ink: var(--dp-ink, #1c1c1c);
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
  text-align: left;
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #161618);
  --_subtle: var(--dp-surface-subtle, #0e0e10);
  --_ink: var(--dp-ink, #f2f2f2);
  --_muted: var(--dp-muted, #8e8e96);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_box-bg: var(--dp-surface-subtle, #0e0e0f);
  --_dot-ink: var(--dp-ink, #f2f2f2);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
button, select, input { font: inherit; color: inherit; }
button { background: none; border: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:focus-visible, select:focus-visible, input:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.card {
  background-color: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 14px 36px -20px rgba(0, 0, 0, 0.22);
  transition: background-color 480ms ease-out, border-color 480ms ease-out, color 480ms ease-out;
}

/* 顶栏：扫光状态行 + 快捷操作 */
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 32px;
  flex-wrap: wrap;
}
.status-wrap {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.state-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background-color: var(--_accent);
  transition: background-color 240ms ease-out, transform 240ms ease-out;
}
.state-dot[data-state="done"] {
  background-color: #16a34a;
}
.state-dot[data-state="error"] {
  background-color: #dc2626;
}
.state-dot[data-state="paused"] {
  background-color: var(--_muted);
}

/* 96px 移动高光窗状态文字（双向 transform，零重绘） */
.sheen-mask {
  position: relative;
  display: inline-block;
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
  letter-spacing: -0.01em;
  overflow: hidden;
  white-space: nowrap;
}
.status-base {
  display: block;
  color: var(--_muted);
  transition: color 240ms ease-out;
}
.sheen-mask[data-done="1"] .status-base {
  color: var(--_ink);
}
.sheen-win {
  position: absolute;
  inset: 0 auto 0 0;
  width: 96px;
  overflow: hidden;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 32%, #000 68%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 32%, #000 68%, transparent 100%);
  animation: dp-sheen-box 1.7s linear infinite;
}
.sheen-copy {
  display: block;
  color: var(--_ink);
  white-space: nowrap;
  animation: dp-sheen-text 1.7s linear infinite;
}
.sheen-mask[data-active="0"] .sheen-win {
  display: none;
}
@keyframes dp-sheen-box {
  from { transform: translateX(-96px); }
  to { transform: translateX(260px); }
}
@keyframes dp-sheen-text {
  from { transform: translateX(96px); }
  to { transform: translateX(-260px); }
}

.head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.btn {
  height: 30px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--_line);
  background-color: var(--_subtle);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out, color 160ms ease-out;
}
.btn svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}
.btn svg .fill { fill: currentColor; stroke: none; }
.btn svg .knob { fill: var(--_surface); stroke: currentColor; }
.btn:active { transform: scale(0.96); }
.btn.primary {
  background-color: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}
.btn[aria-pressed="true"] {
  border-color: var(--_accent);
  color: var(--_accent);
}

/* 图像画框（同心圆角，固定画幅零跳动） */
.frame-shell {
  display: flex;
  justify-content: center;
  width: 100%;
}
.frame {
  position: relative;
  width: 100%;
  max-height: 410px;
  aspect-ratio: 4 / 3;
  border-radius: var(--_inner-radius);
  background-color: var(--_box-bg);
  border: 1px solid var(--_line);
  overflow: hidden;
  transition: background-color 480ms ease-out, border-color 480ms ease-out;
}
.frame[data-aspect="1:1"] { aspect-ratio: 1 / 1; max-width: 410px; }
.frame[data-aspect="3:4"] { aspect-ratio: 3 / 4; max-width: 310px; }
.frame[data-aspect="16:9"] { aspect-ratio: 16 / 9; max-width: 100%; }

.stage-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.frame-badges {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background-color: color-mix(in srgb, var(--_surface) 84%, transparent);
  color: var(--_ink);
  border: 1px solid var(--_line);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.badge.hidden { opacity: 0; }

/* 失败态浮层：冻结当前点阵并提供重试 */
.err-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  text-align: center;
  background-color: color-mix(in srgb, var(--_surface) 78%, transparent);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}
.err-overlay[hidden] { display: none; }
.err-msg {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
}
.err-msg svg {
  width: 15px;
  height: 15px;
  stroke: #dc2626;
  fill: none;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}

/* 三阶段进度条与拖拽观察轨 */
.timeline {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  background-color: var(--_subtle);
  border: 1px solid var(--_line);
}
.tl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--_muted);
}
.tl-steps {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.tl-step {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
  color: var(--_muted);
  transition: color 180ms ease-out;
}
.tl-step[data-on="1"] {
  color: var(--_ink);
  font-weight: 600;
}
.tl-step i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--_line);
  transition: background-color 180ms ease-out;
}
.tl-step[data-on="1"] i {
  background-color: var(--_accent);
}
.tl-pct {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_ink);
}

.scrub {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 20px;
  background: transparent;
  cursor: pointer;
}
.scrub::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 99px;
  background: linear-gradient(90deg, var(--_accent) var(--_p, 0%), var(--_line) var(--_p, 0%));
}
.scrub::-moz-range-track {
  height: 6px;
  border-radius: 99px;
  background: linear-gradient(90deg, var(--_accent) var(--_p, 0%), var(--_line) var(--_p, 0%));
}
.scrub::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -4px;
  border-radius: 50%;
  background-color: var(--_surface);
  border: 2px solid var(--_accent);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
}
.scrub::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background-color: var(--_surface);
  border: 2px solid var(--_accent);
}

/* 快捷控制区（画幅、等待、点阵×显影） */
.ctrl-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.ctrl-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 10px;
  background-color: var(--_subtle);
  border: 1px solid var(--_line);
  min-width: 0;
}
.ctrl-lbl {
  font-size: 12px;
  font-weight: 600;
  color: var(--_muted);
  white-space: nowrap;
  flex: none;
}
.seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background-color: var(--_surface);
  border: 1px solid var(--_line);
  min-width: 0;
}
.seg button {
  padding: 3px 7px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out;
}
.seg button[aria-pressed="true"] {
  background-color: var(--_accent);
  color: #ffffff;
}
.sel {
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0 6px;
  border-radius: 7px;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

/* 可折叠光学调参面板 */
.optics-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background-color: var(--_subtle);
  border: 1px solid var(--_line);
}
.optics-panel[hidden] { display: none; }
.optics-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.optics-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--_muted);
}
.optics-actions {
  display: inline-flex;
  gap: 6px;
}
.slider-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 14px;
}
.s-row {
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) 48px;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--_muted);
}
.s-row output {
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_ink);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.color-probe {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
  background-color: var(--_box-bg);
  color: var(--_dot-ink);
}

:host([controls="none"]) .timeline,
:host([controls="none"]) .ctrl-grid,
:host([controls="none"]) .optics-panel,
:host([controls="none"]) .head-actions {
  display: none;
}
:host([controls="compact"]) .ctrl-grid,
:host([controls="compact"]) .optics-panel {
  display: none;
}

@media (hover: hover) and (pointer: fine) {
  .btn:hover {
    border-color: var(--_accent);
  }
  .btn.primary:hover {
    opacity: 0.92;
  }
  .seg button:not([aria-pressed="true"]):hover {
    color: var(--_ink);
  }
}

@container (max-width: 500px) {
  .card { padding: 12px; gap: 10px; }
  .ctrl-grid { grid-template-columns: minmax(0, 1fr); }
  .slider-grid { grid-template-columns: minmax(0, 1fr); }
  .sheen-mask { font-size: 15px; }
  .btn { padding: 0 8px; font-size: 11.5px; }
  .seg button { padding: 3px 5px; font-size: 11px; }
}

@media (prefers-reduced-motion: reduce) {
  .sheen-win { display: none; }
  .card, .btn, .state-dot, .frame { transition: none; }
}
:host([reduced-motion]) .sheen-win { display: none; }
:host([reduced-motion]) .card,
:host([reduced-motion]) .btn,
:host([reduced-motion]) .state-dot,
:host([reduced-motion]) .frame { transition: none; }
`;

class DpImageGenLoading extends HTMLElement {
  static observedAttributes = [
    "pattern", "reveal", "aspect", "wait", "reveal-duration",
    "scene", "locale", "theme", "reduced-motion", "controls",
  ];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._pattern = "fbm";
    this._reveal = "halftone";
    this._aspect = "4:3";
    this._scene = 0;
    this._locale = "zh";
    this._waitMs = 2200;
    this._params = this._defaultsFor("fbm");
    this._modified = false;
    this._panelOpen = false;

    // 动画与状态机
    this._phase = "draft"; // draft | refining | revealing | done | error
    this._elapsed = 0; // 当前轮次已运行毫秒数（0 .. waitMs + revealMs）
    this._paused = false;
    this._breathTime = 0;
    this._raf = 0;
    this._lastTs = 0;
    this._inView = true;

    // 主题 480ms 渐变状态
    this._mountTs = performance.now();
    this._darkAmt = 0;
    this._darkTarget = 0;
    this._boxBg = [0.95, 0.95, 0.95];
    this._dotCol = [0.11, 0.11, 0.11];
    this._colorSyncCounter = 0;

    this._renderer = null;
    this._onContextLost = null;
    this._ro = null;
    this._io = null;
    this._mql = null;
    this._onMqlChange = null;
    this._built = false;
  }

  _initRenderer() {
    if (this._renderer || !this.$canvas) return;
    if (this._onContextLost) {
      this.$canvas.removeEventListener("webglcontextlost", this._onContextLost);
      this._onContextLost = null;
    }
    try {
      this._renderer = new GlRenderer(this.$canvas);
      this._onContextLost = (e) => {
        e.preventDefault();
        if (this._onContextLost) {
          this.$canvas.removeEventListener("webglcontextlost", this._onContextLost);
          this._onContextLost = null;
        }
        this._renderer?.destroy();
        this._renderer = null;
        const fresh = document.createElement("canvas");
        fresh.className = "stage-canvas";
        fresh.setAttribute("aria-hidden", "true");
        this.$canvas.replaceWith(fresh);
        this.$canvas = fresh;
        this._renderer = new Canvas2DRenderer(this.$canvas);
        this._uploadScene();
        this._requestFrame();
      };
      this.$canvas.addEventListener("webglcontextlost", this._onContextLost);
    } catch {
      this._renderer = new Canvas2DRenderer(this.$canvas);
    }
  }

  _defaultsFor(patId) {
    const p = PATTERNS.find((x) => x.id === patId) || PATTERNS[0];
    return { ...BASE_PARAMS, ...(p.defaults || {}) };
  }

  _isReduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._mql && this._mql.matches);
  }

  _t() {
    return COPY[this._locale === "en" ? "en" : "zh"];
  }

  connectedCallback() {
    if (!this._built) this._build();
    this._mountTs = performance.now();
    this._inView = true;
    this._initRenderer();
    this._syncFromAttrs();

    if (typeof window !== "undefined" && window.matchMedia) {
      this._mql?.removeEventListener?.("change", this._onMqlChange);
      this._mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._onMqlChange = () => this._requestFrame();
      this._mql.addEventListener?.("change", this._onMqlChange);
    }

    if (typeof ResizeObserver !== "undefined") {
      this._ro?.disconnect();
      this._ro = new ResizeObserver(() => this._requestFrame());
      this._ro.observe(this.$frame);
    }
    if (typeof IntersectionObserver !== "undefined") {
      this._io?.disconnect();
      this._io = new IntersectionObserver((entries) => {
        this._inView = entries.some((e) => e.isIntersecting);
        if (this._inView) this._ensureLoop();
      });
      this._io.observe(this);
    }

    this._syncColors(true);
    this._uploadScene();
    this._startCycle(false);
  }

  disconnectedCallback() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._ro?.disconnect();
    this._ro = null;
    this._io?.disconnect();
    this._io = null;
    this._mql?.removeEventListener?.("change", this._onMqlChange);
    this._mql = null;
    this._onMqlChange = null;
    if (this._onContextLost && this.$canvas) {
      this.$canvas.removeEventListener("webglcontextlost", this._onContextLost);
      this._onContextLost = null;
    }
    this._renderer?.destroy();
    this._renderer = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "pattern" && PATTERNS.some((p) => p.id === newVal)) {
      this._pattern = newVal;
      this._params = this._defaultsFor(newVal);
      this._modified = false;
      this._syncControlsUI();
      this._startCycle(false);
    } else if (name === "reveal" && REVEALS.some((r) => r.id === newVal)) {
      this._reveal = newVal;
      this._syncControlsUI();
      this._startCycle(false);
    } else if (name === "aspect" && ASPECTS[newVal]) {
      this._aspect = newVal;
      this.$frame.dataset.aspect = newVal;
      this._uploadScene();
      this._syncControlsUI();
      this._requestFrame();
    } else if (name === "wait") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._waitMs = clamp(n, 150, 5000);
        this._syncControlsUI();
        this._startCycle(false);
      }
    } else if (name === "reveal-duration") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._params.revealMs = clamp(n, 400, 3000);
        this._syncControlsUI();
        this._requestFrame();
      }
    } else if (name === "scene") {
      const idx = ((Number(newVal) || 0) % SCENES.length + SCENES.length) % SCENES.length;
      this._scene = idx;
      this._uploadScene();
      this._syncControlsUI();
      this._requestFrame();
    } else if (name === "locale") {
      this._locale = newVal === "en" ? "en" : "zh";
      this._renderText();
    } else if (name === "theme") {
      this._darkTarget = newVal === "dark" ? 1 : 0;
      const isInitial = performance.now() - this._mountTs < 120;
      if (isInitial) this._darkAmt = this._darkTarget;
      this._syncColors(isInitial);
      this._ensureLoop();
    } else if (name === "reduced-motion") {
      this._requestFrame();
    }
  }

  _syncFromAttrs() {
    const pat = this.getAttribute("pattern");
    if (pat && PATTERNS.some((p) => p.id === pat)) {
      this._pattern = pat;
      this._params = this._defaultsFor(pat);
    }
    const rev = this.getAttribute("reveal");
    if (rev && REVEALS.some((r) => r.id === rev)) this._reveal = rev;
    const asp = this.getAttribute("aspect");
    if (asp && ASPECTS[asp]) this._aspect = asp;
    const wt = Number(this.getAttribute("wait"));
    if (Number.isFinite(wt) && wt > 0) this._waitMs = clamp(wt, 150, 5000);
    const rd = Number(this.getAttribute("reveal-duration"));
    if (Number.isFinite(rd) && rd > 0) this._params.revealMs = clamp(rd, 400, 3000);
    const sc = Number(this.getAttribute("scene"));
    if (Number.isFinite(sc)) this._scene = ((sc % SCENES.length) + SCENES.length) % SCENES.length;
    this._locale = this.getAttribute("locale") === "en" ? "en" : "zh";
    this._darkTarget = this.getAttribute("theme") === "dark" ? 1 : 0;
    this._darkAmt = this._darkTarget;
    this.$frame.dataset.aspect = this._aspect;
    this._renderText();
    this._syncControlsUI();
  }

  _build() {
    this._built = true;
    const root = this.shadowRoot;
    root.innerHTML = `<style>${CSS}</style>
    <div class="card">
      <div class="head">
        <div class="status-wrap">
          <span class="state-dot" part="dot"></span>
          <div class="sheen-mask" data-dp-clip-ok="1" data-active="1" data-done="0">
            <span class="status-base"></span>
            <span class="sheen-win" aria-hidden="true"><span class="sheen-copy"></span></span>
          </div>
        </div>
        <div class="head-actions">
          <button type="button" class="btn" data-act="pause" aria-pressed="false"></button>
          <button type="button" class="btn primary" data-act="regen"></button>
          <button type="button" class="btn" data-act="tune" aria-expanded="false"></button>
        </div>
      </div>

      <div class="frame-shell">
        <div class="frame" data-aspect="4:3" data-dp-clip-ok="1">
          <canvas class="stage-canvas" aria-hidden="true"></canvas>
          <div class="frame-badges">
            <span class="badge" data-el="scene-badge"></span>
            <span class="badge hidden" data-el="hint-badge"></span>
          </div>
          <div class="err-overlay" hidden>
            <div class="err-msg">${ICON.alert}<span data-el="err-text"></span></div>
            <button type="button" class="btn primary" data-act="retry"></button>
          </div>
        </div>
      </div>

      <div class="timeline">
        <div class="tl-head">
          <div class="tl-steps">
            <span class="tl-step" data-step="0"><i></i><span data-lbl="step0"></span></span>
            <span class="tl-step" data-step="1"><i></i><span data-lbl="step1"></span></span>
            <span class="tl-step" data-step="2"><i></i><span data-lbl="step2"></span></span>
          </div>
          <span class="tl-pct" data-el="pct">0%</span>
        </div>
        <input class="scrub" type="range" min="0" max="1000" value="0" step="1">
      </div>

      <div class="ctrl-grid">
        <div class="ctrl-cell">
          <span class="ctrl-lbl" data-lbl="aspect"></span>
          <div class="seg" role="group" data-group="aspect">
            ${Object.keys(ASPECTS).map((a) => `<button type="button" data-aspect-btn="${a}" aria-pressed="false">${a}</button>`).join("")}
          </div>
        </div>
        <div class="ctrl-cell">
          <span class="ctrl-lbl" data-lbl="wait"></span>
          <div class="seg" role="group" data-group="wait">
            ${WAIT_PRESETS.map((ms) => `<button type="button" data-wait-btn="${ms}" aria-pressed="false">${(ms / 1000).toFixed(1)}s</button>`).join("")}
          </div>
        </div>
        <div class="ctrl-cell">
          <label class="ctrl-lbl" for="sel-pat" data-lbl="pattern"></label>
          <select id="sel-pat" class="sel" data-sel="pattern"></select>
        </div>
        <div class="ctrl-cell">
          <label class="ctrl-lbl" for="sel-rev" data-lbl="reveal"></label>
          <select id="sel-rev" class="sel" data-sel="reveal"></select>
        </div>
      </div>

      <div class="optics-panel" hidden>
        <div class="optics-bar">
          <span class="optics-title" data-lbl="optics"></span>
          <div class="optics-actions">
            <button type="button" class="btn" data-act="fail"></button>
            <button type="button" class="btn" data-act="reset" hidden></button>
          </div>
        </div>
        <div class="slider-grid" data-el="sliders"></div>
      </div>

      <span class="sr-only" aria-live="polite" data-el="live"></span>
      <span class="color-probe" aria-hidden="true"></span>
    </div>`;

    this.$probe = root.querySelector(".color-probe");

    this.$dot = root.querySelector(".state-dot");
    this.$sheen = root.querySelector(".sheen-mask");
    this.$statusBase = root.querySelector(".status-base");
    this.$sheenCopy = root.querySelector(".sheen-copy");
    this.$frame = root.querySelector(".frame");
    this.$canvas = root.querySelector(".stage-canvas");
    this.$sceneBadge = root.querySelector('[data-el="scene-badge"]');
    this.$hintBadge = root.querySelector('[data-el="hint-badge"]');
    this.$errOverlay = root.querySelector(".err-overlay");
    this.$errText = root.querySelector('[data-el="err-text"]');
    this.$btnPause = root.querySelector('[data-act="pause"]');
    this.$btnRegen = root.querySelector('[data-act="regen"]');
    this.$btnTune = root.querySelector('[data-act="tune"]');
    this.$btnRetry = root.querySelector('[data-act="retry"]');
    this.$btnFail = root.querySelector('[data-act="fail"]');
    this.$btnReset = root.querySelector('[data-act="reset"]');
    this.$scrub = root.querySelector(".scrub");
    this.$pct = root.querySelector('[data-el="pct"]');
    this.$steps = [...root.querySelectorAll(".tl-step")];
    this.$selPat = root.querySelector('[data-sel="pattern"]');
    this.$selRev = root.querySelector('[data-sel="reveal"]');
    this.$optics = root.querySelector(".optics-panel");
    this.$sliders = root.querySelector('[data-el="sliders"]');
    this.$live = root.querySelector('[data-el="live"]');

    // 事件绑定（渲染器在 connectedCallback 中统一初始化，保证重挂可重建）
    this.$btnRegen.addEventListener("click", () => this.regenerate());
    this.$btnRetry.addEventListener("click", () => this.replay());
    this.$btnPause.addEventListener("click", () => (this._paused ? this.resume() : this.pause()));
    this.$btnTune.addEventListener("click", () => {
      this._panelOpen = !this._panelOpen;
      this.$optics.hidden = !this._panelOpen;
      this.$btnTune.setAttribute("aria-expanded", String(this._panelOpen));
      this.$btnTune.setAttribute("aria-pressed", String(this._panelOpen));
    });
    this.$btnFail.addEventListener("click", () => this.simulateError());
    this.$btnReset.addEventListener("click", () => {
      this._params = this._defaultsFor(this._pattern);
      this._waitMs = 2200;
      this._modified = false;
      this._syncControlsUI();
      this._requestFrame();
    });

    root.querySelectorAll("[data-aspect-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._aspect = btn.dataset.aspectBtn;
        this.$frame.dataset.aspect = this._aspect;
        this._uploadScene();
        this._syncControlsUI();
        this._emitConfig();
        this._requestFrame();
      });
    });

    root.querySelectorAll("[data-wait-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._waitMs = Number(btn.dataset.waitBtn);
        this._syncControlsUI();
        this._emitConfig();
        this._startCycle(false);
      });
    });

    this.$selPat.addEventListener("change", () => {
      this._pattern = this.$selPat.value;
      const meta = PATTERNS.find((p) => p.id === this._pattern);
      this._params = this._defaultsFor(this._pattern);
      if (meta && !this._modified) this._reveal = meta.pair;
      this._modified = false;
      this._syncControlsUI();
      this._emitConfig();
      this._startCycle(false);
    });

    this.$selRev.addEventListener("change", () => {
      this._reveal = this.$selRev.value;
      this._syncControlsUI();
      this._emitConfig();
      this._startCycle(false);
    });

    this.$scrub.addEventListener("input", () => {
      this.seek(Number(this.$scrub.value) / 1000);
    });
  }

  _renderText() {
    const t = this._t();
    const isEn = this._locale === "en";
    this.shadowRoot.querySelector('[data-lbl="step0"]').textContent = t.stageDraft;
    this.shadowRoot.querySelector('[data-lbl="step1"]').textContent = t.stageRefine;
    this.shadowRoot.querySelector('[data-lbl="step2"]').textContent = t.stageDone;
    this.shadowRoot.querySelector('[data-lbl="aspect"]').textContent = t.aspect;
    this.shadowRoot.querySelector('[data-lbl="wait"]').textContent = t.wait;
    this.shadowRoot.querySelector('[data-lbl="pattern"]').textContent = t.pattern;
    this.shadowRoot.querySelector('[data-lbl="reveal"]').textContent = t.revealLbl;
    this.shadowRoot.querySelector('[data-lbl="optics"]').textContent = t.tune;
    this.$scrub.setAttribute("aria-label", t.scrubAria);
    this.$errText.textContent = t.error;
    this.$btnRetry.innerHTML = `${ICON.regen}<span>${t.retry}</span>`;
    this.$btnRegen.innerHTML = `${ICON.regen}<span>${t.regen}</span>`;
    this.$btnTune.innerHTML = `${ICON.sliders}<span>${t.tune}</span>`;
    this.$btnFail.textContent = t.failTest;
    this.$btnReset.innerHTML = `${ICON.reset}<span>${t.reset}</span>`;

    this.$selPat.innerHTML = PATTERNS.map(
      (p) => `<option value="${p.id}">${isEn ? p.en : p.zh}</option>`
    ).join("");
    this.$selRev.innerHTML = REVEALS.map(
      (r) => `<option value="${r.id}">${isEn ? r.en : r.zh}</option>`
    ).join("");

    // 构建调参滑块行（双击单行恢复默认）
    this.$sliders.innerHTML = t.sliders
      .map(
        ([key, label, min, max, step, unit]) => `
        <div class="s-row" data-srow="${key}">
          <span>${label}</span>
          <input class="scrub" type="range" data-param="${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}">
          <output data-out="${key}" data-unit="${unit}"></output>
        </div>`
      )
      .join("");

    this.$sliders.querySelectorAll("input[data-param]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.param;
        const val = Number(inp.value);
        if (key === "waitMs") this._waitMs = val;
        else this._params[key] = val;
        this._modified = true;
        this._syncControlsUI();
        this._requestFrame();
      });
    });

    this.$sliders.querySelectorAll("[data-srow]").forEach((row) => {
      row.addEventListener("dblclick", () => {
        const key = row.dataset.srow;
        const def = this._defaultsFor(this._pattern);
        if (key === "waitMs") this._waitMs = 2200;
        else if (key in def) this._params[key] = def[key];
        this._syncControlsUI();
        this._requestFrame();
      });
    });

    this._syncControlsUI();
    this._updateStatusUI();
  }

  _syncControlsUI() {
    const t = this._t();
    const isEn = this._locale === "en";
    this.$selPat.value = this._pattern;
    this.$selRev.value = this._reveal;
    this.$btnPause.innerHTML = this._paused
      ? `${ICON.play}<span>${t.resume}</span>`
      : `${ICON.pause}<span>${t.pause}</span>`;
    this.$btnPause.setAttribute("aria-pressed", String(this._paused));

    this.shadowRoot.querySelectorAll("[data-aspect-btn]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.aspectBtn === this._aspect));
    });
    this.shadowRoot.querySelectorAll("[data-wait-btn]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.waitBtn) === Math.round(this._waitMs)));
    });

    this.$sliders.querySelectorAll("input[data-param]").forEach((inp) => {
      const key = inp.dataset.param;
      const val = key === "waitMs" ? this._waitMs : this._params[key];
      inp.value = String(val);
      const pct = ((val - Number(inp.min)) / (Number(inp.max) - Number(inp.min))) * 100;
      inp.style.setProperty("--_p", `${pct.toFixed(1)}%`);
      const out = this.$sliders.querySelector(`output[data-out="${key}"]`);
      if (out) out.textContent = `${Math.round(val)}${out.dataset.unit}`;
    });

    this.$btnReset.hidden = !this._modified;
    const sc = SCENES[this._scene] || SCENES[0];
    this.$sceneBadge.textContent = isEn ? sc.en : sc.zh;
  }

  _uploadScene() {
    if (!this._renderer) return;
    const bundle = getArtworkCanvas(this._scene, this._aspect);
    this._renderer.uploadArtwork(bundle, `${this._scene}:${this._aspect}`);
  }

  _syncColors(immediate) {
    const probe = this.$probe || this.$frame;
    const cs = getComputedStyle(probe);
    const nextBg = parseRgb(cs.backgroundColor, this._darkTarget > 0.5 ? [0.055, 0.055, 0.06] : [0.95, 0.95, 0.95]);
    const nextDot = parseRgb(cs.color, this._darkTarget > 0.5 ? [0.95, 0.95, 0.95] : [0.11, 0.11, 0.11]);
    if (immediate) {
      this._boxBg = nextBg;
      this._dotCol = nextDot;
    } else {
      for (let i = 0; i < 3; i++) {
        this._boxBg[i] = mix(this._boxBg[i], nextBg[i], 0.24);
        this._dotCol[i] = mix(this._dotCol[i], nextDot[i], 0.24);
      }
    }
  }

  _totalMs() {
    const rev = this._isReduced() ? 200 : this._waitMs <= 300 ? 320 : this._params.revealMs;
    const wait = this._waitMs <= 300 ? 0 : this._waitMs;
    return wait + rev;
  }

  _startCycle(advanceScene) {
    if (advanceScene) {
      this._scene = (this._scene + 1) % SCENES.length;
      this._uploadScene();
    }
    this._elapsed = 0;
    this._paused = false;
    this._phase = this._waitMs <= 300 ? "revealing" : "draft";
    this.$errOverlay.hidden = true;
    this._syncControlsUI();
    this._updateStatusUI();
    this._emitPhase();
    this._ensureLoop();
  }

  // ---------- 公共方法 ----------

  replay() {
    this._startCycle(false);
  }

  regenerate() {
    this._startCycle(true);
  }

  pause() {
    if (this._phase === "error") return;
    this._paused = true;
    this._syncControlsUI();
    this._updateStatusUI();
    this._renderOnce();
  }

  resume() {
    if (this._phase === "error") {
      this.replay();
      return;
    }
    if (this._phase === "done") {
      this._startCycle(false);
      return;
    }
    this._paused = false;
    this._lastTs = 0;
    this._syncControlsUI();
    this._updateStatusUI();
    this._ensureLoop();
  }

  seek(progress01) {
    const p = clamp(Number(progress01) || 0, 0, 1);
    this.$errOverlay.hidden = true;
    this._paused = true;
    const total = this._totalMs();
    this._elapsed = p * total;
    this._updatePhaseFromElapsed();
    this._syncControlsUI();
    this._updateStatusUI();
    this._renderOnce();
  }

  simulateError() {
    this._phase = "error";
    this._paused = true;
    this.$errOverlay.hidden = false;
    this._syncControlsUI();
    this._updateStatusUI();
    this._emitPhase();
    this._renderOnce();
  }

  // ---------- 状态更新与渲染循环 ----------

  _updatePhaseFromElapsed() {
    const fast = this._waitMs <= 300;
    const wait = fast ? 0 : this._waitMs;
    const total = this._totalMs();
    const prev = this._phase;

    if (this._elapsed >= total) {
      this._phase = "done";
    } else if (fast || this._elapsed >= wait) {
      this._phase = "revealing";
    } else if (this._elapsed >= Math.min(1300, wait * 0.55)) {
      this._phase = "refining";
    } else {
      this._phase = "draft";
    }

    if (prev !== this._phase) {
      this._updateStatusUI();
      this._emitPhase();
      if (this._phase === "done") {
        this.dispatchEvent(
          new CustomEvent("dp-complete", {
            bubbles: true,
            composed: true,
            detail: { pattern: this._pattern, reveal: this._reveal, scene: this._scene, aspect: this._aspect },
          })
        );
      }
    }
  }

  _updateStatusUI() {
    const t = this._t();
    const fast = this._waitMs <= 300;
    let label = t.draft;
    if (this._phase === "error") label = t.error;
    else if (this._phase === "done") label = fast ? t.fast : t.done;
    else if (this._phase === "revealing") label = t.reveal;
    else if (this._phase === "refining") label = t.refine;

    this.$statusBase.textContent = label;
    this.$sheenCopy.textContent = label;
    const sheenActive = !this._paused && (this._phase === "draft" || this._phase === "refining" || this._phase === "revealing");
    this.$sheen.dataset.active = sheenActive ? "1" : "0";
    this.$sheen.dataset.done = this._phase === "done" ? "1" : "0";
    this.$dot.dataset.state = this._paused && this._phase !== "error" ? "paused" : this._phase;

    if (this.$live.textContent !== label) this.$live.textContent = label;

    // 底部提示徽章（暂停观察中间态或快速通道）
    if (this._paused && this._phase !== "error" && this._phase !== "done") {
      this.$hintBadge.textContent = t.pausedTag;
      this.$hintBadge.classList.remove("hidden");
    } else if (fast) {
      this.$hintBadge.textContent = t.fastHint;
      this.$hintBadge.classList.remove("hidden");
    } else {
      this.$hintBadge.classList.add("hidden");
    }

    // 三阶段高亮
    const stepIdx = this._phase === "done" ? 2 : this._phase === "refining" || this._phase === "revealing" ? 1 : 0;
    this.$steps.forEach((el, idx) => {
      el.dataset.on = idx <= stepIdx && this._phase !== "error" ? "1" : "0";
    });
  }

  _emitPhase() {
    this.dispatchEvent(
      new CustomEvent("dp-phase-change", {
        bubbles: true,
        composed: true,
        detail: { phase: this._phase, progress: clamp(this._elapsed / (this._totalMs() || 1), 0, 1) },
      })
    );
  }

  _emitConfig() {
    this.dispatchEvent(
      new CustomEvent("dp-config-change", {
        bubbles: true,
        composed: true,
        detail: {
          pattern: this._pattern,
          reveal: this._reveal,
          aspect: this._aspect,
          wait: this._waitMs,
          revealDuration: this._params.revealMs,
        },
      })
    );
  }

  _requestFrame() {
    if (!this._raf) this._renderOnce();
  }

  _ensureLoop() {
    if (this._raf || !this._inView) return;
    this._lastTs = 0;
    const tick = (ts) => {
      const dt = this._lastTs ? Math.min(64, ts - this._lastTs) : 16;
      this._lastTs = ts;

      // 主题 480ms 平滑过渡
      const darkDiff = this._darkTarget - this._darkAmt;
      if (Math.abs(darkDiff) > 0.002) {
        const step = dt / 480;
        this._darkAmt = darkDiff > 0 ? Math.min(this._darkTarget, this._darkAmt + step) : Math.max(this._darkTarget, this._darkAmt - step);
      } else {
        this._darkAmt = this._darkTarget;
      }

      this._colorSyncCounter = (this._colorSyncCounter + 1) % 6;
      if (this._colorSyncCounter === 0) this._syncColors(false);

      const reduced = this._isReduced();
      if (!this._paused && this._phase !== "error" && this._phase !== "done") {
        this._elapsed += dt;
        if (!reduced) {
          this._breathTime += (dt / 1000) * (this._params.breathing / 100);
        }
        this._updatePhaseFromElapsed();
      }

      this._renderOnce();

      const stillDarkAnimating = Math.abs(this._darkTarget - this._darkAmt) > 0.002;
      const shouldKeepRunning =
        this._inView &&
        ((!this._paused && this._phase !== "done" && this._phase !== "error") || stillDarkAnimating);

      if (shouldKeepRunning) {
        this._raf = requestAnimationFrame(tick);
      } else {
        // 落定且无过渡时立即停止渲染循环，零 GPU 开销
        this._raf = 0;
      }
    };
    this._raf = requestAnimationFrame(tick);
  }

  _renderOnce() {
    if (!this._renderer || !this.$frame) return;
    const rect = this.$frame.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    this._syncColors(false);

    const fastMode = this._waitMs <= 300;
    const wait = fastMode ? 0 : this._waitMs;
    const revDur = this._isReduced() ? 200 : fastMode ? 320 : this._params.revealMs;
    const total = wait + revDur;
    const overall = clamp(this._elapsed / (total || 1), 0, 1);

    const waitP = fastMode ? 1 : clamp(this._elapsed / (wait || 1), 0, 1);
    const rawR = this._elapsed <= wait ? 0 : clamp((this._elapsed - wait) / (revDur || 1), 0, 1);
    const R = this._isReduced() || fastMode ? rawR : easeReveal(rawR);

    this.$scrub.value = String(Math.round(overall * 1000));
    this.$scrub.style.setProperty("--_p", `${(overall * 100).toFixed(1)}%`);
    this.$pct.textContent = `${Math.round(overall * 100)}%`;

    const radPx = parseFloat(getComputedStyle(this.$frame).borderTopLeftRadius) || 14;
    const patIdx = Math.max(0, PATTERNS.findIndex((p) => p.id === this._pattern));
    const revIdx = Math.max(0, REVEALS.findIndex((r) => r.id === this._reveal));

    this._renderer.render({
      cssW: rect.width,
      cssH: rect.height,
      dpr: Math.min(2, globalThis.devicePixelRatio || 1),
      pitch: this._params.pitch,
      dot: this._params.dot,
      scale: this._params.scale,
      zoom: this._params.zoom,
      blur: this._params.blur,
      dispersion: this._params.dispersion,
      bend: this._params.bend,
      edgeGlow: this._params.edgeGlow,
      dotGlow: this._params.dotGlow,
      breathTime: this._isReduced() ? 1.2 : this._breathTime,
      waitP,
      R,
      rawR,
      fastMode,
      darkAmt: this._darkAmt,
      reduced: this._isReduced(),
      radius: radPx,
      patternIdx: patIdx,
      revealIdx: revIdx,
      boxBg: this._boxBg,
      dotCol: this._dotCol,
    });
  }
}

if (!customElements.get("dp-image-gen-loading")) {
  customElements.define("dp-image-gen-loading", DpImageGenLoading);
}

export { DpImageGenLoading, PATTERNS, REVEALS };
