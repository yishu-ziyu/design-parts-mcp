// dp-mobile-agent-split.js — 零依赖移动端 Agent 手势分屏组件（原生 Web Component）
// 自写原创实现（MIT）。探索紧凑画框内「工作区预览 + AI 助手流」上下/左右双向手势分屏：
// 三档弹性吸附（任务聚焦 / 50-50 并排协同 / 对话展开）、越界橡皮筋阻尼、手速惯性预测与过冲弹簧，
// 支持中途打断接手、点击建议条实时更新工作区并给出可撤销轻回执，以及完整键盘导航与减弱动效适配。
//
// 属性：
//   orientation     "vertical"（默认上下分屏）| "horizontal"（左右分屏）
//   detent          "0"（任务聚焦 76/24）| "1"（并排协同 50/50，默认）| "2"（对话展开 24/76）
//   scenario        "release"（新品发布页，默认）| "schedule"（迭代排期卡）
//   theme           "light" | "dark"
//   reduced-motion  减弱动效（取消过冲弹簧与位移动画，直达目标档位）
//   handle-label    自定义分隔把手的无障碍名称
// 方法：
//   snapTo(index, velocity?)  切至指定档位（0/1/2）
//   fling(velocityPxPerSec)   按指定初速度触发惯性甩动
//   setOrientation(mode)      切换 "vertical" | "horizontal"
//   applySuggestion(id)       执行指定建议项并实时更新工作区
//   undoLast()                撤销最近一次 AI 改动
//   resetDemo()               重置当前示例到初始态
//   getState()                读取当前分屏与历史状态
// 事件：
//   dp-split-drag             逐帧拖拽/弹簧读数 { ratio, detent, velocity, phase, over, orientation }
//   dp-detent-change          档位确认 { detent, name, ratio, velocity, orientation }
//   dp-apply                  建议已应用 { id, label, summary, undoAvailable }
//   dp-undo                   已撤销上次更新 { label }
//   dp-orientation-change     分屏方向切换 { orientation }

const DETENTS = [0.76, 0.5, 0.24];
const DETENT_KEYS = ["focus", "balanced", "chat"];
const DETENT_LABELS = ["任务聚焦", "并排协同", "对话展开"];
const HANDLE_SIZE = 28;
const RUBBER_COEFF = 0.52;
const BAND_SPAN = 0.22;
const DECAY = 0.9978;
const FLICK_VEL = 340;
const SPRING_RESPONSE = 0.34;
const SLOP = 4;

const SCENARIOS = {
  release: {
    workspaceTitle: "离线笔记 v2.4 发布页",
    badge: "预览草稿",
    headline: "本地优先的轻量知识画布",
    subtitle: "毫秒级全文检索、无网照常编辑，所有改动随时可撤回。",
    metrics: [
      { id: "m1", label: "冷启动", value: "120ms", delta: "", pinned: false },
      { id: "m2", label: "离线可用", value: "100%", delta: "", pinned: false },
      { id: "m3", label: "安装包", value: "14 MB", delta: "", pinned: false },
    ],
    compareVisible: false,
    compareTitle: "实测首屏打开耗时",
    compareRows: [
      { name: "本地引擎 v2.4", value: "120ms", pct: 22, strong: true },
      { name: "常见云端方案", value: "1.4s", pct: 92, strong: false },
    ],
    ctaLabel: "开始试用",
    ctaNote: "基础功能免费不限条数",
    ctaEmphasized: false,
    initialMessages: [
      { role: "agent", text: "已载入发布页草稿。拖动中间药丸可切换预览与对话比例，或点下方建议直接改版。" },
    ],
    suggestions: [
      {
        id: "tighten",
        icon: "spark",
        label: "精简首屏文案",
        userText: "把首屏标题和副标题收短，一眼看清核心卖点。",
        agentText: "已压缩至单行短句，去掉重复修饰词。",
        targetBlock: "hero",
        mutate(state) {
          state.headline = "快到无感的离线画布";
          state.subtitle = "断网即写，毫秒直达，每一步都可回退。";
          state.badge = "已精简";
        },
      },
      {
        id: "compare",
        icon: "bars",
        label: "补充速度对比",
        userText: "加上一行冷启动速度对照，方便读者建立直觉。",
        agentText: "已在卡片中部插入实测耗时对比条。",
        targetBlock: "compare",
        mutate(state) {
          state.compareVisible = true;
        },
      },
      {
        id: "cta",
        icon: "bolt",
        label: "强化主按钮",
        userText: "把底部行动按钮改成强调色并注明免注册。",
        agentText: "已切换强调色主按钮并补充免注册说明。",
        targetBlock: "cta",
        mutate(state) {
          state.ctaEmphasized = true;
          state.ctaLabel = "立即离线体验";
          state.ctaNote = "免注册 · 打开即写";
        },
      },
      {
        id: "metrics",
        icon: "pin",
        label: "标出核心指标",
        userText: "把冷启动和离线可用两项加亮并标上优化幅度。",
        agentText: "已置亮前两项关键指标并附上较上版本变化。",
        targetBlock: "metrics",
        mutate(state) {
          state.metrics = state.metrics.map((m, i) => {
            if (i === 0) return { ...m, delta: "-38%", pinned: true };
            if (i === 1) return { ...m, delta: "零依赖", pinned: true };
            return { ...m, delta: "-4 MB", pinned: false };
          });
        },
      },
    ],
  },
  schedule: {
    workspaceTitle: "Q2 移动端体验冲刺",
    badge: "排期评审",
    headline: "手势分屏与首屏提速计划",
    subtitle: "聚焦三项高频交互体感，本周五前完成真机走查验收。",
    metrics: [
      { id: "s1", label: "手势分屏", value: "进行中", delta: "", pinned: false },
      { id: "s2", label: "首屏绘制", value: "0.8s", delta: "", pinned: false },
      { id: "s3", label: "真机回归", value: "待开始", delta: "", pinned: false },
    ],
    compareVisible: false,
    compareTitle: "本周工时分配预估",
    compareRows: [
      { name: "交互物理调优", value: "2.5 天", pct: 68, strong: true },
      { name: "低端机帧率压测", value: "1.0 天", pct: 32, strong: false },
    ],
    ctaLabel: "确认当前排期",
    ctaNote: "共 3 项里程碑待锁定",
    ctaEmphasized: false,
    initialMessages: [
      { role: "agent", text: "排期卡已同步。拖动分隔把手可切到全幅视图，或直接点建议调整冲刺重点。" },
    ],
    suggestions: [
      {
        id: "tighten",
        icon: "spark",
        label: "聚焦 P0 目标",
        userText: "把标题收束到本周必须交付的两项 P0 目标。",
        agentText: "已更新主标题并收紧说明，突出周五验收底线。",
        targetBlock: "hero",
        mutate(state) {
          state.headline = "周五前交付：分屏手感与 0.6s 首屏";
          state.subtitle = "其余边缘优化顺延至下周，确保主链路零卡顿。";
          state.badge = "已聚焦 P0";
        },
      },
      {
        id: "compare",
        icon: "bars",
        label: "显示工时分布",
        userText: "把调优和压测的工时占比展开在卡片里。",
        agentText: "已展开工时分布条，预留 1 天真机压测缓冲。",
        targetBlock: "compare",
        mutate(state) {
          state.compareVisible = true;
        },
      },
      {
        id: "cta",
        icon: "bolt",
        label: "锁定验收时间",
        userText: "把底栏按钮改为锁定周五 18:00 评审。",
        agentText: "已将确认入口升级为强调态并标明评审时间。",
        targetBlock: "cta",
        mutate(state) {
          state.ctaEmphasized = true;
          state.ctaLabel = "锁定周五 18:00 评审";
          state.ctaNote = "自动提醒相关成员";
        },
      },
      {
        id: "metrics",
        icon: "pin",
        label: "标记高优先级",
        userText: "给手势分屏和首屏绘制标上 P0 优先级。",
        agentText: "已为前两项里程碑高亮 P0 标签。",
        targetBlock: "metrics",
        mutate(state) {
          state.metrics = state.metrics.map((m, i) => {
            if (i === 0) return { ...m, delta: "P0", pinned: true };
            if (i === 1) return { ...m, value: "0.6s", delta: "目标", pinned: true };
            return { ...m, delta: "周五", pinned: false };
          });
        },
      },
    ],
  },
};

