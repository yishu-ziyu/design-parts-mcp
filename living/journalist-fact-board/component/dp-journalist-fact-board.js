// dp-journalist-fact-board.js — 调查记者式多源交叉核查工作台（零依赖原生 Web Component）
// 灵感源自编辑部多源事实核验范式：中栏展示 AI 起草分析段落（关键断言带三态底线），
// 点击或键盘遍历断言时，两侧/下方即时对齐展开多方原始信源摘录卡并用 SVG 连线标出冲突数值，
// 支持一键采纳一手信源原地消除红波浪并生成可撤销的核查回执。

const PRESETS = {
  earnings: {
    id: "earnings",
    deskLabel: "财报核验台 · 速评初稿",
    docCode: "DRAFT-2026-Q3",
    headline: "北辰光电 2026 年三季报业绩速评",
    byline: "AI 财报摘编 · 待记者终审",
    segments: [
      { type: "text", text: "本季度光通信模组交付提速，北辰光电" },
      { type: "claim", id: "c1" },
      { type: "text", text: "，业绩弹性好于年初指引。利润结构方面，受高毛利车规产线爬坡带动，公司" },
      { type: "claim", id: "c2" },
      { type: "text", text: "，引发市场对盈利拐点的重点关注。同时，渠道反馈称" },
      { type: "claim", id: "c3" },
      { type: "text", text: "；为维持下一代光学封装领先，本季" },
      { type: "claim", id: "c4" },
      { type: "text", text: "，全年资本开支节奏保持稳健。" },
    ],
    claims: {
      c1: {
        id: "c1",
        index: 1,
        initialStatus: "verified",
        draftText: "当季营收同比增长 18.4% 至 14.6 亿元",
        fixedText: "当季营收同比增长 18.4% 至 14.6 亿元",
        draftMetric: "14.6 亿元 (+18.4%)",
        primaryMetric: "14.6 亿元 (+18.4%)",
        secondaryMetric: "14.6 亿元 (+18.4%)",
        deltaLabel: "双源数值一致",
        diagnosis: "一手合并利润表与券商季报点评口径完全一致，无需改动。",
        fixLabel: "已双源印证",
        leftSource: {
          tier: "一手财报",
          title: "2026 Q3 季报 · 合并利润表",
          ref: "第 4 页 · 审计未调整",
          quoteBefore: "报告期内实现营业收入 ",
          quoteHighlight: "14.60 亿元",
          quoteAfter: "，较上年同期 12.33 亿元增长 18.4%。",
          metric: "14.6 亿元 (+18.4%)",
          authority: "官方披露",
        },
        rightSource: {
          tier: "外部研报",
          title: "华信证券 · 三季报跟踪点评",
          ref: "10 月 25 日 · 研报第 2 页",
          quoteBefore: "单季录得营收 ",
          quoteHighlight: "14.6 亿元",
          quoteAfter: "，同比增速 18.4%，落在前期测算区间中上沿。",
          metric: "14.6 亿元 (+18.4%)",
          authority: "独立印证",
        },
      },
      c2: {
        id: "c2",
        index: 2,
        initialStatus: "conflict",
        draftText: "三季度主营毛利率升至 41.8%",
        fixedText: "三季度主营毛利率为 35.6%",
        draftMetric: "41.8%",
        primaryMetric: "35.6%",
        secondaryMetric: "41.8%",
        deltaLabel: "口径差 +6.2pp",
        diagnosis: "AI 初稿引用早报合并补助后的表观口径 41.8%，与一手季报剔除一次性政府补助后的 35.6% 相差 6.2 个百分点。",
        fixLabel: "采用一手财报修正",
        leftSource: {
          tier: "一手财报",
          title: "2026 Q3 季报 · 附注四",
          ref: "第 18 页 · 扣非毛利口径",
          quoteBefore: "剔除一次性政府补助 2,840 万元后，主营业务毛利率为 ",
          quoteHighlight: "35.6%",
          quoteAfter: "，环比提升 0.9 个百分点。",
          metric: "35.6%",
          authority: "建议采信",
        },
        rightSource: {
          tier: "外部快讯",
          title: "财经早参 · 10 月 24 日快讯",
          ref: "非官方口径 · 含补助入账",
          quoteBefore: "叠加季度补贴一次性入账，表观综合毛利率一度跳升至 ",
          quoteHighlight: "41.8%",
          quoteAfter: "，高于同行均值。",
          metric: "41.8%",
          authority: "存在偏离",
        },
      },
      c3: {
        id: "c3",
        index: 3,
        initialStatus: "single",
        draftText: "海外车载模组订单已排产至明年二季度",
        fixedText: "海外车载模组订单预计排产至明年二季度",
        draftMetric: "排产至次年 Q2",
        primaryMetric: "排产至次年 Q2",
        secondaryMetric: "暂缺第二信源",
        deltaLabel: "仅单源提及",
        diagnosis: "目前仅见于业绩说明会口头问答，季报正文与公开报关数据尚未交叉印证，建议补录核证或标注单源。",
        fixLabel: "补录实录并核证",
        leftSource: {
          tier: "电话会速记",
          title: "Q3 业绩说明会 · 问答环节",
          ref: "10 月 25 日 · 第 14 分钟",
          quoteBefore: "管理层回应投资者提问称，海外车载模组线目前 ",
          quoteHighlight: "排产可见度覆盖至次年 Q2",
          quoteAfter: "，但未披露具体在手金额。",
          metric: "排产至次年 Q2",
          authority: "单方口径",
        },
        rightSource: null,
        missingHint: "季报重大合同章节与公开海关出口明细均未单独列示该产线排产周期。",
        supplementSource: {
          tier: "补录佐证",
          title: "交易所互动平台 · 董秘书面回复",
          ref: "编号 Q-1026 · 已核验入档",
          quoteBefore: "经向董秘办书面函证，海外车载项目框架交付节奏确为 ",
          quoteHighlight: "延续至明年 Q2",
          quoteAfter: "，属阶段性排期预测。",
          metric: "延续至明年 Q2",
          authority: "补核通过",
        },
      },
      c4: {
        id: "c4",
        index: 4,
        initialStatus: "conflict",
        draftText: "研发费用投入约 2.35 亿元",
        fixedText: "费用化研发支出为 1.92 亿元",
        draftMetric: "2.35 亿元",
        primaryMetric: "1.92 亿元",
        secondaryMetric: "2.35 亿元",
        deltaLabel: "差额 +0.43 亿",
        diagnosis: "AI 将 0.43 亿元资本化开发支出并入「研发费用」，而一手利润表列示的费用化研发支出为 1.92 亿元。",
        fixLabel: "采用一手财报修正",
        leftSource: {
          tier: "一手财报",
          title: "2026 Q3 季报 · 费用明细表",
          ref: "第 22 页 · 损益表口径",
          quoteBefore: "本期计入当期损益的费用化研发支出为 ",
          quoteHighlight: "1.92 亿元",
          quoteAfter: "，另确认资本化开发支出 0.43 亿元。",
          metric: "1.92 亿元",
          authority: "建议采信",
        },
        rightSource: {
          tier: "行业简报",
          title: "光学周刊 · 产业链速览",
          ref: "第 41 期 · 合并研发口径",
          quoteBefore: "若将费用化与资本化开发合计测算，单季广义研发投入约 ",
          quoteHighlight: "2.35 亿元",
          quoteAfter: "。",
          metric: "2.35 亿元",
          authority: "口径混淆",
        },
      },
    },
    defaultClaimId: "c2",
  },
  supply: {
    id: "supply",
    deskLabel: "产业核验台 · 扩产调研稿",
    docCode: "DRAFT-2026-IND",
    headline: "海岳储能华东基地二期扩产核查简报",
    byline: "AI 调研综述 · 待记者终审",
    segments: [
      { type: "text", text: "海岳储能近期公布华东基地二期建设进展。草稿指出，该项目建成后" },
      { type: "claim", id: "s1" },
      { type: "text", text: "。核心电芯指标方面，公开送检样本显示" },
      { type: "claim", id: "s2" },
      { type: "text", text: "，可满足大型独立储能电站招标门槛。供应链保障上，市场传闻称" },
      { type: "claim", id: "s3" },
      { type: "text", text: "，后续仍需跟踪长协履约价。" },
    ],
    claims: {
      s1: {
        id: "s1",
        index: 1,
        initialStatus: "conflict",
        draftText: "二期产线满产年产能可达 18 GWh",
        fixedText: "二期环评核定年产能为 12 GWh",
        draftMetric: "18 GWh",
        primaryMetric: "12 GWh",
        secondaryMetric: "18 GWh",
        deltaLabel: "高估 +6 GWh",
        diagnosis: "媒体探访将远期预留空地一并计入 18 GWh，而董事会公告与环评批复的首阶段核定产能为 12 GWh。",
        fixLabel: "采用一手公告修正",
        leftSource: {
          tier: "一手公告",
          title: "董事会扩产决议公告 · 2026-041",
          ref: "第 3 条 · 环评批复口径",
          quoteBefore: "二期项目已获环评批复，首阶段设计达产年产能为 ",
          quoteHighlight: "12 GWh",
          quoteAfter: "，另预留 6 GWh 远期扩建用地尚未立项。",
          metric: "12 GWh",
          authority: "建议采信",
        },
        rightSource: {
          tier: "媒体专访",
          title: "能源观察 · 园区探访报道",
          ref: "9 月 18 日 · 现场口径",
          quoteBefore: "园区规划将远期预留产线合并测算，对外宣称整体规模可达 ",
          quoteHighlight: "18 GWh",
          quoteAfter: "。",
          metric: "18 GWh",
          authority: "含未立项",
        },
      },
      s2: {
        id: "s2",
        index: 2,
        initialStatus: "verified",
        draftText: "单体电芯循环寿命达 12,000 次",
        fixedText: "单体电芯循环寿命达 12,000 次",
        draftMetric: "12,000 次",
        primaryMetric: "12,000 次",
        secondaryMetric: "12,000 次",
        deltaLabel: "双源数值一致",
        diagnosis: "国家储能质检中心实测报告与电网侧中标公示口径一致。",
        fixLabel: "已双源印证",
        leftSource: {
          tier: "一手检测",
          title: "国家储能质检中心型式报告",
          ref: "第 7 页 · 0.5P 工况",
          quoteBefore: "在 25℃、0.5P 充放条件下，保持率 70% SOH 循环寿命实测 ",
          quoteHighlight: "12,000 次",
          quoteAfter: "。",
          metric: "12,000 次",
          authority: "权威检测",
        },
        rightSource: {
          tier: "招标公示",
          title: "华东电网侧储能采购中标公告",
          ref: "标段 B · 技术参数表",
          quoteBefore: "中标批次电芯准入规格书载明循环寿命指标为 ",
          quoteHighlight: "12,000 次",
          quoteAfter: "，已通过抽检复核。",
          metric: "12,000 次",
          authority: "独立印证",
        },
      },
      s3: {
        id: "s3",
        index: 3,
        initialStatus: "single",
        draftText: "长协正极材料已锁定全年七成用量",
        fixedText: "长协正极材料拟覆盖约七成年度需求",
        draftMetric: "约 70% 用量",
        primaryMetric: "约 70% 用量",
        secondaryMetric: "暂缺第二信源",
        deltaLabel: "仅单源提及",
        diagnosis: "仅来自上游渠道访谈，定期报告重大采购合同章节暂未披露具体锁定比例。",
        fixLabel: "补录函件并核证",
        leftSource: {
          tier: "渠道调研",
          title: "上游正极厂供应链访谈纪要",
          ref: "单方口头反馈 · 未签章",
          quoteBefore: "单一供应商人士透露双方已签署年度框架，预计覆盖 ",
          quoteHighlight: "约 70% 采购量",
          quoteAfter: "，价格按月联动。",
          metric: "约 70% 用量",
          authority: "单方口径",
        },
        rightSource: null,
        missingHint: "上市公司定期报告及招采平台均未公布该长协的具体采购占比。",
        supplementSource: {
          tier: "补录佐证",
          title: "供应商年度框架备忘录摘要",
          ref: "核验件 #S-09 · 已复核",
          quoteBefore: "交叉核对采购部确认函，框架协议约定年度意向采购上限约 ",
          quoteHighlight: "70% 需求量",
          quoteAfter: "，不含刚性锁价条款。",
          metric: "约 70% 需求",
          authority: "补核通过",
        },
      },
    },
    defaultClaimId: "s1",
  },
};

