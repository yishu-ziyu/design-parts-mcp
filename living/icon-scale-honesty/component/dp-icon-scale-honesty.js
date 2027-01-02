/**
 * <dp-icon-scale-honesty> — 图标缩小诚实度测试台
 *
 * 灵感：Paul Rand 的标志设计法则「缩小最诚实」——标志和图标先看 16px，再看大图。
 * 原创实现：零依赖原生 Web Component，图形、光栅化与统计全部自写。
 *
 * 属性：subject（lighthouse|camera|cup）/ mode（compare|fine|honest）/ backdrop（light|dark|invert）
 *       loupe（布尔，像素放大镜）/ loupe-size（24|16|12）/ squint（布尔，眯眼模糊）/ squint-level（1–4，px）
 *       theme="dark" / reduced-motion
 * 事件：dp-change  detail: { subject, mode, backdrop, loupe, loupeSize, squint }
 *
 * 做法：同一枚图形用 Path2D 在 64 单位画布上定义，按「当前像素尺寸」真实光栅化到 canvas
 * （backing 像素 = CSS 像素 × 设备像素比），不是放大缩小一张位图。
 * 细线稿版永远画全部细节、1.2/64 的发丝线；减笔版按尺寸分档：
 * ≥48px 保留全部细节，24px 去掉次要细节，≤16px 只留外轮廓并吸附到 4 单位（16px 时 1 像素）网格，
 * 笔画加粗到 1.5–2 个像素。放大镜按 1× 逻辑像素光栅化，逐像素数灰边占比。
 */

const SIZES = [128, 48, 24, 16, 12];
const LOUPE_SIZES = [24, 16, 12];
const MODES = ["compare", "fine", "honest"];
const BACKDROPS = ["light", "dark", "invert"];
const HAIR = 1.2; // 细线稿笔画（64 单位画布）
const TEXT = {
  fine: "细碎线稿",
  honest: "减笔版",
  fineNote: "发丝线 + 全部细节",
  honestNote: "按尺寸减笔、加粗、吸附像素格",
};

/* ---------- 图形定义（64 单位画布） ----------
 * k: solid 实心块（细线稿里只描边）/ line 线条 / cut 镂空（细线稿里画成发丝线）
 * t: 最低保留档位（0 = 16px 以下也保留，1 = 24px，2 = 48px 以上，3 = 只在细线稿）
 * max: 减笔版里最高出现的档位（用来放「小尺寸专用」的轮廓）
 * a: 用强调色 / lw: 镂空线宽 */
function hatchLighthouse() {
  let d = "";
  for (let y = 28; y < 56; y += 4) {
    const l = 28 - ((y - 24) / 32) * 4 + 1;
    const r = 36 + ((y - 24) / 32) * 4 - 1;
    d += `M${l} ${y}H${r}`;
  }
  return d;
}
function ticksCamera() {
  let d = "";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    d += `M${(32 + c * 13.2).toFixed(2)} ${(38 + s * 13.2).toFixed(2)}L${(32 + c * 14.6).toFixed(2)} ${(38 + s * 14.6).toFixed(2)}`;
  }
  return d;
}

