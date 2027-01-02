// Reference: X bookmark https://x.com/i/status/2131294185693335693 (PDF-to-data zero-copy extraction concept)
// Implemented from scratch as a zero-dependency native Web Component (<dp-doc-data-extract>).
// Supports click-to-fly extraction, chip drag-and-drop, marquee box selection, one-click smart scan extraction,
// bidirectional hover/focus provenance tether lines, dark mode, reduced-motion, and clean remount lifecycle.

const SVG_NS = "http://www.w3.org/2000/svg";

const PRESETS = {
  invoice: {
    id: "invoice",
    fileName: "采购结算单_202704.pdf",
    pageLabel: "第 1 页 / 共 1 页",
    issuer: "华东云枢科技有限公司",
    docTitle: "电子费用结算单",
    metaLines: [
      { label: "付款主体", value: "青禾数字研发中心" },
      { label: "结算币种", value: "CNY · 对公转账" },
    ],
    lineHeader: ["项目说明", "未税小计"],
    lineSubtotals: {
      itemMain: "¥38,400.00",
      itemSub: "¥7,449.06",
    },
    fields: [
      {
        key: "docNo",
        label: "单据编号",
        tag: "编号",
        raw: "INV-2027-0418",
        value: "INV-2027-0418",
        slot: "header-no",
      },
      {
        key: "issueDate",
        label: "开票日期",
        tag: "日期",
        raw: "2027 年 4 月 18 日",
        value: "2027-04-18",
        slot: "header-date",
      },
      {
        key: "itemMain",
        label: "核心明细",
        tag: "明细",
        raw: "弹性算力节点包 × 12",
        value: "弹性算力节点包 ×12",
        slot: "line-1",
      },
      {
        key: "itemSub",
        label: "附加明细",
        tag: "明细",
        raw: "对象存储归档 40 TB",
        value: "对象存储归档 40TB",
        slot: "line-2",
      },
      {
        key: "taxRate",
        label: "适用税率",
        tag: "税率",
        raw: "增值税 6%",
        value: "6.0%",
        slot: "summary-tax",
      },
      {
        key: "totalAmount",
        label: "含税总额",
        tag: "金额",
        raw: "人民币 48,600.00 元",
        value: "¥48,600.00",
        slot: "summary-total",
      },
    ],
  },
  report: {
    id: "report",
    fileName: "园区能耗核算单_Q2.pdf",
    pageLabel: "第 1 页 / 共 1 页",
    issuer: "星澜智造能源中心",
    docTitle: "季度用电核算凭证",
    metaLines: [
      { label: "核算园区", value: "三号产线研发楼" },
      { label: "计费周期", value: "2027 Q2 · 峰谷分时" },
    ],
    lineHeader: ["能耗分项", "参考费用"],
    lineSubtotals: {
      itemMain: "¥20,976.00",
      itemSub: "-¥3,418.04",
    },
    fields: [
      {
        key: "docNo",
        label: "报告编号",
        tag: "编号",
        raw: "ENR-2027-Q2",
        value: "ENR-2027-Q2",
        slot: "header-no",
      },
      {
        key: "issueDate",
        label: "签发日期",
        tag: "日期",
        raw: "2027 年 6 月 25 日",
        value: "2027-06-25",
        slot: "header-date",
      },
      {
        key: "itemMain",
        label: "峰时用电",
        tag: "明细",
        raw: "峰时工业用电 18,400 kWh",
        value: "18,400 kWh（峰时）",
        slot: "line-1",
      },
      {
        key: "itemSub",
        label: "绿电抵扣",
        tag: "明细",
        raw: "光伏绿电抵扣 4,200 kWh",
        value: "-4,200 kWh（光伏）",
        slot: "line-2",
      },
      {
        key: "taxRate",
        label: "附加税率",
        tag: "税率",
        raw: "能源附加费 13%",
        value: "13.0%",
        slot: "summary-tax",
      },
      {
        key: "totalAmount",
        label: "结算合计",
        tag: "金额",
        raw: "结算合计 19,840.50 元",
        value: "¥19,840.50",
        slot: "summary-total",
      },
    ],
  },
};

