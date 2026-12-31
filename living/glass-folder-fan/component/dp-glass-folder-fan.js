/**
 * <dp-glass-folder-fan> — 磨砂玻璃文件夹：朝指针倾斜，点开后文件像手牌一样扇形展开
 *
 * 交互灵感：Himanshu Hingorani (@himanshubuildss) 的公开演示
 *   https://x.com/himanshubuildss/status/2131334752519258532
 * 本文件为看画面后从零自写，未使用原作者代码、素材或文案；卡面图案均为本文件内手写 SVG。
 *
 * 零依赖原生 Web Component。
 * MIT License · Copyright (c) 2026 yishu-ziyu（许可全文见仓库根目录 LICENSE）
 *
 * 属性：heading, meta, items(JSON: [{title, meta, art, src, alt}]), tone(sand|sage|night),
 *       label(bottom|top), action(open|lock|none), open, locked, theme="dark", reduced-motion
 * 事件：dp-toggle {open}、dp-select {index, item}、dp-lock {locked}
 */

const W = 240, H = 196;
const FAN_SCALE = 0.84;
const BACK = "M0 16Q0 0 16 0H90C106 0 108 18 124 18H224Q240 18 240 34V178Q240 196 222 196H18Q0 196 0 178Z";
const FRONT = "M0 76Q0 62 14 62H108C126 62 128 48 146 48H226Q240 48 240 62V178Q240 196 222 196H18Q0 196 0 178Z";

const isItem = (v) => v !== null && typeof v === "object";

