// <dp-five-nav-patterns> — 五种导航栏微交互放在同一个舞台里，可切换、可同屏对比。
// 零依赖原生 Web Component（Shadow DOM）。颜色、圆角、字体全部来自 --dp-* 令牌。
//   属性：pattern(all|magnet|spotlight|fold|island|index) value(1 起) items(逗号分隔 2–6 项)
//         badges(逗号分隔未读数) lang(zh|en) manual(方向键只移焦点) theme="dark" reduced-motion
//   事件：dp-change { value, label }  dp-pattern { pattern }  dp-action { action, value }
//   方法：select(n) setPattern(p) toggleTray(open)

const TAG = "dp-five-nav-patterns";
const PATTERN_IDS = ["magnet", "spotlight", "fold", "island", "index"];
const MODES = ["all", ...PATTERN_IDS];
const SPRING = "cubic-bezier(0.34, 1.36, 0.64, 1)";
const SOFT = "cubic-bezier(0.23, 1, 0.32, 1)";

const DEFAULT_ITEMS = {
  zh: ["概览", "项目", "动态", "团队", "设置"],
  en: ["Home", "Work", "Feed", "Team", "Setup"],
};
const DEFAULT_BADGES = [0, 0, 12, 3, 0];
const ACTIONS = {
  zh: [
    ["新建", "搜索", "分享"],
    ["新建项目", "筛选", "归档"],
    ["全部已读", "筛选", "静音"],
    ["邀请", "权限", "导出"],
    ["偏好", "通知", "外观"],
  ],
  en: [
    ["New", "Search", "Share"],
    ["New project", "Filter", "Archive"],
    ["Mark all read", "Filter", "Mute"],
    ["Invite", "Roles", "Export"],
    ["Prefs", "Alerts", "Look"],
  ],
};
const TEXT = {
  zh: {
    group: "导航风格",
    picker: { all: "全部", magnet: "磁吸", spotlight: "聚光", fold: "折角", island: "浮岛", index: "目录" },
    name: { magnet: "磁吸悬浮胶囊", spotlight: "底部聚光导轨", fold: "折角阶梯标签", island: "浮动岛快捷区", index: "数字角标目录" },
    desc: {
      magnet: "指针靠近时，胶囊被拉长并吸向最近的一项",
      spotlight: "柔晕跟着指针滑过导轨，当前页压一条亮线",
      fold: "离当前页越远标签越矮，折角随状态翻起",
      island: "再点一次当前项，二级快捷操作从岛下展开",
      index: "斜线分隔的极简目录，角标记未读数",
    },
    nav: { magnet: "磁吸胶囊导航", spotlight: "聚光导轨导航", fold: "折角标签导航", island: "浮动岛导航", index: "数字目录导航" },
    tray: "快捷操作",
    now: (s) => "当前：" + s,
    did: (s) => "已执行：" + s,
  },
  en: {
    group: "Nav style",
    picker: { all: "All", magnet: "Magnet", spotlight: "Spot", fold: "Fold", island: "Island", index: "Index" },
    name: { magnet: "Magnetic capsule", spotlight: "Spotlight rail", fold: "Folded step tabs", island: "Floating island", index: "Numbered index" },
    desc: {
      magnet: "The capsule stretches toward the pointer and snaps to the nearest item",
      spotlight: "A soft glow follows the pointer along the rail; the current page gets a bright line",
      fold: "Tabs get shorter the farther they sit from the current page; the corner flips up",
      island: "Press the current item again to open quick actions under the island",
      index: "A minimal slash-separated index with unread superscripts",
    },
    nav: { magnet: "Magnetic capsule navigation", spotlight: "Spotlight rail navigation", fold: "Folded tab navigation", island: "Floating island navigation", index: "Numbered index navigation" },
    tray: "Quick actions",
    now: (s) => "Current: " + s,
    did: (s) => "Done: " + s,
  },
};

