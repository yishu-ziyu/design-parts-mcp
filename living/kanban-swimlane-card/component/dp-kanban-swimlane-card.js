// <dp-kanban-swimlane-card> — 零依赖原生轻量看板泳道组件
// 三列紧凑看板（待办 / 进行中 WIP 上限提醒 / 已完成），支持跨列流畅拖拽与落点占位框、
// 超 WIP 温和琥珀色脉冲阻塞提示、单列一键折叠竖向窄条、完整键盘抓取跨列移动与窄屏列标签平滑切换。

const COL_ORDER = ["todo", "doing", "done"];

const COL_META = {
  todo: { id: "todo", label: "待办", shortLabel: "待办", tone: "slate" },
  doing: { id: "doing", label: "进行中", shortLabel: "进行中", tone: "accent", hasWip: true },
  done: { id: "done", label: "已完成", shortLabel: "已完成", tone: "emerald" },
};

const PRIORITY_META = {
  high: { label: "高", tone: "high" },
  mid: { label: "中", tone: "mid" },
  low: { label: "低", tone: "low" },
};

const DEFAULT_CARDS = [
  { id: "c1", code: "K-104", title: "导出离线 PDF 报表样式校对", column: "todo", tag: "界面", priority: "high", estimate: "2h" },
  { id: "c2", code: "K-105", title: "补齐深色主题滚动条对比度", column: "todo", tag: "视觉", priority: "mid", estimate: "1h" },
  { id: "c3", code: "K-106", title: "移动端手势边缘防误触调优", column: "todo", tag: "交互", priority: "low", estimate: "1.5h" },
  { id: "c4", code: "K-101", title: "看板拖拽落点占位框动效", column: "doing", tag: "交互", priority: "high", estimate: "3h" },
  { id: "c5", code: "K-102", title: "窄屏单列标签切换平滑过渡", column: "doing", tag: "适配", priority: "mid", estimate: "2h" },
  { id: "c6", code: "K-098", title: "统一组件阴影与发丝描边规范", column: "done", tag: "视觉", priority: "mid", estimate: "1h" },
  { id: "c7", code: "K-099", title: "列头计数与快捷键焦点环验收", column: "done", tag: "无障碍", priority: "low", estimate: "1h" },
];

