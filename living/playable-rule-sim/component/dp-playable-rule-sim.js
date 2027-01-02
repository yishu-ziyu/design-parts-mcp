/**
 * <dp-playable-rule-sim> — 可玩群体涌现沙盘
 *
 * 交互叙事法则来自 Vi Hart 与 Nicky Case 的《Parable of the Polygons》：结论不写给人背，让人自己拖滑块试出来。
 * 这里是独立编写的原创实现：14×10 棋盘上的圆点与三角两类小居民，按「周围同类占比」决定满不满意，
 * 不满意就带着表情轻晃，再跳向满意的空位。规则模型是经典的 Schelling 分居模型（公有领域的社会科学思想），
 * 代码、图形、文案全部原创，未使用任何原作源码或素材。
 *
 * 属性：threshold（偏好阈值 0–100，默认 33）/ diversity（追求适度多元 0–60，默认 0）/
 *       density（居民密度 0.3–0.9，默认 0.72）/ seed（开局随机种子）/ autoplay / theme="dark" / reduced-motion
 * 方法：step()、play()、pause()、shuffle()、resetDiscoveries()
 * 事件：dp-step、dp-shuffle、dp-settled、dp-discover（均 bubbles + composed）
 */

const COLS = 14;
const ROWS = 10;
const CELLS = COLS * ROWS;
const MAX_ROUNDS = 60;
const WOBBLE_MS = 460;
const MOVE_MS = 620;
const GAP_MS = 380;
const SEG_MIN = 40;
const SEG_SPAN = 60;

const SHAPE_NAME = ["圆点", "三角"];

const CARDS = [
  {
    id: "mix",
    title: "开局：几乎是混居",
    hint: "线索：点「打乱重来」，看看没人动手之前的样子。",
    body: (f) => `随机撒下的两类居民，邻居里同类只占 ${f.seg}%，接近五五开。此刻没有任何隔离。`,
  },
  {
    id: "tiny",
    title: "一点点偏好，撑起一堵墙",
    hint: "线索：把偏好阈值拖到 40% 以内，再点自动演化。",
    body: (f) => `你只要求 ${f.t}% 的邻居和自己一样，没有谁想隔离；几轮之后，全盘隔离度却涨到了 ${f.seg}%。`,
  },
  {
    id: "high",
    title: "要求越高，分得越彻底",
    hint: "线索：把偏好阈值拖到 55% 以上，看隔离度逼近满格。",
    body: (f) => `阈值提到 ${f.t}%，隔离度冲到 ${f.seg}%：几乎一色一片，交界处只剩几个落单的。`,
  },
  {
    id: "mixer",
    title: "适度多元，能拆掉这堵墙",
    hint: "线索：偏好保持 25% 以上，把「追求适度多元」拖到 20% 以上再演化。",
    body: (f) => `同样是 ${f.t}% 的偏好，加上「至少 ${f.mix}% 异类邻居」，隔离度只停在 ${f.seg}%。多一点包容，墙就立不起来。`,
  },
  {
    id: "rest",
    title: "均衡：人人满意，结果没人点过单",
    hint: "线索：让一局自动跑到「全员满意」为止。",
    body: (f) => `第 ${f.round} 轮，所有居民都满意，于是停了下来。每个人都只做了自己的小决定，合起来却是一个没人点名要的结果。`,
  },
];

