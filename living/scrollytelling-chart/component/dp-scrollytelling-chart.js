// <dp-scrollytelling-chart> — 滚动叙事绑定图表（零依赖原生 Web Component）
// 灵感：数据叙事类网站常见的「左文右图、图表吸顶、随章节变形」写法。
// 只吸收「章节驱动同一批圆点连续重排」这一做法，代码、数据、版式与文案全部原创自写。

const NS = "http://www.w3.org/2000/svg";
const STEPS = 4;
const NB = 12; // 直方图分箱数，覆盖 -3σ 到 +3σ，±2σ 恰落在分箱边界

const I18N = {
  zh: {
    region: "图表叙事：向下滚动阅读四个章节，右侧圆点会随章节重排",
    nav: "章节步骤",
    stepLabel: "第 {i} 步：{t}",
    cats: ["老城", "新区", "校园", "园区"],
    xLabel: "每周开放时长（小时）",
    yLabel: "月借阅量（本）",
    resid: "偏离趋势线的距离（σ）",
    outlier: "离群",
    chart: "48 个样本随章节重排的散点图",
    sample: "{cat} · 每周开放 {x} 小时 · 月借阅 {y} 本 · 偏离趋势 {z}σ",
    table: "样本数据表",
    th: ["编号", "类型", "每周开放时长（小时）", "月借阅量（本）", "偏离趋势线（σ）", "是否离群"],
    yes: "是",
    no: "否",
    steps: [
      {
        title: "先把 {n} 个图书角摊开",
        body: "每个圆点是一个社区图书角。现在它们没有顺序，只是一团散开的点。",
        caption: "{n} 个样本，尚未分类",
      },
      {
        title: "按街区类型聚成四堆",
        body: "还是这批圆点，按所在街区分进{cats}四组，颜色跟着换上。",
        caption: "颜色代表街区类型，圆点身份没有变",
      },
      {
        title: "开放越久，借阅越多",
        body: "把每个点放进坐标：横轴是每周开放时长，纵轴是月借阅量。相关系数 r = {r}，整体向右上走。",
        caption: "相关系数 r = {r}，斜线是拟合出的趋势线",
      },
      {
        title: "有几个点不听趋势的话",
        body: "把每个点到趋势线的距离叠成直方。偏离超过两个标准差的有 {out} 个，圈出来单独看。",
        caption: "{out} 个离群点偏离趋势线超过 2σ",
      },
    ],
  },
  en: {
    region: "Scrollytelling chart: scroll through four chapters and the dots on the right regroup",
    nav: "Story steps",
    stepLabel: "Step {i}: {t}",
    cats: ["Old town", "New district", "Campus", "Business park"],
    xLabel: "Open hours per week",
    yLabel: "Loans per month",
    resid: "Distance from trend line (σ)",
    outlier: "Outlier",
    chart: "Scatter of 48 samples regrouped by chapter",
    sample: "{cat} · {x} open hours/wk · {y} loans/mo · {z}σ from trend",
    table: "Sample data table",
    th: ["ID", "Type", "Open hours per week", "Loans per month", "Distance from trend (σ)", "Outlier"],
    yes: "Yes",
    no: "No",
    steps: [
      {
        title: "Spread out all {n} book nooks",
        body: "Each dot is one neighborhood book nook. For now they have no order, just a loose cloud.",
        caption: "{n} samples, not yet grouped",
      },
      {
        title: "Group them by district type",
        body: "Same dots, now sorted into {cats}. Colors switch on with the grouping.",
        caption: "Color is the district type; each dot keeps its identity",
      },
      {
        title: "Open longer, lend more",
        body: "Place each dot on axes: open hours across, monthly loans up. Correlation r = {r}, rising to the right.",
        caption: "Correlation r = {r}; sloped line is the fitted trend",
      },
      {
        title: "A few dots ignore the trend",
        body: "Stack each dot's distance from the trend line into a histogram. {out} sit beyond two standard deviations, so we circle them.",
        caption: "{out} outliers sit beyond 2σ from the trend line",
      },
    ],
  },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r) {
  const u = Math.max(r(), 1e-6);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const OUTLIER_SIGN = { 5: 1, 22: -1, 37: 1 };

export function defaultPoints() {
  const r = rng(20270);
  const mx = [3.2, 5.9, 4.4, 7.6];
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const c = i % 4;
    const x = clamp(mx[c] + gauss(r) * 1.05, 0.6, 9.6);
    const noise = clamp(gauss(r), -1.8, 1.8) * 5;
    let y = 12 + 6.2 * x + noise;
    if (Object.hasOwn(OUTLIER_SIGN, i)) y = 12 + 6.2 * x + OUTLIER_SIGN[i] * 17.5;
    pts.push({ c, x: Math.round(x * 10) / 10, y: Math.round(clamp(y, 3, 96)) });
  }
  return pts;
}

