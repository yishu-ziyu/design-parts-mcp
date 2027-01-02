// dp-type-polish-switches.js — 原创原生 Web Component：排版润色 CSS 开关台
// 零依赖 ES Module，支持 --dp-* 主题令牌、深浅双色、减弱动效与重挂恢复。

const SWITCH_ORDER = ["balance", "pretty", "tabular", "autospace", "punctuation", "overflow"];

const PRESETS = {
  all: ["balance", "pretty", "tabular", "autospace", "punctuation", "overflow"],
  off: [],
  cjk: ["balance", "autospace", "punctuation", "overflow"],
  reading: ["balance", "pretty", "punctuation"],
};

const TICK_STEPS = [
  { time: "00:11.14", metric: "1,114.2" },
  { time: "00:12.88", metric: "1,886.9" },
  { time: "00:13.07", metric: "1,071.4" },
  { time: "00:14.95", metric: "1,958.0" },
  { time: "00:15.11", metric: "1,119.1" },
  { time: "00:16.48", metric: "1,482.6" },
  { time: "00:17.80", metric: "1,804.8" },
  { time: "00:18.19", metric: "1,191.5" },
  { time: "00:19.63", metric: "1,638.2" },
  { time: "00:20.04", metric: "2,040.7" },
];

const COPY = {
  zh: {
    title: "排版润色 CSS 开关台",
    subtitle: "6 条渐进增强属性实时对照，勾完直接复制可用样式",
    allOn: "全部开启",
    allOff: "全部关闭",
    activeBadge: (n) => `${n} / 6 已开启`,
    codeTitle: "实时生成 CSS",
    codeCount: (n) => (n > 0 ? `已合并 ${n} 条规则` : "未选中规则"),
    copyBtn: "复制 CSS",
    copiedBtn: "已复制",
    emptyCss: "/* 当前未开启任何润色开关，勾选上方任意卡片即可实时生成 CSS */",
    nativeBadge: "原生生效",
    previewBadge: "兼容预览",
    pauseTick: "暂停",
    resumeTick: "继续",
    stepTick: "步进",
    rulerLabel: "行宽参考",
    axisLabel: "对齐轴",
    edgeLabel: "卡片右界",
    overflowOk: "已守住边界",
    overflowBad: "已撑破右界",
    announceAllOn: "已开启全部 6 项排版润色开关",
    announceAllOff: "已关闭全部排版润色开关，当前为原始默认排版",
    announceToggle: (name, on) => `${name}已${on ? "开启" : "关闭"}`,
    announceCopied: "已复制生成的 CSS 代码",
    cards: {
      balance: {
        name: "标题均衡断行",
        prop: "text-wrap: balance",
        sample: "六条轻量开关让短标题告别孤词",
        noteOn: "开：各行视觉宽度自动拉齐，不再把两三个字甩到末行",
        noteOff: "关：第一行塞满后把尾词单独挤到下一行，轮廓头重脚轻",
      },
      pretty: {
        name: "段落防孤字",
        prop: "text-wrap: pretty",
        sample: "好的界面排版未必依赖昂贵字库，只需在段尾微调最后两行的折行位置，就能避免行末落下孤词。",
        noteOn: "开：优先优化末两行断行分布，收掉孤零零的落尾短词",
        noteOff: "关：逐行贪心折行，段落最后一行容易只剩一两个字收尾",
      },
      tabular: {
        name: "滚动数字等宽不抖",
        prop: "tabular-nums",
        unit: "ms",
        colA: "1,111.11",
        colB: "8,888.88",
        noteOn: "开：0–9 占位同宽，小数点与后缀锁死在竖线上纹丝不动",
        noteOff: "关：比例字宽下 1 窄 8 宽，数字一跳动整行后缀跟着左右抖",
      },
      autospace: {
        name: "中西文呼吸微距",
        prop: "text-autospace: normal",
        parts: ["在", "2027", "版", "CSS4", "排版草案里，", "1", "行声明即可为汉字与", "Latin", "字母及", "48px", "数值补上微距。"],
        noteOn: "开：汉字与拉丁字母、数字交界自动留出约 1/8 全角微距",
        noteOff: "关：中英数字彼此紧贴挤压，手动敲全角半角空格又难维护",
      },
      punctuation: {
        name: "标点挤压与悬挂",
        prop: "trim-start / hanging",
        openQuote: "「",
        line1Rest: "行首开引号若不挤压，左侧视觉边缘会凹进半格。」",
        line2: "正文从左轴起笔，拨动开关即可看清左缘对齐。",
        noteOn: "开：行首全角开括号裁去前半格空白，视觉左边缘对齐正文",
        noteOff: "关：全角开引号自带左侧半格留白，和下方正文形成错位凹口",
      },
      overflow: {
        name: "防长串撑破容器",
        prop: "overflow-wrap: anywhere",
        tag: "URL",
        token: "https://spec.type-polish.dev/v2/releases/2027-01-balanced-layout-tokens.css",
        noteOn: "开：min-width: 0 配合 overflow-wrap: anywhere，守住边界且保留避头尾",
        noteOff: "关：弹性子项默认不收缩，无空格长链接直接刺穿卡片右边界",
      },
    },
  },
  en: {
    title: "Typography Polish Switches",
    subtitle: "Toggle 6 progressive-enhancement CSS rules live and copy the output",
    allOn: "Enable all",
    allOff: "Disable all",
    activeBadge: (n) => `${n} / 6 active`,
    codeTitle: "Live generated CSS",
    codeCount: (n) => (n > 0 ? `${n} rules combined` : "No rules active"),
    copyBtn: "Copy CSS",
    copiedBtn: "Copied",
    emptyCss: "/* Toggle any typography switch above to generate clean CSS rules */",
    nativeBadge: "Native",
    previewBadge: "Preview",
    pauseTick: "Pause",
    resumeTick: "Resume",
    stepTick: "Step",
    rulerLabel: "Measure",
    axisLabel: "Axis",
    edgeLabel: "Box edge",
    overflowOk: "Contained",
    overflowBad: "Overflowing",
    announceAllOn: "Enabled all 6 typography polish switches",
    announceAllOff: "Disabled all typography polish switches",
    announceToggle: (name, on) => `${name} ${on ? "enabled" : "disabled"}`,
    announceCopied: "Copied generated CSS to clipboard",
    cards: {
      balance: {
        name: "Balanced headings",
        prop: "text-wrap: balance",
        sample: "Six quiet CSS switches that keep short display headings calmly balanced",
        noteOn: "On: distributes words evenly across lines instead of leaving a stray tail word",
        noteOff: "Off: packs line one tightly and strands a short word alone on the last line",
      },
      pretty: {
        name: "No paragraph orphans",
        prop: "text-wrap: pretty",
        sample: "Subtle typographic craft starts before picking a font. Optimizing the final two lines stops a lonely word from sitting at the end.",
        noteOn: "On: rebalances the closing lines to avoid a lone trailing orphan word",
        noteOff: "Off: greedy line breaking frequently strands one short word at the end",
      },
      tabular: {
        name: "Steady tabular digits",
        prop: "tabular-nums",
        unit: "ms",
        colA: "1,111.11",
        colB: "8,888.88",
        noteOn: "On: equal-width figures lock decimals and units onto the vertical guide",
        noteOff: "Off: proportional 1s and 8s shift widths every tick, making suffixes jitter",
      },
      autospace: {
        name: "CJK-Latin autospace",
        prop: "text-autospace: normal",
        parts: ["混合", "CJK", "与", "2027", "年", "CSS4", "文案时，", "1", "条规则即可在脚本交界添上", "1/8em", "微距。"],
        noteOn: "On: adds subtle breathing space between Han glyphs, Latin text, and digits",
        noteOff: "Off: Han characters collide into adjacent Latin letters and numbers",
      },
      punctuation: {
        name: "Hanging & trimmed quotes",
        prop: "hanging / trim-start",
        openQuote: "“",
        line1Rest: "Opening quotes hang cleanly past the left text axis.”",
        line2: "Body lines below align along the exact optical left edge without indentation.",
        noteOn: "On: trims leading bracket space or hangs opening quotes onto the margin",
        noteOff: "Off: opening punctuation pushes the first letter inward, denting the left edge",
      },
      overflow: {
        name: "Safe long-token wrap",
        prop: "overflow-wrap: anywhere",
        tag: "URL",
        token: "https://spec.type-polish.dev/v2/releases/2027-01-balanced-layout-tokens.css",
        noteOn: "On: min-width: 0 + overflow-wrap: anywhere wraps cleanly inside the box",
        noteOff: "Off: unbroken tokens refuse to shrink in flex rows and pierce the card edge",
      },
    },
  },
};