const SUBJECTS = {
  lighthouse: {
    label: "灯塔",
    tab: "灯塔 · 航标日志",
    ops: [
      { k: "solid", d: "M24 16L32 8L40 16Z" },
      { k: "solid", d: "M28 16H36V24H28Z" },
      { k: "solid", d: "M28 24H36V40H40V56H24V40H28Z", max: 0 },
      { k: "solid", d: "M24 56L28 24H36L40 56Z", t: 1 },
      { k: "line", d: "M12 58H52" },
      { k: "line", d: "M44 20H60M20 20H4", a: 1 },
      { k: "line", d: "M44 17L58 10M44 23L58 30M20 17L6 10M20 23L6 30", a: 1, t: 2 },
      { k: "cut", d: "M30 18H34V22H30Z", t: 1 },
      { k: "cut", d: "M20 36H44", line: 1, lw: 3, t: 1 },
      { k: "cut", d: "M20 46H44", line: 1, lw: 3, t: 2 },
      { k: "cut", d: "M29 54V50Q32 46 35 50V54Z", t: 2 },
      { k: "line", d: hatchLighthouse(), t: 3 },
      { k: "line", d: "M10 10H14M12 8V12M52 6H55M53.5 4.5V7.5", t: 3 },
      { k: "line", d: "M6 63Q9 61 12 63T18 63T24 63T30 63T36 63T42 63T48 63T54 63", t: 3 },
    ],
  },
  camera: {
    label: "相机",
    tab: "相机 · 快门簿",
    ops: [
      { k: "solid", d: "M8 24H20L24 16H40L44 24H56V52H8Z" },
      { k: "cut", d: "M20 38a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z" },
      { k: "solid", d: "M26 38a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z", a: 1 },
      { k: "solid", d: "M28 12H36V16H28Z", t: 1 },
      { k: "cut", d: "M44 28H52V32H44Z", t: 1 },
      { k: "cut", d: "M12 28H18V32H12Z", t: 1 },
      { k: "cut", d: "M34 34a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z", t: 2 },
      { k: "line", d: "M23 38a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z", t: 2 },
      { k: "line", d: ticksCamera(), t: 3 },
      { k: "line", d: "M12 48H22M42 48H52M12 44H16", t: 3 },
    ],
  },
  cup: {
    label: "咖啡杯",
    tab: "咖啡 · 今日一杯",
    ops: [
      { k: "solid", d: "M12 24H44V36Q44 52 28 52Q12 52 12 36Z" },
      { k: "line", d: "M44 28H48Q56 28 56 36Q56 44 48 44H42" },
      { k: "line", d: "M8 60H48" },
      { k: "line", d: "M28 16Q24 12 28 8", a: 1 },
      { k: "line", d: "M20 16Q16 12 20 8M36 16Q32 12 36 8", a: 1, t: 1 },
      { k: "cut", d: "M10 28H43", line: 1, lw: 3, t: 1 },
      { k: "cut", d: "M28 46L21 39A3.5 3.5 0 0 1 28 35A3.5 3.5 0 0 1 35 39Z", t: 2 },
      { k: "line", d: "M16 32H40M18 36H14M38 36H42", t: 3 },
      { k: "line", d: "M20 30V46M24 30V49M32 30V49M36 30V46", t: 3 },
      { k: "line", d: "M14 63H42", t: 3 },
    ],
  },
};

const tierFor = (n) => (n >= 48 ? 2 : n >= 24 ? 1 : 0);
const strokeFor = (n) => (n >= 128 ? 3 : n >= 48 ? 4 : n >= 24 ? 5 : 8);
const minStrokePx = (mode, n) => ((mode === "fine" ? HAIR : strokeFor(n)) * n) / 64;

function pathOf(op) {
  if (!op._p) op._p = new Path2D(op.d);
  return op._p;
}

/** 把图形真实光栅化到 ctx；W = backing 像素边长，n = CSS 像素边长（决定减笔档位） */
function paint(ctx, W, n, subject, mode, cols) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, W, W);
  ctx.save();
  ctx.scale(W / 64, W / 64);
  const fine = mode === "fine";
  const tier = fine ? 3 : tierFor(n);
  const sw = fine ? HAIR : strokeFor(n);
  ctx.lineCap = fine ? "round" : "butt";
  ctx.lineJoin = fine ? "round" : "miter";
  ctx.miterLimit = 3;
  for (const op of SUBJECTS[subject].ops) {
    const t = op.t || 0;
    const on = fine ? op.max == null || op.max >= 3 : t <= tier && (op.max == null || op.max >= tier);
    if (!on) continue;
    const color = op.a ? cols.accent : cols.ink;
    const p = pathOf(op);
    if (fine || op.k === "line") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth = sw;
      ctx.stroke(p);
    } else if (op.k === "solid") {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = color;
      ctx.fill(p);
    } else if (op.line) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = op.lw || 3;
      ctx.strokeStyle = "#000";
      ctx.stroke(p);
    } else {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      ctx.fill(p);
    }
  }
  ctx.restore();
}