const STYLES = `
:host {
  display: block;
  width: 100%;
  box-sizing: border-box;
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f4f4f2);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6e6f74);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_amber: #b45309;
  --_amber-dot: #d97706;
  --_amber-bg: rgba(217, 119, 6, 0.11);
  --_amber-border: rgba(217, 119, 6, 0.38);
  --_amber-glow: rgba(217, 119, 6, 0.22);
  --_emerald: #15803d;
  --_emerald-dot: #16a34a;
  --_emerald-bg: rgba(22, 163, 74, 0.11);
  --_high-ink: #b91c1c;
  --_high-bg: rgba(220, 38, 38, 0.10);
  --_shadow-board:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 10px 28px -12px rgba(23, 24, 26, 0.11);
  --_shadow-card:
    0 1px 2px rgba(23, 24, 26, 0.05),
    0 2px 6px -2px rgba(23, 24, 26, 0.06);
  --_shadow-lift:
    0 10px 24px -6px rgba(23, 24, 26, 0.18),
    0 2px 6px rgba(23, 24, 26, 0.08);
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1a1b20);
  --_surface-subtle: var(--dp-surface-subtle, #22242b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9597a1);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_amber: #fbbf24;
  --_amber-dot: #f59e0b;
  --_amber-bg: rgba(245, 158, 11, 0.15);
  --_amber-border: rgba(245, 158, 11, 0.44);
  --_amber-glow: rgba(245, 158, 11, 0.26);
  --_emerald: #4ade80;
  --_emerald-dot: #22c55e;
  --_emerald-bg: rgba(34, 197, 94, 0.15);
  --_high-ink: #fca5a5;
  --_high-bg: rgba(248, 113, 113, 0.16);
  --_shadow-board:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 14px 32px -12px rgba(0, 0, 0, 0.56);
  --_shadow-card:
    0 1px 2px rgba(0, 0, 0, 0.30),
    0 3px 8px -2px rgba(0, 0, 0, 0.32);
  --_shadow-lift:
    0 14px 30px -6px rgba(0, 0, 0, 0.60),
    0 2px 8px rgba(0, 0, 0, 0.40);
}

*, *::before, *::after {
  box-sizing: border-box;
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

.board {
  container-type: inline-size;
  container-name: dp-board;
  width: 100%;
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) + 4px);
  box-shadow: var(--_shadow-board);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
}

/* 顶部看板栏 */
.board-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.board-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.board-mark {
  width: 24px;
  height: 24px;
  border-radius: max(6px, calc(var(--_radius) - 6px));
  background: color-mix(in srgb, var(--_accent) 12%, transparent);
  color: var(--_accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.board-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-size: 11px;
  font-weight: 500;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex-shrink: 0;
}

.progress-track {
  display: inline-flex;
  align-items: center;
  width: 30px;
  height: 4px;
  border-radius: 999px;
  background: var(--_line);
  overflow: hidden;
  flex-shrink: 0;
}

.progress-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--_accent);
  transition: width 240ms cubic-bezier(0.23, 1, 0.32, 1);
}

.board-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.kbd-hint {
  font-size: 11px;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.kbd-cap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 10px;
  color: var(--_ink);
}

.ghost-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface-subtle);
  color: var(--_ink);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: max(6px, calc(var(--_radius) - 5px));
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
}

.ghost-btn:active {
  transform: scale(0.97);
}

.ghost-btn:focus-visible,
.col-collapse-btn:focus-visible,
.col-collapsed-rail:focus-visible,
.mobile-tab:focus-visible,
.card:focus-visible,
.card-step-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 窄屏列标签切换栏（宽屏隐藏） */
.mobile-tabs {
  display: none;
  position: relative;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 3px;
  border-radius: var(--_radius);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  gap: 0;
}

.mobile-tab-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / 3);
  border-radius: max(5px, calc(var(--_radius) - 3px));
  background: var(--_surface);
  box-shadow: var(--_shadow-card);
  border: 1px solid var(--_line);
  pointer-events: none;
  transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
  z-index: 0;
}

.mobile-tab {
  position: relative;
  z-index: 1;
  appearance: none;
  border: none;
  background: transparent;
  color: var(--_muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 7px 4px;
  border-radius: max(5px, calc(var(--_radius) - 3px));
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  white-space: nowrap;
  transition: color 180ms ease-out, background-color 180ms ease-out;
}

.mobile-tab[aria-selected="true"] {
  color: var(--_ink);
  font-weight: 600;
}

.mobile-tab[data-drag-over="true"] {
  background: color-mix(in srgb, var(--_accent) 16%, transparent);
  color: var(--_accent);
}

.mobile-tab-count {
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  padding: 1px 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_ink) 6%, transparent);
  color: var(--_muted);
}

.mobile-tab[data-wip-over="true"] .mobile-tab-count {
  background: var(--_amber-bg);
  color: var(--_amber);
  font-weight: 600;
}

/* 三列泳道容器 */
.lanes {
  display: flex;
  align-items: stretch;
  gap: 10px;
  min-width: 0;
}

.column {
  flex: 1 1 0;
  min-width: 0;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  display: flex;
  flex-direction: column;
  position: relative;
  transition:
    flex-basis 240ms cubic-bezier(0.23, 1, 0.32, 1),
    flex-grow 240ms cubic-bezier(0.23, 1, 0.32, 1),
    min-width 240ms cubic-bezier(0.23, 1, 0.32, 1),
    max-width 240ms cubic-bezier(0.23, 1, 0.32, 1),
    border-color 200ms ease-out,
    background-color 200ms ease-out,
    box-shadow 200ms ease-out;
}

.column[data-drag-over="true"] {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 4%, var(--_surface-subtle));
}

.column[data-drag-over="true"][data-wip-preview="true"] {
  border-color: var(--_amber-dot);
  background: color-mix(in srgb, var(--_amber-dot) 6%, var(--_surface-subtle));
}

.column[data-wip-over="true"] {
  border-color: var(--_amber-border);
}

.column[data-collapsed="true"] {
  flex: 0 0 46px;
  min-width: 46px;
  max-width: 46px;
}

/* 展开态列内容 */
.col-open-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 292px;
  min-width: 0;
}

.column[data-collapsed="true"] .col-open-body {
  display: none;
}

.col-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 10px 10px 8px;
  border-bottom: 1px solid transparent;
  border-radius: var(--_radius) var(--_radius) 0 0;
  transition: background-color 220ms ease-out, border-color 220ms ease-out, box-shadow 220ms ease-out;
}

.column[data-wip-over="true"] .col-head {
  background: var(--_amber-bg);
  border-bottom-color: var(--_amber-border);
  animation: dp-wip-header-pulse 2.2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes dp-wip-header-pulse {
  0%, 100% {
    box-shadow: inset 0 0 0 0 transparent;
  }
  50% {
    box-shadow: inset 0 0 0 1px var(--_amber-border), 0 0 14px -2px var(--_amber-glow);
  }
}

.col-head-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
  background: var(--_muted);
}

.status-dot[data-tone="accent"] {
  background: var(--_accent);
}

.status-dot[data-tone="emerald"] {
  background: var(--_emerald-dot);
}

.status-dot[data-tone="amber"] {
  background: var(--_amber-dot);
  animation: dp-dot-pulse 1.8s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes dp-dot-pulse {
  0%, 100% {
    box-shadow: 0 0 0 0 var(--_amber-glow);
  }
  55% {
    box-shadow: 0 0 0 5px transparent;
  }
}

.col-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  white-space: nowrap;
}

.col-count {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_ink) 7%, transparent);
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 180ms ease-out, color 180ms ease-out;
}

.col-count[data-state="at-limit"] {
  background: color-mix(in srgb, var(--_accent) 13%, transparent);
  color: var(--_accent);
}

.col-count[data-state="over-limit"] {
  background: var(--_amber-dot);
  color: #ffffff;
}

.col-collapse-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_muted);
  width: 24px;
  height: 24px;
  border-radius: 7px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}

.col-collapse-btn:active:not(:disabled) {
  transform: scale(0.94);
}

.col-collapse-btn:disabled {
  opacity: 0.34;
  cursor: not-allowed;
}

/* WIP 超限提示条（平滑展开） */
.wip-banner-wrap {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 220ms cubic-bezier(0.23, 1, 0.32, 1);
}

.column[data-wip-over="true"] .wip-banner-wrap {
  grid-template-rows: 1fr;
}

.wip-banner-inner {
  overflow: hidden;
}

.wip-banner {
  margin: 6px 8px 0;
  padding: 5px 8px;
  border-radius: max(6px, calc(var(--_radius) - 5px));
  background: var(--_amber-bg);
  border: 1px solid var(--_amber-border);
  color: var(--_amber);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.35;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 折叠态竖向窄条 */
.col-collapsed-rail {
  display: none;
  appearance: none;
  border: none;
  background: transparent;
  color: var(--_ink);
  font-family: inherit;
  width: 100%;
  height: 100%;
  min-height: 292px;
  padding: 12px 6px;
  border-radius: var(--_radius);
  cursor: pointer;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  transition: background-color 180ms ease-out;
}

.column[data-collapsed="true"] .col-collapsed-rail {
  display: flex;
}

.column[data-collapsed="true"][data-wip-over="true"] .col-collapsed-rail {
  background: var(--_amber-bg);
  animation: dp-wip-header-pulse 2.2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

.rail-top {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--_muted);
}

.rail-title {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--_ink);
  line-height: 1.2;
}

.rail-count {
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  color: var(--_muted);
}

.column[data-wip-over="true"] .rail-count {
  background: var(--_amber-dot);
  border-color: var(--_amber-dot);
  color: #ffffff;
}

/* 卡片列表 */
.card-list {
  flex: 1;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 220px;
  list-style: none;
  margin: 0;
}

:host([density="compact"]) .card-list {
  gap: 6px;
  padding: 7px;
}

.empty-slot {
  flex: 1;
  min-height: 84px;
  border: 1px dashed var(--_line);
  border-radius: max(6px, calc(var(--_radius) - 3px));
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--_muted);
  font-size: 11.5px;
  text-align: center;
  padding: 12px;
}

/* 单张任务卡 */
.card {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: max(6px, calc(var(--_radius) - 2px));
  box-shadow: var(--_shadow-card);
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  cursor: grab;
  user-select: none;
  touch-action: none;
  position: relative;
  transition:
    transform 180ms cubic-bezier(0.23, 1, 0.32, 1),
    box-shadow 180ms ease-out,
    border-color 180ms ease-out,
    opacity 180ms ease-out;
}

:host([density="compact"]) .card {
  padding: 8px 9px;
  gap: 5px;
}

.card[data-dragging-source="true"] {
  display: none;
}

.card[data-grabbed="true"] {
  border-color: var(--_accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--_accent) 24%, transparent), var(--_shadow-lift);
  transform: translateY(-2px);
  z-index: 3;
}

.card[data-landed="true"] {
  animation: dp-card-land 210ms cubic-bezier(0.23, 1, 0.32, 1);
}

@keyframes dp-card-land {
  from {
    opacity: 0.78;
    transform: translateY(-4px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.card[data-done="true"] .card-title {
  color: var(--_muted);
  text-decoration: line-through;
  text-decoration-color: color-mix(in srgb, var(--_muted) 45%, transparent);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.card-meta-left {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.card-code {
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.done-check {
  color: var(--_emerald-dot);
  display: inline-flex;
  align-items: center;
}

.priority-pill {
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  padding: 1.5px 5px;
  border-radius: 5px;
  background: var(--_surface-subtle);
  color: var(--_muted);
}

.priority-pill[data-priority="high"] {
  background: var(--_high-bg);
  color: var(--_high-ink);
}

.priority-pill[data-priority="mid"] {
  background: color-mix(in srgb, var(--_accent) 12%, transparent);
  color: var(--_accent);
}

.card-quick-moves {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  transition: opacity 150ms ease-out;
}

.card:focus-within .card-quick-moves,
.card[data-grabbed="true"] .card-quick-moves {
  opacity: 1;
}

.card-step-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface-subtle);
  color: var(--_muted);
  width: 20px;
  height: 20px;
  border-radius: 5px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out;
}

.card-title {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--_ink);
  word-break: break-word;
}

:host([density="compact"]) .card-title {
  font-size: 12.5px;
  line-height: 1.35;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.card-tag {
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
}

.card-foot-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--_muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.grip-dots {
  display: inline-flex;
  opacity: 0.45;
}

/* 落点占位框 */
.drop-placeholder {
  border-radius: max(6px, calc(var(--_radius) - 2px));
  border: 1.5px dashed var(--_accent);
  background: color-mix(in srgb, var(--_accent) 7%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 500;
  color: var(--_accent);
  padding: 8px;
  text-align: center;
  transition: border-color 150ms ease-out, background-color 150ms ease-out, color 150ms ease-out;
}

.drop-placeholder[data-wip-warn="true"] {
  border-color: var(--_amber-dot);
  background: var(--_amber-bg);
  color: var(--_amber);
}

/* 拖拽悬浮幽灵卡 */
.drag-ghost {
  position: fixed;
  top: 0;
  left: 0;
  margin: 0;
  pointer-events: none;
  z-index: 9999;
  background: var(--_surface);
  border: 1.5px solid var(--_accent);
  border-radius: max(6px, calc(var(--_radius) - 2px));
  box-shadow: var(--_shadow-lift);
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  opacity: 0.96;
  will-change: transform;
}

/* 底栏状态反馈 */
.board-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--_line);
  font-size: 11.5px;
  color: var(--_muted);
  min-width: 0;
}

.status-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.wip-pill-foot {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.wip-pill-foot[data-over="true"] {
  background: var(--_amber-bg);
  border-color: var(--_amber-border);
  color: var(--_amber);
}

/* 窄屏单列平滑切换（366px 零横向溢出） */
@keyframes dp-lane-slide-left {
  from {
    opacity: 0.35;
    transform: translateX(14px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes dp-lane-slide-right {
  from {
    opacity: 0.35;
    transform: translateX(-14px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@container dp-board (max-width: 580px) {
  .board {
    padding: 11px;
    gap: 10px;
  }

  .kbd-hint {
    display: none;
  }

  .mobile-tabs {
    display: grid;
  }

  .lanes {
    display: block;
  }

  .column {
    display: none;
    flex: none;
    width: 100%;
    max-width: none;
    min-width: 0;
  }

  .column[data-mobile-active="true"] {
    display: flex;
  }

  .column[data-mobile-active="true"][data-slide="left"] {
    animation: dp-lane-slide-left 210ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .column[data-mobile-active="true"][data-slide="right"] {
    animation: dp-lane-slide-right 210ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .column[data-collapsed="true"] {
    flex: none;
    min-width: 0;
    max-width: none;
  }

  .column[data-collapsed="true"] .col-open-body {
    display: flex;
  }

  .column[data-collapsed="true"] .col-collapsed-rail {
    display: none;
  }

  .col-collapse-btn {
    display: none;
  }

  .col-open-body {
    min-height: 248px;
  }

  .card-quick-moves {
    opacity: 1;
  }

  .board-footer {
    gap: 6px;
  }
}

@media (max-width: 580px) {
  .board {
    padding: 11px;
    gap: 10px;
  }

  .kbd-hint {
    display: none;
  }

  .mobile-tabs {
    display: grid;
  }

  .lanes {
    display: block;
  }

  .column {
    display: none;
    flex: none;
    width: 100%;
    max-width: none;
    min-width: 0;
  }

  .column[data-mobile-active="true"] {
    display: flex;
  }

  .column[data-collapsed="true"] {
    flex: none;
    min-width: 0;
    max-width: none;
  }

  .column[data-collapsed="true"] .col-open-body {
    display: flex;
  }

  .column[data-collapsed="true"] .col-collapsed-rail {
    display: none;
  }

  .col-collapse-btn {
    display: none;
  }

  .card-quick-moves {
    opacity: 1;
  }
}

/* 仅指针精确悬停设备启用 :hover */
@media (hover: hover) and (pointer: fine) {
  .ghost-btn:hover {
    background: color-mix(in srgb, var(--_ink) 7%, var(--_surface-subtle));
    border-color: color-mix(in srgb, var(--_ink) 18%, transparent);
  }

  .col-collapse-btn:hover:not(:disabled) {
    background: color-mix(in srgb, var(--_ink) 8%, transparent);
    color: var(--_ink);
  }

  .col-collapsed-rail:hover {
    background: color-mix(in srgb, var(--_ink) 5%, transparent);
  }

  .card:hover {
    border-color: color-mix(in srgb, var(--_accent) 42%, var(--_line));
    box-shadow: var(--_shadow-lift);
    transform: translateY(-1px);
  }

  .card:hover .card-quick-moves {
    opacity: 1;
  }

  .card-step-btn:hover {
    background: color-mix(in srgb, var(--_accent) 13%, var(--_surface-subtle));
    border-color: color-mix(in srgb, var(--_accent) 40%, transparent);
    color: var(--_accent);
  }

  .mobile-tab:hover {
    color: var(--_ink);
  }
}

/* 减弱动效适配 */
@media (prefers-reduced-motion: reduce) {
  .board,
  .board * {
    animation: none !important;
    transition-duration: 0.01ms !important;
  }
}

:host([reduced-motion]) .board,
:host([reduced-motion]) .board * {
  animation: none !important;
  transition-duration: 0.01ms !important;
}
`;

function createSvgIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");

  const addPath = (d, opts = {}) => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", opts.sw || "1.5");
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    if (opts.fill) p.setAttribute("fill", opts.fill);
    svg.appendChild(p);
  };

  if (kind === "board") {
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    addPath("M2.5 3.5h3v9h-3zM6.5 3.5h3v6.5h-3zM10.5 3.5h3v4.5h-3z", { sw: "1.35" });
  } else if (kind === "collapse") {
    svg.setAttribute("width", "13");
    svg.setAttribute("height", "13");
    addPath("M10.5 3.5v9M7 5.5L4.5 8 7 10.5");
  } else if (kind === "expand") {
    svg.setAttribute("width", "13");
    svg.setAttribute("height", "13");
    addPath("M5.5 3.5v9M9 5.5L11.5 8 9 10.5");
  } else if (kind === "grip") {
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    for (const [cx, cy] of [[5, 4.5], [10, 4.5], [5, 8], [10, 8], [5, 11.5], [10, 11.5]]) {
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", String(cy));
      c.setAttribute("r", "1");
      c.setAttribute("fill", "currentColor");
      svg.appendChild(c);
    }
  } else if (kind === "left") {
    svg.setAttribute("width", "11");
    svg.setAttribute("height", "11");
    addPath("M9.5 4L5.5 8l4 4");
  } else if (kind === "right") {
    svg.setAttribute("width", "11");
    svg.setAttribute("height", "11");
    addPath("M6.5 4l4 4-4 4");
  } else if (kind === "check") {
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    addPath("M3.5 8.2l2.7 2.8 6.3-6.5", { sw: "1.7" });
  } else if (kind === "reset") {
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    addPath("M3.2 8a4.8 4.8 0 1 0 1.4-3.4L3 6.2M3 3.2v3h3");
  } else if (kind === "alert") {
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    addPath("M8 2.8L13.6 12.6H2.4L8 2.8zM8 6.4v2.8M8 11.1h.01", { sw: "1.4" });
  }
  return svg;
}

