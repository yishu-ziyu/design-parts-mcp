/**
 * <dp-tactile-rotary-knob> — 工业硬件触感旋钮与机械拨杆控制舱
 *
 * 原创原生 Web Component（零外部依赖）。
 * 触感材质层次、圆锥金属拉丝光泽与物理微阻尼设计思路参考 X 收藏 209（kosta.fyi/skills/tactile-design）。
 * 全部代码、物理阻尼/棘轮卡位模型、SVG/CSS 硬件结构与合成机械音效均为原创实现。
 *
 * 属性：
 *   feel="detent" | "smooth"          物理手感（12 档清脆齿感卡位 / 无极顺滑阻尼）
 *   channel="gain" | "filter" | "drive" 参数通道
 *   value="0".."100"                  归一化数值（0–100）
 *   armed="true" | "false"            防误触拨杆通断状态（LIVE / STBY）
 *   guard="locked" | "open"           金属护桥锁扣状态
 *   lang="zh" | "en"                  界面语言
 *   theme="dark"                      深色模式
 *   reduced-motion                    减弱动效
 *
 * 事件：dp-change、dp-feel-change、dp-guard-change、dp-toggle-change
 * 方法：setValue(v)、setFeel(feel)、setChannel(ch)、setGuard(open)、setArmed(armed)、demoSweep()
 */

const LED_COUNT = 25;
const DETENT_COUNT = 12;
const MIN_ANGLE = -135;
const MAX_ANGLE = 135;
const ARC_SPAN = MAX_ANGLE - MIN_ANGLE;

const CHANNELS = {
  gain: {
    zh: "增益",
    en: "GAIN",
    code: "CH-01 · GAIN",
    unit: "dB",
    nominal: 2 / 3,
    format(v) {
      const db = -24 + v * 36;
      const rounded = Math.abs(db) < 0.05 ? 0 : db;
      const sign = rounded > 0 ? "+" : "";
      return `${sign}${rounded.toFixed(1)} dB`;
    },
  },
  filter: {
    zh: "滤波",
    en: "CUTOFF",
    code: "CH-02 · LPF",
    unit: "Hz",
    nominal: 0.5,
    format(v) {
      const hz = 80 * Math.pow(225, v);
      if (hz >= 1000) return `${(hz / 1000).toFixed(2)} kHz`;
      return `${Math.round(hz)} Hz`;
    },
  },
  drive: {
    zh: "阻尼驱动",
    en: "DRIVE",
    code: "CH-03 · DRV",
    unit: "%",
    nominal: 0.5,
    format(v) {
      return `${(v * 100).toFixed(1)} %`;
    },
  },
};

const COPY = {
  zh: {
    podTitle: "触感旋钮控制舱",
    podSub: "精密圆锥拉丝旋钮 · 25 LED 环 · 护桥拨杆",
    feelSmooth: "无极阻尼",
    feelDetent: "12 档卡位",
    feelGroup: "旋钮物理手感",
    channelGroup: "参数通道",
    soundOff: "静音",
    soundOn: "机械音",
    soundLabel: "切换合成机械触感音",
    knobAria: "精密金属触感旋钮",
    knobHintSmooth: "上下或绕外圈拖动 · 滚轮 / 方向键 · Shift 微调",
    knobHintDetent: "12 档棘轮磁吸卡位 · 拖过阻力点清脆落槽",
    knobHintFine: "精细微调中（0.25× 灵敏度）",
    knobHintStby: "旁路待机中 · 可预调旋钮数值再合闸输出",
    minLabel: "MIN",
    maxLabel: "MAX",
    live: "LIVE",
    stby: "STBY",
    liveText: "输出接通",
    stbyText: "待机旁路",
    detentTag: (idx) => `齿位 ${String(idx + 1).padStart(2, "0")}/${DETENT_COUNT}`,
    smoothTag: "粘滞阻尼 · 无极",
    resDetent: "12-STEP",
    resSmooth: "INF-DAMP",
    interlockTitle: "防误触主控拨杆",
    guardLockedBadge: "护桥已锁",
    guardOpenBadge: "护桥已开",
    btnOpenGuard: "抬起金属护桥",
    btnCloseGuard: "合上护桥锁定",
    btnSwitchOff: "拨至待机 STBY",
    btnSwitchOn: "拨至接通 LIVE",
    guardAriaOpen: "合上金属护桥锁扣",
    guardAriaLocked: "抬起金属护桥锁扣以解锁拨杆",
    toggleAria: "防误触主控机械拨杆",
    statusInit: "拖动旋钮感受 12 档齿感卡位，或先抬起右侧金属护桥切换主控拨杆",
    statusFeelSmooth: "已切换至「无极顺滑阻尼」：粘滞惯性追踪，支持 Shift 0.25× 微调",
    statusFeelDetent: (idx) => `已切换至「12 档清脆齿感卡位」：吸附至第 ${idx + 1} 档`,
    statusDetentSnap: (idx, val) => `清脆卡入第 ${idx + 1}/${DETENT_COUNT} 档 · ${val}`,
    statusSmoothMove: (val, deg) => `无极微调 · ${val}（转角 ${deg}）`,
    statusGuardOpened: "金属护桥已抬起 · 拨杆解锁，可安全切换 LIVE / STBY",
    statusGuardClosed: (armed) => `金属护桥已合上锁定 · 拨杆防误触保护中（当前 ${armed ? "LIVE" : "STBY"}）`,
    statusBlocked: "护桥已锁扣：请先抬起上方金属护桥，再拨动机械开关",
    statusArmedOn: (val) => `拨杆已拨至 LIVE · 主路输出接通（当前 ${val}）`,
    statusArmedOff: "拨杆已拨至 STBY · 输出已旁路，LED 环进入低功耗待机",
    statusReset: (val) => `双击复位至标称基准点 · ${val}`,
    statusSoundOn: "已开启纯合成机械触感音（卡位棘轮与金属拨杆声）",
    statusSoundOff: "已切回静音模式",
  },
  en: {
    podTitle: "Tactile Rotary Pod",
    podSub: "Conic brushed dial · 25-LED ring · Guarded toggle",
    feelSmooth: "Smooth",
    feelDetent: "12-Detent",
    feelGroup: "Knob mechanical feel",
    channelGroup: "Parameter channel",
    soundOff: "Muted",
    soundOn: "Clicks",
    soundLabel: "Toggle synthesized mechanical click sound",
    knobAria: "Precision machined rotary knob",
    knobHintSmooth: "Drag vertically or around ring · Wheel / Keys · Shift fine",
    knobHintDetent: "12-step magnetic ratchet · Push past tension to snap",
    knobHintFine: "Fine precision active (0.25× sensitivity)",
    knobHintStby: "Standby bypass · Pre-dial value safely before arming",
    minLabel: "MIN",
    maxLabel: "MAX",
    live: "LIVE",
    stby: "STBY",
    liveText: "Output Live",
    stbyText: "Standby",
    detentTag: (idx) => `DETENT ${String(idx + 1).padStart(2, "0")}/${DETENT_COUNT}`,
    smoothTag: "VISCOUS · FREE",
    resDetent: "12-STEP",
    resSmooth: "INF-DAMP",
    interlockTitle: "Guarded Master Toggle",
    guardLockedBadge: "LOCKED",
    guardOpenBadge: "UNLATCHED",
    btnOpenGuard: "Lift metal guard",
    btnCloseGuard: "Latch guard shut",
    btnSwitchOff: "Throw to STBY",
    btnSwitchOn: "Throw to LIVE",
    guardAriaOpen: "Close metallic safety guard",
    guardAriaLocked: "Lift metallic safety guard to unlock toggle",
    toggleAria: "Guarded master mechanical toggle switch",
    statusInit: "Turn the brushed dial to feel 12-step detents, or lift the metal guard to throw the toggle",
    statusFeelSmooth: "Switched to Smooth Viscous Damping: continuous glide with Shift 0.25× fine control",
    statusFeelDetent: (idx) => `Switched to 12-Detent Ratchet: locked into step ${idx + 1}/${DETENT_COUNT}`,
    statusDetentSnap: (idx, val) => `Snapped to detent ${idx + 1}/${DETENT_COUNT} · ${val}`,
    statusSmoothMove: (val, deg) => `Smooth sweep · ${val} (${deg})`,
    statusGuardOpened: "Metal safety guard lifted · Toggle switch unlocked",
    statusGuardClosed: (armed) => `Metal safety guard latched · Accidental flip prevented (${armed ? "LIVE" : "STBY"})`,
    statusBlocked: "Guard is latched: lift the metal safety bridge first to throw the switch",
    statusArmedOn: (val) => `Toggle thrown LIVE · Output engaged (${val})`,
    statusArmedOff: "Toggle thrown STBY · Output bypassed, LED ring dimmed",
    statusReset: (val) => `Double-clicked to nominal calibration · ${val}`,
    statusSoundOn: "Synthesized tactile clicks enabled (ratchet & toggle clack)",
    statusSoundOff: "Audio muted",
  },
};