/** 1× 逻辑像素光栅化后数像素：糊灰 = 半透明边缘像素占着墨像素的比例 */
function measure(subject, mode, n, scratch) {
  scratch.width = n;
  scratch.height = n;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  paint(ctx, n, n, subject, mode, { ink: "#000", accent: "#000" });
  const data = ctx.getImageData(0, 0, n, n).data;
  let touched = 0;
  let gray = 0;
  let solid = 0;
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i] / 255;
    if (a > 0.05) touched++;
    if (a > 0.05 && a < 0.85) gray++;
    if (a >= 0.85) solid++;
  }
  const pct = (v) => (touched ? Math.round((v / touched) * 100) : 0);
  return { gray: pct(gray), solid: pct(solid), touched };
}

const STYLE = `
:host {
  --_bg: var(--dp-surface, #ffffff);
  --_sub: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_r: var(--dp-radius, 12px);
  --_squint: 2px;
  display: block;
  box-sizing: border-box;
  max-width: 100%;
  min-width: 0;
  font-family: var(--dp-font, system-ui, -apple-system, sans-serif);
  color: var(--_ink);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #18181b);
  --_sub: var(--dp-surface-subtle, #26262a);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #60a5fa);
  --_line: var(--dp-line, rgba(244, 244, 245, 0.14));
}
*, *::before, *::after { box-sizing: border-box; }
.root {
  display: grid;
  gap: 12px;
  padding: 14px;
  min-width: 0;
  background: var(--_bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_r);
  font-size: 13px;
  line-height: 1.45;
}
button { font: inherit; color: inherit; margin: 0; }
button:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

/* 控制条 */
.bar { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; min-width: 0; }
.grp { display: flex; align-items: center; gap: 6px; min-width: 0; flex-wrap: wrap; }
.lab { font-size: 12px; color: var(--_muted); white-space: nowrap; }
.seg {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  background: var(--_sub);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 0.7);
}
.seg button {
  min-height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: calc(var(--_r) * 0.5);
  background: transparent;
  color: var(--_muted);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out;
}
.seg button[aria-checked="true"] { background: var(--_ink); color: var(--_bg); }
.sw {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.sw i {
  position: relative;
  width: 30px;
  height: 18px;
  border-radius: 9px;
  background: var(--_sub);
  border: 1px solid var(--_line);
  transition: background-color 160ms ease-out, border-color 160ms ease-out;
}
.sw i::after {
  content: "";
  position: absolute;
  left: 2px;
  top: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--_muted);
  transition: transform 180ms cubic-bezier(0.3, 1.1, 0.4, 1), background-color 160ms ease-out;
}
.sw[aria-checked="true"] i { background: var(--_accent); border-color: var(--_accent); }
.sw[aria-checked="true"] i::after { transform: translateX(12px); background: #fff; }
.range { display: none; align-items: center; gap: 6px; }
.root[data-squint="1"] .range { display: inline-flex; }
.range input { width: 84px; accent-color: var(--_accent); }

/* 对照行 */
.rows { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 318px), 1fr)); min-width: 0; }
.row { min-width: 0; display: grid; gap: 7px; align-content: start; }
.row[hidden] { display: none; }
.row h4 { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; font-size: 13px; font-weight: 600; }
.row h4 b { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
.row h4 b::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--_muted); }
.row[data-v="honest"] h4 b::before { background: var(--_accent); }
.row h4 span { font-size: 12px; font-weight: 400; color: var(--_muted); }
.view {
  display: grid;
  gap: 8px;
  min-width: 0;
  transition: filter 240ms ease-out;
}
.root[data-squint="1"] .view { filter: blur(var(--_squint)); }

.strip {
  --_tbg: #ffffff;
  --_tfg: #52525b;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px 14px;
  padding: 12px 12px 8px;
  background: var(--_tbg);
  color: var(--_tfg);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 0.7);
  min-width: 0;
  transition: background-color 220ms ease-out, color 220ms ease-out;
}
.root[data-bd="dark"] .strip { --_tbg: #1f2023; --_tfg: #a1a1aa; }
.root[data-bd="invert"] .strip { --_tbg: var(--_accent); --_tfg: rgba(255, 255, 255, 0.88); }
.cell { margin: 0; display: grid; justify-items: center; gap: 4px; }
.cell canvas { display: block; }
.cell figcaption { font-size: 11px; font-variant-numeric: tabular-nums; line-height: 1; }

/* 标签栏真机模拟 */
.tabs {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  padding: 6px 6px 0;
  min-width: 0;
  background: #dee1e6;
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 0.7) calc(var(--_r) * 0.7) 0 0;
}
.root[data-bd="dark"] .tabs { background: #202124; }
.tab {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 9px;
  min-width: 0;
  border-radius: 8px 8px 0 0;
  font-size: 12px;
  color: #3c4043;
  white-space: nowrap;
}
.tab.on { background: #ffffff; flex: 0 1 150px; }
.tab.pin { flex: 0 0 auto; padding: 0 9px; }
.tab.nar { flex: 0 1 64px; }
.root[data-bd="dark"] .tab { color: #bdc1c6; }
.root[data-bd="dark"] .tab.on { background: #35363a; color: #e8eaed; }
.tab .tt { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.tab .x { flex: none; opacity: 0.55; font-size: 13px; }
.fav { display: block; flex: none; line-height: 0; }
.root[data-bd="invert"] .fav { background: var(--_accent); border-radius: 3px; }

.haze { margin: 0; font-size: 12px; color: var(--_muted); font-variant-numeric: tabular-nums; }
.haze b { color: var(--_ink); font-weight: 600; }

/* 放大镜 */
.loupe-wrap {
  display: none;
  gap: 8px;
  padding: 10px;
  min-width: 0;
  background: var(--_sub);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 0.8);
}
.root[data-loupe="1"] .loupe-wrap { display: grid; animation: dp-in 220ms ease-out; }
@keyframes dp-in { from { opacity: 0; transform: translateY(4px) scale(0.98); } to { opacity: 1; transform: none; } }
.loupe-head { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; justify-content: space-between; }
.loupe-head strong { font-size: 13px; font-weight: 600; }
.loupes { display: flex; flex-wrap: wrap; gap: 12px; min-width: 0; }
.lp { display: grid; gap: 5px; min-width: 0; }
.lp[hidden] { display: none; }
.lp .cap { font-size: 12px; color: var(--_muted); }
.lp .cap b { color: var(--_ink); font-weight: 600; }
.lbox { position: relative; display: block; background: #fff; border: 1px solid var(--_line); line-height: 0; }
.root[data-bd="dark"] .lbox { background: #1f2023; }
.root[data-bd="invert"] .lbox { background: var(--_accent); }
.lbox canvas { display: block; image-rendering: pixelated; }
.lbox::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(to right, rgba(128, 128, 128, 0.38) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(128, 128, 128, 0.38) 1px, transparent 1px);
  background-size: var(--_cell, 8px) var(--_cell, 8px);
}
.lp .meter { display: flex; height: 6px; width: 100%; border-radius: 3px; background: var(--_line); }
.lp .meter i { display: block; height: 100%; }
.lp .meter .g { background: var(--_muted); border-radius: 3px 0 0 3px; }
.lp .meter .s { background: var(--_accent); }

.verdict { margin: 0; padding: 9px 11px; background: var(--_sub); border-left: 3px solid var(--_accent); border-radius: 4px; font-size: 13px; }
.note { margin: 0; font-size: 12px; color: var(--_muted); }

@media (hover: hover) and (pointer: fine) {
  .seg button:hover:not([aria-checked="true"]) { color: var(--_ink); background: var(--_line); }
  .sw:hover i { border-color: var(--_muted); }
}
@media (max-width: 420px) {
  .root { padding: 12px; }
  .strip { gap: 10px; padding: 12px 10px 8px; }
  .range input { width: 70px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 1ms !important; animation-duration: 1ms !important; }
}
:host([reduced-motion]) *, :host([reduced-motion]) *::before, :host([reduced-motion]) *::after { transition-duration: 1ms !important; animation-duration: 1ms !important; }
`;

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

