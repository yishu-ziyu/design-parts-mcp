// Visual & interaction reference: Call log timeline visualization concept (https://x.com/i/status/2131204986101276855)
// Original zero-dependency native Web Component (<dp-call-timeline-viz>) built from scratch.

const DAY_START_MIN = 8 * 60;  // 08:00
const DAY_END_MIN = 22 * 60;   // 22:00
const DAY_SPAN_MIN = DAY_END_MIN - DAY_START_MIN; // 840m
const WEEK_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

const DAY_META = [
  { short: "周一", compact: "一", date: "05/11" },
  { short: "周二", compact: "二", date: "05/12" },
  { short: "周三", compact: "三", date: "05/13" },
  { short: "周四", compact: "四", date: "05/14" },
  { short: "周五", compact: "五", date: "05/15" },
  { short: "周六", compact: "六", date: "05/16" },
  { short: "周日", compact: "日", date: "05/17" },
];

const CALL_TYPE_META = Object.freeze({
  incoming: { label: "呼入", arrow: "↙" },
  outgoing: { label: "呼出", arrow: "↗" },
  missed:   { label: "未接", arrow: "×" },
});

const FILTER_META = Object.freeze({
  all:      { label: "全部" },
  incoming: { label: "呼入" },
  outgoing: { label: "呼出" },
  missed:   { label: "未接" },
});

const FILTER_ORDER = ["all", "incoming", "outgoing", "missed"];

const VIEW_META = Object.freeze({
  day:  { label: "日视图" },
  week: { label: "周热力" },
});

const MEDIA_META = Object.freeze({
  voice: "语音",
  video: "视频",
});

// 默认一周通话数据集（全部使用通用团队与通道代号）
const DEFAULT_RECORDS = [
  // 周一 (0)
  { id: "c01", day: 0, start: "09:10", duration: 14, type: "incoming", media: "voice", contact: "研发组" },
  { id: "c02", day: 0, start: "10:30", duration: 32, type: "outgoing", media: "video", contact: "产品评审" },
  { id: "c03", day: 0, start: "11:48", duration: 0,  ring: 18, type: "missed", media: "voice", contact: "客户支持" },
  { id: "c04", day: 0, start: "14:05", duration: 24, type: "incoming", media: "video", contact: "设计同步" },
  { id: "c05", day: 0, start: "15:40", duration: 11, type: "outgoing", media: "voice", contact: "前端联调" },
  { id: "c06", day: 0, start: "17:15", duration: 28, type: "incoming", media: "video", contact: "架构复盘" },
  { id: "c07", day: 0, start: "19:30", duration: 6,  type: "outgoing", media: "voice", contact: "运维值班" },

  // 周二 (1)
  { id: "c08", day: 1, start: "09:25", duration: 19, type: "outgoing", media: "voice", contact: "数据通道" },
  { id: "c09", day: 1, start: "11:05", duration: 38, type: "incoming", media: "video", contact: "产品评审" },
  { id: "c10", day: 1, start: "13:50", duration: 8,  type: "incoming", media: "voice", contact: "质量验收" },
  { id: "c11", day: 1, start: "15:20", duration: 0,  ring: 24, type: "missed", media: "voice", contact: "供应链" },
  { id: "c12", day: 1, start: "16:40", duration: 26, type: "outgoing", media: "video", contact: "研发组" },
  { id: "c13", day: 1, start: "18:55", duration: 12, type: "incoming", media: "voice", contact: "安全巡检" },

  // 周三 (2)
  { id: "c14", day: 2, start: "08:50", duration: 10, type: "incoming", media: "voice", contact: "运维值班" },
  { id: "c15", day: 2, start: "10:00", duration: 42, type: "incoming", media: "video", contact: "架构复盘" },
  { id: "c16", day: 2, start: "11:35", duration: 9,  type: "outgoing", media: "voice", contact: "法务核对" },
  { id: "c17", day: 2, start: "14:15", duration: 21, type: "outgoing", media: "video", contact: "设计同步" },
  { id: "c18", day: 2, start: "14:52", duration: 16, type: "incoming", media: "voice", contact: "前端联调" },
  { id: "c19", day: 2, start: "16:20", duration: 0,  ring: 16, type: "missed", media: "video", contact: "商务对接" },
  { id: "c20", day: 2, start: "17:45", duration: 29, type: "outgoing", media: "video", contact: "版本发布" },
  { id: "c21", day: 2, start: "20:10", duration: 7,  type: "incoming", media: "voice", contact: "客户支持" },

  // 周四 (3) — 默认主展示日：节奏层次丰富、长短错落
  { id: "c22", day: 3, start: "08:45", duration: 9,  type: "incoming", media: "voice", contact: "运维值班" },
  { id: "c23", day: 3, start: "09:35", duration: 22, type: "outgoing", media: "video", contact: "研发组" },
  { id: "c24", day: 3, start: "10:25", duration: 44, type: "incoming", media: "video", contact: "产品评审" },
  { id: "c25", day: 3, start: "11:42", duration: 0,  ring: 22, type: "missed", media: "voice", contact: "客户支持" },
  { id: "c26", day: 3, start: "13:15", duration: 15, type: "outgoing", media: "voice", contact: "质量验收" },
  { id: "c27", day: 3, start: "14:10", duration: 34, type: "incoming", media: "video", contact: "设计同步" },
  { id: "c28", day: 3, start: "15:28", duration: 18, type: "outgoing", media: "voice", contact: "前端联调" },
  { id: "c29", day: 3, start: "16:30", duration: 0,  ring: 15, type: "missed", media: "voice", contact: "法务核对" },
  { id: "c30", day: 3, start: "17:12", duration: 31, type: "incoming", media: "video", contact: "版本发布" },
  { id: "c31", day: 3, start: "18:35", duration: 12, type: "outgoing", media: "voice", contact: "数据通道" },
  { id: "c32", day: 3, start: "19:48", duration: 19, type: "incoming", media: "voice", contact: "架构复盘" },
  { id: "c33", day: 3, start: "20:55", duration: 6,  type: "outgoing", media: "voice", contact: "安全巡检" },

  // 周五 (4)
  { id: "c34", day: 4, start: "09:20", duration: 16, type: "incoming", media: "voice", contact: "研发组" },
  { id: "c35", day: 4, start: "10:45", duration: 36, type: "outgoing", media: "video", contact: "版本发布" },
  { id: "c36", day: 4, start: "13:30", duration: 14, type: "incoming", media: "voice", contact: "商务对接" },
  { id: "c37", day: 4, start: "15:10", duration: 27, type: "incoming", media: "video", contact: "产品评审" },
  { id: "c38", day: 4, start: "16:45", duration: 0,  ring: 20, type: "missed", media: "voice", contact: "供应链" },
  { id: "c39", day: 4, start: "17:35", duration: 20, type: "outgoing", media: "voice", contact: "设计同步" },
  { id: "c40", day: 4, start: "19:05", duration: 8,  type: "outgoing", media: "voice", contact: "运维值班" },

  // 周六 (5)
  { id: "c41", day: 5, start: "10:40", duration: 11, type: "incoming", media: "voice", contact: "运维值班" },
  { id: "c42", day: 5, start: "15:15", duration: 0,  ring: 19, type: "missed", media: "voice", contact: "客户支持" },
  { id: "c43", day: 5, start: "16:20", duration: 15, type: "outgoing", media: "voice", contact: "客户支持" },

  // 周日 (6)
  { id: "c44", day: 6, start: "11:20", duration: 8,  type: "outgoing", media: "voice", contact: "版本发布" },
  { id: "c45", day: 6, start: "18:30", duration: 13, type: "incoming", media: "voice", contact: "安全巡检" },
];

function parseTimeToMin(str) {
  const m = String(str ?? "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return DAY_START_MIN;
  return Math.max(0, Math.min(23 * 60 + 59, Number(m[1]) * 60 + Number(m[2])));
}

function formatMinToTime(totalMin) {
  const clamped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m === 0) return "未接通";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${String(rem).padStart(2, "0")}m` : `${h}h`;
}

function formatCompactDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m === 0) return "—";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h${rem}m` : `${h}h`;
}

