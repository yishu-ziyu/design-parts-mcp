/**
 * <dp-angled-device-stage> — 斜切真机装裱台
 *
 * 产品宣传图构图装裱实验台，把高质感宣传图拆成五条可实时调校的视觉法则：
 * 1. 真机斜切一角贴近拍（切角俯仰 + 推进焦距裁切）
 * 2. 图标占约五分之一（按画幅宽与焦距实时测算占比）
 * 3. 9:41 原生状态栏不造假（标准时间、灵动岛与满格指示）
 * 4. 燕麦暖底与屏幕底色连成一片（5 套底屏同色纸感色盘，ΔE = 0）
 * 5. 全画只留一处深色焦点（其余层级退为同色系低对比）
 *
 * 属性：mode ("hero" | "flat")、palette ("oat" | "ivory" | "sage" | "blush" | "charcoal")、
 *       angle (-24 ~ 24)、zoom (0.70 ~ 1.65)、guides (布尔)、theme ("light" | "dark")、reduced-motion (布尔)
 * 方法：setMode(mode)、setPalette(palette)、resetPreset()、replay()
 * 事件：dp-stage-change
 */

const BASE_W = 640;
const BASE_H = 400;
const ICON_HERO_PX = 94;
const ICON_FLAT_PX = 56;

const HERO_DEFAULTS = { angle: -13, zoom: 1.34 };
const FLAT_DEFAULTS = { angle: 0, zoom: 0.70 };

const MODES = {
  hero: "hero",
  flat: "flat",
};

const PALETTES = {
  oat: {
    id: "oat",
    label: "燕麦暖纸",
    hex: "#F3EDE2",
    paperBg: "#F3EDE2",
    paperLight: "rgba(255, 252, 245, 0.55)",
    paperShade: "rgba(128, 108, 82, 0.10)",
    ink: "#231E18",
    muted: "#7A7063",
    cardBg: "rgba(35, 30, 24, 0.042)",
    cardLine: "rgba(35, 30, 24, 0.075)",
    ctaBg: "#1B1917",
    ctaFg: "#FAF7F2",
    iconSurface: "#E7DAC6",
    iconStroke: "#7E593B",
    iconFill: "#C78D56",
    bezelOuter: "#D5CEC2",
    bezelMid: "#8D867B",
    shadowTint: "48, 38, 24",
    guideInk: "#8F4F1C",
    darkPaper: false,
  },
  ivory: {
    id: "ivory",
    label: "象牙棉纸",
    hex: "#F6F5F1",
    paperBg: "#F6F5F1",
    paperLight: "rgba(255, 255, 255, 0.65)",
    paperShade: "rgba(64, 62, 56, 0.08)",
    ink: "#1A1A18",
    muted: "#72726C",
    cardBg: "rgba(26, 26, 24, 0.04)",
    cardLine: "rgba(26, 26, 24, 0.07)",
    ctaBg: "#161618",
    ctaFg: "#FBFBF9",
    iconSurface: "#EAE7DF",
    iconStroke: "#5D574D",
    iconFill: "#9E8464",
    bezelOuter: "#D7D6D0",
    bezelMid: "#8B8A84",
    shadowTint: "32, 32, 28",
    guideInk: "#7B4B20",
    darkPaper: false,
  },
  sage: {
    id: "sage",
    label: "雾青灰绿",
    hex: "#E9EFE8",
    paperBg: "#E9EFE8",
    paperLight: "rgba(249, 253, 248, 0.58)",
    paperShade: "rgba(56, 82, 62, 0.10)",
    ink: "#1A251D",
    muted: "#627366",
    cardBg: "rgba(26, 37, 29, 0.045)",
    cardLine: "rgba(26, 37, 29, 0.08)",
    ctaBg: "#17231A",
    ctaFg: "#F4F8F4",
    iconSurface: "#D7E3D6",
    iconStroke: "#3C5E46",
    iconFill: "#6A9474",
    bezelOuter: "#CBD4CA",
    bezelMid: "#7E8C7F",
    shadowTint: "28, 46, 32",
    guideInk: "#2E6A44",
    darkPaper: false,
  },
  blush: {
    id: "blush",
    label: "陶土微粉",
    hex: "#F4EAE5",
    paperBg: "#F4EAE5",
    paperLight: "rgba(255, 250, 248, 0.58)",
    paperShade: "rgba(130, 82, 68, 0.10)",
    ink: "#261B18",
    muted: "#7E6962",
    cardBg: "rgba(38, 27, 24, 0.042)",
    cardLine: "rgba(38, 27, 24, 0.075)",
    ctaBg: "#211613",
    ctaFg: "#FBF5F2",
    iconSurface: "#E7D5CC",
    iconStroke: "#874F3E",
    iconFill: "#C47D64",
    bezelOuter: "#D7C9C3",
    bezelMid: "#94817A",
    shadowTint: "58, 34, 26",
    guideInk: "#9E462C",
    darkPaper: false,
  },
  charcoal: {
    id: "charcoal",
    label: "暖炭暗房",
    hex: "#1D1C1A",
    paperBg: "#1D1C1A",
    paperLight: "rgba(255, 246, 232, 0.05)",
    paperShade: "rgba(0, 0, 0, 0.28)",
    ink: "#F2EDE4",
    muted: "#9B9387",
    cardBg: "rgba(242, 237, 228, 0.055)",
    cardLine: "rgba(242, 237, 228, 0.095)",
    ctaBg: "#F3EDE2",
    ctaFg: "#181715",
    iconSurface: "#2B2824",
    iconStroke: "#D9B48B",
    iconFill: "#B88452",
    bezelOuter: "#494640",
    bezelMid: "#262421",
    shadowTint: "0, 0, 0",
    guideInk: "#E0A46A",
    darkPaper: true,
  },
};

const PALETTE_ORDER = ["oat", "ivory", "sage", "blush", "charcoal"];

const RULE_META = {
  crop: {
    id: "crop",
    code: "01",
    label: "斜切近景",
    tipPass: "机身斜切 8°–20° 且镜头推近 ≥ 1.15×，敢于裁掉半截机身换来杂志级特写张力。",
    tipWarn: "当前机身偏正或距离过远，画面易显空洞；建议切角 8°–20° 并推近焦距至 1.25× 以上。",
  },
  icon: {
    id: "icon",
    code: "02",
    label: "图标≈1/5",
    tipPass: "主图标占画幅宽度约 16%–24%（接近五分之一），第一眼就能确立品牌记忆锚点。",
    tipWarn: "图标占画幅宽度偏离五分之一区间，推拉焦距使其落在 16%–24% 会更有体量感。",
  },
  status: {
    id: "status",
    code: "03",
    label: "9:41 保真",
    tipPass: "锁定 9:41 原生等宽时间、满格信号与满电状态，细节经得起放大审视。",
    tipWarn: "随意时间（14:27）配残余低电量（38%）立刻暴露草率截图感，宣传图应使用标准 9:41。",
  },
  seamless: {
    id: "seamless",
    code: "04",
    label: "底屏同色",
    tipPass: "底纸与屏幕底色完全同色（ΔE = 0），设备仅靠细腻钛金边框与纸影浮现，零贴图硬边。",
    tipWarn: "花哨渐变底叠加刺眼白屏造成强烈割裂，建议让底纸与屏幕底色融成同一张纸。",
  },
  focus: {
    id: "focus",
    code: "05",
    label: "单深色焦点",
    tipPass: "全画克制降噪，仅主按钮保持高反差实体色块，视线无需犹豫直接落到核心动作。",
    tipWarn: "多枚高饱和彩色按钮同时抢眼导致焦点分散，删繁就简只留一处高对比主按钮。",
  },
};

