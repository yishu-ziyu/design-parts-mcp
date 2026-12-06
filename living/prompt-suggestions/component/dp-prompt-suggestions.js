// Ported & adapted from ibelick/prompt-kit (https://github.com/ibelick/prompt-kit, prompt-suggestion.tsx & feedback-bar.tsx) & kvnkld/aicss (https://github.com/kvnkld/aicss, MessageActions.tsx)
// Copyright (c) ibelick/prompt-kit & kvnkld/aicss contributors — Licensed under the MIT License (MIT)
// Modified: rewritten as a zero-dependency native Web Component (<dp-prompt-suggestions>) with follow-up chips, copy/retry/vote actions & inline dislike tags.

const DEFAULT_REASONS = ["不够准确", "偏离问题", "内容太啰嗦", "格式不合适"];

const STYLES = `
:host {
  --ps-bg: var(--dp-surface, #ffffff);
  --ps-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --ps-ink: var(--dp-ink, #17181a);
  --ps-ink-2: var(--dp-ink-2, #3d3d3a);
  --ps-muted: var(--dp-muted, #787874);
  --ps-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --ps-radius: var(--dp-radius, 12px);
  --ps-accent: var(--dp-accent, #2558e8);
  --ps-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --ps-success: var(--dp-success, #1f7a4c);
  --ps-danger: var(--dp-danger, #c93b2b);
  --ps-danger-soft: rgba(201, 59, 43, 0.10);
  --ps-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  display: block;
  width: min(520px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--ps-font);
  color: var(--ps-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ps-bg: var(--dp-surface, #1c1d21);
  --ps-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --ps-ink: var(--dp-ink, #f2f2f0);
  --ps-ink-2: var(--dp-ink-2, #c8c8c2);
  --ps-muted: var(--dp-muted, #92928c);
  --ps-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --ps-accent: var(--dp-accent, #5b8cff);
  --ps-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --ps-success: var(--dp-success, #4ec283);
  --ps-danger: var(--dp-danger, #f06a5c);
  --ps-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  width: 100%;
  background: var(--ps-bg);
  color: var(--ps-ink);
  border: 1px solid var(--ps-line);
  border-radius: var(--ps-radius);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.chips {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

:host([layout="scroll"]) .chips {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 2px;
}

:host([layout="scroll"]) .chips::-webkit-scrollbar {
  display: none;
}

.chip {
  appearance: none;
  border: 1px solid var(--ps-line);
  background: var(--ps-subtle);
  color: var(--ps-ink);
  font-family: var(--ps-font);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  padding: 6px 11px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  flex-shrink: 0;
  max-width: 100%;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 90ms ease-out;
}

.chip-txt {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chip-arrow {
  color: var(--ps-muted);
  transition: transform 150ms cubic-bezier(0.2, 0, 0, 1), color 150ms ease-out;
  flex-shrink: 0;
}

.chip:active,
.act-btn:active,
.reason-btn:active { transform: scale(0.97); }

.chip:focus-visible,
.act-btn:focus-visible,
.reason-btn:focus-visible {
  outline: 2px solid var(--ps-accent);
  outline-offset: 2px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ps-line);
  flex-wrap: wrap;
}

.toolbar[data-solo="true"] {
  padding-top: 0;
  border-top: 0;
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.act-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ps-muted);
  font-family: var(--ps-font);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 8px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: background-color 130ms ease-out, color 130ms ease-out, border-color 130ms ease-out, transform 90ms ease-out;
}

.act-btn[data-active="copied"] {
  color: var(--ps-success);
  background: rgba(31, 122, 76, 0.10);
}

.act-btn[aria-pressed="true"][data-vote="up"] {
  color: var(--ps-accent);
  background: var(--ps-accent-soft);
}

.act-btn[aria-pressed="true"][data-vote="down"] {
  color: var(--ps-danger);
  background: var(--ps-danger-soft);
}

.meta {
  font-size: 11.5px;
  color: var(--ps-muted);
}

.reason-box {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px 10px;
  border-radius: calc(var(--ps-radius) - 4px);
  background: var(--ps-subtle);
  border: 1px solid var(--ps-line);
  animation: ps-in 160ms cubic-bezier(0.2, 0, 0, 1);
}

.reason-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--ps-muted);
}

.reason-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.reason-btn {
  appearance: none;
  border: 1px solid var(--ps-line);
  background: var(--ps-bg);
  color: var(--ps-ink-2);
  font-family: var(--ps-font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 5px 9px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 130ms ease-out, border-color 130ms ease-out, color 130ms ease-out;
}

.reason-btn[aria-pressed="true"] {
  border-color: var(--ps-danger);
  background: var(--ps-danger-soft);
  color: var(--ps-danger);
  font-weight: 600;
}

.receipt {
  font-size: 11.5px;
  color: var(--ps-success);
  font-weight: 550;
}

@keyframes ps-in {
  from { opacity: 0; transform: translateY(-3px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (hover: hover) and (pointer: fine) {
  .chip:hover {
    background: var(--ps-accent-soft);
    border-color: color-mix(in srgb, var(--ps-accent) 42%, var(--ps-line));
    color: var(--ps-accent);
  }
  .chip:hover .chip-arrow {
    color: var(--ps-accent);
    transform: translateX(2px);
  }
  .act-btn:hover {
    background: var(--ps-subtle);
    color: var(--ps-ink);
  }
  .reason-btn:hover {
    border-color: color-mix(in srgb, var(--ps-danger) 45%, var(--ps-line));
    color: var(--ps-ink);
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

export class DpPromptSuggestions extends HTMLElement {
  static get observedAttributes() {
    return ["vote", "layout", "meta", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._suggestions = [];
    this._reasons = DEFAULT_REASONS;
    this._selectedReason = "";
    this._copied = false;
    this._copyTimer = null;
    this._copyText = "";
  }

  connectedCallback() {
    this.render();
  }

  disconnectedCallback() {
    clearTimeout(this._copyTimer);
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get suggestions() {
    return this._suggestions;
  }

  set suggestions(val) {
    this._suggestions = Array.isArray(val)
      ? val.map((item) =>
          typeof item === "string"
            ? { label: item, prompt: item }
            : { label: String(item.label ?? item.prompt ?? ""), prompt: String(item.prompt ?? item.label ?? "") }
        )
      : [];
    if (this.isConnected) this.render();
  }

  get reasons() {
    return this._reasons;
  }

  set reasons(val) {
    if (Array.isArray(val) && val.length) {
      this._reasons = val.map((r) => String(r));
      if (this.isConnected) this.render();
    }
  }

  get copyText() {
    return this._copyText;
  }

  set copyText(val) {
    this._copyText = String(val ?? "");
  }

  setVote(nextVote) {
    const cur = this._vote();
    const target = cur === nextVote ? "none" : nextVote;
    if (target !== "down") this._selectedReason = "";
    this.setAttribute("vote", target);
    this.dispatchEvent(
      new CustomEvent("dp-feedback", {
        bubbles: true,
        composed: true,
        detail: { vote: target, reason: this._selectedReason },
      })
    );
  }

  triggerCopy() {
    if (this._copyText && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(this._copyText).catch(() => {});
    }
    this._copied = true;
    clearTimeout(this._copyTimer);
    this._copyTimer = setTimeout(() => {
      this._copied = false;
      if (this.isConnected) this.render();
    }, 1400);
    this.render();
    this.dispatchEvent(
      new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { action: "copy" } })
    );
  }

  reset() {
    this._selectedReason = "";
    this._copied = false;
    this.setAttribute("vote", "none");
  }

  _vote() {
    const v = (this.getAttribute("vote") || "none").toLowerCase();
    return ["none", "up", "down"].includes(v) ? v : "none";
  }

  render() {
    const vote = this._vote();
    const meta = this.getAttribute("meta") || "";
    const hasChips = this._suggestions.length > 0;

    const chipsHtml = hasChips
      ? `<div class="chips" role="list" aria-label="后续追问建议">
          ${this._suggestions
            .map(
              (s, i) => `
                <button type="button" class="chip" role="listitem" data-suggest="${i}">
                  <span class="chip-txt">${escHtml(s.label)}</span>
                  <svg class="chip-arrow" width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8h9m0 0-3.2-3.2M12.5 8l-3.2 3.2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>`
            )
            .join("")}
        </div>`
      : "";

    const reasonHtml =
      vote === "down"
        ? `<div class="reason-box" role="region" aria-label="反馈原因">
            <div class="reason-head">
              <span>哪里不够理想？（可选）</span>
              ${this._selectedReason ? `<span class="receipt" role="status" aria-live="polite">已记录：${escHtml(this._selectedReason)}</span>` : ""}
            </div>
            <div class="reason-tags">
              ${this._reasons
                .map(
                  (r) =>
                    `<button type="button" class="reason-btn" data-reason="${escHtml(r)}" aria-pressed="${this._selectedReason === r}">${escHtml(r)}</button>`
                )
                .join("")}
            </div>
          </div>`
        : "";

    const copySvg = this._copied
      ? `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.2 2.8 2.8 6.2-6.4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1.6" stroke="currentColor" stroke-width="1.3"/><path d="M10.8 5.2V3.9a1.4 1.4 0 0 0-1.4-1.4H3.9a1.4 1.4 0 0 0-1.4 1.4v5.5a1.4 1.4 0 0 0 1.4 1.4h1.3" stroke="currentColor" stroke-width="1.3"/></svg>`;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap" role="region" aria-label="追问建议与消息操作">
        ${chipsHtml}
        <div class="toolbar" data-solo="${!hasChips}">
          <div class="actions" role="group" aria-label="回答操作">
            <button type="button" class="act-btn" data-action="copy" data-active="${this._copied ? "copied" : ""}">
              ${copySvg}
              <span>${this._copied ? "已复制" : "复制"}</span>
            </button>
            <button type="button" class="act-btn" data-action="retry">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M12.8 7.6A4.8 4.8 0 1 1 11.4 4M12.8 3.6v3.4H9.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>重试</span>
            </button>
            <button type="button" class="act-btn" data-vote="up" aria-pressed="${vote === "up"}" aria-label="有帮助">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5.2 7.2 7.5 2.8a1.2 1.2 0 0 1 2.2.7L9.3 6.2h3.1a1.3 1.3 0 0 1 1.28 1.54l-.72 4.1a1.4 1.4 0 0 1-1.38 1.16H5.2V7.2ZM2.5 7.2h2.7V13H2.5V7.2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
              <span>赞</span>
            </button>
            <button type="button" class="act-btn" data-vote="down" aria-pressed="${vote === "down"}" aria-label="不够好">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10.8 8.8 8.5 13.2a1.2 1.2 0 0 1-2.2-.7l.4-2.7H3.6a1.3 1.3 0 0 1-1.28-1.54l.72-4.1A1.4 1.4 0 0 1 4.42 3h6.38v5.8ZM13.5 8.8h-2.7V3h2.7v5.8Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
              <span>踩</span>
            </button>
          </div>
          ${
            vote === "up"
              ? `<span class="receipt" role="status" aria-live="polite">已标记有帮助</span>`
              : meta
                ? `<span class="meta">${escHtml(meta)}</span>`
                : ""
          }
        </div>
        ${reasonHtml}
      </div>
    `;

    this.shadowRoot.querySelectorAll("[data-suggest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = this._suggestions[Number(btn.dataset.suggest)];
        if (!item) return;
        this.dispatchEvent(
          new CustomEvent("dp-suggest", { bubbles: true, composed: true, detail: item })
        );
      });
    });
    this.shadowRoot.querySelector('[data-action="copy"]')?.addEventListener("click", () => this.triggerCopy());
    this.shadowRoot.querySelector('[data-action="retry"]')?.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { action: "retry" } })
      );
    });
    this.shadowRoot.querySelectorAll("[data-vote]").forEach((btn) => {
      btn.addEventListener("click", () => this.setVote(btn.dataset.vote));
    });
    this.shadowRoot.querySelectorAll("[data-reason]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._selectedReason = btn.dataset.reason;
        this.render();
        this.dispatchEvent(
          new CustomEvent("dp-feedback", {
            bubbles: true,
            composed: true,
            detail: { vote: "down", reason: this._selectedReason },
          })
        );
      });
    });
  }
}

if (!customElements.get("dp-prompt-suggestions")) {
  customElements.define("dp-prompt-suggestions", DpPromptSuggestions);
}
