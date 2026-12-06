// dp-wake-slider.js — 零依赖原生自定义组件（尾波刻度滑块）
// 无滑柄的一排精密刻度条：悬停掠过带出轻微涟漪，按住拖动时依据实时速度给经过的每一根刻度灌入能量，
// 每帧按指数统一衰减，在手指身后形成自然回落的波浪尾迹；静止后自动停止动画循环零耗电。
//
// 属性：
//   value:          当前值（0–100，默认 50）
//   bars:           刻度数量（18–54，默认 36）
//   wake:           尾波强度（15–100，默认 68）
//   tone:           "ink" | "cobalt" | "ember"（默认 ink）
//   theme:          "light" | "dark"（默认 light）
//   reduced-motion: 减弱动效
//
// 方法：sweepTo(targetValue, speed?)、replay()
// 事件：
//   dp-input   detail: { value, bar }
//   dp-change  detail: { value }

const BASE_H = 22;
const BAR_W = 2.5;
const BAR_GAP = 4.5;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const STYLE = `
:host {
  display: inline-flex;
  align-items: center;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  --_surface: var(--dp-surface, transparent);
  --_surface-subtle: var(--dp-surface-subtle, transparent);
  --_on: var(--dp-ink, #17181a);
  --_off: var(--dp-line, rgba(23, 24, 26, 0.22));
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f6e68);
  --_accent: var(--dp-accent, #2558e8);
  --_focus: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 12px);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_surface-subtle: var(--dp-surface-subtle, transparent);
  --_on: var(--dp-ink, #f4f4f2);
  --_off: var(--dp-line, rgba(255, 255, 255, 0.22));
  --_ink: var(--dp-ink, #f4f4f2);
  --_muted: var(--dp-muted, #93949a);
  --_accent: var(--dp-accent, #5b8cff);
  --_focus: var(--dp-accent, #5b8cff);
}

:host([tone="cobalt"]) {
  --_on: var(--dp-accent, #2558e8);
  --_off: color-mix(in srgb, var(--dp-accent, #2558e8) 24%, transparent);
}
:host([tone="cobalt"][theme="dark"]) {
  --_on: var(--dp-accent, #5b8cff);
  --_off: color-mix(in srgb, var(--dp-accent, #5b8cff) 26%, transparent);
}

:host([tone="ember"]) {
  --_on: #d94e28;
  --_off: rgba(217, 78, 40, 0.22);
}
:host([tone="ember"][theme="dark"]) {
  --_on: #f26c47;
  --_off: rgba(242, 108, 71, 0.25);
}

* { box-sizing: border-box; }

.wrap {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  padding: 10px 10px;
  border-radius: var(--_radius);
  background: var(--_surface);
  user-select: none;
  -webkit-user-select: none;
}

.track {
  position: relative;
  display: flex;
  align-items: center;
  gap: ${BAR_GAP}px;
  height: ${Math.round(BASE_H * 2.8)}px;
  padding: 0 4px;
  cursor: ew-resize;
  touch-action: none;
  border-radius: calc(var(--_radius) - 2px);
  background: var(--_surface-subtle);
}
.track:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 6px;
}

.bar {
  flex: none;
  width: ${BAR_W}px;
  height: ${BASE_H}px;
  border-radius: 999px;
  background: var(--_off);
  transform-origin: center center;
  will-change: transform;
  transition: background-color 140ms ease;
}
.bar[data-on="true"] {
  background: var(--_on);
}

.val {
  min-width: 30px;
  font-size: 14px;
  font-weight: 550;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
  text-align: right;
  transition: color 140ms ease;
}
.wrap[data-dragging="true"] .val {
  color: var(--_ink);
}
`;

export class DpWakeSlider extends HTMLElement {
  static observedAttributes = ["value", "bars", "wake", "tone", "theme", "reduced-motion"];