function normalizeRecord(raw, idx) {
  const type = Object.hasOwn(CALL_TYPE_META, raw?.type) ? raw.type : "incoming";
  const media = Object.hasOwn(MEDIA_META, raw?.media) ? raw.media : "voice";
  const day = Number.isInteger(raw?.day) && raw.day >= 0 && raw.day <= 6 ? raw.day : 3;
  const startMin = parseTimeToMin(raw?.start ?? "10:00");
  const duration = type === "missed" ? 0 : Math.max(1, Math.min(180, Math.round(Number(raw?.duration) || 5)));
  const ring = type === "missed" ? Math.max(5, Math.min(90, Math.round(Number(raw?.ring) || 20))) : 0;
  const contact = String(raw?.contact ?? "研发组").trim().slice(0, 24) || "研发组";
  const id = String(raw?.id ?? `call-${idx}`);
  return {
    id,
    day,
    startMin,
    endMin: startMin + duration,
    startLabel: formatMinToTime(startMin),
    endLabel: formatMinToTime(startMin + duration),
    duration,
    ring,
    type,
    media,
    contact,
  };
}

const STYLES = `
:host {
  --ct-bg: var(--dp-surface, #ffffff);
  --ct-subtle: var(--dp-surface-subtle, #f4f4f2);
  --ct-ink: var(--dp-ink, #17181a);
  --ct-muted: var(--dp-muted, #71717a);
  --ct-accent: var(--dp-accent, #2558e8);
  --ct-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --ct-radius: var(--dp-radius, 14px);
  --ct-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --ct-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  --ct-accent-soft: color-mix(in srgb, var(--ct-accent) 14%, transparent);
  --ct-accent-mid: color-mix(in srgb, var(--ct-accent) 44%, transparent);
  --ct-outgoing: color-mix(in srgb, var(--ct-ink) 74%, var(--ct-bg));
  --ct-outgoing-soft: color-mix(in srgb, var(--ct-ink) 12%, transparent);
  --ct-missed: #d44333;
  --ct-missed-soft: rgba(212, 67, 51, 0.12);
  --ct-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ct-spring: cubic-bezier(0.32, 1.16, 0.48, 1);
  display: block;
  width: min(620px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ct-font);
  color: var(--ct-ink);
  -webkit-font-smoothing: antialiased;
  container-type: inline-size;
}

:host([theme="dark"]) {
  --ct-bg: var(--dp-surface, #1a1b1f);
  --ct-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.068));
  --ct-ink: var(--dp-ink, #f2f2f0);
  --ct-muted: var(--dp-muted, #92928c);
  --ct-accent: var(--dp-accent, #5b8cff);
  --ct-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --ct-outgoing: color-mix(in srgb, var(--ct-ink) 70%, var(--ct-bg));
  --ct-missed: #f26d5b;
  --ct-missed-soft: rgba(242, 109, 91, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--ct-bg);
  border: 1px solid var(--ct-line);
  border-radius: var(--ct-radius);
  padding: 16px 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

/* 顶部标题与视图切换行 */
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.title-block {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--ct-ink);
}

.range-tag {
  font-family: var(--ct-mono);
  font-size: 11px;
  color: var(--ct-muted);
  font-variant-numeric: tabular-nums;
}

/* 分段视图切换器（日视图 / 周热力） */
.view-switch {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 2px;
  border-radius: 9px;
  background: var(--ct-subtle);
  border: 1px solid var(--ct-line);
}

.view-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: calc(50% - 2px);
  height: calc(100% - 4px);
  border-radius: 7px;
  background: var(--ct-bg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  transition: transform 240ms var(--ct-ease);
  pointer-events: none;
}

.view-switch[data-view="week"] .view-thumb {
  transform: translateX(100%);
}

.view-btn {
  position: relative;
  z-index: 1;
  border: 0;
  background: transparent;
  color: var(--ct-muted);
  font: 500 12px/1 var(--ct-font);
  padding: 6px 11px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 180ms var(--ct-ease);
}

.view-btn[aria-selected="true"] {
  color: var(--ct-ink);
  font-weight: 600;
}

.view-btn:focus-visible,
.filter-btn:focus-visible,
.day-btn:focus-visible,
.pulse-node:focus-visible,
.heat-cell:focus-visible,
.week-day-btn:focus-visible {
  outline: 2px solid var(--ct-accent);
  outline-offset: 2px;
}

/* 顶栏平稳读数条（悬停 / 遍历节点时零抖动切换） */
.readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 50px;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--ct-subtle);
  border: 1px solid var(--ct-line);
  font-variant-numeric: tabular-nums;
  transition: border-color 180ms var(--ct-ease), background-color 180ms var(--ct-ease);
}

.readout[data-pinned="true"] {
  border-color: color-mix(in srgb, var(--ct-accent) 42%, var(--ct-line));
}

.readout-main {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  flex: 1 1 auto;
}

.type-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 3px 7px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  flex: 0 0 auto;
  background: var(--ct-bg);
  color: var(--ct-ink);
  border: 1px solid var(--ct-line);
  transition: background-color 160ms var(--ct-ease), color 160ms var(--ct-ease), border-color 160ms var(--ct-ease);
}

.type-badge[data-tone="incoming"] {
  background: var(--ct-accent-soft);
  color: var(--ct-accent);
  border-color: color-mix(in srgb, var(--ct-accent) 26%, transparent);
}

.type-badge[data-tone="outgoing"] {
  background: var(--ct-outgoing-soft);
  color: var(--ct-ink);
  border-color: var(--ct-line);
}

.type-badge[data-tone="missed"] {
  background: var(--ct-missed-soft);
  color: var(--ct-missed);
  border-color: color-mix(in srgb, var(--ct-missed) 28%, transparent);
}

.readout-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.readout-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 650;
  color: var(--ct-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-pill {
  font-size: 10.5px;
  font-weight: 500;
  padding: 1px 5px;
  border-radius: 4px;
  color: var(--ct-muted);
  background: var(--ct-bg);
  border: 1px solid var(--ct-line);
}

.readout-sub {
  font-size: 11.5px;
  color: var(--ct-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.readout-metrics {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex: 0 0 auto;
  text-align: right;
}

.metric-pair {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
}

.metric-val {
  font-family: var(--ct-mono);
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ct-ink);
  line-height: 1.2;
}

.metric-val[data-tone="missed"] {
  color: var(--ct-missed);
}

.metric-key {
  font-family: var(--ct-mono);
  font-size: 10.5px;
  color: var(--ct-muted);
  line-height: 1.2;
}

/* 筛选条 + 日期选择 */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.filters {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ct-muted);
  font: 500 12px/1 var(--ct-font);
  padding: 5px 9px;
  border-radius: 7px;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: background-color 160ms var(--ct-ease), color 160ms var(--ct-ease), border-color 160ms var(--ct-ease), transform 120ms var(--ct-ease);
}

.filter-btn:active {
  transform: scale(0.97);
}

.filter-btn[aria-checked="true"] {
  background: var(--ct-subtle);
  color: var(--ct-ink);
  border-color: var(--ct-line);
  font-weight: 600;
}

.filter-btn[data-filter="incoming"][aria-checked="true"] {
  background: var(--ct-accent-soft);
  color: var(--ct-accent);
  border-color: color-mix(in srgb, var(--ct-accent) 28%, transparent);
}

.filter-btn[data-filter="missed"][aria-checked="true"] {
  background: var(--ct-missed-soft);
  color: var(--ct-missed);
  border-color: color-mix(in srgb, var(--ct-missed) 28%, transparent);
}

.filter-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex: 0 0 auto;
}

.filter-dot.incoming { background: var(--ct-accent); }
.filter-dot.outgoing { background: var(--ct-outgoing); }
.filter-dot.missed   { border: 1.5px solid var(--ct-missed); background: transparent; }

.filter-count {
  font-family: var(--ct-mono);
  font-size: 11px;
  opacity: 0.78;
}

/* 星期快速切日条（仅日视图展示） */
.day-strip {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.day-strip[hidden] {
  display: none;
}

.day-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 5px 4px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ct-muted);
  font: 500 11.5px/1.1 var(--ct-font);
  cursor: pointer;
  transition: background-color 160ms var(--ct-ease), color 160ms var(--ct-ease), border-color 160ms var(--ct-ease);
}

.day-btn[aria-pressed="true"] {
  background: var(--ct-subtle);
  border-color: var(--ct-line);
  color: var(--ct-ink);
  font-weight: 650;
}

.day-mini-bar {
  width: 16px;
  height: 2.5px;
  border-radius: 999px;
  background: var(--ct-line);
  overflow: hidden;
}

.day-mini-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--ct-muted);
  transition: width 220ms var(--ct-ease), background-color 180ms var(--ct-ease);
}

.day-btn[aria-pressed="true"] .day-mini-fill {
  background: var(--ct-accent);
}

/* 主视区容器 */
.stage-panel[hidden] {
  display: none;
}

/* ================= 日视图：精密脉冲节奏条 ================= */
.day-viz {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 2px;
}

.pulse-canvas {
  position: relative;
  height: 152px;
  border-radius: 10px;
  background:
    linear-gradient(180deg, transparent 0%, transparent 99%, var(--ct-line) 100%);
  padding: 16px 6px 0;
  isolation: isolate;
}

/* 背景小时辅助刻线 */
.grid-lines {
  position: absolute;
  inset: 12px 6px 0;
  pointer-events: none;
}

.grid-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--ct-line);
  opacity: 0.48;
}

.grid-line.minor {
  top: auto;
  height: 6px;
  opacity: 0.55;
}

/* 活动准星引导线 */
.scrub-line {
  position: absolute;
  top: 8px;
  bottom: 0;
  width: 1px;
  background: var(--ct-accent);
  opacity: 0;
  pointer-events: none;
  transform: translateX(-0.5px);
  transition: left 180ms var(--ct-ease), opacity 140ms var(--ct-ease);
  z-index: 1;
}

.scrub-line[data-visible="true"] {
  opacity: 0.45;
}

/* 脉冲节点轨道 */
.pulse-track {
  position: relative;
  width: 100%;
  height: 100%;
  z-index: 2;
}

.pulse-node {
  position: absolute;
  bottom: 0;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  min-width: 12px;
  transform: translateX(-50%);
  transition: opacity 180ms var(--ct-ease), transform 180ms var(--ct-ease);
}

.pulse-node::before {
  content: "";
  position: absolute;
  inset: 0 -4px;
}

.pulse-track[data-dimmed="true"] .pulse-node:not([data-active="true"]):not([data-muted="true"]) {
  opacity: 0.34;
}

.pulse-node[data-active="true"] {
  z-index: 6;
}

.pulse-node[data-muted="true"] {
  opacity: 0.16;
  pointer-events: none;
  z-index: 1;
}

.video-pip {
  width: 4px;
  height: 4px;
  border-radius: 1px;
  transform: rotate(45deg);
  margin-bottom: 4px;
  border: 1.25px solid var(--ct-accent);
  background: var(--ct-bg);
  flex: 0 0 auto;
  transition: transform 180ms var(--ct-ease), opacity 160ms var(--ct-ease);
}

.pulse-node[data-type="outgoing"] .video-pip {
  border-color: var(--ct-outgoing);
}

.pulse-node[data-type="missed"] .video-pip {
  border-color: var(--ct-missed);
}

.missed-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--ct-missed);
  margin-bottom: 4px;
  flex: 0 0 auto;
}

.pulse-stem {
  width: var(--bar-w, 8px);
  height: var(--bar-h, 40%);
  min-height: 10px;
  border-radius: 3px 3px 1.5px 1.5px;
  position: relative;
  transform-origin: bottom center;
  transition: height 280ms var(--ct-spring), transform 180ms var(--ct-ease), box-shadow 180ms var(--ct-ease), opacity 180ms var(--ct-ease);
}

/* 呼入：实心强调色 + 精密垂直纹 */
.pulse-node[data-type="incoming"] .pulse-stem {
  background:
    repeating-linear-gradient(
      90deg,
      transparent 0 2px,
      color-mix(in srgb, var(--ct-bg) 22%, transparent) 2px 3px
    ),
    var(--ct-accent);
}

/* 呼出：克制墨色阶 + 顶部实心端帽区分形态 */
.pulse-node[data-type="outgoing"] .pulse-stem {
  background:
    repeating-linear-gradient(
      90deg,
      transparent 0 2px,
      color-mix(in srgb, var(--ct-bg) 20%, transparent) 2px 3px
    ),
    var(--ct-outgoing);
  box-shadow: inset 0 2.5px 0 color-mix(in srgb, var(--ct-ink) 95%, transparent);
}

/* 未接：镂空虚线脉冲框，无色盲歧义 */
.pulse-node[data-type="missed"] .pulse-stem {
  background: var(--ct-missed-soft);
  border: 1.5px dashed var(--ct-missed);
  border-bottom-style: solid;
}

.pulse-node[data-muted="true"] .pulse-stem {
  height: 6px !important;
  min-height: 6px;
}

.pulse-node[data-muted="true"] .video-pip,
.pulse-node[data-muted="true"] .missed-dot {
  opacity: 0;
}

.pulse-node[data-active="true"] .pulse-stem {
  transform: scaleY(1.06) scaleX(1.08);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ct-accent) 32%, transparent);
}

.pulse-node[data-type="missed"][data-active="true"] .pulse-stem {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ct-missed) 34%, transparent);
}

.pulse-node[data-active="true"] .video-pip {
  transform: rotate(45deg) scale(1.22);
}

.axis-row {
  display: flex;
  justify-content: space-between;
  padding: 0 4px;
  font-family: var(--ct-mono);
  font-size: 10.5px;
  color: var(--ct-muted);
  font-variant-numeric: tabular-nums;
}

.axis-tick.desktop-only {
  display: inline;
}

/* ================= 周热力矩阵 ================= */
.week-viz {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.week-head {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 42px;
  align-items: center;
  gap: 8px;
}

.week-hours {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 3px;
  font-family: var(--ct-mono);
  font-size: 10px;
  color: var(--ct-muted);
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.week-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.week-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 42px;
  align-items: center;
  gap: 8px;
}

.week-day-btn {
  border: 0;
  background: transparent;
  padding: 2px 0;
  text-align: left;
  font: 500 11.5px/1.2 var(--ct-font);
  color: var(--ct-muted);
  cursor: pointer;
  border-radius: 4px;
  transition: color 150ms var(--ct-ease);
}

.week-day-btn[data-current="true"] {
  color: var(--ct-ink);
  font-weight: 650;
}

.week-cells {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 3px;
}

.heat-cell {
  position: relative;
  height: 20px;
  border-radius: 4px;
  border: 1px solid transparent;
  padding: 0;
  background: var(--ct-subtle);
  cursor: default;
  transition: transform 160ms var(--ct-ease), opacity 160ms var(--ct-ease), border-color 160ms var(--ct-ease), background-color 180ms var(--ct-ease);
}

.heat-cell[data-empty="false"] {
  cursor: pointer;
}

/* 呼入主导色阶 */
.heat-cell[data-tone="incoming"][data-level="1"] { background: color-mix(in srgb, var(--ct-accent) 24%, var(--ct-subtle)); }
.heat-cell[data-tone="incoming"][data-level="2"] { background: color-mix(in srgb, var(--ct-accent) 46%, var(--ct-subtle)); }
.heat-cell[data-tone="incoming"][data-level="3"] { background: color-mix(in srgb, var(--ct-accent) 72%, var(--ct-subtle)); }
.heat-cell[data-tone="incoming"][data-level="4"] { background: var(--ct-accent); }

/* 呼出主导色阶 */
.heat-cell[data-tone="outgoing"][data-level="1"] { background: color-mix(in srgb, var(--ct-ink) 18%, var(--ct-subtle)); }
.heat-cell[data-tone="outgoing"][data-level="2"] { background: color-mix(in srgb, var(--ct-ink) 36%, var(--ct-subtle)); }
.heat-cell[data-tone="outgoing"][data-level="3"] { background: color-mix(in srgb, var(--ct-ink) 56%, var(--ct-subtle)); }
.heat-cell[data-tone="outgoing"][data-level="4"] { background: var(--ct-outgoing); }

/* 未接单独格子 */
.heat-cell[data-tone="missed"] {
  background: var(--ct-missed-soft);
  border: 1px dashed var(--ct-missed);
}

/* 若混有未接通话，右上角点亮克制提示点 */
.heat-cell[data-has-missed="true"]:not([data-tone="missed"])::after {
  content: "";
  position: absolute;
  top: 2px;
  right: 2px;
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: var(--ct-missed);
}

.heat-cell[data-active="true"] {
  transform: scale(1.12);
  border-color: var(--ct-ink);
  z-index: 3;
}

.week-total {
  font-family: var(--ct-mono);
  font-size: 10.5px;
  color: var(--ct-muted);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* 底部图例与操作提示 */
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ct-line);
  font-size: 11px;
  color: var(--ct-muted);
}

.legend {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.swatch {
  display: inline-block;
  width: 8px;
  height: 10px;
  border-radius: 2px;
}

.swatch.incoming { background: var(--ct-accent); }
.swatch.outgoing { background: var(--ct-outgoing); box-shadow: inset 0 2px 0 var(--ct-ink); }
.swatch.missed   { background: var(--ct-missed-soft); border: 1.5px dashed var(--ct-missed); }
.swatch.video    { width: 6px; height: 6px; border-radius: 1px; transform: rotate(45deg); border: 1.3px solid var(--ct-accent); background: transparent; }

.hint {
  font-family: var(--ct-mono);
  font-size: 10.5px;
  color: var(--ct-muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* 仅精确指针设备启用悬停态 */
@media (hover: hover) and (pointer: fine) {
  .view-btn:hover { color: var(--ct-ink); }
  .filter-btn:hover { background: var(--ct-subtle); color: var(--ct-ink); }
  .day-btn:hover { background: var(--ct-subtle); color: var(--ct-ink); }
  .week-day-btn:hover { color: var(--ct-ink); }
  .pulse-node:hover .pulse-stem { transform: scaleY(1.06) scaleX(1.08); }
  .heat-cell[data-empty="false"]:hover { transform: scale(1.1); border-color: var(--ct-ink); z-index: 3; }
}

/* 窄容器自适应（366px 移动视口零溢出） */
@container (max-width: 440px) {
  .card { padding: 13px 12px 12px; gap: 10px; }
  .readout { flex-direction: column; align-items: stretch; gap: 6px; min-height: 70px; padding: 8px 10px; }
  .readout-metrics { justify-content: space-between; width: 100%; border-top: 1px solid var(--ct-line); padding-top: 5px; }
  .metric-pair { align-items: baseline; flex-direction: row; gap: 6px; }
  .pulse-stem { width: max(5px, calc(var(--bar-w, 8px) * 0.78)); }
  .axis-tick.desktop-only { display: none; }
  .week-head, .week-row { grid-template-columns: 30px minmax(0, 1fr) 36px; gap: 5px; }
  .week-cells, .week-hours { gap: 2px; }
  .heat-cell { height: 18px; border-radius: 3px; }
  .hint { display: none; }
}

/* 减弱动效 */
@media (prefers-reduced-motion: reduce) {
  .view-thumb, .view-btn, .readout, .type-badge, .filter-btn, .day-btn,
  .day-mini-fill, .scrub-line, .pulse-node, .pulse-stem, .video-pip, .heat-cell {
    transition-duration: 1ms !important;
    animation: none !important;
  }
}

:host([reduced-motion]) .view-thumb,
:host([reduced-motion]) .view-btn,
:host([reduced-motion]) .readout,
:host([reduced-motion]) .type-badge,
:host([reduced-motion]) .filter-btn,
:host([reduced-motion]) .day-btn,
:host([reduced-motion]) .day-mini-fill,
:host([reduced-motion]) .scrub-line,
:host([reduced-motion]) .pulse-node,
:host([reduced-motion]) .pulse-stem,
:host([reduced-motion]) .video-pip,
:host([reduced-motion]) .heat-cell {
  transition-duration: 1ms !important;
  animation: none !important;
}
`;