const RULE_ORDER = ["crop", "icon", "status", "seamless", "focus"];

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 760px;
  min-width: 0;
  font-family: var(--dp-font, var(--_font-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  --_bg-fallback: #ffffff;
  --_subtle-fallback: #f4f3ef;
  --_ink-fallback: #17181a;
  --_muted-fallback: #686761;
  --_accent-fallback: #2558e8;
  --_line-fallback: rgba(23, 24, 26, 0.11);
  --_radius-fallback: 18px;
  --_font-fallback: Inter, -apple-system, "PingFang SC", system-ui, sans-serif;
  --_ok: #15803d;
  --_ok-soft: rgba(21, 128, 61, 0.11);
  --_warn: #b45309;
  --_warn-soft: rgba(180, 83, 9, 0.11);
  --_shell-shadow:
    0 0 0 0.5px rgba(23, 24, 26, 0.08),
    0 2px 6px rgba(23, 24, 26, 0.04),
    0 14px 34px -14px rgba(23, 24, 26, 0.12);
}

:host([theme="dark"]) {
  --_bg-fallback: #191a1e;
  --_subtle-fallback: #23252b;
  --_ink-fallback: #f2f2f0;
  --_muted-fallback: #9a9a94;
  --_accent-fallback: #5b8cff;
  --_line-fallback: rgba(255, 255, 255, 0.12);
  --_ok: #4ade80;
  --_ok-soft: rgba(74, 222, 128, 0.14);
  --_warn: #fbbf24;
  --_warn-soft: rgba(251, 191, 36, 0.14);
  --_shell-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.10),
    0 6px 18px -6px rgba(0, 0, 0, 0.44),
    0 22px 46px -18px rgba(0, 0, 0, 0.58);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  min-width: 0;
  background: var(--dp-surface, var(--_bg-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  border-radius: var(--dp-radius, var(--_radius-fallback));
  box-shadow: var(--_shell-shadow);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 顶栏：标题、得分胶囊、模式分段与辅助线开关 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.brand-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--dp-ink, var(--_ink-fallback));
  line-height: 1.3;
}

.score-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--_ok-soft);
  color: var(--_ok);
  transition: background-color 200ms ease-out, color 200ms ease-out;
  white-space: nowrap;
}

.score-pill.is-warn {
  background: var(--_warn-soft);
  color: var(--_warn);
}

.score-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.top-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.segmented {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.62);
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dp-muted, var(--_muted-fallback));
  font: 500 12px/1.2 inherit;
  padding: 6px 10px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.45);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 180ms ease-out, color 180ms ease-out, transform 120ms ease-out;
}

.seg-btn[aria-pressed="true"] {
  background: var(--dp-surface, var(--_bg-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 0 0 0.5px var(--dp-line, var(--_line-fallback));
  font-weight: 600;
}

.seg-btn:active {
  transform: scale(0.97);
}

.guide-toggle {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.55);
  border: 1px solid var(--dp-line, var(--_line-fallback));
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  color: var(--dp-muted, var(--_muted-fallback));
  font: 500 12px/1.2 inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 180ms ease-out, color 180ms ease-out, border-color 180ms ease-out, transform 120ms ease-out;
}

.guide-toggle[aria-pressed="true"] {
  border-color: var(--dp-accent, var(--_accent-fallback));
  color: var(--dp-accent, var(--_accent-fallback));
  background: var(--dp-surface, var(--_bg-fallback));
}

.guide-toggle:active {
  transform: scale(0.97);
}

.guide-ico {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

/* 核心海报画布舞台 */
.poster-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.78);
  overflow: hidden;
  border: 1px solid var(--dp-line, var(--_line-fallback));
  background: var(--_paper-bg, #F3EDE2);
  user-select: none;
  touch-action: pan-y;
  outline: none;
  transition: background-color 420ms ease-out, border-color 240ms ease-out;
}

.poster-stage:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: 2px;
}

.poster-stage.is-dragging {
  cursor: grabbing;
}

