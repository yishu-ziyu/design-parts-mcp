// <dp-live-formula-tutor> — 边讲边写公式、图形实时联动的 AI 伴学黑板。
// 原创实现，零依赖单文件 Web Component；交互形态参考 X 上「对话式 AI 辅导界面」的公开演示画面，未复制任何源码、素材或文案。
// 属性：lesson（sine / parabola / bezier）stream（off 则直接写满）theme="dark" reduced-motion；事件 dp-lesson、dp-change。

const NS = "http://www.w3.org/2000/svg";
const TAU = Math.PI * 2;

const CSS = `
:host {
  --_bg: var(--dp-surface, #ffffff);
  --_bg2: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_r: var(--dp-radius, 12px);
  --_font: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif);
  --c-A: #2563eb; --c-w: #c2560c; --c-p: #15803d; --c-S: #0b7f94;
  --c-a: #7c3aed; --c-h: #15803d; --c-k: #c2560c;
  --c-P0: #2563eb; --c-P1: #c2560c; --c-P2: #15803d; --c-P3: #7c3aed; --c-t: #c2255c; --c-d: #0b7f94;
  display: block;
  font-family: var(--_font);
  color: var(--_ink);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #18181b);
  --_bg2: var(--dp-surface-subtle, #232327);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #6b95ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --c-A: #6ea0ff; --c-w: #ffa04d; --c-p: #4cd08c; --c-S: #4ed3e6;
  --c-a: #b69bff; --c-h: #4cd08c; --c-k: #ffa04d;
  --c-P0: #6ea0ff; --c-P1: #ffa04d; --c-P2: #4cd08c; --c-P3: #b69bff; --c-t: #ff7aa8; --c-d: #4ed3e6;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; cursor: pointer; appearance: none; -webkit-appearance: none; }
.board {
  container-type: inline-size;
  background: var(--_bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_r);
  padding: 14px;
  max-width: 1040px;
  margin: 0 auto;
  width: 100%;
  position: relative;
}
.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 14px; margin-bottom: 12px; }
.brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.av {
  flex: none; width: 30px; height: 30px; border-radius: 50%;
  display: grid; place-items: center;
  background: var(--_accent); color: var(--_bg);
  font-size: 12px; font-weight: 700; letter-spacing: 0.02em;
}
.ttl { font-size: 14px; font-weight: 650; line-height: 1.2; }
.sub { font-size: 12px; color: var(--_muted); line-height: 1.3; }
.tabs { display: flex; gap: 3px; padding: 3px; background: var(--_bg2); border: 1px solid var(--_line); border-radius: calc(var(--_r) * 0.8 + 2px); }
.tab {
  border: 0; background: transparent; padding: 5px 12px; min-height: 30px;
  border-radius: calc(var(--_r) * 0.8 - 1px); font-size: 13px; color: var(--_muted);
  transition: background-color 0.18s ease-out, color 0.18s ease-out;
}
.tab[aria-checked="true"] { background: var(--_bg); color: var(--_ink); font-weight: 600; box-shadow: 0 0 0 1px var(--_line); }
.acts { display: flex; gap: 6px; }
.btn {
  border: 1px solid var(--_line); background: transparent; padding: 5px 11px; min-height: 30px;
  border-radius: calc(var(--_r) * 0.8 - 1px); font-size: 12.5px; color: var(--_ink);
  transition: background-color 0.18s ease-out, transform 0.12s ease-out;
}
.btn:active, .chip:active { transform: scale(0.97); }
.tab:focus-visible, .btn:focus-visible, .chip:focus-visible, .cap:focus-visible, .hd:focus-visible, input:focus-visible {
  outline: 2px solid var(--_accent); outline-offset: 2px;
}
.hd:focus { outline: none; }
.hd:focus-visible .vis { stroke: var(--_ink); stroke-width: 3.5px; }

.cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); gap: 14px; align-items: start; }
@container (max-width: 660px) {
  .cols { grid-template-columns: minmax(0, 1fr); }
  .graphcol { order: -1; }
}
.chat { background: var(--_bg2); border: 1px solid var(--_line); border-radius: var(--_r); padding: 12px; min-width: 0; }
.askrow { display: flex; justify-content: flex-end; margin-bottom: 10px; }
.ask {
  max-width: 92%; padding: 7px 11px; font-size: 13px; line-height: 1.5;
  background: var(--_bg); border: 1px solid var(--_line); border-radius: var(--_r) var(--_r) 4px var(--_r);
}
.airow { display: flex; gap: 8px; align-items: flex-start; }
.airow .av { width: 24px; height: 24px; font-size: 10px; margin-top: 2px; }
.steps { flex: 1; min-width: 0; }
.step { padding: 7px 0 9px; border-top: 1px dashed var(--_line); }
.step:first-child { border-top: 0; padding-top: 2px; }
.narr { font-size: 13px; line-height: 1.6; margin-bottom: 5px; overflow-wrap: anywhere; }
.narr .off { visibility: hidden; }
.step[data-s="typing"] .narr .on::after {
  content: ""; display: inline-block; width: 2px; height: 1em; margin-left: 2px; vertical-align: -2px;
  background: var(--_accent); animation: blink 0.9s steps(2, jump-none) infinite;
}
.rows { display: grid; gap: 5px; }
.row {
  display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px;
  font-size: 15px; line-height: 1.5;
  opacity: 1; transform: none;
  transition: opacity 0.3s ease-out, transform 0.3s ease-out;
}
.step[data-s="pending"] .row, .step[data-s="typing"] .row { opacity: 0; transform: translateY(5px); pointer-events: none; }
.txt { white-space: pre-wrap; }
.num { font-variant-numeric: tabular-nums; font-weight: 600; }
.cap {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 26px; min-width: 26px; padding: 0 9px;
  border: 1.5px solid var(--c); border-radius: 999px;
  background: color-mix(in srgb, var(--c) 16%, var(--_bg));
  color: var(--_ink); font-size: 14px; font-weight: 600;
  font-variant-numeric: tabular-nums;
  transition: background-color 0.18s ease-out, box-shadow 0.18s ease-out, transform 0.18s ease-out;
}
.cap.on { background: color-mix(in srgb, var(--c) 42%, var(--_bg)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 26%, transparent); }
.hint { margin-top: 8px; padding: 9px 11px; background: var(--_bg); border: 1px solid var(--_line); border-left: 3px solid var(--_accent); border-radius: calc(var(--_r) * 0.7); }
.hint-k { font-size: 11px; font-weight: 650; letter-spacing: 0.06em; color: var(--_accent); margin-bottom: 3px; }
.hint-t { font-size: 13px; line-height: 1.6; min-height: 3.2em; overflow-wrap: anywhere; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.chip {
  border: 1px solid var(--_line); background: var(--_bg2); color: var(--_ink);
  min-height: 28px; padding: 3px 10px; border-radius: 999px; font-size: 12px;
  transition: background-color 0.18s ease-out, border-color 0.18s ease-out, transform 0.12s ease-out;
}

.graphcol { min-width: 0; }
.gbox { background: var(--_bg); border: 1px solid var(--_line); border-radius: var(--_r); padding: 6px; }
svg { display: block; width: 100%; height: auto; overflow: hidden; user-select: none; -webkit-user-select: none; }
svg text { font-family: var(--_font); }
.frame { fill: none; stroke: var(--_line); stroke-width: 1; }
.grid { stroke: var(--_line); stroke-width: 1; opacity: 0.7; }
.axis { stroke: var(--_muted); stroke-width: 1.3; opacity: 0.75; }
.tick { fill: var(--_muted); font-size: 10.5px; }
.g { transition: opacity 0.2s ease-out; }
.curve { fill: none; stroke: var(--_ink); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.ln { fill: none; stroke: var(--c, var(--_ink)); stroke-width: var(--sw, 2.2px); stroke-linecap: round; }
.ln.thick { --sw: 4px; }
.ln.dash { stroke-dasharray: 4 4; --sw: 1.6px; }
.ln.soft { stroke: var(--_muted); --sw: 1.3px; opacity: 0.8; }
.ar { fill: color-mix(in srgb, var(--c) 22%, transparent); stroke: none; }
.pt { fill: var(--c, var(--_ink)); stroke: var(--_bg); stroke-width: 2px; }
.pt.hollow { fill: var(--_bg); stroke: var(--c); stroke-width: 2.2px; }
.pt.small { fill: var(--_muted); stroke: var(--_bg); stroke-width: 1.5px; }
.tx { fill: var(--c, var(--_ink)); font-size: 12px; font-weight: 650; }
svg.focus .g:not(.hl) { opacity: 0.2; }
.g.hl { animation: pulse 0.9s ease-in-out infinite alternate; }
.hd { cursor: grab; touch-action: none; }
.hd.drag { cursor: grabbing; }
.hd .hit { fill: transparent; }
.hd .vis { fill: var(--c); stroke: var(--_bg); stroke-width: 2.5px; transition: stroke-width 0.15s ease-out; }
.hd .ring { fill: none; stroke: var(--c2); stroke-width: 3px; }
.hd .lab { fill: var(--c); font-size: 12.5px; font-weight: 700; paint-order: stroke; stroke: var(--_bg); stroke-width: 3px; stroke-linejoin: round; }
.hd.hl .vis { stroke-width: 4.5px; stroke: color-mix(in srgb, var(--c) 45%, var(--_bg)); }
.hd.hl { animation: none; }

.sliders { display: grid; gap: 6px; margin-top: 8px; }
.srow { display: grid; grid-template-columns: auto minmax(0, 1fr) 4.4em; gap: 8px; align-items: center; }
.srow .cap { min-height: 26px; font-size: 13px; }
.srow input[type="range"] { width: 100%; min-width: 0; margin: 0; accent-color: var(--c); height: 26px; }
.srow .sv { font-size: 13px; font-variant-numeric: tabular-nums; text-align: right; color: var(--_muted); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; }

@keyframes blink { 0% { opacity: 1; } 100% { opacity: 0; } }
@keyframes pulse { from { opacity: 1; stroke-width: var(--sw, 2.4px); } to { opacity: 0.6; stroke-width: calc(var(--sw, 2.4px) + 3px); } }

@media (hover: hover) and (pointer: fine) {
  .tab:hover:not([aria-checked="true"]) { background: color-mix(in srgb, var(--_ink) 7%, transparent); color: var(--_ink); }
  .btn:hover, .chip:hover { background: color-mix(in srgb, var(--_accent) 12%, transparent); border-color: var(--_accent); }
  .cap:hover { transform: translateY(-1px); }
}
@media (prefers-reduced-motion: reduce) {
  .g.hl { animation: none; --sw: 4px; }
  .step[data-s="typing"] .narr .on::after { animation: none; }
  .row, .cap, .tab, .btn, .chip, .g { transition: none; transform: none; }
  .step[data-s="pending"] .row, .step[data-s="typing"] .row { transform: none; }
}
:host([reduced-motion]) .g.hl { animation: none; --sw: 4px; }
:host([reduced-motion]) .step[data-s="typing"] .narr .on::after { animation: none; }
:host([reduced-motion]) .row, :host([reduced-motion]) .cap, :host([reduced-motion]) .tab,
:host([reduced-motion]) .btn, :host([reduced-motion]) .chip, :host([reduced-motion]) .g { transition: none; transform: none; }
:host([reduced-motion]) .step[data-s="pending"] .row, :host([reduced-motion]) .step[data-s="typing"] .row { transform: none; }
`;

