// dp-context-meter.js — 零依赖原生自定义组件（AI 上下文用量仪）
// 将大模型的 token 窗口呈现为堆叠色条或 160 格彩色点阵；
// 悬停任一分类胶囊或色段时局部点亮并展示精确占比，点击「压缩对话」时数字滚动下降、
// 色条或点阵伴随弹性波纹收拢并切为「撤销压缩」。
//
// 属性：
//   mode:           "bar" | "field"     （默认 bar：堆叠色条；field：160 格点阵）
//   palette:        "color" | "mono"    （默认 color：多彩；mono：单色墨阶）
//   stroke:         "off" | "on"        （默认 off；on 显示清晰外框描边）
//   theme:          "light" | "dark"    （默认 light）
//   compacted:      布尔属性，当前是否已压缩
//   reduced-motion: 减弱动效
//
// 方法：toggleCompact()、setCompacted(on)、highlight(key | null)、replay()
// 事件：
//   dp-compact   detail: { compacted, totalK, limitK }
//   dp-hover     detail: { key, label, k }

const DEFAULT_LIMIT_K = 200;
const DOTS = 160; // 20 列 × 8 行

const STYLE = `
:host {
  display: inline-block;
  max-width: 100%;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  --_bg: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #84847e);
  --_pill-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.055));
  --_pill-hover: color-mix(in srgb, var(--dp-ink, #17181a) 10%, transparent);
  --_pill-active: var(--dp-ink, #17181a);
  --_pill-active-ink: var(--dp-surface, #ffffff);
  --_empty: var(--dp-surface-subtle, rgba(23, 24, 26, 0.085));
  --_stroke: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_accent: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 22px);
  --_shadow:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 14px 34px -18px rgba(23, 24, 26, 0.14);

  --c-0: var(--dp-accent, #2558e8);
  --c-1: #a86bf0;
  --c-2: #ea7a36;
  --c-3: #eab32d;
  --c-4: #33b66a;
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1e1f24);
  --_ink: var(--dp-ink, #f4f4f2);
  --_muted: var(--dp-muted, #8d8e94);
  --_pill-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_pill-hover: color-mix(in srgb, var(--dp-ink, #f4f4f2) 14%, transparent);
  --_pill-active: var(--dp-ink, #f4f4f2);
  --_pill-active-ink: var(--dp-surface, #17181a);
  --_empty: var(--dp-surface-subtle, rgba(255, 255, 255, 0.10));
  --_stroke: var(--dp-line, rgba(255, 255, 255, 0.14));
  --_accent: var(--dp-accent, #5b8cff);
  --_shadow:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 18px 40px -16px rgba(0, 0, 0, 0.62);

  --c-0: var(--dp-accent, #5b8cff);
  --c-1: #be82fb;
  --c-2: #f28e4e;
  --c-3: #f2c349;
  --c-4: #46cb7e;
}

:host([palette="mono"]) {
  --c-0: var(--dp-ink, #17181a);
  --c-1: color-mix(in srgb, var(--dp-ink, #17181a) 72%, var(--dp-surface, #ffffff));
  --c-2: color-mix(in srgb, var(--dp-ink, #17181a) 52%, var(--dp-surface, #ffffff));
  --c-3: color-mix(in srgb, var(--dp-ink, #17181a) 34%, var(--dp-surface, #ffffff));
  --c-4: color-mix(in srgb, var(--dp-ink, #17181a) 20%, var(--dp-surface, #ffffff));
}

:host([palette="mono"][theme="dark"]) {
  --c-0: var(--dp-ink, #f4f4f2);
  --c-1: color-mix(in srgb, var(--dp-ink, #f4f4f2) 76%, var(--dp-surface, #1e1f24));
  --c-2: color-mix(in srgb, var(--dp-ink, #f4f4f2) 56%, var(--dp-surface, #1e1f24));
  --c-3: color-mix(in srgb, var(--dp-ink, #f4f4f2) 38%, var(--dp-surface, #1e1f24));
  --c-4: color-mix(in srgb, var(--dp-ink, #f4f4f2) 24%, var(--dp-surface, #1e1f24));
}

* { box-sizing: border-box; }

.card {
  width: min(336px, 100%);
  padding: 20px;
  border-radius: var(--_radius);
  background: var(--_bg);
  color: var(--_ink);
  box-shadow: var(--_shadow);
  transition: background-color 220ms ease, box-shadow 220ms ease;
  user-select: none;
  -webkit-user-select: none;
}

:host([stroke="on"]) .card {
  box-shadow: 0 0 0 1px var(--_stroke), var(--_shadow);
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 560;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.btn {
  appearance: none;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: var(--_pill-bg);
  color: var(--_ink);
  font: 520 12px/1 inherit;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 110ms cubic-bezier(0.22, 1, 0.36, 1);
}
.btn:active { transform: scale(0.94); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--_pill-hover); }
}
.btn[aria-pressed="true"] {
  background: var(--_pill-active);
  color: var(--_pill-active-ink);
}
.btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

.metric {
  margin-top: 12px;
  display: flex;
  align-items: baseline;
  gap: 7px;
  min-height: 36px;
}

.num {
  font-size: 31px;
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.038em;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
}

.sub {
  font-size: 12.5px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 160ms ease;
}
.sub.active { color: var(--_ink); font-weight: 500; }

/* 视觉区：bar 与 field 共占同一槽位 */
.viz {
  margin-top: 14px;
  min-height: 44px;
}

.bar {
  display: flex;
  align-items: stretch;
  gap: 3px;
  height: 44px;
  width: 100%;
  border-radius: 10px;
}
:host([mode="field"]) .bar { display: none; }

.seg {
  height: 100%;
  min-width: 4px;
  border-radius: 5px;
  cursor: pointer;
  transform-origin: center bottom;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.20);
  transition:
    flex-grow 540ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 200ms ease,
    background-color 260ms ease,
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.seg:first-child { border-radius: 9px 5px 5px 9px; }
.seg:last-child { border-radius: 5px 9px 9px 5px; cursor: default; box-shadow: none; }
.seg[data-slot="0"] { background: var(--c-0); }
.seg[data-slot="1"] { background: var(--c-1); }
.seg[data-slot="2"] { background: var(--c-2); }
.seg[data-slot="3"] { background: var(--c-3); }
.seg[data-slot="4"] { background: var(--c-4); }
.seg[data-key="free"] { background: var(--_empty); }
.seg[data-dim="true"] { opacity: 0.20; }
.seg[data-lit="true"] { transform: scaleY(1.06); }

@keyframes cm-give {
  0% { transform: scaleY(1); }
  38% { transform: scaleY(0.90); }
  74% { transform: scaleY(1.045); }
  100% { transform: scaleY(1); }
}
.bar[data-wave="true"] .seg {
  animation: cm-give 740ms var(--d, 0ms) cubic-bezier(0.33, 0, 0.2, 1) both;
}

/* 160 格点阵模式（20 列 × 8 行） */
.field {
  display: none;
  grid-auto-flow: column;
  grid-template-rows: repeat(8, 1fr);
  grid-template-columns: repeat(20, 1fr);
  gap: 3.5px;
  height: 100px;
  width: 100%;
}
:host([mode="field"]) .field { display: grid; }

.dot {
  border-radius: 3px;
  background: var(--_empty);
  transition:
    background-color 260ms ease var(--cd, 0ms),
    opacity 200ms ease,
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.dot[data-slot="0"] { background: var(--c-0); }
.dot[data-slot="1"] { background: var(--c-1); }
.dot[data-slot="2"] { background: var(--c-2); }
.dot[data-slot="3"] { background: var(--c-3); }
.dot[data-slot="4"] { background: var(--c-4); }
.dot[data-dim="true"] { opacity: 0.18; }
.dot[data-lit="true"] { transform: scale(1.12); }

/* 底部 5 个分类胶囊：窄屏或长标签时自动优雅换行，避免溢出 */
.pills {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.pill {
  appearance: none;
  border: 0;
  height: 26px;
  padding: 0 7px 0 6px;
  border-radius: 999px;
  background: var(--_pill-bg);
  color: var(--_ink);
  font: 500 11.5px/1 inherit;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 140ms ease, opacity 180ms ease, transform 100ms ease;
}
.pill i {
  width: 6.5px;
  height: 6.5px;
  border-radius: 2px;
  display: block;
  transition: background-color 260ms ease;
}
.pill[data-slot="0"] i { background: var(--c-0); }
.pill[data-slot="1"] i { background: var(--c-1); }
.pill[data-slot="2"] i { background: var(--c-2); }
.pill[data-slot="3"] i { background: var(--c-3); }
.pill[data-slot="4"] i { background: var(--c-4); }
.pill:active { transform: scale(0.95); }
.pill[data-dim="true"] { opacity: 0.45; }
.pill[data-lit="true"] { background: var(--_pill-hover); }
.pill:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.pills:empty { display: none; }

:host([reduced-motion]) .seg,
:host([reduced-motion]) .dot,
:host([reduced-motion]) .btn,
:host([reduced-motion]) .pill { transition: none !important; animation: none !important; }
@media (prefers-reduced-motion: reduce) {
  .seg, .dot, .btn, .pill { transition: none !important; animation: none !important; }
}
`;

