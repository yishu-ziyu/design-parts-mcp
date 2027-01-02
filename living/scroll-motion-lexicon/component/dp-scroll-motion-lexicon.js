// <dp-scroll-motion-lexicon>：五个容易混淆的滚动动效术语，共用一根滚动滑轨的五格实时同步微缩视窗。
// 零依赖原生 Web Component。属性：term（parallax|pin|scrub|reveal|snap）、depth（soft|normal|deep）、theme="dark"、reduced-motion。
// 方法：play() 演示前进·停顿·回滚；reset(to) 归零；replay() 归零并演示。事件：dp-lexicon-term。

const VH = 250; // 每格视窗高度（px）
const L = 1000; // 共用滑轨总长（虚拟滚距）
const THUMB = 50; // 格内滚动条滑块高度 = VH * VH / (VH + L)
const PIN = { natural: 160, top: 12, h: 30, secA: 120, secB: 820 };
const PIN_START = PIN.natural - PIN.top; // 148
const PIN_END = PIN.secB - PIN.h - PIN.top; // 778
const SCRUB = [250, 800];
const THRESH = 188; // 视窗高度 75% 处的触发线
const CARD_Y = [330, 550, 770];
const REVEAL_AT = CARD_Y.map((y) => y - THRESH); // 142 / 362 / 582
const SNAP_GAP = 250;
const INIT_S = 380;
const RATES = { soft: [0.5, 0.75, 1], normal: [0.15, 0.4, 1], deep: [0.04, 0.22, 1] };
const ORDER = ["parallax", "pin", "scrub", "reveal", "snap"];
const TOUR = [
  { to: 620, d: 2600, label: "前进" },
  { to: 620, d: 1500, label: "停顿" },
  { to: 1000, d: 1400, label: "前进" },
  { to: 1000, d: 1400, label: "停顿" },
  { to: 260, d: 2200, label: "回滚" },
  { to: 260, d: 1600, label: "停顿" },
];

const TERMS = {
  parallax: {
    no: 1, en: "Parallax", zh: "多层视差", full: "视差滚动", short: "Parallax",
    dzh: "多层内容随滚动以不同速率位移，近处快、远处慢，靠速度差制造景深。位置只取决于滚距，所以完全可逆。",
    den: "Layers translate at different rates relative to scroll, so nearer layers move faster than distant ones and depth appears.",
    drive: "滚距 × 各层速率", back: "原路退回", stop: "全部静止",
    code: "layer.y = -scrollY * rate;\n// 远 0.15 · 中 0.4 · 近 1\n// 只动 transform，不改 top；速率差别过大会晕",
  },
  pin: {
    no: 2, en: "Pin / Sticky", zh: "区间钉住", full: "钉住与吸顶", short: "Pin",
    dzh: "滚距落在某个区间内，元素固定在视口的一个位置；到区间尽头（或父容器尽头）再随内容滚走。",
    den: "While scroll is inside a range, an element stays fixed at a viewport offset; past the range it releases and scrolls away.",
    drive: "滚距落入区间", back: "区间内再次钉住，出区放开", stop: "钉在原处",
    code: "position: sticky; top: 12px;\n/* 父容器走完，自动放开 */\n// 脚本版：pin: true, start: \"top 12px\", end: \"+=620\"",
  },
  scrub: {
    no: 3, en: "Scrub", zh: "时间轴绑定", full: "滚动擦洗", short: "Scrub",
    dzh: "动画的进度严格等于滚距的进度：滚多少走多少，停下就冻结在当前帧，回滚就倒放。时间由滚动给，不由时钟给。",
    den: "Animation progress is bound to scroll distance: it advances, freezes and reverses exactly with the scroll position.",
    drive: "滚距 = 时间轴", back: "倒放", stop: "冻结当前帧",
    code: "p = clamp((scrollY - start) / (end - start), 0, 1);\nel.style.transform = `translateX(${p * 100}%) rotate(${p * 180}deg)`;\n/* CSS：animation-timeline: scroll(); */",
  },
  reveal: {
    no: 4, en: "Trigger Reveal", zh: "越线触发", full: "触发式显现", short: "Reveal",
    dzh: "元素越过视口里的一条阈值线时，触发一段由时钟驱动的动画，之后与滚动无关。回滚不会收回，只有重置才能再播。",
    den: "Crossing a viewport threshold fires a time-based animation once; afterwards it plays out independently of scroll.",
    drive: "越过阈值线（事件）", back: "不收回，只播一次", stop: "动画自己播完",
    code: "new IntersectionObserver(([e], io) => {\n  if (e.isIntersecting) { el.classList.add(\"on\"); io.disconnect(); }\n}, { rootMargin: \"0px 0px -25% 0px\" });",
  },
  snap: {
    no: 5, en: "Scroll Snap", zh: "松手磁吸", full: "滚动吸附", short: "Snap",
    dzh: "滚动过程中内容自由移动，松手后自动滑到最近的停靠点。它是事件（松手）驱动的，不是滚距驱动的。",
    den: "Content moves freely during the gesture; when scrolling ends it settles on the nearest snap point.",
    drive: "松手（事件）", back: "松手后吸到最近停靠点", stop: "自己滑到停靠点",
    code: "scroll-snap-type: y mandatory;\n.panel { scroll-snap-align: start; }\n/* proximity 只在靠近停靠点时吸附 */",
  },
};