const STYLES = `
:host {
  --dde-surface: var(--dp-surface, #ffffff);
  --dde-subtle: var(--dp-surface-subtle, #f5f5f3);
  --dde-ink: var(--dp-ink, #17181a);
  --dde-ink-2: var(--dp-ink-2, #3e4047);
  --dde-muted: var(--dp-muted, #767880);
  --dde-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --dde-accent: var(--dp-accent, #2558e8);
  --dde-accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--dde-accent) 13%, transparent));
  --dde-accent-ring: color-mix(in srgb, var(--dde-accent) 34%, transparent);
  --dde-good: var(--dp-success, #168052);
  --dde-good-soft: color-mix(in srgb, var(--dde-good) 12%, transparent);
  --dde-radius: var(--dp-radius, 16px);
  --dde-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif);
  --dde-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  --dde-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dde-shadow:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 8px 24px -8px rgba(23, 24, 26, 0.09),
    0 20px 44px -20px rgba(23, 24, 26, 0.12);
  --dde-paper-shadow:
    0 1px 2px rgba(23, 24, 26, 0.06),
    0 6px 16px -6px rgba(23, 24, 26, 0.08);
  display: block;
  width: min(760px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--dde-font);
  color: var(--dde-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --dde-surface: var(--dp-surface, #1a1b20);
  --dde-subtle: var(--dp-surface-subtle, #23252d);
  --dde-ink: var(--dp-ink, #f2f3f5);
  --dde-ink-2: var(--dp-ink-2, #c7c9d1);
  --dde-muted: var(--dp-muted, #90939f);
  --dde-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --dde-accent: var(--dp-accent, #5b8cff);
  --dde-accent-soft: var(--dp-accent-soft, color-mix(in srgb, var(--dde-accent) 18%, transparent));
  --dde-accent-ring: color-mix(in srgb, var(--dde-accent) 44%, transparent);
  --dde-good: var(--dp-success, #45c486);
  --dde-good-soft: color-mix(in srgb, var(--dde-good) 16%, transparent);
  --dde-shadow:
    0 1px 2px rgba(0, 0, 0, 0.35),
    0 12px 28px -10px rgba(0, 0, 0, 0.48),
    0 24px 48px -20px rgba(0, 0, 0, 0.56);
  --dde-paper-shadow:
    0 1px 3px rgba(0, 0, 0, 0.36),
    0 8px 18px -8px rgba(0, 0, 0, 0.45);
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

.shell {
  position: relative;
  background: var(--dde-surface);
  border: 1px solid var(--dde-line);
  border-radius: var(--dde-radius);
  box-shadow: var(--dde-shadow);
  min-width: 0;
  transition: background-color 180ms var(--dde-ease), border-color 180ms var(--dde-ease);
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 11px 14px;
  background: var(--dde-subtle);
  border-bottom: 1px solid var(--dde-line);
  border-top-left-radius: calc(var(--dde-radius) - 1px);
  border-top-right-radius: calc(var(--dde-radius) - 1px);
}

.file-info {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 200px;
}

.pdf-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 6px;
  border-radius: 5px;
  font-family: var(--dde-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--dde-accent);
  background: var(--dde-accent-soft);
  flex-shrink: 0;
}

.file-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--dde-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.file-page {
  font-size: 11px;
  color: var(--dde-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.progress-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dde-muted);
  background: var(--dde-surface);
  border: 1px solid var(--dde-line);
  transition: color 180ms var(--dde-ease), border-color 180ms var(--dde-ease), background-color 180ms var(--dde-ease);
}

.progress-pill.done {
  color: var(--dde-good);
  background: var(--dde-good-soft);
  border-color: color-mix(in srgb, var(--dde-good) 32%, transparent);
}

.progress-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  padding: 0 11px;
  border-radius: calc(var(--dde-radius) * 0.56);
  border: 1px solid var(--dde-line);
  background: var(--dde-surface);
  color: var(--dde-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 140ms var(--dde-ease),
    border-color 140ms var(--dde-ease),
    color 140ms var(--dde-ease),
    transform 120ms var(--dde-ease),
    opacity 140ms var(--dde-ease);
}

.btn:active:not(:disabled) {
  transform: scale(0.97);
}

.btn:focus-visible {
  outline: 2px solid var(--dde-accent);
  outline-offset: 2px;
}

.btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--dde-accent);
  border-color: transparent;
  color: #ffffff;
}

.btn svg {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 14px;
  padding: 14px;
  align-items: stretch;
  min-width: 0;
}

.doc-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: calc(var(--dde-radius) * 0.75);
  background: var(--dde-subtle);
  border: 1px solid var(--dde-line);
  min-width: 0;
  user-select: none;
  touch-action: pan-y;
}

.pane-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 2px;
}

.pane-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--dde-ink-2);
}

.pane-hint {
  font-size: 11px;
  color: var(--dde-muted);
}

.paper {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 14px 14px 13px;
  border-radius: calc(var(--dde-radius) * 0.62);
  background: var(--dde-surface);
  border: 1px solid var(--dde-line);
  box-shadow: var(--dde-paper-shadow);
  min-width: 0;
  cursor: crosshair;
}

.scan-layer {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  pointer-events: none;
  z-index: 4;
}

.scan-beam {
  position: absolute;
  left: 0;
  right: 0;
  height: 44px;
  top: -48px;
  opacity: 0;
  background: linear-gradient(
    to bottom,
    transparent,
    color-mix(in srgb, var(--dde-accent) 22%, transparent) 78%,
    var(--dde-accent) 100%
  );
  transform: translateY(0);
}

.scan-beam.scanning {
  animation: dde-scan 680ms var(--dde-ease) forwards;
}

@keyframes dde-scan {
  0% {
    opacity: 0;
    transform: translateY(0);
  }
  12% {
    opacity: 1;
  }
  85% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
    transform: translateY(340px);
  }
}

.marquee-box {
  position: absolute;
  pointer-events: none;
  z-index: 6;
  border: 1.5px solid var(--dde-accent);
  background: color-mix(in srgb, var(--dde-accent) 12%, transparent);
  border-radius: 5px;
  display: none;
}

.marquee-box.active {
  display: block;
}

.paper-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--dde-line);
}

.issuer-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.issuer-name {
  font-size: 11px;
  font-weight: 600;
  color: var(--dde-muted);
  letter-spacing: 0.02em;
}

.doc-heading {
  font-size: 15px;
  font-weight: 700;
  color: var(--dde-ink);
  letter-spacing: -0.01em;
}

.head-tokens {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  flex-shrink: 0;
}

.kv-line {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--dde-muted);
}

.meta-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 10px;
  padding: 7px 9px;
  border-radius: 7px;
  background: var(--dde-subtle);
  font-size: 11px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.meta-k {
  color: var(--dde-muted);
  font-size: 10px;
}

.meta-v {
  color: var(--dde-ink-2);
  font-weight: 500;
  word-break: break-word;
}

.doc-items {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.doc-items-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--dde-muted);
  padding: 0 2px 3px;
  border-bottom: 1px dashed var(--dde-line);
}

.doc-item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 0;
}

.doc-item-sub {
  font-family: var(--dde-mono);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  color: var(--dde-muted);
  flex-shrink: 0;
}

.paper-summary {
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid var(--dde-line);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.summary-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 11.5px;
  color: var(--dde-muted);
  width: 100%;
}

.summary-row.total-row {
  font-weight: 600;
  color: var(--dde-ink);
}

.doc-token {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 7px;
  border-radius: 6px;
  border: 1px dashed color-mix(in srgb, var(--dde-accent) 55%, transparent);
  background: var(--dde-accent-soft);
  color: var(--dde-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  text-align: left;
  cursor: grab;
  transition:
    background-color 150ms var(--dde-ease),
    border-color 150ms var(--dde-ease),
    box-shadow 150ms var(--dde-ease),
    color 150ms var(--dde-ease),
    transform 130ms var(--dde-ease);
}

.doc-token.mono-val {
  font-family: var(--dde-mono);
  font-size: 11.5px;
}

.doc-token.total-val {
  font-size: 12.5px;
  font-weight: 700;
}

.doc-token:active {
  cursor: grabbing;
  transform: scale(0.97);
}

.doc-token:focus-visible {
  outline: 2px solid var(--dde-accent);
  outline-offset: 2px;
}

.token-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--dde-accent);
  flex-shrink: 0;
  transition: background-color 160ms var(--dde-ease), transform 160ms var(--dde-ease);
}

.token-text {
  min-width: 0;
  word-break: break-word;
}

.doc-token.extracted {
  border-style: solid;
  border-color: color-mix(in srgb, var(--dde-good) 40%, transparent);
  background: var(--dde-good-soft);
  color: var(--dde-ink);
}

.doc-token.extracted .token-dot {
  background: var(--dde-good);
}

.doc-token.linked,
.doc-token.marquee-hit {
  border-style: solid;
  border-color: var(--dde-accent);
  background: color-mix(in srgb, var(--dde-accent) 20%, transparent);
  box-shadow: 0 0 0 3px var(--dde-accent-ring);
}

.doc-token.dragging {
  opacity: 0.45;
}

.table-pane {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.table-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--dde-line);
  border-radius: calc(var(--dde-radius) * 0.75);
  background: var(--dde-surface);
  min-width: 0;
  transition: border-color 160ms var(--dde-ease), box-shadow 160ms var(--dde-ease);
}

.table-card.drop-armed {
  border-color: var(--dde-accent);
  box-shadow: 0 0 0 3px var(--dde-accent-soft);
}

.table-head {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr);
  gap: 8px;
  padding: 7px 11px;
  background: var(--dde-subtle);
  border-bottom: 1px solid var(--dde-line);
  border-top-left-radius: calc(var(--dde-radius) * 0.75 - 1px);
  border-top-right-radius: calc(var(--dde-radius) * 0.75 - 1px);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--dde-muted);
}

.field-list {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.field-row {
  position: relative;
  display: flex;
  align-items: stretch;
  border-bottom: 1px solid var(--dde-line);
  min-width: 0;
  transition: background-color 150ms var(--dde-ease);
}

.field-row:last-child {
  border-bottom: none;
}

.field-row::before {
  content: "";
  position: absolute;
  left: 0;
  top: 5px;
  bottom: 5px;
  width: 2.5px;
  border-radius: 2px;
  background: transparent;
  transition: background-color 150ms var(--dde-ease);
}

.field-row.extracted::before {
  background: var(--dde-good);
}

.field-row.linked::before,
.field-row.drop-target::before {
  background: var(--dde-accent);
}

.field-row.linked {
  background: var(--dde-accent-soft);
}

.field-row.drop-target {
  background: color-mix(in srgb, var(--dde-accent) 16%, transparent);
}

.field-row.just-landed {
  animation: dde-land 460ms var(--dde-ease);
}

@keyframes dde-land {
  0% {
    background: color-mix(in srgb, var(--dde-accent) 26%, transparent);
  }
  100% {
    background: transparent;
  }
}

.field-btn {
  flex: 1;
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 8px 10px 8px 11px;
  border: none;
  background: transparent;
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  min-width: 0;
}

.field-btn:focus-visible {
  outline: 2px solid var(--dde-accent);
  outline-offset: -2px;
  border-radius: 4px;
}

.field-key {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.field-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--dde-ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.field-tag {
  font-size: 10px;
  color: var(--dde-muted);
}

.cell-val {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 28px;
  padding: 4px 8px;
  border-radius: 7px;
  border: 1px dashed var(--dde-line);
  background: var(--dde-subtle);
  min-width: 0;
  transition:
    background-color 160ms var(--dde-ease),
    border-color 160ms var(--dde-ease),
    box-shadow 160ms var(--dde-ease);
}

.field-row.drop-target .cell-val {
  border-color: var(--dde-accent);
  background: var(--dde-surface);
  box-shadow: 0 0 0 2px var(--dde-accent-ring);
}

.field-row.extracted .cell-val {
  border-style: solid;
  border-color: color-mix(in srgb, var(--dde-good) 28%, var(--dde-line));
  background: var(--dde-surface);
}

.field-row.linked .cell-val {
  border-color: var(--dde-accent);
}

.val-placeholder {
  font-size: 11px;
  color: var(--dde-muted);
}

.val-text {
  font-size: 12px;
  font-weight: 600;
  color: var(--dde-ink);
  font-variant-numeric: tabular-nums;
  word-break: break-word;
  animation: dde-pop 220ms var(--dde-ease);
}

.val-text.mono-val {
  font-family: var(--dde-mono);
  font-size: 11.5px;
}

@keyframes dde-pop {
  from {
    opacity: 0;
    transform: translateY(3px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.val-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--dde-good-soft);
  color: var(--dde-good);
  flex-shrink: 0;
}

.val-check svg {
  width: 10px;
  height: 10px;
}

.field-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  margin-right: 4px;
  align-self: center;
  height: 26px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dde-muted);
  font-family: inherit;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  opacity: 0.72;
  transition: background-color 140ms var(--dde-ease), color 140ms var(--dde-ease), opacity 140ms var(--dde-ease);
}

.field-clear:focus-visible {
  outline: 2px solid var(--dde-accent);
  outline-offset: 1px;
  opacity: 1;
}

.field-clear[hidden] {
  display: none;
}

.trace-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 10px;
  border-radius: calc(var(--dde-radius) * 0.56);
  background: var(--dde-subtle);
  border: 1px solid var(--dde-line);
  font-size: 11px;
  line-height: 1.45;
  color: var(--dde-muted);
  min-width: 0;
}

.trace-bar.active {
  color: var(--dde-ink-2);
  border-color: color-mix(in srgb, var(--dde-accent) 32%, var(--dde-line));
}

.trace-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dde-muted);
  flex-shrink: 0;
  transition: background-color 160ms var(--dde-ease);
}

.trace-bar.active .trace-dot {
  background: var(--dde-accent);
}

.trace-msg {
  min-width: 0;
  word-break: break-word;
}

.link-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 8;
  overflow: visible;
}

.tether-halo {
  fill: none;
  stroke: var(--dde-accent);
  stroke-width: 6;
  stroke-linecap: round;
  opacity: 0;
  transition: opacity 160ms var(--dde-ease);
}

.tether-line {
  fill: none;
  stroke: var(--dde-accent);
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-dasharray: 5 4;
  opacity: 0;
  transition: opacity 160ms var(--dde-ease);
}

.tether-dot {
  fill: var(--dde-accent);
  stroke: var(--dde-surface);
  stroke-width: 1.5;
  opacity: 0;
  transition: opacity 160ms var(--dde-ease);
}

.link-layer.visible .tether-halo {
  opacity: 0.16;
}

.link-layer.visible .tether-line {
  opacity: 0.92;
  animation: dde-dash 720ms linear infinite;
}

.link-layer.visible .tether-dot {
  opacity: 1;
}

@keyframes dde-dash {
  to {
    stroke-dashoffset: -18;
  }
}

.flight-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 12;
  overflow: hidden;
  border-radius: inherit;
}

.fly-chip {
  position: absolute;
  left: 0;
  top: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--dde-accent);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  box-shadow:
    0 4px 12px color-mix(in srgb, var(--dde-accent) 36%, transparent),
    0 1px 2px rgba(0, 0, 0, 0.18);
  will-change: transform, opacity;
}

.drag-ghost {
  position: absolute;
  left: 0;
  top: 0;
  display: none;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--dde-accent);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 8px 20px color-mix(in srgb, var(--dde-accent) 38%, transparent);
  pointer-events: none;
  z-index: 14;
}

.drag-ghost.active {
  display: inline-flex;
}

@media (hover: hover) and (pointer: fine) {
  .btn:hover:not(:disabled) {
    background: var(--dde-subtle);
  }
  .btn-primary:hover:not(:disabled) {
    background: color-mix(in srgb, var(--dde-accent) 88%, #000000);
  }
  .doc-token:hover {
    border-style: solid;
    border-color: var(--dde-accent);
    background: color-mix(in srgb, var(--dde-accent) 18%, transparent);
  }
  .field-row:hover {
    background: var(--dde-accent-soft);
  }
  .field-clear:hover {
    background: var(--dde-subtle);
    color: var(--dde-ink);
    opacity: 1;
  }
}

@media (max-width: 619px) {
  .topbar {
    padding: 10px 11px;
  }
  .workspace {
    grid-template-columns: 1fr;
    gap: 11px;
    padding: 10px;
  }
  .paper {
    padding: 11px;
    gap: 9px;
  }
  .paper-head {
    flex-direction: column;
    gap: 7px;
  }
  .head-tokens {
    align-items: flex-start;
  }
  .meta-strip {
    grid-template-columns: 1fr;
    gap: 5px;
  }
  .doc-item-row {
    flex-wrap: wrap;
    gap: 4px 8px;
  }
  .table-head,
  .field-btn {
    grid-template-columns: 74px minmax(0, 1fr);
    gap: 6px;
  }
  .field-btn {
    padding: 7px 6px 7px 9px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .shell,
  .btn,
  .doc-token,
  .field-row,
  .cell-val,
  .tether-halo,
  .tether-line,
  .tether-dot {
    transition: none;
  }
  .val-text,
  .field-row.just-landed,
  .scan-beam.scanning,
  .link-layer.visible .tether-line {
    animation: none;
  }
}

:host([reduced-motion]) .shell,
:host([reduced-motion]) .btn,
:host([reduced-motion]) .doc-token,
:host([reduced-motion]) .field-row,
:host([reduced-motion]) .cell-val,
:host([reduced-motion]) .tether-halo,
:host([reduced-motion]) .tether-line,
:host([reduced-motion]) .tether-dot {
  transition: none;
}

:host([reduced-motion]) .val-text,
:host([reduced-motion]) .field-row.just-landed,
:host([reduced-motion]) .scan-beam.scanning,
:host([reduced-motion]) .link-layer.visible .tether-line {
  animation: none;
}
`;