export function analyze(raw) {
  const n = raw.length;
  const mx = raw.reduce((s, p) => s + p.x, 0) / n;
  const my = raw.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of raw) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  const slope = sxx ? sxy / sxx : 0;
  const icpt = my - slope * mx;
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const res = raw.map((p) => p.y - (icpt + slope * p.x));
  const sd = Math.sqrt(res.reduce((s, v) => s + v * v, 0) / n) || 1;
  const pts = raw.map((p, i) => {
    const z = res[i] / sd;
    return { ...p, z, out: Math.abs(z) >= 2, bin: clamp(Math.floor((z + 3) / (6 / NB)), 0, NB - 1) };
  });
  return { pts, slope, icpt, r, sd, outCount: pts.filter((p) => p.out).length };
}

const CSS = `
:host {
  display: block;
  max-width: 100%;
  --_bg: var(--dp-surface, #ffffff);
  --_bg2: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 12px);
  --_font: var(--dp-font, system-ui, -apple-system, "Segoe UI", sans-serif);
  --_c2: #12957f;
  --_c3: #c58a00;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #18181b);
  --_bg2: var(--dp-surface-subtle, #222226);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #6ea0ff);
  --_line: var(--dp-line, rgba(244, 244, 245, 0.14));
  --_c2: #3ccfb4;
  --_c3: #f0c24a;
}
*, *::before, *::after { box-sizing: border-box; }
.frame {
  container-type: inline-size;
  background: var(--_bg);
  color: var(--_ink);
  font-family: var(--_font);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  overflow: clip;
}
.scroller {
  --_h: var(--_hset, 540px);
  --_figh: 290px;
  height: var(--_h);
  overflow-x: hidden;
  overflow-y: auto;
  position: relative;
  scrollbar-width: thin;
}
.scroller:focus-visible { outline: 2px solid var(--_accent); outline-offset: -2px; }
.track {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
}
.steps {
  grid-column: 1;
  grid-row: 1;
  padding: calc(var(--_h) * 0.19) 20px calc(var(--_h) * 0.19) 22px;
  min-width: 0;
}
.step {
  min-height: calc(var(--_h) * 0.62);
  display: flex;
  align-items: center;
  cursor: pointer;
}
.card {
  width: 100%;
  padding: 14px 16px 16px;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.75);
  opacity: 0.5;
  transform: translateX(-6px);
  transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1), border-color 320ms cubic-bezier(0.22, 1, 0.36, 1);
}
.step.on .card {
  opacity: 1;
  transform: translateX(0);
  border-color: color-mix(in srgb, var(--_accent) 60%, var(--_line));
}
.card .eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  color: var(--_accent);
}
.card h3 {
  margin: 0 0 6px;
  font-size: 17px;
  line-height: 1.3;
  font-weight: 650;
  color: var(--_ink);
}
.card p {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--_muted);
}
.figure {
  grid-column: 2;
  grid-row: 1;
  position: sticky;
  top: 0;
  align-self: start;
  height: var(--_h);
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 10px;
  background: var(--_bg2);
  border-left: 1px solid var(--_line);
  z-index: 2;
}
.nav { display: flex; align-items: center; gap: 0; flex: none; }
.pip {
  position: relative;
  width: 28px;
  height: 28px;
  flex: none;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--_line);
  background: var(--_bg);
  color: var(--_muted);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background-color 200ms cubic-bezier(0.22, 1, 0.36, 1), color 200ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}
.pip[aria-current="step"] {
  background: var(--_accent);
  border-color: var(--_accent);
  color: var(--_bg);
}
.pip:active { transform: scale(0.94); }
.pip:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.bar {
  flex: 0 1 28px;
  min-width: 10px;
  height: 2px;
  background: var(--_line);
  transition: background-color 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bar.done { background: var(--_accent); }
@media (hover: hover) and (pointer: fine) {
  .pip:hover { border-color: var(--_accent); color: var(--_ink); }
  .pip[aria-current="step"]:hover { color: var(--_bg); }
  .step:hover .card { border-color: color-mix(in srgb, var(--_accent) 40%, var(--_line)); }
}
.plot { position: relative; flex: 1 1 0; min-height: 0; }
svg.chart { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }
.legend {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  min-height: 18px;
  font-size: 12px;
  color: var(--_muted);
  opacity: 0;
  transition: opacity 300ms cubic-bezier(0.22, 1, 0.36, 1);
}
.legend.show { opacity: 1; }
.chip { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.chip i { width: 8px; height: 8px; border-radius: 50%; display: block; flex: none; }
.readout {
  flex: none;
  min-height: 1.4em;
  font-size: 12px;
  line-height: 1.4;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.k0 { --_k: var(--_accent); }
.k1 { --_k: var(--_ink); }
.k2 { --_k: var(--_c2); }
.k3 { --_k: var(--_c3); }
.chip i { background: var(--_k); }

.ov { opacity: 0; pointer-events: none; transition: opacity 240ms cubic-bezier(0.22, 1, 0.36, 1); }
svg.chart[data-step="1"] .l-clusters,
svg.chart[data-step="2"] .l-scatter,
svg.chart[data-step="3"] .l-hist { opacity: 1; transition-delay: 450ms; }
.t-lab { font-size: 11px; fill: var(--_muted); }
.t-cat { font-size: 12px; font-weight: 600; fill: var(--_ink); }
.ax { stroke: var(--_muted); stroke-opacity: 0.55; stroke-width: 1; fill: none; }
.grid { stroke: var(--_line); stroke-width: 1; fill: none; }
.trend {
  stroke: var(--_accent);
  stroke-width: 2;
  stroke-linecap: round;
  fill: none;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1);
}
svg.chart[data-step="2"] .trend { stroke-dashoffset: 0; transition-delay: 900ms; }
.zone { fill: color-mix(in srgb, var(--_accent) 10%, transparent); }
.thr { stroke: var(--_accent); stroke-width: 1; stroke-dasharray: 3 3; fill: none; }
.t-out { font-size: 11px; font-weight: 600; fill: var(--_accent); }

.dot {
  transition: transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--i) * 9ms);
}
.pt {
  fill: var(--_muted);
  stroke: var(--_bg2);
  stroke-width: 1;
  transition: fill 500ms cubic-bezier(0.22, 1, 0.36, 1);
}
svg.chart:not([data-step="0"]) .dot.c0 .pt { fill: var(--_accent); }
svg.chart:not([data-step="0"]) .dot.c1 .pt { fill: var(--_ink); }
svg.chart:not([data-step="0"]) .dot.c2 .pt { fill: var(--_c2); }
svg.chart:not([data-step="0"]) .dot.c3 .pt { fill: var(--_c3); }
.dot.hot .pt { stroke: var(--_ink); stroke-width: 2; }
.ring {
  fill: none;
  stroke: var(--_ink);
  stroke-width: 1.5;
  stroke-dasharray: 3 2;
  opacity: 0;
  transform: scale(0.85);
  transform-box: fill-box;
  transform-origin: center;
  transition: opacity 300ms cubic-bezier(0.22, 1, 0.36, 1), transform 400ms cubic-bezier(0.22, 1, 0.36, 1);
}
svg.chart[data-step="3"] .dot.out .ring { opacity: 1; transform: scale(1); transition-delay: 1100ms; }
@keyframes drift {
  0% { transform: translate(0, 0); }
  50% { transform: translate(var(--dx), var(--dy)); }
  100% { transform: translate(0, 0); }
}
svg.chart[data-step="0"] .pt {
  animation: drift 5.2s cubic-bezier(0.45, 0, 0.55, 1) infinite;
  animation-delay: calc(var(--i) * -230ms);
}
svg.chart.nt *, svg.chart.nt { transition: none !important; }

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  clip-path: inset(50%);
  white-space: nowrap;
}

@container (max-width: 620px) {
  .scroller { --_h: var(--_hset, 560px); }
  .track { display: flex; flex-direction: column; }
  .figure {
    order: -1;
    align-self: stretch;
    width: 100%;
    height: var(--_figh);
    border-left: 0;
    border-bottom: 1px solid var(--_line);
    padding: 10px 12px 8px;
    gap: 6px;
  }
  .steps { padding: 14px 14px calc((var(--_h) - var(--_figh)) * 0.35) 14px; }
  .step { min-height: calc((var(--_h) - var(--_figh)) * 0.78); }
  .card { transform: none; padding: 12px 14px 14px; }
  .card h3 { font-size: 16px; }
  .card p { font-size: 13.5px; line-height: 1.55; }
}
@media (pointer: coarse) {
  .pip { width: 34px; height: 34px; }
}
@media (prefers-reduced-motion: reduce) {
  .dot, .pt, .card, .pip, .bar, .trend, .ring, .ov, .legend { transition-duration: 1ms !important; transition-delay: 0s !important; }
  svg.chart[data-step="0"] .pt { animation: none; }
}
:host([reduced-motion]) .dot,
:host([reduced-motion]) .pt,
:host([reduced-motion]) .card,
:host([reduced-motion]) .pip,
:host([reduced-motion]) .bar,
:host([reduced-motion]) .trend,
:host([reduced-motion]) .ring,
:host([reduced-motion]) .ov,
:host([reduced-motion]) .legend { transition-duration: 1ms !important; transition-delay: 0s !important; }
:host([reduced-motion]) svg.chart[data-step="0"] .pt { animation: none; }
`;

