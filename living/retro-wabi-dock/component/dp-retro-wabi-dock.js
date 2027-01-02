/**
 * <dp-retro-wabi-dock> — 复古手作工具托盘
 *
 * 灵感：X 收藏里 @joonasvirtanen 的 Wabi 悬停效果与复古图标小工具栏（只取“指针掠过，当前图标微倾上浮、
 * 相邻图标让位、顶部浮出铭牌”的体验思路）。本组件的代码、七枚矢量图标与文案全部原创自写，未复制任何源码或素材。
 *
 * 属性：tools（逗号分隔，默认 brush,stamp,tape,scissors,lens,palette,archive）
 *       active（当前落锁的工具 id）/ lang（zh|en）/ spread（让位半径，px，默认 92）/ label（工具栏读屏名称）
 *       theme="dark" / reduced-motion
 * 属性对象：labels（覆写工具名，如 { brush: "Pen" }）
 * 方法：select(id) / release() / peek(id|null)（模拟悬停，用于演示与重播）
 * 事件：dp-hover {id}、dp-select {id, label, locked}
 */

const ORDER = ["brush", "stamp", "tape", "scissors", "lens", "palette", "archive"];

const TEXT = {
  zh: {
    bar: "工具托盘",
    names: { brush: "画笔", stamp: "印章", tape: "磁带", scissors: "剪刀", lens: "放大镜", palette: "调色盘", archive: "归档盒" },
    locked: "已落锁",
    freed: "已松开",
    no: (n) => "第 " + n + " 号",
  },
  en: {
    bar: "Tool tray",
    names: { brush: "Brush", stamp: "Stamp", tape: "Tape", scissors: "Scissors", lens: "Magnifier", palette: "Palette", archive: "Archive" },
    locked: "locked in",
    freed: "released",
    no: (n) => "No. " + n,
  },
};

/* 七枚原创图标：32 网格，墨色描边 + 暖色强调；带 data 类的是悬停时做一帧微动作的活动零件。
   ".pf" 纸色填充，".af" 强调色填充，".px" 像素方块（边缘不做抗锯齿，呼应复古点阵）。 */
