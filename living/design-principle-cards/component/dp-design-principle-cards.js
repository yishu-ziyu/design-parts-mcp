// <dp-design-principle-cards> 设计法则实验卡：费茨 / 邻近 / 席克 / 隔离。
// 不背定义，每张卡给一个小任务，自己测出差距。
// 零依赖原生 Web Component。属性：mode（overview|fitts|proximity|hick|isolation）、theme="dark"、reduced-motion。
// 事件：dp-principle-change（detail.mode）、dp-principle-result（detail.principle / ms ...）。
// 方法：setMode(m) / setGap(px) / reset()。

const STYLE = `
:host{
  --_bg:var(--dp-surface,#ffffff);
  --_bg2:var(--dp-surface-subtle,#f5f5f4);
  --_ink:var(--dp-ink,#18181b);
  --_muted:var(--dp-muted,#666670);
  --_accent:var(--dp-accent,#2563eb);
  --_line:var(--dp-line,rgba(24,24,27,0.12));
  --_r:var(--dp-radius,12px);
  --_font:var(--dp-font,system-ui,-apple-system,sans-serif);
  --_on:#ffffff;
  --_tint:color-mix(in srgb,var(--_accent) 13%,var(--_bg));
  display:block;box-sizing:border-box;max-width:100%;
  color:var(--_ink);font-family:var(--_font);font-size:14px;line-height:1.5;
}
:host([theme="dark"]){
  --_bg:var(--dp-surface,#18181b);
  --_bg2:var(--dp-surface-subtle,#222226);
  --_ink:var(--dp-ink,#f4f4f5);
  --_muted:var(--dp-muted,#a1a1aa);
  --_accent:var(--dp-accent,#7aa2ff);
  --_line:var(--dp-line,rgba(244,244,245,0.16));
  --_on:#0b1020;
}
*{box-sizing:border-box}
.root{background:var(--_bg);color:var(--_ink);border:1px solid var(--_line);border-radius:var(--_r);padding:16px;display:grid;gap:12px;max-width:100%}
.kicker{font-size:12px;color:var(--_muted);letter-spacing:.04em}
.ttl{margin:0;font-size:17px;line-height:1.3;font-weight:650}
.tabs{display:flex;flex-wrap:wrap;gap:4px;padding:3px;background:var(--_bg2);border-radius:calc(var(--_r) - 2px)}
.tab{flex:1 1 auto;min-height:36px;padding:0 10px;border:0;background:transparent;color:var(--_muted);border-radius:calc(var(--_r) - 4px);font:inherit;font-size:13px;cursor:pointer;transition:background-color 140ms ease-out,color 140ms ease-out}
.tab[aria-selected="true"]{background:var(--_bg);color:var(--_ink);font-weight:600;box-shadow:0 0 0 1px var(--_line)}
.panel{display:grid;gap:12px;min-width:0}
.panel:focus{outline:none}
.lead{margin:0;color:var(--_muted);font-size:13px}
.lab-label{font-size:13px;color:var(--_muted);min-width:40px}
.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.seg{display:flex;gap:4px;flex-wrap:wrap;flex:1 1 auto}
.opt{flex:1 1 auto;min-height:36px;padding:0 10px;border:1px solid var(--_line);background:var(--_bg);color:var(--_ink);border-radius:calc(var(--_r) - 4px);font:inherit;font-size:13px;cursor:pointer;font-variant-numeric:tabular-nums;transition:background-color 140ms ease-out,border-color 140ms ease-out}
.opt[aria-checked="true"]{border-color:var(--_accent);background:var(--_tint);font-weight:600}
.btn{min-height:40px;padding:0 14px;border:1px solid var(--_line);background:var(--_bg2);color:var(--_ink);border-radius:calc(var(--_r) - 4px);font:inherit;font-size:13px;cursor:pointer;transition:background-color 140ms ease-out,transform 120ms ease-out}
.btn:active{transform:scale(0.97)}
.btn.pri{background:var(--_accent);border-color:var(--_accent);color:var(--_on);font-weight:600}
.btn[disabled]{opacity:.5;cursor:default}
button:focus-visible,input:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
.hint{margin:0;font-size:12.5px;color:var(--_muted);min-height:20px}
.insight{margin:0;padding:10px 12px;background:var(--_tint);border-radius:calc(var(--_r) - 4px);font-size:13px}
.insight b{font-variant-numeric:tabular-nums}
.tbl{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums;table-layout:fixed}
.tbl th,.tbl td{padding:6px 4px;text-align:center;border-bottom:1px solid var(--_line);font-weight:400}
.tbl thead th{color:var(--_muted);font-size:12px}
.tbl tbody th{text-align:left;color:var(--_muted);font-size:12px}
.tbl td.meas{font-weight:650;color:var(--_ink)}
.tbl td.pred{color:var(--_muted)}
.tbl td.cur{background:var(--_tint)}
.tbl small{color:var(--_muted);font-weight:400;margin-left:2px}
.cap{margin:0;font-size:12px;color:var(--_muted)}

/* 总览 */
.ogrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
.ocard{display:grid;gap:8px;align-content:start;padding:12px;background:var(--_bg2);border-radius:calc(var(--_r) - 2px);border:1px solid var(--_line);min-width:0}
.ocard h3{margin:0;font-size:15px;display:flex;gap:8px;align-items:baseline}
.num{font-size:12px;color:var(--_accent);font-variant-numeric:tabular-nums}
.otag{margin:0;font-size:13px}
.fx{display:block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--_muted);overflow-wrap:anywhere}
.stat{margin:0;font-size:12.5px;color:var(--_muted);min-height:19px}
.mv{height:56px;background:var(--_bg);border-radius:calc(var(--_r) - 4px);display:flex;align-items:center;justify-content:center;gap:8px}
.mv i{display:block;background:var(--_muted);opacity:.7}
.mv-fitts .d{border-radius:50%}
.mv-fitts .s{width:8px;height:8px}
.mv-fitts .b{width:30px;height:30px;background:var(--_accent);opacity:1}
.mv-fitts .ln{width:44px;height:2px;border-radius:1px;opacity:.4}
.mv-proximity{gap:16px}
.mv-proximity b{display:grid;gap:3px}
.mv-proximity i{width:28px;height:5px;border-radius:3px}
.mv-hick .hg{display:grid;grid-template-columns:repeat(4,8px);gap:3px}
.mv-hick .hg i{height:8px;border-radius:2px}
.mv-hick .vs{font-size:11px;color:var(--_muted)}
.mv-hick .hg3{display:flex;gap:4px}
.mv-hick .hg3 i{width:22px;height:22px;border-radius:5px}
.mv-isolation .ig{display:grid;grid-template-columns:repeat(6,9px);gap:5px}
.mv-isolation .ig i{height:9px;border-radius:50%;opacity:.5}
.mv-isolation .ig i.hot{background:var(--_accent);opacity:1}

/* 费茨 */
.arena{position:relative;height:148px;background:var(--_bg2);border:1px dashed var(--_line);border-radius:calc(var(--_r) - 2px);touch-action:manipulation;user-select:none;-webkit-user-select:none}
.start{position:absolute;left:8px;top:50%;width:40px;height:40px;margin-top:-20px;border-radius:50%;border:1px solid var(--_ink);background:var(--_bg);color:var(--_ink);font:inherit;font-size:12px;padding:0;cursor:pointer;transition:opacity 140ms ease-out}
.start[data-live="1"]{opacity:.35}
.target{position:absolute;border:0;padding:0;background:var(--_accent);border-radius:calc(var(--_r) / 2);cursor:pointer;min-width:0}
.target.pulse{animation:pop 160ms ease-out}
@keyframes pop{from{transform:scale(0.92)}to{transform:scale(1)}}

/* 邻近 */
.srow{display:flex;align-items:center;gap:10px}
.srow input[type="range"]{flex:1 1 auto;min-width:0;accent-color:var(--_accent);height:32px;margin:0}
.srow output{min-width:48px;text-align:right;font-variant-numeric:tabular-nums;font-size:13px}
.pstage{background:var(--_bg2);border-radius:calc(var(--_r) - 2px);padding:14px 16px}
.pgroups{display:grid;gap:var(--gap,32px)}
.pgroup{display:grid;gap:6px;position:relative}
.prow{display:flex;gap:10px;align-items:center;height:22px}
.pl{height:8px;border-radius:4px;background:var(--_muted);opacity:.55}
.pv{margin-left:auto;width:54px;height:18px;border-radius:9px;border:1px solid var(--_line);background:var(--_bg)}
.lines .pgroup + .pgroup::before{content:"";position:absolute;left:0;right:0;top:calc(var(--gap,32px) / -2);height:1px;background:var(--_muted);opacity:.6}
.meter{display:grid;gap:4px}
.mtrack{position:relative;height:10px;border-radius:5px;background:var(--_bg2);border:1px solid var(--_line)}
.mfill{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:var(--_accent);transition:width 120ms ease-out}
.mmark{position:absolute;top:-3px;bottom:-3px;width:1px;background:var(--_muted)}
.mleg{position:relative;height:16px;font-size:11px;color:var(--_muted)}
.mleg span{position:absolute;white-space:nowrap}
.chk{display:flex;align-items:center;gap:8px;min-height:36px;font-size:13px;cursor:pointer}
.chk input{width:18px;height:18px;margin:0;accent-color:var(--_accent)}

/* 席克 / 隔离 */
.task{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
.task:focus{outline:none}
.tmsg{font-size:14px;min-width:0;overflow-wrap:anywhere}
.tmsg b{font-size:16px}
.menu{min-height:150px;padding:10px;background:var(--_bg2);border-radius:calc(var(--_r) - 2px);display:grid;gap:8px;align-content:start}
.cats{display:flex;gap:6px;flex-wrap:wrap}
.cat{flex:1 1 0;min-height:40px;border:1px solid var(--_line);background:var(--_bg);color:var(--_ink);border-radius:calc(var(--_r) - 4px);font:inherit;font-size:13px;cursor:pointer;font-weight:600}
.cat[aria-expanded="true"]{border-color:var(--_accent);background:var(--_tint)}
.items{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px}
.item{min-height:38px;border:1px solid var(--_line);background:var(--_bg);color:var(--_ink);border-radius:calc(var(--_r) - 4px);font:inherit;font-size:13px;cursor:pointer}
.bad{border-color:var(--_ink)!important;animation:shake 200ms ease-out}
@keyframes shake{0%{transform:translateX(0)}30%{transform:translateX(-3px)}60%{transform:translateX(3px)}100%{transform:translateX(0)}}
.ph{color:var(--_muted);font-size:13px;margin:0;align-self:center;justify-self:center;padding:30px 0}
.mrow{display:grid;grid-template-columns:76px 1fr 44px;gap:8px;align-items:center;font-size:12px;font-variant-numeric:tabular-nums}
.mrow .bt{height:10px;border-radius:5px;background:var(--_muted);opacity:.6}
.mrow.g .bt{background:var(--_accent);opacity:1}
.mrow .v{text-align:right;color:var(--_muted)}
.mrow .n{color:var(--_muted)}
.mbars{display:grid;gap:5px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:6px}
.tile{min-height:54px;border:1px solid var(--_line);background:var(--_bg);border-radius:calc(var(--_r) / 2);padding:6px;display:grid;gap:5px;align-content:start;justify-items:start;font:inherit;color:var(--_ink);cursor:pointer}
.tile[disabled]{cursor:default}
.tile .bd{font-size:11px;line-height:1;padding:3px 5px;border-radius:4px;border:1px solid var(--_line);color:var(--_muted)}
.tile .sk{display:block;height:4px;width:100%;border-radius:2px;background:var(--_line)}
.tile.hot{border-color:var(--_accent);background:var(--_tint)}
.tile.hot .bd{background:var(--_accent);border-color:var(--_accent);color:var(--_on)}
.live{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}

@media (max-width:420px){
  .root{padding:14px}
  .ogrid{grid-template-columns:1fr}
}
@media (hover:hover) and (pointer:fine){
  .tab:hover{color:var(--_ink)}
  .opt:hover,.item:hover,.cat:hover{border-color:var(--_accent)}
  .btn:hover{border-color:var(--_accent)}
  .start:hover{background:var(--_bg2)}
  .tile:not([disabled]):hover{border-color:var(--_muted)}
}
@media (prefers-reduced-motion:reduce){
  .tab,.opt,.btn,.start,.mfill{transition:none}
  .target.pulse,.bad{animation:none}
  .btn:active{transform:none}
}
:host([reduced-motion]) .tab,:host([reduced-motion]) .opt,:host([reduced-motion]) .btn,:host([reduced-motion]) .start,:host([reduced-motion]) .mfill{transition:none}
:host([reduced-motion]) .target.pulse,:host([reduced-motion]) .bad{animation:none}
:host([reduced-motion]) .btn:active{transform:none}
`;

