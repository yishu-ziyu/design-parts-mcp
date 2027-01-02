/**
 * <dp-networth-sankey-card> — 月度收支流向与结余拆解卡
 *
 * 灵感来自 Refero 收录的 Monarch Money 财务流向看板界面（只取「收入来源 → 总池 → 支出与结余」这一类信息结构）。
 * 代码、示例数据、版式全部原创；零依赖原生 Web Component，Shadow DOM。
 *
 * 属性：sample（样本键，默认 regular / big / saving 三选一）/ currency（币种符号，默认 ¥）/ theme="dark" / reduced-motion
 * 属性对象：samples（自定义样本，见 README；3 个来源 + 2 项支出，结余 = 总收入 − 两项支出）
 * 方法：focusLink(index | null) 固定高亮某条流带（0-2 收入流入，3-5 总池流出）
 * 事件：dp-sample-change（detail.sample / label）、dp-focus（detail.index / name / amount / share / delta，取消时 detail 为 null）
 */

const SVGNS = "http://www.w3.org/2000/svg";

const DEFAULT_SAMPLES = [
  {
    key: "regular",
    label: "常规月",
    income: [["工资", 18000, 17500], ["副业", 3200, 3000], ["投资收益", 1300, 1200]],
    spend: [["固定支出", 9800, 9800], ["弹性消费", 6200, 6000]],
    saveName: "储蓄结余",
  },
  {
    key: "big",
    label: "大额支出月",
    income: [["工资", 18000, 18000], ["副业", 2400, 3200], ["投资收益", 900, 1300]],
    spend: [["固定支出", 10400, 9800], ["弹性消费", 9800, 6200]],
    saveName: "储蓄结余",
  },
  {
    key: "saving",
    label: "高储蓄月",
    income: [["工资", 18000, 18000], ["副业", 5600, 2400], ["投资收益", 2900, 900]],
    spend: [["固定支出", 9800, 10400], ["弹性消费", 4700, 9800]],
    saveName: "储蓄结余",
  },
];

const NF = new Intl.NumberFormat("en-US");
const money = (cur, n) => cur + NF.format(Math.round(Math.abs(n)));
const signed = (cur, n) => {
  const r = Math.round(n);
  return (r > 0 ? "+" : r < 0 ? "−" : "±") + cur + NF.format(Math.abs(r));
};
const pct = (n) => (Number.isFinite(n) ? n : 0).toFixed(1) + "%";
const num = (x) => (Number.isFinite(Number(x)) && Number(x) >= 0 ? Number(x) : NaN);
const clampText = (s, fallback) => {
  const t = String(s ?? "").trim().slice(0, 12);
  return t || fallback;
};

/** 把外部样本整理成内部模型；不合法的样本直接丢弃。 */
function normalize(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = {};
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const key = clampText(raw.key, "");
    if (!key || Object.hasOwn(seen, key)) continue;
    if (!Array.isArray(raw.income) || raw.income.length !== 3 || !Array.isArray(raw.spend) || raw.spend.length !== 2) continue;
    const inc = raw.income.map((r) => (Array.isArray(r) ? [clampText(r[0], "来源"), num(r[1]), num(r[2])] : [NaN, NaN, NaN]));
    const sp = raw.spend.map((r) => (Array.isArray(r) ? [clampText(r[0], "支出"), num(r[1]), num(r[2])] : [NaN, NaN, NaN]));
    const flat = [...inc, ...sp].flatMap((r) => [r[1], r[2]]);
    if (flat.some((x) => Number.isNaN(x))) continue;
    const total = inc[0][1] + inc[1][1] + inc[2][1];
    const prevTotal = inc[0][2] + inc[1][2] + inc[2][2];
    if (total <= 0) continue;
    const save = Math.max(0, total - sp[0][1] - sp[1][1]);
    const savePrev = Math.max(0, prevTotal - sp[0][2] - sp[1][2]);
    seen[key] = true;
    out.push({
      key,
      label: clampText(raw.label, key),
      inN: inc.map((r) => r[0]),
      outN: [sp[0][0], sp[1][0], clampText(raw.saveName, "储蓄结余")],
      vals: [inc[0][1], inc[1][1], inc[2][1], sp[0][1], sp[1][1], save],
      prev: [inc[0][2], inc[1][2], inc[2][2], sp[0][2], sp[1][2], savePrev],
      total,
      prevTotal,
    });
  }
  return out;
}

