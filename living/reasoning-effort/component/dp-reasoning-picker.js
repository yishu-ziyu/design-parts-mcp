// Ported & adapted from kvnkld/aicss (https://github.com/kvnkld/aicss, ReasoningEffort.tsx, MIT) & vercel/ai-elements (https://github.com/vercel/ai-elements, model-selector.tsx, Apache-2.0)
// Copyright (c) kvnkld/aicss contributors & Copyright 2023 Vercel, Inc. — Licensed under MIT / Apache-2.0
// Modified: rewritten as a zero-dependency native Web Component (<dp-reasoning-picker>) with anchored popover, model switcher, effort stops & keyboard focus return.

const DEFAULT_EFFORTS = [
  { id: "fast", label: "快速", hint: "约 1 秒 · 轻量问答与改写", bars: 1 },
  { id: "balanced", label: "标准", hint: "约 4 秒 · 日常代码与分析", bars: 2 },
  { id: "deep", label: "深度", hint: "约 15 秒 · 多步规划与排错", bars: 3 },
];

const STYLES = `
:host {
  --re-bg: var(--dp-surface, #ffffff);
  --re-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --re-ink: var(--dp-ink, #17181a);
  --re-ink-2: var(--dp-ink-2, #3d3d3a);
  --re-muted: var(--dp-muted, #787874);
  --re-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --re-radius: var(--dp-radius, 12px);
  --re-accent: var(--dp-accent, #2558e8);
  --re-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --re-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --re-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(360px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--re-font);
  color: var(--re-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --re-bg: var(--dp-surface, #1c1d21);
  --re-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --re-ink: var(--dp-ink, #f2f2f0);
  --re-ink-2: var(--dp-ink-2, #c8c8c2);
  --re-muted: var(--dp-muted, #92928c);
  --re-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --re-accent: var(--dp-accent, #5b8cff);
  --re-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.trigger-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.trigger {
  appearance: none;
  border: 1px solid var(--re-line);
  background: var(--re-bg);
  color: var(--re-ink);
  font-family: var(--re-font);
  font-size: 13px;
  font-weight: 550;
  line-height: 1;
  padding: 9px 12px;
  border-radius: var(--re-radius);
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  width: 100%;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: border-color 150ms ease-out, background-color 150ms ease-out, transform 90ms ease-out;
}

:host([variant="bar"]) .trigger {
  width: auto;
  flex: 1 1 150px;
}

.trigger:active { transform: scale(0.985); }
.trigger:focus-visible,
.eff-btn:focus-visible,
.model-opt:focus-visible {
  outline: 2px solid var(--re-accent);
  outline-offset: 2px;
}

.trig-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.model-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sep {
  width: 1px;
  height: 12px;
  background: var(--re-line);
  flex-shrink: 0;
}

.eff-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--re-accent);
  font-weight: 600;
  flex-shrink: 0;
}

.bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 11px;
}

.bars i {
  display: block;
  width: 2.5px;
  border-radius: 2px;
  background: var(--re-line);
  transition: background-color 160ms ease-out;
}

.bars i:nth-child(1) { height: 5px; }
.bars i:nth-child(2) { height: 8px; }
.bars i:nth-child(3) { height: 11px; }
.bars i.on { background: var(--re-accent); }

.chev {
  width: 14px;
  height: 14px;
  color: var(--re-muted);
  flex-shrink: 0;
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
}

:host([open]) .chev {
  transform: rotate(180deg);
}

.inline-eff {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: var(--re-radius);
  background: var(--re-subtle);
  border: 1px solid var(--re-line);
  flex-shrink: 0;
}

.popover {
  width: 100%;
  background: var(--re-bg);
  color: var(--re-ink);
  border: 1px solid var(--re-line);
  border-radius: var(--re-radius);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04);
  transform-origin: top center;
  animation: re-pop 170ms cubic-bezier(0.2, 0, 0, 1);
}

.popover[hidden] { display: none; }

.sec-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--re-muted);
  padding: 0 2px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.speed-hint {
  font-weight: 500;
  color: var(--re-ink-2);
}

.eff-seg {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 3px;
  border-radius: calc(var(--re-radius) - 3px);
  background: var(--re-subtle);
}

.eff-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--re-muted);
  font-family: var(--re-font);
  font-size: 12px;
  font-weight: 550;
  padding: 6px 8px;
  border-radius: calc(var(--re-radius) - 5px);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: background-color 140ms ease-out, color 140ms ease-out, box-shadow 140ms ease-out;
}

.eff-btn[aria-pressed="true"] {
  background: var(--re-bg);
  color: var(--re-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.07);
}

.model-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.model-opt {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--re-ink);
  font-family: var(--re-font);
  padding: 8px 9px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  text-align: left;
  transition: background-color 120ms ease-out;
}

.model-opt[aria-selected="true"] {
  background: var(--re-accent-soft);
}

.opt-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.opt-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--re-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.opt-note {
  font-size: 11px;
  color: var(--re-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.opt-check {
  color: var(--re-accent);
  flex-shrink: 0;
}

.empty-models {
  padding: 10px 6px;
  font-size: 12px;
  color: var(--re-muted);
  text-align: center;
}

@keyframes re-pop {
  from { opacity: 0; transform: translateY(-4px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (hover: hover) and (pointer: fine) {
  .trigger:hover {
    border-color: color-mix(in srgb, var(--re-accent) 40%, var(--re-line));
  }
  .eff-btn:hover { color: var(--re-ink); }
  .model-opt:hover { background: var(--re-subtle); }
  .model-opt[aria-selected="true"]:hover { background: var(--re-accent-soft); }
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

export class DpReasoningPicker extends HTMLElement {
  static get observedAttributes() {
    return ["effort", "model", "open", "variant", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._models = [];
    this._efforts = DEFAULT_EFFORTS;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onDocClick = this._onDocClick.bind(this);
  }

  connectedCallback() {
    this.render();
    this.shadowRoot.addEventListener("keydown", this._onKeyDown);
    document.addEventListener("pointerdown", this._onDocClick);
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener("keydown", this._onKeyDown);
    document.removeEventListener("pointerdown", this._onDocClick);
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get models() {
    return this._models;
  }

  set models(val) {
    this._models = Array.isArray(val)
      ? val.map((m) => ({
          id: String(m.id ?? ""),
          name: String(m.name ?? m.id ?? ""),
          note: String(m.note ?? ""),
        }))
      : [];
    if (!this.getAttribute("model") && this._models.length) {
      this.setAttribute("model", this._models[0].id);
    }
    if (this.isConnected) this.render();
  }

  get efforts() {
    return this._efforts;
  }

  set efforts(val) {
    if (Array.isArray(val) && val.length) {
      this._efforts = val.map((e, idx) => ({
        id: String(e.id ?? idx),
        label: String(e.label ?? e.id ?? ""),
        hint: String(e.hint ?? ""),
        bars: Number(e.bars ?? idx + 1),
      }));
      if (this.isConnected) this.render();
    }
  }

  openMenu() {
    this.setAttribute("open", "");
    requestAnimationFrame(() => {
      const selected = this.shadowRoot.querySelector('.model-opt[aria-selected="true"]') || this.shadowRoot.querySelector(".model-opt");
      selected?.focus();
    });
  }

  closeMenu(returnFocus = false) {
    this.removeAttribute("open");
    if (returnFocus) {
      requestAnimationFrame(() => this.shadowRoot.querySelector(".trigger")?.focus());
    }
  }

  selectModel(id) {
    this.setAttribute("model", id);
    this._emitChange();
    this.closeMenu(true);
  }

  selectEffort(id) {
    this.setAttribute("effort", id);
    this._emitChange();
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent("dp-change", {
        bubbles: true,
        composed: true,
        detail: {
          model: this._currentModel()?.id || this.getAttribute("model") || "",
          effort: this._currentEffort().id,
        },
      })
    );
  }

  _currentEffort() {
    const id = this.getAttribute("effort") || "balanced";
    return this._efforts.find((e) => e.id === id) || this._efforts[1] || this._efforts[0];
  }

  _currentModel() {
    const id = this.getAttribute("model") || "";
    return this._models.find((m) => m.id === id) || this._models[0] || null;
  }

  _onDocClick(e) {
    if (!this.hasAttribute("open")) return;
    if (!e.composedPath().includes(this)) {
      this.closeMenu(false);
    }
  }

  _onKeyDown(e) {
    if (e.key === "Escape" && this.hasAttribute("open")) {
      e.preventDefault();
      this.closeMenu(true);
      return;
    }
    if (!this.hasAttribute("open")) {
      if (e.key === "ArrowDown" && e.composedPath()[0]?.classList?.contains("trigger")) {
        e.preventDefault();
        this.openMenu();
      }
      return;
    }
    const opts = [...this.shadowRoot.querySelectorAll(".model-opt")];
    if (!opts.length) return;
    const active = this.shadowRoot.activeElement;
    const idx = opts.indexOf(active);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      opts[(idx + 1 + opts.length) % opts.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      opts[(idx - 1 + opts.length) % opts.length]?.focus();
    }
  }

  _barsHtml(level) {
    return `<span class="bars" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= level ? "on" : ""}"></i>`).join("")}</span>`;
  }

  render() {
    const isOpen = this.hasAttribute("open");
    const variant = this.getAttribute("variant") === "bar" ? "bar" : "pill";
    const curEff = this._currentEffort();
    const curModel = this._currentModel();
    const modelLabel = curModel ? curModel.name : "选择模型";

    const effortButtons = this._efforts
      .map(
        (e) =>
          `<button type="button" class="eff-btn" data-effort="${escHtml(e.id)}" aria-pressed="${e.id === curEff.id}">${escHtml(e.label)}</button>`
      )
      .join("");

    const modelListHtml = !this._models.length
      ? `<div class="empty-models">未配置模型列表，请通过 models 属性注入。</div>`
      : `<ul class="model-list" role="listbox" aria-label="模型列表">
          ${this._models
            .map((m) => {
              const sel = curModel && m.id === curModel.id;
              return `
                <li>
                  <button type="button" class="model-opt" role="option" data-model="${escHtml(m.id)}" aria-selected="${Boolean(sel)}">
                    <span class="opt-main">
                      <span class="opt-name">${escHtml(m.name)}</span>
                      ${m.note ? `<span class="opt-note">${escHtml(m.note)}</span>` : ""}
                    </span>
                    ${
                      sel
                        ? `<svg class="opt-check" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.2 2.8 2.8 6.2-6.4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`
                        : ""
                    }
                  </button>
                </li>`;
            })
            .join("")}
        </ul>`;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <div class="trigger-row">
          <button type="button" class="trigger" aria-haspopup="listbox" aria-expanded="${isOpen}">
            <span class="trig-left">
              <span class="model-label">${escHtml(modelLabel)}</span>
              ${
                variant === "pill"
                  ? `<span class="sep" aria-hidden="true"></span>
                     <span class="eff-tag">${this._barsHtml(curEff.bars)}<span>${escHtml(curEff.label)}</span></span>`
                  : ""
              }
            </span>
            <svg class="chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          ${variant === "bar" ? `<div class="inline-eff" role="group" aria-label="推理强度">${effortButtons}</div>` : ""}
        </div>

        <div class="popover" ${isOpen ? "" : "hidden"}>
          <div>
            <div class="sec-label">
              <span>推理强度</span>
              <span class="speed-hint" role="status" aria-live="polite">${escHtml(curEff.hint)}</span>
            </div>
            <div class="eff-seg" role="group" aria-label="选择推理强度" style="margin-top:6px;">
              ${effortButtons}
            </div>
          </div>
          <div>
            <div class="sec-label"><span>模型切换</span></div>
            <div style="margin-top:5px;">${modelListHtml}</div>
          </div>
        </div>
      </div>
    `;

    this.shadowRoot.querySelector(".trigger")?.addEventListener("click", () => {
      if (this.hasAttribute("open")) this.closeMenu(true);
      else this.openMenu();
    });
    this.shadowRoot.querySelectorAll("[data-effort]").forEach((btn) => {
      btn.addEventListener("click", () => this.selectEffort(btn.dataset.effort));
    });
    this.shadowRoot.querySelectorAll("[data-model]").forEach((btn) => {
      btn.addEventListener("click", () => this.selectModel(btn.dataset.model));
    });
  }
}

if (!customElements.get("dp-reasoning-picker")) {
  customElements.define("dp-reasoning-picker", DpReasoningPicker);
}
