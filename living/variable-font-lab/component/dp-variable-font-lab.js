/**
 * <dp-variable-font-lab> — 零外链可变字体交互实验室
 *
 * 灵感参考 Allo 可变字重与圆度字体交互展示（https://x.com/i/status/2122329345670988258），
 * 全部代码、参数化矢量字形引擎与示例文案均为原创实现，零外部字体依赖。
 *
 * 核心机制：
 * - 参数化矢量字形引擎：在 100×120 字框内实时将字重（wght 100–900）映射为笔画宽度与光学内白补偿，
 *   将圆度（ROND 0–100）连续插值到每一笔的端帽圆角与字肚转角半径，同时响应字距、行高与预设风格。
 * - 双层同步试字舞台：上方为离线可见圆度与字重连续形变的矢量字样，下方为真实可编辑多行段落，
 *   实时应用 font-weight / font-variation-settings / letter-spacing / line-height。
 *
 * 属性：preset (rounded | editorial | mono)、weight (100–900)、roundness (0–100)、
 *       tracking (-0.06–0.20)、leading (0.95–1.85)、sample、guides (on | off)、
 *       theme="dark"、reduced-motion
 * 方法：setPreset(name, animate)、setAxes(partial)、reset()、getCssDeclaration()、copyCss()、replay()
 * 事件：dp-change、dp-copy
 */

const SVG_NS = "http://www.w3.org/2000/svg";

const PRESETS = Object.freeze({
  rounded: Object.freeze({
    id: "rounded",
    label: "温暖圆体",
    shortLabel: "圆体",
    familyCss: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", "PingFang SC", system-ui, sans-serif',
    weight: 620,
    roundness: 86,
    tracking: -0.015,
    leading: 1.28,
    sample: "Allo",
    prose: "字重决定声量，圆度决定温度。拖动滑块感受笔画收放、字距呼吸与行高节奏。\nWeight shapes voice; roundness shapes warmth across every stroke and curve.",
    strokeContrast: 0.94,
    serifScale: 0,
    monoAdvance: 0,
    bowlBias: 1.0,
  }),
  editorial: Object.freeze({
    id: "editorial",
    label: "编辑衬线",
    shortLabel: "衬线",
    familyCss: 'Georgia, "Noto Serif SC", "Songti SC", "Times New Roman", serif',
    weight: 500,
    roundness: 18,
    tracking: -0.01,
    leading: 1.48,
    sample: "Allo",
    prose: "高反差横竖笔画配合克制衬线脚，长文阅读舒展从容，标题亦具版画张力。\nHigh-contrast strokes and subtle serifs bring calm rhythm to long-form reading.",
    strokeContrast: 0.56,
    serifScale: 1,
    monoAdvance: 0,
    bowlBias: 0.88,
  }),
  mono: Object.freeze({
    id: "mono",
    label: "精密等宽",
    shortLabel: "等宽",
    familyCss: '"Geist Mono", ui-monospace, "SF Mono", "JetBrains Mono", Menlo, monospace',
    weight: 460,
    roundness: 12,
    tracking: 0.035,
    leading: 1.56,
    sample: "Allo 01",
    prose: "统一字符步进对齐每一列数字与代码刻度，低圆度利落克制，高圆度柔和友好。\nFixed advance widths align figures, tables, and code with mechanical precision.",
    strokeContrast: 0.92,
    serifScale: 0,
    monoAdvance: 66,
    bowlBias: 0.78,
  }),
});

const SAMPLE_CHIPS = Object.freeze([
  { id: "allo", label: "Allo", text: "Allo" },
  { id: "pair", label: "Aa Bb", text: "Aa Bb" },
  { id: "studio", label: "Form 08", text: "Form 08" },
  { id: "duo", label: "双行", text: "Allo\nType" },
]);

const AXIS_LIMITS = Object.freeze({
  weight: { min: 100, max: 900, step: 1 },
  roundness: { min: 0, max: 100, step: 1 },
  tracking: { min: -0.06, max: 0.2, step: 0.005 },
  leading: { min: 0.95, max: 1.85, step: 0.01 },
});

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function weightLabel(w) {
  if (w < 175) return "Thin";
  if (w < 275) return "ExtraLight";
  if (w < 360) return "Light";
  if (w < 460) return "Regular";
  if (w < 560) return "Medium";
  if (w < 660) return "SemiBold";
  if (w < 760) return "Bold";
  if (w < 850) return "ExtraBold";
  return "Black";
}