export class DpCallTimelineViz extends HTMLElement {
  static observedAttributes = ["view", "filter", "day", "title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._records = DEFAULT_RECORDS.map(normalizeRecord);
    this._view = "day";
    this._filter = "all";
    this._day = 3;
    this._hoverId = null;
    this._pinnedId = null;
    this._hoverSlot = null; // { day, hour }
    this._ac = null;
    this._rafId = 0;

    this._buildDom();
  }

  _buildDom() {
    const root = this.shadowRoot;
    root.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const card = document.createElement("section");
    card.className = "card";
    card.setAttribute("part", "surface");
    card.setAttribute("aria-label", "通话记录可视化时间线");

    // 1. 头部
    const head = document.createElement("div");
    head.className = "head";

    const titleBlock = document.createElement("div");
    titleBlock.className = "title-block";
    this._titleEl = document.createElement("h3");
    this._titleEl.className = "title";
    this._rangeEl = document.createElement("span");
    this._rangeEl.className = "range-tag";
    titleBlock.append(this._titleEl, this._rangeEl);

    this._viewSwitchEl = document.createElement("div");
    this._viewSwitchEl.className = "view-switch";
    this._viewSwitchEl.setAttribute("role", "tablist");
    this._viewSwitchEl.setAttribute("aria-label", "视图模式");

    const thumb = document.createElement("span");
    thumb.className = "view-thumb";
    thumb.setAttribute("aria-hidden", "true");
    this._viewSwitchEl.appendChild(thumb);

    this._viewBtns = {};
    for (const key of ["day", "week"]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "view-btn";
      btn.dataset.view = key;
      btn.setAttribute("role", "tab");
      btn.textContent = VIEW_META[key].label;
      this._viewBtns[key] = btn;
      this._viewSwitchEl.appendChild(btn);
    }

    head.append(titleBlock, this._viewSwitchEl);

    // 2. 顶栏平稳读数条
    this._readoutEl = document.createElement("div");
    this._readoutEl.className = "readout";

    const readoutMain = document.createElement("div");
    readoutMain.className = "readout-main";
    this._badgeEl = document.createElement("span");
    this._badgeEl.className = "type-badge";

    const readoutText = document.createElement("div");
    readoutText.className = "readout-text";
    this._readoutPrimaryEl = document.createElement("div");
    this._readoutPrimaryEl.className = "readout-primary";
    this._readoutNameEl = document.createElement("span");
    this._readoutMediaEl = document.createElement("span");
    this._readoutMediaEl.className = "media-pill";
    this._readoutPrimaryEl.append(this._readoutNameEl, this._readoutMediaEl);

    this._readoutSubEl = document.createElement("div");
    this._readoutSubEl.className = "readout-sub";
    readoutText.append(this._readoutPrimaryEl, this._readoutSubEl);
    readoutMain.append(this._badgeEl, readoutText);

    const readoutMetrics = document.createElement("div");
    readoutMetrics.className = "readout-metrics";

    const durPair = document.createElement("div");
    durPair.className = "metric-pair";
    this._metricDurVal = document.createElement("span");
    this._metricDurVal.className = "metric-val";
    this._metricDurKey = document.createElement("span");
    this._metricDurKey.className = "metric-key";
    durPair.append(this._metricDurVal, this._metricDurKey);

    const timePair = document.createElement("div");
    timePair.className = "metric-pair";
    this._metricTimeVal = document.createElement("span");
    this._metricTimeVal.className = "metric-val";
    this._metricTimeKey = document.createElement("span");
    this._metricTimeKey.className = "metric-key";
    timePair.append(this._metricTimeVal, this._metricTimeKey);

    readoutMetrics.append(durPair, timePair);
    this._readoutEl.append(readoutMain, readoutMetrics);

    // 3. 筛选条
    const toolbar = document.createElement("div");
    toolbar.className = "toolbar";

    this._filtersEl = document.createElement("div");
    this._filtersEl.className = "filters";
    this._filtersEl.setAttribute("role", "radiogroup");
    this._filtersEl.setAttribute("aria-label", "通话类型筛选");

    this._filterBtns = {};
    this._filterCountEls = {};
    for (const key of FILTER_ORDER) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      btn.dataset.filter = key;
      btn.setAttribute("role", "radio");
      if (key !== "all") {
        const dot = document.createElement("span");
        dot.className = `filter-dot ${key}`;
        dot.setAttribute("aria-hidden", "true");
        btn.appendChild(dot);
      }
      const lbl = document.createElement("span");
      lbl.textContent = FILTER_META[key].label;
      const cnt = document.createElement("span");
      cnt.className = "filter-count";
      btn.append(lbl, cnt);
      this._filterBtns[key] = btn;
      this._filterCountEls[key] = cnt;
      this._filtersEl.appendChild(btn);
    }

