// <dp-ambient-companion-dock> — 常驻协同伙伴坞站（原生零依赖 Web Component）
// 平时退为工作区角落一枚 36px 呼吸状态环，点开原地弹簧展开多角色接力条与单行免打断速批卡，阅毕自动收拢不挡主画布。

const STATES = {
  listening: {
    label: "空闲旁听",
    short: "旁听中",
    detail: "随画布静默旁听，有进展时轻提示",
    badge: "",
    activeRole: -1,
    completedCount: 0,
    actionHint: "派去查证",
  },
  searching: {
    label: "后台检索中",
    short: "检索中",
    detail: "三角色后台接力核对，可随时收起不打断编辑",
    badge: "",
    activeRole: 0,
    completedCount: 0,
    actionHint: "先收起",
  },
  finding: {
    label: "1 条新发现待阅",
    short: "1 条新发现",
    detail: "补齐 42 组基准注脚并与正文口径对齐",
    badge: "1",
    activeRole: 2,
    completedCount: 2,
    primaryLabel: "采纳",
    secondaryLabel: "略过",
    receiptPrimary: "已采纳注脚并写入画布",
    receiptSecondary: "已暂存稍后再看",
    canvasUpdate: "42 组基准样本已补齐注脚（口径核对一致）",
  },
  approval: {
    label: "需你拍板",
    short: "待拍板",
    detail: "同步替换 3 处旧版帧率基准读数？",
    badge: "!",
    activeRole: 2,
    completedCount: 2,
    primaryLabel: "批准",
    secondaryLabel: "暂缓",
    receiptPrimary: "已批准同步替换 3 处读数",
    receiptSecondary: "已暂缓修改，保留原读数",
    canvasUpdate: "3 处基准读数已更新为 60fps 实测均值",
  },
};

const CORNERS = {
  "bottom-right": "bottom-right",
  "bottom-left": "bottom-left",
};

const ROLES = [
  {
    id: "scout",
    name: "检索员",
    roleTag: "检索",
    notes: {
      listening: "待命中，可随时拉取最新记录",
      searching: "正在检索 42 组实测记录与变更条目…",
      finding: "已汇总 42 组基准记录与原始口径",
      approval: "已定位 3 处待更新的旧版读数位置",
    },
  },
  {
    id: "verifier",
    name: "核查员",
    roleTag: "核查",
    notes: {
      listening: "待命中，准备交叉校验数据差异",
      searching: "正在比对新旧基线口径与置信区间…",
      finding: "交叉比对通过，无冲突项",
      approval: "核查确认 3 处数值均来自同一基准批次",
    },
  },
  {
    id: "drafter",
    name: "起草员",
    roleTag: "起草",
    notes: {
      listening: "待命中，负责拟定免打断单行修订",
      searching: "等待核查回执后拟定单行修订建议…",
      finding: "已拟好注脚补全项，可一键采纳",
      approval: "已打包单行替换方案，等你拍板落盘",
    },
  },
];

const CSS = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f4f4f3);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f7075);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_warn: #c26a0a;
  --_warn-soft: rgba(194, 106, 10, 0.13);
  --_ok: #15803d;
  --_ok-soft: rgba(21, 128, 61, 0.12);
  --_accent-soft: color-mix(in srgb, var(--_accent) 12%, transparent);
  --_canvas-bg: color-mix(in srgb, var(--_surface-subtle) 58%, var(--_surface));
  --_shadow-orb: 0 1px 2px rgba(0, 0, 0, 0.08), 0 6px 18px -6px rgba(0, 0, 0, 0.18);
  --_shadow-panel: 0 1px 2px rgba(0, 0, 0, 0.06), 0 12px 32px -10px rgba(0, 0, 0, 0.18);
  --_ease-spring: cubic-bezier(0.22, 1.18, 0.36, 1);
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  display: block;
  width: 100%;
  max-width: 680px;
  font-family: var(--_font);
  color: var(--_ink);
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_surface-subtle: var(--dp-surface-subtle, #25272d);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9ba2);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_warn: #f59e0b;
  --_warn-soft: rgba(245, 158, 11, 0.18);
  --_ok: #34d399;
  --_ok-soft: rgba(52, 211, 153, 0.16);
  --_shadow-orb: 0 2px 6px rgba(0, 0, 0, 0.36), 0 10px 24px -8px rgba(0, 0, 0, 0.52);
  --_shadow-panel: 0 2px 8px rgba(0, 0, 0, 0.38), 0 16px 38px -12px rgba(0, 0, 0, 0.62);
}

*, *::before, *::after {
  box-sizing: border-box;
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  border: 0;
  background: transparent;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 工作区预览画布外框（展示坞站常驻角落且不遮挡主画布） */
.workspace {
  position: relative;
  width: 100%;
  min-height: 416px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-orb);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:host([mode="dock-only"]) .workspace {
  min-height: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  overflow: visible;
}

:host([mode="dock-only"]) .ws-bar,
:host([mode="dock-only"]) .ws-canvas {
  display: none;
}

.ws-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 16px;
  border-bottom: 1px solid var(--_line);
  background: var(--_surface-subtle);
  flex-wrap: wrap;
}

.ws-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ws-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--_accent);
  flex: none;
  opacity: 0.85;
}

