// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/pagination.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-pagination>) with fixed-slot tabular numbers, ellipsis folding & rows-per-page selector.

const STYLES = `
:host {
  --pg-bg: var(--dp-surface, #ffffff);
  --pg-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --pg-ink: var(--dp-ink, #17181a);
  --pg-ink-2: var(--dp-ink-2, #3d3d3a);
  --pg-muted: var(--dp-muted, #787874);
  --pg-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --pg-radius: var(--dp-radius, 12px);
  --pg-accent: var(--dp-accent, #2558e8);
  --pg-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --pg-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --pg-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --pg-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(560px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--pg-font);
  color: var(--pg-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --pg-bg: var(--dp-surface, #1c1d21);
  --pg-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --pg-ink: var(--dp-ink, #f2f2f0);
  --pg-ink-2: var(--dp-ink-2, #c8c8c2);
  --pg-muted: var(--dp-muted, #92928c);
  --pg-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --pg-accent: var(--dp-accent, #5b8cff);
  --pg-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
}

*, *::before, *::after { box-sizing: border-box; }

.bar {
  background: var(--pg-bg);
  border: 1px solid var(--pg-line);
  border-radius: var(--pg-radius);
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.range {
  font-size: 12.5px;
  color: var(--pg-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.range strong { color: var(--pg-ink); font-weight: 600; }

.nav {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.pg-btn {
  appearance: none;
  border: 1px solid transparent;
  min-width: 30px;
  height: 30px;
  padding: 0 6px;
  border-radius: 8px;
  background: transparent;
  color: var(--pg-ink-2);
  font-family: var(--pg-mono);
  font-size: 12.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms var(--pg-ease), color 140ms var(--pg-ease), border-color 140ms var(--pg-ease);
}

.pg-btn[aria-current="page"] {
  background: var(--pg-accent);
  color: #ffffff;
  font-weight: 600;
}

.pg-btn:disabled {
  opacity: 0.34;
  cursor: not-allowed;
}

.pg-btn:focus-visible {
  outline: 2px solid var(--pg-accent);
  outline-offset: 1px;
}

.dots {
  width: 24px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--pg-muted);
  font-size: 12px;
  user-select: none;
}

.size-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--pg-muted);
}

.size-sel {
  border: 1px solid var(--pg-line);
  background: var(--pg-subtle);
  color: var(--pg-ink);
  font-family: var(--pg-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  border-radius: 7px;
  padding: 4px 7px;
  cursor: pointer;
}

.size-sel:focus-visible {
  outline: 2px solid var(--pg-accent);
  outline-offset: 1px;
}

@media (hover: hover) and (pointer: fine) {
  .pg-btn:not(:disabled):not([aria-current="page"]):hover {
    background: var(--pg-subtle);
    color: var(--pg-ink);
  }
}

.pages {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

/* Narrow viewports (366px mobile): collapse page numbers to compact prev/page/next cleanly */
@media (max-width: 460px) {
  .pages { display: none; }
  .compact-readout { display: inline-flex; }
}

.compact-readout {
  display: none;
  font-family: var(--pg-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--pg-ink-2);
  padding: 0 6px;
  white-space: nowrap;
}

:host([compact]) .pages { display: none; }
:host([compact]) .compact-readout { display: inline-flex; }

@media (prefers-reduced-motion: reduce) {
  .pg-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .pg-btn { transition-duration: 1ms !important; }
`;

function computeSlots(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "…", totalPages];
  if (page >= totalPages - 3) return [1, "…", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, "…", page - 1, page, page + 1, "…", totalPages];
}

