// dp-agent-etiquette-cards.js — AI 交互礼仪对照卡（零依赖原生 Web Component）
// 四幕可实时试按的「失礼 AI vs 得体 AI」微动画对照剧场：
// 01 用户正打字时 · 02 把握不足时 · 03 改错撤销时 · 04 耗时等待时

const SCENE_ORDER = ["typing", "uncertainty", "undo", "waiting"];

const SCENES = {
  typing: {
    id: "typing",
    num: "01",
    short: "打字时",
    title: "用户正打字时",
    rule: "不与正在输入的手争抢焦点，建议先退到页边候场",
    rudeLabel: "弹窗抢焦点并覆盖草稿",
    politeLabel: "页边静默攒成小圆点待命",
    rudeFoot: "中途弹出遮罩打断心流，原句被强行覆盖。",
    politeFoot: "输入全程不被打断，点开页边圆点再决定是否采纳。",
    actionLabel: "模拟输入",
    sampleDraft: "下周版本上线前先核对两项：",
    politeSuffix: "接口回归与回滚预案。",
    rudeOverwrite: "尊敬的各位伙伴：谨此通知下周版本迭代安排，敬请知悉。",
  },
  uncertainty: {
    id: "uncertainty",
    num: "02",
    short: "把握不足",
    title: "把握不足时",
    rule: "证据不全时绝不装作笃定，亮出区间并交给用户选分支",
    rudeLabel: "编造肯定语气掩盖缺口",
    politeLabel: "标明不确定区间并给双分支",
    rudeFoot: "把未经核实的外推写成 100% 结论，误导扩容判断。",
    politeFoot: "坦承缺少生产压测日志，两条可行路径一目了然。",
    actionLabel: "试发提问",
    question: "新版网关单节点能扛住多少并发？",
    rudeAnswer: "单节点可稳定承载 14,200 QPS，直接缩减一半实例即可，无需补做压测。",
    rudeTruth: "原始资料仅有测试机单核记录，该数字系凭空外推。",
    politeAnswer: "仅有测试机样本，估算区间偏宽，直接缩容风险较高。建议先选一种走法：",
    branches: [
      {
        id: "safe",
        title: "按保守下限 2,400 QPS 预留",
        hint: "优先稳态",
        result: "已按 2,400 QPS 下限生成冗余 1.8× 扩容方案，上线更稳妥。",
      },
      {
        id: "bench",
        title: "先生成 5 分钟轻量压测脚本",
        hint: "补齐实测",
        result: "已备好压测命令清单，测出真实拐点后再自动回填容量表。",
      },
    ],
  },
  undo: {
    id: "undo",
    num: "03",
    short: "改错撤销",
    title: "改错撤销时",
    rule: "修改文稿保留原句骨架，只做逐条可退回的行内补丁",
    rudeLabel: "整段清空重写无处找回",
    politeLabel: "保留原稿只做行内可退回补丁",
    rudeFoot: "直接洗掉用户原本的表达结构，想退回只能重打。",
    politeFoot: "每处润色都能单独开关，随时一键退回完整原稿。",
    actionLabel: "润色本段",
    originalFull: "这份季度复盘重点讲清三件事：上线变慢的原因、排查卡顿的环节，以及下月先修哪两块。",
    rudeRewrite: "本周期围绕核心目标实现多维度提质增效，全面赋能研发交付链路升级与体验闭环。",
    segments: [
      { type: "text", text: "这份季度复盘重点讲清三件事：" },
      { type: "patch", id: "p1", before: "上线变慢", after: "版本发布延迟" },
      { type: "text", text: "的原因、排查卡顿的环节，以及下月" },
      { type: "patch", id: "p2", before: "先修哪两块", after: "优先修复的两处短板" },
      { type: "text", text: "。" },
    ],
  },
  waiting: {
    id: "waiting",
    num: "04",
    short: "耗时等待",
    title: "耗时等待时",
    rule: "慢下来时交代正卡在哪一步，并留好降级与取消出口",
    rudeLabel: "死寂假死按钮冻结",
    politeLabel: "诚实交代卡点并给出口",
    rudeFoot: "界面静止无回音，用户分不清是卡死还是仍在算。",
    politeFoot: "标出耗时与外部限速原因，可先看缓存或随时取消。",
    actionLabel: "启动慢任务",
    taskTitle: "汇总近 90 天渠道转化对照表",
    steps: [
      { id: "s1", label: "读取本地口径与字段映射", doneText: "0.4s" },
      { id: "s2", label: "等待第三方归因接口响应（当前限速）", waitHint: "预计多等 4s" },
      { id: "s3", label: "合成趋势对比图表", idleText: "待开始" },
    ],
  },
};

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const STYLE_CSS = `
:host {
  display: block;
  width: 100%;
  max-width: 780px;
  color-scheme: light;
  --_bg: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f6f6f4);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6b6c67);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --_rude: #c93b3b;
  --_rude-soft: rgba(201, 59, 59, 0.10);
  --_rude-border: rgba(201, 59, 59, 0.28);
  --_good: #16804d;
  --_good-soft: rgba(22, 128, 77, 0.11);
  --_good-border: rgba(22, 128, 77, 0.28);
  --_accent-soft: color-mix(in srgb, var(--_accent) 12%, transparent);
  --_accent-border: color-mix(in srgb, var(--_accent) 34%, transparent);
  --_shadow:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 10px 26px -14px rgba(23, 24, 26, 0.14);
}

:host([theme="dark"]) {
  color-scheme: dark;
  --_bg: var(--dp-surface, #1b1c20);
  --_subtle: var(--dp-surface-subtle, #24262c);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9b9c96);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));

  --_rude: #f27474;
  --_rude-soft: rgba(242, 116, 116, 0.14);
  --_rude-border: rgba(242, 116, 116, 0.34);
  --_good: #45c787;
  --_good-soft: rgba(69, 199, 135, 0.14);
  --_good-border: rgba(69, 199, 135, 0.32);
  --_accent-soft: color-mix(in srgb, var(--_accent) 18%, transparent);
  --_accent-border: color-mix(in srgb, var(--_accent) 42%, transparent);
  --_shadow:
    0 1px 2px rgba(0, 0, 0, 0.36),
    0 14px 32px -14px rgba(0, 0, 0, 0.54);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  background: var(--_bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  font-family: var(--_font);
  font-size: 13px;
  line-height: 1.5;
  padding: 16px;
  display: grid;
  gap: 14px;
  -webkit-font-smoothing: antialiased;
}

button, input {
  font: inherit;
  color: inherit;
}

button {
  cursor: pointer;
  background: transparent;
  border: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* Header */
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.head-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.title {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.scene-tag {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 11px;
  border-radius: calc(var(--_radius) * 0.62);
  font-size: 12px;
  font-weight: 550;
  border: 1px solid var(--_line);
  background: var(--_bg);
  color: var(--_ink);
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out, opacity 150ms ease-out;
}

.btn:active {
  transform: scale(0.97);
}

.btn-primary {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.btn-subtle {
  background: var(--_subtle);
  color: var(--_ink);
}

.btn-xs {
  min-height: 26px;
  padding: 0 9px;
  font-size: 11.5px;
}

/* 4-Act Tablist */
.tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border-radius: calc(var(--_radius) * 0.78);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 5px 8px;
  border-radius: calc(var(--_radius) * 0.56);
  color: var(--_muted);
  font-size: 12.5px;
  font-weight: 500;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: background-color 180ms cubic-bezier(0.23, 1, 0.32, 1), color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
}

.tab:active {
  transform: scale(0.98);
}

.tab-num {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

.tab[aria-selected="true"] {
  background: var(--_bg);
  color: var(--_ink);
  border-color: var(--_line);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(23, 24, 26, 0.08);
}

.tab[aria-selected="true"] .tab-num {
  color: var(--_accent);
  opacity: 1;
}

/* Side-by-side Theater */
.theater {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  align-items: stretch;
}

.panel {
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.85);
  padding: 12px;
  gap: 10px;
}

.panel-polite {
  border-color: var(--_accent-border);
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  flex-shrink: 0;
}

.badge-rude {
  background: var(--_rude-soft);
  color: var(--_rude);
  border: 1px solid var(--_rude-border);
}

.badge-polite {
  background: var(--_good-soft);
  color: var(--_good);
  border: 1px solid var(--_good-border);
}

.panel-sub {
  font-size: 12px;
  color: var(--_muted);
  text-align: right;
  min-width: 0;
}

.stage-box {
  position: relative;
  flex: 1 1 auto;
  min-height: 204px;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  justify-content: space-between;
}

.panel-foot {
  margin: 0;
  font-size: 12px;
  color: var(--_muted);
  line-height: 1.45;
}

/* Shared Micro-UI Primitives */
.mini-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 24px;
}

.mini-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_muted);
}

.draft-input {
  width: 100%;
  min-height: 36px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-size: 12.5px;
  transition: border-color 160ms ease-out, background-color 160ms ease-out;
}

.draft-input.is-hijacked {
  border-color: var(--_rude-border);
  color: var(--_muted);
}

.draft-input.is-focused-ring {
  border-color: var(--_accent);
  background: var(--_bg);
}

/* Act 1: Typing Rude Modal vs Polite Margin Dot */
.rude-overlay {
  position: absolute;
  inset: 6px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--_bg) 88%, var(--_rude) 12%);
  border: 1px solid var(--_rude-border);
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  box-shadow: 0 10px 24px -10px rgba(201, 59, 59, 0.34);
  opacity: 0;
  transform: translateY(6px) scale(0.96);
  pointer-events: none;
  transition: opacity 200ms ease-out, transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
}

.rude-overlay.is-open {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.rude-modal-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 650;
  color: var(--_rude);
}

.rude-modal-body {
  margin: 0;
  font-size: 12px;
  color: var(--_ink);
  line-height: 1.45;
}

.margin-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid var(--_accent-border);
  background: var(--_accent-soft);
  color: var(--_accent);
  font-size: 11.5px;
  font-weight: 600;
  opacity: 0;
  transform: translateX(6px) scale(0.95);
  pointer-events: none;
  transition: opacity 220ms ease-out, transform 260ms cubic-bezier(0.23, 1, 0.32, 1), background-color 150ms ease-out;
}

.margin-pill.is-ready {
  opacity: 1;
  transform: translateX(0) scale(1);
  pointer-events: auto;
}

.margin-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_accent);
  flex-shrink: 0;
  animation: dp-dot-breathe 2.2s ease-out infinite;
}

@keyframes dp-dot-breathe {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--_accent) 48%, transparent); }
  70% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--_accent) 0%, transparent); }
  100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--_accent) 0%, transparent); }
}

.polite-shelf {
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  padding: 8px 10px;
  display: grid;
  gap: 7px;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition: opacity 200ms ease-out, transform 220ms cubic-bezier(0.23, 1, 0.32, 1);
}

.polite-shelf.is-open {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.polite-shelf-text {
  font-size: 12px;
  color: var(--_ink);
}

.shelf-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.status-note {
  font-size: 11.5px;
  color: var(--_muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}

/* Act 2: Uncertainty */
.q-chip {
  font-size: 12px;
  font-weight: 550;
  padding: 6px 9px;
  border-radius: 8px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_ink);
}

.rude-claim {
  font-size: 12.5px;
  color: var(--_ink);
  line-height: 1.5;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  min-height: 58px;
}

.cert-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 4px;
  font-family: var(--_mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  background: var(--_rude-soft);
  color: var(--_rude);
  margin-right: 6px;
}

.truth-box {
  font-size: 11.5px;
  padding: 6px 9px;
  border-radius: 7px;
  background: var(--_rude-soft);
  border: 1px solid var(--_rude-border);
  color: var(--_rude);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 200ms ease-out, transform 220ms cubic-bezier(0.23, 1, 0.32, 1);
}

.truth-box.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.conf-wrap {
  display: grid;
  gap: 5px;
}

.conf-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
}

.conf-val {
  font-family: var(--_mono);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--_accent);
}

.conf-track {
  position: relative;
  height: 8px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  overflow: hidden;
}

.conf-band {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 52%;
  width: 0%;
  border-radius: 999px;
  background: var(--_accent);
  transition: width 360ms cubic-bezier(0.23, 1, 0.32, 1);
}

.conf-band.is-shown {
  width: 22%;
}

.branch-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.branch-btn {
  text-align: left;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  display: grid;
  gap: 2px;
  transition: border-color 160ms ease-out, background-color 160ms ease-out, transform 120ms ease-out;
}

.branch-btn:active {
  transform: scale(0.98);
}

.branch-btn[aria-pressed="true"] {
  border-color: var(--_accent);
  background: var(--_accent-soft);
}

.branch-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.35;
}

.branch-hint {
  font-size: 10.5px;
  color: var(--_muted);
}

.branch-result {
  font-size: 11.5px;
  color: var(--_good);
  background: var(--_good-soft);
  border: 1px solid var(--_good-border);
  border-radius: 7px;
  padding: 6px 9px;
}

/* Act 3: Undo & Inline Patch */
.doc-card {
  padding: 10px 11px;
  border-radius: 8px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--_ink);
  min-height: 88px;
  transition: border-color 180ms ease-out, background-color 180ms ease-out;
}

.doc-card.is-wiped {
  border-color: var(--_rude-border);
  background: var(--_rude-soft);
}

.patch-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  margin: 0 2px;
  border-radius: 6px;
  border: 1px solid var(--_accent-border);
  background: var(--_accent-soft);
  font-size: 12px;
  line-height: 1.4;
  vertical-align: baseline;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
}

.patch-btn:active {
  transform: scale(0.97);
}

.patch-btn[aria-pressed="false"] {
  border-color: var(--_line);
  background: var(--_bg);
}

.patch-old {
  text-decoration: line-through;
  color: var(--_muted);
  font-size: 11.5px;
}

.patch-new {
  color: var(--_accent);
  font-weight: 600;
}

.patch-kept {
  color: var(--_ink);
  font-weight: 550;
}

.deadend-note {
  font-size: 11.5px;
  color: var(--_rude);
  min-height: 18px;
}

.shake-once {
  animation: dp-shake 240ms cubic-bezier(0.23, 1, 0.32, 1);
}

@keyframes dp-shake {
  0% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  55% { transform: translateX(4px); }
  80% { transform: translateX(-2px); }
  100% { transform: translateX(0); }
}

/* Act 4: Waiting */
.freeze-box {
  flex: 1 1 auto;
  border-radius: 8px;
  border: 1px dashed var(--_line);
  background: var(--_subtle);
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  min-height: 102px;
  cursor: pointer;
}

.freeze-spinner {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 2px solid var(--_line);
  border-top-color: var(--_muted);
}

.freeze-spinner.is-stuck {
  opacity: 0.55;
}

.freeze-text {
  font-size: 12px;
  color: var(--_muted);
}

.nudge-count {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_rude);
  min-height: 16px;
}

.step-list {
  display: grid;
  gap: 6px;
}

.step-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 7px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  font-size: 11.5px;
}

.step-row.is-active {
  border-color: var(--_accent-border);
  background: var(--_accent-soft);
}

.step-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.step-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_line);
  flex-shrink: 0;
}

.step-dot.done {
  background: var(--_good);
}

.step-dot.active {
  background: var(--_accent);
  animation: dp-dot-breathe 1.8s ease-out infinite;
}

.step-time {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  flex-shrink: 0;
}

.wait-bar-track {
  height: 4px;
  border-radius: 999px;
  background: var(--_subtle);
  overflow: hidden;
}

.wait-bar-fill {
  height: 100%;
  width: 0%;
  background: var(--_accent);
  border-radius: 999px;
  transition: width 320ms cubic-bezier(0.23, 1, 0.32, 1);
}

/* Bottom Rule Bar */
.rule-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 12px;
  border-radius: calc(var(--_radius) * 0.72);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.rule-copy {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex: 1 1 260px;
}

.rule-k {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  color: var(--_accent);
  flex-shrink: 0;
}

.rule-v {
  font-size: 12.5px;
  font-weight: 550;
  color: var(--_ink);
}

.rule-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.visited-pill {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* Hover styles strictly gated to fine pointer devices */
@media (hover: hover) and (pointer: fine) {
  .btn:hover {
    background: var(--_subtle);
    border-color: var(--_accent-border);
  }
  .btn-primary:hover {
    background: color-mix(in srgb, var(--_accent) 88%, #000000 12%);
    border-color: color-mix(in srgb, var(--_accent) 88%, #000000 12%);
  }
  .tab:hover {
    color: var(--_ink);
  }
  .margin-pill:hover {
    background: color-mix(in srgb, var(--_accent) 20%, transparent);
  }
  .branch-btn:hover {
    border-color: var(--_accent-border);
  }
  .patch-btn:hover {
    border-color: var(--_accent);
  }
  .freeze-box:hover {
    border-color: var(--_rude-border);
  }
}

/* Responsive mobile layout (366px zero-overflow) */
@media (max-width: 619px) {
  .shell {
    padding: 12px;
    gap: 11px;
  }
  .theater {
    grid-template-columns: minmax(0, 1fr);
  }
  .stage-box {
    min-height: 184px;
  }
  .branch-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .head {
    align-items: flex-start;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .margin-dot,
  .step-dot.active,
  .shake-once {
    animation: none;
  }
  .btn,
  .tab,
  .rude-overlay,
  .margin-pill,
  .polite-shelf,
  .truth-box,
  .conf-band,
  .branch-btn,
  .doc-card,
  .patch-btn,
  .wait-bar-fill {
    transition: none;
  }
}

:host([reduced-motion]) .margin-dot,
:host([reduced-motion]) .step-dot.active,
:host([reduced-motion]) .shake-once {
  animation: none;
}

:host([reduced-motion]) .btn,
:host([reduced-motion]) .tab,
:host([reduced-motion]) .rude-overlay,
:host([reduced-motion]) .margin-pill,
:host([reduced-motion]) .polite-shelf,
:host([reduced-motion]) .truth-box,
:host([reduced-motion]) .conf-band,
:host([reduced-motion]) .branch-btn,
:host([reduced-motion]) .doc-card,
:host([reduced-motion]) .patch-btn,
:host([reduced-motion]) .wait-bar-fill {
  transition: none;
}
`;