function formatTracking(v) {
  const rounded = Math.round(v * 1000) / 1000;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(3).replace(/0$/, "")}em`;
}

function formatLeading(v) {
  return (Math.round(v * 100) / 100).toFixed(2);
}

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

/**
 * 构建一条端帽圆角随 roundT (0..1) 连续变化的直线段。
 * 通过旋转圆角矩形实现：ROND=0 时 rx=0（锐利平切），ROND=100 时 rx=thickness/2（完美半圆胶囊）。
 */
function addStrokeSegment(group, x1, y1, x2, y2, thickness, roundT, extend = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    const r = thickness * 0.5;
    const rx = r * roundT;
    group.appendChild(
      svgEl("rect", {
        x: (x1 - r).toFixed(2),
        y: (y1 - r).toFixed(2),
        width: thickness.toFixed(2),
        height: thickness.toFixed(2),
        rx: rx.toFixed(2),
        ry: rx.toFixed(2),
        fill: "currentColor",
      })
    );
    return;
  }
  const cx = (x1 + x2) * 0.5;
  const cy = (y1 + y2) * 0.5;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const extra = extend * thickness;
  const totalW = len + extra;
  const rx = Math.min(thickness * 0.5, totalW * 0.5) * roundT;
  group.appendChild(
    svgEl("rect", {
      x: (cx - totalW * 0.5).toFixed(2),
      y: (cy - thickness * 0.5).toFixed(2),
      width: totalW.toFixed(2),
      height: thickness.toFixed(2),
      rx: rx.toFixed(2),
      ry: rx.toFixed(2),
      fill: "currentColor",
      transform: `rotate(${angle.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)})`,
    })
  );
}

/**
 * 构建闭合圆角矩形字肚（如 O / o / 0 / a / d / b / p / q / g 的外环）。
 * 随 roundT 连续从建筑感方角过渡到纯几何圆弧。
 */
function addBowlRect(group, x, y, w, h, strokeW, roundT, bowlBias = 1) {
  const inset = strokeW * 0.5;
  const rw = Math.max(2, w - strokeW);
  const rh = Math.max(2, h - strokeW);
  const maxR = Math.min(rw, rh) * 0.5;
  const minR = Math.min(maxR * 0.14, strokeW * 0.25);
  const r = lerp(minR, maxR, clamp(roundT * bowlBias + (1 - bowlBias) * roundT * 0.85, 0, 1));
  group.appendChild(
    svgEl("rect", {
      x: (x + inset).toFixed(2),
      y: (y + inset).toFixed(2),
      width: rw.toFixed(2),
      height: rh.toFixed(2),
      rx: r.toFixed(2),
      ry: r.toFixed(2),
      fill: "none",
      stroke: "currentColor",
      "stroke-width": strokeW.toFixed(2),
    })
  );
}

/**
 * 构建带连续圆角与连续端帽的开放路径（用于 c / e / n / u / r / s / C / G / S / U / 2 / 3 / 5 等）。
 */
function addOpenStroke(group, d, strokeW, roundT, caps = []) {
  group.appendChild(
    svgEl("path", {
      d,
      fill: "none",
      stroke: "currentColor",
      "stroke-width": strokeW.toFixed(2),
      "stroke-linecap": "butt",
      "stroke-linejoin": roundT > 0.5 ? "round" : "miter",
      "stroke-miterlimit": "3",
    })
  );
  if (roundT > 0.01) {
    for (const cap of caps) {
      const len = strokeW * roundT;
      const rx = strokeW * 0.5 * roundT;
      group.appendChild(
        svgEl("rect", {
          x: (cap.x - len * 0.5).toFixed(2),
          y: (cap.y - strokeW * 0.5).toFixed(2),
          width: len.toFixed(2),
          height: strokeW.toFixed(2),
          rx: rx.toFixed(2),
          ry: rx.toFixed(2),
          fill: "currentColor",
          transform: cap.deg ? `rotate(${cap.deg.toFixed(1)} ${cap.x.toFixed(2)} ${cap.y.toFixed(2)})` : "",
        })
      );
    }
  }
}

/**
 * 可选衬线脚（在「编辑衬线」预设下出现，依然响应 roundT 与字重）。
 */
function addSerifFoot(group, x, y, span, hThin, roundT, serifScale) {
  if (serifScale <= 0.01) return;
  const half = span * 0.5 * serifScale;
  const t = Math.max(2.2, hThin * 0.82);
  addStrokeSegment(group, x - half, y, x + half, y, t, roundT * 0.7, 0);
}

/**
 * 参数化折角路径生成器：将多段折点转换为圆角半径随 roundT 连续变化的 SVG Path。
 */
function buildRoundedPolyline(pts, radius, closed = false) {
  const n = pts.length;
  if (n < 2) return "";
  const segs = [];
  for (let i = 0; i < n; i++) {
    const isCorner = closed || (i > 0 && i < n - 1);
    if (!isCorner) {
      segs.push(i === 0 ? `M ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}` : `L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`);
      continue;
    }
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const r = Math.min(radius, l1 * 0.48, l2 * 0.48);
    if (r < 0.3 || l1 < 0.1 || l2 < 0.1) {
      segs.push(i === 0 ? `M ${curr[0].toFixed(2)} ${curr[1].toFixed(2)}` : `L ${curr[0].toFixed(2)} ${curr[1].toFixed(2)}`);
      continue;
    }
    const p1x = curr[0] + (v1x / l1) * r;
    const p1y = curr[1] + (v1y / l1) * r;
    const p2x = curr[0] + (v2x / l2) * r;
    const p2y = curr[1] + (v2y / l2) * r;
    segs.push(i === 0 ? `M ${p1x.toFixed(2)} ${p1y.toFixed(2)}` : `L ${p1x.toFixed(2)} ${p1y.toFixed(2)}`);
    segs.push(`Q ${curr[0].toFixed(2)} ${curr[1].toFixed(2)} ${p2x.toFixed(2)} ${p2y.toFixed(2)}`);
  }
  if (closed) segs.push("Z");
  return segs.join(" ");
}

/**
 * 完整几何参数化字形表（A–Z, a–z, 0–9 及常用标点）
 * 坐标系：capTop = 16, xTop = 40, base = 86, desc = 104
 */
const GLYPH_SPEC = Object.freeze({
  A: {
    w: 72,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const pad = sw * 0.5;
      const top = 16 + pad;
      const bot = 86 - pad * 0.2;
      const lx = 8 + pad;
      const rx = 64 - pad;
      const cx = 36;
      const barY = 64;
      const apexR = lerp(0.8, sw * 0.55 + 4, rT);
      const d = buildRoundedPolyline([[lx, bot], [cx, top], [rx, bot]], apexR);
      const legAng = (Math.atan2(bot - top, cx - lx) * 180) / Math.PI;
      addOpenStroke(g, d, sw, rT, [
        { x: lx, y: bot, deg: -legAng },
        { x: rx, y: bot, deg: legAng },
      ]);
      addStrokeSegment(g, lx + 11, barY, rx - 11, barY, hSw, rT, 0.2);
      addSerifFoot(g, lx, 86 - hSw * 0.35, 16, hSw, rT, serif);
      addSerifFoot(g, rx, 86 - hSw * 0.35, 16, hSw, rT, serif);
    },
  },
  B: {
    w: 66,
    draw(g, m) {
      const { sw, hSw, rT, serif, bowlBias } = m;
      const x = 10 + sw * 0.5;
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.85);
      const rTop = lerp(2.5, 16 * bowlBias, rT);
      const rBot = lerp(2.5, 18 * bowlBias, rT);
      const p1 = buildRoundedPolyline([[x, 16 + hSw * 0.5], [52 - sw * 0.5, 16 + hSw * 0.5], [52 - sw * 0.5, 50], [x, 50]], rTop);
      const p2 = buildRoundedPolyline([[x, 50], [56 - sw * 0.5, 50], [56 - sw * 0.5, 86 - hSw * 0.5], [x, 86 - hSw * 0.5]], rBot);
      addOpenStroke(g, p1, hSw, rT);
      addOpenStroke(g, p2, hSw, rT);
      addSerifFoot(g, x, 16 + hSw * 0.35, 14, hSw, rT, serif);
      addSerifFoot(g, x, 86 - hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  C: {
    w: 68,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const r = lerp(3, 28 * bowlBias, rT);
      const x1 = 8 + pad;
      const x2 = 60 - pad;
      const y1 = 16 + pad;
      const y2 = 86 - pad;
      const d = buildRoundedPolyline([[x2, y1 + 12], [x2, y1], [x1, y1], [x1, y2], [x2, y2], [x2, y2 - 12]], r);
      addOpenStroke(g, d, sw, rT, [
        { x: x2, y: y1 + 12, deg: 90 },
        { x: x2, y: y2 - 12, deg: 90 },
      ]);
    },
  },
  D: {
    w: 68,
    draw(g, m) {
      const { sw, hSw, rT, serif, bowlBias } = m;
      const x = 10 + sw * 0.5;
      const r = lerp(3, 30 * bowlBias, rT);
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.85);
      const d = buildRoundedPolyline([[x, 16 + sw * 0.5], [58 - sw * 0.5, 16 + sw * 0.5], [58 - sw * 0.5, 86 - sw * 0.5], [x, 86 - sw * 0.5]], r);
      addOpenStroke(g, d, sw * 0.94, rT);
      addSerifFoot(g, x, 16 + hSw * 0.35, 14, hSw, rT, serif);
      addSerifFoot(g, x, 86 - hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  E: {
    w: 60,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const x = 10 + sw * 0.5;
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, x, 16 + hSw * 0.5, 51 - hSw * 0.4, 16 + hSw * 0.5, hSw, rT, 0.7);
      addStrokeSegment(g, x, 50, 45 - hSw * 0.4, 50, hSw, rT, 0.7);
      addStrokeSegment(g, x, 86 - hSw * 0.5, 52 - hSw * 0.4, 86 - hSw * 0.5, hSw, rT, 0.7);
      addSerifFoot(g, x, 16 + hSw * 0.35, 13, hSw, rT, serif);
      addSerifFoot(g, x, 86 - hSw * 0.35, 13, hSw, rT, serif);
    },
  },
  F: {
    w: 58,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const x = 10 + sw * 0.5;
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, x, 16 + hSw * 0.5, 50 - hSw * 0.4, 16 + hSw * 0.5, hSw, rT, 0.7);
      addStrokeSegment(g, x, 51, 44 - hSw * 0.4, 51, hSw, rT, 0.7);
      addSerifFoot(g, x, 86 - hSw * 0.35, 15, hSw, rT, serif);
    },
  },
  G: {
    w: 70,
    draw(g, m) {
      const { sw, hSw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const r = lerp(3, 28 * bowlBias, rT);
      const x1 = 8 + pad;
      const x2 = 62 - pad;
      const y1 = 16 + pad;
      const y2 = 86 - pad;
      const d = buildRoundedPolyline([[x2, y1 + 11], [x2, y1], [x1, y1], [x1, y2], [x2, y2], [x2, 53], [38, 53]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [
        { x: x2, y: y1 + 11, deg: 90 },
        { x: 38, y: 53, deg: 0 },
      ]);
      if (m.serif > 0.1) addStrokeSegment(g, 36, 53, x2, 53, hSw, rT, 0.4);
    },
  },
  H: {
    w: 68,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const lx = 10 + sw * 0.5;
      const rx = 58 - sw * 0.5;
      addStrokeSegment(g, lx, 16 + sw * 0.48, lx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, rx, 16 + sw * 0.48, rx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, lx, 51, rx, 51, hSw, rT, 0.2);
      addSerifFoot(g, lx, 16 + hSw * 0.35, 14, hSw, rT, serif);
      addSerifFoot(g, rx, 16 + hSw * 0.35, 14, hSw, rT, serif);
      addSerifFoot(g, lx, 86 - hSw * 0.35, 14, hSw, rT, serif);
      addSerifFoot(g, rx, 86 - hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  I: {
    w: 34,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const cx = 17;
      addStrokeSegment(g, cx, 16 + sw * 0.48, cx, 86 - sw * 0.48, sw, rT, 0.9);
      const bar = serif > 0.1 ? 22 : m.monoAdvance ? 22 : 0;
      if (bar > 0) {
        addStrokeSegment(g, cx - bar * 0.5, 16 + hSw * 0.5, cx + bar * 0.5, 16 + hSw * 0.5, hSw, rT, 0.5);
        addStrokeSegment(g, cx - bar * 0.5, 86 - hSw * 0.5, cx + bar * 0.5, 86 - hSw * 0.5, hSw, rT, 0.5);
      }
    },
  },
  J: {
    w: 54,
    draw(g, m) {
      const { sw, hSw, rT, serif, bowlBias } = m;
      const pad = sw * 0.5;
      const x2 = 42 - pad;
      const x1 = 10 + pad;
      const y2 = 86 - pad;
      const r = lerp(3, 18 * bowlBias, rT);
      const d = buildRoundedPolyline([[x2, 16 + pad], [x2, y2], [x1, y2], [x1, y2 - 12]], r);
      addOpenStroke(g, d, sw, rT, [
        { x: x2, y: 16 + pad, deg: 90 },
        { x: x1, y: y2 - 12, deg: 90 },
      ]);
      addSerifFoot(g, x2, 16 + hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  K: {
    w: 66,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const x = 10 + sw * 0.5;
      const rx = 56 - sw * 0.45;
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, rx, 16 + sw * 0.5, x + sw * 0.2, 54, sw * 0.92, rT, 0.72);
      addStrokeSegment(g, x + 13, 46, rx, 86 - sw * 0.5, sw * 0.95, rT, 0.72);
      addSerifFoot(g, x, 86 - hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  L: {
    w: 56,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const x = 10 + sw * 0.5;
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, x, 86 - hSw * 0.5, 48 - hSw * 0.4, 86 - hSw * 0.5, hSw, rT, 0.7);
      addSerifFoot(g, x, 16 + hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  M: {
    w: 80,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const lx = 10 + sw * 0.5;
      const rx = 70 - sw * 0.5;
      const cx = 40;
      addStrokeSegment(g, lx, 16 + sw * 0.48, lx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, rx, 16 + sw * 0.48, rx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, lx + sw * 0.1, 16 + sw * 0.55, cx, 60, sw * 0.88, rT, 0.65);
      addStrokeSegment(g, rx - sw * 0.1, 16 + sw * 0.55, cx, 60, sw * 0.88, rT, 0.65);
      addSerifFoot(g, lx, 86 - hSw * 0.35, 13, hSw, rT, serif);
      addSerifFoot(g, rx, 86 - hSw * 0.35, 13, hSw, rT, serif);
    },
  },
  N: {
    w: 68,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const lx = 10 + sw * 0.5;
      const rx = 58 - sw * 0.5;
      addStrokeSegment(g, lx, 16 + sw * 0.48, lx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, rx, 16 + sw * 0.48, rx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, lx + sw * 0.08, 16 + sw * 0.55, rx - sw * 0.08, 86 - sw * 0.55, sw * 0.92, rT, 0.65);
      addSerifFoot(g, lx, 86 - hSw * 0.35, 13, hSw, rT, serif);
      addSerifFoot(g, rx, 16 + hSw * 0.35, 13, hSw, rT, serif);
    },
  },
  O: {
    w: 72,
    draw(g, m) {
      addBowlRect(g, 8, 16, 56, 70, m.sw, m.rT, m.bowlBias);
    },
  },
  P: {
    w: 64,
    draw(g, m) {
      const { sw, hSw, rT, serif, bowlBias } = m;
      const x = 10 + sw * 0.5;
      const r = lerp(2.5, 18 * bowlBias, rT);
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.9);
      const d = buildRoundedPolyline([[x, 16 + hSw * 0.5], [54 - sw * 0.5, 16 + hSw * 0.5], [54 - sw * 0.5, 53], [x, 53]], r);
      addOpenStroke(g, d, hSw * 1.05, rT);
      addSerifFoot(g, x, 86 - hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  Q: {
    w: 72,
    draw(g, m) {
      addBowlRect(g, 8, 16, 56, 70, m.sw, m.rT, m.bowlBias);
      addStrokeSegment(g, 44, 67, 62, 88, m.sw * 0.9, m.rT, 0.7);
    },
  },
  R: {
    w: 66,
    draw(g, m) {
      const { sw, hSw, rT, serif, bowlBias } = m;
      const x = 10 + sw * 0.5;
      const r = lerp(2.5, 18 * bowlBias, rT);
      addStrokeSegment(g, x, 16 + sw * 0.48, x, 86 - sw * 0.48, sw, rT, 0.9);
      const d = buildRoundedPolyline([[x, 16 + hSw * 0.5], [54 - sw * 0.5, 16 + hSw * 0.5], [54 - sw * 0.5, 53], [x, 53]], r);
      addOpenStroke(g, d, hSw * 1.05, rT);
      addStrokeSegment(g, 37, 53, 56 - sw * 0.45, 86 - sw * 0.48, sw * 0.95, rT, 0.72);
      addSerifFoot(g, x, 86 - hSw * 0.35, 14, hSw, rT, serif);
    },
  },
  S: {
    w: 64,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 10 + pad;
      const x2 = 54 - pad;
      const y1 = 16 + pad;
      const ym = 51;
      const y2 = 86 - pad;
      const r = lerp(2.5, 15 * bowlBias, rT);
      const d = buildRoundedPolyline([[x2, y1 + 8], [x2, y1], [x1, y1], [x1, ym], [x2, ym], [x2, y2], [x1, y2], [x1, y2 - 8]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [
        { x: x2, y: y1 + 8, deg: 90 },
        { x: x1, y: y2 - 8, deg: 90 },
      ]);
    },
  },
  T: {
    w: 62,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const cx = 31;
      addStrokeSegment(g, 6 + hSw * 0.45, 16 + hSw * 0.5, 56 - hSw * 0.45, 16 + hSw * 0.5, hSw, rT, 0.7);
      addStrokeSegment(g, cx, 16 + sw * 0.5, cx, 86 - sw * 0.48, sw, rT, 0.9);
      addSerifFoot(g, cx, 86 - hSw * 0.35, 16, hSw, rT, serif);
    },
  },
  U: {
    w: 68,
    draw(g, m) {
      const { sw, hSw, rT, serif, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 10 + pad;
      const x2 = 58 - pad;
      const y1 = 16 + pad;
      const y2 = 86 - pad;
      const r = lerp(3, 24 * bowlBias, rT);
      const d = buildRoundedPolyline([[x1, y1], [x1, y2], [x2, y2], [x2, y1]], r);
      addOpenStroke(g, d, sw, rT, [
        { x: x1, y: y1, deg: 90 },
        { x: x2, y: y1, deg: 90 },
      ]);
      addSerifFoot(g, x1, 16 + hSw * 0.35, 12, hSw, rT, serif);
      addSerifFoot(g, x2, 16 + hSw * 0.35, 12, hSw, rT, serif);
    },
  },
  V: {
    w: 68,
    draw(g, m) {
      const { sw, rT } = m;
      const pad = sw * 0.5;
      const top = 16 + pad * 0.2;
      const bot = 86 - pad;
      const lx = 8 + pad;
      const rx = 60 - pad;
      const cx = 34;
      const apexR = lerp(0.8, sw * 0.55 + 4, rT);
      const d = buildRoundedPolyline([[lx, top], [cx, bot], [rx, top]], apexR);
      const legAng = (Math.atan2(bot - top, cx - lx) * 180) / Math.PI;
      addOpenStroke(g, d, sw, rT, [
        { x: lx, y: top, deg: legAng },
        { x: rx, y: top, deg: -legAng },
      ]);
    },
  },
  W: {
    w: 88,
    draw(g, m) {
      const { sw, rT } = m;
      const top = 16 + sw * 0.48;
      const bot = 86 - sw * 0.48;
      addStrokeSegment(g, 8 + sw * 0.4, top, 25, bot, sw * 0.92, rT, 0.7);
      addStrokeSegment(g, 25, bot, 44, 34, sw * 0.9, rT, 0.65);
      addStrokeSegment(g, 44, 34, 63, bot, sw * 0.9, rT, 0.65);
      addStrokeSegment(g, 63, bot, 80 - sw * 0.4, top, sw * 0.92, rT, 0.7);
    },
  },
  X: {
    w: 66,
    draw(g, m) {
      const { sw, rT } = m;
      addStrokeSegment(g, 10 + sw * 0.45, 16 + sw * 0.48, 56 - sw * 0.45, 86 - sw * 0.48, sw, rT, 0.72);
      addStrokeSegment(g, 56 - sw * 0.45, 16 + sw * 0.48, 10 + sw * 0.45, 86 - sw * 0.48, sw, rT, 0.72);
    },
  },
  Y: {
    w: 64,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const cx = 32;
      addStrokeSegment(g, 9 + sw * 0.45, 16 + sw * 0.48, cx, 52, sw, rT, 0.72);
      addStrokeSegment(g, 55 - sw * 0.45, 16 + sw * 0.48, cx, 52, sw, rT, 0.72);
      addStrokeSegment(g, cx, 52, cx, 86 - sw * 0.48, sw, rT, 0.85);
      addSerifFoot(g, cx, 86 - hSw * 0.35, 16, hSw, rT, serif);
    },
  },
  Z: {
    w: 62,
    draw(g, m) {
      const { sw, hSw, rT } = m;
      const x1 = 9 + sw * 0.45;
      const x2 = 53 - sw * 0.45;
      addStrokeSegment(g, x1, 16 + hSw * 0.5, x2, 16 + hSw * 0.5, hSw, rT, 0.75);
      addStrokeSegment(g, x2, 16 + sw * 0.52, x1, 86 - sw * 0.52, sw, rT, 0.7);
      addStrokeSegment(g, x1, 86 - hSw * 0.5, x2, 86 - hSw * 0.5, hSw, rT, 0.75);
    },
  },

  // 小写字母 (a–z) — 针对 "Allo" 等展示词做了精细光学比例
  a: {
    w: 58,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      addBowlRect(g, 6, 40, 44, 46, sw * 0.96, rT, bowlBias);
      const sx = 50 - sw * 0.5;
      addStrokeSegment(g, sx, 40 + sw * 0.48, sx, 86 - sw * 0.48, sw * 0.98, rT, 0.92);
    },
  },
  b: {
    w: 58,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const sx = 8 + sw * 0.5;
      addStrokeSegment(g, sx, 16 + sw * 0.48, sx, 86 - sw * 0.48, sw, rT, 0.92);
      addBowlRect(g, 8, 40, 44, 46, sw * 0.96, rT, bowlBias);
    },
  },
  c: {
    w: 54,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 7 + pad;
      const x2 = 47 - pad;
      const y1 = 40 + pad;
      const y2 = 86 - pad;
      const r = lerp(2.5, 20 * bowlBias, rT);
      const d = buildRoundedPolyline([[x2, y1 + 8], [x2, y1], [x1, y1], [x1, y2], [x2, y2], [x2, y2 - 8]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [
        { x: x2, y: y1 + 8, deg: 90 },
        { x: x2, y: y2 - 8, deg: 90 },
      ]);
    },
  },
  d: {
    w: 58,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      addBowlRect(g, 6, 40, 44, 46, sw * 0.96, rT, bowlBias);
      const sx = 50 - sw * 0.5;
      addStrokeSegment(g, sx, 16 + sw * 0.48, sx, 86 - sw * 0.48, sw, rT, 0.92);
    },
  },
  e: {
    w: 56,
    draw(g, m) {
      const { sw, hSw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 7 + pad;
      const x2 = 49 - pad;
      const y1 = 40 + pad;
      const y2 = 86 - pad;
      const ym = 62;
      const r = lerp(2.5, 20 * bowlBias, rT);
      const d = buildRoundedPolyline([[x1, ym], [x2, ym], [x2, y1], [x1, y1], [x1, y2], [x2, y2]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [{ x: x2, y: y2, deg: 0 }]);
      if (m.serif > 0.1) addStrokeSegment(g, x1, ym, x2, ym, hSw, rT, 0.2);
    },
  },
  f: {
    w: 40,
    draw(g, m) {
      const { sw, hSw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x = 14 + pad;
      const r = lerp(2.5, 14 * bowlBias, rT);
      const d = buildRoundedPolyline([[36 - pad, 16 + pad], [x, 16 + pad], [x, 86 - pad]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [
        { x: 36 - pad, y: 16 + pad, deg: 0 },
        { x: x, y: 86 - pad, deg: 90 },
      ]);
      addStrokeSegment(g, 6 + hSw * 0.4, 42, 34 - hSw * 0.4, 42, hSw, rT, 0.65);
    },
  },
  g: {
    w: 58,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      addBowlRect(g, 6, 40, 44, 44, sw * 0.95, rT, bowlBias);
      const sx = 50 - pad;
      const r = lerp(2.5, 18 * bowlBias, rT);
      const d = buildRoundedPolyline([[sx, 40 + pad], [sx, 102 - pad], [10 + pad, 102 - pad]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [
        { x: sx, y: 40 + pad, deg: 90 },
        { x: 10 + pad, y: 102 - pad, deg: 0 },
      ]);
    },
  },
  h: {
    w: 56,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const lx = 9 + pad;
      const rx = 47 - pad;
      addStrokeSegment(g, lx, 16 + pad, lx, 86 - pad, sw, rT, 0.92);
      const r = lerp(2.5, 18 * bowlBias, rT);
      const d = buildRoundedPolyline([[lx, 40 + pad], [rx, 40 + pad], [rx, 86 - pad]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [{ x: rx, y: 86 - pad, deg: 90 }]);
    },
  },
  i: {
    w: 28,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const cx = 14;
      addStrokeSegment(g, cx, 40 + sw * 0.48, cx, 86 - sw * 0.48, sw, rT, 0.92);
      const dotSize = clamp(sw * 1.12, 4.8, 17.5);
      addStrokeSegment(g, cx, 23, cx, 23, dotSize, rT, 0);
      addSerifFoot(g, cx, 86 - hSw * 0.35, 13, hSw, rT, serif);
    },
  },
  j: {
    w: 32,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const cx = 20;
      const r = lerp(2, 13 * bowlBias, rT);
      const d = buildRoundedPolyline([[cx, 40 + pad], [cx, 102 - pad], [6 + pad, 102 - pad]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [
        { x: cx, y: 40 + pad, deg: 90 },
        { x: 6 + pad, y: 102 - pad, deg: 0 },
      ]);
      const dotSize = clamp(sw * 1.12, 4.8, 17.5);
      addStrokeSegment(g, cx, 23, cx, 23, dotSize, rT, 0);
    },
  },
  k: {
    w: 54,
    draw(g, m) {
      const { sw, rT } = m;
      const lx = 9 + sw * 0.5;
      addStrokeSegment(g, lx, 16 + sw * 0.48, lx, 86 - sw * 0.48, sw, rT, 0.92);
      addStrokeSegment(g, 46 - sw * 0.4, 40 + sw * 0.45, lx + sw * 0.15, 65, sw * 0.92, rT, 0.72);
      addStrokeSegment(g, lx + 12, 58, 47 - sw * 0.4, 86 - sw * 0.48, sw * 0.95, rT, 0.72);
    },
  },
  l: {
    w: 28,
    draw(g, m) {
      const { sw, hSw, rT, serif } = m;
      const cx = 14;
      addStrokeSegment(g, cx, 16 + sw * 0.48, cx, 86 - sw * 0.48, sw, rT, 0.92);
      if (serif > 0.1) {
        addSerifFoot(g, cx, 86 - hSw * 0.35, 14, hSw, rT, serif);
        addStrokeSegment(g, cx - 5, 16 + hSw * 0.5, cx, 16 + hSw * 0.5, hSw * 0.85, rT * 0.6, 0.4);
      }
    },
  },
  m: {
    w: 82,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const lx = 8 + pad;
      const mx = 41;
      const rx = 74 - pad;
      const r = lerp(2.2, 14 * bowlBias, rT);
      addStrokeSegment(g, lx, 40 + pad, lx, 86 - pad, sw * 0.95, rT, 0.9);
      const d1 = buildRoundedPolyline([[lx, 40 + pad], [mx, 40 + pad], [mx, 86 - pad]], r);
      const d2 = buildRoundedPolyline([[mx, 40 + pad], [rx, 40 + pad], [rx, 86 - pad]], r);
      addOpenStroke(g, d1, sw * 0.94, rT, [{ x: mx, y: 86 - pad, deg: 90 }]);
      addOpenStroke(g, d2, sw * 0.94, rT, [{ x: rx, y: 86 - pad, deg: 90 }]);
    },
  },
  n: {
    w: 56,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const lx = 9 + pad;
      const rx = 47 - pad;
      const r = lerp(2.5, 18 * bowlBias, rT);
      addStrokeSegment(g, lx, 40 + pad, lx, 86 - pad, sw * 0.98, rT, 0.92);
      const d = buildRoundedPolyline([[lx, 40 + pad], [rx, 40 + pad], [rx, 86 - pad]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [{ x: rx, y: 86 - pad, deg: 90 }]);
    },
  },
  o: {
    w: 58,
    draw(g, m) {
      addBowlRect(g, 6, 40, 46, 46, m.sw * 0.98, m.rT, m.bowlBias);
    },
  },
  p: {
    w: 58,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const sx = 8 + sw * 0.5;
      addStrokeSegment(g, sx, 40 + sw * 0.48, sx, 102 - sw * 0.48, sw, rT, 0.92);
      addBowlRect(g, 8, 40, 44, 46, sw * 0.96, rT, bowlBias);
    },
  },
  q: {
    w: 58,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      addBowlRect(g, 6, 40, 44, 46, sw * 0.96, rT, bowlBias);
      const sx = 50 - sw * 0.5;
      addStrokeSegment(g, sx, 40 + sw * 0.48, sx, 102 - sw * 0.48, sw, rT, 0.92);
    },
  },
  r: {
    w: 40,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const lx = 9 + pad;
      const rx = 35 - pad;
      const r = lerp(2.5, 14 * bowlBias, rT);
      addStrokeSegment(g, lx, 40 + pad, lx, 86 - pad, sw * 0.98, rT, 0.92);
      const d = buildRoundedPolyline([[lx, 56], [lx, 40 + pad], [rx, 40 + pad]], r);
      addOpenStroke(g, d, sw * 0.94, rT, [{ x: rx, y: 40 + pad, deg: 0 }]);
    },
  },
  s: {
    w: 50,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 7 + pad;
      const x2 = 43 - pad;
      const y1 = 40 + pad;
      const ym = 63;
      const y2 = 86 - pad;
      const r = lerp(2, 11 * bowlBias, rT);
      const d = buildRoundedPolyline([[x2, y1 + 4], [x2, y1], [x1, y1], [x1, ym], [x2, ym], [x2, y2], [x1, y2], [x1, y2 - 4]], r);
      addOpenStroke(g, d, sw * 0.92, rT, [
        { x: x2, y: y1 + 4, deg: 90 },
        { x: x1, y: y2 - 4, deg: 90 },
      ]);
    },
  },
  t: {
    w: 42,
    draw(g, m) {
      const { sw, hSw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const cx = 17 + pad * 0.25;
      const r = lerp(2, 13 * bowlBias, rT);
      const d = buildRoundedPolyline([[cx, 22 + pad], [cx, 86 - pad], [36 - pad, 86 - pad]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [
        { x: cx, y: 22 + pad, deg: 90 },
        { x: 36 - pad, y: 86 - pad, deg: 0 },
      ]);
      addStrokeSegment(g, 6 + hSw * 0.4, 42, 34 - hSw * 0.4, 42, hSw, rT, 0.65);
    },
  },
  u: {
    w: 56,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const lx = 9 + pad;
      const rx = 47 - pad;
      const r = lerp(2.5, 18 * bowlBias, rT);
      const d = buildRoundedPolyline([[lx, 40 + pad], [lx, 86 - pad], [rx, 86 - pad]], r);
      addOpenStroke(g, d, sw * 0.96, rT, [{ x: lx, y: 40 + pad, deg: 90 }]);
      addStrokeSegment(g, rx, 40 + pad, rx, 86 - pad, sw * 0.98, rT, 0.92);
    },
  },
  v: {
    w: 54,
    draw(g, m) {
      const { sw, rT } = m;
      addStrokeSegment(g, 7 + sw * 0.45, 40 + sw * 0.48, 27 - sw * 0.08, 86 - sw * 0.48, sw * 0.96, rT, 0.72);
      addStrokeSegment(g, 47 - sw * 0.45, 40 + sw * 0.48, 27 + sw * 0.08, 86 - sw * 0.48, sw * 0.96, rT, 0.72);
    },
  },
  w: {
    w: 76,
    draw(g, m) {
      const { sw, rT } = m;
      const top = 40 + sw * 0.48;
      const bot = 86 - sw * 0.48;
      addStrokeSegment(g, 7 + sw * 0.4, top, 21, bot, sw * 0.9, rT, 0.7);
      addStrokeSegment(g, 21, bot, 38, 52, sw * 0.88, rT, 0.65);
      addStrokeSegment(g, 38, 52, 55, bot, sw * 0.88, rT, 0.65);
      addStrokeSegment(g, 55, bot, 69 - sw * 0.4, top, sw * 0.9, rT, 0.7);
    },
  },
  x: {
    w: 52,
    draw(g, m) {
      const { sw, rT } = m;
      addStrokeSegment(g, 8 + sw * 0.45, 40 + sw * 0.48, 44 - sw * 0.45, 86 - sw * 0.48, sw * 0.95, rT, 0.72);
      addStrokeSegment(g, 44 - sw * 0.45, 40 + sw * 0.48, 8 + sw * 0.45, 86 - sw * 0.48, sw * 0.95, rT, 0.72);
    },
  },
  y: {
    w: 54,
    draw(g, m) {
      const { sw, rT } = m;
      addStrokeSegment(g, 8 + sw * 0.45, 40 + sw * 0.48, 28, 84, sw * 0.95, rT, 0.72);
      addStrokeSegment(g, 46 - sw * 0.45, 40 + sw * 0.48, 17, 102 - sw * 0.48, sw * 0.95, rT, 0.72);
    },
  },
  z: {
    w: 50,
    draw(g, m) {
      const { sw, hSw, rT } = m;
      const x1 = 7 + sw * 0.45;
      const x2 = 43 - sw * 0.45;
      addStrokeSegment(g, x1, 40 + hSw * 0.5, x2, 40 + hSw * 0.5, hSw, rT, 0.72);
      addStrokeSegment(g, x2, 40 + sw * 0.5, x1, 86 - sw * 0.5, sw * 0.95, rT, 0.7);
      addStrokeSegment(g, x1, 86 - hSw * 0.5, x2, 86 - hSw * 0.5, hSw, rT, 0.72);
    },
  },

  // 数字 0–9
  "0": {
    w: 62,
    draw(g, m) {
      addBowlRect(g, 8, 16, 46, 70, m.sw, m.rT, m.bowlBias);
      if (m.monoAdvance) addStrokeSegment(g, 22, 62, 40, 40, m.hSw * 0.8, m.rT, 0.4);
    },
  },
  "1": {
    w: 44,
    draw(g, m) {
      const { sw, hSw, rT } = m;
      const cx = 24;
      addStrokeSegment(g, cx, 16 + sw * 0.48, cx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, 11, 29, cx, 16 + sw * 0.5, hSw, rT, 0.65);
      addStrokeSegment(g, 10, 86 - hSw * 0.5, 36, 86 - hSw * 0.5, hSw, rT, 0.65);
    },
  },
  "2": {
    w: 60,
    draw(g, m) {
      const { sw, hSw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 9 + pad;
      const x2 = 51 - pad;
      const y1 = 16 + pad;
      const ym = 52;
      const y2 = 86 - pad;
      const r = lerp(2.5, 16 * bowlBias, rT);
      const d = buildRoundedPolyline([[x1, y1 + 9], [x1, y1], [x2, y1], [x2, ym], [x1, ym], [x1, y2], [x2, y2]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [
        { x: x1, y: y1 + 9, deg: 90 },
        { x: x2, y: y2, deg: 0 },
      ]);
      if (m.serif > 0.1) addStrokeSegment(g, x1, y2, x2, y2, hSw, rT, 0.3);
    },
  },
  "3": {
    w: 60,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 10 + pad;
      const x2 = 50 - pad;
      const y1 = 16 + pad;
      const ym = 51;
      const y2 = 86 - pad;
      const r = lerp(2.5, 16 * bowlBias, rT);
      const d1 = buildRoundedPolyline([[x1, y1], [x2, y1], [x2, ym], [24, ym]], r);
      const d2 = buildRoundedPolyline([[24, ym], [x2, ym], [x2, y2], [x1, y2]], r);
      addOpenStroke(g, d1, sw * 0.95, rT, [{ x: x1, y: y1, deg: 0 }]);
      addOpenStroke(g, d2, sw * 0.95, rT, [{ x: x1, y: y2, deg: 0 }]);
    },
  },
  "4": {
    w: 62,
    draw(g, m) {
      const { sw, hSw, rT } = m;
      const rx = 44 - sw * 0.45;
      addStrokeSegment(g, rx, 16 + sw * 0.48, rx, 86 - sw * 0.48, sw, rT, 0.9);
      addStrokeSegment(g, rx, 16 + sw * 0.5, 9 + sw * 0.45, 62, sw * 0.94, rT, 0.7);
      addStrokeSegment(g, 9 + sw * 0.45, 62, 54 - sw * 0.45, 62, hSw, rT, 0.65);
    },
  },
  "5": {
    w: 60,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      const x1 = 10 + pad;
      const x2 = 50 - pad;
      const y1 = 16 + pad;
      const ym = 49;
      const y2 = 86 - pad;
      const r = lerp(2.5, 17 * bowlBias, rT);
      const d = buildRoundedPolyline([[x2, y1], [x1, y1], [x1, ym], [x2, ym], [x2, y2], [x1, y2]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [
        { x: x2, y: y1, deg: 0 },
        { x: x1, y: y2, deg: 0 },
      ]);
    },
  },
  "6": {
    w: 62,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      addBowlRect(g, 9, 46, 44, 40, sw * 0.95, rT, bowlBias);
      const r = lerp(2.5, 18 * bowlBias, rT);
      const d = buildRoundedPolyline([[49 - pad, 16 + pad], [9 + pad, 16 + pad], [9 + pad, 66]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [{ x: 49 - pad, y: 16 + pad, deg: 0 }]);
    },
  },
  "7": {
    w: 58,
    draw(g, m) {
      const { sw, hSw, rT } = m;
      addStrokeSegment(g, 9 + hSw * 0.4, 16 + hSw * 0.5, 49 - hSw * 0.4, 16 + hSw * 0.5, hSw, rT, 0.72);
      addStrokeSegment(g, 48 - sw * 0.45, 16 + sw * 0.52, 22, 86 - sw * 0.48, sw, rT, 0.75);
    },
  },
  "8": {
    w: 62,
    draw(g, m) {
      addBowlRect(g, 11, 16, 40, 38, m.sw * 0.92, m.rT, m.bowlBias);
      addBowlRect(g, 8, 48, 46, 38, m.sw * 0.94, m.rT, m.bowlBias);
    },
  },
  "9": {
    w: 62,
    draw(g, m) {
      const { sw, rT, bowlBias } = m;
      const pad = sw * 0.5;
      addBowlRect(g, 9, 16, 44, 40, sw * 0.95, rT, bowlBias);
      const r = lerp(2.5, 18 * bowlBias, rT);
      const d = buildRoundedPolyline([[53 - pad, 36], [53 - pad, 86 - pad], [13 + pad, 86 - pad]], r);
      addOpenStroke(g, d, sw * 0.95, rT, [{ x: 13 + pad, y: 86 - pad, deg: 0 }]);
    },
  },

  // 标点与空格
  " ": { w: 28, draw() {} },
  ".": {
    w: 24,
    draw(g, m) {
      const s = clamp(m.sw * 1.15, 5, 18);
      addStrokeSegment(g, 12, 86 - s * 0.5, 12, 86 - s * 0.5, s, m.rT, 0);
    },
  },
  "-": {
    w: 38,
    draw(g, m) {
      addStrokeSegment(g, 7, 56, 31, 56, m.hSw, m.rT, 0.6);
    },
  },
  "+": {
    w: 50,
    draw(g, m) {
      addStrokeSegment(g, 9, 54, 41, 54, m.hSw, m.rT, 0.65);
      addStrokeSegment(g, 25, 38, 25, 70, m.hSw, m.rT, 0.65);
    },
  },
  "/": {
    w: 44,
    draw(g, m) {
      addStrokeSegment(g, 34, 18, 10, 86, m.sw * 0.88, m.rT, 0.65);
    },
  },
  "!": {
    w: 28,
    draw(g, m) {
      const s = clamp(m.sw * 1.12, 5, 17);
      addStrokeSegment(g, 14, 16 + m.sw * 0.48, 14, 64, m.sw, m.rT, 0.85);
      addStrokeSegment(g, 14, 86 - s * 0.5, 14, 86 - s * 0.5, s, m.rT, 0);
    },
  },
  "&": {
    w: 66,
    draw(g, m) {
      addBowlRect(g, 14, 16, 32, 34, m.sw * 0.9, m.rT, m.bowlBias);
      addBowlRect(g, 8, 46, 40, 40, m.sw * 0.92, m.rT, m.bowlBias);
      addStrokeSegment(g, 26, 48, 56, 86 - m.sw * 0.48, m.sw * 0.9, m.rT, 0.65);
    },
  },
  ":": {
    w: 24,
    draw(g, m) {
      const s = clamp(m.sw * 1.1, 4.8, 16.5);
      addStrokeSegment(g, 12, 46, 12, 46, s, m.rT, 0);
      addStrokeSegment(g, 12, 86 - s * 0.5, 12, 86 - s * 0.5, s, m.rT, 0);
    },
  },
});

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 780px;
  min-width: 0;
  --_bg: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f6e6a);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --_line: var(--dp-line, rgba(23, 24, 26, 0.1));
  --_radius: var(--dp-radius, 16px);
  --_guide: rgba(23, 24, 26, 0.11);
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 10px 26px -14px rgba(0, 0, 0, 0.14);
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1a1b1f);
  --_subtle: var(--dp-surface-subtle, #24262c);
  --_ink: var(--dp-ink, #f2f2ef);
  --_muted: var(--dp-muted, #9a9994);
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_guide: rgba(255, 255, 255, 0.12);
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 14px 30px -12px rgba(0, 0, 0, 0.56);
}

*, *::before, *::after {
  box-sizing: border-box;
}

button, input, textarea {
  font: inherit;
  color: inherit;
}

button {
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.shell {
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 16px;
  box-shadow: var(--_shadow);
  container-type: inline-size;
  min-width: 0;
}

/* 顶部工具栏：预设切换 + 标尺/重置 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.preset-group {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  max-width: 100%;
}

.preset-btn {
  min-height: 30px;
  padding: 0 11px;
  border-radius: calc(var(--_radius) * 0.48);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 110ms ease-out;
}

.preset-btn:active {
  transform: scale(0.97);
}

.preset-btn[aria-pressed="true"] {
  background: var(--_bg);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 0 0 1px var(--_line);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ghost-btn {
  min-height: 30px;
  padding: 0 10px;
  border-radius: calc(var(--_radius) * 0.5);
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_muted);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out, transform 110ms ease-out;
}

.ghost-btn:active {
  transform: scale(0.97);
}

.ghost-btn[aria-pressed="true"] {
  color: var(--_accent);
  border-color: var(--_accent);
  background: var(--_accent-soft);
}

/* 核心字样舞台 */
.stage-box {
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.8);
  padding: 14px 16px 12px;
  margin-bottom: 14px;
  min-width: 0;
}

.stage-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 11.5px;
  color: var(--_muted);
}

.axis-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}

.axis-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_bg);
  border: 1px solid var(--_line);
  font-size: 11px;
  color: var(--_ink);
  font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
}

.axis-badge strong {
  color: var(--_accent);
  font-weight: 600;
}

.anatomy-loupe {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.loupe-svg {
  width: 42px;
  height: 20px;
  display: block;
  color: var(--_accent);
}

/* 矢量参数化字形展示区 */
.vector-viewport {
  position: relative;
  width: 100%;
  min-height: 122px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 0;
}

.specimen-svg {
  display: block;
  width: 100%;
  max-height: 176px;
  height: auto;
  color: var(--_ink);
  overflow: visible;
}

.guide-line {
  stroke: var(--_guide);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.guide-baseline {
  stroke: var(--_accent);
  stroke-opacity: 0.36;
  stroke-width: 1;
}

.guide-tag {
  fill: var(--_muted);
  font-size: 7.5px;
  font-family: "Geist Mono", ui-monospace, monospace;
  letter-spacing: 0.04em;
}

/* 试打字输入条 + 快捷样词 */
.type-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-top: 10px;
  margin-top: 6px;
  border-top: 1px dashed var(--_line);
}

.sample-input {
  flex: 1 1 150px;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border-radius: calc(var(--_radius) * 0.45);
  border: 1px solid var(--_line);
  background: var(--_bg);
  color: var(--_ink);
  font-size: 13px;
  transition: border-color 140ms ease-out;
}

.sample-input::placeholder {
  color: var(--_muted);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.chip {
  min-height: 28px;
  padding: 0 8px;
  border-radius: calc(var(--_radius) * 0.4);
  border: 1px solid var(--_line);
  background: var(--_bg);
  color: var(--_muted);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out, transform 110ms ease-out;
}

.chip:active {
  transform: scale(0.96);
}

.chip[aria-pressed="true"] {
  color: var(--_accent);
  border-color: var(--_accent);
  background: var(--_accent-soft);
}

/* 真实多行试字段落（实时响应字重、字距、行高与 font-variation-settings） */
.prose-wrap {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--_line);
}

.prose-editor {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 58px;
  padding: 6px 8px;
  margin: 0;
  border: 1px solid transparent;
  border-radius: calc(var(--_radius) * 0.45);
  background: transparent;
  color: var(--_ink);
  font-size: 16px;
  resize: none;
  overflow: hidden;
  transition: border-color 140ms ease-out, background-color 140ms ease-out;
}

.prose-editor:focus {
  border-color: var(--_line);
  background: var(--_bg);
}

/* 四轴滑块网格 */
.axes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.axis-card {
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  padding: 10px 12px 11px;
  min-width: 0;
}

.axis-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.axis-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  min-width: 0;
}

.axis-tag {
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--_bg);
  border: 1px solid var(--_line);
  color: var(--_muted);
}

.axis-val {
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  white-space: nowrap;
}

.axis-sub {
  font-size: 11px;
  font-weight: 400;
  color: var(--_muted);
  margin-left: 4px;
}

/* 原生 range 定制：高触感轨道与滑柄 */
.slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 22px;
  margin: 0;
  background: transparent;
  cursor: pointer;
}

.slider::-webkit-slider-runnable-track {
  height: 5px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--_accent) 0%,
    var(--_accent) var(--_pct, 50%),
    var(--_line) var(--_pct, 50%),
    var(--_line) 100%
  );
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  margin-top: -5.5px;
  border-radius: 50%;
  background: var(--_bg);
  border: 2px solid var(--_accent);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: transform 120ms ease-out;
}

.slider:active::-webkit-slider-thumb {
  transform: scale(1.12);
}

.slider::-moz-range-track {
  height: 5px;
  border-radius: 999px;
  background: var(--_line);
}

.slider::-moz-range-progress {
  height: 5px;
  border-radius: 999px;
  background: var(--_accent);
}

.slider::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--_bg);
  border: 2px solid var(--_accent);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
}

/* 底部 CSS 声明输出与复制条 */
.css-dock {
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  padding: 10px 12px;
  min-width: 0;
}

.css-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.css-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.css-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--_accent);
}

.copy-btn {
  min-height: 28px;
  padding: 0 11px;
  border-radius: calc(var(--_radius) * 0.45);
  background: var(--_accent);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: opacity 140ms ease-out, transform 110ms ease-out;
}

.copy-btn:active {
  transform: scale(0.96);
}

.copy-btn[data-copied="true"] {
  background: #15803d;
}

.css-code {
  margin: 0;
  padding: 8px 10px;
  border-radius: calc(var(--_radius) * 0.42);
  background: var(--_bg);
  border: 1px solid var(--_line);
  font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--_ink);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-width: 100%;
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
  .preset-btn:hover {
    color: var(--_ink);
  }
  .ghost-btn:hover {
    color: var(--_ink);
    border-color: var(--_accent);
  }
  .chip:hover {
    color: var(--_ink);
    border-color: var(--_accent);
  }
  .copy-btn:hover {
    opacity: 0.92;
  }
  .slider:hover::-webkit-slider-thumb {
    transform: scale(1.08);
  }
}

@container (max-width: 520px) {
  .shell {
    padding: 12px;
  }
  .axes-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .stage-box {
    padding: 12px 12px 10px;
  }
  .vector-viewport {
    min-height: 98px;
  }
  .preset-btn {
    padding: 0 9px;
    font-size: 12px;
  }
  .prose-editor {
    font-size: 15px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .preset-btn,
  .ghost-btn,
  .chip,
  .copy-btn,
  .sample-input,
  .prose-editor,
  .slider::-webkit-slider-thumb {
    transition: none;
  }
}

:host([reduced-motion]) .preset-btn,
:host([reduced-motion]) .ghost-btn,
:host([reduced-motion]) .chip,
:host([reduced-motion]) .copy-btn,
:host([reduced-motion]) .sample-input,
:host([reduced-motion]) .prose-editor,
:host([reduced-motion]) .slider::-webkit-slider-thumb {
  transition: none;
}
`;

