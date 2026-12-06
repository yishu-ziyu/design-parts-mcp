// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/notification-stack.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-notification-stack>) with 3-layer peeking depth, dismiss slide-out & empty-state restore.

const STYLES = `
:host {
  --ns-bg: var(--dp-surface, #ffffff);
  --ns-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --ns-ink: var(--dp-ink, #17181a);
  --ns-ink-2: var(--dp-ink-2, #3d3d3a);
  --ns-muted: var(--dp-muted, #787874);
  --ns-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --ns-radius: var(--dp-radius, 16px);
  --ns-accent: var(--dp-accent, #2558e8);
  --ns-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --ns-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ns-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ns-shadow: 0 10px 26px -10px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.05);
  display: block;
  width: min(390px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ns-font);
  color: var(--ns-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ns-bg: var(--dp-surface, #1c1d21);
  --ns-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --ns-ink: var(--dp-ink, #f2f2f0);
  --ns-ink-2: var(--dp-ink-2, #c8c8c2);
  --ns-muted: var(--dp-muted, #92928c);
  --ns-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --ns-accent: var(--dp-accent, #5b8cff);
  --ns-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --ns-shadow: 0 14px 32px -10px rgba(0, 0, 0, 0.58);
}

*, *::before, *::after { box-sizing: border-box; }

.stack {
  position: relative;
  min-height: 174px;
  padding-bottom: 26px;
}

.card {
  position: relative;
  width: 100%;
  background: var(--ns-bg);
  border: 1px solid var(--ns-line);
  border-radius: var(--ns-radius);
  box-shadow: var(--ns-shadow);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: transform 280ms var(--ns-ease), opacity 240ms var(--ns-ease);
}

.card.behind {
  position: absolute;
  inset: 0 0 auto 0;
  pointer-events: none;
  user-select: none;
}

.card.d1 {
  transform: translateY(12px) scale(0.96);
  opacity: 0.78;
  z-index: 2;
}

.card.d2 {
  transform: translateY(23px) scale(0.92);
  opacity: 0.52;
  z-index: 1;
}

.card.front {
  position: relative;
  z-index: 3;
}

.card.leaving {
  transform: translateX(36px) scale(0.96);
  opacity: 0;
  pointer-events: none;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.badge-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--ns-accent-soft);
  color: var(--ns-accent);
}

.counter {
  font-size: 11px;
  color: var(--ns-muted);
  font-variant-numeric: tabular-nums;
}

.close {
  appearance: none;
  border: 0;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: transparent;
  color: var(--ns-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.close:focus-visible, .act:focus-visible { outline: 2px solid var(--ns-accent); outline-offset: 1px; }

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ns-ink);
}

.text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ns-ink-2);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
}

.act {
  appearance: none;
  border: 1px solid var(--ns-line);
  background: var(--ns-subtle);
  color: var(--ns-ink);
  font-family: var(--ns-font);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 8px;
  cursor: pointer;
}

.dismiss-txt {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ns-muted);
  font-family: var(--ns-font);
  font-size: 12px;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
}

.empty {
  background: var(--ns-bg);
  border: 1px dashed var(--ns-line);
  border-radius: var(--ns-radius);
  padding: 24px 16px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--ns-muted);
  font-size: 13px;
}

@media (hover: hover) and (pointer: fine) {
  .close:hover, .dismiss-txt:hover { background: var(--ns-subtle); color: var(--ns-ink); }
  .act:hover { border-color: color-mix(in srgb, var(--ns-ink) 26%, var(--ns-line)); }
}

@media (prefers-reduced-motion: reduce) {
  .card { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .card { transition-duration: 1ms !important; }
`;

export class DpNotificationStack extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._all = [];
    this._items = [];
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="stack" aria-live="polite"></div>`;
    this._stackEl = this.shadowRoot.querySelector(".stack");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set notices(arr) {
    this._all = Array.isArray(arr) ? structuredClone(arr) : [];
    this._items = structuredClone(this._all);
    this._render();
  }

  get remaining() { return this._items.length; }

  restore() {
    this._items = structuredClone(this._all);
    this._render();
  }

  dismissFront() {
    if (!this._items.length) return;
    const front = this._stackEl.querySelector(".card.front");
    const removed = this._items[0];
    if (front && !this.hasAttribute("reduced-motion")) {
      front.classList.add("leaving");
      setTimeout(() => {
        this._items.shift();
        this._render();
        this.dispatchEvent(new CustomEvent("dp-dismiss", { bubbles: true, composed: true, detail: { notice: removed, remaining: this._items.length } }));
      }, 210);
    } else {
      this._items.shift();
      this._render();
      this.dispatchEvent(new CustomEvent("dp-dismiss", { bubbles: true, composed: true, detail: { notice: removed, remaining: this._items.length } }));
    }
  }

  _render() {
    this._stackEl.innerHTML = "";
    if (!this._items.length) {
      const box = document.createElement("div");
      box.className = "empty";
      box.setAttribute("part", "surface");
      box.innerHTML = `<span>全部通知已处理完毕</span><button class="act" type="button">重置通知栈</button>`;
      box.querySelector(".act").addEventListener("click", () => this.restore());
      this._stackEl.appendChild(box);
      return;
    }

    const visible = this._items.slice(0, 3);
    // Render back-to-front so depth 2 & 1 sit cleanly behind front card
    for (let i = visible.length - 1; i >= 0; i--) {
      const n = visible[i];
      const card = document.createElement("article");
      card.className = i === 0 ? "card front" : `card behind d${i}`;
      if (i === 0) card.setAttribute("part", "surface");
      if (i > 0) card.setAttribute("aria-hidden", "true");
      card.innerHTML = `
        <div class="top">
          <div class="badge-row">
            <span class="badge"></span>
            <span class="counter"></span>
          </div>
          <button class="close" type="button" aria-label="忽略此通知">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>
          </button>
        </div>
        <h4 class="title"></h4>
        <p class="text"></p>
        <div class="foot">
          <button class="act" type="button"></button>
          <button class="dismiss-txt" type="button">知道了</button>
        </div>
      `;
      card.querySelector(".badge").textContent = n.badge || "通知";
      card.querySelector(".counter").textContent = `${this._all.length - this._items.length + 1} / ${this._all.length}`;
      card.querySelector(".title").textContent = n.title;
      card.querySelector(".text").textContent = n.text;
      const actBtn = card.querySelector(".act");
      if (n.actionLabel) {
        actBtn.textContent = n.actionLabel;
        actBtn.addEventListener("click", () => {
          this.dispatchEvent(new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { notice: n } }));
          this.dismissFront();
        });
      } else {
        actBtn.hidden = true;
      }
      if (i > 0) {
        card.setAttribute("aria-hidden", "true");
        card.querySelectorAll("button").forEach((b) => { b.tabIndex = -1; b.disabled = true; });
      }
      if (i === 0) {
        card.querySelector(".close").addEventListener("click", () => this.dismissFront());
        card.querySelector(".dismiss-txt").addEventListener("click", () => this.dismissFront());
      }
      this._stackEl.appendChild(card);
    }
  }
}

if (!customElements.get("dp-notification-stack")) {
  customElements.define("dp-notification-stack", DpNotificationStack);
}