class DpIconScaleHonesty extends HTMLElement {
  static observedAttributes = ["subject", "mode", "backdrop", "loupe", "loupe-size", "squint", "squint-level", "theme", "reduced-motion"];

  constructor() {
    super();
    this._built = false;
    this._ctrl = null;
    this._raf = 0;
    this._cells = [];
    this._scratch = null;
  }

  /* ---------- 属性读取（枚举一律查表防注入） ---------- */
  get subject() {
    const v = this.getAttribute("subject");
    return v && Object.hasOwn(SUBJECTS, v) ? v : "lighthouse";
  }
  get mode() {
    const v = this.getAttribute("mode");
    return MODES.includes(v) ? v : "compare";
  }
  get backdrop() {
    const v = this.getAttribute("backdrop");
    return BACKDROPS.includes(v) ? v : "light";
  }
  get loupeOn() {
    return this.hasAttribute("loupe") && this.getAttribute("loupe") !== "false";
  }
  get loupeSize() {
    const v = Number(this.getAttribute("loupe-size"));
    return LOUPE_SIZES.includes(v) ? v : 16;
  }
  get squintOn() {
    return this.hasAttribute("squint") && this.getAttribute("squint") !== "false";
  }
  get squintLevel() {
    const v = Number(this.getAttribute("squint-level"));
    return Number.isFinite(v) && v >= 1 && v <= 4 ? v : 2;
  }