function fmt(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(vars, k) ? String(vars[k]) : m));
}

function S(name, attrs, text) {
  const e = document.createElementNS(NS, name);
  if (attrs) for (const k of Object.keys(attrs)) e.setAttribute(k, String(attrs[k]));
  if (text != null) e.textContent = text;
  return e;
}

class DpScrollytellingChart extends HTMLElement {
  static get observedAttributes() {
    return ["step", "lang", "height"];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._built = false;
    this._connected = false;
    this._step = 0;
    this._lang = "zh";
    this._over = null;
    this._an = analyze(defaultPoints());
    this._size = { w: 0, h: 0 };
    this._pos = null;
    this._ac = null;
    this._ro = null;
    this._raf0 = 0;
    this._rafA = 0;
    this._rafS = 0;
    this._lockT = 0;
    this._lockUntil = 0;
    this._reflect = false;
    this._hot = -1;
    this._announce = false;
    if (this._svg) this._svg.classList.remove("nt");
  }

  // ---------- 公共 API ----------
  get step() {
    return this._step;
  }
  set step(v) {
    this.goTo(Number(v));
  }
  next() {
    this.goTo(this._step + 1);
  }
  prev() {
    this.goTo(this._step - 1);
  }
  get stats() {
    const a = this._an;
    return { n: a.pts.length, r: a.r, outliers: a.outCount };
  }
  set story(v) {
    this._over = v && typeof v === "object" ? v : null;
    if (this._built) this._refreshText();
  }
  set points(list) {
    if (!Array.isArray(list)) return;
    const ok = list
      .filter((p) => p && Number.isFinite(+p.x) && Number.isFinite(+p.y))
      .map((p) => ({ c: clamp(Math.round(+p.c) || 0, 0, 3), x: +p.x, y: +p.y }));
    if (ok.length < 8) return;
    this._an = analyze(ok);
    if (this._built) {
      this._buildDots();
      this._refreshText();
    }
  }