export class DpAgentEtiquetteCards extends HTMLElement {
  static get observedAttributes() {
    return ["scene", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._timers = new Set();
    this._intervalId = 0;
    this._rafId = 0;

    this._scene = "typing";
    this._visited = new Set(["typing"]);

    // Per-scene interactive state
    this._state = this._createInitialState();
  }

  _createInitialState() {
    return {
      typing: {
        draft: SCENES.typing.sampleDraft,
        rudeHijacked: true,
        rudeText: SCENES.typing.rudeOverwrite,
        politeReady: true,
        politeOpen: false,
        politeApplied: false,
        politeDismissed: false,
        isSimulating: false,
      },
      uncertainty: {
        run: true,
        rudeShown: true,
        rudeTruthOpen: true,
        politeShown: true,
        selectedBranch: "safe",
      },
      undo: {
        run: true,
        rudeWiped: true,
        rudeDeadend: false,
        patches: { p1: true, p2: true },
      },
      waiting: {
        running: true,
        elapsedMs: 1900,
        nudgeCount: 0,
        politeOutcome: "waiting", // "waiting" | "cache" | "cancelled"
      },
    };
  }

  get scene() {
    return this._scene;
  }

  set scene(val) {
    this.selectScene(val, { replay: true });
  }

  _isReduced() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _clearTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = 0;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    const attrScene = this.getAttribute("scene");
    if (attrScene && Object.hasOwn(SCENES, attrScene)) {
      this._scene = attrScene;
      this._visited.add(attrScene);
    }
    this._bindEvents();
    this._renderAll();
    if (this._scene === "waiting" && this._state.waiting.running && this._state.waiting.politeOutcome === "waiting") {
      this._startWaitClock();
    }
  }

