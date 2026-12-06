// Ported & adapted from vercel/ai-elements (https://github.com/vercel/ai-elements, packages/elements/src/confirmation.tsx)
// Copyright 2023 Vercel, Inc. — Licensed under the Apache License, Version 2.0 (Apache-2.0)
// Modified: rewritten as a zero-dependency native Web Component (<dp-tool-approval>) with --dp-* theme tokens, risk levels & keyboard shortcuts.

const RISK_META = {
  read: { label: "只读", tone: "read" },
  write: { label: "修改", tone: "write" },
  high: { label: "高危", tone: "high" },
};

const STYLES = `
:host {
  --ta-bg: var(--dp-surface, #ffffff);
  --ta-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --ta-ink: var(--dp-ink, #17181a);
  --ta-ink-2: var(--dp-ink-2, #3d3d3a);
  --ta-muted: var(--dp-muted, #787874);
  --ta-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --ta-radius: var(--dp-radius, 14px);
  --ta-accent: var(--dp-accent, #2558e8);
  --ta-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --ta-success: var(--dp-success, #1f7a4c);
  --ta-danger: var(--dp-danger, #c93b2b);
  --ta-warn: #b45309;
  --ta-warn-soft: rgba(180, 83, 9, 0.11);
  --ta-danger-soft: rgba(201, 59, 43, 0.10);
  --ta-success-soft: rgba(31, 122, 76, 0.10);
  --ta-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --ta-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(460px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--ta-font);
  color: var(--ta-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ta-bg: var(--dp-surface, #1c1d21);
  --ta-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --ta-ink: var(--dp-ink, #f2f2f0);
  --ta-ink-2: var(--dp-ink-2, #c8c8c2);
  --ta-muted: var(--dp-muted, #92928c);
  --ta-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --ta-accent: var(--dp-accent, #5b8cff);
  --ta-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --ta-success: var(--dp-success, #4ec283);
  --ta-danger: var(--dp-danger, #f06a5c);
  --ta-warn: #f59e0b;
  --ta-warn-soft: rgba(245, 158, 11, 0.16);
  --ta-danger-soft: rgba(240, 106, 92, 0.16);
  --ta-success-soft: rgba(78, 194, 131, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  background: var(--ta-bg);
  color: var(--ta-ink);
  border: 1px solid var(--ta-line);
  border-radius: var(--ta-radius);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}

.card:focus-visible {
  outline: 2px solid var(--ta-accent);
  outline-offset: 2px;
}

.card[data-risk="high"][data-state="pending"] {
  border-color: color-mix(in srgb, var(--ta-danger) 35%, var(--ta-line));
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.icon {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--ta-subtle);
  color: var(--ta-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card[data-risk="high"] .icon {
  background: var(--ta-danger-soft);
  color: var(--ta-danger);
}

.card[data-risk="write"] .icon {
  background: var(--ta-warn-soft);
  color: var(--ta-warn);
}

.card[data-risk="read"] .icon {
  background: var(--ta-accent-soft);
  color: var(--ta-accent);
}

.tool-name {
  font-family: var(--ta-mono);
  font-size: 13px;
  font-weight: 600;
  color: var(--ta-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.risk-badge {
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 999px;
  letter-spacing: 0.01em;
  flex-shrink: 0;
}

.risk-badge[data-tone="read"] {
  background: var(--ta-accent-soft);
  color: var(--ta-accent);
}

.risk-badge[data-tone="write"] {
  background: var(--ta-warn-soft);
  color: var(--ta-warn);
}

.risk-badge[data-tone="high"] {
  background: var(--ta-danger-soft);
  color: var(--ta-danger);
}

.summary {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ta-ink-2);
}

.params-wrap {
  background: var(--ta-subtle);
  border: 1px solid var(--ta-line);
  border-radius: calc(var(--ta-radius) - 5px);
  overflow: hidden;
}

.params-toggle {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ta-muted);
  font-family: var(--ta-font);
  font-size: 12px;
  font-weight: 500;
  padding: 7px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  text-align: left;
}

.params-toggle:focus-visible {
  outline: 2px solid var(--ta-accent);
  outline-offset: -2px;
}

.chev {
  width: 14px;
  height: 14px;
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
}

.params-wrap[data-open="true"] .chev {
  transform: rotate(180deg);
}

.params-list {
  margin: 0;
  padding: 2px 10px 9px;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-top: 1px solid var(--ta-line);
}

.params-list[hidden] {
  display: none;
}

.param-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12px;
  line-height: 1.45;
  min-width: 0;
}

.param-k {
  font-family: var(--ta-mono);
  color: var(--ta-muted);
  flex-shrink: 0;
}

.param-v {
  font-family: var(--ta-mono);
  color: var(--ta-ink);
  word-break: break-word;
  overflow-wrap: anywhere;
  min-width: 0;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  appearance: none;
  border: 1px solid var(--ta-line);
  background: var(--ta-bg);
  color: var(--ta-ink);
  font-family: var(--ta-font);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1;
  padding: 8px 11px;
  border-radius: calc(var(--ta-radius) - 5px);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 100ms ease-out, color 140ms ease-out;
}

.btn:active {
  transform: scale(0.97);
}

.btn:focus-visible {
  outline: 2px solid var(--ta-accent);
  outline-offset: 2px;
}

.btn-primary {
  background: var(--ta-accent);
  border-color: var(--ta-accent);
  color: #ffffff;
}

.btn-danger-primary {
  background: var(--ta-danger);
  border-color: var(--ta-danger);
  color: #ffffff;
}

.btn-reject {
  color: var(--ta-danger);
}

.kbd {
  font-family: var(--ta-mono);
  font-size: 10.5px;
  line-height: 1;
  padding: 2px 4px;
  border-radius: 4px;
  background: var(--ta-subtle);
  color: var(--ta-muted);
  border: 1px solid var(--ta-line);
}

.btn-primary .kbd,
.btn-danger-primary .kbd {
  background: rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.92);
  border-color: rgba(255, 255, 255, 0.25);
}

.receipt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border-radius: calc(var(--ta-radius) - 5px);
  font-size: 12.5px;
  line-height: 1.4;
  animation: ta-in 180ms cubic-bezier(0.2, 0, 0, 1);
}

.receipt[data-tone="approved"] {
  background: var(--ta-success-soft);
  color: var(--ta-success);
}

.receipt[data-tone="rejected"] {
  background: var(--ta-danger-soft);
  color: var(--ta-danger);
}

.receipt-main {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-weight: 550;
  min-width: 0;
}

.receipt-reset {
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: var(--ta-font);
  font-size: 12px;
  font-weight: 500;
  opacity: 0.78;
  cursor: pointer;
  padding: 3px 6px;
  border-radius: 5px;
  flex-shrink: 0;
}

.receipt-reset:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 1px;
}

@keyframes ta-in {
  from { opacity: 0; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (hover: hover) and (pointer: fine) {
  .params-toggle:hover {
    color: var(--ta-ink);
  }
  .btn:hover {
    background: var(--ta-subtle);
  }
  .btn-primary:hover {
    background: color-mix(in srgb, var(--ta-accent) 88%, #000000);
  }
  .btn-danger-primary:hover {
    background: color-mix(in srgb, var(--ta-danger) 88%, #000000);
  }
  .receipt-reset:hover {
    opacity: 1;
    background: rgba(128, 128, 128, 0.12);
  }
}

:host([compact]) .card {
  padding: 11px 13px;
  gap: 8px;
}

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

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class DpToolApproval extends HTMLElement {
  static get observedAttributes() {
    return ["state", "risk", "tool", "summary", "theme", "reduced-motion", "compact"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._args = [];
    this._reason = "";
    this._paramsOpen = true;
    this._labels = {
      approve: "允许",
      approveOnce: "仅本次允许",
      reject: "拒绝",
      reset: "重新决定",
      paramsTitle: "调用参数",
    };
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  connectedCallback() {
    this.render();
    this.shadowRoot.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener("keydown", this._onKeyDown);
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get args() {
    return this._args;
  }

  set args(val) {
    if (Array.isArray(val)) {
      this._args = val.map((item) => ({ key: String(item.key ?? ""), value: String(item.value ?? "") }));
    } else if (val && typeof val === "object") {
      this._args = Object.entries(val).map(([key, value]) => ({ key, value: String(value ?? "") }));
    } else {
      this._args = [];
    }
    if (this.isConnected) this.render();
  }

  get reason() {
    return this._reason;
  }

  set reason(val) {
    this._reason = String(val ?? "");
    if (this.isConnected) this.render();
  }

  get labels() {
    return this._labels;
  }

  set labels(val) {
    if (val && typeof val === "object") {
      this._labels = { ...this._labels, ...val };
      if (this.isConnected) this.render();
    }
  }

  approve(scope = "always") {
    const nextState = scope === "once" ? "approved-once" : "approved";
    this.setAttribute("state", nextState);
    this.dispatchEvent(
      new CustomEvent("dp-approve", {
        bubbles: true,
        composed: true,
        detail: {
          tool: this.getAttribute("tool") || "",
          scope: scope === "once" ? "once" : "always",
          risk: this._risk(),
        },
      })
    );
  }

  reject(reason = "") {
    if (reason) this._reason = String(reason);
    this.setAttribute("state", "rejected");
    this.dispatchEvent(
      new CustomEvent("dp-reject", {
        bubbles: true,
        composed: true,
        detail: {
          tool: this.getAttribute("tool") || "",
          risk: this._risk(),
          reason: this._reason,
        },
      })
    );
  }

  reset() {
    this.setAttribute("state", "pending");
    this.dispatchEvent(
      new CustomEvent("dp-reset", {
        bubbles: true,
        composed: true,
        detail: { tool: this.getAttribute("tool") || "" },
      })
    );
  }

  _risk() {
    const r = (this.getAttribute("risk") || "write").toLowerCase();
    return RISK_META[r] ? r : "write";
  }

  _state() {
    const s = (this.getAttribute("state") || "pending").toLowerCase();
    return ["pending", "approved", "approved-once", "rejected"].includes(s) ? s : "pending";
  }

  _onKeyDown(e) {
    if (this._state() !== "pending") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "y") {
      e.preventDefault();
      this.approve("always");
    } else if (key === "o") {
      e.preventDefault();
      this.approve("once");
    } else if (key === "n" || key === "escape") {
      e.preventDefault();
      this.reject();
    }
  }

  render() {
    const risk = this._risk();
    const riskMeta = RISK_META[risk];
    const state = this._state();
    const tool = this.getAttribute("tool") || "未指定工具";
    const summary = this.getAttribute("summary") || "";
    const L = this._labels;

    const shieldIcon =
      risk === "high"
        ? `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.2 13.6 12.6H2.4L8 2.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 6.4v2.8M8 11h.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`
        : `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.8 13 3.8v3.7c0 3.2-2.1 5.6-5 6.7-2.9-1.1-5-3.5-5-6.7V3.8L8 1.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>`;

    const paramsHtml = this._args.length
      ? `<div class="params-wrap" data-open="${this._paramsOpen}">
          <button type="button" class="params-toggle" aria-expanded="${this._paramsOpen}" data-action="toggle-params">
            <span>${escHtml(L.paramsTitle)}（${this._args.length} 项）</span>
            <svg class="chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <ul class="params-list" ${this._paramsOpen ? "" : "hidden"}>
            ${this._args
              .map(
                (item) =>
                  `<li class="param-row"><span class="param-k">${escHtml(item.key)}</span><span class="param-v">${escHtml(item.value)}</span></li>`
              )
              .join("")}
          </ul>
        </div>`
      : "";

    let footerHtml = "";
    if (state === "pending") {
      const primaryClass = risk === "high" ? "btn btn-danger-primary" : "btn btn-primary";
      footerHtml = `
        <div class="actions" role="group" aria-label="审批操作">
          <button type="button" class="btn btn-reject" data-action="reject">${escHtml(L.reject)} <span class="kbd" aria-hidden="true">N</span></button>
          <button type="button" class="btn" data-action="approve-once">${escHtml(L.approveOnce)} <span class="kbd" aria-hidden="true">O</span></button>
          <button type="button" class="${primaryClass}" data-action="approve">${escHtml(L.approve)} <span class="kbd" aria-hidden="true">Y</span></button>
        </div>`;
    } else if (state === "approved" || state === "approved-once") {
      const msg = state === "approved-once" ? "已仅本次放行执行" : "已批准执行并记住本次授权";
      footerHtml = `
        <div class="receipt" data-tone="approved" role="status" aria-live="polite">
          <span class="receipt-main">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.2 2.8 2.8 6.2-6.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span>${escHtml(msg)}</span>
          </span>
          <button type="button" class="receipt-reset" data-action="reset">${escHtml(L.reset)}</button>
        </div>`;
    } else {
      const msg = this._reason ? `已拒绝执行：${this._reason}` : "已拒绝本次工具调用";
      footerHtml = `
        <div class="receipt" data-tone="rejected" role="status" aria-live="polite">
          <span class="receipt-main">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            <span>${escHtml(msg)}</span>
          </span>
          <button type="button" class="receipt-reset" data-action="reset">${escHtml(L.reset)}</button>
        </div>`;
    }

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="card" tabindex="0" role="region" aria-label="工具执行审批" data-risk="${risk}" data-state="${state}">
        <div class="head">
          <div class="head-left">
            <span class="icon">${shieldIcon}</span>
            <span class="tool-name">${escHtml(tool)}</span>
          </div>
          <span class="risk-badge" data-tone="${riskMeta.tone}">${riskMeta.label}</span>
        </div>
        ${summary ? `<p class="summary">${escHtml(summary)}</p>` : ""}
        ${paramsHtml}
        ${footerHtml}
      </section>
    `;

    this.shadowRoot.querySelector('[data-action="toggle-params"]')?.addEventListener("click", () => {
      this._paramsOpen = !this._paramsOpen;
      this.render();
    });
    this.shadowRoot.querySelector('[data-action="approve"]')?.addEventListener("click", () => this.approve("always"));
    this.shadowRoot.querySelector('[data-action="approve-once"]')?.addEventListener("click", () => this.approve("once"));
    this.shadowRoot.querySelector('[data-action="reject"]')?.addEventListener("click", () => this.reject());
    this.shadowRoot.querySelector('[data-action="reset"]')?.addEventListener("click", () => this.reset());
  }
}

if (!customElements.get("dp-tool-approval")) {
  customElements.define("dp-tool-approval", DpToolApproval);
}