/** 可打断的数组补间：从当前值出发，朝新目标走 dur 毫秒。 */
class Tween {
  constructor(n, dur, ease) {
    this.cur = new Array(n).fill(0);
    this.from = this.cur.slice();
    this.to = this.cur.slice();
    this.t0 = 0;
    this.dur = dur;
    this.ease = ease;
    this.active = false;
  }
  set(to, now, snap) {
    this.to = to.slice();
    if (snap) {
      this.cur = to.slice();
      this.from = to.slice();
      this.active = false;
      return;
    }
    this.from = this.cur.slice();
    this.t0 = now;
    this.active = true;
  }
  step(now) {
    if (!this.active) return;
    let p = Math.max(0, (now - this.t0) / this.dur);
    if (p >= 1) {
      p = 1;
      this.active = false;
    }
    const e = this.ease(p);
    for (let i = 0; i < this.cur.length; i++) this.cur[i] = this.from[i] + (this.to[i] - this.from[i]) * e;
  }
}
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOut = (p) => 1 - Math.pow(1 - p, 3);

const STYLES = `
:host {
  display: block; width: 100%; max-width: 620px; min-width: 0; container-type: inline-size;
  --bg: var(--dp-surface, #ffffff);
  --wash: var(--dp-surface-subtle, #f5f5f4);
  --ink: var(--dp-ink, #18181b);
  --muted: var(--dp-muted, #71717a);
  --accent: var(--dp-accent, #2563eb);
  --line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --radius: var(--dp-radius, 14px);
  --ease: cubic-bezier(0.23, 1, 0.32, 1);
  --mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--ink);
  font-family: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --bg: var(--dp-surface, #18181b);
  --wash: var(--dp-surface-subtle, #26262b);
  --ink: var(--dp-ink, #f4f4f5);
  --muted: var(--dp-muted, #a1a1aa);
  --accent: var(--dp-accent, #60a5fa);
  --line: var(--dp-line, rgba(244, 244, 245, 0.14));
}
* { box-sizing: border-box; }
.card {
  background: var(--bg); color: var(--ink);
  border: 1px solid var(--line); border-radius: var(--radius);
  padding: 16px 16px 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 16px 32px -20px rgba(0, 0, 0, 0.18);
}
.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 12px; }
.title { margin: 0; font-size: 13px; line-height: 20px; font-weight: 600; letter-spacing: 0.01em; }
.title small { font-size: 11px; font-weight: 400; color: var(--muted); margin-left: 6px; }

.seg { position: relative; display: inline-flex; padding: 2px; gap: 0; background: var(--wash); border-radius: max(6px, calc(var(--radius) - 4px)); border: 1px solid var(--line); }
.seg .thumb {
  position: absolute; top: 2px; bottom: 2px; left: 0; width: 0;
  background: var(--bg); border-radius: max(4px, calc(var(--radius) - 6px));
  box-shadow: 0 0 0 1px var(--line), 0 1px 2px rgba(0, 0, 0, 0.08);
  transition: transform 260ms var(--ease), width 260ms var(--ease);
  pointer-events: none;
}
.seg .thumb.no-anim { transition: none; }
.seg button {
  position: relative; z-index: 1; appearance: none; border: 0; background: transparent; color: var(--muted);
  font: inherit; font-size: 12px; line-height: 20px; padding: 3px 10px; border-radius: 6px; cursor: pointer; white-space: nowrap;
  transition: color 160ms ease-out;
}
.seg button[aria-checked="true"] { color: var(--ink); font-weight: 600; }
.seg button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
@media (hover: hover) and (pointer: fine) {
  .seg button:hover { color: var(--ink); }
}

.read { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; column-gap: 12px; margin-top: 12px; min-height: 64px; }
.r-name { grid-column: 1 / -1; font-size: 12px; line-height: 16px; color: var(--muted); white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.num { font-family: var(--mono); font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
.r-amt { font-size: 26px; line-height: 34px; font-weight: 600; white-space: nowrap; }
.chips { display: grid; grid-template-columns: auto auto; column-gap: 10px; row-gap: 2px; font-size: 12px; line-height: 16px; padding-bottom: 5px; }
.chips i { font-style: normal; color: var(--muted); }
.chips b { font-weight: 600; text-align: right; min-width: 7.6ch; }

.fig { position: relative; margin-top: 6px; min-height: 232px; }
svg { display: block; width: 100%; height: auto; touch-action: manipulation; overflow: visible; }
.lab { font-size: 11px; font-weight: 600; fill: var(--ink); }
.lab-sub { font-size: 10.5px; fill: var(--muted); font-family: var(--mono); font-variant-numeric: tabular-nums; }
.halo { paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }
.ng { transition: opacity 220ms ease-out; }
.ng.dim { opacity: 0.3; }
.nd { fill: color-mix(in srgb, var(--ink) 55%, var(--bg)); }
.nd.pool { fill: var(--ink); }
.nd.o1 { fill: color-mix(in srgb, var(--accent) 55%, var(--bg)); }
.nd.o2 { fill: var(--accent); }
.rib {
  fill: var(--c); fill-opacity: var(--o, 0.25); stroke: transparent; stroke-width: 6px; stroke-linejoin: round;
  cursor: pointer; outline: none;
  transition: fill-opacity 240ms ease-out;
}
.rib:focus-visible { stroke: var(--ink); stroke-width: 1.5px; }
.str { fill: var(--c); fill-opacity: 0.8; pointer-events: none; }
.k-in { --c: color-mix(in srgb, var(--ink) 50%, var(--bg)); --o: 0.2; }
.k-o0 { --c: color-mix(in srgb, var(--ink) 50%, var(--bg)); --o: 0.26; }
.k-o1 { --c: color-mix(in srgb, var(--accent) 55%, var(--bg)); --o: 0.3; }
.k-o2 { --c: var(--accent); --o: 0.3; }
.has-focus .rib { --o: 0.09; }
.has-focus .rib.rel { --o: 0.16; }
.has-focus .rib.act { --o: 0.42; }

.foot { margin: 6px 0 0; font-size: 11px; line-height: 16px; color: var(--muted); }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; }

@container (max-width: 400px) {
  .card { padding: 14px 12px 10px; }
  .r-amt { font-size: 23px; }
  .seg { width: 100%; }
  .seg button { flex: 1 1 0; padding: 3px 4px; }
  .fig { min-height: 220px; }
}
@media (prefers-reduced-motion: reduce) {
  .seg .thumb, .seg button, .ng, .rib { transition: none; }
}
:host([reduced-motion]) .seg .thumb,
:host([reduced-motion]) .seg button,
:host([reduced-motion]) .ng,
:host([reduced-motion]) .rib { transition: none; }
`;

