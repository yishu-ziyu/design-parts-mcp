// dp-semantic-canvas-lasso.js — 零依赖原生 Web Component：语义画布套索归拢
// 自由手绘套索圈选散落便签 → 弹簧自动排成语义分组簇 + 簇标题胶囊 + 虚线红桥标出矛盾观点

const CONFLICT_PAIR = ["n4", "n5"];

const NOTES = [
  {
    id: "n1",
    text: "启动首屏加载偏慢，弱网等了快四秒",
    source: "iOS 访谈",
    theme: "perf",
    sentiment: "neg",
    urgency: "p0",
    tone: "amber",
    tilt: -3.1,
    slot: { col: 0, row: 0, dx: 0.02, dy: 0.04 },
  },
  {
    id: "n4",
    text: "编辑区按钮太多，希望默认收成极简模式",
    source: "新客调研",
    theme: "layout",
    sentiment: "neg",
    urgency: "p1",
    tone: "rose",
    tilt: 2.9,
    slot: { col: 1, row: 0, dx: 0.01, dy: 0.14 },
  },
  {
    id: "n7",
    text: "批量导出 PDF 偶尔会漏掉脚注编号",
    source: "版本反馈",
    theme: "export",
    sentiment: "neg",
    urgency: "p0",
    tone: "sky",
    tilt: -2.4,
    slot: { col: 2, row: 0, dx: 0.02, dy: 0.02 },
  },
  {
    id: "n3",
    text: "弱网缓存改完后列表滑动顺了很多",
    source: "内测回访",
    theme: "perf",
    sentiment: "pos",
    urgency: "p2",
    tone: "mint",
    tilt: 2.2,
    slot: { col: 3, row: 0, dx: -0.01, dy: 0.12 },
  },
  {
    id: "n10",
    text: "导出带批注的文档时，能勾选隐藏内部草稿吗",
    source: "法务审校",
    theme: "export",
    sentiment: "neu",
    urgency: "p1",
    tone: "sky",
    tilt: 1.9,
    slot: { col: 0, row: 1, dx: 0.06, dy: 0.06 },
  },
  {
    id: "n9",
    text: "希望支持自定义快捷键映射，习惯单手操作",
    source: "键盘重度",
    theme: "layout",
    sentiment: "neu",
    urgency: "p1",
    tone: "lilac",
    tilt: -1.8,
    slot: { col: 1, row: 1, dx: 0.11, dy: 0.02 },
  },
  {
    id: "n8",
    text: "分享只读链接给客户审阅，零注册就能看",
    source: "设计团队",
    theme: "export",
    sentiment: "pos",
    urgency: "p2",
    tone: "mint",
    tilt: 3.2,
    slot: { col: 2, row: 1, dx: 0.16, dy: 0.08 },
  },
  {
    id: "n6",
    text: "深色主题下的层级对比很舒服，久看眼睛不累",
    source: "社区好评",
    theme: "layout",
    sentiment: "pos",
    urgency: "p2",
    tone: "mint",
    tilt: -2.6,
    slot: { col: 0, row: 2, dx: 0.03, dy: 0.04 },
  },
  {
    id: "n2",
    text: "离线切回在线时偶发草稿未及时同步",
    source: "同步日志",
    theme: "perf",
    sentiment: "neg",
    urgency: "p0",
    tone: "amber",
    tilt: 2.5,
    slot: { col: 1, row: 2, dx: 0.08, dy: 0.1 },
  },
  {
    id: "n5",
    text: "常用排版开关别藏进二级菜单，最好全铺开",
    source: "重度作者",
    theme: "layout",
    sentiment: "neu",
    urgency: "p1",
    tone: "rose",
    tilt: -2.9,
    slot: { col: 2, row: 2, dx: 0.15, dy: 0.03 },
  },
];

const MODES = {
  theme: {
    label: "按主题聚",
    short: "主题",
    order: ["perf", "layout", "export"],
    groups: {
      perf: {
        title: "性能与同步",
        summary: "首屏加载与弱网离线同步需优先收敛",
        badge: "核心链路",
        hue: "amber",
      },
      layout: {
        title: "界面与密度",
        summary: "深色可读性获赞，但控件显隐存在两极诉求",
        badge: "含观点冲突",
        hue: "violet",
      },
      export: {
        title: "导出与协作",
        summary: "只读分享体验良好，PDF 脚注与草稿过滤待补齐",
        badge: "交付外发",
        hue: "sky",
      },
    },
  },
  sentiment: {
    label: "按情绪聚",
    short: "情绪",
    order: ["neg", "neu", "pos"],
    groups: {
      neg: {
        title: "痛点吐槽",
        summary: "集中在首屏慢、同步漏项与界面过载",
        badge: "负向反馈",
        hue: "rose",
      },
      neu: {
        title: "改进建议",
        summary: "期待更高操作效率：全铺开关、快捷键与草稿过滤",
        badge: "建设诉求",
        hue: "sky",
      },
      pos: {
        title: "正向认可",
        summary: "弱网滑动顺滑、深色舒适度与免登分享已成口碑亮点",
        badge: "已验证优势",
        hue: "mint",
      },
    },
  },
  urgency: {
    label: "按紧急度排",
    short: "紧急度",
    order: ["p0", "p1", "p2"],
    groups: {
      p0: {
        title: "P0 阻断修复",
        summary: "直接影响首屏可用性、数据同步与导出完整性",
        badge: "本轮必修",
        hue: "rose",
      },
      p1: {
        title: "P1 迭代优化",
        summary: "界面密度分歧、快捷键与批注过滤纳入下个迭代",
        badge: "排期收敛",
        hue: "amber",
      },
      p2: {
        title: "P2 持续观察",
        summary: "保持正向口碑项不退化，持续跟踪体验指标",
        badge: "口碑守卫",
        hue: "mint",
      },
    },
  },
};

const TONE_META = {
  amber: { dot: "#d97706", darkDot: "#f59e0b" },
  rose: { dot: "#dc2626", darkDot: "#f87171" },
  sky: { dot: "#0284c7", darkDot: "#38bdf8" },
  mint: { dot: "#059669", darkDot: "#34d399" },
  lilac: { dot: "#7c3aed", darkDot: "#a78bfa" },
  violet: { dot: "#7c3aed", darkDot: "#a78bfa" },
};

const SVG_NS = "http://www.w3.org/2000/svg";

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 820px;
  box-sizing: border-box;
  font-family: var(--dp-font, system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif);
  color: var(--dp-ink, #18181b);
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f5f4f0);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #6b7280);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 14px);
  --_card-bg: var(--dp-surface, #ffffff);
  --_card-shadow: 0 2px 6px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
  --_card-shadow-lift: 0 10px 22px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06);
  --_cluster-bg: rgba(255, 255, 255, 0.62);
  --_conflict: #dc2626;
  --_conflict-soft: rgba(220, 38, 38, 0.11);
  --_dot-color: var(--dp-line, rgba(24, 24, 27, 0.13));
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #16161a);
  --_subtle: var(--dp-surface-subtle, #111115);
  --_ink: var(--dp-ink, #f4f4f6);
  --_muted: var(--dp-muted, #9ca3af);
  --_accent: var(--dp-accent, #60a5fa);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_card-bg: var(--dp-surface, #1e1f25);
  --_card-shadow: 0 3px 10px rgba(0, 0, 0, 0.34), 0 1px 2px rgba(0, 0, 0, 0.25);
  --_card-shadow-lift: 0 12px 26px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.32);
  --_cluster-bg: rgba(255, 255, 255, 0.04);
  --_conflict: #f87171;
  --_conflict-soft: rgba(248, 113, 113, 0.16);
  --_dot-color: var(--dp-line, rgba(255, 255, 255, 0.11));
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

:host([theme="dark"]) .shell {
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42);
}

/* 顶栏 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--_line);
  background: var(--_surface);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand-icon {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--_accent) 13%, transparent);
  color: var(--_accent);
  flex-shrink: 0;
}

.brand-title {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
  white-space: nowrap;
}

.brand-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
  white-space: nowrap;
}

.toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  max-width: 100%;
}

.seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  gap: 2px;
  border-radius: calc(var(--_radius) * 0.65);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  max-width: 100%;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 9px;
  border-radius: calc(var(--_radius) * 0.5);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, box-shadow 160ms ease-out;
}

.seg-btn[aria-checked="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

.seg-btn:focus-visible,
.action-btn:focus-visible,
.note-card:focus-visible,
.cluster-pill:focus-visible,
.conflict-pill:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.action-btn {
  appearance: none;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: calc(var(--_radius) * 0.6);
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
}

.action-btn:active {
  transform: scale(0.97);
}

.action-btn.primary {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.action-btn.ghost {
  background: transparent;
}

.action-btn[hidden] {
  display: none;
}

/* 白板主舞台 */
.stage-wrap {
  position: relative;
  width: 100%;
  background-color: var(--_subtle);
  background-image: radial-gradient(circle, var(--_dot-color) 1.1px, transparent 1.1px);
  background-size: 20px 20px;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: crosshair;
  overflow: hidden;
  transition: height 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* 分组簇底框层 */
.clusters-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
}

.cluster-zone {
  position: absolute;
  border-radius: calc(var(--_radius) * 0.9);
  background: var(--_cluster-bg);
  border: 1.5px dashed var(--_line);
  pointer-events: none;
  opacity: 0;
  transform: scale(0.95);
  transition: opacity 260ms ease-out, transform 300ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ease-out, background-color 180ms ease-out;
}

.cluster-zone.visible {
  opacity: 1;
  transform: scale(1);
}

.cluster-zone.focused {
  border-color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 6%, var(--_cluster-bg));
}

.cluster-zone.unselected-dock {
  border-style: dotted;
  background: color-mix(in srgb, var(--_subtle) 75%, transparent);
}

.cluster-pill {
  position: absolute;
  top: -13px;
  left: 50%;
  transform: translateX(-50%) scale(0.94);
  pointer-events: auto;
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  max-width: calc(100% - 12px);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  cursor: pointer;
  opacity: 0;
  transition: opacity 220ms ease-out, transform 260ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease-out, background-color 160ms ease-out;
}

.cluster-zone.visible .cluster-pill {
  opacity: 1;
  transform: translateX(-50%) scale(1);
}

.cluster-zone.focused .cluster-pill {
  border-color: var(--_accent);
  color: var(--_accent);
}

.cluster-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.cluster-count {
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  font-weight: 500;
}

.dock-label {
  position: absolute;
  top: -10px;
  left: 12px;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--_muted);
  background: var(--_subtle);
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid var(--_line);
}

