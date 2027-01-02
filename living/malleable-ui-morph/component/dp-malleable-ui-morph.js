// Original native Web Component (<dp-malleable-ui-morph>).
// Inspired by the Malleable UI / Generative UI paradigm (e.g. Jelly, Ream):
// one underlying structured dataset continuously morphs in place across multiple view projections
// driven by user intent, preserving card DOM identity via interruptible FLIP animations.
// Zero dependencies, full Shadow DOM, --dp-* theme tokens, dark mode, reduced-motion, keyboard nav,
// and clean remount lifecycle.

const SVG_NS = "http://www.w3.org/2000/svg";

const VIEWS = [
  {
    id: "board",
    label: "按状态排看板",
    shortLabel: "状态看板",
    intent: "按当前推进状态分组，看清阻塞与交付节奏",
    keyHint: "1",
  },
  {
    id: "timeline",
    label: "按截止日排时间轴",
    shortLabel: "截止时间轴",
    intent: "按交付日期先后展开，标出今日基准与剩余天数",
    keyHint: "2",
  },
  {
    id: "quadrant",
    label: "按投入产出比排象限",
    shortLabel: "投入产出象限",
    intent: "映射到投入与产出二维平面，一眼挑出速赢优先项",
    keyHint: "3",
  },
  {
    id: "brief",
    label: "收成高管三行摘要",
    shortLabel: "高管三行摘要",
    intent: "将 6 条明细原位折叠成三行汇报结论，保留卡片身份锚点",
    keyHint: "4",
  },
];

const VIEW_MAP = Object.fromEntries(VIEWS.map((v) => [v.id, v]));

const SPEED_MS = {
  snappy: { duration: 280, stagger: 12 },
  normal: { duration: 440, stagger: 20 },
  slow: { duration: 920, stagger: 42 },
};

const STATUS_META = {
  todo: { label: "待开始", tone: "todo" },
  doing: { label: "进行中", tone: "doing" },
  done: { label: "已完成", tone: "done" },
};

const QUADRANT_META = [
  { id: "quick", title: "速赢优先", hint: "高产出 · 低投入", highlight: true },
  { id: "major", title: "战略攻坚", hint: "高产出 · 高投入", highlight: false },
  { id: "fill", title: "顺手完善", hint: "常规产出 · 低投入", highlight: false },
  { id: "defer", title: "延后评估", hint: "低产出 · 高投入", highlight: false },
];

const BRIEF_ROWS = [
  {
    id: "doing",
    index: "01",
    heading: "本周聚焦",
    takeaway: "2 项核心体验优化推进中，深色对比校准将于 2 天内收口，首屏提速实测下降 34%。",
  },
  {
    id: "todo",
    index: "02",
    heading: "即将启动",
    takeaway: "2 项待排期，优先拿下低投入高回报的焦点环规范，再切入弱网草稿合并。",
  },
  {
    id: "done",
    index: "03",
    heading: "已交付收官",
    takeaway: "2 项研发效能基建已上线，发布日志归档与图标批处理均已稳定运行。",
  },
];

const DEFAULT_ITEMS = [
  {
    id: "item-1",
    code: "UX-14",
    title: "暗色主题色彩对比校准",
    team: "视觉组",
    status: "doing",
    due: "05-12",
    dueOrder: 1,
    countdown: "2 天后",
    progress: 76,
    effort: 2,
    impact: 5,
    quadrant: "quick",
    note: "收口深色模式下次级文字与发丝分割线对比度，已完成 3 轮走查。",
  },
  {
    id: "item-2",
    code: "ENG-28",
    title: "首屏增量水合提速",
    team: "前端组",
    status: "doing",
    due: "05-15",
    dueOrder: 2,
    countdown: "5 天后",
    progress: 58,
    effort: 4,
    impact: 5,
    quadrant: "major",
    note: "拆离非首屏面板脚本，实测首屏可交互耗时下降 34%。",
  },
  {
    id: "item-3",
    code: "UX-19",
    title: "键盘焦点环规范统一",
    team: "交互组",
    status: "todo",
    due: "05-18",
    dueOrder: 3,
    countdown: "8 天后",
    progress: 18,
    effort: 1,
    impact: 4,
    quadrant: "quick",
    note: "补齐浮层与切换控件 2px 焦点外描边，确保纯键盘链路不断裂。",
  },
  {
    id: "item-4",
    code: "ENG-31",
    title: "离线草稿冲突合并",
    team: "内核组",
    status: "todo",
    due: "05-24",
    dueOrder: 5,
    countdown: "14 天后",
    progress: 12,
    effort: 5,
    impact: 4,
    quadrant: "major",
    note: "基于操作时间戳与分段哈希自动合入弱网期间的本地编辑。",
  },
  {
    id: "item-5",
    code: "OPS-07",
    title: "发布日志自动归档脚本",
    team: "平台组",
    status: "done",
    due: "05-09",
    dueOrder: 0,
    countdown: "已交付",
    progress: 100,
    effort: 2,
    impact: 2,
    quadrant: "fill",
    note: "打版本标签后自动汇总变更项并生成审阅检查表。",
  },
  {
    id: "item-6",
    code: "UX-22",
    title: "导出矢量图标批处理",
    team: "设计系统",
    status: "done",
    due: "05-21",
    dueOrder: 4,
    countdown: "已交付",
    progress: 100,
    effort: 4,
    impact: 2,
    quadrant: "defer",
    note: "统一 24px 网格导出管线，自动裁除冗余路径节点。",
  },
];

