/**
 * <dp-bezier-glyph-inspector> — 字形贝塞尔几何解剖台
 *
 * 灵感参考 makingsoftware.com/chapters/how-to-make-a-font（X 收藏 209：做字体的交互式图解），
 * 全部轮廓数据、三次贝塞尔解析曲率引擎、非零环绕光栅化器与交互界面均为原创零依赖实现。
 *
 * 核心能力：
 * - 内置 a / g / S / 永 四枚原创字形轮廓标本（1000 UPM 标准字框），支持手拖锚点与控制柄；
 * - 实时解析「曲率梳（Curvature Comb）」刺毛：按 κ(t) = (x'y'' - y'x'') / (x'^2 + y'^2)^(3/2) 区分正负曲率与连续性跳变；
 * - 实时「低分辨率像素格光栅化命中（Grid Fitting）」：按非零环绕数对像素中心采样，拖动几个 UPM 即见像素翻格；
 * - 排版度量线与视觉过冲（Ascender / Cap / x-height / Baseline / Descender / ±18 UPM Overshoot）；
 * - 右侧小字号多档矢量预览 + 真实低分辨率单色点阵缩略图随拖动实时同步重绘。
 *
 * 属性：glyph (a | g | S | 永)、comb (on | off)、grid (on | off)、metrics (on | off)、
 *       ppem (16 | 20 | 24)、theme="dark"、reduced-motion
 * 方法：selectGlyph(id)、resetGlyph()、setOverlay(name, on)、replay()
 * 事件：dp-change、dp-glyph、dp-overlay
 */

const SVG_NS = "http://www.w3.org/2000/svg";

const METRICS = Object.freeze({
  upm: 1000,
  ascender: 800,
  cap: 720,
  xHeight: 520,
  baseline: 0,
  descender: -200,
  overshoot: 18,
});

const VIEW = Object.freeze({
  width: 520,
  height: 460,
  scale: 0.4,
  baselineY: 354,
  centerX: 288,
});

const VALID_PPEM = Object.freeze({ 16: 16, 20: 20, 24: 24 });

function n(x, y, inDx, inDy, outDx, outDy, smooth = true) {
  return { x, y, inDx, inDy, outDx, outDy, smooth };
}

/**
 * 四枚原创 1000 UPM 三次贝塞尔字形标本（Y 轴向上，Baseline = 0）。
 * role: "outer" 统一顺时针（+1），role: "counter" 统一逆时针（-1），匹配 OpenType 非零环绕规则。
 */
const GLYPH_PRESETS = Object.freeze({
  a: Object.freeze({
    id: "a",
    label: "a",
    title: "双层小写 a",
    tag: "人文无衬线 · 字肚过冲",
    advance: 570,
    demoNode: { contour: 0, node: 1, part: "out", dx: 46, dy: -32 },
    context: ["H", null, "n", null],
    note: "圆弧顶与字肚底分别突破 x-height 与 Baseline ±18 UPM，才能在视觉上与平头笔画齐平。",
    contours: [
      {
        role: "outer",
        nodes: [
          n(114, 404, 0, 0, 22, 86, false),
          n(288, 538, -94, 0, 106, 0, true),
          n(458, 362, 0, 102, 0, -46, true),
          n(458, 0, 0, 0, 0, 0, false),
          n(376, 0, 0, 0, 0, 0, false),
          n(376, 74, 0, 0, -34, -52, false),
          n(226, -18, 66, 0, -86, 0, true),
          n(76, 148, 0, -94, 0, 96, true),
          n(242, 304, -92, 0, 62, 4, true),
          n(376, 326, -38, -6, 0, 0, false),
          n(376, 364, 0, 0, 0, 56, false),
          n(280, 458, 58, 0, -58, 0, true),
          n(194, 382, 18, 48, 0, 0, false),
        ],
      },
      {
        role: "counter",
        nodes: [
          n(256, 238, 54, 4, -60, 0, true),
          n(160, 148, 0, 52, 0, -52, true),
          n(248, 60, -54, 0, 68, 0, true),
          n(376, 152, -14, -56, 0, 0, false),
          n(376, 254, 0, 0, -38, -8, false),
        ],
      },
    ],
  }),
  g: Object.freeze({
    id: "g",
    label: "g",
    title: "单层小写 g",
    tag: "降部钩尾 · 满量程度量",
    advance: 590,
    demoNode: { contour: 0, node: 6, part: "in", dx: -44, dy: -36 },
    context: ["p", null, "o", null],
    note: "同时跨越 x-height 过冲、Baseline 过冲与 Descender 降部线，拖动尾钩可直观看见低像素降部裁切。",
    contours: [
      {
        role: "outer",
        nodes: [
          n(78, 260, 0, -154, 0, 154, true),
          n(276, 538, -118, 0, 74, 0, true),
          n(430, 444, -24, 62, 0, 0, false),
          n(430, 520, 0, 0, 0, 0, false),
          n(514, 520, 0, 0, 0, 0, false),
          n(514, 24, 0, 0, 0, -138, false),
          n(290, -214, 132, 0, -96, 0, true),
          n(108, -118, 42, -58, 0, 0, false),
          n(172, -56, 0, 0, 32, -46, false),
          n(290, -134, -64, 0, 84, 0, true),
          n(430, 22, 0, -90, 0, 0, false),
          n(430, 86, 0, 0, -24, -66, false),
          n(274, -18, 76, 0, -116, 0, true),
        ],
      },
      {
        role: "counter",
        nodes: [
          n(294, 456, 78, 0, -78, 0, true),
          n(164, 260, 0, 114, 0, -114, true),
          n(294, 64, -78, 0, 78, 0, true),
          n(430, 260, 0, -114, 0, 114, true),
        ],
      },
    ],
  }),
  S: Object.freeze({
    id: "S",
    label: "S",
    title: "大写 S",
    tag: "曲率拐点 · 反弯脊柱",
    advance: 620,
    demoNode: { contour: 0, node: 4, part: "out", dx: 42, dy: 44 },
    context: ["H", null, "O", null],
    note: "脊柱中段是经典的曲率拐点：曲率梳在此归零并换侧变色，任意打断平滑都会立刻暴露折角跳变。",
    contours: [
      {
        role: "outer",
        nodes: [
          n(532, 558, -16, 108, 0, 0, false),
          n(442, 540, 0, 0, -14, 68, false),
          n(308, 656, 76, 0, -74, 0, true),
          n(184, 544, 0, 66, 0, -68, true),
          n(324, 412, -88, 22, 116, -28, true),
          n(548, 206, 0, 118, 0, -130, true),
          n(308, -18, 140, 0, -146, 0, true),
          n(70, 174, 12, -118, 0, 0, false),
          n(160, 192, 0, 0, 14, -74, false),
          n(308, 66, -82, 0, 82, 0, true),
          n(456, 200, 0, -76, 0, 74, true),
          n(306, 326, 96, -24, -112, 28, true),
          n(94, 536, 0, -116, 0, 116, true),
          n(312, 738, -128, 0, 132, 0, true),
        ],
      },
    ],
  }),
  永: Object.freeze({
    id: "永",
    label: "永",
    title: "汉字 永",
    tag: "多轮廓叠加 · 非零环绕",
    advance: 840,
    demoNode: { contour: 4, node: 1, part: "out", dx: 48, dy: 34 },
    context: ["文", null, "字", null],
    note: "五组独立笔画轮廓以非零环绕规则无缝融墨；在 16px 低分网格下，撇捺曲率微调直接决定字怀是否粘连。",
    contours: [
      // 1. 顶部侧点
      {
        role: "outer",
        nodes: [
          n(376, 732, 0, 0, 44, -18, false),
          n(486, 616, 12, 34, -12, -34, true),
          n(424, 566, 24, 14, -36, 30, false),
          n(326, 682, 22, -32, 0, 0, false),
        ],
      },
      // 2. 横折竖钩
      {
        role: "outer",
        nodes: [
          n(228, 526, 0, 0, 0, 0, false),
          n(460, 526, 0, 0, 0, 0, false),
          n(458, -28, 2, 86, -2, -68, false),
          n(336, -126, 62, 0, -34, 10, true),
          n(248, -42, 22, -40, 0, 0, false),
          n(294, 8, 0, 0, 22, -32, false),
          n(376, -34, -22, -6, 0, 32, false),
          n(378, 456, 0, 0, 0, 0, false),
          n(228, 456, 0, 0, 0, 0, false),
        ],
      },
      // 3. 左横撇
      {
        role: "outer",
        nodes: [
          n(102, 364, 0, 0, 0, 0, false),
          n(318, 364, 0, 0, 0, 0, false),
          n(252, 162, 32, 74, -44, -84, true),
          n(78, -12, 62, 42, 0, 0, false),
          n(138, -60, 0, 0, 66, 48, false),
          n(296, 134, -34, -68, 14, 52, true),
          n(314, 294, 0, 0, 0, 0, false),
          n(102, 294, 0, 0, 0, 0, false),
        ],
      },
      // 4. 右上短撇
      {
        role: "outer",
        nodes: [
          n(680, 496, 0, 0, 0, 0, false),
          n(744, 434, 0, 0, -72, -56, false),
          n(456, 256, 98, 44, 0, 0, false),
          n(438, 316, 0, 0, 92, 54, false),
        ],
      },
      // 5. 右下舒展捺
      {
        role: "outer",
        nodes: [
          n(448, 332, 0, 0, 38, -88, false),
          n(596, 110, -56, 64, 56, -64, true),
          n(790, -14, -74, 20, 0, 0, false),
          n(736, -100, 0, 0, -86, 36, false),
          n(548, 58, 48, -56, -48, 56, true),
          n(428, 224, 34, -54, 0, 0, false),
        ],
      },
    ],
  }),
});

const GLYPH_ORDER = Object.freeze(["a", "g", "S", "永"]);