const ICONS = {
  brush:
    '<g transform="rotate(34 16 16)"><g class="m-dab">' +
    '<rect class="pf" x="13.6" y="2.6" width="4.8" height="13" rx="2.4"/>' +
    '<rect class="pf" x="12.8" y="15.2" width="6.4" height="4.4" rx="1.2"/>' +
    '<path class="af" d="M12.9 19.8h6.2c.1 3.6-.9 6.3-3.1 8.6-2.2-2.3-3.2-5-3.1-8.6z"/>' +
    '<path class="ln" d="M14.6 6.4v5.6"/></g></g>' +
    '<rect class="px af-s m-drop" x="4" y="27" width="2.4" height="2.4" shape-rendering="crispEdges"/>' +
    '<rect class="px af-s m-drop d2" x="7.6" y="29" width="1.6" height="1.6" shape-rendering="crispEdges"/>',
  stamp:
    '<g class="m-press"><circle class="pf" cx="16" cy="7.4" r="4.2"/>' +
    '<rect class="pf" x="14.2" y="11" width="3.6" height="5" rx="1"/>' +
    '<rect class="pf" x="8" y="15.6" width="16" height="5.2" rx="1.8"/>' +
    '<path class="ln" d="M11 18.2h10"/></g>' +
    '<rect class="af" x="5.6" y="24.2" width="20.8" height="4.4" rx="1.6"/>' +
    '<rect class="px pf-s" x="9" y="25.6" width="2" height="1.6" shape-rendering="crispEdges"/>' +
    '<rect class="px pf-s" x="13" y="25.6" width="2" height="1.6" shape-rendering="crispEdges"/>' +
    '<rect class="px pf-s" x="17" y="25.6" width="2" height="1.6" shape-rendering="crispEdges"/>',
  tape:
    '<rect class="pf" x="3" y="6.4" width="26" height="19.2" rx="3.2"/>' +
    '<rect class="pf" x="6.2" y="9" width="19.6" height="7.2" rx="1.4"/>' +
    '<rect class="px af-s" x="8.4" y="11" width="6" height="1.6" shape-rendering="crispEdges"/>' +
    '<rect class="px af-s" x="8.4" y="13.4" width="3.6" height="1.6" shape-rendering="crispEdges"/>' +
    '<rect class="pf" x="8.6" y="18.2" width="14.8" height="5.2" rx="2.6"/>' +
    '<g class="m-reel" style="transform-origin:12.4px 20.8px"><circle class="ln" cx="12.4" cy="20.8" r="1.7"/><path class="ln" d="M12.4 19.1v1.7M13.9 21.6l-1.5-.8"/></g>' +
    '<g class="m-reel" style="transform-origin:19.6px 20.8px"><circle class="ln" cx="19.6" cy="20.8" r="1.7"/><path class="ln" d="M19.6 19.1v1.7M21.1 21.6l-1.5-.8"/></g>',
  scissors:
    '<g class="m-blade a"><path class="pf" d="M21.2 2.8 18.2 17.6 13.8 16.2Z"/><path class="ln" d="M16 17 12 24"/><circle class="pf" cx="10.4" cy="26.4" r="3.2"/></g>' +
    '<g transform="matrix(-1 0 0 1 32 0)"><g class="m-blade b"><path class="pf" d="M21.2 2.8 18.2 17.6 13.8 16.2Z"/><path class="ln" d="M16 17 12 24"/><circle class="pf" cx="10.4" cy="26.4" r="3.2"/></g></g>' +
    '<circle class="af" cx="16" cy="17" r="1.5"/>',
  lens:
    '<g class="m-sweep"><circle class="pf" cx="13" cy="13" r="8"/>' +
    '<path class="ln" d="M18.7 18.7 25.6 25.6" style="stroke-width:4.2"/>' +
    '<path class="af-l" d="M19.6 19.6 25 25" style="stroke-width:2.2"/>' +
    '<rect class="px af-s m-glint" x="8.6" y="8.2" width="2.6" height="2.6" shape-rendering="crispEdges"/>' +
    '<rect class="px af-s m-glint" x="12" y="7.4" width="1.6" height="1.6" shape-rendering="crispEdges"/></g>',
  palette:
    '<path class="pf" d="M16 4.4C8.6 4.4 3.4 9.4 3.4 15.6c0 6.2 5 11 11.6 11 2.2 0 2.8-1.3 2.1-2.6-.8-1.7.5-3.3 2.5-3.3H23c3.1 0 5.6-2.4 5.6-5.5C28.6 8.7 23 4.4 16 4.4z"/>' +
    '<circle class="ln" cx="10.6" cy="21.2" r="1.9"/>' +
    '<circle class="af m-dot" cx="9.6" cy="12.2" r="2"/>' +
    '<circle class="ink-f m-dot d2" cx="15.6" cy="9" r="2"/>' +
    '<circle class="mu-f m-dot d3" cx="21.8" cy="11.4" r="2"/>' +
    '<rect class="px af-s m-dot d4" x="7" y="16.6" width="3" height="3" shape-rendering="crispEdges"/>',
  archive:
    '<rect class="pf m-sheet" x="8.6" y="8.6" width="14.8" height="6" rx="1"/>' +
    '<path class="ln m-sheet" d="M11 11.4h10"/>' +
    '<path class="pf" d="M5.6 12.4h20.8v12.2a2.4 2.4 0 0 1-2.4 2.4H8a2.4 2.4 0 0 1-2.4-2.4z"/>' +
    '<g class="m-lid"><rect class="pf" x="3" y="6.2" width="26" height="6.6" rx="2"/></g>' +
    '<rect class="af" x="12" y="17.2" width="8" height="3.2" rx="1.6"/>' +
    '<rect class="px pf-s" x="8.2" y="22.2" width="2" height="2" shape-rendering="crispEdges"/>',
};