const STYLES = `
*, *::before, *::after {
  box-sizing: border-box;
}

:host {
  display: block;
  width: 100%;
  max-width: 604px;
  min-width: 0;
  container-type: inline-size;

  --bg: var(--dp-surface, #f4f3ef);
  --bg-subtle: var(--dp-surface-subtle, #e9e7e1);
  --ink: var(--dp-ink, #18191d);
  --muted: var(--dp-muted, #696d76);
  --accent: var(--dp-accent, #d9531e);
  --line: var(--dp-line, rgba(24, 25, 29, 0.12));
  --radius: var(--dp-radius, 20px);

  --chassis-hi: rgba(255, 255, 255, 0.82);
  --chassis-shade: rgba(24, 25, 29, 0.08);
  --chassis-shadow:
    0 1px 2px rgba(24, 25, 29, 0.05),
    0 14px 30px -14px rgba(24, 25, 29, 0.14);

  --well-inset:
    inset 0 2px 5px rgba(24, 25, 29, 0.09),
    inset 0 0 0 1px rgba(24, 25, 29, 0.05),
    0 1px 0 rgba(255, 255, 255, 0.72);

  /* Machined aluminum knob surface (light) */
  --metal-hi: #f6f6f3;
  --metal-mid: #d6d7d2;
  --metal-lo: #a9acb0;
  --metal-edge: #7b7f86;
  --metal-cap-hi: #f2f2ef;
  --metal-cap-lo: #cfd1cc;
  --knurl-a: #c3c5c0;
  --knurl-b: #8f9399;
  --knob-cast:
    0 14px 24px -8px rgba(18, 20, 26, 0.34),
    0 5px 10px -3px rgba(18, 20, 26, 0.22),
    0 1px 2px rgba(18, 20, 26, 0.20);
  --knob-cast-active:
    0 10px 18px -8px rgba(18, 20, 26, 0.36),
    0 3px 7px -2px rgba(18, 20, 26, 0.26),
    0 1px 2px rgba(18, 20, 26, 0.22);

  /* LED lenses */
  --led-off: rgba(24, 25, 29, 0.18);
  --led-off-inset: inset 0 1px 1.5px rgba(0, 0, 0, 0.32);

  /* LCD panel */
  --lcd-bg: color-mix(in srgb, var(--bg-subtle) 78%, var(--ink) 9%);
  --lcd-bezel-shadow:
    inset 0 2px 6px rgba(24, 25, 29, 0.16),
    inset 0 0 0 1px rgba(24, 25, 29, 0.08),
    0 1px 0 rgba(255, 255, 255, 0.75);
  --lcd-scan: rgba(24, 25, 29, 0.032);
  --vu-off: rgba(24, 25, 29, 0.11);

  /* Toggle hardware */
  --nut-top: #e8e9e5;
  --nut-bot: #adb0b6;
  --bat-hi: #f8f8f6;
  --bat-mid: #c9ccd1;
  --bat-lo: #747982;
  --guard-metal-top: rgba(242, 243, 246, 0.92);
  --guard-metal-bot: rgba(182, 187, 196, 0.90);
  --guard-rail: #8d929c;

  --key-top: color-mix(in srgb, var(--bg) 94%, #ffffff 6%);
  --key-bot: color-mix(in srgb, var(--bg-subtle) 92%, var(--ink) 4%);
  --key-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.82),
    inset 0 -1px 0 rgba(24, 25, 29, 0.08),
    0 1px 2px rgba(24, 25, 29, 0.08);
  --key-shadow-press:
    inset 0 1px 2px rgba(24, 25, 29, 0.18),
    inset 0 0 0 transparent,
    0 0 0 transparent;

  font-family: var(--dp-font, Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

:host([theme="dark"]) {
  --bg: var(--dp-surface, #1a1c21);
  --bg-subtle: var(--dp-surface-subtle, #23262e);
  --ink: var(--dp-ink, #f1f2f5);
  --muted: var(--dp-muted, #9298a6);
  --accent: var(--dp-accent, #ff7340);
  --line: var(--dp-line, rgba(255, 255, 255, 0.10));

  --chassis-hi: rgba(255, 255, 255, 0.07);
  --chassis-shade: rgba(0, 0, 0, 0.45);
  --chassis-shadow:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 18px 36px -14px rgba(0, 0, 0, 0.56);

  --well-inset:
    inset 0 2px 7px rgba(0, 0, 0, 0.48),
    inset 0 0 0 1px rgba(0, 0, 0, 0.34),
    0 1px 0 rgba(255, 255, 255, 0.06);

  /* Dark anodized titanium knob */
  --metal-hi: #4b505d;
  --metal-mid: #323640;
  --metal-lo: #1e2128;
  --metal-edge: #111318;
  --metal-cap-hi: #424753;
  --metal-cap-lo: #242730;
  --knurl-a: #3b404c;
  --knurl-b: #1b1d24;
  --knob-cast:
    0 16px 28px -8px rgba(0, 0, 0, 0.72),
    0 6px 12px -3px rgba(0, 0, 0, 0.52),
    0 1px 3px rgba(0, 0, 0, 0.45);
  --knob-cast-active:
    0 11px 20px -8px rgba(0, 0, 0, 0.76),
    0 4px 8px -2px rgba(0, 0, 0, 0.56),
    0 1px 2px rgba(0, 0, 0, 0.5);

  --led-off: rgba(255, 255, 255, 0.12);
  --led-off-inset: inset 0 1px 2px rgba(0, 0, 0, 0.72);

  --lcd-bg: color-mix(in srgb, var(--bg-subtle) 76%, #000000 24%);
  --lcd-bezel-shadow:
    inset 0 2px 8px rgba(0, 0, 0, 0.58),
    inset 0 0 0 1px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.06);
  --lcd-scan: rgba(255, 255, 255, 0.025);
  --vu-off: rgba(255, 255, 255, 0.10);

  --nut-top: #4b505d;
  --nut-bot: #22252d;
  --bat-hi: #9aa2b2;
  --bat-mid: #575d6d;
  --bat-lo: #232730;
  --guard-metal-top: rgba(124, 132, 148, 0.88);
  --guard-metal-bot: rgba(62, 67, 80, 0.88);
  --guard-rail: #656c7c;

  --key-top: color-mix(in srgb, var(--bg-subtle) 92%, #ffffff 8%);
  --key-bot: color-mix(in srgb, var(--bg) 90%, #000000 10%);
  --key-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.10),
    inset 0 -1px 0 rgba(0, 0, 0, 0.36),
    0 1px 3px rgba(0, 0, 0, 0.32);
  --key-shadow-press:
    inset 0 1px 3px rgba(0, 0, 0, 0.54),
    inset 0 0 0 transparent,
    0 0 0 transparent;
}

.mono {
  font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}

/* Outer machined chassis */
.chassis {
  position: relative;
  width: 100%;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 18px 18px 16px;
  box-shadow:
    inset 0 1px 0 var(--chassis-hi),
    inset 0 -1px 0 var(--chassis-shade),
    var(--chassis-shadow);
}

/* Subtle corner hex bolts */
.bolt {
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, var(--metal-hi), var(--metal-lo));
  box-shadow:
    inset 0 1px 1.5px rgba(0, 0, 0, 0.34),
    0 0.5px 0 var(--chassis-hi);
  pointer-events: none;
  opacity: 0.72;
}
.bolt::after {
  content: "";
  position: absolute;
  left: 1.5px;
  right: 1.5px;
  top: 3px;
  height: 1px;
  background: rgba(0, 0, 0, 0.34);
  transform: rotate(-28deg);
}
.bolt-tl { top: 9px; left: 9px; }
.bolt-tr { top: 9px; right: 9px; }
.bolt-bl { bottom: 9px; left: 9px; }
.bolt-br { bottom: 9px; right: 9px; }

/* Header bar */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 12px;
  flex-wrap: wrap;
  padding: 0 4px 14px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.pilot-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--led-off);
  box-shadow: var(--led-off-inset);
  transition: background-color 180ms ease-out, box-shadow 220ms ease-out;
}
.pilot-dot.is-live {
  background: var(--accent);
  box-shadow:
    0 0 0 1.5px color-mix(in srgb, var(--accent) 26%, transparent),
    0 0 8px color-mix(in srgb, var(--accent) 68%, transparent);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.title {
  font-size: 14px;
  font-weight: 620;
  letter-spacing: -0.015em;
  line-height: 1.25;
  color: var(--ink);
}

.sub {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.3;
}

.head-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* Segmented physical rocker */
.seg-track {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.5);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.08);
}

.seg-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font: 560 11.5px/1 inherit;
  padding: 6px 9px;
  border-radius: calc(var(--radius) * 0.36);
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 140ms ease-out,
    color 140ms ease-out,
    border-color 140ms ease-out,
    box-shadow 140ms ease-out,
    transform 110ms ease-out;
}
.seg-btn[aria-pressed="true"] {
  background: linear-gradient(180deg, var(--key-top), var(--key-bot));
  border-color: var(--line);
  color: var(--ink);
  box-shadow: var(--key-shadow);
}
.seg-btn:active {
  transform: translateY(0.5px);
}
.seg-btn:focus-visible,
.sound-btn:focus-visible,
.ch-btn:focus-visible,
.action-btn:focus-visible,
.guard-hit:focus-visible,
.lever-hit:focus-visible,
.knob-rotor:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.sound-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 9px;
  border-radius: calc(var(--radius) * 0.45);
  border: 1px solid var(--line);
  background: linear-gradient(180deg, var(--key-top), var(--key-bot));
  color: var(--muted);
  font: 550 11.5px/1 inherit;
  cursor: pointer;
  box-shadow: var(--key-shadow);
  transition:
    color 140ms ease-out,
    border-color 140ms ease-out,
    box-shadow 140ms ease-out,
    transform 110ms ease-out;
}
.sound-btn[aria-pressed="true"] {
  color: var(--accent);
  border-color: color-mix(in srgb, var(--accent) 44%, var(--line));
}
.sound-btn:active {
  transform: translateY(1px);
  box-shadow: var(--key-shadow-press);
}
.sound-btn svg {
  width: 13px;
  height: 13px;
  flex: none;
}

/* Main hardware deck */
.deck {
  display: grid;
  grid-template-columns: minmax(236px, 1.05fr) minmax(220px, 1fr);
  gap: 16px;
  align-items: stretch;
}

/* Left bay: Rotary Knob + 25 LED ring */
.knob-bay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 12px 12px;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.72);
  box-shadow: var(--well-inset);
  min-width: 0;
}

.dial-stage {
  position: relative;
  width: 214px;
  height: 214px;
  display: grid;
  place-items: center;
  touch-action: none;
  flex: none;
}

/* Outer LED ring container */
.led-ring {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.led-pip {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 5.5px;
  height: 5.5px;
  margin-left: -2.75px;
  margin-top: -2.75px;
  border-radius: 50%;
  background: var(--led-off);
  box-shadow: var(--led-off-inset);
  pointer-events: auto;
  cursor: pointer;
  transition:
    background-color 90ms ease-out,
    box-shadow 120ms ease-out,
    transform 120ms ease-out,
    opacity 180ms ease-out;
}
.led-pip.is-lit {
  background: var(--accent);
  box-shadow:
    inset 0 0.5px 1px rgba(255, 255, 255, 0.55),
    0 0 6px color-mix(in srgb, var(--accent) 55%, transparent);
}
.led-pip.is-tip {
  background: var(--accent);
  box-shadow:
    inset 0 0.5px 1.5px rgba(255, 255, 255, 0.85),
    0 0 0 1.5px color-mix(in srgb, var(--accent) 28%, transparent),
    0 0 11px color-mix(in srgb, var(--accent) 82%, transparent);
}
.dial-stage.is-stby .led-pip.is-lit {
  opacity: 0.24;
  box-shadow: none;
}
.dial-stage.is-stby .led-pip.is-tip {
  opacity: 0.52;
  box-shadow: 0 0 4px color-mix(in srgb, var(--accent) 30%, transparent);
}

/* 12 Detent mechanical hash marks */
.detent-ring {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 180ms ease-out;
}
.dial-stage.is-detent .detent-ring {
  opacity: 1;
}

.detent-tick {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 2px;
  height: 5px;
  margin-left: -1px;
  margin-top: -2.5px;
  border-radius: 1px;
  background: var(--muted);
  opacity: 0.45;
  transition: background-color 110ms ease-out, opacity 110ms ease-out;
}
.detent-tick.is-active {
  background: var(--accent);
  opacity: 0.95;
}

/* Silkscreen MIN / MAX marks */
.arc-label {
  position: absolute;
  bottom: 14px;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--muted);
  opacity: 0.78;
  pointer-events: none;
}
.arc-label-min { left: 26px; }
.arc-label-max { right: 26px; }

/* Recessed circular collar beneath the metal knob */
.knob-collar {
  position: relative;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 50% 42%, rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.22));
  box-shadow:
    inset 0 2px 6px rgba(0, 0, 0, 0.26),
    0 1px 0 var(--chassis-hi);
}

/* Stationary cast shadow under the knob */
.knob-shadow-plate {
  position: absolute;
  width: 126px;
  height: 126px;
  border-radius: 50%;
  box-shadow: var(--knob-cast);
  pointer-events: none;
  transition: box-shadow 140ms ease-out, transform 140ms ease-out;
}
.dial-stage.is-dragging .knob-shadow-plate {
  box-shadow: var(--knob-cast-active);
  transform: scale(0.985);
}

/* Interactive knob button/slider */
.knob-rotor {
  position: relative;
  width: 126px;
  height: 126px;
  border-radius: 50%;
  cursor: grab;
  touch-action: none;
  display: grid;
  place-items: center;
  transition: transform 120ms cubic-bezier(0.23, 1, 0.32, 1);
}
.dial-stage.is-dragging .knob-rotor {
  cursor: grabbing;
  transform: scale(0.992);
}

/* Rotating knurled metallic skirt */
.knob-knurl {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background:
    repeating-conic-gradient(
      from 0deg,
      var(--knurl-a) 0deg 2.5deg,
      var(--knurl-b) 2.5deg 5deg
    );
  border: 1px solid var(--metal-edge);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.35),
    inset 0 -2px 3px rgba(0, 0, 0, 0.38);
  will-change: transform;
}

/* Non-rotating directional lighting glaze on the knurled bevel */
.knob-knurl-light {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: linear-gradient(
    145deg,
    rgba(255, 255, 255, 0.32) 0%,
    rgba(255, 255, 255, 0.04) 45%,
    rgba(0, 0, 0, 0.28) 100%
  );
  pointer-events: none;
}

/* Machined conic brushed aluminum top face */
.knob-cap {
  position: relative;
  width: 108px;
  height: 108px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 50% 50%, transparent 56%, rgba(0, 0, 0, 0.10) 100%),
    conic-gradient(
      from 28deg,
      var(--metal-hi) 0deg,
      var(--metal-mid) 46deg,
      var(--metal-lo) 92deg,
      var(--metal-mid) 136deg,
      var(--metal-hi) 182deg,
      var(--metal-mid) 226deg,
      var(--metal-lo) 274deg,
      var(--metal-mid) 318deg,
      var(--metal-hi) 360deg
    );
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.22),
    inset 0 1.5px 1.5px rgba(255, 255, 255, 0.62),
    inset 0 -1.5px 2px rgba(0, 0, 0, 0.28);
  pointer-events: none;
}

/* Ultra-fine concentric brushed micro-grooves */
.knob-grain {
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background:
    repeating-radial-gradient(
      circle at 50% 50%,
      rgba(255, 255, 255, 0.055) 0px 1px,
      rgba(0, 0, 0, 0.045) 1px 2px
    );
  pointer-events: none;
}

/* Subtle concave finger dimple in center */
.knob-center-dimple {
  position: absolute;
  inset: 24px;
  border-radius: 50%;
  background: linear-gradient(145deg, rgba(0, 0, 0, 0.11), rgba(255, 255, 255, 0.18));
  box-shadow:
    inset 0 1px 2px rgba(0, 0, 0, 0.14),
    0 1px 0 rgba(255, 255, 255, 0.25);
  pointer-events: none;
}

/* Rotating indicator carrier */
.knob-pointer-carrier {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  pointer-events: none;
  will-change: transform;
}

/* Machined engraved indicator notch */
.knob-indicator {
  position: absolute;
  top: 10px;
  left: 50%;
  width: 4px;
  height: 18px;
  margin-left: -2px;
  border-radius: 99px;
  background: var(--accent);
  box-shadow:
    inset 0 1px 1px rgba(0, 0, 0, 0.28),
    0 0 6px color-mix(in srgb, var(--accent) 55%, transparent);
  transition: background-color 160ms ease-out, box-shadow 160ms ease-out;
}
.dial-stage.is-stby .knob-indicator {
  background: var(--muted);
  box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.34);
}

/* Fine mode ring cue */
.fine-halo {
  position: absolute;
  inset: 14px;
  border-radius: 50%;
  border: 1px dashed var(--accent);
  opacity: 0;
  pointer-events: none;
  transition: opacity 140ms ease-out;
}
.dial-stage.is-fine .fine-halo {
  opacity: 0.65;
}

.knob-hint {
  font-size: 11px;
  color: var(--muted);
  text-align: center;
  line-height: 1.35;
  padding: 0 4px;
}

/* Right bay: LCD + Guarded Toggle Switch */
.control-bay {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

/* Monospace LCD parameter screen */
.lcd-bezel {
  position: relative;
  background: var(--lcd-bg);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.65);
  padding: 12px 13px 11px;
  box-shadow: var(--lcd-bezel-shadow);
  min-width: 0;
}

.lcd-scanlines {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: repeating-linear-gradient(
    0deg,
    var(--lcd-scan) 0px 1px,
    transparent 1px 3px
  );
  pointer-events: none;
  overflow: hidden;
}

.lcd-top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.lcd-ch {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.lcd-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.08em;
  color: var(--muted);
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--bg) 42%, transparent);
  transition: color 160ms ease-out, border-color 160ms ease-out;
}
.lcd-state.is-live {
  color: var(--accent);
  border-color: color-mix(in srgb, var(--accent) 42%, transparent);
}
.lcd-state-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.lcd-hero {
  position: relative;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.lcd-val {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ink);
  transition: opacity 160ms ease-out;
}
.lcd-bezel.is-stby .lcd-val {
  opacity: 0.56;
}

.lcd-mode-chip {
  font-size: 10.5px;
  font-weight: 550;
  color: var(--muted);
  letter-spacing: 0.03em;
}

/* 16-segment LCD bar meter */
.vu-bar {
  position: relative;
  display: grid;
  grid-template-columns: repeat(16, minmax(0, 1fr));
  gap: 3px;
  margin-bottom: 9px;
}

.vu-seg {
  height: 6px;
  border-radius: 1.5px;
  background: var(--vu-off);
  transition: background-color 80ms ease-out, opacity 160ms ease-out;
}
.vu-seg.is-lit {
  background: var(--accent);
}
.lcd-bezel.is-stby .vu-seg.is-lit {
  opacity: 0.22;
}

.lcd-meta {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 10px;
  color: var(--muted);
  letter-spacing: 0.04em;
  padding-top: 6px;
  border-top: 1px dashed var(--line);
}

/* Channel selector strip */
.ch-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.ch-btn {
  appearance: none;
  padding: 6px 6px;
  border-radius: calc(var(--radius) * 0.42);
  border: 1px solid var(--line);
  background: linear-gradient(180deg, var(--key-top), var(--key-bot));
  color: var(--muted);
  font: 550 11.5px/1.1 inherit;
  cursor: pointer;
  box-shadow: var(--key-shadow);
  transition:
    color 140ms ease-out,
    border-color 140ms ease-out,
    box-shadow 140ms ease-out,
    transform 110ms ease-out;
}
.ch-btn[aria-pressed="true"] {
  color: var(--ink);
  border-color: color-mix(in srgb, var(--accent) 52%, var(--line));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    0 0 0 1px color-mix(in srgb, var(--accent) 18%, transparent),
    0 1px 2px rgba(0, 0, 0, 0.08);
}
.ch-btn:active {
  transform: translateY(1px);
  box-shadow: var(--key-shadow-press);
}

/* Guarded mechanical toggle switch module */
.toggle-deck {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 13px;
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.65);
  box-shadow: var(--well-inset);
  min-width: 0;
}

.toggle-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.section-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--muted);
}

.lock-pill {
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0.06em;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--line);
  color: var(--muted);
  background: var(--bg);
  transition: color 140ms ease-out, border-color 140ms ease-out;
}
.lock-pill.is-open {
  color: var(--accent);
  border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
}

.toggle-body {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

/* Physical toggle + hinged metal bridge assembly */
.switch-mech {
  position: relative;
  width: 78px;
  height: 86px;
  flex: none;
  display: grid;
  place-items: center;
  perspective: 260px;
}

/* Recessed mounting well */
.switch-well {
  position: relative;
  width: 60px;
  height: 76px;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.14), rgba(0, 0, 0, 0.05));
  border: 1px solid var(--line);
  box-shadow:
    inset 0 2px 5px rgba(0, 0, 0, 0.22),
    0 1px 0 var(--chassis-hi);
  display: grid;
  place-items: center;
}

/* Threaded hex nut bushing */
.hex-nut {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--nut-top), var(--nut-bot));
  box-shadow:
    0 3px 6px rgba(0, 0, 0, 0.28),
    inset 0 1px 1px rgba(255, 255, 255, 0.55);
  display: grid;
  place-items: center;
}
.hex-bore {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #14161b;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.85);
}

/* Interactive metallic bat lever */
.lever-hit {
  position: absolute;
  inset: 0;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: grid;
  place-items: center;
  border-radius: 12px;
}
.switch-mech.is-guarded .lever-hit {
  cursor: not-allowed;
}

.bat-lever {
  position: relative;
  width: 13px;
  height: 34px;
  border-radius: 99px;
  background: linear-gradient(
    90deg,
    var(--bat-lo) 0%,
    var(--bat-hi) 38%,
    var(--bat-mid) 70%,
    var(--bat-lo) 100%
  );
  transform-origin: 50% 50%;
  transform: translateY(-10px) rotateX(22deg);
  box-shadow:
    0 9px 10px -2px rgba(0, 0, 0, 0.42),
    inset 0 2px 2px rgba(255, 255, 255, 0.72),
    inset 0 -2px 3px rgba(0, 0, 0, 0.36);
  transition:
    transform 190ms cubic-bezier(0.34, 1.36, 0.64, 1),
    box-shadow 190ms ease-out;
}
.bat-lever::after {
  content: "";
  position: absolute;
  left: 3px;
  right: 3px;
  top: 4px;
  height: 4px;
  border-radius: 99px;
  background: var(--accent);
  box-shadow: 0 0 6px color-mix(in srgb, var(--accent) 70%, transparent);
  transition: background-color 160ms ease-out, box-shadow 160ms ease-out;
}
.switch-mech.is-stby .bat-lever {
  transform: translateY(10px) rotateX(-24deg);
  box-shadow:
    0 -8px 10px -2px rgba(0, 0, 0, 0.36),
    inset 0 2px 2px rgba(0, 0, 0, 0.32),
    inset 0 -2px 2px rgba(255, 255, 255, 0.56);
}
.switch-mech.is-stby .bat-lever::after {
  top: auto;
  bottom: 4px;
  background: var(--muted);
  box-shadow: none;
}

/* Hinged Metallic Safety Guard Bridge */
.guard-hit {
  position: absolute;
  top: -4px;
  left: 6px;
  right: 6px;
  bottom: -2px;
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  transform-style: preserve-3d;
  transform-origin: 50% 6px;
  z-index: 3;
  transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
}
.switch-mech.is-open .guard-hit {
  transform: translateY(-2px) rotateX(74deg);
  pointer-events: auto;
  bottom: auto;
  height: 26px;
}

.guard-hinge {
  position: absolute;
  top: 2px;
  left: 10px;
  right: 10px;
  height: 8px;
  border-radius: 4px;
  background: linear-gradient(180deg, var(--metal-hi), var(--metal-edge));
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.guard-bridge {
  position: absolute;
  top: 7px;
  left: 2px;
  right: 2px;
  bottom: 2px;
  border-radius: 8px 8px 11px 11px;
  border: 2.5px solid var(--guard-rail);
  background:
    linear-gradient(
      180deg,
      var(--guard-metal-top) 0%,
      color-mix(in srgb, var(--guard-metal-top) 16%, transparent) 24%,
      color-mix(in srgb, var(--guard-metal-bot) 14%, transparent) 72%,
      var(--guard-metal-bot) 100%
    );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    inset 0 -3px 5px rgba(0, 0, 0, 0.28),
    0 8px 14px -6px rgba(0, 0, 0, 0.36);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 5px 5px 5px;
}

.guard-window {
  width: 100%;
  height: 38px;
  border-radius: 5px;
  border: 1px solid color-mix(in srgb, var(--guard-rail) 65%, transparent);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.28) 0%, transparent 48%, rgba(255, 255, 255, 0.08) 100%);
}

.guard-lip {
  width: 28px;
  height: 5px;
  border-radius: 99px;
  background: var(--accent);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.5),
    0 1px 3px rgba(0, 0, 0, 0.28);
}

.switch-mech.is-jiggle .guard-hit {
  animation: dp-lock-jiggle 260ms cubic-bezier(0.23, 1, 0.32, 1);
}

@keyframes dp-lock-jiggle {
  0% { transform: translateX(0); }
  22% { transform: translateX(-3px) rotateZ(-1.4deg); }
  48% { transform: translateX(3px) rotateZ(1.4deg); }
  74% { transform: translateX(-1.5px) rotateZ(-0.6deg); }
  100% { transform: translateX(0); }
}

/* Right side interlock buttons */
.interlock-actions {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-btn {
  appearance: none;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: calc(var(--radius) * 0.45);
  border: 1px solid var(--line);
  background: linear-gradient(180deg, var(--key-top), var(--key-bot));
  color: var(--ink);
  font: 560 12px/1.2 inherit;
  cursor: pointer;
  box-shadow: var(--key-shadow);
  text-align: left;
  transition:
    border-color 140ms ease-out,
    color 140ms ease-out,
    box-shadow 140ms ease-out,
    transform 110ms ease-out,
    opacity 140ms ease-out;
}
.action-btn:active {
  transform: translateY(1px);
  box-shadow: var(--key-shadow-press);
}
.action-btn.is-highlight {
  border-color: var(--accent);
}
.action-btn.is-locked-hint {
  color: var(--muted);
}

.action-badge {
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0.06em;
  color: var(--muted);
  flex: none;
}
.action-btn.is-live .action-badge {
  color: var(--accent);
}

/* Bottom status readout strip */
.status-bar {
  margin-top: 14px;
  padding: 8px 11px;
  border-radius: calc(var(--radius) * 0.48);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}
.status-msg {
  min-width: 0;
  color: var(--ink);
}
.status-kbd {
  flex: none;
  font-size: 10.5px;
  color: var(--muted);
  white-space: nowrap;
}

/* Hover rules strictly scoped per audit contract */
@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover:not([aria-pressed="true"]) {
    color: var(--ink);
  }
  .sound-btn:hover,
  .ch-btn:hover,
  .action-btn:hover {
    border-color: color-mix(in srgb, var(--accent) 44%, var(--line));
  }
  .led-pip:hover {
    transform: scale(1.32);
  }
  .knob-rotor:hover .knob-indicator {
    box-shadow:
      inset 0 1px 1px rgba(0, 0, 0, 0.28),
      0 0 9px color-mix(in srgb, var(--accent) 76%, transparent);
  }
  .switch-mech.is-guarded .guard-hit:hover .guard-bridge {
    border-color: color-mix(in srgb, var(--accent) 55%, var(--guard-rail));
  }
}

/* Narrow / mobile responsive container query */
@container (max-width: 520px) {
  .chassis {
    padding: 14px 13px 13px;
  }
  .deck {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .header {
    padding-bottom: 12px;
    margin-bottom: 12px;
  }
  .status-kbd {
    display: none;
  }
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  transition-duration: 0.01ms !important;
  animation-duration: 0.01ms !important;
}
`;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function detentToNorm(idx) {
  return clamp(idx, 0, DETENT_COUNT - 1) / (DETENT_COUNT - 1);
}