function buildGeneratedCss(state, lang) {
  const isZh = lang !== "en";
  const blocks = [];

  if (state.balance) {
    blocks.push(
      isZh
        ? "/* 1. 标题均衡断行 */\nh1, h2, h3, .card-title {\n  text-wrap: balance;\n}"
        : "/* 1. Balanced short headings */\nh1, h2, h3, .card-title {\n  text-wrap: balance;\n}"
    );
  }
  if (state.pretty) {
    blocks.push(
      isZh
        ? "/* 2. 段落与列表防孤字 */\np, li, blockquote {\n  text-wrap: pretty;\n}"
        : "/* 2. Prevent paragraph orphans */\np, li, blockquote {\n  text-wrap: pretty;\n}"
    );
  }
  if (state.tabular) {
    blocks.push(
      isZh
        ? "/* 3. 动态数字与表格列等宽不抖 */\n.tabular, [data-numeric], td.num {\n  font-variant-numeric: tabular-nums;\n}"
        : "/* 3. Steady equal-width figures */\n.tabular, [data-numeric], td.num {\n  font-variant-numeric: tabular-nums;\n}"
    );
  }
  if (state.autospace) {
    blocks.push(
      isZh
        ? "/* 4. 中西文与数字交界自动微距 */\n:lang(zh) {\n  text-autospace: normal;\n}"
        : "/* 4. Automatic CJK-Latin spacing */\n:lang(zh) {\n  text-autospace: normal;\n}"
    );
  }
  if (state.punctuation) {
    blocks.push(
      isZh
        ? "/* 5. 行首标点挤压与开引号悬挂 */\n:lang(zh) {\n  text-spacing-trim: trim-start;\n}\n.quote, blockquote {\n  hanging-punctuation: first allow-end last;\n}"
        : "/* 5. Optical quote hanging & CJK bracket trim */\n.quote, blockquote {\n  hanging-punctuation: first allow-end last;\n}\n:lang(zh) {\n  text-spacing-trim: trim-start;\n}"
    );
  }
  if (state.overflow) {
    blocks.push(
      isZh
        ? "/* 6. 长链接/令牌防撑破（保留标点避头尾） */\n.wrap-safe {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}"
        : "/* 6. Safe wrapping for long tokens in flex items */\n.wrap-safe {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}"
    );
  }

  return blocks.length ? blocks.join("\n\n") : COPY[isZh ? "zh" : "en"].emptyCss;
}