    toolbar.appendChild(this._filtersEl);

    // 4. 星期快速切日条（日视图）
    this._dayStripEl = document.createElement("div");
    this._dayStripEl.className = "day-strip";
    this._dayStripEl.setAttribute("role", "group");
    this._dayStripEl.setAttribute("aria-label", "选择星期");
    this._dayBtns = [];
    this._dayMiniFills = [];
    for (let d = 0; d < 7; d++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day-btn";
      btn.dataset.day = String(d);
      const label = document.createElement("span");
      label.textContent = DAY_META[d].short;
      const bar = document.createElement("span");
      bar.className = "day-mini-bar";
      bar.setAttribute("data-dp-clip-ok", "1");
      bar.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.className = "day-mini-fill";
      bar.appendChild(fill);
      btn.append(label, bar);
      this._dayBtns.push(btn);
      this._dayMiniFills.push(fill);
      this._dayStripEl.appendChild(btn);
    }

    // 5. 日视图画布
    this._dayPanelEl = document.createElement("div");
    this._dayPanelEl.className = "stage-panel day-viz";
    this._dayPanelEl.setAttribute("role", "tabpanel");

    const canvas = document.createElement("div");
    canvas.className = "pulse-canvas";

    const gridLines = document.createElement("div");
    gridLines.className = "grid-lines";
    gridLines.setAttribute("aria-hidden", "true");
    for (let h = 8; h <= 22; h++) {
      const pct = ((h * 60 - DAY_START_MIN) / DAY_SPAN_MIN) * 100;
      const line = document.createElement("span");
      line.className = h % 2 === 0 ? "grid-line" : "grid-line minor";
      line.style.left = `${pct}%`;
      gridLines.appendChild(line);
    }