export class DpContextMeter extends HTMLElement {
  static observedAttributes = [
    "mode",
    "palette",
    "stroke",
    "theme",
    "compacted",
    "limit",
    "title",
    "compact-label",
    "restore-label",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._compacted = false;
    this._hoverKey = null;
    this._limitK = DEFAULT_LIMIT_K;
    this._fullSegments = [];
    this._compactedSegments = [];
    this._displayK = 0;
    this._raf = 0;
    this._waveTimer = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <section class="card" part="card" aria-label="容量用量">
        <div class="top">
          <h2 class="title" id="titleEl">上下文窗口</h2>
          <button type="button" class="btn" id="compactBtn" aria-pressed="false" hidden>压缩</button>
        </div>
        <div class="metric">
          <span class="num" id="numVal">0.0K</span>
          <span class="sub" id="subVal">/ ${DEFAULT_LIMIT_K}K</span>
        </div>
        <div class="viz">
          <div class="bar" id="bar" role="img" aria-label="用量色条"></div>
          <div class="field" id="field" role="img" aria-label="用量点阵"></div>
        </div>
        <div class="pills" id="pills" role="group" aria-label="按分类高亮"></div>
      </section>
    `;

    this._titleEl = root.getElementById("titleEl");
    this._btn = root.getElementById("compactBtn");
    this._num = root.getElementById("numVal");
    this._sub = root.getElementById("subVal");
    this._bar = root.getElementById("bar");
    this._field = root.getElementById("field");
    this._pills = root.getElementById("pills");
    this._segs = new Map();
    this._pillEls = new Map();
    this._dots = [];

    this._buildField();
    this._btn.addEventListener("click", () => this.toggleCompact());
  }

  get limit() {
    return this._limitK;
  }
  set limit(v) {
    const n = Number(v);
    this._limitK = Number.isFinite(n) && n > 0 ? n : DEFAULT_LIMIT_K;
    this._syncVisual(false);
  }

  get segments() {
    return this._fullSegments;
  }
  set segments(list) {
    this._fullSegments = Array.isArray(list)
      ? list.map((x, i) => ({
          key: String(x.key ?? `s${i}`),
          label: String(x.label ?? x.key ?? `项 ${i + 1}`),
          k: Math.max(0, Number(x.k ?? x.value) || 0),
          color: x.color || "",
        }))
      : [];
    this._rebuildSegments();
    this._displayK = this._totalK;
    this._syncVisual(false);
  }

  get compactedSegments() {
    return this._compactedSegments;
  }
  set compactedSegments(list) {
    this._compactedSegments = Array.isArray(list)
      ? list.map((x, i) => ({
          key: String(x.key ?? `s${i}`),
          label: String(x.label ?? x.key ?? `项 ${i + 1}`),
          k: Math.max(0, Number(x.k ?? x.value) || 0),
          color: x.color || "",
        }))
      : [];
    this._btn.hidden = this._compactedSegments.length === 0;
    this._syncVisual(false);
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get _items() {
    return this._compacted && this._compactedSegments.length ? this._compactedSegments : this._fullSegments;
  }

  get _totalK() {
    return Number(this._items.reduce((s, x) => s + x.k, 0).toFixed(1));
  }

  _buildField() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < DOTS; i++) {
      const d = document.createElement("span");
      d.className = "dot";
      const col = Math.floor(i / 8);
      d.style.setProperty("--cd", `${col * 12}ms`);
      frag.append(d);
      this._dots.push(d);
    }
    this._field.replaceChildren(frag);
  }

  _rebuildSegments() {
    this._bar.replaceChildren();
    this._pills.replaceChildren();
    this._segs.clear();
    this._pillEls.clear();

    this._fullSegments.forEach((item, idx) => {
      const slot = String(idx % 5);
      const s = document.createElement("span");
      s.className = "seg";
      s.dataset.key = item.key;
      s.dataset.slot = slot;
      if (item.color) s.style.background = item.color;
      s.style.setProperty("--d", `${idx * 24}ms`);
      s.addEventListener("pointerenter", () => this.highlight(item.key));
      s.addEventListener("pointerleave", () => this.highlight(null));
      this._bar.append(s);
      this._segs.set(item.key, s);

      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.dataset.key = item.key;
      b.dataset.slot = slot;
      const dot = document.createElement("i");
      dot.setAttribute("aria-hidden", "true");
      if (item.color) dot.style.background = item.color;
      const sp = document.createElement("span");
      sp.textContent = item.label;
      b.append(dot, sp);
      b.addEventListener("pointerenter", () => this.highlight(item.key));
      b.addEventListener("pointerleave", () => this.highlight(null));
      b.addEventListener("focus", () => this.highlight(item.key));
      b.addEventListener("blur", () => this.highlight(null));
      b.addEventListener("click", () => this.highlight(this._hoverKey === item.key ? null : item.key));
      this._pills.append(b);
      this._pillEls.set(item.key, b);
    });

    const free = document.createElement("span");
    free.className = "seg";
    free.dataset.key = "free";
    free.style.setProperty("--d", "120ms");
    this._bar.append(free);
    this._segs.set("free", free);

    this._btn.hidden = this._compactedSegments.length === 0;
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._fullSegments.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (typeof data.limit === "number" && data.limit > 0) this._limitK = data.limit;
        if (Array.isArray(data.segments)) this.segments = data.segments;
        if (Array.isArray(data.compactedSegments)) this.compactedSegments = data.compactedSegments;
      } catch {}
    }
    this._syncTextAttrs();
    this._compacted = this.hasAttribute("compacted") && this.getAttribute("compacted") !== "false";
    if (!this._segs.size) this._rebuildSegments();
    this._displayK = this._totalK;
    this._syncVisual(false);
  }

  _syncTextAttrs() {
    const lim = parseFloat(this.getAttribute("limit"));
    if (Number.isFinite(lim) && lim > 0) this._limitK = lim;
    this._titleEl.textContent = this.getAttribute("title") || "上下文窗口";
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    clearTimeout(this._waveTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "compacted") {
      const next = newVal !== null && newVal !== "false";
      if (next !== this._compacted) {
        this._compacted = next;
        this._syncVisual(true);
      }
    } else if (name === "limit" || name === "title" || name === "compact-label" || name === "restore-label") {
      this._syncTextAttrs();
      this._syncVisual(false);
    }
  }

  toggleCompact() {
    if (!this._compactedSegments.length) return;
    this.setCompacted(!this._compacted);
  }

  setCompacted(on) {
    const next = Boolean(on);
    if (next === this._compacted) return;
    this._compacted = next;
    this.toggleAttribute("compacted", next);
    this._syncVisual(true);
    this.dispatchEvent(
      new CustomEvent("dp-compact", {
        bubbles: true,
        composed: true,
        detail: { compacted: next, totalK: this._totalK, limitK: this._limitK },
      })
    );
  }

  highlight(key) {
    if (key === this._hoverKey) return;
    this._hoverKey = key;
    this._syncHighlight();
    const item = key ? this._items.find((x) => x.key === key) : null;
    this.dispatchEvent(
      new CustomEvent("dp-hover", {
        bubbles: true,
        composed: true,
        detail: item ? { key: item.key, label: item.label, k: item.k } : { key: null },
      })
    );
  }

  _animateNumber(target) {
    cancelAnimationFrame(this._raf);
    if (this._isReduced) {
      this._displayK = target;
      this._num.textContent = `${target.toFixed(1)}K`;
      return;
    }
    const start = this._displayK;
    const t0 = performance.now();
    const dur = 500;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      this._displayK = start + (target - start) * ease;
      this._num.textContent = `${this._displayK.toFixed(1)}K`;
      if (p < 1) this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  _syncVisual(animate) {
    const items = this._items;
    const total = this._totalK;
    const freeK = Math.max(0, this._limitK - total);

    const compactLbl = this.getAttribute("compact-label") || "压缩";
    const restoreLbl = this.getAttribute("restore-label") || "撤销";
    this._btn.setAttribute("aria-pressed", String(this._compacted));
    this._btn.textContent = this._compacted ? restoreLbl : compactLbl;

    if (animate) this._animateNumber(total);
    else this._num.textContent = `${total.toFixed(1)}K`;

    // 色条比例
    for (const item of items) {
      const seg = this._segs.get(item.key);
      if (seg) seg.style.flexGrow = String(item.k);
    }
    const freeSeg = this._segs.get("free");
    if (freeSeg) freeSeg.style.flexGrow = String(freeK);

    // 弹性压扁波纹
    if (animate && !this._isReduced) {
      this._bar.removeAttribute("data-wave");
      void this._bar.offsetWidth;
      this._bar.setAttribute("data-wave", "true");
      clearTimeout(this._waveTimer);
      this._waveTimer = setTimeout(() => this._bar.removeAttribute("data-wave"), 820);
    }

    // 160 格点阵按前缀和映射颜色归属
    let running = 0;
    const thresholds = items.map((item, idx) => {
      running += item.k;
      return { key: item.key, slot: String(idx % 5), color: item.color || "", end: Math.round((running / this._limitK) * DOTS) };
    });
    for (let i = 0; i < DOTS; i++) {
      let owner = "free";
      let slot = "";
      let color = "";
      for (const th of thresholds) {
        if (i < th.end) {
          owner = th.key;
          slot = th.slot;
          color = th.color;
          break;
        }
      }
      this._dots[i].dataset.key = owner;
      if (slot) this._dots[i].dataset.slot = slot;
      else delete this._dots[i].dataset.slot;
      this._dots[i].style.background = color || "";
    }

    this._syncHighlight();
  }

  _syncHighlight() {
    const k = this._hoverKey;
    const item = k ? this._items.find((x) => x.key === k) : null;
    if (item) {
      const pct = Math.round((item.k / this._limitK) * 100);
      this._sub.textContent = `${item.label} ${item.k.toFixed(1)}K · ${pct}%`;
      this._sub.classList.add("active");
    } else {
      this._sub.textContent = `/ ${this._limitK}K`;
      this._sub.classList.remove("active");
    }

    for (const [key, seg] of this._segs) {
      seg.dataset.dim = k && key !== k ? "true" : "false";
      seg.dataset.lit = k && key === k ? "true" : "false";
    }
    for (const d of this._dots) {
      const dk = d.dataset.key;
      d.dataset.dim = k && dk !== k ? "true" : "false";
      d.dataset.lit = k && dk === k ? "true" : "false";
    }
    for (const [key, pill] of this._pillEls) {
      pill.dataset.dim = k && key !== k ? "true" : "false";
      pill.dataset.lit = k && key === k ? "true" : "false";
    }
  }
}

if (!customElements.get("dp-context-meter")) {
  customElements.define("dp-context-meter", DpContextMeter);
}
