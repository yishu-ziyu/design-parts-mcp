// Independent zero-dependency Web Component (<dp-ambient-summon>) for unobtrusive ambient AI edge-pill summoning.
// Visual reference: local ai-assistant-x-bookmarks #4 (Inspora capsule) & #14/#15 (edge-pill unobtrusive summon); built from scratch with --dp-* tokens.

const STYLES = `
:host {
  --as-bg: var(--dp-surface, #ffffff);
  --as-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --as-ink: var(--dp-ink, #17181a);
  --as-ink-2: var(--dp-ink-2, #3d3d3a);
  --as-muted: var(--dp-muted, #787874);
  --as-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --as-radius: var(--dp-radius, 16px);
  --as-accent: var(--dp-accent, #2558e8);
  --as-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.11));
  --as-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --as-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: inline-block;
  width: min(340px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--as-font);
  color: var(--as-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --as-bg: var(--dp-surface, #1c1d21);
  --as-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --as-ink: var(--dp-ink, #f2f2f0);
  --as-ink-2: var(--dp-ink-2, #c8c8c2);
  --as-muted: var(--dp-muted, #92928c);
  --as-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --as-accent: var(--dp-accent, #5b8cff);
  --as-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.17));
}

*, *::before, *::after { box-sizing: border-box; }

.shell {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

:host([dock="bottom"]) .shell {
  align-items: center;
}

.pill {
  max-width: 100%;
  background: var(--as-bg);
  color: var(--as-ink);
  border: 1px solid var(--as-line);
  border-radius: 999px;
  padding: 6px 8px 6px 12px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: border-color 160ms ease-out, box-shadow 160ms ease-out;
}

.pill[data-state="suggesting"] {
  border-color: color-mix(in srgb, var(--as-accent) 36%, var(--as-line));
}

.edge-bar {
  width: 3px;
  height: 16px;
  border-radius: 999px;
  background: var(--as-accent);
  flex-shrink: 0;
  animation: as-breathe 2.4s ease-in-out infinite;
}

.pill-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--as-ink);
  font-family: var(--as-font);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1.3;
  padding: 3px 2px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  min-width: 0;
  text-align: left;
}

.pill-btn:focus-visible,
.mini-btn:focus-visible,
.act-row:focus-visible,
.close-btn:focus-visible {
  outline: 2px solid var(--as-accent);
  outline-offset: 2px;
}

.pill-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kbd {
  font-family: var(--as-mono);
  font-size: 10.5px;
  line-height: 1;
  padding: 3px 5px;
  border-radius: 5px;
  background: var(--as-subtle);
  color: var(--as-muted);
  border: 1px solid var(--as-line);
  flex-shrink: 0;
}

.mini-btn {
  appearance: none;
  border: 0;
  background: var(--as-subtle);
  color: var(--as-muted);
  font-family: var(--as-font);
  font-size: 11px;
  font-weight: 550;
  line-height: 1;
  padding: 5px 8px;
  border-radius: 999px;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 130ms ease-out, color 130ms ease-out;
}

.mini-btn.is-accent {
  background: var(--as-accent-soft);
  color: var(--as-accent);
}

.panel {
  width: 100%;
  background: var(--as-bg);
  color: var(--as-ink);
  border: 1px solid var(--as-line);
  border-radius: var(--as-radius);
  overflow: hidden;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.09), 0 2px 6px rgba(0, 0, 0, 0.04);
  transform-origin: bottom right;
  animation: as-open 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

:host([dock="bottom"]) .panel {
  transform-origin: bottom center;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 13px;
  background: var(--as-subtle);
  border-bottom: 1px solid var(--as-line);
}

.panel-status {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.last-step {
  font-size: 11px;
  color: var(--as-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.now-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--as-ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.close-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--as-muted);
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.act-list {
  margin: 0;
  padding: 6px;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.act-row {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--as-ink);
  font-family: var(--as-font);
  padding: 8px 9px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  text-align: left;
  transition: background-color 130ms ease-out, transform 90ms ease-out;
}

.act-row:active { transform: scale(0.985); }

.act-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.act-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--as-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.act-hint {
  font-size: 11px;
  color: var(--as-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty {
  padding: 16px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--as-muted);
}

.panel-foot {
  padding: 7px 13px;
  border-top: 1px solid var(--as-line);
  font-size: 11px;
  color: var(--as-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

@keyframes as-breathe {
  0%, 100% { opacity: 0.95; }
  50% { opacity: 0.35; }
}

@keyframes as-open {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (hover: hover) and (pointer: fine) {
  .pill:hover {
    border-color: color-mix(in srgb, var(--as-accent) 40%, var(--as-line));
  }
  .mini-btn:hover { color: var(--as-ink); }
  .mini-btn.is-accent:hover { background: color-mix(in srgb, var(--as-accent) 18%, transparent); }
  .act-row:hover { background: var(--as-subtle); }
  .close-btn:hover { background: var(--as-bg); color: var(--as-ink); }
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

export class DpAmbientSummon extends HTMLElement {
  static get observedAttributes() {
    return ["state", "dock", "status-text", "last-result", "suggestion", "shortcut", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._actions = [];
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onDocPointer = this._onDocPointer.bind(this);
  }

  connectedCallback() {
    this.render();
    this.shadowRoot.addEventListener("keydown", this._onKeyDown);
    document.addEventListener("pointerdown", this._onDocPointer);
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener("keydown", this._onKeyDown);
    document.removeEventListener("pointerdown", this._onDocPointer);
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get actions() {
    return this._actions;
  }

  set actions(val) {
    this._actions = Array.isArray(val)
      ? val.map((a, i) => ({
          id: String(a.id ?? `act-${i}`),
          label: String(a.label ?? ""),
          hint: String(a.hint ?? ""),
          shortcut: String(a.shortcut ?? ""),
        }))
      : [];
    if (this.isConnected) this.render();
  }

  openPanel() {
    this.setAttribute("state", "open");
    this.dispatchEvent(new CustomEvent("dp-summon-open", { bubbles: true, composed: true }));
    requestAnimationFrame(() => this.shadowRoot.querySelector(".act-row")?.focus());
  }

  dockPill(returnFocus = false) {
    this.setAttribute("state", "docked");
    this.dispatchEvent(new CustomEvent("dp-summon-close", { bubbles: true, composed: true }));
    if (returnFocus) {
      requestAnimationFrame(() => this.shadowRoot.querySelector(".pill-btn")?.focus());
    }
  }

  dismissSuggestion() {
    this.setAttribute("state", "docked");
    this.dispatchEvent(new CustomEvent("dp-summon-dismiss", { bubbles: true, composed: true }));
  }

  _state() {
    const s = (this.getAttribute("state") || "suggesting").toLowerCase();
    return ["docked", "suggesting", "open"].includes(s) ? s : "suggesting";
  }

  _onKeyDown(e) {
    if (e.key === "Escape" && this._state() === "open") {
      e.preventDefault();
      this.dockPill(true);
    }
  }

  _onDocPointer(e) {
    if (this._state() !== "open") return;
    if (!e.composedPath().includes(this)) {
      this.dockPill(false);
    }
  }

  render() {
    const state = this._state();
    const statusText = this.getAttribute("status-text") || "助手就绪";
    const lastResult = this.getAttribute("last-result") || "";
    const suggestion = this.getAttribute("suggestion") || "";
    const shortcut = this.getAttribute("shortcut") || "⌘K";

    let contentHtml = "";
    if (state === "open") {
      const listHtml = !this._actions.length
        ? `<div class="empty">暂未配置快捷动作，请通过 actions 属性注入。</div>`
        : `<ul class="act-list" role="menu" aria-label="快捷动作">
            ${this._actions
              .map(
                (a) => `
                  <li role="none">
                    <button type="button" class="act-row" role="menuitem" data-act-id="${escHtml(a.id)}">
                      <span class="act-main">
                        <span class="act-label">${escHtml(a.label)}</span>
                        ${a.hint ? `<span class="act-hint">${escHtml(a.hint)}</span>` : ""}
                      </span>
                      ${a.shortcut ? `<span class="kbd">${escHtml(a.shortcut)}</span>` : ""}
                    </button>
                  </li>`
              )
              .join("")}
          </ul>`;

      contentHtml = `
        <section class="panel" role="dialog" aria-label="快捷唤起面板">
          <div class="panel-head">
            <div class="panel-status">
              ${lastResult ? `<span class="last-step">已完成 · ${escHtml(lastResult)}</span>` : ""}
              <span class="now-title"><span class="edge-bar" style="height:12px" aria-hidden="true"></span>${escHtml(statusText)}</span>
            </div>
            <button type="button" class="close-btn" data-action="close" aria-label="收起回贴边胶囊">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
          </div>
          ${listHtml}
          <div class="panel-foot">
            <span>按 Esc 或点外部收回归位</span>
            <span class="kbd">${escHtml(shortcut)}</span>
          </div>
        </section>`;
    } else if (state === "suggesting" && suggestion) {
      contentHtml = `
        <div class="pill" data-state="suggesting" role="region" aria-label="贴边待命建议">
          <span class="edge-bar" aria-hidden="true"></span>
          <button type="button" class="pill-btn" data-action="open" aria-expanded="false">
            <span class="pill-text">${escHtml(suggestion)}</span>
          </button>
          <button type="button" class="mini-btn is-accent" data-action="open">展开</button>
          <button type="button" class="mini-btn" data-action="dismiss" aria-label="忽略建议">忽略</button>
        </div>`;
    } else {
      contentHtml = `
        <div class="pill" data-state="docked" role="region" aria-label="贴边待命胶囊">
          <span class="edge-bar" aria-hidden="true"></span>
          <button type="button" class="pill-btn" data-action="open" aria-expanded="false">
            <span class="pill-text">${escHtml(statusText)}</span>
            <span class="kbd">${escHtml(shortcut)}</span>
          </button>
        </div>`;
    }

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">${contentHtml}</div>
    `;

    this.shadowRoot.querySelectorAll('[data-action="open"]').forEach((el) => {
      el.addEventListener("click", () => this.openPanel());
    });
    this.shadowRoot.querySelector('[data-action="close"]')?.addEventListener("click", () => this.dockPill(true));
    this.shadowRoot.querySelector('[data-action="dismiss"]')?.addEventListener("click", () => this.dismissSuggestion());
    this.shadowRoot.querySelectorAll("[data-act-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hit = this._actions.find((a) => a.id === btn.dataset.actId);
        if (!hit) return;
        this.dispatchEvent(
          new CustomEvent("dp-summon-action", { bubbles: true, composed: true, detail: { ...hit } })
        );
        this.dockPill(true);
      });
    });
  }
}

if (!customElements.get("dp-ambient-summon")) {
  customElements.define("dp-ambient-summon", DpAmbientSummon);
}