function createSvgIcon(paths, viewBox = "0 0 16 16") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

class DpDocDataExtract extends HTMLElement {
  static get observedAttributes() {
    return ["preset", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._rafSet = new Set();
    this._timerSet = new Set();
    this._flights = new Set();
    this._drag = null;

    this._presetKey = "invoice";
    this._doc = this._clonePreset("invoice");
    this._extracted = new Map();
    this._activeKey = null;
    this._hoveredKey = null;
    this._focusedKey = null;
    this._pulseKey = null;
    this._pulseTimer = 0;
  }

  _clonePreset(key) {
    const k = Object.hasOwn(PRESETS, key) ? key : "invoice";
    const src = PRESETS[k];
    return {
      ...src,
      metaLines: src.metaLines.map((m) => ({ ...m })),
      lineHeader: [...src.lineHeader],
      lineSubtotals: { ...src.lineSubtotals },
      fields: src.fields.map((f) => ({ ...f })),
    };
  }

  get preset() {
    return this._presetKey;
  }

  set preset(val) {
    const next = Object.hasOwn(PRESETS, val) ? val : "invoice";
    this._presetKey = next;
    this._doc = this._clonePreset(next);
    this._extracted.clear();
    this._activeKey = null;
    this._hoveredKey = null;
    this._focusedKey = null;
    this._cancelAnimations();
    if (this._built) this._renderDocAndTable();
  }

  get document() {
    return this._doc;
  }

  set document(payload) {
    if (!payload || !Array.isArray(payload.fields)) return;
    this._doc = {
      id: String(payload.id ?? "custom"),
      fileName: String(payload.fileName ?? "单据文档.pdf"),
      pageLabel: String(payload.pageLabel ?? "第 1 页"),
      issuer: String(payload.issuer ?? "文档主体"),
      docTitle: String(payload.docTitle ?? "结构化单据"),
      metaLines: Array.isArray(payload.metaLines)
        ? payload.metaLines.map((m) => ({ label: String(m.label ?? ""), value: String(m.value ?? "") }))
        : [],
      lineHeader: Array.isArray(payload.lineHeader) && payload.lineHeader.length >= 2
        ? [String(payload.lineHeader[0]), String(payload.lineHeader[1])]
        : ["项目说明", "小计"],
      lineSubtotals: payload.lineSubtotals && typeof payload.lineSubtotals === "object"
        ? { ...payload.lineSubtotals }
        : {},
      fields: payload.fields.map((f, idx) => ({
        key: String(f.key ?? `field_${idx}`),
        label: String(f.label ?? f.key ?? `字段 ${idx + 1}`),
        tag: String(f.tag ?? "字段"),
        raw: String(f.raw ?? f.value ?? ""),
        value: String(f.value ?? f.raw ?? ""),
        slot: String(f.slot ?? "line-1"),
      })),
    };
    this._extracted.clear();
    this._activeKey = null;
    this._cancelAnimations();
    if (this._built) this._renderDocAndTable();
  }

  get extracted() {
    const out = {};
    for (const f of this._doc.fields) {
      if (this._extracted.has(f.key)) {
        out[f.key] = this._extracted.get(f.key);
      }
    }
    return out;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "preset") {
      this.preset = newVal || "invoice";
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._buildShell();
      this._built = true;
    }
    this._renderDocAndTable();
    this._bindEvents();
    this._scheduleMeasure();
  }