export class DpVariableFontLab extends HTMLElement {
  static get observedAttributes() {
    return ["preset", "weight", "roundness", "tracking", "leading", "sample", "guides", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._copyTimer = 0;
    this._replayTimer = 0;
    this._replaySeq = 0;
    this._mql = null;

    const init = PRESETS.rounded;
    this._state = {
      preset: init.id,
      weight: init.weight,
      roundness: init.roundness,
      tracking: init.tracking,
      leading: init.leading,
      sample: init.sample,
      prose: init.prose,
      guides: true,
    };
    this._proseDirty = false;
    this._els = {};
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._teardownListeners();
    this._bindListeners();
    this._syncFromAttributes();
    this._renderAll();
  }

  disconnectedCallback() {
    this._stopAnim();
    this._clearTimers();
    this._teardownListeners();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "preset") {
      if (newVal && Object.hasOwn(PRESETS, newVal)) {
        this.setPreset(newVal, true);
      }
      return;
    }
    if (name === "weight" && newVal !== null) {
      const v = Number(newVal);
      if (Number.isFinite(v)) {
        this._stopAnim();
        this._state.weight = clamp(Math.round(v), AXIS_LIMITS.weight.min, AXIS_LIMITS.weight.max);
        this._renderAll();
      }
      return;
    }
    if (name === "roundness" && newVal !== null) {
      const v = Number(newVal);
      if (Number.isFinite(v)) {
        this._stopAnim();
        this._state.roundness = clamp(Math.round(v), AXIS_LIMITS.roundness.min, AXIS_LIMITS.roundness.max);
        this._renderAll();
      }
      return;
    }
    if (name === "tracking" && newVal !== null) {
      const v = Number(newVal);
      if (Number.isFinite(v)) {
        this._stopAnim();
        this._state.tracking = clamp(v, AXIS_LIMITS.tracking.min, AXIS_LIMITS.tracking.max);
        this._renderAll();
      }
      return;
    }
    if (name === "leading" && newVal !== null) {
      const v = Number(newVal);
      if (Number.isFinite(v)) {
        this._stopAnim();
        this._state.leading = clamp(v, AXIS_LIMITS.leading.min, AXIS_LIMITS.leading.max);
        this._renderAll();
      }
      return;
    }
    if (name === "sample" && newVal !== null) {
      this._state.sample = String(newVal).slice(0, 32) || "Allo";
      this._renderAll();
      return;
    }
    if (name === "guides") {
      this._state.guides = newVal !== "off" && newVal !== "false";
      this._renderAll();
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return Boolean(this._mql && this._mql.matches);
  }

  _stopAnim() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  _clearTimers() {
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    if (this._replayTimer) {
      clearTimeout(this._replayTimer);
      this._replayTimer = 0;
    }
    this._replaySeq++;
  }

  _teardownListeners() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    this._mql = null;
  }