    this._scrubLineEl = document.createElement("div");
    this._scrubLineEl.className = "scrub-line";
    this._scrubLineEl.setAttribute("aria-hidden", "true");

    this._pulseTrackEl = document.createElement("div");
    this._pulseTrackEl.className = "pulse-track";
    this._pulseTrackEl.setAttribute("role", "listbox");
    this._pulseTrackEl.setAttribute("aria-label", "当日通话脉冲节点");

    canvas.append(gridLines, this._scrubLineEl, this._pulseTrackEl);

    const axisRow = document.createElement("div");
    axisRow.className = "axis-row";
    axisRow.setAttribute("aria-hidden", "true");
    const axisTicks = [
      { label: "08:00", always: true },
      { label: "10:00", always: false },
      { label: "12:00", always: true },
      { label: "14:00", always: false },
      { label: "16:00", always: true },
      { label: "18:00", always: false },
      { label: "20:00", always: true },
      { label: "22:00", always: true },
    ];
    for (const t of axisTicks) {
      const span = document.createElement("span");
      span.className = t.always ? "axis-tick" : "axis-tick desktop-only";
      span.textContent = t.label;
      axisRow.appendChild(span);
    }

    this._dayPanelEl.append(canvas, axisRow);

    // 6. 周热力面板
    this._weekPanelEl = document.createElement("div");
    this._weekPanelEl.className = "stage-panel week-viz";
    this._weekPanelEl.setAttribute("role", "tabpanel");

    const weekHead = document.createElement("div");
    weekHead.className = "week-head";
    const sp1 = document.createElement("span");
    const hoursRow = document.createElement("div");
    hoursRow.className = "week-hours";
    hoursRow.setAttribute("aria-hidden", "true");
    for (const h of WEEK_HOURS) {
      const cell = document.createElement("span");
      cell.textContent = h % 2 === 0 ? String(h).padStart(2, "0") : "";
      hoursRow.appendChild(cell);
    }
    const sp2 = document.createElement("span");
    weekHead.append(sp1, hoursRow, sp2);

    this._weekRowsEl = document.createElement("div");
    this._weekRowsEl.className = "week-rows";
    this._weekRowsEl.setAttribute("role", "grid");
    this._weekRowsEl.setAttribute("aria-label", "近七日每小时通话热力矩阵");

    this._weekPanelEl.append(weekHead, this._weekRowsEl);

    // 7. 底部图例
    const foot = document.createElement("div");
    foot.className = "foot";
    const legend = document.createElement("div");
    legend.className = "legend";
    const legendDefs = [
      ["incoming", "呼入"],
      ["outgoing", "呼出"],
      ["missed", "未接"],
      ["video", "视频"],
    ];
    for (const [cls, text] of legendDefs) {
      const item = document.createElement("span");
      item.className = "legend-item";
      const sw = document.createElement("span");
      sw.className = `swatch ${cls}`;
      sw.setAttribute("aria-hidden", "true");
      const tx = document.createElement("span");
      tx.textContent = text;
      item.append(sw, tx);
      legend.appendChild(item);
    }
    this._hintEl = document.createElement("span");
    this._hintEl.className = "hint";
    this._hintEl.textContent = "← → 遍历 · Enter 锁定";
    foot.append(legend, this._hintEl);

    // 8. 读屏播报
    this._liveEl = document.createElement("div");
    this._liveEl.className = "sr-only";
    this._liveEl.setAttribute("aria-live", "polite");
    this._liveEl.setAttribute("aria-atomic", "true");

