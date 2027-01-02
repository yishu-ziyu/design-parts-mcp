// <dp-magazine-spread-3d> — 3D 双页画册阅读器（零依赖原生 Web Component）
// 机制：每张纸是一串嵌套的竖条（hinge 在中缝），单页弯曲 = 逐条累加小角度；
//       页面图像按条裁切；明暗按每一条的朝向实时计算；中缝凹陷、纸叠厚度、落影全部随翻页进度联动。
// 属性：theme="dark" · reduced-motion · layout="auto|double|single" · spread="0..6" · grid · lang="zh|en"
// 方法：next() prev() goTo(n) setZoom(bool)；事件：dp-turn { spread, pages }
// 主题：消费 --dp-surface / --dp-surface-subtle / --dp-ink / --dp-muted / --dp-accent / --dp-line / --dp-radius / --dp-font

const PW = 360; // 单页宽（CSS px，k = 1 时）
const PH = 480; // 单页高
const LEAVES = 6; // 6 张纸 = 12 面：封面 / 环衬 / 目录 / 3 组跨页 / 版记 / 环衬 / 封底
const STRIPS = 10; // 每张纸的竖条数（决定弯曲的平滑度）
const T_LEAF = 3.2; // 每张纸的堆叠厚度（夸张表现，CSS px）
const CURL_MAX = 34; // 整页最大弯曲角（度）
const PEEK_DEG = 9; // 鼠标停在页角时掀起的角度
const SVG_NS = "http://www.w3.org/2000/svg";
const LIGHT = [-0.38, -0.32, 0.87];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const approach = (cur, target, dt, tau) => cur + (target - cur) * (1 - Math.exp(-dt / tau));

/* ---------------------------------------------------------------- 文案 */
const UI = {
  zh: {
    label: "画册阅读器",
    view: "画册页面，方向键翻页，Z 键放大，G 键显示网格",
    prev: "上一页",
    next: "下一页",
    zoom: "放大细看",
    zoomOff: "退出放大",
    grid: "网格",
    step: (n, name) => `跳到${name}（第 ${n} 项）`,
    pagesOf: (l, r) => (l && r ? `第 ${l}–${r} 页` : `第 ${l || r} 页`),
    cover: "封面",
    back: "封底",
    spreads: ["封面", "环衬与目录", "I · 弧", "II · 阵", "III · 叠", "版记与环衬", "封底"],
    hint: "按住页角拖动翻页",
  },
  en: {
    label: "Book reader",
    view: "Book pages. Arrow keys turn pages, Z zooms, G shows the grid",
    prev: "Previous page",
    next: "Next page",
    zoom: "Zoom in",
    zoomOff: "Exit zoom",
    grid: "Grid",
    step: (n, name) => `Go to ${name} (item ${n})`,
    pagesOf: (l, r) => (l && r ? `Pages ${l}–${r}` : `Page ${l || r}`),
    cover: "Cover",
    back: "Back cover",
    spreads: ["Cover", "Endpaper & contents", "I · Arc", "II · Array", "III · Overprint", "Colophon", "Back cover"],
    hint: "Hold a corner and drag to turn",
  },
};

const ART_TXT = {
  zh: {
    t1: "网格图集",
    t2: "GRID ATLAS",
    sub: "几何版画 · 第一辑",
    contents: "目录",
    contentsEn: "Contents",
    rows: [
      ["I", "弧", "Arc", "03"],
      ["II", "阵", "Array", "05"],
      ["III", "叠", "Overprint", "07"],
    ],
    note: "六栏 · 二十五条基线 · 纯矢量几何",
    s1h: "弧",
    s1e: "Arc",
    s1p: ["以中缝为圆心的同心圆，", "和四分之一圆的拼贴。", "每个格子只有四种朝向。"],
    s2h: "阵",
    s2e: "Array",
    s2p: ["点阵的半径随距离变化，", "竖条高度落在同一组栏线上。", "疏密就是层次。"],
    s3h: "叠",
    s3e: "Overprint",
    s3p: ["两色叠印出第三种颜色，", "射线与套叠方框在同一网格里", "互相制造节奏。"],
    colo: "版记",
    coloEn: "Colophon",
    coloRows: [
      ["版式", "六栏 × 二十五基线"],
      ["图形", "圆、方、线三类基本形"],
      ["配色", "跟随页面主题变量"],
      ["页数", "十二面，六张纸"],
    ],
    colo2: "本册图形全部由代码按规则生成。",
    backT: "网格图集",
    backS: "No.01 · 几何版画",
  },
  en: {
    t1: "Grid Atlas",
    t2: "GRID ATLAS",
    sub: "Geometric prints · Vol. 1",
    contents: "Contents",
    contentsEn: "Index",
    rows: [
      ["I", "Arc", "弧", "03"],
      ["II", "Array", "阵", "05"],
      ["III", "Overprint", "叠", "07"],
    ],
    note: "6 columns · 25 baselines · pure vector geometry",
    s1h: "Arc",
    s1e: "弧",
    s1p: ["Concentric rings centred on the gutter,", "a patchwork of quarter circles.", "Each cell turns four ways only."],
    s2h: "Array",
    s2e: "阵",
    s2p: ["Dot radius follows distance;", "bar heights land on shared column lines.", "Density is hierarchy."],
    s3h: "Overprint",
    s3e: "叠",
    s3p: ["Two inks overlap into a third,", "rays and nested squares share one grid", "and make rhythm together."],
    colo: "Colophon",
    coloEn: "版记",
    coloRows: [
      ["Layout", "6 columns × 25 baselines"],
      ["Forms", "circle, square, line"],
      ["Colour", "follows the theme tokens"],
      ["Pages", "12 faces, 6 leaves"],
    ],
    colo2: "Every shape is generated from rules in code.",
    backT: "Grid Atlas",
    backS: "No.01 · Geometric prints",
  },
};

/* ---------------------------------------------------------------- 矢量页面 */
const SANS = "'Helvetica Neue',Helvetica,Arial,'PingFang SC','Noto Sans SC',sans-serif";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function tx(x, y, s, o) {
  const { size = 12, fill, weight = 400, anchor = "start", font = SANS, ls = 0, op = 1 } = o;
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}" opacity="${op}">${esc(s)}</text>`;
}

const hash = (a, b, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function quarter(x, y, s, c, fill, op = 1) {
  const corner = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]][c];
  const a = DIRS[c];
  const b = DIRS[(c + 1) % 4];
  return `<path d="M${corner[0]} ${corner[1]} L${corner[0] + a[0] * s} ${corner[1] + a[1] * s} A${s} ${s} 0 0 1 ${corner[0] + b[0] * s} ${corner[1] + b[1] * s} Z" fill="${fill}" opacity="${op}"/>`;
}

function folio(p, P) {
  if (p < 2 || p > 9) return "";
  const n = String(p).padStart(2, "0");
  return p % 2 ? tx(48, 780, n, { size: 10, fill: P.muted, ls: 1.5 }) : tx(552, 780, n, { size: 10, fill: P.muted, anchor: "end", ls: 1.5 });
}

function gridOverlay(P) {
  const colW = 74;
  let g = `<g fill="none">`;
  for (let c = 0; c < 6; c++) g += `<rect x="${48 + c * (colW + 12)}" y="48" width="${colW}" height="704" fill="${P.accent}" fill-opacity=".09"/>`;
  for (let r = 0; r <= 22; r++) g += `<line x1="48" x2="552" y1="${48 + r * 32}" y2="${48 + r * 32}" stroke="${P.accent}" stroke-opacity=".32" stroke-width=".6"/>`;
  g += `<rect x="48" y="48" width="504" height="704" stroke="${P.accent}" stroke-width="1" stroke-dasharray="5 4" opacity=".85"/></g>`;
  return g;
}