const TEMPLATE = `
<style>${CSS}</style>
<div class="board">
  <div class="top">
    <div class="brand">
      <span class="av" aria-hidden="true">AI</span>
      <div><div class="ttl">公式伴学黑板</div><div class="sub">边讲边写，右图实时联动</div></div>
    </div>
    <div class="tabs" role="radiogroup" aria-label="选择课题"></div>
    <div class="acts">
      <button class="btn" type="button" data-act="replay">重讲一遍</button>
      <button class="btn" type="button" data-act="reset">复位</button>
    </div>
  </div>
  <div class="cols">
    <section class="chat" aria-label="AI 讲解">
      <div class="askrow"><div class="ask"></div></div>
      <div class="airow">
        <span class="av" aria-hidden="true">AI</span>
        <div class="steps"></div>
      </div>
      <div class="hint">
        <div class="hint-k">AI 提示</div>
        <div class="hint-t"></div>
        <div class="chips" role="group" aria-label="示范动作"></div>
      </div>
    </section>
    <section class="graphcol" aria-label="实时图形">
      <div class="gbox"><svg viewBox="0 0 500 300" data-dp-clip-ok="1" role="group"></svg></div>
      <div class="sliders"></div>
    </section>
  </div>
  <div class="sr" role="status" aria-live="polite"></div>
</div>`;

// ---------- 通用小工具 ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const f = (n, d = 2) => {
  const v = Math.abs(n) < 0.5 * Math.pow(10, -d) ? 0 : n;
  return v.toFixed(d).replace("-", "−");
};
const sg = (n, d = 2) => (n < 0 ? "− " : "+ ") + f(Math.abs(n), d);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const svgEl = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k of Object.keys(attrs)) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const setLine = (el, x1, y1, x2, y2) => {
  el.setAttribute("x1", x1.toFixed(1)); el.setAttribute("y1", y1.toFixed(1));
  el.setAttribute("x2", x2.toFixed(1)); el.setAttribute("y2", y2.toFixed(1));
};
const setText = (el, x, y, anchor) => {
  el.setAttribute("x", x.toFixed(1)); el.setAttribute("y", y.toFixed(1));
  if (anchor) el.setAttribute("text-anchor", anchor);
};
const pathOf = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");

function mapper(d) {
  const W = 500, H = 300, ml = 34, mr = 14, mt = 14, mb = 26;
  const pw = W - ml - mr, ph = H - mt - mb;
  return {
    W, H, ml, mt, pw, ph, d,
    X: (x) => ml + ((x - d.x0) / (d.x1 - d.x0)) * pw,
    Y: (y) => mt + ((d.y1 - y) / (d.y1 - d.y0)) * ph,
    ix: (px) => d.x0 + ((px - ml) / pw) * (d.x1 - d.x0),
    iy: (py) => d.y1 - ((py - mt) / ph) * (d.y1 - d.y0),
  };
}