  constructor() {
    super();
    this._value = 50;
    this._bars = 36;
    this._wake = 68;
    this._energy = new Float32Array(this._bars);
    this._barEls = [];
    this._raf = 0;
    this._demoRaf = 0;
    this._down = false;
    this._at = 0.5;
    this._lastX = 0;
    this._lastT = 0;
    this._speed = 0;
    this._lastBar = -1;
    this._lastHoverBar = -1;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="wrap" id="wrap">
        <div class="track" id="track" role="slider" tabindex="0" aria-label="数值滑块" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></div>
        <span class="val" id="val">50</span>
      </div>
    `;
    this._wrap = root.getElementById("wrap");
    this._track = root.getElementById("track");
    this._valEl = root.getElementById("val");

    this._bindEvents();
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get value() {
    return this._value;
  }
  set value(v) {
    const n = Math.round(clamp(Number(v) || 0, 0, 100));
    this._value = n;
    this._at = n / 100;
    this._paintLit();
  }

  connectedCallback() {
    this._syncAttrs();
    this._rebuildBars();
    this._paintLit();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    cancelAnimationFrame(this._demoRaf);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncAttrs();
    if (name === "bars") {
      this._rebuildBars();
      this._paintLit();
    } else if (name === "value") {
      this._paintLit();
    }
  }

  _syncAttrs() {
    const b = parseInt(this.getAttribute("bars"), 10);
    this._bars = Number.isFinite(b) ? clamp(b, 18, 54) : 36;
    const w = parseFloat(this.getAttribute("wake"));
    this._wake = Number.isFinite(w) ? clamp(w, 10, 100) : 68;
    const v = parseFloat(this.getAttribute("value"));
    if (Number.isFinite(v)) {
      this._value = Math.round(clamp(v, 0, 100));
      this._at = this._value / 100;
    }
  }

  _rebuildBars() {
    this._energy = new Float32Array(this._bars);
    this._barEls = [];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < this._bars; i++) {
      const s = document.createElement("span");
      s.className = "bar";
      frag.append(s);
      this._barEls.push(s);
    }
    this._track.replaceChildren(frag);
  }

  _paintLit() {
    const lit = Math.round((this._value / 100) * (this._bars - 1));
    for (let i = 0; i < this._barEls.length; i++) {
      this._barEls[i].dataset.on = this._value > 0 && i <= lit ? "true" : "false";
    }
    this._valEl.textContent = String(this._value);
    this._track.setAttribute("aria-valuenow", String(this._value));
  }

  _loop() {
    if (this._raf || this._isReduced) return;
    let prev = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      let live = false;
      const fall = Math.exp(-dt * 6.0);
      for (let i = 0; i < this._energy.length; i++) {
        this._energy[i] *= fall;
        if (this._energy[i] < 0.002) this._energy[i] = 0;
        else live = true;
        const el = this._barEls[i];
        if (el) el.style.transform = `scaleY(${(1 + this._energy[i] * 1.75).toFixed(3)})`;
      }
      this._raf = live || this._down ? requestAnimationFrame(tick) : 0;
    };
    this._raf = requestAnimationFrame(tick);
  }

  _moveToFrac(f, speed, emit = true) {
    f = clamp(f, 0, 1);
    const from = this._at;
    this._at = f;
    const n = this._bars;
    const a = Math.round(from * (n - 1));
    const b = Math.round(f * (n - 1));
    if (!this._isReduced) {
      const push = (1 - Math.exp(-speed / 820)) * (this._wake / 60);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let i = lo; i <= hi; i++) {
        this._energy[i] = Math.max(this._energy[i], push);
      }
      this._loop();
    }
    const nextVal = Math.round(f * 100);
    const barChanged = b !== this._lastBar;
    this._lastBar = b;
    if (nextVal !== this._value || barChanged) {
      this._value = nextVal;
      this._paintLit();
      if (emit && barChanged) {
        this.dispatchEvent(
          new CustomEvent("dp-input", { bubbles: true, composed: true, detail: { value: nextVal, bar: b } })
        );
      }
    }
  }

  _fracFromClientX(clientX) {
    const r = this._track.getBoundingClientRect();
    return r.width > 0 ? (clientX - r.left) / r.width : 0.5;
  }

  _bindEvents() {
    this._track.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      cancelAnimationFrame(this._demoRaf);
      try {
        this._track.setPointerCapture(e.pointerId);
      } catch {}
      this._down = true;
      this._wrap.dataset.dragging = "true";
      this._lastX = e.clientX;
      this._lastT = performance.now();
      this._speed = 0;
      this._moveToFrac(this._fracFromClientX(e.clientX), 420, true);
    });

    this._track.addEventListener("pointermove", (e) => {
      if (this._down) {
        const now = performance.now();
        const dt = Math.max(0.008, (now - this._lastT) / 1000);
        const v = Math.abs(e.clientX - this._lastX) / dt;
        this._speed = this._speed * 0.5 + v * 0.5;
        this._lastX = e.clientX;
        this._lastT = now;
        this._moveToFrac(this._fracFromClientX(e.clientX), this._speed, true);
        return;
      }
      // 悬停轻掠产生柔和涟漪，但不改变当前数值
      if (e.pointerType === "mouse" && !this._isReduced) {
        const f = clamp(this._fracFromClientX(e.clientX), 0, 1);
        const idx = Math.round(f * (this._bars - 1));
        if (idx !== this._lastHoverBar) {
          this._lastHoverBar = idx;
          const gentle = 0.24 * (this._wake / 68);
          this._energy[idx] = Math.max(this._energy[idx], gentle);
          if (idx > 0) this._energy[idx - 1] = Math.max(this._energy[idx - 1], gentle * 0.55);
          if (idx < this._bars - 1) this._energy[idx + 1] = Math.max(this._energy[idx + 1], gentle * 0.55);
          this._loop();
        }
      }
    });

    const endDrag = (e) => {
      if (!this._down) return;
      this._down = false;
      delete this._wrap.dataset.dragging;
      try {
        this._track.releasePointerCapture(e.pointerId);
      } catch {}
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: this._value } }));
    };
    this._track.addEventListener("pointerup", endDrag);
    this._track.addEventListener("pointercancel", endDrag);
    this._track.addEventListener("pointerleave", () => {
      this._lastHoverBar = -1;
    });

    this._track.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 10 : 2;
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = this._value + step;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = this._value - step;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 100;
      if (next === null) return;
      e.preventDefault();
      cancelAnimationFrame(this._demoRaf);
      this._moveToFrac(clamp(next, 0, 100) / 100, 620, true);
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: this._value } }));
    });
  }

  replay() {
    cancelAnimationFrame(this._demoRaf);
    const waypoints = [
      { to: 0.16, dur: 260, speed: 680 },
      { to: 0.88, dur: 640, speed: 1200 },
      { to: 0.5, dur: 480, speed: 840 },
    ];
    let stageIdx = 0;
    let stageStart = performance.now();
    let startF = this._at;

    const run = (now) => {
      const seg = waypoints[stageIdx];
      if (!seg) return;
      const p = Math.min(1, (now - stageStart) / seg.dur);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const cur = startF + (seg.to - startF) * ease;
      this._moveToFrac(cur, seg.speed, false);
      if (p < 1) {
        this._demoRaf = requestAnimationFrame(run);
      } else {
        stageIdx++;
        startF = seg.to;
        stageStart = now;
        if (stageIdx < waypoints.length) this._demoRaf = requestAnimationFrame(run);
      }
    };
    this._demoRaf = requestAnimationFrame(run);
  }
}

if (!customElements.get("dp-wake-slider")) {
  customElements.define("dp-wake-slider", DpWakeSlider);
}