const STYLES = `
:host {
  --_bg: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #6f6f76);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --_danger: #dc2626;
  --_ok: #15803d;
  --_shadow: 0 1px 2px rgba(24, 24, 27, 0.05), 0 12px 32px -12px rgba(24, 24, 27, 0.10);

  display: block;
  width: 100%;
  max-width: 820px;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1a1b1f);
  --_subtle: var(--dp-surface-subtle, #23252b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9aa2);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_danger: #f87171;
  --_ok: #4ade80;
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 16px 36px -14px rgba(0, 0, 0, 0.52);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.lab {
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}

.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--_line);
  min-width: 0;
}

.title-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.lab-title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.3;
  color: var(--_ink);
}

.count-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  background: color-mix(in srgb, var(--_accent) 13%, var(--_subtle));
  color: var(--_accent);
  border: 1px solid color-mix(in srgb, var(--_accent) 26%, transparent);
  transition: background-color 180ms ease-out, color 180ms ease-out, border-color 180ms ease-out;
}

.count-pill[data-zero="true"] {
  background: var(--_subtle);
  color: var(--_muted);
  border-color: var(--_line);
}

.lab-sub {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--_muted);
}

.actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-family: var(--_font);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1;
  padding: 7px 11px;
  border-radius: max(6px, calc(var(--_radius) - 6px));
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}

.btn-primary {
  background: var(--_accent);
  color: #ffffff;
  border-color: var(--_accent);
}

.btn:active {
  transform: scale(0.97);
}

.btn:focus-visible,
.sw:focus-visible,
.mini-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 6 卡片网格 */
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-width: 0;
}

.card {
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: max(6px, calc(var(--_radius) - 3px));
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  transition: border-color 180ms ease-out, background-color 180ms ease-out;
}

.card[data-on="true"] {
  border-color: color-mix(in srgb, var(--_accent) 36%, var(--_line));
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.card-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.card-title-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.card-idx {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

.card-name {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--_ink);
}

.prop-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.prop-chip {
  font-family: var(--_mono);
  font-size: 11px;
  line-height: 1.35;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--_subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 160ms ease-out, border-color 160ms ease-out, background-color 160ms ease-out;
}

.card[data-on="true"] .prop-chip {
  color: var(--_accent);
  background: color-mix(in srgb, var(--_accent) 10%, var(--_subtle));
  border-color: color-mix(in srgb, var(--_accent) 26%, transparent);
}

.engine-tag {
  font-size: 10.5px;
  line-height: 1.3;
  padding: 1px 5px;
  border-radius: 4px;
  color: var(--_muted);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

/* 开关控件 */
.sw {
  appearance: none;
  position: relative;
  flex-shrink: 0;
  width: 38px;
  height: 22px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--_line);
  background: color-mix(in srgb, var(--_ink) 16%, var(--_subtle));
  cursor: pointer;
  transition: background-color 180ms ease-out, border-color 180ms ease-out;
}

.sw[aria-checked="true"] {
  background: var(--_accent);
  border-color: var(--_accent);
}

.sw-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
  transform: translateX(0);
  transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
  pointer-events: none;
}

.sw[aria-checked="true"] .sw-thumb {
  transform: translateX(16px);
}

/* 标本展示槽 */
.well {
  position: relative;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: max(5px, calc(var(--_radius) - 5px));
  padding: 10px 12px;
  min-height: 92px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.card-foot {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--_muted);
}

/* 1. balance 标本 */
.measure-box {
  position: relative;
  width: 100%;
  max-width: 218px;
  padding: 12px 10px 2px 0;
  border-right: 1px dashed color-mix(in srgb, var(--_accent) 42%, var(--_line));
}

:host([lang="en"]) .measure-box {
  max-width: 268px;
}

.guide-label {
  position: absolute;
  top: -1px;
  right: 5px;
  font-family: var(--_mono);
  font-size: 9.5px;
  line-height: 1;
  color: var(--_muted);
  opacity: 0.78;
  pointer-events: none;
}

.sample-heading {
  margin: 0;
  font-size: 17px;
  font-weight: 680;
  line-height: 1.38;
  letter-spacing: -0.015em;
  color: var(--_ink);
  text-wrap: wrap;
}

.card[data-on="true"] .sample-heading {
  text-wrap: balance;
}

/* 2. pretty 标本 */
.pretty-box {
  width: 100%;
  max-width: 274px;
}

:host([lang="en"]) .pretty-box {
  max-width: 292px;
}

.sample-para {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--_ink);
  text-wrap: wrap;
}

.card[data-on="true"] .sample-para {
  text-wrap: pretty;
}

/* 3. tabular-nums 标本 */
.tab-well {
  gap: 8px;
  justify-content: space-between;
}

.tab-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.live-readout {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  font-family: var(--_font);
  font-variant-numeric: proportional-nums;
  line-height: 1.15;
}

.card[data-on="true"] .live-readout,
.card[data-on="true"] .tab-compare {
  font-variant-numeric: tabular-nums;
}

.live-val {
  font-size: 20px;
  font-weight: 680;
  letter-spacing: -0.02em;
  color: var(--_ink);
}

.live-unit {
  font-size: 12px;
  color: var(--_accent);
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--_accent) 12%, transparent);
}

.tab-ctrls {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.mini-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_bg);
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 11px;
  font-weight: 550;
  padding: 3px 7px;
  border-radius: 6px;
  cursor: pointer;
  line-height: 1.3;
  transition: color 140ms ease-out, border-color 140ms ease-out, background-color 140ms ease-out;
}

.tab-compare {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 6px;
  border-top: 1px dashed var(--_line);
  font-family: var(--_font);
  font-variant-numeric: proportional-nums;
}

.tab-row {
  display: flex;
  align-items: baseline;
  justify-content: flex-start;
  gap: 6px;
  font-size: 13px;
  line-height: 1.4;
}

.tab-lbl {
  font-size: 10.5px;
  color: var(--_muted);
  width: 26px;
  flex-shrink: 0;
}

.tab-num {
  color: var(--_ink);
  font-weight: 550;
}

.tab-u {
  font-size: 11px;
  color: var(--_muted);
}

/* 4. text-autospace 标本 */
.sample-autospace {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.72;
  color: var(--_ink);
  text-autospace: no-autospace;
}

.card[data-on="true"] .sample-autospace {
  text-autospace: normal;
}

.as-latin {
  color: var(--_accent);
  font-weight: 550;
}

.card[data-on="true"][data-autospace-sim="true"] .as-latin {
  margin-inline: 0.14em;
}

/* 5. hanging-punctuation / text-spacing-trim 标本 */
.punct-stage {
  position: relative;
  padding-left: 14px;
}

.punct-axis {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 14px;
  width: 0;
  border-left: 1px dashed color-mix(in srgb, var(--_accent) 62%, var(--_line));
  pointer-events: none;
}

.punct-l1,
.punct-l2 {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--_ink);
}

.punct-l1 {
  font-weight: 550;
  text-spacing-trim: space-all;
  hanging-punctuation: none;
}

.punct-l2 {
  margin-top: 4px;
  color: var(--_muted);
}

.card[data-on="true"] .punct-l1 {
  text-spacing-trim: trim-start;
  hanging-punctuation: first allow-end last;
}

.punct-q {
  color: var(--_accent);
  display: inline;
  transition: margin-inline-start 180ms ease-out;
}

.card[data-on="true"][data-punct-sim="zh"] .punct-q {
  margin-inline-start: -0.5em;
}

.card[data-on="true"][data-punct-sim="en"] .punct-q {
  margin-inline-start: -0.42em;
}

/* 6. overflow-wrap 标本（独立裁切视口，绝不外泄撑宽页面） */
.overflow-stage {
  position: relative;
  width: 100%;
  overflow: hidden;
  padding: 6px 0 4px;
  min-width: 0;
}

.mock-box {
  position: relative;
  width: 78%;
  min-width: 0;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: max(5px, calc(var(--_radius) - 6px));
  padding: 8px 10px;
  display: flex;
  align-items: flex-start;
  gap: 7px;
  transition: border-color 180ms ease-out;
}

.card[data-on="false"] .mock-box {
  border-right: 1.5px dashed var(--_danger);
}

.card[data-on="true"] .mock-box {
  border-right: 1.5px solid var(--_ok);
}

.mock-tag {
  flex-shrink: 0;
  font-family: var(--_mono);
  font-size: 10px;
  font-weight: 650;
  padding: 2px 5px;
  border-radius: 4px;
  background: var(--_subtle);
  color: var(--_muted);
  border: 1px solid var(--_line);
  margin-top: 1px;
}

.mock-token {
  font-family: var(--_mono);
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--_ink);
  overflow-wrap: normal;
  word-break: normal;
  white-space: nowrap;
}

.card[data-on="true"] .mock-token {
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
}

.edge-status {
  margin-top: 7px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--_muted);
}

.edge-pill {
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10.5px;
}

.card[data-on="false"] .edge-pill {
  color: var(--_danger);
  background: color-mix(in srgb, var(--_danger) 12%, transparent);
}

.card[data-on="true"] .edge-pill {
  color: var(--_ok);
  background: color-mix(in srgb, var(--_ok) 12%, transparent);
}

/* 底部实时生成 CSS 区 */
.code-panel {
  border: 1px solid var(--_line);
  border-radius: max(6px, calc(var(--_radius) - 3px));
  background: var(--_subtle);
  overflow: hidden;
  min-width: 0;
}

.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--_line);
  background: var(--_bg);
  flex-wrap: wrap;
}

.code-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.code-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
}

.code-count {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

.code-pre {
  margin: 0;
  padding: 10px 12px;
  font-family: var(--_mono);
  font-size: 11.5px;
  line-height: 1.52;
  color: var(--_ink);
  overflow-x: auto;
  max-height: 136px;
  overflow-y: auto;
  white-space: pre;
  tab-size: 2;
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

@media (hover: hover) and (pointer: fine) {
  .btn:hover {
    background: color-mix(in srgb, var(--_ink) 7%, var(--_subtle));
  }
  .btn-primary:hover {
    background: color-mix(in srgb, var(--_accent) 88%, #000000);
  }
  .card:hover {
    border-color: color-mix(in srgb, var(--_accent) 46%, var(--_line));
  }
  .mini-btn:hover {
    color: var(--_ink);
    border-color: color-mix(in srgb, var(--_accent) 40%, var(--_line));
  }
}

@media (max-width: 640px) {
  .lab {
    padding: 12px;
    gap: 11px;
  }
  .grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .topbar {
    align-items: flex-start;
  }
  .actions {
    width: 100%;
  }
  .actions .btn {
    flex: 1 1 0;
    justify-content: center;
  }
  .measure-box,
  :host([lang="en"]) .measure-box,
  .pretty-box,
  :host([lang="en"]) .pretty-box {
    max-width: 100%;
  }
  .mock-box {
    width: 82%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .btn,
  .card,
  .count-pill,
  .prop-chip,
  .sw,
  .sw-thumb,
  .mini-btn,
  .punct-q,
  .mock-box {
    transition: none;
  }
  .btn:active {
    transform: none;
  }
}

:host([reduced-motion]) .btn,
:host([reduced-motion]) .card,
:host([reduced-motion]) .count-pill,
:host([reduced-motion]) .prop-chip,
:host([reduced-motion]) .sw,
:host([reduced-motion]) .sw-thumb,
:host([reduced-motion]) .mini-btn,
:host([reduced-motion]) .punct-q,
:host([reduced-motion]) .mock-box {
  transition: none;
}

:host([reduced-motion]) .btn:active {
  transform: none;
}
`;