// ---------- 课题一：正弦波 y = A·sin(ωx + φ) ----------
function sineX0(s) {
  const T = TAU / s.w;
  const raw = -s.p / s.w;
  return ((((raw + T / 2) % T) + T) % T) - T / 2;
}
const SINE = {
  id: "sine",
  tab: "正弦波",
  question: "为什么改一下 φ，整条波就左右平移了？A 和 ω 又各管什么？",
  dom: { x0: -4, x1: 9.6, y0: -2.8, y1: 2.6 },
  xticks: [[-Math.PI, "−π"], [0, "0"], [Math.PI, "π"], [TAU, "2π"], [3 * Math.PI, "3π"]],
  yticks: [[-2, "−2"], [-1, "−1"], [0, "0"], [1, "1"], [2, "2"]],
  init: { A: 1.4, w: 1.2, p: 0.8 },
  sliders: [
    { k: "A", label: "A 振幅", min: 0.3, max: 2.2, step: 0.05 },
    { k: "w", label: "ω 频率", min: 0.8, max: 3, step: 0.05 },
    { k: "p", label: "φ 相位", min: -3.14, max: 3.14, step: 0.02 },
  ],
  presets: [
    { label: "振幅拉到 2", set: { A: 2 } },
    { label: "相位左移 π/2", set: { p: 1.57 } },
    { label: "频率翻倍", set: { w: 2.4 } },
  ],
  sym: { A: "A", w: "ω", p: "φ", S: "S" },
  clamp(s) {
    s.A = clamp(s.A, 0.3, 2.2); s.w = clamp(s.w, 0.8, 3); s.p = clamp(s.p, -Math.PI, Math.PI);
  },
  steps: [
    { narr: "先认识三位主角：A 管高度，ω 管疏密，φ 管左右位置。", focus: ["A", "w", "p"],
      rows: [["y = ", { k: "A" }, " · sin(", { k: "w" }, " · x + ", { k: "p" }, ")"]] },
    { narr: "把你现在拖出来的数值代进去：", focus: [],
      rows: [["y = ", { k: "A", v: 1 }, " · sin(", { k: "w", v: 1 }, " · x ", { k: "p", v: "sgn" }, ")"]] },
    { narr: "周期只由 ω 决定，第一个上升过零点只由 φ 和 ω 决定：", focus: ["w", "p"],
      rows: [["T = 2π / ", { k: "w", v: 1 }, " = ", { live: "T" }], ["x₀ = −", { k: "p", v: 1 }, " / ", { k: "w", v: 1 }, " = ", { live: "x0" }]] },
    { narr: "图上的阴影是第一个半波的面积，拖动圆点看它变胖变瘦：", focus: ["S"],
      rows: [["S = 2 · ", { k: "A", v: 1 }, " / ", { k: "w", v: 1 }, " = ", { k: "S", v: 1 }]] },
  ],
  val(k, mode, s) {
    if (k === "A") return f(s.A);
    if (k === "w") return f(s.w);
    if (k === "p") return mode === "sgn" ? sg(s.p) : f(s.p);
    if (k === "S") return f((2 * s.A) / s.w);
    return "";
  },
  live(name, s) {
    if (name === "T") return f(TAU / s.w);
    if (name === "x0") return f(sineX0(s));
    return "";
  },
  build(add) {
    const r = {};
    r.area = add("path", "ar", "S");
    r.curve = add("path", "curve", "");
    r.amp = add("line", "ln thick", "A"); r.ampTx = add("text", "tx", "A"); r.ampTx.textContent = "A";
    r.phV = add("line", "ln dash", "p"); r.ph = add("line", "ln thick", "p");
    r.phTx = add("text", "tx", "p"); r.phTx.textContent = "x₀";
    r.per = add("line", "ln", "w"); r.perL = add("line", "ln", "w"); r.perR = add("line", "ln", "w");
    r.perTx = add("text", "tx", "w"); r.perTx.textContent = "T/2";
    return r;
  },
  update(r, s, m) {
    const { X, Y, d } = m;
    const T = TAU / s.w, x0 = sineX0(s);
    const pts = [];
    for (let x = d.x0; x <= d.x1 + 0.001; x += 0.08) pts.push([X(x), Y(s.A * Math.sin(s.w * x + s.p))]);
    r.curve.setAttribute("d", pathOf(pts));
    const lobe = [[X(x0), Y(0)]];
    for (let i = 0; i <= 36; i++) {
      const x = x0 + (T / 2) * (i / 36);
      lobe.push([X(x), Y(s.A * Math.sin(s.w * x + s.p))]);
    }
    lobe.push([X(x0 + T / 2), Y(0)]);
    r.area.setAttribute("d", pathOf(lobe) + "Z");
    const xp = x0 + T / 4;
    setLine(r.amp, X(xp), Y(0), X(xp), Y(s.A));
    setText(r.ampTx, X(xp) + 9, Y(s.A / 2) + 4);
    setLine(r.ph, X(0), Y(0), X(x0), Y(0));
    setLine(r.phV, X(x0), Y(0) - 22, X(x0), Y(0) + 22);
    setText(r.phTx, X(x0), Y(0) + 36, "middle");
    r.ph.style.opacity = Math.abs(x0) < 0.06 ? "0" : "";
    const yb = d.y0 + 0.26;
    setLine(r.per, X(x0), Y(yb), X(x0 + T / 2), Y(yb));
    setLine(r.perL, X(x0), Y(yb) - 5, X(x0), Y(yb) + 5);
    setLine(r.perR, X(x0 + T / 2), Y(yb) - 5, X(x0 + T / 2), Y(yb) + 5);
    setText(r.perTx, X(x0 + T / 4), Y(yb) - 8, "middle");
  },
  handles: [
    { id: "A", keys: "A", label: "A", aria: "振幅 A", range: [0.3, 2.2], step: { x: 0, y: 0.05 },
      pos: (s) => ({ x: sineX0(s) + TAU / s.w / 4, y: s.A }),
      set(s, x, y) { s.A = y; },
      v: (s) => s.A, text: (s) => "A = " + f(s.A) },
    { id: "p", keys: "p", label: "φ", aria: "相位 φ（第一个上升过零点）", range: [-3.14, 3.14], step: { x: 0.05, y: 0 },
      pos: (s) => ({ x: sineX0(s), y: 0 }),
      set(s, x) { s.p = -s.w * x; },
      v: (s) => s.p, text: (s) => "φ = " + f(s.p) },
    { id: "w", keys: "w", label: "ω", aria: "频率 ω（半个周期的终点）", range: [0.8, 3], step: { x: 0.05, y: 0 },
      pos: (s) => ({ x: sineX0(s) + TAU / s.w / 2, y: 0 }),
      set(s, x) {
        const x0 = sineX0(s);
        const half = Math.max(x - x0, 0.2);
        s.w = clamp(Math.PI / half, 0.8, 3);
        s.p = -s.w * x0;
      },
      v: (s) => s.w, text: (s) => "ω = " + f(s.w) },
  ],
  hint(k, s) {
    if (k === "A") return `A = ${f(s.A)}：波峰和波谷离中线都是 ${f(s.A)}，整条波只是上下拉伸，周期与左右位置纹丝不动。`;
    if (k === "w") return `ω = ${f(s.w)}：一个周期被压成 ${f(TAU / s.w)} 长。ω 越大波越密，半波阴影面积 2A/ω 反而越小。`;
    if (k === "p") return `φ = ${f(s.p)}：整条波向${s.p > 0 ? "左" : s.p < 0 ? "右" : "原位"}平移了 ${f(Math.abs(sineX0(s)))}，形状一点没变。相位只管左右。`;
    return "拖动右图的彩色圆点，或者把鼠标放到公式里的彩色符号上，看它对应图里的哪一段。";
  },
};

