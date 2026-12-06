// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/tooltip.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-tooltip>) with skip-delay toolbar handoff, keyboard shortcut chips & instant focus display.

const STYLES = `
:host {
  --tt-bg: var(--dp-surface, #ffffff);
  --tt-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --tt-ink: var(--dp-ink, #17181a);
  --tt-ink-2: var(--dp-ink-2, #3d3d3a);
  --tt-muted: var(--dp-muted, #787874);
  --tt-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --tt-radius: var(--dp-radius, 12px);
  --tt-accent: var(--dp-accent, #2558e8);
  --tt-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --tt-tip-bg: #17181a;
  --tt-tip-ink: #f7f7f5;
  --tt-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --tt-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tt-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(360px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--tt-font);
  color: var(--tt-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --tt-bg: var(--dp-surface, #1c1d21);
  --tt-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --tt-ink: var(--dp-ink, #f2f2f0);
  --tt-ink-2: var(--dp-ink-2, #c8c8c2);
  --tt-muted: var(--dp-muted, #92928c);
  --tt-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --tt-accent: var(--dp-accent, #5b8cff);
  --tt-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --tt-tip-bg: #f2f2f0;
  --tt-tip-ink: #17181a;
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  position: relative;
  background: var(--tt-bg);
  border: 1px solid var(--tt-line);
  border-radius: var(--tt-radius);
  padding: 46px 16px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.toolbar {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: calc(var(--tt-radius) - 2px);
  background: var(--tt-subtle);
  border: 1px solid var(--tt-line);
}

.tool {
  position: relative;
  appearance: none;
  border: 0;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: transparent;
  color: var(--tt-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms var(--tt-ease), color 140ms var(--tt-ease);
}

.tool[data-active="true"] {
  background: var(--tt-bg);
  color: var(--tt-accent);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.tool:focus-visible {
  outline: 2px solid var(--tt-accent);
  outline-offset: 1px;
}

.bubble {
  position: absolute;
  top: 10px;
  left: 0;
  padding: 5px 9px;
  border-radius: 8px;
  background: var(--tt-tip-bg);
  color: var(--tt-tip-ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.32);
  opacity: 0;
  transform: translate3d(0, 3px, 0) scale(0.96);
  transition: opacity 140ms var(--tt-ease), transform 170ms var(--tt-ease);
}

.bubble.visible {
  opacity: 1;
  transform: translate3d(var(--bx, 0px), 0, 0) scale(1);
}

.kbd {
  font-family: var(--tt-mono);
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(128, 128, 128, 0.24);
  color: inherit;
}

.hint {
  font-size: 11.5px;
  color: var(--tt-muted);
  text-align: center;
}

@media (hover: hover) and (pointer: fine) {
  .tool:hover { background: var(--tt-bg); color: var(--tt-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .bubble, .tool { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .bubble,
:host([reduced-motion]) .tool { transition-duration: 1ms !important; }
`;

export class DpTooltip extends HTMLElement {
  static observedAttributes = ["delay", "open-index", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._items = [];
    this._activeIdx = -1;
    this._timer = null;
    this._lastClosedAt = 0;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="bubble" role="tooltip" aria-hidden="true">
          <span class="b-text"></span>
          <span class="kbd" hidden></span>
        </div>
        <div class="toolbar" role="toolbar" aria-label="快捷工具栏"></div>
        <span class="hint">首个停留延时显现，移到相邻图标零延时切换</span>
      </div>
    `;
    this._cardEl = this.shadowRoot.querySelector(".card");
    this._bubbleEl = this.shadowRoot.querySelector(".bubble");
    this._bText = this.shadowRoot.querySelector(".b-text");
    this._bKbd = this.shadowRoot.querySelector(".kbd");
    this._barEl = this.shadowRoot.querySelector(".toolbar");

    this.shadowRoot.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this._hide(true);
    });
  }

  connectedCallback() {
    const init = this.getAttribute("open-index");
    if (init != null && init !== "") this._activeIdx = Number(init);
    this._render();
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "open-index") {
      this._activeIdx = next != null && next !== "" ? Number(next) : -1;
      this._updateBubble();
    }
  }

  set items(arr) {
    this._items = Array.isArray(arr) ? arr : [];
    this._render();
  }

  _delay() {
    const d = Number(this.getAttribute("delay") ?? 320);
    return Number.isFinite(d) && d >= 0 ? d : 320;
  }

  _show(idx, instant = false) {
    clearTimeout(this._timer);
    const skipWindow = Date.now() - this._lastClosedAt < 320 || this._activeIdx !== -1;
    const waitMs = instant || skipWindow ? 0 : this._delay();
    const openNow = () => {
      this._activeIdx = idx;
      this._updateBubble();
      this.dispatchEvent(new CustomEvent("dp-tooltip-change", { bubbles: true, composed: true, detail: { index: idx, item: this._items[idx] } }));
    };
    if (waitMs === 0) openNow();
    else this._timer = setTimeout(openNow, waitMs);
  }

  _hide(immediate = false) {
    clearTimeout(this._timer);
    if (this._activeIdx !== -1) this._lastClosedAt = Date.now();
    const closeNow = () => {
      this._activeIdx = -1;
      this._updateBubble();
    };
    if (immediate) closeNow();
    else this._timer = setTimeout(closeNow, 90);
  }

  _updateBubble() {
    const btns = [...this._barEl.querySelectorAll(".tool")];
    btns.forEach((b, i) => b.dataset.active = String(i === this._activeIdx));
    const item = this._items[this._activeIdx];
    const btn = btns[this._activeIdx];
    if (!item || !btn) {
      this._bubbleEl.classList.remove("visible");
      this._bubbleEl.setAttribute("aria-hidden", "true");
      return;
    }
    this._bText.textContent = item.label;
    this._bKbd.textContent = item.shortcut || "";
    this._bKbd.hidden = !item.shortcut;
    this._bubbleEl.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => {
      const cr = this._cardEl.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      const bw = this._bubbleEl.offsetWidth;
      const center = br.left - cr.left + br.width / 2 - bw / 2;
      const clamped = Math.max(8, Math.min(center, cr.width - bw - 8));
      this._bubbleEl.style.setProperty("--bx", `${Math.round(clamped)}px`);
      this._bubbleEl.classList.add("visible");
    });
  }

  _render() {
    this._barEl.innerHTML = "";
    this._items.forEach((item, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tool";
      btn.setAttribute("aria-label", item.label);
      btn.innerHTML = item.svg || "";
      btn.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        this._show(i, false);
      });
      btn.addEventListener("pointerleave", (e) => {
        if (e.pointerType === "touch") return;
        this._hide(false);
      });
      btn.addEventListener("focus", () => this._show(i, true));
      btn.addEventListener("blur", () => this._hide(true));
      btn.addEventListener("click", () => {
        this._show(i, true);
        this.dispatchEvent(new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { id: item.id, label: item.label } }));
      });
      this._barEl.appendChild(btn);
    });
    this._updateBubble();
  }
}

if (!customElements.get("dp-tooltip")) {
  customElements.define("dp-tooltip", DpTooltip);
}