/* 宣传底纸层（斜切同色燕麦暖纸 vs 平庸花哨渐变） */
.backdrop-paper {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(110% 95% at 18% 12%, var(--_paper-light, rgba(255, 252, 245, 0.55)), transparent 62%),
    radial-gradient(90% 90% at 88% 92%, var(--_paper-shade, rgba(128, 108, 82, 0.10)), transparent 65%),
    var(--_paper-bg, #F3EDE2);
  transition: opacity 420ms ease-out;
}

.backdrop-noisy {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
  background:
    radial-gradient(52% 62% at 16% 20%, rgba(255, 92, 168, 0.85), transparent 72%),
    radial-gradient(58% 64% at 84% 82%, rgba(56, 189, 248, 0.88), transparent 74%),
    linear-gradient(132deg, #4f46e5 0%, #9333ea 48%, #ec4899 100%);
  transition: opacity 420ms ease-out;
}

.poster-stage[data-mode="flat"] .backdrop-noisy {
  opacity: 1;
}

/* 640×400 逻辑坐标舞台，保证桌面与 366px 手机等比一致 */
.stage-canvas {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 640px;
  height: 400px;
  transform: translate(-50%, -50%) scale(var(--_fit, 1));
  transform-origin: center center;
}

/* 真机定位与变换锚点 */
.device-rig {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 248px;
  height: 508px;
  transform:
    translate3d(calc(-50% + var(--_tx, 48px)), calc(-50% + var(--_ty, 186px)), 0)
    perspective(1100px)
    rotateZ(var(--_angle, -13deg))
    rotateX(var(--_rx, 4deg))
    rotateY(var(--_ry, -4deg))
    scale(var(--_zoom, 1.34));
  transform-origin: center center;
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.poster-stage.is-dragging .device-rig {
  transition: none;
}

/* 钛金属真机壳体 */
.device-body {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 44px;
  padding: 9px;
  background: linear-gradient(
    145deg,
    var(--_bezel-outer, #D5CEC2) 0%,
    var(--_bezel-mid, #8D867B) 48%,
    var(--_bezel-outer, #D5CEC2) 100%
  );
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.48),
    inset 0 0 0 2.5px rgba(20, 18, 16, 0.34),
    18px 28px 46px -14px rgba(var(--_shadow-tint, 48, 38, 24), 0.28),
    6px 12px 18px -6px rgba(var(--_shadow-tint, 48, 38, 24), 0.16),
    0 1px 2px rgba(var(--_shadow-tint, 48, 38, 24), 0.12);
  transition: box-shadow 480ms cubic-bezier(0.22, 1, 0.36, 1), background-color 360ms ease-out;
}

.poster-stage[data-mode="flat"] .device-body {
  background: linear-gradient(155deg, #27272a 0%, #09090b 65%, #3f3f46 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.18),
    0 22px 44px -10px rgba(15, 10, 35, 0.56);
}

/* 机身侧面实体按键 */
.hw-btn {
  position: absolute;
  width: 2.5px;
  border-radius: 2px;
  background: var(--_bezel-mid, #8D867B);
  box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.32);
}
.hw-action { left: -2.5px; top: 82px; height: 18px; }
.hw-vol-up { left: -2.5px; top: 114px; height: 34px; }
.hw-vol-dn { left: -2.5px; top: 156px; height: 34px; }
.hw-power { right: -2.5px; top: 128px; height: 48px; }

/* 内黑框 + 屏幕 */
.screen-mask {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 36px;
  overflow: hidden;
  background: var(--_paper-bg, #F3EDE2);
  border: 2.5px solid #121213;
  color: var(--_screen-ink, #231E18);
  display: flex;
  flex-direction: column;
  transition: background-color 380ms ease-out, color 320ms ease-out;
}

.poster-stage[data-mode="flat"] .screen-mask {
  background: #ffffff;
  color: #18181b;
}

/* 原生状态栏 */
.status-bar {
  position: relative;
  height: 36px;
  padding: 10px 18px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.sb-time {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: -0.02em;
  width: 44px;
}

.dynamic-island {
  width: 68px;
  height: 19px;
  border-radius: 999px;
  background: #0b0b0c;
  position: relative;
  box-shadow: inset 0 0 0 0.6px rgba(255, 255, 255, 0.10);
}

.dynamic-island::after {
  content: "";
  position: absolute;
  right: 6px;
  top: 50%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  transform: translateY(-50%);
  background: radial-gradient(circle at 35% 35%, #2e4266 0%, #101622 65%, #07080a 100%);
  box-shadow: inset 0 0 0 0.6px rgba(255, 255, 255, 0.14);
}

.sb-icons {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 52px;
  justify-content: flex-end;
}

.sb-svg {
  display: block;
  flex-shrink: 0;
}

.sb-pct {
  display: none;
  font-size: 8.5px;
  font-weight: 700;
  color: #dc2626;
}

.poster-stage[data-mode="flat"] .sb-pct {
  display: inline;
}

/* 屏内内容布局 */
.screen-body {
  flex: 1;
  padding: 12px 18px 18px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}

.poster-stage[data-mode="flat"] .screen-body {
  align-items: center;
  text-align: center;
  padding: 10px 14px 14px;
  gap: 8px;
}

/* 反例里的噪点横幅（平庸态显现） */
.flat-banner {
  width: 100%;
  padding: 5px 8px;
  border-radius: 8px;
  background: linear-gradient(90deg, #eff6ff, #fdf2f8);
  border: 1px solid #dbeafe;
  color: #4f46e5;
  font-size: 9px;
  font-weight: 600;
  display: none;
  align-items: center;
  justify-content: space-between;
}

.poster-stage[data-mode="flat"] .flat-banner {
  display: flex;
}

/* 应用主图标（Hero 态占画幅宽约 1/5） */
.app-icon-wrap {
  position: relative;
  width: 94px;
  height: 94px;
  border-radius: 23px;
  background: var(--_icon-surface, #E7DAC6);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    0 6px 16px -6px rgba(var(--_shadow-tint, 48, 38, 24), 0.22);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: width 460ms cubic-bezier(0.22, 1, 0.36, 1), height 460ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 460ms cubic-bezier(0.22, 1, 0.36, 1), background-color 320ms ease-out;
}

.poster-stage[data-mode="flat"] .app-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: linear-gradient(135deg, #fb923c, #ec4899);
  box-shadow: 0 4px 10px rgba(236, 72, 153, 0.28);
}

.app-icon-svg {
  width: 62%;
  height: 62%;
  display: block;
}

.app-head {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
}

.app-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--_screen-ink, #231E18);
  transition: font-size 360ms ease-out, color 300ms ease-out;
}

.poster-stage[data-mode="flat"] .app-title {
  font-size: 14px;
  color: #18181b;
}

.app-sub {
  margin: 0;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--_screen-muted, #7A7063);
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
}

.poster-stage[data-mode="flat"] .app-sub {
  color: #71717a;
  font-size: 9.5px;
}

/* 唯一的深色视觉焦点主按钮 */
.cta-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 2px;
}

.primary-cta {
  width: 100%;
  height: 38px;
  border-radius: 999px;
  background: var(--_cta-bg, #1B1917);
  color: var(--_cta-fg, #FAF7F2);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.01em;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 8px 18px -6px rgba(var(--_shadow-tint, 48, 38, 24), 0.34);
  transition: background-color 320ms ease-out, color 320ms ease-out, border-radius 320ms ease-out;
}

.poster-stage[data-mode="flat"] .primary-cta {
  height: 32px;
  border-radius: 9px;
  background: #2563eb;
  color: #ffffff;
  font-size: 10.5px;
  box-shadow: 0 4px 10px rgba(37, 99, 235, 0.28);
}

/* 反例中分散焦点的多色按钮组 */
.noisy-ctas {
  display: none;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  width: 100%;
}

.poster-stage[data-mode="flat"] .noisy-ctas {
  display: grid;
}

.noisy-btn {
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  font-size: 9.5px;
  font-weight: 600;
  color: #ffffff;
}

.noisy-btn.is-green { background: #10b981; }
.noisy-btn.is-orange { background: #f97316; }

/* 低对比同色系冲煮阶段托盘（顺着画框底部自然裁切） */
.brew-card {
  width: 100%;
  margin-top: 6px;
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--_card-bg, rgba(35, 30, 24, 0.042));
  border: 1px solid var(--_card-line, rgba(35, 30, 24, 0.075));
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.poster-stage[data-mode="flat"] .brew-card {
  background: #f4f4f5;
  border-color: #e4e4e7;
}

.brew-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  color: var(--_screen-muted, #7A7063);
}

.brew-row strong {
  font-weight: 600;
  color: var(--_screen-ink, #231E18);
}

.poster-stage[data-mode="flat"] .brew-row { color: #71717a; }
.poster-stage[data-mode="flat"] .brew-row strong { color: #18181b; }

.brew-bar-track {
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: var(--_card-line, rgba(35, 30, 24, 0.08));
  overflow: hidden;
}

.brew-bar-fill {
  width: 58%;
  height: 100%;
  border-radius: 999px;
  background: var(--_screen-muted, #7A7063);
  opacity: 0.45;
}

/* 左侧轻标注水印（仅辅助视觉平衡，极克制） */
.corner-note {
  position: absolute;
  left: 22px;
  bottom: 18px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  pointer-events: none;
  opacity: 0.72;
  transition: opacity 300ms ease-out;
}

.poster-stage[data-mode="flat"] .corner-note {
  opacity: 0;
}

.corner-kicker {
  font-size: 9.5px;
  font-weight: 650;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--_screen-muted, #7A7063);
}

.corner-val {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_screen-ink, #231E18);
}

/* 黄金比例构图辅助线与法则聚焦层 */
.guides-svg {
  position: absolute;
  inset: 0;
  width: 640px;
  height: 400px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 240ms ease-out;
}

.poster-stage[data-guides="true"] .guides-svg {
  opacity: 1;
}

.guide-grid-line {
  stroke: var(--_guide-ink, #8F4F1C);
  stroke-opacity: 0.28;
  stroke-width: 0.85;
  stroke-dasharray: 4 4;
}

.guide-axis-line {
  stroke: var(--_guide-ink, #8F4F1C);
  stroke-opacity: 0.46;
  stroke-width: 1;
  stroke-dasharray: 6 4;
}

.guide-phi-text {
  fill: var(--_guide-ink, #8F4F1C);
  fill-opacity: 0.72;
  font-size: 9.5px;
  font-weight: 600;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.poster-stage[data-mode="flat"] .guide-grid-line,
.poster-stage[data-mode="flat"] .guide-axis-line {
  stroke: #ffffff;
}

.poster-stage[data-mode="flat"] .guide-phi-text {
  fill: #ffffff;
}

/* 单法则聚焦高亮标签层 */
.callout-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.callout-badge {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  background: rgba(23, 24, 26, 0.86);
  color: #faf9f6;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
  opacity: 0;
  transform: translateY(4px) scale(0.94);
  transition: opacity 200ms ease-out, transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.callout-badge.is-visible {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.callout-badge.is-active {
  background: var(--dp-accent, var(--_accent-fallback));
  color: #ffffff;
}

.callout-badge .c-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4ade80;
  flex-shrink: 0;
}

.callout-badge.is-warn .c-dot {
  background: #fbbf24;
}

.cb-crop { left: 16px; top: 16px; }
.cb-status { right: 18px; top: 16px; }
.cb-icon { left: 16px; top: 158px; }
.cb-seamless { right: 18px; top: 196px; }
.cb-focus { right: 18px; bottom: 18px; }

/* 控制区：切角、焦距、同色色盘 */
.controls-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.72);
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  min-width: 0;
}

.slider-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.slider-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.field-label {
  color: var(--dp-muted, var(--_muted-fallback));
  font-weight: 500;
}

.field-val {
  color: var(--dp-ink, var(--_ink-fallback));
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.range-input {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: var(--dp-line, var(--_line-fallback));
  outline: none;
  cursor: pointer;
}

.range-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dp-accent, var(--_accent-fallback));
  border: 2px solid var(--dp-surface, var(--_bg-fallback));
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
  cursor: pointer;
  transition: transform 140ms ease-out;
}

.range-input::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dp-accent, var(--_accent-fallback));
  border: 2px solid var(--dp-surface, var(--_bg-fallback));
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
  cursor: pointer;
}

.range-input:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: 4px;
}

.palette-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--dp-line, var(--_line-fallback));
}

.palette-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.swatch-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.swatch-btn {
  appearance: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  border: 1.5px solid var(--dp-line, var(--_line-fallback));
  cursor: pointer;
  position: relative;
  transition: transform 140ms ease-out, box-shadow 160ms ease-out;
}

:host([theme="dark"]) .swatch-btn {
  border-color: rgba(255, 255, 255, 0.24);
}

.swatch-btn[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--dp-surface, var(--_bg-fallback)), 0 0 0 3.5px var(--dp-accent, var(--_accent-fallback));
}

.swatch-btn:active {
  transform: scale(0.92);
}

.palette-meta {
  font-size: 11.5px;
  color: var(--dp-muted, var(--_muted-fallback));
  font-variant-numeric: tabular-nums;
}

.reset-btn {
  appearance: none;
  border: 1px solid var(--dp-line, var(--_line-fallback));
  background: var(--dp-surface, var(--_bg-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  font: 500 11.5px/1.2 inherit;
  padding: 5px 10px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
}

.reset-btn:active {
  transform: scale(0.97);
}

/* 底部五法则诊断条 */
.rules-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.rules-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rule-chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border-radius: 999px;
  border: 1px solid var(--dp-line, var(--_line-fallback));
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  font: 500 11.5px/1.2 inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 180ms ease-out, background-color 180ms ease-out, color 180ms ease-out, transform 120ms ease-out;
}

.rule-chip:active {
  transform: scale(0.97);
}

.rule-chip[aria-pressed="true"] {
  border-color: var(--dp-accent, var(--_accent-fallback));
  background: var(--dp-surface, var(--_bg-fallback));
  color: var(--dp-accent, var(--_accent-fallback));
}

.rule-mark {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 9.5px;
  font-weight: 700;
  background: var(--_ok-soft);
  color: var(--_ok);
  flex-shrink: 0;
}

.rule-chip.is-warn .rule-mark {
  background: var(--_warn-soft);
  color: var(--_warn);
}

.rule-tip {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dp-muted, var(--_muted-fallback));
  min-height: 18px;
}

.rule-tip strong {
  color: var(--dp-ink, var(--_ink-fallback));
  font-weight: 600;
}

/* 仅在精确指针设备上启用悬停态 */
@media (hover: hover) and (pointer: fine) {
  .poster-stage {
    cursor: grab;
  }
  .seg-btn:hover {
    color: var(--dp-ink, var(--_ink-fallback));
  }
  .guide-toggle:hover,
  .rule-chip:hover,
  .reset-btn:hover {
    border-color: var(--dp-accent, var(--_accent-fallback));
  }
  .swatch-btn:hover {
    transform: scale(1.1);
  }
  .range-input::-webkit-slider-thumb:hover {
    transform: scale(1.12);
  }
}

/* 窄屏移动端适配（366px 零溢出） */
@media (max-width: 540px) {
  .shell {
    padding: 12px;
    gap: 10px;
  }
  .topbar {
    gap: 8px;
  }
  .top-actions {
    width: 100%;
    justify-content: space-between;
  }
  .slider-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .palette-row {
    align-items: flex-start;
  }
}

/* 减弱动效适配 */
@media (prefers-reduced-motion: reduce) {
  .device-rig,
  .device-body,
  .backdrop-paper,
  .backdrop-noisy,
  .screen-mask,
  .app-icon-wrap,
  .app-title,
  .primary-cta,
  .guides-svg,
  .callout-badge,
  .seg-btn,
  .guide-toggle,
  .rule-chip,
  .swatch-btn,
  .reset-btn {
    transition: none !important;
  }
}

:host([reduced-motion]) .device-rig,
:host([reduced-motion]) .device-body,
:host([reduced-motion]) .backdrop-paper,
:host([reduced-motion]) .backdrop-noisy,
:host([reduced-motion]) .screen-mask,
:host([reduced-motion]) .app-icon-wrap,
:host([reduced-motion]) .app-title,
:host([reduced-motion]) .primary-cta,
:host([reduced-motion]) .guides-svg,
:host([reduced-motion]) .callout-badge,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .guide-toggle,
:host([reduced-motion]) .rule-chip,
:host([reduced-motion]) .swatch-btn,
:host([reduced-motion]) .reset-btn {
  transition: none !important;
}
`;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function buildTemplate() {
  return `
<style>${STYLES}</style>
<section class="shell" aria-label="斜切真机装裱台">
  <header class="topbar">
    <div class="brand-meta">
      <h2 class="title">斜切真机装裱台</h2>
      <span class="score-pill" data-el="score-pill">
        <span class="score-dot" aria-hidden="true"></span>
        <span data-el="score-text">5/5 法则达标</span>
      </span>
    </div>
    <div class="top-actions">
      <div class="segmented" role="group" aria-label="构图模式切换">
        <button type="button" class="seg-btn" data-mode-btn="hero" aria-pressed="true">斜切近景</button>
        <button type="button" class="seg-btn" data-mode-btn="flat" aria-pressed="false">平庸居中</button>
      </div>
      <button type="button" class="guide-toggle" data-el="guide-btn" aria-pressed="false">
        <svg class="guide-ico" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" stroke="currentColor" stroke-width="1.2"/>
          <line x1="6.1" y1="1.5" x2="6.1" y2="14.5" stroke="currentColor" stroke-width="1" stroke-dasharray="2 1.5"/>
          <line x1="1.5" y1="9.9" x2="14.5" y2="9.9" stroke="currentColor" stroke-width="1" stroke-dasharray="2 1.5"/>
        </svg>
        <span>黄金辅助线</span>
      </button>
    </div>
  </header>

  <div class="poster-stage" data-el="stage" data-dp-clip-ok="stage" data-mode="hero" data-guides="false" tabindex="0" role="region" aria-label="产品宣传图构图画布，左右方向键调切角，上下方向键调焦距，G 键开关辅助线，空格键切换对照模式">
    <div class="backdrop-paper" aria-hidden="true"></div>
    <div class="backdrop-noisy" aria-hidden="true"></div>

    <div class="stage-canvas" data-el="canvas">
      <div class="device-rig" data-el="rig">
        <div class="device-body">
          <span class="hw-btn hw-action" aria-hidden="true"></span>
          <span class="hw-btn hw-vol-up" aria-hidden="true"></span>
          <span class="hw-btn hw-vol-dn" aria-hidden="true"></span>
          <span class="hw-btn hw-power" aria-hidden="true"></span>

          <div class="screen-mask" data-dp-clip-ok="mask">
            <div class="status-bar" aria-hidden="true">
              <span class="sb-time" data-el="sb-time">9:41</span>
              <span class="dynamic-island"></span>
              <span class="sb-icons">
                <svg class="sb-svg" width="13" height="9" viewBox="0 0 13 9" fill="currentColor">
                  <rect x="0" y="6" width="2.2" height="3" rx="0.6"/>
                  <rect x="3.4" y="4.2" width="2.2" height="4.8" rx="0.6"/>
                  <rect x="6.8" y="2.2" width="2.2" height="6.8" rx="0.6" data-el="sig-3"/>
                  <rect x="10.2" y="0.4" width="2.2" height="8.6" rx="0.6" data-el="sig-4"/>
                </svg>
                <svg class="sb-svg" width="11" height="9" viewBox="0 0 12 9" fill="none">
                  <path d="M1.2 3.1C3.9 0.9 8.1 0.9 10.8 3.1" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
                  <path d="M3.1 5.3C4.8 3.9 7.2 3.9 8.9 5.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
                  <circle cx="6" cy="7.6" r="1.05" fill="currentColor"/>
                </svg>
                <span class="sb-pct">38%</span>
                <svg class="sb-svg" width="18" height="9" viewBox="0 0 20 10" fill="none">
                  <rect x="0.7" y="0.9" width="16.2" height="8.2" rx="2.3" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/>
                  <rect x="2.3" y="2.4" width="13" height="5.2" rx="1.2" fill="currentColor" data-el="bat-fill"/>
                  <path d="M18.2 3.4V6.6" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.3" stroke-linecap="round"/>
                </svg>
              </span>
            </div>

            <div class="screen-body">
              <div class="flat-banner" aria-hidden="true">
                <span>限时会员 3 折抢购中</span>
                <span>立即领取 ›</span>
              </div>

              <div class="app-icon-wrap" aria-hidden="true">
                <svg class="app-icon-svg" viewBox="0 0 64 64" fill="none">
                  <path d="M22 15C22 11 26 11 26 7" stroke="var(--_icon-stroke, #7E593B)" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>
                  <path d="M34 14C34 10 38 10 38 6" stroke="var(--_icon-stroke, #7E593B)" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>
                  <path d="M16 24H44L38.5 44C37.8 46.8 35.3 48.8 32.4 48.8H27.6C24.7 48.8 22.2 46.8 21.5 44L16 24Z" fill="var(--_icon-fill, #C78D56)"/>
                  <path d="M16 24H44L38.5 44C37.8 46.8 35.3 48.8 32.4 48.8H27.6C24.7 48.8 22.2 46.8 21.5 44L16 24Z" stroke="var(--_icon-stroke, #7E593B)" stroke-width="2.4" stroke-linejoin="round"/>
                  <path d="M43.5 27.5H47C50.2 27.5 52.5 29.8 52.5 33C52.5 36.2 50.2 38.5 47 38.5H40.5" stroke="var(--_icon-stroke, #7E593B)" stroke-width="2.6" stroke-linecap="round"/>
                  <line x1="20" y1="53.5" x2="40" y2="53.5" stroke="var(--_icon-stroke, #7E593B)" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
                </svg>
              </div>

              <div class="app-head">
                <p class="app-title">手冲笔记 · 耶加雪菲</p>
                <p class="app-sub">15g 细研磨 · 92°C · 1:16 粉水比</p>
              </div>

              <div class="cta-row">
                <div class="primary-cta">
                  <span>开始手冲计时</span>
                </div>
                <div class="noisy-ctas" aria-hidden="true">
                  <span class="noisy-btn is-green">同步云端</span>
                  <span class="noisy-btn is-orange">分享海报</span>
                </div>
              </div>

              <div class="brew-card" aria-hidden="true">
                <div class="brew-row">
                  <span>第一段 · 闷蒸排气</span>
                  <strong>0:30 · 40ml</strong>
                </div>
                <div class="brew-bar-track"><div class="brew-bar-fill"></div></div>
                <div class="brew-row">
                  <span>第二段 · 中心画圈</span>
                  <strong>1:35 · 160ml</strong>
                </div>
                <div class="brew-row">
                  <span>第三段 · 收尾萃取</span>
                  <strong>2:20 · 240ml</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="corner-note" aria-hidden="true">
        <span class="corner-kicker">COMPOSITION RATIO</span>
        <span class="corner-val" data-el="corner-val">-13° · 1.34× · 图标 19.7%</span>
      </div>

      <svg class="guides-svg" viewBox="0 0 640 400" fill="none" aria-hidden="true">
        <line class="guide-grid-line" x1="244.5" y1="0" x2="244.5" y2="400"/>
        <line class="guide-grid-line" x1="395.5" y1="0" x2="395.5" y2="400"/>
        <line class="guide-grid-line" x1="0" y1="152.8" x2="640" y2="152.8"/>
        <line class="guide-grid-line" x1="0" y1="247.2" x2="640" y2="247.2"/>
        <line class="guide-axis-line" data-el="axis-line" x1="320" y1="-60" x2="320" y2="460"/>
        <circle cx="244.5" cy="152.8" r="3" fill="var(--_guide-ink, #8F4F1C)" opacity="0.65"/>
        <circle cx="395.5" cy="247.2" r="3" fill="var(--_guide-ink, #8F4F1C)" opacity="0.65"/>
        <text class="guide-phi-text" x="249" y="14">φ 38.2%</text>
        <text class="guide-phi-text" x="400" y="14">φ 61.8%</text>
        <text class="guide-phi-text" x="8" y="148">φ 38.2%</text>
        <text class="guide-phi-text" x="8" y="242">φ 61.8%</text>
      </svg>

      <div class="callout-layer" aria-hidden="true">
        <span class="callout-badge cb-crop" data-callout="crop"><span class="c-dot"></span><span data-el="cb-crop-txt">斜切 -13° · 1.34×</span></span>
        <span class="callout-badge cb-status" data-callout="status"><span class="c-dot"></span><span data-el="cb-status-txt">9:41 满电保真</span></span>
        <span class="callout-badge cb-icon" data-callout="icon"><span class="c-dot"></span><span data-el="cb-icon-txt">图标 19.7% ≈ 1/5</span></span>
        <span class="callout-badge cb-seamless" data-callout="seamless"><span class="c-dot"></span><span data-el="cb-seamless-txt">ΔE = 0 底屏同色</span></span>
        <span class="callout-badge cb-focus" data-callout="focus"><span class="c-dot"></span><span data-el="cb-focus-txt">唯一深色焦点</span></span>
      </div>
    </div>
  </div>

  <div class="controls-panel">
    <div class="slider-grid">
      <label class="slider-field">
        <span class="field-head">
          <span class="field-label">切角俯仰度</span>
          <span class="field-val" data-el="angle-val">-13°</span>
        </span>
        <input class="range-input" data-el="angle-input" type="range" min="-24" max="24" step="1" value="-13" aria-label="切角俯仰度">
      </label>

      <label class="slider-field">
        <span class="field-head">
          <span class="field-label">镜头推进焦距</span>
          <span class="field-val" data-el="zoom-val">1.34×</span>
        </span>
        <input class="range-input" data-el="zoom-input" type="range" min="0.70" max="1.65" step="0.02" value="1.34" aria-label="镜头推进焦距">
      </label>
    </div>

    <div class="palette-row">
      <div class="palette-left">
        <span class="field-label">底屏同色色盘</span>
        <div class="swatch-group" role="group" aria-label="底纸与屏幕同色联动色盘">
          ${PALETTE_ORDER.map((id) => {
            const p = PALETTES[id];
            return `<button type="button" class="swatch-btn" data-palette-btn="${id}" title="${p.label} ${p.hex}" aria-label="${p.label} ${p.hex}" aria-pressed="${id === "oat" ? "true" : "false"}" style="background:${p.hex}"></button>`;
          }).join("")}
        </div>
        <span class="palette-meta" data-el="palette-meta">燕麦暖纸 · #F3EDE2 · ΔE=0</span>
      </div>
      <button type="button" class="reset-btn" data-el="reset-btn">恢复五法则</button>
    </div>
  </div>

  <div class="rules-bar">
    <div class="rules-chips" role="group" aria-label="构图五法则实时自检">
      ${RULE_ORDER.map((id) => {
        const r = RULE_META[id];
        return `<button type="button" class="rule-chip" data-rule-btn="${id}" aria-pressed="false"><span class="rule-mark" data-rule-mark="${id}" aria-hidden="true">✓</span><span>${r.code} ${r.label}</span></button>`;
      }).join("")}
    </div>
    <p class="rule-tip" data-el="rule-tip" aria-live="polite"></p>
  </div>
</section>
`;
}

class DpAngledDeviceStage extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "palette", "angle", "zoom", "guides", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._rafId = 0;
    this._replayTimers = [];

    this._mode = "hero";
    this._palette = "oat";
    this._angle = HERO_DEFAULTS.angle;
    this._zoom = HERO_DEFAULTS.zoom;
    this._guides = false;
    this._activeRule = null;

    this._dragging = false;
    this._dragPointerId = null;
    this._dragStartX = 0;
    this._dragStartAngle = 0;
  }

  connectedCallback() {
    if (!this._built) {
      this.shadowRoot.innerHTML = buildTemplate();
      this._cacheRefs();
      this._built = true;
    }

    this._syncFromAttributes();
    this._bindEvents();
    this._attachResizeObserver();
    this._updateFit();
    this._render();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._clearReplayTimers();
    this._dragging = false;
    this._dragPointerId = null;
    if (this._refs?.stage) {
      this._refs.stage.classList.remove("is-dragging");
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "mode") {
      const next = Object.hasOwn(MODES, newVal) ? newVal : "hero";
      if (next !== this._mode) {
        this._mode = next;
        const preset = next === "flat" ? FLAT_DEFAULTS : HERO_DEFAULTS;
        this._angle = preset.angle;
        this._zoom = preset.zoom;
      }
    } else if (name === "palette") {
      if (Object.hasOwn(PALETTES, newVal)) this._palette = newVal;
    } else if (name === "angle") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._angle = clamp(Math.round(n), -24, 24);
    } else if (name === "zoom") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._zoom = clamp(Number(n.toFixed(2)), 0.70, 1.65);
    } else if (name === "guides") {
      this._guides = newVal !== null && newVal !== "false";
    }
    this._render();
  }

  _cacheRefs() {
    const q = (sel) => this.shadowRoot.querySelector(sel);
    const qa = (sel) => [...this.shadowRoot.querySelectorAll(sel)];
    this._refs = {
      stage: q('[data-el="stage"]'),
      canvas: q('[data-el="canvas"]'),
      rig: q('[data-el="rig"]'),
      axisLine: q('[data-el="axis-line"]'),
      scorePill: q('[data-el="score-pill"]'),
      scoreText: q('[data-el="score-text"]'),
      guideBtn: q('[data-el="guide-btn"]'),
      sbTime: q('[data-el="sb-time"]'),
      sig3: q('[data-el="sig-3"]'),
      sig4: q('[data-el="sig-4"]'),
      batFill: q('[data-el="bat-fill"]'),
      cornerVal: q('[data-el="corner-val"]'),
      angleInput: q('[data-el="angle-input"]'),
      angleVal: q('[data-el="angle-val"]'),
      zoomInput: q('[data-el="zoom-input"]'),
      zoomVal: q('[data-el="zoom-val"]'),
      paletteMeta: q('[data-el="palette-meta"]'),
      resetBtn: q('[data-el="reset-btn"]'),
      ruleTip: q('[data-el="rule-tip"]'),
      cbCropTxt: q('[data-el="cb-crop-txt"]'),
      cbStatusTxt: q('[data-el="cb-status-txt"]'),
      cbIconTxt: q('[data-el="cb-icon-txt"]'),
      cbSeamlessTxt: q('[data-el="cb-seamless-txt"]'),
      cbFocusTxt: q('[data-el="cb-focus-txt"]'),
      modeBtns: qa("[data-mode-btn]"),
      paletteBtns: qa("[data-palette-btn]"),
      ruleBtns: qa("[data-rule-btn]"),
      callouts: qa("[data-callout]"),
    };
  }

  _syncFromAttributes() {
    const m = this.getAttribute("mode");
    this._mode = Object.hasOwn(MODES, m) ? m : "hero";

    const p = this.getAttribute("palette");
    this._palette = Object.hasOwn(PALETTES, p) ? p : "oat";

    const def = this._mode === "flat" ? FLAT_DEFAULTS : HERO_DEFAULTS;
    const rawAngle = this.getAttribute("angle");
    this._angle = rawAngle !== null && Number.isFinite(Number(rawAngle))
      ? clamp(Math.round(Number(rawAngle)), -24, 24)
      : def.angle;

    const rawZoom = this.getAttribute("zoom");
    this._zoom = rawZoom !== null && Number.isFinite(Number(rawZoom))
      ? clamp(Number(Number(rawZoom).toFixed(2)), 0.70, 1.65)
      : def.zoom;

    const g = this.getAttribute("guides");
    this._guides = g !== null && g !== "false";
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;
    const r = this._refs;

    for (const btn of r.modeBtns) {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("data-mode-btn");
        this.setMode(next);
      }, { signal });
    }

    r.guideBtn.addEventListener("click", () => {
      this._guides = !this._guides;
      this._render();
      this._emitChange();
    }, { signal });

    r.angleInput.addEventListener("input", () => {
      this._angle = clamp(Math.round(Number(r.angleInput.value)), -24, 24);
      this._render();
      this._emitChange();
    }, { signal });

    r.zoomInput.addEventListener("input", () => {
      this._zoom = clamp(Number(Number(r.zoomInput.value).toFixed(2)), 0.70, 1.65);
      this._render();
      this._emitChange();
    }, { signal });

    for (const btn of r.paletteBtns) {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("data-palette-btn");
        this.setPalette(next);
      }, { signal });
    }

    r.resetBtn.addEventListener("click", () => {
      this.resetPreset();
    }, { signal });

    for (const btn of r.ruleBtns) {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-rule-btn");
        if (!Object.hasOwn(RULE_META, id)) return;
        this._activeRule = this._activeRule === id ? null : id;
        this._render();
      }, { signal });
    }

    // 指针横向拖动画布微调切角（仅鼠标精细指针，避免干扰触屏滚动）
    r.stage.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      this._dragging = true;
      this._dragPointerId = e.pointerId;
      this._dragStartX = e.clientX;
      this._dragStartAngle = this._angle;
      r.stage.classList.add("is-dragging");
      try { r.stage.setPointerCapture(e.pointerId); } catch {}
    }, { signal });

    r.stage.addEventListener("pointermove", (e) => {
      if (!this._dragging || e.pointerId !== this._dragPointerId) return;
      const dx = e.clientX - this._dragStartX;
      const nextAngle = clamp(Math.round(this._dragStartAngle + dx * 0.14), -24, 24);
      if (nextAngle !== this._angle) {
        this._angle = nextAngle;
        this._render();
        this._emitChange();
      }
    }, { signal });

    const endDrag = (e) => {
      if (!this._dragging) return;
      if (e.pointerId !== undefined && e.pointerId !== this._dragPointerId) return;
      this._dragging = false;
      this._dragPointerId = null;
      r.stage.classList.remove("is-dragging");
    };

    r.stage.addEventListener("pointerup", endDrag, { signal });
    r.stage.addEventListener("pointercancel", endDrag, { signal });

    // 画布键盘操控
    r.stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this._angle = clamp(this._angle - 2, -24, 24);
        this._render();
        this._emitChange();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this._angle = clamp(this._angle + 2, -24, 24);
        this._render();
        this._emitChange();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this._zoom = clamp(Number((this._zoom + 0.04).toFixed(2)), 0.70, 1.65);
        this._render();
        this._emitChange();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this._zoom = clamp(Number((this._zoom - 0.04).toFixed(2)), 0.70, 1.65);
        this._render();
        this._emitChange();
      } else if (e.key === "g" || e.key === "G") {
        e.preventDefault();
        this._guides = !this._guides;
        this._render();
        this._emitChange();
      } else if (e.key === " ") {
        e.preventDefault();
        this.setMode(this._mode === "hero" ? "flat" : "hero");
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        this.resetPreset();
      }
    }, { signal });
  }

  _attachResizeObserver() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (typeof ResizeObserver === "function" && this._refs?.stage) {
      this._ro = new ResizeObserver(() => {
        if (this._rafId) cancelAnimationFrame(this._rafId);
        this._rafId = requestAnimationFrame(() => {
          this._rafId = 0;
          this._updateFit();
        });
      });
      this._ro.observe(this._refs.stage);
    }
  }

  _updateFit() {
    const stage = this._refs?.stage;
    if (!stage) return;
    const w = stage.clientWidth || stage.getBoundingClientRect().width;
    if (w > 0) {
      const fit = w / BASE_W;
      stage.style.setProperty("--_fit", fit.toFixed(4));
    }
  }

  _clearReplayTimers() {
    for (const t of this._replayTimers) clearTimeout(t);
    this._replayTimers = [];
  }

  _evaluateRules() {
    const isHero = this._mode === "hero";
    const absAngle = Math.abs(this._angle);
    const iconBase = isHero ? ICON_HERO_PX : ICON_FLAT_PX;
    const iconRatio = (iconBase * this._zoom) / BASE_W;

    const status = {
      crop: absAngle >= 7 && absAngle <= 21 && this._zoom >= 1.15,
      icon: iconRatio >= 0.16 && iconRatio <= 0.24,
      status: isHero,
      seamless: isHero,
      focus: isHero,
    };

    const score = RULE_ORDER.reduce((acc, k) => acc + (status[k] ? 1 : 0), 0);
    return { status, score, iconRatio };
  }

  _render() {
    if (!this._built) return;
    const r = this._refs;
    const isHero = this._mode === "hero";
    const pal = Object.hasOwn(PALETTES, this._palette) ? PALETTES[this._palette] : PALETTES.oat;
    const { status, score, iconRatio } = this._evaluateRules();
    const iconPct = (iconRatio * 100).toFixed(1);

    // 写入调色盘变量（底纸与屏幕同色联动）
    const st = r.stage.style;
    st.setProperty("--_paper-bg", pal.paperBg);
    st.setProperty("--_paper-light", pal.paperLight);
    st.setProperty("--_paper-shade", pal.paperShade);
    st.setProperty("--_screen-ink", pal.ink);
    st.setProperty("--_screen-muted", pal.muted);
    st.setProperty("--_card-bg", pal.cardBg);
    st.setProperty("--_card-line", pal.cardLine);
    st.setProperty("--_cta-bg", pal.ctaBg);
    st.setProperty("--_cta-fg", pal.ctaFg);
    st.setProperty("--_icon-surface", pal.iconSurface);
    st.setProperty("--_icon-stroke", pal.iconStroke);
    st.setProperty("--_icon-fill", pal.iconFill);
    st.setProperty("--_bezel-outer", pal.bezelOuter);
    st.setProperty("--_bezel-mid", pal.bezelMid);
    st.setProperty("--_shadow-tint", pal.shadowTint);
    st.setProperty("--_guide-ink", pal.guideInk);

    // 真机位置与 3D 微俯仰映射：推近时自动下移稳住顶部状态栏与核心焦点
    const tx = -this._angle * 3.7;
    const ty = Math.max(0, (this._zoom - 0.72) * 300);
    const rx = this._zoom > 0.95 ? 4 : 0;
    const ry = clamp(this._angle * 0.28, -6, 6);

    st.setProperty("--_tx", `${tx.toFixed(1)}px`);
    st.setProperty("--_ty", `${ty.toFixed(1)}px`);
    st.setProperty("--_angle", `${this._angle}deg`);
    st.setProperty("--_rx", `${rx}deg`);
    st.setProperty("--_ry", `${ry.toFixed(1)}deg`);
    st.setProperty("--_zoom", `${this._zoom.toFixed(2)}`);

    r.stage.setAttribute("data-mode", this._mode);
    r.stage.setAttribute("data-guides", this._guides ? "true" : "false");

    // 对角视觉轴随切角实时旋转
    const rad = (this._angle * Math.PI) / 180;
    const cx = 320 + tx * 0.65;
    const cy = 200;
    const dx = Math.sin(rad) * 290;
    const dy = Math.cos(rad) * 290;
    r.axisLine.setAttribute("x1", (cx + dx).toFixed(1));
    r.axisLine.setAttribute("y1", (cy - dy).toFixed(1));
    r.axisLine.setAttribute("x2", (cx - dx).toFixed(1));
    r.axisLine.setAttribute("y2", (cy + dy).toFixed(1));

    // 原生状态栏真伪对照
    r.sbTime.textContent = isHero ? "9:41" : "14:27";
    r.sig3.setAttribute("opacity", isHero ? "1" : "0.24");
    r.sig4.setAttribute("opacity", isHero ? "1" : "0.24");
    r.batFill.setAttribute("width", isHero ? "13" : "5.2");
    r.batFill.setAttribute("fill", isHero ? "currentColor" : "#f97316");

    // 顶栏得分与按钮态
    r.scorePill.classList.toggle("is-warn", score < 5);
    r.scoreText.textContent = score === 5 ? "5/5 五法则达标" : `${score}/5 待调校`;

    for (const btn of r.modeBtns) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-mode-btn") === this._mode ? "true" : "false");
    }
    r.guideBtn.setAttribute("aria-pressed", this._guides ? "true" : "false");

    // 滑块与色盘读数
    const sign = this._angle > 0 ? "+" : "";
    r.angleInput.value = String(this._angle);
    r.angleVal.textContent = `${sign}${this._angle}°`;
    r.zoomInput.value = String(this._zoom);
    r.zoomVal.textContent = `${this._zoom.toFixed(2)}×`;
    r.cornerVal.textContent = `${sign}${this._angle}° · ${this._zoom.toFixed(2)}× · 图标 ${iconPct}%`;

    for (const btn of r.paletteBtns) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-palette-btn") === this._palette ? "true" : "false");
    }
    r.paletteMeta.textContent = isHero
      ? `${pal.label} · ${pal.hex} · ΔE=0 同色`
      : "渐变底 × 白屏 · 色差割裂";

    // 画布角标文案与显隐（开启辅助线显示全套，点击单条法则时局部高亮该条）
    r.cbCropTxt.textContent = `斜切 ${sign}${this._angle}° · ${this._zoom.toFixed(2)}×`;
    r.cbStatusTxt.textContent = isHero ? "9:41 原生满电" : "14:27 · 38% 失真";
    r.cbIconTxt.textContent = `图标 ${iconPct}% ${status.icon ? "≈ 1/5" : "偏离 1/5"}`;
    r.cbSeamlessTxt.textContent = isHero ? `ΔE=0 ${pal.label}` : "底屏色差割裂";
    r.cbFocusTxt.textContent = isHero ? "全画单一深色焦点" : "三色按钮争抢焦点";

    for (const badge of r.callouts) {
      const id = badge.getAttribute("data-callout");
      const show = this._guides || this._activeRule === id;
      badge.classList.toggle("is-visible", show);
      badge.classList.toggle("is-active", this._activeRule === id);
      badge.classList.toggle("is-warn", !status[id]);
    }

    // 底部五法则胶囊与原理说明
    for (const btn of r.ruleBtns) {
      const id = btn.getAttribute("data-rule-btn");
      const pass = status[id];
      btn.classList.toggle("is-warn", !pass);
      btn.setAttribute("aria-pressed", this._activeRule === id ? "true" : "false");
      const mark = btn.querySelector("[data-rule-mark]");
      if (mark) mark.textContent = pass ? "✓" : "!";
    }

    const activeId = this._activeRule && Object.hasOwn(RULE_META, this._activeRule)
      ? this._activeRule
      : RULE_ORDER.find((k) => !status[k]) || "crop";
    const meta = RULE_META[activeId];
    const pass = status[activeId];
    r.ruleTip.textContent = "";
    const strong = document.createElement("strong");
    strong.textContent = `${meta.code} ${meta.label}：`;
    r.ruleTip.appendChild(strong);
    r.ruleTip.appendChild(document.createTextNode(pass ? meta.tipPass : meta.tipWarn));
  }

  _emitChange() {
    const { score, iconRatio } = this._evaluateRules();
    this.dispatchEvent(new CustomEvent("dp-stage-change", {
      bubbles: true,
      composed: true,
      detail: {
        mode: this._mode,
        palette: this._palette,
        angle: this._angle,
        zoom: this._zoom,
        guides: this._guides,
        iconRatio: Number((iconRatio * 100).toFixed(1)),
        score,
      },
    }));
  }

  setMode(mode) {
    if (!Object.hasOwn(MODES, mode)) return;
    this._mode = mode;
    const preset = mode === "flat" ? FLAT_DEFAULTS : HERO_DEFAULTS;
    this._angle = preset.angle;
    this._zoom = preset.zoom;
    this._render();
    this._emitChange();
  }

  setPalette(palette) {
    if (!Object.hasOwn(PALETTES, palette)) return;
    this._palette = palette;
    this._render();
    this._emitChange();
  }

  resetPreset() {
    this._mode = "hero";
    this._palette = "oat";
    this._angle = HERO_DEFAULTS.angle;
    this._zoom = HERO_DEFAULTS.zoom;
    this._activeRule = null;
    this._render();
    this._emitChange();
  }

  replay() {
    this._clearReplayTimers();
    this._activeRule = null;
    this.setMode("flat");
    const reduced = this.hasAttribute("reduced-motion")
      || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    const stepMs = reduced ? 320 : 1100;
    this._replayTimers.push(setTimeout(() => {
      this._guides = true;
      this.setMode("hero");
    }, stepMs));
    this._replayTimers.push(setTimeout(() => {
      this.setPalette("sage");
    }, stepMs * 2));
    this._replayTimers.push(setTimeout(() => {
      this.setPalette("oat");
      this._guides = false;
      this._render();
    }, stepMs * 3));
  }
}

if (!customElements.get("dp-angled-device-stage")) {
  customElements.define("dp-angled-device-stage", DpAngledDeviceStage);
}

export { DpAngledDeviceStage };