class DpKanbanSwimlaneCard extends HTMLElement {
  static get observedAttributes() {
    return ["title", "wip-limit", "density", "active-column", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._dragAc = null;
    this._rafId = 0;
    this._liveRafId = 0;
    this._focusRafId = 0;
    this._landTimer = null;

    this._cards = this._cloneDefaultCards();
    this._collapsed = { todo: false, doing: false, done: false };
    this._activeColumn = "todo";
    this._slideDir = "";
    this._grab = null; // { cardId, originCol, originIndex }
    this._drag = null;
    this._justLandedId = null;
    this._statusText = "拖拽跨列排序 · 聚焦按 Space 抓取";
    this._lastWipExceeded = false;
  }

  _cloneDefaultCards() {
    return DEFAULT_CARDS.map((c) => ({ ...c }));
  }

  get wipLimit() {
    const raw = Number(this.getAttribute("wip-limit"));
    if (!Number.isFinite(raw)) return 2;
    return Math.min(9, Math.max(1, Math.round(raw)));
  }

  set wipLimit(val) {
    this.setAttribute("wip-limit", String(val));
  }

  get cards() {
    return this._cards.map((c) => ({ ...c }));
  }

  set cards(list) {
    if (!Array.isArray(list)) return;
    this._cards = list
      .filter((item) => item && typeof item.id === "string" && typeof item.title === "string")
      .map((item) => ({
        id: String(item.id),
        code: String(item.code || item.id.toUpperCase()),
        title: String(item.title),
        column: Object.hasOwn(COL_META, item.column) ? item.column : "todo",
        tag: String(item.tag || "任务"),
        priority: Object.hasOwn(PRIORITY_META, item.priority) ? item.priority : "mid",
        estimate: String(item.estimate || "1h"),
      }));
    this._grab = null;
    this._render();
  }

  connectedCallback() {
    if (!this._built) {
      this._buildSkeleton();
      this._built = true;
    }
    const attrCol = this.getAttribute("active-column");
    if (attrCol && Object.hasOwn(COL_META, attrCol)) {
      this._activeColumn = attrCol;
    }
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    this._bindEvents(this._ac.signal);
    this._render();
  }

  disconnectedCallback() {
    this._cancelActiveDrag();
    this._grab = null;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._liveRafId) {
      cancelAnimationFrame(this._liveRafId);
      this._liveRafId = 0;
    }
    if (this._focusRafId) {
      cancelAnimationFrame(this._focusRafId);
      this._focusRafId = 0;
    }
    if (this._landTimer) {
      clearTimeout(this._landTimer);
      this._landTimer = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "active-column" && newVal && Object.hasOwn(COL_META, newVal)) {
      const prevIdx = COL_ORDER.indexOf(this._activeColumn);
      const nextIdx = COL_ORDER.indexOf(newVal);
      this._slideDir = nextIdx > prevIdx ? "left" : nextIdx < prevIdx ? "right" : "";
      this._activeColumn = newVal;
    }
    if (name === "wip-limit") {
      this._checkWipNotification(true);
    }
    this._render();
  }

  _buildSkeleton() {
    const style = document.createElement("style");
    style.textContent = STYLES;

    const board = document.createElement("section");
    board.className = "board";
    board.setAttribute("aria-label", "看板泳道");

    // 顶栏
    const header = document.createElement("header");
    header.className = "board-header";

    const titleGroup = document.createElement("div");
    titleGroup.className = "board-title-group";

    const mark = document.createElement("span");
    mark.className = "board-mark";
    mark.appendChild(createSvgIcon("board"));

    const title = document.createElement("h2");
    title.className = "board-title";

    const progressChip = document.createElement("span");
    progressChip.className = "progress-chip";
    const progressLabel = document.createElement("span");
    progressLabel.className = "progress-label";
    const progressTrack = document.createElement("span");
    progressTrack.className = "progress-track";
    const progressFill = document.createElement("span");
    progressFill.className = "progress-fill";
    progressTrack.appendChild(progressFill);
    progressChip.append(progressLabel, progressTrack);

    titleGroup.append(mark, title, progressChip);

    const actions = document.createElement("div");
    actions.className = "board-actions";

    const kbdHint = document.createElement("span");
    kbdHint.className = "kbd-hint";
    const cap1 = document.createElement("span");
    cap1.className = "kbd-cap";
    cap1.textContent = "Space";
    const cap2 = document.createElement("span");
    cap2.className = "kbd-cap";
    cap2.textContent = "←→";
    kbdHint.append(cap1, document.createTextNode("抓取 · "), cap2, document.createTextNode("跨列"));

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "ghost-btn";
    resetBtn.dataset.action = "reset";
    resetBtn.append(createSvgIcon("reset"), document.createTextNode("重置"));

    actions.append(kbdHint, resetBtn);
    header.append(titleGroup, actions);

    // 窄屏列标签栏
    const tabs = document.createElement("div");
    tabs.className = "mobile-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "看板列切换");

    const thumb = document.createElement("span");
    thumb.className = "mobile-tab-thumb";
    thumb.setAttribute("aria-hidden", "true");
    tabs.appendChild(thumb);

    const tabEls = {};
    for (const colId of COL_ORDER) {
      const meta = COL_META[colId];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mobile-tab";
      btn.setAttribute("role", "tab");
      btn.dataset.tabCol = colId;
      btn.id = `tab-${colId}`;
      btn.setAttribute("aria-controls", `panel-${colId}`);

      const dot = document.createElement("span");
      dot.className = "status-dot";
      dot.dataset.tone = meta.tone;

      const label = document.createElement("span");
      label.textContent = meta.shortLabel;

      const count = document.createElement("span");
      count.className = "mobile-tab-count";

      btn.append(dot, label, count);
      tabs.appendChild(btn);
      tabEls[colId] = { btn, dot, count };
    }

    // 三列泳道
    const lanes = document.createElement("div");
    lanes.className = "lanes";

    const colEls = {};
    for (const colId of COL_ORDER) {
      const meta = COL_META[colId];
      const col = document.createElement("section");
      col.className = "column";
      col.dataset.col = colId;
      col.id = `panel-${colId}`;
      col.setAttribute("aria-label", `${meta.label}列`);

      // 展开态主体
      const openBody = document.createElement("div");
      openBody.className = "col-open-body";

      const head = document.createElement("div");
      head.className = "col-head";

      const headLeft = document.createElement("div");
      headLeft.className = "col-head-left";

      const dot = document.createElement("span");
      dot.className = "status-dot";
      dot.dataset.tone = meta.tone;

      const nameEl = document.createElement("span");
      nameEl.className = "col-name";
      nameEl.textContent = meta.label;

      const countEl = document.createElement("span");
      countEl.className = "col-count";

      headLeft.append(dot, nameEl, countEl);

      const collapseBtn = document.createElement("button");
      collapseBtn.type = "button";
      collapseBtn.className = "col-collapse-btn";
      collapseBtn.dataset.collapseCol = colId;
      collapseBtn.setAttribute("aria-label", `折叠「${meta.label}」列`);
      collapseBtn.title = `折叠「${meta.label}」列`;
      collapseBtn.appendChild(createSvgIcon("collapse"));

      head.append(headLeft, collapseBtn);
      openBody.appendChild(head);

      // WIP 超限提示条（仅 doing 列）
      let wipBannerText = null;
      if (meta.hasWip) {
        const wrap = document.createElement("div");
        wrap.className = "wip-banner-wrap";
        wrap.setAttribute("data-dp-clip-ok", "1");
        const inner = document.createElement("div");
        inner.className = "wip-banner-inner";
        inner.setAttribute("data-dp-clip-ok", "1");
        const banner = document.createElement("div");
        banner.className = "wip-banner";
        banner.setAttribute("role", "status");
        const text = document.createElement("span");
        banner.append(createSvgIcon("alert"), text);
        inner.appendChild(banner);
        wrap.appendChild(inner);
        openBody.appendChild(wrap);
        wipBannerText = text;
      }

      const list = document.createElement("ul");
      list.className = "card-list";
      list.dataset.col = colId;
      list.setAttribute("role", "list");
      list.setAttribute("aria-label", `${meta.label}任务列表`);
      openBody.appendChild(list);

      // 折叠态竖向窄条
      const rail = document.createElement("button");
      rail.type = "button";
      rail.className = "col-collapsed-rail";
      rail.dataset.expandCol = colId;
      rail.setAttribute("aria-label", `展开「${meta.label}」列`);
      rail.title = `展开「${meta.label}」列`;

      const railTop = document.createElement("span");
      railTop.className = "rail-top";
      const railDot = document.createElement("span");
      railDot.className = "status-dot";
      railDot.dataset.tone = meta.tone;
      railTop.append(createSvgIcon("expand"), railDot);

      const railTitle = document.createElement("span");
      railTitle.className = "rail-title";
      railTitle.textContent = meta.label;

      const railCount = document.createElement("span");
      railCount.className = "rail-count";

      rail.append(railTop, railTitle, railCount);

      col.append(openBody, rail);
      lanes.appendChild(col);
      colEls[colId] = { col, openBody, dot, countEl, collapseBtn, list, rail, railDot, railCount, wipBannerText };
    }

    // 底部状态条
    const footer = document.createElement("footer");
    footer.className = "board-footer";
    const statusText = document.createElement("span");
    statusText.className = "status-text";
    const wipFoot = document.createElement("span");
    wipFoot.className = "wip-pill-foot";
    footer.append(statusText, wipFoot);

    // 读屏实时播报区
    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");

    board.append(header, tabs, lanes, footer, live);
    this.shadowRoot.append(style, board);

    this._refs = {
      board,
      title,
      progressLabel,
      progressFill,
      tabs,
      thumb,
      tabEls,
      lanes,
      colEls,
      statusText,
      wipFoot,
      live,
    };
  }

