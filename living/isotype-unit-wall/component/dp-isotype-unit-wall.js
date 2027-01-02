// <dp-isotype-unit-wall> · Isotype 单位象形墙
// 原创实现。规则来自 1920 年代维也纳 Isotype 统计图的做法：
// 不放大图形去骗眼睛，一枚符号代表固定数量，靠重复排列的个数读数，不足一枚的余量把符号裁掉一截。
// 内置「诚实重复计数」与「气泡半径膨胀」对照。零依赖，Shadow DOM，纯 SVG 绘制。

const CELL = 26; // 符号横向间距
const GLYPH = 22; // 符号边长，任何量级下都不变
const ROW_H = 28; // 符号纵向间距
const GROUP = 5; // 每 5 枚留一条窄缝，方便心算
const GAP = 6;
const UNITS = [10, 50, 100];
const MODES = ["honest", "misleading", "compare"];
const MODE_LABEL = { honest: "诚实计数", misleading: "气泡膨胀", compare: "并排对比" };
// 符号在 24 格里的实际左右边界：余量按图形本身的宽度裁，而不是按空白格子裁
const GLYPH_X = { person: [5.4, 18.6], bolt: [4.6, 19.4], sack: [4.6, 19.4] };
const clipW = (kind, frac) => {
  const [a, b] = GLYPH_X[kind];
  return a + (b - a) * frac;
};

// 数值按公开统计的量级取整后自编，用来演示排法，不是官方数据。
const DATASETS = {
  commute: {
    name: "出行方式",
    title: "一座城市一天的出行方式",
    noun: "千人次",
    glyph: "person",
    rows: [
      { label: "地铁", value: 410 },
      { label: "公交", value: 340 },
      { label: "步行", value: 230 },
      { label: "骑行", value: 125 },
    ],
  },
  energy: {
    name: "发电结构",
    title: "一个地区一年的发电量",
    noun: "亿千瓦时",
    glyph: "bolt",
    rows: [
      { label: "火电", value: 460 },
      { label: "水电", value: 185 },
      { label: "风电", value: 140 },
      { label: "光伏", value: 90 },
    ],
  },
  grain: {
    name: "粮食储备",
    title: "一座粮仓年末的库存",
    noun: "万吨",
    glyph: "sack",
    rows: [
      { label: "玉米", value: 380 },
      { label: "稻米", value: 315 },
      { label: "小麦", value: 265 },
      { label: "大豆", value: 75 },
    ],
  },
};