const STATUS_META = {
  verified: { label: "双源印证", short: "已印证", tone: "ok" },
  single: { label: "单源待核", short: "待核查", tone: "warn" },
  conflict: { label: "信源冲突", short: "有冲突", tone: "err" },
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatClock(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const STYLE_CSS = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_surface-sub: var(--dp-surface-subtle, #f6f5f2);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #44454a);
  --_muted: var(--dp-muted, #76777d);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 12%, transparent));
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --_ok: #0e8a5f;
  --_ok-soft: rgba(14, 138, 95, 0.10);
  --_ok-line: rgba(14, 138, 95, 0.36);
  --_warn: #b96d08;
  --_warn-soft: rgba(185, 109, 8, 0.11);
  --_warn-line: rgba(185, 109, 8, 0.42);
  --_err: #cf2a2a;
  --_err-soft: rgba(207, 42, 42, 0.10);
  --_err-line: rgba(207, 42, 42, 0.42);

  --_shadow:
    0 0 0 0.5px var(--_line),
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 10px 26px -12px rgba(23, 24, 26, 0.11);

  display: block;
  width: 100%;
  max-width: 940px;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #17181c);
  --_surface-sub: var(--dp-surface-subtle, #202228);
  --_ink: var(--dp-ink, #f1f1ee);
  --_ink-2: var(--dp-ink-2, #c7c8cc);
  --_muted: var(--dp-muted, #8e9099);
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--_accent) 18%, transparent));
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));

  --_ok: #34d399;
  --_ok-soft: rgba(52, 211, 153, 0.14);
  --_ok-line: rgba(52, 211, 153, 0.42);
  --_warn: #fbbf24;
  --_warn-soft: rgba(251, 191, 36, 0.14);
  --_warn-line: rgba(251, 191, 36, 0.46);
  --_err: #f87171;
  --_err-soft: rgba(248, 113, 113, 0.15);
  --_err-line: rgba(248, 113, 113, 0.48);

  --_shadow:
    0 0 0 0.5px var(--_line),
    0 2px 4px rgba(0, 0, 0, 0.34),
    0 14px 32px -12px rgba(0, 0, 0, 0.56);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.board {
  background-color: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  font-family: var(--_font);
  width: 100%;
  min-width: 0;
}

/* Top editorial masthead */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  padding: 13px 18px;
  background-color: var(--_surface-sub);
  border-bottom: 1px solid var(--_line);
  border-top-left-radius: calc(var(--_radius) - 1px);
  border-top-right-radius: calc(var(--_radius) - 1px);
}

.desk-id {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.desk-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background-color: var(--_accent);
  flex-shrink: 0;
}

.desk-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
  letter-spacing: -0.01em;
}

.desk-code {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
  padding: 1px 6px;
  border-radius: 5px;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  font-variant-numeric: tabular-nums;
}

.summary-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.stat-pill {
  appearance: none;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink-2);
  border-radius: 999px;
  padding: 4px 9px;
  font-family: var(--_font);
  font-size: 12px;
  line-height: 1.25;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
}

.stat-pill:active {
  transform: scale(0.97);
}

.stat-pill:focus-visible,
.nav-btn:focus-visible,
.btn-primary:focus-visible,
.btn-secondary:focus-visible,
.undo-btn:focus-visible,
.claim:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.stat-swatch {
  width: 12px;
  height: 6px;
  display: inline-block;
  flex-shrink: 0;
  position: relative;
}

.stat-swatch.is-ok {
  border-bottom: 2px solid var(--_ok);
}

.stat-swatch.is-warn {
  border-bottom: 2px dashed var(--_warn);
}

.stat-swatch.is-err {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='6' viewBox='0 0 12 6'%3E%3Cpath d='M0 4 Q3 0.5 6 4 T12 4' fill='none' stroke='%23cf2a2a' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: center bottom;
}

:host([theme="dark"]) .stat-swatch.is-err {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='6' viewBox='0 0 12 6'%3E%3Cpath d='M0 4 Q3 0.5 6 4 T12 4' fill='none' stroke='%23f87171' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E");
}

