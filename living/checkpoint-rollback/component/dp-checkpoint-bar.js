// Ported & adapted from vercel/ai-elements (https://github.com/vercel/ai-elements, packages/elements/src/checkpoint.tsx)
// Copyright 2023 Vercel, Inc. — Licensed under the Apache License, Version 2.0 (Apache-2.0)
// Modified: rewritten as a zero-dependency native Web Component (<dp-checkpoint-bar>) with inline confirmation, undo rollback & --dp-* tokens.

const STYLES = `
:host {
  --cp-bg: var(--dp-surface, #ffffff);
  --cp-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --cp-ink: var(--dp-ink, #17181a);
  --cp-ink-2: var(--dp-ink-2, #3d3d3a);
  --cp-muted: var(--dp-muted, #787874);
  --cp-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --cp-radius: var(--dp-radius, 12px);
  --cp-accent: var(--dp-accent, #2558e8);
  --cp-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --cp-success: var(--dp-success, #1f7a4c);
  --cp-danger: var(--dp-danger, #c93b2b);
  --cp-danger-soft: rgba(201, 59, 43, 0.10);
  --cp-success-soft: rgba(31, 122, 76, 0.10);
  --cp-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --cp-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(520px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--cp-font);
  color: var(--cp-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cp-bg: var(--dp-surface, #1c1d21);
  --cp-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --cp-ink: var(--dp-ink, #f2f2f0);
  --cp-ink-2: var(--dp-ink-2, #c8c8c2);
  --cp-muted: var(--dp-muted, #92928c);
  --cp-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --cp-accent: var(--dp-accent, #5b8cff);
  --cp-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --cp-success: var(--dp-success, #4ec283);
  --cp-danger: var(--dp-danger, #f06a5c);
  --cp-danger-soft: rgba(240, 106, 92, 0.16);
  --cp-success-soft: rgba(78, 194, 131, 0.15);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
}

.rail {
  flex: 1 1 20px;
  height: 1px;
  background: var(--cp-line);
  min-width: 14px;
}

.bar {
  flex: 0 1 440px;
  min-width: 0;
  background: var(--cp-bg);
  color: var(--cp-ink);
  border: 1px solid var(--cp-line);
  border-radius: var(--cp-radius);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms cubic-bezier(0.2, 0, 0, 1);
}

:host([variant="inline"]) .bar {
  padding: 7px 10px;
  border-radius: 999px;
}

:host([variant="inline"]) .bar[data-state="confirming"] {
  border-radius: var(--cp-radius);
}

.bar[data-state="confirming"] {
  border-color: color-mix(in srgb, var(--cp-danger) 36%, var(--cp-line));
}

.bar[data-state="restored"] {
  border-color: color-mix(in srgb, var(--cp-success) 38%, var(--cp-line));
}

.main-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 180px;
}

.icon {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--cp-subtle);
  color: var(--cp-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bar[data-state="restored"] .icon {
  background: var(--cp-success-soft);
  color: var(--cp-success);
}

.titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.title-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}

.title {
  font-size: 13px;
  font-weight: 600;
  color: var(--cp-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.time {
  font-family: var(--cp-mono);
  font-size: 11px;
  color: var(--cp-muted);
  font-variant-numeric: tabular-nums;
}

.impact {
  font-size: 11.5px;
  color: var(--cp-muted);
  font-variant-numeric: tabular-nums;
}

.trigger {
  appearance: none;
  border: 1px solid var(--cp-line);
  background: var(--cp-subtle);
  color: var(--cp-ink);
  font-family: var(--cp-font);
  font-size: 12px;
  font-weight: 550;
  line-height: 1;
  padding: 7px 10px;
  border-radius: calc(var(--cp-radius) - 5px);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 90ms ease-out;
}

:host([variant="inline"]) .trigger {
  border-radius: 999px;
}

.trigger:active { transform: scale(0.97); }
.trigger:focus-visible,
.confirm-btn:focus-visible {
  outline: 2px solid var(--cp-accent);
  outline-offset: 2px;
}

.trigger-undo {
  background: var(--cp-accent-soft);
  border-color: transparent;
  color: var(--cp-accent);
}

.confirm-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: calc(var(--cp-radius) - 5px);
  background: var(--cp-danger-soft);
  color: var(--cp-ink);
  flex-wrap: wrap;
  animation: cp-slide 170ms cubic-bezier(0.2, 0, 0, 1);
}

.confirm-text {
  font-size: 12px;
  line-height: 1.45;
  color: var(--cp-ink-2);
  flex: 1 1 170px;
}

.confirm-text strong {
  color: var(--cp-danger);
  font-weight: 600;
}

.confirm-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.confirm-btn {
  appearance: none;
  border: 1px solid var(--cp-line);
  background: var(--cp-bg);
  color: var(--cp-ink);
  font-family: var(--cp-font);
  font-size: 12px;
  font-weight: 550;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 7px;
  cursor: pointer;
  transition: background-color 120ms ease-out, transform 90ms ease-out;
}

.confirm-btn:active { transform: scale(0.97); }

.confirm-btn.is-danger {
  background: var(--cp-danger);
  border-color: var(--cp-danger);
  color: #ffffff;
}

@keyframes cp-slide {
  from { opacity: 0; transform: translateY(-3px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (hover: hover) and (pointer: fine) {
  .trigger:hover {
    background: var(--cp-bg);
    border-color: color-mix(in srgb, var(--cp-accent) 45%, var(--cp-line));
    color: var(--cp-accent);
  }
  .trigger-undo:hover {
    background: color-mix(in srgb, var(--cp-accent) 18%, transparent);
  }
  .confirm-btn:hover {
    background: var(--cp-subtle);
  }
  .confirm-btn.is-danger:hover {
    background: color-mix(in srgb, var(--cp-danger) 88%, #000000);
  }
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

export class DpCheckpointBar extends HTMLElement {
  static get observedAttributes() {
    return ["label", "time", "files", "messages", "state", "variant", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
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

  _state() {
    const s = (this.getAttribute("state") || "idle").toLowerCase();
    return ["idle", "confirming", "restored"].includes(s) ? s : "idle";
  }

  _onKeyDown(e) {
    if (e.key === "Escape" && this._state() === "confirming") {
      e.preventDefault();
      this.cancelConfirm();
    }
  }

  openConfirm() {
    this.setAttribute("state", "confirming");
  }

  cancelConfirm() {
    this.setAttribute("state", "idle");
  }

  confirmRestore() {
    this.setAttribute("state", "restored");
    this.dispatchEvent(
      new CustomEvent("dp-restore", {
        bubbles: true,
        composed: true,
        detail: {
          label: this.getAttribute("label") || "",
          files: Number(this.getAttribute("files") || 0),
          messages: Number(this.getAttribute("messages") || 0),
        },
      })
    );
  }

  undoRestore() {
    this.setAttribute("state", "idle");
    this.dispatchEvent(
      new CustomEvent("dp-undo", {
        bubbles: true,
        composed: true,
        detail: { label: this.getAttribute("label") || "" },
      })
    );
  }

  render() {
    const state = this._state();
    const label = this.getAttribute("label") || "检查点";
    const time = this.getAttribute("time") || "";
    const files = Number(this.getAttribute("files") || 0);
    const messages = Number(this.getAttribute("messages") || 0);

    const impactBits = [];
    if (files > 0) impactBits.push(`将还原 ${files} 个文件`);
    if (messages > 0) impactBits.push(`收起其后 ${messages} 条消息`);
    const impactText = impactBits.length ? impactBits.join(" · ") : "此节点之后无额外变更";

    const bookmarkSvg =
      state === "restored"
        ? `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.2 2.8 2.8 6.2-6.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
        : `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 2.5h8a.8.8 0 0 1 .8.8v10.2L8 10.6l-4.8 2.9V3.3a.8.8 0 0 1 .8-.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>`;

    const rightBtn =
      state === "restored"
        ? `<button type="button" class="trigger trigger-undo" data-action="undo">撤销回退</button>`
        : state === "confirming"
          ? ""
          : `<button type="button" class="trigger" data-action="open">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 7.5A4.8 4.8 0 1 1 5 11.4M3.5 4v3.5H7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>回退到此</span>
            </button>`;

    const confirmHtml =
      state === "confirming"
        ? `<div class="confirm-strip" role="alertdialog" aria-label="确认回退到此检查点">
            <span class="confirm-text"><strong>确认回退？</strong>${escHtml(impactText)}，执行后仍可立即撤销。</span>
            <div class="confirm-actions">
              <button type="button" class="confirm-btn" data-action="cancel">取消</button>
              <button type="button" class="confirm-btn is-danger" data-action="confirm">确认回退</button>
            </div>
          </div>`
        : "";

    const subtitle = state === "restored" ? "已回退至此检查点，可随时撤销恢复原状态" : impactText;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap" role="region" aria-label="会话检查点">
        <span class="rail" aria-hidden="true"></span>
        <div class="bar" data-state="${state}">
          <div class="main-row">
            <div class="meta">
              <span class="icon">${bookmarkSvg}</span>
              <div class="titles">
                <div class="title-line">
                  <span class="title">${escHtml(label)}</span>
                  ${time ? `<span class="time">${escHtml(time)}</span>` : ""}
                </div>
                <span class="impact" role="status" aria-live="polite">${escHtml(subtitle)}</span>
              </div>
            </div>
            ${rightBtn}
          </div>
          ${confirmHtml}
        </div>
        <span class="rail" aria-hidden="true"></span>
      </div>
    `;

    this.shadowRoot.querySelector('[data-action="open"]')?.addEventListener("click", () => this.openConfirm());
    this.shadowRoot.querySelector('[data-action="cancel"]')?.addEventListener("click", () => this.cancelConfirm());
    this.shadowRoot.querySelector('[data-action="confirm"]')?.addEventListener("click", () => this.confirmRestore());
    this.shadowRoot.querySelector('[data-action="undo"]')?.addEventListener("click", () => this.undoRestore());
  }
}

if (!customElements.get("dp-checkpoint-bar")) {
  customElements.define("dp-checkpoint-bar", DpCheckpointBar);
}