.ws-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ws-state-pills {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.ws-pill {
  font-size: 11px;
  line-height: 1;
  padding: 5px 8px;
  border-radius: 999px;
  color: var(--_muted);
  background: transparent;
  border: 1px solid transparent;
  transition: background-color 140ms var(--_ease-out), color 140ms var(--_ease-out), border-color 140ms var(--_ease-out);
}

.ws-pill[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  border-color: var(--_line);
  font-weight: 500;
}

.ws-pill:active {
  transform: scale(0.97);
}

/* 主画布内容区 */
.ws-canvas {
  position: relative;
  flex: 1;
  padding: 20px 20px 84px;
  background: var(--_canvas-bg);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.doc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.doc-h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.doc-meta {
  font-size: 12px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.doc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.doc-card {
  padding: 12px 13px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 220ms var(--_ease-out), background-color 220ms var(--_ease-out);
}

.doc-card.is-updated {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 5%, var(--_surface));
}

.doc-k {
  font-size: 11px;
  color: var(--_muted);
}

.doc-v {
  font-size: 13px;
  font-weight: 550;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
}

.doc-note {
  padding: 11px 13px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px dashed var(--_line);
  font-size: 12px;
  line-height: 1.55;
  color: var(--_muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  transition: border-color 220ms var(--_ease-out), color 220ms var(--_ease-out), background-color 220ms var(--_ease-out);
}

.doc-note.is-updated {
  border-style: solid;
  border-color: var(--_ok);
  color: var(--_ink);
  background: color-mix(in srgb, var(--_ok) 6%, var(--_surface));
}

.doc-note-tag {
  font-size: 11px;
  font-weight: 550;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  color: var(--_muted);
  flex: none;
}

.doc-note.is-updated .doc-note-tag {
  background: var(--_ok-soft);
  color: var(--_ok);
}

/* 角落停靠锚点 */
.dock-anchor {
  position: absolute;
  bottom: 14px;
  right: 14px;
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  max-width: calc(100% - 28px);
}

:host([corner="bottom-left"]) .dock-anchor {
  right: auto;
  left: 14px;
  align-items: flex-start;
}

:host([mode="dock-only"]) .dock-anchor {
  position: relative;
  bottom: auto;
  right: auto;
  left: auto;
  max-width: 100%;
}

/* 原地弹簧展开的协同面板 */
.panel-wrap {
  width: min(336px, calc(100vw - 44px));
  max-width: 100%;
  transform-origin: bottom right;
  opacity: 0;
  transform: translateY(8px) scale(0.92);
  pointer-events: none;
  visibility: hidden;
  transition:
    opacity 180ms var(--_ease-out),
    transform 320ms var(--_ease-spring),
    visibility 0ms linear 200ms;
}

:host([corner="bottom-left"]) .panel-wrap {
  transform-origin: bottom left;
}

.dock-anchor[data-open="true"] .panel-wrap {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
  visibility: visible;
  transition:
    opacity 160ms var(--_ease-out),
    transform 340ms var(--_ease-spring),
    visibility 0ms linear 0ms;
}

.panel {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow-panel);
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* 面板顶栏 */
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.panel-status {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--_muted);
  transition: background-color 180ms var(--_ease-out);
}

.dock-anchor[data-state="searching"] .status-dot,
.dock-anchor[data-state="finding"] .status-dot {
  background: var(--_accent);
}

.dock-anchor[data-state="approval"] .status-dot {
  background: var(--_warn);
}

.panel-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.panel-head-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.mini-btn {
  font-size: 11px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 999px;
  color: var(--_muted);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  transition: background-color 140ms var(--_ease-out), color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.mini-btn:active {
  transform: scale(0.96);
}

.close-btn {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  color: var(--_muted);
  transition: background-color 140ms var(--_ease-out), color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.close-btn:active {
  transform: scale(0.94);
}

/* 多角色接力条（检索员 -> 核查员 -> 起草员） */
.relay {
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) - 2px);
  padding: 9px 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.relay-track {
  display: grid;
  grid-template-columns: auto 1fr auto 1fr auto;
  align-items: center;
  gap: 4px;
}

.role-node {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 7px 4px 5px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  transition: border-color 180ms var(--_ease-out), background-color 180ms var(--_ease-out), transform 140ms var(--_ease-out);
}

.role-node:active {
  transform: scale(0.96);
}

.role-node[data-selected="true"] {
  border-color: var(--_accent);
}

.role-node[data-status="active"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 10%, var(--_surface));
}

.role-node[data-status="approval"] {
  border-color: var(--_warn);
  background: color-mix(in srgb, var(--_warn) 10%, var(--_surface));
}

.role-node[data-status="done"] {
  border-color: color-mix(in srgb, var(--_accent) 32%, var(--_line));
}

.role-glyph {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--_surface-subtle);
  color: var(--_muted);
  flex: none;
  transition: background-color 180ms var(--_ease-out), color 180ms var(--_ease-out);
}

.role-node[data-status="done"] .role-glyph {
  background: var(--_accent-soft);
  color: var(--_accent);
}

.role-node[data-status="active"] .role-glyph {
  background: var(--_accent);
  color: #ffffff;
}

.role-node[data-status="approval"] .role-glyph {
  background: var(--_warn);
  color: #ffffff;
}

.role-name {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--_ink);
  white-space: nowrap;
}

/* 交接脉冲轨迹线 */
.relay-link {
  position: relative;
  height: 14px;
  display: flex;
  align-items: center;
  min-width: 18px;
}

.relay-link svg {
  width: 100%;
  height: 14px;
  overflow: visible;
  display: block;
}

.link-base {
  stroke: var(--_line);
  stroke-width: 1.5;
  stroke-dasharray: 2 3;
}

.link-fill {
  stroke: var(--_accent);
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-dasharray: 48;
  stroke-dashoffset: 48;
  transition: stroke-dashoffset 320ms var(--_ease-out);
}

.relay-link[data-passed="true"] .link-fill {
  stroke-dashoffset: 0;
}

.link-pulse {
  fill: var(--_accent);
  opacity: 0;
}

.relay-link[data-pulsing="true"] .link-pulse {
  opacity: 1;
  animation: dp-handoff-pulse 1.15s var(--_ease-out) infinite;
}

@keyframes dp-handoff-pulse {
  0% { transform: translateX(0); opacity: 0; }
  18% { opacity: 1; }
  82% { opacity: 1; }
  100% { transform: translateX(26px); opacity: 0; }
}

.relay-note {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--_muted);
  line-height: 1.4;
}