/* 卡面图案：全部手写矢量，viewBox 196×128 */
const ART = {
  dunes: ['#fff', '<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#7a3f24"/><stop offset=".55" stop-color="#e59a52"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d9823c"/><stop offset="1" stop-color="#6b2d17"/></linearGradient></defs><path fill="url(#a)" d="M0 0h196v128H0z"/><circle cx="62" cy="47" r="17" fill="#ffd98a" opacity=".35"/><circle cx="62" cy="47" r="8" fill="#ffeabb"/><path fill="#a9542a" d="M0 70q40-22 78-4t118-20v82H0z"/><path fill="url(#b)" d="M0 96q58-6 112-38 30 30 84 34v36H0z"/><path fill="#4a1e10" opacity=".55" d="M112 58q-4 34-60 70h144V92q-54-4-84-34z"/>'],
  salt: ['#fff', '<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#8d86b8"/><stop offset=".45" stop-color="#e8c4cc"/><stop offset=".55" stop-color="#cfc6dc"/><stop offset="1" stop-color="#a9a4c6"/></linearGradient></defs><path fill="url(#a)" d="M0 0h196v128H0z"/><g fill="none" stroke="#fff" stroke-opacity=".42" stroke-width=".8"><path d="M0 84l30-7 26 9 34-12 30 10 38-9 38 8M20 128l18-27 34 4 16-19M38 101 0 96M72 105l14 23M72 105l48-8 22 15 54-9M120 97l0-13M142 112l-8 16M56 86l16 19M158 75l-16 37"/></g><path fill="#776f9e" opacity=".55" d="M0 68l26-6 22 5 40-3H0zM120 66l30-7 46 8z"/>'],
  note: ['#3b332b', '<path fill="var(--gf-paper)" d="M0 0h196v128H0z"/><g fill="var(--gf-rule)"><rect x="14" y="36" width="150" height="5" rx="2.5"/><rect x="14" y="49" width="168" height="5" rx="2.5"/><rect x="14" y="62" width="132" height="5" rx="2.5"/><rect x="14" y="75" width="158" height="5" rx="2.5"/><rect x="14" y="88" width="96" height="5" rx="2.5"/></g>'],
  bloom: ['#fff', '<defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#9d8fb4"/><stop offset=".5" stop-color="#d8cfe0"/><stop offset="1" stop-color="#b7a9c8"/></linearGradient><path id="p" d="M0 0C-20-10-23-36-6-39 3-34 14-42 19-29 24-14 12-4 0 0Z"/></defs><path fill="url(#a)" d="M0 0h196v128H0z"/><g fill="none" stroke="#6e7754" stroke-width="2.4" stroke-linecap="round"><path d="M92 66q10 30 34 58M108 96q20-4 30-22"/></g><path fill="#77805a" d="M138 74q18-18 34-12-10 20-34 12zM112 101q-24-2-34 14 24 8 34-14z"/><g transform="translate(90 64)" fill="#69509c" opacity=".9"><use href="#p" transform="rotate(-8)"/><use href="#p" transform="rotate(66)" opacity=".85"/><use href="#p" transform="rotate(142)" opacity=".7"/><use href="#p" transform="rotate(216)" opacity=".8"/><use href="#p" transform="rotate(288)"/><circle r="5.5" fill="#e2b04e"/></g>'],
  lanes: ['#fff', '<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#140b22"/><stop offset="1" stop-color="#46163f"/></linearGradient><radialGradient id="g"><stop stop-color="#ff5fb4"/><stop offset="1" stop-color="#ff5fb4" stop-opacity="0"/></radialGradient><radialGradient id="c"><stop stop-color="#4fe0e8"/><stop offset="1" stop-color="#4fe0e8" stop-opacity="0"/></radialGradient></defs><path fill="url(#a)" d="M0 0h196v128H0z"/><circle cx="62" cy="62" r="46" fill="url(#g)" opacity=".7"/><circle cx="150" cy="50" r="50" fill="url(#c)" opacity=".6"/><path fill="#1b0d24" d="M0 0h44l34 66v12L0 128zM196 0h-36l-44 66v12l80 50z"/><g stroke-width="3" stroke-linecap="round"><path stroke="#ff77bd" d="M24 42v30M54 58v14M170 36v26"/><path stroke="#6ff0f0" d="M40 52v26M144 52v22M128 66v10"/><path stroke="#ffcf7a" d="M12 30v18M184 56v16"/></g><g stroke="#ff77bd" stroke-opacity=".45" stroke-width="2"><path d="M88 92l-22 32M100 90v36M112 94l20 30"/></g><path fill="#0c0713" d="M91 74q7-12 14 0l3 26h-5l-2 14h-3l-2-14h-7z"/><circle cx="98" cy="64" r="5" fill="#0c0713"/>'],
  harbour: ['#fff', '<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#0d1430"/><stop offset=".6" stop-color="#4a2a3c"/><stop offset=".61" stop-color="#231725"/><stop offset="1" stop-color="#0b0a14"/></linearGradient></defs><path fill="url(#a)" d="M0 0h196v128H0z"/><path fill="#100c1b" d="M0 78V52h18V40h16v22h20V46h12v32h30V58h22v20h24V42h14v18h18V50h22v28z"/><g stroke="#ffc163" stroke-linecap="round" stroke-width="3"><path d="M8 62h.1M26 50h.1M26 66h.1M60 56h.1M108 68h.1M148 52h.1M148 66h.1M168 68h.1M184 60h.1"/><path stroke-opacity=".55" stroke-width="2" d="M8 86v14M26 84v26M60 88v12M108 84v18M148 86v30M184 84v16"/></g>'],
  wave: ['#fff', '<path fill="#1d141c" d="M0 0h196v128H0z"/><circle cx="24" cy="86" r="12" fill="#f0a868"/><path fill="#3a2010" d="M20.500 80v12l10-6z"/><path stroke="#e3a27c" stroke-width="2.4" stroke-linecap="round" d="M44 82v8M50 78v16M56 81v10M62 72v28M68 77v18M74 68v36M80 79v14M86 74v24M92 83v6M98 76v20M104 70v32M110 80v12M116 75v22M122 82v8M128 78v16M134 84v4M140 80v12M146 83v6M152 79v14M158 84v4M164 82v8M170 85v2M176 84v4"/>'],
  cover: ['#fff', '<path fill="#2b429b" d="M0 0h196v128H0z"/><circle cx="68" cy="88" r="44" fill="#ee7c46"/><path fill="#f2e7d5" d="M104 128V74a40 40 0 0 1 80 0v54z"/><path fill="#17225c" d="M104 128a40 40 0 0 1 80 0z"/>'],
  swatch: ['#3b332b', '<path fill="#f3ece0" d="M0 0h196v128H0z"/><path fill="#c9563c" d="M14 40h38v72H14z"/><path fill="#e8a93f" d="M57 40h38v72H57z"/><path fill="#5d7a5a" d="M100 40h38v72h-38z"/><path fill="#2e3f73" d="M143 40h38v72h-38z"/>'],
  leaf: ['#fff', '<path fill="#8a9684" d="M0 0h196v128H0z"/><g fill="#56684f"><path d="M20 128C10 70 50 40 92 36 90 80 66 112 20 128Z"/><path d="M110 128c-6-46 26-82 74-84 4 44-24 80-74 84Z" opacity=".8"/><path d="M84 60C70 30 88 4 122 0c10 30-4 54-38 60Z" opacity=".55"/></g><path fill="none" stroke="#dfe6d8" stroke-opacity=".6" d="M20 128 80 50M110 128l60-68M84 60l30-50"/>']
};