const CSS = `
*{box-sizing:border-box}
:host{
  --_bg:var(--dp-surface,#ffffff);
  --_sub:var(--dp-surface-subtle,#f5f5f4);
  --_ink:var(--dp-ink,#18181b);
  --_muted:var(--dp-muted,#71717a);
  --_accent:var(--dp-accent,#2563eb);
  --_line:var(--dp-line,rgba(24,24,27,0.12));
  --_r:var(--dp-radius,12px);
  --_font:var(--dp-font,system-ui,-apple-system,sans-serif);
  display:block;width:100%;max-width:1040px;margin-inline:auto;min-width:0;color:var(--_ink);font-family:var(--_font);
}
:host([theme="dark"]){
  --_bg:var(--dp-surface,#18181b);
  --_sub:var(--dp-surface-subtle,#232328);
  --_ink:var(--dp-ink,#f4f4f5);
  --_muted:var(--dp-muted,#a1a1aa);
  --_accent:var(--dp-accent,#60a5fa);
  --_line:var(--dp-line,rgba(244,244,245,0.16));
}
.root{container-type:inline-size;display:grid;gap:14px;min-width:0;padding:16px;background:var(--_bg);color:var(--_ink);font-family:var(--_font);border:1px solid var(--_line);border-radius:var(--_r)}
.top{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px}
.top h3{margin:0;font-size:16px;font-weight:650;line-height:1.3}
.top p{margin:3px 0 0;font-size:12.5px;line-height:1.5;color:var(--_muted);max-width:56ch}
.acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.phase{min-width:2.4em;font-size:12px;font-weight:650;color:var(--_accent)}
.btn{min-height:32px;padding:6px 11px;font:inherit;font-size:12px;color:var(--_ink);background:var(--_sub);border:1px solid var(--_line);border-radius:calc(var(--_r) - 3px);cursor:pointer;transition:background-color 160ms ease-out,border-color 160ms ease-out,transform 160ms ease-out,opacity 160ms ease-out}
.btn:active{transform:scale(0.96)}
.btn[disabled]{opacity:0.5;cursor:not-allowed}
.btn.pri{border-color:color-mix(in srgb,var(--_accent) 55%,var(--_line));background:color-mix(in srgb,var(--_accent) 14%,var(--_bg))}
button:focus-visible,.vp:focus-visible,input:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
@media (hover: hover) and (pointer: fine){
  .btn:hover:not([disabled]){border-color:var(--_accent);background:color-mix(in srgb,var(--_accent) 12%,var(--_sub))}
  .head:hover{border-color:color-mix(in srgb,var(--_accent) 60%,var(--_line))}
}
.rail{display:grid;gap:6px}
.lanes{position:relative;display:grid;gap:4px}
.lane{display:grid;grid-template-columns:58px minmax(0,1fr);column-gap:8px;align-items:center;min-height:12px}
.lane .lb{font-size:10.5px;line-height:1;color:var(--_muted);white-space:nowrap;transition:color 160ms ease-out}
.lane .tr{position:relative;height:10px;margin-inline:8px;border-radius:5px;background:color-mix(in srgb,var(--_ink) 7%,transparent)}
.band{position:absolute;top:0;bottom:0;left:calc(var(--a) * 100%);width:calc((var(--b) - var(--a)) * 100%);border-radius:5px;background:color-mix(in srgb,var(--_accent) 26%,transparent);transition:background-color 160ms ease-out}
.tk{position:absolute;top:-1px;bottom:-1px;left:calc(var(--a) * 100%);width:3px;margin-left:-1.5px;border-radius:2px;background:color-mix(in srgb,var(--_accent) 55%,transparent)}
.lane.is-focus .lb{color:var(--_ink);font-weight:650}
.lane.is-focus .band{background:color-mix(in srgb,var(--_accent) 55%,transparent)}
.lane.is-focus .tk{background:var(--_accent)}
.ph{position:absolute;top:-3px;bottom:-3px;left:74px;right:8px;pointer-events:none}
.ph i{position:absolute;top:0;bottom:0;left:calc(var(--s,0) * 100%);width:2px;margin-left:-1px;border-radius:1px;background:var(--_ink)}
.rng{display:grid;grid-template-columns:58px minmax(0,1fr);column-gap:8px;align-items:center}
.val{font-size:11px;color:var(--_muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.rng input{width:100%;height:24px;margin:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer}
.rng input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:color-mix(in srgb,var(--_ink) 16%,transparent)}
.rng input::-moz-range-track{height:4px;border-radius:2px;background:color-mix(in srgb,var(--_ink) 16%,transparent)}
.rng input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:16px;margin-top:-6px;border-radius:50%;border:2px solid var(--_bg);background:var(--_accent);box-shadow:0 0 0 1px var(--_line)}
.rng input::-moz-range-thumb{width:12px;height:12px;border-radius:50%;border:2px solid var(--_bg);background:var(--_accent);box-shadow:0 0 0 1px var(--_line)}
.cells{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.cell{display:grid;gap:6px;min-width:0;align-content:start}
.cell:nth-child(5){grid-column:1 / -1}
@container (min-width: 440px){
  .cells{grid-template-columns:repeat(3,minmax(0,1fr))}
  .cell:nth-child(5){grid-column:auto}
}
@container (min-width: 780px){
  .cells{grid-template-columns:repeat(5,minmax(0,1fr))}
}
.head{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:7px;align-items:center;min-height:42px;padding:5px 8px;text-align:left;font:inherit;color:var(--_ink);background:var(--_sub);border:1px solid var(--_line);border-radius:calc(var(--_r) - 2px);cursor:pointer;transition:border-color 160ms ease-out,background-color 160ms ease-out}
.head .no{grid-row:1 / 3;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font-size:11px;font-weight:650;color:var(--_muted);border:1px solid var(--_line)}
.head .nm{font-size:12.5px;font-weight:650;line-height:1.2;overflow-wrap:anywhere}
.head .zh{font-size:11px;line-height:1.2;color:var(--_muted)}
.cell.is-focus .head{border-color:var(--_accent);background:color-mix(in srgb,var(--_accent) 13%,var(--_bg))}
.cell.is-focus .head .no{color:var(--_bg);background:var(--_accent);border-color:var(--_accent)}
.vp{position:relative;height:250px;overflow:hidden;background:var(--_sub);border:1px solid var(--_line);border-radius:calc(var(--_r) - 2px);cursor:grab;user-select:none;-webkit-user-select:none;transition:box-shadow 160ms ease-out,border-color 160ms ease-out}
.vp.grab{cursor:grabbing}
.cell.is-focus .vp{border-color:var(--_accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--_accent) 30%,transparent)}
.scene{position:absolute;inset:0}
.gut{position:absolute;top:0;right:0;bottom:0;width:20px;z-index:3;cursor:ns-resize;touch-action:none}
.th{position:absolute;top:0;right:5px;width:6px;height:50px;border-radius:3px;background:color-mix(in srgb,var(--_ink) 38%,transparent);will-change:transform}
.read{margin:0;min-height:2.7em;font-size:11.5px;line-height:1.35;color:var(--_muted);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.layer{position:absolute;left:0;top:0;width:100%;will-change:transform}
.it{position:absolute}
.it.far{width:30px;height:30px;margin-left:-15px;border-radius:50%;background:color-mix(in srgb,var(--_accent) 22%,transparent)}
.it.mid{width:38px;height:12px;margin-left:-19px;border-radius:6px;background:color-mix(in srgb,var(--_accent) 50%,transparent)}
.it.near{width:11px;height:11px;margin-left:-5px;border-radius:2px;transform:rotate(45deg);background:var(--_ink)}
.page{position:absolute;left:0;top:0;width:100%;will-change:transform}
.bar{position:absolute;left:14px;height:8px;border-radius:4px;background:color-mix(in srgb,var(--_ink) 13%,transparent)}
.sect{position:absolute;left:6px;right:26px;border:1px dashed color-mix(in srgb,var(--_accent) 55%,transparent);border-radius:6px;background:color-mix(in srgb,var(--_accent) 7%,transparent)}
.sect span{position:absolute;right:6px;bottom:4px;font-size:10px;color:var(--_muted)}
.pinned{position:absolute;left:14px;right:32px;top:0;height:30px;display:flex;align-items:center;padding-inline:10px;font-size:11px;font-weight:650;border-radius:6px;color:var(--_ink);background:var(--_bg);border:1px solid var(--_accent);transition:background-color 160ms ease-out,color 160ms ease-out,box-shadow 160ms ease-out}
.pinned.on{color:var(--_bg);background:var(--_accent);box-shadow:0 4px 10px color-mix(in srgb,var(--_ink) 22%,transparent)}
.trk{position:absolute;left:12px;right:30px;top:112px;height:2px;border-radius:1px;background:color-mix(in srgb,var(--_ink) 20%,transparent)}
.sq{position:absolute;top:96px;width:34px;height:34px;margin-left:0;border-radius:7px;left:calc(12px + var(--k,0) * (100% - 76px))}
.gh{border:1px dashed color-mix(in srgb,var(--_ink) 38%,transparent);transform:rotate(calc(var(--k,0) * 180deg)) scale(calc(0.7 + var(--k,0) * 0.5))}
.tok{background:var(--_accent);opacity:calc(0.35 + var(--p,0) * 0.65);left:calc(12px + var(--p,0) * (100% - 76px));transform:rotate(calc(var(--p,0) * 180deg)) scale(calc(0.7 + var(--p,0) * 0.5))}
.tl{position:absolute;left:12px;right:30px;bottom:22px;height:6px;border-radius:3px;background:color-mix(in srgb,var(--_ink) 13%,transparent);overflow:hidden}
.tl i{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(var(--p,0));background:var(--_accent)}
.tlt{position:absolute;left:12px;bottom:6px;font-size:10px;color:var(--_muted)}
.rc{position:absolute;left:14px;right:32px;height:66px;display:flex;gap:9px;align-items:center;padding:0 10px;border-radius:8px;background:var(--_bg);border:1px solid var(--_accent);opacity:0.14;transform:translateY(16px) scale(0.96);transition:opacity 520ms ease-out,transform 520ms cubic-bezier(0.22,1,0.36,1)}
.rc.on{opacity:1;transform:none}
.rc i{flex:none;width:26px;height:26px;border-radius:50%;background:var(--_accent)}
.rc b{display:block;height:8px;width:70%;border-radius:4px;background:color-mix(in srgb,var(--_ink) 30%,transparent)}
.rc b+b{width:45%;margin-top:7px;background:color-mix(in srgb,var(--_ink) 15%,transparent)}
.thr{position:absolute;left:0;right:0;top:188px;height:0;border-top:1.5px dashed var(--_accent);z-index:2;pointer-events:none}
.thr span{position:absolute;left:6px;top:-15px;padding:0 4px;font-size:10px;color:var(--_accent);background:var(--_sub);border-radius:3px}
.pn{position:absolute;left:0;width:100%;height:250px}
.pi{position:absolute;left:10px;right:28px;top:10px;bottom:10px;display:grid;place-items:center;border-radius:10px;font-size:34px;font-weight:650;color:color-mix(in srgb,var(--_ink) 55%,transparent);background:color-mix(in srgb,var(--_accent) 9%,transparent)}
.pn:nth-child(even) .pi{background:color-mix(in srgb,var(--_accent) 20%,transparent)}
.snapline{position:absolute;left:0;top:0;width:16px;height:2px;background:var(--_accent);z-index:2}
.snap .page{transition:transform 120ms ease-out}
.cell[data-snap="settle"] .snap .page{transition:transform 380ms cubic-bezier(0.22,1,0.36,1)}
.card{display:grid;gap:12px;padding:14px;background:var(--_sub);border:1px solid var(--_line);border-radius:calc(var(--_r) - 2px);min-width:0}
.card h4{margin:0;font-size:15px;font-weight:650;line-height:1.3}
.card h4 em{font-style:normal;color:var(--_accent)}
.card p{margin:0;font-size:12.5px;line-height:1.6}
.card .en{color:var(--_muted);font-style:italic}
.kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:0;font-size:12.5px;line-height:1.5}
.kv dt{color:var(--_muted)}
.kv dd{margin:0}
.cardgrid{display:grid;gap:12px;min-width:0}
.code{margin:0;padding:10px 12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--_ink);background:var(--_bg);border:1px solid var(--_line);border-radius:calc(var(--_r) - 3px)}
.cap{font-size:10.5px;color:var(--_muted);margin-bottom:4px}
@container (min-width: 620px){
  .cardgrid{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}
}
table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11.5px;line-height:1.4}
caption{text-align:left;padding-bottom:6px;font-size:12px;font-weight:650}
th,td{padding:6px 6px;text-align:left;vertical-align:top;border-top:1px solid var(--_line);overflow-wrap:anywhere}
thead th{color:var(--_muted);font-weight:500;border-top:0}
tbody th{font-weight:650;width:22%}
tbody tr.is-focus{background:color-mix(in srgb,var(--_accent) 12%,transparent)}
@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{transition:none !important}
}
:host([reduced-motion]) *,:host([reduced-motion]) *::before,:host([reduced-motion]) *::after{transition:none !important}
`;

