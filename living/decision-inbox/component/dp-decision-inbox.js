// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/decision-inbox.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-decision-inbox>) with two quick answers per row, brief confirmation & smooth row fold.

const STYLES = `
:host {
  --di-bg: var(--dp-surface, #ffffff);
  --di-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --di-ink: var(--dp-ink, #17181a);
  --di-ink-2: var(--dp-ink-2, #3d3d3a);
  --di-muted: var(--dp-muted, #787874);
  --di-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --di-radius: var(--dp-radius, 14px);
  --di-accent: var(--dp-accent, #2558e8);
  --di-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --di-warn: #d97706;
  --di-good: var(--dp-success, #1f7a4c);
  --di-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --di-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  display: block;
  width: min(400px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--di-font);
  color: var(--di-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --di-bg: var(--dp-surface, #1c1d21);
  --di-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --di-ink: var(--dp-ink, #f2f2f0);
  --di-ink-2: var(--dp-ink-2, #c8c8c2);
  --di-muted: var(--dp-muted, #92928c);
  --di-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --di-accent: var(--dp-accent, #5b8cff);
  --di-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --di-warn: #fbbf24;
  --di-good: var(--dp-success, #4ec283);
}

*, *::before, *::after { box-sizing: border-box; }

.tray {
  background: var(--di-subtle);
  border: 1px solid var(--di-line);
  border-radius: var(--di-radius);
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 9px 3px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--di-ink-2);
}

.h-left { display: inline-flex; align-items: center; gap: 6px; }
.h-ico.warn { color: var(--di-warn); }
.h-ico.good { color: var(--di-good); }

.reset-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--di-accent);
  font-family: var(--di-font);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}

.card {
  background: var(--di-bg);
  border: 1px solid var(--di-line);
  border-radius: calc(var(--di-radius) - 4px);
  overflow: hidden;
}

.item {
  padding: 12px 14px;
  border-bottom: 1px solid var(--di-line);
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: opacity 220ms var(--di-ease);
}

.item:last-child { border-bottom: 0; }
.item.folded { padding: 9px 14px; }
.item.leaving { opacity: 0.35; }

.title-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  text-align: left;
  font-family: var(--di-font);
  font-size: 13px;
  font-weight: 500;
  color: var(--di-muted);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--di-ink);
}

.detail {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--di-muted);
}

.actions {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-top: 3px;
}

.btn {
  appearance: none;
  border: 1px solid var(--di-line);
  background: var(--di-bg);
  color: var(--di-ink);
  font-family: var(--di-font);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 11px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 140ms var(--di-ease), transform 120ms var(--di-ease);
}

.btn:active { transform: scale(0.97); }
.btn.primary {
  background: var(--di-ink);
  border-color: var(--di-ink);
  color: var(--di-bg);
  font-weight: 600;
}

.done-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--di-good);
}

.empty {
  margin: 0;
  padding: 20px 14px;
  text-align: center;
  font-size: 12.5px;
  color: var(--di-muted);
}

@media (hover: hover) and (pointer: fine) {
  .btn:not(.primary):hover { background: var(--di-subtle); }
  .title-btn:hover { color: var(--di-ink); }
  .reset-btn:hover { background: var(--di-accent-soft); }
}

@media (prefers-reduced-motion: reduce) {
  .item, .btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .item,
:host([reduced-motion]) .btn { transition-duration: 1ms !important; }
`;

export class DpDecisionInbox extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._source = [];
    this._items = [];
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="tray">
        <div class="head" aria-live="polite">
          <span class="h-left"><span class="h-ico"></span><span class="h-txt"></span></span>
          <button class="reset-btn" type="button" hidden>重置演示</button>
        </div>
        <div class="card" part="surface"></div>
      </div>
    `;
    this._icoEl = this.shadowRoot.querySelector(".h-ico");
    this._txtEl = this.shadowRoot.querySelector(".h-txt");
    this._resetBtn = this.shadowRoot.querySelector(".reset-btn");
    this._cardEl = this.shadowRoot.querySelector(".card");
    this._resetBtn.addEventListener("click", () => this.reset());
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set decisions(arr) {
    this._source = Array.isArray(arr) ? structuredClone(arr) : [];
    this.reset();
  }

  get openCount() {
    return this._items.filter((x) => !x.answered).length;
  }

  reset() {
    this._items = this._source.map((d) => ({ ...structuredClone(d), open: !d.collapsed, answered: null, gone: false }));
    this._render();
  }

  decide(id, choice) {
    const target = this._items.find((x) => x.id === id);
    if (!target || target.answered) return;
    target.answered = choice === "primary" ? target.primary : target.secondary;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-decide", { bubbles: true, composed: true, detail: { id, answer: choice, label: target.answered } }));
    const delay = this.hasAttribute("reduced-motion") ? 120 : 650;
    setTimeout(() => {
      target.gone = true;
      const nextFolded = this._items.find((x) => !x.gone && !x.open && !x.answered);
      if (nextFolded) nextFolded.open = true;
      this._render();
    }, delay);
  }

  _render() {
    const openCnt = this.openCount;
    this._icoEl.className = "h-ico " + (openCnt > 0 ? "warn" : "good");
    this._icoEl.innerHTML = openCnt > 0
      ? `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M6.7 2.3a1.5 1.5 0 0 1 2.6 0l5.4 9.4A1.5 1.5 0 0 1 13.4 14H2.6a1.5 1.5 0 0 1-1.3-2.3Z"/><path d="M8 5.6v3.6" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11.4" r="0.85" fill="#fff"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M5.5 8.2l1.8 1.8 3.4-3.6"/></svg>`;
    this._txtEl.textContent = openCnt > 0 ? `${openCnt} 项待你拍板` : "全部待决项已清空";
    this._resetBtn.hidden = openCnt === this._source.length;

    const visible = this._items.filter((x) => !x.gone);
    this._cardEl.innerHTML = "";
    if (!visible.length) {
      this._cardEl.innerHTML = `<p class="empty">当前没有等待确认的事项，新请求会自动出现在这里。</p>`;
      return;
    }

    for (const d of visible) {
      const row = document.createElement("div");
      row.className = "item" + (!d.open ? " folded" : "") + (d.answered ? " leaving" : "");
      if (!d.open) {
        const tb = document.createElement("button");
        tb.type = "button";
        tb.className = "title-btn";
        tb.textContent = `▸ ${d.title}`;
        tb.addEventListener("click", () => { d.open = true; this._render(); });
        row.appendChild(tb);
      } else {
        row.innerHTML = `<p class="title"></p>${d.detail ? `<p class="detail"></p>` : ""}<div class="actions"></div>`;
        row.querySelector(".title").textContent = d.title;
        if (d.detail) row.querySelector(".detail").textContent = d.detail;
        const act = row.querySelector(".actions");
        if (d.answered) {
          act.innerHTML = `<span class="done-pill" role="status"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg><span></span></span>`;
          act.querySelector("span span").textContent = `已选：${d.answered}`;
        } else {
          const p = document.createElement("button");
          p.type = "button"; p.className = "btn primary"; p.textContent = d.primary;
          p.addEventListener("click", () => this.decide(d.id, "primary"));
          const s = document.createElement("button");
          s.type = "button"; s.className = "btn"; s.textContent = d.secondary;
          s.addEventListener("click", () => this.decide(d.id, "secondary"));
          act.append(p, s);
        }
      }
      this._cardEl.appendChild(row);
    }
  }
}

if (!customElements.get("dp-decision-inbox")) {
  customElements.define("dp-decision-inbox", DpDecisionInbox);
}