const ICON_KEYS = ["grid", "layers", "pulse", "users", "sliders"];
const ICONS = {
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  layers: '<path d="M12 4 3.5 8.5 12 13l8.5-4.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/>',
  pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14.2c2.3.1 3.7 1.6 4.1 4"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};

const CSS = `
*{box-sizing:border-box}
[hidden]{display:none!important}
:host{
  display:block;max-width:100%;min-width:0;
  --_bg:var(--dp-surface,#ffffff);
  --_bg2:var(--dp-surface-subtle,#f5f5f4);
  --_ink:var(--dp-ink,#18181b);
  --_muted:var(--dp-muted,#71717a);
  --_accent:var(--dp-accent,#2563eb);
  --_line:var(--dp-line,rgba(24,24,27,0.12));
  --_r:var(--dp-radius,12px);
  --_font:var(--dp-font,system-ui,-apple-system,"PingFang SC","Noto Sans SC",sans-serif);
  --_shadow:rgba(24,24,27,0.35);
  color:var(--_ink);font-family:var(--_font);
}
:host([theme="dark"]){
  --_bg:var(--dp-surface,#18181b);
  --_bg2:var(--dp-surface-subtle,#26262b);
  --_ink:var(--dp-ink,#f4f4f5);
  --_muted:var(--dp-muted,#a1a1aa);
  --_accent:var(--dp-accent,#7aa2ff);
  --_line:var(--dp-line,rgba(255,255,255,0.14));
  --_shadow:rgba(0,0,0,0.6);
}
.root{display:grid;gap:14px;min-width:0;container-type:inline-size}
.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
a,button{-webkit-tap-highlight-color:transparent}
a:focus-visible,button:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}

/* 风格切换 */
.picker{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:999px;background:var(--_bg2);border:1px solid var(--_line);justify-self:start;max-width:100%}
.picker button{font:inherit;font-size:13px;line-height:1;border:0;background:transparent;color:var(--_muted);padding:9px 11px;min-height:34px;border-radius:999px;cursor:pointer;transition:background-color 160ms ease-out,color 160ms ease-out,transform 120ms ease-out,box-shadow 160ms ease-out}
.picker button[aria-checked="true"]{background:var(--_bg);color:var(--_ink);box-shadow:0 0 0 1px var(--_line),0 1px 2px var(--_line)}
.picker button:active{transform:scale(0.96)}

/* 案例卡 */
.cases{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}
@container (min-width: 720px){
  .cases[data-mode="all"]{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cases[data-mode="all"] .case:nth-child(odd):last-child{grid-column:1 / -1}
}
.case{display:grid;grid-template-rows:auto 1fr;gap:12px;min-width:0;padding:14px;background:var(--_bg);border:1px solid var(--_line);border-radius:calc(var(--_r) + 6px)}
.hd{display:grid;gap:2px;min-width:0}
.hd h3{margin:0;display:flex;align-items:baseline;gap:8px;font-size:14px;font-weight:650;color:var(--_ink)}
.hd .no{font-size:11px;font-weight:600;color:var(--_accent);font-variant-numeric:tabular-nums}
.hd p{margin:0;font-size:12px;line-height:1.5;color:var(--_muted)}
.bench{display:grid;align-items:center;justify-items:center;min-width:0;min-height:96px;padding:22px 12px;background:var(--_bg2);border-radius:calc(var(--_r) + 2px)}
.cases[data-mode="one"] .bench{padding-top:34px;padding-bottom:34px}
.bench[data-k="fold"]{align-items:end;padding-bottom:0;padding-top:30px}
.cases[data-mode="one"] .bench[data-k="fold"]{padding-bottom:0}
.bench[data-k="island"]{min-height:176px;align-content:center}
.bench[data-k="index"]{justify-items:center}
ul,ol{list-style:none;margin:0;padding:0}
a{color:inherit;text-decoration:none}

/* ① 磁吸胶囊 */
.mag{position:relative;max-width:100%;padding:4px;background:var(--_bg);border:1px solid var(--_line);border-radius:999px}
.mag ul{display:flex}
.mag a{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;min-height:40px;padding:0 15px;font-size:14px;white-space:nowrap;color:var(--_muted);border-radius:999px;transition:color 160ms ease-out}
.mag a[data-hot],.mag a[aria-current="page"]{color:var(--_ink)}
.mag a[aria-current="page"]::after{content:"";position:absolute;left:50%;bottom:5px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--_accent)}
.cap{position:absolute;top:4px;bottom:4px;left:0;z-index:0;width:var(--w,60px);transform:translateX(var(--x,4px));opacity:0;pointer-events:none}
.mag[data-ready] .cap{opacity:1;transition:transform var(--_t,320ms) var(--_e,${SPRING}),width var(--_t,320ms) var(--_e,${SPRING})}
.cap-in{display:block;width:100%;height:100%;border-radius:999px;background:var(--_bg2);box-shadow:inset 0 0 0 1px var(--_line);transition:transform 140ms ease-out}
.mag[data-press] .cap-in{transform:scale(0.94)}

/* ② 聚光导轨 */
.spot{position:relative;width:100%;max-width:440px;background:var(--_bg);border:1px solid var(--_line);border-radius:calc(var(--_r) + 2px)}
.spot .clip{position:relative;overflow:hidden;border-radius:inherit}
.spot ul{display:flex;position:relative;z-index:1}
.spot li{flex:1 1 0;min-width:0}
.spot a{display:block;text-align:center;padding:17px 4px 20px;font-size:14px;white-space:nowrap;color:color-mix(in srgb,var(--_ink) calc(var(--k,0) * 100%),var(--_muted));transition:color 140ms ease-out}
.spot a[aria-current="page"]{color:var(--_ink)}
.rail{position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--_line)}
.glow{position:absolute;left:-90px;bottom:-36px;width:180px;height:72px;transform:translateX(var(--gx,90px));opacity:0;pointer-events:none;background:radial-gradient(closest-side,color-mix(in srgb,var(--_accent) 62%,transparent),transparent)}
.spot[data-ready] .glow{opacity:0.55;transition:transform 260ms ${SOFT},opacity 240ms ease-out}
.spot[data-hot] .glow{opacity:1}
.bar{position:absolute;left:0;bottom:0;height:2px;width:var(--bw,40px);transform:translateX(var(--bx,0px));border-radius:2px 2px 0 0;background:var(--_accent);opacity:0}
.spot[data-ready] .bar{opacity:1;transition:transform 320ms ${SOFT},width 320ms ${SOFT}}

/* ③ 折角阶梯标签 */
.fold{width:100%;max-width:440px}
.fold ul{display:flex;align-items:flex-end;border-bottom:2px solid var(--_line)}
.fold li{position:relative;flex:1 1 0;min-width:0;margin-left:-6px;z-index:calc(10 - var(--d,0))}
.fold li:first-child{margin-left:0}
.fold a{position:relative;display:flex;align-items:flex-end;justify-content:center;height:calc(46px - var(--d,0) * 6px);padding:0 6px 11px;font-size:13px;white-space:nowrap;color:var(--_muted);background:color-mix(in srgb,var(--_ink) 7%,var(--_bg2));border-radius:9px 0 0 0;clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%);transition:height 320ms ${SPRING},color 160ms ease-out,background-color 160ms ease-out}
.fold a:focus-visible{outline-offset:-4px}
.fold a[aria-current="page"]{height:48px;margin-bottom:-2px;padding-bottom:13px;color:var(--_ink);background:var(--_bg)}
.fd{position:absolute;top:0;right:0;width:14px;height:14px;background:color-mix(in srgb,var(--_ink) 20%,var(--_bg2));clip-path:polygon(0 0,100% 100%,0 100%);transform-origin:0 100%;transition:transform 260ms ${SPRING},background-color 200ms ease-out}
.fold a[aria-current="page"] .fd{background:var(--_accent);transform:scale(1.12)}

/* ④ 浮动岛 */
.isl-wrap{display:grid;justify-items:center;gap:10px;width:100%;min-width:0}
.isl{max-width:100%;padding:5px;color:var(--_bg);background:var(--_ink);border-radius:999px;box-shadow:0 12px 26px -12px var(--_shadow),0 0 0 1px var(--_line)}
.isl ul{display:flex;gap:2px}
.isl a{display:flex;align-items:center;justify-content:center;height:40px;min-width:40px;padding:0 11px;border-radius:999px;color:color-mix(in srgb,var(--_bg) 62%,transparent);transition:background-color 200ms ease-out,color 200ms ease-out,transform 120ms ease-out}
.isl a:active{transform:scale(0.95)}
.isl a[aria-current="page"]{color:var(--_bg);background:color-mix(in srgb,var(--_bg) 20%,transparent)}
.isl .ic{display:grid;place-items:center;flex:none}
.isl svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.isl .lb{max-width:0;margin-left:0;opacity:0;overflow:hidden;white-space:nowrap;font-size:13px;transition:max-width 300ms ${SOFT},margin-left 300ms ${SOFT},opacity 180ms ease-out}
.isl a[aria-current="page"] .lb{max-width:9em;margin-left:7px;opacity:1}
.tray{display:grid;width:100%;max-width:340px;grid-template-rows:0fr;opacity:0;transform:translateY(-6px);transition:grid-template-rows 320ms ${SOFT},opacity 200ms ease-out,transform 320ms ${SOFT}}
.tray[data-open]{grid-template-rows:1fr;opacity:1;transform:none}
.tray-in{min-height:0;overflow:hidden}
.acts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:10px;background:var(--_bg);border:1px solid var(--_line);border-radius:calc(var(--_r) + 4px)}
.acts button{font:inherit;font-size:13px;min-height:36px;padding:0 14px;color:var(--_ink);background:var(--_bg2);border:1px solid var(--_line);border-radius:999px;cursor:pointer;animation:actIn 260ms ${SOFT} both;animation-delay:calc(var(--i,0) * 40ms);transition:background-color 160ms ease-out,border-color 160ms ease-out,transform 120ms ease-out}
.acts button:active{transform:scale(0.97)}
.acts button[data-done]{border-color:var(--_accent);background:color-mix(in srgb,var(--_accent) 16%,var(--_bg2))}
.acts button[data-done]::before{content:"✓ ";color:var(--_accent)}
@keyframes actIn{from{opacity:0;transform:translateY(6px) scale(0.96)}to{opacity:1;transform:none}}

/* ⑤ 数字角标目录 */
.idx ol{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;row-gap:10px}
.idx li{display:flex;align-items:flex-end}
.idx li + li::before{content:"/";margin:0 clamp(6px,2.4cqw,14px) 5px;font-size:18px;font-weight:200;line-height:1;color:color-mix(in srgb,var(--_muted) 60%,transparent)}
.idx a{position:relative;display:grid;gap:1px;padding:4px 2px 7px;color:var(--_muted);transition:color 160ms ease-out}
.idx .no{font-size:10px;letter-spacing:0.06em;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;color:var(--_muted);transition:color 160ms ease-out,transform 200ms ${SOFT}}
.idx .lb{font-size:17px;letter-spacing:-0.01em;line-height:1.2}
.idx .bd{position:absolute;top:0;right:-9px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;font-size:10px;line-height:16px;text-align:center;font-variant-numeric:tabular-nums;color:var(--_bg);background:var(--_accent);transform-origin:0 100%;transition:transform 200ms ${SPRING},opacity 160ms ease-out}
.idx .bd[hidden]{display:none}
.idx a::after{content:"";position:absolute;left:2px;right:2px;bottom:0;height:1.5px;border-radius:1px;background:var(--_accent);transform:scaleX(0);transform-origin:0 50%;transition:transform 300ms ${SOFT},opacity 160ms ease-out}
.idx a[aria-current="page"]{color:var(--_ink)}
.idx a[aria-current="page"] .no{color:var(--_accent)}
.idx a[aria-current="page"]::after{transform:scaleX(1)}

@container (max-width: 520px){
  .mag a{padding:0 9px;font-size:13px}
  .bench{padding-left:8px;padding-right:8px}
  .case{padding:12px}
}

@media (hover: hover) and (pointer: fine){
  .picker button:hover{color:var(--_ink)}
  .fold a:hover{color:var(--_ink)}
  .fold a:hover .fd{transform:scale(1.3)}
  .isl a:hover{background:color-mix(in srgb,var(--_bg) 12%,transparent);color:var(--_bg)}
  .acts button:hover{border-color:var(--_accent)}
  .idx a:hover{color:var(--_ink)}
  .idx a:hover::after{transform:scaleX(1);opacity:0.45}
  .idx a[aria-current="page"]:hover::after{opacity:1}
  .idx a:hover .no{transform:translateY(-1px)}
}

@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{transition-duration:0.01ms!important;transition-delay:0s!important;animation-duration:0.01ms!important;animation-delay:0s!important}
}
:host([reduced-motion]) *,:host([reduced-motion]) *::before,:host([reduced-motion]) *::after{transition-duration:0.01ms!important;transition-delay:0s!important;animation-duration:0.01ms!important;animation-delay:0s!important}
`;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function el(tag, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

class DpFiveNavPatterns extends HTMLElement {
  static get observedAttributes() {
    return ["pattern", "value", "items", "badges", "lang", "manual"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._value = 1;
    this._rove = 1;
    this._pattern = "all";
    this._labels = [];
    this._badges = [];
    this._lang = "zh";
    this._trayOpen = true;
    this._trayFor = -1;
    this._hover = null;
    this._raf = 0;
    this._flashT = 0;
    this._ro = null;
    this._gen = 0;
    this._liveFlip = false;
    this._n = {};
  }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    this._gen += 1;
    const gen = this._gen;
    if (!this._initialized) {
      this._build();
      this._initialized = true;
      this._readAttrs();
      this._rebuildItems();
      this._applyPattern();
    }
    this._sync();
    if (this._ro) this._ro.disconnect();
    this._ro = new ResizeObserver(() => this._schedule());
    for (const id of PATTERN_IDS) this._ro.observe(this._n[id].nav);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (gen === this._gen) this._schedule();
      });
    }
    this._schedule();
  }

  disconnectedCallback() {
    this._gen += 1;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._flashT) clearTimeout(this._flashT);
    this._flashT = 0;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    this._hover = null;
    for (const id of PATTERN_IDS) {
      const n = this._n[id];
      if (!n) continue;
      n.nav.removeAttribute("data-press");
      n.nav.removeAttribute("data-hot");
      n.nav.removeAttribute("data-ready");
      n.last = -1;
      for (const a of n.items) a.removeAttribute("data-hot");
    }
    for (const b of this._tray.acts.querySelectorAll("button")) b.removeAttribute("data-done");
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._initialized || oldV === newV) return;
    if (name === "pattern") {
      this._pattern = MODES.includes(newV) ? newV : "all";
      this._applyPattern();
    } else if (name === "value") {
      this._setValue((parseInt(newV, 10) || 1) - 1, { silent: true });
    } else if (name === "items" || name === "badges" || name === "lang") {
      this._readAttrs(true);
      this._rebuildItems();
      this._sync();
    }
    this._schedule();
  }

  /* ---------- 公开接口 ---------- */
  get value() {
    return this._value + 1;
  }
  set value(v) {
    this._setValue((parseInt(v, 10) || 1) - 1, { silent: true });
    this._schedule();
  }
  get pattern() {
    return this._pattern;
  }
  set pattern(p) {
    this.setPattern(p);
  }
  select(n) {
    this._setValue((parseInt(n, 10) || 1) - 1, {});
    this._schedule();
  }
  setPattern(p) {
    this._pattern = MODES.includes(p) ? p : "all";
    this._applyPattern();
    this.dispatchEvent(new CustomEvent("dp-pattern", { detail: { pattern: this._pattern }, bubbles: true, composed: true }));
    this._schedule();
  }
  toggleTray(open) {
    this._setTray(typeof open === "boolean" ? open : !this._trayOpen);
  }

  /* ---------- 构建 ---------- */
  _build() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = CSS;
    const box = el("div", "root");

    const picker = el("div", "picker");
    picker.setAttribute("role", "radiogroup");
    this._picker = picker;
    this._pickBtns = MODES.map((m) => {
      const b = el("button");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.dataset.m = m;
      picker.append(b);
      return b;
    });
    picker.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-m]");
      if (b) this.setPattern(b.dataset.m);
    });
    picker.addEventListener("keydown", (e) => this._onPickKey(e));

    const cases = el("div", "cases");
    this._cases = cases;
    for (const id of PATTERN_IDS) {
      const sec = el("section", "case");
      sec.dataset.p = id;
      const hd = el("div", "hd");
      const h3 = el("h3");
      const no = el("span", "no");
      no.textContent = String(PATTERN_IDS.indexOf(id) + 1).padStart(2, "0");
      const nm = el("span", "nm");
      h3.append(no, nm);
      const ds = el("p");
      hd.append(h3, ds);
      const bench = el("div", "bench");
      bench.dataset.k = id;
      sec.append(hd, bench);
      cases.append(sec);

      const n = { id, sec, nm, ds, items: [], last: -1 };
      if (id === "magnet") {
        n.nav = el("nav", "mag");
        n.cap = el("span", "cap");
        const inner = el("span", "cap-in");
        inner.setAttribute("aria-hidden", "true");
        n.cap.append(inner);
        n.list = el("ul");
        n.nav.append(n.cap, n.list);
        bench.append(n.nav);
      } else if (id === "spotlight") {
        n.nav = el("nav", "spot");
        const clip = el("div", "clip");
        clip.dataset.dpClipOk = "1";
        n.list = el("ul");
        const rail = el("span", "rail");
        n.glow = el("span", "glow");
        n.bar = el("span", "bar");
        for (const x of [rail, n.glow, n.bar]) x.setAttribute("aria-hidden", "true");
        clip.append(n.list, rail, n.glow, n.bar);
        n.nav.append(clip);
        bench.append(n.nav);
      } else if (id === "fold") {
        n.nav = el("nav", "fold");
        n.list = el("ul");
        n.nav.append(n.list);
        bench.append(n.nav);
      } else if (id === "island") {
        const wrap = el("div", "isl-wrap");
        n.nav = el("nav", "isl");
        n.list = el("ul");
        n.nav.append(n.list);
        const tray = el("div", "tray");
        tray.id = "tray";
        const tin = el("div", "tray-in");
        tin.dataset.dpClipOk = "1";
        const acts = el("div", "acts");
        acts.setAttribute("role", "group");
        tin.append(acts);
        tray.append(tin);
        wrap.append(n.nav, tray);
        bench.append(wrap);
        this._tray = { box: tray, acts };
        tray.addEventListener("click", (e) => this._onActClick(e));
        tray.addEventListener("keydown", (e) => this._onTrayKey(e));
      } else {
        n.nav = el("nav", "idx");
        n.list = el("ol");
        n.nav.append(n.list);
        bench.append(n.nav);
      }
      this._n[id] = n;
      this._wireNav(n);
    }

    const live = el("div", "sr");
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    this._live = live;
    box.append(picker, cases, live);
    root.append(style, box);
  }

  _wireNav(n) {
    const id = n.id;
    n.nav.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-i]");
      if (!a) return;
      e.preventDefault();
      const i = +a.dataset.i;
      if (id === "island") {
        if (i === this._value) this._setTray(!this._trayOpen);
        else {
          this._setValue(i, { focusId: id });
          this._setTray(true);
        }
      } else {
        this._setValue(i, { focusId: id });
      }
      this._schedule();
    });
    n.nav.addEventListener("keydown", (e) => this._onNavKey(id, e));
    n.nav.addEventListener("pointermove", (e) => {
      if (id !== "magnet" && id !== "spotlight") return;
      if (e.pointerType === "touch") return;
      const r = n.nav.getBoundingClientRect();
      const x = e.clientX - r.left;
      this._hover = { id, x, idx: this._nearest(n, x) };
      this._schedule();
    });
    n.nav.addEventListener("pointerleave", () => {
      if (id !== "magnet" && id !== "spotlight") return;
      n.nav.removeAttribute("data-press");
      this._restHover(id);
    });
    n.nav.addEventListener("pointerdown", () => {
      if (id === "magnet") n.nav.setAttribute("data-press", "");
    });
    for (const t of ["pointerup", "pointercancel"]) n.nav.addEventListener(t, () => n.nav.removeAttribute("data-press"));
    n.nav.addEventListener("focusin", (e) => {
      if (id !== "magnet" && id !== "spotlight") return;
      const a = e.target.closest("a[data-i]");
      if (!a) return;
      if (this._hover && this._hover.id === id && this._hover.x != null) return;
      if (!a.matches(":focus-visible")) return;
      this._hover = { id, x: null, idx: +a.dataset.i };
      this._schedule();
    });
    n.nav.addEventListener("focusout", (e) => {
      if (id !== "magnet" && id !== "spotlight") return;
      if (e.relatedTarget && n.nav.contains(e.relatedTarget)) return;
      if (this._hover && this._hover.id === id && this._hover.x == null) {
        this._hover = null;
        this._schedule();
      }
    });
  }

  _restHover(id) {
    const n = this._n[id];
    const act = this.shadowRoot.activeElement;
    if (act && n.nav.contains(act) && act.matches(":focus-visible")) {
      this._hover = { id, x: null, idx: +act.dataset.i };
    } else if (this._hover && this._hover.id === id) {
      this._hover = null;
    }
    this._schedule();
  }

  _nearest(n, x) {
    let best = 0;
    let bd = Infinity;
    n.items.forEach((a, k) => {
      const d = Math.abs(a.offsetLeft + a.offsetWidth / 2 - x);
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    return best;
  }

  /* ---------- 数据 ---------- */
  _readAttrs(keepValue) {
    this._lang = this.getAttribute("lang") === "en" ? "en" : "zh";
    const raw = (this.getAttribute("items") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 6);
    const custom = raw.length >= 2;
    this._labels = custom ? raw : DEFAULT_ITEMS[this._lang].slice();
    const rawB = this.getAttribute("badges");
    const base = rawB != null ? rawB.split(",").map((s) => clamp(parseInt(s, 10) || 0, 0, 99)) : custom ? [] : DEFAULT_BADGES.slice();
    this._badges = this._labels.map((_, i) => base[i] || 0);
    if (!keepValue) {
      const p = this.getAttribute("pattern");
      this._pattern = MODES.includes(p) ? p : "all";
      this._value = (parseInt(this.getAttribute("value"), 10) || 2) - 1;
    }
    this._value = clamp(this._value, 0, this._labels.length - 1);
    this._rove = this._value;
    this._trayFor = -1;
  }

  _rebuildItems() {
    const T = TEXT[this._lang];
    this._picker.setAttribute("aria-label", T.group);
    this._pickBtns.forEach((b) => (b.textContent = T.picker[b.dataset.m]));
    this._tray.acts.setAttribute("aria-label", T.tray);
    for (const id of PATTERN_IDS) {
      const n = this._n[id];
      n.nm.textContent = T.name[id];
      n.ds.textContent = T.desc[id];
      n.nav.setAttribute("aria-label", T.nav[id]);
      n.list.replaceChildren();
      n.items = this._labels.map((label, k) => {
        const li = el("li");
        const a = el("a");
        a.href = "#";
        a.dataset.i = String(k);
        if (id === "fold") {
          const lb = el("span", "lb");
          lb.textContent = label;
          const fd = el("span", "fd");
          fd.setAttribute("aria-hidden", "true");
          a.append(lb, fd);
        } else if (id === "island") {
          const ic = el("span", "ic");
          ic.setAttribute("aria-hidden", "true");
          const key = ICON_KEYS[k % ICON_KEYS.length];
          if (Object.hasOwn(ICONS, key)) ic.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + ICONS[key] + "</svg>";
          const lb = el("span", "lb");
          lb.dataset.dpClipOk = "1";
          lb.textContent = label;
          a.append(ic, lb);
        } else if (id === "index") {
          const no = el("span", "no");
          no.setAttribute("aria-hidden", "true");
          no.textContent = String(k + 1).padStart(2, "0");
          const lb = el("span", "lb");
          lb.textContent = label;
          const bd = el("span", "bd");
          a.append(no, lb, bd);
        } else {
          a.textContent = label;
        }
        li.append(a);
        n.list.append(li);
        return a;
      });
      n.last = -1;
      n.nav.removeAttribute("data-ready");
    }
  }

  /* ---------- 状态同步 ---------- */
  _sync() {
    for (const id of PATTERN_IDS) {
      const n = this._n[id];
      n.items.forEach((a, k) => {
        if (k === this._value) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
        a.tabIndex = k === this._rove ? 0 : -1;
        if (id === "fold") a.parentElement.style.setProperty("--d", String(Math.min(3, Math.abs(k - this._value))));
        if (id === "index") {
          const bd = a.querySelector(".bd");
          const c = this._badges[k] || 0;
          bd.hidden = c <= 0;
          bd.textContent = c > 99 ? "99+" : String(c);
        }
        if (id === "island") {
          if (k === this._value) {
            a.setAttribute("aria-expanded", this._trayOpen ? "true" : "false");
            a.setAttribute("aria-controls", "tray");
          } else {
            a.removeAttribute("aria-expanded");
            a.removeAttribute("aria-controls");
          }
        }
      });
    }
    this._fillTray();
    this._tray.box.toggleAttribute("data-open", this._trayOpen);
    this._tray.box.inert = !this._trayOpen;
  }

  _fillTray() {
    if (this._trayFor === this._value) return;
    this._trayFor = this._value;
    const list = ACTIONS[this._lang][this._value % ACTIONS[this._lang].length];
    this._tray.acts.replaceChildren(
      ...list.map((t, i) => {
        const b = el("button");
        b.type = "button";
        b.textContent = t;
        b.dataset.a = String(i);
        b.style.setProperty("--i", String(i));
        return b;
      })
    );
  }

  _setTray(open) {
    this._trayOpen = !!open;
    this._tray.box.toggleAttribute("data-open", this._trayOpen);
    this._tray.box.inert = !this._trayOpen;
    const cur = this._n.island.items[this._value];
    if (cur) cur.setAttribute("aria-expanded", this._trayOpen ? "true" : "false");
  }

  _setValue(i, { silent = false, focusId = "" } = {}) {
    const next = clamp(i, 0, this._labels.length - 1);
    const changed = next !== this._value;
    this._value = next;
    this._rove = next;
    if (this._badges[next]) this._badges[next] = 0;
    this._sync();
    if (focusId) {
      const a = this._n[focusId].items[next];
      if (a) a.focus();
    }
    if (changed && !silent) {
      const label = this._labels[next];
      this._announce(TEXT[this._lang].now(label));
      this.dispatchEvent(new CustomEvent("dp-change", { detail: { value: next + 1, label }, bubbles: true, composed: true }));
    }
  }

  _applyPattern() {
    const one = this._pattern !== "all";
    this._cases.dataset.mode = one ? "one" : "all";
    for (const id of PATTERN_IDS) this._n[id].sec.hidden = one && id !== this._pattern;
    for (const b of this._pickBtns) {
      const on = b.dataset.m === this._pattern;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    }
  }

  _announce(msg) {
    this._liveFlip = !this._liveFlip;
    this._live.textContent = msg + (this._liveFlip ? "\u200b" : "");
  }

  /* ---------- 键盘 ---------- */
  _onNavKey(id, e) {
    const a = e.target.closest("a[data-i]");
    if (!a) return;
    const i = +a.dataset.i;
    const n = this._labels.length;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % n;
    else if (e.key === "ArrowLeft") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === " ") {
      e.preventDefault();
      a.click();
      return;
    } else if (id === "island") {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (i !== this._value) return;
        this._setTray(true);
        const b = this._tray.acts.querySelector("button");
        if (b) b.focus();
        return;
      }
      if (e.key === "ArrowUp" || e.key === "Escape") {
        e.preventDefault();
        this._setTray(false);
        return;
      }
    }
    if (next < 0) return;
    e.preventDefault();
    if (this.hasAttribute("manual")) {
      this._rove = next;
      this._sync();
      this._n[id].items[next].focus();
      if (this._hover && this._hover.id === id) this._hover = { id, x: null, idx: next };
    } else {
      this._setValue(next, { focusId: id });
    }
    this._schedule();
  }

  _onPickKey(e) {
    const i = MODES.indexOf(this._pattern);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % MODES.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + MODES.length) % MODES.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = MODES.length - 1;
    if (next < 0) return;
    e.preventDefault();
    this.setPattern(MODES[next]);
    this._pickBtns[next].focus();
  }

  _onTrayKey(e) {
    const btns = [...this._tray.acts.querySelectorAll("button")];
    const i = btns.indexOf(e.target.closest("button"));
    if (i < 0) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % btns.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + btns.length) % btns.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = btns.length - 1;
    if (next >= 0) {
      e.preventDefault();
      btns[next].focus();
    } else if (e.key === "ArrowUp" || e.key === "Escape") {
      e.preventDefault();
      if (e.key === "Escape") this._setTray(false);
      const cur = this._n.island.items[this._value];
      if (cur) cur.focus();
    }
  }

  _onActClick(e) {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    for (const x of this._tray.acts.querySelectorAll("button")) x.removeAttribute("data-done");
    b.setAttribute("data-done", "");
    if (this._flashT) clearTimeout(this._flashT);
    this._flashT = setTimeout(() => {
      this._flashT = 0;
      b.removeAttribute("data-done");
    }, 1100);
    const text = b.textContent;
    this._announce(TEXT[this._lang].did(text));
    this.dispatchEvent(new CustomEvent("dp-action", { detail: { action: text, value: this._value + 1 }, bubbles: true, composed: true }));
  }

  /* ---------- 布局 ---------- */
  _reduced() {
    return this.hasAttribute("reduced-motion") || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  _schedule() {
    if (this._raf || !this.isConnected) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this._layout();
    });
  }

  _layout() {
    const mag = this._n.magnet;
    const spot = this._n.spotlight;
    if (!mag.sec.hidden) this._placeMagnet(mag, this._hover && this._hover.id === "magnet" ? this._hover : null);
    if (!spot.sec.hidden) this._placeSpot(spot, this._hover && this._hover.id === "spotlight" ? this._hover : null);
  }

  _placeMagnet(n, h) {
    if (!n.nav.offsetWidth || !n.items.length) return;
    const idx = h ? h.idx : this._value;
    const a = n.items[idx];
    if (!a) return;
    let l = a.offsetLeft;
    let r = l + a.offsetWidth;
    if (h && h.x != null && !this._reduced()) {
      const pull = clamp((h.x - (l + r) / 2) * 0.38, -16, 16);
      if (pull > 0) r += pull;
      else l += pull;
    }
    l = Math.max(2, l);
    r = Math.min(n.nav.clientWidth - 2, r);
    const changed = n.last !== idx;
    n.last = idx;
    n.nav.style.setProperty("--_t", changed ? "360ms" : "140ms");
    n.nav.style.setProperty("--_e", changed ? SPRING : SOFT);
    n.cap.style.setProperty("--x", l + "px");
    n.cap.style.setProperty("--w", r - l + "px");
    n.items.forEach((el2, k) => el2.toggleAttribute("data-hot", !!h && k === idx));
    if (!n.nav.hasAttribute("data-ready")) {
      void n.cap.offsetWidth;
      n.nav.setAttribute("data-ready", "");
    }
  }

  _placeSpot(n, h) {
    const W = n.nav.clientWidth;
    if (!W || !n.items.length) return;
    const cur = n.items[this._value];
    const idx = h ? h.idx : this._value;
    const a = n.items[idx];
    if (!a || !cur) return;
    const gx = h && h.x != null ? clamp(h.x, 0, W) : a.offsetLeft + a.offsetWidth / 2;
    n.nav.style.setProperty("--gx", gx + "px");
    n.nav.style.setProperty("--bx", cur.offsetLeft + cur.offsetWidth * 0.2 + "px");
    n.nav.style.setProperty("--bw", cur.offsetWidth * 0.6 + "px");
    n.nav.toggleAttribute("data-hot", !!h);
    n.items.forEach((it) => {
      const c = it.offsetLeft + it.offsetWidth / 2;
      const kk = h ? clamp(1 - Math.abs(gx - c) / (it.offsetWidth * 1.4), 0, 1) : 0;
      it.style.setProperty("--k", kk.toFixed(3));
    });
    if (!n.nav.hasAttribute("data-ready")) {
      void n.glow.offsetWidth;
      n.nav.setAttribute("data-ready", "");
    }
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, DpFiveNavPatterns);