.stat-pill.is-active {
  border-color: var(--_accent);
  background-color: var(--_accent-soft);
  color: var(--_ink);
}

.stat-count {
  font-family: var(--_mono);
  font-weight: 600;
  font-size: 11px;
}

.nav-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.nav-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink-2);
  border-radius: 7px;
  padding: 4px 8px;
  font-family: var(--_font);
  font-size: 12px;
  line-height: 1.25;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}

.nav-btn:active {
  transform: scale(0.97);
}

.nav-btn[disabled] {
  opacity: 0.45;
  cursor: not-allowed;
}

.kbd {
  font-family: var(--_mono);
  font-size: 10px;
  color: var(--_muted);
  padding: 0 4px;
  border-radius: 4px;
  border: 1px solid var(--_line);
  background-color: var(--_surface-sub);
}

/* Main three-column evidence workspace */
.workspace {
  position: relative;
  padding: 40px 18px 20px;
  display: grid;
  grid-template-areas: "left center right";
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.36fr) minmax(0, 1fr);
  column-gap: 32px;
  row-gap: 16px;
  align-items: center;
}

.wires-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
  z-index: 3;
}

.wire-path {
  fill: none;
  stroke-width: 1.8;
  stroke-linecap: round;
  transition: stroke 220ms ease-out, opacity 220ms ease-out;
}

.wire-path.is-draw {
  animation: wireDraw 260ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes wireDraw {
  from {
    stroke-dashoffset: var(--wire-len, 180);
    opacity: 0.25;
  }
  to {
    stroke-dashoffset: 0;
    opacity: 1;
  }
}

.wire-bridge {
  fill: none;
  stroke-width: 1.35;
  stroke-dasharray: 4 3;
  opacity: 0.82;
}

.wire-dot {
  transition: fill 200ms ease-out;
}

.wire-pill-bg {
  fill: var(--_surface);
  stroke-width: 1.1;
}

.wire-pill-text {
  font-family: var(--_mono);
  font-size: 10.5px;
  font-weight: 600;
  dominant-baseline: central;
  text-anchor: middle;
}

.col-left {
  grid-area: left;
  position: relative;
  z-index: 2;
  min-width: 0;
}

.col-center {
  grid-area: center;
  position: relative;
  z-index: 2;
  min-width: 0;
}

.col-right {
  grid-area: right;
  position: relative;
  z-index: 2;
  min-width: 0;
}

/* Center AI Draft Card */
.draft-card {
  background-color: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) - 2px);
  padding: 16px 18px 18px;
  position: relative;
}

.draft-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 10px;
  margin-bottom: 8px;
}

.draft-tag {
  font-size: 11px;
  font-weight: 600;
  color: var(--_accent);
  letter-spacing: 0.02em;
}

.draft-byline {
  font-size: 11px;
  color: var(--_muted);
}

.draft-headline {
  margin: 0 0 12px;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.4;
  color: var(--_ink);
  letter-spacing: -0.01em;
}

.prose {
  margin: 0;
  font-size: 14px;
  line-height: 1.92;
  color: var(--_ink-2);
  word-break: break-word;
}

/* Three-state interactive claim spans */
.claim {
  position: relative;
  display: inline;
  cursor: pointer;
  border-radius: 4px;
  padding: 2px 3px 3px;
  margin: 0 1px;
  color: var(--_ink);
  font-weight: 500;
  text-decoration-skip-ink: none;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
  transition: background-color 180ms ease-out, color 180ms ease-out;
}

.claim-idx {
  display: inline-block;
  font-family: var(--_mono);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  padding: 2px 4px;
  border-radius: 4px;
  margin-right: 3px;
  vertical-align: 1px;
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.claim.status-verified {
  text-decoration-line: underline;
  text-decoration-style: solid;
  text-decoration-color: var(--_ok);
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

.claim.status-verified .claim-idx {
  background-color: var(--_ok-soft);
  color: var(--_ok);
}

.claim.status-verified.is-selected {
  background-color: var(--_ok-soft);
}

.claim.status-single {
  text-decoration-line: underline;
  text-decoration-style: dashed;
  text-decoration-color: var(--_warn);
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

.claim.status-single .claim-idx {
  background-color: var(--_warn-soft);
  color: var(--_warn);
}

.claim.status-single.is-selected {
  background-color: var(--_warn-soft);
}

.claim.status-conflict {
  text-decoration-line: underline;
  text-decoration-style: wavy;
  text-decoration-color: var(--_err);
  text-decoration-thickness: 1.7px;
  text-underline-offset: 4px;
}

.claim.status-conflict .claim-idx {
  background-color: var(--_err-soft);
  color: var(--_err);
}

.claim.status-conflict.is-selected {
  background-color: var(--_err-soft);
}

.claim.just-resolved {
  animation: claimFlash 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes claimFlash {
  0% {
    background-color: var(--_ok-line);
  }
  100% {
    background-color: var(--_ok-soft);
  }
}

.draft-foot {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px dashed var(--_line);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--_muted);
}

.draft-progress {
  font-family: var(--_mono);
  font-variant-numeric: tabular-nums;
  color: var(--_ink-2);
}

/* Evidence Source Cards */
.source-card {
  background-color: var(--_surface-sub);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) - 2px);
  padding: 13px 14px;
  position: relative;
  transition: border-color 200ms ease-out, transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out;
}

.source-card.is-entering {
  animation: cardSettle 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes cardSettle {
  from {
    opacity: 0.4;
    transform: translateY(5px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.source-card.tone-ok {
  border-color: var(--_ok-line);
}

.source-card.tone-warn {
  border-color: var(--_warn-line);
}

.source-card.tone-err {
  border-color: var(--_err-line);
}

.source-card.is-missing {
  border-style: dashed;
  background-color: var(--_surface);
}

.source-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 6px;
}

.source-tier {
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
  letter-spacing: 0.02em;
}

.auth-badge {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 999px;
  line-height: 1.25;
  white-space: nowrap;
}

.auth-badge.tone-ok {
  background-color: var(--_ok-soft);
  color: var(--_ok);
}

.auth-badge.tone-warn {
  background-color: var(--_warn-soft);
  color: var(--_warn);
}

.auth-badge.tone-err {
  background-color: var(--_err-soft);
  color: var(--_err);
}

.source-title {
  margin: 0 0 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.38;
}

.source-ref {
  margin: 0 0 9px;
  font-family: var(--_mono);
  font-size: 10.5px;
  color: var(--_muted);
}

.source-quote {
  margin: 0 0 10px;
  padding-left: 9px;
  border-left: 2px solid var(--_line);
  font-size: 12px;
  line-height: 1.62;
  color: var(--_ink-2);
}

.source-quote mark {
  background-color: var(--_accent-soft);
  color: var(--_ink);
  font-weight: 600;
  padding: 0 3px;
  border-radius: 3px;
}

.source-card.tone-ok .source-quote mark {
  background-color: var(--_ok-soft);
  color: var(--_ok);
}

.source-card.tone-warn .source-quote mark {
  background-color: var(--_warn-soft);
  color: var(--_warn);
}

.source-card.tone-err .source-quote mark {
  background-color: var(--_err-soft);
  color: var(--_err);
}

.metric-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--_line);
}

.metric-label {
  font-size: 11px;
  color: var(--_muted);
}

.metric-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--_mono);
  font-size: 12px;
  font-weight: 650;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
}

.metric-chip.tone-ok {
  border-color: var(--_ok-line);
  color: var(--_ok);
}

.metric-chip.tone-warn {
  border-color: var(--_warn-line);
  color: var(--_warn);
}

.metric-chip.tone-err {
  border-color: var(--_err-line);
  color: var(--_err);
}

.missing-body {
  font-size: 12px;
  line-height: 1.6;
  color: var(--_muted);
  margin: 0 0 10px;
}

/* Action & Verification Resolution Strip */
.action-strip {
  margin: 0 18px 14px;
  padding: 12px 14px;
  border-radius: calc(var(--_radius) - 4px);
  border: 1px solid var(--_line);
  background-color: var(--_surface-sub);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
}

.action-strip.tone-err {
  border-color: var(--_err-line);
}

.action-strip.tone-warn {
  border-color: var(--_warn-line);
}

.action-strip.tone-ok {
  border-color: var(--_ok-line);
}