/* 便签层 */
.notes-layer {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

.note-card {
  position: absolute;
  top: 0;
  left: 0;
  appearance: none;
  text-align: left;
  font: inherit;
  padding: 9px 10px 9px 11px;
  border-radius: calc(var(--_radius) * 0.72);
  background: var(--_card-bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  box-shadow: var(--_card-shadow);
  pointer-events: auto;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 5px;
  transform-origin: center center;
  will-change: transform;
  transition: border-color 160ms ease-out, box-shadow 180ms ease-out, opacity 220ms ease-out, background-color 180ms ease-out;
}

.note-card::before {
  content: "";
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--_note-stripe, var(--_accent));
  opacity: 0.82;
}

.note-card[data-in-lasso="true"],
.note-card[aria-pressed="true"] {
  border-color: var(--_accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--_accent) 24%, transparent), var(--_card-shadow-lift);
  z-index: 5;
}

.note-card[data-conflict-active="true"] {
  border-color: var(--_conflict);
  box-shadow: 0 0 0 2px var(--_conflict-soft), var(--_card-shadow-lift);
}

.note-card[data-dimmed="true"] {
  opacity: 0.34;
}

.note-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  color: var(--_muted);
  line-height: 1.2;
}

.note-source {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-tag {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--_subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
  white-space: nowrap;
  flex-shrink: 0;
}

.note-card[data-conflict-badge="true"] .note-tag {
  border-color: color-mix(in srgb, var(--_conflict) 45%, transparent);
  background: var(--_conflict-soft);
  color: var(--_conflict);
  font-weight: 600;
}

.note-text {
  font-size: 12px;
  line-height: 1.42;
  color: var(--_ink);
  font-weight: 450;
  word-break: break-word;
}

/* SVG 覆盖层：红桥 + 自由套索 */
.overlay-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 6;
  overflow: visible;
}

.lasso-fill {
  fill: color-mix(in srgb, var(--_accent) 11%, transparent);
  stroke: var(--_accent);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 6 5;
  animation: dp-dash-march 0.7s linear infinite;
}

.conflict-glow {
  fill: none;
  stroke: var(--_conflict);
  stroke-opacity: 0.16;
  stroke-width: 7;
  stroke-linecap: round;
}

.conflict-path {
  fill: none;
  stroke: var(--_conflict);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-dasharray: 6 5;
  animation: dp-dash-march 1.1s linear infinite;
}

.conflict-anchor {
  fill: var(--_surface);
  stroke: var(--_conflict);
  stroke-width: 2;
}

/* 冲突胶囊 + 套索计数气泡 */
.float-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 8;
}

.conflict-pill {
  position: absolute;
  transform: translate(-50%, -50%) scale(0.95);
  pointer-events: auto;
  appearance: none;
  border: 1px solid color-mix(in srgb, var(--_conflict) 55%, transparent);
  background: var(--_surface);
  color: var(--_conflict);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(220, 38, 38, 0.18);
  cursor: pointer;
  opacity: 0;
  transition: opacity 220ms ease-out, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease-out, color 160ms ease-out;
}

.conflict-pill.visible {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}

.conflict-pill[aria-pressed="true"] {
  background: var(--_conflict);
  color: #ffffff;
  border-color: var(--_conflict);
}

.lasso-badge {
  position: absolute;
  transform: translate(12px, -28px);
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--_accent);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.22);
  opacity: 0;
  transition: opacity 120ms ease-out;
}

.lasso-badge.visible {
  opacity: 1;
}

/* 底部语义解读条 */
.footer-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 10px 14px;
  border-top: 1px solid var(--_line);
  background: var(--_surface);
  font-size: 12px;
  line-height: 1.45;
}

.status-text {
  color: var(--_muted);
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 220px;
  min-width: 0;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--_accent);
  flex-shrink: 0;
}

.status-dot.conflict {
  background: var(--_conflict);
}

.status-msg {
  color: var(--_ink);
  font-weight: 450;
}

.kbd-hints {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--_muted);
  font-size: 11px;
  flex-shrink: 0;
}

.kbd {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  line-height: 1.4;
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

@keyframes dp-dash-march {
  to {
    stroke-dashoffset: -22;
  }
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--_ink);
  }
  .action-btn:hover {
    border-color: var(--_accent);
    color: var(--_accent);
  }
  .action-btn.primary:hover {
    color: #ffffff;
    filter: brightness(1.07);
  }
  .note-card:hover {
    border-color: color-mix(in srgb, var(--_accent) 55%, var(--_line));
    box-shadow: var(--_card-shadow-lift);
  }
  .cluster-pill:hover {
    border-color: var(--_accent);
    color: var(--_accent);
  }
  .conflict-pill:hover {
    background: var(--_conflict);
    color: #ffffff;
  }
}

@media (max-width: 560px) {
  .topbar {
    padding: 10px 10px;
    gap: 8px;
  }
  .brand-title {
    font-size: 13px;
  }
  .seg-btn {
    padding: 4px 7px;
    font-size: 11.5px;
  }
  .action-btn {
    padding: 4px 8px;
    font-size: 11.5px;
  }
  .note-card {
    padding: 7px 8px 7px 9px;
    gap: 4px;
  }
  .note-text {
    font-size: 11.5px;
    line-height: 1.38;
  }
  .footer-bar {
    padding: 9px 10px;
    font-size: 11.5px;
  }
  .kbd-hints {
    display: none;
  }
}

:host([reduced-motion]) .lasso-fill,
:host([reduced-motion]) .conflict-path {
  animation: none;
}

:host([reduced-motion]) .stage-wrap,
:host([reduced-motion]) .cluster-zone,
:host([reduced-motion]) .cluster-pill,
:host([reduced-motion]) .conflict-pill,
:host([reduced-motion]) .note-card {
  transition-duration: 1ms;
}