function pageBody(p, P, T) {
  const bg = `<rect width="1200" height="800" fill="${P.paper}"/>`;
  switch (p) {
    case 0: {
      let s = `<rect width="600" height="800" fill="${P.accent}"/>`;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
        const x = 48 + i * 126;
        const y = 48 + j * 117;
        s += `<path d="M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}" stroke="${P.ink}" stroke-opacity=".28" stroke-width="1"/>`;
      }
      s += `<circle cx="384" cy="452" r="196" fill="${P.paper}"/>`;
      s += `<path d="M48 752 L48 512 A240 240 0 0 1 288 752 Z" fill="${P.ink}"/>`;
      s += `<circle cx="474" cy="650" r="58" fill="${P.accent2}"/>`;
      s += `<circle cx="200" cy="318" r="34" fill="none" stroke="${P.paper}" stroke-width="2.5"/>`;
      s += tx(48, 116, T.t2.split(" ")[0], { size: 84, weight: 800, fill: P.paper, ls: -3 });
      s += tx(48, 194, T.t2.split(" ")[1] || "", { size: 84, weight: 800, fill: P.paper, ls: -3 });
      s += tx(52, 236, T.sub, { size: 20, fill: P.paper, font: P.serif, op: 0.95 });
      s += tx(552, 780, "No.01 — 12 pp", { size: 10, fill: P.paper, anchor: "end", ls: 1.5, op: 0.9 });
      return s;
    }
    case 1:
    case 10: {
      const inv = p === 10;
      return `<defs><pattern id="ep" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="${P.accent}"/><circle cx="${inv ? 60 : 0}" cy="0" r="30" fill="${P.paper}" opacity=".9"/><circle cx="${inv ? 0 : 60}" cy="60" r="30" fill="${P.ink}" opacity=".82"/><circle cx="30" cy="30" r="7" fill="${P.accent2}"/></pattern></defs><rect width="600" height="800" fill="url(#ep)"/>`;
    }
    case 2: {
      let s = `<rect width="600" height="800" fill="${P.paper}"/>`;
      s += tx(48, 112, T.contents, { size: 56, fill: P.ink, font: P.serif, weight: 600 });
      s += tx(50, 142, T.contentsEn.toUpperCase(), { size: 11, fill: P.muted, ls: 3 });
      s += `<rect x="48" y="172" width="504" height="2.5" fill="${P.ink}"/>`;
      T.rows.forEach((r, i) => {
        const y = 232 + i * 104;
        s += tx(48, y + 20, r[0], { size: 34, weight: 700, fill: P.accent, ls: -1 });
        if (i === 0) s += quarter(132, y - 22, 46, 0, P.ink) + quarter(178, y - 22, 46, 3, P.accent);
        if (i === 1) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += `<circle cx="${144 + a * 18}" cy="${y - 8 + b * 18}" r="${3 + a * 1.5 + b * 1.2}" fill="${P.ink}"/>`;
        if (i === 2) s += `<circle cx="146" cy="${y}" r="20" fill="${P.accent}" opacity=".85"/><circle cx="166" cy="${y}" r="20" fill="${P.accent2}" opacity=".85"/>`;
        s += tx(230, y + 10, r[1], { size: 34, fill: P.ink, font: P.serif, weight: 600 });
        s += tx(232, y + 34, r[2].toUpperCase(), { size: 10.5, fill: P.muted, ls: 2.5 });
        s += tx(552, y + 10, r[3], { size: 20, fill: P.ink, anchor: "end", weight: 300 });
        s += `<rect x="48" y="${y + 52}" width="504" height="1" fill="${P.ink}" opacity=".28"/>`;
      });
      s += tx(48, 700, T.note, { size: 11, fill: P.muted, ls: 0.6 });
      s += `<circle cx="64" cy="736" r="6" fill="${P.ink}"/><circle cx="86" cy="736" r="6" fill="${P.accent}"/><circle cx="108" cy="736" r="6" fill="${P.accent2}"/>`;
      s += folio(p, P);
      return s;
    }
    case 3:
    case 4: {
      let s = bg;
      // 同心圆以中缝为圆心，跨两页
      for (let i = 1; i <= 8; i++) {
        const r = i * 29;
        s += `<circle cx="600" cy="322" r="${r}" fill="${i === 1 ? P.accent : "none"}" stroke="${i % 3 === 0 ? P.accent : P.ink}" stroke-width="${i % 3 === 0 ? 3 : 1.6}"/>`;
      }
      s += `<path d="M600 90 A232 232 0 0 0 600 554 Z" fill="${P.ink}" opacity=".08"/>`;
      // 四分之一圆拼贴
      const cell = 92;
      [48, 648].forEach((x0, side) => {
        for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
          const h = hash(c + side * 7, r, 3);
          const o = Math.floor(h * 4);
          const fill = h < 0.3 ? P.ink : h < 0.62 ? P.accent : h < 0.82 ? P.accent2 : P.muted;
          s += quarter(x0 + c * cell, 556 + r * cell, cell - 6, o, fill);
        }
      });
      s += tx(48, 140, "I", { size: 120, weight: 800, fill: P.ink, ls: -6, op: 0.95 });
      s += tx(52, 196, T.s1h, { size: 44, fill: P.ink, font: P.serif, weight: 600 });
      s += tx(52, 222, T.s1e.toUpperCase(), { size: 11, fill: P.muted, ls: 3 });
      T.s1p.forEach((line, i) => (s += tx(1152, 92 + i * 18, line, { size: 11, fill: P.muted, anchor: "end", ls: 0.3 })));
      return s;
    }
    case 5:
    case 6: {
      let s = bg;
      // 点阵：半径随到焦点的距离变化，跨两页
      for (let r = 0; r < 9; r++) for (let c = 0; c < 22; c++) {
        const x = 75 + c * 50;
        const y = 92 + r * 50;
        if (Math.abs(x - 600) < 14) continue;
        const d = Math.hypot(x - 690, y - 250);
        const rad = 2.2 + 20 * Math.exp(-(d * d) / (2 * 230 * 230));
        const hot = Math.abs(x - y * 1.35 - 120) < 44;
        s += `<circle cx="${x}" cy="${y}" r="${rad.toFixed(1)}" fill="${hot ? P.accent : P.ink}"/>`;
      }
      // 竖条落在栏线上（右页）
      const hs = [110, 190, 70, 230, 150, 200];
      hs.forEach((h, i) => {
        const x = 648 + i * 86;
        const fill = [P.ink, P.accent, P.accent2, P.muted, P.accent, P.ink][i];
        s += `<rect x="${x}" y="${752 - h}" width="74" height="${h}" fill="${fill}"/>`;
      });
      s += tx(48, 620, "II", { size: 120, weight: 800, fill: P.ink, ls: -6, op: 0.95 });
      s += tx(52, 676, T.s2h, { size: 44, fill: P.ink, font: P.serif, weight: 600 });
      s += tx(52, 702, T.s2e.toUpperCase(), { size: 11, fill: P.muted, ls: 3 });
      T.s2p.forEach((line, i) => (s += tx(52, 728 + i * 16, line, { size: 10.5, fill: P.muted, ls: 0.3 })));
      return s;
    }
    case 7:
    case 8: {
      let s = bg;
      const blend = P.dark ? "screen" : "multiply";
      s += `<circle cx="552" cy="318" r="196" fill="${P.accent}" fill-opacity=".88" style="mix-blend-mode:${blend}"/>`;
      s += `<circle cx="690" cy="330" r="206" fill="${P.accent2}" fill-opacity=".84" style="mix-blend-mode:${blend}"/>`;
      s += `<rect x="312" y="118" width="520" height="440" fill="none" stroke="${P.ink}" stroke-width="3"/>`;
      s += `<rect x="600" y="118" width="232" height="440" fill="${P.ink}" fill-opacity="${P.dark ? ".24" : ".88"}" style="mix-blend-mode:${blend}"/>`;
      // 两组射线
      for (let i = 0; i <= 24; i++) {
        const x = 48 + (i * 504) / 24;
        s += `<line x1="48" y1="752" x2="${x}" y2="598" stroke="${P.ink}" stroke-width="1"/>`;
        s += `<line x1="552" y1="752" x2="${x}" y2="598" stroke="${P.accent}" stroke-width="1"/>`;
      }
      // 套叠方框
      for (let i = 0; i < 11; i++) {
        const size = 236 - i * 20;
        s += `<rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" transform="translate(900 672) rotate(${i * 6})" fill="none" stroke="${i % 4 === 0 ? P.accent : P.ink}" stroke-width="${i % 4 === 0 ? 2.4 : 1.2}"/>`;
      }
      s += tx(48, 140, "III", { size: 96, weight: 800, fill: P.ink, ls: -5, op: 0.95 });
      s += tx(52, 188, T.s3h, { size: 40, fill: P.ink, font: P.serif, weight: 600 });
      s += tx(52, 212, T.s3e.toUpperCase(), { size: 11, fill: P.muted, ls: 3 });
      T.s3p.forEach((line, i) => (s += tx(48, 244 + i * 16, line, { size: 10.5, fill: P.muted, ls: 0.3 })));
      return s;
    }
    case 9: {
      let s = `<rect width="600" height="800" fill="${P.paper}"/>`;
      s += tx(48, 112, T.colo, { size: 50, fill: P.ink, font: P.serif, weight: 600 });
      s += tx(50, 142, T.coloEn.toUpperCase(), { size: 11, fill: P.muted, ls: 3 });
      s += `<rect x="48" y="172" width="504" height="2.5" fill="${P.ink}"/>`;
      T.coloRows.forEach((r, i) => {
        const y = 226 + i * 64;
        s += tx(48, y, r[0], { size: 11, fill: P.accent, weight: 700, ls: 2 });
        s += tx(200, y, r[1], { size: 16, fill: P.ink, font: P.serif });
        s += `<rect x="48" y="${y + 20}" width="504" height="1" fill="${P.ink}" opacity=".25"/>`;
      });
      s += tx(48, 540, T.colo2, { size: 12, fill: P.muted, ls: 0.3 });
      for (let i = 0; i < 6; i++) s += `<circle cx="${70 + i * 40}" cy="620" r="${8 + i * 2}" fill="${i % 2 ? P.accent : P.ink}" opacity="${0.35 + i * 0.13}"/>`;
      s += quarter(428, 660, 124, 1, P.accent);
      s += folio(p, P);
      return s;
    }
    default: {
      // 封底
      let s = `<rect width="600" height="800" fill="${P.accent}"/>`;
      s += quarter(48, 48, 200, 0, P.paper);
      s += `<circle cx="468" cy="148" r="46" fill="${P.ink}"/>`;
      s += `<circle cx="300" cy="420" r="120" fill="none" stroke="${P.paper}" stroke-width="2"/><circle cx="300" cy="420" r="60" fill="none" stroke="${P.paper}" stroke-width="2"/>`;
      s += tx(48, 690, T.backT, { size: 40, fill: P.paper, font: P.serif, weight: 600 });
      s += tx(50, 718, T.backS, { size: 12, fill: P.paper, ls: 1.2, op: 0.92 });
      for (let i = 0; i < 26; i++) s += `<rect x="${380 + i * 6.4}" y="${704}" width="${hash(i, 9) > 0.5 ? 3.4 : 1.6}" height="48" fill="${P.paper}" opacity=".9"/>`;
      return s;
    }
  }
}