export class DpNetworthSankeyCard extends HTMLElement {
  static get observedAttributes() {
    return ["sample", "currency"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._raf = 0;
    this._tm = 0;
    this._samples = normalize(DEFAULT_SAMPLES);
    this._idx = 0;
    this._hover = null;
    this._focus = null;
    this._pin = null;
    this._rove = 0;
    this._w = 0;
    this._h = 232;
    this._thumbReady = false;
    this._lastActive = undefined;
    this._tv = new Tween(6, 560, easeInOut);
    this._tf = new Tween(6, 300, easeOut);
    this._tr = new Tween(3, 340, easeOut);
    this._frame = this._frame.bind(this);
  }

  get samples() { return this._samples; }
  set samples(list) {
    const next = normalize(list);
    if (!next.length) return;
    this._samples = next;
    this._idx = Math.min(this._idx, this._samples.length - 1);
    if (this._built) {
      this._pickIndexFromAttr();
      this._buildSeg();
      this._applySample(true);
    }
  }
  get sample() { return this._samples[this._idx].key; }
  set sample(v) { this.setAttribute("sample", String(v)); }
  get currency() { return this.getAttribute("currency") || "¥"; }

  connectedCallback() {
    if (this._ac) return; // 防重入：未卸载前再次触发不重复绑定
    this._ac = new AbortController();
    if (!this._built) this._build();
    this._bind(this._ac.signal);
    this._pickIndexFromAttr();
    this._applySample(true);
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this._card);
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._tm) clearTimeout(this._tm);
    this._tm = 0;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    this._tv.active = false;
    this._tf.active = false;
    this._tr.active = false;
    this._hover = null;
    this._focus = null;
    this._thumbReady = false;
  }

  attributeChangedCallback(name) {
    if (!this._built) return;
    if (name === "sample") {
      const before = this._idx;
      this._pickIndexFromAttr();
      if (before !== this._idx) this._applySample(false);
    } else if (name === "currency") {
      this._applySample(true);
    }
  }

  /** 固定高亮某条流带（0-2 收入流入总池，3-5 总池流出）；传 null 取消。 */
  focusLink(i) {
    this._pin = Number.isInteger(i) && i >= 0 && i < 6 ? i : null;
    this._hover = null;
    this._refocus(false);
  }

  // ---------- 构建 ----------
  _build() {
    this._built = true;
    const root = this.shadowRoot;
    root.innerHTML =
      `<style>${STYLES}</style>` +
      `<div class="card" part="card">` +
      `<div class="head"><h3 class="title">月度收支流向<small class="unit"></small></h3>` +
      `<div class="seg" role="radiogroup" aria-label="选择月度样本"><span class="thumb no-anim"></span></div></div>` +
      `<div class="read" aria-hidden="true"><div class="r-name"></div><div class="r-amt num"></div>` +
      `<div class="chips"><i class="l-share">占总池</i><b class="num r-share"></b><i>环比</i><b class="num r-delta"></b></div></div>` +
      `<div class="fig"></div>` +
      `<p class="foot">悬停或聚焦任一流带，查看上下游占比；点按可固定。</p>` +
      `<div class="sr" role="status" aria-live="polite"></div>` +
      `</div>`;
    this._card = root.querySelector(".card");
    this._seg = root.querySelector(".seg");
    this._thumb = root.querySelector(".thumb");
    this._fig = root.querySelector(".fig");
    this._unit = root.querySelector(".unit");
    this._rName = root.querySelector(".r-name");
    this._rAmt = root.querySelector(".r-amt");
    this._rShare = root.querySelector(".r-share");
    this._rDelta = root.querySelector(".r-delta");
    this._lShare = root.querySelector(".l-share");
    this._sr = root.querySelector(".sr");
    this._buildSeg();
    this._buildSvg();
  }

  _buildSeg() {
    for (const b of this._seg.querySelectorAll("button")) b.remove();
    this._samples.forEach((s, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.dataset.i = String(i);
      b.textContent = s.label;
      this._seg.appendChild(b);
    });
  }

  _el(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k of Object.keys(attrs)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  _buildSvg() {
    const svg = this._el("svg", { role: "group", "aria-label": "收入来源经总池流向支出与结余的流带图", preserveAspectRatio: "xMidYMid meet" });
    this._svg = svg;
    const gRib = this._el("g", null, svg);
    const gStr = this._el("g", null, svg);
    const gNode = this._el("g", null, svg);
    this._ribs = [];
    this._strs = [];
    this._nodes = [];
    for (let i = 0; i < 6; i++) {
      const k = i < 3 ? "k-in" : "k-o" + (i - 3);
      this._ribs.push(this._el("path", { class: "rib " + k, role: "button", tabindex: i === 0 ? "0" : "-1", "aria-pressed": "false", "data-i": String(i) }, gRib));
      this._strs.push(this._el("path", { class: "str " + k }, gStr));
    }
    // 节点：0-2 来源，3 总池，4-6 去向
    for (let n = 0; n < 7; n++) {
      const g = this._el("g", { class: "ng" }, gNode);
      const cls = n === 3 ? "nd pool" : n < 3 ? "nd" : "nd o" + (n - 4);
      const rect = this._el("rect", { class: cls, width: "8", rx: "2" }, g);
      const t1 = this._el("text", { class: "lab halo" }, g);
      const t2 = n === 3 ? null : this._el("text", { class: "lab-sub halo" }, g);
      this._nodes.push({ g, rect, t1, t2 });
    }
    this._nodes[3].t1.setAttribute("text-anchor", "middle");
    this._nodes[3].t1.textContent = "总池";
    this._fig.appendChild(svg);
  }

  // ---------- 事件 ----------
  _bind(signal) {
    const svg = this._svg;
    svg.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch") return;
      const r = e.target.closest ? e.target.closest(".rib") : null;
      const i = r ? Number(r.dataset.i) : null;
      if (i !== this._hover) {
        this._hover = i;
        this._refocus(false);
      }
    }, { signal });
    svg.addEventListener("pointerleave", () => {
      if (this._hover !== null) {
        this._hover = null;
        this._refocus(false);
      }
    }, { signal });
    svg.addEventListener("click", (e) => {
      const r = e.target.closest ? e.target.closest(".rib") : null;
      if (!r) return;
      const i = Number(r.dataset.i);
      this._pin = this._pin === i ? null : i;
      this._refocus(true);
    }, { signal });
    svg.addEventListener("focusin", (e) => {
      const r = e.target.closest ? e.target.closest(".rib") : null;
      if (!r) return;
      let vis = true;
      try { vis = r.matches(":focus-visible"); } catch (_) { vis = true; }
      this._rove = Number(r.dataset.i);
      this._syncTab();
      if (!vis) return; // 鼠标点按只做固定，不让焦点态顶替悬停态
      this._focus = Number(r.dataset.i);
      this._refocus(true);
    }, { signal });
    svg.addEventListener("focusout", (e) => {
      if (e.relatedTarget && svg.contains(e.relatedTarget)) return;
      this._focus = null;
      this._refocus(true);
    }, { signal });
    svg.addEventListener("keydown", (e) => {
      const r = e.target.closest ? e.target.closest(".rib") : null;
      if (!r) return;
      const i = Number(r.dataset.i);
      let n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % 6;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i + 5) % 6;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = 5;
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this._pin = this._pin === i ? null : i;
        this._refocus(true);
        return;
      } else if (e.key === "Escape") {
        this._pin = null;
        this._hover = null;
        this._refocus(true);
        return;
      }
      if (n !== null) {
        e.preventDefault();
        this._ribs[n].focus();
      }
    }, { signal });

    this._seg.addEventListener("click", (e) => {
      const b = e.target.closest ? e.target.closest("button[data-i]") : null;
      if (b) this._choose(Number(b.dataset.i));
    }, { signal });
    this._seg.addEventListener("keydown", (e) => {
      const b = e.target.closest ? e.target.closest("button[data-i]") : null;
      if (!b) return;
      const n = this._samples.length;
      let i = Number(b.dataset.i);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") i = (i + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") i = (i + n - 1) % n;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = n - 1;
      else return;
      e.preventDefault();
      this._choose(i);
      this._seg.querySelector(`button[data-i="${i}"]`).focus();
    }, { signal });
  }

  _choose(i) {
    if (i === this._idx || i < 0 || i >= this._samples.length) return;
    const s = this._samples[i];
    this.setAttribute("sample", s.key); // 触发 attributeChangedCallback → _applySample
    this.dispatchEvent(new CustomEvent("dp-sample-change", { detail: { sample: s.key, label: s.label }, bubbles: true, composed: true }));
  }

  _pickIndexFromAttr() {
    const key = this.getAttribute("sample");
    const map = {};
    this._samples.forEach((s, i) => { map[s.key] = i; });
    this._idx = key !== null && Object.hasOwn(map, key) ? map[key] : Math.min(this._idx, this._samples.length - 1);
  }

  _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // ---------- 状态 → 目标 ----------
  _active() {
    if (this._hover !== null) return this._hover;
    if (this._focus !== null) return this._focus;
    return this._pin;
  }

  _applySample(snap) {
    const m = this._samples[this._idx];
    const cur = this.currency;
    this._unit.textContent = "单位 " + cur;
    const sr = this._reduced() || snap;
    const now = performance.now();
    this._tv.set(m.vals, now, sr);
    this._labelRibs();
    for (const b of this._seg.querySelectorAll("button")) {
      const on = Number(b.dataset.i) === this._idx;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    }
    this._maxTotal = Math.max(...this._samples.map((s) => s.total));
    this._syncThumb();
    this._lastActive = undefined;
    this._refocus(false, snap);
    this._paint();
    this._kick();
  }

  _labelRibs() {
    const m = this._samples[this._idx];
    const cur = this.currency;
    for (let i = 0; i < 6; i++) {
      const name = i < 3 ? m.inN[i] + " 流入总池" : "总池流向" + m.outN[i - 3];
      this._ribs[i].setAttribute("aria-label", `${name}，${money(cur, m.vals[i])}，占总池 ${pct((m.vals[i] / m.total) * 100)}`);
    }
  }

  _info(id) {
    const m = this._samples[this._idx];
    if (id === null) {
      return { name: "总池 · 本月总收入", amount: m.total, share: 100, delta: m.total - m.prevTotal };
    }
    const name = id < 3 ? m.inN[id] + " → 总池" : "总池 → " + m.outN[id - 3];
    return { name, amount: m.vals[id], share: (m.vals[id] / m.total) * 100, delta: m.vals[id] - m.prev[id] };
  }

  _syncTab() {
    this._ribs.forEach((r, i) => r.setAttribute("tabindex", i === this._rove ? "0" : "-1"));
  }

  /** 高亮状态变化：更新补间目标、类名、读数与播报。 */
  _refocus(announce, snap) {
    const id = this._active();
    const changed = id !== this._lastActive;
    this._lastActive = id;
    const m = this._samples[this._idx];
    const info = this._info(id);
    const sr = this._reduced() || snap === true;
    const now = performance.now();

    const f = [0, 0, 0, 0, 0, 0];
    if (id !== null) {
      f[id] = 1;
      if (id < 3) for (let j = 3; j < 6; j++) f[j] = m.vals[id] / m.total;
      else for (let i = 0; i < 3; i++) f[i] = m.vals[id] / m.total;
    }
    this._tf.set(f, now, sr);
    this._tr.set([info.amount, info.share, info.delta], now, sr);

    this._svg.classList.toggle("has-focus", id !== null);
    this._ribs.forEach((r, i) => {
      const act = id === i;
      const rel = id !== null && !act && ((id < 3 && i >= 3) || (id >= 3 && i < 3));
      r.classList.toggle("act", act);
      r.classList.toggle("rel", rel);
      r.setAttribute("aria-pressed", this._pin === i ? "true" : "false");
    });
    this._nodes.forEach((n, k) => {
      let dim = false;
      if (id !== null) {
        if (id < 3) dim = k < 3 && k !== id;
        else dim = k > 3 && k - 4 !== id - 3;
      }
      n.g.classList.toggle("dim", dim);
    });
    this._rName.textContent = info.name;
    if (announce && changed) {
      const cur = this.currency;
      this._sr.textContent = `${info.name}，${money(cur, info.amount)}，占总池 ${pct(info.share)}，较上月${info.delta >= 0 ? "增加" : "减少"} ${money(cur, info.delta)}`;
      this.dispatchEvent(new CustomEvent("dp-focus", {
        detail: id === null ? null : { index: id, name: info.name, amount: info.amount, share: info.share, delta: info.delta },
        bubbles: true, composed: true,
      }));
    }
    this._paint();
    this._kick();
  }

  // ---------- 动画循环 ----------
  _kick() {
    if (this._raf || !this._ac) return;
    if (!(this._tv.active || this._tf.active || this._tr.active)) return;
    this._raf = requestAnimationFrame(this._frame);
  }

  _frame(ts) {
    this._raf = 0;
    this._tv.step(ts);
    this._tf.step(ts);
    this._tr.step(ts);
    this._paint();
    this._kick();
  }

  // ---------- 尺寸与绘制 ----------
  _measure() {
    const w = Math.floor(this._fig.clientWidth);
    if (w > 0 && w !== this._w) {
      this._w = w;
      this._h = w < 420 ? 224 : 248;
      this._svg.setAttribute("viewBox", `0 0 ${w} ${this._h}`);
      this._svg.setAttribute("height", String(this._h));
      this._fig.style.minHeight = this._h + "px";
      this._paint();
    }
    this._syncThumb();
  }

  _syncThumb() {
    const b = this._seg.querySelector(`button[data-i="${this._idx}"]`);
    if (!b || !b.offsetWidth) return;
    this._thumb.style.width = b.offsetWidth + "px";
    this._thumb.style.transform = `translateX(${b.offsetLeft}px)`;
    if (!this._thumbReady) {
      this._thumbReady = true;
      // 首次定位不走过渡，之后的切换才滑动
      this._thumb.getBoundingClientRect();
      this._thumb.classList.remove("no-anim");
    }
  }

  _paint() {
    const cur = this.currency;
    // 读数（等宽数字随补间滚动）
    const r = this._tr.cur;
    this._rAmt.textContent = money(cur, r[0]);
    this._rShare.textContent = pct(r[1]);
    this._rDelta.textContent = signed(cur, r[2]);
    if (!this._w) return;

    const W = this._w, H = this._h;
    const v = this._tv.cur, fr = this._tf.cur;
    const narrow = W < 420;
    const LW = narrow ? 58 : 74, RW = narrow ? 60 : 74, NW = 8, GAP = 14, PT = 24, PB = 8;
    const availH = H - PT - PB;
    const k = (availH - 2 * GAP) / (this._maxTotal || 1);
    const a = v.slice(0, 3), b = v.slice(3);
    const total = a[0] + a[1] + a[2];
    const poolH = total * k;
    const colTop = PT + (availH - (poolH + 2 * GAP)) / 2;
    const yP = colTop + GAP;
    const xL = LW, xLe = LW + NW;
    const xR = W - RW - NW;
    const xPn = (xLe + xR) / 2 - NW / 2;
    const xPe = xPn + NW;

    const yA = [], yB = [], yIn = [], yOut = [];
    let y = colTop, yi = yP, yo = yP, yb = colTop;
    for (let i = 0; i < 3; i++) {
      yA.push(y); y += a[i] * k + GAP;
      yIn.push(yi); yi += a[i] * k;
      yOut.push(yo); yo += b[i] * k;
      yB.push(yb); yb += b[i] * k + GAP;
    }

    const band = (x0, y0, x1, y1, h) => {
      const mx = (x0 + x1) / 2;
      const y0b = y0 + h, y1b = y1 + h;
      return `M${x0.toFixed(2)} ${y0.toFixed(2)}C${mx.toFixed(2)} ${y0.toFixed(2)} ${mx.toFixed(2)} ${y1.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}` +
        `L${x1.toFixed(2)} ${y1b.toFixed(2)}C${mx.toFixed(2)} ${y1b.toFixed(2)} ${mx.toFixed(2)} ${y0b.toFixed(2)} ${x0.toFixed(2)} ${y0b.toFixed(2)}Z`;
    };
    const draw = (i, x0, y0, x1, y1, h) => {
      this._ribs[i].setAttribute("d", band(x0, y0, x1, y1, h));
      const s = h * fr[i];
      const off = (h - s) / 2;
      this._strs[i].setAttribute("d", s > 0.25 ? band(x0, y0 + off, x1, y1 + off, s) : "");
    };
    for (let i = 0; i < 3; i++) {
      draw(i, xLe, yA[i], xPn, yIn[i], a[i] * k);
      draw(3 + i, xPe, yOut[i], xR, yB[i], b[i] * k);
    }

    // 节点与标签
    const place = (cs) => {
      const o = cs.slice();
      for (let i = 1; i < o.length; i++) if (o[i] - o[i - 1] < 26) o[i] = o[i - 1] + 26;
      const over = o[o.length - 1] + 13 - (H - 2);
      if (over > 0) for (let i = 0; i < o.length; i++) o[i] -= over;
      return o;
    };
    const cur0 = this.currency;
    const m = this._samples[this._idx];
    const lc = place(yA.map((yy, i) => yy + (a[i] * k) / 2));
    const rc = place(yB.map((yy, i) => yy + (b[i] * k) / 2));
    for (let i = 0; i < 3; i++) {
      const n = this._nodes[i];
      n.rect.setAttribute("x", String(xL));
      n.rect.setAttribute("y", yA[i].toFixed(2));
      n.rect.setAttribute("height", Math.max(1, a[i] * k).toFixed(2));
      n.t1.setAttribute("x", String(xL - 8)); n.t1.setAttribute("text-anchor", "end");
      n.t1.setAttribute("y", (lc[i] - 1.5).toFixed(1)); n.t1.textContent = m.inN[i];
      n.t2.setAttribute("x", String(xL - 8)); n.t2.setAttribute("text-anchor", "end");
      n.t2.setAttribute("y", (lc[i] + 10).toFixed(1)); n.t2.textContent = money(cur0, a[i]);

      const o = this._nodes[4 + i];
      o.rect.setAttribute("x", String(xR));
      o.rect.setAttribute("y", yB[i].toFixed(2));
      o.rect.setAttribute("height", Math.max(1, b[i] * k).toFixed(2));
      o.t1.setAttribute("x", String(xR + NW + 8)); o.t1.setAttribute("text-anchor", "start");
      o.t1.setAttribute("y", (rc[i] - 1.5).toFixed(1)); o.t1.textContent = m.outN[i];
      o.t2.setAttribute("x", String(xR + NW + 8)); o.t2.setAttribute("text-anchor", "start");
      o.t2.setAttribute("y", (rc[i] + 10).toFixed(1)); o.t2.textContent = pct(total > 0 ? (b[i] / total) * 100 : 0);
    }
    const p = this._nodes[3];
    p.rect.setAttribute("x", xPn.toFixed(2));
    p.rect.setAttribute("y", yP.toFixed(2));
    p.rect.setAttribute("height", Math.max(1, poolH).toFixed(2));
    p.t1.setAttribute("x", (xPn + NW / 2).toFixed(2));
    p.t1.setAttribute("y", (yP - 7).toFixed(1));
  }
}

if (!customElements.get("dp-networth-sankey-card")) {
  customElements.define("dp-networth-sankey-card", DpNetworthSankeyCard);
}