const PREVIEW_SIZES = Object.freeze([32, 20, 14, 11]);

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function cloneContours(contours) {
  return contours.map((c) => ({
    role: c.role,
    nodes: c.nodes.map((pt) => ({ ...pt })),
  }));
}

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

/** 将某条闭合轮廓拆成三次贝塞尔段列表 */
function getSegments(contour) {
  const nodes = contour.nodes;
  const len = nodes.length;
  const segs = [];
  for (let i = 0; i < len; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % len];
    const p0 = { x: a.x, y: a.y };
    const p1 = { x: a.x + a.outDx, y: a.y + a.outDy };
    const p2 = { x: b.x + b.inDx, y: b.y + b.inDy };
    const p3 = { x: b.x, y: b.y };
    const isLine =
      Math.abs(a.outDx) < 0.01 &&
      Math.abs(a.outDy) < 0.01 &&
      Math.abs(b.inDx) < 0.01 &&
      Math.abs(b.inDy) < 0.01;
    segs.push({ p0, p1, p2, p3, isLine, from: i, to: (i + 1) % len });
  }
  return segs;
}

/** 三次贝塞尔点、一阶导、二阶导与带符号曲率 κ */
function evalCubic(seg, t) {
  const { p0, p1, p2, p3 } = seg;
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const x = uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x;
  const y = uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y;

  const dx = 3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
  const dy = 3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);

  const ddx = 6 * u * (p2.x - 2 * p1.x + p0.x) + 6 * t * (p3.x - 2 * p2.x + p1.x);
  const ddy = 6 * u * (p2.y - 2 * p1.y + p0.y) + 6 * t * (p3.y - 2 * p2.y + p1.y);

  const speed = Math.hypot(dx, dy);
  const denom = speed * speed * speed;
  const kappa = denom > 1e-6 ? (dx * ddy - dy * ddx) / denom : 0;
  // 法向量（Y-up 下指向轮廓外侧：顺时针轮廓向右转是内侧，向左转 (-dy, dx) 指向外侧）
  const nx = speed > 1e-6 ? -dy / speed : 0;
  const ny = speed > 1e-6 ? dx / speed : 0;
  return { x, y, dx, dy, speed, kappa, nx, ny };
}

/** 离散化闭合轮廓为多边形点列（用于环绕方向检查与低分像素光栅化） */
function flattenContour(contour, stepsPerCurve = 18) {
  const pts = [];
  const segs = getSegments(contour);
  for (const seg of segs) {
    if (seg.isLine) {
      pts.push({ x: seg.p0.x, y: seg.p0.y });
    } else {
      for (let i = 0; i < stepsPerCurve; i++) {
        const t = i / stepsPerCurve;
        const ev = evalCubic(seg, t);
        pts.push({ x: ev.x, y: ev.y });
      }
    }
  }
  return pts;
}

/** Y-up 坐标下的有向面积：正值=逆时针，负值=顺时针 */
function signedAreaYUp(pts) {
  let sum = 0;
  const len = pts.length;
  for (let i = 0; i < len; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % len];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

/** 确保 outer 轮廓为顺时针（area < 0），counter 轮廓为逆时针（area > 0） */
function normalizeContourWinding(contours) {
  for (const c of contours) {
    const pts = flattenContour(c, 8);
    const area = signedAreaYUp(pts);
    const wantNeg = c.role !== "counter";
    if ((wantNeg && area > 0) || (!wantNeg && area < 0)) {
      c.nodes.reverse();
      for (const pt of c.nodes) {
        const tx = pt.inDx;
        const ty = pt.inDy;
        pt.inDx = pt.outDx;
        pt.inDy = pt.outDy;
        pt.outDx = tx;
        pt.outDy = ty;
      }
    }
  }
  return contours;
}

/** 非零环绕数判断点是否在多轮廓字形内部（标准 OpenType 扫描转换规则） */
function isPointInsideGlyph(px, py, polygons) {
  let winding = 0;
  for (const poly of polygons) {
    const len = poly.length;
    for (let i = 0; i < len; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % len];
      if (a.y <= py) {
        if (b.y > py) {
          const cross = (b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y);
          if (cross > 0) winding++;
        }
      } else {
        if (b.y <= py) {
          const cross = (b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y);
          if (cross < 0) winding--;
        }
      }
    }
  }
  return winding !== 0;
}

/** 将轮廓转为 SVG Path 字符串（允许指定任意坐标系映射函数） */
function contoursToPathD(contours, mapX, mapY) {
  const parts = [];
  for (const c of contours) {
    const nodes = c.nodes;
    const len = nodes.length;
    if (!len) continue;
    parts.push(`M ${mapX(nodes[0].x).toFixed(2)} ${mapY(nodes[0].y).toFixed(2)}`);
    for (let i = 0; i < len; i++) {
      const a = nodes[i];
      const b = nodes[(i + 1) % len];
      const isLine =
        Math.abs(a.outDx) < 0.01 &&
        Math.abs(a.outDy) < 0.01 &&
        Math.abs(b.inDx) < 0.01 &&
        Math.abs(b.inDy) < 0.01;
      if (isLine) {
        parts.push(`L ${mapX(b.x).toFixed(2)} ${mapY(b.y).toFixed(2)}`);
      } else {
        const c1x = mapX(a.x + a.outDx).toFixed(2);
        const c1y = mapY(a.y + a.outDy).toFixed(2);
        const c2x = mapX(b.x + b.inDx).toFixed(2);
        const c2y = mapY(b.y + b.inDy).toFixed(2);
        const ex = mapX(b.x).toFixed(2);
        const ey = mapY(b.y).toFixed(2);
        parts.push(`C ${c1x} ${c1y} ${c2x} ${c2y} ${ex} ${ey}`);
      }
    }
    parts.push("Z");
  }
  return parts.join(" ");
}

/** 计算节点处入切线与出切线的夹角偏差，用于标注 G1/C0 连续性 */
function nodeContinuityInfo(contour, nodeIndex) {
  const nodes = contour.nodes;
  const len = nodes.length;
  const pt = nodes[nodeIndex];
  const prev = nodes[(nodeIndex - 1 + len) % len];
  const next = nodes[(nodeIndex + 1) % len];

  const inLen = Math.hypot(pt.inDx, pt.inDy);
  const outLen = Math.hypot(pt.outDx, pt.outDy);

  // 入方向向量（指向节点）与出方向向量（离开节点）
  const vxIn = inLen > 0.5 ? -pt.inDx : pt.x - prev.x;
  const vyIn = inLen > 0.5 ? -pt.inDy : pt.y - prev.y;
  const vxOut = outLen > 0.5 ? pt.outDx : next.x - pt.x;
  const vyOut = outLen > 0.5 ? pt.outDy : next.y - pt.y;

  const lIn = Math.hypot(vxIn, vyIn);
  const lOut = Math.hypot(vxOut, vyOut);
  let angleDeg = 0;
  if (lIn > 0.5 && lOut > 0.5) {
    const dot = clamp((vxIn * vxOut + vyIn * vyOut) / (lIn * lOut), -1, 1);
    angleDeg = (Math.acos(dot) * 180) / Math.PI;
  }

  // 计算该节点左右两段的端点曲率差
  const segs = getSegments(contour);
  const prevSeg = segs[(nodeIndex - 1 + len) % len];
  const nextSeg = segs[nodeIndex];
  const kBefore = prevSeg.isLine ? 0 : evalCubic(prevSeg, 0.995).kappa;
  const kAfter = nextSeg.isLine ? 0 : evalCubic(nextSeg, 0.005).kappa;
  const kJump = Math.abs(kAfter - kBefore);

  let grade = "C0 折角";
  if (angleDeg < 3.5) {
    grade = kJump < 0.0018 ? "G2 曲率连续" : "G1 切线连续";
  }

  const outAngle = Math.round(((Math.atan2(vyOut, vxOut) * 180) / Math.PI + 360) % 360);
  const kappaMid = (Math.abs(kBefore) + Math.abs(kAfter)) * 500; // 放大 1000 UPM 量纲便于阅读

  return {
    inLen: Math.round(inLen),
    outLen: Math.round(outLen),
    angleDeg: Math.round(angleDeg),
    outAngle,
    grade,
    kappaDisplay: kappaMid.toFixed(2),
    isBroken: angleDeg >= 3.5 && inLen > 2 && outLen > 2,
  };
}

