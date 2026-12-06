// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/context-menu.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-context-menu>) with pointer coordinates, touch long-press, Shift+F10, gliding highlight, submenus & radio/checkbox items.

const STYLES = `
:host {
  --cm-bg: var(--dp-surface, #ffffff);
  --cm-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --cm-ink: var(--dp-ink, #17181a);
  --cm-ink-2: var(--dp-ink-2, #3d3d3a);
  --cm-muted: var(--dp-muted, #787874);
  --cm-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --cm-radius: var(--dp-radius, 14px);
  --cm-accent: var(--dp-accent, #2558e8);
  --cm-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --cm-danger: var(--dp-danger, #c93b2b);
  --cm-danger-soft: rgba(201, 59, 43, 0.11);
  --cm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --cm-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cm-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  --cm-shadow: 0 12px 30px -8px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.06);
  display: block;
  width: min(420px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--cm-font);
  color: var(--cm-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cm-bg: var(--dp-surface, #1c1d21);
  --cm-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --cm-ink: var(--dp-ink, #f2f2f0);
  --cm-ink-2: var(--dp-ink-2, #c8c8c2);
  --cm-muted: var(--dp-muted, #92928c);
  --cm-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --cm-accent: var(--dp-accent, #5b8cff);
  --cm-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --cm-danger: var(--dp-danger, #f06a5c);
  --cm-danger-soft: rgba(240, 106, 92, 0.16);
  --cm-shadow: 0 16px 38px -8px rgba(0, 0, 0, 0.62);
}

*, *::before, *::after { box-sizing: border-box; }

.surface {
  position: relative;
  min-height: 220px;
  background: var(--cm-bg);
  border: 1.5px dashed var(--cm-line);
  border-radius: var(--cm-radius);
  padding: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  outline: none;
  user-select: none;
  transition: border-color 160ms var(--cm-ease), background-color 160ms var(--cm-ease);
}

.surface:focus-visible {
  border-color: var(--cm-accent);
  box-shadow: 0 0 0 3px var(--cm-accent-soft);
}

.surface-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--cm-ink);
}

.surface-sub {
  font-size: 12px;
  color: var(--cm-muted);
  max-width: 280px;
}

.status-pill {
  font-size: 11.5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--cm-subtle);
  color: var(--cm-ink-2);
  border: 1px solid var(--cm-line);
}

.quick-btn {
  appearance: none;
  border: 1px solid var(--cm-line);
  background: var(--cm-bg);
  color: var(--cm-ink-2);
  font-family: var(--cm-font);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 11px;
  border-radius: 8px;
  cursor: pointer;
}

.menu, .submenu {
  position: fixed;
  z-index: 9999;
  min-width: 196px;
  max-width: min(260px, calc(100vw - 16px));
  background: var(--cm-bg);
  border: 1px solid var(--cm-line);
  border-radius: calc(var(--cm-radius) - 2px);
  box-shadow: var(--cm-shadow);
  padding: 4px;
  animation: cm-in 160ms var(--cm-ease) both;
}

.menu[hidden], .submenu[hidden] { display: none; }

.m-head {
  padding: 5px 9px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--cm-muted);
  letter-spacing: 0.02em;
}

.m-head[hidden] { display: none; }

.m-list { position: relative; }

.glow {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  border-radius: calc(var(--cm-radius) - 6px);
  background: var(--cm-subtle);
  pointer-events: none;
  opacity: 0;
  transition: transform 150ms var(--cm-ease), height 150ms var(--cm-ease), opacity 120ms var(--cm-ease);
}

.glow.visible { opacity: 1; }
.glow.danger { background: var(--cm-danger-soft); }

.div {
  height: 1px;
  margin: 4px 6px;
  background: var(--cm-line);
}

.item {
  position: relative;
  z-index: 1;
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 6px 9px;
  border-radius: calc(var(--cm-radius) - 6px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--cm-ink);
  font-family: var(--cm-font);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.item.danger { color: var(--cm-danger); }
.item[aria-disabled="true"] { opacity: 0.42; cursor: not-allowed; }
.item:focus-visible { outline: 2px solid var(--cm-accent); outline-offset: -2px; }

.i-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.i-mark {
  width: 14px;
  height: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--cm-accent);
}

.i-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.i-label { line-height: 18px; font-weight: 500; }
.i-desc { font-size: 11px; color: var(--cm-muted); line-height: 15px; }

.i-kbd {
  font-family: var(--cm-mono);
  font-size: 11px;
  color: var(--cm-muted);
  flex-shrink: 0;
}

.item.danger .i-kbd { color: color-mix(in srgb, var(--cm-danger) 75%, transparent); }

@media (hover: hover) and (pointer: fine) {
  .quick-btn:hover { background: var(--cm-subtle); }
}

@keyframes cm-in {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .menu, .submenu, .glow, .surface { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .menu,
:host([reduced-motion]) .submenu,
:host([reduced-motion]) .glow,
:host([reduced-motion]) .surface {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

export class DpContextMenu extends HTMLElement {
  static observedAttributes = ["title", "surface-title", "surface-hint", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._items = [];
    this._open = false;
    this._subOpenIdx = -1;
    this._active = -1;
    this._lastAction = "";
    this._pressTimer = null;
    this._pos = { x: 0, y: 0 };
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="surface" part="surface" tabindex="0">
        <div class="surface-title"></div>
        <div class="surface-sub"></div>
        <button class="quick-btn" type="button">或点此打开菜单</button>
        <span class="status-pill" role="status" aria-live="polite" hidden></span>
      </div>
      <div class="menu" role="menu" hidden>
        <div class="m-head" hidden></div>
        <div class="m-list">
          <span class="glow" aria-hidden="true"></span>
          <div class="rows"></div>
        </div>
      </div>
      <div class="submenu" role="menu" hidden>
        <div class="m-list">
          <span class="glow sub-glow" aria-hidden="true"></span>
          <div class="sub-rows"></div>
        </div>
      </div>
    `;
    this._surfaceEl = this.shadowRoot.querySelector(".surface");
    this._sTitleEl = this.shadowRoot.querySelector(".surface-title");
    this._sSubEl = this.shadowRoot.querySelector(".surface-sub");
    this._quickBtn = this.shadowRoot.querySelector(".quick-btn");
    this._statusEl = this.shadowRoot.querySelector(".status-pill");
    this._menuEl = this.shadowRoot.querySelector(".menu");
    this._mHeadEl = this.shadowRoot.querySelector(".m-head");
    this._glowEl = this.shadowRoot.querySelector(".glow");
    this._rowsEl = this.shadowRoot.querySelector(".rows");
    this._subEl = this.shadowRoot.querySelector(".submenu");
    this._subGlowEl = this.shadowRoot.querySelector(".sub-glow");
    this._subRowsEl = this.shadowRoot.querySelector(".sub-rows");

    this._surfaceEl.addEventListener("contextmenu", (e) => {
      if (this.hasAttribute("disabled") || !this._items.length) return;
      e.preventDefault();
      this.openAt(e.clientX, e.clientY);
    });
    this._surfaceEl.addEventListener("keydown", (e) => {
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
        e.preventDefault();
        const r = this._surfaceEl.getBoundingClientRect();
        this.openAt(r.left + r.width * 0.45, r.top + r.height * 0.45);
      }
    });
    this._surfaceEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      clearTimeout(this._pressTimer);
      const { clientX, clientY } = e;
      this._pressTimer = setTimeout(() => this.openAt(clientX, clientY), 500);
    });
    const cancelPress = () => clearTimeout(this._pressTimer);
    this._surfaceEl.addEventListener("pointerup", cancelPress);
    this._surfaceEl.addEventListener("pointercancel", cancelPress);
    this._surfaceEl.addEventListener("pointermove", cancelPress);

    this._quickBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const r = this._quickBtn.getBoundingClientRect();
      this.openAt(r.left, r.bottom + 6);
    });

    this._menuEl.addEventListener("keydown", (e) => this._onMenuKey(e));
    this._onDocDown = (e) => {
      if (!this._open) return;
      if (!e.composedPath().includes(this._menuEl) && !e.composedPath().includes(this._subEl)) {
        this.close(false);
      }
    };
  }

  connectedCallback() {
    document.addEventListener("pointerdown", this._onDocDown);
    this._renderSurface();
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._onDocDown);
    clearTimeout(this._pressTimer);
  }

  attributeChangedCallback() { this._renderSurface(); }

  get items() { return this._items; }
  set items(arr) {
    this._items = Array.isArray(arr) ? arr : [];
    if (this._open) this._renderMenu();
  }

  openAt(x, y) {
    if (this.hasAttribute("disabled") || !this._items.length) return;
    this._open = true;
    this._subOpenIdx = -1;
    this._active = this._items.findIndex((it) => !it.disabled);
    this._pos = { x, y };
    this._renderMenu();
    this._place(this._menuEl, x, y);
    const firstBtn = this._rowsEl.querySelector('.item:not([aria-disabled="true"])');
    firstBtn?.focus({ preventScroll: true });
    this.dispatchEvent(new CustomEvent("dp-open-change", { bubbles: true, composed: true, detail: { open: true } }));
  }

  close(focusSurface = true) {
    if (!this._open) return;
    this._open = false;
    this._subOpenIdx = -1;
    this._menuEl.hidden = true;
    this._subEl.hidden = true;
    if (focusSurface) this._surfaceEl.focus({ preventScroll: true });
    this.dispatchEvent(new CustomEvent("dp-open-change", { bubbles: true, composed: true, detail: { open: false } }));
  }

  _place(el, x, y) {
    el.hidden = false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r = el.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, vw - r.width - 8));
    const top = Math.max(8, Math.min(y, vh - r.height - 8));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  _moveGlow(glowEl, rowsEl, idx, danger = false) {
    const btn = rowsEl.querySelector(`[data-idx="${idx}"]`);
    if (!btn) {
      glowEl.classList.remove("visible");
      return;
    }
    glowEl.style.transform = `translateY(${btn.offsetTop}px)`;
    glowEl.style.height = `${btn.offsetHeight}px`;
    glowEl.classList.toggle("danger", Boolean(danger));
    glowEl.classList.add("visible");
  }

  _openSubmenu(item, anchorBtn, idx) {
    if (!item.submenu?.length) {
      this._subEl.hidden = true;
      this._subOpenIdx = -1;
      return;
    }
    this._subOpenIdx = idx;
    this._subRowsEl.innerHTML = "";
    item.submenu.forEach((sub, si) => {
      if (sub.divider) {
        const d = document.createElement("div");
        d.className = "div";
        this._subRowsEl.appendChild(d);
      }
      const b = this._makeItemButton(sub, si, true);
      this._subRowsEl.appendChild(b);
    });
    const r = anchorBtn.getBoundingClientRect();
    this._subEl.hidden = false;
    const sr = this._subEl.getBoundingClientRect();
    const rightSpace = window.innerWidth - r.right - 8;
    const left = rightSpace >= sr.width ? r.right + 4 : Math.max(8, r.left - sr.width - 4);
    const top = Math.max(8, Math.min(r.top - 4, window.innerHeight - sr.height - 8));
    this._subEl.style.left = `${left}px`;
    this._subEl.style.top = `${top}px`;
  }

  _trigger(item) {
    if (item.disabled) return;
    if (typeof item.checked === "boolean") {
      if (item.type === "checkbox") {
        item.checked = !item.checked;
      } else {
        this._items.forEach((x) => {
          if (x.type === "radio" && x.group === item.group) x.checked = x === item;
        });
      }
    }
    this._lastAction = item.label;
    this._renderSurface();
    this.dispatchEvent(new CustomEvent("dp-select", { bubbles: true, composed: true, detail: { id: item.id || item.label, item } }));
    if (item.keepOpen) {
      this._renderMenu();
    } else {
      this.close(true);
    }
  }

  _makeItemButton(item, idx, isSub = false) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "item" + (item.danger ? " danger" : "");
    btn.dataset.idx = String(idx);
    btn.setAttribute("role", typeof item.checked === "boolean" ? (item.type === "checkbox" ? "menuitemcheckbox" : "menuitemradio") : "menuitem");
    if (typeof item.checked === "boolean") btn.setAttribute("aria-checked", String(item.checked));
    if (item.disabled) btn.setAttribute("aria-disabled", "true");

    let markHtml = "";
    if (typeof item.checked === "boolean") {
      markHtml = `<span class="i-mark">${item.checked ? `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>` : ""}</span>`;
    }

    const tail = item.submenu?.length
      ? `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 4l4 4-4 4"/></svg>`
      : item.shortcut
        ? `<span class="i-kbd">${item.shortcut}</span>`
        : "";

    btn.innerHTML = `
      <span class="i-left">
        ${markHtml}
        <span class="i-body">
          <span class="i-label"></span>
          ${item.description ? `<span class="i-desc"></span>` : ""}
        </span>
      </span>
      ${tail}
    `;
    btn.querySelector(".i-label").textContent = item.label;
    if (item.description) btn.querySelector(".i-desc").textContent = item.description;

    btn.addEventListener("pointerenter", () => {
      if (item.disabled) return;
      if (isSub) {
        this._moveGlow(this._subGlowEl, this._subRowsEl, idx, item.danger);
      } else {
        this._active = idx;
        this._moveGlow(this._glowEl, this._rowsEl, idx, item.danger);
        this._openSubmenu(item, btn, idx);
      }
    });
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (item.submenu?.length) {
        this._openSubmenu(item, btn, idx);
        return;
      }
      this._trigger(item);
    });
    return btn;
  }

  _onMenuKey(e) {
    const btns = [...this._rowsEl.querySelectorAll('.item:not([aria-disabled="true"])')];
    const cur = btns.indexOf(this.shadowRoot.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      this.close(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = btns[(cur + 1) % btns.length];
      next?.focus();
      if (next) this._moveGlow(this._glowEl, this._rowsEl, Number(next.dataset.idx), next.classList.contains("danger"));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = btns[(cur - 1 + btns.length) % btns.length];
      prev?.focus();
      if (prev) this._moveGlow(this._glowEl, this._rowsEl, Number(prev.dataset.idx), prev.classList.contains("danger"));
    } else if (e.key === "ArrowRight") {
      const btn = btns[cur];
      const item = btn ? this._items[Number(btn.dataset.idx)] : null;
      if (item?.submenu?.length) {
        e.preventDefault();
        this._openSubmenu(item, btn, Number(btn.dataset.idx));
        this._subRowsEl.querySelector(".item")?.focus();
      }
    } else if (e.key === "ArrowLeft" && !this._subEl.hidden) {
      e.preventDefault();
      this._subEl.hidden = true;
      btns[cur]?.focus();
    }
  }

  _renderMenu() {
    const title = this.getAttribute("title") || "";
    this._mHeadEl.textContent = title;
    this._mHeadEl.hidden = !title;
    this._rowsEl.innerHTML = "";
    this._items.forEach((item, idx) => {
      if (item.divider) {
        const d = document.createElement("div");
        d.className = "div";
        this._rowsEl.appendChild(d);
      }
      this._rowsEl.appendChild(this._makeItemButton(item, idx, false));
    });
    this._menuEl.hidden = !this._open;
  }

  _renderSurface() {
    this._sTitleEl.textContent = this.getAttribute("surface-title") || "在此区域右键打开菜单";
    this._sSubEl.textContent = this.getAttribute("surface-hint") || "支持右键定位、触控长按 500ms、Shift+F10 与嵌套子菜单";
    this._statusEl.hidden = !this._lastAction;
    if (this._lastAction) this._statusEl.textContent = `最近操作：${this._lastAction}`;
  }
}

if (!customElements.get("dp-context-menu")) {
  customElements.define("dp-context-menu", DpContextMenu);
}
