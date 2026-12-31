/**
 * <dp-pause-plan-card> — 暂停订阅卡
 *
 * 交互形态参考 Yanis Lebzar 公开演示视频里的暂停订阅卡片（经 https://x.com/guanmo_ai/status/2130566869258010817 转发，无公开代码、无许可声明）。
 * 只看画面独立编写的零依赖原生 Web Component：未复制任何源码、素材或原文案。
 *
 * 属性：plan / payment / price / currency / start（YYYY-MM-DD，原定下次扣款日）/ options（如 "1,2,3"）/
 *       value（暂停几个月）/ paused / lang（zh|en）/ theme="dark" / reduced-motion
 * 属性对象：labels（覆写任意文案）
 * 事件：dp-change、dp-pause、dp-resume、dp-keep
 */

const TEXT = {
  zh: {
    active: "生效中", paused: (d) => "暂停至 " + d, per: "/月",
    after: "暂停结束后扣款", next: "下次扣款", option: (n) => n + " 个月", optionShort: (n) => n + " 个月", group: "暂停时长",
    saved: "暂停期间免扣", keep: "保持订阅", pause: (n) => "暂停 " + n + " 个月", resume: "立即恢复",
    skip: "不扣款", resumes: "恢复扣款", kept: "订阅保持不变", empty: "暂无订阅信息",
  },
  en: {
    active: "Active", paused: (d) => "Until " + d, per: "/mo",
    after: "Billing returns on", next: "Next charge", option: (n) => n + (n > 1 ? " months" : " month"), optionShort: (n) => n + " mo", group: "Break length",
    saved: "You skip paying", keep: "Stay on", pause: (n) => "Take " + n + (n > 1 ? " months" : " month") + " off", resume: "Resume today",
    skip: "not charged", resumes: "billing resumes", kept: "Nothing changed", empty: "No subscription yet",
  },
};
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TILES = 6;
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