const ICON_PATHS = {
  spark: "M8 1.5L9.7 6.3L14.5 8L9.7 9.7L8 14.5L6.3 9.7L1.5 8L6.3 6.3Z",
  bars: "M2.5 11.5V7.5H5.5V11.5H2.5ZM6.5 11.5V4.5H9.5V11.5H6.5ZM10.5 11.5V6H13.5V11.5H10.5Z",
  bolt: "M8.8 1.8L3.6 8.6H7.7L7.1 14.2L12.4 7.4H8.3L8.8 1.8Z",
  pin: "M8 2.2A3.6 3.6 0 0 1 11.6 5.8C11.6 8.4 8 13.5 8 13.5S4.4 8.4 4.4 5.8A3.6 3.6 0 0 1 8 2.2ZM8 4.4A1.4 1.4 0 1 0 8 7.2A1.4 1.4 0 1 0 8 4.4Z",
  splitV: "M2.5 3.2H13.5V7H2.5V3.2ZM2.5 9H13.5V12.8H2.5V9Z",
  splitH: "M2.5 3.2H7V12.8H2.5V3.2ZM9 3.2H13.5V12.8H9V3.2Z",
  undo: "M5.5 4.2L2.2 7.2L5.5 10.2V8.2H9.6A2.3 2.3 0 1 1 9.6 12.8H6.5V14.3H9.6A3.8 3.8 0 1 0 9.6 6.7H5.5V4.2Z",
  send: "M2.4 8L13.4 2.8L10.9 13.2L7.7 9.4L2.4 8Z",
  check: "M3.2 8.4L6.4 11.5L12.8 4.8",
};

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 376px;
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f2);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 12%, transparent));
  --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_frame-radius: calc(var(--_radius) + 12px);
  --_shadow: 0 0 0 1px var(--_line), 0 8px 24px -8px rgba(24, 24, 27, 0.11), 0 22px 44px -20px rgba(24, 24, 27, 0.16);
  --_handle-pill: color-mix(in srgb, var(--_muted) 42%, transparent);
  --_ok: #15803d;
  --_ok-soft: rgba(21, 128, 61, 0.11);
  --_split-height: 540px;
  color-scheme: light;
}
:host([orientation="horizontal"]) {
  max-width: 560px;
  --_split-height: 416px;
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_subtle: var(--dp-surface-subtle, #141518);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9a94);
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 18%, transparent));
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_shadow: 0 0 0 1px var(--_line), 0 12px 28px -8px rgba(0, 0, 0, 0.45), 0 24px 48px -20px rgba(0, 0, 0, 0.56);
  --_handle-pill: color-mix(in srgb, var(--_muted) 50%, transparent);
  --_ok: #4ade80;
  --_ok-soft: rgba(74, 222, 128, 0.16);
  color-scheme: dark;
}
* { box-sizing: border-box; }
button, input { font: inherit; color: inherit; }

.frame {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  font-family: var(--_font);
  border-radius: var(--_frame-radius);
  box-shadow: var(--_shadow);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

/* 顶部紧凑移动画框栏 */
.topbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  background: var(--_subtle);
  border-bottom: 1px solid var(--_line);
  min-width: 0;
}
.title-wrap {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.live-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_accent);
}
.frame-title {
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.top-actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
}
.detent-pills {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_ink) 6%, transparent);
  gap: 1px;
}
.detent-btn {
  border: 0;
  background: transparent;
  color: var(--_muted);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 5px 8px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
  white-space: nowrap;
}
.detent-btn[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.detent-btn:active { transform: scale(0.96); }
.orient-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--_line);
  border-radius: 8px;
  background: var(--_surface);
  color: var(--_muted);
  cursor: pointer;
  transition: color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
}
.orient-btn:active { transform: scale(0.95); }
.orient-btn svg { width: 14px; height: 14px; fill: currentColor; }

/* 分屏核心舞台 */
.split-stage {
  position: relative;
  display: grid;
  width: 100%;
  height: var(--_split-height);
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  --a-size: 256px;
}
.frame[data-orientation="vertical"] .split-stage {
  grid-template-rows: var(--a-size) 28px minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
}
.frame[data-orientation="horizontal"] .split-stage {
  grid-template-columns: var(--a-size) 28px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}

/* 上/左：工作区预览区 */
.pane-work {
  position: relative;
  min-width: 0;
  min-height: 0;
  background: var(--_subtle);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.work-card {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 200ms ease-out, box-shadow 200ms ease-out;
  min-width: 0;
}
.work-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.work-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  background: var(--_accent-soft);
  color: var(--_accent);
  white-space: nowrap;
}
.work-ratio-tag {
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.work-hero {
  border-radius: 10px;
  padding: 2px 4px;
  margin: -2px -4px;
  transition: background-color 240ms ease-out, box-shadow 240ms ease-out;
}
.work-title {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: var(--_ink);
  word-break: break-word;
}
.work-sub {
  margin: 3px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--_muted);
  word-break: break-word;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  border-radius: 10px;
  padding: 2px;
  margin: -2px;
  transition: box-shadow 240ms ease-out;
}
.metric {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: border-color 160ms ease-out, background-color 160ms ease-out, transform 120ms ease-out;
}
.metric:active { transform: scale(0.97); }
.metric[aria-pressed="true"] {
  border-color: var(--_accent);
  background: var(--_accent-soft);
}
.metric-label {
  font-size: 10.5px;
  color: var(--_muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.metric-val-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
  flex-wrap: wrap;
  min-width: 0;
}
.metric-val {
  font-size: 13.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
}
.metric-delta {
  font-size: 10px;
  font-weight: 600;
  color: var(--_accent);
  font-variant-numeric: tabular-nums;
}

.compare-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 10px;
  border-radius: 10px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  animation: dp-enter 220ms cubic-bezier(0.23, 1, 0.32, 1);
}
.compare-box[hidden] { display: none; }
.compare-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
}
.compare-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 8px;
  align-items: center;
  font-size: 11.5px;
}
.compare-track {
  grid-column: 1 / -1;
  height: 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_ink) 8%, transparent);
  overflow: hidden;
}
.compare-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--_muted);
  transition: width 280ms cubic-bezier(0.23, 1, 0.32, 1);
}
.compare-fill[data-strong="true"] {
  background: var(--_accent);
}
.compare-num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_ink);
}

