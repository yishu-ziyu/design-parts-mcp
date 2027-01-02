/**
 * <dp-number-transitions> — 数字变化六种动效同屏对照台
 *
 * 严格按 Vibe Design Tips 035 (Number Transitions, https://vibedesign.tips/035-number-transitions/)
 * 的六种变化方式实现：滚轮(Odometer)、插值递增(Count up)、拆位滑入(Slide)、
 * 弹跳缩放(Pop)、模糊切换(Blur morph)、翻牌(Flip)。
 *
 * 属性：value (整数，默认 1248)、speed (1 | 0.5)、theme="dark"、reduced-motion
 * 方法：setValue(n)、step(delta)、randomize()、replay()
 * 事件：dp-change
 */

const INTL_STD = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const INTL_COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function formatStd(n) {
  return INTL_STD.format(Math.max(0, Math.round(n)));
}

function formatMorph(n) {
  const v = Math.max(0, Math.round(n));
  return v >= 10000 ? INTL_COMPACT.format(v) : INTL_STD.format(v);
}

function backOut(t, c) {
  const u = Math.max(0, Math.min(1, t)) - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

function expoOut(t) {
  if (t >= 1) return 1;
  if (t <= 0) return 0;
  return 1 - Math.pow(2, -10 * t);
}

function cubicAt(t, p1, p2) {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function bezierY(x, x1, y1, x2, y2) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 10; i++) {
    const m = (lo + hi) * 0.5;
    if (cubicAt(m, x1, x2) < x) lo = m;
    else hi = m;
  }
  return cubicAt((lo + hi) * 0.5, y1, y2);
}

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 780px;
  min-width: 0;
  --bg: var(--dp-surface, #ffffff);
  --subtle: var(--dp-surface-subtle, #f4f3ef);
  --ink: var(--dp-ink, #17181a);
  --muted: var(--dp-muted, #6f6e6a);
  --accent: var(--dp-accent, #2558e8);
  --accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --line: var(--dp-line, rgba(23, 24, 26, 0.1));
  --radius: var(--dp-radius, 16px);
  --up: #15803d;
  --down: #b91c1c;
  --flap-top: #f7f6f3;
  --flap-bot: #eceae4;
  --flap-ink: #17181a;
  --flap-hinge: rgba(0, 0, 0, 0.22);
  --shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 8px 22px -12px rgba(0, 0, 0, 0.14);
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --bg: var(--dp-surface, #1a1b1f);
  --subtle: var(--dp-surface-subtle, #25262b);
  --ink: var(--dp-ink, #f2f2ef);
  --muted: var(--dp-muted, #9a9994);
  --accent: var(--dp-accent, #5b8cff);
  --accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --up: #4ade80;
  --down: #f87171;
  --flap-top: #2c2e35;
  --flap-bot: #23252b;
  --flap-ink: #f4f4f1;
  --flap-hinge: rgba(0, 0, 0, 0.58);
  --shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 14px 28px -12px rgba(0, 0, 0, 0.58);
}
*, *::before, *::after { box-sizing: border-box; }
button {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.shell {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 16px;
  box-shadow: var(--shadow);
  container-type: inline-size;
  min-width: 0;
}

/* 顶部统一控制条 */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.btn {
  min-height: 32px;
  padding: 0 10px;
  border-radius: calc(var(--radius) * 0.52);
  border: 1px solid var(--line);
  background: var(--subtle);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 110ms ease-out;
}
.btn:active { transform: scale(0.96); }
.btn.primary {
  background: var(--accent);
  border-color: transparent;
  color: #ffffff;
}

.right-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.delta-pill {
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 4px 9px;
  border-radius: 99px;
  background: var(--subtle);
  color: var(--muted);
  border: 1px solid var(--line);
}
.delta-pill.up { color: var(--up); }
.delta-pill.down { color: var(--down); }

.seg {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  border-radius: calc(var(--radius) * 0.52);
  background: var(--subtle);
  border: 1px solid var(--line);
}
.seg-btn {
  min-height: 26px;
  padding: 0 8px;
  border-radius: calc(var(--radius) * 0.36);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
  transition: background-color 140ms ease-out, color 140ms ease-out;
}
.seg-btn[aria-pressed="true"] {
  background: var(--bg);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

@media (hover: hover) and (pointer: fine) {
  .btn:not(.primary):hover { background: var(--bg); border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); }
  .btn.primary:hover { opacity: 0.9; }
  .seg-btn:not([aria-pressed="true"]):hover { color: var(--ink); }
  .mode-card:hover { border-color: color-mix(in srgb, var(--accent) 42%, var(--line)); }
}

/* 六宫格同屏对照 */
.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.mode-card {
  position: relative;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 14px 12px;
  border-radius: calc(var(--radius) * 0.75);
  border: 1px solid var(--line);
  background: var(--subtle);
  text-align: left;
  transition: border-color 160ms ease-out, transform 120ms ease-out;
}
.mode-card:active { transform: scale(0.985); }

.card-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.card-name {
  font-size: 13px;
  font-weight: 650;
  color: var(--ink);
}
.card-ms {
  font-size: 11px;
  color: var(--accent);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.stage-well {
  min-height: 62px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 6px;
  border-radius: calc(var(--radius) * 0.5);
  background: var(--bg);
  border: 1px solid var(--line);
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  color: var(--muted);
}
.card-scene {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---- 1. 滚轮 Odometer ---- */
.odo-wrap {
  display: inline-flex;
  align-items: center;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.odo-sym {
  display: inline-block;
  color: var(--muted);
  font-weight: 600;
  padding: 0 0.02em;
}
.odo-prefix {
  font-size: 18px;
  margin-right: 3px;
  color: var(--muted);
  font-weight: 600;
}
.odo-slot {
  position: relative;
  display: inline-block;
  height: 1.24em;
  width: 0.64em;
  overflow: clip;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 82%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 18%, #000 82%, transparent 100%);
}
.odo-strip {
  display: flex;
  flex-direction: column;
  align-items: center;
  will-change: transform;
}
.odo-digit {
  height: 1.24em;
  line-height: 1.24em;
  text-align: center;
}

/* ---- 2. 插值递增 Count up ---- */
.count-wrap {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 0 6px;
}
.count-num {
  font-size: 27px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.count-unit {
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
  margin-left: 4px;
}
.count-track {
  width: 100%;
  height: 5px;
  border-radius: 99px;
  background: var(--subtle);
  overflow: hidden;
}
.count-fill {
  height: 100%;
  width: 30%;
  border-radius: 99px;
  background: var(--accent);
}

/* ---- 3. 拆位滑入 Slide ---- */
.slide-well {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 12px;
  border-radius: 9px;
  background: var(--subtle);
  border: 1px solid var(--line);
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.015em;
  font-variant-numeric: tabular-nums;
  overflow: clip;
  transition: width 360ms cubic-bezier(0.4, 0, 0.2, 1);
}
.slide-slot {
  position: relative;
  display: inline-block;
  height: 1.24em;
  min-width: 0.62em;
  text-align: center;
}
.slide-slot.is-sep {
  min-width: 0.28em;
  color: var(--muted);
}
.slide-char {
  display: block;
  height: 1.24em;
  line-height: 1.24em;
}
.slide-char.is-out {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* ---- 4. 弹跳缩放 Pop ---- */
.pop-wrap {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}
.pop-ico-box {
  position: relative;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
}
.pop-svg {
  width: 22px;
  height: 22px;
  display: block;
  overflow: visible;
}
.pop-ring {
  position: absolute;
  inset: 3px;
  pointer-events: none;
  opacity: 0;
}
.pop-num {
  font-size: 27px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
  transform-origin: left center;
}

/* ---- 5. 模糊切换 Blur morph ---- */
.morph-box {
  position: relative;
  display: inline-grid;
  place-items: center;
  min-height: 36px;
  padding: 2px 10px;
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 25px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  transition: width 440ms cubic-bezier(0.4, 0, 0.2, 1);
}
.morph-layer {
  grid-area: 1 / 1;
  white-space: nowrap;
  will-change: transform, opacity, filter;
}

/* ---- 6. 翻牌 Flip ---- */
.flip-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.flip-card {
  position: relative;
  width: 30px;
  height: 44px;
  perspective: 300px;
  font-family: ui-monospace, "SF Mono", "Geist Mono", monospace;
  font-size: 24px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  color: var(--flap-ink);
}
/* 底部叠叶厚度感 */
.flip-card::before,
.flip-card::after {
  content: "";
  position: absolute;
  left: 2px;
  right: 2px;
  bottom: -2px;
  height: 4px;
  border-radius: 0 0 5px 5px;
  background: var(--flap-bot);
  border: 1px solid var(--line);
  border-top: 0;
  z-index: 0;
}
.flip-card::after {
  left: 4px;
  right: 4px;
  bottom: -4px;
  opacity: 0.65;
}
.flip-half {
  position: absolute;
  left: 0;
  right: 0;
  height: 50%;
  overflow: hidden;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  z-index: 1;
}
.flip-half span {
  position: absolute;
  left: 0;
  right: 0;
  height: 44px;
  line-height: 44px;
  text-align: center;
  display: block;
}
.flip-top {
  top: 0;
  border-radius: 6px 6px 1px 1px;
  background: var(--flap-top);
  border: 1px solid var(--line);
  border-bottom: 0;
  transform-origin: center bottom;
}
.flip-top span { top: 0; }
.flip-bot {
  bottom: 0;
  border-radius: 1px 1px 6px 6px;
  background: var(--flap-bot);
  border: 1px solid var(--line);
  border-top: 0;
  transform-origin: center top;
}
.flip-bot span { bottom: 0; }

.flip-flap-top { z-index: 3; }
.flip-flap-bot { z-index: 4; transform: rotateX(90deg); }

.flip-shade {
  position: absolute;
  inset: 0;
  background: #000000;
  opacity: 0;
  pointer-events: none;
}
.flip-hinge {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1.5px;
  margin-top: -0.75px;
  background: var(--flap-hinge);
  z-index: 6;
  pointer-events: none;
}
.flip-hinge::before,
.flip-hinge::after {
  content: "";
  position: absolute;
  top: -1.5px;
  width: 3px;
  height: 4.5px;
  border-radius: 1px;
  background: var(--flap-hinge);
}
.flip-hinge::before { left: 1px; }
.flip-hinge::after { right: 1px; }

.foot-note {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  font-size: 11.5px;
  color: var(--muted);
}
.foot-note code {
  font-family: ui-monospace, "SF Mono", "Geist Mono", monospace;
  font-size: 11px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--subtle);
  color: var(--ink);
}
.rm-badge {
  display: none;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 99px;
  background: var(--accent-soft);
  color: var(--accent);
}
:host([reduced-motion]) .rm-badge { display: inline-flex; }
@media (prefers-reduced-motion: reduce) {
  .rm-badge { display: inline-flex; }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@container (max-width: 660px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-width: 420px) {
  .shell { padding: 12px; }
  .grid { grid-template-columns: minmax(0, 1fr); }
  .btn { padding: 0 8px; font-size: 12px; }
}
`;

class DpNumberTransitions extends HTMLElement {
  static observedAttributes = ["value", "speed", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._value = 1248;
    this._speed = 1;
    this._mounted = false;
    this._raf = 0;

    // 6 种独立动画状态（均由单 rAF 循环推进，可随时无缝打断）
    this._odo = { active: false, start: 0, dir: 1, slots: [] };
    this._count = { active: false, start: 0, from: 1248, cur: 1248, to: 1248 };
    this._slide = { active: false, start: 0, dir: 1, fromStr: "1,248", toStr: "1,248" };
    this._pop = { active: false, start: 0, dir: 1, liked: true };
    this._morph = { active: false, start: 0, fromStr: "1,248", toStr: "1,248" };
    this._flip = { active: false, start: 0, digits: [] };

    this._onVisibility = () => {
      if (document.hidden && this._raf) {
        this._snapAll();
      }
    };
  }

  connectedCallback() {
    if (!this._mounted) {
      const attrVal = Number(this.getAttribute("value"));
      if (Number.isFinite(attrVal) && attrVal >= 0) this._value = Math.round(attrVal);
      const attrSpd = Number(this.getAttribute("speed"));
      if (attrSpd === 0.5 || attrSpd === 1) this._speed = attrSpd;

      this._count.from = this._count.cur = this._count.to = this._value;
      this._slide.fromStr = this._slide.toStr = formatStd(this._value);
      this._morph.fromStr = this._morph.toStr = formatMorph(this._value);
      this._renderShell();
      this._initStaticVisuals();
      this._mounted = true;
    }
    document.addEventListener("visibilitychange", this._onVisibility);
  }

  disconnectedCallback() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    document.removeEventListener("visibilitychange", this._onVisibility);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._mounted) return;
    if (name === "value") {
      const n = Number(newVal);
      if (Number.isFinite(n) && n >= 0 && Math.round(n) !== this._value) {
        this.setValue(Math.round(n));
      }
    } else if (name === "speed") {
      const s = Number(newVal);
      if (s === 1 || s === 0.5) {
        this._speed = s;
        this._syncSpeedUI();
      }
    } else if (name === "reduced-motion") {
      if (this._isReduced) this._snapAll();
    }
  }

  get _isReduced() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _renderShell() {
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <div class="toolbar">
          <div class="actions" role="group" aria-label="调整数值">
            <button class="btn" type="button" data-step="-100">−100</button>
            <button class="btn" type="button" data-step="-1">−1</button>
            <button class="btn" type="button" data-step="1">+1</button>
            <button class="btn" type="button" data-step="100">+100</button>
            <button class="btn" type="button" id="btnFormat" title="在千分位与紧凑缩写间切换">跨格式</button>
            <button class="btn primary" type="button" id="btnRandom">随机数值</button>
          </div>
          <div class="right-bar">
            <span class="delta-pill" id="deltaPill">当前 ${formatStd(this._value)}</span>
            <div class="seg" role="group" aria-label="播放速度">
              <button class="seg-btn" type="button" data-speed="1" aria-pressed="${this._speed === 1}">1×</button>
              <button class="seg-btn" type="button" data-speed="0.5" aria-pressed="${this._speed === 0.5}">0.5×</button>
            </div>
          </div>
        </div>

        <div class="grid">
          <button class="mode-card" type="button" data-card="odo" aria-label="滚轮动效，点击单独演示">
            <div class="card-top">
              <span class="card-name">1. 滚轮 Odometer</span>
              <span class="card-ms">700ms</span>
            </div>
            <div class="stage-well" aria-hidden="true">
              <div class="odo-wrap" id="odoRoot"></div>
            </div>
            <div class="card-foot">
              <span class="card-scene">余额 · 实时总额</span>
              <span>back-out</span>
            </div>
          </button>

          <button class="mode-card" type="button" data-card="count" aria-label="插值递增动效，点击单独演示">
            <div class="card-top">
              <span class="card-name">2. 插值递增 Count up</span>
              <span class="card-ms">1200ms</span>
            </div>
            <div class="stage-well" aria-hidden="true">
              <div class="count-wrap">
                <div><span class="count-num" id="countNum"></span><span class="count-unit">次</span></div>
                <div class="count-track"><div class="count-fill" id="countFill"></div></div>
              </div>
            </div>
            <div class="card-foot">
              <span class="card-scene">报表汇总 · 切周期</span>
              <span>expo-out</span>
            </div>
          </button>

          <button class="mode-card" type="button" data-card="slide" aria-label="拆位滑入动效，点击单独演示">
            <div class="card-top">
              <span class="card-name">3. 拆位滑入 Slide</span>
              <span class="card-ms">380ms</span>
            </div>
            <div class="stage-well" aria-hidden="true">
              <div class="slide-well" id="slideRoot" data-dp-clip-ok="1"></div>
            </div>
            <div class="card-foot">
              <span class="card-scene">步进数量 · 席位</span>
              <span>2px 轻模糊</span>
            </div>
          </button>

          <button class="mode-card" type="button" data-card="pop" aria-label="弹跳缩放动效，点击单独演示">
            <div class="card-top">
              <span class="card-name">4. 弹跳缩放 Pop</span>
              <span class="card-ms">420ms</span>
            </div>
            <div class="stage-well" aria-hidden="true">
              <div class="pop-wrap">
                <span class="pop-ico-box">
                  <svg class="pop-ring" id="popRing" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round">
                    <path d="M12 20.5s-7.5-4.8-9.2-9.2C1.6 8.2 3.5 5 6.8 5c2 0 3.6 1.1 5.2 2.9C13.6 6.1 15.2 5 17.2 5c3.3 0 5.2 3.2 4 6.3-1.7 4.4-9.2 9.2-9.2 9.2z"/>
                  </svg>
                  <svg class="pop-svg" id="popIco" viewBox="0 0 24 24" fill="var(--accent)" stroke="var(--accent)" stroke-width="1.8" stroke-linejoin="round">
                    <path d="M12 20.5s-7.5-4.8-9.2-9.2C1.6 8.2 3.5 5 6.8 5c2 0 3.6 1.1 5.2 2.9C13.6 6.1 15.2 5 17.2 5c3.3 0 5.2 3.2 4 6.3-1.7 4.4-9.2 9.2-9.2 9.2z"/>
                  </svg>
                </span>
                <span class="pop-num" id="popNum"></span>
              </div>
            </div>
            <div class="card-foot">
              <span class="card-scene">点赞 · 即时投票</span>
              <span>阻尼余弦</span>
            </div>
          </button>

          <button class="mode-card" type="button" data-card="morph" aria-label="模糊切换动效，点击单独演示">
            <div class="card-top">
              <span class="card-name">5. 模糊切换 Blur morph</span>
              <span class="card-ms">460ms</span>
            </div>
            <div class="stage-well" aria-hidden="true">
              <div class="morph-box" id="morphBox">
                <span class="morph-layer" id="morphOut"></span>
                <span class="morph-layer" id="morphIn"></span>
              </div>
            </div>
            <div class="card-foot">
              <span class="card-scene">跨格式 · 9,980→10.4K</span>
              <span>6px 柔焦</span>
            </div>
          </button>

          <button class="mode-card" type="button" data-card="flip" aria-label="翻牌动效，点击单独演示">
            <div class="card-top">
              <span class="card-name">6. 翻牌 Flip</span>
              <span class="card-ms">560ms</span>
            </div>
            <div class="stage-well" aria-hidden="true">
              <div class="flip-group" id="flipRoot"></div>
            </div>
            <div class="card-foot">
              <span class="card-scene">大号倒计时 · 机械牌</span>
              <span>300px 透视</span>
            </div>
          </button>
        </div>

        <div class="foot-note">
          <span>全程启用 <code>tabular-nums</code> 防横向抖动，点击单卡可局部再播一次。</span>
          <span class="rm-badge">减弱动效 · 直接落定</span>
        </div>
        <div class="sr-only" aria-live="polite" id="liveRegion"></div>
      </div>
    `;

    const root = this.shadowRoot;
    root.querySelectorAll("[data-step]").forEach((btn) => {
      btn.addEventListener("click", () => this.step(Number(btn.dataset.step)));
    });
    root.getElementById("btnFormat").addEventListener("click", () => {
      const next = this._value >= 10000 ? 9980 : 10420;
      this.setValue(next);
    });
    root.getElementById("btnRandom").addEventListener("click", () => this.randomize());

    root.querySelectorAll("[data-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = Number(btn.dataset.speed);
        if (s === this._speed) return;
        this._speed = s;
        this.setAttribute("speed", String(s));
        this._syncSpeedUI();
      });
    });

    root.querySelectorAll("[data-card]").forEach((card) => {
      card.addEventListener("click", () => this._demoSingle(card.dataset.card));
    });
  }

  _syncSpeedUI() {
    this.shadowRoot.querySelectorAll("[data-speed]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === this._speed));
    });
  }

  _initStaticVisuals() {
    const str = formatStd(this._value);
    this._renderOdoStatic(str);
    this._renderCountFrame(this._value);
    this._renderSlideStatic(str);
    this._renderPopStatic(this._value, true);
    this._renderMorphStatic(formatMorph(this._value));
    this._renderFlipStatic(this._flipStr(this._value));
  }

  _flipStr(n) {
    const v = Math.max(0, Math.min(99999, Math.round(n)));
    return String(v).padStart(v >= 10000 ? 5 : 4, "0");
  }

  setValue(nextVal) {
    const clamped = Math.max(0, Math.min(99999, Math.round(nextVal)));
    if (clamped === this._value) return;
    const prev = this._value;
    const diff = clamped - prev;
    const dir = diff > 0 ? 1 : -1;
    this._value = clamped;
    this.setAttribute("value", String(clamped));

    const pill = this.shadowRoot.getElementById("deltaPill");
    pill.textContent = `${dir > 0 ? "↑ +" : "↓ −"}${formatStd(Math.abs(diff))} → ${formatStd(clamped)}`;
    pill.classList.toggle("up", dir > 0);
    pill.classList.toggle("down", dir < 0);

    this._announce(`数值${dir > 0 ? "增加" : "减少"}至 ${formatStd(clamped)}`);
    this.dispatchEvent(new CustomEvent("dp-change", { detail: { value: clamped, previous: prev, delta: diff }, bubbles: true }));

    if (this._isReduced || document.hidden) {
      this._snapAll();
      return;
    }

    const now = performance.now();
    this._startOdo(prev, clamped, dir, now);
    this._startCount(clamped, now);
    this._startSlide(formatStd(prev), formatStd(clamped), dir, now);
    this._startPop(clamped, dir, now);
    this._startMorph(formatMorph(prev), formatMorph(clamped), now);
    this._startFlip(this._flipStr(prev), this._flipStr(clamped), now);
    this._ensureLoop();
  }

  step(delta) {
    this.setValue(Math.max(0, this._value + delta));
  }

  randomize() {
    const pools = [482, 996, 1284, 3750, 8420, 9985, 10640, 24800, 56300];
    const choices = pools.filter((v) => Math.abs(v - this._value) > 120);
    const pick = choices[Math.floor(Math.random() * choices.length)] ?? 4280;
    const jitter = Math.floor(Math.random() * 89) - 44;
    this.setValue(Math.max(12, pick + jitter));
  }

  replay() {
    const target = this._value;
    const prev = target >= 10000 ? 9964 : Math.max(0, target - 137);
    if (this._isReduced || document.hidden) {
      this._snapAll();
      return;
    }
    const now = performance.now();
    this._count.cur = prev;
    this._startOdo(prev, target, 1, now);
    this._startCount(target, now);
    this._startSlide(formatStd(prev), formatStd(target), 1, now);
    this._startPop(target, 1, now);
    this._startMorph(formatMorph(prev), formatMorph(target), now);
    this._startFlip(this._flipStr(prev), this._flipStr(target), now);
    this._ensureLoop();
  }

  _demoSingle(mode) {
    const target = this._value;
    const prev = mode === "morph"
      ? (target >= 10000 ? 9980 : 10420)
      : Math.max(0, target - (mode === "slide" || mode === "pop" ? 1 : 47));
    if (this._isReduced) {
      this._snapAll();
      return;
    }
    const now = performance.now();
    if (mode === "odo") this._startOdo(prev, target, 1, now);
    else if (mode === "count") { this._count.cur = prev; this._startCount(target, now); }
    else if (mode === "slide") this._startSlide(formatStd(prev), formatStd(target), 1, now);
    else if (mode === "pop") this._startPop(target, 1, now);
    else if (mode === "morph") this._startMorph(formatMorph(prev), formatMorph(target), now);
    else if (mode === "flip") this._startFlip(this._flipStr(prev), this._flipStr(target), now);
    this._ensureLoop();
  }

  _snapAll() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._odo.active = false;
    this._count.active = false;
    this._count.cur = this._count.to = this._value;
    this._slide.active = false;
    this._pop.active = false;
    this._morph.active = false;
    this._flip.active = false;
    this._initStaticVisuals();
  }

  /* -------- 1. 滚轮 Odometer -------- */
  _buildOdoDom(parts) {
    const root = this.shadowRoot.getElementById("odoRoot");
    let html = `<span class="odo-prefix">¥</span>`;
    let digitIdx = 0;
    const totalDigits = parts.filter((p) => p.type === "digit").length;
    for (const p of parts) {
      if (p.type === "sep") {
        html += `<span class="odo-sym">${p.ch}</span>`;
      } else {
        const place = totalDigits - 1 - digitIdx;
        digitIdx++;
        let col = "";
        for (let i = 0; i < 20; i++) col += `<span class="odo-digit">${i % 10}</span>`;
        html += `<span class="odo-slot" data-place="${place}" data-dp-clip-ok="1"><span class="odo-strip">${col}</span></span>`;
      }
    }
    root.innerHTML = html;
  }

  _parseDigits(str) {
    return [...str].map((ch) => (ch >= "0" && ch <= "9" ? { type: "digit", ch, num: Number(ch) } : { type: "sep", ch }));
  }

  _renderOdoStatic(str) {
    const parts = this._parseDigits(str);
    this._buildOdoDom(parts);
    const root = this.shadowRoot.getElementById("odoRoot");
    const slots = [...root.querySelectorAll(".odo-slot")];
    const digits = parts.filter((p) => p.type === "digit");
    this._odo.slots = slots.map((slot, i) => {
      const num = digits[i].num;
      const strip = slot.querySelector(".odo-strip");
      strip.style.transform = `translate3d(0, ${-num * 1.24}em, 0)`;
      return { place: Number(slot.dataset.place), strip, from: num, to: num, cur: num, delay: 0 };
    });
  }

  _startOdo(prev, next, dir, now) {
    const prevMap = new Map();
    for (const s of this._odo.slots) {
      prevMap.set(s.place, ((s.cur % 10) + 10) % 10);
    }
    const prevDigits = [...formatStd(prev)].filter((c) => c >= "0" && c <= "9");
    if (!prevMap.size) {
      prevDigits.forEach((c, idx) => prevMap.set(prevDigits.length - 1 - idx, Number(c)));
    }

    const parts = this._parseDigits(formatStd(next));
    this._buildOdoDom(parts);
    const root = this.shadowRoot.getElementById("odoRoot");
    const domSlots = [...root.querySelectorAll(".odo-slot")];
    const nextDigits = parts.filter((p) => p.type === "digit");

    this._odo = {
      active: true,
      start: now,
      dir,
      slots: domSlots.map((slot, i) => {
        const place = Number(slot.dataset.place);
        const strip = slot.querySelector(".odo-strip");
        const targetDigit = nextDigits[i].num;
        const startDigit = prevMap.has(place) ? prevMap.get(place) : 0;

        let from = startDigit;
        let to = targetDigit;
        if (Math.abs(targetDigit - Math.round(startDigit)) > 0.001) {
          if (dir > 0) {
            from = startDigit;
            to = targetDigit >= startDigit ? targetDigit : targetDigit + 10;
          } else {
            from = startDigit + 10;
            to = targetDigit <= startDigit ? targetDigit + 10 : targetDigit;
          }
        }
        strip.style.transform = `translate3d(0, ${-from * 1.24}em, 0)`;
        return { place, strip, from, to, cur: from, delay: place * 45 };
      }),
    };
  }

  _tickOdo(now) {
    if (!this._odo.active) return false;
    const scale = 1 / this._speed;
    const dur = 700 * scale;
    let anyRunning = false;
    for (const s of this._odo.slots) {
      const elapsed = now - this._odo.start - s.delay * scale;
      if (elapsed <= 0) {
        anyRunning = true;
        continue;
      }
      const t = Math.min(1, elapsed / dur);
      const p = t >= 1 ? 1 : backOut(t, 0.66);
      const cur = s.from + (s.to - s.from) * p;
      s.cur = cur;
      s.strip.style.transform = `translate3d(0, ${-cur * 1.24}em, 0)`;
      if (t < 1) anyRunning = true;
    }
    if (!anyRunning) this._odo.active = false;
    return anyRunning;
  }

  /* -------- 2. 插值递增 Count up -------- */
  _renderCountFrame(val) {
    this.shadowRoot.getElementById("countNum").textContent = formatStd(val);
    const pct = Math.min(100, Math.max(8, (Math.log10(Math.max(10, val)) / 5) * 100));
    this.shadowRoot.getElementById("countFill").style.width = `${pct.toFixed(1)}%`;
  }

  _startCount(next, now) {
    this._count = {
      active: true,
      start: now,
      from: this._count.cur,
      cur: this._count.cur,
      to: next,
    };
  }

  _tickCount(now) {
    if (!this._count.active) return false;
    const dur = 1200 / this._speed;
    const t = Math.min(1, (now - this._count.start) / dur);
    const p = expoOut(t);
    const cur = this._count.from + (this._count.to - this._count.from) * p;
    this._count.cur = cur;
    this._renderCountFrame(cur);
    if (t >= 1) {
      this._count.active = false;
      return false;
    }
    return true;
  }

  /* -------- 3. 拆位滑入 Slide -------- */
  _renderSlideStatic(str) {
    const root = this.shadowRoot.getElementById("slideRoot");
    root.innerHTML = [...str]
      .map((ch) =>
        ch >= "0" && ch <= "9"
          ? `<span class="slide-slot"><span class="slide-char">${ch}</span></span>`
          : `<span class="slide-slot is-sep"><span class="slide-char">${ch}</span></span>`
      )
      .join("");
  }

  _startSlide(fromStr, toStr, dir, now) {
    const root = this.shadowRoot.getElementById("slideRoot");
    const maxLen = Math.max(fromStr.length, toStr.length);
    const padFrom = fromStr.padStart(maxLen, " ");
    const padTo = toStr.padStart(maxLen, " ");
    const slots = [];
    let html = "";
    for (let i = 0; i < maxLen; i++) {
      const a = padFrom[i];
      const b = padTo[i];
      if (b === " ") continue;
      const isSep = !(b >= "0" && b <= "9");
      const changed = a !== b && !isSep;
      if (changed) {
        html += `<span class="slide-slot" data-anim="1"><span class="slide-char is-out">${a === " " ? "" : a}</span><span class="slide-char is-in">${b}</span></span>`;
      } else {
        html += `<span class="slide-slot${isSep ? " is-sep" : ""}"><span class="slide-char">${b}</span></span>`;
      }
    }
    root.innerHTML = html;
    root.querySelectorAll('[data-anim="1"]').forEach((el) => {
      slots.push({
        outEl: el.querySelector(".is-out"),
        inEl: el.querySelector(".is-in"),
      });
    });
    this._slide = { active: slots.length > 0, start: now, dir, slots };
  }

  _tickSlide(now) {
    if (!this._slide.active) return false;
    const dur = 380 / this._speed;
    const t = Math.min(1, (now - this._slide.start) / dur);
    const p = bezierY(t, 0.4, 0, 0.2, 1);
    const outOp = Math.max(0, 1 - t / 0.6);
    const inOp = Math.max(0, Math.min(1, (t - 0.2) / 0.6));
    const blurPx = (2 * Math.sin(Math.PI * t)).toFixed(2);
    const dir = this._slide.dir;
    const outY = (-dir * 70 * p).toFixed(1);
    const inY = (dir * 70 * (1 - p)).toFixed(1);

    for (const s of this._slide.slots) {
      s.outEl.style.transform = `translate3d(0, ${outY}%, 0)`;
      s.outEl.style.opacity = String(outOp);
      s.outEl.style.filter = t < 0.6 ? `blur(${blurPx}px)` : "none";
      s.inEl.style.transform = `translate3d(0, ${inY}%, 0)`;
      s.inEl.style.opacity = String(inOp);
      s.inEl.style.filter = t < 1 ? `blur(${blurPx}px)` : "none";
    }
    if (t >= 1) {
      this._slide.active = false;
      this._renderSlideStatic(formatStd(this._value));
      return false;
    }
    return true;
  }

  /* -------- 4. 弹跳缩放 Pop -------- */
  _renderPopStatic(val, filled) {
    const ico = this.shadowRoot.getElementById("popIco");
    const ring = this.shadowRoot.getElementById("popRing");
    const num = this.shadowRoot.getElementById("popNum");
    num.textContent = formatStd(val);
    num.style.transform = "scale(1)";
    ico.style.transform = "scale(1)";
    ico.setAttribute("fill", filled ? "var(--accent)" : "none");
    ring.style.opacity = "0";
    ring.style.transform = "scale(1)";
  }

  _startPop(next, dir, now) {
    const filled = dir > 0;
    const ico = this.shadowRoot.getElementById("popIco");
    ico.setAttribute("fill", filled ? "var(--accent)" : "none");
    this.shadowRoot.getElementById("popNum").textContent = formatStd(next);
    this._pop = { active: true, start: now, dir, filled };
  }

  _tickPop(now) {
    if (!this._pop.active) return false;
    const elapsed = now - this._pop.start;
    const mainDur = 420 / this._speed;
    const ringDur = 600 / this._speed;
    const t = Math.min(1, elapsed / mainDur);
    const tRing = Math.min(1, elapsed / ringDur);

    let s = 1;
    if (t <= 0.3) {
      const e = bezierY(t / 0.3, 0, 0, 0.2, 1);
      s = 1 + 0.3 * e;
    } else if (t < 1) {
      const u = (t - 0.3) / 0.7;
      s = 1 + 0.3 * (1 - u) * Math.cos(1.25 * Math.PI * u);
    }
    const sNum = 1 + (s - 1) * 0.7;

    const ico = this.shadowRoot.getElementById("popIco");
    const num = this.shadowRoot.getElementById("popNum");
    const ring = this.shadowRoot.getElementById("popRing");
    ico.style.transform = `scale(${s.toFixed(4)})`;
    num.style.transform = `scale(${sNum.toFixed(4)})`;

    if (this._pop.filled && tRing < 1) {
      const er = bezierY(tRing, 0, 0, 0.2, 1);
      const rScale = 1 + 1.1 * er;
      const rOp = Math.max(0, 1 - er * er);
      const sw = 2 - er;
      ring.style.transform = `scale(${rScale.toFixed(3)})`;
      ring.style.opacity = rOp.toFixed(3);
      ring.setAttribute("stroke-width", sw.toFixed(2));
    } else {
      ring.style.opacity = "0";
    }

    if (t >= 1 && (!this._pop.filled || tRing >= 1)) {
      this._pop.active = false;
      this._renderPopStatic(this._value, this._pop.filled);
      return false;
    }
    return true;
  }

  /* -------- 5. 模糊切换 Blur morph -------- */
  _renderMorphStatic(str) {
    const outEl = this.shadowRoot.getElementById("morphOut");
    const inEl = this.shadowRoot.getElementById("morphIn");
    outEl.textContent = "";
    outEl.style.opacity = "0";
    outEl.style.filter = "none";
    outEl.style.transform = "scale(1)";
    inEl.textContent = str;
    inEl.style.opacity = "1";
    inEl.style.filter = "none";
    inEl.style.transform = "scale(1)";
  }

  _startMorph(fromStr, toStr, now) {
    const outEl = this.shadowRoot.getElementById("morphOut");
    const inEl = this.shadowRoot.getElementById("morphIn");
    outEl.textContent = fromStr;
    inEl.textContent = toStr;
    this._morph = { active: true, start: now, fromStr, toStr };
  }

  _tickMorph(now) {
    if (!this._morph.active) return false;
    const dur = 460 / this._speed;
    const t = Math.min(1, (now - this._morph.start) / dur);
    const outEl = this.shadowRoot.getElementById("morphOut");
    const inEl = this.shadowRoot.getElementById("morphIn");

    // 前 2/3 旧值淡出、模糊至 6px、缩至 0.94
    const pOut = bezierY(Math.min(1, t / (2 / 3)), 0, 0, 0.2, 1);
    outEl.style.opacity = String(Math.max(0, 1 - pOut));
    outEl.style.filter = `blur(${(6 * pOut).toFixed(2)}px)`;
    outEl.style.transform = `scale(${(1 - 0.06 * pOut).toFixed(4)})`;

    // 后 2/3（重叠 50%）新值从 6px 与 1.06 锐化落位
    const tIn = Math.max(0, Math.min(1, (t - 1 / 3) / (2 / 3)));
    const pIn = bezierY(tIn, 0, 0, 0.2, 1);
    inEl.style.opacity = String(pIn);
    inEl.style.filter = tIn < 1 ? `blur(${(6 * (1 - pIn)).toFixed(2)}px)` : "none";
    inEl.style.transform = `scale(${(1.06 - 0.06 * pIn).toFixed(4)})`;

    if (t >= 1) {
      this._morph.active = false;
      this._renderMorphStatic(this._morph.toStr);
      return false;
    }
    return true;
  }

  /* -------- 6. 翻牌 Flip -------- */
  _buildFlipCard(oldCh, newCh) {
    return `
      <span class="flip-card" data-dp-clip-ok="1">
        <span class="flip-half flip-top flip-static-top" data-dp-clip-ok="1"><span>${newCh}</span><i class="flip-shade shade-under-top"></i></span>
        <span class="flip-half flip-bot flip-static-bot" data-dp-clip-ok="1"><span>${oldCh}</span><i class="flip-shade shade-under-bot"></i></span>
        <span class="flip-half flip-top flip-flap-top" data-dp-clip-ok="1"><span>${oldCh}</span><i class="flip-shade shade-flap-top"></i></span>
        <span class="flip-half flip-bot flip-flap-bot" data-dp-clip-ok="1"><span>${newCh}</span><i class="flip-shade shade-flap-bot"></i></span>
        <span class="flip-hinge"></span>
      </span>
    `;
  }

  _renderFlipStatic(str) {
    const root = this.shadowRoot.getElementById("flipRoot");
    root.innerHTML = [...str].map((ch) => this._buildFlipCard(ch, ch)).join("");
    root.querySelectorAll(".flip-flap-bot").forEach((el) => {
      el.style.transform = "rotateX(90deg)";
    });
  }

  _startFlip(fromStr, toStr, now) {
    const root = this.shadowRoot.getElementById("flipRoot");
    const len = toStr.length;
    const padFrom = fromStr.padStart(len, "0").slice(-len);
    root.innerHTML = [...toStr].map((ch, i) => this._buildFlipCard(padFrom[i], ch)).join("");
    const cards = [...root.querySelectorAll(".flip-card")];
    const animCards = [];
    for (let i = 0; i < len; i++) {
      if (padFrom[i] === toStr[i]) continue;
      const c = cards[i];
      animCards.push({
        flapTop: c.querySelector(".flip-flap-top"),
        flapBot: c.querySelector(".flip-flap-bot"),
        shadeTop: c.querySelector(".shade-flap-top"),
        shadeUnderTop: c.querySelector(".shade-under-top"),
        shadeUnderBot: c.querySelector(".shade-under-bot"),
        staticBotSpan: c.querySelector(".flip-static-bot span"),
        newCh: toStr[i],
      });
    }
    this._flip = { active: animCards.length > 0, start: now, cards: animCards, toStr };
  }

  _tickFlip(now) {
    if (!this._flip.active) return false;
    const dur = 560 / this._speed;
    const t = Math.min(1, (now - this._flip.start) / dur);

    for (const c of this._flip.cards) {
      if (t <= 0.5) {
        const p1 = bezierY(t * 2, 0.5, 0, 0.85, 0.35);
        c.flapTop.style.transform = `rotateX(${(-90 * p1).toFixed(2)}deg)`;
        c.shadeTop.style.opacity = (0.45 * p1).toFixed(3);
        c.shadeUnderTop.style.opacity = (0.27 * (1 - p1)).toFixed(3);
        c.flapBot.style.transform = "rotateX(90deg)";
        c.shadeUnderBot.style.opacity = "0";
      } else {
        const p2 = backOut((t - 0.5) * 2, 0.45);
        const deg = 90 * (1 - p2);
        c.flapTop.style.transform = "rotateX(-90deg)";
        c.shadeTop.style.opacity = "0.45";
        c.shadeUnderTop.style.opacity = "0";
        c.flapBot.style.transform = `rotateX(${deg.toFixed(2)}deg)`;
        c.shadeUnderBot.style.opacity = Math.min(0.24, 0.225 * Math.max(0, p2)).toFixed(3);
      }
    }

    if (t >= 1) {
      this._flip.active = false;
      this._renderFlipStatic(this._flip.toStr);
      return false;
    }
    return true;
  }

  /* -------- 统一 rAF 引擎 -------- */
  _ensureLoop() {
    if (this._raf) return;
    const step = (now) => {
      const a = this._tickOdo(now);
      const b = this._tickCount(now);
      const c = this._tickSlide(now);
      const d = this._tickPop(now);
      const e = this._tickMorph(now);
      const f = this._tickFlip(now);
      if (a || b || c || d || e || f) {
        this._raf = requestAnimationFrame(step);
      } else {
        this._raf = 0;
      }
    };
    this._raf = requestAnimationFrame(step);
  }

  _announce(msg) {
    const el = this.shadowRoot.getElementById("liveRegion");
    if (!el) return;
    el.textContent = "";
    requestAnimationFrame(() => { el.textContent = msg; });
  }
}

if (!customElements.get("dp-number-transitions")) {
  customElements.define("dp-number-transitions", DpNumberTransitions);
}
export default DpNumberTransitions;