const STYLES = `
:host {
  display: block; width: 100%; max-width: 340px; min-width: 0; container-type: inline-size;
  --bg: var(--dp-surface, #ffffff);
  --wash: var(--dp-surface-subtle, #f3f2f0);
  --ink: var(--dp-ink, #161615);
  --muted: var(--dp-muted, #898884);
  --faint: color-mix(in srgb, var(--muted) 56%, var(--bg));
  --accent: var(--dp-accent, #218560);
  --accent-ink: color-mix(in srgb, var(--accent) 86%, var(--ink));
  --accent-soft: var(--dp-accent-soft, #e2f2e9);
  --line: var(--dp-line, rgba(28, 25, 18, 0.085));
  --radius: var(--dp-radius, 22px);
  --thumb: var(--bg);
  --cta-bg: var(--ink);
  --cta-ink: var(--bg);
  --shadow:
    0 0 0 1px rgba(40, 34, 20, 0.065),
    0 1px 2px rgba(40, 34, 20, 0.05),
    0 8px 18px -8px rgba(40, 34, 20, 0.07),
    0 26px 52px -18px rgba(40, 34, 20, 0.14);
  --thumb-shadow: 0 0 0 0.5px rgba(28, 25, 18, 0.09), 0 1px 2px rgba(28, 25, 18, 0.09), 0 3px 8px -2px rgba(28, 25, 18, 0.08);
  --move: 300ms;
  --ease: cubic-bezier(0.23, 1, 0.32, 1);
  --spring: cubic-bezier(0.3, 1.12, 0.4, 1);
  color: var(--ink);
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --bg: var(--dp-surface, #1c1c1e);
  --wash: var(--dp-surface-subtle, #28282a);
  --ink: var(--dp-ink, #f3f2ef);
  --muted: var(--dp-muted, #97968f);
  --accent: var(--dp-accent, #4cc190);
  --accent-soft: var(--dp-accent-soft, rgba(76, 193, 144, 0.16));
  --line: var(--dp-line, rgba(255, 255, 255, 0.09));
  --thumb: color-mix(in srgb, var(--ink) 13%, var(--bg));
  --shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 0 0 1px rgba(255, 255, 255, 0.08),
    0 2px 4px rgba(0, 0, 0, 0.3),
    0 28px 56px -20px rgba(0, 0, 0, 0.7);
  --thumb-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 1px 3px rgba(0, 0, 0, 0.4);
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

.card {
  background: var(--bg); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px;
  font-variant-numeric: tabular-nums;
}
.empty { display: none; padding: 40px 0; text-align: center; font-size: 13px; color: var(--muted); }
.card.is-empty > :not(.empty) { display: none; }
.card.is-empty > .empty { display: block; }

.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.who { min-width: 0; }
.plan { font-size: 15px; line-height: 22px; font-weight: 600; letter-spacing: -0.012em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub { font-size: 13px; line-height: 20px; color: var(--muted); letter-spacing: -0.004em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.badge {
  flex: none; display: flex; align-items: center; gap: 6px; height: 26px; margin-top: 7px; padding: 0 11px 0 10px;
  border-radius: 99px; background: var(--accent-soft); color: var(--accent-ink);
  font-size: 13px; font-weight: 500; letter-spacing: -0.004em; overflow: hidden;
  transition: background-color var(--move) var(--ease), color var(--move) var(--ease);
}
.glyph { position: relative; width: 8px; height: 10px; flex: none; }
.glyph i {
  position: absolute; left: 1px; top: 2px; width: 6px; height: 6px; border-radius: 3px; background: var(--accent);
  transition: left var(--move) var(--spring), top var(--move) var(--spring), width var(--move) var(--spring), height var(--move) var(--spring), border-radius var(--move) var(--spring), background-color var(--move) var(--ease);
}
.paused .badge { background: var(--wash); color: var(--muted); }
.paused .glyph i { top: 0.5px; width: 2.6px; height: 9px; border-radius: 0.8px; background: var(--muted); }
.paused .glyph i:first-child { left: 0.3px; }
.paused .glyph i:last-child { left: 5.1px; }
.btext { display: block; position: relative; height: 26px; line-height: 26px; white-space: nowrap; transition: width 180ms var(--ease); }
.btext .ch { position: absolute; left: 0; top: 0; }

.label { position: relative; margin-top: 23px; height: 18px; font-size: 13px; line-height: 18px; color: var(--muted); }
.label .ch { position: absolute; left: 0; top: 0; white-space: nowrap; }
.when { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; column-gap: 8px; margin-top: 3px; min-height: 40px; white-space: nowrap; }
.date { font-size: 32px; line-height: 40px; font-weight: 650; letter-spacing: -0.024em; }
.date .unit { font-size: 0.78em; font-weight: 600; letter-spacing: 0; }
.date .year { color: var(--faint); font-weight: 600; }
.date .year.after { margin-left: 0.26em; }
.date .year.unit { margin-right: 0.08em; }
.amt { margin-left: auto; font-size: 15px; color: var(--muted); }

.slot { display: inline-block; position: relative; white-space: pre; vertical-align: baseline; }
.ch { display: inline-block; }
.slot > .ch.out { position: absolute; left: 0; top: 0; }

.segwrap { display: grid; grid-template-rows: 1fr; transition: grid-template-rows 240ms var(--ease), opacity 150ms ease-out 40ms; }
/* 裁切框比内容左右和底部各宽 6px（负外边距抵消，版式不动），焦点框和拖动回弹不会被切成直边 */
/* 底部 6px 渐隐：展开和收起时控件是被柔边盖住，不是一刀切 */
.segclip { min-height: 0; overflow: hidden; padding: 0 6px 6px; margin: 0 -6px -6px; -webkit-mask-image: linear-gradient(#000 calc(100% - 6px), transparent); mask-image: linear-gradient(#000 calc(100% - 6px), transparent); }
.segpad { padding-top: 14px; }
/* 暂停：先用 100ms 淡完，再收高度 */
.paused .segwrap { grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 340ms var(--ease) 100ms, opacity 100ms linear; }
.seg { position: relative; display: flex; height: 36px; padding: 2.5px; border-radius: 12px; background: var(--wash); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.thumb {
  position: absolute; top: 2.5px; bottom: 2.5px; left: 2.5px; width: calc((100% - 5px) / var(--n));
  border-radius: 9.5px; background: var(--thumb); box-shadow: var(--thumb-shadow);
  /* 位置用 translate 而不是 transform：否则按下/拖动时的缩放会连位移一起放大，滑块跑偏几像素 */
  translate: calc(var(--i) * 100%) 0;
  transition: translate var(--move) var(--spring), scale 140ms var(--ease);
}
.seg:has(button[aria-checked="true"]:active) .thumb { scale: 0.965 0.94; }
.seg.dragging { cursor: grabbing; }
.seg.dragging .thumb { transition: scale 140ms var(--ease); scale: 1.02; }
.seg button { position: relative; flex: 1; min-width: 0; border-radius: 9.5px; font-size: 13px; font-weight: 500; letter-spacing: -0.004em; color: var(--muted); white-space: nowrap; transition: color 200ms var(--ease); }
.seg button[aria-checked="true"] { color: var(--ink); }

.tiles { --gap: 6px; position: relative; display: flex; gap: var(--gap); margin-top: 16px; list-style: none; }
.tile {
  position: relative; flex: 1; min-width: 0; height: 52px; border-radius: 11px; background: var(--wash);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  box-shadow: inset 0 0 0 1px transparent;
  transition: background-color 280ms var(--ease), box-shadow 280ms var(--ease);
}
.m { font-size: 13px; line-height: 18px; font-weight: 500; color: var(--ink); white-space: nowrap; transition: color 280ms var(--ease); }
.p { position: relative; font-size: var(--pfs, 12px); line-height: 16px; color: var(--muted); white-space: nowrap; transition: color 280ms var(--ease); }
.p::after {
  content: ""; position: absolute; left: -2px; right: -2px; top: 50%; height: 1.2px; margin-top: -0.4px; border-radius: 1px; background: currentColor;
  transform: scaleX(0); transform-origin: left; transition: transform 240ms var(--ease);
}
.tile.skip { background: color-mix(in srgb, var(--wash) 46%, var(--bg)); box-shadow: inset 0 0 0 1px var(--line); }
.tile.skip .m, .tile.skip .p { color: var(--faint); }
.tile.skip .p::after { transform: scaleX(1); transition-delay: var(--d); }
.tile.next .p { color: var(--accent-ink); }
/* 价格超过 5 个字符：收小一号、收紧字距 */
.card[data-price="m"] .p, .card[data-price="l"] .p { font-size: var(--pfs, 11px); letter-spacing: -0.03em; }
.card[data-price="m"] .p::after, .card[data-price="l"] .p::after { left: -1px; right: -1px; }
.ring {
  position: absolute; top: 0; bottom: 0; left: 0; width: calc((100% - ${(TILES - 1) * 6}px) / ${TILES});
  box-shadow: inset 0 0 0 1.75px var(--accent); border-radius: 11px; pointer-events: none; z-index: 1;
  transform: translateX(calc(var(--i) * (100% + 6px)));
  transition: transform var(--move) var(--spring);
}

.card[data-rows] .tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.card[data-rows] .ring { width: calc((100% - 2 * var(--gap)) / 3); height: 52px; bottom: auto; transform: translate(calc(var(--c) * (100% + var(--gap))), calc(var(--r) * (52px + var(--gap)))); }

.note { margin-top: 13px; height: 18px; font-size: 13px; line-height: 18px; color: var(--muted); white-space: nowrap; }
.note b { color: var(--ink); font-weight: 600; margin-left: 0.3em; }

.acts { display: flex; margin-top: 19px; height: 44px; }
.acts button { height: 44px; border-radius: 13px; font-size: 14px; font-weight: 500; letter-spacing: -0.006em; white-space: nowrap; }
.keep {
  flex: none; width: 96px; margin-right: 8px; overflow: hidden; box-shadow: inset 0 0 0 1px var(--line);
  transition: width 340ms var(--ease), margin 340ms var(--ease), opacity 150ms ease-out 40ms, background-color 160ms var(--ease), scale 140ms var(--ease);
}
/* 暂停时先在 80ms 内淡完，再收宽，文字不会被裁成半截 */
.paused .keep { width: 0; margin-right: 0; opacity: 0; transition: width 320ms var(--ease) 80ms, margin 320ms var(--ease) 80ms, opacity 80ms linear; }
.go {
  flex: 1; min-width: 0; position: relative; background: var(--cta-bg); color: var(--cta-ink);
  box-shadow: inset 0 0 0 1px transparent, 0 1px 2px rgba(20, 18, 12, 0.14), 0 6px 14px -8px rgba(20, 18, 12, 0.34);
  /* 底色快速直线过渡；深字、浅字各自保持本色交叉淡化（见 .lay），中途不会糊成一块灰 */
  transition: background-color 90ms linear 20ms, box-shadow 120ms linear, scale 140ms var(--ease);
}
.paused .go { background: var(--bg); color: var(--ink); box-shadow: inset 0 0 0 1px var(--line), 0 1px 2px rgba(20, 18, 12, 0.04), 0 6px 14px -8px rgba(20, 18, 12, 0); }
.lay { position: absolute; inset: 0; line-height: 44px; text-align: center; white-space: nowrap; }
.lay[data-tone="inv"] { color: var(--cta-ink); }
.lay[data-tone="ink"] { color: var(--ink); }
.lay .slot { height: 44px; vertical-align: top; }
.seg .short { display: none; }
.acts button:active { scale: 0.97; }
.keep:active { background: var(--wash); }
@media (hover: hover) and (pointer: fine) {
  .seg button[aria-checked="false"]:hover { color: var(--ink); }
  .keep:hover { background: color-mix(in srgb, var(--wash) 60%, var(--bg)); }
  .go:hover { background: color-mix(in srgb, var(--cta-bg) 88%, var(--cta-ink)); }
  .paused .go:hover { background: color-mix(in srgb, var(--wash) 60%, var(--bg)); }
}
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* 中文最长是「2027年12月28日」：按容器宽度收一号字，让价格留在同一行 */
@container (max-width: 339px) {
  :host(:not([lang="en"])) .date { font-size: 31px; }
}

@container (max-width: 312px) {
  .card { padding: 16px; }
  .date { font-size: 28px; }
  :host(:not([lang="en"])) .date { font-size: 26.5px; }
  .tiles { --gap: 4px; }
  .ring { width: calc((100% - ${(TILES - 1) * 4}px) / ${TILES}); transform: translateX(calc(var(--i) * (100% + 4px))); }
  .keep { width: 84px; }
  .m { font-size: 12px; }
  .p { font-size: var(--pfs, 11px); }
  .card[data-price="m"] .p, .card[data-price="l"] .p { font-size: var(--pfs, 10.5px); }
  /* 徽标只和套餐名同行，付款信息独占一整行，不被挤成省略号 */
  .head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 8px; align-items: center; }
  .who { display: contents; }
  .plan { grid-area: 1 / 1; }
  .badge { grid-area: 1 / 2; margin: -2px 0; }
  .sub { grid-area: 2 / 1 / 3 / -1; margin-top: 2px; }
}

@container (max-width: 269px) {
  .date, :host(:not([lang="en"])) .date { font-size: 27px; }
  .amt { flex-basis: 100%; margin-top: 1px; font-size: 13px; line-height: 18px; }
  .keep { width: 80px; }
  .acts button { font-size: 13px; letter-spacing: -0.01em; }
}

@container (max-width: 230px) {
  .seg .full { display: none; }
  .seg .short { display: inline; }
  .seg button { font-size: 12px; }
  :host(:not([lang="en"])) .date { font-size: 25px; }
  /* 徽标单独一行，套餐名不被挤成省略号 */
  .badge { grid-area: 3 / 1 / 4 / -1; justify-self: start; margin: 8px 0 0; }
  .plan { grid-column: 1 / -1; }
  /* 6 格挤在一行只剩 26px 宽：改为每行 3 格 */
  .tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ring, .card[data-rows] .ring { width: calc((100% - 8px) / 3); height: 52px; bottom: auto; transform: translate(calc(var(--c) * (100% + 4px)), calc(var(--r) * 56px)); }
  /* 两个按钮各占一行，主按钮在上 */
  .acts { flex-direction: column-reverse; height: auto; }
  .acts button.go { flex: none; width: 100%; }
  .keep { width: 100%; margin: 8px 0 0; transition: height 340ms var(--ease), margin 340ms var(--ease), opacity 150ms ease-out 40ms, background-color 160ms var(--ease), scale 140ms var(--ease); }
  .paused .acts button.keep { width: 100%; height: 0; margin: 0; transition: height 320ms var(--ease) 80ms, margin 320ms var(--ease) 80ms, opacity 80ms linear; }
}

:host([reduced-motion]) * , :host([reduced-motion]) *::before, :host([reduced-motion]) *::after { transition-duration: 1ms !important; transition-delay: 0ms !important; scale: none !important; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 1ms !important; transition-delay: 0ms !important; scale: none !important; }
}
`;