const AGENT_SVG = [
  // 圆点
  `<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="body" cx="12" cy="12" r="10.4"/>` +
    `<g class="face"><circle class="eye" cx="8.8" cy="10.6" r="1.25"/><circle class="eye" cx="15.2" cy="10.6" r="1.25"/>` +
    `<path class="brow" d="M6.8 9.4 L10.4 8.2 M17.2 9.4 L13.6 8.2"/>` +
    `<path class="m m-ok" d="M8.8 14.4 Q12 17.4 15.2 14.4"/><path class="m m-lone" d="M9.6 15.6 H14.4"/>` +
    `<path class="m m-sad" d="M8.8 16.6 Q12 13.6 15.2 16.6"/></g></svg>`,
  // 三角
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="body" d="M12 4 L21.2 19.4 H2.8 Z" stroke-width="3.4" stroke-linejoin="round"/>` +
    `<g class="face" transform="translate(0 4.2)"><circle class="eye" cx="9.2" cy="10.6" r="1.2"/><circle class="eye" cx="14.8" cy="10.6" r="1.2"/>` +
    `<path class="brow" d="M7.4 9.6 L10.6 8.4 M16.6 9.6 L13.4 8.4"/>` +
    `<path class="m m-ok" d="M9.2 13.4 Q12 16 14.8 13.4"/><path class="m m-lone" d="M10 14.4 H14"/>` +
    `<path class="m m-sad" d="M9.2 15.2 Q12 12.6 14.8 15.2"/></g></svg>`,
];

const STYLES = `
:host {
  display: block; width: 100%; max-width: 920px; min-width: 0; container-type: inline-size;
  --_bg: var(--dp-surface, #ffffff);
  --_wash: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 12px);
  --_font: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif);
  --ease: cubic-bezier(0.23, 1, 0.32, 1);
  --spring: cubic-bezier(0.3, 1.12, 0.4, 1);
  color: var(--_ink);
  font-family: var(--_font);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #18181b);
  --_wash: var(--dp-surface-subtle, #242428);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #60a5fa);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.13));
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
button, input { font: inherit; color: inherit; }
button { border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

.wrap {
  --c-circle: var(--_accent);
  --c-tri: var(--dp-accent-2, color-mix(in srgb, var(--_ink) 76%, var(--_bg)));
  --face: var(--_bg);
  display: grid; gap: 16px; padding: 16px; min-width: 0;
  background: var(--_bg); color: var(--_ink);
  border: 1px solid var(--_line); border-radius: calc(var(--_radius) + 4px);
}
.head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; min-width: 0; }
.head h3 { font-size: 16px; line-height: 1.3; font-weight: 650; letter-spacing: 0.01em; }
.head p { font-size: 12.5px; line-height: 1.5; color: var(--_muted); margin-top: 2px; }
.legend { display: flex; gap: 12px; font-size: 12px; color: var(--_muted); align-items: center; }
.legend span { display: inline-flex; gap: 5px; align-items: center; }
.legend i { display: block; width: 11px; height: 11px; }
.legend .l-c { background: var(--c-circle); border-radius: 50%; }
.legend .l-t { background: var(--c-tri); clip-path: polygon(50% 6%, 100% 94%, 0 94%); }

.cols { display: grid; gap: 18px; min-width: 0; }
@container (min-width: 700px) {
  .cols { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 22px; }
}
.left, .right { display: grid; gap: 12px; align-content: start; min-width: 0; }

/* 棋盘 */
.board {
  padding: 6px; border-radius: var(--_radius); background: var(--_wash); border: 1px solid var(--_line);
  outline: none; touch-action: manipulation;
}
.board:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.layer { position: relative; width: 100%; aspect-ratio: ${COLS} / ${ROWS}; }
.layer::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background-image: radial-gradient(circle at center, var(--_line) 1.3px, transparent 1.9px);
  background-size: calc(100% / ${COLS}) calc(100% / ${ROWS});
}
.a {
  position: absolute; left: 0; top: 0; width: calc(100% / ${COLS}); height: calc(100% / ${ROWS});
  transform: translate(calc(var(--x) * 100%), calc(var(--y) * 100%));
  transition: transform ${MOVE_MS}ms var(--spring); transition-delay: var(--dl, 0ms);
  pointer-events: none;
}
.hop { position: absolute; inset: 8%; }
.a svg { display: block; width: 100%; height: 100%; overflow: visible; transform-origin: 50% 70%; }
.a .body { fill: currentColor; stroke: currentColor; }
.a.t0 { color: var(--c-circle); }
.a.t1 { color: var(--c-tri); }
.a .eye { fill: var(--face); }
.a .brow, .a .m { fill: none; stroke: var(--face); stroke-width: 1.6; stroke-linecap: round; }
.a .brow, .a .m { display: none; }
.a[data-s="ok"] .m-ok, .a[data-s="lone"] .m-lone, .a[data-s="sad"] .m-sad, .a[data-s="sad"] .brow { display: inline; }
.a.enter .hop { animation: enter 420ms var(--ease) both; animation-delay: var(--dl, 0ms); }
.a.sad svg { animation: fret 1.3s ease-in-out infinite alternate; animation-delay: var(--j, 0ms); }
.a.shake .hop { animation: shake ${WOBBLE_MS}ms ease-out both; }
.a.go .hop { animation: hop ${MOVE_MS}ms var(--ease) both; animation-delay: var(--dl, 0ms); }
.a.stuck .hop { animation: nope ${WOBBLE_MS}ms ease-out both; }
@keyframes enter { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: none; } }
@keyframes fret { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
@keyframes shake {
  0%, 100% { transform: translateX(0) rotate(0); }
  15% { transform: translateX(-6%) rotate(-9deg); } 35% { transform: translateX(6%) rotate(9deg); }
  55% { transform: translateX(-5%) rotate(-7deg); } 75% { transform: translateX(4%) rotate(5deg); }
}
@keyframes nope { 0%, 100% { transform: translateX(0); } 30% { transform: translateX(-5%); } 60% { transform: translateX(4%); } }
@keyframes hop {
  0% { transform: translateY(0) scale(1, 1); }
  18% { transform: translateY(6%) scale(1.08, 0.9); }
  52% { transform: translateY(-46%) scale(0.96, 1.06); }
  100% { transform: translateY(0) scale(1, 1); }
}
.lens {
  position: absolute; pointer-events: none; border: 2px dashed var(--_accent); border-radius: 10px;
  background: color-mix(in srgb, var(--_accent) 8%, transparent);
  transition: left 160ms var(--ease), top 160ms var(--ease), width 160ms var(--ease), height 160ms var(--ease), opacity 120ms ease-out;
}
.lens[hidden] { display: none; }
.tip { font-size: 12.5px; line-height: 1.5; color: var(--_muted); min-height: 2.9em; }
.tip b { color: var(--_ink); font-weight: 600; }

/* 操作 */
.actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.btn {
  min-height: 40px; padding: 0 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600;
  border: 1px solid var(--_line); background: var(--_bg); color: var(--_ink);
  display: inline-flex; align-items: center; gap: 6px;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 140ms var(--ease);
}
.btn svg { width: 14px; height: 14px; flex: none; fill: currentColor; }
.btn:active { transform: scale(0.97); }
.btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.btn.primary { background: var(--_accent); border-color: var(--_accent); color: var(--_bg); }
.btn:disabled { opacity: 0.5; cursor: default; }
.status { flex: 1 1 140px; min-width: 0; font-size: 12.5px; color: var(--_muted); line-height: 1.45; }

/* 滑块 */
.sliders { display: grid; gap: 12px; }
.sl { display: grid; gap: 6px; min-width: 0; padding: 12px 14px; border: 1px solid var(--_line); border-radius: var(--_radius); background: var(--_bg); }
.sl-h { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.sl-h b { font-size: 13.5px; font-weight: 650; }
.sl-h output { font-size: 15px; font-weight: 650; font-variant-numeric: tabular-nums; color: var(--_accent); }
.sl-d { font-size: 12px; line-height: 1.5; color: var(--_muted); min-height: 2.9em; }
input[type="range"] {
  --p: 0%; -webkit-appearance: none; appearance: none; width: 100%; height: 28px; background: transparent; cursor: pointer; touch-action: pan-y;
}
input[type="range"]:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; border-radius: 8px; }
input[type="range"]::-webkit-slider-runnable-track {
  height: 6px; border-radius: 99px; background: linear-gradient(to right, var(--_accent) var(--p), var(--_wash) var(--p)); border: 1px solid var(--_line);
}
input[type="range"]::-moz-range-track { height: 6px; border-radius: 99px; background: var(--_wash); border: 1px solid var(--_line); }
input[type="range"]::-moz-range-progress { height: 6px; border-radius: 99px; background: var(--_accent); }
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none; width: 22px; height: 22px; margin-top: -8px; border-radius: 50%;
  background: var(--_bg); border: 2px solid var(--_accent); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
}
input[type="range"]::-moz-range-thumb {
  width: 18px; height: 18px; border-radius: 50%; background: var(--_bg); border: 2px solid var(--_accent); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
}