  // ---------- 生命周期 ----------
  connectedCallback() {
    if (this._connected) return;
    this._connected = true;
    this._lang = this.getAttribute("lang") === "en" ? "en" : "zh";
    this._step = this._parseStep(this.getAttribute("step"));
    if (!this._built) this._build();
    this._applyHeight();
    this._refreshText();
    this._ac = new AbortController();
    this._bind(this._ac.signal);
    this._size = { w: 0, h: 0 };
    this._ro = new ResizeObserver(() => this._measure(false));
    this._ro.observe(this._plot);
    this._ro.observe(this._frame);
    this._announce = false;
    this._raf0 = requestAnimationFrame(() => {
      this._raf0 = 0;
      if (!this._connected) return;
      this._measure(true);
      this._paint();
      this._scrollToStep(this._step, true);
      this._announce = true;
    });
  }

  disconnectedCallback() {
    this._connected = false;
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    if (this._raf0) cancelAnimationFrame(this._raf0);
    this._raf0 = 0;
    if (this._rafA) cancelAnimationFrame(this._rafA);
    this._rafA = 0;
    if (this._rafS) cancelAnimationFrame(this._rafS);
    this._rafS = 0;
    if (this._lockT) clearTimeout(this._lockT);
    this._lockT = 0;
    this._lockUntil = 0;
    this._hot = -1;
    this._announce = false;
    if (this._svg) this._svg.classList.remove("nt");
  }

  attributeChangedCallback(name, oldV, newV) {
    if (oldV === newV) return;
    if (name === "lang") {
      this._lang = newV === "en" ? "en" : "zh";
      if (this._built) this._refreshText();
    } else if (name === "height") {
      if (this._built) this._applyHeight();
    } else if (name === "step") {
      if (this._reflect) return;
      const i = this._parseStep(newV);
      if (this._connected && this._built) this.goTo(i);
      else this._step = i;
    }
  }

  // ---------- 构建 ----------
  _parseStep(v) {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? clamp(n, 0, STEPS - 1) : 0;
  }