  _syncFromAttributes() {
    const presetAttr = this.getAttribute("preset");
    if (presetAttr && Object.hasOwn(PRESETS, presetAttr)) {
      const p = PRESETS[presetAttr];
      this._state.preset = p.id;
      this._state.weight = p.weight;
      this._state.roundness = p.roundness;
      this._state.tracking = p.tracking;
      this._state.leading = p.leading;
      if (!this._proseDirty) this._state.prose = p.prose;
    }
    const w = this.getAttribute("weight");
    if (w !== null && Number.isFinite(Number(w))) {
      this._state.weight = clamp(Math.round(Number(w)), AXIS_LIMITS.weight.min, AXIS_LIMITS.weight.max);
    }
    const r = this.getAttribute("roundness");
    if (r !== null && Number.isFinite(Number(r))) {
      this._state.roundness = clamp(Math.round(Number(r)), AXIS_LIMITS.roundness.min, AXIS_LIMITS.roundness.max);
    }
    const tr = this.getAttribute("tracking");
    if (tr !== null && Number.isFinite(Number(tr))) {
      this._state.tracking = clamp(Number(tr), AXIS_LIMITS.tracking.min, AXIS_LIMITS.tracking.max);
    }
    const ld = this.getAttribute("leading");
    if (ld !== null && Number.isFinite(Number(ld))) {
      this._state.leading = clamp(Number(ld), AXIS_LIMITS.leading.min, AXIS_LIMITS.leading.max);
    }
    const sampleAttr = this.getAttribute("sample");
    if (sampleAttr) {
      this._state.sample = sampleAttr.slice(0, 32);
    }
    const guidesAttr = this.getAttribute("guides");
    if (guidesAttr !== null) {
      this._state.guides = guidesAttr !== "off" && guidesAttr !== "false";
    }
  }