/* 折线 */
.panel { padding: 12px 14px; border: 1px solid var(--_line); border-radius: var(--_radius); background: var(--_bg); min-width: 0; }
.readout { display: grid; gap: 2px; }
.readout .vd { display: flex; align-items: baseline; gap: 10px; }
.readout .k { font-size: 12.5px; color: var(--_muted); }
.readout .v { font-size: 30px; line-height: 1.1; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
.readout .d { font-size: 12px; color: var(--_muted); font-variant-numeric: tabular-nums; }
.chart { position: relative; height: 112px; margin: 10px 0 2px 30px; }
.chart svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.chart .grid { stroke: var(--_line); stroke-width: 1; vector-effect: non-scaling-stroke; }
.chart .base { stroke: var(--_muted); stroke-width: 1; stroke-dasharray: 3 4; vector-effect: non-scaling-stroke; }
.chart .mark { stroke: var(--_muted); stroke-width: 1; stroke-dasharray: 1 3; opacity: 0.7; vector-effect: non-scaling-stroke; }
.chart .area { fill: color-mix(in srgb, var(--_accent) 14%, transparent); stroke: none; }
.chart .line { fill: none; stroke: var(--_accent); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.chart .yl { position: absolute; left: -32px; width: 28px; text-align: right; transform: translateY(-50%); font-size: 10.5px; color: var(--_muted); font-variant-numeric: tabular-nums; }
.chart .dot { position: absolute; width: 10px; height: 10px; border-radius: 50%; background: var(--_accent); border: 2px solid var(--_bg); transform: translate(-50%, -50%); transition: left 300ms var(--ease), top 300ms var(--ease); }
.chart-note { display: flex; justify-content: space-between; gap: 8px; margin-left: 30px; font-size: 10.5px; color: var(--_muted); }

/* 发现卡 */
.found-h { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; font-weight: 650; }
.found-h span { font-weight: 500; font-size: 12px; color: var(--_muted); font-variant-numeric: tabular-nums; }
.cards { list-style: none; display: grid; gap: 8px; }
.card {
  display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 10px; padding: 10px 12px; min-width: 0;
  border: 1px solid var(--_line); border-radius: var(--_radius); background: var(--_bg);
}
.card .ic { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--_wash); color: var(--_muted); }
.card .ic svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.card h4 { font-size: 13px; line-height: 1.4; font-weight: 650; }
.card p { font-size: 12px; line-height: 1.55; color: var(--_muted); margin-top: 2px; }
.card[data-on="0"] { border-style: dashed; background: var(--_wash); }
.card[data-on="0"] h4 { color: var(--_muted); }
.card[data-on="1"] .ic { background: var(--_accent); color: var(--_bg); }
.card[data-on="1"] p { color: var(--_ink); opacity: 0.82; }
.card.fresh { animation: glow 1.8s ease-out 1; }
@keyframes glow {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--_accent) 55%, transparent); border-color: var(--_accent); }
  100% { box-shadow: 0 0 0 10px transparent; border-color: var(--_line); }
}
.foot { font-size: 11.5px; line-height: 1.5; color: var(--_muted); }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; clip-path: inset(50%); white-space: nowrap; }

@container (max-width: 420px) {
  .wrap { padding: 12px; gap: 12px; }
  .readout .v { font-size: 26px; }
}