  _build() {
    this._built = true;
    const style = document.createElement("style");
    style.textContent = CSS;
    const frame = document.createElement("div");
    frame.className = "frame";
    frame.innerHTML = `
      <div class="scroller" tabindex="0" role="region">
        <div class="track">
          <div class="steps"></div>
          <div class="figure">
            <div class="nav" role="group"></div>
            <div class="plot"><svg class="chart" role="img"></svg></div>
            <div class="legend" aria-hidden="true"></div>
            <div class="readout"></div>
          </div>
        </div>
      </div>
      <div class="sr" aria-live="polite" data-live></div>
      <div class="sr" data-table></div>`;
    this._root.append(style, frame);
    const q = (s) => frame.querySelector(s);
    this._frame = frame;
    this._scroller = q(".scroller");
    this._track = q(".track");
    this._stepsBox = q(".steps");
    this._figure = q(".figure");
    this._nav = q(".nav");
    this._plot = q(".plot");
    this._svg = q("svg.chart");
    this._legend = q(".legend");
    this._readout = q(".readout");
    this._live = q("[data-live]");
    this._tableBox = q("[data-table]");

    this._stepEls = [];
    this._cardEls = [];
    this._pips = [];
    this._bars = [];
    for (let i = 0; i < STEPS; i++) {
      const step = document.createElement("section");
      step.className = "step";
      step.dataset.i = String(i);
      const card = document.createElement("div");
      card.className = "card";
      const eb = document.createElement("p");
      eb.className = "eyebrow";
      const h = document.createElement("h3");
      const p = document.createElement("p");
      p.className = "body";
      card.append(eb, h, p);
      step.append(card);
      this._stepsBox.append(step);
      this._stepEls.push(step);
      this._cardEls.push({ eb, h, p });

      if (i > 0) {
        const bar = document.createElement("span");
        bar.className = "bar";
        this._nav.append(bar);
        this._bars.push(bar);
      }
      const pip = document.createElement("button");
      pip.type = "button";
      pip.className = "pip";
      pip.dataset.i = String(i);
      pip.textContent = String(i + 1);
      this._nav.append(pip);
      this._pips.push(pip);
    }

    // 图层：顺序决定叠放，圆点最上
    this._svg.append(S("g", { class: "ov l-clusters" }), S("g", { class: "ov l-scatter" }), S("g", { class: "ov l-hist" }), S("g", { class: "l-dots" }));
    this._gClusters = this._svg.querySelector(".l-clusters");
    this._gScatter = this._svg.querySelector(".l-scatter");
    this._gHist = this._svg.querySelector(".l-hist");
    this._gDots = this._svg.querySelector(".l-dots");
    this._svg.dataset.step = "0";
    this._buildDots();
  }

  _buildDots() {
    this._gDots.textContent = "";
    this._dots = [];
    const r = rng(991);
    this._an.pts.forEach((p, i) => {
      const g = S("g", { class: `dot c${p.c}${p.out ? " out" : ""}`, "data-i": i });
      g.style.setProperty("--i", String(i));
      g.style.setProperty("--dx", `${((r() - 0.5) * 7).toFixed(1)}px`);
      g.style.setProperty("--dy", `${((r() - 0.5) * 7).toFixed(1)}px`);
      const ring = S("circle", { class: "ring", r: 8 });
      const pt = S("circle", { class: "pt", r: 4 });
      g.append(ring, pt);
      this._gDots.append(g);
      this._dots.push({ g, ring, pt, gu: gauss(r), gv: gauss(r) });
    });
    this._pos = null;
    if (this._size.w) this._measure(true);
  }

