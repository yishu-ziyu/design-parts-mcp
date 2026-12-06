// dp-slingshot.js — 零依赖原生自定义弹弓蓄力发射组件
// 保留原标本实测物理：过蓄满距离后的橡胶渐增阻尼、体积守恒拉伸变窄、
// 过线释放发射 / 未过线弹性回弹（回弹途中可再次抓住打断）、窗灯/信标就绪仪式，
// 并提供键盘方向键蓄力与回车/空格快捷发射无障碍替代。
//
// 属性：
//   scene:          "dusk" | "studio"      （默认 dusk：暮色窗景；studio：极简画布）
//   theme:          "light" | "dark"       （默认 light）
//   heading:        顶部标题（默认 "寄一封晚安信"）
//   charge:         蓄满距离 40-120（px，默认 72）
//   fire:           发射阈值 0.05-0.6      （默认 0.22）
//   stretch:        纵向弹性拉伸 0-0.5     （默认 0.24）
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：replay()、reset()、launch(power)
// 事件：
//   dp-launch  detail: { power, aimX, aimY, count, method }
//   dp-ready   detail: { ready: true }

const MAX_Y = 118;
const SNAP_K = 460;
const SNAP_C = 28;

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// 橡胶阻尼：超过蓄满距离后按双曲线渐增阻力
function rubber(raw, limit) {
  const d = Math.max(0, raw);
  if (d <= limit) return d;
  const extra = d - limit;
  return limit + (extra * 36 * 0.55) / (36 + 0.55 * extra);
}

// 体积守恒：纵向拉长多少，横向相应收窄
function squashX(s) {
  return 1 / Math.max(0.72, s);
}

// 窗灯点亮过冲脉冲：0 -> 0.38 -> 1.28 -> 1
function pulse(u) {
  if (u <= 0) return 0;
  if (u < 0.34) return (u / 0.34) * 0.38;
  if (u < 0.68) return 0.38 + ((u - 0.34) / 0.34) * 0.9;
  return 1.28 - ((u - 0.68) / 0.32) * 0.28;
}