function normToDetent(v) {
  return Math.round(clamp(v, 0, 1) * (DETENT_COUNT - 1));
}

class DpTactileRotaryKnob extends HTMLElement {
  static get observedAttributes() {
    return ["feel", "channel", "value", "armed", "guard", "lang", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._domBuilt = false;
    this._ac = null;
    this._rafId = 0;
    this._jiggleTimer = 0;
    this._demoTimer = 0;
    this._demoRun = 0;
    this._audioCtx = null;

    // Core hardware state
    this._feel = "detent"; // "detent" | "smooth"
    this._channel = "gain"; // "gain" | "filter" | "drive"
    this._lang = "zh"; // "zh" | "en"
    this._armed = true;
    this._guardOpen = false;
    this._soundEnabled = false;

    // Value & physical kinematics
    this._detentIdx = 8; // 9/12 (~72.7% -> +2.2 dB)
    this._targetV = detentToNorm(this._detentIdx);
    this._displayV = this._targetV;
    this._snapOffset = 0; // degrees of micro spring overshoot
    this._snapVel = 0;
    this._lastFrameTs = 0;

    // Pointer drag state
    this._dragging = false;
    this._dragMode = null; // "vertical" | "radial"
    this._activePointerId = null;
    this._lastPointerX = 0;
    this._lastPointerY = 0;
    this._rawDragV = this._targetV;
    this._shiftFine = false;
    this._wheelAccum = 0;

    // Element refs
    this._els = {};
  }

  connectedCallback() {
    if (!this._domBuilt) {
      this._buildDom();
      this._domBuilt = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._renderAll();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._jiggleTimer) {
      clearTimeout(this._jiggleTimer);
      this._jiggleTimer = 0;
    }
    if (this._demoTimer) {
      clearTimeout(this._demoTimer);
      this._demoTimer = 0;
    }
    this._demoRun++;
    this._dragging = false;
    this._dragMode = null;
    this._activePointerId = null;
    this._shiftFine = false;
    this._wheelAccum = 0;
    if (this._els.dialStage) {
      this._els.dialStage.classList.remove("is-dragging", "is-fine");
    }
    if (this._audioCtx) {
      this._audioCtx.close().catch(() => {});
      this._audioCtx = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._domBuilt) return;
    this._applySingleAttr(name, newVal);
    this._renderAll();
  }

  // ---------- Public API ----------

  setValue(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return;
    const norm = clamp(num / 100, 0, 1);
    if (this._feel === "detent") {
      this._detentIdx = normToDetent(norm);
      this._targetV = detentToNorm(this._detentIdx);
    } else {
      this._targetV = norm;
      this._detentIdx = normToDetent(norm);
    }
    this._rawDragV = this._targetV;
    this._startPhysics();
    this._renderAll();
  }

  setFeel(feel) {
    const next = feel === "smooth" ? "smooth" : "detent";
    if (this._feel === next) return;
    this._feel = next;
    if (next === "detent") {
      this._detentIdx = normToDetent(this._targetV);
      this._targetV = detentToNorm(this._detentIdx);
      this._rawDragV = this._targetV;
      this._kickSnap(1);
    }
    this._setStatus(
      next === "smooth"
        ? this._t().statusFeelSmooth
        : this._t().statusFeelDetent(this._detentIdx)
    );
    this._startPhysics();
    this._renderAll();
    this.dispatchEvent(new CustomEvent("dp-feel-change", { detail: { feel: next }, bubbles: true, composed: true }));
  }

  setChannel(ch) {
    if (!Object.hasOwn(CHANNELS, ch) || this._channel === ch) return;
    this._channel = ch;
    this._renderAll();
  }

  setGuard(open) {
    const next = Boolean(open);
    if (this._guardOpen === next) return;
    this._guardOpen = next;
    this._playSound(next ? "guard-open" : "guard-close");
    this._setStatus(next ? this._t().statusGuardOpened : this._t().statusGuardClosed(this._armed));
    this._renderAll();
    this.dispatchEvent(new CustomEvent("dp-guard-change", { detail: { open: next }, bubbles: true, composed: true }));
  }

  setArmed(armed) {
    const next = Boolean(armed);
    if (this._armed === next) return;
    this._armed = next;
    this._playSound(next ? "toggle-on" : "toggle-off");
    const fmt = this._formatCurrent(this._targetV);
    this._setStatus(next ? this._t().statusArmedOn(fmt) : this._t().statusArmedOff);
    this._renderAll();
    this.dispatchEvent(new CustomEvent("dp-toggle-change", { detail: { armed: next }, bubbles: true, composed: true }));
    this._emitChange();
  }

  demoSweep() {
    if (this._demoTimer) {
      clearTimeout(this._demoTimer);
      this._demoTimer = 0;
    }
    const runId = ++this._demoRun;
    const steps = [
      () => this.setFeel("detent"),
      () => this._stepDetent(1),
      () => this._stepDetent(1),
      () => this._stepDetent(1),
      () => this.setGuard(true),
      () => this.setArmed(false),
      () => this.setArmed(true),
      () => this.setGuard(false),
      () => this._stepDetent(-2),
    ];
    let i = 0;
    const next = () => {
      if (runId !== this._demoRun || !this.isConnected) return;
      if (i >= steps.length) {
        this._demoTimer = 0;
        return;
      }
      steps[i++]();
      this._demoTimer = setTimeout(next, 380);
    };
    next();
  }

  // ---------- Internals ----------

  _t() {
    return Object.hasOwn(COPY, this._lang) ? COPY[this._lang] : COPY.zh;
  }

  _ch() {
    return Object.hasOwn(CHANNELS, this._channel) ? CHANNELS[this._channel] : CHANNELS.gain;
  }

  _isReduced() {
    return this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }

  _formatCurrent(v) {
    return this._ch().format(clamp(v, 0, 1));
  }

  _syncFromAttributes() {
    for (const attr of DpTactileRotaryKnob.observedAttributes) {
      if (this.hasAttribute(attr)) {
        this._applySingleAttr(attr, this.getAttribute(attr));
      }
    }
    this._displayV = this._targetV;
  }

  _applySingleAttr(name, val) {
    if (name === "feel") {
      this._feel = val === "smooth" ? "smooth" : "detent";
      if (this._feel === "detent") {
        this._detentIdx = normToDetent(this._targetV);
        this._targetV = detentToNorm(this._detentIdx);
        this._rawDragV = this._targetV;
      }
    } else if (name === "channel") {
      if (Object.hasOwn(CHANNELS, val)) this._channel = val;
    } else if (name === "value") {
      const n = Number(val);
      if (Number.isFinite(n)) {
        const norm = clamp(n / 100, 0, 1);
        this._detentIdx = normToDetent(norm);
        this._targetV = this._feel === "detent" ? detentToNorm(this._detentIdx) : norm;
        this._rawDragV = this._targetV;
        this._startPhysics();
      }
    } else if (name === "armed") {
      this._armed = val !== "false";
    } else if (name === "guard") {
      this._guardOpen = val === "open";
    } else if (name === "lang") {
      this._lang = val === "en" ? "en" : "zh";
    }
  }

  _buildDom() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;

    const wrap = document.createElement("section");
    wrap.className = "chassis";
    wrap.innerHTML = `
      <span class="bolt bolt-tl" aria-hidden="true"></span>
      <span class="bolt bolt-tr" aria-hidden="true"></span>
      <span class="bolt bolt-bl" aria-hidden="true"></span>
      <span class="bolt bolt-br" aria-hidden="true"></span>

      <header class="header">
        <div class="brand">
          <span class="pilot-dot" data-ref="pilotDot" aria-hidden="true"></span>
          <div class="brand-text">
            <div class="title" data-ref="podTitle"></div>
            <div class="sub" data-ref="podSub"></div>
          </div>
        </div>
        <div class="head-controls">
          <div class="seg-track" role="group" data-ref="feelGroup">
            <button type="button" class="seg-btn" data-feel="smooth" data-ref="btnSmooth"></button>
            <button type="button" class="seg-btn" data-feel="detent" data-ref="btnDetent"></button>
          </div>
          <button type="button" class="sound-btn" data-ref="btnSound" aria-pressed="false">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2.5 6.2h2.8L8.8 3.2v9.6L5.3 9.8H2.5z"></path>
              <path data-ref="soundWave" d="M11.2 5.7a3.2 3.2 0 0 1 0 4.6M13 3.9a5.8 5.8 0 0 1 0 8.2"></path>
              <path data-ref="soundSlash" d="M11 6l3 4M14 6l-3 4"></path>
            </svg>
            <span data-ref="soundText"></span>
          </button>
        </div>
      </header>

      <div class="deck">
        <div class="knob-bay">
          <div class="dial-stage" data-ref="dialStage">
            <div class="led-ring" data-ref="ledRing" aria-hidden="true"></div>
            <div class="detent-ring" data-ref="detentRing" aria-hidden="true"></div>
            <div class="fine-halo" aria-hidden="true"></div>
            <span class="arc-label mono arc-label-min" data-ref="minLabel"></span>
            <span class="arc-label mono arc-label-max" data-ref="maxLabel"></span>
            <div class="knob-collar">
              <div class="knob-shadow-plate" aria-hidden="true"></div>
              <div
                class="knob-rotor"
                data-ref="knobRotor"
                role="slider"
                tabindex="0"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="73"
              >
                <div class="knob-knurl" data-ref="knobKnurl" aria-hidden="true"></div>
                <div class="knob-knurl-light" aria-hidden="true"></div>
                <div class="knob-cap" aria-hidden="true">
                  <div class="knob-grain"></div>
                  <div class="knob-center-dimple"></div>
                </div>
                <div class="knob-pointer-carrier" data-ref="knobPointer" aria-hidden="true">
                  <span class="knob-indicator"></span>
                </div>
              </div>
            </div>
          </div>
          <div class="knob-hint" data-ref="knobHint"></div>
        </div>

        <div class="control-bay">
          <div class="lcd-bezel" data-ref="lcdBezel">
            <div class="lcd-scanlines" data-dp-clip-ok="1" aria-hidden="true"></div>
            <div class="lcd-top">
              <span class="lcd-ch mono" data-ref="lcdCh"></span>
              <span class="lcd-state mono" data-ref="lcdState">
                <span class="lcd-state-dot" aria-hidden="true"></span>
                <span data-ref="lcdStateText"></span>
              </span>
            </div>
            <div class="lcd-hero">
              <span class="lcd-val mono" data-ref="lcdVal"></span>
              <span class="lcd-mode-chip mono" data-ref="lcdModeChip"></span>
            </div>
            <div class="vu-bar" data-ref="vuBar" aria-hidden="true"></div>
            <div class="lcd-meta mono">
              <span data-ref="metaAngle"></span>
              <span data-ref="metaLeds"></span>
              <span data-ref="metaRes"></span>
            </div>
          </div>

          <div class="ch-strip" role="group" data-ref="channelGroup">
            <button type="button" class="ch-btn" data-ch="gain" data-ref="chGain"></button>
            <button type="button" class="ch-btn" data-ch="filter" data-ref="chFilter"></button>
            <button type="button" class="ch-btn" data-ch="drive" data-ref="chDrive"></button>
          </div>

          <div class="toggle-deck">
            <div class="toggle-head">
              <span class="section-label" data-ref="interlockTitle"></span>
              <span class="lock-pill mono" data-ref="lockPill"></span>
            </div>
            <div class="toggle-body">
              <div class="switch-mech" data-ref="switchMech">
                <div class="switch-well">
                  <div class="hex-nut" aria-hidden="true">
                    <div class="hex-bore"></div>
                  </div>
                  <button type="button" class="lever-hit" data-ref="leverHit" role="switch" aria-checked="true">
                    <span class="bat-lever" aria-hidden="true"></span>
                  </button>
                </div>
                <button type="button" class="guard-hit" data-ref="guardHit" aria-expanded="false">
                  <span class="guard-hinge" aria-hidden="true"></span>
                  <span class="guard-bridge" aria-hidden="true">
                    <span class="guard-window"></span>
                    <span class="guard-lip"></span>
                  </span>
                </button>
              </div>

              <div class="interlock-actions">
                <button type="button" class="action-btn" data-ref="btnGuard">
                  <span data-ref="btnGuardLabel"></span>
                  <span class="action-badge mono" data-ref="btnGuardBadge"></span>
                </button>
                <button type="button" class="action-btn" data-ref="btnToggle">
                  <span data-ref="btnToggleLabel"></span>
                  <span class="action-badge mono" data-ref="btnToggleBadge"></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="status-bar" role="status" aria-live="polite">
        <span class="status-msg" data-ref="statusMsg"></span>
        <span class="status-kbd mono" data-ref="statusKbd">↑↓ · SHIFT</span>
      </div>
    `;

    root.append(style, wrap);

    // Collect refs
    wrap.querySelectorAll("[data-ref]").forEach((el) => {
      this._els[el.getAttribute("data-ref")] = el;
    });

    // Build 25 radial LED pips
    this._els.leds = [];
    const ledRadius = 93;
    for (let i = 0; i < LED_COUNT; i++) {
      const ratio = i / (LED_COUNT - 1);
      const deg = MIN_ANGLE + ratio * ARC_SPAN;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x = Math.cos(rad) * ledRadius;
      const y = Math.sin(rad) * ledRadius;
      const pip = document.createElement("span");
      pip.className = "led-pip";
      pip.dataset.ledIndex = String(i);
      pip.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      this._els.ledRing.appendChild(pip);
      this._els.leds.push(pip);
    }

    // Build 12 mechanical detent notch hash marks
    this._els.detents = [];
    const tickRadius = 81;
    for (let i = 0; i < DETENT_COUNT; i++) {
      const ratio = detentToNorm(i);
      const deg = MIN_ANGLE + ratio * ARC_SPAN;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x = Math.cos(rad) * tickRadius;
      const y = Math.sin(rad) * tickRadius;
      const tick = document.createElement("span");
      tick.className = "detent-tick";
      tick.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${deg.toFixed(2)}deg)`;
      this._els.detentRing.appendChild(tick);
      this._els.detents.push(tick);
    }

    // Build 16-segment LCD bar meter
    this._els.vuSegs = [];
    for (let i = 0; i < 16; i++) {
      const seg = document.createElement("span");
      seg.className = "vu-seg";
      this._els.vuBar.appendChild(seg);
      this._els.vuSegs.push(seg);
    }

    this._setStatus(this._t().statusInit);
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    // Feel segmented switch
    this._els.btnSmooth.addEventListener("click", () => this.setFeel("smooth"), { signal });
    this._els.btnDetent.addEventListener("click", () => this.setFeel("detent"), { signal });

    // Audio toggle
    this._els.btnSound.addEventListener("click", () => {
      this._soundEnabled = !this._soundEnabled;
      if (this._soundEnabled) {
        this._ensureAudio();
        this._playSound("detent");
      }
      this._setStatus(this._soundEnabled ? this._t().statusSoundOn : this._t().statusSoundOff);
      this._renderAll();
    }, { signal });

    // Channel buttons
    [this._els.chGain, this._els.chFilter, this._els.chDrive].forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = btn.getAttribute("data-ch");
        if (ch) this.setChannel(ch);
      }, { signal });
    });

    // Guard & toggle controls
    this._els.guardHit.addEventListener("click", () => this.setGuard(!this._guardOpen), { signal });
    this._els.btnGuard.addEventListener("click", () => this.setGuard(!this._guardOpen), { signal });

    const onToggleAttempt = () => {
      if (!this._guardOpen) {
        this._triggerBlockedFeedback();
        return;
      }
      this.setArmed(!this._armed);
    };
    this._els.leverHit.addEventListener("click", onToggleAttempt, { signal });
    this._els.btnToggle.addEventListener("click", onToggleAttempt, { signal });

    // Click on LED ring to seek directly or drag radially
    this._els.dialStage.addEventListener("pointerdown", (e) => this._onDialPointerDown(e), { signal });
    this._els.dialStage.addEventListener("pointermove", (e) => this._onDialPointerMove(e), { signal });
    this._els.dialStage.addEventListener("pointerup", (e) => this._onDialPointerUp(e), { signal });
    this._els.dialStage.addEventListener("pointercancel", (e) => this._onDialPointerUp(e), { signal });

    // Double click knob to reset nominal value
    this._els.knobRotor.addEventListener("dblclick", () => {
      const nom = this._ch().nominal;
      if (this._feel === "detent") {
        this._detentIdx = normToDetent(nom);
        this._targetV = detentToNorm(this._detentIdx);
        this._kickSnap(1);
        this._playSound("detent");
      } else {
        this._targetV = nom;
        this._detentIdx = normToDetent(nom);
      }
      this._rawDragV = this._targetV;
      this._startPhysics();
      this._setStatus(this._t().statusReset(this._formatCurrent(this._targetV)));
      this._renderAll();
      this._emitChange();
    }, { signal });

    // Wheel fine adjustment
    this._els.dialStage.addEventListener("wheel", (e) => this._onWheel(e), { signal, passive: false });

    // Keyboard control on knob slider
    this._els.knobRotor.addEventListener("keydown", (e) => this._onKnobKeyDown(e), { signal });
  }

  _onDialPointerDown(e) {
    if (e.button !== 0) return;
    const stage = this._els.dialStage;
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    // Ignore clicks in the far corners outside the LED arc
    if (dist > 106) return;

    e.preventDefault();
    this._els.knobRotor.focus({ preventScroll: true });
    this._dragging = true;
    this._activePointerId = e.pointerId;
    this._lastPointerX = e.clientX;
    this._lastPointerY = e.clientY;
    this._shiftFine = e.shiftKey;
    this._rawDragV = this._targetV;

    stage.classList.add("is-dragging");
    stage.classList.toggle("is-fine", this._shiftFine);
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {}

    // Outer LED ring -> direct radial circular tracking; inner metal cap -> vertical+tangential smooth drag
    if (dist > 64) {
      this._dragMode = "radial";
      const radialV = this._pointerToRadialNorm(e.clientX, e.clientY, rect);
      if (radialV !== null) this._applyDragTarget(radialV);
    } else {
      this._dragMode = "vertical";
    }
    this._renderHint();
  }

  _onDialPointerMove(e) {
    if (!this._dragging || e.pointerId !== this._activePointerId) return;
    this._shiftFine = e.shiftKey;
    this._els.dialStage.classList.toggle("is-fine", this._shiftFine);

    if (this._dragMode === "radial") {
      const rect = this._els.dialStage.getBoundingClientRect();
      const radialV = this._pointerToRadialNorm(e.clientX, e.clientY, rect);
      if (radialV !== null) this._applyDragTarget(radialV);
    } else {
      const dx = e.clientX - this._lastPointerX;
      const dy = e.clientY - this._lastPointerY;
      this._lastPointerX = e.clientX;
      this._lastPointerY = e.clientY;

      const sensitivity = this._shiftFine ? 720 : 185;
      const delta = (-dy + dx * 0.42) / sensitivity;
      const nextRaw = clamp(this._rawDragV + delta, 0, 1);
      this._applyDragTarget(nextRaw);
    }
    this._renderHint();
  }

  _onDialPointerUp(e) {
    if (!this._dragging || e.pointerId !== this._activePointerId) return;
    this._dragging = false;
    this._dragMode = null;
    this._activePointerId = null;
    this._shiftFine = false;
    this._rawDragV = this._targetV;
    this._els.dialStage.classList.remove("is-dragging", "is-fine");
    try {
      this._els.dialStage.releasePointerCapture(e.pointerId);
    } catch {}
    this._startPhysics();
    this._renderHint();
  }

  _pointerToRadialNorm(clientX, clientY, rect) {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    if (Math.hypot(dx, dy) < 12) return null;
    // Angle where 0° is top (12 o'clock), -135° is bottom-left, +135° is bottom-right
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg > 180) deg -= 360;
    // Dead-zone handling at bottom (135°..180° or -180°..-135°): clamp to nearest stop
    if (deg > MAX_ANGLE) deg = MAX_ANGLE;
    if (deg < MIN_ANGLE) deg = MIN_ANGLE;
    return clamp((deg - MIN_ANGLE) / ARC_SPAN, 0, 1);
  }

  _applyDragTarget(rawNorm) {
    const prevRaw = this._rawDragV;
    this._rawDragV = clamp(rawNorm, 0, 1);

    if (this._feel === "detent") {
      const step = 1 / (DETENT_COUNT - 1);
      const currentCenter = detentToNorm(this._detentIdx);
      const diff = this._rawDragV - currentCenter;

      // Hysteresis threshold (0.54 step) gives real mechanical detent snap without chatter
      if (Math.abs(diff) >= step * 0.54) {
        const nextIdx = normToDetent(this._rawDragV);
        if (nextIdx !== this._detentIdx) {
          const dir = nextIdx > this._detentIdx ? 1 : -1;
          this._detentIdx = nextIdx;
          this._targetV = detentToNorm(nextIdx);
          this._kickSnap(dir);
          this._playSound("detent");
          this._setStatus(this._t().statusDetentSnap(nextIdx, this._formatCurrent(this._targetV)));
          this._emitChange();
        }
      }
      this._startPhysics();
      this._renderReadout();
    } else {
      const hitStop = (prevRaw > 0 && this._rawDragV === 0) || (prevRaw < 1 && this._rawDragV === 1);
      if (hitStop) this._playSound("stop");
      this._targetV = this._rawDragV;
      this._detentIdx = normToDetent(this._targetV);
      this._startPhysics();
      const deg = Math.round(MIN_ANGLE + this._targetV * ARC_SPAN);
      const degTxt = `${deg > 0 ? "+" : ""}${deg}°`;
      this._setStatus(this._t().statusSmoothMove(this._formatCurrent(this._targetV), degTxt));
      this._renderReadout();
      this._emitChange();
    }
  }

  _onWheel(e) {
    e.preventDefault();
    const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? -e.deltaY : e.deltaX;
    if (rawDelta === 0) return;

    if (this._feel === "detent") {
      this._wheelAccum += rawDelta;
      const threshold = 34;
      if (Math.abs(this._wheelAccum) >= threshold) {
        const dir = this._wheelAccum > 0 ? 1 : -1;
        this._wheelAccum = 0;
        this._stepDetent(dir);
      }
    } else {
      const scale = e.shiftKey ? 0.00028 : 0.0011;
      const next = clamp(this._targetV + rawDelta * scale, 0, 1);
      if (next !== this._targetV) {
        this._targetV = next;
        this._rawDragV = next;
        this._detentIdx = normToDetent(next);
        this._startPhysics();
        const deg = Math.round(MIN_ANGLE + this._targetV * ARC_SPAN);
        this._setStatus(this._t().statusSmoothMove(this._formatCurrent(this._targetV), `${deg > 0 ? "+" : ""}${deg}°`));
        this._renderReadout();
        this._emitChange();
      }
    }
  }

  _onKnobKeyDown(e) {
    const key = e.key;
    let handled = true;
    if (this._feel === "detent") {
      if (key === "ArrowUp" || key === "ArrowRight") this._stepDetent(1);
      else if (key === "ArrowDown" || key === "ArrowLeft") this._stepDetent(-1);
      else if (key === "PageUp") this._stepDetent(3);
      else if (key === "PageDown") this._stepDetent(-3);
      else if (key === "Home") this._jumpDetent(0);
      else if (key === "End") this._jumpDetent(DETENT_COUNT - 1);
      else handled = false;
    } else {
      const step = e.shiftKey ? 0.005 : 0.025;
      let next = this._targetV;
      if (key === "ArrowUp" || key === "ArrowRight") next = clamp(this._targetV + step, 0, 1);
      else if (key === "ArrowDown" || key === "ArrowLeft") next = clamp(this._targetV - step, 0, 1);
      else if (key === "PageUp") next = clamp(this._targetV + 0.1, 0, 1);
      else if (key === "PageDown") next = clamp(this._targetV - 0.1, 0, 1);
      else if (key === "Home") next = 0;
      else if (key === "End") next = 1;
      else handled = false;

      if (handled && next !== this._targetV) {
        this._targetV = next;
        this._rawDragV = next;
        this._detentIdx = normToDetent(next);
        this._startPhysics();
        const deg = Math.round(MIN_ANGLE + this._targetV * ARC_SPAN);
        this._setStatus(this._t().statusSmoothMove(this._formatCurrent(this._targetV), `${deg > 0 ? "+" : ""}${deg}°`));
        this._renderReadout();
        this._emitChange();
      }
    }
    if (handled) e.preventDefault();
  }

  _stepDetent(delta) {
    this._jumpDetent(this._detentIdx + delta);
  }

  _jumpDetent(index) {
    const clamped = clamp(index, 0, DETENT_COUNT - 1);
    if (clamped === this._detentIdx) {
      this._playSound("stop");
      return;
    }
    const dir = clamped > this._detentIdx ? 1 : -1;
    this._detentIdx = clamped;
    this._targetV = detentToNorm(clamped);
    this._rawDragV = this._targetV;
    this._kickSnap(dir);
    this._playSound("detent");
    this._startPhysics();
    this._setStatus(this._t().statusDetentSnap(clamped, this._formatCurrent(this._targetV)));
    this._renderReadout();
    this._emitChange();
  }

  _kickSnap(dir) {
    if (this._isReduced()) {
      this._snapOffset = 0;
      this._snapVel = 0;
      return;
    }
    // Brief mechanical notch click impulse (in degrees)
    this._snapVel = dir * 135;
  }

  _startPhysics() {
    if (this._isReduced()) {
      this._displayV = this._targetV;
      this._snapOffset = 0;
      this._snapVel = 0;
      this._renderDialGeometry();
      return;
    }
    if (this._rafId) return;
    this._lastFrameTs = performance.now();
    const tick = (now) => {
      if (!this.isConnected) {
        this._rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrameTs) / 1000));
      this._lastFrameTs = now;

      // Compute desired visual value (includes elastic detent tension while dragging)
      let goalV = this._targetV;
      if (this._feel === "detent" && this._dragging) {
        const step = 1 / (DETENT_COUNT - 1);
        const pull = this._rawDragV - this._targetV;
        const creep = Math.tanh(pull / (step * 0.48)) * (step * 0.16);
        goalV = clamp(this._targetV + creep, 0, 1);
      }

      // Viscous exponential damping (slower viscous glide in smooth mode, crisper in detent mode)
      const dampRate = this._feel === "smooth" ? 18 : 30;
      const alpha = 1 - Math.exp(-dt * dampRate);
      this._displayV += (goalV - this._displayV) * alpha;

      // Damped harmonic spring for tactile detent click overshoot
      const k = 620;
      const c = 36;
      const accel = -k * this._snapOffset - c * this._snapVel;
      this._snapVel += accel * dt;
      this._snapOffset += this._snapVel * dt;

      this._renderDialGeometry();

      const settledVal = Math.abs(goalV - this._displayV) < 0.00035;
      const settledSnap = Math.abs(this._snapOffset) < 0.03 && Math.abs(this._snapVel) < 0.4;
      if (settledVal && settledSnap && !this._dragging) {
        this._displayV = this._targetV;
        this._snapOffset = 0;
        this._snapVel = 0;
        this._renderDialGeometry();
        this._rafId = 0;
        return;
      }
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _triggerBlockedFeedback() {
    this._playSound("blocked");
    this._setStatus(this._t().statusBlocked);
    const mech = this._els.switchMech;
    const btnGuard = this._els.btnGuard;
    mech.classList.remove("is-jiggle");
    btnGuard.classList.add("is-highlight");
    // Force reflow only when motion is enabled
    if (!this._isReduced()) {
      void mech.offsetWidth;
      mech.classList.add("is-jiggle");
    }
    if (this._jiggleTimer) clearTimeout(this._jiggleTimer);
    this._jiggleTimer = setTimeout(() => {
      this._jiggleTimer = 0;
      if (!this.isConnected) return;
      mech.classList.remove("is-jiggle");
      btnGuard.classList.remove("is-highlight");
    }, 520);
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        detail: {
          value: Math.round(this._targetV * 100),
          normalized: Number(this._targetV.toFixed(4)),
          detent: this._detentIdx + 1,
          feel: this._feel,
          channel: this._channel,
          formatted: this._formatCurrent(this._targetV),
          armed: this._armed,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  _setStatus(text) {
    if (this._els.statusMsg) {
      this._els.statusMsg.textContent = text;
    }
  }

  // ---------- Rendering ----------

  _renderAll() {
    const t = this._t();
    const els = this._els;

    els.podTitle.textContent = t.podTitle;
    els.podSub.textContent = t.podSub;
    els.feelGroup.setAttribute("aria-label", t.feelGroup);
    els.btnSmooth.textContent = t.feelSmooth;
    els.btnDetent.textContent = t.feelDetent;
    els.btnSmooth.setAttribute("aria-pressed", String(this._feel === "smooth"));
    els.btnDetent.setAttribute("aria-pressed", String(this._feel === "detent"));

    els.btnSound.setAttribute("aria-pressed", String(this._soundEnabled));
    els.btnSound.setAttribute("aria-label", t.soundLabel);
    els.soundText.textContent = this._soundEnabled ? t.soundOn : t.soundOff;
    els.soundWave.style.display = this._soundEnabled ? "" : "none";
    els.soundSlash.style.display = this._soundEnabled ? "none" : "";

    els.minLabel.textContent = t.minLabel;
    els.maxLabel.textContent = t.maxLabel;
    els.knobRotor.setAttribute("aria-label", t.knobAria);

    els.channelGroup.setAttribute("aria-label", t.channelGroup);
    els.chGain.textContent = this._lang === "en" ? CHANNELS.gain.en : CHANNELS.gain.zh;
    els.chFilter.textContent = this._lang === "en" ? CHANNELS.filter.en : CHANNELS.filter.zh;
    els.chDrive.textContent = this._lang === "en" ? CHANNELS.drive.en : CHANNELS.drive.zh;
    els.chGain.setAttribute("aria-pressed", String(this._channel === "gain"));
    els.chFilter.setAttribute("aria-pressed", String(this._channel === "filter"));
    els.chDrive.setAttribute("aria-pressed", String(this._channel === "drive"));

    // Pilot & armed states
    els.pilotDot.classList.toggle("is-live", this._armed);
    els.dialStage.classList.toggle("is-detent", this._feel === "detent");
    els.dialStage.classList.toggle("is-stby", !this._armed);
    els.lcdBezel.classList.toggle("is-stby", !this._armed);

    // Guarded toggle assembly
    els.interlockTitle.textContent = t.interlockTitle;
    els.lockPill.textContent = this._guardOpen ? t.guardOpenBadge : t.guardLockedBadge;
    els.lockPill.classList.toggle("is-open", this._guardOpen);

    els.switchMech.classList.toggle("is-open", this._guardOpen);
    els.switchMech.classList.toggle("is-guarded", !this._guardOpen);
    els.switchMech.classList.toggle("is-stby", !this._armed);

    els.guardHit.setAttribute("aria-expanded", String(this._guardOpen));
    els.guardHit.setAttribute("aria-label", this._guardOpen ? t.guardAriaOpen : t.guardAriaLocked);
    els.leverHit.setAttribute("aria-checked", String(this._armed));
    els.leverHit.setAttribute("aria-label", t.toggleAria);

    els.btnGuardLabel.textContent = this._guardOpen ? t.btnCloseGuard : t.btnOpenGuard;
    els.btnGuardBadge.textContent = this._guardOpen ? "OPEN" : "LOCK";
    els.btnToggleLabel.textContent = this._armed ? t.btnSwitchOff : t.btnSwitchOn;
    els.btnToggleBadge.textContent = this._armed ? t.live : t.stby;
    els.btnToggle.classList.toggle("is-live", this._armed);
    els.btnToggle.classList.toggle("is-locked-hint", !this._guardOpen);

    this._renderHint();
    this._renderReadout();
    this._renderDialGeometry();
  }

  _renderHint() {
    const t = this._t();
    let msg;
    if (this._shiftFine && this._dragging) msg = t.knobHintFine;
    else if (!this._armed) msg = t.knobHintStby;
    else msg = this._feel === "detent" ? t.knobHintDetent : t.knobHintSmooth;
    this._els.knobHint.textContent = msg;
  }

  _renderReadout() {
    const t = this._t();
    const ch = this._ch();
    const els = this._els;
    const v = this._targetV;
    const formatted = this._formatCurrent(v);
    const pct = Math.round(v * 100);
    const deg = Math.round(MIN_ANGLE + v * ARC_SPAN);
    const litCount = Math.max(1, Math.round(v * (LED_COUNT - 1)) + 1);

    els.lcdCh.textContent = ch.code;
    els.lcdState.classList.toggle("is-live", this._armed);
    els.lcdStateText.textContent = this._armed ? t.live : t.stby;
    els.lcdVal.textContent = formatted;
    els.lcdModeChip.textContent = this._feel === "detent" ? t.detentTag(this._detentIdx) : t.smoothTag;

    els.metaAngle.textContent = `ANG ${deg > 0 ? "+" : ""}${deg}°`;
    els.metaLeds.textContent = `LED ${String(litCount).padStart(2, "0")}/${LED_COUNT}`;
    els.metaRes.textContent = this._feel === "detent" ? t.resDetent : t.resSmooth;

    els.knobRotor.setAttribute("aria-valuenow", String(pct));
    els.knobRotor.setAttribute(
      "aria-valuetext",
      `${formatted}, ${this._feel === "detent" ? t.detentTag(this._detentIdx) : t.smoothTag}, ${this._armed ? t.liveText : t.stbyText}`
    );

    // 16-segment LCD bar
    const litSegs = Math.round(v * els.vuSegs.length);
    for (let i = 0; i < els.vuSegs.length; i++) {
      els.vuSegs[i].classList.toggle("is-lit", i < litSegs);
    }

    // Active detent hash mark highlight
    for (let i = 0; i < els.detents.length; i++) {
      els.detents[i].classList.toggle("is-active", i === this._detentIdx);
    }
  }

  _renderDialGeometry() {
    const els = this._els;
    const baseAngle = MIN_ANGLE + this._displayV * ARC_SPAN;
    const finalAngle = clamp(baseAngle + this._snapOffset, MIN_ANGLE - 4, MAX_ANGLE + 4);

    els.knobKnurl.style.transform = `rotate(${finalAngle.toFixed(2)}deg)`;
    els.knobPointer.style.transform = `rotate(${finalAngle.toFixed(2)}deg)`;

    const activeIdx = Math.round(clamp(this._displayV, 0, 1) * (LED_COUNT - 1));
    for (let i = 0; i < els.leds.length; i++) {
      const pip = els.leds[i];
      pip.classList.toggle("is-lit", i <= activeIdx);
      pip.classList.toggle("is-tip", i === activeIdx);
    }
  }

  // ---------- Optional Synthesized Tactile Web Audio (Default Muted) ----------

  _ensureAudio() {
    if (this._audioCtx || typeof window === "undefined") return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      this._audioCtx = new Ctor();
    } catch {}
  }

  _playSound(kind) {
    if (!this._soundEnabled) return;
    this._ensureAudio();
    const ctx = this._audioCtx;
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const burst = (freq, dur, gainVal, offset = 0, type = "triangle") => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.42), now + offset + dur);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(gainVal, now + offset + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.005);
    };

    if (kind === "detent") {
      burst(2150, 0.014, 0.045, 0, "triangle");
      burst(420, 0.018, 0.032, 0.001, "sine");
    } else if (kind === "stop") {
      burst(180, 0.028, 0.04, 0, "sine");
    } else if (kind === "guard-open") {
      burst(1480, 0.018, 0.038, 0, "triangle");
      burst(2600, 0.014, 0.03, 0.032, "sine");
    } else if (kind === "guard-close") {
      burst(980, 0.02, 0.042, 0, "triangle");
      burst(320, 0.024, 0.036, 0.022, "sine");
    } else if (kind === "toggle-on") {
      burst(1650, 0.022, 0.055, 0, "square");
      burst(380, 0.03, 0.045, 0.004, "triangle");
    } else if (kind === "toggle-off") {
      burst(1120, 0.022, 0.048, 0, "square");
      burst(260, 0.03, 0.04, 0.004, "triangle");
    } else if (kind === "blocked") {
      burst(240, 0.022, 0.038, 0, "sine");
      burst(210, 0.022, 0.03, 0.045, "sine");
    }
  }
}

if (!customElements.get("dp-tactile-rotary-knob")) {
  customElements.define("dp-tactile-rotary-knob", DpTactileRotaryKnob);
}

export { DpTactileRotaryKnob };
