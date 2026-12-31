/**
 * <dp-glow-chart> — 发光折线 / 分层面积图表卡
 *
 * 改写自 legions-developer/evilcharts @ 4c2dd7c
 *   src/registry/charts/echarts-line-chart.tsx（发光层叠、入场 1000ms、悬停压暗）
 *   src/registry/blocks/echarts/b-payouts-echarts-line-chart.tsx（折线卡版式与配色）
 *   src/registry/blocks/echarts/b-latency-echarts-area-chart.tsx（面积卡版式与配色）
 *
 * MIT License
 * Copyright (c) 2026 Gurbinder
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

const STYLES = `
:host {
  display: block; width: 100%; max-width: 520px; min-width: 0;
  --c-bg: var(--dp-surface, #ffffff);
  --c-subtle: var(--dp-surface-subtle, #f7f7f7);
  --c-ink: var(--dp-ink, #171717);
  --c-muted: var(--dp-muted, #737373);
  --c-accent: var(--dp-accent, #f97316);
  --c-line: var(--dp-line, #e8e8e8);
  --c-radius: var(--dp-radius, 10px);
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  color: var(--c-ink); text-align: left;
  font-variant-numeric: tabular-nums;
}
:host([theme="dark"]) {
  --c-bg: var(--dp-surface, #0c0c0d);
  --c-subtle: var(--dp-surface-subtle, #161618);
  --c-ink: var(--dp-ink, #fafafa);
  --c-muted: var(--dp-muted, #9b9ba2);
  --c-accent: var(--dp-accent, #fb923c);
  --c-line: var(--dp-line, #262629);
}
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.card { background: var(--c-bg); border: 1px solid var(--c-line); border-radius: var(--c-radius); overflow: hidden; }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 8px 5px 12px; background: var(--c-subtle); border-bottom: 1px solid var(--c-line); }
.title { font: 500 11.5px/1.6 var(--dp-font, ui-monospace, "SF Mono", Menlo, "PingFang SC", monospace); color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
button:focus-visible, .plot:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; border-radius: 4px; }
.replay { width: 24px; height: 24px; display: grid; place-items: center; color: var(--c-muted); border-radius: 6px; transition: color .15s ease-out, transform .12s ease-out; }
.replay:active { transform: scale(.92); }
.body { padding: 16px 16px 8px; }
.legend { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); margin-bottom: 16px; }
.key { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 0 14px; border-left: 1px solid var(--c-line); text-align: left; min-width: 0; transition: opacity .2s ease-out; }
.key:first-child { border-left: 0; padding-left: 2px; }
.name { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; }
.sw { width: 8px; height: 8px; border-radius: 2px; flex: none; background: var(--s); }
.num { font-size: 20px; line-height: 1; font-weight: 500; letter-spacing: -.025em; }
.unit { font-size: 13px; font-weight: 300; color: var(--c-muted); margin-left: 3px; letter-spacing: 0; }
.plot { position: relative; height: 156px; touch-action: pan-y; cursor: crosshair; }
:host([type="area"]) .plot { height: 196px; }
svg { display: block; width: 100%; height: 100%; overflow: visible; }
svg text { font-size: 10px; fill: var(--c-muted); }
.grid { stroke: var(--c-line); stroke-width: 1; stroke-dasharray: 3 3; shape-rendering: crispEdges; }
.cursor { stroke: var(--c-line); stroke-width: 1; opacity: 0; }
.series { transition: opacity .2s ease-out; }
.stroke { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.glow { pointer-events: none; }
:host([theme="dark"]) .glow { mix-blend-mode: screen; }
.dot { opacity: 0; transition: opacity .12s ease-out; }
.dot.on { opacity: 1; }
.ping { transform-box: fill-box; transform-origin: center; animation: ping 1.2s cubic-bezier(0, 0, .2, 1) infinite; }
@keyframes ping { from { transform: scale(1); opacity: .6; } 75%, to { transform: scale(2.8); opacity: 0; } }
.tip { position: absolute; top: 0; left: 0; min-width: 124px; padding: 7px 10px 8px; border: 1px solid var(--c-line); border-radius: 8px; background: color-mix(in srgb, var(--c-bg) 72%, transparent); -webkit-backdrop-filter: blur(10px) saturate(1.4); backdrop-filter: blur(10px) saturate(1.4); box-shadow: 0 8px 24px rgba(0,0,0,.09); font-size: 11.5px; pointer-events: none; opacity: 0; transition: opacity .15s ease-out, transform .15s ease-out; white-space: nowrap; z-index: 2; }
.tip.on { opacity: 1; }
.tip b { display: block; font-weight: 500; margin-bottom: 3px; }
.tip div { display: flex; align-items: center; gap: 7px; line-height: 1.75; color: var(--c-muted); }
.tip em { margin-left: auto; padding-left: 14px; font: 500 11.5px var(--dp-font, ui-monospace, "SF Mono", Menlo, monospace); font-style: normal; color: var(--c-ink); }
.tip.focus em { color: var(--c-muted); }
.tip.focus .hot, .tip.focus .hot em { color: var(--c-ink); }
.stats { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 10px; }
.stat { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.value { font-size: 24px; line-height: 32px; font-weight: 600; letter-spacing: -.025em; }
.sub { font-size: 11px; color: var(--c-muted); }
.sub i { font-style: normal; font-weight: 500; color: #10b981; margin-right: 6px; }
.sub i.down { color: #ef4444; }
.rows { margin-top: 10px; }
.row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; font-size: 13px; }
.row + .row { border-top: 1px solid var(--c-line); }
.row span { color: var(--c-muted); }
.row strong { font-weight: 500; }
.live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (hover: hover) and (pointer: fine) {
  .replay:hover { color: var(--c-ink); }
  .key:hover .name { color: var(--c-accent); }
}
@media (max-width: 420px) {
  .legend { grid-template-columns: 1fr 1fr; gap: 12px 0; }
  .key:nth-child(odd) { border-left: 0; padding-left: 2px; }
  .value { font-size: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .ping { animation: none; opacity: 0; }
  * { transition-duration: 0s !important; }
}
:host([reduced-motion]) .ping { animation: none; opacity: 0; }
:host([reduced-motion]) * { transition-duration: 0s !important; }
`;

const REVEAL_MS = 1000;
// 光晕比线多扫出去的距离：线到头后让余光走完，收尾不跳亮
const TAIL = 90;
// 画布版原作用 shadowBlur 5/12/24/42 叠四层；SVG 里换成同色渐变描边的高斯模糊。
const GLOW = [
  { blur: 2.5, width: 3, opacity: 0.7 },
  { blur: 6, width: 5, opacity: 0.45 },
  { blur: 12, width: 8, opacity: 0.28 },
  { blur: 20, width: 12, opacity: 0.18 },
];
const FALLBACK = [
  { colors: ["#f97316", "#ec4899"], dark: ["#fb923c", "#f472b6"] },
  { colors: ["#0891b2", "#7c3aed"], dark: ["#22d3ee", "#a78bfa"] },
];
const DEMO = {
  labels: ["A", "B", "C", "D", "E", "F"],
  series: [{ label: "系列一", values: [32, 41, 38, 52, 49, 63] }, { label: "系列二", values: [58, 49, 53, 40, 37, 28] }],
};

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let uid = 0;

/* 颜色来自 data 属性，要写进 SVG 和内联样式：只收字面颜色值，挡掉注入和 var()/url() 这类间接取值 */
const isColor = (v) =>
  typeof v === "string" && /^[#a-z0-9\s.,%/+()-]+$/i.test(v) && !/--|(var|env|attr|if|url)\(/i.test(v) && CSS.supports("color", v);

function niceStep(max, ticks) {
  const raw = max / ticks || 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) * pow;
}