  set subject(v) { this.setAttribute("subject", v); }
  set mode(v) { this.setAttribute("mode", v); }
  set backdrop(v) { this.setAttribute("backdrop", v); }

  connectedCallback() {
    if (this._ctrl) return; // 防重入
    this._ctrl = new AbortController();
    if (!this._built) this._build();
    this._bind(this._ctrl.signal);
    this._sync();
    this._schedule();
  }

  disconnectedCallback() {
    if (this._ctrl) this._ctrl.abort();
    this._ctrl = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (oldV === newV || !this._built) return;
    this._sync();
    this._schedule();
  }

  /* ---------- DOM ---------- */
  _build() {
    this._built = true;
    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLE;
    root.appendChild(style);

    const box = el("div", "root");
    this._box = box;
    root.appendChild(box);

    // 控制条
    const bar = el("div", "bar");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "测试台设置");
    bar.appendChild(this._segGroup("subject", "图形", Object.keys(SUBJECTS).map((k) => [k, SUBJECTS[k].label])));
    bar.appendChild(this._segGroup("mode", "对照", [["compare", "并排"], ["fine", "细线稿"], ["honest", "减笔版"]]));
    bar.appendChild(this._segGroup("backdrop", "底色", [["light", "浅底"], ["dark", "深底"], ["invert", "反白"]]));
    const toggles = el("div", "grp");
    toggles.appendChild(this._switch("loupe", "像素放大镜"));
    toggles.appendChild(this._switch("squint", "眯眼测试"));
    const range = el("label", "range");
    range.appendChild(el("span", "lab", "模糊"));
    const input = document.createElement("input");
    input.type = "range";
    input.min = "1";
    input.max = "4";
    input.step = "0.5";
    input.setAttribute("aria-label", "眯眼模糊强度");
    this._range = input;
    range.appendChild(input);
    toggles.appendChild(range);
    bar.appendChild(toggles);
    box.appendChild(bar);