const STYLE = `
:host {
  display: block;
  width: min(344px, calc(100vw - 40px));
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  /* 默认：暮色窗景（浅色舞台） */
  --_card-bg: radial-gradient(120% 80% at 50% 0%, #263861 0%, #1a2744 60%, #141e36 100%);
  --_card-shadow:
    0 0 0 0.5px rgba(23, 24, 26, 0.16),
    0 2px 4px rgba(14, 22, 42, 0.14),
    0 12px 28px -8px rgba(14, 22, 42, 0.26),
    0 24px 48px -18px rgba(14, 22, 42, 0.30);
  --_ink: #f0e6d2;
  --_heading: rgba(240, 230, 210, 0.88);
  --_muted: rgba(240, 230, 210, 0.56);
  --_accent: #ffe7a8;
  --_accent-glow: rgba(255, 231, 168, 0.55);
  --_band: #f0e6d2;
  --_post: rgba(240, 230, 210, 0.80);
  --_track: rgba(240, 230, 210, 0.16);
  --_mark: rgba(240, 230, 210, 0.58);
  --_focus: rgba(240, 230, 210, 0.92);

  --_target-bg:
    radial-gradient(circle at 38% 32%, #4a5d4a 0 18%, transparent 19%),
    radial-gradient(circle at 62% 58%, #3d4f3a 0 14%, transparent 15%),
    radial-gradient(circle at 50% 50%, #243248 0 62%, #152033 100%);
  --_target-shadow:
    0 16px 32px rgba(8, 14, 28, 0.48),
    inset 0 0 0 1.5px rgba(203, 189, 163, 0.22);
  --_win-radius: 2px;

  --_plane-1: #e0d0b0;
  --_plane-2: #f0e6d2;
  --_plane-3: #d4c4a4;
  --_plane-4: #e4d6bb;
  --_plane-line: #c4b394;
  --_plane-shadow:
    drop-shadow(0 1px 0 #fff8ee)
    drop-shadow(0 5px 0 #cbbda3)
    drop-shadow(0 14px 18px rgba(12, 20, 40, 0.34));
  --_plane-hover-shadow:
    drop-shadow(0 1px 0 #fff8ee)
    drop-shadow(0 5px 0 #cbbda3)
    drop-shadow(0 16px 22px rgba(12, 20, 40, 0.44))
    brightness(1.04);
}

/* 暮色窗景（深色舞台） */
:host([theme="dark"]) {
  --_card-bg: radial-gradient(120% 80% at 50% 0%, #1b2847 0%, #121b31 60%, #0d1424 100%);
  --_card-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.14),
    0 2px 4px rgba(0, 0, 0, 0.36),
    0 14px 30px -8px rgba(0, 0, 0, 0.54),
    0 24px 48px -18px rgba(0, 0, 0, 0.64);
  --_ink: #f4ebd8;
  --_heading: rgba(244, 235, 216, 0.92);
  --_muted: rgba(244, 235, 216, 0.54);
  --_accent: #ffdf8c;
  --_accent-glow: rgba(255, 223, 140, 0.60);
}

/* 极简画布（浅色舞台） */
:host([scene="studio"]) {
  --_card-bg: var(--dp-surface, #ffffff);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
  --_ink: var(--dp-ink, #17181a);
  --_heading: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #8a8a86);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-glow: color-mix(in srgb, var(--dp-accent, #2558e8) 32%, transparent);
  --_band: var(--dp-ink-2, #2d2f34);
  --_post: color-mix(in srgb, var(--dp-ink, #17181a) 58%, transparent);
  --_track: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_mark: color-mix(in srgb, var(--dp-ink, #17181a) 42%, transparent);
  --_focus: var(--dp-accent, #2558e8);

  --_target-bg:
    radial-gradient(circle at 50% 50%, transparent 0 36%, rgba(23, 24, 26, 0.06) 36.5% 37.5%, transparent 38% 66%, rgba(23, 24, 26, 0.07) 66.5% 67.5%, transparent 68%),
    radial-gradient(circle at 50% 42%, #fafaf8 0%, #f1f1ed 100%);
  --_target-shadow:
    0 12px 28px -10px rgba(23, 24, 26, 0.14),
    inset 0 0 0 1px rgba(23, 24, 26, 0.10);
  --_win-radius: 50%;

  --_plane-1: #e4e4e0;
  --_plane-2: #f7f7f5;
  --_plane-3: #d4d4cf;
  --_plane-4: #ebebea;
  --_plane-line: #b4b4ae;
  --_plane-shadow:
    drop-shadow(0 1px 0 #ffffff)
    drop-shadow(0 4px 0 #d5d5d0)
    drop-shadow(0 10px 16px rgba(23, 24, 26, 0.14));
  --_plane-hover-shadow:
    drop-shadow(0 1px 0 #ffffff)
    drop-shadow(0 4px 0 #d5d5d0)
    drop-shadow(0 14px 22px rgba(23, 24, 26, 0.20));
}

/* 极简画布（深色舞台） */
:host([scene="studio"][theme="dark"]) {
  --_card-bg: var(--dp-surface, #1c1d21);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.58);
  --_ink: var(--dp-ink, #f2f2f0);
  --_heading: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-glow: color-mix(in srgb, var(--dp-accent, #5b8cff) 42%, transparent);
  --_band: var(--dp-ink-2, #d4d4ce);
  --_post: color-mix(in srgb, var(--dp-ink, #f2f2f0) 56%, transparent);
  --_track: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_mark: color-mix(in srgb, var(--dp-ink, #f2f2f0) 46%, transparent);
  --_focus: var(--dp-accent, #5b8cff);

  --_target-bg:
    radial-gradient(circle at 50% 50%, transparent 0 36%, rgba(255, 255, 255, 0.08) 36.5% 37.5%, transparent 38% 66%, rgba(255, 255, 255, 0.09) 66.5% 67.5%, transparent 68%),
    radial-gradient(circle at 50% 40%, #26282e 0%, #1f2126 100%);
  --_target-shadow:
    0 14px 32px -8px rgba(0, 0, 0, 0.52),
    inset 0 0 0 1px rgba(255, 255, 255, 0.12);
  --_win-radius: 50%;

  --_plane-1: #d4d4ce;
  --_plane-2: #eeeeea;
  --_plane-3: #b8b8b2;
  --_plane-4: #dcdcd7;
  --_plane-line: #8f8f88;
  --_plane-shadow:
    drop-shadow(0 1px 0 rgba(255, 255, 255, 0.55))
    drop-shadow(0 4px 0 #7a7a74)
    drop-shadow(0 14px 20px rgba(0, 0, 0, 0.46));
  --_plane-hover-shadow:
    drop-shadow(0 1px 0 rgba(255, 255, 255, 0.65))
    drop-shadow(0 4px 0 #7a7a74)
    drop-shadow(0 18px 26px rgba(0, 0, 0, 0.56))
    brightness(1.04);
}

* { box-sizing: border-box; }

.card {
  position: relative;
  width: 100%;
  height: 472px;
  border-radius: var(--ss-radius, var(--dp-radius, 20px));
  overflow: hidden;
  background: var(--_card-bg);
  box-shadow: var(--_card-shadow);
  color: var(--_ink);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  user-select: none;
  -webkit-user-select: none;
  -webkit-font-smoothing: antialiased;
  display: flex;
  flex-direction: column;
}

.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 18px 20px 8px;
  font-size: 12px;
  color: var(--_muted);
}

.top b {
  font-weight: 550;
  color: var(--_heading);
  font-size: 14px;
  letter-spacing: -0.01em;
}

.sent {
  font-family: "Geist Mono", ui-monospace, monospace;
  font-variant-numeric: tabular-nums;
}

.stage {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 6px;
}

.target {
  position: relative;
  width: 124px;
  height: 124px;
  border-radius: 50%;
  flex: none;
  background: var(--_target-bg);
  box-shadow: var(--_target-shadow);
  will-change: transform;
}

.win {
  position: absolute;
  width: 11px;
  height: 11px;
  margin: -5.5px 0 0 -5.5px;
  border-radius: var(--_win-radius);
  opacity: 0;
  transform: scale(0.4);
}

.well {
  position: relative;
  width: 240px;
  height: 224px;
  margin-top: 10px;
  touch-action: none;
  flex: none;
}

.well svg.rig {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.post {
  fill: var(--_post);
}

.band {
  fill: none;
  stroke: var(--_band);
  stroke-linecap: round;
}

.craft {
  position: absolute;
  left: 50%;
  top: 8px;
  width: 56px;
  height: 64px;
  margin-left: -28px;
  border: 0;
  padding: 0;
  background: none;
  cursor: grab;
  touch-action: none;
  will-change: transform;
  border-radius: 12px;
  -webkit-tap-highlight-color: transparent;
}
.craft:active { cursor: grabbing; }
.craft[aria-disabled="true"] { cursor: default; }
.craft:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 4px;
}

.craft svg {
  width: 100%;
  height: 100%;
  display: block;
  filter: var(--_plane-shadow);
  transition: filter 180ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .craft:not([aria-disabled="true"]):hover svg {
    filter: var(--_plane-hover-shadow);
  }
}

.p-1 { fill: var(--_plane-1); }
.p-2 { fill: var(--_plane-2); }
.p-3 { fill: var(--_plane-3); }
.p-4 { fill: var(--_plane-4); }
.p-line { fill: none; stroke: var(--_plane-line); }

.footer {
  padding: 6px 20px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.power {
  position: relative;
  width: 128px;
  height: 4px;
  border-radius: 999px;
  background: var(--_track);
  overflow: hidden;
}

.power i {
  display: block;
  height: 100%;
  width: 100%;
  background: var(--_accent);
  transform: scaleX(0);
  transform-origin: 0 50%;
}

.power .mark {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1.5px;
  background: var(--_mark);
}

.hint {
  margin: 0;
  text-align: center;
  font-size: 13px;
  line-height: 18px;
  color: var(--_muted);
  transition: color 180ms var(--_ease-out);
}
.hint.hot {
  color: var(--_accent);
}

:host([reduced-motion]) .craft svg,
:host([reduced-motion]) .hint {
  transition: none !important;
}
@media (prefers-reduced-motion: reduce) {
  .craft svg,
  .hint {
    transition: none !important;
  }
}
`;