  _bindEvents(signal) {
    const root = this.shadowRoot;

    root.addEventListener("click", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const resetBtn = target.closest('[data-action="reset"]');
      if (resetBtn) {
        this.resetDemo();
        return;
      }

      const tabBtn = target.closest(".mobile-tab");
      if (tabBtn && Object.hasOwn(COL_META, tabBtn.dataset.tabCol)) {
        this.setActiveColumn(tabBtn.dataset.tabCol);
        return;
      }

      const collapseBtn = target.closest("[data-collapse-col]");
      if (collapseBtn && Object.hasOwn(COL_META, collapseBtn.dataset.collapseCol)) {
        this.toggleCollapse(collapseBtn.dataset.collapseCol);
        return;
      }

      const expandRail = target.closest("[data-expand-col]");
      if (expandRail && Object.hasOwn(COL_META, expandRail.dataset.expandCol)) {
        this.toggleCollapse(expandRail.dataset.expandCol);
        return;
      }

      const stepBtn = target.closest(".card-step-btn");
      if (stepBtn) {
        const cardId = stepBtn.dataset.cardId;
        const dir = Number(stepBtn.dataset.dir);
        if (cardId && (dir === -1 || dir === 1)) {
          this._stepCardColumn(cardId, dir, false);
        }
      }
    }, { signal });