    // 对照行
    const rows = el("div", "rows");
    this._rows = {};
    for (const v of ["fine", "honest"]) rows.appendChild(this._row(v));
    box.appendChild(rows);

    // 放大镜
    const lw = el("section", "loupe-wrap");
    lw.setAttribute("aria-label", "像素放大镜");
    const head = el("div", "loupe-head");
    head.appendChild(el("strong", null, "像素放大镜 · 1× 逻辑像素"));
    head.appendChild(this._segGroup("loupe-size", "尺寸", LOUPE_SIZES.map((n) => [String(n), `${n}px`])));
    lw.appendChild(head);
    const lps = el("div", "loupes");
    this._loupes = {};
    for (const v of ["fine", "honest"]) {
      const lp = el("div", "lp");
      lp.dataset.v = v;
      const lb = el("span", "lbox");
      const cv = document.createElement("canvas");
      cv.setAttribute("role", "img");
      lb.appendChild(cv);
      const meter = el("span", "meter");
      const g = el("i", "g");
      const s = el("i", "s");
      meter.append(g, s);
      const cap = el("span", "cap");
      lp.append(el("span", "cap", v === "fine" ? TEXT.fine : TEXT.honest), lb, meter, cap);
      lp.children[0].style.color = "var(--_ink)";
      lps.appendChild(lp);
      this._loupes[v] = { lp, lb, cv, g, s, cap };
    }
    lw.appendChild(lps);
    this._loupeWrap = lw;
    box.appendChild(lw);