@media (hover: hover) and (pointer: fine) {
  .btn:hover:not(:disabled) { background: var(--_wash); border-color: color-mix(in srgb, var(--_ink) 26%, var(--_line)); }
  .btn.primary:hover:not(:disabled) { background: color-mix(in srgb, var(--_accent) 88%, var(--_ink)); }
  input[type="range"]:hover::-webkit-slider-thumb { background: var(--_wash); }
  .card[data-on="1"]:hover { border-color: color-mix(in srgb, var(--_accent) 50%, var(--_line)); }
}
:host([reduced-motion]) *, :host([reduced-motion]) *::before, :host([reduced-motion]) *::after {
  animation: none !important; transition-duration: 1ms !important; transition-delay: 0ms !important;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition-duration: 1ms !important; transition-delay: 0ms !important; }
}
`;

const BODY = `
<div class="wrap" part="wrap">
  <div class="head">
    <div>
      <h3>群体涌现沙盘</h3>
      <p>拖动滑块，看微小的个人偏好怎样长成全盘隔离。</p>
    </div>
    <div class="legend" aria-hidden="true"><span><i class="l-c"></i>圆点</span><span><i class="l-t"></i>三角</span></div>
  </div>
  <div class="cols">
    <div class="left">
      <div class="board" id="board" role="group" tabindex="0">
        <div class="layer" id="layer" aria-hidden="true"><div class="lens" id="lens" hidden></div></div>
      </div>
      <p class="tip" id="tip" aria-live="polite"></p>
      <div class="actions">
        <button class="btn" id="step" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5v11l7-5.5zM12 2.5h1.8v11H12z"/></svg>单步</button>
        <button class="btn primary" id="play" type="button" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true" id="play-ic"><path d="M4 2.5v11l9-5.5z"/></svg><span id="play-t">自动演化</span></button>
        <button class="btn" id="shuffle" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2a5.8 5.8 0 1 0 5.6 7.3h-1.9A4 4 0 1 1 8 4l-.1 1.9L11.6 3 7.9.1z"/></svg>打乱重来</button>
        <p class="status" id="status" role="status"></p>
      </div>
      <div class="sliders">
        <label class="sl">
          <span class="sl-h"><b>个体偏好阈值</b><output id="t-out"></output></span>
          <input id="t-in" type="range" min="0" max="100" step="1" />
          <span class="sl-d" id="t-desc"></span>
        </label>
        <label class="sl">
          <span class="sl-h"><b>追求适度多元</b><output id="d-out"></output></span>
          <input id="d-in" type="range" min="0" max="60" step="1" />
          <span class="sl-d" id="d-desc"></span>
        </label>
      </div>
    </div>
    <div class="right">
      <div class="panel">
        <div class="readout"><span class="k">全盘隔离度（同类邻居平均占比）</span><span class="vd"><span class="v" id="seg-v"></span><span class="d" id="seg-d"></span></span></div>
        <div class="chart" id="chart">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" id="chart-svg"></svg>
          <span class="yl" style="top:0%">100%</span><span class="yl" style="top:50%">70%</span><span class="yl" style="top:83.3%">50%</span>
          <span class="dot" id="dot" hidden></span>
        </div>
        <div class="chart-note"><span>虚线 50%＝完全混居</span><span id="rounds-note">演化轮数 →</span></div>
      </div>
      <div>
        <div class="found-h">试出来的发现<span id="found-n"></span></div>
        <ol class="cards" id="cards"></ol>
      </div>
      <p class="foot">居民满意的条件只有一条：周围邻居里，同类占比落在自己的接受范围内。</p>
    </div>
  </div>
  <p class="sr" id="live" role="status" aria-live="polite"></p>