// ---------- 课题二：二次抛物线 y = a(x − h)² + k ----------
function parabRoots(s) {
  const q = -s.k / s.a;
  if (q <= 0) return null;
  const r = Math.sqrt(q);
  return [s.h - r, s.h + r];
}
const PARAB = {
  id: "parabola",
  tab: "抛物线",
  question: "顶点式 y = a(x − h)² + k 里，哪个数管开口，哪个数管顶点在哪？",
  dom: { x0: -6, x1: 6, y0: -5.5, y1: 7 },
  xticks: [[-4, "−4"], [-2, "−2"], [0, "0"], [2, "2"], [4, "4"]],
  yticks: [[-4, "−4"], [-2, "−2"], [0, "0"], [2, "2"], [4, "4"], [6, "6"]],
  init: { a: 0.5, h: 1, k: -2 },
  sliders: [
    { k: "a", label: "a 开口", min: -1.2, max: 1.2, step: 0.05 },
    { k: "h", label: "h 左右", min: -3, max: 3, step: 0.1 },
    { k: "k", label: "k 上下", min: -2.5, max: 3.5, step: 0.1 },
  ],
  presets: [
    { label: "开口向下", set: { a: -0.8, k: 3 } },
    { label: "顶点移到 (−2, 1)", set: { h: -2, k: 1 } },
    { label: "开口收窄", set: { a: 1.1 } },
  ],
  sym: { a: "a", h: "h", k: "k", S: "S" },
  clamp(s) {
    s.h = clamp(s.h, -3, 3); s.k = clamp(s.k, -2.5, 3.5);
    s.a = clamp(s.a, -1.2, 1.2);
    if (Math.abs(s.a) < 0.1) s.a = s.a < 0 ? -0.1 : 0.1;
  },
  steps: [
    { narr: "顶点式把抛物线拆成三个旋钮：a 管开口，h 管左右，k 管上下。", focus: ["a", "h", "k"],
      rows: [["y = ", { k: "a" }, " · (x − ", { k: "h" }, ")² + ", { k: "k" }]] },
    { narr: "代入你现在的数值：", focus: [],
      rows: [["y = ", { k: "a", v: 1 }, " · (x ", { k: "h", v: "neg" }, ")² ", { k: "k", v: "sgn" }]] },
    { narr: "括号和常数项直接露出顶点，对称轴是过顶点的竖线：", focus: ["h", "k"],
      rows: [["顶点 (", { k: "h", v: 1 }, ", ", { k: "k", v: 1 }, ")"], ["对称轴 x = ", { k: "h", v: 1 }]] },
    { narr: "令 y = 0 解出交点，两交点之间的阴影面积随之而定：", focus: ["S"],
      rows: [["x = ", { k: "h", v: 1 }, " ± √(−", { k: "k", v: 1 }, " / ", { k: "a", v: 1 }, ") → ", { live: "roots" }], ["S = |", { k: "a", v: 1 }, "| · d³ / 6 = ", { k: "S", v: 1 }]] },
  ],
  val(k, mode, s) {
    if (k === "a") return f(s.a);
    if (k === "h") return mode === "neg" ? sg(-s.h) : f(s.h);
    if (k === "k") return mode === "sgn" ? sg(s.k) : f(s.k);
    if (k === "S") {
      const rt = parabRoots(s);
      if (!rt) return "无阴影";
      const dd = rt[1] - rt[0];
      return f((Math.abs(s.a) * dd * dd * dd) / 6);
    }
    return "";
  },
  live(name, s) {
    if (name === "roots") {
      const rt = parabRoots(s);
      return rt ? `${f(rt[0])}, ${f(rt[1])}（d = ${f(rt[1] - rt[0])}）` : "没有交点";
    }
    return "";
  },
  build(add) {
    const r = {};
    r.area = add("path", "ar", "S");
    r.axis = add("line", "ln dash", "h");
    r.kg = add("line", "ln dash", "k");
    r.kTx = add("text", "tx", "k"); r.kTx.textContent = "k";
    r.hTx = add("text", "tx", "h"); r.hTx.textContent = "x = h";
    r.curve = add("path", "curve", "");
    r.abH = add("line", "ln dash", "a"); r.ab = add("line", "ln thick", "a");
    r.aTx = add("text", "tx", "a"); r.aTx.textContent = "1.5²·a";
    r.r1 = add("circle", "pt hollow", "S"); r.r2 = add("circle", "pt hollow", "S");
    r.r1.setAttribute("r", "5"); r.r2.setAttribute("r", "5");
    return r;
  },
  update(r, s, m) {
    const { X, Y, d } = m;
    const pts = [];
    for (let x = d.x0; x <= d.x1 + 0.001; x += 0.1) pts.push([X(x), Y(s.a * (x - s.h) * (x - s.h) + s.k)]);
    r.curve.setAttribute("d", pathOf(pts));
    setLine(r.axis, X(s.h), Y(d.y0), X(s.h), Y(d.y1));
    setLine(r.kg, X(d.x0), Y(s.k), X(s.h), Y(s.k));
    setText(r.kTx, X(d.x0) + 6, Y(s.k) - 6);
    setText(r.hTx, X(s.h) + 6, Y(d.y1) + 14);
    const xa = s.h + 1.5, ya = s.k + 2.25 * s.a;
    setLine(r.abH, X(s.h), Y(s.k), X(xa), Y(s.k));
    setLine(r.ab, X(xa), Y(s.k), X(xa), Y(ya));
    setText(r.aTx, X(xa) + 8, Y((s.k + ya) / 2) + 4);
    const rt = parabRoots(s);
    if (rt) {
      const lens = [];
      for (let i = 0; i <= 40; i++) {
        const x = rt[0] + ((rt[1] - rt[0]) * i) / 40;
        lens.push([X(x), Y(s.a * (x - s.h) * (x - s.h) + s.k)]);
      }
      r.area.setAttribute("d", pathOf(lens) + "Z");
      r.area.style.display = ""; r.r1.style.display = ""; r.r2.style.display = "";
      r.r1.setAttribute("cx", X(rt[0]).toFixed(1)); r.r1.setAttribute("cy", Y(0).toFixed(1));
      r.r2.setAttribute("cx", X(rt[1]).toFixed(1)); r.r2.setAttribute("cy", Y(0).toFixed(1));
    } else {
      r.area.style.display = "none"; r.r1.style.display = "none"; r.r2.style.display = "none";
    }
  },
  handles: [
    { id: "v", keys: "h k", ring: "h", label: "(h, k)", aria: "顶点 (h, k)", range: [-3, 3], step: { x: 0.1, y: 0.1 },
      pos: (s) => ({ x: s.h, y: s.k }),
      set(s, x, y) { s.h = x; s.k = y; },
      v: (s) => s.h, text: (s) => `顶点 (${f(s.h)}, ${f(s.k)})`, c: "k" },
    { id: "a", keys: "a", label: "a", aria: "开口 a", range: [-1.2, 1.2], step: { x: 0, y: 0.05 },
      pos: (s) => ({ x: s.h + 1.5, y: clamp(s.k + 2.25 * s.a, -5, 6.5) }),
      set(s, x, y) { s.a = (y - s.k) / 2.25; },
      v: (s) => s.a, text: (s) => "a = " + f(s.a) },
  ],
  hint(k, s) {
    const up = s.a > 0;
    if (k === "a") return `a = ${f(s.a)}：${up ? "开口向上" : "开口向下"}，|a| 越大越窄。顶点位置 (${f(s.h)}, ${f(s.k)}) 完全没动。`;
    if (k === "h" || k === "k" || k === "hk") return `顶点现在在 (${f(s.h)}, ${f(s.k)})：h 让整条曲线左右平移，k 让它上下平移，形状一点没变，${up ? "最低" : "最高"}值恰好是 k。`;
    return "拖动顶点圆点平移整条抛物线，拖 a 圆点改开口；公式里的彩色符号悬停就能对上图。";
  },
};