const MODES = ["overview", "fitts", "proximity", "hick", "isolation"];
const TAB_NAMES = { overview: "总览", fitts: "费茨", proximity: "邻近", hick: "席克", isolation: "隔离" };
const PRINCIPLES = [
  { id: "fitts", name: "费茨定律", tag: "目标越大、离得越近，越快点到。", formula: "T = a + b·log₂(D/W + 1)" },
  { id: "proximity", name: "邻近性法则", tag: "靠得近的东西，自然被看成一组。", formula: "组间距 ≥ 2 × 组内距" },
  { id: "hick", name: "席克定律", tag: "选项越多，做决定越慢。", formula: "T = b·log₂(n + 1)" },
  { id: "isolation", name: "冯·雷斯托夫隔离效应", tag: "唯一不同的那一个，最先被看见。", formula: "抢眼度 ∝ 1 / 强调数" },
];
const MINI = {
  fitts: '<i class="d s"></i><i class="ln"></i><i class="d b"></i>',
  proximity: "<b><i></i><i></i><i></i></b><b><i></i><i></i><i></i></b><b><i></i><i></i><i></i></b>",
  hick: '<span class="hg">' + "<i></i>".repeat(12) + '</span><span class="vs">vs</span><span class="hg3"><i></i><i></i><i></i></span>',
  isolation: '<span class="ig">' + "<i></i>".repeat(7) + '<i class="hot"></i>' + "<i></i>".repeat(10) + "</span>",
};
const HICK_GROUPS = [
  { n: "文字", items: ["字号", "行距", "对齐", "字重"] },
  { n: "外观", items: ["颜色", "圆角", "阴影", "边框"] },
  { n: "动效", items: ["时长", "缓动", "延迟", "循环"] },
];
const DECOY_BADGES = ["新", "热", "荐", "更新", "待办", "限时"];
const ISO_N = 20;
const SIZE_NAMES = ["小", "中", "大"];
const DIST_NAMES = ["近", "中", "远"];
const SIZES = [16, 32, 64];
const DIST_FRAC = [0.22, 0.55, 1];
const START_CX = 28; // 起点圆心到舞台左边
const IN_GAP = 6; // 邻近实验：组内间距