.action-info {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  flex: 1 1 300px;
  min-width: 0;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  margin-top: 5px;
  flex-shrink: 0;
}

.status-dot.tone-ok { background-color: var(--_ok); }
.status-dot.tone-warn { background-color: var(--_warn); }
.status-dot.tone-err { background-color: var(--_err); }

.action-copy {
  min-width: 0;
}

.action-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  margin: 0 0 2px;
}

.action-desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--_muted);
  margin: 0;
}

.action-btns {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn-primary {
  appearance: none;
  border: 1px solid transparent;
  background-color: var(--_accent);
  color: #ffffff;
  border-radius: 8px;
  padding: 7px 13px;
  font-family: var(--_font);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition: opacity 150ms ease-out, transform 120ms ease-out, background-color 150ms ease-out;
}

.btn-primary:active {
  transform: scale(0.97);
}

.btn-secondary {
  appearance: none;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink-2);
  border-radius: 8px;
  padding: 7px 11px;
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
}

.btn-secondary:active {
  transform: scale(0.97);
}

/* Verification Receipt Log */
.receipt-section {
  border-top: 1px solid var(--_line);
  padding: 11px 18px 14px;
  background-color: var(--_surface);
  border-bottom-left-radius: calc(var(--_radius) - 1px);
  border-bottom-right-radius: calc(var(--_radius) - 1px);
}

.receipt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.receipt-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.receipt-empty {
  font-size: 12px;
  color: var(--_muted);
  margin: 0;
  line-height: 1.5;
}

.receipt-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.receipt-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  padding: 7px 10px;
  border-radius: 8px;
  background-color: var(--_surface-sub);
  border: 1px solid var(--_line);
  font-size: 12px;
  animation: receiptIn 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes receiptIn {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.receipt-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-width: 0;
  color: var(--_ink-2);
}

.receipt-time {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.receipt-tag {
  font-family: var(--_mono);
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  background-color: var(--_ok-soft);
  color: var(--_ok);
}

.receipt-old {
  text-decoration: line-through;
  color: var(--_muted);
  font-family: var(--_mono);
  font-size: 11.5px;
}

.receipt-new {
  color: var(--_ok);
  font-family: var(--_mono);
  font-weight: 600;
  font-size: 11.5px;
}

.receipt-src {
  font-size: 11.5px;
  color: var(--_muted);
}

.undo-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink-2);
  border-radius: 6px;
  padding: 3px 8px;
  font-family: var(--_font);
  font-size: 11.5px;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}