const TEMPLATE = `
<div class="root">
  <div class="top">
    <div>
      <h3>滚动动效术语对照</h3>
      <p>五格共用同一个滚距。拖下方滑轨，或在任一格里滚轮、拖动、按方向键，其余四格同时跟着动。</p>
    </div>
    <div class="acts">
      <span class="phase" aria-hidden="true"></span>
      <button class="btn pri" type="button" data-act="play">演示：前进 · 停顿 · 回滚</button>
      <button class="btn" type="button" data-act="reset">回到顶部</button>
    </div>
  </div>
  <div class="rail">
    <div class="lanes"></div>
    <div class="rng"><span class="val"></span><input type="range" min="0" max="1000" step="10" value="380" aria-label="共用滚距"></div>
  </div>
  <div class="cells"></div>
  <div class="cardgrid card" aria-label="术语定义与代码要点">
    <div>
      <h4></h4>
      <p class="zh"></p>
      <p class="en" lang="en"></p>
      <dl class="kv"></dl>
    </div>
    <div>
      <div class="cap">代码要点</div>
      <pre class="code"></pre>
    </div>
  </div>
  <table>
    <caption>回滚和停顿时的本质差别</caption>
    <thead><tr><th scope="col">术语</th><th scope="col">谁来驱动</th><th scope="col">往回滚</th><th scope="col">停住不动</th></tr></thead>
    <tbody></tbody>
  </table>
</div>`;