function pageSvg(p, P, lang, grid) {
  const T = Object.hasOwn(ART_TXT, lang) ? ART_TXT[lang] : ART_TXT.zh;
  let body;
  let vx = 0;
  if (p >= 3 && p <= 8) {
    vx = p % 2 ? 0 : 600;
    body = pageBody(p, P, T);
    // 跨页共享一份图形：偶数页画在右半幅；页脚页码按各自页单独补
    body += folio(p, P).replace(/x="(\d+)"/, (m, x) => `x="${Number(x) + vx}"`);
  } else {
    body = pageBody(p, P, T);
  }
  if (grid && p > 1 && p < 10) body += `<g transform="translate(${vx} 0)">${gridOverlay(P)}</g>`;
  return `<svg xmlns="${SVG_NS}" viewBox="${vx} 0 600 800" width="600" height="800" preserveAspectRatio="none">${body}</svg>`;
}

const svgUrl = (svg) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

/* ---------------------------------------------------------------- 色彩 */
let _ctx = null;
function toRgb(color) {
  try {
    _ctx = _ctx || document.createElement("canvas").getContext("2d");
    _ctx.fillStyle = "#000";
    _ctx.fillStyle = color;
    const v = _ctx.fillStyle;
    if (v[0] === "#") return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
    const m = v.match(/[\d.]+/g);
    return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : null;
  } catch {
    return null;
  }
}
function shiftHue(color, dh) {
  const rgb = toRgb(color);
  if (!rgb) return color;
  let [r, g, b] = rgb.map((v) => v / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  let h = 0;
  const l = (mx + mn) / 2;
  const d = mx - mn;
  let s = 0;
  if (d) {
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return `hsl(${Math.round((h + dh + 360) % 360)} ${Math.round(clamp(s * 100 * 0.92 + 4, 20, 90))}% ${Math.round(clamp(l * 100 + 9, 32, 70))}%)`;
}

/* ---------------------------------------------------------------- 样式 */
const CSS = `
:host {
  display: block; width: 100%; max-width: 100%; box-sizing: border-box; position: relative;
  --_paper: var(--dp-surface, #fbf8f1);
  --_desk: var(--dp-surface-subtle, #e4dfd3);
  --_ink: var(--dp-ink, #1d1a16);
  --_muted: var(--dp-muted, #6f6a60);
  --_accent: var(--dp-accent, #d2461c);
  --_line: var(--dp-line, rgba(29, 26, 22, 0.14));
  --_font: var(--dp-font, ui-serif, Georgia, "Songti SC", "Noto Serif SC", serif);
  font-family: var(--dp-font, ui-serif, Georgia, "Songti SC", "Noto Serif SC", serif);
  color: var(--dp-ink, #1d1a16);
  -webkit-tap-highlight-color: transparent;
}
:host([theme="dark"]) {
  --_paper: var(--dp-surface, #2a2723);
  --_desk: var(--dp-surface-subtle, #131210);
  --_ink: var(--dp-ink, #f1ece2);
  --_muted: var(--dp-muted, #a39d90);
  --_accent: var(--dp-accent, #ff7a45);
  --_line: var(--dp-line, rgba(241, 236, 226, 0.16));
  color: var(--dp-ink, #f1ece2);
  color-scheme: dark;
}
*, *::before, *::after { box-sizing: border-box; }
.root { display: grid; gap: 12px; width: 100%; }
.desk {
  position: relative; width: 100%;
  background-color: var(--dp-surface-subtle, var(--_desk));
  background-image: radial-gradient(ellipse 70% 60% at 50% 42%, rgba(255, 255, 255, 0.16), transparent 70%);
  border: 1px solid var(--dp-line, var(--_line));
  border-radius: var(--dp-radius, 14px);
  overflow: hidden;
}
:host([theme="dark"]) .desk { background-image: radial-gradient(ellipse 70% 60% at 50% 42%, rgba(255, 255, 255, 0.05), transparent 70%); }
.view { position: relative; width: 100%; height: 520px; outline: none; touch-action: pan-y; cursor: default; user-select: none; -webkit-user-select: none; }
.view.zoomed { touch-action: none; }
.view.over { cursor: grab; }
.view.dragging { cursor: grabbing; }
.view:focus-visible { box-shadow: inset 0 0 0 2px var(--dp-accent, var(--_accent)); border-radius: var(--dp-radius, 14px); }
.scene { position: absolute; inset: 0; perspective: 2600px; perspective-origin: 50% 46%; pointer-events: none; }
.cam { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform-style: preserve-3d; }
.book { position: absolute; left: 0; top: calc(var(--ph) * -0.5px); width: 0; height: calc(var(--ph) * 1px); transform-style: preserve-3d; }
.floor { position: absolute; top: 0; height: calc(var(--ph) * 1px); left: 0; width: 0; transform: translateZ(-1px); border-radius: 3px;
  box-shadow: 0 26px 38px -10px rgba(10, 6, 2, 0.42), 0 6px 12px rgba(10, 6, 2, 0.3), 0 0 0 1px rgba(10, 6, 2, 0.1); }
.ed { position: absolute; top: calc(var(--ph) * 1px); width: calc(var(--pw) * 1px); height: 0; transform-origin: 0 0; transform: rotateX(-90deg);
  background-image: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--dp-surface, var(--_paper)) 82%, #000) 0 0.9px, color-mix(in srgb, var(--dp-surface, var(--_paper)) 96%, #fff) 0.9px 1.7px, color-mix(in srgb, var(--dp-surface, var(--_paper)) 70%, #000) 1.7px 3.2px); }
.ed.er { left: 0; }
.ed.el { left: calc(var(--pw) * -1px); }
.cast { position: absolute; top: 0; height: calc(var(--ph) * 1px); width: 0; opacity: 0; }
.cast.cr { left: 0; background: linear-gradient(90deg, rgba(8, 5, 2, 0.85), rgba(8, 5, 2, 0.36) 38%, rgba(8, 5, 2, 0)); }
.cast.cl { background: linear-gradient(270deg, rgba(8, 5, 2, 0.85), rgba(8, 5, 2, 0.36) 38%, rgba(8, 5, 2, 0)); }
.strip { position: absolute; top: 0; left: 0; height: calc(var(--ph) * 1px); width: calc(var(--w) * 1px + 0.8px); transform-origin: 0 50%; transform-style: preserve-3d; }
.strip > .strip { left: calc(var(--w) * 1px); }
.strip.last { width: calc(var(--w) * 1px); }
.fr, .bk {
  position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  background-color: var(--dp-surface, var(--_paper));
  background-repeat: no-repeat; background-size: calc(var(--pw) * 1px) calc(var(--ph) * 1px);
}
.fr { background-image: var(--gut-f), var(--art-f); background-position: calc(var(--bx) * -1px) 0, calc(var(--bx) * -1px) 0; }
.bk { transform: rotateY(180deg); background-image: var(--gut-b), var(--art-b); background-position: calc(var(--bxb) * -1px) 0, calc(var(--bxb) * -1px) 0; }
.fr::after, .bk::after { content: ""; position: absolute; inset: 0; background: #120d08; }
.fr::after { opacity: var(--shf, 0); }
.bk::after { opacity: var(--shb, 0); }
.strip.last > .fr { border-radius: 0 3px 3px 0; }
.strip.last > .bk { border-radius: 3px 0 0 3px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px 10px; }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; min-width: 36px; padding: 0 12px;
  font: 500 13px/1 var(--dp-font, system-ui, -apple-system, sans-serif); letter-spacing: 0.02em;
  color: var(--dp-ink, var(--_ink)); background: var(--dp-surface, var(--_paper));
  border: 1px solid var(--dp-line, var(--_line)); border-radius: var(--dp-radius, 14px); cursor: pointer;
  transition: background-color 120ms ease-out, border-color 120ms ease-out, opacity 120ms ease-out, transform 120ms cubic-bezier(0.23, 1, 0.32, 1);
}
.btn svg { width: 16px; height: 16px; flex: none; }
.btn:active:not(:disabled) { transform: scale(0.96); }
.btn:disabled { opacity: 0.38; cursor: default; }
.btn:focus-visible, .step:focus-visible { outline: 2px solid var(--dp-accent, var(--_accent)); outline-offset: 2px; }
.btn[aria-pressed="true"] { border-color: var(--dp-accent, var(--_accent)); color: var(--dp-accent, var(--_accent)); }
.steps { display: flex; align-items: center; gap: 2px; padding: 0 4px; }
.step { position: relative; width: 22px; height: 36px; padding: 0; border: 0; background: none; cursor: pointer; display: grid; place-items: center; }
.step .dot { display: block; width: 8px; height: 8px; border-radius: 999px; background: var(--dp-muted, var(--_muted)); opacity: 0.45;
  transition: width 200ms cubic-bezier(0.23, 1, 0.32, 1), opacity 120ms ease-out, background-color 120ms ease-out; }
.step[aria-current="true"] .dot { width: 20px; background: var(--dp-accent, var(--_accent)); opacity: 1; }
.cap { margin: 0; text-align: center; font: 400 12.5px/1.5 var(--dp-font, system-ui, sans-serif); color: var(--dp-muted, var(--_muted)); min-height: 1.5em; font-variant-numeric: tabular-nums; }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (hover: hover) and (pointer: fine) {
  .btn:hover:not(:disabled) { border-color: var(--dp-accent, var(--_accent)); }
  .step:hover .dot { opacity: 0.9; }
}
@media (max-width: 420px) {
  .bar { gap: 6px; }
  .steps { padding: 0; }
  .step { width: 18px; }
  .btn .t { display: none; }
  .btn { min-width: 34px; min-height: 34px; padding: 0 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .btn, .step .dot { transition-duration: 1ms; }
  .btn:active:not(:disabled) { transform: none; }
}
:host([reduced-motion]) .btn, :host([reduced-motion]) .step .dot { transition-duration: 1ms; }
:host([reduced-motion]) .btn:active:not(:disabled) { transform: none; }
`;

const ICON = {
  prev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg>',
  next: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3 5 5-5 5"/></svg>',
  zoom: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="7" cy="7" r="4.3"/><path d="m10.3 10.3 3.2 3.2M5.2 7h3.6M7 5.2v3.6"/></svg>',
  grid: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M6.2 2.5v11M9.8 2.5v11M2.5 6.2h11M2.5 9.8h11"/></svg>',
};

/* ---------------------------------------------------------------- 组件 */
class DpMagazineSpread3d extends HTMLElement {
  static get observedAttributes() {
    return ["theme", "reduced-motion", "layout", "spread", "grid", "lang"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._mo = null;
    this._raf = 0;
    this._palRaf = 0;
    this._last = 0;
    this._spread = 0;
    this._side = "r";
    this._A = new Array(LEAVES).fill(0);
    this._tw = new Array(LEAVES).fill(null);
    this._pk = new Array(LEAVES).fill(0);
    this._pkT = new Array(LEAVES).fill(0);
    this._cf = new Array(LEAVES).fill(0);
    this._painted = new Array(LEAVES).fill(null);
    this._drag = null;
    this._sc = 0;
    this._fx = 1;
    this._zs = 0;
    this._zoom = false;
    this._zoomSide = "r";
    this._pan = { x: 0, y: 0, tx: 0, ty: 0 };
    this._yaw = 0;
    this._yawT = 0;
    this._k = 1;
    this._zmax = 2;
    this._mode = "double";
    this._w = 0;
    this._palSig = "";
    this._camNow = { cx: PW / 2, cy: 0, sc: 1 };
    this._edge = { r: -1, l: -1 };
  }

  /* ---------- 对外 API ---------- */
  get spread() { return this._spread; }
  set spread(v) { this.goTo(Number(v)); }
  get lang() { return this.getAttribute("lang") === "en" ? "en" : "zh"; }
  next() { this._nav(1, true); }
  prev() { this._nav(-1, true); }
  goTo(n, opts) {
    if (!Number.isFinite(n)) return;
    const t = clamp(Math.round(n), 0, LEAVES);
    this._side = t === 0 ? "r" : t === LEAVES ? "l" : this._mode === "single" ? "l" : this._side;
    this._setSpread(t, opts);
  }
  setZoom(on, side) {
    this._zoom = !!on;
    if (side === "l" || side === "r") this._zoomSide = side;
    else this._zoomSide = this._defaultZoomSide();
    this._pan.tx = this._pan.ty = 0;
    this._syncUI();
    this._kick();
  }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (!this._built) this._build();
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    this._bind(this._ac.signal);
    if (this._ro) this._ro.disconnect();
    this._ro = new ResizeObserver(() => {
      const w = this.clientWidth;
      if (Math.abs(w - this._w) > 0.5) this._layout();
    });
    this._ro.observe(this);
    if (this._mo) this._mo.disconnect();
    this._mo = new MutationObserver(() => this._schedulePalette());
    this._mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class", "data-theme"] });
    this._mo.observe(this, { attributes: true, attributeFilter: ["style", "class"] });
    const sp = this.getAttribute("spread");
    if (sp !== null && Number.isFinite(Number(sp))) {
      const t = clamp(Math.round(Number(sp)), 0, LEAVES);
      this._setSpread(t, { instant: true, silent: true });
      this._side = t === 0 ? "r" : "l";
    } else {
      this._snapTargets();
    }
    this._palSig = "";
    this._syncPalette();
    this._layout();
    this._syncUI();
    this._sc = this._spread;
    this._fx = this._side === "r" ? 1 : -1;
    this._painted.fill(null);
    this._kick();
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    if (this._mo) this._mo.disconnect();
    this._mo = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._palRaf) cancelAnimationFrame(this._palRaf);
    this._palRaf = 0;
    const d = this._drag;
    this._drag = null;
    if (d && d.leaf >= 0) this._tw[d.leaf] = null;
    this._pkT.fill(0);
    this._pk.fill(0);
    this._last = 0;
    this.$.view?.classList.remove("dragging", "over");
    this._snapTargets();
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._built || oldV === newV) return;
    if (name === "theme" || name === "lang" || name === "grid") {
      if (name === "lang") this._applyUiText();
      this._palSig = "";
      this._syncPalette();
      this._syncUI();
    } else if (name === "layout") {
      this._layout();
    } else if (name === "spread") {
      if (newV !== null) this.goTo(Number(newV));
    } else if (name === "reduced-motion") {
      this._snapTargets();
      this._kick();
    }
  }

  /* ---------- 构建 ---------- */
  _build() {
    this._built = true;
    const root = this.shadowRoot;
    root.innerHTML = `<style>${CSS}</style>
<div class="root" part="root">
  <div class="desk" data-dp-clip-ok="1">
    <div class="view" data-dp-clip-ok="1" tabindex="0" role="group">
      <div class="scene"><div class="cam"><div class="book"></div></div></div>
    </div>
  </div>
  <div class="bar" role="toolbar">
    <button class="btn prev" type="button">${ICON.prev}</button>
    <div class="steps" role="group"></div>
    <button class="btn next" type="button">${ICON.next}</button>
    <button class="btn zoom" type="button" aria-pressed="false">${ICON.zoom}<span class="t"></span></button>
    <button class="btn grid" type="button" aria-pressed="false">${ICON.grid}<span class="t"></span></button>
  </div>
  <p class="cap"></p>
  <p class="sr" aria-live="polite"></p>
</div>`;
    const q = (s) => root.querySelector(s);
    this.$ = {
      root: q(".root"), view: q(".view"), cam: q(".cam"), book: q(".book"), steps: q(".steps"),
      prev: q(".prev"), next: q(".next"), zoom: q(".zoom"), grid: q(".grid"), cap: q(".cap"), sr: q(".sr"),
    };
    const book = this.$.book;
    const w = PW / STRIPS;
    book.style.setProperty("--pw", PW);
    book.style.setProperty("--ph", PH);
    book.style.setProperty("--w", w);
    book.style.setProperty("--gut-f", "linear-gradient(90deg, rgba(8,5,2,.55) 0, rgba(8,5,2,.26) .8%, rgba(8,5,2,.15) 3.5%, rgba(8,5,2,.05) 10%, rgba(8,5,2,0) 19%)");
    book.style.setProperty("--gut-b", "linear-gradient(270deg, rgba(8,5,2,.55) 0, rgba(8,5,2,.26) .8%, rgba(8,5,2,.15) 3.5%, rgba(8,5,2,.05) 10%, rgba(8,5,2,0) 19%)");
    const mk = (cls) => {
      const d = document.createElement("div");
      d.className = cls;
      return d;
    };
    this.$.floor = mk("floor");
    this.$.er = mk("ed er");
    this.$.el = mk("ed el");
    this.$.cr = mk("cast cr");
    this.$.cl = mk("cast cl");
    book.append(this.$.floor, this.$.er, this.$.el, this.$.cr, this.$.cl);
    this._leaves = [];
    for (let i = 0; i < LEAVES; i++) {
      const strips = [];
      let parent = null;
      let rootEl = null;
      for (let j = 0; j < STRIPS; j++) {
        const s = mk(j === STRIPS - 1 ? "strip last" : "strip");
        s.style.setProperty("--bx", String(j * w));
        s.style.setProperty("--bxb", String((STRIPS - 1 - j) * w));
        s.append(mk("fr"), mk("bk"));
        if (parent) parent.append(s);
        else rootEl = s;
        strips.push(s);
        parent = s;
      }
      rootEl.style.setProperty("--art-f", "linear-gradient(transparent, transparent)");
      rootEl.style.setProperty("--art-b", "linear-gradient(transparent, transparent)");
      book.append(rootEl);
      this._leaves.push({ el: rootEl, strips });
    }
    // 步进点
    for (let s = 0; s <= LEAVES; s++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "step";
      b.dataset.step = String(s);
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.setAttribute("aria-hidden", "true");
      b.append(dot);
      this.$.steps.append(b);
    }
    this._applyUiText();
  }

  _applyUiText() {
    const t = Object.hasOwn(UI, this.lang) ? UI[this.lang] : UI.zh;
    const $ = this.$;
    this.setAttribute("role", "group");
    this.setAttribute("aria-roledescription", t.label);
    this.setAttribute("aria-label", t.label);
    $.view.setAttribute("aria-label", t.view);
    $.prev.setAttribute("aria-label", t.prev);
    $.next.setAttribute("aria-label", t.next);
    $.grid.querySelector(".t").textContent = t.grid;
    $.grid.setAttribute("aria-label", t.grid);
    $.steps.setAttribute("aria-label", t.label);
    [...$.steps.children].forEach((b, i) => b.setAttribute("aria-label", t.step(i + 1, t.spreads[i])));
  }

  _bind(signal) {
    const { view, prev, next, zoom, grid, steps } = this.$;
    const opt = { signal };
    view.addEventListener("pointerdown", (e) => this._down(e), opt);
    view.addEventListener("pointermove", (e) => this._move(e), opt);
    view.addEventListener("pointerup", (e) => this._up(e, false), opt);
    view.addEventListener("pointercancel", (e) => this._up(e, true), opt);
    view.addEventListener("lostpointercapture", (e) => this._up(e, true), opt);
    view.addEventListener("pointerleave", (e) => { if (!this._drag) this._leave(e); }, opt);
    view.addEventListener("keydown", (e) => this._key(e), opt);
    prev.addEventListener("click", () => this._nav(-1, true), opt);
    next.addEventListener("click", () => this._nav(1, true), opt);
    zoom.addEventListener("click", () => this.setZoom(!this._zoom), opt);
    grid.addEventListener("click", () => this.toggleAttribute("grid"), opt);
    steps.addEventListener("click", (e) => {
      const b = e.target.closest?.(".step");
      if (b) this.goTo(Number(b.dataset.step));
    }, opt);
  }

  /* ---------- 主题与图像 ---------- */
  _schedulePalette() {
    if (this._palRaf) return;
    this._palRaf = requestAnimationFrame(() => {
      this._palRaf = 0;
      this._syncPalette();
    });
  }

  _syncPalette() {
    if (!this._built || !this.isConnected) return;
    const cs = getComputedStyle(this.$.root);
    const safeColor = (raw, fb) => {
      const rgb = toRgb(raw);
      return rgb ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : fb;
    };
    const g = (n) => cs.getPropertyValue(n).trim();
    const paper = safeColor(g("--_paper"), "#fbf8f1");
    const paperRgb = toRgb(paper) || [251, 248, 241];
    const lum = (0.299 * paperRgb[0] + 0.587 * paperRgb[1] + 0.114 * paperRgb[2]) / 255;
    const accent = safeColor(g("--_accent"), "#d2461c");
    const P = {
      paper,
      dark: lum < 0.45,
      ink: safeColor(g("--_ink"), "#1d1a16"),
      muted: safeColor(g("--_muted"), "#6f6a60"),
      accent,
      accent2: esc(shiftHue(accent, 34)),
      serif: esc((g("--_font") || "Georgia, serif").replace(/["<>;&]/g, "")),
    };
    const grid = this.hasAttribute("grid");
    const sig = JSON.stringify(P) + this.lang + grid;
    if (sig === this._palSig) return;
    this._palSig = sig;
    for (let i = 0; i < LEAVES; i++) {
      const el = this._leaves[i].el;
      el.style.setProperty("--art-f", svgUrl(pageSvg(2 * i, P, this.lang, grid)));
      el.style.setProperty("--art-b", svgUrl(pageSvg(2 * i + 1, P, this.lang, grid)));
    }
    this._painted.fill(null);
    this._kick();
  }

  /* ---------- 布局 ---------- */
  _layout() {
    if (!this._built) return;
    const W = Math.max(200, this.clientWidth || 600);
    this._w = W;
    const lay = this.getAttribute("layout");
    const mode = lay === "single" ? "single" : lay === "double" ? "double" : W < 640 ? "single" : "double";
    const maxH = 720;
    const k = clamp(mode === "double" ? Math.min((W - 36) / (2 * PW), (maxH - 100) / PH, 1.3) : Math.min((W - 28) / PW, (maxH - 100) / PH, 1.3), 0.3, 1.3);
    if (mode !== this._mode) {
      this._mode = mode;
      if (mode === "single" && this._spread > 0 && this._spread < LEAVES && this._side !== "l" && this._side !== "r") this._side = "l";
    }
    this._k = k;
    this._zmax = mode === "double" ? clamp((W * 0.94) / (PW * k), 1.5, 2.6) : 2;
    const H = Math.round(PH * k + 110);
    this.$.view.style.height = `${H}px`;
    this._painted.fill(null);
    this._syncUI();
    this._kick();
  }

  /* ---------- 状态 ---------- */
  _snapTargets() {
    for (let i = 0; i < LEAVES; i++) {
      this._tw[i] = null;
      this._A[i] = i < this._spread ? 180 : 0;
    }
  }

  _rm() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  _defaultZoomSide() {
    if (this._spread === 0) return "r";
    if (this._spread === LEAVES) return "l";
    return this._mode === "single" ? this._side : "r";
  }

  _setSpread(t, o = {}) {
    const prev = this._spread;
    this._spread = t;
    if (t === 0) this._side = "r";
    if (t === LEAVES) this._side = "l";
    const fwd = t >= prev;
    const now = performance.now();
    const inst = o.instant || this._rm();
    const order = [];
    for (let i = 0; i < LEAVES; i++) {
      const to = i < t ? 180 : 0;
      if (Math.abs(this._A[i] - to) > 0.01 || this._tw[i]) order.push(i);
    }
    if (!fwd) order.reverse();
    order.forEach((i, idx) => {
      const to = i < t ? 180 : 0;
      this._pkT[i] = 0;
      if (inst) {
        this._A[i] = to;
        this._tw[i] = null;
        this._pk[i] = 0;
      } else {
        const dist = Math.abs(to - this._A[i]);
        this._tw[i] = { from: this._A[i], to, t0: now + Math.min(idx * 90, 360), dur: 360 + (420 * dist) / 180, ease: easeInOut };
      }
    });
    if (!o.silent && prev !== t) this._emit();
    this._syncUI();
    this._kick();
  }

  _emit() {
    const pages = this._pagesOf();
    this.dispatchEvent(new CustomEvent("dp-turn", { detail: { spread: this._spread, pages }, bubbles: true, composed: true }));
  }

  _pagesOf() {
    const s = this._spread;
    const l = s > 0 ? 2 * s - 1 : 0;
    const r = s < LEAVES ? 2 * s : 0;
    return { left: l, right: r };
  }

  _nav(dir, fromUser) {
    const s = this._spread;
    if (this._mode === "single") {
      if (dir > 0) {
        if (s >= LEAVES) return;
        if (this._side === "l" && s > 0) {
          this._side = "r";
          this._syncUI();
          this._kick();
          return;
        }
        this._side = "l";
        this._setSpread(s + 1);
      } else {
        if (s <= 0) return;
        if (this._side === "r" && s < LEAVES) {
          this._side = "l";
          this._syncUI();
          this._kick();
          return;
        }
        this._side = "r";
        this._setSpread(s - 1);
      }
    } else {
      const t = clamp(s + dir, 0, LEAVES);
      if (t === s) return;
      this._setSpread(t);
    }
    void fromUser;
  }

  _syncUI() {
    if (!this._built) return;
    const t = Object.hasOwn(UI, this.lang) ? UI[this.lang] : UI.zh;
    const s = this._spread;
    const { prev, next, zoom, grid, steps, cap, sr, view } = this.$;
    const single = this._mode === "single";
    prev.disabled = single ? s === 0 && this._side === "r" : s === 0;
    next.disabled = s === LEAVES;
    [...steps.children].forEach((b, i) => {
      if (i === s) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    zoom.setAttribute("aria-pressed", String(this._zoom));
    zoom.setAttribute("aria-label", this._zoom ? t.zoomOff : t.zoom);
    zoom.querySelector(".t").textContent = this._zoom ? t.zoomOff : t.zoom;
    grid.setAttribute("aria-pressed", String(this.hasAttribute("grid")));
    view.classList.toggle("zoomed", this._zoom);
    const pg = this._pagesOf();
    let pages;
    if (single) pages = t.pagesOf(this._side === "l" ? pg.left : 0, this._side === "r" ? pg.right : 0);
    else pages = s === 0 ? t.cover : s === LEAVES ? t.back : t.pagesOf(pg.left, pg.right);
    const line = `${t.spreads[s]} · ${pages}`;
    cap.textContent = `${line}   ${t.hint}`;
    if (sr.textContent !== line) sr.textContent = line;
  }

  /* ---------- 渲染循环 ---------- */
  _kick() {
    if (!this._built || !this.isConnected || this._raf) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame((t) => this._tick(t));
  }

  _tick(now) {
    this._raf = 0;
    if (!this.isConnected) return;
    const dt = clamp((now - this._last) / 1000 || 0.016, 0.001, 0.05);
    this._last = now;
    const rm = this._rm();
    let busy = false;
    const pnow = performance.now();
    for (let i = 0; i < LEAVES; i++) {
      const tw = this._tw[i];
      if (tw) {
        const u = (pnow - tw.t0) / tw.dur;
        busy = true;
        if (u >= 1) {
          this._A[i] = tw.to;
          this._tw[i] = null;
        } else if (u > 0) {
          this._A[i] = tw.from + (tw.to - tw.from) * tw.ease(u);
        }
      }
      const pt = tw || this._drag?.leaf === i ? 0 : this._pkT[i];
      const nv = rm ? 0 : approach(this._pk[i], pt, dt, 0.09);
      if (Math.abs(nv - pt) < 0.003) this._pk[i] = pt;
      else {
        this._pk[i] = nv;
        busy = true;
      }
      const ct = tw ? 0.78 : this._drag?.leaf === i ? 1 : this._pk[i] > 0.01 ? 0.7 : 0;
      const nc = rm ? 0 : approach(this._cf[i], ct, dt, 0.12);
      if (Math.abs(nc - ct) < 0.005) this._cf[i] = ct;
      else {
        this._cf[i] = nc;
        busy = true;
      }
    }
    // 摄像机
    const tau = rm ? 0.0001 : 0.16;
    const sNow = this._A.reduce((a, v) => a + v / 180, 0);
    this._sc = approach(this._sc, sNow, dt, rm ? 0.0001 : 0.1);
    if (Math.abs(this._sc - sNow) > 0.003) busy = true;
    else this._sc = sNow;
    const fxT = this._side === "r" ? 1 : -1;
    this._fx = approach(this._fx, fxT, dt, tau);
    if (Math.abs(this._fx - fxT) > 0.003) busy = true;
    else this._fx = fxT;
    const zT = this._zoom ? 1 : 0;
    this._zs = approach(this._zs, zT, dt, rm ? 0.0001 : 0.2);
    if (Math.abs(this._zs - zT) > 0.003) busy = true;
    else this._zs = zT;
    const p = this._pan;
    p.x = approach(p.x, p.tx, dt, rm ? 0.0001 : 0.12);
    p.y = approach(p.y, p.ty, dt, rm ? 0.0001 : 0.12);
    if (Math.abs(p.x - p.tx) > 0.05 || Math.abs(p.y - p.ty) > 0.05) busy = true;
    const yT = rm || this._drag || this._zoom ? 0 : this._yawT;
    this._yaw = approach(this._yaw, yT, dt, 0.18);
    if (Math.abs(this._yaw - yT) > 0.02) busy = true;
    if (this._drag) busy = true;
    this._paint();
    if (busy) this._raf = requestAnimationFrame((t) => this._tick(t));
  }

  _eff(i) {
    const a = this._A[i];
    return a + (a < 90 ? 1 : -1) * PEEK_DEG * this._pk[i];
  }

  _paint() {
    const L = LEAVES;
    let s = 0;
    let best = -1;
    let bestS = 0.02;
    for (let i = 0; i < L; i++) {
      s += this._A[i] / 180;
      const A = this._eff(i);
      const cf = this._cf[i];
      const pv = this._painted[i];
      if (!pv || Math.abs(pv.A - A) > 0.01 || Math.abs(pv.cf - cf) > 0.004) {
        this._setLeaf(i, A, cf);
        this._painted[i] = { A, cf };
      }
      const sp = Math.sin((Math.PI * A) / 180);
      if (sp > bestS) {
        bestS = sp;
        best = i;
      }
    }
    const dL = s * T_LEAF;
    const dR = (L - s) * T_LEAF;
    const $ = this.$;
    $.er.style.height = `${dR}px`;
    $.er.style.transform = `translateZ(${dR}px) rotateX(-90deg)`;
    $.er.style.visibility = dR < 0.2 ? "hidden" : "visible";
    $.el.style.height = `${dL}px`;
    $.el.style.transform = `translateZ(${dL}px) rotateX(-90deg)`;
    $.el.style.visibility = dL < 0.2 ? "hidden" : "visible";
    const xl = Math.min(0, PW * Math.cos(Math.PI * Math.min(1, s)));
    const xr = s > L - 1 ? Math.max(0, PW * Math.cos(Math.PI * (s - (L - 1)))) : PW;
    $.floor.style.left = `${xl}px`;
    $.floor.style.width = `${Math.max(0, xr - xl)}px`;
    // 落影
    let wr = 0, or = 0, wl = 0, ol = 0;
    if (best >= 0) {
      const A = this._eff(best);
      const c = Math.cos((Math.PI * A) / 180);
      const sp = Math.sin((Math.PI * A) / 180);
      const strength = Math.pow(sp, 0.8) * 0.5;
      if (A < 100) {
        wr = Math.max(0, PW * (0.9 * c + 0.22));
        or = strength * clamp((115 - A) / 15, 0, 1);
      }
      if (A > 80) {
        wl = Math.max(0, PW * (-0.9 * c + 0.22));
        ol = strength * clamp((A - 65) / 15, 0, 1);
      }
    }
    $.cr.style.width = `${wr}px`;
    $.cr.style.opacity = String(or.toFixed(3));
    $.cr.style.transform = `translateZ(${dR + 0.5}px)`;
    $.cl.style.width = `${wl}px`;
    $.cl.style.left = `${-wl}px`;
    $.cl.style.opacity = String(ol.toFixed(3));
    $.cl.style.transform = `translateZ(${dL + 0.5}px)`;
    this._paintCamera();
  }

  _setLeaf(i, A, cf) {
    const L = LEAVES;
    const p = A / 180;
    const sp = Math.sin(Math.PI * p);
    const z = (L - i) * T_LEAF + ((i + 1) * T_LEAF - (L - i) * T_LEAF) * p + 7 * sp;
    const theta = Math.min(CURL_MAX * Math.pow(sp, 0.85) * cf, A * 0.85, (180 - A) * 0.85);
    let prevPhi = 0;
    const strips = this._leaves[i].strips;
    for (let j = 0; j < STRIPS; j++) {
      const phi = A - theta * (1 - j / (STRIPS - 1));
      const rel = phi - prevPhi;
      prevPhi = phi;
      const st = strips[j];
      st.style.transform = j === 0 ? `translateZ(${z.toFixed(2)}px) rotateY(${(-rel).toFixed(3)}deg)` : `rotateY(${(-rel).toFixed(3)}deg)`;
      const r = (phi * Math.PI) / 180;
      const d = -LIGHT[0] * Math.sin(r) + LIGHT[2] * Math.cos(r); // 正面法线 (-sinφ,0,cosφ) 与光向量点积
      const f = clamp((LIGHT[2] - d) * 0.62, 0, 0.6);
      const b = clamp((LIGHT[2] + d) * 0.62, 0, 0.6);
      st.style.setProperty("--shf", f.toFixed(3));
      st.style.setProperty("--shb", b.toFixed(3));
    }
  }

  _paintCamera() {
    const L = LEAVES;
    const k = this._k;
    const zs = this._zs;
    const kz = 1 + (this._zmax - 1) * zs;
    let cx;
    if (this._mode === "single") cx = (this._fx * PW) / 2;
    else cx = (PW / 2) * clamp(1 - this._sc, 0, 1) - (PW / 2) * clamp(this._sc - (L - 1), 0, 1);
    const zside = this._zoomSideNow();
    const pxT = (zside === "l" ? -1 : 1) * (PW / 2) + this._pan.x;
    const cxF = lerp(cx, pxT, zs);
    const cyF = this._pan.y * zs;
    const sc = k * kz;
    const rm = this._rm();
    const tilt = rm ? 0 : (this._mode === "single" ? 7 : 12) * (1 - zs);
    const yaw = this._yaw * (1 - zs);
    this.$.cam.style.transform = `rotateX(${tilt.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) translate3d(${(-cxF * sc).toFixed(2)}px, ${(-cyF * sc).toFixed(2)}px, 0) scale3d(${sc.toFixed(4)}, ${sc.toFixed(4)}, ${sc.toFixed(4)})`;
    this._camNow = { cx: cxF, cy: cyF, sc };
  }

  _zoomSideNow() {
    if (this._spread === 0) return "r";
    if (this._spread === LEAVES) return "l";
    return this._zoomSide;
  }

  /* ---------- 指针 ---------- */
  _geom(e) {
    const r = this.$.view.getBoundingClientRect();
    const c = this._camNow;
    const w = r.width || 1;
    const h = r.height || 1;
    const sc = c.sc || 1;
    return {
      bx: (e.clientX - (r.left + w / 2)) / sc + c.cx,
      by: (e.clientY - (r.top + h / 2)) / sc + c.cy,
      nx: clamp((e.clientX - (r.left + w / 2)) / (w / 2), -1, 1),
      ny: clamp((e.clientY - (r.top + h / 2)) / (h / 2), -1, 1),
      rect: r,
    };
  }

  _panLimits() {
    const v = this.$.view;
    const sc = this._k * this._zmax;
    return {
      rx: Math.max(0, PW / 2 - v.clientWidth / 2 / sc + 24),
      ry: Math.max(0, PH / 2 - v.clientHeight / 2 / sc + 24),
    };
  }

  _leafFor(g) {
    const s = this._spread;
    let side;
    if (this._mode === "single") side = this._side;
    else side = g.bx >= 0 ? "r" : "l";
    if (this._mode === "double" && Math.abs(g.by) > PH / 2 + 8) return null;
    if (this._mode === "double" && Math.abs(g.bx) > PW + 8) return null;
    if (side === "r" && s < LEAVES) return { leaf: s, side };
    if (side === "l" && s > 0) return { leaf: s - 1, side };
    return null;
  }

  _down(e) {
    if (this._drag || (e.pointerType === "mouse" && e.button !== 0)) return;
    const g = this._geom(e);
    const id = e.pointerId;
    try { this.$.view.setPointerCapture(id); } catch { /* 捕获失败时仍可响应 */ }
    const base = { id, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, type: e.pointerType, samples: [[performance.now(), e.clientX]] };
    if (this._zoom) {
      this._drag = { ...base, mode: "pan", leaf: -1, px: this._pan.tx, py: this._pan.ty };
      return;
    }
    const hit = this._leafFor(g);
    this._drag = { ...base, mode: "flip", leaf: hit ? hit.leaf : -1, side: hit ? hit.side : null, x0: hit ? (hit.side === "r" ? clamp(g.bx, 0.25 * PW, PW) : clamp(g.bx, -PW, -0.25 * PW)) : 0, g };
  }

  _move(e) {
    const d = this._drag;
    if (!d) {
      if (e.pointerType !== "mouse") return;
      const g = this._geom(e);
      if (this._zoom) {
        const { rx, ry } = this._panLimits();
        this._pan.tx = g.nx * rx;
        this._pan.ty = g.ny * ry;
        this._kick();
        return;
      }
      this._yawT = g.nx * 4;
      const hit = this._leafFor(g);
      const over = !!hit;
      this.$.view.classList.toggle("over", over);
      this._pkT.fill(0);
      if (hit && !this._tw[hit.leaf]) {
        const edge = hit.side === "r" ? g.bx > PW * 0.7 : g.bx < -PW * 0.7;
        const ok = this._mode === "single" ? true : edge;
        if (ok && edge) this._pkT[hit.leaf] = 1;
      }
      this._kick();
      return;
    }
    if (d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      if (d.mode === "flip") {
        if (d.leaf < 0 || (d.type !== "mouse" && Math.abs(dy) > Math.abs(dx) * 1.2) || (d.side === "r" ? dx > 0 : dx < 0)) {
          d.mode = "none";
          d.moved = true;
          return;
        }
        this._tw[d.leaf] = null;
        this._pkT.fill(0);
        this.$.view.classList.add("dragging");
      }
      d.moved = true;
    }
    if (d.mode === "pan") {
      const { rx, ry } = this._panLimits();
      const sc = this._camNow.sc;
      this._pan.tx = clamp(d.px - dx / sc, -rx, rx);
      this._pan.ty = clamp(d.py - dy / sc, -ry, ry);
      this._pan.x = this._pan.tx;
      this._pan.y = this._pan.ty;
      this._kick();
      return;
    }
    if (d.mode !== "flip") return;
    const g = this._geom(e);
    const now = performance.now();
    d.samples.push([now, e.clientX]);
    while (d.samples.length > 2 && now - d.samples[0][0] > 90) d.samples.shift();
    let f;
    let A;
    if (d.side === "r") {
      f = clamp((d.x0 - g.bx) / (d.x0 + PW), 0, 1);
      A = (Math.acos(1 - 2 * f) * 180) / Math.PI;
    } else {
      f = clamp((g.bx - d.x0) / (PW - d.x0), 0, 1);
      A = 180 - (Math.acos(1 - 2 * f) * 180) / Math.PI;
    }
    d.f = f;
    this._A[d.leaf] = A;
    this._kick();
    this._paint();
  }

  _up(e, cancelled) {
    const d = this._drag;
    if (!d || (e.pointerId !== undefined && d.id !== e.pointerId)) return;
    this._drag = null;
    const view = this.$.view;
    view.classList.remove("dragging");
    try { if (view.hasPointerCapture(d.id)) view.releasePointerCapture(d.id); } catch { /* 已释放 */ }
    if (d.mode === "pan") {
      if (!d.moved && !cancelled) this.setZoom(false);
      return;
    }
    if (d.mode === "flip" && d.moved && d.leaf >= 0) {
      const i = d.leaf;
      let vx = 0;
      if (d.samples.length > 1) {
        const a = d.samples[0];
        const b = d.samples[d.samples.length - 1];
        vx = ((b[1] - a[1]) / Math.max(1, b[0] - a[0])) * 1000;
      }
      const toward = d.side === "r" ? -vx : vx; // 朝翻页方向的速度
      let done = d.f > 0.5;
      if (toward > 450) done = true;
      else if (toward < -450) done = false;
      if (cancelled && d.f <= 0.5) done = false;
      const target = done ? (d.side === "r" ? 180 : 0) : d.side === "r" ? 0 : 180;
      const dist = Math.abs(target - this._A[i]);
      const prevS = this._spread;
      if (this._rm()) {
        this._A[i] = target;
        this._tw[i] = null;
      } else {
        this._tw[i] = { from: this._A[i], to: target, t0: performance.now(), dur: 240 + (360 * dist) / 180, ease: easeOut };
      }
      if (done) {
        this._spread = d.side === "r" ? i + 1 : i;
        this._side = d.side === "r" ? "l" : "r";
        if (this._spread === 0) this._side = "r";
        if (this._spread === LEAVES) this._side = "l";
        if (this._spread !== prevS) this._emit();
      }
      this._syncUI();
      this._kick();
      return;
    }
    if (d.mode === "flip" && !d.moved && !cancelled) {
      const g = d.g;
      if (this._mode === "single") this._nav(g.nx >= 0 ? 1 : -1, true);
      else if (g.bx > 0 && g.bx <= PW + 8 && this._spread < LEAVES) this._nav(1, true);
      else if (g.bx < 0 && g.bx >= -PW - 8 && this._spread > 0) this._nav(-1, true);
      if (e.pointerType !== "mouse") view.focus({ preventScroll: true });
    }
  }

  _leave() {
    this._pkT.fill(0);
    this._yawT = 0;
    this.$.view.classList.remove("over");
    if (this._zoom) {
      this._pan.tx = this._pan.ty = 0;
    }
    this._kick();
  }

  _key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    let handled = true;
    if (k === "ArrowRight" || k === "PageDown") this._nav(1, true);
    else if (k === "ArrowLeft" || k === "PageUp") this._nav(-1, true);
    else if (k === "Home") this.goTo(0);
    else if (k === "End") this.goTo(LEAVES);
    else if (k === "z" || k === "Z" || k === "+" || k === "=") this.setZoom(!this._zoom);
    else if (k === "-" || k === "_") this.setZoom(false);
    else if (k === "Escape") {
      if (this._zoom) this.setZoom(false);
      else handled = false;
    } else if (k === "g" || k === "G") this.toggleAttribute("grid");
    else handled = false;
    if (handled) e.preventDefault();
  }
}

if (!customElements.get("dp-magazine-spread-3d")) customElements.define("dp-magazine-spread-3d", DpMagazineSpread3d);
export { DpMagazineSpread3d };