const STYLES = `
:host {
  --gf-surface: var(--dp-surface, #fffdfa);
  --gf-paper: var(--dp-surface, #fbf8f3);
  --gf-rule: var(--dp-surface-subtle, #e6dfd5);
  --gf-ink: var(--dp-ink, #221c18);
  --gf-muted: var(--dp-muted, #766b62);
  --gf-accent: var(--dp-accent, #b4633a);
  --gf-line: var(--dp-line, rgba(60, 40, 25, .12));
  --gf-radius: var(--dp-radius, 12px);
  --gf-ease: cubic-bezier(.22, 1, .36, 1);
  --gf-spring: cubic-bezier(.3, 1.32, .5, 1);
  --gf-glass: rgba(255, 249, 244, .46);
  --gf-label: var(--gf-ink);
  --gf-sub: var(--gf-muted);
  --gf-edge: rgba(255, 255, 255, .95);
  display: inline-block;
  width: 240px;
  padding-top: 116px;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  -webkit-tap-highlight-color: transparent;
}
:host([tone="sage"]) { --gf-glass: rgba(249, 251, 247, .56); }
:host([tone="night"]) {
  --gf-glass: rgba(34, 14, 20, .58);
  --gf-label: #fbf1ea;
  --gf-sub: rgba(251, 241, 234, .64);
  --gf-edge: rgba(255, 214, 190, .5);
}
:host([theme="dark"]) {
  --gf-surface: var(--dp-surface, #2f2a27);
  --gf-paper: var(--dp-surface, #2a2624);
  --gf-rule: var(--dp-surface-subtle, #47403b);
  --gf-ink: var(--dp-ink, #f4eee8);
  --gf-muted: var(--dp-muted, #b3a69b);
  --gf-accent: var(--dp-accent, #e59a6c);
  --gf-line: var(--dp-line, rgba(255, 240, 225, .13));
  --gf-glass: rgba(50, 40, 34, .62);
  --gf-edge: rgba(255, 236, 220, .42);
}
:host([theme="dark"][tone="sage"]) { --gf-glass: rgba(42, 52, 42, .66); }
:host([theme="dark"]:not([tone="night"])) .back { filter: brightness(.62) saturate(1.1); }
:host([theme="dark"][tone="night"]) { --gf-glass: rgba(34, 14, 20, .6); --gf-label: #fbf1ea; --gf-sub: rgba(251, 241, 234, .64); }

*, *::before, *::after { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; margin: 0; padding: 0; background: none; cursor: pointer; }

.scene { position: relative; width: 240px; height: 196px; perspective: 800px; }
.floor { position: absolute; left: 14px; right: 14px; bottom: -4px; height: 34px; border-radius: 50%;
  background: rgba(72, 42, 24, .3); filter: blur(16px); }
.tilt { position: absolute; inset: 0; transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform .45s var(--gf-ease); }
.back, .front, .edge { position: absolute; inset: 0; pointer-events: none; }
.back { display: block; overflow: visible; }

.cards { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.card {
  --d: 0ms;
  position: absolute; left: 22px; top: 22px; width: 196px; height: 128px;
  border-radius: var(--gf-radius); overflow: hidden; text-align: left;
  background: var(--gf-paper);
  box-shadow: 0 0 0 1px rgba(255,255,255,.28) inset, 0 6px 18px -6px rgba(45, 25, 14, .45);
  transform-origin: 50% 120%;
  transform: translateY(calc(var(--i) * -12px)) scale(calc(1 - var(--i) * .045));
  transition: transform .5s var(--gf-spring) var(--d), opacity .25s ease-out, box-shadow .25s ease-out;
}
.card svg, .card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.card::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px var(--gf-line), inset 0 1px 0 rgba(255,255,255,.45); }
.cap { position: absolute; left: 12px; right: 12px; top: 10px; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; white-space: nowrap; }
.cap b { font-size: 12px; font-weight: 650; letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; }
.cap small { font-size: 9px; letter-spacing: .06em; opacity: .72; }
:host([open]) .cards { z-index: 1; }
:host([open]) .card {
  --d: calc(var(--k) * 28ms);
  pointer-events: auto;
  transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(${FAN_SCALE});
}
:host([open]) .card:focus-visible,
:host([open]) .card.lift { z-index: 9 !important; --d: 0ms;
  transform: translate(var(--x), calc(var(--y) - 16px)) rotate(calc(var(--r) * .5)) scale(.9);
  box-shadow: 0 18px 30px -12px rgba(45, 25, 14, .5); }

.front { z-index: 2; clip-path: path("${FRONT}");
  background:
    radial-gradient(130px 100px at var(--gx, 30%) var(--gy, 34%), rgba(255,255,255, var(--glare, .16)), transparent 72%),
    linear-gradient(168deg, rgba(255,255,255,.3), transparent 38%, rgba(255,255,255,.04) 70%, rgba(255,255,255,.18)),
    var(--gf-glass);
  -webkit-backdrop-filter: blur(13px) saturate(1.55);
  backdrop-filter: blur(13px) saturate(1.55);
}
:host([tone="night"]) .front { background:
    radial-gradient(130px 100px at var(--gx, 30%) var(--gy, 34%), rgba(255,190,160, var(--glare, .08)), transparent 72%),
    linear-gradient(168deg, rgba(255,210,190,.12), transparent 42%), var(--gf-glass); }
.edge { z-index: 3; overflow: visible; }

.hit { position: absolute; left: 0; right: 0; bottom: 0; height: 134px; z-index: 4; border-radius: 16px; }
.text { position: absolute; left: 20px; bottom: 20px; z-index: 5; pointer-events: none; color: var(--gf-label); max-width: 140px; }
:host([label="top"]) .text { left: auto; right: 18px; bottom: auto; top: 74px; text-align: right; }
.title { display: block; font-size: 16px; font-weight: 620; letter-spacing: -.02em; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub { display: block; margin-top: 4px; font-size: 10.5px; letter-spacing: .08em; color: var(--gf-sub); font-variant-numeric: tabular-nums; }

.action { position: absolute; right: 16px; bottom: 17px; z-index: 6; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 12px;
  background: linear-gradient(160deg, #3b3430, #141110); color: #fff8f2;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.2), 0 6px 14px -5px rgba(40, 20, 10, .6);
  transition: transform .16s var(--gf-ease); }
.action:active { transform: scale(.93); }
.action svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; transition: transform .35s var(--gf-spring); }
:host([action="lock"]:not([locked])) .action { background: var(--gf-surface); color: var(--gf-ink); box-shadow: inset 0 0 0 1px var(--gf-line), 0 6px 14px -7px rgba(40, 20, 10, .45); }
:host([open]:not([action="lock"])) .action svg { transform: rotate(45deg); }
:host([action="none"]) .action { display: none; }
.hit:focus-visible, .action:focus-visible, .card:focus-visible { outline: 2px solid var(--gf-accent); outline-offset: 3px; }

:host([locked]) .card { opacity: .12; transform: translateY(calc(34px - var(--i) * 5px)) scale(.92); }
:host([locked]) .card ~ .card { opacity: 0; }

@media (hover: hover) and (pointer: fine) {
  .action:hover { transform: translateY(-1px); }
  :host(:not([open]):not([locked]):hover) .card { transform: translateY(calc(var(--i) * -17px - 3px)) scale(calc(1 - var(--i) * .045)); }
}
@media (prefers-reduced-motion: reduce) {
  .tilt { transform: none; }
  .card, .action, .action svg, .tilt { transition: none !important; }
}
:host([reduced-motion]) .tilt { transform: none; }
:host([reduced-motion]) .card, :host([reduced-motion]) .action, :host([reduced-motion]) .action svg, :host([reduced-motion]) .tilt { transition: none !important; }
`;