const $el = (tag, cls, css) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (css) e.style.cssText = css;
  return e;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

class DpScrollMotionLexicon extends HTMLElement {
  static get observedAttributes() {
    return ["term", "depth", "reduced-motion"];
  }

  constructor() {
    super();
    this._built = false;
    this._ac = null;
    this._S = INIT_S;
    this._D = INIT_S;
    this._term = "parallax";
    this._snapMode = "live";
    this._raf = 0;
    this._tourRaf = 0;
    this._snapTimer = 0;
    this._tour = null;
    this._drag = null;
    this._cross = 0;
    this._rv = CARD_Y.map(() => ({ above: false, fired: false }));
  }

  connectedCallback() {
    if (!this._built) this._build();
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    this._bind(this._ac.signal);
    this._render();
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._tourRaf) cancelAnimationFrame(this._tourRaf);
    this._tourRaf = 0;
    if (this._snapTimer) clearTimeout(this._snapTimer);
    this._snapTimer = 0;
    this._tour = null;
    this._drag = null;
    if (this._phase) this._phase.textContent = "";
    if (this._built) for (const v of this._vps) v.classList.remove("grab");
  }

  attributeChangedCallback(name, _old, value) {
    if (!this._built) return;
    if (name === "term") {
      if (value !== this._term) this._setTerm(value, false);
    } else {
      this._buildLayers();
      this._syncPlayBtn();
      this._schedule();
    }
  }

  // ---------- 公开方法 ----------
  play() {
    if (this._reduced()) return;
    this.reset(0);
    this._tour = { i: 0, t0: performance.now(), from: 0 };
    if (this._tourRaf) cancelAnimationFrame(this._tourRaf);
    this._tourRaf = requestAnimationFrame(this._tourTick);
  }
  reset(to = 0) {
    this._stopTour();
    if (this._snapTimer) clearTimeout(this._snapTimer);
    this._snapTimer = 0;
    const v = clamp(Number(to) || 0, 0, L);
    this._S = v;
    this._D = Math.round(v / SNAP_GAP) * SNAP_GAP;
    this._snapMode = "settle";
    this._cross = 0;
    CARD_Y.forEach((y, i) => {
      const above = y - v < THRESH;
      this._rv[i].above = above;
      this._rv[i].fired = above;
      this._rc[i].classList.toggle("on", above);
      if (above) this._cross += 1;
    });
    this._render();
  }
  replay() {
    this.reset(0);
    this.play();
  }

  // ---------- 构建 ----------
  _reduced() {
    return this.hasAttribute("reduced-motion") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  _rates() {
    const key = this.getAttribute("depth");
    const base = key && Object.hasOwn(RATES, key) ? RATES[key] : RATES.normal;
    return this._reduced() ? base.map((r) => r + (1 - r) * 0.6) : base;
  }

  _build() {
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>${TEMPLATE}`;
    this._root = root;
    const q = (s) => root.querySelector(s);
    this._phase = q(".phase");
    this._playBtn = q('[data-act="play"]');
    this._rng = q(".rng input");
    this._val = q(".val");
    this._ph = null;

    // 滑轨：五条泳道 + 游标
    const lanes = q(".lanes");
    this._lanes = {};
    for (const t of ORDER) {
      const lane = $el("div", "lane");
      const lb = $el("span", "lb");
      lb.textContent = TERMS[t].short;
      const tr = $el("div", "tr");
      lane.append(lb, tr);
      const band = (a, b) => {
        const e = $el("i", "band");
        e.style.setProperty("--a", a / L);
        e.style.setProperty("--b", b / L);
        tr.appendChild(e);
      };
      const tick = (a) => {
        const e = $el("i", "tk");
        e.style.setProperty("--a", a / L);
        tr.appendChild(e);
      };
      if (t === "parallax") band(0, L);
      if (t === "pin") band(PIN_START, PIN_END);
      if (t === "scrub") band(SCRUB[0], SCRUB[1]);
      if (t === "reveal") REVEAL_AT.forEach(tick);
      if (t === "snap") for (let s = 0; s <= L; s += SNAP_GAP) tick(s);
      lanes.appendChild(lane);
      this._lanes[t] = lane;
    }
    const ph = $el("div", "ph");
    ph.appendChild($el("i"));
    lanes.appendChild(ph);
    this._ph = ph;

    // 五格视窗
    const cells = q(".cells");
    this._cells = {};
    this._vps = [];
    this._ths = {};
    this._reads = {};
    for (const t of ORDER) {
      const d = TERMS[t];
      const cell = $el("article", "cell");
      cell.dataset.t = t;
      const head = $el("button", "head");
      head.type = "button";
      head.dataset.t = t;
      head.setAttribute("aria-pressed", "false");
      const no = $el("span", "no");
      no.textContent = String(d.no);
      const nm = $el("span", "nm");
      nm.textContent = d.en;
      const zh = $el("span", "zh");
      zh.textContent = d.zh;
      head.append(no, nm, zh);
      const vp = $el("div", "vp");
      vp.tabIndex = 0;
      vp.setAttribute("role", "group");
      vp.setAttribute("aria-label", d.en + " 微缩视窗，方向键、滚轮或拖动可滚动");
      vp.setAttribute("data-dp-clip-ok", "1");
      vp.dataset.t = t;
      const scene = $el("div", "scene " + t);
      vp.appendChild(scene);
      const gut = $el("div", "gut");
      gut.dataset.t = t;
      const th = $el("i", "th");
      gut.appendChild(th);
      vp.appendChild(gut);
      const read = $el("p", "read");
      cell.append(head, vp, read);
      cells.appendChild(cell);
      this._cells[t] = cell;
      this._vps.push(vp);
      this._ths[t] = th;
      this._reads[t] = read;
    }
    this._sc = {};
    for (const t of ORDER) this._sc[t] = this._cells[t].querySelector(".scene");
    this._buildLayers();
    this._buildPin();
    this._buildScrub();
    this._buildReveal();
    this._buildSnap();

    // 矩阵
    const tb = q("tbody");
    this._rows = {};
    for (const t of ORDER) {
      const d = TERMS[t];
      const tr = $el("tr");
      const h = $el("th");
      h.scope = "row";
      h.textContent = d.en;
      tr.appendChild(h);
      for (const k of ["drive", "back", "stop"]) {
        const td = $el("td");
        td.textContent = d[k];
        tr.appendChild(td);
      }
      tb.appendChild(tr);
      this._rows[t] = tr;
    }
    this._card = {
      h: q(".card h4"),
      zh: q(".card .zh"),
      en: q(".card .en"),
      kv: q(".card .kv"),
      code: q(".card .code"),
    };
    this._built = true;
    const attrTerm = this.getAttribute("term");
    this._term = attrTerm && Object.hasOwn(TERMS, attrTerm) ? attrTerm : "parallax";
    this.reset(INIT_S);
    this._setTerm(this._term, false);
    this._syncPlayBtn();
  }

  _buildLayers() {
    const rates = this._rates();
    const host = this._sc.parallax;
    host.textContent = "";
    this._layers = [];
    const specs = [
      { cls: "far", gap: 140, xs: [22, 62, 40] },
      { cls: "mid", gap: 82, xs: [30, 66, 20, 52] },
      { cls: "near", gap: 44, xs: [16, 44, 70, 30, 58] },
    ];
    specs.forEach((sp, li) => {
      const r = rates[li];
      const H = VH + L * r;
      const layer = $el("div", "layer", `height:${H}px`);
      const n = Math.floor(H / sp.gap) + 1;
      for (let i = 0; i < n; i++) {
        const it = $el("i", "it " + sp.cls, `top:${i * sp.gap + (i % 2) * 10}px;left:${sp.xs[i % sp.xs.length]}%`);
        layer.appendChild(it);
      }
      host.appendChild(layer);
      this._layers.push({ el: layer, r });
    });
  }

  _buildPin() {
    const host = this._sc.pin;
    const page = $el("div", "page", `height:${VH + L}px`);
    const sect = $el("div", "sect", `top:${PIN.secA}px;height:${PIN.secB - PIN.secA}px`);
    const lab = $el("span");
    lab.textContent = "父容器 · 走完即放开";
    sect.appendChild(lab);
    page.appendChild(sect);
    for (let i = 0; i < 40; i++) {
      const top = 18 + i * 30;
      if (top > PIN.natural - 14 && top < PIN.natural + PIN.h + 4) continue;
      page.appendChild($el("i", "bar", `top:${top}px;width:${36 + ((i * 29) % 40)}%`));
    }
    host.appendChild(page);
    const pin = $el("div", "pinned");
    pin.textContent = "Header";
    host.appendChild(pin);
    this._pinPage = page;
    this._pinEl = pin;
  }

  _buildScrub() {
    const host = this._sc.scrub;
    host.appendChild($el("div", "trk"));
    for (let k = 0; k <= 4; k++) host.appendChild($el("i", "sq gh", `--k:${k / 4}`));
    const tok = $el("i", "sq tok");
    host.appendChild(tok);
    const tl = $el("div", "tl");
    tl.appendChild($el("i"));
    host.appendChild(tl);
    const tlt = $el("span", "tlt");
    tlt.textContent = "虚线 = 时间轴上的 5 个帧位";
    host.appendChild(tlt);
    this._scrubHost = host;
  }

  _buildReveal() {
    const host = this._sc.reveal;
    const page = $el("div", "page", `height:${VH + L}px`);
    for (let i = 0; i < 40; i++) {
      const top = 18 + i * 32;
      if (CARD_Y.some((y) => top > y - 16 && top < y + 76)) continue;
      page.appendChild($el("i", "bar", `top:${top}px;width:${30 + ((i * 23) % 42)}%`));
    }
    this._rc = CARD_Y.map((y) => {
      const c = $el("div", "rc", `top:${y}px`);
      c.appendChild($el("i"));
      const w = $el("div", "", "flex:1;min-width:0");
      w.append($el("b"), $el("b"));
      c.appendChild(w);
      page.appendChild(c);
      return c;
    });
    host.appendChild(page);
    const thr = $el("div", "thr");
    const s = $el("span");
    s.textContent = "触发线 75%";
    thr.appendChild(s);
    host.appendChild(thr);
    this._revPage = page;
  }

  _buildSnap() {
    const host = this._sc.snap;
    const page = $el("div", "page", `height:${VH + L}px`);
    for (let i = 0; i < 5; i++) {
      const pn = $el("div", "pn", `top:${i * SNAP_GAP}px`);
      const pi = $el("div", "pi");
      pi.textContent = String(i + 1);
      pn.appendChild(pi);
      page.appendChild(pn);
    }
    host.appendChild(page);
    host.appendChild($el("div", "snapline"));
    this._snapPage = page;
  }

  // ---------- 事件 ----------
  _bind(signal) {
    const opt = { signal };
    const root = this._root;
    root.querySelector('[data-act="play"]').addEventListener("click", () => this.replay(), opt);
    root.querySelector('[data-act="reset"]').addEventListener("click", () => this.reset(0), opt);
    this._rng.addEventListener("input", () => this._poke(Number(this._rng.value)), opt);
    this._rng.addEventListener("change", () => this._releaseNow(), opt);
    for (const t of ORDER) {
      const cell = this._cells[t];
      cell.querySelector(".head").addEventListener("click", () => this._setTerm(t, true), opt);
      const vp = cell.querySelector(".vp");
      vp.addEventListener("wheel", (e) => this._onWheel(e, t), { signal, passive: false });
      vp.addEventListener("keydown", (e) => this._onKey(e, t), opt);
      vp.addEventListener("pointerdown", (e) => this._onBodyDown(e, t, vp), opt);
      vp.addEventListener("pointermove", (e) => this._onBodyMove(e), opt);
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) vp.addEventListener(ev, (e) => this._onBodyUp(e, vp), opt);
      const gut = cell.querySelector(".gut");
      gut.addEventListener("pointerdown", (e) => this._onGutDown(e, t, gut), opt);
      gut.addEventListener("pointermove", (e) => this._onGutMove(e, gut), opt);
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) gut.addEventListener(ev, (e) => this._onGutUp(e, gut), opt);
    }
  }

  _onWheel(e, t) {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? VH : 1);
    if ((dy > 0 && this._S >= L) || (dy < 0 && this._S <= 0)) return;
    e.preventDefault();
    if (t !== this._term) this._setTerm(t, true);
    this._poke(this._S + dy);
  }
  _onKey(e, t) {
    const map = { ArrowDown: 60, ArrowUp: -60, PageDown: 250, PageUp: -250, " ": 250 };
    let next = null;
    if (Object.hasOwn(map, e.key)) next = this._S + map[e.key];
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = L;
    if (next === null) return;
    e.preventDefault();
    if (t !== this._term) this._setTerm(t, true);
    this._poke(next);
  }
  _onBodyDown(e, t, vp) {
    if (e.pointerType === "touch" || e.button !== 0) return;
    if (t !== this._term) this._setTerm(t, true);
    this._drag = { id: e.pointerId, y: e.clientY, kind: "body" };
    vp.classList.add("grab");
    try { vp.setPointerCapture(e.pointerId); } catch (_) { /* 捕获失败时退回普通事件 */ }
  }
  _onBodyMove(e) {
    const d = this._drag;
    if (!d || d.kind !== "body" || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y;
    d.y = e.clientY;
    this._poke(this._S - dy);
  }
  _onBodyUp(e, vp) {
    const d = this._drag;
    if (!d || d.kind !== "body" || d.id !== e.pointerId) return;
    this._drag = null;
    vp.classList.remove("grab");
    this._releaseNow();
  }
  _gutToS(e, gut) {
    const r = gut.getBoundingClientRect();
    return ((e.clientY - r.top - THUMB / 2) / Math.max(1, r.height - THUMB)) * L;
  }
  _onGutDown(e, t, gut) {
    e.stopPropagation();
    if (t !== this._term) this._setTerm(t, true);
    this._drag = { id: e.pointerId, kind: "gut" };
    try { gut.setPointerCapture(e.pointerId); } catch (_) { /* 同上 */ }
    this._poke(this._gutToS(e, gut));
  }
  _onGutMove(e, gut) {
    const d = this._drag;
    if (!d || d.kind !== "gut" || d.id !== e.pointerId) return;
    this._poke(this._gutToS(e, gut));
  }
  _onGutUp(e, _gut) {
    const d = this._drag;
    if (!d || d.kind !== "gut" || d.id !== e.pointerId) return;
    this._drag = null;
    this._releaseNow();
  }

  // ---------- 状态 ----------
  _poke(v) {
    if (this._tour) this._stopTour();
    this._setS(v);
  }
  _setS(v) {
    this._S = clamp(v, 0, L);
    this._D = this._S;
    this._snapMode = "live";
    if (this._snapTimer) clearTimeout(this._snapTimer);
    this._snapTimer = setTimeout(() => this._releaseNow(), 170);
    this._schedule();
  }
  _releaseNow() {
    if (this._snapTimer) clearTimeout(this._snapTimer);
    this._snapTimer = 0;
    this._snapMode = "settle";
    this._D = Math.round(this._S / SNAP_GAP) * SNAP_GAP;
    this._schedule();
  }
  _schedule() {
    if (this._raf || !this._built) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this._render();
    });
  }
  _stopTour() {
    this._tour = null;
    if (this._tourRaf) cancelAnimationFrame(this._tourRaf);
    this._tourRaf = 0;
    if (this._phase) this._phase.textContent = "";
  }
  _tourTick = (now) => {
    const t = this._tour;
    if (!t) {
      this._tourRaf = 0;
      return;
    }
    const st = TOUR[t.i];
    const k = Math.min(1, (now - t.t0) / st.d);
    this._phase.textContent = st.label;
    if (st.to !== t.from) this._setS(t.from + (st.to - t.from) * ease(k));
    if (k >= 1) {
      t.i += 1;
      if (t.i >= TOUR.length) {
        this._stopTour();
        return;
      }
      t.from = st.to;
      t.t0 = now;
    }
    this._tourRaf = requestAnimationFrame(this._tourTick);
  };
  _syncPlayBtn() {
    const off = this._reduced();
    this._playBtn.disabled = off;
    this._playBtn.title = off ? "减弱动效下不自动演示，请手动拖动滑轨" : "";
  }

  _setTerm(t, user) {
    if (!Object.hasOwn(TERMS, t)) return;
    this._term = t;
    for (const k of ORDER) {
      const on = k === t;
      this._cells[k].classList.toggle("is-focus", on);
      this._cells[k].querySelector(".head").setAttribute("aria-pressed", String(on));
      this._lanes[k].classList.toggle("is-focus", on);
      this._rows[k].classList.toggle("is-focus", on);
    }
    const d = TERMS[t];
    this._card.h.textContent = "";
    const em = $el("em");
    em.textContent = d.en;
    this._card.h.append(em, " · " + d.full);
    this._card.zh.textContent = d.dzh;
    this._card.en.textContent = d.den;
    this._card.code.textContent = d.code;
    this._card.kv.textContent = "";
    for (const [k, label] of [["drive", "谁来驱动"], ["back", "往回滚"], ["stop", "停住不动"]]) {
      const dt = $el("dt");
      dt.textContent = label;
      const dd = $el("dd");
      dd.textContent = d[k];
      this._card.kv.append(dt, dd);
    }
    if (user) {
      if (this.getAttribute("term") !== t) this.setAttribute("term", t);
      this.dispatchEvent(new CustomEvent("dp-lexicon-term", { detail: { term: t }, bubbles: true, composed: true }));
    }
  }

  // ---------- 渲染 ----------
  _render() {
    if (!this._built) return;
    const S = this._S;
    const D = this._D;
    const f = (n) => String(Math.round(n));
    const room = VH - THUMB;

    this._ph.style.setProperty("--s", S / L);
    const rv = String(Math.round(S));
    if (this._rng.value !== rv) this._rng.value = rv;
    this._val.textContent = "滚距 " + rv;

    for (const t of ORDER) {
      const x = t === "snap" ? D : S;
      this._ths[t].style.transform = `translateY(${(x / L) * room}px)`;
    }

    // ① Parallax
    for (const ly of this._layers) ly.el.style.transform = `translate3d(0,${-S * ly.r}px,0)`;
    this._reads.parallax.textContent = `位移 远 ${f(S * this._layers[0].r)} · 中 ${f(S * this._layers[1].r)} · 近 ${f(S * this._layers[2].r)} px`;

    // ② Pin
    this._pinPage.style.transform = `translate3d(0,${-S}px,0)`;
    const y = Math.min(Math.max(PIN.natural - S, PIN.top), PIN.secB - S - PIN.h);
    this._pinEl.style.transform = `translate3d(0,${y}px,0)`;
    const pinned = S > PIN_START && S < PIN_END;
    this._pinEl.classList.toggle("on", pinned);
    const pinState = S <= PIN_START ? "未到区间，随页滚动" : S >= PIN_END ? "已出区间，随页滚走" : "钉住中，距顶 " + PIN.top + "px";
    this._reads.pin.textContent = pinState;

    // ③ Scrub
    const p = clamp((S - SCRUB[0]) / (SCRUB[1] - SCRUB[0]), 0, 1);
    this._scrubHost.style.setProperty("--p", p.toFixed(4));
    this._reads.scrub.textContent = `进度 p = ${p.toFixed(2)}` + (S < SCRUB[0] ? "（区间前）" : S > SCRUB[1] ? "（区间后）" : "");

    // ④ Reveal
    this._revPage.style.transform = `translate3d(0,${-S}px,0)`;
    CARD_Y.forEach((cy, i) => {
      const st = this._rv[i];
      const above = cy - S < THRESH;
      if (above && !st.above) {
        this._cross += 1;
        if (!st.fired) {
          st.fired = true;
          this._rc[i].classList.add("on");
        }
      }
      st.above = above;
    });
    const fired = this._rv.filter((s) => s.fired).length;
    this._reads.reveal.textContent = `越线 ${this._cross} 次 · 播放 ${fired} 次（最多 3）`;

    // ⑤ Snap
    this._cells.snap.dataset.snap = this._snapMode;
    this._snapPage.style.transform = `translate3d(0,${-D}px,0)`;
    this._reads.snap.textContent =
      this._snapMode === "live" ? `滚动中，自由移动 · 原始 ${f(S)}` : `松手已吸附 · 第 ${Math.round(D / SNAP_GAP) + 1} 屏（原始 ${f(S)}）`;

    this._rng.setAttribute(
      "aria-valuetext",
      `滚距 ${f(S)}；Pin ${pinState}；Scrub 进度 ${Math.round(p * 100)}%；Reveal 已触发 ${fired} 项；Snap ${this._snapMode === "live" ? "滚动中" : "停靠第 " + (Math.round(D / SNAP_GAP) + 1) + " 屏"}`
    );
  }
}

if (!customElements.get("dp-scroll-motion-lexicon")) customElements.define("dp-scroll-motion-lexicon", DpScrollMotionLexicon);