const GLYPH_PATHS = {
  person:
    '<circle cx="12" cy="5.6" r="3.6"/><path d="M5.4 22.5v-8.2a6.6 6.6 0 0 1 13.2 0v8.2z"/>',
  bolt: '<path d="M14 1.5 4.6 13.6h6L9.2 22.5 19.4 9.6h-6.2z"/>',
  sack:
    '<path d="M8.6 2.5h6.8l-1.3 3.4c3.2 1.6 5.3 4.7 5.3 8.5 0 4.2-2.4 7.1-7.4 7.1s-7.4-2.9-7.4-7.1c0-3.8 2.1-6.9 5.3-8.5z"/><rect x="8.2" y="5.4" width="7.6" height="1.6" rx=".8" style="fill:var(--_bg)"/>',
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => String(Number(n.toFixed(2)));

const CSS = `
:host {
  display: block;
  color-scheme: light;
  --_bg: var(--dp-surface, #ffffff);
  --_sub: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 12px);
  --_font: var(--dp-font, system-ui, -apple-system, sans-serif);
}
:host([theme="dark"]) {
  color-scheme: dark;
  --_bg: var(--dp-surface, #18181b);
  --_sub: var(--dp-surface-subtle, #232327);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #60a5fa);
  --_line: var(--dp-line, rgba(244, 244, 245, 0.14));
}
* { box-sizing: border-box; }
.card {
  container-type: inline-size;
  width: 100%;
  background: var(--_bg);
  color: var(--_ink);
  font-family: var(--_font);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 18px;
  font-size: 13px;
  line-height: 1.45;
}
.top { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: flex-end; justify-content: space-between; margin-bottom: 14px; }
.head h3 { margin: 0; font-size: 15px; font-weight: 650; letter-spacing: 0.01em; }
.head p { margin: 2px 0 0; color: var(--_muted); font-size: 12px; }
.ctrls { display: flex; flex-wrap: wrap; gap: 8px 14px; }
fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: flex; align-items: center; gap: 6px; }
fieldset:disabled { opacity: 0.4; }
legend { padding: 0; }
.cap { font-size: 11px; color: var(--_muted); margin-right: 2px; }
.seg { display: inline-flex; gap: 2px; padding: 2px; background: var(--_sub); border: 1px solid var(--_line); border-radius: calc(var(--_radius) * 0.75); }
.seg label { position: relative; display: block; cursor: pointer; }
.seg input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.seg span {
  display: block; padding: 4px 9px; border-radius: calc(var(--_radius) * 0.55);
  font-size: 12px; font-variant-numeric: tabular-nums; color: var(--_muted); white-space: nowrap;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}
.seg input:checked + span { background: var(--_ink); color: var(--_bg); }
.seg input:focus-visible + span { outline: 2px solid var(--_accent); outline-offset: 1px; }
.body { display: grid; grid-template-columns: minmax(0, 1fr) 210px; gap: 16px; align-items: start; }
.chart { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.row {
  appearance: none; font: inherit; color: inherit; text-align: left; cursor: pointer;
  display: grid; grid-template-columns: 3.6em minmax(0, 1fr) 2.8em; gap: 8px; align-items: center;
  width: 100%; margin: 0; padding: 6px 8px; background: transparent; border: 1px solid transparent;
  border-radius: calc(var(--_radius) * 0.6);
  transition: opacity 180ms ease-out, background-color 160ms ease-out, border-color 160ms ease-out;
}
.row:focus-visible { outline: 2px solid var(--_accent); outline-offset: 1px; }
.row.on { background: color-mix(in srgb, var(--_accent) 9%, transparent); border-color: color-mix(in srgb, var(--_accent) 35%, transparent); }
.has-active .row:not(.on) { opacity: 0.42; }
.lab { font-weight: 600; font-size: 13px; }
.val { text-align: right; color: var(--_muted); font-variant-numeric: tabular-nums; font-size: 12px; }
.on .val { color: var(--_accent); }
.plot { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.plot > svg { display: block; width: 100%; height: auto; overflow: visible; }
.sym { color: var(--_ink); transform-box: fill-box; transform-origin: center; transition: color 160ms ease-out; }
.on .sym { color: var(--_accent); }
.ghost { opacity: 0.16; }
.bub-fill { fill: color-mix(in srgb, var(--_accent) 20%, transparent); stroke: var(--_accent); stroke-width: 1.2; }
.bub-true { fill: none; stroke: var(--_ink); stroke-width: 1; stroke-dasharray: 3 3; opacity: 0.7; }
.bub-glyph { color: var(--_accent); opacity: 0.85; }
.enter .sym, .enter .bub { animation: pop 240ms cubic-bezier(0.23, 1, 0.32, 1) both; animation-delay: calc(var(--i, 0) * 9ms); }
@keyframes pop { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
.bub { transform-box: fill-box; transform-origin: center; }
.legend { background: var(--_sub); border: 1px solid var(--_line); border-radius: calc(var(--_radius) * 0.8); padding: 12px; display: flex; flex-direction: column; gap: 10px; position: sticky; top: 8px; }
[data-t="legend"] { display: flex; flex-direction: column; gap: 10px; }
.legend h4 { margin: 0; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; color: var(--_muted); }
.key { display: flex; align-items: center; gap: 10px; }
.key > svg { width: 34px; height: 34px; flex: none; color: var(--_ink); }
.key b { font-size: 15px; font-weight: 650; font-variant-numeric: tabular-nums; line-height: 1.25; }
.key small { display: block; font-weight: 400; font-size: 11px; color: var(--_muted); }
.legend p { margin: 0; font-size: 12px; color: var(--_muted); }
.partial { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--_muted); }
.partial > svg { width: 24px; height: 24px; flex: none; color: var(--_ink); overflow: visible; }
.read { border-top: 1px dashed var(--_line); padding-top: 9px; font-size: 12px; min-height: 5.6em; font-variant-numeric: tabular-nums; }
.read strong { color: var(--_ink); font-weight: 650; }
.read .hint { color: var(--_muted); }
.read .warn { color: var(--_accent); }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.foot { margin: 10px 0 0; font-size: 11px; color: var(--_muted); }
@container (max-width: 640px) {
  .body { grid-template-columns: minmax(0, 1fr); }
  .legend { position: static; }
}
@container (max-width: 400px) {
  .row { grid-template-columns: 3em minmax(0, 1fr) 2.4em; gap: 6px; padding: 5px 4px; }
}
@media (hover: hover) and (pointer: fine) {
  .row:hover { background: color-mix(in srgb, var(--_ink) 5%, transparent); }
  .row.on:hover { background: color-mix(in srgb, var(--_accent) 12%, transparent); }
  .seg label:hover span { color: var(--_ink); }
  .seg label:hover input:checked + span { color: var(--_bg); }
}
@media (prefers-reduced-motion: reduce) {
  .enter .sym, .enter .bub { animation: none; }
  .row, .seg span, .sym { transition: none; }
}
:host([reduced-motion]) .enter .sym, :host([reduced-motion]) .enter .bub { animation: none; }
:host([reduced-motion]) .row, :host([reduced-motion]) .seg span, :host([reduced-motion]) .sym { transition: none; }
`;

function glyphUse(kind, x, y, size, cls = "") {
  return `<use href="#g-${kind}" x="${x}" y="${y}" width="${size}" height="${size}"${cls ? ` class="${cls}"` : ""}/>`;
}

export class DpIsotypeUnitWall extends HTMLElement {
  static get observedAttributes() {
    return ["dataset", "unit", "mode"];
  }

  constructor() {
    super();
    this._initialized = false;
    this._cols = 20;
    this._active = -1;
    this._animate = false;
    this._ro = null;
    this.attachShadow({ mode: "open" });
  }

  get dataset_() {
    const k = this.getAttribute("dataset") || "commute";
    return Object.hasOwn(DATASETS, k) ? k : "commute";
  }
  get unitValue() {
    const n = Number(this.getAttribute("unit"));
    return UNITS.includes(n) ? n : 50;
  }
  get modeValue() {
    const m = this.getAttribute("mode");
    return MODES.includes(m) ? m : "honest";
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true;
      this._build();
    }
    if (!this._ro && typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect?.width ?? 0;
        if (!w) return;
        const cols = w >= 430 ? 20 : 10;
        if (cols !== this._cols) {
          this._cols = cols;
          this._animate = false;
          this._render();
        }
      });
      this._ro.observe(this._chart);
    }
    this._animate = true;
    this._render();
  }

  disconnectedCallback() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    this._active = -1;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._initialized || oldV === newV) return;
    this._animate = true;
    this._render();
    this._announce(this._summary());
  }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = `<style>${CSS}</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  ${Object.keys(GLYPH_PATHS)
    .map((k) => `<symbol id="g-${k}" viewBox="0 0 24 24" fill="currentColor">${GLYPH_PATHS[k]}</symbol>`)
    .join("")}
</svg>
<section class="card" part="card">
  <div class="top">
    <div class="head"><h3 data-t="title"></h3><p data-t="sub"></p></div>
    <div class="ctrls">
      <fieldset data-g="dataset"><legend class="cap">数据</legend><div class="seg" data-opts="dataset"></div></fieldset>
      <fieldset data-g="unit"><legend class="cap">每枚代表</legend><div class="seg" data-opts="unit"></div></fieldset>
      <fieldset data-g="mode"><legend class="cap">画法</legend><div class="seg" data-opts="mode"></div></fieldset>
    </div>
  </div>
  <div class="body">
    <div class="chart" role="group" aria-label="象形统计图"></div>
    <aside class="legend" aria-label="图例">
      <div data-t="legend"></div>
      <div class="read" data-t="read"></div>
    </aside>
  </div>
  <p class="foot" data-t="foot"></p>
  <div class="sr" role="status" aria-live="polite"></div>
</section>`;
    this._chart = root.querySelector(".chart");
    this._live = root.querySelector(".sr");
    this._card = root.querySelector(".card");
    const opts = (name, items) =>
      items
        .map(
          ([v, label]) =>
            `<label><input type="radio" name="${name}" value="${escapeHtml(v)}"><span>${escapeHtml(label)}</span></label>`,
        )
        .join("");
    root.querySelector('[data-opts="dataset"]').innerHTML = opts(
      "dataset",
      Object.keys(DATASETS).map((k) => [k, DATASETS[k].name]),
    );
    root.querySelector('[data-opts="unit"]').innerHTML = opts(
      "unit",
      UNITS.map((u) => [String(u), String(u)]),
    );
    root.querySelector('[data-opts="mode"]').innerHTML = opts(
      "mode",
      MODES.map((m) => [m, MODE_LABEL[m]]),
    );

    root.addEventListener("change", (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement) || t.type !== "radio") return;
      if (!["dataset", "unit", "mode"].includes(t.name)) return;
      if (this.getAttribute(t.name) !== t.value) this.setAttribute(t.name, t.value);
      this.dispatchEvent(
        new CustomEvent("dp-change", {
          bubbles: true,
          composed: true,
          detail: { dataset: this.dataset_, unit: this.unitValue, mode: this.modeValue },
        }),
      );
    });

    const rowOf = (target) => (target instanceof Element ? target.closest(".row") : null);
    const idxOf = (btn) => (btn ? Number(btn.dataset.i) : -1);
    this._chart.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch") return;
      const i = idxOf(rowOf(e.target));
      if (i >= 0 && i !== this._active) this._setActive(i);
    });
    this._chart.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      const focused = this.shadowRoot.activeElement;
      this._setActive(focused && focused.classList.contains("row") ? idxOf(focused) : -1);
    });
    this._chart.addEventListener("focusin", (e) => {
      const i = idxOf(rowOf(e.target));
      if (i >= 0) {
        this._setActive(i);
        this._announce(this._rowLabel(i));
      }
    });
    this._chart.addEventListener("focusout", (e) => {
      if (!this._chart.contains(e.relatedTarget)) this._setActive(-1);
    });
    this._chart.addEventListener("click", (e) => {
      const i = idxOf(rowOf(e.target));
      if (i >= 0) {
        this._setActive(i);
        this._announce(this._rowLabel(i));
      }
    });
    this._chart.addEventListener("keydown", (e) => {
      const rows = [...this._chart.querySelectorAll(".row")];
      const cur = idxOf(rowOf(e.target));
      if (cur < 0) return;
      let next = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next = Math.min(rows.length - 1, cur + 1);
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = Math.max(0, cur - 1);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = rows.length - 1;
      else if (e.key === "Escape") {
        this._setActive(-1);
        return;
      }
      if (next >= 0) {
        e.preventDefault();
        rows[next].focus();
      }
    });
  }

  // ---- 数据与文案 ----
  _q(row, ds = DATASETS[this.dataset_]) {
    return row.value / this.unitValue;
  }

  _rowLabel(i) {
    const ds = DATASETS[this.dataset_];
    const row = ds.rows[i];
    if (!row) return "";
    const mode = this.modeValue;
    const max = Math.max(...ds.rows.map((r) => r.value));
    const base = `${row.label}，${row.value} ${ds.noun}`;
    if (mode === "misleading") return `${base}，气泡半径按数值等比放大，面积是最大项的 ${fmt((row.value / max) ** 2 * 100)}%`;
    const q = this._q(row);
    return `${base}，按 1 枚等于 ${this.unitValue} ${ds.noun} 折合 ${fmt(q)} 枚符号`;
  }

  _readHTML(i) {
    const ds = DATASETS[this.dataset_];
    const row = ds.rows[i];
    if (!row) {
      return `<span class="hint">悬停或用方向键聚焦一行，读出它是几枚符号、余量怎么裁。</span>`;
    }
    const mode = this.modeValue;
    const max = Math.max(...ds.rows.map((r) => r.value));
    const parts = [`<strong>${escapeHtml(row.label)} · ${row.value} ${escapeHtml(ds.noun)}</strong>`];
    if (mode !== "misleading") {
      const q = this._q(row);
      const full = Math.floor(q);
      const frac = Math.round((q - full) * 100) / 100;
      let s = `${row.value} ÷ ${this.unitValue} = ${fmt(q)} 枚 → ${full} 枚整`;
      if (frac >= 0.05) s += ` + 1 枚只留 ${Math.round(frac * 100)}%`;
      parts.push(s);
    }
    if (mode !== "honest") {
      if (row.value === max) parts.push(`<span class="warn">最大项：半径与面积都取 100% 作基准。</span>`);
      else {
        const k = max / row.value;
        parts.push(`<span class="warn">最大项是它的 ${fmt(k)} 倍，气泡面积却是它的 ${fmt(k * k)} 倍。</span>`);
      }
    }
    return parts.join("<br>");
  }

  _summary() {
    const ds = DATASETS[this.dataset_];
    const mode = this.modeValue;
    if (mode === "misleading") return `${ds.title}：气泡半径按数值放大，面积被平方放大。`;
    const total = ds.rows.reduce((n, r) => n + Math.ceil(this._q(r)), 0);
    return `${ds.title}：1 枚符号等于 ${this.unitValue} ${ds.noun}，共约 ${total} 枚。`;
  }

  _announce(text) {
    if (this._live) this._live.textContent = text;
  }

  // ---- 交互 ----
  _setActive(i, silent = false) {
    this._active = i;
    const rows = this._chart.querySelectorAll(".row");
    rows.forEach((r, idx) => r.classList.toggle("on", idx === i));
    this._chart.classList.toggle("has-active", i >= 0);
    const read = this.shadowRoot.querySelector('[data-t="read"]');
    read.innerHTML = this._readHTML(i);
    if (i >= 0 && !silent) {
      this.dispatchEvent(
        new CustomEvent("dp-focus", {
          bubbles: true,
          composed: true,
          detail: { dataset: this.dataset_, index: i, label: DATASETS[this.dataset_].rows[i]?.label },
        }),
      );
    }
  }

  // ---- 绘制 ----
  _honestSVG(row, ds, cols) {
    const q = this._q(row);
    const full = Math.floor(q);
    const frac = Math.round((q - full) * 100) / 100;
    const partial = frac >= 0.05 ? 1 : 0;
    const n = full + partial;
    const W = cols * CELL + (Math.ceil(cols / GROUP) - 1) * GAP;
    const rows = Math.max(1, Math.ceil(n / cols));
    const H = rows * ROW_H;
    let out = "";
    const pad = (CELL - GLYPH) / 2;
    for (let k = 0; k < n; k++) {
      const c = k % cols;
      const r = Math.floor(k / cols);
      const x = c * CELL + Math.floor(c / GROUP) * GAP + pad;
      const y = r * ROW_H + (ROW_H - GLYPH) / 2;
      const isPartial = partial && k === n - 1;
      if (!isPartial) {
        out += `<g class="sym" style="--i:${Math.min(k, 40)}">${glyphUse(ds.glyph, x, y, GLYPH)}</g>`;
      } else {
        out += `<g class="sym" style="--i:${Math.min(k, 40)}">${glyphUse(ds.glyph, x, y, GLYPH, "ghost")}<svg style="overflow:hidden" x="${x}" y="${y}" width="${fmt((GLYPH * clipW(ds.glyph, frac)) / 24)}" height="${GLYPH}" viewBox="0 0 ${fmt(clipW(ds.glyph, frac))} 24" preserveAspectRatio="xMinYMin meet"><use href="#g-${ds.glyph}" width="24" height="24"/></svg></g>`;
      }
    }
    return `<svg viewBox="0 0 ${W} ${H}" style="aspect-ratio:${W}/${H}" aria-hidden="true" focusable="false">${out}</svg>`;
  }

  _bubbleSVG(row, ds, max, cols, compact, idx) {
    const W = cols * CELL + (Math.ceil(cols / GROUP) - 1) * GAP;
    const H = compact ? 56 : 76;
    const rmax = H / 2 - 2;
    const r = Math.max(2, (rmax * row.value) / max); // 半径正比于数值：数值翻倍，面积四倍
    const rTrue = rmax * Math.sqrt(row.value / max); // 面积正比于数值时应有的半径
    const cx = rmax + 2;
    const cy = H / 2;
    const gs = r * 1.25;
    return `<svg viewBox="0 0 ${W} ${H}" style="aspect-ratio:${W}/${H}" aria-hidden="true" focusable="false"><g class="bub" style="--i:${idx}"><circle class="bub-fill" cx="${fmt(cx)}" cy="${cy}" r="${fmt(r)}"/><circle class="bub-true" cx="${fmt(cx)}" cy="${cy}" r="${fmt(rTrue)}"/><g class="bub-glyph">${glyphUse(ds.glyph, fmt(cx - gs / 2), fmt(cy - gs / 2), fmt(gs))}</g></g></svg>`;
  }

  _legendHTML(ds) {
    const mode = this.modeValue;
    const u = this.unitValue;
    let h = "";
    if (mode !== "misleading") {
      h += `<h4>图例</h4><div class="key"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${glyphUse(ds.glyph, 0, 0, 24)}</svg><b>1 枚 = ${u} ${escapeHtml(ds.noun)}<small>符号大小始终不变</small></b></div>`;
      h += `<div class="partial"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${glyphUse(ds.glyph, 0, 0, 24, "ghost")}<svg style="overflow:hidden" x="0" y="0" width="${fmt(clipW(ds.glyph, 0.6))}" height="24" viewBox="0 0 ${fmt(clipW(ds.glyph, 0.6))} 24" preserveAspectRatio="xMinYMin meet"><use href="#g-${ds.glyph}" width="24" height="24"/></svg></svg>裁掉一截 = 不足 1 枚的余量</div>`;
    }
    if (mode !== "honest") {
      h += `<h4>${mode === "compare" ? "对照：气泡" : "图例"}</h4><p>实心气泡：半径跟着数值走，数值翻倍，面积变 4 倍。<br>虚线圈：面积按数值算的应有大小。</p>`;
    }
    return h;
  }

  _render() {
    const root = this.shadowRoot;
    const ds = DATASETS[this.dataset_];
    const mode = this.modeValue;
    const cols = this._cols;
    const max = Math.max(...ds.rows.map((r) => r.value));
    const focusedIdx = (() => {
      const f = root.activeElement;
      return f && f.classList && f.classList.contains("row") ? Number(f.dataset.i) : -1;
    })();

    root.querySelector('[data-t="title"]').textContent = ds.title;
    root.querySelector('[data-t="sub"]').textContent =
      mode === "misleading"
        ? "这是一种误导画法：半径随数值放大，眼睛读到的是面积。"
        : `数量 = 符号个数（单位：${ds.noun}）。示意数据，按量级取整。`;

    // 同步单选
    for (const [name, val] of [
      ["dataset", this.dataset_],
      ["unit", String(this.unitValue)],
      ["mode", mode],
    ]) {
      root.querySelectorAll(`input[name="${name}"]`).forEach((inp) => {
        inp.checked = inp.value === val;
      });
    }
    root.querySelector('fieldset[data-g="unit"]').disabled = mode === "misleading";
    this._card.classList.toggle("enter", this._animate);

    this._chart.innerHTML = ds.rows
      .map((row, i) => {
        const honest = mode !== "misleading" ? this._honestSVG(row, ds, cols) : "";
        const bub = mode !== "honest" ? this._bubbleSVG(row, ds, max, cols, mode === "compare", i) : "";
        return `<button class="row" type="button" data-i="${i}" aria-label="${escapeHtml(this._rowLabel(i))}"><span class="lab">${escapeHtml(row.label)}</span><span class="plot">${honest}${bub}</span><span class="val">${row.value}</span></button>`;
      })
      .join("");

    root.querySelector('[data-t="legend"]').innerHTML = this._legendHTML(ds);
    root.querySelector('[data-t="foot"]').textContent =
      mode === "honest"
        ? "读法：数个数，再乘每枚代表的量；不看符号大小。"
        : mode === "misleading"
          ? "读法陷阱：半径 2 倍看上去只是「大一圈」，面积却是 4 倍。"
          : "上排数符号个数，下排是气泡：同一组数，气泡把差距放大了。";

    this._setActive(this._active, true);
    if (focusedIdx >= 0) this._chart.querySelector(`.row[data-i="${focusedIdx}"]`)?.focus({ preventScroll: true });
    this._animate = false;
  }
}

if (!customElements.get("dp-isotype-unit-wall")) customElements.define("dp-isotype-unit-wall", DpIsotypeUnitWall);
export default DpIsotypeUnitWall;
