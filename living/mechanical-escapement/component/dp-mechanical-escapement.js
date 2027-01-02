/**
 * <dp-mechanical-escapement> — 机械擒纵原理台
 *
 * 原创原生 Web Component，灵感源自 Bartosz Ciechanowski 机械表交互长文的教学方法：
 * 「先让你亲手拨一下，再一层层拼出整套擒纵机构」。
 *
 * 属性：
 *   stage="1|2|3"          拼装层级（1: 仅发条盒 / 2: +擒纵轮 / 3: +擒纵叉与摆轮）
 *   speed="1|0.2"          时间倍率（1 正常 / 0.2 慢动作观察锁面与冲面）
 *   forces="on|off"        是否高亮受力传导箭头
 *   energy="0..100"        初始发条储能百分比（默认 72）
 *   theme="light|dark"     外观主题
 *   reduced-motion         减弱动效（停止连续动画，改为单步推进）
 *
 * 公共方法：
 *   wind(deltaPct = 35)    给发条上弦
 *   stepOnce()             在减弱动效或暂停观测时单步推进一步
 *   setStage(n)            切换拼装层级（1 | 2 | 3）
 *
 * 事件：
 *   dp-stage-change        { stage }
 *   dp-wind                { energy, source }
 *   dp-tick                { phase, beat, energy }
 *   dp-speed-change        { speed }
 *   dp-forces-change       { forces }
 */

const STAGE_META = {
  "1": {
    id: 1,
    short: "① 仅发条盒",
    title: "第 1 层 · 仅发条盒",
    note: "拖动发条盒上弦再松手：没有阻拦机构，全部储能会在 1 秒内失控泄空。",
    badge: "失控泄能",
  },
  "2": {
    id: 2,
    short: "② + 擒纵轮",
    title: "第 2 层 · 啮合传动与擒纵轮",
    note: "齿轮组把扭矩放大为 6 倍转速，擒纵轮疯狂空转，但依然无法等时计量。",
    badge: "高速空转",
  },
  "3": {
    id: 3,
    short: "③ + 叉与摆轮",
    title: "第 3 层 · 擒纵叉 + 游丝摆轮",
    note: "摆轮按固定周期往复摆动，每次经过中点才释锁放行半个齿，实现等时滴答。",
    badge: "等时锁放",
  },
};

const MICRO_PHASES = {
  idle: { label: "待上弦", hint: "拖动发条盒或点「上弦」注入能量" },
  runaway: { label: "失控泄能", hint: "发条扭矩无阻拦释放，转速飙升" },
  freewheel: { label: "加速空转", hint: "齿轮升速但无节拍约束，能量迅速耗尽" },
  winding: { label: "正在上弦", hint: "发条簧片收紧蓄能，松手即释放扭矩" },
  lock: { label: "锁止", hint: "擒纵轮齿尖顶在红宝石锁面，摆轮自由摆动" },
  unlock: { label: "释锁", hint: "摆轮圆盘钉拨动叉口，红宝石瓦开始退让" },
  impulse: { label: "传冲", hint: "齿尖沿冲面滑过，向擒纵叉与摆轮注入脉冲" },
  drop: { label: "落锁", hint: "轮齿脱开并前进半齿，对侧锁面精准接住下一齿" },
};

const ALLOWED_STAGES = new Set(["1", "2", "3"]);
const ALLOWED_SPEEDS = new Set(["1", "0.2"]);

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 720px;
  min-width: 0;
  container-type: inline-size;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #696a68);
  --_accent: var(--dp-accent, #c84b31);
  --_accent-soft: color-mix(in srgb, var(--_accent) 13%, transparent);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 18px);
  --_brass: #c49645;
  --_steel: #687382;
  --_spring-blue: #3b6ea5;
  --_shadow:
    0 1px 2px rgba(23, 24, 26, 0.05),
    0 10px 28px -12px rgba(23, 24, 26, 0.14);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #16181c);
  --_surface-subtle: var(--dp-surface-subtle, #202329);
  --_ink: var(--dp-ink, #f2f1ed);
  --_muted: var(--dp-muted, #9a9c99);
  --_accent: var(--dp-accent, #e36a4f);
  --_accent-soft: color-mix(in srgb, var(--_accent) 18%, transparent);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_brass: #d4a857;
  --_steel: #9aa5b5;
  --_spring-blue: #6aa3dc;
  --_shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 18px 38px -16px rgba(0, 0, 0, 0.6);
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible,
canvas:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.bench {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  font-variant-numeric: tabular-nums;
}

.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.title {
  font-size: 15px;
  line-height: 1.35;
  font-weight: 650;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.phase-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.5;
  font-weight: 600;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
  transition: background-color 180ms ease-out, color 180ms ease-out, border-color 180ms ease-out;
}

.phase-badge[data-hot="1"] {
  background: var(--_accent-soft);
  border-color: color-mix(in srgb, var(--_accent) 42%, transparent);
  color: var(--_accent);
}

.phase-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex: none;
}

.subtitle {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--_muted);
}

.stepper {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 3px;
  border-radius: calc(var(--_radius) * 0.65);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
}

.step-btn {
  padding: 7px 10px;
  border-radius: calc(var(--_radius) * 0.5);
  font-size: 12.5px;
  line-height: 1.3;
  font-weight: 550;
  color: var(--_muted);
  text-align: center;
  white-space: nowrap;
  transition: background-color 180ms ease-out, color 180ms ease-out, box-shadow 180ms ease-out, transform 120ms ease-out;
}

.step-btn[aria-selected="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 0 0 1px var(--_line);
}

.step-btn:active {
  transform: scale(0.97);
}

.canvas-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 640 / 360;
  min-height: 200px;
  border-radius: calc(var(--_radius) * 0.72);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.watch-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}

.watch-canvas[data-dragging="1"] {
  cursor: grabbing;
}

.micro-strip {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_surface) 88%, transparent);
  border: 1px solid var(--_line);
  pointer-events: none;
  opacity: 0;
  transform: translateY(-2px);
  transition: opacity 200ms ease-out, transform 200ms ease-out;
}

.micro-strip[data-visible="1"] {
  opacity: 1;
  transform: translateY(0);
}

.micro-pill {
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 10.5px;
  line-height: 1.3;
  font-weight: 600;
  color: var(--_muted);
  transition: background-color 120ms ease-out, color 120ms ease-out;
}

.micro-pill[data-active="1"] {
  background: var(--_accent);
  color: #ffffff;
}

.drag-hint {
  position: absolute;
  left: 10px;
  bottom: 8px;
  font-size: 11px;
  line-height: 1.35;
  color: var(--_muted);
  background: color-mix(in srgb, var(--_surface) 84%, transparent);
  border: 1px solid var(--_line);
  padding: 3px 8px;
  border-radius: 999px;
  pointer-events: none;
}

.controls-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.btn-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.btn-wind {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: calc(var(--_radius) * 0.55);
  background: var(--_accent);
  color: #ffffff;
  font-size: 12.5px;
  line-height: 1.3;
  font-weight: 600;
  transition: opacity 150ms ease-out, transform 120ms ease-out;
}

.btn-wind:active {
  transform: scale(0.96);
}

.btn-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: calc(var(--_radius) * 0.55);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  color: var(--_ink);
  font-size: 12px;
  line-height: 1.35;
  font-weight: 550;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}

.btn-chip[aria-pressed="true"] {
  background: var(--_accent-soft);
  border-color: color-mix(in srgb, var(--_accent) 50%, transparent);
  color: var(--_accent);
}

.btn-chip:active {
  transform: scale(0.96);
}

.btn-step {
  display: none;
}

:host([reduced-motion]) .btn-step {
  display: inline-flex;
}

.telemetry {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1.25fr);
  gap: 8px;
}

.metric {
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.6);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.metric-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.metric-label {
  font-size: 11px;
  line-height: 1.3;
  color: var(--_muted);
}

.metric-val {
  font-size: 13px;
  line-height: 1.35;
  font-weight: 650;
  color: var(--_ink);
}

.meter-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_ink) 10%, transparent);
  overflow: hidden;
}

.meter-fill {
  height: 100%;
  width: 72%;
  border-radius: 999px;
  background: var(--_accent);
  transform-origin: left center;
  transition: width 90ms ease-out;
}