export class DpSlingshot extends HTMLElement {
  static observedAttributes = [
    "scene",
    "theme",
    "heading",
    "charge",
    "fire",
    "stretch",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._ready = false;
    this._thrown = false;
    this._sent = 0;
    this._sling = { x: 0, y: 0, p: 0 };
    this._vel = { x: 0, y: 0 };
    this._drag = null;
    this._kbRaw = 0;
    this._timers = [];
    this._rafs = new Set();
    this._animStop = () => {};
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <article class="card" part="card">
        <header class="top" part="header">
          <b class="heading" part="heading">确认发送</b>
          <span class="sent" part="counter">已发 0</span>
        </header>
        <div class="stage" part="stage">
          <div class="target" part="target" aria-hidden="true">
            <span class="win" style="left:28%;top:34%"></span>
            <span class="win" style="left:62%;top:28%"></span>
            <span class="win" style="left:74%;top:52%"></span>
            <span class="win" style="left:48%;top:62%"></span>
            <span class="win" style="left:32%;top:58%"></span>
            <span class="win" style="left:58%;top:78%"></span>
          </div>
          <div class="well" part="well">
            <svg class="rig" viewBox="0 0 240 224" aria-hidden="true">
              <circle class="post" cx="78" cy="30" r="3.8"/>
              <circle class="post" cx="162" cy="30" r="3.8"/>
              <path class="band band-l" d="M 78 30 Q 99 30 120 40"/>
              <path class="band band-r" d="M 162 30 Q 141 30 120 40"/>
            </svg>
            <button
              class="craft"
              part="craft"
              type="button"
              aria-disabled="true"
              aria-label="纸飞机发射器。向下拉过刻度线松手发射；键盘可按空格或回车快捷发射，或用下箭头蓄力"
            >
              <svg viewBox="0 0 100 96" aria-hidden="true">
                <path class="p-1" d="M50 8 L90 62 L62 58 Z"/>
                <path class="p-2" d="M50 8 L10 62 L38 58 Z"/>
                <path class="p-3" d="M50 8 L62 58 L70 90 L50 68 Z"/>
                <path class="p-4" d="M50 8 L38 58 L30 90 L50 68 Z"/>
                <path class="p-line" d="M38 58 L50 68 L62 58" stroke-width="1.05"/>
                <path class="p-line" d="M50 8 L50 68" stroke-width="1.45"/>
              </svg>
            </button>
          </div>
        </div>
        <footer class="footer" part="footer">
          <div class="power" part="power" aria-hidden="true">
            <i class="power-fill"></i>
            <span class="mark"></span>
          </div>
          <p class="hint" part="hint" aria-live="polite">目标信标就绪中…</p>
        </footer>
      </article>
    `;

    this._headingEl = root.querySelector(".heading");
    this._sentEl = root.querySelector(".sent");
    this._targetEl = root.querySelector(".target");
    this._wins = [...root.querySelectorAll(".win")];
    this._wellEl = root.querySelector(".well");
    this._bandL = root.querySelector(".band-l");
    this._bandR = root.querySelector(".band-r");
    this._craftEl = root.querySelector(".craft");
    this._powerFill = root.querySelector(".power-fill");
    this._markEl = root.querySelector(".mark");
    this._hintEl = root.querySelector(".hint");

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get _charge() {
    const v = parseFloat(this.getAttribute("charge"));
    return clamp(Number.isFinite(v) ? v : 72, 30, 140);
  }

  get _fire() {
    const v = parseFloat(this.getAttribute("fire"));
    return clamp(Number.isFinite(v) ? v : 0.22, 0.05, 0.9);
  }

  get _stretch() {
    const v = parseFloat(this.getAttribute("stretch"));
    return clamp(Number.isFinite(v) ? v : 0.24, 0, 0.6);
  }

  get _isStudio() {
    return this.getAttribute("scene") === "studio";
  }

  connectedCallback() {
    this._syncHeading();
    this._placeMark();

    this._wellEl.addEventListener("pointerdown", this._onPointerDown);
    this._wellEl.addEventListener("pointermove", this._onPointerMove);
    this._wellEl.addEventListener("pointerup", this._onPointerUp);
    this._wellEl.addEventListener("pointercancel", this._onPointerUp);
    this._wellEl.addEventListener("lostpointercapture", this._onPointerUp);
    this._craftEl.addEventListener("keydown", this._onKeydown);

    this.replay();
  }

  disconnectedCallback() {
    this._clearTimers();
    this._animStop();
    this._wellEl.removeEventListener("pointerdown", this._onPointerDown);
    this._wellEl.removeEventListener("pointermove", this._onPointerMove);
    this._wellEl.removeEventListener("pointerup", this._onPointerUp);
    this._wellEl.removeEventListener("pointercancel", this._onPointerUp);
    this._wellEl.removeEventListener("lostpointercapture", this._onPointerUp);
    this._craftEl.removeEventListener("keydown", this._onKeydown);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "heading" || name === "scene") {
      this._syncHeading();
      this._restyleLitWindows();
    } else if (name === "fire") {
      this._placeMark();
    } else if (name === "stretch" || name === "charge") {
      this._sling.p = Math.min(1, this._sling.y / this._charge);
      this._paint();
    }
  }

  _syncHeading() {
    const custom = this.getAttribute("heading");
    this._headingEl.textContent = custom || "确认发送";
  }

  _placeMark() {
    this._markEl.style.left = `${this._fire * 100}%`;
  }

  _say(text, hot = false) {
    this._hintEl.textContent = text;
    this._hintEl.classList.toggle("hot", Boolean(hot));
  }

  _clearTimers() {
    this._timers.forEach(clearTimeout);
    this._timers = [];
    this._rafs.forEach((id) => cancelAnimationFrame(id));
    this._rafs.clear();
  }

  _schedule(fn, ms) {
    const id = setTimeout(fn, ms);
    this._timers.push(id);
    return id;
  }

  _tween(ms, onTick, onDone) {
    this._animStop();
    if (ms <= 0) {
      onTick(1);
      onDone?.();
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      onTick(easeOutCubic(t));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        raf = 0;
        onDone?.();
      }
    };
    raf = requestAnimationFrame(step);
    this._animStop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
  }

  _springBack() {
    this._animStop();
    if (this._isReduced) {
      this._sling = { x: 0, y: 0, p: 0 };
      this._paint();
      return;
    }
    let { x, y } = this._sling;
    let vx = 0;
    let vy = 0;
    let raf = 0;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.025, (now - last) / 1000);
      last = now;
      vx += (-SNAP_K * x - SNAP_C * vx) * dt;
      vy += (-SNAP_K * y - SNAP_C * vy) * dt;
      x += vx * dt;
      y += vy * dt;
      if (Math.hypot(x, y) < 0.2 && Math.hypot(vx, vy) < 1.5) {
        this._sling = { x: 0, y: 0, p: 0 };
        this._paint();
        raf = 0;
        return;
      }
      this._sling.x = x;
      this._sling.y = y;
      this._sling.p = Math.min(1, Math.max(0, y) / this._charge);
      this._paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    this._animStop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
  }

  _slingPath(side, py, px) {
    const bx = 120 + px * 0.55;
    const by = 40 + Math.min(108, Math.max(0, py) * 0.7);
    const cpx = 120 + side * 0.35 + px * 0.2;
    const cpy = 30 + (by - 30) * 0.45;
    return `M ${120 + side} 30 Q ${cpx} ${cpy} ${bx} ${by}`;
  }

  _paint() {
    const s = 1 + this._sling.p * this._stretch;
    this._craftEl.style.transform =
      `translate3d(${this._sling.x}px, ${this._sling.y}px, 0) ` +
      `rotate(${-this._sling.x * 0.18 - this._sling.p * 8}deg) ` +
      `scale(${squashX(s)}, ${s})`;

    const by = this._thrown ? 0 : this._sling.y;
    const bx = this._thrown ? 0 : this._sling.x;
    this._bandL.setAttribute("d", this._slingPath(-42, by, bx));
    this._bandR.setAttribute("d", this._slingPath(42, by, bx));

    const op = this._sling.p < 0.06 ? 0.18 : 0.7 + this._sling.p * 0.3;
    const opStr = this._ready ? String(op) : "0.14";
    this._bandL.style.opacity = opStr;
    this._bandR.style.opacity = opStr;
    const sw = String(1.6 + this._sling.p * 1.8);
    this._bandL.style.strokeWidth = sw;
    this._bandR.style.strokeWidth = sw;

    this._powerFill.style.transform = `scaleX(${this._sling.p})`;
    this._targetEl.style.transform = `scale(${1 - this._sling.p * 0.055}) translateY(${this._sling.p * 8}px)`;
  }

  _styleWin(w, k) {
    const clamped = Math.min(1, Math.max(0, k));
    w.style.opacity = String(clamped);
    w.style.transform = `scale(${Math.max(0.4, k)})`;
    w.style.background = `color-mix(in oklab, var(--_accent) ${42 + clamped * 58}%, transparent)`;
    w.style.boxShadow = `0 0 ${10 * clamped}px var(--_accent-glow)`;
  }

  _restyleLitWindows() {
    if (!this._ready) return;
    this._wins.forEach((w) => this._styleWin(w, 1));
  }

  _becomeReady() {
    this._ready = true;
    this._craftEl.setAttribute("aria-disabled", "false");
    this._say("下拉过线松手发送，或按空格触发");
    this._paint();
    this.dispatchEvent(new CustomEvent("dp-ready", { bubbles: true, composed: true, detail: { ready: true } }));
  }

  _lightWindows() {
    this._clearTimers();
    this._wins.forEach((w) => {
      w.style.opacity = "0";
      w.style.transform = "scale(0.4)";
      w.style.background = "transparent";
      w.style.boxShadow = "none";
    });
    if (this._isReduced) {
      this._wins.forEach((w) => this._styleWin(w, 1));
      this._becomeReady();
      return;
    }
    this._say("目标信标就绪中…");
    let i = 0;
    const next = () => {
      const w = this._wins[i++];
      if (!w) {
        this._becomeReady();
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / 220);
        this._styleWin(w, pulse(t));
        if (t < 1) {
          const id = requestAnimationFrame(step);
          this._rafs.add(id);
        } else {
          this._schedule(next, 100);
        }
      };
      const id = requestAnimationFrame(step);
      this._rafs.add(id);
    };
    this._schedule(next, 220);
  }

  replay() {
    this._clearTimers();
    this._animStop();
    this._thrown = false;
    this._ready = false;
    this._drag = null;
    this._kbRaw = 0;
    this._craftEl.setAttribute("aria-disabled", "true");
    this._sling = { x: 0, y: 0, p: 0 };
    this._craftEl.style.opacity = "1";
    this._paint();
    this._lightWindows();
  }

  reset() {
    this._sent = 0;
    this._sentEl.textContent = "已发 0";
    this.replay();
  }

  launch(power = 0.78, method = "api") {
    if (!this._ready || this._thrown) return;
    const p = clamp(power, this._fire + 0.05, 1);
    if (this._isReduced) {
      this._sling = { x: 0, y: p * this._charge, p };
      this._release(method);
      return;
    }
    const targetY = Math.min(MAX_Y, p * this._charge);
    const from = { ...this._sling };
    this._tween(
      170,
      (t) => {
        this._sling.x = lerp(from.x, 0, t);
        this._sling.y = lerp(from.y, targetY, t);
        this._sling.p = Math.min(1, this._sling.y / this._charge);
        this._paint();
      },
      () => this._release(method)
    );
  }

  _release(method = "drag") {
    this._kbRaw = 0;
    if (this._sling.p > this._fire) {
      this._thrown = true;
      const power = Number(this._sling.p.toFixed(3));
      const tr = this._targetEl.getBoundingClientRect();
      const cr = this._craftEl.getBoundingClientRect();
      const aimX = tr.left + tr.width / 2 - (cr.left + cr.width / 2 - this._sling.x);
      const aimY = tr.top + tr.height * 0.42 - (cr.top + cr.height / 2 - this._sling.y);
      const from = { ...this._sling };

      this._sent += 1;
      this.dispatchEvent(
        new CustomEvent("dp-launch", {
          bubbles: true,
          composed: true,
          detail: {
            power,
            aimX: Math.round(from.x),
            aimY: Math.round(from.y),
            count: this._sent,
            method,
          },
        })
      );

      const land = () => {
        this._sentEl.textContent = `已发 ${this._sent}`;
        this._say("已发送", true);
        this._schedule(() => this.replay(), 1350);
      };

      if (this._isReduced) {
        this._sling = { x: 0, y: 0, p: 0 };
        this._paint();
        this._craftEl.style.opacity = "0.15";
        this._schedule(land, 120);
        return;
      }

      this._tween(
        520,
        (t) => {
          this._sling.x = lerp(from.x, aimX, t);
          this._sling.y = lerp(from.y, aimY, t);
          this._sling.p = lerp(from.p, 0, t);
          this._craftEl.style.opacity = String(1 - t * 0.85);
          this._paint();
        },
        land
      );
    } else {
      const prevP = this._sling.p;
      this._springBack();
      if (prevP > 0.02) this._say("未过触发线，已取消");
    }
  }

  _onPointerDown(e) {
    if (!this._ready || this._thrown || e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    this._animStop();
    this._drag = {
      id: e.pointerId,
      x: e.clientX - this._sling.x / 0.62,
      y: e.clientY - this._sling.y,
    };
    try {
      this._wellEl.setPointerCapture(e.pointerId);
    } catch {}
  }

  _onPointerMove(e) {
    if (!this._drag || e.pointerId !== this._drag.id) return;
    const mapped = Math.min(MAX_Y, rubber(e.clientY - this._drag.y, this._charge));
    this._sling.y = mapped;
    this._sling.x = clamp((e.clientX - this._drag.x) * 0.62, -64, 64);
    this._sling.p = Math.min(1, mapped / this._charge);
    this._paint();
    if (this._sling.p > this._fire) {
      this._say(this._sling.p >= 0.86 ? "松手发射" : "过线了，可以松手", true);
    } else {
      this._say("再往下拉一点");
    }
  }

  _onPointerUp(e) {
    if (!this._drag || (e.pointerId !== undefined && e.pointerId !== this._drag.id)) return;
    const id = this._drag.id;
    this._drag = null;
    try {
      if (this._wellEl.hasPointerCapture(id)) this._wellEl.releasePointerCapture(id);
    } catch {}
    this._release("drag");
  }

  _onKeydown(e) {
    if (!this._ready || this._thrown) return;
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp" || k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      this._animStop();
      if (k === "ArrowDown") this._kbRaw += 10;
      if (k === "ArrowUp") this._kbRaw = Math.max(0, this._kbRaw - 10);
      this._sling.y = Math.min(MAX_Y, rubber(this._kbRaw, this._charge));
      if (k === "ArrowLeft") this._sling.x = clamp(this._sling.x - 10, -64, 64);
      if (k === "ArrowRight") this._sling.x = clamp(this._sling.x + 10, -64, 64);
      this._sling.p = Math.min(1, this._sling.y / this._charge);
      this._paint();
      if (this._sling.p > this._fire) this._say("过线了，回车或空格发射", true);
      else this._say("继续按下箭头蓄力");
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (this._sling.p > this._fire) {
        this._release("keyboard");
      } else {
        this.launch(0.78, "keyboard");
      }
    } else if (k === "Escape") {
      e.preventDefault();
      this._kbRaw = 0;
      this._springBack();
      this._say("已取消蓄力");
    }
  }
}

if (!customElements.get("dp-slingshot")) {
  customElements.define("dp-slingshot", DpSlingshot);
}
