// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/filter-menu.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-filter-menu>) with collapsible groups, removable chips & full arrow-key navigation.

const STYLES = `
:host {
  --fm-bg: var(--dp-surface, #ffffff);
  --fm-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --fm-ink: var(--dp-ink, #17181a);
  --fm-ink-2: var(--dp-ink-2, #3d3d3a);
  --fm-muted: var(--dp-muted, #787874);
  --fm-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --fm-radius: var(--dp-radius, 14px);
  --fm-accent: var(--dp-accent, #2558e8);
  --fm-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --fm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --fm-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  display: block;
  width: min(350px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--fm-font);
  color: var(--fm-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --fm-bg: var(--dp-surface, #1c1d21);
  --fm-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --fm-ink: var(--dp-ink, #f2f2f0);
  --fm-ink-2: var(--dp-ink-2, #c8c8c2);
  --fm-muted: var(--dp-muted, #92928c);
  --fm-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --fm-accent: var(--dp-accent, #5b8cff);
  --fm-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.17));
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--fm-bg);
  border: 1px solid var(--fm-line);
  border-radius: var(--fm-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 14px;
  border-bottom: 1px solid var(--fm-line);
}

.title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.title {
  font-size: 13px;
  font-weight: 600;
  color: var(--fm-ink);
}

.badge {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--fm-accent-soft);
  color: var(--fm-accent);
}

.badge[hidden] { display: none; }

.clear {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--fm-muted);
  font-family: var(--fm-font);
  font-size: 12px;
  font-weight: 500;
  padding: 3px 6px;
  border-radius: 6px;
  cursor: pointer;
}

.clear[hidden] { display: none; }

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--fm-line);
  background: var(--fm-subtle);
}

.chips[hidden] { display: none; }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 5px 0 8px;
  border-radius: 7px;
  background: var(--fm-bg);
  border: 1px solid var(--fm-line);
  font-size: 12px;
  font-weight: 500;
  color: var(--fm-ink);
  animation: fm-in 170ms var(--fm-ease) both;
}

.chip-rm {
  appearance: none;
  border: 0;
  background: transparent;
  width: 15px;
  height: 15px;
  border-radius: 4px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--fm-muted);
  cursor: pointer;
}

.groups {
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.group-btn {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 7px 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--fm-ink);
  font-family: var(--fm-font);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}

.group-btn:focus-visible, .opt-btn:focus-visible {
  outline: 2px solid var(--fm-accent);
  outline-offset: -2px;
}

.g-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.g-chev {
  width: 13px;
  height: 13px;
  color: var(--fm-muted);
  transition: transform 180ms var(--fm-ease);
}

.group-btn[aria-expanded="true"] .g-chev { transform: rotate(90deg); }

.g-cnt {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--fm-subtle);
  color: var(--fm-muted);
}

.g-cnt.on {
  background: var(--fm-accent-soft);
  color: var(--fm-accent);
}

.opts {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 2px 0 6px 14px;
}

.opts[hidden] { display: none; }

.opt-btn {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 6px 8px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--fm-ink-2);
  font-family: var(--fm-font);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
}

.opt-btn[aria-checked="true"] {
  color: var(--fm-ink);
  font-weight: 500;
}

.box {
  width: 15px;
  height: 15px;
  border-radius: 4px;
  border: 1.5px solid color-mix(in srgb, var(--fm-ink) 28%, var(--fm-line));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 150ms var(--fm-ease), border-color 150ms var(--fm-ease);
}

.opt-btn[aria-checked="true"] .box {
  background: var(--fm-accent);
  border-color: var(--fm-accent);
  color: #ffffff;
}

.foot {
  padding: 8px 14px;
  border-top: 1px solid var(--fm-line);
  background: var(--fm-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--fm-muted);
}

.foot[hidden] { display: none; }

.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 4px;
  border-radius: 4px;
  border: 1px solid var(--fm-line);
  background: var(--fm-bg);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--fm-ink-2);
}

@media (hover: hover) and (pointer: fine) {
  .group-btn:hover, .opt-btn:hover { background: var(--fm-subtle); }
  .clear:hover { background: var(--fm-subtle); color: var(--fm-ink); }
  .chip-rm:hover { background: var(--fm-line); color: var(--fm-ink); }
}

@keyframes fm-in {
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .chip, .g-chev, .box { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .chip,
:host([reduced-motion]) .g-chev,
:host([reduced-motion]) .box {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

export class DpFilterMenu extends HTMLElement {
  static observedAttributes = ["title", "hints", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._groups = [];
    this._value = {};
    this._open = new Set();
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <span class="title-wrap">
            <span class="title"></span>
            <span class="badge" hidden></span>
          </span>
          <button class="clear" type="button" hidden>清空全部</button>
        </div>
        <div class="chips" hidden></div>
        <div class="groups" role="tree" aria-label="筛选条件"></div>
        <div class="foot">
          <span><span class="kbd">↑</span> <span class="kbd">↓</span> 移动</span>
          <span><span class="kbd">←</span> <span class="kbd">→</span> 折叠</span>
          <span><span class="kbd">Space</span> 勾选</span>
        </div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._badgeEl = this.shadowRoot.querySelector(".badge");
    this._clearBtn = this.shadowRoot.querySelector(".clear");
    this._chipsEl = this.shadowRoot.querySelector(".chips");
    this._groupsEl = this.shadowRoot.querySelector(".groups");
    this._footEl = this.shadowRoot.querySelector(".foot");

    this._clearBtn.addEventListener("click", () => {
      this._value = {};
      this._emit();
      this._render();
    });
    this._groupsEl.addEventListener("keydown", (e) => this._onKeyDown(e));
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  get groups() { return this._groups; }
  set groups(arr) {
    this._groups = Array.isArray(arr) ? arr : [];
    if (this._open.size === 0 && this._groups.length > 0) {
      this._open.add(this._groups[0].id);
    }
    this._render();
  }

  get value() { return structuredClone(this._value); }
  set value(v) {
    this._value = v && typeof v === "object" ? structuredClone(v) : {};
    this._render();
  }

  _picked(gid) {
    return Array.isArray(this._value[gid]) ? this._value[gid] : [];
  }

  _toggleOption(gid, oid) {
    const cur = this._picked(gid);
    this._value[gid] = cur.includes(oid) ? cur.filter((x) => x !== oid) : [...cur, oid];
    if (this._value[gid].length === 0) delete this._value[gid];
    this._emit();
    this._render();
  }

  _toggleGroup(gid) {
    if (this._open.has(gid)) this._open.delete(gid);
    else this._open.add(gid);
    this._render();
  }

  _emit() {
    this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: this.value } }));
  }

  _onKeyDown(e) {
    const focusables = [...this._groupsEl.querySelectorAll("button")].filter((b) => !b.closest("[hidden]"));
    const cur = this.shadowRoot.activeElement;
    const idx = focusables.indexOf(cur);
    if (idx === -1) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusables[Math.min(focusables.length - 1, idx + 1)]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusables[Math.max(0, idx - 1)]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      focusables[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      focusables.at(-1)?.focus();
    } else if (e.key === "ArrowRight") {
      const gid = cur.dataset.group;
      if (gid && !this._open.has(gid)) {
        e.preventDefault();
        this._toggleGroup(gid);
        this._groupsEl.querySelector(`[data-group-btn="${gid}"]`)?.focus();
      }
    } else if (e.key === "ArrowLeft") {
      const gid = cur.dataset.group;
      if (gid && this._open.has(gid)) {
        e.preventDefault();
        this._toggleGroup(gid);
        this._groupsEl.querySelector(`[data-group-btn="${gid}"]`)?.focus();
      }
    }
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "筛选条件";
    this._footEl.hidden = this.getAttribute("hints") === "false";

    const activeChips = [];
    for (const g of this._groups) {
      const sel = this._picked(g.id);
      for (const opt of g.options || []) {
        if (sel.includes(opt.id)) {
          activeChips.push({ gid: g.id, oid: opt.id, text: `${g.chipPrefix || ""}${opt.label}` });
        }
      }
    }

    this._badgeEl.hidden = activeChips.length === 0;
    this._badgeEl.textContent = String(activeChips.length);
    this._clearBtn.hidden = activeChips.length === 0;
    this._chipsEl.hidden = activeChips.length === 0;
    this._chipsEl.innerHTML = "";
    for (const ch of activeChips) {
      const el = document.createElement("span");
      el.className = "chip";
      const labelSpan = document.createElement("span");
      labelSpan.textContent = ch.text;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "chip-rm";
      rm.setAttribute("aria-label", `取消筛选 ${ch.text}`);
      rm.innerHTML = `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;
      rm.addEventListener("click", () => this._toggleOption(ch.gid, ch.oid));
      el.append(labelSpan, rm);
      this._chipsEl.appendChild(el);
    }

    this._groupsEl.innerHTML = "";
    for (const g of this._groups) {
      const isOpen = this._open.has(g.id);
      const cnt = this._picked(g.id).length;

      const gBtn = document.createElement("button");
      gBtn.type = "button";
      gBtn.className = "group-btn";
      gBtn.dataset.group = g.id;
      gBtn.dataset.groupBtn = g.id;
      gBtn.setAttribute("aria-expanded", String(isOpen));
      gBtn.innerHTML = `
        <span class="g-left">
          <svg class="g-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 4l4 4-4 4"/></svg>
          <span class="g-name"></span>
        </span>
        <span class="g-cnt${cnt ? " on" : ""}">${cnt ? `已选 ${cnt}` : (g.options?.length || 0)}</span>
      `;
      gBtn.querySelector(".g-name").textContent = g.label;
      gBtn.addEventListener("click", () => this._toggleGroup(g.id));
      this._groupsEl.appendChild(gBtn);

      const optsWrap = document.createElement("div");
      optsWrap.className = "opts";
      optsWrap.hidden = !isOpen;
      for (const opt of g.options || []) {
        const checked = this._picked(g.id).includes(opt.id);
        const oBtn = document.createElement("button");
        oBtn.type = "button";
        oBtn.className = "opt-btn";
        oBtn.dataset.group = g.id;
        oBtn.setAttribute("role", "checkbox");
        oBtn.setAttribute("aria-checked", String(checked));
        oBtn.innerHTML = `
          <span class="box" aria-hidden="true">${checked ? `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>` : ""}</span>
          <span class="o-label"></span>
        `;
        oBtn.querySelector(".o-label").textContent = opt.label;
        oBtn.addEventListener("click", () => this._toggleOption(g.id, opt.id));
        optsWrap.appendChild(oBtn);
      }
      this._groupsEl.appendChild(optsWrap);
    }
  }
}

if (!customElements.get("dp-filter-menu")) {
  customElements.define("dp-filter-menu", DpFilterMenu);
}