/** 直线，或单调三次插值（不会在数据点之间冲过头） */
function pathOf(pts, smooth) {
  if (!pts.length) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  if (!smooth || pts.length < 3) return d + pts.slice(1).map((p) => `L${p[0]},${p[1]}`).join("");
  const s = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => {
    if (i === 0) return s[0];
    if (i === pts.length - 1) return s[i - 1];
    return s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]);
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const h = (x1 - x0) / 3;
    d += `C${x0 + h},${y0 + m[i] * h} ${x1 - h},${y1 - m[i + 1] * h} ${x1},${y1}`;
  }
  return d;
}

export class DpGlowChart extends HTMLElement {
  static observedAttributes = ["type", "data", "heading", "unit", "axis-label", "theme", "reduced-motion", "glow"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._id = `gc${++uid}`;
    this._index = -1;
    this._hover = -1;
    this._selected = -1;
    this._progress = 1;
    this._width = 0;
  }

  get data() {
    if (this._data) return this._data;
    try {
      const d = JSON.parse(this.getAttribute("data"));
      if (d?.labels?.length && d?.series?.length) return d;
    } catch { /* 数据缺失或写错时显示占位数据 */ }
    return DEMO;
  }

  set data(value) {
    this._data = value;
    if (this.isConnected) { this._build(); this.replay(); }
  }