const h = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

export class DpPausePlanCard extends HTMLElement {
  static observedAttributes = ["plan", "payment", "price", "currency", "start", "options", "value", "paused", "lang", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._labels = {};
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <section class="card" part="card">
        <p class="empty"></p>
        <header class="head">
          <div class="who"><h3 class="plan"></h3><p class="sub"></p></div>
          <div class="badge"><span class="glyph" aria-hidden="true"><i></i><i></i></span><span class="btext"></span></div>
        </header>
        <div class="label"></div>
        <div class="when"><span class="date" role="img"></span><span class="amt"></span></div>
        <div class="segwrap"><div class="segclip"><div class="segpad"><div class="seg" role="radiogroup"><span class="thumb" aria-hidden="true"></span></div></div></div></div>
        <ul class="tiles">${'<li class="tile"><span class="m"></span><span class="p"></span></li>'.repeat(TILES)}<li class="ring" aria-hidden="true"></li></ul>
        <p class="note"><span class="ntext"></span><b class="saved" role="img"></b></p>
        <div class="acts"><button type="button" class="keep"></button><button type="button" class="go"></button></div>
        <span class="sr" aria-live="polite"></span>
      </section>`;
    const $ = (s) => this.shadowRoot.querySelector(s);
    this.$ = Object.fromEntries(["card", "empty", "plan", "sub", "badge", "btext", "label", "date", "amt", "segwrap", "seg", "thumb", "tiles", "ring", "ntext", "saved", "keep", "go", "sr"].map((k) => [k, $("." + k)]));
    this.$.items = [...this.shadowRoot.querySelectorAll(".tile")];
    this.$.keep.addEventListener("click", () => this.keep());
    this.$.go.addEventListener("click", () => (this.paused ? this.resume() : this.pause()));
    this._bindSegment();
  }

  connectedCallback() {
    this._render(false);
    document.fonts?.ready.then(() => { this._sizeBadge(); this._fitTiles(); });
    this._ro = new ResizeObserver(() => { this._sizeBadge(); this._fitTiles(); });
    this._ro.observe(this);
  }
  disconnectedCallback() { this._ro?.disconnect(); }
  attributeChangedCallback(name, old, next) {
    if (old === next || !this.isConnected) return;
    this._render(name === "value" || name === "paused");
  }

  get labels() { return this._labels; }
  set labels(v) { this._labels = v || {}; if (this.isConnected) this._render(false); }
  get options() {
    const list = (this.getAttribute("options") || "1,2,3").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < TILES);
    return list.length ? list : [1, 2, 3];
  }
  get value() {
    const v = Number(this.getAttribute("value"));
    return this.options.includes(v) ? v : this.options[0];
  }
  set value(v) { this.setAttribute("value", String(v)); }
  get paused() { return this.hasAttribute("paused"); }
  set paused(v) { this.toggleAttribute("paused", !!v); }
  get resumeDate() {
    const d = this._dateAt(this.value);
    return d ? d.toISOString().slice(0, 10) : null;
  }

  select(n) {
    if (this.paused || !this.options.includes(n) || n === this.value) return;
    this.value = n;
    this._emit("dp-change");
  }
  pause() {
    if (this.paused || !this.resumeDate) return;
    this.paused = true;
    this._emit("dp-pause");
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    this._emit("dp-resume");
  }
  keep() {
    this.$.sr.textContent = this._t.kept;
    if (!this._reduced) {
      this.$.badge.animate(
        [{ boxShadow: "0 0 0 0 color-mix(in srgb, var(--accent) 45%, transparent)" }, { boxShadow: "0 0 0 8px transparent" }],
        { duration: 620, easing: EASE },
      );
    }
    this._emit("dp-keep");
  }

  get _t() { return { ...TEXT[this.getAttribute("lang") === "en" ? "en" : "zh"], ...this._labels }; }
  get _reduced() { return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches; }

  _emit(type) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail: { months: this.value, resumeDate: this.resumeDate } }));
  }

  _dateAt(offset) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.getAttribute("start") || "");
    if (!m) return null;
    const [y, mo, day] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
    const last = new Date(Date.UTC(y, mo + offset + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, mo + offset, Math.min(day, last)));
  }

  _bindSegment() {
    const seg = this.$.seg;
    let drag = null;
    const metrics = () => {
      const r = seg.getBoundingClientRect();
      const k = r.width / seg.offsetWidth || 1;
      return { left: r.left, k, cell: (seg.offsetWidth - 5) / this.options.length };
    };
    seg.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, id: e.pointerId, moved: false };
    });
    seg.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x) < 5) return;
        drag.moved = true;
        seg.setPointerCapture(e.pointerId);
        seg.classList.add("dragging");
      }
      const { left, k, cell } = metrics();
      const max = cell * (this.options.length - 1);
      let x = (e.clientX - left) / k - 2.5 - cell / 2;
      // 越界阻尼：拉得再远也不超过 2px
      const rubber = (d) => 2 * (1 - Math.exp(-d / 60));
      if (x < 0) x = -rubber(-x);
      else if (x > max) x = max + rubber(x - max);
      this.$.thumb.style.translate = x + "px 0";
      const i = Math.max(0, Math.min(this.options.length - 1, Math.round(x / cell)));
      this.select(this.options[i]);
    });
    const end = () => {
      drag = null;
      seg.classList.remove("dragging");
      this.$.thumb.style.translate = "";
    };
    seg.addEventListener("pointerup", end);
    seg.addEventListener("pointercancel", end);
    seg.addEventListener("pointerleave", () => { if (drag && !drag.moved) drag = null; });
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) this.select(Number(b.dataset.n));
    });
    seg.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const list = this.options;
      const n = list[(list.indexOf(this.value) + step + list.length) % list.length];
      this.select(n);
      seg.querySelector(`button[data-n="${n}"]`)?.focus();
    });
  }

  /* 旧字模糊着退场、新字模糊着进场；dir 为滚动方向（0 = 原地交叉淡化）。中途再换字时从当前画面接着走。 */
  _swap(host, text, dir, animate, { out = 140, wait = 0, inMs = 220, blurPx = 2.5, outEase = EASE } = {}) {
    const cur = host.querySelector(":scope > .ch:not(.out)");
    if (!cur) {
      host.append(h("span", "ch", text));
      return false;
    }
    if (cur.textContent === text) return false;
    host.querySelectorAll(":scope > .out").forEach((n) => n.remove());
    if (!animate) {
      cur.textContent = text;
      return false;
    }
    const now = getComputedStyle(cur);
    const from = { opacity: now.opacity, transform: now.transform, filter: now.filter === "none" ? "blur(0px)" : now.filter };
    cur.getAnimations().forEach((a) => a.cancel());
    cur.classList.add("out");
    cur.setAttribute("aria-hidden", "true");
    const next = h("span", "ch", text);
    host.append(next);
    const still = this._reduced;
    const y = (s) => (still ? "none" : `translateY(${s}em)`);
    const blur = (px) => (still ? "blur(0px)" : `blur(${px}px)`);
    // 滚动换字时旧字在缓动走到六成处就已透明：30ms 起画面上只剩新字一个主体，不叠成灰影
    const gone = outEase === EASE && !still ? [{ opacity: 0, offset: 0.62 }] : [];
    cur.animate([from, ...gone, { opacity: 0, transform: y(-0.4 * dir), filter: blur(blurPx) }], { duration: still ? 100 : out, easing: outEase, fill: "forwards" })
      .finished.then(() => cur.remove(), () => {});
    next.animate(
      [{ opacity: 0, transform: y(0.4 * dir), filter: blur(blurPx) }, { opacity: 1, transform: y(0), filter: blur(0) }],
      { duration: still ? 120 : inMs, delay: still ? 0 : wait, easing: EASE, fill: "backwards" },
    );
    return true;
  }

  /* 按位滚动：只有变了的那一段在动，其余纹丝不动。 */
  _roll(host, tokens, dir, animate, timing) {
    while (host.children.length > tokens.length) host.lastElementChild.remove();
    tokens.forEach(([text, cls], i) => {
      let slot = host.children[i];
      if (!slot) slot = host.appendChild(h("span"));
      slot.className = "slot " + (cls || "");
      const w0 = slot.offsetWidth;
      const had = slot.firstChild != null;
      if (this._swap(slot, text, dir, animate, timing) && !this._reduced) {
        const w1 = slot.querySelector(":scope > .ch:not(.out)").offsetWidth;
        if (had && w1 !== w0) slot.animate([{ width: w0 + "px" }, { width: w1 + "px" }], { duration: 220, easing: EASE });
      }
    });
  }

  /* 主按钮：换档只滚数字（英文连同复数 s），其余字不动；暂停/恢复时整层交叉淡化 */
  _label(host, text, paused, flip, dir, animate) {
    let parts = [text];
    const m = !paused && /^(\D*)(\d+)(.*)$/.exec(text);
    if (m) {
      const tail = /^(\s*month)(s?)(.*)$/.exec(m[3]);
      parts = [m[1], m[2], ...(tail ? tail.slice(1) : [m[3]])];
    }
    const tokens = parts.map((p) => [p]);
    host.setAttribute("aria-label", text);
    let lay = host.querySelector(":scope > .lay:not(.out)");
    if (lay && !flip) {
      this._roll(lay, tokens, dir, animate, { out: 120, inMs: 180, blurPx: 2 });
      return;
    }
    host.querySelectorAll(":scope > .out").forEach((n) => n.remove());
    const old = lay;
    lay = h("span", "lay");
    lay.dataset.tone = paused ? "ink" : "inv";
    host.append(lay);
    this._roll(lay, tokens, 0, false);
    if (!old) return;
    if (!animate) return old.remove();
    const from = getComputedStyle(old).opacity;
    old.getAnimations().forEach((a) => a.cancel());
    old.classList.add("out");
    old.setAttribute("aria-hidden", "true");
    const still = this._reduced;
    old.animate([{ opacity: from }, { opacity: 0 }], { duration: still ? 100 : 70, fill: "forwards" })
      .finished.then(() => old.remove(), () => {});
    lay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: still ? 0 : 30, easing: EASE, fill: "backwards" });
  }

  /* 按实际宽度放价格：先在 6 格里缩字号（保证离格子边至少 2px），缩到 10px 以下就改为每行 3 格 */
  _fitTiles() {
    const { card, tiles, items } = this.$;
    const p = items[0].children[1];
    const key = [p.textContent, tiles.clientWidth].join("|");
    if (key === this._fitKey || !tiles.clientWidth) return;
    this._fitKey = key;
    card.removeAttribute("data-rows");
    items.forEach((li) => li.style.removeProperty("--pfs"));
    const fit = () => {
      const base = parseFloat(getComputedStyle(p).fontSize);
      const room = items[0].clientWidth - 6; // 两边各 2px 留白，再加划价线探出的 1px
      return { base, size: p.offsetWidth > room ? Math.floor((base * room * 10) / p.offsetWidth) / 10 : base };
    };
    let r = fit();
    if (r.size < 10) {
      card.setAttribute("data-rows", "");
      r = fit();
    }
    if (r.size < r.base) items.forEach((li) => li.style.setProperty("--pfs", r.size + "px"));
  }

  /* 收窄时晚 60ms 动，让长文字先退掉大半，不会伸到胶囊外 */
  _sizeBadge() {
    const box = this.$.btext;
    const w = box.querySelector(".ch:not(.out)")?.offsetWidth;
    const old = parseFloat(box.style.width);
    if (!w || w === old) return;
    box.style.transitionDelay = w < old ? "60ms" : "0ms";
    box.style.width = w + "px";
  }

  _render(animate) {
    const t = this._t;
    const $ = this.$;
    const price = Number(this.getAttribute("price"));
    const first = this._dateAt(0);
    const empty = !first || !this.hasAttribute("price") || !Number.isFinite(price);
    $.card.classList.toggle("is-empty", empty);
    $.empty.textContent = t.empty;
    if (empty) return;

    const en = this.getAttribute("lang") === "en";
    const cur = this.getAttribute("currency") || "¥";
    const num = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2));
    const money = (v) => cur + num(v);
    // 月份格里超过 7 个字符的价格用缩写；读屏仍念完整金额
    const compact = (v) => {
      const units = en ? [[1e9, "B"], [1e6, "M"], [1e3, "k"]] : [[1e8, "亿"], [1e4, "万"]];
      const u = units.find(([size]) => Math.abs(v) >= size * 0.99995);
      return u ? cur + String(Math.round((v / u[0]) * 10) / 10) + u[1] : money(v);
    };
    const len = money(price).length;
    const tilePrice = len > 7 ? compact(price) : money(price);
    $.card.dataset.price = len > 7 ? "l" : len > 5 ? "m" : "s";
    const list = this.options;
    const n = this.value;
    const paused = this.paused;
    const dir = this._last != null && n < this._last ? -1 : 1;
    this._last = n;
    // 暂停/恢复时换节奏：旧字先快速退完，形状变好了新字才进场
    const flip = this._wasPaused != null && paused !== this._wasPaused;
    this._wasPaused = paused;
    const d = this._dateAt(n);
    const short = en ? `${MON[d.getUTCMonth()]} ${d.getUTCDate()}` : `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;

    $.card.classList.toggle("paused", paused);
    $.card.setAttribute("aria-label", this.getAttribute("plan") || "");
    $.plan.textContent = this.getAttribute("plan") || "";
    $.sub.textContent = [money(price) + t.per, this.getAttribute("payment")].filter(Boolean).join(" · ");
    const turn = flip ? { out: 70, wait: 30, inMs: 150, blurPx: 1.5, outEase: "linear" } : undefined;
    this._swap($.btext, paused ? t.paused(short) : t.active, 0, animate, turn);
    this._sizeBadge();
    this._swap($.label, paused ? t.next : t.after, 0, animate, turn);

    const tokens = en
      ? [[MON[d.getUTCMonth()]], [" "], [String(d.getUTCDate())], [","], [String(d.getUTCFullYear()), "year after"]]
      : [[String(d.getUTCFullYear()), "year"], ["年", "year unit"], [String(d.getUTCMonth() + 1)], ["月", "unit"], [String(d.getUTCDate())], ["日", "unit"]];
    this._roll($.date, tokens, dir, animate);
    $.date.setAttribute("aria-label", `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`);
    $.amt.textContent = cur + price.toFixed(2);

    const seg = $.seg;
    seg.setAttribute("aria-label", t.group);
    let buttons = [...seg.querySelectorAll("button")];
    if (buttons.map((b) => b.dataset.n).join() !== list.join()) {
      buttons.forEach((b) => b.remove());
      buttons = list.map((m) => {
        const b = h("button");
        b.type = "button";
        b.setAttribute("role", "radio");
        b.dataset.n = m;
        return seg.appendChild(b);
      });
    }
    buttons.forEach((b) => {
      const on = Number(b.dataset.n) === n;
      const m = Number(b.dataset.n);
      const full = t.option(m);
      const brief = this._labels.option && !this._labels.optionShort ? full : t.optionShort(m);
      b.replaceChildren(h("span", "full", full), h("span", "short", brief));
      b.setAttribute("aria-label", full);
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    seg.style.setProperty("--n", list.length);
    seg.style.setProperty("--i", list.indexOf(n));
    $.segwrap.inert = paused;

    $.items.forEach((li, i) => {
      const td = this._dateAt(i);
      const m = en ? MON[td.getUTCMonth()] : td.getUTCMonth() + 1 + "月";
      li.children[0].textContent = m;
      li.children[1].textContent = tilePrice;
      li.classList.toggle("skip", i < n);
      li.classList.toggle("next", i === n);
      li.style.setProperty("--d", 60 + i * 55 + "ms");
      li.setAttribute("aria-label", `${m} ${i < n ? t.skip : money(price)}${i === n ? "，" + t.resumes : ""}`);
    });
    $.ring.style.setProperty("--i", n);
    $.ring.style.setProperty("--c", n % 3);
    $.ring.style.setProperty("--r", Math.floor(n / 3));
    this._fitTiles();

    $.ntext.textContent = t.saved;
    const saved = Math.round(price * n * 100) / 100;
    $.saved.setAttribute("aria-label", money(saved));
    // 整组数字一起换：逐位滚动时新增的位会先冒出来，闪出错误金额
    this._roll($.saved, [[cur], [num(saved)]], dir, animate);

    $.keep.textContent = t.keep;
    $.keep.inert = paused;
    this._label($.go, paused ? t.resume : t.pause(n), paused, flip, dir, animate);

    if (animate) $.sr.textContent = paused ? t.paused(short) : `${t.option(n)}，${t.after} ${short}`;
  }
}

if (!customElements.get("dp-pause-plan-card")) {
  customElements.define("dp-pause-plan-card", DpPausePlanCard);
}