.work-cta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 2px;
  border-radius: 10px;
  transition: box-shadow 240ms ease-out;
}
.work-cta-btn {
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: 9px;
  cursor: pointer;
  transition: background-color 180ms ease-out, color 180ms ease-out, border-color 180ms ease-out, transform 120ms ease-out;
}
.work-cta-btn[data-emphasized="true"] {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}
.work-cta-btn:active { transform: scale(0.97); }
.work-cta-note {
  font-size: 11px;
  color: var(--_muted);
}

/* 工作区被缩成极窄/极矮时的紧凑态 */
.frame[data-work-compact="true"] .work-sub,
.frame[data-work-compact="true"] .compare-box,
.frame[data-work-compact="true"] .work-cta-row {
  display: none;
}
.frame[data-work-compact="true"] .pane-work {
  padding: 8px 12px;
}
.frame[data-work-compact="true"] .work-card {
  padding: 9px 11px;
  gap: 6px;
}
.frame[data-work-compact="true"] .work-title {
  font-size: 13.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.frame[data-work-compact="true"] .metrics {
  display: none;
}
.frame[data-orientation="horizontal"] .metrics {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.frame[data-orientation="horizontal"][data-work-compact="true"] .work-head {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

/* 模块更新高亮闪环 */
[data-flash="true"] {
  box-shadow: 0 0 0 2px var(--_accent);
}

/* 中间药丸分隔把手 */
.divider {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--_surface);
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  z-index: 3;
}
.frame[data-orientation="vertical"] .divider {
  border-top: 1px solid var(--_line);
  border-bottom: 1px solid var(--_line);
  cursor: row-resize;
}
.frame[data-orientation="horizontal"] .divider {
  border-left: 1px solid var(--_line);
  border-right: 1px solid var(--_line);
  cursor: col-resize;
}
.handle-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: inherit;
  -webkit-tap-highlight-color: transparent;
}
.handle-pill {
  display: block;
  border-radius: 999px;
  background: var(--_handle-pill);
  transition: background-color 150ms ease-out, transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}
.frame[data-orientation="vertical"] .handle-pill {
  width: 40px;
  height: 4px;
}
.frame[data-orientation="horizontal"] .handle-pill {
  width: 4px;
  height: 40px;
}
.frame[data-phase="dragging"] .handle-pill {
  background: var(--_accent);
}
.frame[data-orientation="vertical"][data-phase="dragging"] .handle-pill {
  transform: scaleX(1.26);
}
.frame[data-orientation="horizontal"][data-phase="dragging"] .handle-pill {
  transform: scaleY(1.26);
}
.ratio-chip {
  position: absolute;
  pointer-events: none;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--_ink);
  color: var(--_surface);
  opacity: 0;
  transform: translateY(-2px) scale(0.95);
  transition: opacity 140ms ease-out, transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
  white-space: nowrap;
}
.frame[data-orientation="vertical"] .ratio-chip {
  right: 12px;
}
.frame[data-orientation="horizontal"] .ratio-chip {
  top: 8px;
}
.frame[data-phase="dragging"] .ratio-chip,
.handle-btn:focus-visible .ratio-chip {
  opacity: 1;
  transform: translateY(0) scale(1);
}

/* 下/右：AI Agent 对话流与操作建议条 */
.pane-agent {
  position: relative;
  min-width: 0;
  min-height: 0;
  background: var(--_surface);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.agent-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 8px 12px 6px;
  min-width: 0;
}
.agent-id {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_ink);
  min-width: 0;
  overflow: hidden;
}
.agent-id span:last-child {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.agent-orb {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--_accent);
  box-shadow: 0 0 0 3px var(--_accent-soft);
}
.agent-mode {
  flex: none;
  font-size: 11px;
  color: var(--_muted);
  white-space: nowrap;
}
.frame[data-orientation="horizontal"][data-agent-compact="true"] .agent-mode {
  display: none;
}
.frame[data-orientation="horizontal"] .suggestions {
  flex-wrap: wrap;
}
.frame[data-orientation="horizontal"][data-agent-compact="true"] .suggestions {
  flex-direction: column;
  align-items: stretch;
}
.frame[data-orientation="horizontal"][data-agent-compact="true"] .chip {
  justify-content: flex-start;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.thread {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 2px 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.msg {
  max-width: 92%;
  padding: 7px 10px;
  border-radius: 11px;
  font-size: 12px;
  line-height: 1.48;
  word-break: break-word;
  animation: dp-enter 200ms cubic-bezier(0.23, 1, 0.32, 1);
}
.msg[data-role="user"] {
  align-self: flex-end;
  background: var(--_accent);
  color: #ffffff;
  border-bottom-right-radius: 4px;
}
.msg[data-role="agent"] {
  align-self: flex-start;
  background: var(--_subtle);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-bottom-left-radius: 4px;
}

/* 建议操作条 */
.suggestions-wrap {
  flex: none;
  padding: 6px 12px 8px;
  border-top: 1px solid var(--_line);
  background: var(--_surface);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.suggestions {
  display: flex;
  flex-wrap: nowrap;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 1px;
  padding-right: 14px;
  mask-image: linear-gradient(to right, #000 0%, #000 90%, transparent 100%);
  -webkit-mask-image: linear-gradient(to right, #000 0%, #000 90%, transparent 100%);
}
.frame[data-orientation="horizontal"] .suggestions {
  padding-right: 0;
  mask-image: none;
  -webkit-mask-image: none;
}
.suggestions::-webkit-scrollbar { display: none; }
.chip {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border-radius: 999px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}
.chip:active { transform: scale(0.96); }
.chip[data-applied="true"] {
  border-color: var(--_accent);
  background: var(--_accent-soft);
  color: var(--_accent);
}
.chip svg {
  width: 12px;
  height: 12px;
  fill: currentColor;
  flex: none;
}

/* 轻量输入框 */
.composer {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 4px 4px 10px;
  border-radius: var(--_radius);
  border: 1px solid var(--_line);
  background: var(--_subtle);
  min-width: 0;
}
.composer input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  font-size: 12px;
  color: var(--_ink);
  outline: none;
}
.composer input::placeholder {
  color: var(--_muted);
}
.send-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 8px;
  background: var(--_accent);
  color: #ffffff;
  cursor: pointer;
  transition: opacity 150ms ease-out, transform 120ms ease-out;
}
.send-btn:active { transform: scale(0.95); }
.send-btn svg { width: 13px; height: 13px; fill: currentColor; }

/* 助手区紧凑态（任务聚焦 76/24 时自动收起对话流与输入条，保留建议条即点即改） */
.frame[data-agent-compact="true"] .thread,
.frame[data-agent-compact="true"] .composer {
  display: none;
}
.frame[data-agent-compact="true"] .agent-head {
  padding: 6px 12px 2px;
}
.frame[data-agent-compact="true"] .suggestions-wrap {
  border-top: 0;
  padding: 4px 12px 10px;
}

/* 轻回执条（点击建议后给出可撤销反馈） */
.receipt {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 10px;
  z-index: 6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 10px;
  background: var(--_ink);
  color: var(--_surface);
  font-size: 11.5px;
  box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.28);
  opacity: 0;
  pointer-events: none;
  transform: translateY(6px) scale(0.97);
  transition: opacity 180ms ease-out, transform 220ms cubic-bezier(0.23, 1, 0.32, 1);
}
.receipt[data-open="true"] {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0) scale(1);
}
.receipt-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.receipt-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.receipt-check {
  flex: none;
  width: 14px;
  height: 14px;
  stroke: var(--_ok);
  fill: none;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.undo-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  padding: 3px 8px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--_surface) 18%, transparent);
  color: var(--_surface);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease-out, transform 120ms ease-out;
}
.undo-btn:active { transform: scale(0.96); }
.undo-btn svg { width: 11px; height: 11px; fill: currentColor; }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* 焦点样式 */
.detent-btn:focus-visible,
.orient-btn:focus-visible,
.metric:focus-visible,
.work-cta-btn:focus-visible,
.chip:focus-visible,
.send-btn:focus-visible,
.undo-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}
.handle-btn:focus-visible {
  outline: none;
}
.handle-btn:focus-visible .handle-pill {
  background: var(--_accent);
  box-shadow: 0 0 0 4px var(--_accent-soft);
}
.composer:focus-within {
  border-color: var(--_accent);
}