  get _still() {
    return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  connectedCallback() {
    this._build();
    this._ro = new ResizeObserver(() => {
      const w = this._plot.clientWidth;
      if (w && w !== this._width) { this._width = w; this._draw(); }
    });
    this._ro.observe(this._plot);
    // 进入视口才播入场，避免在屏幕外就放完了
    this._io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { this._io.disconnect(); this.replay(); }
    }, { threshold: 0.35 });
    this._progress = this._still ? 1 : 0;
    this._io.observe(this);
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    this._io?.disconnect();
    cancelAnimationFrame(this._raf);
  }

  attributeChangedCallback(name) {
    if (!this._plot) return;
    if (name === "data") this._data = null;
    if (name === "theme" || name === "glow") return this._draw();
    this._build();
    this.replay();
  }

  replay() {
    cancelAnimationFrame(this._raf);
    this._leave();
    if (this._still) { this._progress = 1; return this._clip(); }
    this._progress = 0;
    this._clip();
    let start;
    const tick = (now) => {
      start ??= now;
      // 原作入场为线性从左向右；progress 走满时光晕前沿已经越过右缘 TAIL
      this._progress = Math.min(1, (now - start) / REVEAL_MS / (1 + TAIL / (this._width || TAIL)));
      this._clip();
      if (this._progress < 1) this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _clip() {
    const line = this.shadowRoot.querySelector(".reveal");
    if (!line) return;
    const x = this._progress * (this._width + TAIL);
    line.setAttribute("width", 60 + x);
    // 线头要利落，用裁切；光晕和面积底色跟着渐隐，否则会露出一条竖直的硬边
    const [solid, fade] = this.shadowRoot.querySelectorAll(".soft rect");
    solid.setAttribute("width", Math.max(0, 60 + x - 34));
    fade.setAttribute("x", x - 34);
  }

  _colors(s, i) {
    const f = FALLBACK[i % FALLBACK.length];
    const dark = this.getAttribute("theme") === "dark";
    const fallback = dark ? f.dark : f.colors;
    const given = dark ? s.dark || s.colors : s.colors;
    const c = Array.isArray(given) && given.length ? given.map((v, k) => (isColor(v) ? v : fallback[k % fallback.length])) : fallback;
    return c.length > 1 ? c : [c[0], c[0]];
  }

  _build() {
    const d = this.data;
    const area = this.getAttribute("type") === "area";
    const unit = this.getAttribute("unit") || "";
    this._index = this._hover = this._selected = -1;
    const legend = area
      ? `<div class="legend" style="--n:${d.series.length}">${d.series.map((s, i) => `
          <button class="key" type="button" aria-pressed="false" data-i="${i}">
            <span class="name"><span class="sw"></span>${esc(s.label)}</span>
            <span class="num">${esc(s.values.at(-1))}<span class="unit">${esc(unit)}</span></span>
          </button>`).join("")}</div>`
      : "";
    const stats = d.stats?.length
      ? `<div class="stats">${d.stats.map((s, i) => `
          <div class="stat">
            <span class="name"><span class="sw" data-stat="${i}"></span>${esc(s.label)}</span>
            <span class="value">${esc(s.value)}</span>
            <span class="sub"><i class="${String(s.delta).startsWith("-") ? "down" : ""}">${esc(s.delta)}</i>${esc(s.sub)}</span>
          </div>`).join("")}</div>`
      : "";
    const rows = d.rows?.length
      ? `<div class="rows">${d.rows.map((r) => `<div class="row"><span>${esc(r.label)}</span><strong>${esc(r.value)}</strong></div>`).join("")}</div>`
      : "";
    const heading = this.getAttribute("heading") || "趋势";
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="bar"><span class="title">${esc(heading)}</span>
          <button class="replay" type="button" aria-label="重播入场动画"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" style="width:13px;height:13px"><path d="M13 8a5 5 0 1 1-1.6-3.7M11.8 1.8v2.8H9"/></svg></button>
        </div>
        <div class="body">
          ${legend}
          <div class="plot" tabindex="0" role="group" aria-label="${esc(heading)}图表，用左右方向键读取数值">
            <svg class="chart" aria-hidden="true"></svg>
            <div class="tip" aria-hidden="true"></div>
          </div>
          <div class="live" aria-live="polite"></div>
          ${stats}${rows}
        </div>
      </div>`;
    const root = this.shadowRoot;
    this._plot = root.querySelector(".plot");
    this._svg = root.querySelector(".chart");
    this._tip = root.querySelector(".tip");
    this._live = root.querySelector(".live");
    root.querySelector(".replay").addEventListener("click", () => this.replay());
    root.querySelectorAll(".key").forEach((k) => k.addEventListener("click", () => {
      const i = Number(k.dataset.i);
      this._selected = this._selected === i ? -1 : i;
      this._focus();
    }));
    const move = (e) => this._point(e);
    this._plot.addEventListener("pointermove", move);
    this._plot.addEventListener("pointerdown", move);
    this._plot.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") this._leave(); });
    this._plot.addEventListener("blur", () => this._leave());
    this._plot.addEventListener("keydown", (e) => {
      const n = this.data.labels.length;
      const at = { ArrowRight: Math.min(n - 1, this._index + 1), ArrowLeft: Math.max(0, this._index < 0 ? n - 1 : this._index - 1), Home: 0, End: n - 1 }[e.key];
      if (e.key === "Escape") return this._leave();
      if (at === undefined) return;
      e.preventDefault();
      this._show(at);
      this._live.textContent = `${this.data.labels[at]}：${this.data.series.map((s) => `${s.label} ${s.values[at]}${this.getAttribute("unit") || ""}`).join("，")}`;
    });
    // 重建后换了新的绘图区节点，尺寸观察要跟着换
    if (this._ro) { this._ro.disconnect(); this._ro.observe(this._plot); }
    if (this._width) { this._width = this._plot.clientWidth || this._width; this._draw(); }
  }

  _draw() {
    if (!this._width) return;
    const d = this.data;
    const area = this.getAttribute("type") === "area";
    const glow = this.getAttribute("glow") !== "off" && !area;
    const W = this._width;
    const H = this._plot.clientHeight;
    const axis = area ? this.getAttribute("axis-label") : null;
    const box = { l: 30, r: 6, t: 8, b: area ? (axis ? 34 : 20) : 8 };
    const n = d.labels.length;
    const max = Math.max(...d.series.flatMap((s) => s.values), 1);
    const step = niceStep(max, 7);
    const top = Math.ceil(max / step) * step;
    this._x = (i) => box.l + ((W - box.l - box.r) * i) / Math.max(1, n - 1);
    this._y = (v) => box.t + (H - box.t - box.b) * (1 - v / top);
    const id = this._id;
    const base = this._y(0);

    let grid = "";
    for (let v = 0; v <= top + step / 2; v += step) {
      const y = Math.round(this._y(v)) + 0.5;
      grid += `<line class="grid" x1="${box.l}" x2="${W - box.r}" y1="${y}" y2="${y}"/><text x="${box.l - 8}" y="${y + 3}" text-anchor="end">${+v.toFixed(2)}</text>`;
    }
    if (area) {
      const every = Math.max(1, Math.ceil(n / Math.floor((W - box.l) / 42)));
      d.labels.forEach((l, i) => {
        if (i % every === 0) grid += `<text x="${this._x(i)}" y="${base + 15}" text-anchor="middle">${esc(l)}</text>`;
      });
      if (axis) grid += `<text x="${(box.l + W - box.r) / 2}" y="${H - 2}" text-anchor="middle">${esc(axis)}</text>`;
    }

    let defs = `<clipPath id="${id}-clip"><rect class="reveal" x="-60" y="-80" height="${H + 160}" width="0"/></clipPath>`;
    if (glow) {
      GLOW.forEach((g, k) => {
        defs += `<filter id="${id}-b${k}" filterUnits="userSpaceOnUse" x="-80" y="-80" width="${W + 160}" height="${H + 160}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${g.blur}"/></filter>`;
      });
    }
    defs += `<linearGradient id="${id}-edge"><stop stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="${id}-soft" class="soft" maskUnits="userSpaceOnUse" x="-60" y="-80" width="${W + 180}" height="${H + 160}"><rect x="-60" y="-80" height="${H + 160}" fill="#fff"/><rect y="-80" width="56" height="${H + 160}" fill="url(#${id}-edge)"/></mask>`;
    let under = "";
    let body = "";
    let dots = "";
    // 面积图从最大的系列画起，小系列叠在上面
    d.series.forEach((s, i) => {
      const [a, b] = this._colors(s, i).map(esc);
      defs += `<linearGradient id="${id}-s${i}" gradientUnits="userSpaceOnUse" x1="${box.l}" x2="${W - box.r}" y1="0" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
      const pts = s.values.map((v, j) => [this._x(j), this._y(v)]);
      const path = pathOf(pts, !area);
      let g = "";
      if (area) {
        defs += `<linearGradient id="${id}-f${i}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${a}" stop-opacity=".16"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></linearGradient>`;
        g += `<path d="${path}L${this._x(n - 1)},${base}L${this._x(0)},${base}Z" fill="url(#${id}-f${i})"/>`;
      }
      if (glow) {
        g += GLOW.map((layer, k) => `<path class="stroke glow" d="${path}" stroke="url(#${id}-s${i})" stroke-width="${layer.width}" opacity="${layer.opacity}" filter="url(#${id}-b${k})"/>`).join("");
      }
      under += `<g class="series" data-i="${i}">${g}</g>`;
      body += `<g class="series" data-i="${i}"><path class="stroke" d="${path}" stroke="url(#${id}-s${i})" stroke-width="${area ? 1.5 : 2}"/></g>`;
      dots += `<g class="dot" data-i="${i}"><circle class="ping" r="4" fill="${a}"/><circle r="3.5" fill="${a}" stroke="var(--c-bg)" stroke-width="1.5"/></g>`;
    });

    this._svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    this._svg.innerHTML = `<defs>${defs}</defs>${grid}<line class="cursor" y1="${box.t}" y2="${base}"/><g mask="url(#${id}-soft)">${under}</g><g clip-path="url(#${id}-clip)">${body}</g>${dots}`;
    this.shadowRoot.querySelectorAll(".key .sw").forEach((el, i) => el.style.setProperty("--s", this._colors(d.series[i], i)[0]));
    this.shadowRoot.querySelectorAll("[data-stat]").forEach((el, i) => {
      const c = this._colors(d.series[0], 0);
      el.style.setProperty("--s", c[i % c.length]);
    });
    this._clip();
    this._focus();
    if (this._index >= 0) this._show(this._index);
  }

  _point(e) {
    const rect = this._plot.getBoundingClientRect();
    const scale = rect.width / this._width || 1;
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    const n = this.data.labels.length;
    const span = this._x(n - 1) - this._x(0) || 1;
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - this._x(0)) / span) * (n - 1))));
    // 指针贴近某条线（14px 内）时只点亮它
    let best = -1;
    let dist = 14;
    this.data.series.forEach((s, k) => {
      const gap = Math.abs(this._y(s.values[i]) - y);
      if (gap < dist) { dist = gap; best = k; }
    });
    this._hover = best;
    this._show(i);
  }

  _show(i) {
    this._index = i;
    const d = this.data;
    const unit = this.getAttribute("unit") || "";
    const x = this._x(i);
    const cursor = this._svg.querySelector(".cursor");
    if (!cursor) return;
    cursor.setAttribute("x1", x);
    cursor.setAttribute("x2", x);
    cursor.style.opacity = 1;
    this._svg.querySelectorAll(".dot").forEach((g, k) => {
      g.setAttribute("transform", `translate(${x} ${this._y(d.series[k].values[i])})`);
      g.classList.add("on");
    });
    this._tip.innerHTML = `<b>${esc(d.labels[i])}</b>` + d.series.map((s, k) =>
      `<div data-i="${k}"><span class="sw" style="--s:${esc(this._colors(s, k)[0])}"></span>${esc(s.label)}<em>${esc(s.values[i])}${esc(unit)}</em></div>`).join("");
    const tw = this._tip.offsetWidth;
    const th = this._tip.offsetHeight;
    const left = x + 14 + tw > this._width ? x - tw - 14 : x + 14;
    const mid = d.series.reduce((sum, s) => sum + this._y(s.values[i]), 0) / d.series.length;
    const y = Math.max(0, Math.min(this._plot.clientHeight - th, mid + 12));
    // 首次出现直接到位，之后才平滑跟随
    if (!this._tip.classList.contains("on")) {
      this._tip.style.transition = "none";
      this._tip.style.transform = `translate(${left}px, ${y}px)`;
      void this._tip.offsetWidth;
      this._tip.style.transition = "";
    }
    this._tip.style.transform = `translate(${left}px, ${y}px)`;
    this._tip.classList.add("on");
    this._focus();
  }

  _leave() {
    this._index = this._hover = -1;
    if (!this._svg) return;
    const cursor = this._svg.querySelector(".cursor");
    if (cursor) cursor.style.opacity = 0;
    this._svg.querySelectorAll(".dot").forEach((g) => g.classList.remove("on"));
    this._tip.classList.remove("on");
    this._focus();
  }

  _focus() {
    const on = this._hover >= 0 ? this._hover : this._selected;
    const dim = (el) => on >= 0 && Number(el.dataset.i) !== on;
    this.shadowRoot.querySelectorAll(".series, .dot.on").forEach((el) => { el.style.opacity = dim(el) ? 0.3 : ""; });
    // 提示框里只提亮当前行，其余数值保持可读
    this._tip.classList.toggle("focus", on >= 0);
    this._tip.querySelectorAll("div").forEach((el) => el.classList.toggle("hot", Number(el.dataset.i) === on));
    this.shadowRoot.querySelectorAll(".dot:not(.on)").forEach((el) => { el.style.opacity = ""; });
    this.shadowRoot.querySelectorAll(".key").forEach((el) => {
      el.style.opacity = this._selected >= 0 && Number(el.dataset.i) !== this._selected ? 0.4 : "";
      el.setAttribute("aria-pressed", String(Number(el.dataset.i) === this._selected));
    });
  }
}

if (!customElements.get("dp-glow-chart")) customElements.define("dp-glow-chart", DpGlowChart);