    const verdict = el("p", "verdict");
    verdict.setAttribute("aria-live", "polite");
    this._verdict = verdict;
    box.appendChild(verdict);
    box.appendChild(el("p", "note", "每格都是当前设备像素下真实光栅化的结果，不是缩放的位图。"));
  }

  _segGroup(name, label, opts) {
    const g = el("div", "grp");
    g.appendChild(el("span", "lab", label));
    const seg = el("div", "seg");
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", label);
    seg.dataset.name = name;
    for (const [val, text] of opts) {
      const b = el("button", null, text);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.dataset.val = val;
      seg.appendChild(b);
    }
    g.appendChild(seg);
    return g;
  }

  _switch(name, label) {
    const b = el("button", "sw");
    b.type = "button";
    b.setAttribute("role", "switch");
    b.dataset.sw = name;
    b.append(el("i"), el("span", null, label));
    return b;
  }

  _row(v) {
    const row = el("section", "row");
    row.dataset.v = v;
    const h = el("h4");
    h.append(el("b", null, v === "fine" ? TEXT.fine : TEXT.honest), el("span", null, v === "fine" ? TEXT.fineNote : TEXT.honestNote));
    row.appendChild(h);
    const view = el("div", "view");
    const strip = el("div", "strip");
    const reg = { v, cells: [], tabs: [] };
    for (const n of SIZES) {
      const fig = el("figure", "cell");
      const cv = document.createElement("canvas");
      cv.setAttribute("role", "img");
      fig.append(cv, el("figcaption", null, String(n)));
      strip.appendChild(fig);
      reg.cells.push({ n, cv });
    }
    view.appendChild(strip);

    const tabs = el("div", "tabs");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "标签栏真机模拟：16px 与 12px 图标");
    const mk = (cls, n, withTitle) => {
      const t = el("div", `tab ${cls}`);
      const f = el("span", "fav");
      const cv = document.createElement("canvas");
      cv.setAttribute("role", "img");
      f.appendChild(cv);
      t.appendChild(f);
      reg.tabs.push({ n, cv });
      let title = null;
      if (withTitle) {
        title = el("span", "tt");
        title.dataset.dpClipOk = "1";
        t.appendChild(title);
      }
      if (cls === "on") t.appendChild(el("span", "x", "×"));
      tabs.appendChild(t);
      return title;
    };
    reg.titles = [mk("on", 16, true), mk("pin", 16, false), mk("nar", 12, true)];
    view.appendChild(tabs);
    row.appendChild(view);
    const haze = el("p", "haze");
    reg.haze = haze;
    row.appendChild(haze);
    this._rows[v] = { row, ...reg };
    return row;
  }

  /* ---------- 交互 ---------- */
  _bind(signal) {
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => {
      const seg = e.target.closest("[role=radio]");
      if (seg) return this._pick(seg);
      const sw = e.target.closest("[role=switch]");
      if (sw) this._flip(sw.dataset.sw);
    }, { signal });
    root.addEventListener("keydown", (e) => {
      const seg = e.target.closest?.("[role=radio]");
      if (!seg) return;
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!Object.hasOwn(keys, e.key)) return;
      e.preventDefault();
      const all = [...seg.parentElement.querySelectorAll("[role=radio]")];
      const next = all[(all.indexOf(seg) + keys[e.key] + all.length) % all.length];
      next.focus();
      this._pick(next);
    }, { signal });
    this._range.addEventListener("input", () => {
      this.setAttribute("squint-level", this._range.value);
      this._emit();
    }, { signal });
    window.addEventListener("resize", () => this._schedule(), { signal });
  }

  _pick(btn) {
    const name = btn.parentElement.dataset.name;
    this.setAttribute(name, btn.dataset.val);
    this._emit();
  }

  _flip(name) {
    const on = name === "loupe" ? this.loupeOn : this.squintOn;
    if (on) this.removeAttribute(name);
    else this.setAttribute(name, "");
    this._emit();
  }

  _emit() {
    this.dispatchEvent(new CustomEvent("dp-change", {
      bubbles: true,
      composed: true,
      detail: { subject: this.subject, mode: this.mode, backdrop: this.backdrop, loupe: this.loupeOn, loupeSize: this.loupeSize, squint: this.squintOn },
    }));
  }

  _sync() {
    const b = this._box;
    b.dataset.bd = this.backdrop;
    b.dataset.loupe = this.loupeOn ? "1" : "0";
    b.dataset.squint = this.squintOn ? "1" : "0";
    b.style.setProperty("--_squint", `${this.squintLevel}px`);
    this._range.value = String(this.squintLevel);
    const cur = { subject: this.subject, mode: this.mode, backdrop: this.backdrop, "loupe-size": String(this.loupeSize) };
    for (const seg of this.shadowRoot.querySelectorAll(".seg")) {
      const val = cur[seg.dataset.name];
      for (const r of seg.querySelectorAll("[role=radio]")) {
        const on = r.dataset.val === val;
        r.setAttribute("aria-checked", on ? "true" : "false");
        r.tabIndex = on ? 0 : -1;
      }
    }
    for (const sw of this.shadowRoot.querySelectorAll("[role=switch]")) {
      sw.setAttribute("aria-checked", (sw.dataset.sw === "loupe" ? this.loupeOn : this.squintOn) ? "true" : "false");
    }
    this._rows.fine.row.hidden = this.mode === "honest";
    this._rows.honest.row.hidden = this.mode === "fine";
    for (const v of ["fine", "honest"]) this._loupes[v].lp.hidden = this.mode === (v === "fine" ? "honest" : "fine");
  }

  /* ---------- 绘制 ---------- */
  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      if (this._ctrl) this._draw();
    });
  }

  _colors() {
    const bd = this.backdrop;
    if (bd === "invert") return { ink: "#ffffff", accent: "#ffffff" };
    const probe = this._probe || (this._probe = el("i"));
    if (!probe.isConnected) {
      probe.style.cssText = "position:absolute;width:0;height:0;visibility:hidden;color:var(--_accent)";
      this._box.appendChild(probe);
    }
    const accent = getComputedStyle(probe).color || "#2563eb";
    return { ink: bd === "dark" ? "#f4f4f5" : "#18181b", accent };
  }

  _raster(cv, n, subject, mode, cols, label) {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const W = Math.round(n * dpr);
    if (cv.width !== W) {
      cv.width = W;
      cv.height = W;
    }
    cv.style.width = `${n}px`;
    cv.style.height = `${n}px`;
    cv.setAttribute("aria-label", label);
    paint(cv.getContext("2d"), W, n, subject, mode, cols);
  }

  _draw() {
    const subject = this.subject;
    const cols = this._colors();
    const scratch = this._scratch || (this._scratch = document.createElement("canvas"));
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const cap = {};
    for (const v of ["fine", "honest"]) {
      const r = this._rows[v];
      const name = v === "fine" ? TEXT.fine : TEXT.honest;
      for (const c of r.cells) this._raster(c.cv, c.n, subject, v, cols, `${SUBJECTS[subject].label} ${c.n}px ${name}`);
      for (const t of r.tabs) this._raster(t.cv, t.n, subject, v, cols, `标签栏 ${t.n}px ${name}`);
      for (const t of r.titles) if (t) t.textContent = SUBJECTS[subject].tab;
      r.haze.replaceChildren();
      r.haze.append("糊灰像素占比 · ");
      SIZES.forEach((n, i) => {
        const m = measure(subject, v, n, scratch);
        const b = el("b", null, String(n));
        r.haze.append(b, ` ${m.gray}%`, i < SIZES.length - 1 ? "　" : "");
      });
    }
    // 放大镜（1× 逻辑像素）
    const N = this.loupeSize;
    const scale = Math.floor(132 / N);
    this._loupeWrap.style.setProperty("--_cell", `${scale}px`);
    for (const v of ["fine", "honest"]) {
      const L = this._loupes[v];
      L.cv.width = N;
      L.cv.height = N;
      L.cv.style.width = `${N * scale}px`;
      L.cv.style.height = `${N * scale}px`;
      L.cv.setAttribute("aria-label", `${N}×${N} 像素放大，${v === "fine" ? TEXT.fine : TEXT.honest}`);
      paint(L.cv.getContext("2d"), N, N, subject, v, cols);
      const m = measure(subject, v, N, scratch);
      cap[v] = { ...m, px: minStrokePx(v, N) };
      L.g.style.width = `${m.gray}%`;
      L.s.style.width = `${m.solid}%`;
      L.cap.replaceChildren(`最细笔画 `, el("b", null, `${cap[v].px.toFixed(2)}px`), ` · 糊灰 `, el("b", null, `${m.gray}%`), ` · 实心 `, el("b", null, `${m.solid}%`));
    }
    const f = cap.fine;
    const h = cap.honest;
    const lead = `${N}px 下（设备像素比 ${dpr}）：`;
    let text;
    if (this.mode === "fine") text = `${lead}细线稿最细笔画只有 ${f.px.toFixed(2)}px，${f.gray}% 的着墨像素是半透明灰边，远看糊成一团。`;
    else if (this.mode === "honest") text = `${lead}减笔版笔画 ${h.px.toFixed(2)}px，${h.solid}% 的着墨像素是实心，糊灰只剩 ${h.gray}%。`;
    else text = `${lead}细线稿最细笔画 ${f.px.toFixed(2)}px、糊灰 ${f.gray}%；减笔版笔画 ${h.px.toFixed(2)}px、糊灰降到 ${h.gray}%，实心 ${h.solid}%。`;
    this._verdict.textContent = text;
  }
}

if (!customElements.get("dp-icon-scale-honesty")) customElements.define("dp-icon-scale-honesty", DpIconScaleHonesty);