const STYLES = `
:host {
  --m-surface: var(--dp-surface, #ffffff);
  --m-subtle: var(--dp-surface-subtle, #f5f5f3);
  --m-ink: var(--dp-ink, #17181a);
  --m-ink-2: var(--dp-ink-2, #3e4047);
  --m-muted: var(--dp-muted, #73757d);
  --m-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --m-accent: var(--dp-accent, #2558e8);
  --m-accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--m-accent) 11%, transparent));
  --m-accent-ring: color-mix(in srgb, var(--m-accent) 32%, transparent);
  --m-done: #158052;
  --m-done-soft: color-mix(in srgb, #158052 12%, transparent);
  --m-todo: #b4690e;
  --m-todo-soft: color-mix(in srgb, #b4690e 12%, transparent);
  --m-radius: var(--dp-radius, 16px);
  --m-radius-sm: max(6px, calc(var(--m-radius) - 6px));
  --m-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif);
  --m-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  --m-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --m-shadow:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 8px 24px -8px rgba(23, 24, 26, 0.09),
    0 20px 44px -20px rgba(23, 24, 26, 0.12);
  --m-card-shadow:
    0 1px 2px rgba(23, 24, 26, 0.05),
    0 2px 6px -2px rgba(23, 24, 26, 0.05);
  display: block;
  width: min(760px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--m-font);
  color: var(--m-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --m-surface: var(--dp-surface, #1a1b20);
  --m-subtle: var(--dp-surface-subtle, #23252d);
  --m-ink: var(--dp-ink, #f2f3f5);
  --m-ink-2: var(--dp-ink-2, #c6c8d0);
  --m-muted: var(--dp-muted, #8c909c);
  --m-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --m-accent: var(--dp-accent, #5b8cff);
  --m-accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--m-accent) 18%, transparent));
  --m-accent-ring: color-mix(in srgb, var(--m-accent) 44%, transparent);
  --m-done: #38c186;
  --m-done-soft: color-mix(in srgb, #38c186 16%, transparent);
  --m-todo: #e5a342;
  --m-todo-soft: color-mix(in srgb, #e5a342 16%, transparent);
  --m-shadow:
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 10px 28px -8px rgba(0, 0, 0, 0.5),
    0 24px 48px -20px rgba(0, 0, 0, 0.62);
  --m-card-shadow:
    0 1px 2px rgba(0, 0, 0, 0.28),
    0 4px 10px -4px rgba(0, 0, 0, 0.36);
}

*, *::before, *::after {
  box-sizing: border-box;
}

button {
  font: inherit;
  color: inherit;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible {
  outline: 2px solid var(--m-accent);
  outline-offset: 2px;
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

.shell {
  container-type: inline-size;
  container-name: morph-shell;
  width: 100%;
  min-width: 0;
  background: var(--m-surface);
  border: 1px solid var(--m-line);
  border-radius: var(--m-radius);
  box-shadow: var(--m-shadow);
  display: flex;
  flex-direction: column;
}

/* ---------- 顶部意图条 ---------- */
.intent-header {
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--m-line);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.intent-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.intent-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.brand-mark {
  width: 22px;
  height: 22px;
  border-radius: 7px;
  background: var(--m-accent-soft);
  color: var(--m-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-mark svg {
  width: 13px;
  height: 13px;
}

.brand-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--m-ink);
  letter-spacing: -0.01em;
}

.dataset-pill {
  font-family: var(--m-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--m-muted);
  background: var(--m-subtle);
  border: 1px solid var(--m-line);
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}

.intent-caption {
  font-size: 12px;
  color: var(--m-muted);
  min-width: 0;
}

.kbd-hint {
  font-family: var(--m-mono);
  font-size: 11px;
  color: var(--m-muted);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.kbd-key {
  background: var(--m-subtle);
  border: 1px solid var(--m-line);
  border-radius: 5px;
  padding: 1px 5px;
  font-size: 10px;
  color: var(--m-ink-2);
}

.intent-pills {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  background: var(--m-subtle);
  border: 1px solid var(--m-line);
  border-radius: calc(var(--m-radius-sm) + 2px);
}

.intent-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 7px 10px;
  border-radius: var(--m-radius-sm);
  font-size: 12px;
  font-weight: 500;
  color: var(--m-ink-2);
  background: transparent;
  border: 1px solid transparent;
  transition:
    background-color 180ms var(--m-ease),
    color 180ms var(--m-ease),
    border-color 180ms var(--m-ease),
    transform 120ms var(--m-ease);
}

.intent-pill svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  opacity: 0.78;
}

.intent-pill span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.intent-pill[aria-selected="true"] {
  background: var(--m-accent);
  color: #ffffff;
  border-color: var(--m-accent);
  font-weight: 600;
}

.intent-pill[aria-selected="true"] svg {
  opacity: 1;
}

.intent-pill:active {
  transform: scale(0.97);
}

/* ---------- 变形主舞台 ---------- */
.morph-viewport {
  position: relative;
  padding: 14px 16px 16px;
  min-width: 0;
}

.morph-viewport[data-animating="true"] {
  overflow: clip;
}

.view-scaffold {
  display: none;
  min-width: 0;
}

.morph-viewport[data-view="board"] .view-scaffold[data-for="board"],
.morph-viewport[data-view="timeline"] .view-scaffold[data-for="timeline"],
.morph-viewport[data-view="quadrant"] .view-scaffold[data-for="quadrant"],
.morph-viewport[data-view="brief"] .view-scaffold[data-for="brief"] {
  display: block;
}

/* ---------- 视图 1：状态看板 ---------- */
.board-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}

.board-col {
  background: var(--m-subtle);
  border: 1px solid var(--m-line);
  border-radius: var(--m-radius-sm);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.board-col-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 2px 2px;
}

.board-col-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--m-ink);
}

.board-col-count {
  font-family: var(--m-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--m-muted);
  background: var(--m-surface);
  border: 1px solid var(--m-line);
  border-radius: 999px;
  padding: 0 7px;
  line-height: 18px;
}

.board-slot {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

/* ---------- 视图 2：截止日时间轴 ---------- */
.timeline-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--m-muted);
  flex-wrap: wrap;
}

.today-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--m-mono);
  font-size: 11px;
  color: var(--m-accent);
  background: var(--m-accent-soft);
  border-radius: 999px;
  padding: 2px 9px;
  font-variant-numeric: tabular-nums;
}

.today-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--m-accent);
}

.timeline-rows {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.tl-row {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr);
  gap: 10px;
  align-items: stretch;
  min-width: 0;
}

.tl-rail {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-right: 10px;
  font-family: var(--m-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--m-muted);
}

.tl-rail::after {
  content: "";
  position: absolute;
  top: -7px;
  bottom: -7px;
  right: 3px;
  width: 1px;
  background: var(--m-line);
}

.tl-row:first-child .tl-rail::after {
  top: 50%;
}

.tl-row:last-child .tl-rail::after {
  bottom: 50%;
}

.tl-node {
  position: relative;
  z-index: 1;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--m-surface);
  border: 2px solid var(--m-accent);
  flex-shrink: 0;
}

.tl-row[data-tone="done"] .tl-node {
  border-color: var(--m-done);
}

.tl-row[data-tone="todo"] .tl-node {
  border-color: var(--m-todo);
}

.tl-today-divider {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 0 2px 62px;
}

.tl-today-line {
  flex: 1;
  height: 1px;
  border-top: 1px dashed color-mix(in srgb, var(--m-accent) 48%, transparent);
}

.tl-today-label {
  font-family: var(--m-mono);
  font-size: 10px;
  color: var(--m-accent);
  white-space: nowrap;
}

.tl-slot {
  min-width: 0;
  display: flex;
}

.tl-slot > .m-card {
  width: 100%;
}

/* ---------- 视图 3：投入产出象限 ---------- */
.quadrant-frame {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.quadrant-axis-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--m-muted);
  padding: 0 2px;
}

.quadrant-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.quadrant-cell {
  background: var(--m-subtle);
  border: 1px solid var(--m-line);
  border-radius: var(--m-radius-sm);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.quadrant-cell[data-highlight="true"] {
  background: color-mix(in srgb, var(--m-accent) 6%, var(--m-subtle));
  border-color: color-mix(in srgb, var(--m-accent) 28%, var(--m-line));
}

.quadrant-cell-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}

.quadrant-cell-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--m-ink);
}

.quadrant-cell[data-highlight="true"] .quadrant-cell-title {
  color: var(--m-accent);
}

.quadrant-cell-hint {
  font-size: 11px;
  color: var(--m-muted);
}

.quadrant-slot {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

/* ---------- 视图 4：高管三行摘要 ---------- */
.brief-stack {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.brief-row {
  background: var(--m-subtle);
  border: 1px solid var(--m-line);
  border-radius: var(--m-radius-sm);
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.brief-line-top {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.brief-index {
  font-family: var(--m-mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--m-accent);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.brief-heading {
  font-size: 13px;
  font-weight: 600;
  color: var(--m-ink);
  flex-shrink: 0;
}

.brief-takeaway {
  font-size: 13px;
  line-height: 1.5;
  color: var(--m-ink-2);
  margin: 0;
  min-width: 0;
}

.brief-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-left: 24px;
  min-width: 0;
}

/* ---------- 持久化身份卡片（6 条同源数据） ---------- */
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-block;
}

.status-dot[data-tone="doing"] {
  background: var(--m-accent);
}

.status-dot[data-tone="todo"] {
  background: var(--m-todo);
}

.status-dot[data-tone="done"] {
  background: var(--m-done);
}

.m-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  width: 100%;
  min-width: 0;
  padding: 10px 11px;
  background: var(--m-surface);
  border: 1px solid var(--m-line);
  border-radius: var(--m-radius-sm);
  box-shadow: var(--m-card-shadow);
  transform-origin: top left;
  will-change: transform;
  transition:
    border-color 160ms var(--m-ease),
    background-color 160ms var(--m-ease),
    box-shadow 160ms var(--m-ease);
}

.m-card[aria-pressed="true"] {
  border-color: var(--m-accent);
  box-shadow:
    0 0 0 2px var(--m-accent-ring),
    var(--m-card-shadow);
}

.m-card:active {
  transform: scale(0.985);
}

.c-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.c-id-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.c-code {
  font-family: var(--m-mono);
  font-size: 11px;
  font-weight: 500;
  color: var(--m-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.m-card[aria-pressed="true"] .c-code {
  color: var(--m-accent);
}

.c-due {
  font-family: var(--m-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--m-muted);
  white-space: nowrap;
}

.c-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.38;
  color: var(--m-ink);
  overflow-wrap: break-word;
}

.c-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--m-muted);
}

.c-team {
  white-space: nowrap;
}

.c-roi {
  font-family: var(--m-mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--m-subtle);
  color: var(--m-ink-2);
  white-space: nowrap;
}

.c-countdown {
  display: none;
  font-family: var(--m-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--m-accent-soft);
  color: var(--m-accent);
  white-space: nowrap;
}

.m-card[data-status="done"] .c-countdown {
  background: var(--m-done-soft);
  color: var(--m-done);
}

.m-card[data-status="todo"] .c-countdown {
  background: var(--m-todo-soft);
  color: var(--m-todo);
}

.c-bar-track {
  display: none;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--m-subtle);
  overflow: hidden;
}

.c-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--m-accent);
}

.m-card[data-status="done"] .c-bar-fill {
  background: var(--m-done);
}

.m-card[data-status="todo"] .c-bar-fill {
  background: var(--m-todo);
}

/* 卡片在时间轴视图下的形态 */
.morph-viewport[data-view="timeline"] .m-card {
  padding: 8px 12px;
  gap: 5px;
}

.morph-viewport[data-view="timeline"] .c-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.morph-viewport[data-view="timeline"] .c-due {
  display: none;
}

.morph-viewport[data-view="timeline"] .c-countdown {
  display: inline-flex;
}

.morph-viewport[data-view="timeline"] .c-bar-track {
  display: block;
}

/* 卡片在象限视图下的形态 */
.morph-viewport[data-view="quadrant"] .m-card {
  padding: 9px 10px;
  gap: 5px;
}

.morph-viewport[data-view="quadrant"] .c-due {
  display: none;
}

.morph-viewport[data-view="quadrant"] .c-roi {
  background: var(--m-accent-soft);
  color: var(--m-accent);
}

/* 卡片在高管摘要视图下的形态（原地收成内联身份胶囊） */
.morph-viewport[data-view="brief"] .m-card {
  width: auto;
  max-width: 100%;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  box-shadow: none;
}

.morph-viewport[data-view="brief"] .c-top {
  gap: 5px;
}

.morph-viewport[data-view="brief"] .c-due,
.morph-viewport[data-view="brief"] .c-meta,
.morph-viewport[data-view="brief"] .c-bar-track {
  display: none;
}

.morph-viewport[data-view="brief"] .c-title {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
}

/* ---------- 底部身份追踪栏 ---------- */
.trace-bar {
  padding: 10px 16px;
  background: var(--m-subtle);
  border-top: 1px solid var(--m-line);
  border-bottom-left-radius: calc(var(--m-radius) - 1px);
  border-bottom-right-radius: calc(var(--m-radius) - 1px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.trace-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 240px;
  flex-wrap: wrap;
}

.trace-badge {
  font-size: 11px;
  font-weight: 600;
  color: var(--m-accent);
  background: var(--m-accent-soft);
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}

.trace-code {
  font-family: var(--m-mono);
  font-size: 11px;
  color: var(--m-ink);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.trace-text {
  font-size: 12px;
  color: var(--m-ink-2);
  line-height: 1.45;
  min-width: 0;
}

.trace-clear {
  font-size: 11px;
  color: var(--m-muted);
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--m-line);
  background: var(--m-surface);
  white-space: nowrap;
  transition:
    background-color 140ms var(--m-ease),
    color 140ms var(--m-ease),
    border-color 140ms var(--m-ease);
}

.trace-clear[hidden] {
  display: none;
}

/* ---------- 仅精细指针悬停 ---------- */
@media (hover: hover) and (pointer: fine) {
  .intent-pill:not([aria-selected="true"]):hover {
    background: color-mix(in srgb, var(--m-surface) 78%, transparent);
    color: var(--m-ink);
  }

  .m-card:hover {
    border-color: color-mix(in srgb, var(--m-accent) 46%, var(--m-line));
  }

  .trace-clear:hover {
    color: var(--m-ink);
    border-color: color-mix(in srgb, var(--m-ink) 26%, var(--m-line));
  }
}

/* ---------- 窄容器 / 366px 移动端适配 ---------- */
@container morph-shell (max-width: 580px) {
  .intent-header {
    padding: 12px;
    gap: 8px;
  }

  .kbd-hint {
    display: none;
  }

  .intent-pills {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .intent-pill {
    padding: 7px 6px;
    font-size: 11.5px;
    gap: 4px;
  }

  .morph-viewport {
    padding: 12px;
  }

  .board-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .tl-row {
    grid-template-columns: 54px minmax(0, 1fr);
    gap: 7px;
  }

  .tl-rail {
    padding-right: 7px;
    font-size: 10.5px;
  }

  .tl-today-divider {
    padding-left: 44px;
  }

  .quadrant-grid {
    gap: 6px;
  }

  .quadrant-cell {
    padding: 8px;
    gap: 6px;
  }

  .quadrant-cell-hint {
    font-size: 10px;
  }

  .morph-viewport[data-view="quadrant"] .m-card {
    padding: 7px 8px;
  }

  .morph-viewport[data-view="quadrant"] .c-title {
    font-size: 12px;
  }

  .morph-viewport[data-view="quadrant"] .c-meta {
    font-size: 10px;
  }

  .brief-row {
    padding: 10px;
  }

  .brief-line-top {
    flex-wrap: wrap;
    gap: 4px 6px;
  }

  .brief-chips {
    padding-left: 0;
  }

  .trace-bar {
    padding: 9px 12px;
  }
}

/* ---------- 减弱动效 ---------- */
@media (prefers-reduced-motion: reduce) {
  .intent-pill,
  .m-card,
  .trace-clear {
    transition: none;
  }

  .intent-pill:active,
  .m-card:active {
    transform: none;
  }
}

:host([reduced-motion]) .intent-pill,
:host([reduced-motion]) .m-card,
:host([reduced-motion]) .trace-clear {
  transition: none;
}

:host([reduced-motion]) .intent-pill:active,
:host([reduced-motion]) .m-card:active {
  transform: none;
}
`;

