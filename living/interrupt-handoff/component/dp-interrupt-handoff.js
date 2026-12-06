// Independent zero-dependency Web Component (<dp-interrupt-handoff>) for mid-run AI steering and human takeover.
// Visual reference: affectui.com human-in-the-loop handoff & local ai-assistant-x-bookmarks #15; implemented from scratch with --dp-* theme tokens.

const STYLES = `
:host {
  --ih-bg: var(--dp-surface, #ffffff);
  --ih-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --ih-ink: var(--dp-ink, #17181a);
  --ih-ink-2: var(--dp-ink-2, #3d3d3a);
  --ih-muted: var(--dp-muted, #787874);
  --ih-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --ih-radius: var(--dp-radius, 14px);
  --ih-accent: var(--dp-accent, #2558e8);
  --ih-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.11));
  --ih-success: var(--dp-success, #1f7a4c);
  --ih-success-soft: rgba(31, 122, 76, 0.11);
  --ih-warn: #b45309;
  --ih-warn-soft: rgba(180, 83, 9, 0.12);
  --ih-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --ih-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(500px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--ih-font);
  color: var(--ih-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ih-bg: var(--dp-surface, #1c1d21);
  --ih-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --ih-ink: var(--dp-ink, #f2f2f0);
  --ih-ink-2: var(--dp-ink-2, #c8c8c2);
  --ih-muted: var(--dp-muted, #92928c);
  --ih-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --ih-accent: var(--dp-accent, #5b8cff);
  --ih-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.17));
  --ih-success: var(--dp-success, #4ec283);
  --ih-success-soft: rgba(78, 194, 131, 0.15);
  --ih-warn: #f59e0b;
  --ih-warn-soft: rgba(245, 158, 11, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  background: var(--ih-bg);
  color: var(--ih-ink);
  border: 1px solid var(--ih-line);
  border-radius: var(--ih-radius);
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1);
}

.card[data-state="manual"] {
  border-color: color-mix(in srgb, var(--ih-warn) 42%, var(--ih-line));
}

.card[data-state="resumed"] {
  border-color: color-mix(in srgb, var(--ih-success) 38%, var(--ih-line));
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.status-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  flex: 1 1 180px;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: var(--ih-accent);
  flex-shrink: 0;
}

.card[data-state="running"] .dot,
.card[data-state="resumed"] .dot {
  animation: ih-pulse 1.4s ease-in-out infinite;
}

.card[data-state="redirecting"] .dot {
  background: var(--ih-muted);
}

.card[data-state="manual"] .dot {
  background: var(--ih-warn);
}

.card[data-state="resumed"] .dot {
  background: var(--ih-success);
}

.text-col {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.task-line {
  display: flex;
  align-items: baseline;
  gap: 7px;
  min-width: 0;
  flex-wrap: wrap;
}

.task {
  font-size: 13px;
  font-weight: 600;
  color: var(--ih-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.step {
  font-family: var(--ih-mono);
  font-size: 11px;
  color: var(--ih-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.sub {
  font-size: 11.5px;
  color: var(--ih-muted);
  line-height: 1.4;
}

.controls {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  flex-wrap: wrap;
}

.btn {
  appearance: none;
  border: 1px solid var(--ih-line);
  background: var(--ih-subtle);
  color: var(--ih-ink);
  font-family: var(--ih-font);
  font-size: 12px;
  font-weight: 550;
  line-height: 1;
  padding: 7px 10px;
  border-radius: calc(var(--ih-radius) - 6px);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: background-color 130ms ease-out, border-color 130ms ease-out, color 130ms ease-out, transform 90ms ease-out;
}

.btn:active { transform: scale(0.97); }
.btn:focus-visible,
.input:focus-visible {
  outline: 2px solid var(--ih-accent);
  outline-offset: 2px;
}

.btn-primary {
  background: var(--ih-accent);
  border-color: var(--ih-accent);
  color: #ffffff;
}

.btn-warn {
  background: var(--ih-warn-soft);
  border-color: transparent;
  color: var(--ih-warn);
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.drawer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px;
  border-radius: calc(var(--ih-radius) - 5px);
  background: var(--ih-subtle);
  border: 1px solid var(--ih-line);
  animation: ih-slide 170ms cubic-bezier(0.2, 0, 0, 1);
}

.drawer-manual {
  background: var(--ih-warn-soft);
  border-color: color-mix(in srgb, var(--ih-warn) 28%, transparent);
}

.drawer-resumed {
  background: var(--ih-success-soft);
  border-color: color-mix(in srgb, var(--ih-success) 26%, transparent);
}

.form-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.input {
  flex: 1 1 180px;
  min-width: 0;
  appearance: none;
  border: 1px solid var(--ih-line);
  background: var(--ih-bg);
  color: var(--ih-ink);
  font-family: var(--ih-font);
  font-size: 12.5px;
  padding: 7px 10px;
  border-radius: 8px;
}

.input::placeholder {
  color: var(--ih-muted);
}

.banner-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ih-ink-2);
}

.banner-row strong {
  color: var(--ih-warn);
  font-weight: 600;
}

.drawer-resumed .banner-row {
  color: var(--ih-success);
  font-weight: 550;
}

@keyframes ih-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.76); }
}

@keyframes ih-slide {
  from { opacity: 0; transform: translateY(-3px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (hover: hover) and (pointer: fine) {
  .btn:hover:not(:disabled) {
    background: var(--ih-bg);
    border-color: color-mix(in srgb, var(--ih-accent) 42%, var(--ih-line));
  }
  .btn-primary:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ih-accent) 88%, #000000);
    border-color: var(--ih-accent);
  }
  .btn-warn:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ih-warn) 20%, transparent);
    border-color: transparent;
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

export class DpInterruptHandoff extends HTMLElement {
  static get observedAttributes() {
    return ["state", "task", "step", "context", "receipt", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._draft = "";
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
    const s = (this.getAttribute("state") || "running").toLowerCase();
    return ["running", "redirecting", "manual", "resumed"].includes(s) ? s : "running";
  }

  enterRedirect() {
    this.setAttribute("state", "redirecting");
    this.dispatchEvent(
      new CustomEvent("dp-interrupt", { bubbles: true, composed: true, detail: { mode: "redirect" } })
    );
    requestAnimationFrame(() => this.shadowRoot.querySelector(".input")?.focus());
  }

  takeOver() {
    this.setAttribute("state", "manual");
    this.dispatchEvent(
      new CustomEvent("dp-interrupt", { bubbles: true, composed: true, detail: { mode: "manual" } })
    );
  }

  cancelInterrupt() {
    this._draft = "";
    this.setAttribute("state", "running");
  }

  submitRedirect(instruction) {
    const text = String(instruction ?? this._draft).trim();
    if (!text) return;
    this._draft = "";
    this.setAttribute("receipt", text);
    this.setAttribute("state", "resumed");
    this.dispatchEvent(
      new CustomEvent("dp-redirect", { bubbles: true, composed: true, detail: { instruction: text } })
    );
  }

  returnToAgent(note = "") {
    this.setAttribute("receipt", note || "已交回助手，从停下处继续推进");
    this.setAttribute("state", "resumed");
    this.dispatchEvent(
      new CustomEvent("dp-handoff-return", { bubbles: true, composed: true, detail: { note } })
    );
  }

  _onKeyDown(e) {
    if (e.key === "Escape" && this._state() === "redirecting") {
      e.preventDefault();
      this.cancelInterrupt();
    }
  }

  render() {
    const state = this._state();
    const task = this.getAttribute("task") || "助手正在处理当前步骤";
    const step = this.getAttribute("step") || "";
    const context = this.getAttribute("context") || "已保留停下前的上下文与草稿，不会丢失进度。";
    const receipt = this.getAttribute("receipt") || "";

    const subtitle =
      state === "manual"
        ? "当前页面操作权已交给你，完成后随时交回"
        : state === "redirecting"
          ? "已暂缓下一步动作，输入纠偏意见即可改变方向"
          : state === "resumed"
            ? "已按最新指令继续推进"
            : "运行中可随时插话纠偏或直接接管操作";

    const controlsHtml =
      state === "running" || state === "resumed"
        ? `<div class="controls" role="group" aria-label="介入控制">
            <button type="button" class="btn" data-act="redirect">插话纠偏</button>
            <button type="button" class="btn btn-warn" data-act="manual">手动接管</button>
          </div>`
        : state === "manual"
          ? `<div class="controls">
              <button type="button" class="btn btn-primary" data-act="return">交回助手继续</button>
            </div>`
          : "";

    let drawerHtml = "";
    if (state === "redirecting") {
      drawerHtml = `
        <form class="drawer" data-form="redirect">
          <div class="form-row">
            <input type="text" class="input" placeholder="告诉助手如何调整下一步方向…" value="${escHtml(this._draft)}" aria-label="纠偏指令" />
            <button type="button" class="btn" data-act="cancel">取消</button>
            <button type="submit" class="btn btn-primary" ${this._draft.trim() ? "" : "disabled"}>按新指令续跑</button>
          </div>
        </form>`;
    } else if (state === "manual") {
      drawerHtml = `
        <div class="drawer drawer-manual" role="status" aria-live="polite">
          <div class="banner-row">
            <span><strong>手动接管中</strong> · ${escHtml(context)}</span>
          </div>
        </div>`;
    } else if (state === "resumed" && receipt) {
      drawerHtml = `
        <div class="drawer drawer-resumed" role="status" aria-live="polite">
          <div class="banner-row">
            <span>已按新指令续跑：${escHtml(receipt)}</span>
          </div>
        </div>`;
    }

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="card" data-state="${state}" role="region" aria-label="运行中打断与人工接管条">
        <div class="top">
          <div class="status-left">
            <span class="dot" aria-hidden="true"></span>
            <div class="text-col">
              <div class="task-line">
                <span class="task">${escHtml(task)}</span>
                ${step ? `<span class="step">${escHtml(step)}</span>` : ""}
              </div>
              <span class="sub">${escHtml(subtitle)}</span>
            </div>
          </div>
          ${controlsHtml}
        </div>
        ${drawerHtml}
      </section>
    `;

    this.shadowRoot.querySelector('[data-act="redirect"]')?.addEventListener("click", () => this.enterRedirect());
    this.shadowRoot.querySelector('[data-act="manual"]')?.addEventListener("click", () => this.takeOver());
    this.shadowRoot.querySelector('[data-act="cancel"]')?.addEventListener("click", () => this.cancelInterrupt());
    this.shadowRoot.querySelector('[data-act="return"]')?.addEventListener("click", () => this.returnToAgent());

    const form = this.shadowRoot.querySelector('[data-form="redirect"]');
    const input = this.shadowRoot.querySelector(".input");
    const submitBtn = form?.querySelector('button[type="submit"]');
    input?.addEventListener("input", () => {
      this._draft = input.value;
      if (submitBtn) submitBtn.disabled = !this._draft.trim();
    });
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.submitRedirect(this._draft);
    });
  }
}

if (!customElements.get("dp-interrupt-handoff")) {
  customElements.define("dp-interrupt-handoff", DpInterruptHandoff);
}