    card.append(
      head,
      this._readoutEl,
      toolbar,
      this._dayStripEl,
      this._dayPanelEl,
      this._weekPanelEl,
      foot,
      this._liveEl
    );
    root.appendChild(card);
  }

  connectedCallback() {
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
    this._hoverId = null;
    this._hoverSlot = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "view" && Object.hasOwn(VIEW_META, newVal)) {
      this._view = newVal;
      this._hoverId = null;
      this._hoverSlot = null;
    } else if (name === "filter" && Object.hasOwn(FILTER_META, newVal)) {
      this._filter = newVal;
      if (this._pinnedId && !this._matchesFilter(this._findById(this._pinnedId))) {
        this._pinnedId = null;
      }
    } else if (name === "day") {
      const n = Number(newVal);
      if (Number.isInteger(n) && n >= 0 && n <= 6) {
        this._day = n;
        this._pinnedId = null;
        this._hoverId = null;
      }
    }
    if (this.isConnected) this._renderAll();
  }

  _syncFromAttributes() {
    const v = this.getAttribute("view");
    if (Object.hasOwn(VIEW_META, v)) this._view = v;
    const f = this.getAttribute("filter");
    if (Object.hasOwn(FILTER_META, f)) this._filter = f;
    const d = Number(this.getAttribute("day"));
    if (this.hasAttribute("day") && Number.isInteger(d) && d >= 0 && d <= 6) this._day = d;
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const sig = { signal: this._ac.signal };

    // 视图切换
    this._viewSwitchEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".view-btn");
      if (!btn || !Object.hasOwn(VIEW_META, btn.dataset.view)) return;
      this.setView(btn.dataset.view);
    }, sig);

    // 筛选切换
    this._filtersEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn || !Object.hasOwn(FILTER_META, btn.dataset.filter)) return;
      this.setFilter(btn.dataset.filter);
    }, sig);

    this._filtersEl.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const idx = FILTER_ORDER.indexOf(this._filter);
      const next = FILTER_ORDER[(idx + (e.key === "ArrowRight" ? 1 : -1) + FILTER_ORDER.length) % FILTER_ORDER.length];
      this.setFilter(next);
      this._filterBtns[next]?.focus();
    }, sig);

    // 星期条切日
    this._dayStripEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".day-btn");
      if (!btn) return;
      const d = Number(btn.dataset.day);
      if (Number.isInteger(d) && d >= 0 && d <= 6) this.selectDay(d);
    }, sig);

    // 日视图交互（悬停、点击锁定、键盘遍历）
    this._pulseTrackEl.addEventListener("pointerover", (e) => {
      const node = e.target.closest(".pulse-node");
      if (!node || node.dataset.muted === "true") return;
      this._setHoverCall(node.dataset.id);
    }, sig);

    this._pulseTrackEl.addEventListener("pointerleave", () => {
      if (this._hoverId !== null) {
        this._hoverId = null;
        this._syncDayHighlight();
        this._renderReadout();
      }
    }, sig);

    this._pulseTrackEl.addEventListener("focusin", (e) => {
      const node = e.target.closest(".pulse-node");
      if (!node || node.dataset.muted === "true") return;
      this._setHoverCall(node.dataset.id);
    }, sig);

    this._pulseTrackEl.addEventListener("focusout", (e) => {
      if (!this._pulseTrackEl.contains(e.relatedTarget)) {
        this._hoverId = null;
        this._syncDayHighlight();
        this._renderReadout();
      }
    }, sig);

    this._pulseTrackEl.addEventListener("click", (e) => {
      const node = e.target.closest(".pulse-node");
      if (!node || node.dataset.muted === "true") return;
      const id = node.dataset.id;
      this._pinnedId = this._pinnedId === id ? null : id;
      const rec = this._findById(id);
      this._syncDayHighlight();
      this._renderReadout();
      if (rec) {
        this._announce(`${this._pinnedId ? "已锁定" : "已取消锁定"}：${rec.contact}，${formatDuration(rec.duration)}`);
        this.dispatchEvent(new CustomEvent("dp-select", {
          bubbles: true,
          composed: true,
          detail: { call: { ...rec }, pinned: Boolean(this._pinnedId) },
        }));
      }
    }, sig);

    this._pulseTrackEl.addEventListener("keydown", (e) => {
      const activeBtns = [...this._pulseTrackEl.querySelectorAll('.pulse-node[data-muted="false"]')];
      if (!activeBtns.length) return;
      const current = e.target.closest(".pulse-node");
      let idx = activeBtns.indexOf(current);
      if (e.key === "ArrowRight") {
        e.preventDefault();
        idx = idx < 0 ? 0 : (idx + 1) % activeBtns.length;
        this._focusPulseButton(activeBtns, idx);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        idx = idx < 0 ? activeBtns.length - 1 : (idx - 1 + activeBtns.length) % activeBtns.length;
        this._focusPulseButton(activeBtns, idx);
      } else if (e.key === "Home") {
        e.preventDefault();
        this._focusPulseButton(activeBtns, 0);
      } else if (e.key === "End") {
        e.preventDefault();
        this._focusPulseButton(activeBtns, activeBtns.length - 1);
      } else if (e.key === "Escape" && this._pinnedId) {
        e.preventDefault();
        this.clearPin();
      }
    }, sig);

    // 周热力交互
    this._weekRowsEl.addEventListener("pointerover", (e) => {
      const cell = e.target.closest('.heat-cell[data-empty="false"]');
      if (!cell) return;
      this._setHoverSlot(Number(cell.dataset.day), Number(cell.dataset.hour));
    }, sig);

    this._weekRowsEl.addEventListener("pointerleave", () => {
      if (this._hoverSlot) {
        this._hoverSlot = null;
        this._syncWeekHighlight();
        this._renderReadout();
      }
    }, sig);

    this._weekRowsEl.addEventListener("focusin", (e) => {
      const cell = e.target.closest('.heat-cell[data-empty="false"]');
      if (!cell) return;
      this._setHoverSlot(Number(cell.dataset.day), Number(cell.dataset.hour));
    }, sig);

    this._weekRowsEl.addEventListener("focusout", (e) => {
      if (!this._weekRowsEl.contains(e.relatedTarget)) {
        this._hoverSlot = null;
        this._syncWeekHighlight();
        this._renderReadout();
      }
    }, sig);

    this._weekRowsEl.addEventListener("click", (e) => {
      const dayBtn = e.target.closest(".week-day-btn");
      if (dayBtn) {
        const d = Number(dayBtn.dataset.day);
        if (Number.isInteger(d) && d >= 0 && d <= 6) {
          this._day = d;
          this._pinnedId = null;
          this.setView("day");
        }
        return;
      }
      const cell = e.target.closest('.heat-cell[data-empty="false"]');
      if (!cell) return;
      const d = Number(cell.dataset.day);
      const h = Number(cell.dataset.hour);
      const slotCalls = this._getSlotCalls(d, h);
      this._day = d;
      this._pinnedId = slotCalls[0]?.id ?? null;
      this.setView("day");
      if (slotCalls[0]) {
        this.dispatchEvent(new CustomEvent("dp-select", {
          bubbles: true,
          composed: true,
          detail: { call: { ...slotCalls[0] }, pinned: true },
        }));
      }
    }, sig);

    this._weekRowsEl.addEventListener("keydown", (e) => {
      const cell = e.target.closest('.heat-cell[data-empty="false"]');
      if (!cell) return;
      const cells = [...this._weekRowsEl.querySelectorAll('.heat-cell[data-empty="false"]')];
      const idx = cells.indexOf(cell);
      if (idx < 0) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        this._focusHeatCell(cells, (idx + 1) % cells.length);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this._focusHeatCell(cells, (idx - 1 + cells.length) % cells.length);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const curDay = Number(cell.dataset.day);
        const curHour = Number(cell.dataset.hour);
        const dir = e.key === "ArrowDown" ? 1 : -1;
        for (let step = 1; step <= 7; step++) {
          const targetDay = (curDay + dir * step + 7) % 7;
          const rowCells = cells.filter((c) => Number(c.dataset.day) === targetDay);
          if (rowCells.length) {
            rowCells.sort((a, b) => Math.abs(Number(a.dataset.hour) - curHour) - Math.abs(Number(b.dataset.hour) - curHour));
            this._focusHeatCell(cells, cells.indexOf(rowCells[0]));
            break;
          }
        }
      }
    }, sig);
  }

  _focusPulseButton(activeBtns, targetIdx) {
    activeBtns.forEach((b, i) => { b.tabIndex = i === targetIdx ? 0 : -1; });
    const target = activeBtns[targetIdx];
    if (target) {
      target.focus();
      this._setHoverCall(target.dataset.id);
    }
  }

  _focusHeatCell(cells, targetIdx) {
    cells.forEach((c, i) => { c.tabIndex = i === targetIdx ? 0 : -1; });
    const target = cells[targetIdx];
    if (target) {
      target.focus();
      this._setHoverSlot(Number(target.dataset.day), Number(target.dataset.hour));
    }
  }

  // ---------- 公共属性与方法 ----------

  get records() {
    return this._records.map((r) => ({ ...r }));
  }

  set records(list) {
    this._records = Array.isArray(list) && list.length
      ? list.map(normalizeRecord)
      : DEFAULT_RECORDS.map(normalizeRecord);
    this._hoverId = null;
    this._pinnedId = null;
    this._hoverSlot = null;
    if (this.isConnected) this._renderAll();
  }

  setView(view) {
    if (!Object.hasOwn(VIEW_META, view) || this._view === view) return;
    this._view = view;
    this._hoverId = null;
    this._hoverSlot = null;
    if (this.getAttribute("view") !== view) this.setAttribute("view", view);
    this._renderAll();
    this._announce(`已切换至${VIEW_META[view].label}`);
    this.dispatchEvent(new CustomEvent("dp-view-change", {
      bubbles: true,
      composed: true,
      detail: { view: this._view, dayIndex: this._day },
    }));
  }

  setFilter(filter) {
    if (!Object.hasOwn(FILTER_META, filter) || this._filter === filter) return;
    this._filter = filter;
    if (this._pinnedId && !this._matchesFilter(this._findById(this._pinnedId))) {
      this._pinnedId = null;
    }
    this._hoverId = null;
    this._hoverSlot = null;
    if (this.getAttribute("filter") !== filter) this.setAttribute("filter", filter);
    this._renderAll();
    const count = this._scopeRecords().filter((r) => this._matchesFilter(r)).length;
    this._announce(`筛选${FILTER_META[filter].label}，共 ${count} 条通话`);
    this.dispatchEvent(new CustomEvent("dp-filter-change", {
      bubbles: true,
      composed: true,
      detail: { filter: this._filter, count },
    }));
  }

  selectDay(dayIndex) {
    const d = Number(dayIndex);
    if (!Number.isInteger(d) || d < 0 || d > 6) return;
    this._day = d;
    this._pinnedId = null;
    this._hoverId = null;
    if (this.getAttribute("day") !== String(d)) this.setAttribute("day", String(d));
    this._renderAll();
    this._announce(`已切换至${DAY_META[d].short} ${DAY_META[d].date}`);
    this.dispatchEvent(new CustomEvent("dp-view-change", {
      bubbles: true,
      composed: true,
      detail: { view: this._view, dayIndex: this._day },
    }));
  }

  focusCall(id) {
    const rec = this._findById(id);
    if (!rec) return;
    this._day = rec.day;
    this._view = "day";
    if (!this._matchesFilter(rec)) this._filter = "all";
    this._pinnedId = rec.id;
    this._renderAll();
    this.dispatchEvent(new CustomEvent("dp-select", {
      bubbles: true,
      composed: true,
      detail: { call: { ...rec }, pinned: true },
    }));
  }

  clearPin() {
    this._pinnedId = null;
    this._hoverId = null;
    this._syncDayHighlight();
    this._renderReadout();
  }

  // ---------- 内部查询与状态辅助 ----------

  _findById(id) {
    return this._records.find((r) => r.id === id) ?? null;
  }

  _matchesFilter(rec) {
    if (!rec) return false;
    return this._filter === "all" || rec.type === this._filter;
  }

  _scopeRecords() {
    return this._view === "day"
      ? this._records.filter((r) => r.day === this._day)
      : this._records;
  }

  _getSlotCalls(day, hour) {
    return this._records.filter(
      (r) => r.day === day && Math.floor(r.startMin / 60) === hour && this._matchesFilter(r)
    );
  }

  _setHoverCall(id) {
    if (this._hoverId === id) return;
    this._hoverId = id;
    this._syncDayHighlight();
    this._renderReadout();
  }

  _setHoverSlot(day, hour) {
    if (this._hoverSlot && this._hoverSlot.day === day && this._hoverSlot.hour === hour) return;
    this._hoverSlot = { day, hour };
    this._syncWeekHighlight();
    this._renderReadout();
  }

  _announce(msg) {
    if (this._liveEl) this._liveEl.textContent = msg;
  }

  // ---------- 渲染 ----------

  _renderAll() {
    this._titleEl.textContent = this.getAttribute("title") || "通话脉冲时间线";
    this._rangeEl.textContent = this._view === "day"
      ? `${DAY_META[this._day].short} · ${DAY_META[this._day].date}`
      : `近 7 日 · ${DAY_META[0].date}–${DAY_META[6].date}`;

    // 视图切换器
    this._viewSwitchEl.dataset.view = this._view;
    for (const key of ["day", "week"]) {
      this._viewBtns[key].setAttribute("aria-selected", String(this._view === key));
    }

    // 筛选计数
    const scope = this._scopeRecords();
    const counts = { all: scope.length, incoming: 0, outgoing: 0, missed: 0 };
    for (const r of scope) {
      if (Object.hasOwn(counts, r.type)) counts[r.type]++;
    }
    for (const key of FILTER_ORDER) {
      this._filterBtns[key].setAttribute("aria-checked", String(this._filter === key));
      this._filterBtns[key].tabIndex = this._filter === key ? 0 : -1;
      this._filterCountEls[key].textContent = String(counts[key]);
    }

    // 星期条与面板显隐
    const isDay = this._view === "day";
    this._dayStripEl.hidden = !isDay;
    this._dayPanelEl.hidden = !isDay;
    this._weekPanelEl.hidden = isDay;
    this._hintEl.textContent = isDay ? "← → 遍历 · Enter 锁定" : "方向键巡检 · 点击钻取当日";

    if (isDay) {
      this._renderDayStrip();
      this._renderDayTimeline();
    } else {
      this._renderWeekHeatmap();
    }
    this._renderReadout();
  }

  _renderDayStrip() {
    const dayTotals = Array.from({ length: 7 }, (_, d) =>
      this._records
        .filter((r) => r.day === d && this._matchesFilter(r))
        .reduce((acc, r) => acc + (r.type === "missed" ? 6 : r.duration), 0)
    );
    const maxTotal = Math.max(1, ...dayTotals);
    for (let d = 0; d < 7; d++) {
      const btn = this._dayBtns[d];
      btn.setAttribute("aria-pressed", String(d === this._day));
      const pct = dayTotals[d] > 0 ? Math.max(18, Math.round((dayTotals[d] / maxTotal) * 100)) : 0;
      this._dayMiniFills[d].style.width = `${pct}%`;
    }
  }

  _renderDayTimeline() {
    const dayCalls = this._records
      .filter((r) => r.day === this._day)
      .sort((a, b) => a.startMin - b.startMin);
    const maxDur = Math.max(30, ...dayCalls.map((c) => c.duration));

    this._pulseTrackEl.innerHTML = "";
    let firstFocusableAssigned = false;

    for (const rec of dayCalls) {
      const muted = !this._matchesFilter(rec);
      const centerMin = rec.startMin + rec.duration * 0.5;
      const pct = Math.max(2, Math.min(98, ((centerMin - DAY_START_MIN) / DAY_SPAN_MIN) * 100));

      // 时长同时编码高度（平方根映射保留短通话可读性）与柱宽
      const heightPct = rec.type === "missed"
        ? Math.round(20 + Math.min(14, (rec.ring / 30) * 12))
        : Math.round(18 + Math.sqrt(rec.duration / maxDur) * 76);
      const widthPx = rec.type === "missed"
        ? 8
        : Math.round(6 + Math.min(20, (rec.duration / 45) * 18));

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pulse-node";
      btn.dataset.id = rec.id;
      btn.dataset.type = rec.type;
      btn.dataset.muted = String(muted);
      btn.dataset.pct = String(pct);
      btn.style.left = `${pct}%`;
      btn.style.setProperty("--bar-h", `${heightPct}%`);
      btn.style.setProperty("--bar-w", `${widthPx}px`);
      btn.setAttribute("role", "option");

      if (muted) {
        btn.tabIndex = -1;
        btn.setAttribute("aria-hidden", "true");
      } else {
        const isPreferred = this._pinnedId === rec.id || (!this._pinnedId && !firstFocusableAssigned);
        if (isPreferred) firstFocusableAssigned = true;
        btn.tabIndex = isPreferred ? 0 : -1;
        const typeLabel = CALL_TYPE_META[rec.type].label;
        const mediaLabel = MEDIA_META[rec.media];
        const durText = rec.type === "missed" ? `未接，响铃 ${rec.ring} 秒` : `时长 ${formatDuration(rec.duration)}`;
        btn.setAttribute("aria-label", `${rec.contact}，${typeLabel}${mediaLabel}，${rec.startLabel}，${durText}`);
      }

      if (rec.type === "missed") {
        const dot = document.createElement("span");
        dot.className = "missed-dot";
        dot.setAttribute("aria-hidden", "true");
        btn.appendChild(dot);
      } else if (rec.media === "video") {
        const pip = document.createElement("span");
        pip.className = "video-pip";
        pip.setAttribute("aria-hidden", "true");
        btn.appendChild(pip);
      }

      const stem = document.createElement("span");
      stem.className = "pulse-stem";
      btn.appendChild(stem);

      this._pulseTrackEl.appendChild(btn);
    }

    this._syncDayHighlight();
  }

  _syncDayHighlight() {
    const activeId = this._hoverId ?? this._pinnedId;
    const nodes = this._pulseTrackEl.querySelectorAll(".pulse-node");
    let activePct = null;
    for (const node of nodes) {
      const isAct = activeId !== null && node.dataset.id === activeId && node.dataset.muted === "false";
      node.dataset.active = String(isAct);
      node.setAttribute("aria-selected", String(isAct));
      if (isAct) activePct = node.dataset.pct;
    }
    this._pulseTrackEl.dataset.dimmed = String(activePct !== null);
    if (activePct !== null) {
      this._scrubLineEl.style.left = `calc(6px + (100% - 12px) * ${Number(activePct) / 100})`;
      this._scrubLineEl.dataset.visible = "true";
    } else {
      this._scrubLineEl.dataset.visible = "false";
    }
  }

  _renderWeekHeatmap() {
    this._weekRowsEl.innerHTML = "";
    let firstFocusableAssigned = false;

    for (let d = 0; d < 7; d++) {
      const row = document.createElement("div");
      row.className = "week-row";
      row.setAttribute("role", "row");

      const dayBtn = document.createElement("button");
      dayBtn.type = "button";
      dayBtn.className = "week-day-btn";
      dayBtn.dataset.day = String(d);
      dayBtn.dataset.current = String(d === this._day);
      dayBtn.textContent = DAY_META[d].short;
      dayBtn.setAttribute("aria-label", `查看${DAY_META[d].short}通话日视图`);

      const cellsWrap = document.createElement("div");
      cellsWrap.className = "week-cells";

      let dayDuration = 0;
      let dayMissed = 0;

      for (const h of WEEK_HOURS) {
        const slotCalls = this._getSlotCalls(d, h);
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "heat-cell";
        cell.dataset.day = String(d);
        cell.dataset.hour = String(h);
        cell.setAttribute("role", "gridcell");

        if (!slotCalls.length) {
          cell.dataset.empty = "true";
          cell.tabIndex = -1;
          cell.disabled = true;
          cell.setAttribute("aria-hidden", "true");
        } else {
          cell.dataset.empty = "false";
          const totalMin = slotCalls.reduce((s, r) => s + r.duration, 0);
          const inMin = slotCalls.filter((r) => r.type === "incoming").reduce((s, r) => s + r.duration, 0);
          const outMin = slotCalls.filter((r) => r.type === "outgoing").reduce((s, r) => s + r.duration, 0);
          const missedCnt = slotCalls.filter((r) => r.type === "missed").length;
          dayDuration += totalMin;
          dayMissed += missedCnt;

          const tone = totalMin === 0 ? "missed" : (inMin >= outMin ? "incoming" : "outgoing");
          const level = totalMin === 0 ? 1 : totalMin < 12 ? 1 : totalMin < 24 ? 2 : totalMin < 36 ? 3 : 4;
          cell.dataset.tone = tone;
          cell.dataset.level = String(level);
          cell.dataset.hasMissed = String(missedCnt > 0);
          cell.tabIndex = !firstFocusableAssigned ? 0 : -1;
          firstFocusableAssigned = true;

          const hLabel = `${String(h).padStart(2, "0")}:00`;
          cell.setAttribute(
            "aria-label",
            `${DAY_META[d].short} ${hLabel}，${slotCalls.length} 通通话，共 ${formatDuration(totalMin)}`
          );
        }

        cellsWrap.appendChild(cell);
      }

      const totalEl = document.createElement("span");
      totalEl.className = "week-total";
      totalEl.textContent = dayDuration > 0
        ? formatCompactDuration(dayDuration)
        : (dayMissed > 0 ? `${dayMissed}未接` : "—");

      row.append(dayBtn, cellsWrap, totalEl);
      this._weekRowsEl.appendChild(row);
    }

    this._syncWeekHighlight();
  }

  _syncWeekHighlight() {
    const cells = this._weekRowsEl.querySelectorAll('.heat-cell[data-empty="false"]');
    for (const cell of cells) {
      const isAct = Boolean(
        this._hoverSlot &&
        Number(cell.dataset.day) === this._hoverSlot.day &&
        Number(cell.dataset.hour) === this._hoverSlot.hour
      );
      cell.dataset.active = String(isAct);
    }
  }

  _renderReadout() {
    if (this._view === "day") {
      const activeId = this._hoverId ?? this._pinnedId;
      const rec = activeId ? this._findById(activeId) : null;
      this._readoutEl.dataset.pinned = String(Boolean(this._pinnedId && (!this._hoverId || this._hoverId === this._pinnedId)));

      if (rec && this._matchesFilter(rec)) {
        const meta = CALL_TYPE_META[rec.type];
        this._badgeEl.dataset.tone = rec.type;
        this._badgeEl.textContent = `${meta.arrow} ${meta.label}`;
        this._readoutNameEl.textContent = rec.contact;
        this._readoutMediaEl.hidden = false;
        this._readoutMediaEl.textContent = MEDIA_META[rec.media];
        this._readoutSubEl.textContent = rec.type === "missed"
          ? `${DAY_META[rec.day].short} · 响铃 ${rec.ring}s 未接通`
          : `${DAY_META[rec.day].short} ${DAY_META[rec.day].date} · ${this._pinnedId === rec.id ? "已锁定节点" : "实时读数"}`;

        this._metricDurVal.dataset.tone = rec.type;
        this._metricDurVal.textContent = rec.type === "missed" ? `${rec.ring}s` : formatDuration(rec.duration);
        this._metricDurKey.textContent = rec.type === "missed" ? "响铃" : "时长";
        this._metricTimeVal.textContent = rec.type === "missed" ? rec.startLabel : `${rec.startLabel}–${rec.endLabel}`;
        this._metricTimeKey.textContent = "时段";
        return;
      }

      // 日视图默认汇总态
      const filtered = this._scopeRecords().filter((r) => this._matchesFilter(r));
      const totalMin = filtered.reduce((s, r) => s + r.duration, 0);
      const missedCnt = filtered.filter((r) => r.type === "missed").length;
      const videoCnt = filtered.filter((r) => r.media === "video").length;
      this._badgeEl.dataset.tone = this._filter === "all" ? "summary" : this._filter;
      this._badgeEl.textContent = FILTER_META[this._filter].label;
      this._readoutNameEl.textContent = `${DAY_META[this._day].short}通话节奏`;
      this._readoutMediaEl.hidden = true;
      this._readoutSubEl.textContent = filtered.length
        ? `共 ${filtered.length} 通 · 视频 ${videoCnt} · 未接 ${missedCnt}`
        : "当前筛选下暂无通话记录";
      this._metricDurVal.dataset.tone = "summary";
      this._metricDurVal.textContent = totalMin > 0 ? formatDuration(totalMin) : "0m";
      this._metricDurKey.textContent = "总时长";
      this._metricTimeVal.textContent = `${filtered.length} 通`;
      this._metricTimeKey.textContent = "频次";
      return;
    }

    // 周热力读数态
    this._readoutEl.dataset.pinned = "false";
    if (this._hoverSlot) {
      const { day, hour } = this._hoverSlot;
      const slotCalls = this._getSlotCalls(day, hour);
      if (slotCalls.length === 1) {
        const rec = slotCalls[0];
        const meta = CALL_TYPE_META[rec.type];
        this._badgeEl.dataset.tone = rec.type;
        this._badgeEl.textContent = `${meta.arrow} ${meta.label}`;
        this._readoutNameEl.textContent = rec.contact;
        this._readoutMediaEl.hidden = false;
        this._readoutMediaEl.textContent = MEDIA_META[rec.media];
        this._readoutSubEl.textContent = `${DAY_META[day].short} ${DAY_META[day].date} · 点击钻取当日脉冲`;
        this._metricDurVal.dataset.tone = rec.type;
        this._metricDurVal.textContent = rec.type === "missed" ? `${rec.ring}s` : formatDuration(rec.duration);
        this._metricDurKey.textContent = rec.type === "missed" ? "响铃" : "时长";
        this._metricTimeVal.textContent = rec.type === "missed" ? rec.startLabel : `${rec.startLabel}–${rec.endLabel}`;
        this._metricTimeKey.textContent = "时段";
        return;
      }
      if (slotCalls.length > 1) {
        const totalMin = slotCalls.reduce((s, r) => s + r.duration, 0);
        const lead = slotCalls[0];
        this._badgeEl.dataset.tone = totalMin === 0 ? "missed" : lead.type;
        this._badgeEl.textContent = `${slotCalls.length} 通`;
        this._readoutNameEl.textContent = `${lead.contact} 等 ${slotCalls.length} 组`;
        this._readoutMediaEl.hidden = true;
        this._readoutSubEl.textContent = `${DAY_META[day].short} ${DAY_META[day].date} · 点击钻取当日明细`;
        this._metricDurVal.dataset.tone = totalMin === 0 ? "missed" : "summary";
        this._metricDurVal.textContent = totalMin > 0 ? formatDuration(totalMin) : "未接";
        this._metricDurKey.textContent = "累计";
        this._metricTimeVal.textContent = `${String(hour).padStart(2, "0")}:00–${String(hour + 1).padStart(2, "0")}:00`;
        this._metricTimeKey.textContent = "时段";
        return;
      }
    }

    // 周热力默认汇总态
    const weekFiltered = this._records.filter((r) => this._matchesFilter(r));
    const totalMin = weekFiltered.reduce((s, r) => s + r.duration, 0);
    const inCnt = weekFiltered.filter((r) => r.type === "incoming").length;
    const outCnt = weekFiltered.filter((r) => r.type === "outgoing").length;
    const missCnt = weekFiltered.filter((r) => r.type === "missed").length;
    this._badgeEl.dataset.tone = this._filter === "all" ? "summary" : this._filter;
    this._badgeEl.textContent = FILTER_META[this._filter].label;
    this._readoutNameEl.textContent = "近 7 日通话分布";
    this._readoutMediaEl.hidden = true;
    this._readoutSubEl.textContent = `呼入 ${inCnt} · 呼出 ${outCnt} · 未接 ${missCnt}`;
    this._metricDurVal.dataset.tone = "summary";
    this._metricDurVal.textContent = totalMin > 0 ? formatDuration(totalMin) : "0m";
    this._metricDurKey.textContent = "周总时长";
    this._metricTimeVal.textContent = `${weekFiltered.length} 通`;
    this._metricTimeKey.textContent = "总计";
  }
}

if (!customElements.get("dp-call-timeline-viz")) {
  customElements.define("dp-call-timeline-viz", DpCallTimelineViz);
}