const STYLES = `
:host {
  display: block; width: 100%; max-width: 460px; min-width: 0;
  --_bg: var(--dp-surface, #fbf6ec);
  --_sub: var(--dp-surface-subtle, #f0e6d4);
  --_ink: var(--dp-ink, #2c2319);
  --_muted: var(--dp-muted, #86765f);
  --_accent: var(--dp-accent, #c4581f);
  --_line: var(--dp-line, rgba(44, 35, 25, 0.16));
  --_r: var(--dp-radius, 12px);
  --_font: var(--dp-font, ui-serif, Georgia, "Songti SC", "Noto Serif SC", serif);
  --_grain: 0.5;
  --_hi: rgba(255, 255, 255, 0.6);
  --_spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --_out: cubic-bezier(0.23, 1, 0.32, 1);
  font-family: var(--_font);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #2a241c);
  --_sub: var(--dp-surface-subtle, #372f25);
  --_ink: var(--dp-ink, #f1e7d6);
  --_muted: var(--dp-muted, #ad9d85);
  --_accent: var(--dp-accent, #e98a4b);
  --_line: var(--dp-line, rgba(241, 231, 214, 0.18));
  --_grain: 0.28;
  --_hi: rgba(255, 244, 224, 0.07);
}
* { box-sizing: border-box; }
.wrap { position: relative; padding-top: 50px; display: flex; justify-content: center; }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* 托盘：暖色纸底 + 微颗粒 + 一圈手缝虚线 */
.tray {
  position: relative; box-sizing: border-box; --_gap: 8px; --n: 7;
  width: min(100%, calc(var(--n) * 50px + (var(--n) - 1) * var(--_gap) + 34px));
  padding: 12px 16px 14px;
  background-color: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 1.75);
  box-shadow:
    inset 0 1px 0 var(--_hi),
    inset 0 -3px 0 var(--_line),
    0 14px 22px -16px color-mix(in srgb, var(--_ink) 55%, transparent),
    0 2px 0 var(--_line);
  color: var(--_ink);
}
.tray::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  opacity: var(--_grain); mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .34  0 0 0 0 .22  0 0 0 .55 0'/></filter><rect width='120' height='120' filter='url(%23n)'/></svg>");
}
:host([theme="dark"]) .tray::before { mix-blend-mode: screen; }
.tray::after {
  content: ""; position: absolute; inset: 5px; border-radius: calc(var(--_r) * 1.45); pointer-events: none;
  border: 1.5px dashed var(--_line);
}
.row { position: relative; display: flex; align-items: center; justify-content: center; gap: var(--_gap); z-index: 1; }

.item {
  position: relative; flex: 1 1 0; min-width: 0; max-width: 50px; aspect-ratio: 1; padding: 0; margin: 0;
  border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  transform: translate(var(--dx, 0px), var(--ty, 0px)) rotate(var(--rot, 0deg)) scale(var(--sc, 1));
  transition: transform 190ms var(--_spring);
  will-change: transform;
}
.item:focus-visible { outline: none; }
.item:focus-visible .tile { outline: 2px solid var(--_accent); outline-offset: 3px; }
.tile {
  position: absolute; inset: 0; display: grid; place-items: center;
  background-color: var(--_sub);
  border-radius: var(--_r);
  box-shadow: inset 0 1px 0 var(--_hi), inset 0 -2px 0 var(--_line), 0 0 0 1px var(--_line);
  transition: background-color 140ms ease-out, box-shadow 140ms ease-out;
}
.tile::before {
  content: ""; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; opacity: 0;
  border: 2px solid var(--_accent);
}
.tile::after {
  content: ""; position: absolute; left: 50%; bottom: 3px; width: 10px; height: 3px; margin-left: -5px; border-radius: 1px;
  background: var(--_accent); opacity: 0; transform: scaleX(0.6);
  transition: opacity 140ms ease-out, transform 220ms var(--_spring);
}
.item:active .tile { transform: scale(0.92); transition: transform 90ms ease-out; }
svg { width: 72%; height: 72%; display: block; overflow: visible; color: var(--_ink); fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; transition: filter 160ms ease-out; }
svg .pf { fill: var(--_bg); }
svg .af { fill: var(--_accent); }
svg .af-s { fill: var(--_accent); stroke: none; }
svg .pf-s { fill: var(--_bg); stroke: none; }
svg .ink-f { fill: var(--_ink); }
svg .mu-f { fill: var(--_muted); stroke: none; }
svg .af-l { stroke: var(--_accent); fill: none; }
svg .px { stroke: none; }
svg .ln { fill: none; }

/* 悬停中：抬高层级并给图标落下一层柔影 */
.item.hot { z-index: 2; }
.item.hot .tile { background-color: color-mix(in srgb, var(--_sub) 62%, var(--_bg)); }
.item.hot svg { filter: drop-shadow(0 3px 1.5px color-mix(in srgb, var(--_ink) 26%, transparent)); }

/* 落锁：凹下去的底座 + 强调色锁扣 */
.item[aria-pressed="true"] .tile {
  background-color: color-mix(in srgb, var(--_accent) 13%, var(--_sub));
  box-shadow: inset 0 3px 5px color-mix(in srgb, var(--_ink) 24%, transparent), inset 0 -1px 0 var(--_hi), 0 0 0 1px var(--_accent);
}
.item[aria-pressed="true"] .tile::after { opacity: 1; transform: scaleX(1); }
.item[aria-pressed="true"] svg { transform: translateY(1px); }
.item.lock .tile { animation: wb-lock 560ms var(--_out); }
.item.lock .tile::before { animation: wb-ring 520ms ease-out; }
@keyframes wb-lock {
  0% { transform: scale(1); }
  22% { transform: scale(0.86) translateY(2px); }
  52% { transform: scale(1.07) translateY(-1px); }
  76% { transform: scale(0.98); }
  100% { transform: scale(1); }
}
@keyframes wb-ring {
  0% { opacity: 0.7; transform: scale(0.94); }
  100% { opacity: 0; transform: scale(1.38); }
}

/* 内部零件的一帧微动作（悬停掠过时触发一次） */
svg g, svg path, svg rect, svg circle { transform-box: view-box; }
.m-blade { transform-origin: 16px 17px; transform: rotate(-4deg); }
.item.act .m-blade { animation: wb-snip 600ms var(--_out); }
@keyframes wb-snip {
  0% { transform: rotate(-4deg); }
  30% { transform: rotate(5deg); }
  62% { transform: rotate(-15deg); }
  100% { transform: rotate(-4deg); }
}
.item.act .m-reel { animation: wb-reel 640ms var(--_out); }
@keyframes wb-reel { from { transform: rotate(0deg); } to { transform: rotate(300deg); } }
.item.act .m-dab { animation: wb-dab 520ms var(--_out); }
@keyframes wb-dab {
  0% { transform: translateY(0); }
  38% { transform: translateY(3.2px); }
  62% { transform: translateY(0.4px); }
  100% { transform: translateY(0); }
}
.m-drop { opacity: 0.2; }
.item.act .m-drop { animation: wb-drop 620ms ease-out; }
@keyframes wb-drop { 0%, 30% { opacity: 0.2; } 50% { opacity: 1; } 100% { opacity: 0.2; } }
.item.act .m-press { animation: wb-press 520ms var(--_out); }
@keyframes wb-press {
  0% { transform: translateY(0); }
  40% { transform: translateY(4px); }
  100% { transform: translateY(0); }
}
.m-sweep { transform-origin: 25px 25px; }
.item.act .m-sweep { animation: wb-sweep 640ms var(--_out); }
@keyframes wb-sweep {
  0% { transform: rotate(0deg); }
  35% { transform: rotate(-13deg); }
  70% { transform: rotate(5deg); }
  100% { transform: rotate(0deg); }
}
.item.act .m-glint { animation: wb-glint 640ms ease-out; }
@keyframes wb-glint { 0% { opacity: 0.4; transform: translate(0, 0); } 45% { opacity: 1; transform: translate(3px, 3px); } 100% { opacity: 1; transform: translate(0, 0); } }
.m-dot { transform-box: fill-box; transform-origin: center; }
.item.act .m-dot { animation: wb-dot 460ms var(--_spring); }
.item.act .m-dot.d2 { animation-delay: 60ms; }
.item.act .m-dot.d3 { animation-delay: 120ms; }
.item.act .m-dot.d4 { animation-delay: 180ms; }
@keyframes wb-dot { 0% { transform: scale(1); } 45% { transform: scale(1.5); } 100% { transform: scale(1); } }
.m-lid { transform-origin: 4px 12.8px; }
.item.act .m-lid { animation: wb-lid 620ms var(--_out); }
@keyframes wb-lid {
  0% { transform: translateY(0) rotate(0deg); }
  38% { transform: translateY(-2px) rotate(-8deg); }
  100% { transform: translateY(0) rotate(0deg); }
}
.item.act .m-sheet { animation: wb-sheet 620ms var(--_out); }
@keyframes wb-sheet { 0% { transform: translateY(0); } 42% { transform: translateY(-3.2px); } 100% { transform: translateY(0); } }

/* 铭牌：手刻纸标 + 向下的指向小嘴 */
.plate {
  position: absolute; left: 0; top: 2px; z-index: 3; pointer-events: none;
  display: flex; align-items: baseline; gap: 7px; white-space: nowrap;
  padding: 6px 12px 7px;
  background: var(--_bg); color: var(--_ink);
  border: 1.5px solid var(--_ink); border-radius: calc(var(--_r) * 0.6);
  box-shadow: 2px 2px 0 var(--_accent);
  font-family: var(--_font);
  opacity: 0;
  transform: translate(var(--px, 0px), var(--py, 7px)) scale(var(--ps, 0.94));
  transition: transform 200ms var(--_out), opacity 130ms ease-out;
}
.plate.show { opacity: 1; --py: 0px; --ps: 1; }
.plate.snap { transition: opacity 130ms ease-out; }
.plate-no { font-size: 10.5px; letter-spacing: 0.08em; color: var(--_muted); text-transform: uppercase; }
.plate-name { font-size: 14px; font-weight: 650; letter-spacing: 0.02em; }
.beak {
  position: absolute; bottom: -6.5px; left: var(--bx, 50%); width: 10px; height: 10px; margin-left: -5px;
  background: var(--_bg); border-right: 1.5px solid var(--_ink); border-bottom: 1.5px solid var(--_ink);
  transform: rotate(45deg); border-bottom-right-radius: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .item:hover .tile { background-color: color-mix(in srgb, var(--_sub) 62%, var(--_bg)); }
}

/* 减弱动效：不位移、不缩放、不做零件动作，只留颜色与透明度变化 */
@media (prefers-reduced-motion: reduce) {
  .item, .plate, .tile, .tile::after, svg { transition-property: opacity, background-color, box-shadow; transition-duration: 120ms; }
  .item { transform: none !important; }
  .item .tile, .item .tile::before, .item svg *, .item.lock .tile { animation: none !important; }
  .plate { transform: translate(var(--px, 0px), 0) !important; }
}
:host([reduced-motion]) .item, :host([reduced-motion]) .plate, :host([reduced-motion]) .tile, :host([reduced-motion]) .tile::after, :host([reduced-motion]) svg {
  transition-property: opacity, background-color, box-shadow; transition-duration: 120ms;
}
:host([reduced-motion]) .item { transform: none !important; }
:host([reduced-motion]) .item .tile, :host([reduced-motion]) .item .tile::before, :host([reduced-motion]) .item svg *, :host([reduced-motion]) .item.lock .tile { animation: none !important; }
:host([reduced-motion]) .plate { transform: translate(var(--px, 0px), 0) !important; }
`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