const NATIVE_AUTOSPACE =
  typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("text-autospace", "normal");
const NATIVE_TRIM =
  typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("text-spacing-trim", "trim-start");
const NATIVE_HANGING =
  typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("hanging-punctuation", "first");

class DpTypePolishSwitches extends HTMLElement {
  static get observedAttributes() {
    return ["preset", "lang", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._ac = null;
    this._tickTimer = null;
    this._copyTimer = null;
    this._replayTimer = null;
    this._mql = null;
    this._onMqlChange = null;
    this._tickIdx = 0;
    this._tickPaused = false;
    this._copied = false;
    this._lang = "zh";
    this._state = {
      balance: true,
      pretty: true,
      tabular: true,
      autospace: true,
      punctuation: true,
      overflow: true,
    };
    this._els = {};
  }

  connectedCallback() {
    if (!this._initialized) {
      this._buildDom();
      this._initialized = true;
    }

    if (this._ac) {
      this._ac.abort();
    }
    this._ac = new AbortController();
    const { signal } = this._ac;

    this.shadowRoot.addEventListener("click", (e) => this._handleClick(e), { signal });

    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      this._mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._onMqlChange = () => this._syncTicker();
      if (typeof this._mql.addEventListener === "function") {
        this._mql.addEventListener("change", this._onMqlChange);
      }
    }

    this._syncFromAttributes();
    this._renderAll();
    this._syncTicker();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._tickTimer !== null) {
      clearInterval(this._tickTimer);
      this._tickTimer = null;
    }
    if (this._copyTimer !== null) {
      clearTimeout(this._copyTimer);
      this._copyTimer = null;
    }
    if (this._replayTimer !== null) {
      clearTimeout(this._replayTimer);
      this._replayTimer = null;
    }
    if (this._mql && this._onMqlChange && typeof this._mql.removeEventListener === "function") {
      this._mql.removeEventListener("change", this._onMqlChange);
    }
    this._mql = null;
    this._onMqlChange = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._initialized) return;
    if (name === "lang") {
      this._lang = newVal === "en" ? "en" : "zh";
      this._renderAll();
    } else if (name === "preset") {
      this.applyPreset(newVal, false);
    } else if (name === "reduced-motion") {
      this._syncTicker();
      this._renderTickControls();
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return Boolean(this._mql && this._mql.matches);
  }

  _syncFromAttributes() {
    const langAttr = this.getAttribute("lang");
    this._lang = langAttr === "en" ? "en" : "zh";
    const presetAttr = this.getAttribute("preset");
    if (presetAttr && Object.hasOwn(PRESETS, presetAttr)) {
      const enabledSet = new Set(PRESETS[presetAttr]);
      for (const key of SWITCH_ORDER) {
        this._state[key] = enabledSet.has(key);
      }
    }
  }

  _buildDom() {
    const style = document.createElement("style");
    style.textContent = STYLES;

    const lab = document.createElement("section");
    lab.className = "lab";
    lab.setAttribute("aria-label", "Typography polish switches");

    lab.innerHTML = `
      <header class="topbar">
        <div class="title-wrap">
          <div class="title-row">
            <h2 class="lab-title" data-ref="title"></h2>
            <span class="count-pill" data-ref="countPill"></span>
          </div>
          <p class="lab-sub" data-ref="subtitle"></p>
        </div>
        <div class="actions">
          <button type="button" class="btn btn-primary" data-action="all-on" data-ref="allOnBtn"></button>
          <button type="button" class="btn" data-action="all-off" data-ref="allOffBtn"></button>
        </div>
      </header>
      <div class="grid" data-ref="grid"></div>
      <div class="code-panel">
        <div class="code-head">
          <div class="code-head-left">
            <span class="code-title" data-ref="codeTitle"></span>
            <span class="code-count" data-ref="codeCount"></span>
          </div>
          <button type="button" class="btn" data-action="copy-css" data-ref="copyBtn"></button>
        </div>
        <pre class="code-pre"><code data-ref="codeBody"></code></pre>
      </div>
      <div class="sr-only" role="status" aria-live="polite" data-ref="live"></div>
    `;

    this.shadowRoot.replaceChildren(style, lab);

    this._els = {};
    this.shadowRoot.querySelectorAll("[data-ref]").forEach((el) => {
      this._els[el.getAttribute("data-ref")] = el;
    });

    this._cardEls = {};
    const grid = this._els.grid;
    SWITCH_ORDER.forEach((key, idx) => {
      const card = document.createElement("article");
      card.className = "card";
      card.dataset.key = key;
      card.dataset.on = "true";

      const head = document.createElement("div");
      head.className = "card-head";

      const meta = document.createElement("div");
      meta.className = "card-meta";

      const titleLine = document.createElement("div");
      titleLine.className = "card-title-line";
      const idxEl = document.createElement("span");
      idxEl.className = "card-idx";
      idxEl.textContent = `0${idx + 1}`;
      const nameEl = document.createElement("span");
      nameEl.className = "card-name";
      titleLine.append(idxEl, nameEl);

      const propRow = document.createElement("div");
      propRow.className = "prop-row";
      const propChip = document.createElement("code");
      propChip.className = "prop-chip";
      propRow.append(propChip);

      let engineTag = null;
      if (key === "autospace" || key === "punctuation") {
        engineTag = document.createElement("span");
        engineTag.className = "engine-tag";
        propRow.append(engineTag);
      }

      meta.append(titleLine, propRow);

      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "sw";
      sw.setAttribute("role", "switch");
      sw.setAttribute("aria-checked", "true");
      sw.dataset.switch = key;
      const thumb = document.createElement("span");
      thumb.className = "sw-thumb";
      thumb.setAttribute("aria-hidden", "true");
      sw.append(thumb);

      head.append(meta, sw);

      const well = document.createElement("div");
      well.className = key === "tabular" ? "well tab-well" : "well";
      const specimenRefs = this._buildSpecimen(key, well);

      const foot = document.createElement("p");
      foot.className = "card-foot";

      card.append(head, well, foot);
      grid.append(card);

      this._cardEls[key] = {
        card,
        nameEl,
        propChip,
        engineTag,
        sw,
        foot,
        ...specimenRefs,
      };
    });
  }

  _buildSpecimen(key, well) {
    if (key === "balance") {
      const box = document.createElement("div");
      box.className = "measure-box";
      const guide = document.createElement("span");
      guide.className = "guide-label";
      const h = document.createElement("h3");
      h.className = "sample-heading";
      box.append(guide, h);
      well.append(box);
      return { guide, heading: h };
    }
    if (key === "pretty") {
      const box = document.createElement("div");
      box.className = "pretty-box";
      const p = document.createElement("p");
      p.className = "sample-para";
      box.append(p);
      well.append(box);
      return { para: p };
    }
    if (key === "tabular") {
      const top = document.createElement("div");
      top.className = "tab-top";

      const readout = document.createElement("div");
      readout.className = "live-readout";
      const val = document.createElement("span");
      val.className = "live-val";
      const unit = document.createElement("span");
      unit.className = "live-unit";
      readout.append(val, unit);

      const ctrls = document.createElement("div");
      ctrls.className = "tab-ctrls";
      const pauseBtn = document.createElement("button");
      pauseBtn.type = "button";
      pauseBtn.className = "mini-btn";
      pauseBtn.dataset.action = "toggle-tick";
      const stepBtn = document.createElement("button");
      stepBtn.type = "button";
      stepBtn.className = "mini-btn";
      stepBtn.dataset.action = "step-tick";
      ctrls.append(pauseBtn, stepBtn);

      top.append(readout, ctrls);

      const compare = document.createElement("div");
      compare.className = "tab-compare";
      const rowA = document.createElement("div");
      rowA.className = "tab-row";
      const lblA = document.createElement("span");
      lblA.className = "tab-lbl";
      lblA.textContent = "A";
      const numA = document.createElement("span");
      numA.className = "tab-num";
      const unitA = document.createElement("span");
      unitA.className = "tab-u";
      rowA.append(lblA, numA, unitA);

      const rowB = document.createElement("div");
      rowB.className = "tab-row";
      const lblB = document.createElement("span");
      lblB.className = "tab-lbl";
      lblB.textContent = "B";
      const numB = document.createElement("span");
      numB.className = "tab-num";
      const unitB = document.createElement("span");
      unitB.className = "tab-u";
      rowB.append(lblB, numB, unitB);

      compare.append(rowA, rowB);
      well.append(top, compare);
      return { val, unit, pauseBtn, stepBtn, numA, unitA, numB, unitB };
    }
    if (key === "autospace") {
      const p = document.createElement("p");
      p.className = "sample-autospace";
      p.setAttribute("lang", "zh");
      well.append(p);
      return { autoPara: p };
    }
    if (key === "punctuation") {
      const stage = document.createElement("div");
      stage.className = "punct-stage";
      const axis = document.createElement("span");
      axis.className = "punct-axis";
      axis.setAttribute("aria-hidden", "true");
      const l1 = document.createElement("p");
      l1.className = "punct-l1";
      const qSpan = document.createElement("span");
      qSpan.className = "punct-q";
      const restSpan = document.createElement("span");
      l1.append(qSpan, restSpan);
      const l2 = document.createElement("p");
      l2.className = "punct-l2";
      stage.append(axis, l1, l2);
      well.append(stage);
      return { l1, qSpan, restSpan, l2 };
    }
    if (key === "overflow") {
      const stage = document.createElement("div");
      stage.className = "overflow-stage";
      stage.setAttribute("data-dp-clip-ok", "1");

      const mockBox = document.createElement("div");
      mockBox.className = "mock-box";
      const tag = document.createElement("span");
      tag.className = "mock-tag";
      const token = document.createElement("span");
      token.className = "mock-token";
      mockBox.append(tag, token);

      const status = document.createElement("div");
      status.className = "edge-status";
      const edgeLbl = document.createElement("span");
      const edgePill = document.createElement("span");
      edgePill.className = "edge-pill";
      status.append(edgeLbl, edgePill);

      stage.append(mockBox, status);
      well.append(stage);
      return { tag, token, edgeLbl, edgePill };
    }
    return {};
  }

  _handleClick(e) {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const swBtn = target.closest("[data-switch]");
    if (swBtn) {
      const key = swBtn.getAttribute("data-switch");
      if (key && Object.hasOwn(this._state, key)) {
        this.toggle(key);
      }
      return;
    }

    const actionEl = target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.getAttribute("data-action");
    if (action === "all-on") {
      this.setAll(true);
    } else if (action === "all-off") {
      this.setAll(false);
    } else if (action === "toggle-tick") {
      this._tickPaused = !this._tickPaused;
      this._syncTicker();
      this._renderTickControls();
    } else if (action === "step-tick") {
      this._advanceTick();
    } else if (action === "copy-css") {
      this._copyCss();
    }
  }

  _getCopy() {
    return Object.hasOwn(COPY, this._lang) ? COPY[this._lang] : COPY.zh;
  }

  _enabledList() {
    return SWITCH_ORDER.filter((k) => this._state[k]);
  }

  _emitChange() {
    const enabled = this._enabledList();
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: {
          enabled,
          count: enabled.length,
          css: this.getGeneratedCss(),
        },
      })
    );
  }

  _announce(msg) {
    if (this._els.live) {
      this._els.live.textContent = "";
      this._els.live.textContent = msg;
    }
  }

  getGeneratedCss() {
    return buildGeneratedCss(this._state, this._lang);
  }

  setAll(on) {
    const next = Boolean(on);
    for (const key of SWITCH_ORDER) {
      this._state[key] = next;
    }
    this._renderAll();
    const copy = this._getCopy();
    this._announce(next ? copy.announceAllOn : copy.announceAllOff);
    this._emitChange();
  }

  toggle(key) {
    if (!Object.hasOwn(this._state, key)) return;
    this._state[key] = !this._state[key];
    this._renderAll();
    const copy = this._getCopy();
    const cardCopy = copy.cards[key];
    if (cardCopy) {
      this._announce(copy.announceToggle(cardCopy.name, this._state[key]));
    }
    this._emitChange();
  }

  applyPreset(name, emit = true) {
    if (!name || !Object.hasOwn(PRESETS, name)) return;
    const active = new Set(PRESETS[name]);
    for (const key of SWITCH_ORDER) {
      this._state[key] = active.has(key);
    }
    this._renderAll();
    if (emit) this._emitChange();
  }

  replay() {
    if (this._replayTimer !== null) {
      clearTimeout(this._replayTimer);
      this._replayTimer = null;
    }
    this.setAll(false);
    this._replayTimer = setTimeout(() => {
      this._replayTimer = null;
      this.setAll(true);
    }, this._isReducedMotion() ? 120 : 620);
  }

  _syncTicker() {
    if (this._tickTimer !== null) {
      clearInterval(this._tickTimer);
      this._tickTimer = null;
    }
    if (!this.isConnected) return;
    if (this._tickPaused || this._isReducedMotion()) return;
    this._tickTimer = setInterval(() => this._advanceTick(), 160);
  }

  _advanceTick() {
    this._tickIdx = (this._tickIdx + 1) % TICK_STEPS.length;
    this._renderTickValue();
  }

  _renderTickValue() {
    const refs = this._cardEls?.tabular;
    if (!refs) return;
    const step = TICK_STEPS[this._tickIdx];
    refs.val.textContent = step.metric;
  }

  _renderTickControls() {
    const refs = this._cardEls?.tabular;
    if (!refs) return;
    const copy = this._getCopy();
    const paused = this._tickPaused || this._isReducedMotion();
    refs.pauseBtn.textContent = paused ? copy.resumeTick : copy.pauseTick;
    refs.stepBtn.textContent = copy.stepTick;
  }

  async _copyCss() {
    const css = this.getGeneratedCss();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(css);
      } else {
        const ta = document.createElement("textarea");
        ta.value = css;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
    } catch {
      // ignore clipboard denial in restricted iframes, still show visual confirmation
    }
    this._copied = true;
    this._renderCodePanel();
    this._announce(this._getCopy().announceCopied);
    this.dispatchEvent(new CustomEvent("dp-copy", { bubbles: true, composed: true, detail: { css } }));

    if (this._copyTimer !== null) {
      clearTimeout(this._copyTimer);
    }
    this._copyTimer = setTimeout(() => {
      this._copyTimer = null;
      this._copied = false;
      this._renderCodePanel();
    }, 1800);
  }

  _renderCodePanel() {
    const copy = this._getCopy();
    const count = this._enabledList().length;
    this._els.codeTitle.textContent = copy.codeTitle;
    this._els.codeCount.textContent = copy.codeCount(count);
    this._els.copyBtn.textContent = this._copied ? copy.copiedBtn : copy.copyBtn;
    this._els.codeBody.textContent = this.getGeneratedCss();
  }

  _renderAll() {
    if (!this._initialized) return;
    const copy = this._getCopy();
    const count = this._enabledList().length;

    this._els.title.textContent = copy.title;
    this._els.subtitle.textContent = copy.subtitle;
    this._els.allOnBtn.textContent = copy.allOn;
    this._els.allOffBtn.textContent = copy.allOff;
    this._els.countPill.textContent = copy.activeBadge(count);
    this._els.countPill.dataset.zero = count === 0 ? "true" : "false";

    for (const key of SWITCH_ORDER) {
      const on = Boolean(this._state[key]);
      const refs = this._cardEls[key];
      const cc = copy.cards[key];
      refs.card.dataset.on = on ? "true" : "false";
      refs.nameEl.textContent = cc.name;
      refs.propChip.textContent = cc.prop;
      refs.sw.setAttribute("aria-checked", on ? "true" : "false");
      refs.sw.setAttribute("aria-label", `${cc.name} (${cc.prop})`);
      refs.foot.textContent = on ? cc.noteOn : cc.noteOff;

      if (key === "balance") {
        refs.guide.textContent = copy.rulerLabel;
        refs.heading.textContent = cc.sample;
      } else if (key === "pretty") {
        refs.para.textContent = cc.sample;
      } else if (key === "tabular") {
        refs.unit.textContent = cc.unit;
        refs.numA.textContent = cc.colA;
        refs.unitA.textContent = cc.unit;
        refs.numB.textContent = cc.colB;
        refs.unitB.textContent = cc.unit;
        this._renderTickValue();
        this._renderTickControls();
      } else if (key === "autospace") {
        refs.card.dataset.autospaceSim = NATIVE_AUTOSPACE ? "false" : "true";
        refs.engineTag.textContent = NATIVE_AUTOSPACE ? copy.nativeBadge : copy.previewBadge;
        const frag = document.createDocumentFragment();
        cc.parts.forEach((seg, i) => {
          if (i % 2 === 1) {
            const span = document.createElement("span");
            span.className = "as-latin";
            span.textContent = seg;
            frag.append(span);
          } else {
            frag.append(document.createTextNode(seg));
          }
        });
        refs.autoPara.replaceChildren(frag);
      } else if (key === "punctuation") {
        const isZh = this._lang !== "en";
        const nativeOk = isZh ? NATIVE_TRIM : NATIVE_HANGING;
        refs.card.dataset.punctSim = nativeOk ? "none" : isZh ? "zh" : "en";
        refs.engineTag.textContent = nativeOk ? copy.nativeBadge : copy.previewBadge;
        refs.l1.setAttribute("lang", isZh ? "zh" : "en");
        refs.qSpan.textContent = cc.openQuote;
        refs.restSpan.textContent = cc.line1Rest;
        refs.l2.textContent = cc.line2;
      } else if (key === "overflow") {
        refs.tag.textContent = cc.tag;
        refs.token.textContent = cc.token;
        refs.edgeLbl.textContent = copy.edgeLabel;
        refs.edgePill.textContent = on ? copy.overflowOk : copy.overflowBad;
      }
    }

    this._renderCodePanel();
  }
}

if (!customElements.get("dp-type-polish-switches")) {
  customElements.define("dp-type-polish-switches", DpTypePolishSwitches);
}

export { DpTypePolishSwitches };