export class DpPagination extends HTMLElement {
  static observedAttributes = ["page", "total", "page-size", "compact", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._pageSizes = [10, 20, 50, 100];
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <nav class="bar" part="surface" aria-label="分页导航">
        <span class="range"></span>
        <div class="nav">
          <button class="pg-btn prev" type="button" aria-label="上一页">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 3.5L5.5 8 10 12.5"/></svg>
          </button>
          <span class="pages"></span>
          <span class="compact-readout"></span>
          <button class="pg-btn next" type="button" aria-label="下一页">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg>
          </button>
        </div>
        <label class="size-wrap">
          <span>每页</span>
          <select class="size-sel" aria-label="每页显示条数"></select>
        </label>
      </nav>
    `;
    this._rangeEl = this.shadowRoot.querySelector(".range");
    this._prevBtn = this.shadowRoot.querySelector(".prev");
    this._nextBtn = this.shadowRoot.querySelector(".next");
    this._pagesEl = this.shadowRoot.querySelector(".pages");
    this._compactEl = this.shadowRoot.querySelector(".compact-readout");
    this._sizeSel = this.shadowRoot.querySelector(".size-sel");

    this._prevBtn.addEventListener("click", () => this._go(this._page() - 1));
    this._nextBtn.addEventListener("click", () => this._go(this._page() + 1));
    this._sizeSel.addEventListener("change", () => {
      const firstRow = (this._page() - 1) * this._pageSize();
      const nextSize = Number(this._sizeSel.value);
      const nextPage = Math.floor(firstRow / nextSize) + 1;
      this.setAttribute("page-size", String(nextSize));
      this.setAttribute("page", String(nextPage));
      this.dispatchEvent(new CustomEvent("dp-page-size-change", { bubbles: true, composed: true, detail: { pageSize: nextSize, page: nextPage } }));
      this._render();
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  _total() { return Math.max(0, Number(this.getAttribute("total") ?? 1284)); }
  _pageSize() { return Math.max(1, Number(this.getAttribute("page-size") ?? 20)); }
  _totalPages() { return Math.max(1, Math.ceil(this._total() / this._pageSize())); }
  _page() { return Math.max(1, Math.min(this._totalPages(), Number(this.getAttribute("page") ?? 1))); }

  _go(next) {
    const clamped = Math.max(1, Math.min(this._totalPages(), next));
    if (clamped === this._page()) return;
    this.setAttribute("page", String(clamped));
    this.dispatchEvent(new CustomEvent("dp-page-change", { bubbles: true, composed: true, detail: { page: clamped } }));
    this._render();
  }

  _render() {
    const total = this._total();
    const size = this._pageSize();
    const pages = this._totalPages();
    const page = this._page();
    const disabled = this.hasAttribute("disabled");

    const from = total === 0 ? 0 : (page - 1) * size + 1;
    const to = Math.min(total, page * size);
    this._rangeEl.innerHTML = `<strong>${from.toLocaleString("en-US")}–${to.toLocaleString("en-US")}</strong> / 共 ${total.toLocaleString("en-US")} 条`;

    this._prevBtn.disabled = disabled || page <= 1;
    this._nextBtn.disabled = disabled || page >= pages;
    this._compactEl.textContent = `${page} / ${pages}`;

    const slots = computeSlots(page, pages);
    this._pagesEl.innerHTML = "";
    for (const s of slots) {
      if (s === "…") {
        const sp = document.createElement("span");
        sp.className = "dots";
        sp.textContent = "…";
        this._pagesEl.appendChild(sp);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pg-btn";
        btn.textContent = String(s);
        btn.disabled = disabled;
        if (s === page) btn.setAttribute("aria-current", "page");
        btn.addEventListener("click", () => this._go(s));
        this._pagesEl.appendChild(btn);
      }
    }

    if (this._sizeSel.options.length !== this._pageSizes.length) {
      this._sizeSel.innerHTML = this._pageSizes.map((n) => `<option value="${n}">${n}</option>`).join("");
    }
    this._sizeSel.value = String(size);
    this._sizeSel.disabled = disabled;
  }
}

if (!customElements.get("dp-pagination")) {
  customElements.define("dp-pagination", DpPagination);
}