// ---------- 课题三：三次贝塞尔与切线 ----------
function bz(s) {
  const P = [[s.x0, s.y0], [s.x1, s.y1], [s.x2, s.y2], [s.x3, s.y3]];
  const t = s.t, u = 1 - t;
  const Q = [lerp(P[0], P[1], t), lerp(P[1], P[2], t), lerp(P[2], P[3], t)];
  const R = [lerp(Q[0], Q[1], t), lerp(Q[1], Q[2], t)];
  const B = lerp(R[0], R[1], t);
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return { P, Q, R, B, w, d: [3 * (R[1][0] - R[0][0]), 3 * (R[1][1] - R[0][1])] };
}
function bzAt(P, t) {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((i) => w[0] * P[0][i] + w[1] * P[1][i] + w[2] * P[2][i] + w[3] * P[3][i]);
}
const BEZ = {
  id: "bezier",
  tab: "贝塞尔",
  question: "曲线上某一点的切线，是怎么从四个控制点里插值出来的？",
  dom: { x0: 0, x1: 10, y0: 0, y1: 6 },
  xticks: [[0, "0"], [2, "2"], [4, "4"], [6, "6"], [8, "8"], [10, "10"]],
  yticks: [[0, "0"], [2, "2"], [4, "4"], [6, "6"]],
  init: { x0: 1, y0: 1.2, x1: 2.4, y1: 5, x2: 6.8, y2: 5.2, x3: 9, y3: 1.6, t: 0.4 },
  sliders: [{ k: "t", label: "t 进度", min: 0, max: 1, step: 0.01 }],
  presets: [
    { label: "t 走到 0.8", set: { t: 0.8 } },
    { label: "拉远 P₁", set: { x1: 3.4, y1: 5.7 } },
    { label: "压成 S 形", set: { y1: 5.4, y2: 0.7 } },
  ],
  sym: { t: "t", d: "B′(t)", P0: "P₀", P1: "P₁", P2: "P₂", P3: "P₃" },
  clamp(s) {
    for (let i = 0; i < 4; i++) { s["x" + i] = clamp(s["x" + i], 0.3, 9.7); s["y" + i] = clamp(s["y" + i], 0.3, 5.7); }
    s.t = clamp(s.t, 0, 1);
  },
  steps: [
    { narr: "三次贝塞尔由四个控制点按权重混合而成，t 从 0 走到 1。", focus: ["P0", "P1", "P2", "P3"],
      rows: [["B(", { k: "t" }, ") = (1−", { k: "t" }, ")³", { k: "P0" }, " + 3(1−", { k: "t" }, ")²", { k: "t" }, { k: "P1" }, " + 3(1−", { k: "t" }, ")", { k: "t" }, "²", { k: "P2" }, " + ", { k: "t" }, "³", { k: "P3" }]] },
    { narr: "t 取现在的值，四个权重分别是：", focus: ["t"],
      rows: [["B(", { k: "t", v: 1 }, ") = ", { k: "P0", v: "w0" }, "·", { k: "P0" }, " + ", { k: "P1", v: "w1" }, "·", { k: "P1" }, " + ", { k: "P2", v: "w2" }, "·", { k: "P2" }, " + ", { k: "P3", v: "w3" }, "·", { k: "P3" }], ["= ", { live: "B" }]] },
    { narr: "换个看法：相邻点各按 t 取一次插值，层层收缩，最后一层就是切线。", focus: ["t"],
      rows: [["Q = lerp(P, P′, ", { k: "t", v: 1 }, ")"], ["R = lerp(Q, Q′, ", { k: "t", v: 1 }, ")，B = lerp(R₀, R₁, ", { k: "t", v: 1 }, ")"]] },
    { narr: "最后一段 R₀→R₁ 的方向就是切线，乘 3 得到速度向量：", focus: ["d", "t"],
      rows: [[{ k: "d" }, " = 3·(R₁ − R₀) = ", { live: "d" }], ["斜率 m = Δy / Δx = ", { live: "m" }]] },
  ],
  val(k, mode, s) {
    if (k === "t") return f(s.t);
    if (mode && /^w\d$/.test(mode)) return f(bz(s).w[+mode[1]]);
    return "";
  },
  live(name, s) {
    const b = bz(s);
    if (name === "B") return `(${f(b.B[0])}, ${f(b.B[1])})`;
    if (name === "d") return `(${f(b.d[0])}, ${f(b.d[1])})`;
    if (name === "m") return Math.abs(b.d[0]) < 0.02 ? "竖直" : f(b.d[1] / b.d[0]);
    return "";
  },
  build(add, m) {
    const r = {};
    r.poly = add("path", "ln dash soft", "P0 P1 P2 P3");
    r.curve = add("path", "curve", "");
    r.q = add("path", "ln soft", "t");
    r.ext = add("line", "ln dash", "d");
    r.rr = add("line", "ln thick", "d");
    r.vec = add("line", "ln thick", "d");
    r.head = add("path", "ln thick", "d");
    r.dTx = add("text", "tx", "d"); r.dTx.textContent = "B′(t)";
    r.dots = [0, 1, 2, 3, 4].map(() => { const c = add("circle", "pt small", "t"); c.setAttribute("r", "3.5"); return c; });
    return r;
  },
  update(r, s, m) {
    const { X, Y } = m;
    const b = bz(s);
    const C = (p) => [X(p[0]), Y(p[1])];
    const pts = [];
    for (let i = 0; i <= 60; i++) pts.push(C(bzAt(b.P, i / 60)));
    r.curve.setAttribute("d", pathOf(pts));
    r.poly.setAttribute("d", pathOf(b.P.map(C)));
    r.q.setAttribute("d", pathOf(b.Q.map(C)));
    const R0 = C(b.R[0]), R1 = C(b.R[1]);
    setLine(r.rr, R0[0], R0[1], R1[0], R1[1]);
    const dx = R1[0] - R0[0], dy = R1[1] - R0[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const Bp = C(b.B);
    setLine(r.ext, Bp[0] - ux * 260, Bp[1] - uy * 260, Bp[0] + ux * 260, Bp[1] + uy * 260);
    const vl = clamp(len * 2.1, 22, 110);
    const ex = Bp[0] + ux * vl, ey = Bp[1] + uy * vl;
    setLine(r.vec, Bp[0], Bp[1], ex, ey);
    const hx = -ux, hy = -uy;
    const lx = ex + (hx * Math.cos(0.5) - hy * Math.sin(0.5)) * 9, ly = ey + (hx * Math.sin(0.5) + hy * Math.cos(0.5)) * 9;
    const rx = ex + (hx * Math.cos(-0.5) - hy * Math.sin(-0.5)) * 9, ry = ey + (hx * Math.sin(-0.5) + hy * Math.cos(-0.5)) * 9;
    r.head.setAttribute("d", `M${lx.toFixed(1)} ${ly.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}L${rx.toFixed(1)} ${ry.toFixed(1)}`);
    setText(r.dTx, ex + 6, ey - 6);
    const all = [b.Q[0], b.Q[1], b.Q[2], b.R[0], b.R[1]];
    all.forEach((p, i) => {
      const c = C(p);
      r.dots[i].setAttribute("cx", c[0].toFixed(1)); r.dots[i].setAttribute("cy", c[1].toFixed(1));
    });
  },
  handles: [0, 1, 2, 3].map((i) => ({
    id: "P" + i, keys: "P" + i, label: "P" + "₀₁₂₃"[i], aria: `控制点 P${i}`, range: [0.3, 9.7], step: { x: 0.1, y: 0.1 },
    pos: (s) => ({ x: s["x" + i], y: s["y" + i] }),
    set(s, x, y) { s["x" + i] = x; s["y" + i] = y; },
    v: (s) => s["x" + i], text: (s) => `P${i} = (${f(s["x" + i])}, ${f(s["y" + i])})`,
  })).concat([{
    id: "t", keys: "t", label: "t", aria: "曲线参数 t", range: [0, 1], step: { x: 0.02, y: 0.02 },
    pos: (s) => { const b = bz(s); return { x: b.B[0], y: b.B[1] }; },
    set(s, x, y) {
      const P = bz(s).P;
      let best = 1e9, bt = s.t;
      for (let i = 0; i <= 200; i++) {
        const t = i / 200, p = bzAt(P, t);
        const dd = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
        if (dd < best) { best = dd; bt = t; }
      }
      s.t = bt;
    },
    nudge(s, dx, dy, big) { s.t = clamp(s.t + (dx + dy) * 0.02 * big, 0, 1); },
    v: (s) => s.t, text: (s) => "t = " + f(s.t),
  }]),
  hint(k, s) {
    const b = bz(s);
    if (k === "t") {
      const i = b.w.indexOf(Math.max(...b.w));
      return `t = ${f(s.t)}：此刻权重最大的是 P${i}（${f(b.w[i])}），曲线正被它牵引。切线方向沿青色线段 R₀→R₁。`;
    }
    if (k === "P1" || k === "P0") return "起点处的切线永远沿 P₀→P₁ 的方向。P₁ 拉得越远，曲线离开起点时就沿这个方向冲得越久。";
    if (k === "P2" || k === "P3") return "终点处的切线永远沿 P₂→P₃ 的方向。曲线只经过 P₀ 和 P₃，P₁ 与 P₂ 只负责牵引。";
    return "拖动四个控制点改变形状，拖曲线上的粉色点改 t；悬停公式里的 P₀…P₃ 看它们的权重。";
  },
};

const LESSONS = { sine: SINE, parabola: PARAB, bezier: BEZ };
const ORDER = ["sine", "parabola", "bezier"];

class DpLiveFormulaTutor extends HTMLElement {
  static get observedAttributes() { return ["lesson", "stream"]; }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._tm = 0;
    this._anim = 0;
    this._liveT = 0;
    this._flashT = 0;
    this._drag = null;
    this._hov = null;
    this._fl = null;
    this._lessonId = "sine";
    this._states = {};
    this._streamDone = false;
    this._r = null;
    this._m = null;
    this._hintKey = "";
  }

  connectedCallback() {
    if (!this._built) {
      this._root.innerHTML = TEMPLATE;
      this._svg = this._root.querySelector("svg");
      this._buildTabs();
      this._built = true;
      const want = this.getAttribute("lesson");
      this._lessonId = want && Object.hasOwn(LESSONS, want) ? want : "sine";
      this._loadLesson(this._lessonId, true);
    } else if (!this._streamDone) {
      this._startStream();
    }
    this._bind();
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    this._stopTimers();
    this._drag = null;
    this._hov = null;
    this._fl = null;
    this._root.querySelectorAll(".hd.drag").forEach((n) => n.classList.remove("drag"));
    if (this._built) this._applyHL();
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._built || oldV === newV) return;
    if (name === "lesson" && newV && Object.hasOwn(LESSONS, newV) && newV !== this._lessonId) {
      this._loadLesson(newV, true);
    } else if (name === "stream") {
      if (newV === "off") this._finishStream();
    }
  }

  get lesson() { return this._lessonId; }
  set lesson(v) { this.setAttribute("lesson", v); }
  get params() { return { ...this._states[this._lessonId] }; }

  replay() {
    if (!this._built) return;
    this._stopTimers();
    this._startStream();
  }
  reset() {
    if (!this._built) return;
    this._tweenTo({ ...LESSONS[this._lessonId].init }, "");
  }
  applyPreset(i) {
    if (!this._built) return;
    const L = LESSONS[this._lessonId];
    const p = L.presets[i];
    if (p) this._tweenTo(p.set, Object.keys(p.set)[0]);
  }

  // ---------- 内部：定时器与生命周期 ----------
  _reduced() {
    return this.hasAttribute("reduced-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  _stopTimers() {
    if (this._tm) clearTimeout(this._tm);
    this._tm = 0;
    if (this._anim) cancelAnimationFrame(this._anim);
    this._anim = 0;
    if (this._liveT) clearTimeout(this._liveT);
    this._liveT = 0;
    if (this._flashT) clearTimeout(this._flashT);
    this._flashT = 0;
  }

  _bind() {
    if (this._ac) this._ac.abort();
    const ac = (this._ac = new AbortController());
    const opt = { signal: ac.signal };
    const root = this._root;
    root.addEventListener("click", (e) => {
      const act = e.target.closest?.("[data-act]");
      if (act) { act.dataset.act === "replay" ? this.replay() : this.reset(); return; }
      const tab = e.target.closest?.(".tab");
      if (tab) { this._switch(tab.dataset.id); return; }
      const chip = e.target.closest?.(".chip");
      if (chip) this.applyPreset(+chip.dataset.i);
    }, opt);
    root.addEventListener("keydown", (e) => {
      const tab = e.target.closest?.(".tab");
      if (tab && (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        const next = ORDER[(ORDER.indexOf(tab.dataset.id) + dir + ORDER.length) % ORDER.length];
        this._switch(next);
        this._root.querySelector(`.tab[data-id="${next}"]`)?.focus();
        return;
      }
      const hd = e.target.closest?.(".hd");
      if (hd) this._handleKey(e, hd);
    }, opt);
    // 符号 ↔ 图形双向悬停/聚焦高亮
    const over = (e) => {
      const n = e.target.closest?.("[data-hk]");
      this._hov = n ? n.dataset.hk.split(" ") : null;
      this._applyHL();
    };
    root.addEventListener("pointerover", over, opt);
    root.addEventListener("pointerout", (e) => {
      if (e.relatedTarget && this._root.contains(e.relatedTarget) && e.relatedTarget.closest?.("[data-hk]")) return;
      this._hov = null; this._applyHL();
    }, opt);
    root.addEventListener("focusin", (e) => {
      if (e.target.matches?.(":focus-visible")) over(e);
    }, opt);
    root.addEventListener("focusout", () => { this._hov = null; this._applyHL(); }, opt);
    // 图上拖动
    const svg = this._svg;
    svg.addEventListener("pointerdown", (e) => this._down(e), opt);
    svg.addEventListener("pointermove", (e) => this._move(e), opt);
    svg.addEventListener("pointerup", (e) => this._up(e), opt);
    svg.addEventListener("pointercancel", (e) => this._up(e), opt);
    svg.addEventListener("lostpointercapture", (e) => this._up(e), opt);
    // 滑块
    root.addEventListener("input", (e) => {
      const inp = e.target.closest?.("input[data-k]");
      if (!inp) return;
      this._cancelTween();
      const s = this._states[this._lessonId];
      s[inp.dataset.k] = parseFloat(inp.value);
      LESSONS[this._lessonId].clamp(s);
      this._refresh(inp.dataset.k);
    }, opt);
  }

  // ---------- 课题装载 ----------
  _buildTabs() {
    const wrap = this._root.querySelector(".tabs");
    wrap.replaceChildren();
    for (const id of ORDER) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tab"; b.dataset.id = id;
      b.setAttribute("role", "radio");
      b.textContent = LESSONS[id].tab;
      wrap.appendChild(b);
    }
  }

  _switch(id) {
    if (!Object.hasOwn(LESSONS, id) || id === this._lessonId) return;
    this.setAttribute("lesson", id);
    if (this._lessonId !== id) this._loadLesson(id, true);
  }

  _loadLesson(id, stream) {
    this._stopTimers();
    this._drag = null; this._hov = null; this._fl = null;
    this._lessonId = id;
    const L = LESSONS[id];
    if (!this._states[id]) this._states[id] = { ...L.init };
    const root = this._root;
    root.querySelectorAll(".tab").forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    root.querySelector(".ask").textContent = L.question;
    this._svg.setAttribute("aria-label", `${L.tab}课题的实时图形，圆点可拖动也可用方向键调整`);
    this._buildSteps(L);
    this._buildGraph(L);
    this._buildSliders(L);
    this._buildChips(L);
    this._hintKey = "";
    this._setHint(L.hint("", this._states[id]), true);
    this._refresh("", true);
    this.dispatchEvent(new CustomEvent("dp-lesson", { detail: { lesson: id }, bubbles: true, composed: true }));
    if (stream) this._startStream();
  }

  _buildSteps(L) {
    const box = this._root.querySelector(".steps");
    box.replaceChildren();
    this._valEls = [];
    L.steps.forEach((st, i) => {
      const step = document.createElement("div");
      step.className = "step"; step.dataset.i = String(i); step.dataset.s = "done";
      const narr = document.createElement("div");
      narr.className = "narr";
      const on = document.createElement("span"); on.className = "on"; on.textContent = st.narr;
      const off = document.createElement("span"); off.className = "off";
      narr.append(on, off);
      const rows = document.createElement("div"); rows.className = "rows";
      for (const parts of st.rows) {
        const row = document.createElement("div"); row.className = "row";
        for (const part of parts) {
          if (typeof part === "string") {
            const t = document.createElement("span"); t.className = "txt"; t.textContent = part; row.appendChild(t);
          } else if (part.live) {
            const t = document.createElement("span"); t.className = "num"; t.dataset.live = part.live; row.appendChild(t);
            this._valEls.push(t);
          } else {
            const b = document.createElement("button");
            b.type = "button"; b.className = "cap"; b.dataset.hk = part.k;
            b.style.setProperty("--c", `var(--c-${part.k})`);
            if (part.v) { b.dataset.val = part.k; b.dataset.mode = part.v === 1 ? "" : part.v; b.tabIndex = -1; this._valEls.push(b); }
            else {
              b.textContent = L.sym[part.k];
              b.setAttribute("aria-label", `符号 ${L.sym[part.k]}，聚焦时在右图高亮对应部分`);
            }
            row.appendChild(b);
          }
        }
        rows.appendChild(row);
      }
      step.append(narr, rows);
      box.appendChild(step);
    });
  }

  _buildGraph(L) {
    const svg = this._svg;
    svg.replaceChildren();
    const m = (this._m = mapper(L.dom));
    const defs = svgEl("defs", null, svg);
    const cp = svgEl("clipPath", { id: "plot" }, defs);
    svgEl("rect", { x: m.ml, y: m.mt, width: m.pw, height: m.ph }, cp);
    for (const [v, label] of L.xticks) {
      svgEl("line", { class: "grid", x1: m.X(v), y1: m.mt, x2: m.X(v), y2: m.mt + m.ph }, svg);
      const t = svgEl("text", { class: "tick", x: m.X(v), y: m.mt + m.ph + 16, "text-anchor": "middle" }, svg);
      t.textContent = label;
    }
    for (const [v, label] of L.yticks) {
      svgEl("line", { class: "grid", x1: m.ml, y1: m.Y(v), x2: m.ml + m.pw, y2: m.Y(v) }, svg);
      const t = svgEl("text", { class: "tick", x: m.ml - 6, y: m.Y(v) + 4, "text-anchor": "end" }, svg);
      t.textContent = label;
    }
    svgEl("line", { class: "axis", x1: m.ml, y1: m.Y(0), x2: m.ml + m.pw, y2: m.Y(0) }, svg);
    svgEl("line", { class: "axis", x1: m.X(0), y1: m.mt, x2: m.X(0), y2: m.mt + m.ph }, svg);
    svgEl("rect", { class: "frame", x: m.ml, y: m.mt, width: m.pw, height: m.ph }, svg);
    const layer = svgEl("g", { "clip-path": "url(#plot)" }, svg);
    const add = (tag, cls, keys, attrs) => {
      const e = svgEl(tag, attrs, layer);
      e.setAttribute("class", (keys ? "g " : "") + cls);
      if (keys) {
        e.dataset.g = keys;
        e.style.setProperty("--c", `var(--c-${keys.split(" ")[0]})`);
      }
      return e;
    };
    this._r = L.build(add, m);
    this._hd = {};
    const hg = svgEl("g", null, svg);
    for (const def of L.handles) {
      const g = svgEl("g", { class: "hd g", tabindex: "0", role: "slider" }, hg);
      g.dataset.hd = def.id; g.dataset.hk = def.keys; g.dataset.g = def.keys;
      g.style.setProperty("--c", `var(--c-${def.c || def.keys.split(" ")[0]})`);
      if (def.ring) g.style.setProperty("--c2", `var(--c-${def.ring})`);
      svgEl("circle", { class: "hit", r: 20 }, g);
      if (def.ring) svgEl("circle", { class: "ring", r: 11 }, g);
      svgEl("circle", { class: "vis", r: 7 }, g);
      const lab = svgEl("text", { class: "lab", x: 11, y: -11 }, g);
      lab.textContent = def.label;
      g.setAttribute("aria-label", def.aria);
      g.setAttribute("aria-valuemin", String(def.range[0]));
      g.setAttribute("aria-valuemax", String(def.range[1]));
      this._hd[def.id] = { g, def };
    }
  }

  _buildSliders(L) {
    const box = this._root.querySelector(".sliders");
    box.replaceChildren();
    this._sl = {};
    for (const sd of L.sliders) {
      const row = document.createElement("div"); row.className = "srow";
      row.style.setProperty("--c", `var(--c-${sd.k})`);
      const cap = document.createElement("button");
      cap.type = "button"; cap.className = "cap"; cap.dataset.hk = sd.k; cap.textContent = sd.label;
      cap.setAttribute("aria-label", `${sd.label}，悬停或聚焦高亮对应图形`);
      const inp = document.createElement("input");
      inp.type = "range"; inp.min = String(sd.min); inp.max = String(sd.max); inp.step = String(sd.step);
      inp.dataset.k = sd.k; inp.dataset.hk = sd.k;
      inp.setAttribute("aria-label", sd.label);
      const out = document.createElement("span"); out.className = "sv";
      row.append(cap, inp, out);
      box.appendChild(row);
      this._sl[sd.k] = { inp, out };
    }
  }

  _buildChips(L) {
    const box = this._root.querySelector(".chips");
    box.replaceChildren();
    L.presets.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.dataset.i = String(i); b.textContent = "试试：" + p.label;
      box.appendChild(b);
    });
  }

  // ---------- 流式讲解 ----------
  _startStream() {
    if (this._tm) { clearTimeout(this._tm); this._tm = 0; }
    const L = LESSONS[this._lessonId];
    const steps = [...this._root.querySelectorAll(".step")];
    this._streamDone = false;
    if (this.getAttribute("stream") === "off" || this._reduced()) { this._finishStream(); return; }
    steps.forEach((st) => {
      st.dataset.s = "pending";
      st.querySelector(".rows").inert = true;
      st.querySelector(".narr .on").textContent = "";
      st.querySelector(".narr .off").textContent = L.steps[+st.dataset.i].narr;
    });
    let i = 0;
    const nextStep = () => {
      if (i >= steps.length) { this._streamDone = true; this._tm = 0; this._announce("讲解完成，可以拖动右图圆点或悬停公式符号。"); return; }
      const st = steps[i], full = L.steps[i].narr;
      const on = st.querySelector(".narr .on"), off = st.querySelector(".narr .off");
      st.dataset.s = "typing";
      let n = 0;
      const tick = () => {
        n = Math.min(full.length, n + 1);
        on.textContent = full.slice(0, n);
        off.textContent = full.slice(n);
        if (n < full.length) { this._tm = setTimeout(tick, 24); return; }
        st.dataset.s = "done";
        st.querySelector(".rows").inert = false;
        this._flash(L.steps[i].focus || []);
        i++;
        this._tm = setTimeout(nextStep, 620);
      };
      tick();
    };
    this._tm = setTimeout(nextStep, 260);
  }

  _finishStream() {
    if (this._tm) clearTimeout(this._tm);
    this._tm = 0;
    const L = LESSONS[this._lessonId];
    this._root.querySelectorAll(".step").forEach((st) => {
      st.dataset.s = "done";
      st.querySelector(".rows").inert = false;
      st.querySelector(".narr .on").textContent = L.steps[+st.dataset.i].narr;
      st.querySelector(".narr .off").textContent = "";
    });
    this._streamDone = true;
  }

  _flash(keys) {
    if (this._flashT) clearTimeout(this._flashT);
    this._flashT = 0;
    this._fl = keys && keys.length ? keys : null;
    this._applyHL();
    if (!this._fl) return;
    this._flashT = setTimeout(() => { this._flashT = 0; this._fl = null; this._applyHL(); }, 1300);
  }

  // ---------- 联动：高亮 / 刷新 ----------
  _applyHL() {
    if (!this._svg) return;
    const keys = this._drag ? this._drag.keys : this._hov || this._fl;
    const set = keys ? new Set(keys) : null;
    let any = false;
    this._svg.querySelectorAll("[data-g]").forEach((n) => {
      const on = !!set && n.dataset.g.split(" ").some((k) => set.has(k));
      n.classList.toggle("hl", on);
      if (on) any = true;
    });
    this._svg.classList.toggle("focus", any);
    this._root.querySelectorAll(".cap").forEach((c) => {
      c.classList.toggle("on", !!set && set.has(c.dataset.hk || (c.dataset.val || "")));
    });
  }

  _refresh(key, silent) {
    const L = LESSONS[this._lessonId];
    const s = this._states[this._lessonId];
    L.update(this._r, s, this._m);
    for (const el of this._valEls) {
      el.textContent = el.dataset.live ? L.live(el.dataset.live, s) : L.val(el.dataset.val, el.dataset.mode, s);
      if (el.dataset.val) el.setAttribute("aria-label", `${L.sym[el.dataset.val]} = ${el.textContent}`);
    }
    for (const sd of L.sliders) {
      const o = this._sl[sd.k];
      o.inp.value = String(s[sd.k]);
      o.out.textContent = f(s[sd.k]);
    }
    for (const id of Object.keys(this._hd)) {
      const { g, def } = this._hd[id];
      const p = def.pos(s);
      g.setAttribute("transform", `translate(${this._m.X(p.x).toFixed(1)} ${this._m.Y(p.y).toFixed(1)})`);
      g.setAttribute("aria-valuenow", String(+def.v(s).toFixed(3)));
      g.setAttribute("aria-valuetext", def.text(s));
    }
    if (key) { this._hintKey = key; this._setHint(L.hint(key, s)); }
    if (!silent) this.dispatchEvent(new CustomEvent("dp-change", { detail: { lesson: this._lessonId, params: { ...s } }, bubbles: true, composed: true }));
  }

  _setHint(text, quiet) {
    this._root.querySelector(".hint-t").textContent = text;
    if (quiet) return;
    if (this._liveT) clearTimeout(this._liveT);
    this._liveT = setTimeout(() => { this._liveT = 0; this._announce(text); }, 800);
  }
  _announce(text) {
    const sr = this._root.querySelector(".sr");
    if (sr) sr.textContent = text;
  }

  // ---------- 缓动到目标 ----------
  _cancelTween() {
    if (this._anim) cancelAnimationFrame(this._anim);
    this._anim = 0;
  }
  _tweenTo(target, key) {
    this._cancelTween();
    const s = this._states[this._lessonId];
    const L = LESSONS[this._lessonId];
    const from = {};
    for (const k of Object.keys(target)) from[k] = s[k];
    const dur = this._reduced() ? 0 : 650;
    const mk = /^[xy](\d)$/.exec(key || "");
    if (mk) key = "P" + mk[1];
    const t0 = performance.now();
    const fin = () => {
      for (const k of Object.keys(target)) s[k] = target[k];
      L.clamp(s);
      this._refresh(key || "");
      if (!key) this._setHint(L.hint("", s));
      this._anim = 0;
    };
    if (!dur) { fin(); return; }
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      if (p >= 1) { fin(); return; }
      for (const k of Object.keys(target)) s[k] = from[k] + (target[k] - from[k]) * e;
      L.clamp(s);
      this._refresh(key || "");
      this._anim = requestAnimationFrame(step);
    };
    this._anim = requestAnimationFrame(step);
  }

  // ---------- 拖动 / 键盘 ----------
  _svgPt(e) {
    const ctm = this._svg.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: this._m.ix(pt.x), y: this._m.iy(pt.y) };
  }
  _down(e) {
    const g = e.target.closest?.(".hd");
    if (!g || (e.pointerType === "mouse" && e.button !== 0)) return;
    const h = this._hd[g.dataset.hd];
    const p = this._svgPt(e);
    if (!h || !p) return;
    this._cancelTween();
    const s = this._states[this._lessonId];
    const cur = h.def.pos(s);
    this._drag = { id: h.def.id, pid: e.pointerId, ox: cur.x - p.x, oy: cur.y - p.y, keys: h.def.keys.split(" ") };
    g.classList.add("drag");
    try { g.setPointerCapture(e.pointerId); } catch (_) { /* 指针已失效 */ }
    g.focus({ preventScroll: true });
    e.preventDefault();
    this._applyHL();
  }
  _move(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pid) return;
    const p = this._svgPt(e);
    if (!p) return;
    const L = LESSONS[this._lessonId];
    const s = this._states[this._lessonId];
    const def = this._hd[d.id].def;
    def.set(s, p.x + d.ox, p.y + d.oy);
    L.clamp(s);
    this._refresh(d.keys.length > 1 ? d.keys.join("") : d.keys[0]);
  }
  _up(e) {
    const d = this._drag;
    if (!d || (e && e.pointerId !== undefined && e.pointerId !== d.pid)) return;
    this._drag = null;
    this._hd[d.id]?.g.classList.remove("drag");
    this._applyHL();
  }
  _handleKey(e, g) {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!dir) return;
    const h = this._hd[g.dataset.hd];
    if (!h) return;
    e.preventDefault();
    this._cancelTween();
    const L = LESSONS[this._lessonId];
    const s = this._states[this._lessonId];
    const big = e.shiftKey ? 5 : 1;
    if (h.def.nudge) h.def.nudge(s, dir[0], dir[1], big);
    else {
      const cur = h.def.pos(s);
      h.def.set(s, cur.x + dir[0] * h.def.step.x * big, cur.y + dir[1] * h.def.step.y * big);
    }
    L.clamp(s);
    const ks = h.def.keys.split(" ");
    this._refresh(ks.length > 1 ? ks.join("") : ks[0]);
  }
}

if (!customElements.get("dp-live-formula-tutor")) customElements.define("dp-live-formula-tutor", DpLiveFormulaTutor);
export { DpLiveFormulaTutor };