  _bind(signal) {
    this._scroller.addEventListener("scroll", () => this._onScroll(), { passive: true, signal });
    this._nav.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest?.(".pip");
        if (b) this.goTo(+b.dataset.i);
      },
      { signal }
    );
    this._nav.addEventListener(
      "keydown",
      (e) => {
        const k = e.key;
        let to = -1;
        if (k === "ArrowRight" || k === "ArrowDown") to = this._step + 1;
        else if (k === "ArrowLeft" || k === "ArrowUp") to = this._step - 1;
        else if (k === "Home") to = 0;
        else if (k === "End") to = STEPS - 1;
        if (to < 0) return;
        e.preventDefault();
        to = clamp(to, 0, STEPS - 1);
        this.goTo(to);
        this._pips[to].focus();
      },
      { signal }
    );
    this._stepsBox.addEventListener(
      "click",
      (e) => {
        const s = e.target.closest?.(".step");
        if (s) this.goTo(+s.dataset.i);
      },
      { signal }
    );
    this._svg.addEventListener(
      "pointerover",
      (e) => {
        const g = e.target.closest?.(".dot");
        if (g) this._setHot(+g.dataset.i);
      },
      { signal }
    );
    this._svg.addEventListener("pointerleave", () => this._setHot(-1), { signal });
  }

  // ---------- 文案 ----------
  _dict() {
    const base = Object.hasOwn(I18N, this._lang) ? I18N[this._lang] : I18N.zh;
    const o = this._over;
    if (!o) return base;
    const d = { ...base, ...o };
    if (Array.isArray(o.cats)) d.cats = base.cats.map((c, i) => String(o.cats[i] ?? c));
    if (Array.isArray(o.steps)) d.steps = base.steps.map((s, i) => ({ ...s, ...(o.steps[i] || {}) }));
    return d;
  }

  _vars(d) {
    const a = this._an;
    return { n: a.pts.length, r: a.r.toFixed(2), out: a.outCount, cats: d.cats.join(this._lang === "en" ? ", " : "、") };
  }

  _refreshText() {
    const d = this._dict();
    const v = this._vars(d);
    this._scroller.setAttribute("aria-label", d.region);
    this._nav.setAttribute("aria-label", d.nav);
    this._svg.setAttribute("aria-label", d.chart);
    this._cardEls.forEach((c, i) => {
      const s = d.steps[i];
      c.eb.textContent = `0${i + 1} / 0${STEPS}`;
      c.h.textContent = fmt(s.title, v);
      c.p.textContent = fmt(s.body, v);
      this._pips[i].setAttribute("aria-label", fmt(d.stepLabel, { i: i + 1, t: fmt(s.title, v) }));
    });
    this._legend.textContent = "";
    d.cats.forEach((name, k) => {
      const chip = document.createElement("span");
      chip.className = `chip k${k}`;
      const dot = document.createElement("i");
      chip.append(dot, document.createTextNode(name));
      this._legend.append(chip);
    });
    this._buildTable(d);
    if (this._size.w) this._measure(true);
    this._paintText();
  }

  _buildTable(d) {
    const t = document.createElement("table");
    const cap = document.createElement("caption");
    cap.textContent = d.table;
    t.append(cap);
    const head = document.createElement("tr");
    for (const h of d.th) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = h;
      head.append(th);
    }
    t.append(head);
    this._an.pts.forEach((p, i) => {
      const tr = document.createElement("tr");
      const cells = [String(i + 1), d.cats[p.c], p.x.toFixed(1), String(Math.round(p.y)), p.z.toFixed(1), p.out ? d.yes : d.no];
      for (const c of cells) {
        const td = document.createElement("td");
        td.textContent = c;
        tr.append(td);
      }
      t.append(tr);
    });
    this._tableBox.textContent = "";
    this._tableBox.append(t);
  }

  _applyHeight() {
    const h = parseInt(this.getAttribute("height"), 10);
    if (Number.isFinite(h) && h >= 360) this._scroller.style.setProperty("--_hset", `${Math.min(h, 1200)}px`);
    else this._scroller.style.removeProperty("--_hset");
  }

  // ---------- 几何布局 ----------
  _measure(force) {
    if (!this._built || !this._plot) return;
    const rc = this._plot.getBoundingClientRect();
    const w = Math.round(rc.width);
    const h = Math.round(rc.height);
    if (w < 40 || h < 40) return;
    if (!force && w === this._size.w && h === this._size.h) return;
    this._size = { w, h };
    this._svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    this._svg.classList.add("nt");
    this._layout(w, h);
    this._overlay();
    this._applyPositions();
    if (this._rafA) cancelAnimationFrame(this._rafA);
    this._rafA = requestAnimationFrame(() => {
      if (!this._connected) {
        this._rafA = 0;
        return;
      }
      this._rafA = requestAnimationFrame(() => {
        this._rafA = 0;
        if (this._connected) this._svg.classList.remove("nt");
      });
    });
  }

  _layout(w, h) {
    const pts = this._an.pts;
    const n = pts.length;
    const m = { l: w < 300 ? 34 : 40, r: w < 300 ? 10 : 14, t: 18, b: 36 };
    const pw = Math.max(40, w - m.l - m.r);
    const ph = Math.max(40, h - m.t - m.b);

    const counts = new Array(NB).fill(0);
    const perCat = [0, 0, 0, 0];
    for (const p of pts) {
      counts[p.bin]++;
      perCat[p.c]++;
    }
    const maxCount = Math.max(...counts);
    const perMax = Math.max(...perCat);

    const R = Math.max(14, Math.min(pw / 4 - 8, (ph * 0.52 - 22) / 2));
    const sq = Math.sqrt(Math.max(perMax - 0.5, 1));
    const rCluster = (R - 0.8 * sq) / (2 * sq + 1);
    const rHist = ((ph - 24) / maxCount - 0.8) / 2;
    const rad = clamp(Math.min(Math.min(pw, ph) / 30, rCluster, rHist), 2.6, 6.5);

    const xMax = Math.max(2, Math.ceil(Math.max(...pts.map((p) => p.x)) / 2) * 2);
    const yMax = Math.max(20, Math.ceil(Math.max(...pts.map((p) => p.y)) / 20) * 20);
    const sx = (x) => m.l + (x / xMax) * pw;
    const sy = (y) => m.t + ph - (y / yMax) * ph;
    const zx = (z) => m.l + (pw * (z + 3)) / 6;

    const pos = [[], [], [], []];
    // 0 混沌：以画面中心为核的高斯星团
    pts.forEach((p, i) => {
      const d = this._dots[i];
      pos[0].push({
        x: clamp(m.l + pw * 0.5 + d.gu * pw * 0.19, m.l + rad, m.l + pw - rad),
        y: clamp(m.t + ph * 0.5 + d.gv * ph * 0.2, m.t + rad, m.t + ph - rad),
      });
    });
    // 1 聚簇：每类一个向日葵螺旋，2×2 排布
    const centers = [
      [m.l + pw * 0.25, m.t + ph * 0.28],
      [m.l + pw * 0.75, m.t + ph * 0.28],
      [m.l + pw * 0.25, m.t + ph * 0.8],
      [m.l + pw * 0.75, m.t + ph * 0.8],
    ];
    const rank = [0, 0, 0, 0];
    const spacing = 2 * rad + 0.8;
    pts.forEach((p) => {
      const j = rank[p.c]++;
      const a = j * 2.399963;
      const rr = spacing * Math.sqrt(j + 0.5);
      pos[1].push({ x: centers[p.c][0] + rr * Math.cos(a), y: centers[p.c][1] + rr * Math.sin(a) });
    });
    // 2 散点
    pts.forEach((p) => pos[2].push({ x: sx(p.x), y: sy(p.y) }));
    // 3 直方：按偏离距离分箱，箱内按类别排序后自下而上叠放
    const stacks = Array.from({ length: NB }, () => []);
    pts.forEach((p, i) => stacks[p.bin].push(i));
    const slot = 2 * rad + 0.8;
    const place = new Array(n);
    stacks.forEach((list, b) => {
      list.sort((a, c) => pts[a].c - pts[c].c || a - c);
      list.forEach((idx, k) => {
        place[idx] = { x: m.l + (pw * (b + 0.5)) / NB, y: m.t + ph - rad - 1 - k * slot };
      });
    });
    for (let i = 0; i < n; i++) pos[3].push(place[i]);

    this._pos = pos;
    this._geo = { m, pw, ph, rad, xMax, yMax, sx, sy, zx, centers, R, w, h };
  }

  _overlay() {
    const g = this._geo;
    const d = this._dict();
    const { m, pw, ph, xMax, yMax, sx, sy, zx } = g;
    const bottom = m.t + ph;
    for (const e of [this._gClusters, this._gScatter, this._gHist]) e.textContent = "";

    // 聚簇标签
    g.centers.forEach((c, k) => {
      const top = Math.max(c[1] - g.R - 6, m.t - 2);
      this._gClusters.append(S("text", { class: "t-cat", x: c[0], y: top, "text-anchor": "middle" }, d.cats[k]));
    });

    // 散点坐标
    for (const f of [0, 0.5, 1]) {
      const y = sy(yMax * f);
      if (f > 0) this._gScatter.append(S("line", { class: "grid", x1: m.l, x2: m.l + pw, y1: y, y2: y }));
      this._gScatter.append(S("text", { class: "t-lab", x: m.l - 6, y: y + 4, "text-anchor": "end" }, String(Math.round(yMax * f))));
      const x = sx(xMax * f);
      this._gScatter.append(S("text", { class: "t-lab", x, y: bottom + 14, "text-anchor": "middle" }, String(Math.round(xMax * f))));
    }
    this._gScatter.append(S("line", { class: "ax", x1: m.l, x2: m.l + pw, y1: bottom, y2: bottom }));
    this._gScatter.append(S("line", { class: "ax", x1: m.l, x2: m.l, y1: m.t, y2: bottom }));
    this._gScatter.append(S("text", { class: "t-lab", x: m.l + pw / 2, y: bottom + 30, "text-anchor": "middle" }, d.xLabel));
    this._gScatter.append(S("text", { class: "t-lab", x: 4, y: 9, "text-anchor": "start" }, d.yLabel));
    const a = this._an;
    if (a.slope > 0) {
      const x0 = Math.max(0, (0 - a.icpt) / a.slope);
      const x1 = Math.min(xMax, (yMax - a.icpt) / a.slope);
      this._gScatter.append(
        S("path", { class: "trend", pathLength: 1, d: `M${sx(x0).toFixed(1)} ${sy(a.icpt + a.slope * x0).toFixed(1)} L${sx(x1).toFixed(1)} ${sy(a.icpt + a.slope * x1).toFixed(1)}` })
      );
    }

    // 直方坐标：两侧 ±2σ 外的区域为离群带
    this._gHist.append(S("rect", { class: "zone", x: m.l, y: m.t, width: zx(-2) - m.l, height: ph }));
    this._gHist.append(S("rect", { class: "zone", x: zx(2), y: m.t, width: m.l + pw - zx(2), height: ph }));
    this._gHist.append(S("line", { class: "thr", x1: zx(-2), x2: zx(-2), y1: m.t, y2: bottom }));
    this._gHist.append(S("line", { class: "thr", x1: zx(2), x2: zx(2), y1: m.t, y2: bottom }));
    this._gHist.append(S("line", { class: "ax", x1: m.l, x2: m.l + pw, y1: bottom, y2: bottom }));
    for (const z of [-3, -2, 0, 2, 3]) {
      const label = z === 0 ? "0" : `${z > 0 ? "+" : "−"}${Math.abs(z)}`;
      this._gHist.append(S("text", { class: "t-lab", x: zx(z), y: bottom + 14, "text-anchor": "middle" }, label));
    }
    this._gHist.append(S("text", { class: "t-lab", x: m.l + pw / 2, y: bottom + 30, "text-anchor": "middle" }, d.resid));
    this._gHist.append(S("text", { class: "t-out", x: (m.l + zx(-2)) / 2, y: m.t + 11, "text-anchor": "middle" }, d.outlier));
    this._gHist.append(S("text", { class: "t-out", x: (zx(2) + m.l + pw) / 2, y: m.t + 11, "text-anchor": "middle" }, d.outlier));

    for (const dt of this._dots) {
      dt.pt.setAttribute("r", g.rad.toFixed(2));
      dt.ring.setAttribute("r", (g.rad + 3.5).toFixed(2));
    }
  }

  _applyPositions() {
    if (!this._pos) return;
    const P = this._pos[this._step];
    this._dots.forEach((d, i) => {
      d.g.style.transform = `translate(${P[i].x.toFixed(1)}px, ${P[i].y.toFixed(1)}px)`;
    });
  }

  // ---------- 状态 ----------
  _paint() {
    this._svg.dataset.step = String(this._step);
    this._applyPositions();
    this._stepEls.forEach((s, i) => s.classList.toggle("on", i === this._step));
    this._pips.forEach((p, i) => {
      if (i === this._step) p.setAttribute("aria-current", "step");
      else p.removeAttribute("aria-current");
    });
    this._bars.forEach((b, i) => b.classList.toggle("done", i < this._step));
    this._legend.classList.toggle("show", this._step > 0);
    this._paintText();
  }

  _paintText() {
    const d = this._dict();
    const v = this._vars(d);
    const s = d.steps[this._step];
    if (this._hot < 0) this._readout.textContent = fmt(s.caption, v);
    if (this._announce) this._live.textContent = `${fmt(s.title, v)}。${fmt(s.caption, v)}`;
  }

  _setHot(i) {
    if (this._hot >= 0 && this._dots[this._hot]) this._dots[this._hot].g.classList.remove("hot");
    this._hot = i;
    if (i < 0 || !this._dots[i]) {
      this._hot = -1;
      this._paintText();
      return;
    }
    this._dots[i].g.classList.add("hot");
    const d = this._dict();
    const p = this._an.pts[i];
    this._readout.textContent = fmt(d.sample, { cat: d.cats[p.c], x: p.x.toFixed(1), y: Math.round(p.y), z: `${p.z > 0 ? "+" : ""}${p.z.toFixed(1)}` });
  }

  _setStep(i) {
    i = clamp(i, 0, STEPS - 1);
    if (i === this._step && this._svg.dataset.step === String(i)) return;
    const changed = i !== this._step;
    this._step = i;
    this._paint();
    if (changed) {
      this._reflect = true;
      this.setAttribute("step", String(i));
      this._reflect = false;
      this.dispatchEvent(new CustomEvent("dp-step", { detail: { step: i, id: `s${i + 1}` }, bubbles: true, composed: true }));
    }
  }

  // ---------- 滚动 ----------
  _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  _isNarrow() {
    return this._figure.offsetWidth > this._track.clientWidth * 0.9;
  }

  _focusY() {
    const H = this._scroller.clientHeight;
    if (!this._isNarrow()) return H * 0.5;
    const fh = this._figure.offsetHeight;
    return fh + (H - fh) * 0.48;
  }

  _scrollToStep(i, instant) {
    const el = this._stepEls[i];
    if (!el) return;
    const sc = this._scroller;
    const center = el.offsetTop + el.offsetHeight / 2;
    const top = clamp(center - this._focusY(), 0, Math.max(0, sc.scrollHeight - sc.clientHeight));
    const quick = instant || this._reduced();
    this._lockUntil = performance.now() + (quick ? 80 : 950);
    if (this._lockT) clearTimeout(this._lockT);
    this._lockT = setTimeout(() => {
      this._lockT = 0;
      this._lockUntil = 0;
      if (this._connected) this._onScroll();
    }, quick ? 110 : 1000);
    sc.scrollTo({ top, behavior: quick ? "auto" : "smooth" });
  }

  goTo(i) {
    if (!Number.isFinite(i)) return;
    i = clamp(Math.round(i), 0, STEPS - 1);
    if (!this._connected || !this._built) {
      this._step = i;
      return;
    }
    this._setStep(i);
    this._scrollToStep(i, false);
  }

  _onScroll() {
    if (this._rafS) return;
    this._rafS = requestAnimationFrame(() => {
      this._rafS = 0;
      if (!this._connected) return;
      if (this._lockUntil && performance.now() < this._lockUntil) return;
      const sc = this._scroller;
      const st = sc.scrollTop;
      let idx = 0;
      if (st <= 1) idx = 0;
      else if (st + sc.clientHeight >= sc.scrollHeight - 2) idx = STEPS - 1;
      else {
        const f = st + this._focusY();
        let best = Infinity;
        this._stepEls.forEach((el, k) => {
          const dist = Math.abs(el.offsetTop + el.offsetHeight / 2 - f);
          if (dist < best) {
            best = dist;
            idx = k;
          }
        });
      }
      this._setStep(idx);
    });
  }
}

if (!customElements.get("dp-scrollytelling-chart")) customElements.define("dp-scrollytelling-chart", DpScrollytellingChart);
export { DpScrollytellingChart };