/* 全部 :hover 严格包裹在精准指针媒体查询内 */
@media (hover: hover) and (pointer: fine) {
  .detent-btn:hover { color: var(--_ink); }
  .orient-btn:hover { color: var(--_ink); border-color: color-mix(in srgb, var(--_ink) 26%, transparent); }
  .metric:hover { border-color: color-mix(in srgb, var(--_accent) 55%, var(--_line)); }
  .work-cta-btn:hover { border-color: var(--_accent); }
  .work-cta-btn[data-emphasized="true"]:hover { opacity: 0.92; }
  .handle-btn:hover .handle-pill { background: var(--_muted); }
  .chip:hover { border-color: var(--_accent); color: var(--_accent); }
  .send-btn:hover { opacity: 0.9; }
  .undo-btn:hover { background: color-mix(in srgb, var(--_surface) 28%, transparent); }
}

@keyframes dp-enter {
  from { opacity: 0; transform: translateY(4px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 窄屏 366px 零溢出适配 */
@media (max-width: 400px) {
  .topbar { padding: 8px 10px; gap: 6px; }
  .detent-btn { padding: 4px 6px; font-size: 10.5px; }
  .pane-work { padding: 10px; }
  .work-card { padding: 11px; }
  .metrics { gap: 5px; }
  .metric { padding: 7px 7px; }
  .frame[data-orientation="horizontal"] .metrics { grid-template-columns: minmax(0, 1fr); }
}

/* 减弱动效适配 */
:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation-duration: 0.01ms !important;
  transition-duration: 0.01ms !important;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function cloneScenario(key) {
  const safeKey = Object.hasOwn(SCENARIOS, key) ? key : "release";
  const src = SCENARIOS[safeKey];
  return {
    key: safeKey,
    workspaceTitle: src.workspaceTitle,
    badge: src.badge,
    headline: src.headline,
    subtitle: src.subtitle,
    metrics: src.metrics.map((m) => ({ ...m })),
    compareVisible: src.compareVisible,
    compareTitle: src.compareTitle,
    compareRows: src.compareRows.map((r) => ({ ...r })),
    ctaLabel: src.ctaLabel,
    ctaNote: src.ctaNote,
    ctaEmphasized: src.ctaEmphasized,
    messages: src.initialMessages.map((m) => ({ ...m })),
    appliedIds: [],
  };
}

function createIconSvg(name, isStroke = false) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  const d = Object.hasOwn(ICON_PATHS, name) ? ICON_PATHS[name] : ICON_PATHS.spark;
  path.setAttribute("d", d);
  if (isStroke) svg.classList.add("receipt-check");
  svg.appendChild(path);
  return svg;
}

export class DpMobileAgentSplit extends HTMLElement {
  static observedAttributes = [
    "orientation",
    "detent",
    "scenario",
    "theme",
    "reduced-motion",
    "handle-label",
  ];

  constructor() {
    super();
    this._built = false;
    this._connected = false;
    this._ac = null;
    this._ro = null;
    this._rafId = 0;
    this._receiptTimer = null;
    this._flashTimer = null;
    this._drag = null;

    this._orientation = "vertical";
    this._detent = 1;
    this._ratio = DETENTS[1];
    this._pos = 0;
    this._vel = 0;
    this._usable = 480;
    this._phase = "rest";
    this._scenarioKey = "release";
    this._state = cloneScenario("release");
    this._history = [];
    this._lastUndoLabel = "";
    this._mq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

    this._buildDom();
  }

  _buildDom() {
    if (this._built) return;
    this._built = true;
    const root = this.attachShadow({ mode: "open" });

    const styleEl = document.createElement("style");
    styleEl.textContent = STYLE;
    root.appendChild(styleEl);

    const frame = document.createElement("section");
    frame.className = "frame";
    frame.setAttribute("part", "frame");
    frame.setAttribute("data-dp-clip-ok", "1");
    frame.dataset.orientation = this._orientation;
    frame.dataset.phase = "rest";

    // Topbar
    const topbar = document.createElement("header");
    topbar.className = "topbar";

    const titleWrap = document.createElement("div");
    titleWrap.className = "title-wrap";
    const liveDot = document.createElement("span");
    liveDot.className = "live-dot";
    liveDot.setAttribute("aria-hidden", "true");
    const frameTitle = document.createElement("span");
    frameTitle.className = "frame-title";
    titleWrap.append(liveDot, frameTitle);

    const topActions = document.createElement("div");
    topActions.className = "top-actions";

    const detentPills = document.createElement("div");
    detentPills.className = "detent-pills";
    detentPills.setAttribute("role", "group");
    detentPills.setAttribute("aria-label", "分屏档位");
    const shortLabels = ["聚焦", "协同", "对话"];
    this._detentBtns = shortLabels.map((label, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "detent-btn";
      btn.textContent = label;
      btn.dataset.detent = String(idx);
      btn.setAttribute("aria-pressed", String(idx === this._detent));
      detentPills.appendChild(btn);
      return btn;
    });

    const orientBtn = document.createElement("button");
    orientBtn.type = "button";
    orientBtn.className = "orient-btn";
    orientBtn.setAttribute("aria-label", "切换上下或左右分屏");
    orientBtn.title = "切换上下 / 左右分屏";
    orientBtn.appendChild(createIconSvg("splitV"));

    topActions.append(detentPills, orientBtn);
    topbar.append(titleWrap, topActions);

    // Split Stage
    const stage = document.createElement("div");
    stage.className = "split-stage";
    stage.setAttribute("data-dp-clip-ok", "1");

    // Pane A: Workspace Preview
    const paneWork = document.createElement("div");
    paneWork.className = "pane-work";
    paneWork.setAttribute("part", "workspace");
    paneWork.setAttribute("data-dp-clip-ok", "1");

    const workCard = document.createElement("article");
    workCard.className = "work-card";

    const workHead = document.createElement("div");
    workHead.className = "work-head";
    const workBadge = document.createElement("span");
    workBadge.className = "work-badge";
    const workRatioTag = document.createElement("span");
    workRatioTag.className = "work-ratio-tag";
    workHead.append(workBadge, workRatioTag);

    const workHero = document.createElement("div");
    workHero.className = "work-hero";
    workHero.dataset.block = "hero";
    const workTitle = document.createElement("h3");
    workTitle.className = "work-title";
    const workSub = document.createElement("p");
    workSub.className = "work-sub";
    workHero.append(workTitle, workSub);

    const metricsGrid = document.createElement("div");
    metricsGrid.className = "metrics";
    metricsGrid.dataset.block = "metrics";

    const compareBox = document.createElement("div");
    compareBox.className = "compare-box";
    compareBox.dataset.block = "compare";
    compareBox.hidden = true;

    const ctaRow = document.createElement("div");
    ctaRow.className = "work-cta-row";
    ctaRow.dataset.block = "cta";
    const ctaBtn = document.createElement("button");
    ctaBtn.type = "button";
    ctaBtn.className = "work-cta-btn";
    const ctaNote = document.createElement("span");
    ctaNote.className = "work-cta-note";
    ctaRow.append(ctaBtn, ctaNote);

    workCard.append(workHead, workHero, metricsGrid, compareBox, ctaRow);
    paneWork.appendChild(workCard);

    // Divider Handle
    const divider = document.createElement("div");
    divider.className = "divider";
    divider.setAttribute("part", "divider");
    const handleBtn = document.createElement("button");
    handleBtn.type = "button";
    handleBtn.className = "handle-btn";
    handleBtn.setAttribute("role", "separator");
    handleBtn.setAttribute("aria-valuemin", "24");
    handleBtn.setAttribute("aria-valuemax", "76");
    handleBtn.setAttribute("aria-valuenow", "50");
    const handlePill = document.createElement("span");
    handlePill.className = "handle-pill";
    handlePill.setAttribute("aria-hidden", "true");
    const ratioChip = document.createElement("span");
    ratioChip.className = "ratio-chip";
    ratioChip.setAttribute("aria-hidden", "true");
    handleBtn.append(handlePill, ratioChip);
    divider.appendChild(handleBtn);

    // Pane B: AI Agent Pane
    const paneAgent = document.createElement("div");
    paneAgent.className = "pane-agent";
    paneAgent.setAttribute("part", "agent");
    paneAgent.setAttribute("data-dp-clip-ok", "1");

    const agentHead = document.createElement("div");
    agentHead.className = "agent-head";
    const agentId = document.createElement("span");
    agentId.className = "agent-id";
    const agentOrb = document.createElement("span");
    agentOrb.className = "agent-orb";
    agentOrb.setAttribute("aria-hidden", "true");
    const agentName = document.createElement("span");
    agentName.textContent = "协同助手";
    agentId.append(agentOrb, agentName);
    const agentMode = document.createElement("span");
    agentMode.className = "agent-mode";
    agentHead.append(agentId, agentMode);

    const thread = document.createElement("div");
    thread.className = "thread";
    thread.setAttribute("role", "log");
    thread.setAttribute("aria-live", "polite");

    const suggestionsWrap = document.createElement("div");
    suggestionsWrap.className = "suggestions-wrap";
    const suggestions = document.createElement("div");
    suggestions.className = "suggestions";
    suggestions.setAttribute("role", "group");
    suggestions.setAttribute("aria-label", "AI 操作建议");

    const composer = document.createElement("form");
    composer.className = "composer";
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "输入短指令改写标题，例如：更简洁一点";
    input.setAttribute("aria-label", "向助手发送改写指令");
    input.maxLength = 48;
    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "send-btn";
    sendBtn.setAttribute("aria-label", "发送指令");
    sendBtn.appendChild(createIconSvg("send"));
    composer.append(input, sendBtn);

    suggestionsWrap.append(suggestions, composer);
    paneAgent.append(agentHead, thread, suggestionsWrap);

    stage.append(paneWork, divider, paneAgent);

    // Floating Light Receipt Toast
    const receipt = document.createElement("div");
    receipt.className = "receipt";
    receipt.dataset.open = "false";
    const receiptLeft = document.createElement("span");
    receiptLeft.className = "receipt-left";
    receiptLeft.appendChild(createIconSvg("check", true));
    const receiptText = document.createElement("span");
    receiptText.className = "receipt-text";
    receiptLeft.appendChild(receiptText);
    const undoBtn = document.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "undo-btn";
    undoBtn.append(createIconSvg("undo"), document.createTextNode("撤销"));
    receipt.append(receiptLeft, undoBtn);

    const liveRegion = document.createElement("div");
    liveRegion.className = "sr-only";
    liveRegion.setAttribute("aria-live", "polite");

    frame.append(topbar, stage, receipt, liveRegion);
    root.appendChild(frame);

    this._frame = frame;
    this._frameTitle = frameTitle;
    this._orientBtn = orientBtn;
    this._stage = stage;
    this._workBadge = workBadge;
    this._workRatioTag = workRatioTag;
    this._workHero = workHero;
    this._workTitle = workTitle;
    this._workSub = workSub;
    this._metricsGrid = metricsGrid;
    this._compareBox = compareBox;
    this._ctaRow = ctaRow;
    this._ctaBtn = ctaBtn;
    this._ctaNote = ctaNote;
    this._divider = divider;
    this._handleBtn = handleBtn;
    this._ratioChip = ratioChip;
    this._agentMode = agentMode;
    this._thread = thread;
    this._suggestions = suggestions;
    this._composer = composer;
    this._input = input;
    this._receipt = receipt;
    this._receiptText = receiptText;
    this._undoBtn = undoBtn;
    this._liveRegion = liveRegion;
  }

  connectedCallback() {
    this._connected = true;
    this._ac?.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._orientation = this.getAttribute("orientation") === "horizontal" ? "horizontal" : "vertical";
    const initDetent = Number(this.getAttribute("detent"));
    this._detent = Number.isInteger(initDetent) ? clamp(initDetent, 0, 2) : 1;
    this._ratio = DETENTS[this._detent];

    const scen = this.getAttribute("scenario");
    if (scen && Object.hasOwn(SCENARIOS, scen) && scen !== this._scenarioKey) {
      this._scenarioKey = scen;
      this._state = cloneScenario(scen);
      this._history = [];
    }

    this._syncOrientationUi();
    this._syncHandleA11y();
    this._renderAll();

    // Pointer drag on divider / handle
    this._divider.addEventListener("pointerdown", (e) => this._onDown(e), { signal });
    this._divider.addEventListener("pointermove", (e) => this._onMove(e), { signal });
    this._divider.addEventListener("pointerup", (e) => this._onUp(e, false), { signal });
    this._divider.addEventListener("pointercancel", (e) => this._onUp(e, true), { signal });
    this._divider.addEventListener("lostpointercapture", (e) => {
      if (e.target === this._divider) this._onUp(e, true);
    }, { signal });
    this._divider.addEventListener("dblclick", () => this.snapTo(1), { signal });

    // Keyboard & click on handle
    this._handleBtn.addEventListener("click", (e) => {
      if (e.detail === 0) this.snapTo((this._detent + 1) % 3);
    }, { signal });
    this._handleBtn.addEventListener("keydown", (e) => this._onHandleKey(e), { signal });

    // Top detent quick pills
    for (const btn of this._detentBtns) {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.detent);
        if (Number.isInteger(idx)) this.snapTo(idx);
      }, { signal });
    }

    // Orientation button
    this._orientBtn.addEventListener("click", () => {
      this.setOrientation(this._orientation === "vertical" ? "horizontal" : "vertical");
    }, { signal });

    // Workspace CTA interactive feedback
    this._ctaBtn.addEventListener("click", () => {
      this._flashBlock("cta");
      this._showReceipt(`预览交互：已触发「${this._state.ctaLabel}」`, false);
    }, { signal });

    // Composer form submit
    this._composer.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = this._input.value.trim();
      if (!text) return;
      this._input.value = "";
      this._applyCustomPrompt(text);
    }, { signal });

    // Undo button
    this._undoBtn.addEventListener("click", () => this.undoLast(), { signal });

    // Measure axis size cleanly
    this._ro?.disconnect();
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this._stage);
    this._measure();
  }

  disconnectedCallback() {
    this._connected = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._receiptTimer !== null) {
      clearTimeout(this._receiptTimer);
      this._receiptTimer = null;
    }
    if (this._flashTimer !== null) {
      clearTimeout(this._flashTimer);
      this._flashTimer = null;
    }
    this._drag = null;
    this._phase = "rest";
    this._vel = 0;
    this._ro?.disconnect();
    this._ro = null;
    this._ac?.abort();
    this._ac = null;
  }

  attributeChangedCallback(name, before, after) {
    if (before === after || !this._connected) return;
    if (name === "orientation") {
      const next = after === "horizontal" ? "horizontal" : "vertical";
      if (next !== this._orientation) {
        this._orientation = next;
        this._syncOrientationUi();
        this._measure(true);
      }
    } else if (name === "detent") {
      const idx = Number(after);
      if (Number.isInteger(idx)) this.snapTo(clamp(idx, 0, 2));
    } else if (name === "scenario") {
      const key = Object.hasOwn(SCENARIOS, after) ? after : "release";
      if (key !== this._scenarioKey) {
        this._scenarioKey = key;
        this._state = cloneScenario(key);
        this._history = [];
        this._hideReceipt();
        this._renderAll();
      }
    } else if (name === "handle-label") {
      this._syncHandleA11y();
    } else if (name === "reduced-motion") {
      if (this._reduced && this._rafId) {
        this.snapTo(this._detent);
      }
    }
  }

  get _reduced() {
    return Boolean(this._mq?.matches) || this.hasAttribute("reduced-motion");
  }

  _measure(forceReset = false) {
    const rawSize = this._orientation === "horizontal"
      ? this._stage.clientWidth
      : this._stage.clientHeight;
    if (!rawSize || rawSize <= HANDLE_SIZE + 40) return;
    const prevUsable = this._usable;
    this._usable = rawSize - HANDLE_SIZE;
    if (forceReset || (!this._drag && (!this._rafId || Math.abs(prevUsable - this._usable) > 2))) {
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = 0;
        this._vel = 0;
        this._phase = "rest";
        this._frame.dataset.phase = "rest";
      }
      this._ratio = DETENTS[this._detent];
      this._pos = this._ratio * this._usable;
      this._applyVisualPos(this._pos, 0);
    }
  }

  _stopsPx() {
    return DETENTS.map((r) => r * this._usable);
  }

  _band(excess) {
    const d = Math.max(24, this._usable * BAND_SPAN);
    return (excess * d * RUBBER_COEFF) / (d + RUBBER_COEFF * excess);
  }

  _unband(shown) {
    const d = Math.max(24, this._usable * BAND_SPAN);
    return (shown * d) / (RUBBER_COEFF * Math.max(1, d - shown));
  }

  _shape(rawPx) {
    const lo = DETENTS[2] * this._usable;
    const hi = DETENTS[0] * this._usable;
    if (this._reduced) return clamp(rawPx, lo, hi);
    if (rawPx > hi) return hi + this._band(rawPx - hi);
    if (rawPx < lo) return lo - this._band(lo - rawPx);
    return rawPx;
  }

  _unshape(posPx) {
    const lo = DETENTS[2] * this._usable;
    const hi = DETENTS[0] * this._usable;
    if (posPx > hi) return hi + this._unband(posPx - hi);
    if (posPx < lo) return lo - this._unband(lo - posPx);
    return posPx;
  }

  _applyVisualPos(px, over = 0) {
    const minSafe = 52;
    const maxSafe = Math.max(minSafe + 20, this._usable - 52);
    const clampedPx = clamp(px, minSafe, maxSafe);
    this._pos = clampedPx;
    this._ratio = clamp(clampedPx / Math.max(1, this._usable), 0.14, 0.86);
    this._stage.style.setProperty("--a-size", `${clampedPx.toFixed(1)}px`);

    const pctA = Math.round(this._ratio * 100);
    const pctB = 100 - pctA;
    this._ratioChip.textContent = `${pctA} / ${pctB}`;
    this._workRatioTag.textContent = `${pctA}%`;
    this._handleBtn.setAttribute("aria-valuenow", String(pctA));
    this._handleBtn.setAttribute(
      "aria-valuetext",
      `${DETENT_LABELS[this._detent]}，工作区占比 ${pctA}%`
    );

    const workCompact = this._ratio < 0.34;
    const agentCompact = this._ratio > 0.66;
    this._frame.dataset.workCompact = String(workCompact);
    this._frame.dataset.agentCompact = String(agentCompact);

    this.dispatchEvent(new CustomEvent("dp-split-drag", {
      bubbles: true,
      composed: true,
      detail: {
        ratio: Number(this._ratio.toFixed(3)),
        detent: this._detent,
        velocity: Math.round(this._vel),
        phase: this._phase,
        over: Number(over.toFixed(1)),
        orientation: this._orientation,
      },
    }));
  }

  _onDown(e) {
    if (this._drag || e.button !== 0) return;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    const coord = this._orientation === "horizontal" ? e.clientX : e.clientY;
    const unshaped = this._unshape(this._pos);
    this._drag = {
      id: e.pointerId,
      startCoord: coord,
      startRaw: unshaped,
      moved: false,
      samples: [{ t: e.timeStamp || performance.now(), pos: this._pos }],
    };
    this._vel = 0;
    this._phase = "dragging";
    this._frame.dataset.phase = "dragging";
    try {
      this._divider.setPointerCapture(e.pointerId);
    } catch {}
  }

  _onMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const coord = this._orientation === "horizontal" ? e.clientX : e.clientY;
    const delta = coord - d.startCoord;
    if (!d.moved && Math.abs(delta) >= SLOP) d.moved = true;
    if (!d.moved) return;

    const raw = d.startRaw + delta;
    const lo = DETENTS[2] * this._usable;
    const hi = DETENTS[0] * this._usable;
    const shaped = this._shape(raw);
    const over = raw > hi ? raw - hi : raw < lo ? lo - raw : 0;

    const now = e.timeStamp || performance.now();
    d.samples.push({ t: now, pos: shaped });
    while (d.samples.length > 2 && now - d.samples[0].t > 90) {
      d.samples.shift();
    }
    const first = d.samples[0];
    const dt = now - first.t;
    this._vel = dt > 4 ? clamp(((shaped - first.pos) / dt) * 1000, -5200, 5200) : 0;
    this._applyVisualPos(shaped, over);
  }

  _onUp(e, cancelled) {
    const d = this._drag;
    if (!d || (e && e.pointerId !== undefined && e.pointerId !== d.id)) return;
    this._drag = null;
    try {
      if (this._divider.hasPointerCapture(d.id)) this._divider.releasePointerCapture(d.id);
    } catch {}

    if (!d.moved && !cancelled) {
      this.snapTo((this._detent + 1) % 3);
      return;
    }

    const now = (e && e.timeStamp) || performance.now();
    const last = d.samples[d.samples.length - 1];
    let vel = this._vel;
    if (!last || now - last.t > 75 || cancelled) vel = 0;

    this._commitByMomentum(vel);
  }

  _commitByMomentum(velocityPx) {
    const stops = this._stopsPx();
    if (this._reduced) {
      const idx = this._nearestDetent(this._pos, stops);
      this.snapTo(idx, 0);
      return;
    }
    const projected = this._pos + (velocityPx / 1000) * (DECAY / (1 - DECAY)) * 0.28;
    let targetIdx = this._nearestDetent(projected, stops);

    // 轻甩手势若方向明确但未越过中点，允许顺势跨入相邻档位
    if (Math.abs(velocityPx) >= FLICK_VEL && targetIdx === this._detent) {
      if (velocityPx > 0 && this._detent > 0) targetIdx = this._detent - 1;
      else if (velocityPx < 0 && this._detent < 2) targetIdx = this._detent + 1;
    }
    this.snapTo(targetIdx, velocityPx);
  }

  _nearestDetent(px, stops) {
    let bestIdx = 1;
    let bestDist = Infinity;
    for (let i = 0; i < stops.length; i++) {
      const dist = Math.abs(px - stops[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  snapTo(index, initialVelocity = 0) {
    const nextIdx = clamp(Math.round(index), 0, 2);
    const prevIdx = this._detent;
    this._detent = nextIdx;
    this._syncDetentUi();

    const targetPx = DETENTS[nextIdx] * this._usable;

    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }

    if (this._reduced || !this._usable) {
      this._vel = 0;
      this._phase = "rest";
      this._frame.dataset.phase = "rest";
      this._applyVisualPos(targetPx, 0);
      this._emitDetentChange(prevIdx, initialVelocity);
      return;
    }

    const brisk = Math.abs(initialVelocity) >= FLICK_VEL || Math.abs(targetPx - this._pos) > this._usable * 0.3;
    const omega = (2 * Math.PI) / SPRING_RESPONSE;
    const zeta = brisk ? 0.74 : 0.88;
    this._vel = clamp(initialVelocity, -4200, 4200);
    this._phase = "spring";
    this._frame.dataset.phase = "spring";

    let prevTime = performance.now();
    const tick = (now) => {
      if (!this.isConnected) {
        this._rafId = 0;
        return;
      }
      const dt = Math.min(0.032, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const disp = this._pos - targetPx;
      const acc = -omega * omega * disp - 2 * zeta * omega * this._vel;
      this._vel += acc * dt;
      const nextPos = this._pos + this._vel * dt;

      if (Math.abs(nextPos - targetPx) < 0.35 && Math.abs(this._vel) < 6) {
        this._vel = 0;
        this._phase = "rest";
        this._frame.dataset.phase = "rest";
        this._rafId = 0;
        this._applyVisualPos(targetPx, 0);
        return;
      }
      this._applyVisualPos(nextPos, 0);
      this._rafId = requestAnimationFrame(tick);
    };

    this._emitDetentChange(prevIdx, initialVelocity);
    this._rafId = requestAnimationFrame(tick);
  }

  fling(velocityPxPerSec) {
    if (!Number.isFinite(velocityPxPerSec)) return;
    this._commitByMomentum(velocityPxPerSec);
  }

  setOrientation(mode) {
    const next = mode === "horizontal" ? "horizontal" : "vertical";
    if (next === this._orientation) return;
    this._orientation = next;
    this.setAttribute("orientation", next);
    this._syncOrientationUi();
    this._measure(true);
    this._announce(next === "horizontal" ? "已切换为左右分屏" : "已切换为上下分屏");
    this.dispatchEvent(new CustomEvent("dp-orientation-change", {
      bubbles: true,
      composed: true,
      detail: { orientation: next },
    }));
  }

  _onHandleKey(e) {
    const isH = this._orientation === "horizontal";
    let next = null;
    if ((!isH && e.key === "ArrowDown") || (isH && e.key === "ArrowRight")) {
      next = clamp(this._detent - 1, 0, 2);
    } else if ((!isH && e.key === "ArrowUp") || (isH && e.key === "ArrowLeft")) {
      next = clamp(this._detent + 1, 0, 2);
    } else if (e.key === "Home" || e.key === "1") {
      next = 0;
    } else if (e.key === "0" || e.key === "2") {
      next = 1;
    } else if (e.key === "End" || e.key === "3") {
      next = 2;
    }
    if (next === null) return;
    e.preventDefault();
    this.snapTo(next);
  }

  _syncOrientationUi() {
    this._frame.dataset.orientation = this._orientation;
    this._handleBtn.setAttribute(
      "aria-orientation",
      this._orientation === "vertical" ? "horizontal" : "vertical"
    );
    this._orientBtn.replaceChildren(
      createIconSvg(this._orientation === "vertical" ? "splitH" : "splitV")
    );
    this._orientBtn.setAttribute(
      "aria-label",
      this._orientation === "vertical" ? "切换为左右分屏" : "切换为上下分屏"
    );
  }

  _syncDetentUi() {
    this._frame.dataset.detent = DETENT_KEYS[this._detent];
    this._agentMode.textContent = DETENT_LABELS[this._detent];
    this._detentBtns.forEach((btn, idx) => {
      btn.setAttribute("aria-pressed", String(idx === this._detent));
    });
  }

  _syncHandleA11y() {
    const label = this.getAttribute("handle-label")
      || "分屏拖动把手：上下或左右方向键切换三档，1/2/3 直达，回车循环";
    this._handleBtn.setAttribute("aria-label", label);
  }

  _emitDetentChange(prevIdx, velocity) {
    if (prevIdx !== this._detent) {
      this._announce(`已切换至${DETENT_LABELS[this._detent]}`);
    }
    this.dispatchEvent(new CustomEvent("dp-detent-change", {
      bubbles: true,
      composed: true,
      detail: {
        detent: this._detent,
        name: DETENT_LABELS[this._detent],
        ratio: DETENTS[this._detent],
        velocity: Math.round(velocity),
        orientation: this._orientation,
      },
    }));
  }

  applySuggestion(id) {
    const scen = Object.hasOwn(SCENARIOS, this._scenarioKey) ? SCENARIOS[this._scenarioKey] : SCENARIOS.release;
    const item = scen.suggestions.find((s) => s.id === id);
    if (!item) return;

    this._pushHistory(item.label);
    item.mutate(this._state);
    if (!this._state.appliedIds.includes(item.id)) {
      this._state.appliedIds.push(item.id);
    }
    this._state.messages.push(
      { role: "user", text: item.userText },
      { role: "agent", text: item.agentText }
    );
    if (this._state.messages.length > 10) {
      this._state.messages = this._state.messages.slice(-10);
    }

    this._renderAll();
    this._flashBlock(item.targetBlock);
    this._showReceipt(`已更新：${item.label}`, true);

    this.dispatchEvent(new CustomEvent("dp-apply", {
      bubbles: true,
      composed: true,
      detail: {
        id: item.id,
        label: item.label,
        summary: item.agentText,
        undoAvailable: this._history.length > 0,
      },
    }));
  }

  _applyCustomPrompt(text) {
    this._pushHistory("自定义改写");
    this._state.headline = text;
    this._state.badge = "实时改写";
    this._state.messages.push(
      { role: "user", text },
      { role: "agent", text: `已将预览主标题实时更新为「${text}」。` }
    );
    if (this._state.messages.length > 10) {
      this._state.messages = this._state.messages.slice(-10);
    }
    this._renderAll();
    this._flashBlock("hero");
    this._showReceipt("已按指令更新主标题", true);
    this.dispatchEvent(new CustomEvent("dp-apply", {
      bubbles: true,
      composed: true,
      detail: {
        id: "custom",
        label: "自定义改写",
        summary: text,
        undoAvailable: this._history.length > 0,
      },
    }));
  }

  _pushHistory(label) {
    const snap = {
      label,
      state: {
        ...this._state,
        metrics: this._state.metrics.map((m) => ({ ...m })),
        compareRows: this._state.compareRows.map((r) => ({ ...r })),
        messages: this._state.messages.map((m) => ({ ...m })),
        appliedIds: [...this._state.appliedIds],
      },
    };
    this._history.push(snap);
    if (this._history.length > 12) this._history.shift();
    this._lastUndoLabel = label;
  }

  undoLast() {
    if (!this._history.length) return;
    const prev = this._history.pop();
    this._state = prev.state;
    this._renderAll();
    this._showReceipt(`已撤销「${prev.label}」`, this._history.length > 0);
    this.dispatchEvent(new CustomEvent("dp-undo", {
      bubbles: true,
      composed: true,
      detail: { label: prev.label },
    }));
  }

  resetDemo() {
    this._state = cloneScenario(this._scenarioKey);
    this._history = [];
    this._hideReceipt();
    this._renderAll();
    this.snapTo(1);
  }

  getState() {
    return {
      orientation: this._orientation,
      detent: this._detent,
      detentName: DETENT_LABELS[this._detent],
      ratio: Number(this._ratio.toFixed(3)),
      phase: this._phase,
      velocity: Math.round(this._vel),
      historyLength: this._history.length,
    };
  }

  _flashBlock(blockName) {
    const targets = [this._workHero, this._metricsGrid, this._compareBox, this._ctaRow];
    targets.forEach((el) => delete el.dataset.flash);
    const match = targets.find((el) => el.dataset.block === blockName);
    if (!match) return;
    match.dataset.flash = "true";
    if (this._flashTimer !== null) clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => {
      this._flashTimer = null;
      delete match.dataset.flash;
    }, 950);
  }

  _showReceipt(message, showUndo) {
    this._receiptText.textContent = message;
    this._undoBtn.hidden = !showUndo;
    this._receipt.dataset.open = "true";
    this._announce(message);
    if (this._receiptTimer !== null) clearTimeout(this._receiptTimer);
    this._receiptTimer = setTimeout(() => {
      this._receiptTimer = null;
      this._hideReceipt();
    }, 3600);
  }

  _hideReceipt() {
    this._receipt.dataset.open = "false";
  }

  _announce(text) {
    this._liveRegion.textContent = "";
    this._liveRegion.textContent = text;
  }

  _renderAll() {
    this._syncDetentUi();
    const s = this._state;
    this._frameTitle.textContent = s.workspaceTitle;
    this._workBadge.textContent = s.badge;
    this._workTitle.textContent = s.headline;
    this._workSub.textContent = s.subtitle;

    // Metrics
    this._metricsGrid.replaceChildren();
    s.metrics.forEach((m, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "metric";
      btn.setAttribute("aria-pressed", String(Boolean(m.pinned)));

      const lbl = document.createElement("span");
      lbl.className = "metric-label";
      lbl.textContent = m.label;

      const row = document.createElement("span");
      row.className = "metric-val-row";
      const val = document.createElement("span");
      val.className = "metric-val";
      val.textContent = m.value;
      row.appendChild(val);

      if (m.delta) {
        const delta = document.createElement("span");
        delta.className = "metric-delta";
        delta.textContent = m.delta;
        row.appendChild(delta);
      }
      btn.append(lbl, row);

      btn.addEventListener("click", () => {
        this._state.metrics[index].pinned = !this._state.metrics[index].pinned;
        this._renderAll();
        this._showReceipt(
          this._state.metrics[index].pinned
            ? `已固定指标「${m.label}」`
            : `已取消固定「${m.label}」`,
          false
        );
      });
      this._metricsGrid.appendChild(btn);
    });

    // Compare Box
    this._compareBox.hidden = !s.compareVisible;
    this._compareBox.replaceChildren();
    if (s.compareVisible) {
      const cTitle = document.createElement("div");
      cTitle.className = "compare-title";
      cTitle.textContent = s.compareTitle;
      this._compareBox.appendChild(cTitle);
      s.compareRows.forEach((r) => {
        const row = document.createElement("div");
        row.className = "compare-row";
        const name = document.createElement("span");
        name.textContent = r.name;
        const num = document.createElement("span");
        num.className = "compare-num";
        num.textContent = r.value;
        const track = document.createElement("div");
        track.className = "compare-track";
        const fill = document.createElement("div");
        fill.className = "compare-fill";
        fill.dataset.strong = String(Boolean(r.strong));
        fill.style.width = `${clamp(r.pct, 8, 100)}%`;
        track.appendChild(fill);
        row.append(name, num, track);
        this._compareBox.appendChild(row);
      });
    }

    // CTA
    this._ctaBtn.textContent = s.ctaLabel;
    this._ctaBtn.dataset.emphasized = String(Boolean(s.ctaEmphasized));
    this._ctaNote.textContent = s.ctaNote;

    // Messages
    this._thread.replaceChildren();
    s.messages.forEach((m) => {
      const bubble = document.createElement("div");
      bubble.className = "msg";
      bubble.dataset.role = m.role === "user" ? "user" : "agent";
      bubble.textContent = m.text;
      this._thread.appendChild(bubble);
    });
    this._thread.scrollTop = this._thread.scrollHeight;

    // Suggestions
    const scenDef = Object.hasOwn(SCENARIOS, this._scenarioKey) ? SCENARIOS[this._scenarioKey] : SCENARIOS.release;
    this._suggestions.replaceChildren();
    scenDef.suggestions.forEach((item) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.dataset.applied = String(s.appliedIds.includes(item.id));
      chip.append(createIconSvg(item.icon), document.createTextNode(item.label));
      chip.addEventListener("click", () => this.applySuggestion(item.id));
      this._suggestions.appendChild(chip);
    });
  }
}

if (!customElements.get("dp-mobile-agent-split")) {
  customElements.define("dp-mobile-agent-split", DpMobileAgentSplit);
}