@media (prefers-reduced-motion: reduce) {
  .lasso-fill,
  .conflict-path {
    animation: none;
  }
  .stage-wrap,
  .cluster-zone,
  .cluster-pill,
  .conflict-pill,
  .note-card {
    transition-duration: 1ms;
  }
}
`;

function pointInPolygon(px, py, poly) {
  if (poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

class DpSemanticCanvasLasso extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._ro = null;
    this._rafId = 0;
    this._demoRafId = 0;
    this._zoneRafId = 0;
    this._timers = new Set();
    this._lastZones = [];

    this._mode = "theme";
    this._clustered = false;
    this._clusteredIds = new Set();
    this._selectedIds = new Set();
    this._lassoHitIds = new Set();
    this._focusedCluster = null;
    this._conflictFocused = false;

    this._drawing = false;
    this._pointerId = null;
    this._lassoPts = [];
    this._canvasW = 780;
    this._canvasH = 440;

    // 物理弹簧状态表：id -> { x, y, vx, vy, tx, ty, rot, vrot, trot, w, h, delay }
    this._phys = new Map();
    this._noteEls = new Map();
    this._clusterMeta = [];
    this._lastFrameTs = 0;
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }

    const attrMode = this.getAttribute("mode");
    if (attrMode && Object.hasOwn(MODES, attrMode)) {
      this._mode = attrMode;
    }

    this._cleanupBindings();
    this._ac = new AbortController();
    this._bindEvents(this._ac.signal);

    this._ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        if (w > 40 && Math.abs(w - this._canvasW) >= 2) {
          this._canvasW = w;
          this._relayout(true);
        }
      }
    });
    this._ro.observe(this._stageEl);

    // 首帧测量实际宽度并落位
    this._rafId = requestAnimationFrame(() => {
      this._rafId = 0;
      const w = Math.round(this._stageEl.clientWidth);
      if (w > 40) this._canvasW = w;
      this._syncModeUI();
      this._relayout(true);
      this._updateStatus();
    });
  }

  disconnectedCallback() {
    this._cleanupBindings();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "mode" && newVal && Object.hasOwn(MODES, newVal)) {
      this.setMode(newVal, { silent: true });
    } else if (name === "theme") {
      this._refreshNoteStripes();
      if (this._clustered && this._lastZones.length) {
        this._renderClusterZones(this._lastZones);
      }
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion()) {
        this._snapAllToTargets();
      }
    }
  }

  _cleanupBindings() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._demoRafId) {
      cancelAnimationFrame(this._demoRafId);
      this._demoRafId = 0;
    }
    if (this._zoneRafId) {
      cancelAnimationFrame(this._zoneRafId);
      this._zoneRafId = 0;
    }
    for (const id of this._timers) {
      clearTimeout(id);
    }
    this._timers.clear();
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    this._drawing = false;
    this._pointerId = null;
    this._lassoPts = [];
    this._lassoHitIds.clear();
    if (this._lassoPathEl) this._lassoPathEl.setAttribute("d", "");
    if (this._lassoBadgeEl) this._lassoBadgeEl.classList.remove("visible");
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  _buildDom() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const shell = document.createElement("section");
    shell.className = "shell";
    shell.setAttribute("aria-label", "语义画布套索归拢白板");

    // 顶栏
    const topbar = document.createElement("header");
    topbar.className = "topbar";

    const brand = document.createElement("div");
    brand.className = "brand";

    const iconWrap = document.createElement("span");
    iconWrap.className = "brand-icon";
    iconWrap.setAttribute("aria-hidden", "true");
    const iconSvg = createSvgEl("svg", {
      width: "15",
      height: "15",
      viewBox: "0 0 20 20",
      fill: "none",
    });
    iconSvg.appendChild(
      createSvgEl("path", {
        d: "M4.5 11.5C3.2 8.2 5.4 4.2 9.8 3.8C14.3 3.4 17.1 6.7 16.3 10.6C15.5 14.3 11.2 15.8 7.8 14.8C5.9 14.2 4.9 13 4.5 11.5Z",
        stroke: "currentColor",
        "stroke-width": "1.7",
        "stroke-dasharray": "3 2.5",
      })
    );
    iconSvg.appendChild(
      createSvgEl("circle", { cx: "7.8", cy: "15.1", r: "2", fill: "currentColor" })
    );
    iconWrap.appendChild(iconSvg);

    const title = document.createElement("span");
    title.className = "brand-title";
    title.textContent = "反馈白板 · 语义套索";

    const count = document.createElement("span");
    count.className = "brand-count";
    count.textContent = `${NOTES.length} 条便签`;
    this._countEl = count;

    brand.append(iconWrap, title, count);

    const right = document.createElement("div");
    right.className = "toolbar-right";

    const seg = document.createElement("div");
    seg.className = "seg";
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", "语义归拢维度");
    this._modeBtns = new Map();
    for (const key of ["theme", "sentiment", "urgency"]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", key === this._mode ? "true" : "false");
      btn.dataset.mode = key;
      btn.textContent = MODES[key].label;
      seg.appendChild(btn);
      this._modeBtns.set(key, btn);
    }

    const actions = document.createElement("div");
    actions.className = "actions";

    const clusterSelBtn = document.createElement("button");
    clusterSelBtn.type = "button";
    clusterSelBtn.className = "action-btn primary";
    clusterSelBtn.hidden = true;
    clusterSelBtn.textContent = "归拢已选";
    this._clusterSelBtn = clusterSelBtn;

    const gatherBtn = document.createElement("button");
    gatherBtn.type = "button";
    gatherBtn.className = "action-btn primary";
    gatherBtn.textContent = "全盘语义归拢";
    this._gatherBtn = gatherBtn;

    const scatterBtn = document.createElement("button");
    scatterBtn.type = "button";
    scatterBtn.className = "action-btn ghost";
    scatterBtn.hidden = true;
    scatterBtn.textContent = "拆散还原";
    this._scatterBtn = scatterBtn;

    actions.append(clusterSelBtn, gatherBtn, scatterBtn);
    right.append(seg, actions);
    topbar.append(brand, right);

    // 白板主区
    const stage = document.createElement("div");
    stage.className = "stage-wrap";
    stage.setAttribute("role", "region");
    stage.setAttribute("aria-label", "便签画布，可手绘套索或键盘点选便签后归拢");
    stage.setAttribute("data-dp-clip-ok", "1");
    stage.style.height = `${this._canvasH}px`;
    this._stageEl = stage;

    const clustersLayer = document.createElement("div");
    clustersLayer.className = "clusters-layer";
    this._clustersLayer = clustersLayer;

    const notesLayer = document.createElement("div");
    notesLayer.className = "notes-layer";
    this._notesLayer = notesLayer;

    // 渲染 10 张便签
    for (const note of NOTES) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "note-card";
      card.dataset.id = note.id;
      card.setAttribute("aria-pressed", "false");

      const meta = document.createElement("div");
      meta.className = "note-meta";

      const src = document.createElement("span");
      src.className = "note-source";
      src.textContent = note.source;

      const tag = document.createElement("span");
      tag.className = "note-tag";
      tag.textContent = note.urgency.toUpperCase();

      meta.append(src, tag);

      const txt = document.createElement("div");
      txt.className = "note-text";
      txt.textContent = note.text;

      card.append(meta, txt);
      notesLayer.appendChild(card);

      this._noteEls.set(note.id, { card, tag });
      this._phys.set(note.id, {
        x: 20,
        y: 20,
        vx: 0,
        vy: 0,
        tx: 20,
        ty: 20,
        rot: note.tilt,
        vrot: 0,
        trot: note.tilt,
        w: 164,
        h: 78,
        delay: 0,
      });
    }

    // SVG 覆盖层
    const svg = createSvgEl("svg", {
      class: "overlay-svg",
      "aria-hidden": "true",
    });
    const conflictGroup = createSvgEl("g");
    const conflictGlow = createSvgEl("path", { class: "conflict-glow" });
    const conflictPath = createSvgEl("path", { class: "conflict-path" });
    const anchorA = createSvgEl("circle", { class: "conflict-anchor", r: "4" });
    const anchorB = createSvgEl("circle", { class: "conflict-anchor", r: "4" });
    conflictGroup.style.display = "none";
    conflictGroup.append(conflictGlow, conflictPath, anchorA, anchorB);

    const lassoPath = createSvgEl("path", { class: "lasso-fill", d: "" });

    svg.append(conflictGroup, lassoPath);
    this._svgEl = svg;
    this._conflictGroupEl = conflictGroup;
    this._conflictGlowEl = conflictGlow;
    this._conflictPathEl = conflictPath;
    this._anchorAEl = anchorA;
    this._anchorBEl = anchorB;
    this._lassoPathEl = lassoPath;

    // 浮动徽标层（红桥中点按钮 + 套索实时计数）
    const floatLayer = document.createElement("div");
    floatLayer.className = "float-layer";

    const conflictPill = document.createElement("button");
    conflictPill.type = "button";
    conflictPill.className = "conflict-pill";
    conflictPill.setAttribute("aria-pressed", "false");
    conflictPill.textContent = "观点冲突";
    this._conflictPillEl = conflictPill;

    const lassoBadge = document.createElement("div");
    lassoBadge.className = "lasso-badge";
    lassoBadge.setAttribute("aria-hidden", "true");
    this._lassoBadgeEl = lassoBadge;

    floatLayer.append(conflictPill, lassoBadge);

    stage.append(clustersLayer, notesLayer, svg, floatLayer);

    // 底部解读栏
    const footer = document.createElement("footer");
    footer.className = "footer-bar";

    const statusText = document.createElement("div");
    statusText.className = "status-text";

    const statusDot = document.createElement("span");
    statusDot.className = "status-dot";
    this._statusDotEl = statusDot;

    const statusMsg = document.createElement("span");
    statusMsg.className = "status-msg";
    this._statusMsgEl = statusMsg;

    statusText.append(statusDot, statusMsg);

    const hints = document.createElement("div");
    hints.className = "kbd-hints";
    const h1 = document.createElement("span");
    const k1 = document.createElement("span");
    k1.className = "kbd";
    k1.textContent = "G";
    h1.append(k1, " 归拢");

    const h2 = document.createElement("span");
    const k2 = document.createElement("span");
    k2.className = "kbd";
    k2.textContent = "R";
    h2.append(k2, " 拆散");

    hints.append(h1, h2);

    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    this._liveEl = live;

    footer.append(statusText, hints, live);

    shell.append(topbar, stage, footer);
    root.appendChild(shell);

    this._refreshNoteStripes();
  }

  _refreshNoteStripes() {
    const isDark = this.getAttribute("theme") === "dark";
    for (const note of NOTES) {
      const refs = this._noteEls.get(note.id);
      if (!refs) continue;
      const meta = Object.hasOwn(TONE_META, note.tone) ? TONE_META[note.tone] : TONE_META.amber;
      refs.card.style.setProperty("--_note-stripe", isDark ? meta.darkDot : meta.dot);
    }
  }

  _bindEvents(signal) {
    // 维度切换
    for (const [key, btn] of this._modeBtns.entries()) {
      btn.addEventListener(
        "click",
        () => {
          this.setMode(key);
        },
        { signal }
      );
      btn.addEventListener(
        "keydown",
        (e) => {
          const keys = ["theme", "sentiment", "urgency"];
          const idx = keys.indexOf(key);
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = keys[(idx + 1) % keys.length];
            this.setMode(next);
            this._modeBtns.get(next)?.focus();
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            const prev = keys[(idx + keys.length - 1) % keys.length];
            this.setMode(prev);
            this._modeBtns.get(prev)?.focus();
          }
        },
        { signal }
      );
    }

    // 工具栏按钮
    this._gatherBtn.addEventListener("click", () => this.gatherAll(), { signal });
    this._scatterBtn.addEventListener("click", () => this.scatter(), { signal });
    this._clusterSelBtn.addEventListener(
      "click",
      () => {
        if (this._selectedIds.size >= 2) {
          this.clusterIds([...this._selectedIds]);
        } else {
          this.gatherAll();
        }
      },
      { signal }
    );

    // 冲突红桥胶囊点击
    this._conflictPillEl.addEventListener(
      "click",
      (e) => {
        e.stopPropagation();
        this._toggleConflictFocus();
      },
      { signal }
    );

    // 便签点击（支持多选框选或退出聚焦）
    for (const note of NOTES) {
      const refs = this._noteEls.get(note.id);
      if (!refs) continue;
      refs.card.addEventListener(
        "click",
        (e) => {
          e.stopPropagation();
          if (this._conflictFocused && !CONFLICT_PAIR.includes(note.id)) {
            this._setConflictFocus(false);
          }
          if (this._selectedIds.has(note.id)) {
            this._selectedIds.delete(note.id);
          } else {
            this._selectedIds.add(note.id);
          }
          this._focusedCluster = null;
          this._syncCardDecorations();
          this._syncActionButtons();
          this._updateStatus();
          this._announce(
            `${this._selectedIds.has(note.id) ? "已选中" : "已取消"}「${note.text}」，当前选中 ${this._selectedIds.size} 张`
          );
        },
        { signal }
      );
    }

    // 白板自由套索手绘（Pointer Events）
    this._stageEl.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        // 点在交互按钮上不启动套索
        const path = e.composedPath();
        for (const node of path) {
          if (node === this._stageEl) break;
          if (
            node instanceof HTMLElement &&
            (node.classList.contains("note-card") ||
              node.classList.contains("cluster-pill") ||
              node.classList.contains("conflict-pill"))
          ) {
            return;
          }
        }
        this._cancelDemo();
        const rect = this._stageEl.getBoundingClientRect();
        const x = clamp(e.clientX - rect.left, 0, this._canvasW);
        const y = clamp(e.clientY - rect.top, 0, this._canvasH);

        this._drawing = true;
        this._pointerId = e.pointerId;
        this._lassoPts = [{ x, y }];
        this._lassoHitIds.clear();
        try {
          this._stageEl.setPointerCapture(e.pointerId);
        } catch {}
        this._renderLassoVisual(x, y);
      },
      { signal }
    );

    this._stageEl.addEventListener(
      "pointermove",
      (e) => {
        if (!this._drawing || e.pointerId !== this._pointerId) return;
        const rect = this._stageEl.getBoundingClientRect();
        const x = clamp(e.clientX - rect.left, 0, this._canvasW);
        const y = clamp(e.clientY - rect.top, 0, this._canvasH);
        const last = this._lassoPts[this._lassoPts.length - 1];
        const dist = Math.hypot(x - last.x, y - last.y);
        if (dist >= 5) {
          this._lassoPts.push({ x, y });
          this._evaluateLassoHits();
          this._renderLassoVisual(x, y);
        }
      },
      { signal }
    );

    const finishLasso = (e) => {
      if (!this._drawing || e.pointerId !== this._pointerId) return;
      this._drawing = false;
      try {
        this._stageEl.releasePointerCapture(e.pointerId);
      } catch {}
      this._pointerId = null;

      const hits = [...this._lassoHitIds];
      const ptsCount = this._lassoPts.length;
      this._lassoPts = [];
      this._lassoHitIds.clear();
      this._lassoPathEl.setAttribute("d", "");
      this._lassoBadgeEl.classList.remove("visible");

      if (hits.length >= 2) {
        this._selectedIds.clear();
        this.clusterIds(hits);
      } else if (hits.length === 1) {
        this._selectedIds.clear();
        this._selectedIds.add(hits[0]);
        this._syncCardDecorations();
        this._syncActionButtons();
        this._updateStatus("只圈中 1 张便签，至少圈选 2 张即可触发语义归拢。");
      } else if (ptsCount <= 3) {
        // 空白处轻点：清空选中与焦点
        let changed = false;
        if (this._selectedIds.size > 0) {
          this._selectedIds.clear();
          changed = true;
        }
        if (this._focusedCluster) {
          this._focusedCluster = null;
          changed = true;
        }
        if (this._conflictFocused) {
          this._setConflictFocus(false);
          changed = true;
        }
        if (changed) {
          this._syncCardDecorations();
          this._syncClusterZoneFocus();
          this._syncActionButtons();
          this._updateStatus();
        }
      } else {
        this._syncCardDecorations();
        this._updateStatus("套索内未圈中便签，试试画大一圈包住几张反馈卡。");
      }
    };

    this._stageEl.addEventListener("pointerup", finishLasso, { signal });
    this._stageEl.addEventListener("pointercancel", finishLasso, { signal });

    // 组件内键盘快捷键
    this.shadowRoot.addEventListener(
      "keydown",
      (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === "g") {
          e.preventDefault();
          if (this._selectedIds.size >= 2) {
            this.clusterIds([...this._selectedIds]);
          } else {
            this.gatherAll();
          }
        } else if (k === "r" || e.key === "Escape") {
          e.preventDefault();
          if (this._conflictFocused) {
            this._setConflictFocus(false);
          } else if (this._clustered || this._selectedIds.size > 0) {
            this.scatter();
          }
        } else if (k === "a") {
          e.preventDefault();
          for (const n of NOTES) this._selectedIds.add(n.id);
          this._syncCardDecorations();
          this._syncActionButtons();
          this._updateStatus("已全选 10 张便签，按 G 或点「归拢已选」即可语义分组。");
        }
      },
      { signal }
    );
  }

  // ---------- 公共 API ----------

  setMode(mode, opts = {}) {
    if (!Object.hasOwn(MODES, mode)) return;
    const changed = this._mode !== mode;
    this._mode = mode;
    this._focusedCluster = null;
    this._syncModeUI();
    if (this._clustered) {
      this._relayout(false);
    } else {
      this._syncCardDecorations();
      this._updateStatus();
    }
    if (changed && !opts.silent) {
      this.dispatchEvent(
        new CustomEvent("dp-mode-change", {
          bubbles: true,
          composed: true,
          detail: { mode: this._mode },
        })
      );
      this._announce(`已切换为${MODES[this._mode].label}`);
    }
  }

  gatherAll() {
    this._cancelDemo();
    this._selectedIds.clear();
    this.clusterIds(NOTES.map((n) => n.id));
  }

  clusterIds(ids) {
    const valid = new Set(ids.filter((id) => this._noteEls.has(id)));
    if (valid.size < 2) return;
    this._clustered = true;
    this._clusteredIds = valid;
    this._selectedIds.clear();
    this._focusedCluster = null;
    this._conflictFocused = false;
    this._syncActionButtons();
    this._relayout(false);

    const hasConflict = this._hasVisibleConflict();
    this.dispatchEvent(
      new CustomEvent("dp-cluster", {
        bubbles: true,
        composed: true,
        detail: {
          mode: this._mode,
          noteIds: [...valid],
          clusterCount: this._clusterMeta.length,
          hasConflict,
        },
      })
    );
    this._announce(
      `已按${MODES[this._mode].short}将 ${valid.size} 张便签归拢为 ${this._clusterMeta.length} 个语义簇${
        hasConflict ? "，检测到 1 组矛盾观点已用红桥标出" : ""
      }`
    );
  }

  scatter() {
    this._cancelDemo();
    this._clustered = false;
    this._clusteredIds.clear();
    this._selectedIds.clear();
    this._focusedCluster = null;
    this._conflictFocused = false;
    this._syncActionButtons();
    this._relayout(false);
    this.dispatchEvent(
      new CustomEvent("dp-scatter", {
        bubbles: true,
        composed: true,
        detail: { mode: this._mode },
      })
    );
    this._announce("已拆散还原全部 10 张散落便签");
  }

  demoLasso() {
    this._cancelDemo();
    if (this._isReducedMotion()) {
      this.gatherAll();
      return Promise.resolve();
    }
    if (this._clustered) {
      this.scatter();
    }
    return new Promise((resolve) => {
      const startTs = performance.now();
      const duration = 740;
      const cx = this._canvasW * 0.5;
      const cy = this._canvasH * 0.5;
      const rx = Math.max(100, this._canvasW * 0.44);
      const ry = Math.max(110, this._canvasH * 0.42);
      const totalSteps = 44;

      const step = (now) => {
        const t = clamp((now - startTs) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - t, 2.2);
        const count = Math.max(2, Math.floor(eased * totalSteps));
        const pts = [];
        for (let i = 0; i <= count; i++) {
          const angle = -Math.PI * 0.72 + (i / totalSteps) * Math.PI * 2.02;
          const wobble = Math.sin(angle * 3) * 8;
          pts.push({
            x: clamp(cx + Math.cos(angle) * (rx + wobble), 8, this._canvasW - 8),
            y: clamp(cy + Math.sin(angle) * (ry + wobble * 0.6), 8, this._canvasH - 8),
          });
        }
        this._lassoPts = pts;
        this._evaluateLassoHits();
        const tip = pts[pts.length - 1];
        this._renderLassoVisual(tip.x, tip.y);

        if (t < 1) {
          this._demoRafId = requestAnimationFrame(step);
        } else {
          this._demoRafId = 0;
          const timerId = setTimeout(() => {
            this._timers.delete(timerId);
            this._lassoPts = [];
            this._lassoHitIds.clear();
            this._lassoPathEl.setAttribute("d", "");
            this._lassoBadgeEl.classList.remove("visible");
            this.gatherAll();
            resolve();
          }, 120);
          this._timers.add(timerId);
        }
      };

      this._demoRafId = requestAnimationFrame(step);
    });
  }

  _cancelDemo() {
    if (this._demoRafId) {
      cancelAnimationFrame(this._demoRafId);
      this._demoRafId = 0;
    }
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
  }

  // ---------- 布局计算 ----------

  _relayout(immediate) {
    const W = Math.max(260, this._canvasW);
    const mobile = W < 600;
    const modeDef = MODES[this._mode];

    if (!this._clustered) {
      // 散落态：宽屏 4-3-3 有机错落，窄屏 2 列 5 行零溢出
      this._clusterMeta = [];
      this._renderClusterZones([]);
      const padX = mobile ? 10 : 18;
      const padY = mobile ? 14 : 20;
      const cardW = mobile ? Math.floor((W - padX * 2 - 10) / 2) : Math.min(176, Math.floor((W - padX * 2 - 36) / 4));

      // 先统一设置宽度以便精确量测高度
      for (const note of NOTES) {
        const refs = this._noteEls.get(note.id);
        refs.card.style.width = `${cardW}px`;
      }

      if (mobile) {
        const rowHeights = [0, 0, 0, 0, 0];
        NOTES.forEach((note, idx) => {
          const r = Math.floor(idx / 2);
          const h = Math.max(66, this._noteEls.get(note.id).card.offsetHeight || 74);
          if (h > rowHeights[r]) rowHeights[r] = h;
        });

        let curY = padY;
        const rowYs = [];
        for (let r = 0; r < rowHeights.length; r++) {
          rowYs.push(curY);
          curY += rowHeights[r] + 12;
        }
        this._canvasH = Math.max(430, curY + 10);

        NOTES.forEach((note, idx) => {
          const r = Math.floor(idx / 2);
          const c = idx % 2;
          const jitterX = (idx % 3 === 0 ? 3 : -2);
          const jitterY = c === 1 ? 4 : 0;
          const tx = clamp(padX + c * (cardW + 10) + jitterX, 6, W - cardW - 6);
          const ty = rowYs[r] + jitterY;
          const p = this._phys.get(note.id);
          p.w = cardW;
          p.h = Math.max(66, this._noteEls.get(note.id).card.offsetHeight || 74);
          p.tx = tx;
          p.ty = ty;
          p.trot = clamp(note.tilt * 0.65, -2.2, 2.2);
          p.delay = idx * 14;
        });
      } else {
        const colCounts = [4, 3, 3];
        const rowCards = [[], [], []];
        for (const note of NOTES) {
          rowCards[note.slot.row].push(note);
        }
        const rowMaxH = rowCards.map((arr) =>
          arr.reduce((m, n) => Math.max(m, this._noteEls.get(n.id).card.offsetHeight || 78), 76)
        );
        const rowGap = 36;
        const totalH = padY * 2 + rowMaxH[0] + rowMaxH[1] + rowMaxH[2] + rowGap * 2 + 24;
        this._canvasH = Math.max(430, totalH);

        const rowBaseY = [
          padY + 6,
          padY + rowMaxH[0] + rowGap + 10,
          padY + rowMaxH[0] + rowMaxH[1] + rowGap * 2 + 12,
        ];

        NOTES.forEach((note, idx) => {
          const r = note.slot.row;
          const nCols = colCounts[r];
          const innerW = W - padX * 2 - cardW;
          const fracX = nCols === 4 ? note.slot.col / 3 : (note.slot.col + 0.25) / 2.5;
          const rawX = padX + fracX * innerW + note.slot.dx * 40;
          const tx = clamp(rawX, padX, W - padX - cardW);
          const ty = clamp(rowBaseY[r] + note.slot.dy * 90, padY, this._canvasH - 96);

          const p = this._phys.get(note.id);
          p.w = cardW;
          p.h = Math.max(70, this._noteEls.get(note.id).card.offsetHeight || 78);
          p.tx = tx;
          p.ty = ty;
          p.trot = note.tilt;
          p.delay = idx * 14;
        });
      }
    } else {
      // 语义归拢态：按当前维度分簇
      const grouped = new Map();
      for (const gKey of modeDef.order) grouped.set(gKey, []);
      const unclustered = [];

      for (const note of NOTES) {
        if (this._clusteredIds.has(note.id)) {
          const key = note[this._mode];
          if (grouped.has(key)) grouped.get(key).push(note);
        } else {
          unclustered.push(note);
        }
      }

      const activeGroups = modeDef.order
        .map((key) => {
          const list = grouped.get(key) || [];
          // 若矛盾双方落在同一簇内，自动排到相邻首位以便留出干净红桥走廊
          const hasA = list.some((n) => n.id === CONFLICT_PAIR[0]);
          const hasB = list.some((n) => n.id === CONFLICT_PAIR[1]);
          if (hasA && hasB) {
            list.sort((a, b) => {
              const ia = CONFLICT_PAIR.indexOf(a.id);
              const ib = CONFLICT_PAIR.indexOf(b.id);
              if (ia !== -1 && ib !== -1) return ia - ib;
              if (ia !== -1) return -1;
              if (ib !== -1) return 1;
              return 0;
            });
          } else if (hasA && this._mode === "sentiment") {
            // 按情绪分簇时：桌面放顶部横向跨列、窄屏放簇底纵向跨簇
            list.sort((a, b) => {
              if (a.id === CONFLICT_PAIR[0]) return mobile ? 1 : -1;
              if (b.id === CONFLICT_PAIR[0]) return mobile ? -1 : 1;
              return 0;
            });
          } else if (hasB && this._mode === "sentiment") {
            list.sort((a, b) => {
              if (a.id === CONFLICT_PAIR[1]) return -1;
              if (b.id === CONFLICT_PAIR[1]) return 1;
              return 0;
            });
          }
          return { key, notes: list };
        })
        .filter((g) => g.notes.length > 0);

      const zones = [];
      let totalCanvasH = 420;

      if (mobile) {
        // 移动端：单列垂直堆叠簇，簇内双列卡片，零溢出
        const padX = 10;
        const zoneW = W - padX * 2;
        const cardW = Math.floor((zoneW - 24) / 2);
        for (const note of NOTES) {
          this._noteEls.get(note.id).card.style.width = `${cardW}px`;
        }

        let curY = 24;
        let staggerIdx = 0;

        for (const g of activeGroups) {
          const gMeta = Object.hasOwn(modeDef.groups, g.key) ? modeDef.groups[g.key] : modeDef.groups[modeDef.order[0]];
          const innerTop = curY + 22;
          let yInZone = innerTop;

          for (let i = 0; i < g.notes.length; i += 2) {
            const leftNote = g.notes[i];
            const rightNote = g.notes[i + 1];
            const hL = Math.max(66, this._noteEls.get(leftNote.id).card.offsetHeight || 74);
            const hR = rightNote
              ? Math.max(66, this._noteEls.get(rightNote.id).card.offsetHeight || 74)
              : 0;
            const rowH = Math.max(hL, hR);

            const pL = this._phys.get(leftNote.id);
            pL.w = cardW;
            pL.h = hL;
            pL.tx = padX + 8;
            pL.ty = yInZone;
            pL.trot = 0;
            pL.delay = staggerIdx++ * 20;

            if (rightNote) {
              const pR = this._phys.get(rightNote.id);
              pR.w = cardW;
              pR.h = hR;
              pR.tx = padX + 8 + cardW + 8;
              pR.ty = yInZone;
              pR.trot = 0;
              pR.delay = staggerIdx++ * 20;
            }
            const isConflictRow =
              rightNote &&
              CONFLICT_PAIR.includes(leftNote.id) &&
              CONFLICT_PAIR.includes(rightNote.id);
            yInZone += rowH + (isConflictRow ? 34 : 10);
          }

          const zoneH = yInZone - curY + 4;
          zones.push({
            key: g.key,
            title: gMeta.title,
            summary: gMeta.summary,
            hue: gMeta.hue,
            count: g.notes.length,
            x: padX,
            y: curY,
            w: zoneW,
            h: zoneH,
          });
          const hasCrossBelow =
            this._mode === "sentiment" &&
            g.key === "neg" &&
            this._hasVisibleConflict();
          curY += zoneH + (hasCrossBelow ? 40 : 24);
        }

        if (unclustered.length > 0) {
          const dockTop = curY + 4;
          let yDock = dockTop + 18;
          for (let i = 0; i < unclustered.length; i += 2) {
            const leftNote = unclustered[i];
            const rightNote = unclustered[i + 1];
            const hL = Math.max(66, this._noteEls.get(leftNote.id).card.offsetHeight || 74);
            const hR = rightNote
              ? Math.max(66, this._noteEls.get(rightNote.id).card.offsetHeight || 74)
              : 0;
            const rowH = Math.max(hL, hR);

            const pL = this._phys.get(leftNote.id);
            pL.w = cardW;
            pL.h = hL;
            pL.tx = padX + 8;
            pL.ty = yDock;
            pL.trot = leftNote.tilt * 0.4;
            pL.delay = 40;

            if (rightNote) {
              const pR = this._phys.get(rightNote.id);
              pR.w = cardW;
              pR.h = hR;
              pR.tx = padX + 8 + cardW + 8;
              pR.ty = yDock;
              pR.trot = rightNote.tilt * 0.4;
              pR.delay = 55;
            }
            yDock += rowH + 8;
          }
          zones.push({
            key: "__unselected__",
            isDock: true,
            title: `未圈选 · ${unclustered.length} 张`,
            x: padX,
            y: dockTop,
            w: zoneW,
            h: yDock - dockTop + 4,
          });
          curY = yDock + 14;
        }
        totalCanvasH = Math.max(360, curY);
      } else {
        // 桌面端：1~3 列横排语义簇
        const cols = activeGroups.length;
        const padX = 16;
        const colGap = 14;
        const zoneW = Math.min(268, Math.floor((W - padX * 2 - colGap * (cols - 1)) / cols));
        const totalRowW = zoneW * cols + colGap * (cols - 1);
        const startX = Math.floor((W - totalRowW) / 2);
        const cardW = zoneW - 20;

        for (const note of NOTES) {
          this._noteEls.get(note.id).card.style.width = `${cardW}px`;
        }

        const topY = 28;
        let maxZoneBottom = topY + 200;
        let staggerIdx = 0;

        activeGroups.forEach((g, colIdx) => {
          const gMeta = Object.hasOwn(modeDef.groups, g.key) ? modeDef.groups[g.key] : modeDef.groups[modeDef.order[0]];
          const zx = startX + colIdx * (zoneW + colGap);
          let cy = topY + 24;

          for (let ni = 0; ni < g.notes.length; ni++) {
            const note = g.notes[ni];
            const nextNote = g.notes[ni + 1];
            const h = Math.max(70, this._noteEls.get(note.id).card.offsetHeight || 78);
            const p = this._phys.get(note.id);
            p.w = cardW;
            p.h = h;
            p.tx = zx + 10;
            p.ty = cy;
            p.trot = 0;
            p.delay = staggerIdx++ * 22;
            const pairGap =
              nextNote &&
              CONFLICT_PAIR.includes(note.id) &&
              CONFLICT_PAIR.includes(nextNote.id);
            cy += h + (pairGap ? 38 : 10);
          }

          const zh = cy - topY + 4;
          zones.push({
            key: g.key,
            title: gMeta.title,
            summary: gMeta.summary,
            hue: gMeta.hue,
            count: g.notes.length,
            x: zx,
            y: topY,
            w: zoneW,
            h: zh,
          });
          if (topY + zh > maxZoneBottom) maxZoneBottom = topY + zh;
        });

        let curBottom = maxZoneBottom + 20;

        if (unclustered.length > 0) {
          const dockTop = maxZoneBottom + 22;
          const dockW = W - padX * 2;
          const perRow = Math.min(4, Math.max(2, Math.floor((dockW - 16) / 168)));
          const dockCardW = Math.min(180, Math.floor((dockW - 20 - (perRow - 1) * 10) / perRow));
          for (const note of unclustered) {
            this._noteEls.get(note.id).card.style.width = `${dockCardW}px`;
          }

          let yDock = dockTop + 20;
          for (let i = 0; i < unclustered.length; i += perRow) {
            const slice = unclustered.slice(i, i + perRow);
            let rowMaxH = 70;
            slice.forEach((n) => {
              const h = Math.max(68, this._noteEls.get(n.id).card.offsetHeight || 76);
              if (h > rowMaxH) rowMaxH = h;
            });
            slice.forEach((n, idxInRow) => {
              const p = this._phys.get(n.id);
              p.w = dockCardW;
              p.h = Math.max(68, this._noteEls.get(n.id).card.offsetHeight || 76);
              p.tx = padX + 10 + idxInRow * (dockCardW + 10);
              p.ty = yDock;
              p.trot = clamp(n.tilt * 0.45, -1.8, 1.8);
              p.delay = 40 + idxInRow * 16;
            });
            yDock += rowMaxH + 10;
          }
          zones.push({
            key: "__unselected__",
            isDock: true,
            title: `未圈选 · ${unclustered.length} 张`,
            x: padX,
            y: dockTop,
            w: dockW,
            h: yDock - dockTop + 4,
          });
          curBottom = yDock + 14;
        }
        totalCanvasH = Math.max(410, curBottom);
      }

      this._canvasH = totalCanvasH;
      this._clusterMeta = zones.filter((z) => !z.isDock);
      this._renderClusterZones(zones);
    }

    this._stageEl.style.height = `${this._canvasH}px`;
    this._syncCardDecorations();
    this._syncActionButtons();
    this._updateStatus();

    if (immediate || this._isReducedMotion()) {
      this._snapAllToTargets();
    } else {
      this._startSpringLoop();
    }
  }

  _renderClusterZones(zones) {
    this._lastZones = zones;
    if (this._zoneRafId) {
      cancelAnimationFrame(this._zoneRafId);
      this._zoneRafId = 0;
    }
    this._clustersLayer.textContent = "";
    const isDark = this.getAttribute("theme") === "dark";
    const signal = this._ac?.signal;
    const boxes = [];

    for (const z of zones) {
      const box = document.createElement("div");
      box.className = z.isDock ? "cluster-zone unselected-dock" : "cluster-zone";
      box.dataset.clusterKey = z.key;
      box.style.left = `${z.x}px`;
      box.style.top = `${z.y}px`;
      box.style.width = `${z.w}px`;
      box.style.height = `${z.h}px`;

      if (z.isDock) {
        const lbl = document.createElement("span");
        lbl.className = "dock-label";
        lbl.textContent = z.title;
        box.appendChild(lbl);
      } else {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "cluster-pill";
        pill.setAttribute("aria-pressed", this._focusedCluster === z.key ? "true" : "false");

        const dot = document.createElement("span");
        dot.className = "cluster-dot";
        const tone = Object.hasOwn(TONE_META, z.hue) ? TONE_META[z.hue] : TONE_META.amber;
        dot.style.background = isDark ? tone.darkDot : tone.dot;

        const name = document.createElement("span");
        name.textContent = z.title;

        const cnt = document.createElement("span");
        cnt.className = "cluster-count";
        cnt.textContent = `· ${z.count}`;

        pill.append(dot, name, cnt);
        pill.addEventListener(
          "click",
          (e) => {
            e.stopPropagation();
            this._conflictFocused = false;
            this._focusedCluster = this._focusedCluster === z.key ? null : z.key;
            this._syncClusterZoneFocus();
            this._syncCardDecorations();
            this._updateStatus();
            if (this._focusedCluster) {
              this._announce(`已聚焦「${z.title}」簇：${z.summary}`);
            }
          },
          signal ? { signal } : undefined
        );
        box.appendChild(pill);
      }

      this._clustersLayer.appendChild(box);
      boxes.push(box);
    }

    if (boxes.length) {
      if (this._isReducedMotion()) {
        for (const b of boxes) b.classList.add("visible");
      } else {
        this._zoneRafId = requestAnimationFrame(() => {
          this._zoneRafId = 0;
          for (const b of boxes) b.classList.add("visible");
        });
      }
    }
    this._syncClusterZoneFocus();
  }

  _syncClusterZoneFocus() {
    const zones = this._clustersLayer.querySelectorAll(".cluster-zone");
    for (const z of zones) {
      const key = z.dataset.clusterKey;
      const isFocused = Boolean(this._focusedCluster && key === this._focusedCluster);
      z.classList.toggle("focused", isFocused);
      const pill = z.querySelector(".cluster-pill");
      if (pill) pill.setAttribute("aria-pressed", isFocused ? "true" : "false");
    }
  }

  // ---------- 弹簧物理引擎 ----------

  _snapAllToTargets() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    for (const [id, p] of this._phys.entries()) {
      p.x = p.tx;
      p.y = p.ty;
      p.vx = 0;
      p.vy = 0;
      p.rot = p.trot;
      p.vrot = 0;
      p.delay = 0;
      this._applyCardTransform(id, p);
    }
    this._updateConflictBridge();
  }

  _startSpringLoop() {
    this._lastFrameTs = performance.now();
    if (this._rafId) return;

    const tick = (now) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - this._lastFrameTs) / 1000));
      this._lastFrameTs = now;
      const dtMs = dt * 1000;

      const k = 230;
      const c = 25;
      let moving = false;

      for (const [id, p] of this._phys.entries()) {
        if (p.delay > 0) {
          p.delay = Math.max(0, p.delay - dtMs);
          moving = true;
          continue;
        }
        const ax = k * (p.tx - p.x) - c * p.vx;
        const ay = k * (p.ty - p.y) - c * p.vy;
        const ar = k * (p.trot - p.rot) - c * p.vrot;

        p.vx += ax * dt;
        p.vy += ay * dt;
        p.vrot += ar * dt;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const done =
          Math.abs(p.tx - p.x) < 0.25 &&
          Math.abs(p.ty - p.y) < 0.25 &&
          Math.abs(p.vx) < 0.3 &&
          Math.abs(p.vy) < 0.3 &&
          Math.abs(p.trot - p.rot) < 0.08;

        if (done) {
          p.x = p.tx;
          p.y = p.ty;
          p.vx = 0;
          p.vy = 0;
          p.rot = p.trot;
          p.vrot = 0;
        } else {
          moving = true;
        }
        this._applyCardTransform(id, p);
      }

      this._updateConflictBridge();

      if (moving) {
        this._rafId = requestAnimationFrame(tick);
      } else {
        this._rafId = 0;
      }
    };

    this._rafId = requestAnimationFrame(tick);
  }

  _applyCardTransform(id, p) {
    const refs = this._noteEls.get(id);
    if (!refs) return;
    refs.card.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(2)}deg)`;
  }

  // ---------- 套索命中与视觉 ----------

  _evaluateLassoHits() {
    this._lassoHitIds.clear();
    if (this._lassoPts.length < 3) return;
    for (const note of NOTES) {
      const p = this._phys.get(note.id);
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.5;
      if (pointInPolygon(cx, cy, this._lassoPts)) {
        this._lassoHitIds.add(note.id);
      }
    }
    this._syncCardDecorations();
  }

  _renderLassoVisual(tipX, tipY) {
    if (this._lassoPts.length < 2) {
      this._lassoPathEl.setAttribute("d", "");
      this._lassoBadgeEl.classList.remove("visible");
      return;
    }
    let d = `M ${this._lassoPts[0].x.toFixed(1)} ${this._lassoPts[0].y.toFixed(1)}`;
    for (let i = 1; i < this._lassoPts.length; i++) {
      d += ` L ${this._lassoPts[i].x.toFixed(1)} ${this._lassoPts[i].y.toFixed(1)}`;
    }
    if (this._lassoPts.length >= 3) d += " Z";
    this._lassoPathEl.setAttribute("d", d);

    const n = this._lassoHitIds.size;
    this._lassoBadgeEl.textContent = n > 0 ? `已圈中 ${n} 张 · 松手归拢` : "继续画圈套住便签…";
    const bx = clamp(tipX, 10, Math.max(10, this._canvasW - 150));
    const by = clamp(tipY, 34, Math.max(34, this._canvasH - 12));
    this._lassoBadgeEl.style.left = `${bx}px`;
    this._lassoBadgeEl.style.top = `${by}px`;
    this._lassoBadgeEl.classList.add("visible");
  }

  // ---------- 矛盾观点虚线红桥 ----------

  _hasVisibleConflict() {
    return (
      this._clustered &&
      this._clusteredIds.has(CONFLICT_PAIR[0]) &&
      this._clusteredIds.has(CONFLICT_PAIR[1])
    );
  }

  _updateConflictBridge() {
    const show = this._hasVisibleConflict();
    if (!show) {
      this._conflictGroupEl.style.display = "none";
      this._conflictPillEl.classList.remove("visible");
      this._conflictPillEl.setAttribute("tabindex", "-1");
      this._conflictPillEl.setAttribute("aria-hidden", "true");
      return;
    }

    this._conflictGroupEl.style.display = "";
    this._conflictPillEl.setAttribute("tabindex", "0");
    this._conflictPillEl.setAttribute("aria-hidden", "false");

    const pA = this._phys.get(CONFLICT_PAIR[0]);
    const pB = this._phys.get(CONFLICT_PAIR[1]);
    const cAx = pA.x + pA.w * 0.5;
    const cAy = pA.y + pA.h * 0.5;
    const cBx = pB.x + pB.w * 0.5;
    const cBy = pB.y + pB.h * 0.5;

    let x1, y1, x2, y2, cx1, cy1, cx2, cy2;
    const sameColumn = Math.abs(cAx - cBx) < pA.w * 0.55;
    const sameRow = Math.abs(cAy - cBy) < Math.min(pA.h, pB.h) * 0.55;

    if (sameColumn) {
      // 同列上下相邻：直接从上方卡片底边中点连到下方卡片顶边中点，胶囊居中落在留白走廊内
      const upper = pA.y <= pB.y ? pA : pB;
      const lower = pA.y <= pB.y ? pB : pA;
      x1 = upper.x + upper.w * 0.5;
      y1 = upper.y + upper.h;
      x2 = lower.x + lower.w * 0.5;
      y2 = lower.y;
      const midY = (y1 + y2) * 0.5;
      cx1 = x1;
      cy1 = midY;
      cx2 = x2;
      cy2 = midY;
    } else if (sameRow && this._canvasW < 600) {
      // 窄屏同行并排：从两张卡片底边中点向下轻拱进入留白走廊，零遮挡正文
      const left = pA.x <= pB.x ? pA : pB;
      const right = pA.x <= pB.x ? pB : pA;
      x1 = left.x + left.w * 0.5;
      y1 = left.y + left.h;
      x2 = right.x + right.w * 0.5;
      y2 = right.y + right.h;
      const dip = Math.max(y1, y2) + 24;
      cx1 = x1 + (x2 - x1) * 0.16;
      cy1 = dip;
      cx2 = x2 - (x2 - x1) * 0.16;
      cy2 = dip;
    } else if (sameRow) {
      // 宽屏跨列同行（如按情绪分簇）：从两卡顶边内侧拱向簇顶空白区，桥与胶囊落在两簇标题之间零遮挡
      const left = pA.x <= pB.x ? pA : pB;
      const right = pA.x <= pB.x ? pB : pA;
      x1 = left.x + left.w * 0.82;
      y1 = left.y;
      x2 = right.x + right.w * 0.18;
      y2 = right.y;
      const archY = Math.max(18, Math.min(y1, y2) - 34);
      cx1 = x1 + (x2 - x1) * 0.18;
      cy1 = archY;
      cx2 = x2 - (x2 - x1) * 0.18;
      cy2 = archY;
    } else {
      // 跨列跨行（如移动端按情绪分簇）：由上方卡片底边平滑 S 曲线连到下方卡片顶边
      const upper = pA.y <= pB.y ? pA : pB;
      const lower = pA.y <= pB.y ? pB : pA;
      x1 = upper.x + upper.w * 0.5;
      y1 = upper.y + upper.h;
      x2 = lower.x + lower.w * 0.5;
      y2 = lower.y;
      const midY = (y1 + y2) * 0.5;
      cx1 = x1;
      cy1 = midY;
      cx2 = x2;
      cy2 = midY;
    }

    const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    this._conflictGlowEl.setAttribute("d", d);
    this._conflictPathEl.setAttribute("d", d);
    this._anchorAEl.setAttribute("cx", x1.toFixed(1));
    this._anchorAEl.setAttribute("cy", y1.toFixed(1));
    this._anchorBEl.setAttribute("cx", x2.toFixed(1));
    this._anchorBEl.setAttribute("cy", y2.toFixed(1));

    // 三次贝塞尔中点 t = 0.5
    const mx = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
    const my = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;
    this._conflictPillEl.textContent =
      sameColumn && this._canvasW >= 600 ? "观点冲突 · 极简 vs 全显" : "观点冲突";
    const pillPadX = Math.min(82, this._canvasW * 0.28);
    const clampedX = clamp(mx, pillPadX, this._canvasW - pillPadX);
    const clampedY = clamp(my, 20, this._canvasH - 20);

    this._conflictPillEl.style.left = `${clampedX.toFixed(1)}px`;
    this._conflictPillEl.style.top = `${clampedY.toFixed(1)}px`;
    this._conflictPillEl.classList.add("visible");
  }

  _toggleConflictFocus() {
    this._setConflictFocus(!this._conflictFocused);
  }

  _setConflictFocus(active) {
    this._conflictFocused = Boolean(active);
    if (this._conflictFocused) this._focusedCluster = null;
    this._conflictPillEl.setAttribute("aria-pressed", this._conflictFocused ? "true" : "false");
    this._syncClusterZoneFocus();
    this._syncCardDecorations();
    this._updateStatus();
    this.dispatchEvent(
      new CustomEvent("dp-conflict-focus", {
        bubbles: true,
        composed: true,
        detail: { active: this._conflictFocused, pair: CONFLICT_PAIR },
      })
    );
    if (this._conflictFocused) {
      this._announce("已聚焦矛盾观点：新客希望默认收成极简模式，重度作者希望常用排版开关全铺开。");
    }
  }

  // ---------- UI 状态同步 ----------

  _syncModeUI() {
    for (const [key, btn] of this._modeBtns.entries()) {
      btn.setAttribute("aria-checked", key === this._mode ? "true" : "false");
    }
  }

  _syncActionButtons() {
    const selCount = this._selectedIds.size;
    if (selCount >= 2) {
      this._clusterSelBtn.hidden = false;
      this._clusterSelBtn.textContent = `归拢已选 (${selCount})`;
      this._gatherBtn.classList.remove("primary");
    } else {
      this._clusterSelBtn.hidden = true;
      this._gatherBtn.classList.add("primary");
    }
    this._gatherBtn.hidden = this._clustered && this._clusteredIds.size === NOTES.length;
    this._scatterBtn.hidden = !this._clustered;
    this._countEl.textContent = this._clustered
      ? `已归拢 ${this._clusteredIds.size}/${NOTES.length}`
      : `${NOTES.length} 条便签`;
  }

  _syncCardDecorations() {
    const hasConflict = this._hasVisibleConflict();
    const modeDef = MODES[this._mode];

    for (const note of NOTES) {
      const refs = this._noteEls.get(note.id);
      if (!refs) continue;
      const inLasso = this._lassoHitIds.has(note.id);
      const isSelected = this._selectedIds.has(note.id);
      const isConflictCard = hasConflict && CONFLICT_PAIR.includes(note.id);
      const inCluster = this._clustered && this._clusteredIds.has(note.id);

      refs.card.dataset.inLasso = inLasso ? "true" : "false";
      refs.card.setAttribute("aria-pressed", isSelected ? "true" : "false");
      refs.card.dataset.conflictBadge = isConflictCard ? "true" : "false";
      refs.card.dataset.conflictActive = this._conflictFocused && isConflictCard ? "true" : "false";

      let dimmed = false;
      if (this._conflictFocused) {
        dimmed = !isConflictCard;
      } else if (this._focusedCluster) {
        dimmed = !inCluster || note[this._mode] !== this._focusedCluster;
      } else if (this._clustered && !inCluster) {
        dimmed = true;
      }
      refs.card.dataset.dimmed = dimmed ? "true" : "false";

      // 动态刷新角标文字：冲突卡在归拢态标出「冲突」，其余按维度显示标签
      if (isConflictCard) {
        refs.tag.textContent = "冲突";
      } else if (this._mode === "urgency") {
        refs.tag.textContent = note.urgency.toUpperCase();
      } else if (this._mode === "sentiment") {
        refs.tag.textContent =
          note.sentiment === "neg" ? "吐槽" : note.sentiment === "pos" ? "好评" : "建议";
      } else {
        const grp = Object.hasOwn(modeDef.groups, note.theme) ? modeDef.groups[note.theme] : null;
        refs.tag.textContent = grp ? grp.title.slice(0, 2) : note.urgency.toUpperCase();
      }
    }
  }

  _updateStatus(customMsg) {
    this._statusDotEl.classList.toggle("conflict", this._conflictFocused || this._hasVisibleConflict());
    if (customMsg) {
      this._statusMsgEl.textContent = customMsg;
      return;
    }
    if (this._conflictFocused) {
      this._statusMsgEl.textContent =
        "分歧解析：新客希望默认收成极简模式，重度作者希望高频开关全铺开 → 建议提供「精简 / 专业」密度切换";
      return;
    }
    if (this._focusedCluster) {
      const grp = Object.hasOwn(MODES[this._mode].groups, this._focusedCluster)
        ? MODES[this._mode].groups[this._focusedCluster]
        : null;
      if (grp) {
        this._statusMsgEl.textContent = `${grp.title}：${grp.summary}`;
        return;
      }
    }
    if (this._clustered) {
      const hasConflict = this._hasVisibleConflict();
      this._statusMsgEl.textContent = hasConflict
        ? `已按「${MODES[this._mode].short}」聚成 ${this._clusterMeta.length} 簇 · 虚线红桥标出 1 组矛盾观点，点击红桥胶囊看分歧`
        : `已按「${MODES[this._mode].short}」归拢 ${this._clusteredIds.size} 张便签，可切换维度或再画套索重选`;
      return;
    }
    if (this._selectedIds.size > 0) {
      this._statusMsgEl.textContent = `已手动点选 ${this._selectedIds.size} 张便签${
        this._selectedIds.size >= 2 ? "，点击「归拢已选」或按 G 语义分簇" : "，再选至少 1 张即可归拢"
      }`;
      return;
    }
    this._statusMsgEl.textContent =
      "在白板空白处按住拖动画一圈套索圈选便签，或点右上角「全盘语义归拢」";
  }

  _announce(text) {
    if (!this._liveEl) return;
    this._liveEl.textContent = "";
    const id = setTimeout(() => {
      this._timers.delete(id);
      if (this._liveEl) this._liveEl.textContent = text;
    }, 20);
    this._timers.add(id);
  }
}

if (!customElements.get("dp-semantic-canvas-lasso")) {
  customElements.define("dp-semantic-canvas-lasso", DpSemanticCanvasLasso);
}
