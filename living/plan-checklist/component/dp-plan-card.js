// Ported & adapted from vercel/ai-elements (https://github.com/vercel/ai-elements, packages/elements/src/plan.tsx)
// Copyright 2023 Vercel, Inc. — Licensed under the Apache License, Version 2.0 (Apache-2.0)
// Modified: rewritten as a zero-dependency native Web Component (<dp-plan-card>) with 4-state steps, pre-run toggle/skip & --dp-* tokens.

const STYLES = `
:host {
  --pl-bg: var(--dp-surface, #ffffff);
  --pl-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --pl-ink: var(--dp-ink, #17181a);
  --pl-ink-2: var(--dp-ink-2, #3d3d3a);
  --pl-muted: var(--dp-muted, #787874);
  --pl-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --pl-radius: var(--dp-radius, 14px);
  --pl-accent: var(--dp-accent, #2558e8);
  --pl-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --pl-success: var(--dp-success, #1f7a4c);
  --pl-success-soft: rgba(31, 122, 76, 0.11);
  --pl-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --pl-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(480px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--pl-font);
  color: var(--pl-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --pl-bg: var(--dp-surface, #1c1d21);
  --pl-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --pl-ink: var(--dp-ink, #f2f2f0);
  --pl-ink-2: var(--dp-ink-2, #c8c8c2);
  --pl-muted: var(--dp-muted, #92928c);
  --pl-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --pl-accent: var(--dp-accent, #5b8cff);
  --pl-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --pl-success: var(--dp-success, #4ec283);
  --pl-success-soft: rgba(78, 194, 131, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  background: var(--pl-bg);
  color: var(--pl-ink);
  border: 1px solid var(--pl-line);
  border-radius: var(--pl-radius);
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.head {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  padding: 13px 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  text-align: left;
}

.head:focus-visible,
.step-main:focus-visible,
.skip-btn:focus-visible,
.confirm-btn:focus-visible {
  outline: 2px solid var(--pl-accent);
  outline-offset: -2px;
}

.head-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--pl-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:host([streaming]) .title {
  background: linear-gradient(90deg, var(--pl-ink) 0%, var(--pl-muted) 48%, var(--pl-ink) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: pl-shimmer 1.8s linear infinite;
}

.subtitle {
  font-size: 12px;
  color: var(--pl-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.head-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.count-pill {
  font-family: var(--pl-mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--pl-subtle);
  color: var(--pl-ink-2);
}

.chev {
  width: 15px;
  height: 15px;
  color: var(--pl-muted);
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
}

:host([collapsed]) .chev {
  transform: rotate(-90deg);
}

.progress-track {
  height: 2px;
  width: 100%;
  background: var(--pl-subtle);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--pl-accent);
  transition: width 260ms cubic-bezier(0.2, 0, 0, 1);
}

.body {
  border-top: 1px solid var(--pl-line);
}

.body[hidden] { display: none; }

.empty {
  padding: 18px 15px;
  font-size: 12.5px;
  color: var(--pl-muted);
  text-align: center;
}

.list {
  margin: 0;
  padding: 6px 0;
  list-style: none;
}

.step {
  display: flex;
  flex-direction: column;
  padding: 0 10px;
}

.step-row {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 8px;
  padding: 6px 6px;
  transition: background-color 140ms ease-out;
}

.step-main {
  flex: 1 1 auto;
  min-width: 0;
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0;
  cursor: pointer;
  text-align: left;
}

.dot {
  width: 17px;
  height: 17px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1.5px solid var(--pl-line);
  color: var(--pl-muted);
  font-size: 10px;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out;
}

.step[data-status="running"] .dot {
  border-color: var(--pl-accent);
  background: var(--pl-accent-soft);
  color: var(--pl-accent);
}

.step[data-status="running"] .dot::after {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--pl-accent);
  animation: pl-pulse 1.4s ease-in-out infinite;
}

.step[data-status="done"] .dot {
  border-color: var(--pl-success);
  background: var(--pl-success-soft);
  color: var(--pl-success);
}

.step[data-status="skipped"] .dot {
  border-style: dashed;
  opacity: 0.6;
}

.step-title {
  font-size: 13px;
  line-height: 1.4;
  color: var(--pl-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.step[data-status="running"] .step-title {
  font-weight: 600;
}

.step[data-status="done"] .step-title {
  color: var(--pl-ink-2);
}

.step[data-status="skipped"] .step-title {
  color: var(--pl-muted);
  text-decoration: line-through;
}

.step-badge {
  font-size: 11px;
  color: var(--pl-muted);
  flex-shrink: 0;
}

.step[data-status="running"] .step-badge {
  color: var(--pl-accent);
  font-weight: 550;
}

.skip-btn {
  appearance: none;
  border: 1px solid var(--pl-line);
  background: var(--pl-bg);
  color: var(--pl-muted);
  font-family: var(--pl-font);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 6px;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 120ms ease-out, color 120ms ease-out;
}

.detail {
  margin: 0 6px 6px 32px;
  padding: 7px 10px;
  border-radius: 7px;
  background: var(--pl-subtle);
  font-size: 12px;
  line-height: 1.5;
  color: var(--pl-ink-2);
}

.detail[hidden] { display: none; }

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  background: var(--pl-subtle);
  border-top: 1px solid var(--pl-line);
  flex-wrap: wrap;
}

.foot-hint {
  font-size: 12px;
  color: var(--pl-muted);
}

.confirm-btn {
  appearance: none;
  border: 0;
  background: var(--pl-accent);
  color: #ffffff;
  font-family: var(--pl-font);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 140ms ease-out, transform 90ms ease-out;
}

.confirm-btn:active { transform: scale(0.97); }

@keyframes pl-shimmer {
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}

@keyframes pl-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.76); }
}

@media (hover: hover) and (pointer: fine) {
  .head:hover { background: var(--pl-subtle); }
  .step-row:hover { background: var(--pl-subtle); }
  .skip-btn:hover { color: var(--pl-ink); background: var(--pl-subtle); }
  .confirm-btn:hover { background: color-mix(in srgb, var(--pl-accent) 88%, #000000); }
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

const STATUS_LABEL = {
  todo: "待办",
  running: "进行中",
  done: "完成",
  skipped: "已跳过",
};

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class DpPlanCard extends HTMLElement {
  static get observedAttributes() {
    return ["title", "subtitle", "streaming", "collapsed", "editable", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._steps = [];
    this._expanded = new Set();
    this._confirmed = false;
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get steps() {
    return this._steps;
  }

  set steps(val) {
    this._steps = Array.isArray(val)
      ? val.map((s, i) => ({
          id: String(s.id ?? `step-${i + 1}`),
          title: String(s.title ?? ""),
          detail: String(s.detail ?? ""),
          status: ["todo", "running", "done", "skipped"].includes(s.status) ? s.status : "todo",
        }))
      : [];
    this._confirmed = false;
    if (this.isConnected) this.render();
  }

  toggleCollapse() {
    this.toggleAttribute("collapsed");
  }

  setStepStatus(id, status) {
    const item = this._steps.find((s) => s.id === id);
    if (!item || !STATUS_LABEL[status]) return;
    item.status = status;
    this.render();
    this.dispatchEvent(
      new CustomEvent("dp-step-toggle", {
        bubbles: true,
        composed: true,
        detail: { id, status, counts: this._counts() },
      })
    );
  }

  toggleSkip(id) {
    const item = this._steps.find((s) => s.id === id);
    if (!item) return;
    const next = item.status === "skipped" ? "todo" : "skipped";
    this.setStepStatus(id, next);
  }

  _counts() {
    const active = this._steps.filter((s) => s.status !== "skipped");
    const done = active.filter((s) => s.status === "done").length;
    const skipped = this._steps.length - active.length;
    return { total: active.length, done, skipped };
  }

  render() {
    const title = this.getAttribute("title") || "执行计划";
    const subtitle = this.getAttribute("subtitle") || "";
    const collapsed = this.hasAttribute("collapsed");
    const editable = this.getAttribute("editable") !== "false";
    const c = this._counts();
    const pct = c.total > 0 ? Math.round((c.done / c.total) * 100) : 0;

    const listHtml = !this._steps.length
      ? `<div class="empty">暂无步骤，请通过 steps 属性传入计划列表。</div>`
      : `<ol class="list">
          ${this._steps
            .map((s) => {
              const isOpen = this._expanded.has(s.id);
              const dotInner =
                s.status === "done"
                  ? `<svg width="11" height="11" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m3 7.2 2.5 2.5L11 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
                  : s.status === "skipped"
                    ? `–`
                    : "";
              const canSkip = editable && (s.status === "todo" || s.status === "skipped");
              return `
                <li class="step" data-status="${s.status}">
                  <div class="step-row">
                    <button type="button" class="step-main" data-expand="${escHtml(s.id)}" aria-expanded="${isOpen}">
                      <span class="dot" aria-hidden="true">${dotInner}</span>
                      <span class="step-title">${escHtml(s.title)}</span>
                    </button>
                    <span class="step-badge">${STATUS_LABEL[s.status]}</span>
                    ${
                      canSkip
                        ? `<button type="button" class="skip-btn" data-skip="${escHtml(s.id)}">${s.status === "skipped" ? "恢复" : "跳过"}</button>`
                        : ""
                    }
                  </div>
                  ${s.detail ? `<p class="detail" ${isOpen ? "" : "hidden"}>${escHtml(s.detail)}</p>` : ""}
                </li>`;
            })
            .join("")}
        </ol>`;

    const footHtml =
      editable && this._steps.length
        ? `<div class="foot">
            <span class="foot-hint" role="status" aria-live="polite">${
              this._confirmed
                ? `已按 ${c.total} 项计划开始执行`
                : c.skipped > 0
                  ? `将执行 ${c.total} 步（已跳过 ${c.skipped} 步）`
                  : `共 ${c.total} 步，可先跳过不需要的环节`
            }</span>
            <button type="button" class="confirm-btn" data-action="confirm">${this._confirmed ? "重新确认" : "按此计划执行"}</button>
          </div>`
        : "";

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="card" role="region" aria-label="任务执行计划">
        <button type="button" class="head" data-action="collapse" aria-expanded="${!collapsed}">
          <span class="head-left">
            <span class="title-row">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2.5" stroke="currentColor" stroke-width="1.35"/><path d="M5.2 6h5.6M5.2 8.5h4.2M5.2 11h3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
              <span class="title">${escHtml(title)}</span>
            </span>
            ${subtitle ? `<span class="subtitle">${escHtml(subtitle)}</span>` : ""}
          </span>
          <span class="head-right">
            <span class="count-pill">${c.done} / ${c.total}</span>
            <svg class="chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </button>
        <div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="body" ${collapsed ? "hidden" : ""}>
          ${listHtml}
          ${footHtml}
        </div>
      </section>
    `;

    this.shadowRoot.querySelector('[data-action="collapse"]')?.addEventListener("click", () => this.toggleCollapse());
    this.shadowRoot.querySelectorAll("[data-expand]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.expand;
        if (this._expanded.has(id)) this._expanded.delete(id);
        else this._expanded.add(id);
        this.render();
      });
    });
    this.shadowRoot.querySelectorAll("[data-skip]").forEach((btn) => {
      btn.addEventListener("click", () => this.toggleSkip(btn.dataset.skip));
    });
    this.shadowRoot.querySelector('[data-action="confirm"]')?.addEventListener("click", () => {
      this._confirmed = true;
      const firstTodo = this._steps.find((s) => s.status === "todo");
      if (firstTodo && !this._steps.some((s) => s.status === "running")) {
        firstTodo.status = "running";
      }
      this.render();
      this.dispatchEvent(
        new CustomEvent("dp-plan-confirm", {
          bubbles: true,
          composed: true,
          detail: {
            activeSteps: this._steps.filter((s) => s.status !== "skipped").map((s) => s.id),
            skippedSteps: this._steps.filter((s) => s.status === "skipped").map((s) => s.id),
          },
        })
      );
    });
  }
}

if (!customElements.get("dp-plan-card")) {
  customElements.define("dp-plan-card", DpPlanCard);
}
