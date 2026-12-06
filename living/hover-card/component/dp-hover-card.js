// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/hover-card.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-hover-card>) with intentional open delay, pointer-bridge grace delay & keyboard focus support.

const STYLES = `
:host {
  --hc-bg: var(--dp-surface, #ffffff);
  --hc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --hc-ink: var(--dp-ink, #17181a);
  --hc-ink-2: var(--dp-ink-2, #3d3d3a);
  --hc-muted: var(--dp-muted, #787874);
  --hc-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --hc-radius: var(--dp-radius, 14px);
  --hc-accent: var(--dp-accent, #2558e8);
  --hc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --hc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --hc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --hc-shadow: 0 12px 32px -8px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.06);
  display: block;
  width: min(360px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--hc-font);
  color: var(--hc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --hc-bg: var(--dp-surface, #1c1d21);
  --hc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --hc-ink: var(--dp-ink, #f2f2f0);
  --hc-ink-2: var(--dp-ink-2, #c8c8c2);
  --hc-muted: var(--dp-muted, #92928c);
  --hc-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --hc-accent: var(--dp-accent, #5b8cff);
  --hc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --hc-shadow: 0 16px 38px -8px rgba(0, 0, 0, 0.6);
}

*, *::before, *::after { box-sizing: border-box; }

.stage-box {
  background: var(--hc-bg);
  border: 1px solid var(--hc-line);
  border-radius: var(--hc-radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sentence {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--hc-ink-2);
}

.trigger {
  appearance: none;
  border: 0;
  background: var(--hc-accent-soft);
  color: var(--hc-accent);
  font-family: var(--hc-font);
  font-size: 13px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  vertical-align: baseline;
  transition: background-color 140ms var(--hc-ease);
}

.trigger:focus-visible {
  outline: 2px solid var(--hc-accent);
  outline-offset: 2px;
}

.anchor {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card {
  width: 100%;
  background: var(--hc-bg);
  border: 1px solid var(--hc-line);
  border-radius: calc(var(--hc-radius) - 2px);
  box-shadow: var(--hc-shadow);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: hc-in 190ms var(--hc-ease) both;
}

.card[hidden] { display: none; }

.card-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--hc-accent-soft);
  color: var(--hc-accent);
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--hc-ink);
}

.sub {
  font-size: 12px;
  color: var(--hc-muted);
}

.bio {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--hc-ink-2);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--hc-line);
  font-size: 12px;
  color: var(--hc-muted);
  font-variant-numeric: tabular-nums;
}

.stats strong {
  color: var(--hc-ink);
  font-weight: 600;
  margin-right: 3px;
}

.hint {
  font-size: 11.5px;
  color: var(--hc-muted);
}

@media (hover: hover) and (pointer: fine) {
  .trigger:hover {
    background: color-mix(in srgb, var(--hc-accent) 22%, transparent);
  }
}

@keyframes hc-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .card, .trigger { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .card,
:host([reduced-motion]) .trigger {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

export class DpHoverCard extends HTMLElement {
  static observedAttributes = ["open", "open-delay", "close-delay", "trigger-label", "prefix-text", "suffix-text", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = false;
    this._timer = null;
    this._card = { initials: "HC", title: "", subtitle: "", description: "", stats: [] };
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="stage-box" part="surface">
        <div class="anchor">
          <p class="sentence">
            <span class="pre"></span>
            <button class="trigger" type="button" aria-expanded="false"></button>
            <span class="suf"></span>
          </p>
          <div class="card" role="dialog" hidden>
            <div class="card-head">
              <span class="avatar"></span>
              <div class="meta">
                <span class="name"></span>
                <span class="sub"></span>
              </div>
            </div>
            <p class="bio"></p>
            <div class="stats"></div>
          </div>
        </div>
        <div class="hint">指针停留后展开，移入卡片保持打开，按 Esc 收起</div>
      </div>
    `;
    this._preEl = this.shadowRoot.querySelector(".pre");
    this._sufEl = this.shadowRoot.querySelector(".suf");
    this._trigEl = this.shadowRoot.querySelector(".trigger");
    this._cardEl = this.shadowRoot.querySelector(".card");
    this._avEl = this.shadowRoot.querySelector(".avatar");
    this._nameEl = this.shadowRoot.querySelector(".name");
    this._subEl = this.shadowRoot.querySelector(".sub");
    this._bioEl = this.shadowRoot.querySelector(".bio");
    this._statsEl = this.shadowRoot.querySelector(".stats");

    const scheduleOpen = () => {
      if (this.hasAttribute("disabled")) return;
      clearTimeout(this._timer);
      const delay = Number(this.getAttribute("open-delay") ?? 320);
      this._timer = setTimeout(() => this._setOpen(true), Math.max(0, delay));
    };
    const scheduleClose = () => {
      if (this.hasAttribute("open")) return;
      clearTimeout(this._timer);
      const delay = Number(this.getAttribute("close-delay") ?? 260);
      this._timer = setTimeout(() => this._setOpen(false), Math.max(0, delay));
    };
    const keepOpen = () => clearTimeout(this._timer);

    this._trigEl.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      scheduleOpen();
    });
    this._trigEl.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      scheduleClose();
    });
    this._trigEl.addEventListener("focus", scheduleOpen);
    this._trigEl.addEventListener("blur", scheduleClose);
    this._trigEl.addEventListener("click", () => {
      if (this.hasAttribute("disabled")) return;
      this._setOpen(!this._open);
    });
    this._cardEl.addEventListener("pointerenter", keepOpen);
    this._cardEl.addEventListener("pointerleave", scheduleClose);
    this.shadowRoot.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this._open) {
        this._setOpen(false);
        this._trigEl.focus();
      }
    });
  }

  connectedCallback() {
    if (this.hasAttribute("open")) this._open = true;
    this._render();
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
  }

  attributeChangedCallback(name) {
    if (name === "open") this._open = this.hasAttribute("open");
    this._render();
  }

  set cardData(d) {
    if (d && typeof d === "object") this._card = d;
    this._render();
  }

  _setOpen(next) {
    if (this._open === next) return;
    this._open = next;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-open-change", { bubbles: true, composed: true, detail: { open: next } }));
  }

  _render() {
    this._preEl.textContent = this.getAttribute("prefix-text") ?? "将指针停留在 ";
    this._trigEl.textContent = this.getAttribute("trigger-label") || "目标实体";
    this._sufEl.textContent = this.getAttribute("suffix-text") ?? " 上查看关联详情。";
    this._trigEl.setAttribute("aria-expanded", String(this._open));
    this._cardEl.hidden = !this._open;

    this._avEl.textContent = this._card.initials || "HC";
    this._nameEl.textContent = this._card.title || "实体摘要";
    this._subEl.textContent = this._card.subtitle || "";
    this._bioEl.textContent = this._card.description || "";
    this._statsEl.innerHTML = "";
    for (const st of this._card.stats || []) {
      const span = document.createElement("span");
      span.innerHTML = `<strong></strong><span></span>`;
      span.querySelector("strong").textContent = st.value;
      span.querySelector("span").textContent = st.label;
      this._statsEl.appendChild(span);
    }
    this._statsEl.hidden = !(this._card.stats && this._card.stats.length);
  }
}

if (!customElements.get("dp-hover-card")) {
  customElements.define("dp-hover-card", DpHoverCard);
}