const STYLE_CSS = `
:host {
  display: block;
  width: 100%;
  max-width: 820px;
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6a6b70);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --_comb-pos: var(--_accent);
  --_comb-neg: #d97706;
  --_metric: #0d9488;
  --_overshoot-fill: rgba(217, 119, 6, 0.12);
  --_overshoot-line: rgba(217, 119, 6, 0.56);
  --_glyph-fill: color-mix(in srgb, var(--_ink) 13%, transparent);
  --_glyph-fill-grid: color-mix(in srgb, var(--_ink) 8%, transparent);
  --_grid-hit: color-mix(in srgb, var(--_accent) 26%, transparent);
  --_grid-hit-stroke: color-mix(in srgb, var(--_accent) 46%, transparent);
  --_accent-soft: color-mix(in srgb, var(--_accent) 12%, transparent);
  --_shadow:
    0 1px 2px rgba(23, 24, 26, 0.05),
    0 10px 28px -12px rgba(23, 24, 26, 0.12);
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1b1c20);
  --_surface-subtle: var(--dp-surface-subtle, #23252b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9698a0);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_comb-neg: #f59e0b;
  --_metric: #2dd4bf;
  --_overshoot-fill: rgba(245, 158, 11, 0.14);
  --_overshoot-line: rgba(245, 158, 11, 0.56);
  --_glyph-fill: color-mix(in srgb, var(--_ink) 16%, transparent);
  --_glyph-fill-grid: color-mix(in srgb, var(--_ink) 10%, transparent);
  --_grid-hit: color-mix(in srgb, var(--_accent) 32%, transparent);
  --_grid-hit-stroke: color-mix(in srgb, var(--_accent) 56%, transparent);
  --_accent-soft: color-mix(in srgb, var(--_accent) 18%, transparent);
  --_shadow:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 14px 32px -12px rgba(0, 0, 0, 0.52);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-family: var(--_font);
}

/* 顶部工具栏 */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.glyph-tabs {
  display: inline-flex;
  align-items: center;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  padding: 3px;
  gap: 2px;
}

.glyph-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 14px;
  font-weight: 600;
  min-width: 34px;
  height: 28px;
  padding: 0 9px;
  border-radius: calc(var(--_radius) * 0.5);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
}

.glyph-btn[aria-checked="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.glyph-btn:active {
  transform: scale(0.96);
}

.overlay-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.pill-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 500;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
}

.pill-btn .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.4;
  transition: opacity 160ms ease-out, transform 160ms ease-out;
}

.pill-btn[aria-pressed="true"] {
  border-color: var(--_accent);
  background: var(--_accent-soft);
  color: var(--_ink);
}

.pill-btn[aria-pressed="true"] .dot {
  background: var(--_accent);
  opacity: 1;
}

.pill-btn[data-overlay="metrics"][aria-pressed="true"] {
  border-color: color-mix(in srgb, var(--_metric) 56%, transparent);
  background: color-mix(in srgb, var(--_metric) 12%, transparent);
}

.pill-btn[data-overlay="metrics"][aria-pressed="true"] .dot {
  background: var(--_metric);
}

.pill-btn:active {
  transform: scale(0.96);
}

.reset-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: transparent;
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 500;
  height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
}

.reset-btn[data-dirty="true"] {
  color: var(--_accent);
  border-color: color-mix(in srgb, var(--_accent) 45%, transparent);
}

.reset-btn:active {
  transform: scale(0.96);
}

/* 主双栏工作区 */
.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(236px, 0.95fr);
  gap: 12px;
  align-items: stretch;
}

/* 左侧几何解剖画布 */
.stage-card {
  position: relative;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.78);
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.stage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px 6px;
  border-bottom: 1px solid var(--_line);
  font-size: 11px;
  color: var(--_muted);
}

.stage-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.stage-name {
  font-weight: 600;
  color: var(--_ink);
  font-size: 12px;
}

.stage-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stage-badges {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  font-family: var(--_mono);
  font-variant-numeric: tabular-nums;
}

.badge-chip {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 999px;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_muted);
}

.badge-chip[data-accent="true"] {
  border-color: color-mix(in srgb, var(--_accent) 44%, transparent);
  color: var(--_accent);
}

.svg-wrap {
  position: relative;
  width: 100%;
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
}

.glyph-svg {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 520 / 460;
  touch-action: none;
  user-select: none;
  outline: none;
}

.glyph-svg:focus-visible {
  box-shadow: inset 0 0 0 2px var(--_accent);
  border-radius: 8px;
}

.stage-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  border-top: 1px solid var(--_line);
  font-size: 11px;
  color: var(--_muted);
  flex-wrap: wrap;
}

.legend-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  display: inline-block;
}

.swatch-pos { background: var(--_comb-pos); }
.swatch-neg { background: var(--_comb-neg); }
.swatch-metric { background: var(--_metric); }

/* SVG 几何样式 */
.metric-line {
  stroke: var(--_line);
  stroke-width: 1;
}

.metric-line.is-key {
  stroke: color-mix(in srgb, var(--_metric) 52%, transparent);
}

.metric-line.is-sb {
  stroke: var(--_line);
  stroke-dasharray: 3 3;
}

.overshoot-band {
  fill: var(--_overshoot-fill);
}

.overshoot-edge {
  stroke: var(--_overshoot-line);
  stroke-width: 1;
  stroke-dasharray: 2 3;
}

.metric-label {
  font-family: var(--_mono);
  font-size: 9px;
  fill: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.metric-label.is-accent {
  fill: var(--_metric);
  font-weight: 600;
}

.overshoot-tag {
  font-family: var(--_mono);
  font-size: 8.5px;
  fill: var(--_comb-neg);
  font-weight: 600;
}

.grid-line {
  stroke: var(--_line);
  stroke-width: 0.6;
  opacity: 0.72;
}

.grid-cell {
  fill: var(--_grid-hit);
  stroke: var(--_grid-hit-stroke);
  stroke-width: 0.7;
}

.grid-center {
  fill: var(--_accent);
  opacity: 0.62;
}

.glyph-shape {
  fill: var(--_glyph-fill);
  stroke: var(--_ink);
  stroke-width: 1.65;
  stroke-linejoin: round;
  transition: fill 160ms ease-out;
}

.glyph-shape.is-grid {
  fill: var(--_glyph-fill-grid);
}

.comb-fill-pos {
  fill: color-mix(in srgb, var(--_comb-pos) 13%, transparent);
  stroke: none;
}

.comb-fill-neg {
  fill: color-mix(in srgb, var(--_comb-neg) 14%, transparent);
  stroke: none;
}

.comb-teeth-pos {
  stroke: var(--_comb-pos);
  stroke-width: 0.85;
  opacity: 0.72;
  fill: none;
}

.comb-teeth-neg {
  stroke: var(--_comb-neg);
  stroke-width: 0.85;
  opacity: 0.78;
  fill: none;
}

.comb-env-pos {
  stroke: var(--_comb-pos);
  stroke-width: 1.25;
  fill: none;
}

.comb-env-neg {
  stroke: var(--_comb-neg);
  stroke-width: 1.25;
  fill: none;
}

.handle-arm {
  stroke: color-mix(in srgb, var(--_muted) 72%, transparent);
  stroke-width: 1.1;
}

.handle-arm.is-active {
  stroke: var(--_accent);
  stroke-width: 1.4;
}

.handle-dot {
  fill: var(--_surface);
  stroke: var(--_accent);
  stroke-width: 1.6;
  cursor: grab;
  transition: r 120ms ease-out, fill 120ms ease-out;
}

.handle-dot.is-active {
  fill: var(--_accent);
}

.anchor-pt {
  fill: var(--_surface);
  stroke: var(--_ink);
  stroke-width: 1.75;
  cursor: grab;
  transition: stroke 120ms ease-out, fill 120ms ease-out;
}

.anchor-pt.is-active {
  stroke: var(--_accent);
  fill: var(--_accent);
}

.anchor-halo {
  fill: none;
  stroke: var(--_accent);
  stroke-width: 1.4;
  opacity: 0.55;
  pointer-events: none;
}

.kink-ring {
  fill: none;
  stroke: var(--_comb-neg);
  stroke-width: 1.5;
  stroke-dasharray: 2 2;
  pointer-events: none;
}

.hit-target {
  fill: transparent;
  cursor: grab;
}

.glyph-svg.is-dragging .hit-target,
.glyph-svg.is-dragging .anchor-pt,
.glyph-svg.is-dragging .handle-dot {
  cursor: grabbing;
}

/* 右侧栏：实时小字号预览 + 节点解剖 */
.side-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.panel-card {
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.78);
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.panel-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--_ink);
}

.panel-meta {
  font-family: var(--_mono);
  font-size: 10.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

/* 顶部实体大样 + 单色点阵缩略 */
.specimen-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 74px;
  gap: 8px;
  align-items: stretch;
}

.hero-vector-box,
.hero-bitmap-box {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px;
  position: relative;
}

.hero-vector-svg {
  width: 100%;
  height: 76px;
  display: block;
}

.hero-bitmap-canvas {
  width: 54px;
  height: 54px;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  display: block;
}

.mini-cap {
  font-family: var(--_mono);
  font-size: 9.5px;
  color: var(--_muted);
  margin-top: 3px;
  font-variant-numeric: tabular-nums;
}

/* 多字号级联预览 */
.waterfall {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.55);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wf-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  min-height: 20px;
}

.wf-size {
  font-family: var(--_mono);
  font-size: 10px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  width: 32px;
  flex-shrink: 0;
}

.wf-sample {
  flex: 1 1 auto;
  display: flex;
  align-items: baseline;
  gap: 2px;
  min-width: 0;
  color: var(--_ink);
  line-height: 1;
}

.wf-ctx-char {
  font-family: var(--_font);
  font-weight: 500;
  opacity: 0.42;
  line-height: 1;
}

.wf-live-svg {
  display: inline-block;
  vertical-align: baseline;
  overflow: visible;
  flex-shrink: 0;
}

/* 节点参数表 */
.kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.kv-cell {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.48);
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.kv-label {
  font-size: 10px;
  color: var(--_muted);
}

.kv-val {
  font-family: var(--_mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kv-val[data-tone="accent"] {
  color: var(--_accent);
}

.kv-val[data-tone="warn"] {
  color: var(--_comb-neg);
}

/* PPEM 切换与节点动作条 */
.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}

.sub-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 11.5px;
  font-weight: 500;
  height: 28px;
  padding: 0 9px;
  border-radius: calc(var(--_radius) * 0.48);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
}

.sub-btn:active {
  transform: scale(0.96);
}

.ppem-group {
  display: inline-flex;
  align-items: center;
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.48);
  padding: 2px;
  gap: 2px;
}

.ppem-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font-family: var(--_mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  height: 22px;
  padding: 0 6px;
  border-radius: calc(var(--_radius) * 0.36);
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}

.ppem-btn[aria-checked="true"] {
  background: var(--_accent);
  color: #ffffff;
}

.note-box {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--_muted);
  border-top: 1px solid var(--_line);
  padding-top: 8px;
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

/* 仅指针精确设备启用 hover */
@media (hover: hover) and (pointer: fine) {
  .glyph-btn:hover {
    color: var(--_ink);
  }
  .pill-btn:hover {
    border-color: color-mix(in srgb, var(--_ink) 28%, transparent);
    color: var(--_ink);
  }
  .reset-btn:hover {
    background: var(--_surface-subtle);
    color: var(--_ink);
  }
  .sub-btn:hover {
    border-color: var(--_accent);
  }
  .ppem-btn:hover {
    color: var(--_ink);
  }
  .ppem-btn[aria-checked="true"]:hover {
    color: #ffffff;
  }
  .anchor-pt:hover {
    stroke: var(--_accent);
  }
  .handle-dot:hover {
    fill: var(--_accent);
  }
}

/* 焦点可见 */
button:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 减弱动效 */
@media (prefers-reduced-motion: reduce) {
  .glyph-btn,
  .pill-btn,
  .pill-btn .dot,
  .reset-btn,
  .sub-btn,
  .ppem-btn,
  .glyph-shape,
  .handle-dot,
  .anchor-pt {
    transition: none;
  }
}

:host([reduced-motion]) .glyph-btn,
:host([reduced-motion]) .pill-btn,
:host([reduced-motion]) .pill-btn .dot,
:host([reduced-motion]) .reset-btn,
:host([reduced-motion]) .sub-btn,
:host([reduced-motion]) .ppem-btn,
:host([reduced-motion]) .glyph-shape,
:host([reduced-motion]) .handle-dot,
:host([reduced-motion]) .anchor-pt {
  transition: none;
}

/* 窄屏与 366px 移动视口自适应 */
@media (max-width: 680px) {
  .shell {
    padding: 10px;
    gap: 10px;
  }
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .topbar {
    gap: 6px;
  }
  .overlay-bar {
    gap: 5px;
  }
  .pill-btn {
    padding: 0 8px;
    font-size: 11.5px;
    height: 28px;
  }
  .reset-btn {
    height: 28px;
    padding: 0 8px;
    font-size: 11.5px;
  }
  .stage-sub {
    display: none;
  }
  .stage-foot {
    padding: 6px 10px;
    font-size: 10.5px;
  }
}
`;