const BACKS = {
  sand: ["#8a4a34", "#e9b184", "#f6dcc0", "#5c1f2c"],
  sage: ["#e9ebf4", "#ffffff", "#cfd8f0", "#e6e1ea"],
  night: ["#2a0e14", "#c96a36", "#4a1420", "#150609"],
};
const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  lock: '<rect x="5.500" y="11" width="13" height="9" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  unlock: '<rect x="5.500" y="11" width="13" height="9" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 6.800-1.200"/>',
};
const DEFAULT_ITEMS = [{ title: "文件一", art: "note" }, { title: "文件二", art: "cover" }, { title: "文件三", art: "leaf" }];
let uid = 0;

export class DpGlassFolderFan extends HTMLElement {
  static observedAttributes = ["heading", "meta", "items", "tone", "action", "open", "locked"];

  constructor() {
    super();
    this._id = "gf" + ++uid;
    this.attachShadow({ mode: "open" });
    const id = this._id;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <div class="scene">
        <div class="floor" aria-hidden="true"></div>
        <div class="tilt" part="surface">
          <svg class="back" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
            <defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop/><stop offset=".3"/><stop offset=".55"/><stop offset="1"/></linearGradient></defs>
            <path fill="url(#${id}b)" d="${BACK}"/>
            <path fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="9" stroke-linecap="round" d="M14 34C50 4 70 60 130 30S200 46 226 30"/>
            <path fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3" d="M6 52C60 20 90 70 150 40s60 0 86-4"/>
          </svg>
          <div class="cards" id="${id}c"></div>
          <div class="front" aria-hidden="true"></div>
          <svg class="edge" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
            <defs><linearGradient id="${id}e" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="var(--gf-edge)"/><stop offset=".45" stop-color="var(--gf-edge)" stop-opacity=".25"/><stop offset="1" stop-color="var(--gf-edge)" stop-opacity=".7"/></linearGradient></defs>
            <path fill="none" stroke="url(#${id}e)" stroke-width="1.4" d="${FRONT}"/>
          </svg>
          <button type="button" class="hit" aria-expanded="false" aria-controls="${id}c"></button>
          <span class="text" aria-hidden="true"><span class="title"></span><span class="sub"></span></span>
          <button type="button" class="action"><svg viewBox="0 0 24 24" aria-hidden="true"></svg></button>
        </div>
      </div>`;
    const $ = (s) => this.shadowRoot.querySelector(s);
    this._cards = $(".cards"); this._hit = $(".hit"); this._action = $(".action"); this._tilt = $(".tilt");

    this._hit.addEventListener("click", () => this.toggle());
    this._action.addEventListener("click", () => {
      if (this.getAttribute("action") === "lock") {
        this.toggleAttribute("locked");
        this._emit("dp-lock", { locked: this.hasAttribute("locked") });
      } else this.toggle();
    });
    this._cards.addEventListener("click", (e) => {
      // 鼠标点的是抽起的那张；detail 为 0 是键盘触发，认焦点所在的卡
      const card = (e.detail && this._cards.querySelector(".lift")) || e.target.closest(".card");
      if (card) this.select(Number(card.dataset.n));
    });
    // 用指针事件而不是 :hover 抬起卡片，触屏上不会粘住
    for (const type of ["pointerover", "pointermove"]) this._cards.addEventListener(type, (e) => {
      if (e.pointerType !== "mouse" || !this.hasAttribute("open")) return;
      const card = this._restingAt(e) || this._cards.querySelector(".lift") || e.target.closest(".card");
      for (const c of this._cards.children) c.classList.toggle("lift", c === card);
    });
    this._cards.addEventListener("pointerout", (e) => {
      if (!e.relatedTarget?.closest?.(".card")) for (const c of this._cards.children) c.classList.remove("lift");
    });
    this.addEventListener("pointermove", (e) => this._lean(e));
    this.addEventListener("pointerleave", () => this._rest());
    this.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.hasAttribute("open")) { this.close(); this._hit.focus(); }
    });
    this._outside = (e) => { if (!e.composedPath().includes(this)) this.close(); };
  }

  connectedCallback() {
    document.addEventListener("pointerdown", this._outside);
    if (!this._items) this._read();
    this._render();
  }
  disconnectedCallback() { document.removeEventListener("pointerdown", this._outside); }

  attributeChangedCallback(name) {
    if (!this.isConnected || !this._items) return; // 升级阶段交给 connectedCallback 一次性渲染
    if (name === "items") this._read();
    if (name === "locked" && this.hasAttribute("locked")) this.close();
    if (name === "open" && this.hasAttribute("locked")) return this.removeAttribute("open");
    if (name === "items" || !this._cards.children.length) this._render();
    else this._sync();
  }

  get items() { return this._items.slice(); }
  set items(v) { this._items = Array.isArray(v) ? v.filter(isItem) : []; if (this.isConnected) this._render(); }

  toggle() { this.hasAttribute("open") ? this.close() : this.open(); }
  open() {
    if (this.hasAttribute("locked") || this.hasAttribute("open")) return;
    this.setAttribute("open", "");
    this._emit("dp-toggle", { open: true });
  }
  close() {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    for (const c of this._cards.children) c.classList.remove("lift");
    this._emit("dp-toggle", { open: false });
  }
  /** 抽出一张：放到最前面，然后合上 */
  select(n) {
    const item = this._items[n];
    if (!item) return;
    this._items.splice(n, 1);
    this._items.unshift(item);
    const el = this._cards.querySelector(`[data-n="${n}"]`);
    const hadFocus = this.shadowRoot.activeElement === el;
    const order = [...this._cards.children].sort((a, b) => a.dataset.n - b.dataset.n);
    order.splice(order.indexOf(el), 1);
    order.unshift(el);
    order.forEach((c, i) => this._place(c, i, order.length));
    this.close();
    if (hadFocus) this._hit.focus();
    this._emit("dp-select", { index: n, item });
  }

  _emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }

  _read() {
    let list;
    try { list = JSON.parse(this.getAttribute("items")); } catch { list = null; }
    const items = Array.isArray(list) ? list.filter(isItem) : [];
    this._items = items.length ? items : DEFAULT_ITEMS.slice();
  }

  /* 第 0 张在最上层；展开时它在最右、最高，与握牌顺序一致 */
  _place(el, i, n) {
    const k = n - 1 - i;
    const t = n > 1 ? (k / (n - 1)) * 2 - 1 : 0;
    const spread = Math.min(72, 32 * (n - 1));
    el.dataset.n = i;
    el.style.zIndex = k + 1;
    el.style.setProperty("--i", Math.min(i, 2));
    el.style.setProperty("--k", k);
    el.style.setProperty("--x", `${(t * spread).toFixed(1)}px`);
    el.style.setProperty("--y", `${(-106 + t * t * 16 - t * 6).toFixed(1)}px`);
    el.style.setProperty("--r", `${(t * 13).toFixed(1)}deg`);
  }

  /* 按抽起之前的扇形位置找指针下最上面的卡：抽起的卡会盖住右邻，直接用命中目标会跳过中间几张 */
  _restingAt(e) {
    const box = this.shadowRoot.querySelector(".scene").getBoundingClientRect();
    const at = new DOMPoint((e.clientX - box.left) * W / box.width, (e.clientY - box.top) * H / box.height);
    return [...this._cards.children].sort((a, b) => a.dataset.n - b.dataset.n).find((c) => {
      const v = (name) => parseFloat(c.style.getPropertyValue(name));
      const left = c.offsetLeft, top = c.offsetTop, w = c.offsetWidth, h = c.offsetHeight;
      const ox = left + w / 2, oy = top + h * 1.2; // 与 .card 的 transform-origin 一致
      const p = new DOMMatrix().translate(ox + v("--x"), oy + v("--y")).rotate(v("--r")).scale(FAN_SCALE).translate(-ox, -oy)
        .inverse().transformPoint(at);
      return p.x >= left && p.x <= left + w && p.y >= top && p.y <= top + h;
    });
  }

  _render() {
    const n = this._items.length;
    this._cards.textContent = "";
    this._items.forEach((item, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "card";
      const art = Object.hasOwn(ART, item.art) ? ART[item.art] : ART.note;
      if (item.src) {
        const img = document.createElement("img");
        img.src = item.src; img.alt = item.alt || ""; el.append(img);
      } else {
        const p = this._id + "-" + i;
        el.innerHTML = `<svg viewBox="0 0 196 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art[1].replace(/id="(\w)"/g, `id="${p}$1"`).replace(/(url\(#|href="#)(\w)/g, `$1${p}$2`)}</svg>`;
      }
      const cap = document.createElement("span");
      cap.className = "cap";
      cap.style.color = item.src ? "#fff" : item.art && item.art !== "note" ? art[0] : "var(--gf-ink)";
      cap.append(Object.assign(document.createElement("b"), { textContent: item.title || "" }),
        Object.assign(document.createElement("small"), { textContent: item.meta || "" }));
      el.append(cap);
      this._place(el, i, n);
      // 按最终叠放顺序插入，最上层在 DOM 末尾
      this._cards.prepend(el);
    });
    this._sync();
  }

  _sync() {
    const open = this.hasAttribute("open"), locked = this.hasAttribute("locked");
    const isLock = this.getAttribute("action") === "lock";
    const heading = this.getAttribute("heading") || "文件夹";
    const meta = locked ? "已锁定" : this.getAttribute("meta") || `${this._items.length} 项`;
    const $ = (s) => this.shadowRoot.querySelector(s);
    $(".title").textContent = heading;
    $(".sub").textContent = meta;
    const colors = BACKS[this.getAttribute("tone")] || BACKS.sand;
    this.shadowRoot.querySelectorAll(".back stop").forEach((s, i) => s.setAttribute("stop-color", colors[i]));
    this._hit.setAttribute("aria-expanded", String(open));
    this._hit.setAttribute("aria-disabled", String(locked));
    this._hit.setAttribute("aria-label", `${heading}，${meta}`);
    this._action.setAttribute("aria-label", isLock ? (locked ? "解锁" : "锁定") + heading : (open ? "合上" : "展开") + heading);
    this._action.querySelector("svg").innerHTML = ICONS[isLock ? (locked ? "lock" : "unlock") : "plus"];
    this._cards.inert = !open;
  }

  _lean(e) {
    if (e.pointerType !== "mouse" || this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = this.shadowRoot.querySelector(".scene").getBoundingClientRect();
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const x = clamp(((e.clientX - box.left) / box.width) * 2 - 1);
    const y = clamp(((e.clientY - box.top) / box.height) * 2 - 1);
    const max = this.hasAttribute("open") ? 5 : 11;
    const s = this._tilt.style;
    s.setProperty("--ry", `${(x * max).toFixed(2)}deg`);
    s.setProperty("--rx", `${(-y * max).toFixed(2)}deg`);
    s.setProperty("--gx", `${((x + 1) * 50).toFixed(1)}%`);
    s.setProperty("--gy", `${((y + 1) * 50).toFixed(1)}%`);
    s.setProperty("--glare", ".5");
  }
  _rest() { for (const p of ["--rx", "--ry", "--gx", "--gy", "--glare"]) this._tilt.style.removeProperty(p); }
}

if (!customElements.get("dp-glass-folder-fan")) {
  customElements.define("dp-glass-folder-fan", DpGlassFolderFan);
}