.undo-btn:active {
  transform: scale(0.97);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* Pointer-fine hover interactions only */
@media (hover: hover) and (pointer: fine) {
  .stat-pill:hover {
    border-color: var(--_accent);
    color: var(--_ink);
  }
  .nav-btn:hover:not([disabled]) {
    background-color: var(--_surface-sub);
    border-color: var(--_accent);
    color: var(--_ink);
  }
  .claim.status-verified:hover {
    background-color: var(--_ok-soft);
  }
  .claim.status-single:hover {
    background-color: var(--_warn-soft);
  }
  .claim.status-conflict:hover {
    background-color: var(--_err-soft);
  }
  .btn-primary:hover {
    opacity: 0.9;
  }
  .btn-secondary:hover,
  .undo-btn:hover {
    background-color: var(--_surface-sub);
    border-color: var(--_accent);
    color: var(--_ink);
  }
}

/* Responsive layout: stacked 2-col and mobile 1-col */
.board.is-stacked .workspace {
  grid-template-areas:
    "center center"
    "left right";
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  column-gap: 14px;
  row-gap: 28px;
  padding: 16px 14px 16px;
  align-items: stretch;
}

.board.is-mobile .workspace {
  grid-template-areas:
    "center"
    "left"
    "right";
  grid-template-columns: minmax(0, 1fr);
  row-gap: 16px;
  padding: 14px 12px 14px;
}

.board.is-mobile .topbar {
  padding: 11px 12px;
}

.board.is-mobile .draft-card {
  padding: 13px 13px 14px;
}

.board.is-mobile .action-strip {
  margin: 0 12px 12px;
  padding: 11px 12px;
}

.board.is-mobile .receipt-section {
  padding: 10px 12px 12px;
}

.board.is-mobile .kbd {
  display: none;
}

@media (max-width: 760px) {
  .workspace {
    grid-template-areas:
      "center center"
      "left right";
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 14px;
    row-gap: 28px;
    padding: 16px 14px 16px;
    align-items: stretch;
  }
}

@media (max-width: 520px) {
  .workspace {
    grid-template-areas:
      "center"
      "left"
      "right";
    grid-template-columns: minmax(0, 1fr);
    row-gap: 16px;
    padding: 14px 12px 14px;
  }
  .topbar {
    padding: 11px 12px;
  }
  .draft-card {
    padding: 13px 13px 14px;
  }
  .action-strip {
    margin: 0 12px 12px;
    padding: 11px 12px;
  }
  .receipt-section {
    padding: 10px 12px 12px;
  }
  .kbd {
    display: none;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .stat-pill,
  .nav-btn,
  .claim,
  .source-card,
  .btn-primary,
  .btn-secondary,
  .undo-btn,
  .wire-path,
  .wire-dot {
    transition: none !important;
    animation: none !important;
  }
  .claim.just-resolved,
  .source-card.is-entering,
  .receipt-item,
  .wire-path.is-draw {
    animation: none !important;
  }
}

:host([reduced-motion]) .stat-pill,
:host([reduced-motion]) .nav-btn,
:host([reduced-motion]) .claim,
:host([reduced-motion]) .source-card,
:host([reduced-motion]) .btn-primary,
:host([reduced-motion]) .btn-secondary,
:host([reduced-motion]) .undo-btn,
:host([reduced-motion]) .wire-path,
:host([reduced-motion]) .wire-dot,
:host([reduced-motion]) .claim.just-resolved,
:host([reduced-motion]) .source-card.is-entering,
:host([reduced-motion]) .receipt-item,
:host([reduced-motion]) .wire-path.is-draw {
  transition: none !important;
  animation: none !important;
}
`;

export class DpJournalistFactBoard extends HTMLElement {
  static get observedAttributes() {
    return ["preset", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._ro = null;
    this._raf = 0;
    this._timers = new Set();
    this._abort = null;
    this._presetKey = "earnings";
    this._activeId = "c2";
    this._resolutions = new Map();
    this._receipts = [];
    this._justResolvedId = null;
    this._animateNext = false;
    this._layoutMode = "desktop"; // "desktop" | "stacked" | "mobile"
  }

  connectedCallback() {
    const presetAttr = this.getAttribute("preset");
    if (presetAttr && Object.hasOwn(PRESETS, presetAttr)) {
      this._presetKey = presetAttr;
    }

    if (!this._initialized) {
      this._buildShell();
      this._bindShadowEvents();
      this._resetState(false);
      this._initialized = true;
    }

    this._setupRuntimeObservers();
    this._renderAll(false);
    this._scheduleWires();
  }

  disconnectedCallback() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    for (const t of this._timers) {
      clearTimeout(t);
    }
    this._timers.clear();
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "preset") {
      const key = newVal && Object.hasOwn(PRESETS, newVal) ? newVal : "earnings";
      if (key !== this._presetKey) {
        this._presetKey = key;
        if (this._initialized) {
          this._resetState(false);
          this._renderAll(false);
          this._scheduleWires();
        }
      }
    } else if (name === "theme" || name === "reduced-motion") {
      if (this._initialized) {
        this._scheduleWires();
      }
    }
  }

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _preset() {
    return Object.hasOwn(PRESETS, this._presetKey) ? PRESETS[this._presetKey] : PRESETS.earnings;
  }

  _claimOrder() {
    const preset = this._preset();
    return preset.segments.filter((s) => s.type === "claim").map((s) => s.id);
  }

  _getClaim(id) {
    const claims = this._preset().claims;
    return Object.hasOwn(claims, id) ? claims[id] : null;
  }

  _effectiveStatus(id) {
    const claim = this._getClaim(id);
    if (!claim) return "verified";
    const res = this._resolutions.get(id);
    if (res) {
      return res.mode === "keep" ? claim.initialStatus : "verified";
    }
    return claim.initialStatus;
  }

  _effectiveText(id) {
    const claim = this._getClaim(id);
    if (!claim) return "";
    const res = this._resolutions.get(id);
    if (res && res.mode === "primary") {
      return claim.fixedText;
    }
    return claim.draftText;
  }

  _buildShell() {
    this.shadowRoot.innerHTML = `
      <style>${STYLE_CSS}</style>
      <section class="board" aria-label="调查记者式多源交叉核查台">
        <header class="topbar">
          <div class="desk-id">
            <span class="desk-dot" aria-hidden="true"></span>
            <span class="desk-title" data-el="desk-title"></span>
            <span class="desk-code" data-el="desk-code"></span>
          </div>
          <div class="summary-bar" role="group" aria-label="断言核验状态统计">
            <button type="button" class="stat-pill" data-jump="verified">
              <span class="stat-swatch is-ok" aria-hidden="true"></span>
              <span>双源印证</span>
              <span class="stat-count" data-count="verified">0</span>
            </button>
            <button type="button" class="stat-pill" data-jump="single">
              <span class="stat-swatch is-warn" aria-hidden="true"></span>
              <span>单源待核</span>
              <span class="stat-count" data-count="single">0</span>
            </button>
            <button type="button" class="stat-pill" data-jump="conflict">
              <span class="stat-swatch is-err" aria-hidden="true"></span>
              <span>信源冲突</span>
              <span class="stat-count" data-count="conflict">0</span>
            </button>
          </div>
          <div class="nav-group">
            <button type="button" class="nav-btn" data-action="prev" aria-label="上一条断言">
              <span>←</span><span class="kbd">[</span>
            </button>
            <button type="button" class="nav-btn" data-action="next" aria-label="下一条断言">
              <span>→</span><span class="kbd">]</span>
            </button>
            <button type="button" class="nav-btn" data-action="reset" data-el="reset-btn">重置</button>
          </div>
        </header>

        <div class="workspace" data-el="workspace">
          <svg class="wires-svg" data-el="wires" aria-hidden="true"></svg>
          <aside class="col-left" data-el="col-left" aria-label="一手信源摘录"></aside>
          <article class="col-center" data-el="col-center" aria-label="AI 起草分析段落">
            <div class="draft-card" data-el="draft-card">
              <div class="draft-meta">
                <span class="draft-tag">AI 起草分析段 · 点击底线断言核查</span>
                <span class="draft-byline" data-el="byline"></span>
              </div>
              <h3 class="draft-headline" data-el="headline"></h3>
              <p class="prose" data-el="prose"></p>
              <div class="draft-foot">
                <span>← / → 遍历断言 · 绿实印证 / 琥珀待核 / 红波冲突</span>
                <span class="draft-progress" data-el="progress"></span>
              </div>
            </div>
          </article>
          <aside class="col-right" data-el="col-right" aria-label="外部交叉信源摘录"></aside>
        </div>

        <div class="action-strip" data-el="action-strip"></div>

        <footer class="receipt-section" aria-label="核查回执记录">
          <div class="receipt-head">
            <span class="receipt-label">核查回执记录</span>
          </div>
          <div data-el="receipt-body"></div>
        </footer>

        <div class="sr-only" role="status" aria-live="polite" data-el="live"></div>
      </section>
    `;
  }

  _q(sel) {
    return this.shadowRoot.querySelector(sel);
  }

  _setupRuntimeObservers() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    const board = this._q(".board");
    if (typeof ResizeObserver !== "undefined" && board) {
      this._ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          const nextMode = w < 500 ? "mobile" : w < 740 ? "stacked" : "desktop";
          if (nextMode !== this._layoutMode) {
            this._layoutMode = nextMode;
            board.classList.toggle("is-stacked", nextMode === "stacked");
            board.classList.toggle("is-mobile", nextMode === "mobile");
          }
        }
        this._scheduleWires();
      });
      this._ro.observe(board);
    }

    if (this._abort) this._abort.abort();
    this._abort = new AbortController();
    window.addEventListener("resize", () => this._scheduleWires(), {
      passive: true,
      signal: this._abort.signal,
    });
  }

  _bindShadowEvents() {
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      const claimEl = target.closest(".claim");
      if (claimEl) {
        const id = claimEl.getAttribute("data-claim-id");
        if (id) this.selectClaim(id);
        return;
      }

      const jumpBtn = target.closest("[data-jump]");
      if (jumpBtn) {
        const status = jumpBtn.getAttribute("data-jump");
        if (status) this._jumpToStatus(status);
        return;
      }

      const actionBtn = target.closest("[data-action]");
      if (actionBtn) {
        const action = actionBtn.getAttribute("data-action");
        if (action === "prev") this.prevClaim();
        else if (action === "next") this.nextClaim();
        else if (action === "reset") this.reset();
        else if (action === "fix-primary") this.resolveClaim(this._activeId, "primary");
        else if (action === "keep-note") this.resolveClaim(this._activeId, "keep");
        else if (action === "undo-active") this.undoClaim(this._activeId);
        else if (action === "undo-receipt") {
          const cid = actionBtn.getAttribute("data-claim-id");
          if (cid) this.undoClaim(cid);
        }
      }
    });

    root.addEventListener("keydown", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      if (e.key === "]" || (e.key === "ArrowRight" && target.closest(".board"))) {
        e.preventDefault();
        this.nextClaim(true);
        return;
      }
      if (e.key === "[" || (e.key === "ArrowLeft" && target.closest(".board"))) {
        e.preventDefault();
        this.prevClaim(true);
        return;
      }
      if (target.classList.contains("claim")) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          this.nextClaim(true);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          this.prevClaim(true);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          const id = target.getAttribute("data-claim-id");
          if (id) {
            if (id === this._activeId && this._effectiveStatus(id) !== "verified") {
              const primaryBtn = this._q('[data-action="fix-primary"]');
              if (primaryBtn instanceof HTMLElement) primaryBtn.focus();
            } else {
              this.selectClaim(id);
            }
          }
        }
      }
    });
  }

  _resetState(emit = false) {
    const preset = this._preset();
    this._activeId = preset.defaultClaimId;
    this._resolutions.clear();
    this._receipts = [];
    this._justResolvedId = null;
    if (emit) {
      this._announce("已重置分析稿与核查回执");
      this.dispatchEvent(
        new CustomEvent("dp-reset", {
          bubbles: true,
          composed: true,
          detail: { preset: this._presetKey },
        })
      );
    }
  }

  _announce(msg) {
    const live = this._q('[data-el="live"]');
    if (live) live.textContent = msg;
  }

  _jumpToStatus(targetStatus) {
    const order = this._claimOrder();
    const matches = order.filter((id) => this._effectiveStatus(id) === targetStatus);
    if (!matches.length) {
      const label = Object.hasOwn(STATUS_META, targetStatus) ? STATUS_META[targetStatus].label : "";
      this._announce(`当前没有处于「${label}」状态的断言`);
      return;
    }
    const curIdx = matches.indexOf(this._activeId);
    const nextId = matches[(curIdx + 1) % matches.length];
    this.selectClaim(nextId);
  }

  selectClaim(id, moveFocus = false) {
    if (!this._getClaim(id)) return;
    this._activeId = id;
    this._justResolvedId = null;
    this._animateNext = !this._isReducedMotion();
    this._renderAll(this._animateNext);
    this._scheduleWires();

    if (moveFocus) {
      const el = this._q(`.claim[data-claim-id="${id}"]`);
      if (el instanceof HTMLElement) el.focus();
    }

    const order = this._claimOrder();
    const status = this._effectiveStatus(id);
    const claim = this._getClaim(id);
    const statusLabel = Object.hasOwn(STATUS_META, status) ? STATUS_META[status].label : status;
    this._announce(`已选中第 ${claim.index} 条断言（${statusLabel}）：${this._effectiveText(id)}`);

    this.dispatchEvent(
      new CustomEvent("dp-select", {
        bubbles: true,
        composed: true,
        detail: {
          id,
          status,
          index: order.indexOf(id) + 1,
          total: order.length,
        },
      })
    );
  }

  nextClaim(moveFocus = false) {
    const order = this._claimOrder();
    if (!order.length) return;
    const idx = order.indexOf(this._activeId);
    const nextId = order[(idx + 1) % order.length];
    this.selectClaim(nextId, moveFocus);
  }

  prevClaim(moveFocus = false) {
    const order = this._claimOrder();
    if (!order.length) return;
    const idx = order.indexOf(this._activeId);
    const prevId = order[(idx - 1 + order.length) % order.length];
    this.selectClaim(prevId, moveFocus);
  }

  resolveClaim(id = this._activeId, mode = "primary") {
    const claim = this._getClaim(id);
    if (!claim) return;
    const now = formatClock(new Date());
    const fromValue = claim.draftMetric;
    const toValue = mode === "primary" ? claim.primaryMetric : `${claim.draftMetric}（留注）`;
    const sourceRef =
      mode === "primary"
        ? claim.initialStatus === "single" && claim.supplementSource
          ? claim.supplementSource.title
          : claim.leftSource.title
        : "记者审校留存备注";

    this._resolutions.set(id, { mode, time: now, fromValue, toValue, sourceRef });
    this._receipts = [
      { id, index: claim.index, mode, time: now, fromValue, toValue, sourceRef },
      ...this._receipts.filter((r) => r.id !== id),
    ];
    this._activeId = id;
    this._justResolvedId = id;
    this._animateNext = !this._isReducedMotion();
    this._renderAll(this._animateNext);
    this._scheduleWires();

    const clearTimer = setTimeout(() => {
      this._timers.delete(clearTimer);
      this._justResolvedId = null;
    }, 560);
    this._timers.add(clearTimer);

    const remainingConflicts = this._claimOrder().filter(
      (cid) => this._effectiveStatus(cid) === "conflict"
    ).length;

    this._announce(
      mode === "primary"
        ? `已采纳一手信源修正第 ${claim.index} 条断言，由 ${fromValue} 更新为 ${toValue}，并写入核查回执。`
        : `已为第 ${claim.index} 条断言保留原文并记录审校备注。`
    );

    this.dispatchEvent(
      new CustomEvent("dp-resolve", {
        bubbles: true,
        composed: true,
        detail: { id, mode, fromValue, toValue, sourceRef, remainingConflicts },
      })
    );
  }

  undoClaim(id) {
    const claim = this._getClaim(id);
    if (!claim || !this._resolutions.has(id)) return;
    this._resolutions.delete(id);
    this._receipts = this._receipts.filter((r) => r.id !== id);
    this._activeId = id;
    this._justResolvedId = null;
    this._animateNext = !this._isReducedMotion();
    this._renderAll(this._animateNext);
    this._scheduleWires();

    this._announce(`已撤销第 ${claim.index} 条断言的修正记录，恢复原核查状态。`);
    this.dispatchEvent(
      new CustomEvent("dp-undo", {
        bubbles: true,
        composed: true,
        detail: { id, restoredStatus: claim.initialStatus },
      })
    );
  }

  reset() {
    this._resetState(true);
    this._renderAll(false);
    this._scheduleWires();
  }

  _renderAll(animateCards = false) {
    const preset = this._preset();
    const order = this._claimOrder();
    const activeClaim = this._getClaim(this._activeId) || this._getClaim(order[0]);
    if (!activeClaim) return;
    this._activeId = activeClaim.id;

    // Header
    this._q('[data-el="desk-title"]').textContent = preset.deskLabel;
    this._q('[data-el="desk-code"]').textContent = preset.docCode;
    this._q('[data-el="byline"]').textContent = preset.byline;
    this._q('[data-el="headline"]').textContent = preset.headline;

    const counts = { verified: 0, single: 0, conflict: 0 };
    for (const cid of order) {
      const st = this._effectiveStatus(cid);
      if (Object.hasOwn(counts, st)) counts[st]++;
    }
    const activeStatus = this._effectiveStatus(activeClaim.id);

    for (const key of ["verified", "single", "conflict"]) {
      const countEl = this._q(`[data-count="${key}"]`);
      if (countEl) countEl.textContent = String(counts[key]);
      const pillEl = this._q(`[data-jump="${key}"]`);
      if (pillEl) pillEl.classList.toggle("is-active", activeStatus === key);
    }

    const resetBtn = this._q('[data-el="reset-btn"]');
    if (resetBtn) {
      resetBtn.toggleAttribute("disabled", this._resolutions.size === 0);
    }

    const progressEl = this._q('[data-el="progress"]');
    if (progressEl) {
      const pos = order.indexOf(activeClaim.id) + 1;
      progressEl.textContent = `断言 ${pos}/${order.length} · 已印证 ${counts.verified}/${order.length}`;
    }

    // Center Prose
    this._renderProse(preset);

    // Side Evidence Cards
    this._renderEvidenceCards(activeClaim, animateCards);

    // Resolution Action Strip
    this._renderActionStrip(activeClaim);

    // Receipt Log
    this._renderReceipts();
  }

  _renderProse(preset) {
    const proseEl = this._q('[data-el="prose"]');
    if (!proseEl) return;
    const html = preset.segments
      .map((seg) => {
        if (seg.type === "text") return escapeHtml(seg.text);
        const claim = this._getClaim(seg.id);
        if (!claim) return "";
        const st = this._effectiveStatus(seg.id);
        const isSelected = seg.id === this._activeId;
        const justResolved = seg.id === this._justResolvedId;
        const meta = Object.hasOwn(STATUS_META, st) ? STATUS_META[st] : STATUS_META.verified;
        const text = this._effectiveText(seg.id);
        const cls = [
          "claim",
          `status-${st}`,
          isSelected ? "is-selected" : "",
          justResolved ? "just-resolved" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return `<span class="${cls}" role="button" tabindex="0" data-claim-id="${escapeHtml(
          seg.id
        )}" aria-pressed="${isSelected ? "true" : "false"}" aria-label="断言 ${
          claim.index
        }，${escapeHtml(meta.label)}：${escapeHtml(text)}"><span class="claim-idx">#${
          claim.index
        }</span>${escapeHtml(text)}</span>`;
      })
      .join("");
    proseEl.innerHTML = html;
  }

  _renderSourceCardHtml(source, side, tone, animate, isResolvedPrimary) {
    const cls = ["source-card", `tone-${tone}`, animate ? "is-entering" : ""]
      .filter(Boolean)
      .join(" ");
    const authorityText = isResolvedPrimary ? "已采纳修正" : source.authority;
    return `
      <div class="${cls}" data-card-side="${side}">
        <div class="source-head">
          <span class="source-tier">${escapeHtml(source.tier)}</span>
          <span class="auth-badge tone-${tone}">${escapeHtml(authorityText)}</span>
        </div>
        <h4 class="source-title">${escapeHtml(source.title)}</h4>
        <p class="source-ref">${escapeHtml(source.ref)}</p>
        <blockquote class="source-quote">${escapeHtml(source.quoteBefore)}<mark>${escapeHtml(
      source.quoteHighlight
    )}</mark>${escapeHtml(source.quoteAfter)}</blockquote>
        <div class="metric-row">
          <span class="metric-label">关键数值</span>
          <span class="metric-chip tone-${tone}" data-anchor="${side}-val">${escapeHtml(
      source.metric
    )}</span>
        </div>
      </div>
    `;
  }

  _renderEvidenceCards(claim, animate) {
    const leftHost = this._q('[data-el="col-left"]');
    const rightHost = this._q('[data-el="col-right"]');
    if (!leftHost || !rightHost) return;

    const st = this._effectiveStatus(claim.id);
    const res = this._resolutions.get(claim.id);
    const isResolvedPrimary = Boolean(res && res.mode === "primary");

    const leftTone =
      st === "verified" ? "ok" : st === "conflict" ? "ok" : "warn";
    leftHost.innerHTML = this._renderSourceCardHtml(
      claim.leftSource,
      "left",
      leftTone,
      animate,
      isResolvedPrimary && claim.initialStatus === "conflict"
    );

    if (claim.rightSource) {
      const rightTone =
        st === "verified" && claim.initialStatus === "verified"
          ? "ok"
          : isResolvedPrimary
          ? "warn"
          : "err";
      const rightData = isResolvedPrimary
        ? { ...claim.rightSource, authority: "已弃用原口径" }
        : claim.rightSource;
      rightHost.innerHTML = this._renderSourceCardHtml(
        rightData,
        "right",
        rightTone,
        animate,
        false
      );
    } else if (isResolvedPrimary && claim.supplementSource) {
      rightHost.innerHTML = this._renderSourceCardHtml(
        claim.supplementSource,
        "right",
        "ok",
        animate,
        true
      );
    } else {
      const cls = ["source-card", "is-missing", "tone-warn", animate ? "is-entering" : ""]
        .filter(Boolean)
        .join(" ");
      rightHost.innerHTML = `
        <div class="${cls}" data-card-side="right">
          <div class="source-head">
            <span class="source-tier">第二独立信源</span>
            <span class="auth-badge tone-warn">待补充</span>
          </div>
          <h4 class="source-title">尚未检索到独立交叉披露</h4>
          <p class="source-ref">状态 · 单源待核</p>
          <p class="missing-body">${escapeHtml(claim.missingHint || "暂无第二信源摘录。")}</p>
          <div class="metric-row">
            <span class="metric-label">交叉状态</span>
            <span class="metric-chip tone-warn" data-anchor="right-val">待补录核证</span>
          </div>
        </div>
      `;
    }
  }

  _renderActionStrip(claim) {
    const strip = this._q('[data-el="action-strip"]');
    if (!strip) return;
    const st = this._effectiveStatus(claim.id);
    const res = this._resolutions.get(claim.id);
    const meta = Object.hasOwn(STATUS_META, st) ? STATUS_META[st] : STATUS_META.verified;

    strip.className = `action-strip tone-${meta.tone}`;

    if (res) {
      const isPrimary = res.mode === "primary";
      const title = isPrimary
        ? `断言 #${claim.index} 已核验修正（${res.fromValue} → ${res.toValue}）`
        : `断言 #${claim.index} 已标记保留原文并附审校注记`;
      const desc = `依据：${res.sourceRef} · 核查时间 ${res.time}，可随时撤销恢复原状态。`;
      strip.innerHTML = `
        <div class="action-info">
          <span class="status-dot tone-${isPrimary ? "ok" : meta.tone}" aria-hidden="true"></span>
          <div class="action-copy">
            <p class="action-title">${escapeHtml(title)}</p>
            <p class="action-desc">${escapeHtml(desc)}</p>
          </div>
        </div>
        <div class="action-btns">
          <button type="button" class="btn-secondary" data-action="undo-active">撤销本次处理</button>
          <button type="button" class="btn-secondary" data-action="next">核查下一条 →</button>
        </div>
      `;
      return;
    }

    if (st === "conflict") {
      strip.innerHTML = `
        <div class="action-info">
          <span class="status-dot tone-err" aria-hidden="true"></span>
          <div class="action-copy">
            <p class="action-title">断言 #${claim.index} 存在信源冲突 · ${escapeHtml(claim.deltaLabel)}</p>
            <p class="action-desc">${escapeHtml(claim.diagnosis)}</p>
          </div>
        </div>
        <div class="action-btns">
          <button type="button" class="btn-primary" data-action="fix-primary">${escapeHtml(
            claim.fixLabel
          )}</button>
          <button type="button" class="btn-secondary" data-action="keep-note">保留原文加注</button>
        </div>
      `;
      return;
    }

    if (st === "single") {
      strip.innerHTML = `
        <div class="action-info">
          <span class="status-dot tone-warn" aria-hidden="true"></span>
          <div class="action-copy">
            <p class="action-title">断言 #${claim.index} 仅单源支撑 · 建议交叉核证</p>
            <p class="action-desc">${escapeHtml(claim.diagnosis)}</p>
          </div>
        </div>
        <div class="action-btns">
          <button type="button" class="btn-primary" data-action="fix-primary">${escapeHtml(
            claim.fixLabel
          )}</button>
          <button type="button" class="btn-secondary" data-action="keep-note">标为单源留存</button>
        </div>
      `;
      return;
    }

    strip.innerHTML = `
      <div class="action-info">
        <span class="status-dot tone-ok" aria-hidden="true"></span>
        <div class="action-copy">
          <p class="action-title">断言 #${claim.index} 双源交叉印证一致</p>
          <p class="action-desc">${escapeHtml(claim.diagnosis)}</p>
        </div>
      </div>
      <div class="action-btns">
        <button type="button" class="btn-secondary" data-action="next">查看下一断言 →</button>
      </div>
    `;
  }

  _renderReceipts() {
    const body = this._q('[data-el="receipt-body"]');
    if (!body) return;
    if (!this._receipts.length) {
      body.innerHTML = `<p class="receipt-empty">尚未产生核查回执。点选红色波浪线断言并执行修正，此处将实时记录依据与修改对照。</p>`;
      return;
    }
    const items = this._receipts
      .map(
        (r) => `
      <li class="receipt-item">
        <div class="receipt-main">
          <span class="receipt-time">${escapeHtml(r.time)}</span>
          <span class="receipt-tag">#${r.index}</span>
          <span class="receipt-old">${escapeHtml(r.fromValue)}</span>
          <span aria-hidden="true">→</span>
          <span class="receipt-new">${escapeHtml(r.toValue)}</span>
          <span class="receipt-src">依据：${escapeHtml(r.sourceRef)}</span>
        </div>
        <button type="button" class="undo-btn" data-action="undo-receipt" data-claim-id="${escapeHtml(
          r.id
        )}">撤销</button>
      </li>
    `
      )
      .join("");
    body.innerHTML = `<ul class="receipt-list">${items}</ul>`;
  }

  _scheduleWires() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this._drawWires();
    });
  }

  _drawWires() {
    const svg = this._q('[data-el="wires"]');
    const workspace = this._q('[data-el="workspace"]');
    const draftCard = this._q('[data-el="draft-card"]');
    const activeClaimEl = this._q(`.claim[data-claim-id="${this._activeId}"]`);
    const leftCard = this._q('[data-card-side="left"]');
    const rightCard = this._q('[data-card-side="right"]');
    const leftVal = this._q('[data-anchor="left-val"]');
    const rightVal = this._q('[data-anchor="right-val"]');

    if (!svg || !workspace || !draftCard || !activeClaimEl || !leftCard || !rightCard) return;

    const wsRect = workspace.getBoundingClientRect();
    if (wsRect.width < 10 || wsRect.height < 10) return;

    const claim = this._getClaim(this._activeId);
    if (!claim) return;
    const status = this._effectiveStatus(this._activeId);
    const res = this._resolutions.get(this._activeId);
    const isResolvedPrimary = Boolean(res && res.mode === "primary");

    const cs = getComputedStyle(this);
    const colorOk = cs.getPropertyValue("--_ok").trim() || "#0e8a5f";
    const colorWarn = cs.getPropertyValue("--_warn").trim() || "#b96d08";
    const colorErr = cs.getPropertyValue("--_err").trim() || "#cf2a2a";

    const leftColor = status === "single" ? colorWarn : colorOk;
    const rightColor =
      status === "conflict"
        ? colorErr
        : status === "single"
        ? colorWarn
        : isResolvedPrimary && claim.initialStatus === "conflict"
        ? colorWarn
        : colorOk;

    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left - wsRect.left,
        right: r.right - wsRect.left,
        top: r.top - wsRect.top,
        bottom: r.bottom - wsRect.top,
        cx: r.left - wsRect.left + r.width / 2,
        cy: r.top - wsRect.top + r.height / 2,
        w: r.width,
        h: r.height,
      };
    };

    const dRect = rel(draftCard);
    const cRect = rel(activeClaimEl);
    const lCard = rel(leftCard);
    const rCard = rel(rightCard);
    const lVal = leftVal ? rel(leftVal) : lCard;
    const rVal = rightVal ? rel(rightVal) : rCard;

    svg.setAttribute("viewBox", `0 0 ${wsRect.width.toFixed(1)} ${wsRect.height.toFixed(1)}`);

    const animateClass = !this._isReducedMotion() && this._animateNext ? " is-draw" : "";
    this._animateNext = false;

    const isThreeCol = lCard.right < dRect.left - 4 && rCard.left > dRect.right + 4;
    const isTwoColBelow = !isThreeCol && Math.abs(lCard.top - rCard.top) < 30;
    const parts = [];

    if (isThreeCol) {
      // Anchor on left/right edges of draft card aligned to active claim Y
      const anchorY = Math.max(dRect.top + 22, Math.min(dRect.bottom - 22, cRect.cy));
      const lx1 = dRect.left;
      const ly1 = anchorY;
      const lx2 = lCard.right;
      const ly2 = lVal.cy;
      const ldx = Math.max(16, Math.abs(lx1 - lx2) * 0.55);
      const dLeft = `M ${lx1.toFixed(1)} ${ly1.toFixed(1)} C ${(lx1 - ldx).toFixed(1)} ${ly1.toFixed(
        1
      )}, ${(lx2 + ldx).toFixed(1)} ${ly2.toFixed(1)}, ${lx2.toFixed(1)} ${ly2.toFixed(1)}`;

      const rx1 = dRect.right;
      const ry1 = anchorY;
      const rx2 = rCard.left;
      const ry2 = rVal.cy;
      const rdx = Math.max(16, Math.abs(rx2 - rx1) * 0.55);
      const dRight = `M ${rx1.toFixed(1)} ${ry1.toFixed(1)} C ${(rx1 + rdx).toFixed(
        1
      )} ${ry1.toFixed(1)}, ${(rx2 - rdx).toFixed(1)} ${ry2.toFixed(1)}, ${rx2.toFixed(
        1
      )} ${ry2.toFixed(1)}`;

      const rightDash = status === "single" || status === "conflict" ? ' stroke-dasharray="5 3"' : "";
      const leftDash = status === "single" ? ' stroke-dasharray="5 3"' : "";

      parts.push(
        `<path class="wire-path${animateClass}" style="--wire-len:180" d="${dLeft}" stroke="${leftColor}"${leftDash} />`,
        `<path class="wire-path${animateClass}" style="--wire-len:180" d="${dRight}" stroke="${rightColor}"${rightDash} />`,
        `<circle class="wire-dot" cx="${lx1.toFixed(1)}" cy="${ly1.toFixed(1)}" r="3.5" fill="${leftColor}" />`,
        `<circle class="wire-dot" cx="${lx2.toFixed(1)}" cy="${ly2.toFixed(1)}" r="3.5" fill="${leftColor}" />`,
        `<circle class="wire-dot" cx="${rx1.toFixed(1)}" cy="${ry1.toFixed(1)}" r="3.5" fill="${rightColor}" />`,
        `<circle class="wire-dot" cx="${rx2.toFixed(1)}" cy="${ry2.toFixed(1)}" r="3.5" fill="${rightColor}" />`
      );

      // Top comparison bridge arc between left & right source cards
      const topY = Math.min(lCard.top, rCard.top, dRect.top);
      const bridgeY = Math.max(15, topY - 22);
      const bx1 = lCard.cx;
      const bx2 = rCard.cx;
      const midX = (bx1 + bx2) / 2;
      const bridgeColor =
        status === "conflict" ? colorErr : status === "single" ? colorWarn : colorOk;
      const pillText =
        status === "conflict"
          ? `冲突 · ${claim.deltaLabel}`
          : isResolvedPrimary
          ? "已按一手信源对齐"
          : status === "single"
          ? "单源待补证"
          : "双源数值一致";

      parts.push(
        `<path class="wire-bridge" d="M ${bx1.toFixed(1)} ${lCard.top.toFixed(1)} Q ${bx1.toFixed(
          1
        )} ${bridgeY.toFixed(1)}, ${(bx1 + 24).toFixed(1)} ${bridgeY.toFixed(1)} L ${(
          bx2 - 24
        ).toFixed(1)} ${bridgeY.toFixed(1)} Q ${bx2.toFixed(1)} ${bridgeY.toFixed(
          1
        )}, ${bx2.toFixed(1)} ${rCard.top.toFixed(1)}" stroke="${bridgeColor}" />`
      );

      const pillW = Math.min(180, Math.max(96, pillText.length * 10.5 + 22));
      parts.push(
        `<g>
          <rect class="wire-pill-bg" x="${(midX - pillW / 2).toFixed(1)}" y="${(
          bridgeY - 10
        ).toFixed(1)}" width="${pillW.toFixed(1)}" height="20" rx="10" stroke="${bridgeColor}" />
          <text class="wire-pill-text" x="${midX.toFixed(1)}" y="${bridgeY.toFixed(
          1
        )}" fill="${bridgeColor}">${escapeHtml(pillText)}</text>
        </g>`
      );
    } else if (isTwoColBelow) {
      // Stacked: center card on top, left & right cards side-by-side below
      const startX = Math.max(dRect.left + 24, Math.min(dRect.right - 24, cRect.cx));
      const startY = dRect.bottom;
      const midY = (startY + lCard.top) / 2;

      const dLeft = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${startX.toFixed(
        1
      )} ${midY.toFixed(1)}, ${lCard.cx.toFixed(1)} ${midY.toFixed(1)}, ${lCard.cx.toFixed(
        1
      )} ${lCard.top.toFixed(1)}`;
      const dRight = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${startX.toFixed(
        1
      )} ${midY.toFixed(1)}, ${rCard.cx.toFixed(1)} ${midY.toFixed(1)}, ${rCard.cx.toFixed(
        1
      )} ${rCard.top.toFixed(1)}`;

      const rightDash = status === "single" || status === "conflict" ? ' stroke-dasharray="5 3"' : "";
      const pillColor =
        status === "conflict" ? colorErr : status === "single" ? colorWarn : colorOk;
      const pillText =
        status === "conflict"
          ? `冲突 · ${claim.deltaLabel}`
          : isResolvedPrimary
          ? "已对齐一手信源"
          : status === "single"
          ? "单源待补证"
          : "双源一致";
      const pillW = Math.min(168, Math.max(88, pillText.length * 10 + 18));

      parts.push(
        `<path class="wire-path${animateClass}" style="--wire-len:180" d="${dLeft}" stroke="${leftColor}" />`,
        `<path class="wire-path${animateClass}" style="--wire-len:180" d="${dRight}" stroke="${rightColor}"${rightDash} />`,
        `<circle class="wire-dot" cx="${startX.toFixed(1)}" cy="${startY.toFixed(1)}" r="3.5" fill="${pillColor}" />`,
        `<circle class="wire-dot" cx="${lCard.cx.toFixed(1)}" cy="${lCard.top.toFixed(1)}" r="3.5" fill="${leftColor}" />`,
        `<circle class="wire-dot" cx="${rCard.cx.toFixed(1)}" cy="${rCard.top.toFixed(1)}" r="3.5" fill="${rightColor}" />`,
        `<g>
          <rect class="wire-pill-bg" x="${(wsRect.width / 2 - pillW / 2).toFixed(1)}" y="${(
          midY - 10
        ).toFixed(1)}" width="${pillW.toFixed(1)}" height="20" rx="10" stroke="${pillColor}" />
          <text class="wire-pill-text" x="${(wsRect.width / 2).toFixed(1)}" y="${midY.toFixed(
          1
        )}" fill="${pillColor}">${escapeHtml(pillText)}</text>
        </g>`
      );
    } else {
      // Mobile single-column stack: compact vertical connectors between stacked cards
      const x1 = dRect.cx;
      const pillColor =
        status === "conflict" ? colorErr : status === "single" ? colorWarn : colorOk;
      const rightDash = status === "single" || status === "conflict" ? ' stroke-dasharray="4 3"' : "";

      parts.push(
        `<line class="wire-path" x1="${x1.toFixed(1)}" y1="${dRect.bottom.toFixed(
          1
        )}" x2="${x1.toFixed(1)}" y2="${lCard.top.toFixed(1)}" stroke="${leftColor}" />`,
        `<line class="wire-path" x1="${x1.toFixed(1)}" y1="${lCard.bottom.toFixed(
          1
        )}" x2="${x1.toFixed(1)}" y2="${rCard.top.toFixed(1)}" stroke="${rightColor}"${rightDash} />`,
        `<circle class="wire-dot" cx="${x1.toFixed(1)}" cy="${dRect.bottom.toFixed(1)}" r="3" fill="${pillColor}" />`,
        `<circle class="wire-dot" cx="${x1.toFixed(1)}" cy="${lCard.top.toFixed(1)}" r="3" fill="${leftColor}" />`,
        `<circle class="wire-dot" cx="${x1.toFixed(1)}" cy="${rCard.top.toFixed(1)}" r="3" fill="${rightColor}" />`
      );
    }

    svg.innerHTML = parts.join("");
  }
}

if (!customElements.get("dp-journalist-fact-board")) {
  customElements.define("dp-journalist-fact-board", DpJournalistFactBoard);
}