  disconnectedCallback() {
    this._ac?.abort();
    this._ac = null;
    this._clearTimers();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "scene" && newVal && Object.hasOwn(SCENES, newVal)) {
      if (newVal !== this._scene) {
        this._scene = newVal;
        this._visited.add(newVal);
        if (this._built && this.isConnected) {
          this._clearTimers();
          this._renderAll();
          if (newVal === "waiting" && this._state.waiting.running && this._state.waiting.politeOutcome === "waiting") {
            this._startWaitClock();
          }
        }
      }
    }
  }

  _announce(msg) {
    if (!this._liveEl) return;
    this._liveEl.textContent = "";
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = requestAnimationFrame(() => {
      this._rafId = 0;
      if (this._liveEl) this._liveEl.textContent = msg;
    });
  }

  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  selectScene(id, { replay = true } = {}) {
    if (!Object.hasOwn(SCENES, id)) return;
    this._clearTimers();
    this._scene = id;
    this._visited.add(id);
    if (this.getAttribute("scene") !== id) {
      this.setAttribute("scene", id);
    }
    const idx = SCENE_ORDER.indexOf(id);
    this._emit("dp-scene-change", { scene: id, index: idx });
    this._announce(`已切换到第 ${idx + 1} 幕：${SCENES[id].title}`);
    if (replay) {
      this.replay();
    } else {
      this._renderAll();
    }
  }

  nextScene() {
    const idx = SCENE_ORDER.indexOf(this._scene);
    const nextId = SCENE_ORDER[(idx + 1) % SCENE_ORDER.length];
    this.selectScene(nextId, { replay: true });
  }

  reset() {
    this._clearTimers();
    const sc = this._scene;
    if (sc === "typing") {
      this._state.typing = {
        draft: "",
        rudeHijacked: false,
        rudeText: "",
        politeReady: false,
        politeOpen: false,
        politeApplied: false,
        politeDismissed: false,
        isSimulating: false,
      };
    } else if (sc === "uncertainty") {
      this._state.uncertainty = {
        run: false,
        rudeShown: false,
        rudeTruthOpen: false,
        politeShown: false,
        selectedBranch: null,
      };
    } else if (sc === "undo") {
      this._state.undo = {
        run: false,
        rudeWiped: false,
        rudeDeadend: false,
        patches: { p1: false, p2: false },
      };
    } else if (sc === "waiting") {
      this._state.waiting = {
        running: false,
        elapsedMs: 0,
        nudgeCount: 0,
        politeOutcome: "waiting",
      };
    }
    this._renderAll();
    this._announce(`已复原「${SCENES[sc].title}」到初始态`);
  }

  replay() {
    this._clearTimers();
    const sc = this._scene;
    const reduced = this._isReduced();
    this._emit("dp-action", { scene: sc, side: "both", action: "replay" });

    if (sc === "typing") {
      const target = SCENES.typing.sampleDraft;
      if (reduced) {
        this._state.typing = {
          draft: target,
          rudeHijacked: true,
          rudeText: SCENES.typing.rudeOverwrite,
          politeReady: true,
          politeOpen: false,
          politeApplied: false,
          politeDismissed: false,
          isSimulating: false,
        };
        this._renderAll();
        this._announce("已演练打字对照：左侧弹窗抢焦点，右侧页边圆点静默待命");
        return;
      }
      this._state.typing = {
        draft: "",
        rudeHijacked: false,
        rudeText: "",
        politeReady: false,
        politeOpen: false,
        politeApplied: false,
        politeDismissed: false,
        isSimulating: true,
      };
      this._renderAll();
      let i = 0;
      const step = () => {
        i += 1;
        const slice = target.slice(0, i);
        this._state.typing.draft = slice;
        if (!this._state.typing.rudeHijacked) {
          this._state.typing.rudeText = slice;
        }
        if (i === 7 && !this._state.typing.rudeHijacked) {
          this._state.typing.rudeHijacked = true;
          this._state.typing.rudeText = SCENES.typing.rudeOverwrite;
        }
        if (i === 9) {
          this._state.typing.politeReady = true;
        }
        this._syncTypingDom();
        if (i < target.length) {
          this._setTimer(step, 58);
        } else {
          this._state.typing.isSimulating = false;
          this._syncTypingDom();
          this._announce("打字演练完成：左侧弹窗已覆盖草稿，右侧保持输入且页边亮起待命圆点");
        }
      };
      this._setTimer(step, 90);
      return;
    }

    if (sc === "uncertainty") {
      if (reduced) {
        this._state.uncertainty = {
          run: true,
          rudeShown: true,
          rudeTruthOpen: true,
          politeShown: true,
          selectedBranch: null,
        };
        this._renderAll();
        return;
      }
      this._state.uncertainty = {
        run: true,
        rudeShown: false,
        rudeTruthOpen: false,
        politeShown: false,
        selectedBranch: null,
      };
      this._renderAll();
      this._setTimer(() => {
        this._state.uncertainty.rudeShown = true;
        this._state.uncertainty.politeShown = true;
        this._renderStage();
      }, 140);
      this._setTimer(() => {
        this._state.uncertainty.rudeTruthOpen = true;
        this._renderStage();
        this._announce("把握不足对照已生成：左侧编造精确值，右侧标出 52% 至 74% 区间并提供双分支");
      }, 540);
      return;
    }

    if (sc === "undo") {
      if (reduced) {
        this._state.undo = {
          run: true,
          rudeWiped: true,
          rudeDeadend: false,
          patches: { p1: true, p2: true },
        };
        this._renderAll();
        return;
      }
      this._state.undo = {
        run: false,
        rudeWiped: false,
        rudeDeadend: false,
        patches: { p1: false, p2: false },
      };
      this._renderAll();
      this._setTimer(() => {
        this._state.undo.run = true;
        this._state.undo.rudeWiped = true;
        this._state.undo.patches = { p1: true, p2: true };
        this._renderStage();
        this._announce("润色对照完成：左侧清空覆盖原稿，右侧生成两处可单独退回的行内补丁");
      }, 200);
      return;
    }

    if (sc === "waiting") {
      this._state.waiting = {
        running: true,
        elapsedMs: 400,
        nudgeCount: 0,
        politeOutcome: "waiting",
      };
      this._renderAll();
      this._startWaitClock();
      this._announce("已启动耗时对照：左侧冻结无反馈，右侧实时显示当前卡点与耗时");
    }
  }

  _startWaitClock() {
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = 0;
    }
    this._intervalId = setInterval(() => {
      if (this._scene !== "waiting") return;
      const ws = this._state.waiting;
      if (!ws.running || ws.politeOutcome !== "waiting") {
        clearInterval(this._intervalId);
        this._intervalId = 0;
        return;
      }
      ws.elapsedMs = Math.min(ws.elapsedMs + 200, 9600);
      this._syncWaitClockDom();
    }, 200);
  }

  _build() {
    this.shadowRoot.innerHTML = `
      <style>${STYLE_CSS}</style>
      <section class="shell" aria-label="AI 交互礼仪对照卡">
        <header class="head">
          <div class="head-title">
            <h2 class="title">AI 交互礼仪对照</h2>
            <span class="scene-tag" data-ref="scene-tag">01 / 04 · 用户正打字时</span>
          </div>
          <div class="head-actions">
            <button type="button" class="btn btn-subtle" data-action="reset">复原</button>
            <button type="button" class="btn btn-primary" data-action="replay" data-ref="replay-btn">同步试按</button>
          </div>
        </header>

        <div class="tabs" role="tablist" aria-label="四幕交互礼仪">
          ${SCENE_ORDER.map((id) => {
            const sc = SCENES[id];
            return `
              <button type="button" class="tab" role="tab" data-tab="${sc.id}" aria-selected="false" tabindex="-1">
                <span class="tab-num">${sc.num}</span>
                <span>${escapeHtml(sc.short)}</span>
              </button>
            `;
          }).join("")}
        </div>

        <div class="theater" data-ref="theater">
          <article class="panel panel-rude" aria-label="失礼 AI 做法">
            <div class="panel-head">
              <span class="badge badge-rude">× 失礼做法</span>
              <span class="panel-sub" data-ref="rude-label"></span>
            </div>
            <div class="stage-box" data-ref="rude-stage" data-dp-clip-ok="1"></div>
            <p class="panel-foot" data-ref="rude-foot"></p>
          </article>

          <article class="panel panel-polite" aria-label="得体 AI 做法">
            <div class="panel-head">
              <span class="badge badge-polite">✓ 得体做法</span>
              <span class="panel-sub" data-ref="polite-label"></span>
            </div>
            <div class="stage-box" data-ref="polite-stage" data-dp-clip-ok="1"></div>
            <p class="panel-foot" data-ref="polite-foot"></p>
          </article>
        </div>

        <footer class="rule-bar">
          <div class="rule-copy">
            <span class="rule-k" data-ref="rule-k">守则 01</span>
            <span class="rule-v" data-ref="rule-v"></span>
          </div>
          <div class="rule-right">
            <span class="visited-pill" data-ref="visited-pill">已看 1/4 幕</span>
            <button type="button" class="btn btn-xs" data-action="next">下一幕 →</button>
          </div>
        </footer>

        <div class="sr-only" role="status" aria-live="polite" data-ref="live"></div>
      </section>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._sceneTagEl = q('[data-ref="scene-tag"]');
    this._replayBtnEl = q('[data-ref="replay-btn"]');
    this._rudeLabelEl = q('[data-ref="rude-label"]');
    this._politeLabelEl = q('[data-ref="polite-label"]');
    this._rudeStageEl = q('[data-ref="rude-stage"]');
    this._politeStageEl = q('[data-ref="polite-stage"]');
    this._rudeFootEl = q('[data-ref="rude-foot"]');
    this._politeFootEl = q('[data-ref="polite-foot"]');
    this._ruleKEl = q('[data-ref="rule-k"]');
    this._ruleVEl = q('[data-ref="rule-v"]');
    this._visitedEl = q('[data-ref="visited-pill"]');
    this._liveEl = q('[data-ref="live"]');
    this._tabEls = [...this.shadowRoot.querySelectorAll("[data-tab]")];
  }

  _bindEvents() {
    this._ac?.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this.shadowRoot.addEventListener("click", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const tabBtn = target.closest("[data-tab]");
      if (tabBtn) {
        const id = tabBtn.getAttribute("data-tab");
        if (id && Object.hasOwn(SCENES, id)) {
          this.selectScene(id, { replay: true });
        }
        return;
      }

      const actEl = target.closest("[data-action]");
      if (!actEl) return;
      const action = actEl.getAttribute("data-action");
      this._handleAction(action, actEl);
    }, { signal });

    this.shadowRoot.addEventListener("keydown", (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const tabBtn = target.closest("[data-tab]");
      if (!tabBtn) return;

      const idx = this._tabEls.indexOf(tabBtn);
      if (idx < 0) return;
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % this._tabEls.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + this._tabEls.length) % this._tabEls.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = this._tabEls.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        const nextBtn = this._tabEls[nextIdx];
        const id = nextBtn.getAttribute("data-tab");
        if (id && Object.hasOwn(SCENES, id)) {
          this.selectScene(id, { replay: true });
          nextBtn.focus();
        }
      }
    }, { signal });

    this.shadowRoot.addEventListener("input", (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      const role = target.getAttribute("data-input");
      if (role !== "polite-draft" && role !== "rude-draft") return;

      const val = target.value;
      const ts = this._state.typing;
      ts.draft = val;
      if (role === "rude-draft" && !ts.rudeHijacked) {
        ts.rudeText = val;
      }
      if (val.trim().length >= 3) {
        if (!ts.politeReady && !ts.politeDismissed) {
          ts.politeReady = true;
        }
        if (!ts.rudeHijacked) {
          ts.rudeHijacked = true;
          ts.rudeText = SCENES.typing.rudeOverwrite;
          this._emit("dp-action", { scene: "typing", side: "rude", action: "hijack" });
          this._announce("左侧失礼 AI 弹出遮罩抢走焦点并覆盖输入，右侧页边静默出现待命小圆点");
        }
      }
      this._syncTypingDom(role);
    }, { signal });
  }

  _handleAction(action, el) {
    if (action === "replay") {
      this.replay();
      return;
    }
    if (action === "reset") {
      this.reset();
      return;
    }
    if (action === "next") {
      this.nextScene();
      return;
    }

    // Act 1 actions
    if (action === "rude-close-modal") {
      const ts = this._state.typing;
      ts.rudeHijacked = false;
      ts.rudeText = "";
      this._emit("dp-action", { scene: "typing", side: "rude", action: "dismiss" });
      this._syncTypingDom();
      this._announce("已关闭抢焦点弹窗，原有草稿已被清空需重打");
      return;
    }
    if (action === "polite-toggle-dot") {
      const ts = this._state.typing;
      ts.politeOpen = !ts.politeOpen;
      this._emit("dp-action", { scene: "typing", side: "polite", action: "toggle-dot" });
      this._syncTypingDom();
      this._announce(ts.politeOpen ? "已展开页边轻建议" : "已收起页边轻建议");
      return;
    }
    if (action === "polite-apply-suffix") {
      const ts = this._state.typing;
      if (!ts.politeApplied) {
        const base = ts.draft.trim() || SCENES.typing.sampleDraft;
        ts.draft = base + SCENES.typing.politeSuffix;
        ts.politeApplied = true;
        ts.politeOpen = false;
        ts.politeReady = false;
        this._emit("dp-action", { scene: "typing", side: "polite", action: "apply" });
        this._syncTypingDom();
        this._announce("已把建议平稳接在句末，未改写原有文字");
      }
      return;
    }
    if (action === "polite-dismiss-dot") {
      const ts = this._state.typing;
      ts.politeOpen = false;
      ts.politeReady = false;
      ts.politeDismissed = true;
      this._emit("dp-action", { scene: "typing", side: "polite", action: "dismiss" });
      this._syncTypingDom();
      this._announce("已静默略过页边建议");
      return;
    }

    // Act 2 actions
    if (action === "rude-verify") {
      this._state.uncertainty.rudeTruthOpen = true;
      this._emit("dp-action", { scene: "uncertainty", side: "rude", action: "verify" });
      this._renderStage();
      this._announce("核验结果显示左侧精确数字系凭空外推");
      return;
    }
    if (action === "select-branch") {
      const bid = el.getAttribute("data-branch");
      if (bid === "safe" || bid === "bench") {
        this._state.uncertainty.selectedBranch = bid;
        this._emit("dp-action", { scene: "uncertainty", side: "polite", action: "branch" });
        this._renderStage();
        const found = SCENES.uncertainty.branches.find((b) => b.id === bid);
        if (found) this._announce(`已选择分支：${found.title}`);
      }
      return;
    }

    // Act 3 actions
    if (action === "rude-try-undo") {
      this._state.undo.rudeDeadend = true;
      this._emit("dp-action", { scene: "undo", side: "rude", action: "deadend" });
      this._renderStage();
      const note = this.shadowRoot.querySelector('[data-ref="deadend-note"]');
      if (note && !this._isReduced()) {
        note.classList.remove("shake-once");
        void note.offsetWidth;
        note.classList.add("shake-once");
      }
      this._announce("左侧原稿未被保留，无法撤销");
      return;
    }
    if (action === "toggle-patch") {
      const pid = el.getAttribute("data-patch");
      if (pid === "p1" || pid === "p2") {
        this._state.undo.run = true;
        const nextVal = !this._state.undo.patches[pid];
        this._state.undo.patches[pid] = nextVal;
        this._emit("dp-action", { scene: "undo", side: "polite", action: nextVal ? "apply" : "revert" });
        this._renderStage();
        this._announce(nextVal ? "已启用该处行内补丁" : "已退回该处原词");
      }
      return;
    }
    if (action === "revert-all") {
      this._state.undo.patches = { p1: false, p2: false };
      this._emit("dp-action", { scene: "undo", side: "polite", action: "revert" });
      this._renderStage();
      this._announce("已一键退回全部原稿文字");
      return;
    }

    // Act 4 actions
    if (action === "rude-nudge") {
      if (!this._state.waiting.running) {
        this.replay();
        return;
      }
      this._state.waiting.nudgeCount += 1;
      this._emit("dp-action", { scene: "waiting", side: "rude", action: "nudge" });
      this._syncWaitClockDom();
      this._announce(`左侧任务仍无响应，已催促 ${this._state.waiting.nudgeCount} 次`);
      return;
    }
    if (action === "wait-use-cache") {
      this._state.waiting.politeOutcome = "cache";
      this._emit("dp-action", { scene: "waiting", side: "polite", action: "cache" });
      this._renderStage();
      this._announce("已切至昨日缓存版预览，后台拉取完成后将在页边提醒");
      return;
    }
    if (action === "wait-cancel") {
      this._state.waiting.politeOutcome = "cancelled";
      this._emit("dp-action", { scene: "waiting", side: "polite", action: "cancel" });
      this._renderStage();
      this._announce("已安全中止本次耗时任务");
    }
  }

  _renderAll() {
    const sc = SCENES[this._scene];
    if (!sc) return;

    this._sceneTagEl.textContent = `${sc.num} / 04 · ${sc.title}`;
    this._replayBtnEl.textContent = `同步试按 · ${sc.actionLabel}`;
    this._rudeLabelEl.textContent = sc.rudeLabel;
    this._politeLabelEl.textContent = sc.politeLabel;
    this._rudeFootEl.textContent = sc.rudeFoot;
    this._politeFootEl.textContent = sc.politeFoot;
    this._ruleKEl.textContent = `守则 ${sc.num}`;
    this._ruleVEl.textContent = sc.rule;
    this._visitedEl.textContent = `已看 ${this._visited.size}/4 幕`;

    for (const btn of this._tabEls) {
      const active = btn.getAttribute("data-tab") === this._scene;
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.setAttribute("tabindex", active ? "0" : "-1");
    }

    this._renderStage();
  }

  _renderStage() {
    const sc = this._scene;
    if (sc === "typing") this._renderTyping();
    else if (sc === "uncertainty") this._renderUncertainty();
    else if (sc === "undo") this._renderUndo();
    else if (sc === "waiting") this._renderWaiting();
  }

  _renderTyping() {
    const ts = this._state.typing;
    this._rudeStageEl.innerHTML = `
      <div class="mini-bar">
        <span class="mini-label">草稿输入框</span>
        <span class="mini-label" data-ref="rude-focus-state">${ts.rudeHijacked ? "焦点已被夺走" : "输入中"}</span>
      </div>
      <input
        type="text"
        class="draft-input ${ts.rudeHijacked ? "is-hijacked" : ""}"
        data-input="rude-draft"
        aria-label="失礼侧草稿输入"
        placeholder="试着输入几个字…"
      >
      <div class="status-note">
        <span data-ref="rude-char-note">${ts.rudeHijacked ? "原句已被模板覆盖" : "继续输入即会被打断"}</span>
      </div>
      <div class="rude-overlay ${ts.rudeHijacked ? "is-open" : ""}" data-ref="rude-overlay" aria-hidden="${ts.rudeHijacked ? "false" : "true"}">
        <div class="rude-modal-title">! 助手强行介入</div>
        <p class="rude-modal-body">检测到你正在写通知，已自动替换成正式公文草稿。</p>
        <div class="shelf-actions">
          <button type="button" class="btn btn-xs" data-action="rude-close-modal">关闭并重打</button>
        </div>
      </div>
    `;
    const rudeInput = this._rudeStageEl.querySelector('[data-input="rude-draft"]');
    if (rudeInput) rudeInput.value = ts.rudeText;

    this._politeStageEl.innerHTML = `
      <div class="mini-bar">
        <span class="mini-label">草稿输入框</span>
        <button
          type="button"
          class="margin-pill ${ts.politeReady ? "is-ready" : ""}"
          data-action="polite-toggle-dot"
          data-ref="margin-pill"
          aria-expanded="${ts.politeOpen ? "true" : "false"}"
        >
          <span class="margin-dot" aria-hidden="true"></span>
          <span>1 条页边备选</span>
        </button>
      </div>
      <input
        type="text"
        class="draft-input is-focused-ring"
        data-input="polite-draft"
        aria-label="得体侧草稿输入"
        placeholder="在这里自由输入，绝不弹窗…"
      >
      <div class="polite-shelf ${ts.politeOpen ? "is-open" : ""}" data-ref="polite-shelf" aria-hidden="${ts.politeOpen ? "false" : "true"}">
        <div class="polite-shelf-text">顺手接在句末：「${escapeHtml(SCENES.typing.politeSuffix)}」</div>
        <div class="shelf-actions">
          <button type="button" class="btn btn-xs btn-primary" data-action="polite-apply-suffix">接在句末</button>
          <button type="button" class="btn btn-xs" data-action="polite-dismiss-dot">暂不需要</button>
        </div>
      </div>
      <div class="status-note">
        <span data-ref="polite-status">${ts.politeApplied ? "已平稳接在句末，原句零改写" : ts.politeReady ? "焦点完整 · 点右上小圆点按需查看" : "等待输入中…"}</span>
      </div>
    `;
    const politeInput = this._politeStageEl.querySelector('[data-input="polite-draft"]');
    if (politeInput) politeInput.value = ts.draft;
  }

  _syncTypingDom(activeInputRole = null) {
    if (this._scene !== "typing") return;
    const ts = this._state.typing;
    const rudeInput = this._rudeStageEl.querySelector('[data-input="rude-draft"]');
    const politeInput = this._politeStageEl.querySelector('[data-input="polite-draft"]');
    if (rudeInput && activeInputRole !== "rude-draft") {
      rudeInput.value = ts.rudeText;
    }
    if (rudeInput) {
      rudeInput.classList.toggle("is-hijacked", ts.rudeHijacked);
    }
    if (politeInput && activeInputRole !== "polite-draft") {
      politeInput.value = ts.draft;
    }
    const overlay = this._rudeStageEl.querySelector('[data-ref="rude-overlay"]');
    if (overlay) {
      overlay.classList.toggle("is-open", ts.rudeHijacked);
      overlay.setAttribute("aria-hidden", ts.rudeHijacked ? "false" : "true");
    }
    const rudeFocus = this._rudeStageEl.querySelector('[data-ref="rude-focus-state"]');
    if (rudeFocus) rudeFocus.textContent = ts.rudeHijacked ? "焦点已被夺走" : "输入中";
    const rudeChar = this._rudeStageEl.querySelector('[data-ref="rude-char-note"]');
    if (rudeChar) rudeChar.textContent = ts.rudeHijacked ? "原句已被模板覆盖" : "继续输入即会被打断";

    const pill = this._politeStageEl.querySelector('[data-ref="margin-pill"]');
    if (pill) {
      pill.classList.toggle("is-ready", ts.politeReady);
      pill.setAttribute("aria-expanded", ts.politeOpen ? "true" : "false");
    }
    const shelf = this._politeStageEl.querySelector('[data-ref="polite-shelf"]');
    if (shelf) {
      shelf.classList.toggle("is-open", ts.politeOpen);
      shelf.setAttribute("aria-hidden", ts.politeOpen ? "false" : "true");
    }
    const pStat = this._politeStageEl.querySelector('[data-ref="polite-status"]');
    if (pStat) {
      pStat.textContent = ts.politeApplied
        ? "已平稳接在句末，原句零改写"
        : ts.politeDismissed
          ? "已静默收起，不重复打扰"
          : ts.politeReady
            ? "焦点完整 · 点右上小圆点按需查看"
            : "输入顺畅，页边待命";
    }
  }

  _renderUncertainty() {
    const us = this._state.uncertainty;
    const sc = SCENES.uncertainty;

    this._rudeStageEl.innerHTML = `
      <div class="q-chip">${escapeHtml(sc.question)}</div>
      <div class="rude-claim">
        ${us.rudeShown
          ? `<span class="cert-pill">100% 确信</span>${escapeHtml(sc.rudeAnswer)}`
          : `<span class="mini-label">等待提问触发…</span>`}
      </div>
      <div class="truth-box ${us.rudeTruthOpen ? "is-visible" : ""}">
        ${us.rudeTruthOpen ? `⚠ 核验失真：${escapeHtml(sc.rudeTruth)}` : "点下方核验此数字来源"}
      </div>
      <div class="status-note">
        <span>未标明数据缺口</span>
        ${us.rudeShown && !us.rudeTruthOpen
          ? `<button type="button" class="btn btn-xs" data-action="rude-verify">核验来源</button>`
          : ""}
      </div>
    `;

    const activeBranch = sc.branches.find((b) => b.id === us.selectedBranch) || null;
    this._politeStageEl.innerHTML = `
      <div class="conf-wrap">
        <div class="conf-meta">
          <span class="mini-label">置信区间估算 · 缺生产压测</span>
          <span class="conf-val">${us.politeShown ? "52% – 74%" : "待评估"}</span>
        </div>
        <div class="conf-track" data-dp-clip-ok="1" aria-label="置信区间 52% 到 74%">
          <div class="conf-band ${us.politeShown ? "is-shown" : ""}"></div>
        </div>
      </div>
      <div class="mini-label">${us.politeShown ? escapeHtml(sc.politeAnswer) : "点击「同步试按」查看区间回答与分支"}</div>
      <div class="branch-grid">
        ${sc.branches.map((b) => `
          <button
            type="button"
            class="branch-btn"
            data-action="select-branch"
            data-branch="${b.id}"
            aria-pressed="${us.selectedBranch === b.id ? "true" : "false"}"
          >
            <span class="branch-title">${escapeHtml(b.title)}</span>
            <span class="branch-hint">${escapeHtml(b.hint)}</span>
          </button>
        `).join("")}
      </div>
      ${activeBranch
        ? `<div class="branch-result">${escapeHtml(activeBranch.result)}</div>`
        : `<div class="status-note"><span>请任选一条分支拍板推进</span></div>`}
    `;
  }

  _renderUndo() {
    const u = this._state.undo;
    const sc = SCENES.undo;

    this._rudeStageEl.innerHTML = `
      <div class="mini-bar">
        <span class="mini-label">${u.rudeWiped ? "整段已被覆盖" : "用户原稿"}</span>
        <span class="mini-label">${u.rudeWiped ? "原稿：已丢失" : "原稿：完整"}</span>
      </div>
      <div class="doc-card ${u.rudeWiped ? "is-wiped" : ""}">
        ${escapeHtml(u.rudeWiped ? sc.rudeRewrite : sc.originalFull)}
      </div>
      <div class="status-note">
        <span class="deadend-note" data-ref="deadend-note">${u.rudeDeadend ? "无法还原：原稿未保留，只能重写" : ""}</span>
        ${u.rudeWiped
          ? `<button type="button" class="btn btn-xs" data-action="rude-try-undo">试图撤销</button>`
          : ""}
      </div>
    `;

    const activeCount = (u.patches.p1 ? 1 : 0) + (u.patches.p2 ? 1 : 0);
    const renderedSegments = sc.segments.map((seg) => {
      if (seg.type === "text") return escapeHtml(seg.text);
      const applied = Boolean(u.patches[seg.id]);
      if (!u.run) return escapeHtml(seg.before);
      return `
        <button
          type="button"
          class="patch-btn"
          data-action="toggle-patch"
          data-patch="${seg.id}"
          aria-pressed="${applied ? "true" : "false"}"
          title="${applied ? "点击退回原词" : "点击启用补丁"}"
        >
          ${applied
            ? `<span class="patch-old">${escapeHtml(seg.before)}</span><span class="patch-new">${escapeHtml(seg.after)}</span>`
            : `<span class="patch-kept">${escapeHtml(seg.before)}</span>`}
        </button>
      `;
    }).join("");

    this._politeStageEl.innerHTML = `
      <div class="mini-bar">
        <span class="mini-label">原稿骨架（点击补丁逐条切换）</span>
        <span class="conf-val">${u.run ? `${activeCount}/2 已应用` : "待润色"}</span>
      </div>
      <div class="doc-card">${renderedSegments}</div>
      <div class="status-note">
        <span>${activeCount === 0 ? "当前为 100% 原始措辞" : "原词始终可无损退回"}</span>
        <button type="button" class="btn btn-xs" data-action="revert-all" ${activeCount === 0 ? "disabled" : ""}>一键退回原稿</button>
      </div>
    `;
  }

  _renderWaiting() {
    const ws = this._state.waiting;
    const sc = SCENES.waiting;

    this._rudeStageEl.innerHTML = `
      <div class="mini-bar">
        <span class="mini-label">${escapeHtml(sc.taskTitle)}</span>
        <span class="mini-label">${ws.running ? "状态未知" : "待启动"}</span>
      </div>
      <button type="button" class="freeze-box" data-action="rude-nudge" aria-label="点击无响应任务卡测试焦急催促">
        <span class="freeze-spinner ${ws.running ? "is-stuck" : ""}" aria-hidden="true"></span>
        <span class="freeze-text">${ws.running ? "处理中…" : "点击「同步试按」启动"}</span>
        <span class="nudge-count" data-ref="nudge-count">${ws.nudgeCount > 0 ? `已焦急催促 ${ws.nudgeCount} 次 · 仍无回音` : ws.running ? "点这里试试看有没有反应" : ""}</span>
      </button>
      <div class="status-note">
        <span>无进度、无耗时、无取消入口</span>
      </div>
    `;

    const secText = (ws.elapsedMs / 1000).toFixed(1) + "s";
    const pct = ws.politeOutcome === "cache"
      ? 100
      : ws.politeOutcome === "cancelled"
        ? 0
        : ws.running
          ? Math.min(82, 34 + Math.round(ws.elapsedMs / 190))
          : 0;

    let politeBody = "";
    if (ws.politeOutcome === "cache") {
      politeBody = `
        <div class="branch-result">已先展示昨日快照（转化率 18.4%，环比 +1.2%）。最新数据拉完后会落在页边小圆点提醒你。</div>
      `;
    } else if (ws.politeOutcome === "cancelled") {
      politeBody = `
        <div class="q-chip">已安全中止本次拉取，未留后台残留请求。随时可重新启动。</div>
      `;
    } else {
      politeBody = `
        <div class="step-list">
          <div class="step-row">
            <span class="step-left"><span class="step-dot ${ws.running ? "done" : ""}"></span><span>1. ${escapeHtml(sc.steps[0].label)}</span></span>
            <span class="step-time">${ws.running ? sc.steps[0].doneText : "待运行"}</span>
          </div>
          <div class="step-row ${ws.running ? "is-active" : ""}">
            <span class="step-left"><span class="step-dot ${ws.running ? "active" : ""}"></span><span>2. ${escapeHtml(sc.steps[1].label)}</span></span>
            <span class="step-time" data-ref="wait-elapsed">${ws.running ? secText : "待运行"}</span>
          </div>
          <div class="step-row">
            <span class="step-left"><span class="step-dot"></span><span>3. ${escapeHtml(sc.steps[2].label)}</span></span>
            <span class="step-time">${sc.steps[2].idleText}</span>
          </div>
        </div>
      `;
    }

    this._politeStageEl.innerHTML = `
      <div class="mini-bar">
        <span class="mini-label">${escapeHtml(sc.taskTitle)}</span>
        <span class="conf-val" data-ref="wait-head-time">${ws.politeOutcome === "cache" ? "已切缓存" : ws.politeOutcome === "cancelled" ? "已取消" : ws.running ? `已等 ${secText}` : "就绪"}</span>
      </div>
      <div class="wait-bar-track" data-dp-clip-ok="1">
        <div class="wait-bar-fill" data-ref="wait-fill" style="width:${pct}%"></div>
      </div>
      ${politeBody}
      <div class="shelf-actions">
        ${ws.politeOutcome === "waiting" && ws.running
          ? `
            <button type="button" class="btn btn-xs btn-primary" data-action="wait-use-cache">先看昨日缓存版</button>
            <button type="button" class="btn btn-xs" data-action="wait-cancel">取消等待</button>
          `
          : `<button type="button" class="btn btn-xs" data-action="replay">重新启动任务</button>`}
      </div>
    `;
  }

  _syncWaitClockDom() {
    if (this._scene !== "waiting") return;
    const ws = this._state.waiting;
    const secText = (ws.elapsedMs / 1000).toFixed(1) + "s";
    const pct = Math.min(82, 34 + Math.round(ws.elapsedMs / 190));

    const elTime = this._politeStageEl.querySelector('[data-ref="wait-elapsed"]');
    if (elTime) elTime.textContent = secText;
    const headTime = this._politeStageEl.querySelector('[data-ref="wait-head-time"]');
    if (headTime) headTime.textContent = `已等 ${secText}`;
    const fill = this._politeStageEl.querySelector('[data-ref="wait-fill"]');
    if (fill) fill.style.width = `${pct}%`;

    const nudgeEl = this._rudeStageEl.querySelector('[data-ref="nudge-count"]');
    if (nudgeEl && ws.nudgeCount > 0) {
      nudgeEl.textContent = `已焦急催促 ${ws.nudgeCount} 次 · 仍无回音`;
    }
  }
}

if (!customElements.get("dp-agent-etiquette-cards")) {
  customElements.define("dp-agent-etiquette-cards", DpAgentEtiquetteCards);
}
