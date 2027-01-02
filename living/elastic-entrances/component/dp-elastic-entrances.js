/**
 * <dp-elastic-entrances> — 精致弹性入场动效对照台
 *
 * 参考 Vibe Design Tips 027 (Elastic Entrances, https://vibedesign.tips/027-elastic-entrances/)
 * 的五条原则与实测参数，原生零依赖独立实现。
 *
 * 属性：kind (card | button | badge | list)、speed (1 | 0.5 | 0.25)、theme="dark"、reduced-motion
 * 方法：replay()、reset()
 * 事件：dp-kind-change、dp-speed-change、dp-replay
 */

const KINDS = {
  card: {
    label: "卡片",
    desc: "居中浮层由 0.94 轻弹落位，背景轻退不弹跳，内部标题滞后 26ms 跟进。",
    naiveMeta: "240ms · ease-out · 整块硬出",
    duration: 320,
    opacityRatio: 0.44,
    bounce: 1.38,
    squash: 0.92,
    stagger: 26,
    offset: 8,
  },
  button: {
    label: "按钮",
    desc: "贴触发角纵轴压扁弹出，+6.6% 微过冲回正，选项逐行错峰滑入。",
    naiveMeta: "220ms · ease-out · 无方向原点",
    duration: 360,
    opacityRatio: 0.47,
    bounce: 1.45,
    squash: 0.86,
    stagger: 30,
    offset: 7,
  },
  badge: {
    label: "徽章",
    desc: "新状态徽章从停靠顶边微弹落下，既有条目按同一曲线顺滑让位。",
    naiveMeta: "220ms · ease-out · 邻居瞬跳",
    duration: 340,
    opacityRatio: 0.46,
    bounce: 1.42,
    squash: 0.90,
    stagger: 24,
    offset: 10,
  },
  list: {
    label: "列表",
    desc: "容器先立住，条目逐行上浮 8px 伴 3px 柔焦渐清，32ms 错峰止于第 5 项。",
    naiveMeta: "240ms · ease-out · 全行同帧蹦出",
    duration: 300,
    opacityRatio: 0.52,
    bounce: 1.12,
    squash: 0.96,
    stagger: 32,
    offset: 8,
  },
};

const SPEEDS = [
  { value: 1, label: "1×" },
  { value: 0.5, label: "0.5×" },
  { value: 0.25, label: "0.25×" },
];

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
  --card-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 8px 20px -10px rgba(0, 0, 0, 0.14);
  --pop-shadow: 0 2px 6px rgba(0, 0, 0, 0.08), 0 14px 28px -12px rgba(0, 0, 0, 0.18);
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
  --card-shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 12px 24px -12px rgba(0, 0, 0, 0.55);
  --pop-shadow: 0 4px 10px rgba(0, 0, 0, 0.42), 0 18px 34px -12px rgba(0, 0, 0, 0.65);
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
button:focus-visible, input[type="range"]:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.shell {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 16px;
  box-shadow: var(--card-shadow);
  container-type: inline-size;
  min-width: 0;
}

/* 顶部控制栏 */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  background: var(--subtle);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.62);
  max-width: 100%;
}
.seg-btn {
  min-height: 30px;
  padding: 0 11px;
  border-radius: calc(var(--radius) * 0.44);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--muted);
  white-space: nowrap;
  transition: background-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
}
.seg-btn[aria-selected="true"],
.seg-btn[aria-pressed="true"] {
  background: var(--bg);
  color: var(--ink);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.seg-btn:active { transform: scale(0.96); }

.right-ctl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.replay-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 34px;
  padding: 0 13px;
  border-radius: calc(var(--radius) * 0.56);
  background: var(--accent);
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  transition: opacity 140ms ease-out, transform 120ms ease-out;
}
.replay-btn:active { transform: scale(0.96); }
.replay-btn svg { width: 13px; height: 13px; flex: none; }

@media (hover: hover) and (pointer: fine) {
  .seg-btn:not([aria-selected="true"]):not([aria-pressed="true"]):hover { color: var(--ink); }
  .replay-btn:hover { opacity: 0.9; }
  .reset-btn:hover { color: var(--ink); background: var(--subtle); }
}

.summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 12px;
  margin: 12px 2px 12px;
}
.summary-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--muted);
}
.rm-pill {
  display: none;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 99px;
  background: var(--accent-soft);
  color: var(--accent);
}
:host([reduced-motion]) .rm-pill { display: inline-flex; }
@media (prefers-reduced-motion: reduce) {
  .rm-pill { display: inline-flex; }
}

/* 左右对照舞台 */
.lanes {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}
.lane {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.lane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 2px;
  font-size: 12px;
}
.lane-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--muted);
}
.lane.elastic .lane-title { color: var(--accent); }
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
  opacity: 0.55;
}
.lane.elastic .dot {
  background: var(--accent);
  opacity: 1;
}
.lane-meta {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stage {
  position: relative;
  height: 224px;
  border-radius: calc(var(--radius) * 0.75);
  border: 1px solid var(--line);
  background: var(--subtle);
  overflow: hidden;
  display: grid;
  place-items: center;
  padding: 14px;
}
.lane.elastic .stage {
  border-color: color-mix(in srgb, var(--accent) 30%, var(--line));
}

/* ---- 场景 1：卡片浮层 ---- */
.card-scene {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}
.backdrop-grid {
  position: absolute;
  inset: 4px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  opacity: 0.45;
  pointer-events: none;
}
.bg-tile {
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--bg);
}
.modal-card {
  position: relative;
  z-index: 2;
  width: min(100%, 238px);
  padding: 14px;
  border-radius: calc(var(--radius) * 0.72);
  background: var(--bg);
  border: 1px solid var(--line);
  box-shadow: var(--pop-shadow);
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.mc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mc-chip {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--accent-soft);
  color: var(--accent);
}
.mc-time {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.mc-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ink);
}
.mc-body {
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
}
.mc-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}
.mc-btn {
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 7px;
  background: var(--subtle);
  color: var(--ink);
  border: 1px solid var(--line);
}
.mc-btn.primary {
  background: var(--accent);
  color: #ffffff;
  border-color: transparent;
}

/* ---- 场景 2：按钮触发菜单 ---- */
.menu-scene {
  width: min(100%, 224px);
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  padding-top: 6px;
  gap: 7px;
}
.trigger-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--line);
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}
.trigger-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}
.menu-pop {
  width: 100%;
  padding: 6px;
  border-radius: calc(var(--radius) * 0.68);
  background: var(--bg);
  border: 1px solid var(--line);
  box-shadow: var(--pop-shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  border-radius: 7px;
  font-size: 12px;
  color: var(--ink);
}
.menu-row.is-hi {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}
.menu-kbd {
  font-size: 10.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

/* ---- 场景 3：徽章提醒与让位 ---- */
.badge-scene {
  width: min(100%, 242px);
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}
.badge-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 11px;
  background: var(--bg);
  border: 1px solid var(--line);
  box-shadow: 0 2px 8px -4px rgba(0, 0, 0, 0.12);
}
.badge-item.is-new {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
}
.badge-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.badge-ico {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  flex: none;
}
.badge-item:not(.is-new) .badge-ico {
  background: var(--subtle);
  color: var(--muted);
}
.badge-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.badge-tag {
  font-size: 10.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  flex: none;
}
.badge-item.is-new .badge-tag {
  color: var(--accent);
  font-weight: 600;
}

/* ---- 场景 4：列表错峰柔焦 ---- */
.list-scene {
  width: min(100%, 250px);
  padding: 8px;
  border-radius: calc(var(--radius) * 0.72);
  background: var(--bg);
  border: 1px solid var(--line);
  box-shadow: var(--card-shadow);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 7px;
  background: var(--subtle);
}
.list-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.list-num {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 10.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: grid;
  place-items: center;
  flex: none;
}
.list-name {
  font-size: 12px;
  font-weight: 500;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.list-val {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  flex: none;
}

/* 底部实时曲线 + 微调面板 */
.tuner {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  display: grid;
  grid-template-columns: 186px minmax(0, 1fr);
  gap: 14px;
  align-items: center;
}
.curve-box {
  border-radius: calc(var(--radius) * 0.62);
  border: 1px solid var(--line);
  background: var(--subtle);
  padding: 8px 10px 6px;
}
.curve-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 4px;
}
.curve-peak {
  color: var(--accent);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.curve-svg {
  display: block;
  width: 100%;
  height: 64px;
  overflow: visible;
}
.sliders {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.slider-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) 52px;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}
.slider-label {
  color: var(--muted);
  white-space: nowrap;
}
.slider-val {
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  font-size: 11.5px;
  color: var(--ink);
}
input[type="range"] {
  width: 100%;
  min-width: 0;
  height: 4px;
  border-radius: 99px;
  background: var(--line);
  accent-color: var(--accent);
  cursor: pointer;
}
.tuner-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 2px;
}
.token-readout {
  font-size: 11px;
  color: var(--muted);
  font-family: ui-monospace, "SF Mono", "Geist Mono", monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.reset-btn {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--muted);
  padding: 3px 8px;
  border-radius: 6px;
  transition: background-color 140ms ease-out, color 140ms ease-out;
  flex: none;
}
.reset-btn[hidden] { display: none; }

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