  disconnectedCallback() {
    this._unbindEvents();
    this._cancelAnimations();
    this._cancelDrag();
  }

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _addTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timerSet.delete(id);
      fn();
    }, ms);
    this._timerSet.add(id);
    return id;
  }

  _addRaf(fn) {
    const id = requestAnimationFrame((ts) => {
      this._rafSet.delete(id);
      fn(ts);
    });
    this._rafSet.add(id);
    return id;
  }

  _cancelAnimations() {
    for (const id of this._rafSet) cancelAnimationFrame(id);
    this._rafSet.clear();
    for (const id of this._timerSet) clearTimeout(id);
    this._timerSet.clear();
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = 0;
    }
    this._pulseKey = null;
    for (const chip of this._flights) {
      chip.remove();
    }
    this._flights.clear();
    if (this._scanBeam) {
      this._scanBeam.classList.remove("scanning");
    }
  }

  _buildShell() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const shell = document.createElement("section");
    shell.className = "shell";
    shell.setAttribute("aria-label", "单据免复制取数工作台");

    // Topbar
    const topbar = document.createElement("header");
    topbar.className = "topbar";

    const fileInfo = document.createElement("div");
    fileInfo.className = "file-info";

    const badge = document.createElement("span");
    badge.className = "pdf-badge";
    badge.textContent = "PDF";

    const fileName = document.createElement("span");
    fileName.className = "file-name";

    const filePage = document.createElement("span");
    filePage.className = "file-page";

    fileInfo.append(badge, fileName, filePage);

    const actions = document.createElement("div");
    actions.className = "actions";

    const pill = document.createElement("span");
    pill.className = "progress-pill";
    const pillDot = document.createElement("span");
    pillDot.className = "progress-dot";
    const pillText = document.createElement("span");
    pill.append(pillDot, pillText);

    const extractBtn = document.createElement("button");
    extractBtn.type = "button";
    extractBtn.className = "btn btn-primary";
    extractBtn.append(
      createSvgIcon(["M8 1.5l1.3 3.7L13 6.5l-3.7 1.3L8 11.5 6.7 7.8 3 6.5l3.7-1.3L8 1.5z", "M12.5 11l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z"])
    );
    const extractBtnLabel = document.createElement("span");
    extractBtnLabel.textContent = "一键智能全提";
    extractBtn.appendChild(extractBtnLabel);

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "btn";
    resetBtn.append(createSvgIcon(["M3.5 8a4.5 4.5 0 1 0 1.2-3.1", "M3.5 2.5v2.7h2.7"]));
    const resetBtnLabel = document.createElement("span");
    resetBtnLabel.textContent = "清空";
    resetBtn.appendChild(resetBtnLabel);

    actions.append(pill, extractBtn, resetBtn);
    topbar.append(fileInfo, actions);

    // Workspace
    const workspace = document.createElement("div");
    workspace.className = "workspace";

    // Left: Document pane
    const docStage = document.createElement("div");
    docStage.className = "doc-stage";
    docStage.setAttribute("role", "region");
    docStage.setAttribute("aria-label", "原单据文档视图");

    const docBar = document.createElement("div");
    docBar.className = "pane-bar";
    const docTitle = document.createElement("span");
    docTitle.className = "pane-title";
    docTitle.textContent = "原单据文档";
    const docHint = document.createElement("span");
    docHint.className = "pane-hint";
    docHint.textContent = "点击 / 拖动 / 框选取数";
    docBar.append(docTitle, docHint);

    const paper = document.createElement("div");
    paper.className = "paper";

    const scanLayer = document.createElement("div");
    scanLayer.className = "scan-layer";
    scanLayer.setAttribute("data-dp-clip-ok", "1");
    const scanBeam = document.createElement("div");
    scanBeam.className = "scan-beam";
    scanLayer.appendChild(scanBeam);

    const marquee = document.createElement("div");
    marquee.className = "marquee-box";

    const paperContent = document.createElement("div");
    paperContent.className = "paper-content";
    paperContent.style.display = "contents";

    paper.append(scanLayer, marquee, paperContent);
    docStage.append(docBar, paper);

    // Right: Table pane
    const tablePane = document.createElement("div");
    tablePane.className = "table-pane";
    tablePane.setAttribute("role", "region");
    tablePane.setAttribute("aria-label", "结构化字段表");

    const tableBar = document.createElement("div");
    tableBar.className = "pane-bar";
    const tableTitle = document.createElement("span");
    tableTitle.className = "pane-title";
    tableTitle.textContent = "结构化字段表";
    const tableHint = document.createElement("span");
    tableHint.className = "pane-hint";
    tableHint.textContent = "自动规范格式";
    tableBar.append(tableTitle, tableHint);

    const tableCard = document.createElement("div");
    tableCard.className = "table-card";

    const tableHead = document.createElement("div");
    tableHead.className = "table-head";
    const th1 = document.createElement("span");
    th1.textContent = "字段";
    const th2 = document.createElement("span");
    th2.textContent = "抽取结果";
    tableHead.append(th1, th2);

    const fieldList = document.createElement("div");
    fieldList.className = "field-list";

    tableCard.append(tableHead, fieldList);

    const traceBar = document.createElement("div");
    traceBar.className = "trace-bar";
    const traceDot = document.createElement("span");
    traceDot.className = "trace-dot";
    const traceMsg = document.createElement("span");
    traceMsg.className = "trace-msg";
    traceBar.append(traceDot, traceMsg);

    tablePane.append(tableBar, tableCard, traceBar);
    workspace.append(docStage, tablePane);

    // SVG Provenance tether layer
    const linkLayer = document.createElementNS(SVG_NS, "svg");
    linkLayer.setAttribute("class", "link-layer");
    linkLayer.setAttribute("aria-hidden", "true");
    const tetherHalo = document.createElementNS(SVG_NS, "path");
    tetherHalo.setAttribute("class", "tether-halo");
    const tetherLine = document.createElementNS(SVG_NS, "path");
    tetherLine.setAttribute("class", "tether-line");
    const startDot = document.createElementNS(SVG_NS, "circle");
    startDot.setAttribute("class", "tether-dot");
    startDot.setAttribute("r", "3.5");
    const endDot = document.createElementNS(SVG_NS, "circle");
    endDot.setAttribute("class", "tether-dot");
    endDot.setAttribute("r", "3.5");
    linkLayer.append(tetherHalo, tetherLine, startDot, endDot);

    // Flying chip layer + drag ghost
    const flightLayer = document.createElement("div");
    flightLayer.className = "flight-layer";
    flightLayer.setAttribute("data-dp-clip-ok", "1");

    const dragGhost = document.createElement("div");
    dragGhost.className = "drag-ghost";

    // Live announcer
    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");

    shell.append(topbar, workspace, linkLayer, flightLayer, dragGhost, live);
    root.appendChild(shell);

    this._shell = shell;
    this._fileNameEl = fileName;
    this._filePageEl = filePage;
    this._pillEl = pill;
    this._pillTextEl = pillText;
    this._extractBtn = extractBtn;
    this._resetBtn = resetBtn;
    this._docStage = docStage;
    this._paper = paper;
    this._paperContent = paperContent;
    this._scanBeam = scanBeam;
    this._marquee = marquee;
    this._tableCard = tableCard;
    this._fieldList = fieldList;
    this._traceBar = traceBar;
    this._traceMsg = traceMsg;
    this._linkLayer = linkLayer;
    this._tetherHalo = tetherHalo;
    this._tetherLine = tetherLine;
    this._startDot = startDot;
    this._endDot = endDot;
    this._flightLayer = flightLayer;
    this._dragGhost = dragGhost;
    this._live = live;

    this._tokenMap = new Map();
    this._rowMap = new Map();
  }

  _createTokenButton(field) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "doc-token";
    if (field.key === "docNo" || field.key === "taxRate") {
      btn.classList.add("mono-val");
    }
    if (field.key === "totalAmount") {
      btn.classList.add("total-val");
    }
    btn.dataset.key = field.key;
    btn.setAttribute("aria-pressed", this._extracted.has(field.key) ? "true" : "false");
    btn.setAttribute("aria-label", `提取 ${field.label}：${field.raw}`);

    const dot = document.createElement("span");
    dot.className = "token-dot";
    const text = document.createElement("span");
    text.className = "token-text";
    text.textContent = field.raw;

    btn.append(dot, text);
    this._tokenMap.set(field.key, btn);
    return btn;
  }

  _renderDocAndTable() {
    const doc = this._doc;
    this._fileNameEl.textContent = doc.fileName;
    this._filePageEl.textContent = doc.pageLabel;

    this._tokenMap.clear();
    this._rowMap.clear();

    // Clear paper content (keep scanLayer and marquee)
    this._paperContent.replaceChildren();

    const bySlot = new Map();
    for (const f of doc.fields) {
      if (!bySlot.has(f.slot)) bySlot.set(f.slot, []);
      bySlot.get(f.slot).push(f);
    }

    // Header
    const head = document.createElement("div");
    head.className = "paper-head";

    const issuerGroup = document.createElement("div");
    issuerGroup.className = "issuer-group";
    const issuerEl = document.createElement("span");
    issuerEl.className = "issuer-name";
    issuerEl.textContent = doc.issuer;
    const titleEl = document.createElement("span");
    titleEl.className = "doc-heading";
    titleEl.textContent = doc.docTitle;
    issuerGroup.append(issuerEl, titleEl);

    const headTokens = document.createElement("div");
    headTokens.className = "head-tokens";

    for (const slotName of ["header-no", "header-date"]) {
      const list = bySlot.get(slotName) || [];
      for (const f of list) {
        const line = document.createElement("div");
        line.className = "kv-line";
        const k = document.createElement("span");
        k.textContent = `${f.tag}`;
        line.append(k, this._createTokenButton(f));
        headTokens.appendChild(line);
      }
    }

    head.append(issuerGroup, headTokens);
    this._paperContent.appendChild(head);

    // Meta strip
    if (doc.metaLines.length) {
      const metaStrip = document.createElement("div");
      metaStrip.className = "meta-strip";
      for (const m of doc.metaLines) {
        const item = document.createElement("div");
        item.className = "meta-item";
        const mk = document.createElement("span");
        mk.className = "meta-k";
        mk.textContent = m.label;
        const mv = document.createElement("span");
        mv.className = "meta-v";
        mv.textContent = m.value;
        item.append(mk, mv);
        metaStrip.appendChild(item);
      }
      this._paperContent.appendChild(metaStrip);
    }

    // Line items
    const itemsBox = document.createElement("div");
    itemsBox.className = "doc-items";
    const itemsHead = document.createElement("div");
    itemsHead.className = "doc-items-head";
    const lh1 = document.createElement("span");
    lh1.textContent = doc.lineHeader[0];
    const lh2 = document.createElement("span");
    lh2.textContent = doc.lineHeader[1];
    itemsHead.append(lh1, lh2);
    itemsBox.appendChild(itemsHead);

    const lineFields = [
      ...(bySlot.get("line-1") || []),
      ...(bySlot.get("line-2") || []),
    ];
    for (const f of lineFields) {
      const row = document.createElement("div");
      row.className = "doc-item-row";
      const tokenBtn = this._createTokenButton(f);
      const sub = document.createElement("span");
      sub.className = "doc-item-sub";
      sub.textContent = Object.hasOwn(doc.lineSubtotals, f.key) ? doc.lineSubtotals[f.key] : "";
      row.append(tokenBtn, sub);
      itemsBox.appendChild(row);
    }
    this._paperContent.appendChild(itemsBox);

    // Summary footer
    const summary = document.createElement("div");
    summary.className = "paper-summary";

    for (const slotName of ["summary-tax", "summary-total"]) {
      const list = bySlot.get(slotName) || [];
      for (const f of list) {
        const row = document.createElement("div");
        row.className = slotName === "summary-total" ? "summary-row total-row" : "summary-row";
        const lbl = document.createElement("span");
        lbl.textContent = f.label;
        row.append(lbl, this._createTokenButton(f));
        summary.appendChild(row);
      }
    }
    this._paperContent.appendChild(summary);

    // Right table rows
    this._fieldList.replaceChildren();
    for (const f of doc.fields) {
      const row = document.createElement("div");
      row.className = "field-row";
      row.dataset.key = f.key;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "field-btn";
      btn.dataset.key = f.key;
      btn.setAttribute("aria-label", `${f.label}，点击或聚焦查看原单据溯源`);

      const keyCol = document.createElement("span");
      keyCol.className = "field-key";
      const lbl = document.createElement("span");
      lbl.className = "field-label";
      lbl.textContent = f.label;
      const tag = document.createElement("span");
      tag.className = "field-tag";
      tag.textContent = f.tag;
      keyCol.append(lbl, tag);

      const cell = document.createElement("span");
      cell.className = "cell-val";

      btn.append(keyCol, cell);

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "field-clear";
      clearBtn.dataset.clearKey = f.key;
      clearBtn.textContent = "×";
      clearBtn.setAttribute("aria-label", `清空 ${f.label}`);
      clearBtn.hidden = true;

      row.append(btn, clearBtn);
      this._fieldList.appendChild(row);
      this._rowMap.set(f.key, { row, btn, cell, clearBtn });
    }

    this._syncStates();
  }

  _syncStates() {
    const total = this._doc.fields.length;
    const count = this._extracted.size;
    const complete = count === total && total > 0;

    this._pillEl.classList.toggle("done", complete);
    this._pillTextEl.textContent = complete ? `${count}/${total} 已提取` : `${count}/${total} 待提取`;
    this._extractBtn.disabled = complete;
    this._resetBtn.disabled = count === 0;

    const linkedKey = this._getLinkedKey();

    for (const f of this._doc.fields) {
      const isExtracted = this._extracted.has(f.key);
      const isLinked = linkedKey === f.key;

      const token = this._tokenMap.get(f.key);
      if (token) {
        token.classList.toggle("extracted", isExtracted);
        token.classList.toggle("linked", isLinked);
        token.setAttribute("aria-pressed", isExtracted ? "true" : "false");
      }

      const entry = this._rowMap.get(f.key);
      if (entry) {
        entry.row.classList.toggle("extracted", isExtracted);
        entry.row.classList.toggle("linked", isLinked);
        entry.clearBtn.hidden = !isExtracted;

        const currentRendered = entry.cell.dataset.state;
        const nextState = isExtracted ? `val:${this._extracted.get(f.key)}` : "empty";
        if (currentRendered !== nextState) {
          entry.cell.dataset.state = nextState;
          entry.cell.replaceChildren();
          if (isExtracted) {
            const valSpan = document.createElement("span");
            valSpan.className = "val-text";
            if (f.key === "docNo" || f.key === "taxRate") {
              valSpan.classList.add("mono-val");
            }
            valSpan.textContent = this._extracted.get(f.key);

            const check = document.createElement("span");
            check.className = "val-check";
            check.appendChild(createSvgIcon(["M3.5 8.2l2.8 2.8 6.2-6.2"]));

            entry.cell.append(valSpan, check);
          } else {
            const ph = document.createElement("span");
            ph.className = "val-placeholder";
            ph.textContent = "待取数";
            entry.cell.appendChild(ph);
          }
        }
      }
    }

    this._updateTraceBar(linkedKey);
    this._updateTether();
  }

  _getLinkedKey() {
    if (this._drag?.type === "chip") return this._drag.key;
    return this._hoveredKey || this._focusedKey || this._pulseKey || this._activeKey;
  }

  _updateTraceBar(linkedKey) {
    if (linkedKey) {
      const f = this._doc.fields.find((item) => item.key === linkedKey);
      if (f) {
        this._traceBar.classList.add("active");
        const stateText = this._extracted.has(f.key) ? "已溯源" : "待提取";
        this._traceMsg.textContent = `${stateText} · 原文「${f.raw}」→ ${f.label}「${f.value}」`;
        return;
      }
    }
    this._traceBar.classList.remove("active");
    if (this._extracted.size === this._doc.fields.length && this._doc.fields.length > 0) {
      this._traceMsg.textContent = "全部字段已提取完成；悬停或聚焦任意单元格可随时高亮溯源。";
    } else {
      this._traceMsg.textContent = "点击左侧高亮数据块、按住拖入右侧表格，或在文档空白处框选批量取数。";
    }
  }

  _scheduleMeasure() {
    this._addRaf(() => {
      this._updateTether();
    });
  }

  _updateTether() {
    if (!this._shell || !this._linkLayer) return;
    const shellRect = this._shell.getBoundingClientRect();
    if (shellRect.width < 10 || shellRect.height < 10) return;

    this._linkLayer.setAttribute("viewBox", `0 0 ${shellRect.width} ${shellRect.height}`);

    // If dragging a chip, draw live tether from token to ghost chip
    if (this._drag?.type === "chip" && this._drag.moved) {
      const token = this._tokenMap.get(this._drag.key);
      if (!token) {
        this._linkLayer.classList.remove("visible");
        return;
      }
      const tr = token.getBoundingClientRect();
      const sx = tr.right - shellRect.left;
      const sy = tr.top + tr.height * 0.5 - shellRect.top;
      const ex = this._drag.curX - shellRect.left;
      const ey = this._drag.curY - shellRect.top;
      const dx = Math.max(36, Math.abs(ex - sx) * 0.45);
      const d = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${ex - dx} ${ey}, ${ex} ${ey}`;
      this._setTetherGeom(d, sx, sy, ex, ey);
      this._linkLayer.classList.add("visible");
      return;
    }

    const key = this._getLinkedKey();
    if (!key) {
      this._linkLayer.classList.remove("visible");
      return;
    }

    const token = this._tokenMap.get(key);
    const entry = this._rowMap.get(key);
    if (!token || !entry) {
      this._linkLayer.classList.remove("visible");
      return;
    }

    const sr = token.getBoundingClientRect();
    const tr = entry.cell.getBoundingClientRect();
    if (sr.width === 0 || tr.width === 0) {
      this._linkLayer.classList.remove("visible");
      return;
    }

    const stacked = tr.top > sr.bottom + 8 && Math.abs(tr.left - sr.left) < shellRect.width * 0.42;
    let sx, sy, ex, ey, d;

    if (stacked) {
      sx = sr.left + sr.width * 0.5 - shellRect.left;
      sy = sr.bottom - shellRect.top;
      ex = tr.left + tr.width * 0.5 - shellRect.left;
      ey = tr.top - shellRect.top;
      const dy = Math.max(28, Math.abs(ey - sy) * 0.42);
      d = `M ${sx} ${sy} C ${sx} ${sy + dy}, ${ex} ${ey - dy}, ${ex} ${ey}`;
    } else {
      sx = sr.right - shellRect.left;
      sy = sr.top + sr.height * 0.5 - shellRect.top;
      ex = tr.left - shellRect.left;
      ey = tr.top + tr.height * 0.5 - shellRect.top;
      const dx = Math.max(32, Math.abs(ex - sx) * 0.44);
      d = `M ${sx} ${sy} C ${sx + dx} ${sy}, ${ex - dx} ${ey}, ${ex} ${ey}`;
    }

    this._setTetherGeom(d, sx, sy, ex, ey);
    this._linkLayer.classList.add("visible");
  }

  _setTetherGeom(d, sx, sy, ex, ey) {
    this._tetherHalo.setAttribute("d", d);
    this._tetherLine.setAttribute("d", d);
    this._startDot.setAttribute("cx", String(sx));
    this._startDot.setAttribute("cy", String(sy));
    this._endDot.setAttribute("cx", String(ex));
    this._endDot.setAttribute("cy", String(ey));
  }

  _bindEvents() {
    this._unbindEvents();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._extractBtn.addEventListener("click", () => this.extractAll(), { signal });
    this._resetBtn.addEventListener("click", () => this.reset(), { signal });

    // Delegate pointer & keyboard events on paper
    this._paper.addEventListener("pointerdown", (e) => this._onPaperPointerDown(e), { signal });
    this._paper.addEventListener("pointerover", (e) => this._onTokenHover(e, true), { signal });
    this._paper.addEventListener("pointerout", (e) => this._onTokenHover(e, false), { signal });
    this._paper.addEventListener("focusin", (e) => this._onFocusChange(e, true), { signal });
    this._paper.addEventListener("focusout", (e) => this._onFocusChange(e, false), { signal });
    this._paper.addEventListener("click", (e) => this._onPaperClick(e), { signal });

    // Delegate events on field list
    this._fieldList.addEventListener("pointerover", (e) => this._onRowHover(e, true), { signal });
    this._fieldList.addEventListener("pointerout", (e) => this._onRowHover(e, false), { signal });
    this._fieldList.addEventListener("focusin", (e) => this._onFocusChange(e, true), { signal });
    this._fieldList.addEventListener("focusout", (e) => this._onFocusChange(e, false), { signal });
    this._fieldList.addEventListener("click", (e) => this._onTableClick(e), { signal });
    this._fieldList.addEventListener("keydown", (e) => this._onTableKeydown(e), { signal });

    // Escape cancels drag
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this._drag) {
        this._cancelDrag();
      }
    }, { signal });

    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => this._updateTether());
      this._ro.observe(this._shell);
    }
  }

  _unbindEvents() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
  }

  _onTokenHover(e, entering) {
    const token = e.target.closest?.(".doc-token");
    if (!token) return;
    const key = token.dataset.key;
    if (entering) {
      this._hoveredKey = key;
    } else if (this._hoveredKey === key && !token.contains(e.relatedTarget)) {
      this._hoveredKey = null;
    }
    this._syncStates();
  }

  _onRowHover(e, entering) {
    const row = e.target.closest?.(".field-row");
    if (!row) return;
    const key = row.dataset.key;
    if (entering) {
      this._hoveredKey = key;
    } else if (this._hoveredKey === key && !row.contains(e.relatedTarget)) {
      this._hoveredKey = null;
    }
    this._syncStates();
  }

  _onFocusChange(e, focused) {
    const el = e.target.closest?.("[data-key]");
    if (!el) return;
    const key = el.dataset.key;
    if (focused) {
      this._focusedKey = key;
    } else if (this._focusedKey === key) {
      this._focusedKey = null;
    }
    this._syncStates();
  }

  _onPaperClick(e) {
    const token = e.target.closest?.(".doc-token");
    if (!token) return;
    // If just finished a drag, ignore click
    if (this._suppressClickKey === token.dataset.key) {
      this._suppressClickKey = null;
      return;
    }
    this.extractField(token.dataset.key);
  }

  _onTableClick(e) {
    const clearBtn = e.target.closest?.(".field-clear");
    if (clearBtn) {
      const key = clearBtn.dataset.clearKey;
      this.clearField(key);
      return;
    }
    const rowBtn = e.target.closest?.(".field-btn");
    if (!rowBtn) return;
    const key = rowBtn.dataset.key;
    if (!this._extracted.has(key)) {
      this.extractField(key);
    } else {
      this._pulseProvenance(key);
    }
  }

  _onTableKeydown(e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const btn = e.target.closest?.(".field-btn");
    if (!btn) return;
    const buttons = [...this._fieldList.querySelectorAll(".field-btn")];
    const idx = buttons.indexOf(btn);
    if (idx < 0) return;
    e.preventDefault();
    const nextIdx = (idx + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[nextIdx].focus();
  }

  _onPaperPointerDown(e) {
    if (e.button !== 0) return;
    const token = e.target.closest?.(".doc-token");

    if (token) {
      const key = token.dataset.key;
      const field = this._doc.fields.find((f) => f.key === key);
      if (!field) return;
      this._startDrag({
        type: "chip",
        pointerId: e.pointerId,
        key,
        field,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY,
        moved: false,
      });
      return;
    }

    // Marquee box selection on empty paper area (mouse/pen only so touch scroll stays native)
    if (e.pointerType === "touch") return;
    this._startDrag({
      type: "marquee",
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      curX: e.clientX,
      curY: e.clientY,
      moved: false,
      hitKeys: new Set(),
    });
  }

  _startDrag(state) {
    this._cancelDrag();
    const dragAc = new AbortController();
    state.ac = dragAc;
    this._drag = state;

    const onMove = (ev) => {
      if (!this._drag || ev.pointerId !== this._drag.pointerId) return;
      this._drag.curX = ev.clientX;
      this._drag.curY = ev.clientY;
      const dist = Math.hypot(ev.clientX - this._drag.startX, ev.clientY - this._drag.startY);
      if (!this._drag.moved && dist >= 6) {
        this._drag.moved = true;
        if (this._drag.type === "chip") {
          const tok = this._tokenMap.get(this._drag.key);
          tok?.classList.add("dragging");
          this._dragGhost.textContent = this._drag.field.value;
          this._dragGhost.classList.add("active");
          this._tableCard.classList.add("drop-armed");
          const rowEntry = this._rowMap.get(this._drag.key);
          rowEntry?.row.classList.add("drop-target");
        }
      }
      if (!this._drag.moved) return;

      if (this._drag.type === "chip") {
        const sr = this._shell.getBoundingClientRect();
        const gx = ev.clientX - sr.left + 10;
        const gy = ev.clientY - sr.top - 16;
        this._dragGhost.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
        this._updateTether();
      } else if (this._drag.type === "marquee") {
        this._updateMarquee();
      }
    };

    const onUp = (ev) => {
      if (!this._drag || ev.pointerId !== this._drag.pointerId) return;
      const finished = this._drag;
      this._finishDrag(finished, ev);
    };

    window.addEventListener("pointermove", onMove, { signal: dragAc.signal });
    window.addEventListener("pointerup", onUp, { signal: dragAc.signal });
    window.addEventListener("pointercancel", () => this._cancelDrag(), { signal: dragAc.signal });
  }

  _updateMarquee() {
    const d = this._drag;
    if (!d || d.type !== "marquee") return;
    const pr = this._paper.getBoundingClientRect();
    const x1 = Math.max(0, Math.min(d.startX, d.curX) - pr.left);
    const y1 = Math.max(0, Math.min(d.startY, d.curY) - pr.top);
    const x2 = Math.min(pr.width, Math.max(d.startX, d.curX) - pr.left);
    const y2 = Math.min(pr.height, Math.max(d.startY, d.curY) - pr.top);

    this._marquee.classList.add("active");
    this._marquee.style.left = `${x1}px`;
    this._marquee.style.top = `${y1}px`;
    this._marquee.style.width = `${Math.max(0, x2 - x1)}px`;
    this._marquee.style.height = `${Math.max(0, y2 - y1)}px`;

    const box = {
      left: pr.left + x1,
      top: pr.top + y1,
      right: pr.left + x2,
      bottom: pr.top + y2,
    };

    d.hitKeys.clear();
    for (const [key, token] of this._tokenMap) {
      const tr = token.getBoundingClientRect();
      const overlaps =
        tr.right >= box.left &&
        tr.left <= box.right &&
        tr.bottom >= box.top &&
        tr.top <= box.bottom;
      token.classList.toggle("marquee-hit", overlaps);
      if (overlaps) d.hitKeys.add(key);
    }
  }

  _finishDrag(finished, ev) {
    this._cancelDrag();
    if (!finished.moved) return;

    if (finished.type === "chip") {
      this._suppressClickKey = finished.key;
      const tableRect = this._tableCard.getBoundingClientRect();
      const insideTable =
        ev.clientX >= tableRect.left - 24 &&
        ev.clientX <= tableRect.right + 24 &&
        ev.clientY >= tableRect.top - 24 &&
        ev.clientY <= tableRect.bottom + 24;
      if (insideTable) {
        this.extractField(finished.key, { fromPoint: { x: ev.clientX, y: ev.clientY } });
      }
    } else if (finished.type === "marquee" && finished.hitKeys.size > 0) {
      const keys = this._doc.fields
        .map((f) => f.key)
        .filter((k) => finished.hitKeys.has(k));
      keys.forEach((key, i) => {
        const delay = this._isReducedMotion() ? 0 : i * 65;
        if (delay === 0) {
          this.extractField(key);
        } else {
          this._addTimer(() => this.extractField(key), delay);
        }
      });
    }
  }

  _cancelDrag() {
    if (!this._drag) return;
    if (this._drag.ac) this._drag.ac.abort();
    const d = this._drag;
    this._drag = null;

    if (this._dragGhost) this._dragGhost.classList.remove("active");
    if (this._marquee) this._marquee.classList.remove("active");
    if (this._tableCard) this._tableCard.classList.remove("drop-armed");

    for (const token of this._tokenMap.values()) {
      token.classList.remove("dragging", "marquee-hit");
    }
    for (const entry of this._rowMap.values()) {
      entry.row.classList.remove("drop-target");
    }
    if (d.moved) {
      this._updateTether();
    }
  }

  _pulseProvenance(key) {
    this._pulseKey = key;
    this._activeKey = key;
    this._syncStates();
    const entry = this._rowMap.get(key);
    if (entry) {
      entry.row.classList.remove("just-landed");
      void entry.row.offsetWidth;
      entry.row.classList.add("just-landed");
    }
    if (this._pulseTimer) clearTimeout(this._pulseTimer);
    this._pulseTimer = setTimeout(() => {
      this._pulseTimer = 0;
      this._pulseKey = null;
      this._syncStates();
    }, 1100);
    this.dispatchEvent(
      new CustomEvent("dp-focus-source", {
        bubbles: true,
        composed: true,
        detail: { key },
      })
    );
  }

  extractField(key, opts = {}) {
    const field = this._doc.fields.find((f) => f.key === key);
    if (!field) return;

    if (this._extracted.has(key)) {
      this._pulseProvenance(key);
      return;
    }

    const commit = () => {
      this._extracted.set(key, field.value);
      this._activeKey = key;
      this._syncStates();
      this._pulseProvenance(key);
      const count = this._extracted.size;
      const total = this._doc.fields.length;
      const complete = count === total;
      if (this._live) {
        this._live.textContent = `已提取 ${field.label}：${field.value}，当前进度 ${count}/${total}`;
      }
      this.dispatchEvent(
        new CustomEvent("dp-extract", {
          bubbles: true,
          composed: true,
          detail: {
            key: field.key,
            label: field.label,
            raw: field.raw,
            value: field.value,
            count,
            total,
            complete,
          },
        })
      );
    };

    if (this._isReducedMotion()) {
      commit();
      return;
    }

    const token = this._tokenMap.get(key);
    const entry = this._rowMap.get(key);
    if (!token || !entry) {
      commit();
      return;
    }

    this._launchFlyingChip(field, token, entry.cell, opts.fromPoint || null, commit);
  }

  _launchFlyingChip(field, tokenEl, cellEl, fromPoint, onLand) {
    const shellRect = this._shell.getBoundingClientRect();
    const sr = tokenEl.getBoundingClientRect();
    const tr = cellEl.getBoundingClientRect();

    if (shellRect.width < 10 || sr.width === 0 || tr.width === 0) {
      onLand();
      return;
    }

    const sx = (fromPoint ? fromPoint.x : sr.left + sr.width * 0.5) - shellRect.left;
    const sy = (fromPoint ? fromPoint.y : sr.top + sr.height * 0.5) - shellRect.top;
    const ex = tr.left + Math.min(tr.width * 0.45, 72) - shellRect.left;
    const ey = tr.top + tr.height * 0.5 - shellRect.top;

    const dist = Math.hypot(ex - sx, ey - sy);
    const arcLift = Math.max(32, Math.min(92, dist * 0.24));
    const cx = (sx + ex) * 0.5;
    const cy = Math.min(sy, ey) - arcLift;

    const chip = document.createElement("div");
    chip.className = "fly-chip";
    chip.textContent = field.value;
    this._flightLayer.appendChild(chip);
    this._flights.add(chip);

    // Briefly highlight provenance while chip is flying
    this._activeKey = field.key;
    this._syncStates();

    const duration = fromPoint ? 240 : 410;
    const startTime = performance.now();

    const tick = (now) => {
      if (!this.isConnected || !this._flights.has(chip)) return;
      const rawT = Math.min(1, (now - startTime) / duration);
      const t = easeOutCubic(rawT);
      const inv = 1 - t;

      const x = inv * inv * sx + 2 * inv * t * cx + t * t * ex;
      const y = inv * inv * sy + 2 * inv * t * cy + t * t * ey;

      // Tangent angle clamped gently for tactile polish
      const dx = 2 * inv * (cx - sx) + 2 * t * (ex - cx);
      const dy = 2 * inv * (cy - sy) + 2 * t * (ey - cy);
      const deg = Math.max(-9, Math.min(9, (Math.atan2(dy, dx) * 180) / Math.PI * 0.16));
      const scale = rawT < 0.5 ? 0.94 + rawT * 0.2 : 1.04 - (rawT - 0.5) * 0.16;
      const opacity = rawT > 0.86 ? Math.max(0, 1 - (rawT - 0.86) / 0.14) : 1;

      chip.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      chip.style.opacity = opacity.toFixed(3);

      if (rawT < 1) {
        this._addRaf(tick);
      } else {
        chip.remove();
        this._flights.delete(chip);
        onLand();
      }
    };

    this._addRaf(tick);
  }

  extractAll() {
    const remaining = this._doc.fields
      .map((f) => f.key)
      .filter((k) => !this._extracted.has(k));

    if (!remaining.length) return;

    if (!this._isReducedMotion() && this._scanBeam) {
      this._scanBeam.classList.remove("scanning");
      void this._scanBeam.offsetWidth;
      this._scanBeam.classList.add("scanning");
    }

    const stepMs = this._isReducedMotion() ? 0 : 78;
    remaining.forEach((key, idx) => {
      if (stepMs === 0) {
        this.extractField(key);
      } else {
        this._addTimer(() => this.extractField(key), 90 + idx * stepMs);
      }
    });

    const finishDelay = stepMs === 0 ? 0 : 90 + remaining.length * stepMs + 430;
    this._addTimer(() => {
      if (!this.isConnected) return;
      this.dispatchEvent(
        new CustomEvent("dp-extract-all", {
          bubbles: true,
          composed: true,
          detail: {
            keys: remaining,
            count: this._extracted.size,
            total: this._doc.fields.length,
            data: this.extracted,
          },
        })
      );
    }, finishDelay);
  }

  clearField(key) {
    if (!this._extracted.has(key)) return;
    this._extracted.delete(key);
    if (this._activeKey === key) this._activeKey = null;
    this._syncStates();
    if (this._live) {
      const f = this._doc.fields.find((item) => item.key === key);
      this._live.textContent = `已清空 ${f ? f.label : key}`;
    }
    this.dispatchEvent(
      new CustomEvent("dp-clear-field", {
        bubbles: true,
        composed: true,
        detail: {
          key,
          count: this._extracted.size,
          total: this._doc.fields.length,
        },
      })
    );
  }

  reset() {
    this._cancelAnimations();
    this._cancelDrag();
    this._extracted.clear();
    this._activeKey = null;
    this._syncStates();
    if (this._live) {
      this._live.textContent = "已清空全部抽取字段";
    }
    this.dispatchEvent(
      new CustomEvent("dp-reset", {
        bubbles: true,
        composed: true,
        detail: { preset: this._presetKey },
      })
    );
  }
}

if (!customElements.get("dp-doc-data-extract")) {
  customElements.define("dp-doc-data-extract", DpDocDataExtract);
}

export { DpDocDataExtract, PRESETS };