  _buildDom() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;

    const shell = document.createElement("section");
    shell.className = "shell";
    shell.setAttribute("aria-label", "可变字体交互实验室");

    // 顶部工具栏
    const topbar = document.createElement("div");
    topbar.className = "topbar";

    const presetGroup = document.createElement("div");
    presetGroup.className = "preset-group";
    presetGroup.setAttribute("role", "group");
    presetGroup.setAttribute("aria-label", "字体风格预设");

    const presetBtns = {};
    for (const key of ["editorial", "rounded", "mono"]) {
      const p = PRESETS[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-btn";
      btn.dataset.preset = key;
      btn.textContent = p.label;
      btn.setAttribute("aria-pressed", "false");
      presetBtns[key] = btn;
      presetGroup.appendChild(btn);
    }

    const topActions = document.createElement("div");
    topActions.className = "top-actions";

    const guidesBtn = document.createElement("button");
    guidesBtn.type = "button";
    guidesBtn.className = "ghost-btn";
    guidesBtn.textContent = "标尺";
    guidesBtn.setAttribute("aria-pressed", "true");

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "ghost-btn";
    resetBtn.textContent = "重置";

    topActions.append(guidesBtn, resetBtn);
    topbar.append(presetGroup, topActions);

    // 字样舞台
    const stageBox = document.createElement("div");
    stageBox.className = "stage-box";

    const stageMeta = document.createElement("div");
    stageMeta.className = "stage-meta";

    const axisPills = document.createElement("div");
    axisPills.className = "axis-pills";

    const badgeWght = document.createElement("span");
    badgeWght.className = "axis-badge";
    const badgeWghtVal = document.createElement("strong");
    badgeWght.append("wght ", badgeWghtVal);

    const badgeRond = document.createElement("span");
    badgeRond.className = "axis-badge";
    const badgeRondVal = document.createElement("strong");
    badgeRond.append("ROND ", badgeRondVal);

    axisPills.append(badgeWght, badgeRond);

    const loupe = document.createElement("div");
    loupe.className = "anatomy-loupe";
    const loupeText = document.createElement("span");
    loupeText.textContent = "端帽剖面";
    const loupeSvg = svgEl("svg", {
      class: "loupe-svg",
      viewBox: "0 0 42 20",
      "aria-hidden": "true",
    });
    const loupeBar = svgEl("rect", { x: "3", y: "5", width: "36", height: "10", rx: "5", ry: "5", fill: "currentColor" });
    loupeSvg.appendChild(loupeBar);
    loupe.append(loupeText, loupeSvg);

    stageMeta.append(axisPills, loupe);

    const vectorViewport = document.createElement("div");
    vectorViewport.className = "vector-viewport";
    vectorViewport.setAttribute("data-dp-clip-ok", "1");

    const specimenSvg = svgEl("svg", {
      class: "specimen-svg",
      viewBox: "0 0 320 120",
      role: "img",
      "aria-label": "可变字重与圆度实时矢量字样",
    });
    vectorViewport.appendChild(specimenSvg);

    // 试打字栏
    const typeBar = document.createElement("div");
    typeBar.className = "type-bar";

    const sampleInput = document.createElement("input");
    sampleInput.type = "text";
    sampleInput.className = "sample-input";
    sampleInput.maxLength = 32;
    sampleInput.placeholder = "输入任意词句实时预览（支持 \\n 换行）";
    sampleInput.setAttribute("aria-label", "实时试打展示字样");

    const chipsWrap = document.createElement("div");
    chipsWrap.className = "chips";
    chipsWrap.setAttribute("role", "group");
    chipsWrap.setAttribute("aria-label", "快捷展示样本");

    const chipBtns = [];
    for (const item of SAMPLE_CHIPS) {
      const cbtn = document.createElement("button");
      cbtn.type = "button";
      cbtn.className = "chip";
      cbtn.dataset.sample = item.text;
      cbtn.textContent = item.label;
      cbtn.setAttribute("aria-pressed", "false");
      chipBtns.push(cbtn);
      chipsWrap.appendChild(cbtn);
    }
    typeBar.append(sampleInput, chipsWrap);

    // 真实可编辑多行段落
    const proseWrap = document.createElement("div");
    proseWrap.className = "prose-wrap";

    const proseEditor = document.createElement("textarea");
    proseEditor.className = "prose-editor";
    proseEditor.rows = 2;
    proseEditor.spellcheck = false;
    proseEditor.setAttribute("aria-label", "多行排版实时试打区");
    proseWrap.appendChild(proseEditor);

    stageBox.append(stageMeta, vectorViewport, typeBar, proseWrap);

    // 四根滑块
    const axesGrid = document.createElement("div");
    axesGrid.className = "axes-grid";

    const axisDefs = [
      { key: "weight", title: "字重", tag: "wght", min: 100, max: 900, step: 1 },
      { key: "roundness", title: "圆度", tag: "ROND", min: 0, max: 100, step: 1 },
      { key: "tracking", title: "字距", tag: "ls", min: -0.06, max: 0.2, step: 0.005 },
      { key: "leading", title: "行高", tag: "lh", min: 0.95, max: 1.85, step: 0.01 },
    ];

    const sliders = {};
    const valNodes = {};
    const subNodes = {};

    for (const def of axisDefs) {
      const card = document.createElement("div");
      card.className = "axis-card";

      const head = document.createElement("div");
      head.className = "axis-head";

      const title = document.createElement("label");
      title.className = "axis-title";
      const inputId = `axis-${def.key}`;
      title.setAttribute("for", inputId);

      const tag = document.createElement("span");
      tag.className = "axis-tag";
      tag.textContent = def.tag;

      title.append(def.title, tag);

      const valWrap = document.createElement("span");
      valWrap.className = "axis-val";
      const valText = document.createElement("span");
      const subText = document.createElement("span");
      subText.className = "axis-sub";
      valWrap.append(valText, subText);

      head.append(title, valWrap);

      const slider = document.createElement("input");
      slider.id = inputId;
      slider.type = "range";
      slider.className = "slider";
      slider.min = String(def.min);
      slider.max = String(def.max);
      slider.step = String(def.step);
      slider.dataset.axis = def.key;
      slider.title = "双击恢复当前预设默认值";

      card.append(head, slider);
      axesGrid.appendChild(card);

      sliders[def.key] = slider;
      valNodes[def.key] = valText;
      subNodes[def.key] = subText;
    }

    // 底部 CSS 声明与复制条
    const cssDock = document.createElement("div");
    cssDock.className = "css-dock";

    const cssHead = document.createElement("div");
    cssHead.className = "css-head";

    const cssLabel = document.createElement("span");
    cssLabel.className = "css-label";
    const cssDot = document.createElement("span");
    cssDot.className = "css-dot";
    cssLabel.append(cssDot, "CSS 字体声明");

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-btn";
    copyBtn.textContent = "复制 CSS";

    cssHead.append(cssLabel, copyBtn);

    const cssCode = document.createElement("pre");
    cssCode.className = "css-code";

    cssDock.append(cssHead, cssCode);

    const liveRegion = document.createElement("div");
    liveRegion.className = "sr-only";
    liveRegion.setAttribute("aria-live", "polite");

    shell.append(topbar, stageBox, axesGrid, cssDock, liveRegion);
    root.append(style, shell);

    this._els = {
      presetBtns,
      guidesBtn,
      resetBtn,
      badgeWghtVal,
      badgeRondVal,
      loupeBar,
      specimenSvg,
      sampleInput,
      chipBtns,
      proseEditor,
      sliders,
      valNodes,
      subNodes,
      copyBtn,
      cssCode,
      liveRegion,
    };
  }