@container (max-width: 560px) {
  .lanes { grid-template-columns: minmax(0, 1fr); }
  .stage { height: 204px; }
  .tuner { grid-template-columns: minmax(0, 1fr); }
  .curve-box { display: flex; align-items: center; gap: 12px; }
  .curve-head { flex-direction: column; align-items: flex-start; margin-bottom: 0; min-width: 68px; }
  .curve-svg { height: 50px; }
}
@container (max-width: 390px) {
  .shell { padding: 12px; }
  .seg-btn { padding: 0 8px; font-size: 12px; }
  .replay-btn { padding: 0 10px; }
}
`;

/** 精确求三次贝塞尔 y(x)，x1=0.2, y1=bounce, x2=0.35, y2=1 */
function cubicBezierAt(t, p1, p2) {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function evalCubicBezierY(x, x1, y1, x2, y2) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) * 0.5;
    if (cubicBezierAt(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return cubicBezierAt((lo + hi) * 0.5, y1, y2);
}

function measureOvershoot(y1) {
  let peak = 1;
  let peakX = 1;
  for (let i = 1; i <= 60; i++) {
    const x = i / 60;
    const y = evalCubicBezierY(x, 0.2, y1, 0.35, 1);
    if (y > peak) {
      peak = y;
      peakX = x;
    }
  }
  return { pct: Math.max(0, (peak - 1) * 100), peak, peakX };
}

class DpElasticEntrances extends HTMLElement {
  static observedAttributes = ["kind", "speed", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._kind = "card";
    this._speed = 1;
    this._params = { ...KINDS.card };
    this._dirty = false;
    this._anims = [];
    this._raf = 0;
    this._playStart = 0;
    this._playDur = 360;
    this._mounted = false;
  }

  connectedCallback() {
    if (!this._mounted) {
      this._renderSkeleton();
      this._mounted = true;
    }
    this._syncFromAttrs();
    this._renderStages();
    this._updateControls();
    this._drawCurve(1);
    requestAnimationFrame(() => this.replay(false));
  }

  disconnectedCallback() {
    this._cancelAll();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._mounted) return;
    if (name === "kind" && newVal && KINDS[newVal]) {
      this._setKind(newVal, true);
    } else if (name === "speed") {
      const n = Number(newVal);
      if ([1, 0.5, 0.25].includes(n)) {
        this._speed = n;
        this._updateControls();
        this.replay(false);
      }
    } else if (name === "reduced-motion") {
      this.replay(false);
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

  _syncFromAttrs() {
    const k = this.getAttribute("kind");
    if (k && KINDS[k]) {
      this._kind = k;
      this._params = { ...KINDS[k] };
    }
    const s = Number(this.getAttribute("speed"));
    if ([1, 0.5, 0.25].includes(s)) this._speed = s;
  }

  _renderSkeleton() {
    const kindTabs = Object.entries(KINDS)
      .map(
        ([k, v]) =>
          `<button class="seg-btn" type="button" role="tab" data-kind="${k}" aria-selected="${k === this._kind}">${v.label}</button>`
      )
      .join("");
    const speedBtns = SPEEDS.map(
      (s) =>
        `<button class="seg-btn" type="button" data-speed="${s.value}" aria-pressed="${s.value === this._speed}">${s.label}</button>`
    ).join("");

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <div class="toolbar">
          <div class="seg" role="tablist" aria-label="入场元素类型">${kindTabs}</div>
          <div class="right-ctl">
            <div class="seg" role="group" aria-label="播放倍率">${speedBtns}</div>
            <button class="replay-btn" type="button" id="replayBtn" aria-label="同步重播入场动效">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/>
                <path d="M13.5 2.8v2.7h-2.7"/>
              </svg>
              <span>重播</span>
            </button>
          </div>
        </div>

        <div class="summary">
          <p class="summary-text" id="descText"></p>
          <span class="rm-pill">减弱动效 · 仅淡入</span>
        </div>

        <div class="lanes">
          <div class="lane naive">
            <div class="lane-head">
              <span class="lane-title"><i class="dot" aria-hidden="true"></i>生硬默认</span>
              <span class="lane-meta" id="naiveMeta"></span>
            </div>
            <div class="stage" id="naiveStage" data-dp-clip-ok="1" aria-hidden="true"></div>
          </div>

          <div class="lane elastic">
            <div class="lane-head">
              <span class="lane-title"><i class="dot" aria-hidden="true"></i>弹性入场</span>
              <span class="lane-meta" id="elasticMeta"></span>
            </div>
            <div class="stage" id="elasticStage" data-dp-clip-ok="1" aria-hidden="true"></div>
          </div>
        </div>

        <div class="tuner">
          <div class="curve-box">
            <div class="curve-head">
              <span>进度曲线</span>
              <span class="curve-peak" id="peakLabel">+5.0%</span>
            </div>
            <svg class="curve-svg" viewBox="0 0 160 66" id="curveSvg" aria-hidden="true">
              <line x1="6" y1="54" x2="154" y2="54" stroke="var(--line)" stroke-width="1"/>
              <line x1="6" y1="16" x2="154" y2="16" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 3"/>
              <path id="naivePath" fill="none" stroke="var(--muted)" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.65"/>
              <path id="elasticPath" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>
              <circle id="peakDot" r="3" fill="var(--accent)" opacity="0.45"/>
              <circle id="playDot" r="3.8" fill="var(--accent)"/>
            </svg>
          </div>

          <div class="sliders">
            <label class="slider-row">
              <span class="slider-label">过冲弹度</span>
              <input type="range" id="slBounce" min="1" max="1.9" step="0.02" aria-label="过冲弹度">
              <span class="slider-val" id="valBounce"></span>
            </label>
            <label class="slider-row">
              <span class="slider-label">初始压扁</span>
              <input type="range" id="slSquash" min="0.72" max="1" step="0.01" aria-label="初始压扁比例">
              <span class="slider-val" id="valSquash"></span>
            </label>
            <label class="slider-row">
              <span class="slider-label">层间错峰</span>
              <input type="range" id="slStagger" min="0" max="70" step="2" aria-label="层间错峰毫秒">
              <span class="slider-val" id="valStagger"></span>
            </label>
            <div class="tuner-foot">
              <span class="token-readout" id="tokenReadout"></span>
              <button class="reset-btn" type="button" id="resetBtn" hidden>重置默认</button>
            </div>
          </div>
        </div>
        <div class="sr-only" aria-live="polite" id="liveRegion"></div>
      </div>
    `;

    const root = this.shadowRoot;
    const tablist = root.querySelector('[role="tablist"]');
    tablist.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-kind]");
      if (btn) this._setKind(btn.dataset.kind, true);
    });
    tablist.addEventListener("keydown", (e) => {
      const tabs = [...tablist.querySelectorAll("[data-kind]")];
      const idx = tabs.findIndex((t) => t.dataset.kind === this._kind);
      let next = -1;
      if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        tabs[next].focus();
        this._setKind(tabs[next].dataset.kind, true);
      }
    });

    root.querySelectorAll("[data-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = Number(btn.dataset.speed);
        if (s === this._speed) return;
        this._speed = s;
        this.setAttribute("speed", String(s));
        this._updateControls();
        this.replay(true);
        this.dispatchEvent(new CustomEvent("dp-speed-change", { detail: { speed: s }, bubbles: true }));
      });
    });

    root.getElementById("replayBtn").addEventListener("click", () => this.replay(true));
    root.getElementById("resetBtn").addEventListener("click", () => this.reset());

    const bindSlider = (id, key) => {
      const el = root.getElementById(id);
      el.addEventListener("input", () => {
        this._params[key] = Number(el.value);
        this._dirty = true;
        this._updateControls();
        this._drawCurve(1);
      });
      el.addEventListener("change", () => this.replay(true));
    };
    bindSlider("slBounce", "bounce");
    bindSlider("slSquash", "squash");
    bindSlider("slStagger", "stagger");
  }

  _setKind(kind, emit) {
    if (!KINDS[kind]) return;
    this._kind = kind;
    this._params = { ...KINDS[kind] };
    this._dirty = false;
    if (this.getAttribute("kind") !== kind) this.setAttribute("kind", kind);
    this._renderStages();
    this._updateControls();
    this._drawCurve(1);
    this.replay(false);
    if (emit) {
      this._announce(`已切换至${KINDS[kind].label}入场对照`);
      this.dispatchEvent(new CustomEvent("dp-kind-change", { detail: { kind }, bubbles: true }));
    }
  }

  reset() {
    this._params = { ...KINDS[this._kind] };
    this._dirty = false;
    this._updateControls();
    this._drawCurve(1);
    this.replay(true);
  }

  _updateControls() {
    const root = this.shadowRoot;
    const preset = KINDS[this._kind];
    const p = this._params;
    const ov = measureOvershoot(p.bounce);

    root.querySelectorAll("[data-kind]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.kind === this._kind));
      b.tabIndex = b.dataset.kind === this._kind ? 0 : -1;
    });
    root.querySelectorAll("[data-speed]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === this._speed));
    });

    root.getElementById("descText").textContent = preset.desc;
    root.getElementById("naiveMeta").textContent = preset.naiveMeta;
    const opMs = Math.round(p.duration * p.opacityRatio);
    root.getElementById("elasticMeta").textContent =
      `${p.duration}ms · +${ov.pct.toFixed(1)}% 过冲 · 透明 ${opMs}ms`;

    root.getElementById("slBounce").value = String(p.bounce);
    root.getElementById("valBounce").textContent = `+${ov.pct.toFixed(1)}%`;
    root.getElementById("slSquash").value = String(p.squash);
    root.getElementById("valSquash").textContent = `${Math.round(p.squash * 100)}%`;
    root.getElementById("slStagger").value = String(p.stagger);
    root.getElementById("valStagger").textContent = `${p.stagger}ms`;

    root.getElementById("peakLabel").textContent =
      ov.pct > 0.2 ? `峰值 +${ov.pct.toFixed(1)}%` : "平滑无过冲";
    root.getElementById("tokenReadout").textContent =
      `cubic-bezier(0.2, ${p.bounce.toFixed(2)}, 0.35, 1) · ${p.duration}ms`;
    root.getElementById("resetBtn").hidden = !this._dirty;
  }

  _sceneHtml(side) {
    if (this._kind === "card") {
      return `
        <div class="card-scene">
          <div class="backdrop-grid" data-part="backdrop">
            <div class="bg-tile"></div><div class="bg-tile"></div><div class="bg-tile"></div>
            <div class="bg-tile"></div><div class="bg-tile"></div><div class="bg-tile"></div>
          </div>
          <div class="modal-card" data-part="surface">
            <div class="mc-top" data-part="inner" data-idx="0">
              <span class="mc-chip">${side === "elastic" ? "弹性浮层" : "默认浮层"}</span>
              <span class="mc-time">v2.4</span>
            </div>
            <div class="mc-title" data-part="inner" data-idx="1">导出参数快照</div>
            <div class="mc-body" data-part="inner" data-idx="2">确认后将当前曲线与时长写入样式令牌。</div>
            <div class="mc-actions" data-part="inner" data-idx="3">
              <span class="mc-btn primary">写入令牌</span>
              <span class="mc-btn">取消</span>
            </div>
          </div>
        </div>
      `;
    }
    if (this._kind === "button") {
      return `
        <div class="menu-scene">
          <div class="trigger-pill">
            <i class="trigger-dot"></i><span>快捷操作</span>
          </div>
          <div class="menu-pop" data-part="surface">
            <div class="menu-row is-hi" data-part="inner" data-idx="0"><span>复制曲线代码</span><span class="menu-kbd">⌘C</span></div>
            <div class="menu-row" data-part="inner" data-idx="1"><span>设为默认预设</span><span class="menu-kbd">⌘D</span></div>
            <div class="menu-row" data-part="inner" data-idx="2"><span>切换触发方向</span><span class="menu-kbd">⌘F</span></div>
            <div class="menu-row" data-part="inner" data-idx="3"><span>查看无障碍说明</span><span class="menu-kbd">?</span></div>
          </div>
        </div>
      `;
    }
    if (this._kind === "badge") {
      return `
        <div class="badge-scene">
          <div class="badge-item is-new" data-part="surface">
            <div class="badge-left">
              <span class="badge-ico">✓</span>
              <span class="badge-label">样式变量已同步</span>
            </div>
            <span class="badge-tag">刚刚</span>
          </div>
          <div class="badge-item" data-part="neighbor" data-idx="0">
            <div class="badge-left">
              <span class="badge-ico">2</span>
              <span class="badge-label">双主题对比度检查通过</span>
            </div>
            <span class="badge-tag">12s 前</span>
          </div>
          <div class="badge-item" data-part="neighbor" data-idx="1">
            <div class="badge-left">
              <span class="badge-ico">1</span>
              <span class="badge-label">构建预览包就绪</span>
            </div>
            <span class="badge-tag">1m 前</span>
          </div>
        </div>
      `;
    }
    const items = [
      ["01", "矢量图标包", "18 KB"],
      ["02", "排版字阶表", "6 KB"],
      ["03", "色板语义集", "9 KB"],
      ["04", "阴影层次组", "4 KB"],
    ];
    return `
      <div class="list-scene" data-part="surface">
        ${items
          .map(
            ([n, name, size], idx) => `
          <div class="list-row" data-part="inner" data-idx="${idx}">
            <div class="list-left">
              <span class="list-num">${n}</span>
              <span class="list-name">${name}</span>
            </div>
            <span class="list-val">${size}</span>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  _renderStages() {
    this.shadowRoot.getElementById("naiveStage").innerHTML = this._sceneHtml("naive");
    this.shadowRoot.getElementById("elasticStage").innerHTML = this._sceneHtml("elastic");
  }

  _cancelAll() {
    for (const a of this._anims) {
      try { a.cancel(); } catch {}
    }
    this._anims = [];
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }

  _track(anim) {
    if (anim) this._anims.push(anim);
    return anim;
  }

  replay(announce = true) {
    this._cancelAll();
    const scale = 1 / this._speed;
    const reduced = this._isReduced;
    const p = this._params;
    const naiveStage = this.shadowRoot.getElementById("naiveStage");
    const elasticStage = this.shadowRoot.getElementById("elasticStage");

    const naiveDur = Math.round(240 * scale);
    const elDur = Math.round(p.duration * scale);
    const opDur = Math.round(p.duration * p.opacityRatio * scale);
    const elasticEase = `cubic-bezier(0.2, ${p.bounce.toFixed(2)}, 0.35, 1)`;
    const crispEase = "cubic-bezier(0.22, 1, 0.36, 1)";

    this._playNaive(naiveStage, naiveDur, reduced);
    this._playElastic(elasticStage, elDur, opDur, elasticEase, crispEase, scale, reduced);

    this._playDur = reduced ? 150 : elDur + p.stagger * 3 * scale;
    this._playStart = performance.now();
    this._animateCurveDot(reduced);

    if (announce) {
      this._announce(`已按 ${this._speed} 倍速重播${KINDS[this._kind].label}入场对比`);
      this.dispatchEvent(new CustomEvent("dp-replay", { detail: { kind: this._kind, speed: this._speed }, bubbles: true }));
    }
  }

  _playNaive(stage, dur, reduced) {
    const surface = stage.querySelector('[data-part="surface"]');
    const neighbors = stage.querySelectorAll('[data-part="neighbor"]');
    if (!surface) return;
    if (reduced) {
      this._track(surface.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" }));
      return;
    }
    surface.style.transformOrigin = "center center";
    this._track(
      surface.animate(
        [
          { opacity: 0, transform: "translateY(10px) scale(0.96)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ],
        { duration: dur, easing: "ease-out", fill: "backwards" }
      )
    );
    // 徽章生硬对照：邻居瞬间硬跳到位
    neighbors.forEach((n) => {
      this._track(
        n.animate(
          [{ transform: "translateY(-44px)" }, { transform: "translateY(-44px)", offset: 0.99 }, { transform: "translateY(0)" }],
          { duration: Math.round(dur * 0.45), easing: "linear" }
        )
      );
    });
  }

  _playElastic(stage, dur, opDur, elasticEase, crispEase, scale, reduced) {
    const surface = stage.querySelector('[data-part="surface"]');
    const backdrop = stage.querySelector('[data-part="backdrop"]');
    const inners = [...stage.querySelectorAll('[data-part="inner"]')];
    const neighbors = [...stage.querySelectorAll('[data-part="neighbor"]')];
    const p = this._params;
    if (!surface) return;

    if (reduced) {
      this._track(surface.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" }));
      return;
    }

    if (this._kind === "card") {
      surface.style.transformOrigin = "center center";
      const sy = p.squash;
      const sx = Math.min(0.99, sy + 0.04);
      this._track(
        surface.animate(
          [
            { transform: `translateY(${p.offset}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})` },
            { transform: "translateY(0) scale(1, 1)" },
          ],
          { duration: dur, easing: elasticEase, fill: "backwards" }
        )
      );
      this._track(surface.animate([{ opacity: 0 }, { opacity: 1 }], { duration: opDur, easing: "ease-out", fill: "backwards" }));
      if (backdrop) {
        this._track(
          backdrop.animate(
            [
              { transform: "scale(1)", filter: "blur(0px)" },
              { transform: "scale(0.95)", filter: "blur(2.5px)" },
            ],
            { duration: Math.round(dur * 1.05), easing: "cubic-bezier(0.2, 0.9, 0.1, 1)", fill: "both" }
          )
        );
      }
      inners.forEach((el, i) => {
        const delay = Math.round((p.stagger * 0.7 + i * p.stagger * 0.45) * scale);
        this._track(
          el.animate(
            [
              { opacity: 0.15, transform: "translateY(6px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: Math.round(dur * 0.68), delay, easing: crispEase, fill: "backwards" }
          )
        );
      });
    } else if (this._kind === "button") {
      surface.style.transformOrigin = "16px top";
      const sx = Math.min(0.98, p.squash + 0.1);
      this._track(
        surface.animate(
          [
            { transform: `translateY(-${p.offset}px) scale(${sx.toFixed(3)}, ${p.squash.toFixed(3)})` },
            { transform: "translateY(0) scale(1, 1)" },
          ],
          { duration: dur, easing: elasticEase, fill: "backwards" }
        )
      );
      this._track(surface.animate([{ opacity: 0 }, { opacity: 1 }], { duration: opDur, easing: "ease-out", fill: "backwards" }));
      inners.forEach((el, i) => {
        const delay = Math.round((20 + i * p.stagger) * scale);
        this._track(
          el.animate(
            [
              { opacity: 0.2, transform: "translateX(-8px)" },
              { opacity: 1, transform: "translateX(0)" },
            ],
            { duration: Math.round(240 * scale), delay, easing: crispEase, fill: "backwards" }
          )
        );
      });
    } else if (this._kind === "badge") {
      surface.style.transformOrigin = "center top";
      const sx = Math.min(0.98, p.squash + 0.04);
      this._track(
        surface.animate(
          [
            { transform: `translateY(-${p.offset}px) scale(${sx.toFixed(3)}, ${p.squash.toFixed(3)})` },
            { transform: "translateY(0) scale(1, 1)" },
          ],
          { duration: dur, easing: elasticEase, fill: "backwards" }
        )
      );
      this._track(surface.animate([{ opacity: 0 }, { opacity: 1 }], { duration: opDur, easing: "ease-out", fill: "backwards" }));
      neighbors.forEach((el, i) => {
        const delay = Math.round(i * p.stagger * 0.6 * scale);
        this._track(
          el.animate(
            [{ transform: "translateY(-44px)" }, { transform: "translateY(0)" }],
            { duration: dur, delay, easing: crispEase, fill: "backwards" }
          )
        );
      });
    } else {
      // list: 容器先立住，子项逐行柔焦上浮错峰
      surface.style.transformOrigin = "center top";
      this._track(
        surface.animate(
          [
            { opacity: 0.2, transform: `scale(0.98, ${Math.max(0.93, p.squash).toFixed(3)})` },
            { opacity: 1, transform: "scale(1, 1)" },
          ],
          { duration: Math.round(dur * 0.8), easing: crispEase, fill: "backwards" }
        )
      );
      inners.forEach((el, i) => {
        const delay = Math.round((18 + Math.min(i, 5) * p.stagger) * scale);
        this._track(
          el.animate(
            [
              { opacity: 0, transform: `translateY(${p.offset}px) scale(0.98)`, filter: "blur(3px)" },
              { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0px)" },
            ],
            { duration: dur, delay, easing: p.bounce > 1.15 ? elasticEase : crispEase, fill: "backwards" }
          )
        );
      });
    }
  }

  _drawCurve(progress) {
    const root = this.shadowRoot;
    const p = this._params;
    const x0 = 6;
    const x1 = 154;
    const y0 = 54;
    const y1 = 16;
    const spanX = x1 - x0;
    const spanY = y0 - y1;

    const ptsElastic = [];
    const ptsNaive = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ye = evalCubicBezierY(t, 0.2, p.bounce, 0.35, 1);
      const yn = evalCubicBezierY(t, 0, 0, 0.58, 1);
      ptsElastic.push(`${(x0 + t * spanX).toFixed(1)},${(y0 - ye * spanY).toFixed(1)}`);
      ptsNaive.push(`${(x0 + t * spanX).toFixed(1)},${(y0 - yn * spanY).toFixed(1)}`);
    }
    root.getElementById("elasticPath").setAttribute("d", "M" + ptsElastic.join(" L"));
    root.getElementById("naivePath").setAttribute("d", "M" + ptsNaive.join(" L"));

    const ov = measureOvershoot(p.bounce);
    const peakDot = root.getElementById("peakDot");
    peakDot.setAttribute("cx", (x0 + ov.peakX * spanX).toFixed(1));
    peakDot.setAttribute("cy", (y0 - ov.peak * spanY).toFixed(1));
    peakDot.setAttribute("opacity", ov.pct > 0.2 ? "0.45" : "0");

    const playDot = root.getElementById("playDot");
    const clamped = Math.max(0, Math.min(1, progress));
    const curY = evalCubicBezierY(clamped, 0.2, p.bounce, 0.35, 1);
    playDot.setAttribute("cx", (x0 + clamped * spanX).toFixed(1));
    playDot.setAttribute("cy", (y0 - curY * spanY).toFixed(1));
  }

  _animateCurveDot(reduced) {
    if (reduced) {
      this._drawCurve(1);
      return;
    }
    const tick = (now) => {
      const t = Math.min(1, (now - this._playStart) / Math.max(120, this._playDur));
      this._drawCurve(t);
      if (t < 1) {
        this._raf = requestAnimationFrame(tick);
      } else {
        this._raf = 0;
      }
    };
    this._raf = requestAnimationFrame(tick);
  }

  _announce(msg) {
    const el = this.shadowRoot.getElementById("liveRegion");
    if (!el) return;
    el.textContent = "";
    requestAnimationFrame(() => { el.textContent = msg; });
  }
}

if (!customElements.get("dp-elastic-entrances")) {
  customElements.define("dp-elastic-entrances", DpElasticEntrances);
}
export default DpElasticEntrances;