.relay-note-who {
  font-weight: 600;
  color: var(--_ink);
  margin-right: 4px;
}

.relay-step-num {
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  flex: none;
}

/* 单行免打断速批卡 */
.quick-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: calc(var(--_radius) - 2px);
  border: 1px solid var(--_line);
  background: var(--_surface);
  overflow: hidden;
}

.quick-row[data-tone="approval"] {
  border-color: color-mix(in srgb, var(--_warn) 42%, var(--_line));
  background: color-mix(in srgb, var(--_warn) 5%, var(--_surface));
}

.quick-row[data-tone="finding"] {
  border-color: color-mix(in srgb, var(--_accent) 36%, var(--_line));
  background: color-mix(in srgb, var(--_accent) 4%, var(--_surface));
}

.quick-row[data-tone="receipt"] {
  border-color: color-mix(in srgb, var(--_ok) 40%, var(--_line));
  background: color-mix(in srgb, var(--_ok) 6%, var(--_surface));
}

.quick-copy {
  font-size: 12px;
  line-height: 1.38;
  color: var(--_ink);
  min-width: 0;
  flex: 1;
}

.quick-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: none;
}

.act-primary {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--_accent);
  color: #ffffff;
  transition: opacity 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.quick-row[data-tone="approval"] .act-primary {
  background: var(--_warn);
}

.act-primary:active {
  transform: scale(0.96);
}

.act-ghost {
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 9px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
  transition: background-color 140ms var(--_ease-out), color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.act-ghost:active {
  transform: scale(0.96);
}

/* 自动收拢进度细线 */
.collapse-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--_ok);
  transform-origin: left center;
  transform: scaleX(0);
  opacity: 0;
}

.quick-row[data-countdown="true"] .collapse-bar {
  opacity: 1;
  animation: dp-collapse-drain 1.6s linear forwards;
}

@keyframes dp-collapse-drain {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

/* 36px 角落常驻呼吸状态环行 */
.orb-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

:host([corner="bottom-left"]) .orb-row {
  flex-direction: row-reverse;
}

/* 轻量状态短签（悬停或非空闲且未展开时极克制显现，绝不抢画布） */
.orb-peek {
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-orb);
  white-space: nowrap;
  opacity: 0;
  transform: translateX(4px);
  pointer-events: none;
  transition: opacity 180ms var(--_ease-out), transform 220ms var(--_ease-out);
}

:host([corner="bottom-left"]) .orb-peek {
  transform: translateX(-4px);
}

.dock-anchor[data-open="false"][data-state="approval"] .orb-peek,
.dock-anchor[data-open="false"][data-state="finding"] .orb-peek,
.dock-anchor[data-open="false"][data-state="searching"] .orb-peek {
  opacity: 0.94;
  transform: translateX(0);
  pointer-events: auto;
}

.dock-anchor[data-open="true"] .orb-peek {
  opacity: 0;
  pointer-events: none;
}

/* 36px 状态呼吸环主按钮 */
.orb-btn {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--_surface);
  box-shadow: var(--_shadow-orb);
  display: grid;
  place-items: center;
  flex: none;
  transition: transform 200ms var(--_ease-spring), box-shadow 180ms var(--_ease-out);
}

.orb-btn:active {
  transform: scale(0.94);
}

.orb-svg {
  width: 36px;
  height: 36px;
  display: block;
  overflow: visible;
}

.orb-track {
  fill: none;
  stroke: var(--_line);
  stroke-width: 1.5;
}

.orb-halo {
  fill: none;
  stroke: var(--_muted);
  stroke-width: 1.5;
  opacity: 0;
  transform-origin: 18px 18px;
}

.orb-arc {
  fill: none;
  stroke: var(--_accent);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-dasharray: 28 76;
  opacity: 0;
  transform-origin: 18px 18px;
}

.orb-core {
  fill: var(--_muted);
  transform-origin: 18px 18px;
  transition: fill 180ms var(--_ease-out);
}

.orb-eye {
  fill: none;
  stroke: var(--_ink);
  stroke-width: 1.4;
  stroke-linecap: round;
  opacity: 0.72;
  transition: stroke 180ms var(--_ease-out), opacity 180ms var(--_ease-out);
}

/* 四种状态清晰的 36px 呼吸环视觉分化 */
.dock-anchor[data-state="listening"] .orb-core {
  fill: var(--_muted);
  animation: dp-breathe-calm 3.6s ease-out infinite;
}

.dock-anchor[data-state="searching"] .orb-arc {
  opacity: 1;
  animation: dp-orbit 1.35s linear infinite;
}

.dock-anchor[data-state="searching"] .orb-core {
  fill: var(--_accent);
  animation: dp-breathe-active 1.4s ease-out infinite;
}

.dock-anchor[data-state="searching"] .orb-eye {
  stroke: var(--_accent);
  opacity: 0.9;
}

.dock-anchor[data-state="finding"] .orb-track {
  stroke: color-mix(in srgb, var(--_accent) 45%, var(--_line));
}

.dock-anchor[data-state="finding"] .orb-halo {
  stroke: var(--_accent);
  animation: dp-ping 2.6s var(--_ease-out) infinite;
}

.dock-anchor[data-state="finding"] .orb-core {
  fill: var(--_accent);
}

.dock-anchor[data-state="finding"] .orb-eye {
  stroke: var(--_accent);
  opacity: 0.95;
}

.dock-anchor[data-state="approval"] .orb-track {
  stroke: color-mix(in srgb, var(--_warn) 58%, var(--_line));
}

.dock-anchor[data-state="approval"] .orb-halo {
  stroke: var(--_warn);
  animation: dp-ping 1.9s var(--_ease-out) infinite;
}

.dock-anchor[data-state="approval"] .orb-core {
  fill: var(--_warn);
}

.dock-anchor[data-state="approval"] .orb-eye {
  stroke: var(--_warn);
  opacity: 1;
}