.metric-sub {
  font-size: 11px;
  line-height: 1.35;
  color: var(--_muted);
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

@media (hover: hover) and (pointer: fine) {
  .step-btn:hover {
    color: var(--_ink);
  }
  .btn-wind:hover {
    opacity: 0.9;
  }
  .btn-chip:hover {
    border-color: color-mix(in srgb, var(--_ink) 28%, transparent);
  }
}

@container (max-width: 500px) {
  .bench {
    padding: 12px;
    gap: 10px;
  }
  .stepper {
    gap: 3px;
  }
  .step-btn {
    padding: 6px 4px;
    font-size: 11.5px;
  }
  .canvas-frame {
    aspect-ratio: 640 / 390;
  }
  .micro-strip {
    top: 6px;
    right: 6px;
    padding: 2px 4px;
  }
  .micro-pill {
    padding: 1.5px 5px;
    font-size: 10px;
  }
  .drag-hint {
    font-size: 10px;
    padding: 2px 6px;
    left: 6px;
    bottom: 6px;
  }
  .telemetry {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .metric-phase {
    grid-column: 1 / -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .phase-badge,
  .step-btn,
  .micro-strip,
  .micro-pill,
  .btn-wind,
  .btn-chip,
  .meter-fill {
    transition: none;
  }
  .btn-step {
    display: inline-flex;
  }
}

:host([reduced-motion]) .phase-badge,
:host([reduced-motion]) .step-btn,
:host([reduced-motion]) .micro-strip,
:host([reduced-motion]) .micro-pill,
:host([reduced-motion]) .btn-wind,
:host([reduced-motion]) .btn-chip,
:host([reduced-motion]) .meter-fill {
  transition: none;
}
`;

// Logical scene coordinates (640 x 360)
const SCENE = {
  w: 640,
  h: 360,
  barrel: { x: 96, y: 196, r: 62, teeth: 24 },
  mid: { x: 176, y: 238, rPinion: 26, pinionTeeth: 10, rWheel: 50, wheelTeeth: 20 },
  esc: { x: 244, y: 198, rPinion: 26, pinionTeeth: 10, rWheel: 60, teeth: 15 },
  anchor: { x: 348, y: 172, armLen: 120, forkMax: 0.19 },
  balance: { x: 496, y: 184, r: 98, rRoller: 24 },
};

const GEAR_RATIO_BM = SCENE.barrel.teeth / SCENE.mid.pinionTeeth; // 2.4
const GEAR_RATIO_ME = SCENE.mid.wheelTeeth / SCENE.esc.pinionTeeth; // 2.0
const GEAR_RATIO_TOTAL = GEAR_RATIO_BM * GEAR_RATIO_ME; // 4.8x
const ESC_TOOTH_ANGLE = (Math.PI * 2) / SCENE.esc.teeth; // 24 deg
const ESC_HALF_STEP = ESC_TOOTH_ANGLE * 0.5; // 12 deg per beat

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

class DpMechanicalEscapement extends HTMLElement {
  static get observedAttributes() {
    return ["stage", "speed", "forces", "energy", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._ro = null;
    this._mql = null;
    this._rafId = 0;
    this._ctx = null;
    this._lastTs = 0;

    // Logical state
    this._stage = 3;
    this._speed = 1;
    this._forces = true;
    this._energy = 0.72;
    this._reducedMedia = false;

    // Mechanical kinematics
    this._barrelAngle = 0;
    this._barrelVel = 0;
    this._midAngle = 0;
    this._escAngle = 0;
    this._escStepIndex = 0;
    this._oscPhase = 0.35; // radians
    this._balanceAngle = 0;
    this._forkAngle = SCENE.anchor.forkMax;
    this._microPhase = "lock";
    this._impulseFlash = 0;
    this._beatCount = 0;
    this._lastHalfCycle = 0;
    this._stageBlend2 = 1;
    this._stageBlend3 = 1;
    this._windFlash = 0;

    // Pointer drag state on barrel
    this._dragging = false;
    this._pointerId = null;
    this._dragStartAngle = 0;
    this._dragMoved = 0;
    this._dragLastX = 0;
    this._dragLastY = 0;

    // Track phase changes immediately so micro-strip pill stays frame-locked with canvas
    this._lastRenderedPhase = "";
    this._palette = null;
    this._paletteDirty = true;
    this._uiTickAccum = 0;
  }

  connectedCallback() {
    this._cleanup();
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }

    this._ac = new AbortController();
    const { signal } = this._ac;

    this._mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    this._reducedMedia = this._mql.matches;
    this._mql.addEventListener("change", (e) => {
      this._reducedMedia = e.matches;
      this._syncLoop();
      this._draw();
    }, { signal });

    this._ctx = this._canvas.getContext("2d");
    this._bindEvents(signal);

    this._ro = new ResizeObserver(() => {
      this._resizeCanvas();
      this._paletteDirty = true;
      this._draw();
    });
    this._ro.observe(this._frame);

    this._syncFromAttributes();
    this._resizeCanvas();
    this._paletteDirty = true;
    this._updateHud(true);
    this._draw();
    this._syncLoop();
  }

  disconnectedCallback() {
    this._cleanup();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (!this._built) return;
    this._paletteDirty = true;
    if (name === "stage") {
      this._applyStageAttr(newVal, false);
    } else if (name === "speed") {
      this._applySpeedAttr(newVal, false);
    } else if (name === "forces") {
      this._applyForcesAttr(newVal, false);
    } else if (name === "energy") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._energy = clamp(n / 100, 0, 1);
    } else if (name === "reduced-motion") {
      this._syncLoop();
    }
    this._updateHud(true);
    this._draw();
  }

  get stage() {
    return this._stage;
  }
  set stage(v) {
    this.setStage(v);
  }

  get speed() {
    return this._speed;
  }
  set speed(v) {
    const str = String(v) === "0.2" ? "0.2" : "1";
    this.setAttribute("speed", str);
  }

  get forces() {
    return this._forces;
  }
  set forces(v) {
    this.setAttribute("forces", v ? "on" : "off");
  }

  get energy() {
    return Math.round(this._energy * 100);
  }
  set energy(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return;
    this._energy = clamp(n / 100, 0, 1);
    this._updateHud(true);
    this._draw();
  }

  setStage(n) {
    const key = ALLOWED_STAGES.has(String(n)) ? String(n) : "3";
    if (this.getAttribute("stage") !== key) {
      this.setAttribute("stage", key);
    } else {
      this._applyStageAttr(key, true);
    }
  }

  wind(deltaPct = 35, source = "button") {
    const delta = Number.isFinite(deltaPct) ? deltaPct / 100 : 0.35;
    this._energy = clamp(this._energy + delta, 0, 1);
    this._barrelAngle -= delta * Math.PI * 1.4;
    this._windFlash = 1;
    if (this._stage < 3) {
      this._barrelVel = Math.max(this._barrelVel, 1.5);
    }
    this._announce(`发条储能已上弦至 ${Math.round(this._energy * 100)}%`);
    this.dispatchEvent(new CustomEvent("dp-wind", {
      bubbles: true,
      composed: true,
      detail: { energy: Math.round(this._energy * 100), source },
    }));
    if (this._isReduced()) {
      this.stepOnce();
    } else {
      this._updateHud(true);
      this._draw();
      this._syncLoop();
    }
  }

  stepOnce() {
    if (this._energy <= 0.004) {
      this._energy = 0.65;
      this._windFlash = 0.8;
    }
    if (this._stage === 3) {
      // Advance cleanly by 1/4 beat through lock -> unlock -> impulse -> drop
      this._stepKinematics(0.11);
    } else {
      this._stepKinematics(0.08);
    }
    this._updateHud(true);
    this._draw();
  }

  _isReduced() {
    return this.hasAttribute("reduced-motion") || this._reducedMedia;
  }

  _cleanup() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._lastTs = 0;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    this._mql = null;
    this._dragging = false;
    this._pointerId = null;
    if (this._canvas) {
      this._canvas.removeAttribute("data-dragging");
    }
    this._ctx = null;
  }

  _buildDom() {
    const style = document.createElement("style");
    style.textContent = STYLES;

    const bench = document.createElement("section");
    bench.className = "bench";
    bench.setAttribute("aria-label", "机械擒纵原理台");

    // Header
    const header = document.createElement("div");
    header.className = "header";

    const heading = document.createElement("div");
    heading.className = "heading";

    const titleRow = document.createElement("div");
    titleRow.className = "title-row";

    const title = document.createElement("h2");
    title.className = "title";
    title.textContent = STAGE_META["3"].title;

    const badge = document.createElement("span");
    badge.className = "phase-badge";
    const badgeDot = document.createElement("span");
    badgeDot.className = "phase-dot";
    badgeDot.setAttribute("aria-hidden", "true");
    const badgeText = document.createElement("span");
    badgeText.textContent = STAGE_META["3"].badge;
    badge.append(badgeDot, badgeText);

    titleRow.append(title, badge);

    const subtitle = document.createElement("p");
    subtitle.className = "subtitle";
    subtitle.textContent = STAGE_META["3"].note;

    heading.append(titleRow, subtitle);
    header.append(heading);

    // 3-step progressive assembly stepper
    const stepper = document.createElement("div");
    stepper.className = "stepper";
    stepper.setAttribute("role", "tablist");
    stepper.setAttribute("aria-label", "机械擒纵拼装层级");

    this._stepBtns = [];
    for (const key of ["1", "2", "3"]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "step-btn";
      btn.setAttribute("role", "tab");
      btn.setAttribute("data-stage", key);
      btn.setAttribute("aria-selected", key === "3" ? "true" : "false");
      btn.textContent = STAGE_META[key].short;
      stepper.append(btn);
      this._stepBtns.push(btn);
    }

    // Canvas stage frame
    const frame = document.createElement("div");
    frame.className = "canvas-frame";
    frame.setAttribute("data-dp-clip-ok", "1");

    const canvas = document.createElement("canvas");
    canvas.className = "watch-canvas";
    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "机械擒纵机构交互画布：可拖动左侧发条盒上弦，按空格或上键补弦");

    // Micro-phase strip (visible on stage 3)
    const microStrip = document.createElement("div");
    microStrip.className = "micro-strip";
    microStrip.setAttribute("data-visible", "1");
    microStrip.setAttribute("aria-hidden", "true");
    this._microPills = {};
    for (const [k, label] of [
      ["lock", "锁止"],
      ["unlock", "释锁"],
      ["impulse", "传冲"],
      ["drop", "落锁"],
    ]) {
      const p = document.createElement("span");
      p.className = "micro-pill";
      p.textContent = label;
      microStrip.append(p);
      this._microPills[k] = p;
    }

    const dragHint = document.createElement("div");
    dragHint.className = "drag-hint";
    dragHint.textContent = "拨动左侧发条盒可上弦";

    frame.append(canvas, microStrip, dragHint);

    // Controls row
    const controls = document.createElement("div");
    controls.className = "controls-row";

    const leftBtns = document.createElement("div");
    leftBtns.className = "btn-group";

    const windBtn = document.createElement("button");
    windBtn.type = "button";
    windBtn.className = "btn-wind";
    windBtn.textContent = "上弦 +35%";

    const stepOnceBtn = document.createElement("button");
    stepOnceBtn.type = "button";
    stepOnceBtn.className = "btn-chip btn-step";
    stepOnceBtn.textContent = "单步推进";

    leftBtns.append(windBtn, stepOnceBtn);

    const rightBtns = document.createElement("div");
    rightBtns.className = "btn-group";

    const slowBtn = document.createElement("button");
    slowBtn.type = "button";
    slowBtn.className = "btn-chip";
    slowBtn.setAttribute("aria-pressed", "false");
    slowBtn.textContent = "慢动作 0.2×";

    const forceBtn = document.createElement("button");
    forceBtn.type = "button";
    forceBtn.className = "btn-chip";
    forceBtn.setAttribute("aria-pressed", "true");
    forceBtn.textContent = "受力箭头";

    rightBtns.append(slowBtn, forceBtn);
    controls.append(leftBtns, rightBtns);

    // Telemetry grid
    const telemetry = document.createElement("div");
    telemetry.className = "telemetry";

    const mEnergy = document.createElement("div");
    mEnergy.className = "metric";
    const mEnergyHead = document.createElement("div");
    mEnergyHead.className = "metric-head";
    const mEnergyLbl = document.createElement("span");
    mEnergyLbl.className = "metric-label";
    mEnergyLbl.textContent = "发条储能";
    const mEnergyVal = document.createElement("span");
    mEnergyVal.className = "metric-val";
    mEnergyVal.textContent = "72%";
    mEnergyHead.append(mEnergyLbl, mEnergyVal);
    const meterTrack = document.createElement("div");
    meterTrack.className = "meter-track";
    meterTrack.setAttribute("data-dp-clip-ok", "1");
    const meterFill = document.createElement("div");
    meterFill.className = "meter-fill";
    meterTrack.append(meterFill);
    const mEnergySub = document.createElement("span");
    mEnergySub.className = "metric-sub";
    mEnergySub.textContent = "主发条扭矩充足";
    mEnergy.append(mEnergyHead, meterTrack, mEnergySub);

    const mRate = document.createElement("div");
    mRate.className = "metric";
    const mRateLbl = document.createElement("span");
    mRateLbl.className = "metric-label";
    mRateLbl.textContent = "节拍 / 转速";
    const mRateVal = document.createElement("span");
    mRateVal.className = "metric-val";
    mRateVal.textContent = "2.5 Hz";
    const mRateSub = document.createElement("span");
    mRateSub.className = "metric-sub";
    mRateSub.textContent = "每次放行 12°（半齿）";
    mRate.append(mRateLbl, mRateVal, mRateSub);

    const mPhase = document.createElement("div");
    mPhase.className = "metric metric-phase";
    const mPhaseLbl = document.createElement("span");
    mPhaseLbl.className = "metric-label";
    mPhaseLbl.textContent = "当前力学交接";
    const mPhaseVal = document.createElement("span");
    mPhaseVal.className = "metric-val";
    mPhaseVal.textContent = "锁止";
    const mPhaseSub = document.createElement("span");
    mPhaseSub.className = "metric-sub";
    mPhaseSub.textContent = MICRO_PHASES.lock.hint;
    mPhase.append(mPhaseLbl, mPhaseVal, mPhaseSub);

    telemetry.append(mEnergy, mRate, mPhase);

    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");

    bench.append(header, stepper, frame, controls, telemetry, live);
    this.shadowRoot.append(style, bench);

    this._bench = bench;
    this._titleEl = title;
    this._subtitleEl = subtitle;
    this._badgeEl = badge;
    this._badgeTextEl = badgeText;
    this._frame = frame;
    this._canvas = canvas;
    this._microStrip = microStrip;
    this._dragHint = dragHint;
    this._windBtn = windBtn;
    this._stepOnceBtn = stepOnceBtn;
    this._slowBtn = slowBtn;
    this._forceBtn = forceBtn;
    this._energyValEl = mEnergyVal;
    this._meterFillEl = meterFill;
    this._energySubEl = mEnergySub;
    this._rateValEl = mRateVal;
    this._rateSubEl = mRateSub;
    this._phaseValEl = mPhaseVal;
    this._phaseSubEl = mPhaseSub;
    this._liveEl = live;
  }

  _bindEvents(signal) {
    for (const btn of this._stepBtns) {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-stage");
        this._applyStageAttr(key, true);
        if (this.getAttribute("stage") !== key) {
          this.setAttribute("stage", key);
        }
      }, { signal });
    }

    this._windBtn.addEventListener("click", () => {
      this.wind(35, "button");
    }, { signal });

    this._stepOnceBtn.addEventListener("click", () => {
      this.stepOnce();
    }, { signal });

    this._slowBtn.addEventListener("click", () => {
      const next = this._speed < 0.5 ? "1" : "0.2";
      this._applySpeedAttr(next, true);
      this.setAttribute("speed", next);
    }, { signal });

    this._forceBtn.addEventListener("click", () => {
      const next = this._forces ? "off" : "on";
      this._applyForcesAttr(next, true);
      this.setAttribute("forces", next);
    }, { signal });

    this._canvas.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp" || e.key === "+") {
        e.preventDefault();
        this.wind(25, "keyboard");
      } else if (e.key === "1" || e.key === "2" || e.key === "3") {
        e.preventDefault();
        this._applyStageAttr(e.key, true);
        this.setAttribute("stage", e.key);
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        const next = this._speed < 0.5 ? "1" : "0.2";
        this._applySpeedAttr(next, true);
        this.setAttribute("speed", next);
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        const next = this._forces ? "off" : "on";
        this._applyForcesAttr(next, true);
        this.setAttribute("forces", next);
      }
    }, { signal });

    this._canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const pt = this._clientToScene(e.clientX, e.clientY);
      const dx = pt.x - SCENE.barrel.x;
      const dy = pt.y - SCENE.barrel.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= SCENE.barrel.r + 36) {
        this._dragging = true;
        this._pointerId = e.pointerId;
        this._dragStartAngle = Math.atan2(dy, dx);
        this._dragLastX = pt.x;
        this._dragLastY = pt.y;
        this._dragMoved = 0;
        this._barrelVel = 0;
        this._canvas.setAttribute("data-dragging", "1");
        try {
          this._canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unavailable
        }
        this._microPhase = "winding";
        this._updateHud(true);
        this._draw();
      }
    }, { signal });

    this._canvas.addEventListener("pointermove", (e) => {
      if (!this._dragging || e.pointerId !== this._pointerId) return;
      const pt = this._clientToScene(e.clientX, e.clientY);
      const dx = pt.x - SCENE.barrel.x;
      const dy = pt.y - SCENE.barrel.y;
      const ang = Math.atan2(dy, dx);
      let dAng = ang - this._dragStartAngle;
      if (dAng > Math.PI) dAng -= Math.PI * 2;
      if (dAng < -Math.PI) dAng += Math.PI * 2;
      this._dragStartAngle = ang;

      const moveDist = Math.hypot(pt.x - this._dragLastX, pt.y - this._dragLastY);
      this._dragLastX = pt.x;
      this._dragLastY = pt.y;
      this._dragMoved += moveDist;

      // Winding either direction with positive angular effort adds tension (counter-clockwise visual wind)
      const effort = Math.abs(dAng) * 0.22 + moveDist * 0.0018;
      this._energy = clamp(this._energy + effort, 0, 1);
      this._barrelAngle -= Math.max(Math.abs(dAng), moveDist * 0.015);
      this._windFlash = 0.85;
      this._microPhase = "winding";
      this._updateHud(false);
      this._draw();
    }, { signal });

    const endDrag = (e) => {
      if (!this._dragging || (e && e.pointerId !== undefined && e.pointerId !== this._pointerId)) return;
      this._dragging = false;
      this._canvas.removeAttribute("data-dragging");
      if (this._pointerId !== null) {
        try {
          this._canvas.releasePointerCapture(this._pointerId);
        } catch {
          // ignore
        }
      }
      this._pointerId = null;
      if (this._dragMoved < 8) {
        // Short click on barrel = quick wind burst
        this.wind(30, "click");
      } else {
        this._announce(`松手释放发条，当前储能 ${Math.round(this._energy * 100)}%`);
        this.dispatchEvent(new CustomEvent("dp-wind", {
          bubbles: true,
          composed: true,
          detail: { energy: Math.round(this._energy * 100), source: "drag" },
        }));
        if (this._stage < 3) {
          this._barrelVel = Math.max(this._barrelVel, 1.2);
        }
        this._syncLoop();
      }
      this._updateHud(true);
      this._draw();
    };

    this._canvas.addEventListener("pointerup", endDrag, { signal });
    this._canvas.addEventListener("pointercancel", endDrag, { signal });
  }

  _syncFromAttributes() {
    this._applyStageAttr(this.getAttribute("stage") || "3", false);
    this._applySpeedAttr(this.getAttribute("speed") || "1", false);
    this._applyForcesAttr(this.getAttribute("forces") || "on", false);
    const eAttr = this.getAttribute("energy");
    if (eAttr !== null && Number.isFinite(Number(eAttr))) {
      this._energy = clamp(Number(eAttr) / 100, 0, 1);
    }
    this._stageBlend2 = this._stage >= 2 ? 1 : 0;
    this._stageBlend3 = this._stage >= 3 ? 1 : 0;
  }

  _applyStageAttr(raw, emit) {
    const key = ALLOWED_STAGES.has(String(raw)) ? String(raw) : "3";
    const next = Number(key);
    const changed = next !== this._stage;
    this._stage = next;
    // Refill a baseline charge if empty when switching layers so user sees the physics contrast immediately
    if (changed && this._energy < 0.25) {
      this._energy = 0.72;
    }
    this._barrelVel = 0;
    if (this._isReduced()) {
      this._stageBlend2 = this._stage >= 2 ? 1 : 0;
      this._stageBlend3 = this._stage >= 3 ? 1 : 0;
    }

    for (const btn of this._stepBtns) {
      const active = btn.getAttribute("data-stage") === key;
      btn.setAttribute("aria-selected", active ? "true" : "false");
    }

    const meta = Object.hasOwn(STAGE_META, key) ? STAGE_META[key] : STAGE_META["3"];
    this._titleEl.textContent = meta.title;
    this._subtitleEl.textContent = meta.note;
    this._microStrip.setAttribute("data-visible", this._stage === 3 ? "1" : "0");

    if (changed && emit) {
      this._announce(`已切换到${meta.title}`);
      this.dispatchEvent(new CustomEvent("dp-stage-change", {
        bubbles: true,
        composed: true,
        detail: { stage: this._stage },
      }));
    }
    this._syncLoop();
  }

  _applySpeedAttr(raw, emit) {
    const key = ALLOWED_SPEEDS.has(String(raw)) ? String(raw) : "1";
    const next = Number(key);
    const changed = next !== this._speed;
    this._speed = next;
    this._slowBtn.setAttribute("aria-pressed", this._speed < 0.5 ? "true" : "false");
    if (changed && emit) {
      this._announce(this._speed < 0.5 ? "已开启 0.2 倍慢动作" : "已恢复正常倍速");
      this.dispatchEvent(new CustomEvent("dp-speed-change", {
        bubbles: true,
        composed: true,
        detail: { speed: this._speed },
      }));
    }
  }

  _applyForcesAttr(raw, emit) {
    const next = raw !== "off" && raw !== "false";
    const changed = next !== this._forces;
    this._forces = next;
    this._forceBtn.setAttribute("aria-pressed", this._forces ? "true" : "false");
    if (changed && emit) {
      this._announce(this._forces ? "已显示受力传导箭头" : "已隐藏受力传导箭头");
      this.dispatchEvent(new CustomEvent("dp-forces-change", {
        bubbles: true,
        composed: true,
        detail: { forces: this._forces },
      }));
    }
  }

  _announce(msg) {
    if (this._liveEl) this._liveEl.textContent = msg;
  }

  _clientToScene(cx, cy) {
    const rect = this._canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    const scale = Math.min(rect.width / SCENE.w, rect.height / SCENE.h);
    const ox = (rect.width - SCENE.w * scale) * 0.5;
    const oy = (rect.height - SCENE.h * scale) * 0.5;
    return {
      x: (cx - rect.left - ox) / scale,
      y: (cy - rect.top - oy) / scale,
    };
  }

  _resizeCanvas() {
    if (!this._frame || !this._canvas) return;
    const rect = this._frame.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(160, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this._canvas.width !== Math.round(w * dpr) || this._canvas.height !== Math.round(h * dpr)) {
      this._canvas.width = Math.round(w * dpr);
      this._canvas.height = Math.round(h * dpr);
    }
    this._viewW = w;
    this._viewH = h;
    this._dpr = dpr;
  }

  _readPalette() {
    const cs = getComputedStyle(this._bench);
    const isDark = this.getAttribute("theme") === "dark";
    this._palette = {
      surface: cs.getPropertyValue("--_surface").trim() || (isDark ? "#16181c" : "#ffffff"),
      subtle: cs.getPropertyValue("--_surface-subtle").trim() || (isDark ? "#202329" : "#f4f3ef"),
      ink: cs.getPropertyValue("--_ink").trim() || (isDark ? "#f2f1ed" : "#17181a"),
      muted: cs.getPropertyValue("--_muted").trim() || (isDark ? "#9a9c99" : "#696a68"),
      accent: cs.getPropertyValue("--_accent").trim() || (isDark ? "#e36a4f" : "#c84b31"),
      line: cs.getPropertyValue("--_line").trim() || (isDark ? "rgba(255,255,255,0.12)" : "rgba(23,24,26,0.12)"),
      brass: cs.getPropertyValue("--_brass").trim() || "#c49645",
      steel: cs.getPropertyValue("--_steel").trim() || "#687382",
      springBlue: cs.getPropertyValue("--_spring-blue").trim() || "#3b6ea5",
      isDark,
    };
    this._paletteDirty = false;
  }

  _syncLoop() {
    if (!this.isConnected) return;
    if (this._isReduced()) {
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
      this._lastTs = 0;
      return;
    }
    if (!this._rafId) {
      this._lastTs = 0;
      this._rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  _loop(ts) {
    if (!this.isConnected) {
      this._rafId = 0;
      return;
    }
    if (this._isReduced()) {
      this._rafId = 0;
      return;
    }
    const rawDt = this._lastTs ? (ts - this._lastTs) / 1000 : 1 / 60;
    this._lastTs = ts;
    const dt = clamp(rawDt, 0.001, 0.05);

    this._stepKinematics(dt);
    if (this._microPhase !== this._lastRenderedPhase) {
      this._lastRenderedPhase = this._microPhase;
      this._updateHud(false);
      this._uiTickAccum = 0;
    }
    this._draw();

    this._uiTickAccum += dt;
    if (this._uiTickAccum >= 0.08) {
      this._uiTickAccum = 0;
      this._paletteDirty = true;
      this._updateHud(false);
    }

    this._rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }

  _stepKinematics(rawDt) {
    const dt = rawDt * this._speed;

    // Smooth assembly blend
    const target2 = this._stage >= 2 ? 1 : 0;
    const target3 = this._stage >= 3 ? 1 : 0;
    const blendRate = Math.min(1, rawDt * 7.5);
    this._stageBlend2 += (target2 - this._stageBlend2) * blendRate;
    this._stageBlend3 += (target3 - this._stageBlend3) * blendRate;
    this._windFlash = Math.max(0, this._windFlash - rawDt * 2.8);
    this._impulseFlash = Math.max(0, this._impulseFlash - rawDt * 2.2);

    if (this._dragging) {
      this._microPhase = "winding";
      return;
    }

    if (this._stage === 1) {
      // Unregulated barrel: accelerates hard and dumps all energy in ~0.9s
      if (this._energy > 0.002) {
        const torque = 54 * (0.28 + this._energy);
        this._barrelVel = Math.min(28, this._barrelVel + torque * dt);
        this._barrelAngle += this._barrelVel * dt;
        this._energy = Math.max(0, this._energy - (0.22 + this._barrelVel * 0.055) * dt);
        this._microPhase = "runaway";
      } else {
        this._barrelVel *= Math.exp(-5.5 * dt);
        this._barrelAngle += this._barrelVel * dt;
        if (Math.abs(this._barrelVel) < 0.05) {
          this._barrelVel = 0;
          this._microPhase = "idle";
        }
      }
      this._midAngle = -this._barrelAngle * GEAR_RATIO_BM;
      this._escAngle = this._barrelAngle * GEAR_RATIO_TOTAL;
      return;
    }

    if (this._stage === 2) {
      // Barrel drives intermediate train + escape wheel (still unregulated, slightly more inertia)
      if (this._energy > 0.002) {
        const torque = 28 * (0.25 + this._energy);
        this._barrelVel = Math.min(16, this._barrelVel + torque * dt);
        this._barrelAngle += this._barrelVel * dt;
        this._energy = Math.max(0, this._energy - (0.12 + this._barrelVel * 0.036) * dt);
        this._microPhase = "freewheel";
      } else {
        this._barrelVel *= Math.exp(-4.2 * dt);
        this._barrelAngle += this._barrelVel * dt;
        if (Math.abs(this._barrelVel) < 0.04) {
          this._barrelVel = 0;
          this._microPhase = "idle";
        }
      }
      this._midAngle = -this._barrelAngle * GEAR_RATIO_BM;
      this._escAngle = this._barrelAngle * GEAR_RATIO_TOTAL;
      return;
    }

    // Stage 3: Full Swiss Lever Escapement (isochronous 2.5 beats/s = 1.25 Hz full oscillation)
    if (this._energy > 0.002) {
      const freq = 1.25; // 2.5 ticks/sec at 1x, 0.5 ticks/sec at 0.2x
      const omega = Math.PI * 2 * freq;
      this._oscPhase += omega * dt;

      const amp = 1.85 * (0.35 + 0.65 * Math.sqrt(this._energy));
      this._balanceAngle = amp * Math.sin(this._oscPhase);

      // Each half-cycle [k*PI, (k+1)*PI] crosses zero at (k+0.5)*PI?
      // Wait: sin(phi) crosses 0 at phi = k * PI!
      // Let's align half-cycles centered on each zero-crossing: phi in [(k - 0.5)*PI, (k + 0.5)*PI]
      const halfIdx = Math.floor(this._oscPhase / Math.PI + 0.5);
      const local = this._oscPhase - halfIdx * Math.PI; // in [-PI/2, +PI/2], zero-crossing at local = 0
      const dir = halfIdx % 2 === 0 ? 1 : -1; // +1 going positive, -1 going negative

      const unlockStart = -0.34;
      const impulseStart = -0.14;
      const dropStart = 0.14;
      const lockAgain = 0.30;

      let escProgress = 0; // 0 -> 1 across this half-step (12 deg)
      let forkNorm = -dir; // starts banked on -dir side, flips to +dir side

      if (local < unlockStart) {
        this._microPhase = "lock";
        escProgress = 0;
        forkNorm = -dir;
      } else if (local < impulseStart) {
        this._microPhase = "unlock";
        const u = smoothstep(unlockStart, impulseStart, local);
        escProgress = u * 0.08;
        forkNorm = -dir + dir * u * 0.65;
      } else if (local < dropStart) {
        this._microPhase = "impulse";
        const u = smoothstep(impulseStart, dropStart, local);
        escProgress = 0.08 + u * 0.78;
        forkNorm = -dir * 0.35 + dir * u * 1.35;
        this._impulseFlash = Math.max(this._impulseFlash, 0.95);
      } else if (local < lockAgain) {
        this._microPhase = "drop";
        const u = smoothstep(dropStart, lockAgain, local);
        escProgress = 0.86 + u * 0.14;
        forkNorm = dir;
      } else {
        this._microPhase = "lock";
        escProgress = 1;
        forkNorm = dir;
      }

      if (halfIdx !== this._lastHalfCycle && local >= dropStart) {
        this._lastHalfCycle = halfIdx;
        this._beatCount += 1;
        this._energy = Math.max(0, this._energy - 0.008);
        this.dispatchEvent(new CustomEvent("dp-tick", {
          bubbles: true,
          composed: true,
          detail: {
            phase: this._microPhase,
            beat: this._beatCount,
            energy: Math.round(this._energy * 100),
          },
        }));
      }

      const baseSteps = halfIdx;
      this._escAngle = (baseSteps + escProgress) * ESC_HALF_STEP;
      this._barrelAngle = this._escAngle / GEAR_RATIO_TOTAL;
      this._midAngle = -this._barrelAngle * GEAR_RATIO_BM;
      this._forkAngle = forkNorm * SCENE.anchor.forkMax;
      this._barrelVel = 0;
    } else {
      // Balance wheel gently damps to rest
      this._balanceAngle *= Math.exp(-3.2 * dt);
      this._microPhase = "idle";
    }
  }

  _updateHud(force) {
    const pct = Math.round(this._energy * 100);
    this._energyValEl.textContent = `${pct}%`;
    this._meterFillEl.style.width = `${pct}%`;

    if (this._dragging) {
      this._energySubEl.textContent = "发条簧片收紧蓄能中…";
    } else if (pct <= 1) {
      this._energySubEl.textContent = "储能已耗尽，请上弦";
    } else if (this._stage < 3) {
      this._energySubEl.textContent = "扭矩无节制倾泻中";
    } else {
      this._energySubEl.textContent = "每拍精准释放 0.8% 储能";
    }

    // Rate readout
    if (pct <= 1 && Math.abs(this._barrelVel) < 0.05) {
      this._rateValEl.textContent = "0 Hz · 停摆";
      this._rateSubEl.textContent = "拖动发条盒或点上弦重启";
    } else if (this._stage === 1) {
      const rpm = Math.round((Math.abs(this._barrelVel) * 60) / (Math.PI * 2));
      this._rateValEl.textContent = `${rpm} RPM`;
      this._rateSubEl.textContent = "无阻拦 · 瞬间泄完";
    } else if (this._stage === 2) {
      const escRpm = Math.round((Math.abs(this._barrelVel) * GEAR_RATIO_TOTAL * 60) / (Math.PI * 2));
      this._rateValEl.textContent = `${escRpm} RPM`;
      this._rateSubEl.textContent = `擒纵轮 ${GEAR_RATIO_TOTAL.toFixed(1)}× 加速空转`;
    } else {
      const hz = (2.5 * this._speed).toFixed(1);
      this._rateValEl.textContent = this._speed < 0.5 ? `${hz} 拍/秒 (0.2×)` : "2.5 拍/秒";
      this._rateSubEl.textContent = "等时锁放 · 每拍推进 12°";
    }

    // Micro phase readout
    const phaseInfo = Object.hasOwn(MICRO_PHASES, this._microPhase)
      ? MICRO_PHASES[this._microPhase]
      : MICRO_PHASES.idle;
    this._phaseValEl.textContent = phaseInfo.label;
    this._phaseSubEl.textContent = phaseInfo.hint;

    const stageKey = String(this._stage);
    const meta = Object.hasOwn(STAGE_META, stageKey) ? STAGE_META[stageKey] : STAGE_META["3"];
    this._badgeTextEl.textContent = pct <= 1 && !this._dragging ? "能量耗尽" : meta.badge;
    const isHot = this._microPhase === "impulse" || this._microPhase === "runaway" || this._microPhase === "winding";
    this._badgeEl.setAttribute("data-hot", isHot ? "1" : "0");

    if (this._stage === 3) {
      for (const [k, el] of Object.entries(this._microPills)) {
        el.setAttribute("data-active", k === this._microPhase ? "1" : "0");
      }
    }

    if (force) {
      this._dragHint.textContent = this._isReduced()
        ? "减弱动效模式：点「单步推进」逐拍观察"
        : "拨动左侧发条盒可上弦";
    }
  }

  _draw() {
    if (!this._ctx || !this._viewW || !this._viewH) return;
    if (this._paletteDirty || !this._palette) {
      this._readPalette();
    }

    const ctx = this._ctx;
    const p = this._palette;
    const dpr = this._dpr || 1;
    const vw = this._viewW;
    const vh = this._viewH;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    // Subtle watchmaker blueprint plate grid
    this._drawPlateGrid(ctx, vw, vh, p);

    // Fit 640x360 logical scene cleanly
    const scale = Math.min(vw / SCENE.w, vh / SCENE.h);
    const ox = (vw - SCENE.w * scale) * 0.5;
    const oy = (vh - SCENE.h * scale) * 0.5;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Ghost mounting sockets for unmounted layers so learner sees the 3-step blueprint
    this._drawMountingBlueprints(ctx, p);

    // Layer 2: Transfer Wheel + Escape Wheel (fades/scales in smoothly)
    if (this._stageBlend2 > 0.01) {
      ctx.save();
      ctx.globalAlpha = this._stageBlend2;
      this._drawTransferWheel(ctx, p);
      this._drawEscapeWheelAssembly(ctx, p);
      ctx.restore();
    }

    // Layer 1: Mainspring Barrel (always mounted)
    this._drawMainspringBarrel(ctx, p);

    // Layer 3: Swiss Anchor Fork + Balance Wheel & Hairspring
    if (this._stageBlend3 > 0.01) {
      ctx.save();
      ctx.globalAlpha = this._stageBlend3;
      this._drawAnchorFork(ctx, p);
      this._drawBalanceWheel(ctx, p);
      ctx.restore();
    }

    // Force transmission arrows
    if (this._forces) {
      this._drawForceVectors(ctx, p);
    }

    // Clean horological component captions
    this._drawLabels(ctx, p);

    ctx.restore();
  }

  _drawPlateGrid(ctx, vw, vh, p) {
    ctx.save();
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 0.75;
    ctx.globalAlpha = p.isDark ? 0.45 : 0.6;
    const step = 24;
    ctx.beginPath();
    for (let x = step; x < vw; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, vh);
    }
    for (let y = step; y < vh; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(vw, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawMountingBlueprints(ctx, p) {
    ctx.save();
    ctx.strokeStyle = p.muted;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;

    if (this._stageBlend2 < 0.98) {
      ctx.globalAlpha = (1 - this._stageBlend2) * 0.42;
      this._drawSocket(ctx, SCENE.mid.x, SCENE.mid.y, SCENE.mid.rWheel);
      this._drawSocket(ctx, SCENE.esc.x, SCENE.esc.y, SCENE.esc.rWheel);
    }
    if (this._stageBlend3 < 0.98) {
      ctx.globalAlpha = (1 - this._stageBlend3) * 0.42;
      this._drawSocket(ctx, SCENE.anchor.x, SCENE.anchor.y, 16);
      this._drawSocket(ctx, SCENE.balance.x, SCENE.balance.y, SCENE.balance.r);
    }
    ctx.restore();
  }

  _drawSocket(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawSpurGear(ctx, x, y, pitchR, teeth, angle, fillStyle, strokeStyle, spokes = 4) {
    const addendum = Math.min(4.8, (Math.PI * pitchR) / teeth * 0.56);
    const dedendum = addendum * 1.15;
    const outerR = pitchR + addendum;
    const rootR = Math.max(8, pitchR - dedendum);
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.16;
      const a2 = a0 + step * 0.30;
      const a3 = a0 + step * 0.52;
      const a4 = a0 + step * 0.66;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      } else {
        ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      }
      ctx.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      ctx.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Inner web cutouts if gear is large enough
    if (spokes > 0 && rootR > 26) {
      const innerRim = rootR - 7.5;
      const hubR = Math.max(10, rootR * 0.28);
      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < spokes; i++) {
        const s0 = (i * Math.PI * 2) / spokes + 0.16;
        const s1 = ((i + 1) * Math.PI * 2) / spokes - 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, innerRim, s0, s1);
        ctx.arc(0, 0, hubR, s1, s0, true);
        ctx.closePath();
        ctx.fillStyle = this._palette.subtle;
        ctx.fill();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawMainspringBarrel(ctx, p) {
    const { x, y, r, teeth } = SCENE.barrel;
    const brassFill = p.isDark ? "rgba(212, 168, 87, 0.26)" : "rgba(196, 150, 69, 0.24)";
    const brassStroke = p.brass;

    // Outer toothed barrel drum
    this._drawSpurGear(ctx, x, y, r, teeth, this._barrelAngle, brassFill, brassStroke, 0);

    ctx.save();
    ctx.translate(x, y);

    // Cutaway cavity revealing the spiral mainspring
    const cavityR = r - 9;
    ctx.beginPath();
    ctx.arc(0, 0, cavityR, 0, Math.PI * 2);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = brassStroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Spiral mainspring (tightens inward toward the arbor as energy rises!)
    const turns = 3.2 + this._energy * 2.4;
    const rStart = 13.5;
    const rEnd = cavityR - 3.5;
    const steps = 110;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Nonlinear bunching near center when energy is high
      const radialT = Math.pow(t, 1 + this._energy * 0.65);
      const rad = rStart + (rEnd - rStart) * radialT;
      const ang = this._barrelAngle * 0.35 + t * turns * Math.PI * 2;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = this._energy > 0.05 ? p.springBlue : p.muted;
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.stroke();

    // Interactive winding glow ring when dragging or winding
    if (this._dragging || this._windFlash > 0.02) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = this._dragging ? 0.65 : this._windFlash * 0.5;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Center winding arbor
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Screw slot rotating with barrel
    ctx.save();
    ctx.rotate(this._barrelAngle);
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    // Small ruby center jewel dot
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();

    // Ratchet click pawl at top-left (prevents spring unwinding backward)
    ctx.beginPath();
    ctx.moveTo(-r - 12, -r + 10);
    ctx.quadraticCurveTo(-r + 4, -r - 4, -r * 0.38, -r + 2);
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r - 12, -r + 10, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = p.steel;
    ctx.fill();

    ctx.restore();
  }

  _drawTransferWheel(ctx, p) {
    const { x, y, rPinion, pinionTeeth, rWheel, wheelTeeth } = SCENE.mid;
    const wheelFill = p.isDark ? "rgba(212, 168, 87, 0.22)" : "rgba(196, 150, 69, 0.20)";
    const pinionFill = p.isDark ? "rgba(154, 165, 181, 0.32)" : "rgba(104, 115, 130, 0.24)";

    // Main transfer wheel (meshes with escape pinion)
    this._drawSpurGear(ctx, x, y, rWheel, wheelTeeth, this._midAngle, wheelFill, p.brass, 5);
    // Coaxial pinion (meshes with barrel gear)
    this._drawSpurGear(ctx, x, y, rPinion, pinionTeeth, this._midAngle + 0.14, pinionFill, p.steel, 0);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.restore();
  }

  _drawEscapeWheelAssembly(ctx, p) {
    const { x, y, rPinion, pinionTeeth, rWheel, teeth } = SCENE.esc;
    const pinionFill = p.isDark ? "rgba(154, 165, 181, 0.28)" : "rgba(104, 115, 130, 0.22)";

    // Lower coaxial pinion driven by transfer wheel
    this._drawSpurGear(ctx, x, y, rPinion, pinionTeeth, this._escAngle + 0.22, pinionFill, p.steel, 0);

    // Authentic 15-tooth Swiss Club-Tooth Escape Wheel
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this._escAngle);

    const innerRim = rWheel * 0.70;
    const outerRim = rWheel * 0.77;
    const tipR = rWheel;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const baseA = i * step;
      // Forward-raked Swiss club tooth with flat impulse heel/tip
      const rootLead = baseA;
      const tipLead = baseA + step * 0.42;
      const tipTrail = baseA + step * 0.56;
      const rootTrail = baseA + step * 0.30;

      const p0x = Math.cos(rootLead) * outerRim;
      const p0y = Math.sin(rootLead) * outerRim;
      const p1x = Math.cos(tipLead) * tipR;
      const p1y = Math.sin(tipLead) * tipR;
      const p2x = Math.cos(tipTrail) * (tipR - 2.4);
      const p2y = Math.sin(tipTrail) * (tipR - 2.4);
      const p3x = Math.cos(rootTrail) * outerRim;
      const p3y = Math.sin(rootTrail) * outerRim;

      if (i === 0) ctx.moveTo(p0x, p0y);
      else ctx.lineTo(p0x, p0y);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
    }
    ctx.closePath();

    // Fill tooth rim
    ctx.fillStyle = p.isDark ? "rgba(212, 168, 87, 0.34)" : "rgba(196, 150, 69, 0.30)";
    ctx.fill();
    ctx.strokeStyle = p.brass;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Cut out wheel interior leaving 5 slender curved horological spokes
    ctx.beginPath();
    ctx.arc(0, 0, innerRim, 0, Math.PI * 2);
    ctx.fillStyle = p.subtle;
    ctx.fill();
    ctx.strokeStyle = p.brass;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Draw 5 spokes
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * innerRim, Math.sin(a) * innerRim);
      ctx.strokeStyle = p.brass;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Center hub + ruby jewel
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.brass;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();

    ctx.restore();
  }

  _drawAnchorFork(ctx, p) {
    const ax = SCENE.anchor.x;
    const ay = SCENE.anchor.y;
    const ex = SCENE.esc.x;
    const ey = SCENE.esc.y;
    const wx = SCENE.balance.x;
    const wy = SCENE.balance.y;

    // Base angle from anchor pivot to balance wheel center
    const tailBaseAng = Math.atan2(wy - ay, wx - ax);

    ctx.save();
    ctx.translate(ax, ay);

    // Banking pins (fixed limit pins on the mainplate)
    for (const side of [-1, 1]) {
      const pinAng = tailBaseAng + side * (SCENE.anchor.forkMax + 0.085);
      const pinDist = 68;
      const px = Math.cos(pinAng) * pinDist;
      const py = Math.sin(pinAng) * pinDist;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.brass;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Rotate anchor fork around its pivot
    ctx.rotate(this._forkAngle);

    // Coordinates of Entry Pallet (top-left) and Exit Pallet (bottom-left) in fork-local frame
    const entryX = ex + 60 * Math.cos(-0.77) - ax;
    const entryY = ey + 60 * Math.sin(-0.77) - ay;
    const exitX = ex + 60 * Math.cos(0.28) - ax;
    const exitY = ey + 60 * Math.sin(0.28) - ay;

    // Steel anchor arms + lever shaft
    ctx.strokeStyle = p.steel;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Entry arm (curved bridge to entry pallet)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(entryX * 0.48, entryY - 12, entryX, entryY);
    ctx.lineWidth = 5.2;
    ctx.stroke();

    // Exit arm (curved bridge to exit pallet)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(exitX * 0.45, exitY + 10, exitX, exitY);
    ctx.lineWidth = 5.2;
    ctx.stroke();

    // Lever shaft toward balance wheel roller
    const tailLen = Math.hypot(wx - ax, wy - ay) - SCENE.balance.rRoller - 2;
    const tx = Math.cos(tailBaseAng) * tailLen;
    const ty = Math.sin(tailBaseAng) * tailLen;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tx, ty);
    ctx.lineWidth = 4.6;
    ctx.stroke();

    // Fork horns (U-notch embracing roller impulse pin)
    const perpX = -Math.sin(tailBaseAng);
    const perpY = Math.cos(tailBaseAng);
    const hornTipX = Math.cos(tailBaseAng) * (tailLen + 11);
    const hornTipY = Math.sin(tailBaseAng) * (tailLen + 11);
    ctx.beginPath();
    ctx.moveTo(hornTipX + perpX * 8, hornTipY + perpY * 8);
    ctx.lineTo(tx + perpX * 4.5, ty + perpY * 4.5);
    ctx.lineTo(tx - perpX * 4.5, ty - perpY * 4.5);
    ctx.lineTo(hornTipX - perpX * 8, hornTipY - perpY * 8);
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Draw Ruby Entry & Exit Pallet Jewels with distinct Locking Face & Impulse Plane
    const activeImpulse = this._microPhase === "impulse";
    const activeLock = this._microPhase === "lock";
    this._drawPalletJewel(ctx, entryX, entryY, -2.35, p, activeLock, activeImpulse);
    this._drawPalletJewel(ctx, exitX, exitY, 2.55, p, activeLock, activeImpulse);

    // Anchor pivot cap + ruby jewel
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();

    ctx.restore();
  }

  _drawPalletJewel(ctx, x, y, rot, p, highlightLock, highlightImpulse) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Trapezoidal synthetic ruby pallet stone (longer side = locking face, beveled tip = impulse plane)
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(4, -9);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 11); // angled impulse plane from (4,5) to (-4,11)
    ctx.closePath();

    ctx.fillStyle = p.accent;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Highlight Locking Face (left vertical edge) when locked
    if (highlightLock) {
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(-4, 10.5);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Highlight Impulse Plane (beveled bottom tip) during impulse transfer
    if (highlightImpulse) {
      ctx.beginPath();
      ctx.moveTo(4, 5);
      ctx.lineTo(-4, 11);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawBalanceWheel(ctx, p) {
    const { x, y, r, rRoller } = SCENE.balance;
    const ang = this._balanceAngle;

    ctx.save();
    ctx.translate(x, y);

    // Fixed outer hairspring stud pin (anchored to balance bridge)
    const studR = 46;
    ctx.beginPath();
    ctx.arc(0, -studR, 4, 0, Math.PI * 2);
    ctx.fillStyle = p.steel;
    ctx.fill();

    // Breathing Archimedean Spiral Hairspring (游丝)
    // Expands slightly when ang > 0, contracts when ang < 0
    const breath = 1 + ang * 0.045;
    const coils = 4.75;
    const r0 = 11;
    const r1 = studR;
    const pts = 140;
    ctx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      // Inner collet rotates with balance wheel, outer end stays pinned at stud (-PI/2)
      const easeOut = 1 - t;
      const localRot = ang * easeOut * easeOut;
      const theta = -Math.PI / 2 - (1 - t) * coils * Math.PI * 2 + localRot;
      const rad = r0 + (r1 - r0) * t * (1 + (breath - 1) * Math.sin(t * Math.PI));
      const px = Math.cos(theta) * rad;
      const py = Math.sin(theta) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = p.springBlue;
    ctx.lineWidth = 1.65;
    ctx.lineCap = "round";
    ctx.stroke();

    // Rotating Balance Wheel assembly
    ctx.save();
    ctx.rotate(ang);

    // 3 slender balance spokes
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (rRoller - 2), Math.sin(a) * (rRoller - 2));
      ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
      ctx.strokeStyle = p.brass;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    // Heavy outer balance rim (moment of inertia!)
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.arc(0, 0, r - 8.5, 0, Math.PI * 2, true);
    ctx.fillStyle = p.isDark ? "rgba(212, 168, 87, 0.36)" : "rgba(196, 150, 69, 0.34)";
    ctx.fill();
    ctx.strokeStyle = p.brass;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 12 micro-poise timing screws around rim
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const sx = Math.cos(a) * (r + 3.2);
      const sy = Math.sin(a) * (r + 3.2);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = p.brass;
      ctx.fill();
    }

    // Inner Impulse Roller Disc (圆盘)
    ctx.beginPath();
    ctx.arc(0, 0, rRoller, 0, Math.PI * 2);
    ctx.fillStyle = p.isDark ? "rgba(154, 165, 181, 0.16)" : "rgba(104, 115, 130, 0.12)";
    ctx.fill();
    ctx.strokeStyle = p.steel;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Ruby Impulse Pin (圆盘钉) facing left toward anchor fork notch at ang = 0
    const pinR = rRoller - 4.5;
    const pinAng = Math.PI + Math.atan2(SCENE.anchor.y - y, SCENE.anchor.x - x) - Math.PI;
    const pinX = Math.cos(pinAng) * pinR;
    const pinY = Math.sin(pinAng) * pinR;
    ctx.beginPath();
    ctx.arc(pinX, pinY, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Center balance staff jewel
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  _drawForceVectors(ctx, p) {
    if (this._energy <= 0.004 && !this._dragging) return;
    const strength = clamp(0.35 + this._energy * 0.65, 0.35, 1);

    ctx.save();
    // 1. Barrel torque arc
    this._drawCurvedArrow(
      ctx,
      SCENE.barrel.x,
      SCENE.barrel.y,
      SCENE.barrel.r + 14,
      -2.2,
      -1.15,
      !this._dragging,
      p.accent,
      strength
    );

    // 2. Gear train push vectors (when layer 2+)
    if (this._stageBlend2 > 0.5) {
      const m1x = (SCENE.barrel.x + SCENE.mid.x) * 0.5 + 14;
      const m1y = (SCENE.barrel.y + SCENE.mid.y) * 0.5 - 6;
      this._drawStraightArrow(ctx, m1x - 8, m1y - 12, m1x + 12, m1y + 14, p.accent, strength * 0.9);

      const m2x = (SCENE.mid.x + SCENE.esc.x) * 0.5 + 6;
      const m2y = (SCENE.mid.y + SCENE.esc.y) * 0.5 + 4;
      this._drawStraightArrow(ctx, m2x - 10, m2y + 10, m2x + 14, m2y - 12, p.accent, strength * 0.9);
    }

    // 3. Escapement lock / impulse / hairspring restoring vectors (layer 3)
    if (this._stageBlend3 > 0.5) {
      const contactX = SCENE.esc.x + 54;
      const contactY = SCENE.esc.y - 26;

      if (this._microPhase === "impulse" || this._impulseFlash > 0.25) {
        // Bright impulse push from escape tooth -> pallet -> fork -> balance roller
        const boost = Math.max(0.75, this._impulseFlash);
        this._drawStraightArrow(ctx, contactX - 10, contactY + 4, contactX + 26, contactY - 14, p.accent, boost);
        this._drawStraightArrow(ctx, SCENE.anchor.x + 28, SCENE.anchor.y + 4, SCENE.balance.x - 36, SCENE.balance.y + 2, p.accent, boost);
        this._drawVectorTag(ctx, SCENE.anchor.x + 6, SCENE.anchor.y - 46, "冲面传冲", p.accent, p);
      } else if (this._microPhase === "lock") {
        // Radial blocking reaction at locking face
        this._drawStraightArrow(ctx, contactX + 18, contactY - 10, contactX - 6, contactY + 8, p.springBlue, 0.9);
        this._drawVectorTag(ctx, SCENE.anchor.x + 4, SCENE.anchor.y - 46, "锁面锁止", p.springBlue, p);
      } else if (this._microPhase === "unlock") {
        this._drawVectorTag(ctx, SCENE.anchor.x + 4, SCENE.anchor.y - 46, "圆盘钉释锁", p.accent, p);
      }

      // Hairspring restoring arc around balance wheel
      if (Math.abs(this._balanceAngle) > 0.22) {
        const cw = this._balanceAngle < 0;
        this._drawCurvedArrow(
          ctx,
          SCENE.balance.x,
          SCENE.balance.y,
          SCENE.balance.r + 12,
          cw ? -0.9 : 0.9,
          cw ? -0.15 : 0.15,
          cw,
          p.springBlue,
          clamp(Math.abs(this._balanceAngle) / 1.8, 0.35, 0.95)
        );
      }
    }

    ctx.restore();
  }

  _drawCurvedArrow(ctx, cx, cy, r, a0, a1, clockwise, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1, !clockwise);
    ctx.stroke();

    const tipX = cx + Math.cos(a1) * r;
    const tipY = cy + Math.sin(a1) * r;
    const tangent = a1 + (clockwise ? Math.PI / 2 : -Math.PI / 2);
    this._drawArrowHead(ctx, tipX, tipY, tangent, 7.5);
    ctx.restore();
  }

  _drawStraightArrow(ctx, x0, y0, x1, y1, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    this._drawArrowHead(ctx, x1, y1, Math.atan2(y1 - y0, x1 - x0), 7.5);
    ctx.restore();
  }

  _drawArrowHead(ctx, x, y, ang, size) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(ang - 0.48) * size, y - Math.sin(ang - 0.48) * size);
    ctx.lineTo(x - Math.cos(ang + 0.48) * size, y - Math.sin(ang + 0.48) * size);
    ctx.closePath();
    ctx.fill();
  }

  _drawVectorTag(ctx, x, y, text, color, p) {
    ctx.save();
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const tw = ctx.measureText(text).width;
    const padX = 7;
    const w = tw + padX * 2;
    const h = 20;
    ctx.fillStyle = p.surface;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  _drawLabels(ctx, p) {
    ctx.save();
    ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const drawCaption = (x, y, text, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.muted;
      ctx.fillText(text, x, y);
    };

    drawCaption(SCENE.barrel.x, SCENE.barrel.y + SCENE.barrel.r + 16, "发条盒", 0.95);
    drawCaption(SCENE.esc.x + 10, SCENE.esc.y + SCENE.esc.rWheel + 16, "擒纵轮", 0.35 + this._stageBlend2 * 0.6);
    drawCaption(SCENE.anchor.x, SCENE.anchor.y + 72, "擒纵叉", 0.35 + this._stageBlend3 * 0.6);
    drawCaption(SCENE.balance.x, SCENE.balance.y + SCENE.balance.r + 16, "游丝摆轮", 0.35 + this._stageBlend3 * 0.6);

    // Subtle pallet face legend in bottom-right corner on layer 3
    if (this._stageBlend3 > 0.6) {
      ctx.globalAlpha = this._stageBlend3 * 0.78;
      ctx.font = '500 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = "right";
      ctx.fillStyle = p.muted;
      ctx.fillText("红宝石瓦：白边 = 锁面 · 金边 = 冲面", SCENE.w - 14, SCENE.h - 20);
    }

    ctx.restore();
  }
}

if (!customElements.get("dp-mechanical-escapement")) {
  customElements.define("dp-mechanical-escapement", DpMechanicalEscapement);
}

export { DpMechanicalEscapement };