  _bindListeners() {
    this._ac = new AbortController();
    const { signal } = this._ac;
    const els = this._els;

    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      this._mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    }

    for (const [key, btn] of Object.entries(els.presetBtns)) {
      btn.addEventListener(
        "click",
        () => {
          this.setPreset(key, true);
        },
        { signal }
      );
    }

    els.guidesBtn.addEventListener(
      "click",
      () => {
        this._state.guides = !this._state.guides;
        this._renderAll();
        this._emitChange();
      },
      { signal }
    );

    els.resetBtn.addEventListener(
      "click",
      () => {
        this.reset();
      },
      { signal }
    );

    els.sampleInput.addEventListener(
      "input",
      () => {
        const raw = els.sampleInput.value.replace(/\\n/g, "\n");
        this._state.sample = raw || "Allo";
        this._renderVectorSpecimen();
        this._renderChips();
        this._emitChange();
      },
      { signal }
    );

    for (const cbtn of els.chipBtns) {
      cbtn.addEventListener(
        "click",
        () => {
          const val = cbtn.dataset.sample || "Allo";
          this._state.sample = val;
          els.sampleInput.value = val.replace(/\n/g, "\\n");
          this._renderVectorSpecimen();
          this._renderChips();
          this._emitChange();
        },
        { signal }
      );
    }