function createSvgIcon(kind) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");

  const add = (tag, attrs) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    svg.appendChild(node);
  };

  if (kind === "brand") {
    add("rect", { x: "2", y: "2", width: "5", height: "5", rx: "1.4", stroke: "currentColor", "stroke-width": "1.5" });
    add("rect", { x: "9", y: "2", width: "5", height: "5", rx: "1.4", fill: "currentColor" });
    add("rect", { x: "2", y: "9", width: "5", height: "5", rx: "1.4", fill: "currentColor", opacity: "0.45" });
    add("rect", { x: "9", y: "9", width: "5", height: "5", rx: "1.4", stroke: "currentColor", "stroke-width": "1.5" });
  } else if (kind === "board") {
    add("rect", { x: "1.75", y: "2.25", width: "3.2", height: "11.5", rx: "1", stroke: "currentColor", "stroke-width": "1.35" });
    add("rect", { x: "6.4", y: "2.25", width: "3.2", height: "8.2", rx: "1", stroke: "currentColor", "stroke-width": "1.35" });
    add("rect", { x: "11.05", y: "2.25", width: "3.2", height: "10", rx: "1", stroke: "currentColor", "stroke-width": "1.35" });
  } else if (kind === "timeline") {
    add("line", { x1: "3.5", y1: "2.5", x2: "3.5", y2: "13.5", stroke: "currentColor", "stroke-width": "1.35", "stroke-linecap": "round" });
    add("circle", { cx: "3.5", cy: "4.5", r: "1.4", fill: "currentColor" });
    add("circle", { cx: "3.5", cy: "8.5", r: "1.4", fill: "currentColor" });
    add("circle", { cx: "3.5", cy: "12", r: "1.4", fill: "currentColor" });
    add("line", { x1: "7", y1: "4.5", x2: "13.5", y2: "4.5", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" });
    add("line", { x1: "7", y1: "8.5", x2: "12", y2: "8.5", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" });
    add("line", { x1: "7", y1: "12", x2: "14", y2: "12", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" });
  } else if (kind === "quadrant") {
    add("line", { x1: "8", y1: "2", x2: "8", y2: "14", stroke: "currentColor", "stroke-width": "1.3", "stroke-linecap": "round" });
    add("line", { x1: "2", y1: "8", x2: "14", y2: "8", stroke: "currentColor", "stroke-width": "1.3", "stroke-linecap": "round" });
    add("circle", { cx: "4.8", cy: "4.8", r: "1.7", fill: "currentColor" });
    add("circle", { cx: "11.3", cy: "5.2", r: "1.3", stroke: "currentColor", "stroke-width": "1.3" });
    add("circle", { cx: "11.2", cy: "11.2", r: "1.3", fill: "currentColor", opacity: "0.55" });
  } else {
    add("line", { x1: "2.5", y1: "4", x2: "13.5", y2: "4", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" });
    add("line", { x1: "2.5", y1: "8", x2: "11.5", y2: "8", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" });
    add("line", { x1: "2.5", y1: "12", x2: "9.5", y2: "12", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" });
  }

  return svg;
}

class DpMalleableUiMorph extends HTMLElement {
  static get observedAttributes() {
    return ["view", "speed", "selected", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._view = "board";
    this._speed = "normal";
    this._selectedId = "item-1";
    this._items = DEFAULT_ITEMS.map((item) => ({ ...item }));
    this._cardNodes = new Map();
    this._pillNodes = new Map();
    this._slots = {
      board: new Map(),
      timeline: new Map(),
      quadrant: new Map(),
      brief: new Map(),
    };
    this._activeAnims = new Set();
    this._animTimer = 0;
  }

  get view() {
    return this._view;
  }

  set view(val) {
    this.setView(val);
  }

  get speed() {
    return this._speed;
  }

  set speed(val) {
    if (Object.hasOwn(SPEED_MS, val)) {
      this._speed = val;
      if (this.getAttribute("speed") !== val) this.setAttribute("speed", val);
    }
  }

  get selected() {
    return this._selectedId;
  }

  set selected(id) {
    this.selectItem(id);
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }

    const attrView = this.getAttribute("view");
    if (attrView && Object.hasOwn(VIEW_MAP, attrView)) {
      this._view = attrView;
    }
    const attrSpeed = this.getAttribute("speed");
    if (attrSpeed && Object.hasOwn(SPEED_MS, attrSpeed)) {
      this._speed = attrSpeed;
    }
    if (this.hasAttribute("selected")) {
      const attrSel = this.getAttribute("selected");
      this._selectedId = this._items.some((it) => it.id === attrSel) ? attrSel : "";
    }

    this._bindEvents();
    this._placeCardsForView(this._view);
    this._syncHeaderAndTrace();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    this._cancelAnimations();
    if (this._animTimer) {
      clearTimeout(this._animTimer);
      this._animTimer = 0;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "view" && newVal && Object.hasOwn(VIEW_MAP, newVal)) {
      if (newVal !== this._view) this._transitionToView(newVal, false);
    } else if (name === "speed" && newVal && Object.hasOwn(SPEED_MS, newVal)) {
      this._speed = newVal;
    } else if (name === "selected") {
      const next = newVal && this._items.some((it) => it.id === newVal) ? newVal : "";
      if (next !== this._selectedId) {
        this._selectedId = next;
        this._syncSelection();
      }
    }
  }

  setView(nextView) {
    if (!Object.hasOwn(VIEW_MAP, nextView)) return;
    if (nextView === this._view) return;
    this._transitionToView(nextView, true);
  }

  nextView() {
    const idx = VIEWS.findIndex((v) => v.id === this._view);
    const next = VIEWS[(idx + 1) % VIEWS.length];
    this.setView(next.id);
  }

  prevView() {
    const idx = VIEWS.findIndex((v) => v.id === this._view);
    const prev = VIEWS[(idx - 1 + VIEWS.length) % VIEWS.length];
    this.setView(prev.id);
  }

  selectItem(id) {
    const next = id && this._items.some((it) => it.id === id) ? id : "";
    this._selectedId = next;
    if (next) this.setAttribute("selected", next);
    else this.removeAttribute("selected");
    this._syncSelection();
  }

  reset() {
    this._selectedId = "item-1";
    this.setAttribute("selected", "item-1");
    this._syncSelection();
    if (this._view !== "board") {
      this._transitionToView("board", true);
    }
  }

  _prefersReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _cancelAnimations() {
    for (const anim of this._activeAnims) {
      try {
        anim.cancel();
      } catch {}
    }
    this._activeAnims.clear();
    if (this._viewport) {
      this._viewport.removeAttribute("data-animating");
    }
  }

  _build() {
    const root = this.shadowRoot;
    root.textContent = "";

    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const shell = document.createElement("section");
    shell.className = "shell";
    shell.setAttribute("aria-label", "可塑意图视图变形工作台");

    // 1. 顶部意图条
    const header = document.createElement("header");
    header.className = "intent-header";

    const metaRow = document.createElement("div");
    metaRow.className = "intent-meta-row";

    const brand = document.createElement("div");
    brand.className = "intent-brand";

    const brandMark = document.createElement("span");
    brandMark.className = "brand-mark";
    brandMark.appendChild(createSvgIcon("brand"));

    const brandTitle = document.createElement("span");
    brandTitle.className = "brand-title";
    brandTitle.textContent = "可塑视图";

    const datasetPill = document.createElement("span");
    datasetPill.className = "dataset-pill";
    datasetPill.textContent = `${this._items.length} 条同源数据`;

    const intentCaption = document.createElement("span");
    intentCaption.className = "intent-caption";
    this._intentCaption = intentCaption;

    brand.append(brandMark, brandTitle, datasetPill, intentCaption);

    const kbdHint = document.createElement("span");
    kbdHint.className = "kbd-hint";
    kbdHint.setAttribute("aria-hidden", "true");
    const k1 = document.createElement("span");
    k1.className = "kbd-key";
    k1.textContent = "1–4";
    const kSep = document.createTextNode(" 切视图");
    kbdHint.append(k1, kSep);

    metaRow.append(brand, kbdHint);

    const pills = document.createElement("div");
    pills.className = "intent-pills";
    pills.setAttribute("role", "tablist");
    pills.setAttribute("aria-label", "选择自然语言视图意图");
    this._pillList = pills;

    for (const v of VIEWS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "intent-pill";
      btn.setAttribute("role", "tab");
      btn.dataset.view = v.id;
      btn.id = `tab-${v.id}`;
      btn.setAttribute("aria-controls", "morph-panel");
      btn.appendChild(createSvgIcon(v.id));
      const label = document.createElement("span");
      label.textContent = v.label;
      btn.appendChild(label);
      pills.appendChild(btn);
      this._pillNodes.set(v.id, btn);
    }

    header.append(metaRow, pills);
    shell.appendChild(header);

    // 2. 主变形舞台
    const viewport = document.createElement("div");
    viewport.className = "morph-viewport";
    viewport.id = "morph-panel";
    viewport.setAttribute("role", "tabpanel");
    viewport.dataset.view = this._view;
    viewport.setAttribute("data-dp-clip-ok", "1");
    this._viewport = viewport;

    // 2a. 状态看板支架
    const boardScaffold = document.createElement("div");
    boardScaffold.className = "view-scaffold";
    boardScaffold.dataset.for = "board";
    const boardGrid = document.createElement("div");
    boardGrid.className = "board-grid";

    for (const statusKey of ["todo", "doing", "done"]) {
      const meta = STATUS_META[statusKey];
      const col = document.createElement("div");
      col.className = "board-col";

      const colHead = document.createElement("div");
      colHead.className = "board-col-head";

      const colTitle = document.createElement("span");
      colTitle.className = "board-col-title";
      const dot = document.createElement("span");
      dot.className = "status-dot";
      dot.dataset.tone = meta.tone;
      const titleText = document.createTextNode(meta.label);
      colTitle.append(dot, titleText);

      const count = document.createElement("span");
      count.className = "board-col-count";
      count.textContent = String(this._items.filter((it) => it.status === statusKey).length);

      colHead.append(colTitle, count);

      const slot = document.createElement("div");
      slot.className = "board-slot";
      this._slots.board.set(statusKey, slot);

      col.append(colHead, slot);
      boardGrid.appendChild(col);
    }
    boardScaffold.appendChild(boardGrid);
    viewport.appendChild(boardScaffold);

    // 2b. 截止日时间轴支架
    const tlScaffold = document.createElement("div");
    tlScaffold.className = "view-scaffold";
    tlScaffold.dataset.for = "timeline";

    const tlHead = document.createElement("div");
    tlHead.className = "timeline-head";
    const tlRange = document.createElement("span");
    tlRange.textContent = "按截止日排序 · 05-09 → 05-24";
    const todayBadge = document.createElement("span");
    todayBadge.className = "today-badge";
    const todayDot = document.createElement("span");
    todayDot.className = "today-dot";
    todayBadge.append(todayDot, document.createTextNode("今日基准 05-10"));
    tlHead.append(tlRange, todayBadge);

    const tlRows = document.createElement("div");
    tlRows.className = "timeline-rows";

    const sortedByDue = [...this._items].sort((a, b) => a.dueOrder - b.dueOrder);
    sortedByDue.forEach((item, idx) => {
      if (idx === 1) {
        const div = document.createElement("div");
        div.className = "tl-today-divider";
        div.setAttribute("aria-hidden", "true");
        const line = document.createElement("span");
        line.className = "tl-today-line";
        const lbl = document.createElement("span");
        lbl.className = "tl-today-label";
        lbl.textContent = "今日 05-10";
        div.append(line, lbl);
        tlRows.appendChild(div);
      }

      const row = document.createElement("div");
      row.className = "tl-row";
      row.dataset.tone = item.status;

      const rail = document.createElement("div");
      rail.className = "tl-rail";
      const dateSpan = document.createElement("span");
      dateSpan.textContent = item.due;
      const node = document.createElement("span");
      node.className = "tl-node";
      rail.append(dateSpan, node);

      const slot = document.createElement("div");
      slot.className = "tl-slot";
      this._slots.timeline.set(item.id, slot);

      row.append(rail, slot);
      tlRows.appendChild(row);
    });

    tlScaffold.append(tlHead, tlRows);
    viewport.appendChild(tlScaffold);

    // 2c. 投入产出象限支架
    const quadScaffold = document.createElement("div");
    quadScaffold.className = "view-scaffold";
    quadScaffold.dataset.for = "quadrant";

    const quadFrame = document.createElement("div");
    quadFrame.className = "quadrant-frame";

    const axisTop = document.createElement("div");
    axisTop.className = "quadrant-axis-top";
    const axLeft = document.createElement("span");
    axLeft.textContent = "纵轴：产出价值 ↑";
    const axRight = document.createElement("span");
    axRight.textContent = "横轴：低投入 ← → 高投入";
    axisTop.append(axLeft, axRight);

    const quadGrid = document.createElement("div");
    quadGrid.className = "quadrant-grid";

    for (const q of QUADRANT_META) {
      const cell = document.createElement("div");
      cell.className = "quadrant-cell";
      if (q.highlight) cell.dataset.highlight = "true";

      const cellHead = document.createElement("div");
      cellHead.className = "quadrant-cell-head";
      const cellTitle = document.createElement("span");
      cellTitle.className = "quadrant-cell-title";
      cellTitle.textContent = q.title;
      const cellHint = document.createElement("span");
      cellHint.className = "quadrant-cell-hint";
      cellHint.textContent = q.hint;
      cellHead.append(cellTitle, cellHint);

      const slot = document.createElement("div");
      slot.className = "quadrant-slot";
      this._slots.quadrant.set(q.id, slot);

      cell.append(cellHead, slot);
      quadGrid.appendChild(cell);
    }

    quadFrame.append(axisTop, quadGrid);
    quadScaffold.appendChild(quadFrame);
    viewport.appendChild(quadScaffold);

    // 2d. 高管三行摘要支架
    const briefScaffold = document.createElement("div");
    briefScaffold.className = "view-scaffold";
    briefScaffold.dataset.for = "brief";

    const briefStack = document.createElement("div");
    briefStack.className = "brief-stack";

    for (const rowDef of BRIEF_ROWS) {
      const row = document.createElement("div");
      row.className = "brief-row";

      const lineTop = document.createElement("div");
      lineTop.className = "brief-line-top";

      const idxSpan = document.createElement("span");
      idxSpan.className = "brief-index";
      idxSpan.textContent = rowDef.index;

      const heading = document.createElement("span");
      heading.className = "brief-heading";
      heading.textContent = rowDef.heading;

      const takeaway = document.createElement("p");
      takeaway.className = "brief-takeaway";
      takeaway.textContent = rowDef.takeaway;

      lineTop.append(idxSpan, heading, takeaway);

      const chips = document.createElement("div");
      chips.className = "brief-chips";
      this._slots.brief.set(rowDef.id, chips);

      row.append(lineTop, chips);
      briefStack.appendChild(row);
    }

    briefScaffold.appendChild(briefStack);
    viewport.appendChild(briefScaffold);

    shell.appendChild(viewport);

    // 3. 创建 6 张持久化卡片节点（跨视图保持同一 DOM 身份）
    for (const item of this._items) {
      const card = this._createCardNode(item);
      this._cardNodes.set(item.id, card);
    }

    // 4. 底部身份追踪栏
    const traceBar = document.createElement("footer");
    traceBar.className = "trace-bar";
    traceBar.setAttribute("aria-label", "当前锁定卡片身份追踪");

    const traceMain = document.createElement("div");
    traceMain.className = "trace-main";

    const traceBadge = document.createElement("span");
    traceBadge.className = "trace-badge";
    this._traceBadge = traceBadge;

    const traceCode = document.createElement("span");
    traceCode.className = "trace-code";
    this._traceCode = traceCode;

    const traceText = document.createElement("span");
    traceText.className = "trace-text";
    this._traceText = traceText;

    traceMain.append(traceBadge, traceCode, traceText);

    const traceClear = document.createElement("button");
    traceClear.type = "button";
    traceClear.className = "trace-clear";
    traceClear.textContent = "取消锁定";
    this._traceClear = traceClear;

    traceBar.append(traceMain, traceClear);
    shell.appendChild(traceBar);

    // 读屏实时播报区
    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    this._live = live;
    shell.appendChild(live);

    root.appendChild(shell);
  }

  _createCardNode(item) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "m-card";
    btn.dataset.id = item.id;
    btn.dataset.status = item.status;

    const top = document.createElement("div");
    top.className = "c-top";

    const idGroup = document.createElement("span");
    idGroup.className = "c-id-group";

    const dot = document.createElement("span");
    dot.className = "status-dot";
    dot.dataset.tone = item.status;

    const code = document.createElement("span");
    code.className = "c-code";
    code.textContent = item.code;

    idGroup.append(dot, code);

    const due = document.createElement("span");
    due.className = "c-due";
    due.textContent = item.due;

    const countdown = document.createElement("span");
    countdown.className = "c-countdown";
    countdown.textContent = item.countdown;

    top.append(idGroup, due, countdown);

    const title = document.createElement("span");
    title.className = "c-title";
    title.textContent = item.title;

    const meta = document.createElement("div");
    meta.className = "c-meta";

    const team = document.createElement("span");
    team.className = "c-team";
    team.textContent = item.team;

    const roi = document.createElement("span");
    roi.className = "c-roi";
    roi.textContent = `投入 ${item.effort} · 产出 ${item.impact}`;

    meta.append(team, roi);

    const barTrack = document.createElement("div");
    barTrack.className = "c-bar-track";
    barTrack.setAttribute("aria-hidden", "true");
    const barFill = document.createElement("div");
    barFill.className = "c-bar-fill";
    barFill.style.width = `${item.progress}%`;
    barTrack.appendChild(barFill);

    btn.append(top, title, meta, barTrack);
    return btn;
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._pillList.addEventListener(
      "click",
      (e) => {
        const pill = e.target.closest(".intent-pill");
        if (!pill || !pill.dataset.view) return;
        this.setView(pill.dataset.view);
      },
      { signal }
    );

    this._pillList.addEventListener(
      "keydown",
      (e) => {
        const idx = VIEWS.findIndex((v) => v.id === this._view);
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % VIEWS.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + VIEWS.length) % VIEWS.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = VIEWS.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          const target = VIEWS[nextIdx];
          this.setView(target.id);
          this._pillNodes.get(target.id)?.focus();
        }
      },
      { signal }
    );

    this.shadowRoot.addEventListener(
      "keydown",
      (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key >= "1" && e.key <= "4") {
          const target = VIEWS[Number(e.key) - 1];
          if (target) {
            e.preventDefault();
            this.setView(target.id);
          }
        }
      },
      { signal }
    );

    this._viewport.addEventListener(
      "click",
      (e) => {
        const card = e.target.closest(".m-card");
        if (!card || !card.dataset.id) return;
        const id = card.dataset.id;
        const next = this._selectedId === id ? "" : id;
        this._selectedId = next;
        if (next) this.setAttribute("selected", next);
        else this.removeAttribute("selected");
        this._syncSelection();
        const item = this._items.find((it) => it.id === id);
        if (item) {
          this.dispatchEvent(
            new CustomEvent("dp-select", {
              bubbles: true,
              composed: true,
              detail: {
                id: next ? item.id : "",
                code: next ? item.code : "",
                title: next ? item.title : "",
                view: this._view,
              },
            })
          );
          if (this._live) {
            this._live.textContent = next
              ? `已锁定追踪 ${item.code} ${item.title}`
              : `已取消锁定 ${item.code}`;
          }
        }
      },
      { signal }
    );

    this._traceClear.addEventListener(
      "click",
      () => {
        this._selectedId = "";
        this.removeAttribute("selected");
        this._syncSelection();
      },
      { signal }
    );
  }

  _placeCardsForView(viewId) {
    this._viewport.dataset.view = viewId;
    this._viewport.setAttribute("aria-labelledby", `tab-${viewId}`);

    if (viewId === "board") {
      for (const item of this._items) {
        const slot = this._slots.board.get(item.status);
        const card = this._cardNodes.get(item.id);
        if (slot && card) slot.appendChild(card);
      }
    } else if (viewId === "timeline") {
      const sorted = [...this._items].sort((a, b) => a.dueOrder - b.dueOrder);
      for (const item of sorted) {
        const slot = this._slots.timeline.get(item.id);
        const card = this._cardNodes.get(item.id);
        if (slot && card) slot.appendChild(card);
      }
    } else if (viewId === "quadrant") {
      for (const item of this._items) {
        const slot = this._slots.quadrant.get(item.quadrant);
        const card = this._cardNodes.get(item.id);
        if (slot && card) slot.appendChild(card);
      }
    } else if (viewId === "brief") {
      for (const item of this._items) {
        const slot = this._slots.brief.get(item.status);
        const card = this._cardNodes.get(item.id);
        if (slot && card) slot.appendChild(card);
      }
    }
  }

  _syncHeaderAndTrace() {
    const viewInfo = Object.hasOwn(VIEW_MAP, this._view) ? VIEW_MAP[this._view] : VIEWS[0];
    this._intentCaption.textContent = viewInfo.intent;

    for (const [id, pill] of this._pillNodes.entries()) {
      const active = id === this._view;
      pill.setAttribute("aria-selected", active ? "true" : "false");
      pill.setAttribute("tabindex", active ? "0" : "-1");
    }

    this._syncSelection();
  }

  _syncSelection() {
    const selectedItem = this._items.find((it) => it.id === this._selectedId) || null;
    for (const [id, card] of this._cardNodes.entries()) {
      const active = Boolean(selectedItem && id === selectedItem.id);
      card.setAttribute("aria-pressed", active ? "true" : "false");
    }

    if (selectedItem) {
      const statusLabel = Object.hasOwn(STATUS_META, selectedItem.status)
        ? STATUS_META[selectedItem.status].label
        : selectedItem.status;
      this._traceBadge.textContent = "同源身份追踪";
      this._traceCode.textContent = selectedItem.code;
      this._traceText.textContent = `${selectedItem.title} · ${selectedItem.team} · ${statusLabel} · 截止 ${selectedItem.due} · ${selectedItem.note}`;
      this._traceClear.hidden = false;
    } else {
      this._traceBadge.textContent = "提示";
      this._traceCode.textContent = "";
      this._traceText.textContent = "点击任意卡片锁定身份，再切换顶部意图胶囊，观察同一条数据原地变形";
      this._traceClear.hidden = true;
    }
  }

  _transitionToView(nextView, emitEvent) {
    const prevView = this._view;
    const reduced = this._prefersReducedMotion();

    // F: First — 在取消进行中的动画前先捕获每张卡片的实时屏幕位置，确保连续快切零跳变
    const firstRects = new Map();
    let firstHeight = 0;

    if (!reduced && typeof this._viewport.animate === "function") {
      firstHeight = this._viewport.getBoundingClientRect().height;
      for (const [id, card] of this._cardNodes.entries()) {
        const rect = card.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          firstRects.set(id, rect);
        }
      }
    }

    this._cancelAnimations();
    if (this._animTimer) {
      clearTimeout(this._animTimer);
      this._animTimer = 0;
    }

    // L: Last — 原位移动持久化卡片节点到新视图形态
    this._view = nextView;
    if (this.getAttribute("view") !== nextView) {
      this.setAttribute("view", nextView);
    }
    this._placeCardsForView(nextView);
    this._syncHeaderAndTrace();

    const viewInfo = VIEW_MAP[nextView];
    if (this._live) {
      this._live.textContent = `已切换至「${viewInfo.label}」：${viewInfo.intent}`;
    }

    if (emitEvent) {
      this.dispatchEvent(
        new CustomEvent("dp-morph", {
          bubbles: true,
          composed: true,
          detail: {
            view: nextView,
            previousView: prevView,
            label: viewInfo.label,
            itemCount: this._items.length,
          },
        })
      );
    }

    if (reduced || firstRects.size === 0) return;

    const timing = Object.hasOwn(SPEED_MS, this._speed) ? SPEED_MS[this._speed] : SPEED_MS.normal;
    const lastHeight = this._viewport.getBoundingClientRect().height;

    // 舞台高度平滑过渡，消除切换视图形态时的硬跳
    if (Math.abs(firstHeight - lastHeight) > 2) {
      this._viewport.dataset.animating = "true";
      const hAnim = this._viewport.animate(
        [{ height: `${firstHeight}px` }, { height: `${lastHeight}px` }],
        {
          duration: Math.round(timing.duration * 0.92),
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        }
      );
      this._trackAnim(hAnim);
    }

    // I + P: Invert & Play — 对 6 张持久化卡片执行错峰 FLIP 位移缩放变形
    const clampScale = (v) => Math.max(0.38, Math.min(2.4, v));
    let staggerIndex = 0;

    for (const item of this._items) {
      const card = this._cardNodes.get(item.id);
      const first = firstRects.get(item.id);
      if (!card || !first) continue;

      const last = card.getBoundingClientRect();
      if (last.width <= 0 || last.height <= 0) continue;

      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = clampScale(first.width / last.width);
      const sy = clampScale(first.height / last.height);

      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02) {
        continue;
      }

      const delay = staggerIndex * timing.stagger;
      staggerIndex += 1;

      const anim = card.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
            opacity: 0.94,
          },
          {
            transform: "translate3d(0, 0, 0) scale(1, 1)",
            opacity: 1,
          },
        ],
        {
          duration: timing.duration,
          delay,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        }
      );
      this._trackAnim(anim);
    }

    // 淡入新视图的结构骨架标签（如列标题、日期轴或高管摘要文字）
    const activeScaffold = this._viewport.querySelector(`.view-scaffold[data-for="${nextView}"]`);
    if (activeScaffold && typeof activeScaffold.animate === "function") {
      const chromeAnim = activeScaffold.animate(
        [{ opacity: 0.68 }, { opacity: 1 }],
        {
          duration: Math.round(timing.duration * 0.72),
          easing: "ease-out",
        }
      );
      this._trackAnim(chromeAnim);
    }

    const totalMs = timing.duration + staggerIndex * timing.stagger + 40;
    this._animTimer = setTimeout(() => {
      this._animTimer = 0;
      if (this._viewport) this._viewport.removeAttribute("data-animating");
    }, totalMs);
  }

  _trackAnim(anim) {
    this._activeAnims.add(anim);
    const cleanup = () => {
      this._activeAnims.delete(anim);
    };
    anim.addEventListener("finish", cleanup, { once: true });
    anim.addEventListener("cancel", cleanup, { once: true });
  }
}

if (!customElements.get("dp-malleable-ui-morph")) {
  customElements.define("dp-malleable-ui-morph", DpMalleableUiMorph);
}