</div>
`;

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
function num(v, fallback) {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}
function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pct = (v) => Math.round(v * 100);

class DpPlayableRuleSim extends HTMLElement {
  static observedAttributes = ["threshold", "diversity", "density", "theme", "reduced-motion"];

  constructor() {
    super();
    this._initialized = false;
    this._timers = new Set();
    this._autoT = 0;
    this._playing = false;
    this._busy = false;
    this._round = 0;
    this._shuffles = 0;
    this._hist = [];
    this._marks = [];
    this._found = {};
    this._fresh = "";
    this._agents = [];
    this._cells = new Int16Array(CELLS).fill(-1);
    this._insp = -1;
    this._rand = Math.random;
    this._lastMoved = 0;
    this._settled = false;
    this._stalled = false;
  }

  /* ---------- 属性 ---------- */
  get threshold() { return clamp(Math.round(num(this.getAttribute("threshold"), 33)), 0, 100); }
  set threshold(v) { this.setAttribute("threshold", String(clamp(Math.round(num(v, 33)), 0, 100))); }
  get diversity() { return clamp(Math.round(num(this.getAttribute("diversity"), 0)), 0, 60); }
  set diversity(v) { this.setAttribute("diversity", String(clamp(Math.round(num(v, 0)), 0, 60))); }
  get _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  get _cap() { return Math.max(100 - this.diversity, this.threshold); }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true;
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = STYLES;
      const holder = document.createElement("div");
      holder.innerHTML = BODY;
      root.append(style, holder.firstElementChild);
      const q = (id) => root.getElementById(id);
      this._el = {
        board: q("board"), layer: q("layer"), lens: q("lens"), tip: q("tip"), status: q("status"), live: q("live"),
        step: q("step"), play: q("play"), playT: q("play-t"), playIc: q("play-ic"), shuffle: q("shuffle"),
        tIn: q("t-in"), tOut: q("t-out"), tDesc: q("t-desc"), dIn: q("d-in"), dOut: q("d-out"), dDesc: q("d-desc"),
        segV: q("seg-v"), segD: q("seg-d"), svg: q("chart-svg"), dot: q("dot"), roundsNote: q("rounds-note"),
        cards: q("cards"), foundN: q("found-n"),
      };
      this._bind();
      this._buildCards();
      this._syncSliders();
      this._newGame(false);
    } else {
      // 重挂：DOM 与状态都还在，只需恢复显示，不自动继续演化
      this._syncSliders();
      this._renderAll();
    }
    if (this.hasAttribute("autoplay") && !this._playing) this.play();
  }

  disconnectedCallback() {
    this._clearTimers();
    this._playing = false;
    this._busy = false;
    for (const a of this._agents) a.el.classList.remove("shake", "go", "stuck");
    if (this._initialized) this._syncPlayBtn();
  }

  attributeChangedCallback(name) {
    if (!this._initialized) return;
    if (name === "threshold" || name === "diversity") {
      this._syncSliders();
      this._noteMark();
      this._settled = false;
      this._stalled = false;
      this._renderAgents();
      this._renderStatus();
      this._renderChart();
      this._setButtons();
      if (this._insp >= 0) this._inspect(this._insp, true);
    } else if (name === "density") {
      this.shuffle();
    }
  }

  _later(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }
  _clearTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    this._autoT = 0;
  }

  /* ---------- 事件绑定（仅一次） ---------- */
  _bind() {
    const e = this._el;
    e.step.addEventListener("click", () => {
      this.pause();
      this.step();
    });
    e.play.addEventListener("click", () => (this._playing ? this.pause() : this.play()));
    e.shuffle.addEventListener("click", () => this.shuffle());
    e.tIn.addEventListener("input", () => (this.threshold = e.tIn.value));
    e.dIn.addEventListener("input", () => (this.diversity = e.dIn.value));
    e.board.addEventListener("pointermove", (ev) => {
      if (ev.pointerType === "mouse") this._inspect(this._cellAt(ev));
    });
    e.board.addEventListener("click", (ev) => this._inspect(this._cellAt(ev)));
    e.board.addEventListener("keydown", (ev) => {
      const k = ev.key;
      const d = k === "ArrowLeft" ? [-1, 0] : k === "ArrowRight" ? [1, 0] : k === "ArrowUp" ? [0, -1] : k === "ArrowDown" ? [0, 1] : null;
      if (!d) return;
      ev.preventDefault();
      const cur = this._insp < 0 ? Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2) : this._insp;
      const x = clamp((cur % COLS) + d[0], 0, COLS - 1);
      const y = clamp(Math.floor(cur / COLS) + d[1], 0, ROWS - 1);
      this._inspect(y * COLS + x);
    });
  }

  _cellAt(ev) {
    const r = this._el.layer.getBoundingClientRect();
    if (!r.width || !r.height) return -1;
    const x = Math.floor(((ev.clientX - r.left) / r.width) * COLS);
    const y = Math.floor(((ev.clientY - r.top) / r.height) * ROWS);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return -1;
    return y * COLS + x;
  }

  /* ---------- 规则核心 ---------- */
  _stat(pos, type, ignore) {
    const x = pos % COLS;
    const y = (pos / COLS) | 0;
    let s = 0;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const X = x + dx;
        const Y = y + dy;
        if (X < 0 || Y < 0 || X >= COLS || Y >= ROWS) continue;
        const k = Y * COLS + X;
        if (k === ignore) continue;
        const id = this._cells[k];
        if (id < 0) continue;
        n++;
        if (this._agents[id].type === type) s++;
      }
    }
    return { s, n };
  }
  _satisfied(s, n) {
    if (n === 0) return true;
    return s * 100 >= this.threshold * n && s * 100 <= this._cap * n;
  }
  _agentState(a) {
    const { s, n } = this._stat(a.pos, a.type, -1);
    if (n === 0) return "lone";
    return this._satisfied(s, n) ? "ok" : "sad";
  }
  _segregation() {
    let sum = 0;
    let m = 0;
    for (const a of this._agents) {
      const { s, n } = this._stat(a.pos, a.type, -1);
      if (n) {
        sum += s / n;
        m++;
      }
    }
    return m ? sum / m : 0.5;
  }
  _unhappy() {
    return this._agents.filter((a) => this._agentState(a) === "sad");
  }

  /* ---------- 新局 ---------- */
  _newGame(animate) {
    this._clearTimers();
    this._busy = false;
    this._playing = false;
    this._settled = false;
    this._stalled = false;
    const seed = Math.round(num(this.getAttribute("seed"), 7)) + this._shuffles * 101;
    this._shuffles++;
    this._rand = mulberry32(seed);
    const density = clamp(num(this.getAttribute("density"), 0.72), 0.3, 0.9);
    const count = Math.max(4, Math.round((CELLS * density) / 2) * 2);
    const order = [...Array(CELLS).keys()];
    for (let i = order.length - 1; i > 0; i--) {
      const j = (this._rand() * (i + 1)) | 0;
      [order[i], order[j]] = [order[j], order[i]];
    }
    this._cells.fill(-1);
    this._el.layer.querySelectorAll(".a").forEach((n) => n.remove());
    this._agents = [];
    for (let i = 0; i < count; i++) {
      const type = i % 2;
      const pos = order[i];
      const el = document.createElement("div");
      el.className = "a t" + type + (animate ? " enter" : "");
      el.innerHTML = '<div class="hop">' + AGENT_SVG[type] + "</div>";
      el.style.setProperty("--j", -((this._rand() * 1300) | 0) + "ms");
      if (animate) el.style.setProperty("--dl", Math.min(i * 5, 360) + "ms");
      this._agents.push({ type, pos, el });
      this._cells[pos] = i;
      this._el.layer.append(el);
    }
    this._round = 0;
    this._hist = [this._segregation()];
    this._marks = [];
    this._insp = -1;
    this._el.lens.hidden = true;
    this._renderAgents();
    if (animate) {
      this._later(() => {
        for (const a of this._agents) {
          a.el.classList.remove("enter");
          a.el.style.removeProperty("--dl");
        }
      }, 900);
    }
    this._check();
    this._renderAll();
    this._emit("dp-shuffle", { segregation: this._hist[0] });
  }

  /* ---------- 对外方法 ---------- */
  shuffle() {
    if (!this._initialized) return;
    this._newGame(!this._reduced);
  }
  play() {
    if (!this._initialized || this._playing) return;
    this._playing = true;
    this._settled = false;
    this._stalled = false;
    this._syncPlayBtn();
    this._renderStatus();
    this._auto();
  }
  pause() {
    if (!this._initialized) return;
    const was = this._playing;
    this._playing = false;
    if (this._autoT) {
      clearTimeout(this._autoT);
      this._timers.delete(this._autoT);
    }
    this._autoT = 0;
    if (was) {
      this._syncPlayBtn();
      this._renderStatus();
    }
  }
  resetDiscoveries() {
    this._found = {};
    this._fresh = "";
    if (this._initialized) {
      this._check();
      this._renderCards();
    }
  }
  step() {
    if (!this._initialized || this._busy) return;
    this._round_();
  }

  _auto() {
    if (!this._playing) return;
    if (this._busy) {
      this._autoT = this._later(() => this._auto(), 120);
      return;
    }
    this._round_(() => {
      if (!this._playing) return;
      if (this._settled || this._stalled || this._round >= MAX_ROUNDS) {
        this._playing = false;
        this._syncPlayBtn();
        this._renderStatus();
        return;
      }
      this._autoT = this._later(() => this._auto(), this._reduced ? 260 : GAP_MS);
    });
  }

  /** 走一轮：先让不满意的轻晃，再各自跳向满意的空位。 */
  _round_(done) {
    if (this._busy) return;
    const unhappy = this._unhappy();
    if (!unhappy.length) {
      this._settled = true;
      this._afterRound(0, false);
      done?.();
      return;
    }
    this._busy = true;
    this._setButtons();
    this._renderStatus();
    const quick = this._reduced;
    if (!quick) for (const a of unhappy) a.el.classList.add("shake");
    this._later(() => {
      for (const a of unhappy) a.el.classList.remove("shake");
      const rand = this._rand;
      const order = unhappy.slice();
      for (let i = order.length - 1; i > 0; i--) {
        const j = (rand() * (i + 1)) | 0;
        [order[i], order[j]] = [order[j], order[i]];
      }
      let moved = 0;
      const stuck = [];
      for (const a of order) {
        const from = a.pos;
        const cand = [];
        for (let c = 0; c < CELLS; c++) {
          if (this._cells[c] >= 0) continue;
          const { s, n } = this._stat(c, a.type, from);
          if (this._satisfied(s, n)) cand.push(c);
        }
        if (!cand.length) {
          stuck.push(a);
          continue;
        }
        const to = cand[(rand() * cand.length) | 0];
        this._cells[from] = -1;
        this._cells[to] = this._agents.indexOf(a);
        a.pos = to;
        a.el.style.setProperty("--dl", Math.min(moved * 14, 280) + "ms");
        if (!quick) a.el.classList.add("go");
        moved++;
      }
      if (!quick) for (const a of stuck) a.el.classList.add("stuck");
      this._renderAgents();
      this._later(() => {
        for (const a of this._agents) {
          a.el.classList.remove("go", "stuck");
          a.el.style.removeProperty("--dl");
        }
        this._busy = false;
        this._round++;
        this._afterRound(moved, true);
        done?.();
      }, quick ? 20 : MOVE_MS + 300);
    }, quick ? 0 : WOBBLE_MS);
  }

  _afterRound(moved, real) {
    this._lastMoved = moved;
    if (real) this._hist.push(this._segregation());
    const left = this._unhappy().length;
    this._settled = left === 0;
    this._stalled = left > 0 && moved === 0;
    this._check();
    this._renderAll();
    this._emit("dp-step", { round: this._round, moved, unhappy: left, segregation: this._hist[this._hist.length - 1] });
    if (this._settled) this._emit("dp-settled", { round: this._round });
  }

  /* ---------- 发现卡 ---------- */
  _check() {
    const seg = this._hist[this._hist.length - 1];
    const t = this.threshold;
    const d = this.diversity;
    const round = this._round;
    const unhappy = this._unhappy().length;
    const tests = {
      mix: round === 0 && seg < 0.6,
      tiny: round >= 1 && t > 0 && t <= 40 && seg >= 0.64,
      high: round >= 1 && t >= 55 && seg >= 0.9,
      mixer: round >= 3 && t >= 25 && d >= 20 && seg <= 0.66,
      rest: round >= 1 && t >= 10 && unhappy === 0,
    };
    for (const card of CARDS) {
      if (!Object.hasOwn(tests, card.id) || !tests[card.id] || Object.hasOwn(this._found, card.id)) continue;
      this._found[card.id] = { t, seg: pct(seg), mix: 100 - this._cap, round };
      this._fresh = card.id;
      this._emit("dp-discover", { id: card.id, title: card.title });
      this._say("解锁发现：" + card.title);
    }
  }

  _buildCards() {
    for (const card of CARDS) {
      const li = document.createElement("li");
      li.className = "card";
      li.dataset.id = card.id;
      li.innerHTML =
        '<span class="ic"></span><div><h4></h4><p></p></div>';
      this._el.cards.append(li);
    }
  }

  _renderCards() {
    let n = 0;
    for (const li of this._el.cards.children) {
      const card = CARDS.find((c) => c.id === li.dataset.id);
      const f = Object.hasOwn(this._found, card.id) ? this._found[card.id] : null;
      const on = !!f;
      if (on) n++;
      li.dataset.on = on ? "1" : "0";
      li.querySelector("h4").textContent = on ? card.title : "尚未解锁的发现";
      li.querySelector("p").textContent = on ? card.body(f) : card.hint;
      li.querySelector(".ic").innerHTML = on
        ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
        : '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.6"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7"/></svg>';
      li.setAttribute("aria-label", on ? "已解锁：" + card.title : "未解锁，" + card.hint);
      li.classList.toggle("fresh", this._fresh === card.id);
    }
    this._el.foundN.textContent = "已发现 " + n + " / " + CARDS.length;
    if (this._fresh) {
      const id = this._fresh;
      this._fresh = "";
      this._later(() => {
        const li = this._el.cards.querySelector('[data-id="' + id + '"]');
        if (li) li.classList.remove("fresh");
      }, 1900);
    }
  }

  /* ---------- 渲染 ---------- */
  _syncSliders() {
    const e = this._el;
    const t = this.threshold;
    const d = this.diversity;
    e.tIn.value = String(t);
    e.dIn.value = String(d);
    e.tIn.style.setProperty("--p", t + "%");
    e.dIn.style.setProperty("--p", (d / 60) * 100 + "%");
    e.tOut.textContent = t + "%";
    e.dOut.textContent = d + "%";
    const cap = this._cap;
    e.tDesc.textContent =
      t === 0 ? "完全不在乎邻居是谁，谁都满意。" : "周围邻居里，至少 " + t + "% 和自己同类，才满意；不然就想搬家。";
    e.dDesc.textContent =
      d === 0
        ? "不介意同类扎堆，同类越多越舒服。"
        : "同类也别超过 " + cap + "%，至少留 " + (100 - cap) + "% 异类邻居，太单一也会想搬。" + (cap - t < 15 ? "（范围很窄，居民很难满意）" : "");
    e.tIn.setAttribute("aria-valuetext", t + "%，" + e.tDesc.textContent);
    e.dIn.setAttribute("aria-valuetext", d + "%，" + e.dDesc.textContent);
  }

  _noteMark() {
    if (this._hist.length <= 1) return;
    const i = this._hist.length - 1;
    if (this._marks[this._marks.length - 1] !== i) this._marks.push(i);
  }

  _renderAgents() {
    for (const a of this._agents) {
      a.el.style.setProperty("--x", String(a.pos % COLS));
      a.el.style.setProperty("--y", String((a.pos / COLS) | 0));
      const s = this._agentState(a);
      a.el.dataset.s = s;
      a.el.classList.toggle("sad", s === "sad");
    }
  }

  _renderAll() {
    this._renderAgents();
    this._renderStatus();
    this._renderChart();
    this._renderCards();
    this._setButtons();
    this._syncPlayBtn();
    const seg = this._hist[this._hist.length - 1];
    const c = [0, 0];
    for (const a of this._agents) c[a.type]++;
    this._el.board.setAttribute(
      "aria-label",
      "居民棋盘：" + COLS + " 乘 " + ROWS + " 格，" + c[0] + " 个圆点，" + c[1] + " 个三角，空位 " + (CELLS - this._agents.length) +
        " 个；隔离度 " + pct(seg) + "%。用方向键逐格查看邻居。"
    );
    if (this._insp >= 0) this._inspect(this._insp, true);
    else this._el.tip.textContent = "悬停、点按或用方向键查看任一格的邻居账本。";
  }

  _renderStatus() {
    const n = this._unhappy().length;
    let text;
    if (this._busy) text = "第 " + (this._round + 1) + " 轮：不满意的居民正在找新家…";
    else if (this._settled) text = "第 " + this._round + " 轮 · 全员满意，演化停了。";
    else if (this._round === 0 && !this._playing) text = "第 0 轮 · 不满意 " + n + " 位。点「单步」或「自动演化」。";
    else if (this._stalled) text = "第 " + this._round + " 轮 · 还有 " + n + " 位不满意，但找不到合适的空位。";
    else if (this._round >= MAX_ROUNDS) text = "第 " + this._round + " 轮 · 仍有 " + n + " 位在小幅搬动，已停下。";
    else text = "第 " + this._round + " 轮 · 搬家 " + this._lastMoved + " 位 · 还剩 " + n + " 位不满意";
    if (this._el.status.textContent !== text) this._el.status.textContent = text;
  }

  _say(text) {
    this._el.live.textContent = text;
  }

  _setButtons() {
    this._el.step.disabled = this._busy || this._settled;
  }

  _syncPlayBtn() {
    const e = this._el;
    e.play.setAttribute("aria-pressed", this._playing ? "true" : "false");
    e.playT.textContent = this._playing ? "暂停" : "自动演化";
    e.playIc.innerHTML = this._playing ? '<path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/>' : '<path d="M4 2.5v11l9-5.5z"/>';
  }

  _renderChart() {
    const e = this._el;
    const h = this._hist;
    const seg = h[h.length - 1];
    e.segV.textContent = pct(seg) + "%";
    const delta = pct(seg) - pct(h[0]);
    e.segD.textContent = h.length > 1 ? "较开局 " + (delta >= 0 ? "+" : "") + delta : "开局";
    const xmax = Math.max(16, h.length - 1);
    const X = (i) => (i / xmax) * 100;
    const Y = (v) => 100 - ((clamp(v * 100, SEG_MIN, SEG_MIN + SEG_SPAN) - SEG_MIN) / SEG_SPAN) * 100;
    const pts = h.map((v, i) => X(i).toFixed(2) + "," + Y(v).toFixed(2));
    const ns = "http://www.w3.org/2000/svg";
    e.svg.replaceChildren();
    const add = (tag, attrs) => {
      const n = document.createElementNS(ns, tag);
      for (const k of Object.keys(attrs)) n.setAttribute(k, attrs[k]);
      e.svg.append(n);
    };
    add("line", { class: "grid", x1: 0, x2: 100, y1: 0, y2: 0 });
    add("line", { class: "grid", x1: 0, x2: 100, y1: 50, y2: 50 });
    add("line", { class: "base", x1: 0, x2: 100, y1: Y(0.5), y2: Y(0.5) });
    for (const m of this._marks) add("line", { class: "mark", x1: X(m), x2: X(m), y1: 0, y2: 100 });
    if (h.length > 1) {
      add("polygon", { class: "area", points: pts.join(" ") + " " + X(h.length - 1) + ",100 0,100" });
      add("polyline", { class: "line", points: pts.join(" ") });
    }
    e.dot.hidden = false;
    e.dot.style.left = X(h.length - 1) + "%";
    e.dot.style.top = Y(seg) + "%";
    e.roundsNote.textContent = "演化轮数 " + (h.length - 1) + " →";
  }

  /* ---------- 邻居账本 ---------- */
  _inspect(pos, force) {
    if (pos < 0 || !this._initialized) return;
    if (pos === this._insp && !force) return;
    this._insp = pos;
    const x = pos % COLS;
    const y = (pos / COLS) | 0;
    const x0 = Math.max(0, x - 1);
    const y0 = Math.max(0, y - 1);
    const x1 = Math.min(COLS - 1, x + 1);
    const y1 = Math.min(ROWS - 1, y + 1);
    const lens = this._el.lens;
    lens.hidden = false;
    lens.style.left = (x0 / COLS) * 100 + "%";
    lens.style.top = (y0 / ROWS) * 100 + "%";
    lens.style.width = ((x1 - x0 + 1) / COLS) * 100 + "%";
    lens.style.height = ((y1 - y0 + 1) / ROWS) * 100 + "%";
    const id = this._cells[pos];
    const tip = this._el.tip;
    tip.replaceChildren();
    const b = (t) => {
      const n = document.createElement("b");
      n.textContent = t;
      return n;
    };
    if (id < 0) {
      const around = this._stat(pos, 0, -1).n;
      tip.append("空位（第 " + (x + 1) + " 列、第 " + (y + 1) + " 行）：周围有 " + around + " 位居民，等着谁搬进来。");
      return;
    }
    const a = this._agents[id];
    const { s, n } = this._stat(a.pos, a.type, -1);
    const st = this._agentState(a);
    const verdict = st === "ok" ? "满意" : st === "lone" ? "身边没人，暂且满意" : "不满意";
    const ratio = n ? pct(s / n) + "%" : "—";
    tip.append(
      b(SHAPE_NAME[a.type]),
      "：邻居 " + n + " 位，同类 " + s + " 位（" + ratio + "）。接受范围 " + this.threshold + "%–" + this._cap + "% → ",
      b(verdict),
      "。"
    );
  }

  _emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}

if (!customElements.get("dp-playable-rule-sim")) customElements.define("dp-playable-rule-sim", DpPlayableRuleSim);
export { DpPlayableRuleSim };