const fittsModel = (d, w) => 100 + 150 * Math.log2(d / w + 1);
const hickFlat = (n) => 350 + (110 * (n + 1)) / 2;
const hickGroup = (n) => {
  const g = Math.max(2, Math.round(Math.sqrt(n)));
  return 350 + 150 * Math.log2(g + 1) + (110 * (n / g + 1)) / 2 + 150;
};
const isoModel = (k) => 400 + (110 * (k + 1)) / 2;
const avg = (r) => Math.round(r.sum / r.n);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

class DpDesignPrincipleCards extends HTMLElement {
  static get observedAttributes() {
    return ["mode"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._ac = null;
    this._ro = null;
    this._raf = 0;
    this._timer = 0;
    this._flashEl = null;
    this._mode = "overview";
    this._r = {};
    this._st = this._freshState();
  }

  _freshState() {
    return {
      fitts: { d: 1, s: 1, phase: "idle", t0: 0, miss: 0, res: {}, last: "" },
      prox: { gap: 32, lines: false, guess: null },
      hick: { layout: "group", phase: "idle", target: "", tg: 0, open: -1, t0: 0, err: 0, groups: [], flat: [], lastTarget: "", last: "", res: { group: { n: 0, sum: 0, err: 0 }, flat: { n: 0, sum: 0, err: 0 } } },
      iso: { k: 1, phase: "idle", t0: 0, err: 0, urgent: 0, hot: [], badges: [], res: {}, last: "" },
    };
  }

  // ---------- 生命周期 ----------
  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true;
      this._build();
    }
    this._mode = this._norm(this.getAttribute("mode"));
    if (this._ac) this._ac.abort();
    if (this._ro) this._ro.disconnect();
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._ac = new AbortController();
    const sig = { signal: this._ac.signal };
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => this._onClick(e), sig);
    root.addEventListener("input", (e) => this._onInput(e), sig);
    root.addEventListener("keydown", (e) => this._onKey(e), sig);
    root.addEventListener("pointerdown", (e) => this._onPointerDown(e), sig);
    if (typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver(() => {
        if (this._raf) return;
        this._raf = requestAnimationFrame(() => {
          this._raf = 0;
          if (this._mode === "fitts") this._fSync();
        });
      });
      this._ro.observe(this);
    }
    this._syncTabs();
    this._renderPanel();
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._timer) clearTimeout(this._timer);
    this._timer = 0;
    if (this._flashEl) this._flashEl.classList.remove("bad");
    this._flashEl = null;
    this._abortTrials();
  }

  attributeChangedCallback(name, _old, val) {
    if (name !== "mode" || !this._initialized || !this.isConnected) return;
    const m = this._norm(val);
    if (m !== this._mode) this._applyMode(m, false);
  }

  get mode() {
    return this._mode;
  }
  set mode(v) {
    this.setAttribute("mode", this._norm(v));
  }

  setMode(m) {
    const n = this._norm(m);
    if (this._initialized && this.isConnected) this._applyMode(n, false);
    this.setAttribute("mode", n);
  }

  setGap(px) {
    const p = this._st.prox;
    p.gap = Math.min(56, Math.max(IN_GAP, Math.round(Number(px) || 0)));
    p.guess = null;
    if (this._mode === "proximity" && this._r.gap) {
      this._r.gap.value = String(p.gap);
      this._pSync();
    }
  }

  reset() {
    this._abortTrials();
    this._st = this._freshState();
    this._renderPanel();
  }

  _norm(v) {
    return typeof v === "string" && MODES.includes(v) ? v : "overview";
  }

  _abortTrials() {
    const s = this._st;
    s.fitts.phase = "idle";
    s.hick.phase = "idle";
    s.hick.open = -1;
    s.iso.phase = "idle";
  }

  // ---------- 骨架 ----------
  _build() {
    const tabs = MODES.map((m) => `<button type="button" class="tab" role="tab" id="t-${m}" data-act="tab" data-v="${m}" aria-selected="false" tabindex="-1">${TAB_NAMES[m]}</button>`).join("");
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>
<div class="root" part="root">
  <div><div class="kicker">设计法则实验室</div><h2 class="ttl">亲手试出来，而不是背下来</h2></div>
  <div class="tabs" role="tablist" aria-label="实验卡">${tabs}</div>
  <section class="panel" id="panel" role="tabpanel" tabindex="-1"></section>
  <div class="live" role="status" aria-live="polite" id="live"></div>
</div>`;
    this._panel = this.shadowRoot.getElementById("panel");
    this._liveEl = this.shadowRoot.getElementById("live");
  }

  _syncTabs() {
    for (const t of this.shadowRoot.querySelectorAll(".tab")) {
      const on = t.dataset.v === this._mode;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    }
    this._panel.setAttribute("aria-labelledby", "t-" + this._mode);
  }

  _applyMode(m, fromUser) {
    this._abortTrials();
    this._mode = m;
    this._syncTabs();
    this._renderPanel();
    if (fromUser) {
      this.setAttribute("mode", m);
      this.dispatchEvent(new CustomEvent("dp-principle-change", { detail: { mode: m }, bubbles: true, composed: true }));
    }
  }

  _say(t) {
    if (this._liveEl) this._liveEl.textContent = t;
  }

  _emit(principle, extra) {
    this.dispatchEvent(new CustomEvent("dp-principle-result", { detail: { principle, ...extra }, bubbles: true, composed: true }));
  }

  _flash(el) {
    if (!el) return;
    if (this._flashEl) this._flashEl.classList.remove("bad");
    if (this._timer) clearTimeout(this._timer);
    this._flashEl = el;
    el.classList.add("bad");
    this._timer = setTimeout(() => {
      this._timer = 0;
      if (this._flashEl) this._flashEl.classList.remove("bad");
      this._flashEl = null;
    }, 260);
  }

  _renderPanel() {
    this._r = {};
    const fn = { overview: "_renderOverview", fitts: "_renderFitts", proximity: "_renderProx", hick: "_renderHick", isolation: "_renderIso" }[this._mode];
    this[fn]();
  }

  _seg(act, labelId, labels, cur) {
    return `<div class="seg" role="radiogroup" aria-labelledby="${labelId}">${labels
      .map((t, i) => `<button type="button" class="opt" role="radio" aria-checked="${i === cur}" tabindex="${i === cur ? 0 : -1}" data-act="${act}" data-v="${i}">${esc(t)}</button>`)
      .join("")}</div>`;
  }

  _setSeg(btn) {
    for (const b of btn.parentElement.querySelectorAll('[role="radio"]')) {
      const on = b === btn;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    }
  }

  // ---------- 事件 ----------
  _onKey(e) {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    const role = t.getAttribute("role");
    if ((role === "radio" || role === "tab") && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
      const group = [...t.parentElement.querySelectorAll(`[role="${role}"]`)];
      const n = group.length;
      let i = group.indexOf(t);
      if (e.key === "Home") i = 0;
      else if (e.key === "End") i = n - 1;
      else i = (i + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) + n) % n;
      e.preventDefault();
      group[i].focus();
      group[i].click();
    }
  }

  _onPointerDown(e) {
    const f = this._st.fitts;
    if (this._mode !== "fitts" || f.phase !== "live") return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest(".arena") && !t.closest(".target") && !t.closest(".start")) f.miss++;
  }

  _onInput(e) {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    const act = t.dataset.act;
    if (act === "p-gap") {
      this.setGap(t.value);
    } else if (act === "p-lines") {
      this._st.prox.lines = t.checked;
      this._pSync();
    } else if (act === "i-k") {
      const s = this._st.iso;
      s.k = Math.min(12, Math.max(1, Number(t.value) || 1));
      s.phase = "idle";
      this._isoLayout();
      this._iRender();
    }
  }

  _onClick(e) {
    const el = e.target instanceof Element ? e.target.closest("[data-act]") : null;
    if (!el || el instanceof HTMLInputElement) return;
    const act = el.dataset.act;
    const v = el.dataset.v;
    switch (act) {
      case "tab":
        if (v !== this._mode) this._applyMode(this._norm(v), true);
        break;
      case "f-d":
      case "f-s": {
        const f = this._st.fitts;
        this._setSeg(el);
        if (act === "f-d") f.d = Number(v);
        else f.s = Number(v);
        this._fAbort();
        this._fSync();
        break;
      }
      case "f-start":
        this._fStart();
        break;
      case "f-target":
        this._fHit();
        break;
      case "f-reset":
        this._st.fitts.res = {};
        this._st.fitts.last = "";
        this._fAbort();
        this._fSync();
        break;
      case "p-guess":
        this._pGuess(Number(v));
        break;
      case "h-layout":
        this._st.hick.layout = v === "1" ? "flat" : "group";
        this._st.hick.phase = "idle";
        this._st.hick.open = -1;
        this._st.hick.last = "";
        this._renderHick();
        this._panel.querySelector('[data-act="h-layout"][aria-checked="true"]')?.focus();
        break;
      case "h-start":
        this._hStart();
        break;
      case "h-cat":
        this._hCat(Number(v), el);
        break;
      case "h-item":
        this._hItem(v, el);
        break;
      case "h-reset":
        this._st.hick.res = { group: { n: 0, sum: 0, err: 0 }, flat: { n: 0, sum: 0, err: 0 } };
        this._st.hick.phase = "idle";
        this._st.hick.last = "";
        this._renderHick();
        break;
      case "i-start":
        this._iStart();
        break;
      case "i-tile":
        this._iTile(Number(v), el);
        break;
      case "i-reset":
        this._st.iso.res = {};
        this._st.iso.phase = "idle";
        this._st.iso.last = "";
        this._isoLayout();
        this._renderIso();
        break;
      default:
    }
  }

  // ---------- 总览 ----------
  _stat(id) {
    const s = this._st;
    if (id === "fitts") {
      let n = 0;
      let sum = 0;
      for (const r of Object.values(s.fitts.res)) {
        n += r.n;
        sum += r.sum;
      }
      return n ? `已测 ${n} 次，平均 ${Math.round(sum / n)} ms` : "还没测，约 30 秒";
    }
    if (id === "proximity") return `当前组间距 ${s.prox.gap}px，拖一拖看临界点`;
    if (id === "hick") {
      const n = s.hick.res.group.n + s.hick.res.flat.n;
      return n ? `已测 ${n} 次` : "还没测，约 40 秒";
    }
    const n = Object.values(s.iso.res).reduce((a, r) => a + r.n, 0);
    return n ? `已测 ${n} 次` : "还没测，约 30 秒";
  }

  _renderOverview() {
    const cards = PRINCIPLES.map(
      (p, i) => `<article class="ocard">
  <div class="mv mv-${p.id}" aria-hidden="true">${MINI[p.id]}</div>
  <h3><span class="num">0${i + 1}</span>${p.name}</h3>
  <p class="otag">${p.tag}</p>
  <code class="fx">${p.formula}</code>
  <p class="stat">${esc(this._stat(p.id))}</p>
  <button type="button" class="btn pri" data-act="tab" data-v="${p.id}" aria-label="进入${p.name}实验">做这个实验</button>
</article>`
    ).join("");
    this._panel.innerHTML = `<p class="lead">四条经典法则。每张卡给你一个小任务，测出来的差距比定义更有说服力。</p><div class="ogrid">${cards}</div>`;
  }

  // ---------- 费茨 ----------
  _renderFitts() {
    const f = this._st.fitts;
    this._panel.innerHTML = `<p class="lead">点圆形起点，再尽快点出现的方块。换距离和尺寸，看每一格慢了多少毫秒。</p>
<div class="row"><span class="lab-label" id="fl-d">距离</span>${this._seg("f-d", "fl-d", ["近", "中", "远"], f.d)}</div>
<div class="row"><span class="lab-label" id="fl-s">尺寸</span>${this._seg("f-s", "fl-s", ["小", "中", "大"], f.s)}</div>
<div class="arena" id="arena"><button type="button" class="start" id="start" data-act="f-start" aria-label="起点，点击开始计时">起点</button></div>
<p class="hint" id="fhint"></p>
<table class="tbl"><caption class="cap" style="text-align:left;caption-side:bottom;padding-top:6px">毫秒。粗体是你的实测平均，灰色是公式预估（T = 100 + 150·log₂(D/W+1)）。</caption><thead id="fhead"></thead><tbody id="fbody"></tbody></table>
<p class="insight" id="fins"></p>
<div class="row"><button type="button" class="btn" data-act="f-reset">清空记录</button></div>`;
    this._r = { arena: this._panel.querySelector("#arena"), start: this._panel.querySelector("#start"), hint: this._panel.querySelector("#fhint"), head: this._panel.querySelector("#fhead"), body: this._panel.querySelector("#fbody"), ins: this._panel.querySelector("#fins") };
    this._fSync();
  }

  _fGeom() {
    const w = this._r.arena ? this._r.arena.clientWidth : 300;
    const max = Math.max(80, w - START_CX - 8 - SIZES[2] / 2);
    return { D: DIST_FRAC.map((k) => Math.round(max * k)), S: SIZES };
  }

  _fAbort() {
    const f = this._st.fitts;
    f.phase = "idle";
    f.miss = 0;
    this._r.arena?.querySelector(".target")?.remove();
  }

  _fSync() {
    const r = this._r;
    if (!r.arena) return;
    const f = this._st.fitts;
    const g = this._fGeom();
    for (const b of this._panel.querySelectorAll('[data-act="f-d"]')) b.textContent = `${DIST_NAMES[b.dataset.v]} ${g.D[b.dataset.v]}px`;
    for (const b of this._panel.querySelectorAll('[data-act="f-s"]')) b.textContent = `${SIZE_NAMES[b.dataset.v]} ${g.S[b.dataset.v]}px`;
    r.start.dataset.live = f.phase === "live" ? "1" : "0";
    const tg = r.arena.querySelector(".target");
    if (tg) {
      const S = g.S[f.s];
      tg.style.left = `${START_CX + g.D[f.d] - S / 2}px`;
      tg.style.top = "50%";
      tg.style.width = `${S}px`;
      tg.style.height = `${S}px`;
      tg.style.marginTop = `${-S / 2}px`;
    }
    r.hint.textContent = f.phase === "live" ? "计时中：点方块。点空了会记一次失误。" : f.last || `当前：${DIST_NAMES[f.d]}距离 × ${SIZE_NAMES[f.s]}方块，点起点开始。`;
    r.head.innerHTML = `<tr><th scope="col"></th>${g.D.map((d, i) => `<th scope="col">${DIST_NAMES[i]} ${d}</th>`).join("")}</tr>`;
    let rows = "";
    for (let si = 0; si < 3; si++) {
      rows += `<tr><th scope="row">${SIZE_NAMES[si]} ${g.S[si]}</th>`;
      for (let di = 0; di < 3; di++) {
        const res = f.res[di + "-" + si];
        const cur = di === f.d && si === f.s ? " cur" : "";
        rows += res && res.n ? `<td class="meas${cur}">${avg(res)}<small>×${res.n}</small></td>` : `<td class="pred${cur}">≈${Math.round(fittsModel(g.D[di], g.S[si]))}</td>`;
      }
      rows += "</tr>";
    }
    r.body.innerHTML = rows;
    const cells = Object.entries(f.res).filter(([, v]) => v.n);
    if (cells.length >= 2) {
      const list = cells.map(([k, v]) => {
        const [di, si] = k.split("-").map(Number);
        return { name: `${DIST_NAMES[di]}距离×${SIZE_NAMES[si]}方块`, ms: avg(v) };
      });
      list.sort((a, b) => a.ms - b.ms);
      const lo = list[0];
      const hi = list[list.length - 1];
      r.ins.innerHTML = `最快的是 <b>${lo.name} ${lo.ms} ms</b>，最慢的是 <b>${hi.name} ${hi.ms} ms</b>，差 <b>${hi.ms - lo.ms} ms</b>。同一个按钮，放大或挪近就能把这段时间省回来。`;
    } else {
      r.ins.textContent = "先测两格不同的组合，差距会自己出来。";
    }
  }

  _fStart() {
    const f = this._st.fitts;
    if (f.phase === "live") return;
    f.phase = "live";
    f.miss = 0;
    const tg = document.createElement("button");
    tg.type = "button";
    tg.className = "target pulse";
    tg.dataset.act = "f-target";
    tg.setAttribute("aria-label", "目标方块，点击");
    this._r.arena.appendChild(tg);
    this._fSync();
    f.t0 = performance.now();
    tg.focus({ preventScroll: true });
  }

  _fHit() {
    const f = this._st.fitts;
    if (f.phase !== "live") return;
    const ms = Math.round(performance.now() - f.t0);
    const g = this._fGeom();
    const key = f.d + "-" + f.s;
    const r = f.res[key] || (f.res[key] = { n: 0, sum: 0, miss: 0 });
    r.n++;
    r.sum += ms;
    r.miss += f.miss;
    const pred = Math.round(fittsModel(g.D[f.d], g.S[f.s]));
    f.last = `这一次 ${ms} ms（公式预估 ≈${pred} ms）${f.miss ? `，失误 ${f.miss} 次` : ""}。`;
    this._fAbort();
    this._fSync();
    this._say(f.last);
    this._emit("fitts", { ms, distance: g.D[f.d], size: g.S[f.s], predicted: pred });
    this._r.start.focus({ preventScroll: true });
  }

  // ---------- 邻近 ----------
  _renderProx() {
    const p = this._st.prox;
    const group = `<div class="pgroup">${'<div class="prow"><span class="pl" style="width:56px"></span><span class="pv"></span></div>'.repeat(3)}</div>`;
    this._panel.innerHTML = `<p class="lead">同样 9 行，没有任何分割线。只拖「组间距」，看它什么时候自己分成 3 组。</p>
<div class="srow"><label class="lab-label" for="pgap">组间距</label><input type="range" id="pgap" data-act="p-gap" min="${IN_GAP}" max="56" step="1" value="${p.gap}"><output id="pout" for="pgap"></output></div>
<div class="pstage" id="pstage" data-dp-clip-ok="1"><div class="pgroups" id="pgroups">${group}${group}${group}</div></div>
<div class="meter"><div class="mtrack"><div class="mfill" id="pfill"></div><span class="mmark" style="left:${((1.5 / (56 / IN_GAP)) * 100).toFixed(1)}%"></span><span class="mmark" style="left:${((2.5 / (56 / IN_GAP)) * 100).toFixed(1)}%"></span></div>
<div class="mleg"><span style="left:0">一整块</span><span style="left:${((1.5 / (56 / IN_GAP)) * 100 + 1).toFixed(1)}%">隐约</span><span style="right:0">清晰成组</span></div></div>
<p class="hint" id="pread"></p>
<div class="row"><span class="lab-label" id="pq">你读成</span>${this._seg("p-guess", "pq", ["一整列", "说不清", "3 组"], p.guess === null ? -1 : p.guess)}</div>
<label class="chk"><input type="checkbox" data-act="p-lines" id="plines"${p.lines ? " checked" : ""}>加分割线对比</label>
<p class="insight" id="pins"></p>`;
    this._r = { gap: this._panel.querySelector("#pgap"), out: this._panel.querySelector("#pout"), groups: this._panel.querySelector("#pgroups"), fill: this._panel.querySelector("#pfill"), read: this._panel.querySelector("#pread"), ins: this._panel.querySelector("#pins"), stage: this._panel.querySelector("#pstage") };
    this._pSync();
  }

  _pLevel(ratio) {
    return ratio < 1.5 ? 0 : ratio < 2.5 ? 1 : 2;
  }

  _pSync() {
    const p = this._st.prox;
    const r = this._r;
    if (!r.groups) return;
    const ratio = p.gap / IN_GAP;
    const lv = this._pLevel(ratio);
    r.groups.style.setProperty("--gap", `${p.gap}px`);
    r.stage.classList.toggle("lines", p.lines);
    r.out.textContent = `${p.gap}px`;
    r.fill.style.width = `${Math.min(100, (ratio / (56 / IN_GAP)) * 100).toFixed(1)}%`;
    r.read.textContent = `组间距 ${p.gap}px ÷ 组内 ${IN_GAP}px = ${ratio.toFixed(1)} 倍。${["读成一整列", "隐约有分组", "清晰成 3 组"][lv]}。`;
    let t;
    if (p.lines && lv === 2) t = "间距已经把组分开了，再加线只是多余的视觉噪音。";
    else if (p.lines && lv < 2) t = "这时是线在撑着分组。先把组间距拉到组内的 2.5 倍，通常就不需要线了。";
    else if (lv === 2) t = "没有线也没有框，仅靠空白就成组了。这就是邻近性。";
    else if (lv === 1) t = "接近临界点：有人能分出 3 组，有人不能。这种不确定最伤扫读。";
    else t = "空白处处相同，眼睛找不到组边界。拖大组间距试试。";
    if (p.guess !== null) {
      const ok = p.guess === lv;
      t += ` 你的判断${ok ? "和多数人一致" : "和多数人读法不同"}。`;
    }
    r.ins.textContent = t;
    for (const b of this._panel.querySelectorAll('[data-act="p-guess"]')) {
      const on = p.guess !== null && Number(b.dataset.v) === p.guess;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on || (p.guess === null && b.dataset.v === "0") ? 0 : -1;
    }
  }

  _pGuess(i) {
    const p = this._st.prox;
    p.guess = i;
    this._pSync();
    this._say(this._r.ins.textContent);
  }

  // ---------- 席克 ----------
  _renderHick() {
    const h = this._st.hick;
    const menu = h.phase === "live" ? this._hMenuHtml() : '<p class="ph">点「出题」后开始计时，目标词会显示在上方。</p>';
    const row = (k, name) => {
      const r = h.res[k];
      return `<tr><th scope="row">${name}</th><td>${r.n}</td><td class="${r.n ? "meas" : "pred"}">${r.n ? avg(r) + " ms" : "—"}</td><td>${r.err}</td></tr>`;
    };
    const ns = [12, 24, 48];
    const mx = hickFlat(48);
    const bars = ns
      .map(
        (n) => `<div class="mrow"><span class="n">${n} 项平铺</span><span class="bt" style="width:${((hickFlat(n) / mx) * 100).toFixed(1)}%"></span><span class="v">${Math.round(hickFlat(n))}</span></div>
<div class="mrow g"><span class="n">${n} 项分组</span><span class="bt" style="width:${((hickGroup(n) / mx) * 100).toFixed(1)}%"></span><span class="v">${Math.round(hickGroup(n))}</span></div>`
      )
      .join("");
    let ins = "各用两种布局试 2–3 次。注意：每次目标和位置都会重排，记不住位置。";
    if (h.res.group.n && h.res.flat.n) {
      const diff = avg(h.res.flat) - avg(h.res.group);
      if (diff > 150) ins = `平铺平均 <b>${avg(h.res.flat)} ms</b>，分组平均 <b>${avg(h.res.group)} ms</b>，分组快 <b>${diff} ms</b>。`;
      else if (diff < -150) ins = `这一轮平铺反而快 <b>${-diff} ms</b>。12 项这个量级，分组多出的一次点击可能抵消收益，看下方模型。`;
      else ins = `两者只差 <b>${Math.abs(diff)} ms</b>，几乎打平。项数少时分组省不了多少，项数涨上去才拉开，看下方模型。`;
    }
    this._panel.innerHTML = `<p class="lead">拿到一个目标词，在菜单里找到它。分别用「3 组」和「12 项平铺」各试几次。</p>
<div class="row"><span class="lab-label" id="hl">布局</span>${this._seg("h-layout", "hl", ["3 组分类", "12 项平铺"], h.layout === "flat" ? 1 : 0)}</div>
<div class="task" id="htask" tabindex="-1"><div class="tmsg" id="hmsg"></div><button type="button" class="btn pri" data-act="h-start">${h.phase === "live" ? "重新出题" : "出题"}</button></div>
<div class="menu" id="hmenu">${menu}</div>
<table class="tbl"><thead><tr><th scope="col" style="text-align:left">布局</th><th scope="col">次数</th><th scope="col">平均</th><th scope="col">走错</th></tr></thead><tbody>${row("group", "3 组分类")}${row("flat", "12 项平铺")}</tbody></table>
<p class="insight" id="hins">${ins}</p>
<div class="mbars" role="group" aria-label="项数增加时的预估耗时，单位毫秒"><p class="cap">经验模型（非实测）：项数增加时的预估寻找耗时，毫秒</p>${bars}</div>
<div class="row"><button type="button" class="btn" data-act="h-reset">清空记录</button></div>`;
    this._r = { task: this._panel.querySelector("#htask"), msg: this._panel.querySelector("#hmsg"), menu: this._panel.querySelector("#hmenu") };
    this._hMsg();
  }

  _hMsg() {
    const h = this._st.hick;
    this._r.msg.innerHTML = h.phase === "live" ? `计时中：找「<b>${esc(h.target)}</b>」` : esc(h.last || "还没出题");
  }

  _hMenuHtml() {
    const h = this._st.hick;
    if (h.layout === "flat") {
      return `<div class="items" role="group" aria-label="全部选项">${h.flat.map((n) => `<button type="button" class="item" data-act="h-item" data-v="${esc(n)}">${esc(n)}</button>`).join("")}</div>`;
    }
    const cats = HICK_GROUPS.map((g, i) => `<button type="button" class="cat" data-act="h-cat" data-v="${i}" aria-expanded="${h.open === i}">${g.n}</button>`).join("");
    const items = h.open >= 0 ? `<div class="items" role="group" aria-label="${HICK_GROUPS[h.open].n}">${h.groups[h.open].map((n) => `<button type="button" class="item" data-act="h-item" data-v="${esc(n)}">${esc(n)}</button>`).join("")}</div>` : '<p class="ph" style="padding:14px 0">先选一个分类</p>';
    return `<div class="cats" role="group" aria-label="分类">${cats}</div>${items}`;
  }

  _hStart() {
    const h = this._st.hick;
    const all = HICK_GROUPS.flatMap((g, gi) => g.items.map((n) => ({ n, gi })));
    let pick;
    do {
      pick = all[Math.floor(Math.random() * all.length)];
    } while (pick.n === h.lastTarget);
    h.target = pick.n;
    h.tg = pick.gi;
    h.lastTarget = pick.n;
    h.groups = HICK_GROUPS.map((g) => shuffle(g.items));
    h.flat = shuffle(all.map((a) => a.n));
    h.open = -1;
    h.err = 0;
    h.phase = "live";
    this._renderHick();
    h.t0 = performance.now();
    this._say(`目标：${h.target}`);
    this._r.task.focus({ preventScroll: true });
  }

  _hCat(i, el) {
    const h = this._st.hick;
    if (h.phase !== "live") return;
    const opening = h.open !== i;
    h.open = opening ? i : -1;
    if (opening && i !== h.tg) h.err++;
    this._r.menu.innerHTML = this._hMenuHtml();
    this._r.menu.querySelector(`[data-act="h-cat"][data-v="${i}"]`)?.focus();
    if (opening && i !== h.tg) this._flash(this._r.menu.querySelector(`[data-act="h-cat"][data-v="${i}"]`));
  }

  _hItem(name, el) {
    const h = this._st.hick;
    if (h.phase !== "live") return;
    if (name !== h.target) {
      h.err++;
      this._flash(el);
      return;
    }
    const ms = Math.round(performance.now() - h.t0);
    const r = h.res[h.layout];
    r.n++;
    r.sum += ms;
    r.err += h.err;
    h.last = `「${h.target}」用时 ${ms} ms${h.err ? `，走错 ${h.err} 次` : ""}。`;
    h.phase = "idle";
    h.open = -1;
    this._renderHick();
    this._say(h.last);
    this._emit("hick", { ms, layout: h.layout, errors: h.err });
    this._r.task.focus({ preventScroll: true });
  }

  // ---------- 隔离 ----------
  _isoLayout() {
    const s = this._st.iso;
    s.urgent = Math.floor(Math.random() * ISO_N);
    const others = shuffle([...Array(ISO_N).keys()].filter((i) => i !== s.urgent));
    s.hot = [s.urgent, ...others.slice(0, s.k - 1)];
    s.badges = Array.from({ length: ISO_N }, (_, i) => (i === s.urgent ? "紧急" : DECOY_BADGES[Math.floor(Math.random() * DECOY_BADGES.length)]));
  }

  _renderIso() {
    const s = this._st.iso;
    if (!s.badges.length) this._isoLayout();
    this._panel.innerHTML = `<p class="lead">在 ${ISO_N} 块里找出带「紧急」的那一块。拖动滑块决定有几块用强调色，再对比耗时。</p>
<div class="srow"><label class="lab-label" for="ik">强调色</label><input type="range" id="ik" data-act="i-k" min="1" max="12" step="1" value="${s.k}"><output id="iout" for="ik"></output></div>
<div class="task" id="itask" tabindex="-1"><div class="tmsg" id="imsg"></div><button type="button" class="btn pri" data-act="i-start">${s.phase === "live" ? "重新出题" : "出题"}</button></div>
<div class="menu" id="igrid"></div>
<table class="tbl"><thead><tr><th scope="col" style="text-align:left">强调块数</th><th scope="col">实测</th><th scope="col">模型</th></tr></thead><tbody id="ibody"></tbody></table>
<p class="insight" id="iins"></p>
<div class="row"><button type="button" class="btn" data-act="i-reset">清空记录</button></div>`;
    this._r = { task: this._panel.querySelector("#itask"), msg: this._panel.querySelector("#imsg"), grid: this._panel.querySelector("#igrid"), body: this._panel.querySelector("#ibody"), ins: this._panel.querySelector("#iins"), out: this._panel.querySelector("#iout") };
    this._iRender();
  }

  _iRender() {
    const s = this._st.iso;
    const r = this._r;
    if (!r.grid) return;
    const live = s.phase === "live";
    r.out.textContent = `${s.k} 块`;
    r.msg.innerHTML = live ? "计时中：点「<b>紧急</b>」那一块" : esc(s.last || "还没出题。下面是这个强调数量的预览。");
    const hot = new Set(s.hot);
    r.grid.innerHTML = `<div class="grid" role="group" aria-label="${ISO_N} 块内容">${s.badges
      .map((b, i) => `<button type="button" class="tile${hot.has(i) ? " hot" : ""}" data-act="i-tile" data-v="${i}"${live ? "" : " disabled"}><span class="bd">${live ? esc(b) : "··"}</span><span class="sk" aria-hidden="true"></span><span class="sk" aria-hidden="true" style="width:60%"></span></button>`)
      .join("")}</div>`;
    const ks = [...new Set([1, 4, 8, 12, s.k, ...Object.keys(s.res).map(Number)])].sort((a, b) => a - b);
    r.body.innerHTML = ks
      .map((k) => {
        const v = s.res[k];
        const cur = k === s.k ? ' class="cur"' : "";
        return `<tr><th scope="row"${cur}>${k} 块</th><td class="${v && v.n ? "meas" : "pred"}${k === s.k ? " cur" : ""}">${v && v.n ? `${avg(v)}<small>×${v.n}</small>` : "—"}</td><td class="pred${k === s.k ? " cur" : ""}">≈${Math.round(isoModel(k))}</td></tr>`;
      })
      .join("");
    const done = Object.keys(s.res)
      .map(Number)
      .filter((k) => s.res[k].n)
      .sort((a, b) => a - b);
    if (done.length >= 2) {
      const a = done[0];
      const b = done[done.length - 1];
      const d = avg(s.res[b]) - avg(s.res[a]);
      r.ins.innerHTML = `强调 ${a} 块平均 <b>${avg(s.res[a])} ms</b>，强调 ${b} 块平均 <b>${avg(s.res[b])} ms</b>，${d >= 0 ? `慢了 <b>${d} ms</b>` : `反而快了 <b>${-d} ms</b>（样本少，再测几次）`}。强调色用得越多，每一处就越不突出。`;
    } else {
      r.ins.textContent = "先测强调 1 块，再把滑块拖到 10 块以上测一次。";
    }
  }

  _iStart() {
    const s = this._st.iso;
    this._isoLayout();
    s.err = 0;
    s.phase = "live";
    this._iRender();
    s.t0 = performance.now();
    this._say("开始找紧急那一块");
    this._r.task.focus({ preventScroll: true });
  }

  _iTile(i, el) {
    const s = this._st.iso;
    if (s.phase !== "live") return;
    if (i !== s.urgent) {
      s.err++;
      this._flash(el);
      return;
    }
    const ms = Math.round(performance.now() - s.t0);
    const r = s.res[s.k] || (s.res[s.k] = { n: 0, sum: 0, err: 0 });
    r.n++;
    r.sum += ms;
    r.err += s.err;
    s.last = `强调 ${s.k} 块：用时 ${ms} ms${s.err ? `，点错 ${s.err} 次` : ""}。`;
    s.phase = "idle";
    this._isoLayout();
    this._iRender();
    this._say(s.last);
    this._emit("isolation", { ms, emphasized: s.k, errors: s.err });
    this._r.task.focus({ preventScroll: true });
  }
}

if (!customElements.get("dp-design-principle-cards")) {
  customElements.define("dp-design-principle-cards", DpDesignPrincipleCards);
}

export { DpDesignPrincipleCards };