/* 右上角微徽标（仅在 finding="1" 与 approval="!" 时显现） */
.orb-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 15px;
  height: 15px;
  padding: 0 3.5px;
  border-radius: 999px;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 15px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: #ffffff;
  background: var(--_accent);
  box-shadow: 0 0 0 2px var(--_surface);
  opacity: 0;
  transform: scale(0.92);
  pointer-events: none;
  transition: opacity 160ms var(--_ease-out), transform 220ms var(--_ease-spring), background-color 180ms var(--_ease-out);
}

.dock-anchor[data-state="finding"] .orb-badge {
  opacity: 1;
  transform: scale(1);
  background: var(--_accent);
}

.dock-anchor[data-state="approval"] .orb-badge {
  opacity: 1;
  transform: scale(1);
  background: var(--_warn);
}

@keyframes dp-breathe-calm {
  0%, 100% { transform: scale(0.94); opacity: 0.55; }
  50% { transform: scale(1.12); opacity: 0.95; }
}

@keyframes dp-breathe-active {
  0%, 100% { transform: scale(0.92); opacity: 0.72; }
  50% { transform: scale(1.18); opacity: 1; }
}

@keyframes dp-orbit {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes dp-ping {
  0% { transform: scale(0.96); opacity: 0.55; }
  70% { transform: scale(1.24); opacity: 0; }
  100% { transform: scale(1.24); opacity: 0; }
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

/* 仅精确指针设备启用悬停反馈 */
@media (hover: hover) and (pointer: fine) {
  .ws-pill:hover {
    color: var(--_ink);
    background: color-mix(in srgb, var(--_surface) 65%, transparent);
  }
  .mini-btn:hover {
    color: var(--_ink);
    border-color: var(--_accent);
  }
  .close-btn:hover {
    background: var(--_surface-subtle);
    color: var(--_ink);
  }
  .role-node:hover {
    border-color: var(--_accent);
  }
  .act-primary:hover {
    opacity: 0.9;
  }
  .act-ghost:hover {
    color: var(--_ink);
    border-color: var(--_ink);
  }
  .orb-btn:hover {
    transform: translateY(-1px) scale(1.04);
  }
  .orb-row:hover .orb-peek {
    opacity: 0.96;
    transform: translateX(0);
  }
}

/* 窄屏适配（366px 移动视口零溢出） */
@media (max-width: 520px) {
  .ws-bar {
    padding: 10px 12px;
  }
  .ws-canvas {
    padding: 14px 12px 76px;
  }
  .doc-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .dock-anchor {
    left: 10px;
    right: 10px;
    bottom: 10px;
    max-width: none;
  }
  :host([corner="bottom-left"]) .dock-anchor {
    left: 10px;
    right: 10px;
  }
  .panel-wrap {
    width: 100%;
  }
  .role-node {
    padding: 4px 5px 4px 4px;
    gap: 4px;
  }
  .role-name {
    font-size: 11px;
  }
  .quick-row {
    flex-wrap: wrap;
    row-gap: 7px;
  }
  .quick-copy {
    min-width: 160px;
  }
}

/* 减弱动效：宿主属性与系统偏好双支持 */
:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
`;

function createRoleSvg(roleId) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "11");
  svg.setAttribute("height", "11");
  svg.setAttribute("viewBox", "0 0 12 12");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");

  if (roleId === "scout") {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "5.2");
    c.setAttribute("cy", "5.2");
    c.setAttribute("r", "3.2");
    c.setAttribute("stroke", "currentColor");
    c.setAttribute("stroke-width", "1.4");
    const l = document.createElementNS(ns, "path");
    l.setAttribute("d", "M7.8 7.8L10.4 10.4");
    l.setAttribute("stroke", "currentColor");
    l.setAttribute("stroke-width", "1.4");
    l.setAttribute("stroke-linecap", "round");
    svg.append(c, l);
  } else if (roleId === "verifier") {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M2.4 6.2L4.9 8.7L9.8 3.4");
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "1.5");
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    svg.append(p);
  } else {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M2.5 9.5L4.4 9L9.6 3.8L8.2 2.4L3 7.6L2.5 9.5Z");
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "1.3");
    p.setAttribute("stroke-linejoin", "round");
    svg.append(p);
  }
  return svg;
}

class DpAmbientCompanionDock extends HTMLElement {
  static get observedAttributes() {
    return ["state", "expanded", "corner", "theme", "reduced-motion", "mode"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._relayTimer = null;
    this._collapseTimer = null;
    this._flashTimer = null;
    this._announceRaf = 0;
    this._relayStep = 0;
    this._selectedRole = 2;
    this._receipt = null;
    this._lastResolvedState = null;
    this._canvasNote = "42 组基准样本待补齐口径注脚";
    this._canvasMetric = "60fps（沿用上季旧读数）";
    this._canvasUpdated = false;
  }

  get state() {
    const raw = this.getAttribute("state");
    return raw && Object.hasOwn(STATES, raw) ? raw : "listening";
  }

  set state(v) {
    if (v && Object.hasOwn(STATES, v)) {
      this.setAttribute("state", v);
    }
  }

  get expanded() {
    return this.hasAttribute("expanded");
  }

  set expanded(v) {
    this.toggleAttribute("expanded", Boolean(v));
  }

  get corner() {
    const raw = this.getAttribute("corner");
    return raw && Object.hasOwn(CORNERS, raw) ? raw : "bottom-right";
  }

  set corner(v) {
    if (v && Object.hasOwn(CORNERS, v)) {
      this.setAttribute("corner", v);
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._bindEvents();
    this._syncAll();
    if (this.state === "searching") {
      this._startRelayLoop();
    }
  }

  disconnectedCallback() {
    this._clearTimers();
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (!this._built || oldVal === newVal) return;
    if (name === "state") {
      this._receipt = null;
      this._clearCollapseTimer();
      const s = this.state;
      if (s === "searching") {
        this._relayStep = 0;
        this._selectedRole = 0;
        this._startRelayLoop();
      } else {
        this._clearRelayTimer();
        this._selectedRole = s === "listening" ? 0 : 2;
      }
      this._syncAll();
      this._announce(`协同状态切换为：${STATES[s].label}`);
    } else if (name === "expanded") {
      if (!this.expanded) {
        this._clearCollapseTimer();
      }
      this._syncAll();
    } else if (name === "corner" || name === "theme" || name === "reduced-motion" || name === "mode") {
      this._syncAll();
    }
  }

  /** 公开方法：启动一次三角色接力演练，最后落到新发现或待拍板 */
  runRelay(targetState = "approval") {
    const finalState = Object.hasOwn(STATES, targetState) ? targetState : "approval";
    this._clearTimers();
    this._receipt = null;
    this._relayStep = 0;
    this._selectedRole = 0;
    this.setAttribute("state", "searching");
    this._clearRelayTimer();
    this.expanded = true;
    this._syncAll();
    this._announce("已派发三角色后台接力：检索员开始作业");

    const stepMs = this._isReduced() ? 220 : 720;
    this._relayTimer = setTimeout(() => {
      this._relayTimer = null;
      if (!this.isConnected || this.state !== "searching") return;
      this._relayStep = 1;
      this._selectedRole = 1;
      this._syncAll();
      this._announce("检索员已交接给核查员");

      this._relayTimer = setTimeout(() => {
        this._relayTimer = null;
        if (!this.isConnected || this.state !== "searching") return;
        this._relayStep = 2;
        this._selectedRole = 2;
        this._syncAll();
        this._announce("核查员已交接给起草员");

        this._relayTimer = setTimeout(() => {
          this._relayTimer = null;
          if (!this.isConnected || this.state !== "searching") return;
          this.setAttribute("state", finalState);
        }, stepMs);
      }, stepMs);
    }, stepMs);
  }

  open() {
    this.expanded = true;
  }

  close() {
    this.expanded = false;
  }

  _isReduced() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _clearRelayTimer() {
    if (this._relayTimer !== null) {
      clearTimeout(this._relayTimer);
      this._relayTimer = null;
    }
  }

  _clearCollapseTimer() {
    if (this._collapseTimer !== null) {
      clearTimeout(this._collapseTimer);
      this._collapseTimer = null;
    }
  }

  _clearFlashTimer() {
    if (this._flashTimer !== null) {
      clearTimeout(this._flashTimer);
      this._flashTimer = null;
    }
  }

  _clearTimers() {
    this._clearRelayTimer();
    this._clearCollapseTimer();
    this._clearFlashTimer();
    if (this._announceRaf) {
      cancelAnimationFrame(this._announceRaf);
      this._announceRaf = 0;
    }
  }

  _startRelayLoop() {
    this._clearRelayTimer();
    if (this.state !== "searching") return;
    const interval = this._isReduced() ? 1400 : 1150;
    this._relayTimer = setTimeout(() => {
      this._relayTimer = null;
      if (!this.isConnected || this.state !== "searching") return;
      this._relayStep = (this._relayStep + 1) % 3;
      this._selectedRole = this._relayStep;
      this._syncAll();
      this._startRelayLoop();
    }, interval);
  }

  _build() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = CSS;

    const ws = document.createElement("section");
    ws.className = "workspace";
    ws.setAttribute("aria-label", "常驻协同伙伴坞站工作区");

    // 顶栏（内嵌轻量状态切键，便于直观体验四种状态切换）
    const bar = document.createElement("div");
    bar.className = "ws-bar";
    const titleGroup = document.createElement("div");
    titleGroup.className = "ws-title-group";
    const dot = document.createElement("span");
    dot.className = "ws-dot";
    dot.setAttribute("aria-hidden", "true");
    const title = document.createElement("span");
    title.className = "ws-title";
    title.textContent = "版本发布核对稿 · 主画布";
    titleGroup.append(dot, title);

    const pills = document.createElement("div");
    pills.className = "ws-state-pills";
    pills.setAttribute("role", "group");
    pills.setAttribute("aria-label", "切换伙伴状态");
    this._pillEls = new Map();
    for (const key of Object.keys(STATES)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ws-pill";
      btn.dataset.stateKey = key;
      btn.textContent = STATES[key].short;
      btn.setAttribute("aria-pressed", "false");
      pills.append(btn);
      this._pillEls.set(key, btn);
    }
    bar.append(titleGroup, pills);

    // 主画布区
    const canvas = document.createElement("div");
    canvas.className = "ws-canvas";

    const docHead = document.createElement("div");
    docHead.className = "doc-head";
    const h1 = document.createElement("h2");
    h1.className = "doc-h1";
    h1.textContent = "渲染管线 Q3 阶段核对";
    const meta = document.createElement("span");
    meta.className = "doc-meta";
    meta.textContent = "画布保持可编辑 · 角落安静协同";
    docHead.append(h1, meta);

    const grid = document.createElement("div");
    grid.className = "doc-grid";

    const card1 = document.createElement("div");
    card1.className = "doc-card";
    const k1 = document.createElement("span");
    k1.className = "doc-k";
    k1.textContent = "帧率基准读数";
    const v1 = document.createElement("span");
    v1.className = "doc-v";
    v1.textContent = this._canvasMetric;
    card1.append(k1, v1);
    this._cardMetric = card1;
    this._valMetric = v1;

    const card2 = document.createElement("div");
    card2.className = "doc-card";
    const k2 = document.createElement("span");
    k2.className = "doc-k";
    k2.textContent = "当前采样批次";
    const v2 = document.createElement("span");
    v2.className = "doc-v";
    v2.textContent = "Batch #209 · 42 组样本";
    card2.append(k2, v2);

    grid.append(card1, card2);

    const note = document.createElement("div");
    note.className = "doc-note";
    const noteText = document.createElement("span");
    noteText.textContent = this._canvasNote;
    const noteTag = document.createElement("span");
    noteTag.className = "doc-note-tag";
    noteTag.textContent = "待核对";
    note.append(noteText, noteTag);
    this._noteBox = note;
    this._noteText = noteText;
    this._noteTag = noteTag;

    canvas.append(docHead, grid, note);

    // 角落坞站锚点
    const anchor = document.createElement("div");
    anchor.className = "dock-anchor";
    anchor.dataset.open = "false";
    anchor.dataset.state = "listening";
    this._anchor = anchor;

    // 弹簧展开面板
    const panelWrap = document.createElement("div");
    panelWrap.className = "panel-wrap";
    panelWrap.setAttribute("data-dp-clip-ok", "1");
    panelWrap.setAttribute("role", "region");
    panelWrap.setAttribute("aria-label", "协同伙伴接力与速批面板");
    this._panelWrap = panelWrap;

    const panel = document.createElement("div");
    panel.className = "panel";

    // 面板头部
    const pHead = document.createElement("div");
    pHead.className = "panel-head";
    const pStatus = document.createElement("div");
    pStatus.className = "panel-status";
    const sDot = document.createElement("span");
    sDot.className = "status-dot";
    sDot.setAttribute("aria-hidden", "true");
    const pTitle = document.createElement("span");
    pTitle.className = "panel-title";
    pTitle.textContent = "空闲旁听";
    this._panelTitle = pTitle;
    pStatus.append(sDot, pTitle);

    const pHeadActs = document.createElement("div");
    pHeadActs.className = "panel-head-actions";
    const relayBtn = document.createElement("button");
    relayBtn.type = "button";
    relayBtn.className = "mini-btn";
    relayBtn.textContent = "演练接力";
    this._relayBtn = relayBtn;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "close-btn";
    closeBtn.setAttribute("aria-label", "收拢伙伴坞站");
    closeBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    this._closeBtn = closeBtn;

    pHeadActs.append(relayBtn, closeBtn);
    pHead.append(pStatus, pHeadActs);

    // 多角色接力条
    const relay = document.createElement("div");
    relay.className = "relay";
    const track = document.createElement("div");
    track.className = "relay-track";
    track.setAttribute("role", "list");
    track.setAttribute("aria-label", "三角色交接链路");

    this._roleBtns = [];
    this._linkEls = [];

    ROLES.forEach((role, idx) => {
      const rBtn = document.createElement("button");
      rBtn.type = "button";
      rBtn.className = "role-node";
      rBtn.dataset.roleIndex = String(idx);
      rBtn.setAttribute("role", "listitem");

      const glyph = document.createElement("span");
      glyph.className = "role-glyph";
      glyph.append(createRoleSvg(role.id));

      const rName = document.createElement("span");
      rName.className = "role-name";
      rName.textContent = role.name;

      rBtn.append(glyph, rName);
      track.append(rBtn);
      this._roleBtns.push(rBtn);

      if (idx < ROLES.length - 1) {
        const link = document.createElement("div");
        link.className = "relay-link";
        link.setAttribute("aria-hidden", "true");
        link.innerHTML = `<svg viewBox="0 0 32 14" preserveAspectRatio="none"><line class="link-base" x1="2" y1="7" x2="30" y2="7"/><line class="link-fill" x1="2" y1="7" x2="30" y2="7"/><circle class="link-pulse" cx="3" cy="7" r="2.6"/></svg>`;
        track.append(link);
        this._linkEls.push(link);
      }
    });

    const relayNote = document.createElement("div");
    relayNote.className = "relay-note";
    const noteLeft = document.createElement("span");
    const noteWho = document.createElement("span");
    noteWho.className = "relay-note-who";
    const noteBody = document.createElement("span");
    noteLeft.append(noteWho, noteBody);
    const stepNum = document.createElement("span");
    stepNum.className = "relay-step-num";
    relayNote.append(noteLeft, stepNum);
    this._relayNoteWho = noteWho;
    this._relayNoteBody = noteBody;
    this._relayStepNum = stepNum;

    relay.append(track, relayNote);

    // 单行免打断速批卡
    const quickRow = document.createElement("div");
    quickRow.className = "quick-row";
    quickRow.setAttribute("data-dp-clip-ok", "1");
    const quickCopy = document.createElement("span");
    quickCopy.className = "quick-copy";
    const quickActs = document.createElement("div");
    quickActs.className = "quick-actions";
    const primaryBtn = document.createElement("button");
    primaryBtn.type = "button";
    primaryBtn.className = "act-primary";
    const secondaryBtn = document.createElement("button");
    secondaryBtn.type = "button";
    secondaryBtn.className = "act-ghost";
    quickActs.append(primaryBtn, secondaryBtn);
    const collapseBar = document.createElement("span");
    collapseBar.className = "collapse-bar";
    collapseBar.setAttribute("aria-hidden", "true");
    quickRow.append(quickCopy, quickActs, collapseBar);

    this._quickRow = quickRow;
    this._quickCopy = quickCopy;
    this._primaryBtn = primaryBtn;
    this._secondaryBtn = secondaryBtn;
    this._collapseBar = collapseBar;

    panel.append(pHead, relay, quickRow);
    panelWrap.append(panel);

    // 底部 36px 呼吸环行
    const orbRow = document.createElement("div");
    orbRow.className = "orb-row";

    const orbPeek = document.createElement("button");
    orbPeek.type = "button";
    orbPeek.className = "orb-peek";
    orbPeek.setAttribute("aria-label", "展开协同伙伴");
    this._orbPeek = orbPeek;

    const orbBtn = document.createElement("button");
    orbBtn.type = "button";
    orbBtn.className = "orb-btn";
    orbBtn.setAttribute("aria-expanded", "false");
    orbBtn.setAttribute("aria-label", "协同伙伴：空闲旁听，点击展开");
    orbBtn.innerHTML = `
      <svg class="orb-svg" viewBox="0 0 36 36" aria-hidden="true">
        <circle class="orb-halo" cx="18" cy="18" r="16"></circle>
        <circle class="orb-track" cx="18" cy="18" r="15.5"></circle>
        <circle class="orb-arc" cx="18" cy="18" r="15.5"></circle>
        <path class="orb-eye" d="M12.5 14.8 A6.6 6.6 0 0 1 23.5 14.8"></path>
        <path class="orb-eye" d="M23.5 21.2 A6.6 6.6 0 0 1 12.5 21.2"></path>
        <circle class="orb-core" cx="18" cy="18" r="3.4"></circle>
      </svg>
    `;
    const orbBadge = document.createElement("span");
    orbBadge.className = "orb-badge";
    orbBadge.setAttribute("aria-hidden", "true");
    orbBtn.append(orbBadge);

    this._orbBtn = orbBtn;
    this._orbBadge = orbBadge;

    orbRow.append(orbPeek, orbBtn);
    anchor.append(panelWrap, orbRow);

    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    this._live = live;

    ws.append(bar, canvas, anchor, live);
    root.append(style, ws);
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    // 顶栏 4 状态切换键
    for (const [key, btn] of this._pillEls.entries()) {
      btn.addEventListener(
        "click",
        () => {
          this.setAttribute("state", key);
          this.dispatchEvent(new CustomEvent("dp-state-change", { detail: { state: key }, bubbles: true, composed: true }));
        },
        { signal }
      );
    }

    // 36px 呼吸环与短签点击展开/收拢
    const toggleOpen = () => {
      this._clearCollapseTimer();
      this.expanded = !this.expanded;
      this.dispatchEvent(
        new CustomEvent("dp-toggle", { detail: { expanded: this.expanded, state: this.state }, bubbles: true, composed: true })
      );
      if (this.expanded) {
        this._announce(`已展开协同面板，当前：${STATES[this.state].label}`);
      } else {
        this._announce("已收拢为角落 36px 呼吸状态环");
      }
    };

    this._orbBtn.addEventListener("click", toggleOpen, { signal });
    this._orbPeek.addEventListener("click", () => {
      if (!this.expanded) toggleOpen();
    }, { signal });

    this._closeBtn.addEventListener(
      "click",
      () => {
        this._clearCollapseTimer();
        this.expanded = false;
        this._orbBtn.focus();
      },
      { signal }
    );

    // 演练三角色接力
    this._relayBtn.addEventListener(
      "click",
      () => {
        const nextTarget = this.state === "approval" ? "finding" : "approval";
        this.runRelay(nextTarget);
      },
      { signal }
    );

    // 点击角色节点查看对应交接备注
    for (const btn of this._roleBtns) {
      btn.addEventListener(
        "click",
        () => {
          const idx = Number(btn.dataset.roleIndex);
          if (Number.isInteger(idx) && idx >= 0 && idx < ROLES.length) {
            this._selectedRole = idx;
            this._syncAll();
          }
        },
        { signal }
      );
    }

    // 单行速批卡主/次按钮
    this._primaryBtn.addEventListener("click", () => this._handlePrimaryAction(), { signal });
    this._secondaryBtn.addEventListener("click", () => this._handleSecondaryAction(), { signal });

    // 鼠标悬停或聚焦面板期间暂停自动收拢，防止读到一半突然收走
    this._panelWrap.addEventListener(
      "pointerenter",
      () => {
        if (this._collapseTimer !== null) {
          this._clearCollapseTimer();
          this._quickRow.removeAttribute("data-countdown");
        }
      },
      { signal }
    );

    // 键盘支持：Esc 收拢、展开时 Y/N 速批
    this.shadowRoot.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && this.expanded) {
          e.preventDefault();
          this._clearCollapseTimer();
          this.expanded = false;
          this._orbBtn.focus();
          return;
        }
        if (this.expanded && !this._receipt && (this.state === "approval" || this.state === "finding")) {
          if (e.key === "y" || e.key === "Y") {
            e.preventDefault();
            this._handlePrimaryAction();
          } else if (e.key === "n" || e.key === "N") {
            e.preventDefault();
            this._handleSecondaryAction();
          }
        }
      },
      { signal }
    );
  }

  _handlePrimaryAction() {
    const s = this.state;
    if (this._receipt) {
      // 撤销刚才的速批
      this._clearCollapseTimer();
      const prev = this._lastResolvedState || "approval";
      this._receipt = null;
      this._canvasUpdated = false;
      this._canvasNote = "42 组基准样本待补齐口径注脚";
      this._canvasMetric = "60fps（沿用上季旧读数）";
      this.setAttribute("state", prev);
      this._syncAll();
      this._announce("已撤销刚才的操作");
      return;
    }

    if (s === "listening") {
      this.runRelay("finding");
      return;
    }
    if (s === "searching") {
      this.expanded = false;
      this._announce("已收拢至角落，三角色继续后台接力");
      return;
    }

    const cfg = STATES[s];
    this._lastResolvedState = s;
    this._receipt = cfg.receiptPrimary;
    this._canvasUpdated = true;
    if (s === "approval") {
      this._canvasMetric = cfg.canvasUpdate;
    } else {
      this._canvasNote = cfg.canvasUpdate;
    }
    this.dispatchEvent(
      new CustomEvent("dp-approve", { detail: { state: s, action: "approve" }, bubbles: true, composed: true })
    );
    this._scheduleAutoCollapse(cfg.receiptPrimary);
  }

  _handleSecondaryAction() {
    const s = this.state;
    if (this._receipt) {
      this._clearCollapseTimer();
      this._finishAutoCollapse();
      return;
    }
    if (s === "listening" || s === "searching") {
      this.expanded = false;
      return;
    }
    const cfg = STATES[s];
    this._lastResolvedState = s;
    this._receipt = cfg.receiptSecondary;
    this.dispatchEvent(
      new CustomEvent("dp-defer", { detail: { state: s, action: "defer" }, bubbles: true, composed: true })
    );
    this._scheduleAutoCollapse(cfg.receiptSecondary);
  }

  _scheduleAutoCollapse(message) {
    this._clearCollapseTimer();
    this._syncAll();
    this._announce(`${message}，即将自动收拢`);

    const delay = this._isReduced() ? 900 : 1600;
    this._collapseTimer = setTimeout(() => {
      this._collapseTimer = null;
      this._finishAutoCollapse();
    }, delay);
  }

  _finishAutoCollapse() {
    this._receipt = null;
    this.expanded = false;
    this.setAttribute("state", "listening");
    this._syncAll();
    this._announce("已自动收拢回角落 36px 呼吸环，不遮挡主画布");
  }

  _syncAll() {
    const s = this.state;
    const cfg = STATES[s];
    const open = this.expanded;

    // 同步工作区画布状态
    this._valMetric.textContent = this._canvasMetric;
    this._noteText.textContent = this._canvasNote;
    this._cardMetric.classList.toggle("is-updated", this._canvasUpdated && this._lastResolvedState === "approval");
    this._noteBox.classList.toggle("is-updated", this._canvasUpdated && this._lastResolvedState === "finding");
    this._noteTag.textContent = this._canvasUpdated && this._lastResolvedState === "finding" ? "已采纳" : "待核对";

    // 顶栏状态切键
    for (const [key, btn] of this._pillEls.entries()) {
      btn.setAttribute("aria-pressed", key === s ? "true" : "false");
    }

    // 停靠锚点状态
    this._anchor.dataset.open = open ? "true" : "false";
    this._anchor.dataset.state = s;
    this._panelWrap.inert = !open;
    this._panelWrap.setAttribute("aria-hidden", open ? "false" : "true");

    // 36px 呼吸环无障碍语义与徽标
    this._orbBtn.setAttribute("aria-expanded", open ? "true" : "false");
    this._orbBtn.setAttribute(
      "aria-label",
      `协同伙伴：${cfg.label}，${open ? "点击收拢" : "点击展开"}`
    );
    this._orbBadge.textContent = cfg.badge;

    // 短签文字
    if (s === "searching") {
      const activeName = ROLES[this._relayStep]?.name ?? "检索员";
      this._orbPeek.textContent = `${cfg.short} · ${activeName}`;
    } else {
      this._orbPeek.textContent = cfg.label;
    }

    // 面板头部
    this._panelTitle.textContent = this._receipt ? "处理完成 · 自动收拢" : cfg.label;

    // 三角色接力节点与脉冲连线
    const activeIdx = s === "searching" ? this._relayStep : cfg.activeRole;
    this._roleBtns.forEach((btn, idx) => {
      let roleStatus = "idle";
      if (this._receipt) {
        roleStatus = "done";
      } else if (s === "searching") {
        roleStatus = idx < activeIdx ? "done" : idx === activeIdx ? "active" : "idle";
      } else if (s === "finding") {
        roleStatus = idx < 2 ? "done" : "active";
      } else if (s === "approval") {
        roleStatus = idx < 2 ? "done" : "approval";
      }
      btn.dataset.status = roleStatus;
      btn.dataset.selected = idx === this._selectedRole ? "true" : "false";
      btn.setAttribute(
        "aria-label",
        `${ROLES[idx].name}：${ROLES[idx].notes[s]}`
      );
    });

    this._linkEls.forEach((link, idx) => {
      let passed = false;
      let pulsing = false;
      if (this._receipt) {
        passed = true;
      } else if (s === "searching") {
        passed = idx < activeIdx;
        pulsing = idx === activeIdx || (activeIdx === 2 && idx === 1);
      } else if (s === "finding" || s === "approval") {
        passed = true;
        pulsing = idx === 1;
      }
      link.dataset.passed = passed ? "true" : "false";
      link.dataset.pulsing = pulsing ? "true" : "false";
    });

    const chosenRole = ROLES[this._selectedRole] ?? ROLES[0];
    this._relayNoteWho.textContent = `${chosenRole.name}：`;
    this._relayNoteBody.textContent = chosenRole.notes[s];
    const doneRatio = this._receipt
      ? "3/3"
      : s === "listening"
        ? "0/3"
        : s === "searching"
          ? `${this._relayStep + 1}/3`
          : "3/3";
    this._relayStepNum.textContent = doneRatio;

    // 单行免打断速批卡
    if (this._receipt) {
      this._quickRow.dataset.tone = "receipt";
      this._quickRow.dataset.countdown = "true";
      this._quickCopy.textContent = this._receipt;
      this._primaryBtn.textContent = "撤销";
      this._secondaryBtn.textContent = "立即收拢";
      this._secondaryBtn.hidden = false;
    } else {
      this._quickRow.removeAttribute("data-countdown");
      this._quickRow.dataset.tone = s;
      this._quickCopy.textContent = cfg.detail;

      if (s === "listening") {
        this._primaryBtn.textContent = cfg.actionHint;
        this._secondaryBtn.hidden = true;
      } else if (s === "searching") {
        this._primaryBtn.textContent = cfg.actionHint;
        this._secondaryBtn.hidden = true;
      } else {
        this._primaryBtn.textContent = cfg.primaryLabel;
        this._secondaryBtn.textContent = cfg.secondaryLabel;
        this._secondaryBtn.hidden = false;
      }
    }
  }

  _announce(text) {
    if (!this._live) return;
    if (this._announceRaf) {
      cancelAnimationFrame(this._announceRaf);
      this._announceRaf = 0;
    }
    this._live.textContent = "";
    this._announceRaf = requestAnimationFrame(() => {
      this._announceRaf = 0;
      if (this.isConnected && this._live) this._live.textContent = text;
    });
  }
}

if (!customElements.get("dp-ambient-companion-dock")) {
  customElements.define("dp-ambient-companion-dock", DpAmbientCompanionDock);
}

export { DpAmbientCompanionDock };