export class DpBezierGlyphInspector extends HTMLElement {
  static get observedAttributes() {
    return ["glyph", "comb", "grid", "metrics", "ppem", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._raf = 0;
    this._replayRaf = 0;
    this._drag = null;

    this._glyphId = "a";
    this._showComb = true;
    this._showGrid = false;
    this._showMetrics = true;
    this._ppem = 20;

    this._contours = normalizeContourWinding(cloneContours(GLYPH_PRESETS.a.contours));
    this._modified = false;
    this._selected = { contour: 0, node: 1, part: "anchor" };
    this._hitPixels = 0;
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._renderAll();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    if (this._replayRaf) {
      cancelAnimationFrame(this._replayRaf);
      this._replayRaf = 0;
    }
    this._drag = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "glyph") {
      this._applyGlyphAttr(newVal);
    } else if (name === "comb") {
      this._showComb = newVal !== "off" && newVal !== "false";
    } else if (name === "grid") {
      this._showGrid = newVal === "on" || newVal === "true";
    } else if (name === "metrics") {
      this._showMetrics = newVal !== "off" && newVal !== "false";
    } else if (name === "ppem") {
      const parsed = Number(newVal);
      if (Object.hasOwn(VALID_PPEM, parsed)) this._ppem = VALID_PPEM[parsed];
    }
    this._renderAll();
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _syncFromAttributes() {
    const g = this.getAttribute("glyph");
    if (g && Object.hasOwn(GLYPH_PRESETS, g) && g !== this._glyphId) {
      this._applyGlyphAttr(g);
    }
    if (this.hasAttribute("comb")) {
      const v = this.getAttribute("comb");
      this._showComb = v !== "off" && v !== "false";
    }
    if (this.hasAttribute("grid")) {
      const v = this.getAttribute("grid");
      this._showGrid = v === "on" || v === "true";
    }
    if (this.hasAttribute("metrics")) {
      const v = this.getAttribute("metrics");
      this._showMetrics = v !== "off" && v !== "false";
    }
    if (this.hasAttribute("ppem")) {
      const p = Number(this.getAttribute("ppem"));
      if (Object.hasOwn(VALID_PPEM, p)) this._ppem = VALID_PPEM[p];
    }
  }

  _applyGlyphAttr(raw) {
    const key = Object.hasOwn(GLYPH_PRESETS, raw) ? raw : "a";
    this._cancelReplay();
    this._glyphId = key;
    this._contours = normalizeContourWinding(cloneContours(GLYPH_PRESETS[key].contours));
    this._modified = false;
    const demo = GLYPH_PRESETS[key].demoNode;
    this._selected = { contour: demo.contour, node: demo.node, part: "anchor" };
  }

  selectGlyph(id) {
    if (!Object.hasOwn(GLYPH_PRESETS, id)) return;
    this._applyGlyphAttr(id);
    this._renderAll();
    this._announce(`已切换至字形标本 ${GLYPH_PRESETS[id].title}`);
    this.dispatchEvent(new CustomEvent("dp-glyph", { detail: { glyph: id }, bubbles: true, composed: true }));
  }

  resetGlyph() {
    this._cancelReplay();
    const spec = GLYPH_PRESETS[this._glyphId];
    this._contours = normalizeContourWinding(cloneContours(spec.contours));
    this._modified = false;
    this._renderAll();
    this._announce(`已复位字形 ${spec.title} 的初始贝塞尔轮廓`);
    this._emitChange();
  }

  setOverlay(name, enabled) {
    const on = Boolean(enabled);
    if (name === "comb") this._showComb = on;
    else if (name === "grid") this._showGrid = on;
    else if (name === "metrics") this._showMetrics = on;
    else return;
    this._renderAll();
    this._emitOverlay();
  }

  replay() {
    this._cancelReplay();
    const spec = GLYPH_PRESETS[this._glyphId];
    this._contours = normalizeContourWinding(cloneContours(spec.contours));
    this._modified = false;
    const demo = spec.demoNode;
    const targetNode = this._contours[demo.contour]?.nodes[demo.node];
    if (!targetNode) return;

    this._selected = { contour: demo.contour, node: demo.node, part: demo.part };
    this._showComb = true;

    const origOutDx = targetNode.outDx;
    const origOutDy = targetNode.outDy;
    const origInDx = targetNode.inDx;
    const origInDy = targetNode.inDy;

    if (this._isReducedMotion()) {
      this._moveHandleWithLock(targetNode, demo.part, origOutDx + demo.dx * 0.7, origOutDy + demo.dy * 0.7, false);
      this._modified = true;
      this._renderAll();
      this._announce("演示模式：已偏移特征控制柄以展示曲率变化");
      return;
    }

    const start = performance.now();
    const duration = 2200;
    const step = (now) => {
      const p = clamp((now - start) / duration, 0, 1);
      // 往返正弦波，柔和拉出手柄再归位
      const wave = Math.sin(p * Math.PI * 2) * (1 - p * 0.25);
      if (demo.part === "out") {
        targetNode.outDx = origOutDx;
        targetNode.outDy = origOutDy;
        targetNode.inDx = origInDx;
        targetNode.inDy = origInDy;
        this._moveHandleWithLock(targetNode, "out", origOutDx + demo.dx * wave, origOutDy + demo.dy * wave, false);
      } else {
        targetNode.outDx = origOutDx;
        targetNode.outDy = origOutDy;
        targetNode.inDx = origInDx;
        targetNode.inDy = origInDy;
        this._moveHandleWithLock(targetNode, "in", origInDx + demo.dx * wave, origInDy + demo.dy * wave, false);
      }
      this._modified = p < 0.99;
      this._renderAll();
      if (p < 1) {
        this._replayRaf = requestAnimationFrame(step);
      } else {
        targetNode.outDx = origOutDx;
        targetNode.outDy = origOutDy;
        targetNode.inDx = origInDx;
        targetNode.inDy = origInDy;
        this._modified = false;
        this._replayRaf = 0;
        this._renderAll();
      }
    };
    this._replayRaf = requestAnimationFrame(step);
  }

  _cancelReplay() {
    if (this._replayRaf) {
      cancelAnimationFrame(this._replayRaf);
      this._replayRaf = 0;
    }
  }

  _buildDom() {
    const root = this.shadowRoot;
    root.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = STYLE_CSS;
    root.appendChild(style);

    const shell = document.createElement("div");
    shell.className = "shell";

    // Topbar
    const topbar = document.createElement("div");
    topbar.className = "topbar";

    const glyphTabs = document.createElement("div");
    glyphTabs.className = "glyph-tabs";
    glyphTabs.setAttribute("role", "radiogroup");
    glyphTabs.setAttribute("aria-label", "选择字形标本");

    this._glyphBtns = new Map();
    for (const id of GLYPH_ORDER) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "glyph-btn";
      btn.setAttribute("role", "radio");
      btn.dataset.glyph = id;
      btn.textContent = GLYPH_PRESETS[id].label;
      btn.setAttribute("aria-label", `字形 ${GLYPH_PRESETS[id].title}`);
      glyphTabs.appendChild(btn);
      this._glyphBtns.set(id, btn);
    }

    const overlayBar = document.createElement("div");
    overlayBar.className = "overlay-bar";

    const overlays = [
      { key: "comb", label: "曲率梳" },
      { key: "grid", label: "像素格" },
      { key: "metrics", label: "度量与过冲" },
    ];
    this._overlayBtns = new Map();
    for (const ov of overlays) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      btn.dataset.overlay = ov.key;
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.setAttribute("aria-hidden", "true");
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(ov.label));
      overlayBar.appendChild(btn);
      this._overlayBtns.set(ov.key, btn);
    }

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "reset-btn";
    resetBtn.textContent = "复位";
    resetBtn.setAttribute("aria-label", "复位当前字形轮廓");
    overlayBar.appendChild(resetBtn);
    this._resetBtn = resetBtn;

    topbar.appendChild(glyphTabs);
    topbar.appendChild(overlayBar);
    shell.appendChild(topbar);

    // Main split workspace
    const workspace = document.createElement("div");
    workspace.className = "workspace";

    // Left: Stage Card
    const stageCard = document.createElement("section");
    stageCard.className = "stage-card";
    stageCard.setAttribute("data-dp-clip-ok", "1");

    const stageHead = document.createElement("div");
    stageHead.className = "stage-head";

    const stageTitle = document.createElement("div");
    stageTitle.className = "stage-title";
    this._stageName = document.createElement("span");
    this._stageName.className = "stage-name";
    this._stageSub = document.createElement("span");
    this._stageSub.className = "stage-sub";
    stageTitle.appendChild(this._stageName);
    stageTitle.appendChild(this._stageSub);

    const stageBadges = document.createElement("div");
    stageBadges.className = "stage-badges";
    this._upmChip = document.createElement("span");
    this._upmChip.className = "badge-chip";
    this._upmChip.textContent = "1000 UPM";
    this._stateChip = document.createElement("span");
    this._stateChip.className = "badge-chip";
    stageBadges.appendChild(this._upmChip);
    stageBadges.appendChild(this._stateChip);

    stageHead.appendChild(stageTitle);
    stageHead.appendChild(stageBadges);
    stageCard.appendChild(stageHead);

    const svgWrap = document.createElement("div");
    svgWrap.className = "svg-wrap";

    const svg = svgEl("svg", {
      class: "glyph-svg",
      viewBox: `0 0 ${VIEW.width} ${VIEW.height}`,
      tabindex: "0",
      role: "application",
      "aria-label": "贝塞尔字形交互画布：拖拽锚点或控制柄，方向键微调，方括号切换节点，空格切换手柄",
    });

    this._layerGrid = svgEl("g", { class: "layer-grid", "aria-hidden": "true" });
    this._layerMetrics = svgEl("g", { class: "layer-metrics", "aria-hidden": "true" });
    this._layerComb = svgEl("g", { class: "layer-comb", "aria-hidden": "true" });
    this._layerGlyph = svgEl("g", { class: "layer-glyph" });
    this._glyphPath = svgEl("path", { class: "glyph-shape", "fill-rule": "nonzero" });
    this._layerGlyph.appendChild(this._glyphPath);
    this._layerHandles = svgEl("g", { class: "layer-handles" });

    svg.appendChild(this._layerGrid);
    svg.appendChild(this._layerMetrics);
    svg.appendChild(this._layerComb);
    svg.appendChild(this._layerGlyph);
    svg.appendChild(this._layerHandles);
    svgWrap.appendChild(svg);
    this._svg = svg;
    stageCard.appendChild(svgWrap);

    const stageFoot = document.createElement("div");
    stageFoot.className = "stage-foot";
    const legendRow = document.createElement("div");
    legendRow.className = "legend-row";

    const addLegend = (cls, txt) => {
      const item = document.createElement("span");
      item.className = "legend-item";
      const sw = document.createElement("span");
      sw.className = `swatch ${cls}`;
      item.appendChild(sw);
      item.appendChild(document.createTextNode(txt));
      legendRow.appendChild(item);
    };
    addLegend("swatch-pos", "外凸曲率");
    addLegend("swatch-neg", "反弯 / 过冲");
    addLegend("swatch-metric", "排版度量");

    const tipText = document.createElement("span");
    tipText.textContent = "拖柄调形 · 双击锚点切平滑/尖角";
    stageFoot.appendChild(legendRow);
    stageFoot.appendChild(tipText);
    stageCard.appendChild(stageFoot);

    // Right: Side column
    const sideCol = document.createElement("aside");
    sideCol.className = "side-col";

    // Card 1: Real-time optical preview
    const previewCard = document.createElement("div");
    previewCard.className = "panel-card";

    const prevHead = document.createElement("div");
    prevHead.className = "panel-head";
    const prevTitle = document.createElement("span");
    prevTitle.className = "panel-title";
    prevTitle.textContent = "小字号实时预览";
    this._prevMeta = document.createElement("span");
    this._prevMeta.className = "panel-meta";
    prevHead.appendChild(prevTitle);
    prevHead.appendChild(this._prevMeta);
    previewCard.appendChild(prevHead);

    const heroRow = document.createElement("div");
    heroRow.className = "specimen-hero";

    const heroVecBox = document.createElement("div");
    heroVecBox.className = "hero-vector-box";
    this._heroSvg = svgEl("svg", { class: "hero-vector-svg", viewBox: "0 0 180 110", "aria-hidden": "true" });
    this._heroGuides = svgEl("g");
    this._heroPath = svgEl("path", { "fill-rule": "nonzero", fill: "currentColor" });
    this._heroSvg.appendChild(this._heroGuides);
    this._heroSvg.appendChild(this._heroPath);
    const heroCap = document.createElement("span");
    heroCap.className = "mini-cap";
    heroCap.textContent = "72px 矢量轮廓";
    heroVecBox.appendChild(this._heroSvg);
    heroVecBox.appendChild(heroCap);

    const heroBmpBox = document.createElement("div");
    heroBmpBox.className = "hero-bitmap-box";
    this._bmpCanvas = document.createElement("canvas");
    this._bmpCanvas.className = "hero-bitmap-canvas";
    this._bmpCanvas.width = 20;
    this._bmpCanvas.height = 20;
    this._bmpCanvas.setAttribute("aria-label", "低分辨率点阵光栅预览");
    this._bmpCap = document.createElement("span");
    this._bmpCap.className = "mini-cap";
    heroBmpBox.appendChild(this._bmpCanvas);
    heroBmpBox.appendChild(this._bmpCap);

    heroRow.appendChild(heroVecBox);
    heroRow.appendChild(heroBmpBox);
    previewCard.appendChild(heroRow);

    // Waterfall rows
    const waterfall = document.createElement("div");
    waterfall.className = "waterfall";
    this._wfRows = [];
    for (const px of PREVIEW_SIZES) {
      const row = document.createElement("div");
      row.className = "wf-row";
      const sizeLbl = document.createElement("span");
      sizeLbl.className = "wf-size";
      sizeLbl.textContent = `${px}px`;
      const sample = document.createElement("div");
      sample.className = "wf-sample";
      row.appendChild(sizeLbl);
      row.appendChild(sample);
      waterfall.appendChild(row);
      this._wfRows.push({ px, sample });
    }
    previewCard.appendChild(waterfall);

    // Card 2: Node geometry inspector
    const inspectCard = document.createElement("div");
    inspectCard.className = "panel-card";

    const inspHead = document.createElement("div");
    inspHead.className = "panel-head";
    const inspTitle = document.createElement("span");
    inspTitle.className = "panel-title";
    inspTitle.textContent = "节点几何解剖";
    this._nodeBadge = document.createElement("span");
    this._nodeBadge.className = "panel-meta";
    inspHead.appendChild(inspTitle);
    inspHead.appendChild(this._nodeBadge);
    inspectCard.appendChild(inspHead);

    const kvGrid = document.createElement("div");
    kvGrid.className = "kv-grid";
    const makeKv = (label) => {
      const cell = document.createElement("div");
      cell.className = "kv-cell";
      const l = document.createElement("span");
      l.className = "kv-label";
      l.textContent = label;
      const v = document.createElement("span");
      v.className = "kv-val";
      cell.appendChild(l);
      cell.appendChild(v);
      kvGrid.appendChild(cell);
      return v;
    };
    this._kvCoord = makeKv("锚点坐标 (UPM)");
    this._kvCont = makeKv("连续性判定");
    this._kvHandles = makeKv("入 / 出手柄长");
    this._kvMetric = makeKv("曲率 κ / 像素命中");
    inspectCard.appendChild(kvGrid);

    const actionRow = document.createElement("div");
    actionRow.className = "action-row";

    const toggleSmoothBtn = document.createElement("button");
    toggleSmoothBtn.type = "button";
    toggleSmoothBtn.className = "sub-btn";
    toggleSmoothBtn.textContent = "切换平滑/尖角";
    this._toggleSmoothBtn = toggleSmoothBtn;

    const ppemGroup = document.createElement("div");
    ppemGroup.className = "ppem-group";
    ppemGroup.setAttribute("role", "radiogroup");
    ppemGroup.setAttribute("aria-label", "光栅像素密度 PPEM");
    this._ppemBtns = new Map();
    for (const p of [16, 20, 24]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ppem-btn";
      b.setAttribute("role", "radio");
      b.dataset.ppem = String(p);
      b.textContent = `${p}px`;
      ppemGroup.appendChild(b);
      this._ppemBtns.set(p, b);
    }

    actionRow.appendChild(toggleSmoothBtn);
    actionRow.appendChild(ppemGroup);
    inspectCard.appendChild(actionRow);

    this._noteBox = document.createElement("div");
    this._noteBox.className = "note-box";
    inspectCard.appendChild(this._noteBox);

    sideCol.appendChild(previewCard);
    sideCol.appendChild(inspectCard);

    workspace.appendChild(stageCard);
    workspace.appendChild(sideCol);
    shell.appendChild(workspace);

    this._liveRegion = document.createElement("div");
    this._liveRegion.className = "sr-only";
    this._liveRegion.setAttribute("aria-live", "polite");
    shell.appendChild(this._liveRegion);

    root.appendChild(shell);
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    for (const [id, btn] of this._glyphBtns) {
      btn.addEventListener("click", () => this.selectGlyph(id), { signal });
    }

    for (const [key, btn] of this._overlayBtns) {
      btn.addEventListener(
        "click",
        () => {
          if (key === "comb") this._showComb = !this._showComb;
          else if (key === "grid") this._showGrid = !this._showGrid;
          else if (key === "metrics") this._showMetrics = !this._showMetrics;
          this._renderAll();
          this._emitOverlay();
          this._announce(`${btn.textContent}已${this._isOverlayOn(key) ? "开启" : "关闭"}`);
        },
        { signal }
      );
    }

    this._resetBtn.addEventListener("click", () => this.resetGlyph(), { signal });

    this._toggleSmoothBtn.addEventListener(
      "click",
      () => this._toggleSelectedNodeSmooth(),
      { signal }
    );

    for (const [p, btn] of this._ppemBtns) {
      btn.addEventListener(
        "click",
        () => {
          this._ppem = p;
          this._showGrid = true;
          this._renderAll();
          this._emitOverlay();
          this._announce(`像素光栅密度已设为 ${p} PPEM`);
        },
        { signal }
      );
    }

    // SVG 指针交互（拖拽锚点与控制柄）
    this._svg.addEventListener("pointerdown", (e) => this._onPointerDown(e), { signal });
    this._svg.addEventListener("pointermove", (e) => this._onPointerMove(e), { signal });
    this._svg.addEventListener("pointerup", (e) => this._onPointerUp(e), { signal });
    this._svg.addEventListener("pointercancel", (e) => this._onPointerUp(e), { signal });
    this._svg.addEventListener("dblclick", (e) => this._onDoubleClick(e), { signal });
    this._svg.addEventListener("keydown", (e) => this._onKeyDown(e), { signal });
  }

  _isOverlayOn(key) {
    if (key === "comb") return this._showComb;
    if (key === "grid") return this._showGrid;
    return this._showMetrics;
  }

  _originX() {
    const adv = GLYPH_PRESETS[this._glyphId].advance;
    return VIEW.centerX - adv * VIEW.scale * 0.5;
  }

  _upmToSvgX(x) {
    return this._originX() + x * VIEW.scale;
  }

  _upmToSvgY(y) {
    return VIEW.baselineY - y * VIEW.scale;
  }

  _clientToUpm(clientX, clientY) {
    const rect = this._svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    const sx = ((clientX - rect.left) / rect.width) * VIEW.width;
    const sy = ((clientY - rect.top) / rect.height) * VIEW.height;
    return {
      x: (sx - this._originX()) / VIEW.scale,
      y: (VIEW.baselineY - sy) / VIEW.scale,
    };
  }

  _onPointerDown(e) {
    if (e.button !== 0) return;
    const hit = e.target.closest?.("[data-kind]");
    if (!hit) return;

    this._cancelReplay();
    const contour = Number(hit.dataset.contour);
    const node = Number(hit.dataset.node);
    const part = hit.dataset.kind; // "anchor" | "in" | "out"
    if (!this._contours[contour]?.nodes[node]) return;

    this._selected = { contour, node, part };
    this._drag = {
      pointerId: e.pointerId,
      contour,
      node,
      part,
    };
    this._svg.classList.add("is-dragging");
    try {
      this._svg.setPointerCapture(e.pointerId);
    } catch {}
    e.preventDefault();
    this._renderAll();
  }

  _onPointerMove(e) {
    if (!this._drag || e.pointerId !== this._drag.pointerId) return;
    const pt = this._contours[this._drag.contour]?.nodes[this._drag.node];
    if (!pt) return;

    const upm = this._clientToUpm(e.clientX, e.clientY);
    const adv = GLYPH_PRESETS[this._glyphId].advance;
    const clampedX = Math.round(clamp(upm.x, -120, adv + 140));
    const clampedY = Math.round(clamp(upm.y, -250, 860));

    if (this._drag.part === "anchor") {
      pt.x = clampedX;
      pt.y = clampedY;
    } else {
      const dx = clampedX - pt.x;
      const dy = clampedY - pt.y;
      this._moveHandleWithLock(pt, this._drag.part, dx, dy, e.altKey);
    }

    this._modified = true;
    this._scheduleRender();
    this._emitChange();
  }

  _onPointerUp(e) {
    if (!this._drag || e.pointerId !== this._drag.pointerId) return;
    try {
      this._svg.releasePointerCapture(e.pointerId);
    } catch {}
    this._drag = null;
    this._svg.classList.remove("is-dragging");
    this._renderAll();
  }

  _onDoubleClick(e) {
    const hit = e.target.closest?.("[data-kind='anchor']");
    if (!hit) return;
    const contour = Number(hit.dataset.contour);
    const node = Number(hit.dataset.node);
    if (!this._contours[contour]?.nodes[node]) return;
    this._selected = { contour, node, part: "anchor" };
    this._toggleSelectedNodeSmooth();
  }

  _onKeyDown(e) {
    const pt = this._contours[this._selected.contour]?.nodes[this._selected.node];
    if (!pt) return;
    const step = e.shiftKey ? 24 : 8;

    if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      this._cancelReplay();
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
      if (this._selected.part === "anchor") {
        pt.x = clamp(pt.x + dx, -120, GLYPH_PRESETS[this._glyphId].advance + 140);
        pt.y = clamp(pt.y + dy, -250, 860);
      } else {
        const curDx = this._selected.part === "in" ? pt.inDx : pt.outDx;
        const curDy = this._selected.part === "in" ? pt.inDy : pt.outDy;
        this._moveHandleWithLock(pt, this._selected.part, curDx + dx, curDy + dy, e.altKey);
      }
      this._modified = true;
      this._renderAll();
      this._emitChange();
      return;
    }

    if (e.key === "[" || e.key === "]") {
      e.preventDefault();
      this._cycleSelectedNode(e.key === "]" ? 1 : -1);
      return;
    }

    if (e.key === " ") {
      e.preventDefault();
      const order = ["anchor", "out", "in"];
      const idx = order.indexOf(this._selected.part);
      for (let k = 1; k <= 3; k++) {
        const cand = order[(idx + k) % 3];
        if (cand === "anchor") {
          this._selected.part = cand;
          break;
        }
        if (cand === "in" && Math.hypot(pt.inDx, pt.inDy) > 0.5) {
          this._selected.part = cand;
          break;
        }
        if (cand === "out" && Math.hypot(pt.outDx, pt.outDy) > 0.5) {
          this._selected.part = cand;
          break;
        }
      }
      this._renderAll();
      return;
    }

    if (e.key === "c" || e.key === "C") {
      e.preventDefault();
      this._toggleSelectedNodeSmooth();
      return;
    }

    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      this.resetGlyph();
    }
  }

  _cycleSelectedNode(delta) {
    const flat = [];
    this._contours.forEach((c, ci) => {
      c.nodes.forEach((_, ni) => flat.push({ contour: ci, node: ni }));
    });
    if (!flat.length) return;
    const cur = flat.findIndex(
      (f) => f.contour === this._selected.contour && f.node === this._selected.node
    );
    const next = flat[(cur + delta + flat.length) % flat.length];
    this._selected = { contour: next.contour, node: next.node, part: "anchor" };
    this._renderAll();
  }

  /** 拖动控制柄时：平滑节点保持对侧手柄共线（维持 G1 连续性），按住 Alt 临时解耦 */
  _moveHandleWithLock(pt, part, dx, dy, breakLock) {
    const len = Math.hypot(dx, dy);
    if (part === "in") {
      pt.inDx = dx;
      pt.inDy = dy;
      if (pt.smooth && !breakLock && len > 1) {
        const oppLen = Math.hypot(pt.outDx, pt.outDy);
        if (oppLen > 0.5) {
          pt.outDx = (-dx / len) * oppLen;
          pt.outDy = (-dy / len) * oppLen;
        }
      }
    } else {
      pt.outDx = dx;
      pt.outDy = dy;
      if (pt.smooth && !breakLock && len > 1) {
        const oppLen = Math.hypot(pt.inDx, pt.inDy);
        if (oppLen > 0.5) {
          pt.inDx = (-dx / len) * oppLen;
          pt.inDy = (-dy / len) * oppLen;
        }
      }
    }
  }

  _toggleSelectedNodeSmooth() {
    const pt = this._contours[this._selected.contour]?.nodes[this._selected.node];
    if (!pt) return;
    pt.smooth = !pt.smooth;
    if (pt.smooth) {
      // 切回平滑时自动对齐两侧切线共线
      const outLen = Math.hypot(pt.outDx, pt.outDy);
      const inLen = Math.hypot(pt.inDx, pt.inDy);
      if (outLen > 1 && inLen > 1) {
        const ax = pt.outDx / outLen - pt.inDx / inLen;
        const ay = pt.outDy / outLen - pt.inDy / inLen;
        const al = Math.hypot(ax, ay);
        if (al > 0.01) {
          pt.outDx = (ax / al) * outLen;
          pt.outDy = (ay / al) * outLen;
          pt.inDx = (-ax / al) * inLen;
          pt.inDy = (-ay / al) * inLen;
        }
      } else if (outLen <= 1 && inLen <= 1) {
        // 给尖角节点生成温和的对称切线以便继续拖拽体验
        const nodes = this._contours[this._selected.contour].nodes;
        const prev = nodes[(this._selected.node - 1 + nodes.length) % nodes.length];
        const next = nodes[(this._selected.node + 1) % nodes.length];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const tl = Math.hypot(tx, ty) || 1;
        pt.outDx = (tx / tl) * 48;
        pt.outDy = (ty / tl) * 48;
        pt.inDx = (-tx / tl) * 48;
        pt.inDy = (-ty / tl) * 48;
      }
      this._modified = true;
    }
    this._renderAll();
    this._announce(pt.smooth ? "节点已切换为平滑切线（G1）" : "节点已切换为独立尖角（C0）");
    this._emitChange();
  }

  _scheduleRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this._renderAll();
    });
  }

  _renderAll() {
    const spec = GLYPH_PRESETS[this._glyphId];

    // 顶部按钮状态
    for (const [id, btn] of this._glyphBtns) {
      btn.setAttribute("aria-checked", String(id === this._glyphId));
    }
    for (const [key, btn] of this._overlayBtns) {
      btn.setAttribute("aria-pressed", String(this._isOverlayOn(key)));
    }
    for (const [p, btn] of this._ppemBtns) {
      btn.setAttribute("aria-checked", String(p === this._ppem));
    }
    this._resetBtn.dataset.dirty = String(this._modified);

    this._stageName.textContent = spec.title;
    this._stageSub.textContent = `· ${spec.tag}`;
    this._stateChip.textContent = this._modified ? "已手调" : "标准轮廓";
    this._stateChip.dataset.accent = String(this._modified);
    this._noteBox.textContent = spec.note;

    // 主轮廓路径
    const d = contoursToPathD(
      this._contours,
      (x) => this._upmToSvgX(x),
      (y) => this._upmToSvgY(y)
    );
    this._glyphPath.setAttribute("d", d);
    this._glyphPath.classList.toggle("is-grid", this._showGrid);

    // 离散多边形（供低分网格光栅化与右侧点阵缩略共用）
    const polygons = this._contours.map((c) => flattenContour(c, 16));
    const gridData = this._computeRasterGrid(polygons, spec.advance, this._ppem);
    this._hitPixels = gridData.hits.length;

    // 三大剖析图层
    this._renderGridLayer(gridData);
    this._renderMetricsLayer(spec);
    this._renderCombLayer();
    this._renderHandlesLayer();

    // 右侧实时同步预览与节点解剖
    this._renderPreviewPanel(spec, gridData);
    this._renderInspectorPanel();
  }

  /** 计算指定 PPEM 下的低分辨率像素网格命中 */
  _computeRasterGrid(polygons, advance, ppem) {
    const step = METRICS.upm / ppem; // 每像素对应的 UPM 宽度
    const minCol = Math.floor(-80 / step);
    const maxCol = Math.ceil((advance + 80) / step);
    const minRow = Math.floor(METRICS.descender / step);
    const maxRow = Math.ceil(METRICS.ascender / step);

    const hits = [];
    for (let row = minRow; row < maxRow; row++) {
      const cy = (row + 0.5) * step;
      for (let col = minCol; col < maxCol; col++) {
        const cx = (col + 0.5) * step;
        if (isPointInsideGlyph(cx, cy, polygons)) {
          hits.push({ col, row, cx, cy });
        }
      }
    }
    return { step, minCol, maxCol, minRow, maxRow, hits };
  }

  _renderGridLayer(gridData) {
    const layer = this._layerGrid;
    layer.textContent = "";
    if (!this._showGrid) return;

    const { step, minCol, maxCol, minRow, maxRow, hits } = gridData;
    const cellSvg = step * VIEW.scale;

    // 像素网格线（单路径批绘，零 DOM 负担）
    const xStart = this._upmToSvgX(minCol * step);
    const xEnd = this._upmToSvgX(maxCol * step);
    const yTop = this._upmToSvgY(maxRow * step);
    const yBot = this._upmToSvgY(minRow * step);

    const lineParts = [];
    for (let col = minCol; col <= maxCol; col++) {
      const x = this._upmToSvgX(col * step).toFixed(1);
      lineParts.push(`M ${x} ${yTop.toFixed(1)} V ${yBot.toFixed(1)}`);
    }
    for (let row = minRow; row <= maxRow; row++) {
      const y = this._upmToSvgY(row * step).toFixed(1);
      lineParts.push(`M ${xStart.toFixed(1)} ${y} H ${xEnd.toFixed(1)}`);
    }
    layer.appendChild(svgEl("path", { class: "grid-line", d: lineParts.join(" ") }));

    // 命中像素块 + 像素中心采样点
    const frag = document.createDocumentFragment();
    for (const h of hits) {
      const sx = this._upmToSvgX(h.col * step);
      const sy = this._upmToSvgY((h.row + 1) * step);
      frag.appendChild(
        svgEl("rect", {
          class: "grid-cell",
          x: sx.toFixed(2),
          y: sy.toFixed(2),
          width: cellSvg.toFixed(2),
          height: cellSvg.toFixed(2),
        })
      );
      frag.appendChild(
        svgEl("circle", {
          class: "grid-center",
          cx: (sx + cellSvg * 0.5).toFixed(2),
          cy: (sy + cellSvg * 0.5).toFixed(2),
          r: Math.max(1.1, Math.min(2.1, cellSvg * 0.11)).toFixed(2),
        })
      );
    }
    layer.appendChild(frag);
  }

  _renderMetricsLayer(spec) {
    const layer = this._layerMetrics;
    layer.textContent = "";
    if (!this._showMetrics) return;

    const frag = document.createDocumentFragment();
    const xLeft = 82;
    const xRight = VIEW.width - 14;

    // 视觉过冲微带（仅针对存在对应过冲的字形高亮）
    const isUpper = this._glyphId === "S";
    const isLower = this._glyphId === "a" || this._glyphId === "g";
    const overshoots = [];
    if (isUpper) {
      overshoots.push({ from: METRICS.cap, to: METRICS.cap + METRICS.overshoot, label: "过冲 +18" });
      overshoots.push({ from: METRICS.baseline - METRICS.overshoot, to: METRICS.baseline, label: "过冲 -18" });
    } else if (isLower) {
      overshoots.push({ from: METRICS.xHeight, to: METRICS.xHeight + METRICS.overshoot, label: "过冲 +18" });
      overshoots.push({ from: METRICS.baseline - METRICS.overshoot, to: METRICS.baseline, label: "过冲 -18" });
    }

    for (const band of overshoots) {
      const y1 = this._upmToSvgY(band.to);
      const y2 = this._upmToSvgY(band.from);
      frag.appendChild(
        svgEl("rect", {
          class: "overshoot-band",
          x: xLeft,
          y: y1.toFixed(1),
          width: xRight - xLeft,
          height: Math.max(2, y2 - y1).toFixed(1),
        })
      );
      const outerY = band.to > METRICS.baseline ? y1 : y2;
      frag.appendChild(
        svgEl("line", {
          class: "overshoot-edge",
          x1: xLeft,
          y1: outerY.toFixed(1),
          x2: xRight,
          y2: outerY.toFixed(1),
        })
      );
      const tag = svgEl("text", {
        class: "overshoot-tag",
        x: xRight - 4,
        y: (band.to > METRICS.baseline ? y1 - 3 : y2 + 10).toFixed(1),
        "text-anchor": "end",
      });
      tag.textContent = band.label;
      frag.appendChild(tag);
    }

    // 五条核心排版度量线
    const lines = [
      { name: "Ascender", val: METRICS.ascender, key: false },
      { name: "Cap", val: METRICS.cap, key: isUpper },
      { name: "x-height", val: METRICS.xHeight, key: isLower },
      { name: "Baseline", val: METRICS.baseline, key: true },
      { name: "Descender", val: METRICS.descender, key: this._glyphId === "g" },
    ];

    for (const l of lines) {
      const sy = this._upmToSvgY(l.val);
      frag.appendChild(
        svgEl("line", {
          class: l.key ? "metric-line is-key" : "metric-line",
          x1: xLeft,
          y1: sy.toFixed(1),
          x2: xRight,
          y2: sy.toFixed(1),
        })
      );
      const lbl = svgEl("text", {
        class: l.key ? "metric-label is-accent" : "metric-label",
        x: 10,
        y: (sy + 3).toFixed(1),
      });
      lbl.textContent = `${l.name} ${l.val}`;
      frag.appendChild(lbl);
    }

    // 左右字宽侧距线（Sidebearings）
    const sbL = this._upmToSvgX(0);
    const sbR = this._upmToSvgX(spec.advance);
    const yTop = this._upmToSvgY(METRICS.ascender) - 10;
    const yBot = this._upmToSvgY(METRICS.descender) + 10;
    frag.appendChild(svgEl("line", { class: "metric-line is-sb", x1: sbL.toFixed(1), y1: yTop, x2: sbL.toFixed(1), y2: yBot }));
    frag.appendChild(svgEl("line", { class: "metric-line is-sb", x1: sbR.toFixed(1), y1: yTop, x2: sbR.toFixed(1), y2: yBot }));

    const awLbl = svgEl("text", {
      class: "metric-label",
      x: sbR.toFixed(1),
      y: (yTop - 4).toFixed(1),
      "text-anchor": "middle",
    });
    awLbl.textContent = `AW ${spec.advance}`;
    frag.appendChild(awLbl);

    layer.appendChild(frag);
  }

  /** 解析三次贝塞尔曲率梳（分正负曲率绘制刺毛与包络面） */
  _renderCombLayer() {
    const layer = this._layerComb;
    layer.textContent = "";
    if (!this._showComb) return;

    const teethPos = [];
    const teethNeg = [];
    const envPos = [];
    const envNeg = [];
    const fillPos = [];
    const fillNeg = [];

    const samples = 20;
    const maxSpikeSvg = 34;

    for (const c of this._contours) {
      const segs = getSegments(c);
      // 顺时针外轮廓 (outer) 与逆时针内孔 (counter) 的法向符号统一向外喷刺毛
      const normalSign = c.role === "counter" ? -1 : 1;

      for (const seg of segs) {
        if (seg.isLine) continue;

        let runSign = 0;
        let basePts = [];
        let tipPts = [];

        const flushRun = () => {
          if (basePts.length < 2) {
            basePts = [];
            tipPts = [];
            return;
          }
          const envD = tipPts
            .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(" ");
          const polyD =
            basePts
              .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join(" ") +
            " " +
            tipPts
              .slice()
              .reverse()
              .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join(" ") +
            " Z";
          if (runSign >= 0) {
            envPos.push(envD);
            fillPos.push(polyD);
          } else {
            envNeg.push(envD);
            fillNeg.push(polyD);
          }
          basePts = [];
          tipPts = [];
        };

        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const ev = evalCubic(seg, t);
          // 对极端尖峰做柔和双曲正切压缩，保持数学比例感且不飞出画布
          const orientedK = -ev.kappa * normalSign;
          const mag = Math.tanh(Math.abs(orientedK) * 145) * maxSpikeSvg;
          const sign = orientedK >= 0 ? 1 : -1;

          const bx = this._upmToSvgX(ev.x);
          const by = this._upmToSvgY(ev.y);
          // Y-up 法向 (nx, ny) 转 SVG Y-down 为 (nx, -ny)
          const dir = sign * normalSign;
          const tx = bx + ev.nx * dir * mag;
          const ty = by - ev.ny * dir * mag;

          if (runSign !== 0 && sign !== runSign) {
            flushRun();
          }
          runSign = sign;

          basePts.push({ x: bx, y: by });
          tipPts.push({ x: tx, y: ty });

          if (mag > 0.6) {
            const tooth = `M ${bx.toFixed(1)} ${by.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`;
            if (sign >= 0) teethPos.push(tooth);
            else teethNeg.push(tooth);
          }
        }
        flushRun();
      }
    }

    const frag = document.createDocumentFragment();
    if (fillPos.length) frag.appendChild(svgEl("path", { class: "comb-fill-pos", d: fillPos.join(" ") }));
    if (fillNeg.length) frag.appendChild(svgEl("path", { class: "comb-fill-neg", d: fillNeg.join(" ") }));
    if (teethPos.length) frag.appendChild(svgEl("path", { class: "comb-teeth-pos", d: teethPos.join(" ") }));
    if (teethNeg.length) frag.appendChild(svgEl("path", { class: "comb-teeth-neg", d: teethNeg.join(" ") }));
    if (envPos.length) frag.appendChild(svgEl("path", { class: "comb-env-pos", d: envPos.join(" ") }));
    if (envNeg.length) frag.appendChild(svgEl("path", { class: "comb-env-neg", d: envNeg.join(" ") }));
    layer.appendChild(frag);
  }

  _renderHandlesLayer() {
    const layer = this._layerHandles;
    layer.textContent = "";
    const frag = document.createDocumentFragment();

    this._contours.forEach((c, ci) => {
      c.nodes.forEach((pt, ni) => {
        const ax = this._upmToSvgX(pt.x);
        const ay = this._upmToSvgY(pt.y);
        const isSelNode = this._selected.contour === ci && this._selected.node === ni;
        const cont = nodeContinuityInfo(c, ni);

        // 先绘手柄臂与控制点
        const drawHandle = (kind, dx, dy) => {
          if (Math.hypot(dx, dy) < 0.8) return;
          const hx = this._upmToSvgX(pt.x + dx);
          const hy = this._upmToSvgY(pt.y + dy);
          const isAct = isSelNode && this._selected.part === kind;

          frag.appendChild(
            svgEl("line", {
              class: isSelNode ? "handle-arm is-active" : "handle-arm",
              x1: ax.toFixed(1),
              y1: ay.toFixed(1),
              x2: hx.toFixed(1),
              y2: hy.toFixed(1),
            })
          );
          frag.appendChild(
            svgEl("circle", {
              class: isAct ? "handle-dot is-active" : "handle-dot",
              cx: hx.toFixed(1),
              cy: hy.toFixed(1),
              r: isAct ? "4.6" : "3.7",
              "data-kind": kind,
              "data-contour": ci,
              "data-node": ni,
            })
          );
          frag.appendChild(
            svgEl("circle", {
              class: "hit-target",
              cx: hx.toFixed(1),
              cy: hy.toFixed(1),
              r: "14",
              "data-kind": kind,
              "data-contour": ci,
              "data-node": ni,
            })
          );
        };

        drawHandle("in", pt.inDx, pt.inDy);
        drawHandle("out", pt.outDx, pt.outDy);

        // 切线折断提示环
        if (this._showComb && cont.isBroken) {
          frag.appendChild(
            svgEl("circle", {
              class: "kink-ring",
              cx: ax.toFixed(1),
              cy: ay.toFixed(1),
              r: "9.5",
            })
          );
        }

        // 选中节点外环
        if (isSelNode) {
          frag.appendChild(
            svgEl("circle", {
              class: "anchor-halo",
              cx: ax.toFixed(1),
              cy: ay.toFixed(1),
              r: "8.8",
            })
          );
        }

        // 锚点本体：平滑=圆点，尖角=方点
        if (pt.smooth) {
          frag.appendChild(
            svgEl("circle", {
              class: isSelNode && this._selected.part === "anchor" ? "anchor-pt is-active" : "anchor-pt",
              cx: ax.toFixed(1),
              cy: ay.toFixed(1),
              r: "4.6",
              "data-kind": "anchor",
              "data-contour": ci,
              "data-node": ni,
            })
          );
        } else {
          frag.appendChild(
            svgEl("rect", {
              class: isSelNode && this._selected.part === "anchor" ? "anchor-pt is-active" : "anchor-pt",
              x: (ax - 4.2).toFixed(1),
              y: (ay - 4.2).toFixed(1),
              width: "8.4",
              height: "8.4",
              rx: "1.2",
              "data-kind": "anchor",
              "data-contour": ci,
              "data-node": ni,
            })
          );
        }

        // 宽容点击热区
        frag.appendChild(
          svgEl("circle", {
            class: "hit-target",
            cx: ax.toFixed(1),
            cy: ay.toFixed(1),
            r: "14",
            "data-kind": "anchor",
            "data-contour": ci,
            "data-node": ni,
          })
        );
      });
    });

    layer.appendChild(frag);
  }

  _renderPreviewPanel(spec, gridData) {
    this._prevMeta.textContent = `实时同步 · ${this._ppem} PPEM`;

    // 1. 72px 实体矢量预览
    const heroScale = 0.084;
    const heroOriginX = 90 - spec.advance * heroScale * 0.5;
    const heroBaselineY = 76;
    const heroD = contoursToPathD(
      this._contours,
      (x) => heroOriginX + x * heroScale,
      (y) => heroBaselineY - y * heroScale
    );
    this._heroPath.setAttribute("d", heroD);

    this._heroGuides.textContent = "";
    const addHeroLine = (yUpm, op) => {
      const y = (heroBaselineY - yUpm * heroScale).toFixed(1);
      this._heroGuides.appendChild(
        svgEl("line", {
          x1: "12",
          y1: y,
          x2: "168",
          y2: y,
          stroke: "currentColor",
          "stroke-width": "0.8",
          opacity: String(op),
          "stroke-dasharray": "2 2",
        })
      );
    };
    addHeroLine(METRICS.baseline, 0.22);
    addHeroLine(this._glyphId === "S" ? METRICS.cap : METRICS.xHeight, 0.16);

    // 2. 低分辨率单色点阵缩略图（直接来自真实扫描转换命中表）
    const c = this._bmpCanvas;
    const cols = Math.max(12, Math.ceil((spec.advance + 80) / gridData.step));
    const rows = this._ppem;
    const dim = Math.max(cols, rows);
    if (c.width !== dim || c.height !== dim) {
      c.width = dim;
      c.height = dim;
    }
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, dim, dim);
      const cs = getComputedStyle(this);
      const inkColor = cs.getPropertyValue("--_ink").trim() || "#17181a";
      ctx.fillStyle = inkColor;
      const colOffset = Math.floor((dim - cols) * 0.5) - Math.floor(-40 / gridData.step);
      for (const h of gridData.hits) {
        const px = h.col + colOffset;
        const py = gridData.maxRow - 1 - h.row;
        if (px >= 0 && px < dim && py >= 0 && py < dim) {
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
    this._bmpCap.textContent = `${this._ppem}px 点阵`;

    // 3. 多字号级联样词（32 / 20 / 14 / 11 px）
    const rawD = contoursToPathD(
      this._contours,
      (x) => x,
      (y) => METRICS.ascender - y
    );
    const vb = `0 0 ${spec.advance} ${METRICS.upm}`;

    for (const row of this._wfRows) {
      const { px, sample } = row;
      sample.textContent = "";
      const wPx = (spec.advance / METRICS.upm) * px;
      const hPx = px;
      const baselineShift = (-METRICS.descender / METRICS.upm) * px; // +0.2 * px 向下对齐文本基线

      for (const item of spec.context) {
        if (item === null) {
          const s = svgEl("svg", {
            class: "wf-live-svg",
            viewBox: vb,
            width: wPx.toFixed(2),
            height: hPx.toFixed(2),
            style: `transform:translateY(${baselineShift.toFixed(2)}px);`,
            "aria-hidden": "true",
          });
          s.appendChild(svgEl("path", { d: rawD, fill: "currentColor", "fill-rule": "nonzero" }));
          sample.appendChild(s);
        } else {
          const span = document.createElement("span");
          span.className = "wf-ctx-char";
          span.style.fontSize = `${px}px`;
          span.textContent = item;
          sample.appendChild(span);
        }
      }
    }
  }

  _renderInspectorPanel() {
    const c = this._contours[this._selected.contour];
    const pt = c?.nodes[this._selected.node];
    if (!pt) return;

    const info = nodeContinuityInfo(c, this._selected.node);
    const partName =
      this._selected.part === "in" ? "入柄" : this._selected.part === "out" ? "出柄" : "锚点";
    this._nodeBadge.textContent = `轮廓 ${this._selected.contour + 1} · #${this._selected.node + 1} ${partName}`;

    this._kvCoord.textContent = `${Math.round(pt.x)}, ${Math.round(pt.y)}`;
    this._kvCont.textContent = info.grade;
    this._kvCont.dataset.tone = info.isBroken ? "warn" : "accent";
    this._kvHandles.textContent = `${info.inLen} / ${info.outLen} (${info.outAngle}°)`;
    this._kvMetric.textContent = `κ ${info.kappaDisplay} · ${this._hitPixels} px`;

    this._toggleSmoothBtn.textContent = pt.smooth ? "当前平滑 → 改尖角" : "当前尖角 → 改平滑";
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        detail: {
          glyph: this._glyphId,
          nodeIndex: this._selected.node,
          modified: this._modified,
          hitPixels: this._hitPixels,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  _emitOverlay() {
    this.dispatchEvent(
      new CustomEvent("dp-overlay", {
        detail: {
          comb: this._showComb,
          grid: this._showGrid,
          metrics: this._showMetrics,
          ppem: this._ppem,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  _announce(msg) {
    if (this._liveRegion) {
      this._liveRegion.textContent = "";
      this._liveRegion.textContent = msg;
    }
  }
}

if (!customElements.get("dp-bezier-glyph-inspector")) {
  customElements.define("dp-bezier-glyph-inspector", DpBezierGlyphInspector);
}