class DpRetroWabiDock extends HTMLElement {
  static get observedAttributes() {
    return ["tools", "active", "lang", "spread", "label"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._raf = 0;
    this._plateRaf = 0;
    this._tid = 0;
    this._px = null;
    this._hot = -1;
    this._items = [];
    this._labels = null;
    this._active = null;
    this._plateSeen = false;
  }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (this._ac) return;
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._ac = new AbortController();
    const { signal } = this._ac;
    const tray = this._tray;
    tray.addEventListener("pointermove", (e) => this._onMove(e), { signal });
    tray.addEventListener("pointerdown", (e) => this._onDown(e), { signal });
    tray.addEventListener("pointerleave", () => this._clearHot(), { signal });
    tray.addEventListener("pointercancel", () => this._clearHot(), { signal });
    tray.addEventListener("click", (e) => this._onClick(e), { signal });
    tray.addEventListener("keydown", (e) => this._onKey(e), { signal });
    tray.addEventListener("focusin", (e) => this._onFocusIn(e), { signal });
    tray.addEventListener("focusout", (e) => this._onFocusOut(e), { signal });
    tray.addEventListener("animationend", (e) => this._onAnimEnd(e), { signal });
    this._render();
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._plateRaf) cancelAnimationFrame(this._plateRaf);
    this._plateRaf = 0;
    if (this._tid) clearTimeout(this._tid);
    this._tid = 0;
    this._px = null;
    if (this._built) this._clearHot(true);
    for (const it of this._items) it.btn.classList.remove("act", "lock");
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._built || oldV === newV) return;
    if (name === "active") {
      const prev = this._active;
      this._syncActive(newV, prev !== null || newV !== null);
    } else if (name === "spread" || name === "label") {
      if (name === "label") this._tray.setAttribute("aria-label", this._barLabel());
    } else {
      this._render();
    }
  }

  /* ---------- 对外接口 ---------- */
  get value() { return this._active; }
  get labels() { return this._labels; }
  set labels(v) {
    this._labels = v && typeof v === "object" ? v : null;
    if (this._built) this._render();
  }

  select(id) {
    if (id === null || id === undefined) return this.release();
    if (!this._items.some((it) => it.id === id)) return;
    this.setAttribute("active", id);
    this._emitSelect();
  }
  release() {
    if (this._active === null) return;
    this.removeAttribute("active");
    this._emitSelect();
  }
  /** 模拟指针悬停在某个工具上（演示/重播用）；传 null 收回 */
  peek(id) {
    if (!this._built) return;
    const idx = this._items.findIndex((it) => it.id === id);
    if (idx < 0) { this._px = null; this._clearHot(); return; }
    const it = this._items[idx];
    this._px = it.btn.offsetLeft + it.btn.offsetWidth / 2;
    this._setHot(idx);
    this._applyMagnify();
  }

  /* ---------- 构建与渲染 ---------- */
  _build() {
    const root = this.shadowRoot;
    root.innerHTML = "";
    const style = document.createElement("style");
    style.textContent = STYLES;
    const wrap = document.createElement("div");
    wrap.className = "wrap";
    const plate = document.createElement("div");
    plate.className = "plate";
    plate.setAttribute("aria-hidden", "true");
    const no = document.createElement("span");
    no.className = "plate-no";
    const name = document.createElement("span");
    name.className = "plate-name";
    const beak = document.createElement("i");
    beak.className = "beak";
    plate.append(no, name, beak);
    const tray = document.createElement("div");
    tray.className = "tray";
    tray.setAttribute("role", "toolbar");
    const row = document.createElement("div");
    row.className = "row";
    tray.append(row);
    const live = document.createElement("p");
    live.className = "sr";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    wrap.append(plate, tray, live);
    root.append(style, wrap);
    this._wrap = wrap; this._plate = plate; this._plateNo = no; this._plateName = name; this._beak = beak;
    this._tray = tray; this._row = row; this._live = live;
  }

  _lang() { return this.getAttribute("lang") === "en" ? "en" : "zh"; }
  _barLabel() { return this.getAttribute("label") || TEXT[this._lang()].bar; }
  _nameOf(id) {
    const T = TEXT[this._lang()];
    if (this._labels && Object.hasOwn(this._labels, id) && typeof this._labels[id] === "string") return this._labels[id];
    return Object.hasOwn(T.names, id) ? T.names[id] : id;
  }
  _toolIds() {
    const raw = this.getAttribute("tools");
    const ids = raw ? raw.split(",").map((s) => s.trim()).filter((s, i, a) => Object.hasOwn(ICONS, s) && a.indexOf(s) === i) : [];
    return ids.length ? ids : ORDER.slice();
  }

  _render() {
    if (!this._built) return;
    this._clearHot(true);
    const ids = this._toolIds();
    this._tray.setAttribute("aria-label", this._barLabel());
    this._tray.style.setProperty("--n", String(ids.length));
    this._row.textContent = "";
    this._items = ids.map((id, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "item";
      btn.dataset.id = id;
      btn.setAttribute("aria-label", this._nameOf(id));
      btn.setAttribute("aria-pressed", "false");
      btn.tabIndex = i === 0 ? 0 : -1;
      const tile = document.createElement("span");
      tile.className = "tile";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 32 32");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      // ICONS 为内置常量，id 已经过 Object.hasOwn 白名单过滤
      svg.innerHTML = ICONS[id];
      tile.append(svg);
      btn.append(tile);
      this._row.append(btn);
      return { id, btn, tile };
    });
    const want = this.getAttribute("active");
    this._active = null;
    this._syncActive(want, false);
  }

  _syncActive(id, animate) {
    const hit = id && this._items.find((it) => it.id === id);
    const next = hit ? hit.id : null;
    const changed = next !== this._active;
    this._active = next;
    for (const it of this._items) {
      const on = it.id === next;
      it.btn.setAttribute("aria-pressed", on ? "true" : "false");
      it.btn.classList.remove("lock");
      if (on && changed && animate && !this._reduced()) {
        void it.btn.offsetWidth;
        it.btn.classList.add("lock");
      }
    }
    if (next && hit) this._live.textContent = this._nameOf(next) + " " + TEXT[this._lang()].locked;
    else if (changed && animate) this._live.textContent = TEXT[this._lang()].freed;
  }

  _emitSelect() {
    const id = this._active;
    this.dispatchEvent(new CustomEvent("dp-select", { bubbles: true, composed: true, detail: { id, label: id ? this._nameOf(id) : "", locked: id !== null } }));
  }

  _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ---------- 指针 ---------- */
  _pointerX(e) {
    return e.clientX - this._row.getBoundingClientRect().left;
  }
  _onMove(e) {
    if (e.pointerType === "touch") return;
    this._px = this._pointerX(e);
    this._schedule();
  }
  _onDown(e) {
    if (e.pointerType !== "touch") return;
    const btn = e.target.closest ? e.target.closest(".item") : null;
    const idx = this._items.findIndex((it) => it.btn === btn);
    if (idx < 0) return;
    this._px = this._pointerX(e);
    this._setHot(idx);
    this._applyMagnify();
    if (this._tid) clearTimeout(this._tid);
    this._tid = setTimeout(() => { this._tid = 0; this._px = null; this._clearHot(); }, 900);
  }
  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this._applyMagnify();
    });
  }

  _centers() {
    return this._items.map((it) => it.btn.offsetLeft + it.btn.offsetWidth / 2);
  }

  _applyMagnify() {
    if (!this._items.length || this._px === null) return;
    const px = this._px;
    const centers = this._centers();
    const size = this._items[0].btn.offsetWidth || 40;
    const reduced = this._reduced();
    const spread = Number(this.getAttribute("spread"));
    const R = Math.max(size * 1.2, Number.isFinite(spread) && spread > 0 ? spread : 92);
    let near = 0;
    let best = Infinity;
    centers.forEach((c, i) => {
      const d = Math.abs(c - px);
      if (d < best) { best = d; near = i; }
    });
    const inside = best <= size * 0.62 + 4;
    this._items.forEach((it, i) => {
      if (reduced) {
        it.btn.style.removeProperty("--dx");
        return;
      }
      const dx = centers[i] - px;
      const t = clamp(Math.abs(dx) / R, 0, 1);
      const w = (1 + Math.cos(Math.PI * t)) / 2; // 余弦衰减：指针正下方 1，半径外 0
      const push = Math.sin(Math.PI * t); // 0 → 峰值 → 0，温和拨开相邻图标而不撞进外侧邻居
      const dir = dx === 0 ? 0 : Math.sign(dx);
      const lift = i === near && inside ? 1 : w * 0.45;
      it.btn.style.setProperty("--dx", (dir * push * size * 0.14).toFixed(2) + "px");
      it.btn.style.setProperty("--ty", (-lift * size * 0.2).toFixed(2) + "px");
      it.btn.style.setProperty("--sc", (1 + w * 0.18).toFixed(3));
      it.btn.style.setProperty("--rot", (i === near && inside ? -6 : -6 * w * w * 0.45).toFixed(2) + "deg");
    });
    this._setHot(inside ? near : -1);
  }

  _setHot(idx) {
    if (idx === this._hot) return;
    const prev = this._items[this._hot];
    if (prev) prev.btn.classList.remove("hot", "act");
    this._hot = idx;
    const cur = this._items[idx];
    if (!cur) {
      this._hidePlate();
      return;
    }
    cur.btn.classList.add("hot");
    if (!this._reduced()) {
      cur.btn.classList.remove("act");
      void cur.btn.offsetWidth;
      cur.btn.classList.add("act");
    }
    this._showPlate(idx);
    this.dispatchEvent(new CustomEvent("dp-hover", { bubbles: true, composed: true, detail: { id: cur.id } }));
  }

  _clearHot(silent) {
    const prev = this._items[this._hot];
    if (prev) prev.btn.classList.remove("hot", "act");
    this._hot = -1;
    for (const it of this._items) {
      for (const p of ["--dx", "--ty", "--sc", "--rot"]) it.btn.style.removeProperty(p);
    }
    this._hidePlate();
    if (!silent) this._px = null;
  }

  _onAnimEnd(e) {
    const btn = e.target && e.target.closest ? e.target.closest(".item") : null;
    if (!btn) return;
    if (e.animationName === "wb-lock") btn.classList.remove("lock");
  }

  /* ---------- 铭牌 ---------- */
  _showPlate(idx) {
    const it = this._items[idx];
    const T = TEXT[this._lang()];
    this._plateNo.textContent = T.no(idx + 1);
    this._plateName.textContent = this._nameOf(it.id) + (this._active === it.id ? " · " + T.locked : "");
    const plate = this._plate;
    const first = !plate.classList.contains("show");
    if (first) plate.classList.add("snap");
    const w = plate.offsetWidth;
    const total = this._wrap.clientWidth;
    const rowLeft = this._tray.offsetLeft + this._tray.clientLeft + this._row.offsetLeft;
    const cx = rowLeft + it.btn.offsetLeft + it.btn.offsetWidth / 2;
    const x = clamp(cx - w / 2, 0, Math.max(0, total - w));
    plate.style.setProperty("--px", x.toFixed(1) + "px");
    this._beak.style.setProperty("--bx", clamp(cx - x, 14, Math.max(14, w - 14)).toFixed(1) + "px");
    if (first) {
      void plate.offsetWidth;
      plate.classList.add("show");
      if (this._plateRaf) cancelAnimationFrame(this._plateRaf);
      this._plateRaf = requestAnimationFrame(() => {
        this._plateRaf = 0;
        plate.classList.remove("snap");
      });
    }
  }
  _hidePlate() {
    this._plate.classList.remove("show");
  }

  /* ---------- 点击与键盘 ---------- */
  _onClick(e) {
    const btn = e.target.closest ? e.target.closest(".item") : null;
    const it = this._items.find((x) => x.btn === btn);
    if (!it) return;
    if (this._active === it.id) this.release();
    else this.select(it.id);
    const idx = this._items.indexOf(it);
    if (this._hot === idx) this._showPlate(idx);
  }

  _onKey(e) {
    const btn = e.target.closest ? e.target.closest(".item") : null;
    const i = this._items.findIndex((x) => x.btn === btn);
    if (i < 0) return;
    const last = this._items.length - 1;
    let to = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = i === last ? 0 : i + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = i === 0 ? last : i - 1;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = last;
    else if (e.key === "Escape") { this._px = null; this._clearHot(); return; }
    if (to < 0) return;
    e.preventDefault();
    this._items.forEach((x, k) => { x.btn.tabIndex = k === to ? 0 : -1; });
    this._items[to].btn.focus();
  }

  _onFocusIn(e) {
    const btn = e.target.closest ? e.target.closest(".item") : null;
    const i = this._items.findIndex((x) => x.btn === btn);
    if (i < 0) return;
    this._items.forEach((x, k) => { x.btn.tabIndex = k === i ? 0 : -1; });
    if (btn.matches(":focus-visible")) this.peek(this._items[i].id);
  }
  _onFocusOut(e) {
    const next = e.relatedTarget;
    if (next && this._tray.contains(next)) return;
    this._px = null;
    this._clearHot();
  }
}

if (!customElements.get("dp-retro-wabi-dock")) customElements.define("dp-retro-wabi-dock", DpRetroWabiDock);
export { DpRetroWabiDock };