    root.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      if (target.closest("button")) return;
      const cardEl = target.closest(".card");
      if (!cardEl) return;
      const cardId = cardEl.dataset.cardId;
      if (!cardId) return;
      this._beginPointerWatch(e, cardEl, cardId);
    }, { signal });

    root.addEventListener("keydown", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      // 窄屏标签栏左右方向键切换
      const tabBtn = target.closest(".mobile-tab");
      if (tabBtn && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        const curIdx = COL_ORDER.indexOf(tabBtn.dataset.tabCol);
        const nextIdx = (curIdx + (e.key === "ArrowRight" ? 1 : -1) + COL_ORDER.length) % COL_ORDER.length;
        const nextCol = COL_ORDER[nextIdx];
        this.setActiveColumn(nextCol);
        this._refs.tabEls[nextCol].btn.focus();
        return;
      }

      const cardEl = target.closest(".card");
      if (!cardEl) return;
      const cardId = cardEl.dataset.cardId;
      if (!cardId) return;
      this._handleCardKeydown(e, cardId);
    }, { signal });
  }

  _cardsInColumn(colId) {
    return this._cards.filter((c) => c.column === colId);
  }

  _openColumnCount() {
    return COL_ORDER.filter((id) => !this._collapsed[id]).length;
  }

  _announce(msg) {
    this._statusText = msg;
    if (this._refs?.statusText) {
      this._refs.statusText.textContent = msg;
    }
    if (this._refs?.live) {
      this._refs.live.textContent = "";
      if (this._liveRafId) {
        cancelAnimationFrame(this._liveRafId);
        this._liveRafId = 0;
      }
      // 强制读屏识别同文案更新
      this._liveRafId = requestAnimationFrame(() => {
        this._liveRafId = 0;
        if (this._refs?.live) this._refs.live.textContent = msg;
      });
    }
  }

  _checkWipNotification(emitEvent = false) {
    const doingCount = this._cardsInColumn("doing").length;
    const limit = this.wipLimit;
    const exceeded = doingCount > limit;
    if (emitEvent && exceeded !== this._lastWipExceeded) {
      this.dispatchEvent(new CustomEvent("dp-wip-change", {
        bubbles: true,
        composed: true,
        detail: { doingCount, wipLimit: limit, exceeded },
      }));
    }
    this._lastWipExceeded = exceeded;
    return { doingCount, limit, exceeded };
  }

  _markLanded(cardId) {
    this._justLandedId = cardId;
    if (this._landTimer) {
      clearTimeout(this._landTimer);
      this._landTimer = null;
    }
    this._landTimer = setTimeout(() => {
      this._justLandedId = null;
      this._landTimer = null;
    }, 260);
  }

  setActiveColumn(colId) {
    if (!Object.hasOwn(COL_META, colId) || colId === this._activeColumn) return;
    const prevIdx = COL_ORDER.indexOf(this._activeColumn);
    const nextIdx = COL_ORDER.indexOf(colId);
    this._slideDir = nextIdx > prevIdx ? "left" : "right";
    this._activeColumn = colId;
    this._render();
  }

  toggleCollapse(colId) {
    if (!Object.hasOwn(COL_META, colId)) return;
    const next = !this._collapsed[colId];
    if (next && this._openColumnCount() <= 1) {
      this._announce("至少保留一列展开");
      return;
    }
    this._collapsed[colId] = next;
    const label = COL_META[colId].label;
    this._announce(next ? `已折叠「${label}」列为竖向窄条` : `已展开「${label}」列`);
    this.dispatchEvent(new CustomEvent("dp-collapse", {
      bubbles: true,
      composed: true,
      detail: { columnId: colId, collapsed: next },
    }));
    this._render();
  }

  moveCard(cardId, targetCol, targetIndex = undefined) {
    if (!Object.hasOwn(COL_META, targetCol)) return false;
    const cardIdx = this._cards.findIndex((c) => c.id === cardId);
    if (cardIdx === -1) return false;

    const card = this._cards[cardIdx];
    const fromCol = card.column;
    const fromList = this._cardsInColumn(fromCol);
    const fromIndex = fromList.findIndex((c) => c.id === cardId);

    // 移除原卡片
    const remaining = this._cards.filter((c) => c.id !== cardId);
    const targetList = remaining.filter((c) => c.column === targetCol);
    const clampedIndex =
      typeof targetIndex === "number" && Number.isFinite(targetIndex)
        ? Math.max(0, Math.min(targetList.length, targetIndex))
        : targetList.length;

    const updatedCard = { ...card, column: targetCol };
    targetList.splice(clampedIndex, 0, updatedCard);

    // 按列顺序重组卡片数组，保持稳定顺序
    const rebuilt = [];
    for (const cid of COL_ORDER) {
      if (cid === targetCol) {
        rebuilt.push(...targetList);
      } else {
        rebuilt.push(...remaining.filter((c) => c.column === cid));
      }
    }
    this._cards = rebuilt;

    const { doingCount, limit, exceeded } = this._checkWipNotification(true);
    const colLabel = COL_META[targetCol].label;

    if (fromCol === targetCol && fromIndex === clampedIndex) {
      this._render();
      return false;
    }

    this._markLanded(cardId);
    if (targetCol === "doing" && exceeded) {
      this._announce(`已将 ${card.code} 移入「进行中」· 超出 WIP 上限（${doingCount}/${limit}），注意阻塞风险`);
    } else if (fromCol !== targetCol) {
      this._announce(`已将 ${card.code}「${card.title}」移至「${colLabel}」`);
    } else {
      this._announce(`已将 ${card.code} 调至「${colLabel}」第 ${clampedIndex + 1} 位`);
    }

    this.dispatchEvent(new CustomEvent("dp-move", {
      bubbles: true,
      composed: true,
      detail: {
        cardId,
        fromColumn: fromCol,
        toColumn: targetCol,
        index: clampedIndex,
        doingCount,
        wipLimit: limit,
        wipExceeded: exceeded,
      },
    }));

    this._render();
    return true;
  }

  _stepCardColumn(cardId, dir, keepFocus) {
    const card = this._cards.find((c) => c.id === cardId);
    if (!card) return;
    const curIdx = COL_ORDER.indexOf(card.column);
    const nextIdx = curIdx + dir;
    if (nextIdx < 0 || nextIdx >= COL_ORDER.length) return;
    const nextCol = COL_ORDER[nextIdx];
    if (this._collapsed[nextCol]) {
      this._collapsed[nextCol] = false;
    }
    if (this._isNarrowLayout()) {
      this._slideDir = dir > 0 ? "left" : "right";
      this._activeColumn = nextCol;
    }
    this.moveCard(cardId, nextCol);
    if (keepFocus) {
      this._focusCard(cardId);
    }
  }

  resetDemo() {
    this._cancelActiveDrag();
    this._grab = null;
    this._cards = this._cloneDefaultCards();
    this._collapsed = { todo: false, doing: false, done: false };
    this._slideDir = "";
    this._activeColumn = "todo";
    this._checkWipNotification(true);
    this._announce("已重置看板演示数据");
    this._render();
  }

  _isNarrowLayout() {
    return (this._refs?.board?.clientWidth || 760) <= 580;
  }

  _focusCard(cardId) {
    if (this._focusRafId) {
      cancelAnimationFrame(this._focusRafId);
      this._focusRafId = 0;
    }
    this._focusRafId = requestAnimationFrame(() => {
      this._focusRafId = 0;
      if (!this.isConnected) return;
      const el = this.shadowRoot.querySelector(`.card[data-card-id="${CSS.escape(cardId)}"]`);
      if (el instanceof HTMLElement) el.focus();
    });
  }

  // ---------- 键盘抓取与跨列移动 ----------
  _handleCardKeydown(e, cardId) {
    const card = this._cards.find((c) => c.id === cardId);
    if (!card) return;

    const isGrabbed = this._grab && this._grab.cardId === cardId;

    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!isGrabbed) {
        const list = this._cardsInColumn(card.column);
        const originIndex = list.findIndex((c) => c.id === cardId);
        this._grab = { cardId, originCol: card.column, originIndex };
        this._announce(`已抓取 ${card.code}「${card.title}」，↑↓ 调序、←→ 跨列，Space 放下，Esc 取消`);
        this._render();
        this._focusCard(cardId);
      } else {
        this._grab = null;
        this._announce(`已放下 ${card.code} 于「${COL_META[card.column].label}」`);
        this._render();
        this._focusCard(cardId);
      }
      return;
    }

    if (e.key === "Escape" && isGrabbed) {
      e.preventDefault();
      const { originCol, originIndex } = this._grab;
      this._grab = null;
      this.moveCard(cardId, originCol, originIndex);
      if (this._isNarrowLayout()) {
        this._activeColumn = originCol;
        this._render();
      }
      this._announce(`已取消移动，${card.code} 返回「${COL_META[originCol].label}」`);
      this._focusCard(cardId);
      return;
    }

    if (isGrabbed) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const list = this._cardsInColumn(card.column);
        const idx = list.findIndex((c) => c.id === cardId);
        const nextIdx = idx + (e.key === "ArrowDown" ? 1 : -1);
        if (nextIdx >= 0 && nextIdx < list.length) {
          this.moveCard(cardId, card.column, nextIdx);
          this._focusCard(cardId);
        }
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        this._stepCardColumn(cardId, dir, true);
        return;
      }
    } else {
      // 未抓取态方向键浏览
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const list = this._cardsInColumn(card.column);
        const idx = list.findIndex((c) => c.id === cardId);
        const next = list[idx + (e.key === "ArrowDown" ? 1 : -1)];
        if (next) this._focusCard(next.id);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const curColIdx = COL_ORDER.indexOf(card.column);
        const dir = e.key === "ArrowRight" ? 1 : -1;
        for (let step = 1; step < COL_ORDER.length; step++) {
          const nextIdx = curColIdx + dir * step;
          if (nextIdx < 0 || nextIdx >= COL_ORDER.length) break;
          const cid = COL_ORDER[nextIdx];
          if (!this._isNarrowLayout() && this._collapsed[cid]) continue;
          const nextList = this._cardsInColumn(cid);
          if (this._isNarrowLayout()) {
            this._slideDir = dir > 0 ? "left" : "right";
            this._activeColumn = cid;
            this._render();
          }
          if (nextList.length) {
            this._focusCard(nextList[0].id);
            break;
          }
        }
      }
    }
  }

  // ---------- 指针跨列拖拽与落点占位框 ----------
  _beginPointerWatch(downEvent, cardEl, cardId) {
    this._cancelActiveDrag();
    const card = this._cards.find((c) => c.id === cardId);
    if (!card) return;

    const rect = cardEl.getBoundingClientRect();
    const list = this._cardsInColumn(card.column);
    const originIndex = list.findIndex((c) => c.id === cardId);

    this._dragAc = new AbortController();
    const { signal } = this._dragAc;

    this._drag = {
      active: false,
      pointerId: downEvent.pointerId,
      cardId,
      card,
      fromCol: card.column,
      fromIndex: originIndex,
      startX: downEvent.clientX,
      startY: downEvent.clientY,
      lastX: downEvent.clientX,
      lastY: downEvent.clientY,
      offsetX: downEvent.clientX - rect.left,
      offsetY: downEvent.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      cardEl,
      ghostEl: null,
      placeholderEl: null,
      targetCol: card.column,
      targetIndex: originIndex,
      overCollapsed: false,
    };

    window.addEventListener("pointermove", (ev) => this._onPointerMove(ev), { signal });
    window.addEventListener("pointerup", (ev) => this._onPointerUp(ev), { signal });
    window.addEventListener("pointercancel", () => this._cancelActiveDrag(), { signal });
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        this._cancelActiveDrag();
        this._announce("已取消拖拽");
      }
    }, { signal });
  }

  _activateDrag() {
    const d = this._drag;
    if (!d || d.active) return;
    d.active = true;
    this._grab = null;

    // 构造悬浮幽灵卡
    const ghost = document.createElement("div");
    ghost.className = "drag-ghost";
    ghost.style.width = `${d.width}px`;
    this._populateCardInner(ghost, d.card, false);
    ghost.style.transform = `translate3d(${d.lastX - d.offsetX}px, ${d.lastY - d.offsetY}px, 0) rotate(1.4deg) scale(1.02)`;
    this.shadowRoot.appendChild(ghost);
    d.ghostEl = ghost;

    // 构造落点占位框
    const ph = document.createElement("li");
    ph.className = "drop-placeholder";
    ph.style.minHeight = `${Math.max(66, Math.round(d.height))}px`;
    ph.textContent = "放到此处";
    d.placeholderEl = ph;

    d.cardEl.dataset.draggingSource = "true";
    const originList = this._refs.colEls[d.fromCol].list;
    originList.insertBefore(ph, d.cardEl);
  }

  _onPointerMove(ev) {
    const d = this._drag;
    if (!d || ev.pointerId !== d.pointerId) return;
    d.lastX = ev.clientX;
    d.lastY = ev.clientY;

    if (!d.active) {
      if (Math.hypot(d.lastX - d.startX, d.lastY - d.startY) < 5) return;
      this._activateDrag();
    }

    ev.preventDefault();
    if (!this._rafId) {
      this._rafId = requestAnimationFrame(() => {
        this._rafId = 0;
        this._updateDragFrame();
      });
    }
  }

  _updateDragFrame() {
    const d = this._drag;
    if (!d || !d.active) return;

    if (d.ghostEl) {
      const gx = d.lastX - d.offsetX;
      const gy = d.lastY - d.offsetY;
      d.ghostEl.style.transform = `translate3d(${gx}px, ${gy}px, 0) rotate(1.4deg) scale(1.02)`;
    }

    // 清除旧高亮
    for (const cid of COL_ORDER) {
      delete this._refs.colEls[cid].col.dataset.dragOver;
      delete this._refs.colEls[cid].col.dataset.wipPreview;
      delete this._refs.tabEls[cid].btn.dataset.dragOver;
    }
    d.overCollapsed = false;

    const x = d.lastX;
    const y = d.lastY;
    const narrow = this._isNarrowLayout();

    // 1. 窄屏下先检测是否悬停在顶部列标签上（支持拖到标签跨列投放）
    if (narrow) {
      for (const cid of COL_ORDER) {
        const tabRect = this._refs.tabEls[cid].btn.getBoundingClientRect();
        if (x >= tabRect.left && x <= tabRect.right && y >= tabRect.top && y <= tabRect.bottom) {
          this._refs.tabEls[cid].btn.dataset.dragOver = "true";
          d.targetCol = cid;
          d.targetIndex = this._cardsInColumn(cid).filter((c) => c.id !== d.cardId).length;
          return;
        }
      }
    }

    // 2. 检测列区域命中
    let hitCol = null;
    if (narrow) {
      hitCol = this._activeColumn;
    } else {
      for (const cid of COL_ORDER) {
        const r = this._refs.colEls[cid].col.getBoundingClientRect();
        if (x >= r.left - 6 && x <= r.right + 6) {
          hitCol = cid;
          break;
        }
      }
      if (!hitCol) {
        // 指针略越左右边界时吸附到最近列
        let bestDist = Infinity;
        for (const cid of COL_ORDER) {
          const r = this._refs.colEls[cid].col.getBoundingClientRect();
          const cx = (r.left + r.right) / 2;
          const dist = Math.abs(x - cx);
          if (dist < bestDist) {
            bestDist = dist;
            hitCol = cid;
          }
        }
      }
    }

    if (!hitCol) return;

    const doingWithoutSelf = this._cardsInColumn("doing").filter((c) => c.id !== d.cardId).length;
    const willExceedWip = hitCol === "doing" && doingWithoutSelf + 1 > this.wipLimit;

    const colRef = this._refs.colEls[hitCol];
    colRef.col.dataset.dragOver = "true";
    if (willExceedWip) {
      colRef.col.dataset.wipPreview = "true";
    }

    // 若悬停在折叠态窄条上，直接以该列末尾为落点
    if (!narrow && this._collapsed[hitCol]) {
      d.overCollapsed = true;
      d.targetCol = hitCol;
      d.targetIndex = this._cardsInColumn(hitCol).filter((c) => c.id !== d.cardId).length;
      if (d.placeholderEl?.parentNode) {
        d.placeholderEl.parentNode.removeChild(d.placeholderEl);
      }
      return;
    }

    // 3. 在目标列卡片列表中计算落点索引并插入占位框
    const listEl = colRef.list;
    const visibleCards = [...listEl.querySelectorAll(".card")].filter(
      (el) => el.dataset.draggingSource !== "true"
    );

    let insertBeforeEl = null;
    let insertIdx = visibleCards.length;
    for (let i = 0; i < visibleCards.length; i++) {
      const r = visibleCards[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) {
        insertBeforeEl = visibleCards[i];
        insertIdx = i;
        break;
      }
    }

    d.targetCol = hitCol;
    d.targetIndex = insertIdx;

    if (d.placeholderEl) {
      if (willExceedWip) {
        d.placeholderEl.dataset.wipWarn = "true";
        d.placeholderEl.textContent = `松手超 WIP 上限（${doingWithoutSelf + 1}/${this.wipLimit}）`;
      } else {
        delete d.placeholderEl.dataset.wipWarn;
        d.placeholderEl.textContent = "放到此处";
      }
      const emptySlot = listEl.querySelector(".empty-slot");
      if (emptySlot) emptySlot.style.display = "none";
      if (insertBeforeEl) {
        listEl.insertBefore(d.placeholderEl, insertBeforeEl);
      } else {
        listEl.appendChild(d.placeholderEl);
      }
    }
  }

  _onPointerUp(ev) {
    const d = this._drag;
    if (!d || ev.pointerId !== d.pointerId) return;
    const wasActive = d.active;
    const { cardId, targetCol, targetIndex } = d;
    this._cancelActiveDrag();
    if (wasActive) {
      if (this._isNarrowLayout() && targetCol !== this._activeColumn) {
        const prevIdx = COL_ORDER.indexOf(this._activeColumn);
        const nextIdx = COL_ORDER.indexOf(targetCol);
        this._slideDir = nextIdx > prevIdx ? "left" : "right";
        this._activeColumn = targetCol;
      }
      this.moveCard(cardId, targetCol, targetIndex);
    }
  }

  _cancelActiveDrag() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._dragAc) {
      this._dragAc.abort();
      this._dragAc = null;
    }
    const d = this._drag;
    this._drag = null;
    if (!d) return;

    if (d.ghostEl?.parentNode) d.ghostEl.parentNode.removeChild(d.ghostEl);
    if (d.placeholderEl?.parentNode) d.placeholderEl.parentNode.removeChild(d.placeholderEl);
    if (d.cardEl) delete d.cardEl.dataset.draggingSource;

    if (this._refs) {
      for (const cid of COL_ORDER) {
        delete this._refs.colEls[cid].col.dataset.dragOver;
        delete this._refs.colEls[cid].col.dataset.wipPreview;
        delete this._refs.tabEls[cid].btn.dataset.dragOver;
        const emptySlot = this._refs.colEls[cid].list.querySelector(".empty-slot");
        if (emptySlot) emptySlot.style.display = "";
      }
    }
  }

  _populateCardInner(container, card, includeQuickMoves) {
    const top = document.createElement("div");
    top.className = "card-top";

    const metaLeft = document.createElement("div");
    metaLeft.className = "card-meta-left";

    if (card.column === "done") {
      const chk = document.createElement("span");
      chk.className = "done-check";
      chk.appendChild(createSvgIcon("check"));
      metaLeft.appendChild(chk);
    }

    const codeEl = document.createElement("span");
    codeEl.className = "card-code";
    codeEl.textContent = card.code;
    metaLeft.appendChild(codeEl);

    const pMeta = Object.hasOwn(PRIORITY_META, card.priority) ? PRIORITY_META[card.priority] : PRIORITY_META.mid;
    const pPill = document.createElement("span");
    pPill.className = "priority-pill";
    pPill.dataset.priority = pMeta.tone;
    pPill.textContent = pMeta.label;
    metaLeft.appendChild(pPill);

    top.appendChild(metaLeft);

    if (includeQuickMoves) {
      const moves = document.createElement("div");
      moves.className = "card-quick-moves";
      const colIdx = COL_ORDER.indexOf(card.column);

      if (colIdx > 0) {
        const prevCol = COL_ORDER[colIdx - 1];
        const btnL = document.createElement("button");
        btnL.type = "button";
        btnL.className = "card-step-btn";
        btnL.tabIndex = -1;
        btnL.dataset.cardId = card.id;
        btnL.dataset.dir = "-1";
        btnL.setAttribute("aria-label", `移至「${COL_META[prevCol].label}」`);
        btnL.title = `移至「${COL_META[prevCol].label}」`;
        btnL.appendChild(createSvgIcon("left"));
        moves.appendChild(btnL);
      }

      if (colIdx < COL_ORDER.length - 1) {
        const nextCol = COL_ORDER[colIdx + 1];
        const btnR = document.createElement("button");
        btnR.type = "button";
        btnR.className = "card-step-btn";
        btnR.tabIndex = -1;
        btnR.dataset.cardId = card.id;
        btnR.dataset.dir = "1";
        btnR.setAttribute("aria-label", `移至「${COL_META[nextCol].label}」`);
        btnR.title = `移至「${COL_META[nextCol].label}」`;
        btnR.appendChild(createSvgIcon("right"));
        moves.appendChild(btnR);
      }

      top.appendChild(moves);
    }

    const titleEl = document.createElement("p");
    titleEl.className = "card-title";
    titleEl.textContent = card.title;

    const foot = document.createElement("div");
    foot.className = "card-foot";

    const tagEl = document.createElement("span");
    tagEl.className = "card-tag";
    tagEl.textContent = card.tag;

    const footRight = document.createElement("span");
    footRight.className = "card-foot-right";
    const estEl = document.createElement("span");
    estEl.textContent = card.estimate;
    const gripEl = document.createElement("span");
    gripEl.className = "grip-dots";
    gripEl.appendChild(createSvgIcon("grip"));
    footRight.append(estEl, gripEl);

    foot.append(tagEl, footRight);
    container.append(top, titleEl, foot);
  }

  _render() {
    if (!this._refs) return;
    const {
      title,
      progressLabel,
      progressFill,
      thumb,
      tabEls,
      colEls,
      statusText,
      wipFoot,
    } = this._refs;

    const total = this._cards.length;
    const doneCount = this._cardsInColumn("done").length;
    const doingCount = this._cardsInColumn("doing").length;
    const limit = this.wipLimit;
    const wipOver = doingCount > limit;
    const openCount = this._openColumnCount();

    title.textContent = this.getAttribute("title") || "产品迭代看板";
    progressLabel.textContent = `已完成 ${doneCount}/${total}`;
    progressFill.style.width = `${total > 0 ? Math.round((doneCount / total) * 100) : 0}%`;

    // 更新窄屏标签滑块与计数
    const activeIdx = Math.max(0, COL_ORDER.indexOf(this._activeColumn));
    thumb.style.transform = `translateX(${activeIdx * 100}%)`;

    for (const colId of COL_ORDER) {
      const meta = COL_META[colId];
      const items = this._cardsInColumn(colId);
      const count = items.length;
      const isDoing = colId === "doing";
      const isOver = isDoing && wipOver;
      const isAtLimit = isDoing && count === limit;
      const isCollapsed = Boolean(this._collapsed[colId]);
      const isMobileActive = colId === this._activeColumn;

      // 标签更新
      const tRef = tabEls[colId];
      tRef.btn.setAttribute("aria-selected", isMobileActive ? "true" : "false");
      tRef.btn.tabIndex = isMobileActive ? 0 : -1;
      tRef.btn.dataset.wipOver = isOver ? "true" : "false";
      tRef.dot.dataset.tone = isOver ? "amber" : meta.tone;
      tRef.count.textContent = isDoing ? `${count}/${limit}` : String(count);

      // 列状态更新
      const cRef = colEls[colId];
      cRef.col.dataset.collapsed = isCollapsed ? "true" : "false";
      cRef.col.dataset.wipOver = isOver ? "true" : "false";
      cRef.col.dataset.mobileActive = isMobileActive ? "true" : "false";
      if (isMobileActive && this._slideDir) {
        cRef.col.dataset.slide = this._slideDir;
      } else {
        delete cRef.col.dataset.slide;
      }

      // 折叠态无障碍隐藏
      if (isCollapsed && !this._isNarrowLayout()) {
        cRef.openBody.setAttribute("aria-hidden", "true");
        cRef.openBody.inert = true;
      } else {
        cRef.openBody.removeAttribute("aria-hidden");
        cRef.openBody.inert = false;
      }

      cRef.dot.dataset.tone = isOver ? "amber" : meta.tone;
      cRef.railDot.dataset.tone = isOver ? "amber" : meta.tone;

      cRef.countEl.textContent = isDoing ? `${count}/${limit}` : String(count);
      cRef.countEl.dataset.state = isOver ? "over-limit" : isAtLimit ? "at-limit" : "normal";
      cRef.railCount.textContent = isDoing ? `${count}/${limit}` : String(count);

      cRef.collapseBtn.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
      cRef.collapseBtn.disabled = !isCollapsed && openCount <= 1;
      cRef.collapseBtn.title =
        !isCollapsed && openCount <= 1
          ? "至少保留一列展开"
          : `折叠「${meta.label}」列`;

      if (cRef.wipBannerText) {
        cRef.wipBannerText.textContent = `超限 ${doingCount}/${limit} · 进行中存在阻塞风险`;
      }

      // 渲染卡片列表
      cRef.list.textContent = "";
      if (items.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-slot";
        empty.textContent = "拖入卡片至此列";
        cRef.list.appendChild(empty);
      } else {
        items.forEach((card, idx) => {
          const li = document.createElement("li");
          li.className = "card";
          li.tabIndex = 0;
          li.dataset.cardId = card.id;
          if (card.column === "done") li.dataset.done = "true";

          const isGrabbed = Boolean(this._grab && this._grab.cardId === card.id);
          if (isGrabbed) li.dataset.grabbed = "true";
          if (this._justLandedId === card.id) li.dataset.landed = "true";

          li.setAttribute("aria-roledescription", "可拖拽任务卡");
          li.setAttribute(
            "aria-label",
            `${card.code} ${card.title}，位于「${meta.label}」第 ${idx + 1} 项，标签 ${card.tag}，按空格抓取移动`
          );

          this._populateCardInner(li, card, true);
          cRef.list.appendChild(li);
        });
      }
    }

    statusText.textContent = this._statusText;
    wipFoot.dataset.over = wipOver ? "true" : "false";
    wipFoot.textContent = wipOver
      ? `进行中 WIP ${doingCount}/${limit} · 超限`
      : `进行中 WIP ${doingCount}/${limit}`;
  }
}

if (!customElements.get("dp-kanban-swimlane-card")) {
  customElements.define("dp-kanban-swimlane-card", DpKanbanSwimlaneCard);
}

export { DpKanbanSwimlaneCard };