    els.proseEditor.addEventListener(
      "input",
      () => {
        this._proseDirty = true;
        this._state.prose = els.proseEditor.value;
        this._autoSizeProse();
      },
      { signal }
    );

    for (const [key, slider] of Object.entries(els.sliders)) {
      slider.addEventListener(
        "input",
        () => {
          this._stopAnim();
          const num = Number(slider.value);
          if (!Number.isFinite(num)) return;
          const lim = AXIS_LIMITS[key];
          this._state[key] = clamp(num, lim.min, lim.max);
          this._renderAll();
          this._emitChange();
        },
        { signal }
      );

      slider.addEventListener(
        "dblclick",
        () => {
          const preset = Object.hasOwn(PRESETS, this._state.preset) ? PRESETS[this._state.preset] : PRESETS.rounded;
          this._animateTo({ [key]: preset[key] }, 220);
        },
        { signal }
      );
    }

    els.copyBtn.addEventListener(
      "click",
      () => {
        this.copyCss();
      },
      { signal }
    );
  }

  _animateTo(target, duration = 320) {
    this._stopAnim();
    const start = {
      weight: this._state.weight,
      roundness: this._state.roundness,
      tracking: this._state.tracking,
      leading: this._state.leading,
    };
    const end = {
      weight: target.weight ?? start.weight,
      roundness: target.roundness ?? start.roundness,
      tracking: target.tracking ?? start.tracking,
      leading: target.leading ?? start.leading,
    };

    if (this._isReducedMotion() || duration <= 0) {
      this._state.weight = end.weight;
      this._state.roundness = end.roundness;
      this._state.tracking = end.tracking;
      this._state.leading = end.leading;
      this._renderAll();
      this._emitChange();
      return;
    }

    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / duration, 0, 1);
      const e = easeOutCubic(p);
      this._state.weight = Math.round(lerp(start.weight, end.weight, e));
      this._state.roundness = Math.round(lerp(start.roundness, end.roundness, e));
      this._state.tracking = lerp(start.tracking, end.tracking, e);
      this._state.leading = lerp(start.leading, end.leading, e);
      this._renderAll();
      if (p < 1) {
        this._rafId = requestAnimationFrame(step);
      } else {
        this._rafId = 0;
        this._emitChange();
      }
    };
    this._rafId = requestAnimationFrame(step);
  }

  setPreset(name, animate = true) {
    if (!Object.hasOwn(PRESETS, name)) return;
    const p = PRESETS[name];
    this._state.preset = p.id;
    if (!this._proseDirty) {
      this._state.prose = p.prose;
    }
    this._animateTo(
      {
        weight: p.weight,
        roundness: p.roundness,
        tracking: p.tracking,
        leading: p.leading,
      },
      animate ? 340 : 0
    );
    this._announce(`已切换预设：${p.label}`);
  }

  setAxes(partial = {}) {
    this._stopAnim();
    if (typeof partial.weight === "number" && Number.isFinite(partial.weight)) {
      this._state.weight = clamp(Math.round(partial.weight), AXIS_LIMITS.weight.min, AXIS_LIMITS.weight.max);
    }
    if (typeof partial.roundness === "number" && Number.isFinite(partial.roundness)) {
      this._state.roundness = clamp(Math.round(partial.roundness), AXIS_LIMITS.roundness.min, AXIS_LIMITS.roundness.max);
    }
    if (typeof partial.tracking === "number" && Number.isFinite(partial.tracking)) {
      this._state.tracking = clamp(partial.tracking, AXIS_LIMITS.tracking.min, AXIS_LIMITS.tracking.max);
    }
    if (typeof partial.leading === "number" && Number.isFinite(partial.leading)) {
      this._state.leading = clamp(partial.leading, AXIS_LIMITS.leading.min, AXIS_LIMITS.leading.max);
    }
    this._renderAll();
    this._emitChange();
  }

  reset() {
    const p = Object.hasOwn(PRESETS, this._state.preset) ? PRESETS[this._state.preset] : PRESETS.rounded;
    this._proseDirty = false;
    this._state.prose = p.prose;
    this._state.sample = p.sample;
    this._animateTo(
      {
        weight: p.weight,
        roundness: p.roundness,
        tracking: p.tracking,
        leading: p.leading,
      },
      260
    );
    this._announce("已恢复当前预设默认值");
  }

  getCssDeclaration() {
    const p = Object.hasOwn(PRESETS, this._state.preset) ? PRESETS[this._state.preset] : PRESETS.rounded;
    const w = Math.round(this._state.weight);
    const r = Math.round(this._state.roundness);
    const tr = formatTracking(this._state.tracking).replace(/^\+/, "");
    const ld = formatLeading(this._state.leading);
    return [
      `font-family: ${p.familyCss};`,
      `font-weight: ${w};`,
      `font-variation-settings: "wght" ${w}, "ROND" ${r};`,
      `letter-spacing: ${tr};`,
      `line-height: ${ld};`,
    ].join("\n");
  }

  async copyCss() {
    const css = this.getCssDeclaration();
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(css);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = css;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {
        ok = false;
      }
    }
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    const btn = this._els.copyBtn;
    if (btn) {
      btn.dataset.copied = "true";
      btn.textContent = ok ? "已复制 CSS" : "已选中 CSS";
      this._copyTimer = setTimeout(() => {
        this._copyTimer = 0;
        btn.dataset.copied = "false";
        btn.textContent = "复制 CSS";
      }, 1700);
    }
    this._announce("已复制当前 CSS 字体声明");
    this.dispatchEvent(new CustomEvent("dp-copy", { bubbles: true, composed: true, detail: { css } }));
    return css;
  }

  replay() {
    this._clearTimers();
    const seq = ++this._replaySeq;
    const steps = [
      () => this.setPreset("editorial", true),
      () => this.setPreset("mono", true),
      () => this.setPreset("rounded", true),
    ];
    let idx = 0;
    const runNext = () => {
      if (seq !== this._replaySeq || !this.isConnected) return;
      steps[idx]();
      idx++;
      if (idx < steps.length) {
        this._replayTimer = setTimeout(runNext, 900);
      } else {
        this._replayTimer = 0;
      }
    };
    runNext();
  }

  _announce(msg) {
    if (this._els.liveRegion) {
      this._els.liveRegion.textContent = msg;
    }
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: {
          preset: this._state.preset,
          weight: Math.round(this._state.weight),
          roundness: Math.round(this._state.roundness),
          tracking: Math.round(this._state.tracking * 1000) / 1000,
          leading: Math.round(this._state.leading * 100) / 100,
          sample: this._state.sample,
          css: this.getCssDeclaration(),
        },
      })
    );
  }

  _autoSizeProse() {
    const ta = this._els.proseEditor;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.max(54, ta.scrollHeight)}px`;
  }

  _renderChips() {
    const cur = this._state.sample;
    for (const cbtn of this._els.chipBtns) {
      cbtn.setAttribute("aria-pressed", cbtn.dataset.sample === cur ? "true" : "false");
    }
  }

  _renderAll() {
    const els = this._els;
    const st = this._state;
    const preset = Object.hasOwn(PRESETS, st.preset) ? PRESETS[st.preset] : PRESETS.rounded;

    // 预设按钮态
    for (const [key, btn] of Object.entries(els.presetBtns)) {
      btn.setAttribute("aria-pressed", key === st.preset ? "true" : "false");
    }
    els.guidesBtn.setAttribute("aria-pressed", st.guides ? "true" : "false");

    // 顶部徽标与端帽剖面标尺
    const wInt = Math.round(st.weight);
    const rInt = Math.round(st.roundness);
    els.badgeWghtVal.textContent = String(wInt);
    els.badgeRondVal.textContent = `${rInt}%`;

    const wT = (st.weight - 100) / 800;
    const rT = st.roundness / 100;
    const loupeH = lerp(3.4, 15.5, wT);
    const loupeY = (20 - loupeH) * 0.5;
    const loupeRx = loupeH * 0.5 * rT;
    els.loupeBar.setAttribute("y", loupeY.toFixed(2));
    els.loupeBar.setAttribute("height", loupeH.toFixed(2));
    els.loupeBar.setAttribute("rx", loupeRx.toFixed(2));
    els.loupeBar.setAttribute("ry", loupeRx.toFixed(2));

    // 同步输入框与样词
    const inputDisplay = st.sample.replace(/\n/g, "\\n");
    if (document.activeElement !== els.sampleInput && els.sampleInput.value !== inputDisplay) {
      els.sampleInput.value = inputDisplay;
    }
    this._renderChips();

    // 更新滑块与数值
    const updateSlider = (key, valueText, subText = "") => {
      const lim = AXIS_LIMITS[key];
      const val = st[key];
      const pct = ((val - lim.min) / (lim.max - lim.min)) * 100;
      const sl = els.sliders[key];
      sl.value = String(val);
      sl.style.setProperty("--_pct", `${clamp(pct, 0, 100).toFixed(1)}%`);
      els.valNodes[key].textContent = valueText;
      els.subNodes[key].textContent = subText;
    };

    updateSlider("weight", String(wInt), weightLabel(wInt));
    updateSlider("roundness", `${rInt}%`, rInt >= 70 ? "圆润" : rInt <= 25 ? "利落" : "柔折");
    updateSlider("tracking", formatTracking(st.tracking), "");
    updateSlider("leading", formatLeading(st.leading), "");

    // 实时段落样式
    const ta = els.proseEditor;
    if (document.activeElement !== ta && ta.value !== st.prose) {
      ta.value = st.prose;
    }
    ta.style.fontFamily = preset.familyCss;
    ta.style.fontWeight = String(wInt);
    ta.style.fontVariationSettings = `"wght" ${wInt}, "ROND" ${rInt}`;
    ta.style.letterSpacing = `${(Math.round(st.tracking * 1000) / 1000).toFixed(3)}em`;
    ta.style.lineHeight = formatLeading(st.leading);
    this._autoSizeProse();

    // CSS 代码区
    els.cssCode.textContent = this.getCssDeclaration();

    // 参数化矢量字形舞台
    this._renderVectorSpecimen();
  }

  _renderVectorSpecimen() {
    const svg = this._els.specimenSvg;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const st = this._state;
    const preset = Object.hasOwn(PRESETS, st.preset) ? PRESETS[st.preset] : PRESETS.rounded;
    const wT = (st.weight - 100) / 800;
    const rT = st.roundness / 100;

    const sw = lerp(3.4, 16.4, wT);
    const hSw = sw * preset.strokeContrast;
    const metrics = {
      sw,
      hSw,
      rT,
      serif: preset.serifScale,
      monoAdvance: preset.monoAdvance,
      bowlBias: preset.bowlBias,
    };

    const rawLines = (st.sample || "Allo").split("\n").slice(0, 3);
    const trackUnits = st.tracking * 74;
    const lineStep = 94 * st.leading;
    const padX = 28;
    const padTop = 8;
    const padBot = 16;

    const measuredLines = rawLines.map((line) => {
      const chars = Array.from(line || " ");
      let x = 0;
      const items = [];
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const hasGlyph = Object.hasOwn(GLYPH_SPEC, ch);
        const baseW = hasGlyph ? GLYPH_SPEC[ch].w : 70;
        const adv = preset.monoAdvance ? preset.monoAdvance : baseW;
        const offsetX = preset.monoAdvance ? (adv - baseW) * 0.5 : 0;
        items.push({ ch, hasGlyph, x, offsetX, baseW, adv });
        x += adv;
        if (i < chars.length - 1) x += trackUnits;
      }
      return { items, width: Math.max(40, x) };
    });

    const maxLineW = Math.max(240, ...measuredLines.map((l) => l.width));
    const viewW = Math.max(300, maxLineW + padX * 2);
    const viewH = padTop + (measuredLines.length - 1) * lineStep + 108 + padBot;
    svg.setAttribute("viewBox", `0 0 ${viewW.toFixed(1)} ${viewH.toFixed(1)}`);

    // 排版标尺线（Cap / x-height / Baseline）
    if (st.guides) {
      const guideGroup = svgEl("g", { "aria-hidden": "true" });
      for (let li = 0; li < measuredLines.length; li++) {
        const oy = padTop + li * lineStep;
        guideGroup.appendChild(svgEl("line", { class: "guide-line", x1: 6, y1: oy + 16, x2: viewW - 6, y2: oy + 16 }));
        guideGroup.appendChild(svgEl("line", { class: "guide-line", x1: 6, y1: oy + 40, x2: viewW - 6, y2: oy + 40 }));
        guideGroup.appendChild(svgEl("line", { class: "guide-baseline", x1: 6, y1: oy + 86, x2: viewW - 6, y2: oy + 86 }));
        if (li === 0) {
          const capT = svgEl("text", { class: "guide-tag", x: 8, y: oy + 13 });
          capT.textContent = "CAP";
          const xT = svgEl("text", { class: "guide-tag", x: 8, y: oy + 37 });
          xT.textContent = "X-H";
          const baseT = svgEl("text", { class: "guide-tag", x: 8, y: oy + 96 });
          baseT.textContent = "BASE";
          guideGroup.append(capT, xT, baseT);
        }
      }
      svg.appendChild(guideGroup);
    }

    // 绘制每一行字形
    for (let li = 0; li < measuredLines.length; li++) {
      const line = measuredLines[li];
      const startX = (viewW - line.width) * 0.5;
      const oy = padTop + li * lineStep;

      for (const item of line.items) {
        const gx = startX + item.x + item.offsetX;
        const g = svgEl("g", { transform: `translate(${gx.toFixed(2)} ${oy.toFixed(2)})` });
        if (item.hasGlyph) {
          GLYPH_SPEC[item.ch].draw(g, metrics);
        } else {
          // 汉字及其他字符的平滑混合降级
          const txt = svgEl("text", {
            x: (item.baseW * 0.5).toFixed(2),
            y: "81",
            "text-anchor": "middle",
            fill: "currentColor",
            "font-size": "66",
            "font-weight": String(Math.round(st.weight)),
            "font-family": preset.familyCss,
          });
          txt.textContent = item.ch;
          g.appendChild(txt);
        }
        svg.appendChild(g);
      }
    }
  }
}

if (!customElements.get("dp-variable-font-lab")) {
  customElements.define("dp-variable-font-lab", DpVariableFontLab);
}
