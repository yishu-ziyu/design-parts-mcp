// Visual reference: affectui.com public Combobox showcase (https://www.affectui.com/components/combobox)
// Implemented from scratch as a zero-dependency native Web Component (<dp-combobox>) with --dp-* tokens, grouped search, highlighted matches, creatable rows & +N chip folding.

const STYLES = `
:host {
  --cb-bg: var(--dp-surface, #ffffff);
  --cb-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --cb-ink: var(--dp-ink, #17181a);
  --cb-ink-2: var(--dp-ink-2, #3d3d3a);
  --cb-muted: var(--dp-muted, #787874);
  --cb-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --cb-radius: var(--dp-radius, 12px);
  --cb-accent: var(--dp-accent, #2558e8);
  --cb-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --cb-danger: var(--dp-danger, #c93b2b);
  --cb-danger-soft: rgba(201, 59, 43, 0.12);
  --cb-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --cb-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cb-shadow: 0 12px 30px -8px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.05);
  display: block;
  width: min(380px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--cb-font);
  color: var(--cb-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cb-bg: var(--dp-surface, #1c1d21);
  --cb-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --cb-ink: var(--dp-ink, #f2f2f0);
  --cb-ink-2: var(--dp-ink-2, #c8c8c2);
  --cb-muted: var(--dp-muted, #92928c);
  --cb-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --cb-accent: var(--dp-accent, #5b8cff);
  --cb-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --cb-danger: var(--dp-danger, #f06a5c);
  --cb-danger-soft: rgba(240, 106, 92, 0.16);
  --cb-shadow: 0 16px 38px -8px rgba(0, 0, 0, 0.58);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--cb-ink-2);
}

.label[hidden] { display: none; }

.field {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  min-height: 38px;
  padding: 5px 8px;
  border-radius: var(--cb-radius);
  border: 1px solid var(--cb-line);
  background: var(--cb-bg);
  cursor: text;
  transition: border-color 160ms var(--cb-ease), box-shadow 160ms var(--cb-ease);
}

.field:focus-within,
.field[data-open="true"] {
  border-color: var(--cb-accent);
  box-shadow: 0 0 0 3px var(--cb-accent-soft);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 5px 0 6px;
  border-radius: 7px;
  background: var(--cb-subtle);
  border: 1px solid var(--cb-line);
  font-size: 12px;
  font-weight: 500;
  color: var(--cb-ink);
  animation: cb-chip 160ms var(--cb-ease) both;
}

.chip.armed {
  border-color: var(--cb-danger);
  background: var(--cb-danger-soft);
  color: var(--cb-danger);
}

.chip.more {
  padding: 0 7px;
  color: var(--cb-muted);
  font-variant-numeric: tabular-nums;
}

.av {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: var(--cb-accent-soft);
  color: var(--cb-accent);
  font-size: 9.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
}

.rm {
  appearance: none;
  border: 0;
  background: transparent;
  width: 15px;
  height: 15px;
  padding: 0;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--cb-muted);
  cursor: pointer;
}

.input {
  flex: 1 1 80px;
  min-width: 60px;
  height: 24px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--cb-ink);
  font-family: var(--cb-font);
  font-size: 13px;
}

.input::placeholder { color: var(--cb-muted); }

.chev {
  width: 14px;
  height: 14px;
  color: var(--cb-muted);
  margin-left: auto;
  flex-shrink: 0;
  transition: transform 180ms var(--cb-ease);
}

.field[data-open="true"] .chev { transform: rotate(180deg); }

.panel {
  background: var(--cb-bg);
  border: 1px solid var(--cb-line);
  border-radius: var(--cb-radius);
  box-shadow: var(--cb-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: cb-in 170ms var(--cb-ease) both;
}

.panel[hidden] { display: none; }

.list {
  max-height: 224px;
  overflow-y: auto;
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.g-title {
  padding: 7px 9px 3px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--cb-muted);
}

.opt {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 6px 9px;
  border-radius: calc(var(--cb-radius) - 4px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  cursor: pointer;
  color: var(--cb-ink);
  font-family: var(--cb-font);
}

.opt.active { background: var(--cb-subtle); }

.o-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.o-av {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--cb-subtle);
  border: 1px solid var(--cb-line);
  color: var(--cb-ink-2);
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.o-main {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}

.o-label { font-size: 13px; font-weight: 500; color: var(--cb-ink); }
.o-hint { font-size: 12px; color: var(--cb-muted); }

mark {
  background: var(--cb-accent-soft);
  color: var(--cb-accent);
  border-radius: 3px;
  padding: 0 1px;
}

.check {
  width: 14px;
  height: 14px;
  color: var(--cb-accent);
  flex-shrink: 0;
  opacity: 0;
}

.opt[aria-selected="true"] .check { opacity: 1; }

.create-row {
  color: var(--cb-accent);
  font-weight: 500;
}

.empty {
  padding: 18px 12px;
  text-align: center;
  font-size: 12.5px;
  color: var(--cb-muted);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 11px;
  border-top: 1px solid var(--cb-line);
  background: var(--cb-subtle);
  font-size: 11px;
  color: var(--cb-muted);
  font-variant-numeric: tabular-nums;
}

.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 4px;
  border-radius: 4px;
  border: 1px solid var(--cb-line);
  background: var(--cb-bg);
  font-size: 10px;
  font-weight: 600;
  color: var(--cb-ink-2);
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

@media (hover: hover) and (pointer: fine) {
  .field:hover { border-color: color-mix(in srgb, var(--cb-ink) 24%, var(--cb-line)); }
  .rm:hover { background: var(--cb-line); color: var(--cb-ink); }
}

@keyframes cb-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes cb-chip {
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .panel, .chip, .chev, .field { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .panel,
:host([reduced-motion]) .chip,
:host([reduced-motion]) .chev,
:host([reduced-motion]) .field {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

export class DpCombobox extends HTMLElement {
  static observedAttributes = ["label", "placeholder", "multiple", "creatable", "max-visible-tags", "open", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._options = [];
    this._values = [];
    this._query = "";
    this._open = false;
    this._activeIdx = 0;
    this._armed = false;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <label class="label" for="cb-in" hidden></label>
        <div class="field" part="surface" data-open="false">
          <input id="cb-in" class="input" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" />
          <svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6l4 4 4-4"/></svg>
        </div>
        <div class="panel" hidden>
          <div class="list" role="listbox"></div>
          <div class="foot">
            <span class="sel-count">0 已选</span>
            <span><span class="kbd">↑</span> <span class="kbd">↓</span> 移动 · <span class="kbd">↵</span> 切换</span>
          </div>
        </div>
        <span class="sr" role="status" aria-live="polite"></span>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._fieldEl = this.shadowRoot.querySelector(".field");
    this._inputEl = this.shadowRoot.querySelector(".input");
    this._panelEl = this.shadowRoot.querySelector(".panel");
    this._listEl = this.shadowRoot.querySelector(".list");
    this._countEl = this.shadowRoot.querySelector(".sel-count");
    this._srEl = this.shadowRoot.querySelector(".sr");

    this._fieldEl.addEventListener("click", () => {
      if (this.hasAttribute("disabled")) return;
      this._inputEl.focus();
      if (!this._open) {
        this._open = true;
        this._render();
      }
    });
    this._inputEl.addEventListener("focus", () => {
      if (this.hasAttribute("disabled")) return;
      if (!this._open) {
        this._open = true;
        this._render();
      }
    });
    this._inputEl.addEventListener("input", () => {
      this._query = this._inputEl.value;
      this._activeIdx = 0;
      this._armed = false;
      this._open = true;
      this._render();
    });
    this._inputEl.addEventListener("keydown", (e) => this._onKeyDown(e));
    this._onDocClick = (e) => {
      if (this._open && !e.composedPath().includes(this) && !this.hasAttribute("open")) {
        this._open = false;
        this._armed = false;
        this._render();
      }
    };
  }

  connectedCallback() {
    document.addEventListener("pointerdown", this._onDocClick);
    if (this.hasAttribute("open")) this._open = true;
    this._render();
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._onDocClick);
  }

  attributeChangedCallback(name) {
    if (name === "open") this._open = this.hasAttribute("open");
    this._render();
  }

  get options() { return this._options; }
  set options(arr) {
    this._options = Array.isArray(arr) ? [...arr] : [];
    this._render();
  }

  get values() { return [...this._values]; }
  set values(arr) {
    this._values = Array.isArray(arr) ? arr.map(String) : [];
    this._render();
  }

  _isMultiple() { return this.getAttribute("multiple") !== "false"; }
  _isCreatable() { return this.hasAttribute("creatable"); }

  _filteredRows() {
    const q = this._query.trim().toLowerCase();
    const matched = q
      ? this._options.filter((o) => {
          const hay = `${o.label} ${o.hint || ""} ${o.group || ""} ${(o.keywords || []).join(" ")}`.toLowerCase();
          return hay.includes(q);
        })
      : this._options;
    const rows = matched.map((o) => ({ kind: "option", option: o }));
    const exact = q && this._options.some((o) => o.label.toLowerCase() === q || o.value.toLowerCase() === q);
    if (this._isCreatable() && q && !exact) {
      rows.push({ kind: "create", text: this._query.trim() });
    }
    return rows;
  }

  _toggle(val) {
    if (this._isMultiple()) {
      const has = this._values.includes(val);
      this._values = has ? this._values.filter((v) => v !== val) : [...this._values, val];
      this._srEl.textContent = has ? `已移除，共 ${this._values.length} 项` : `已选择，共 ${this._values.length} 项`;
    } else {
      this._values = [val];
      this._query = "";
      this._inputEl.value = "";
      if (!this.hasAttribute("open")) this._open = false;
    }
    this._armed = false;
    this._render();
    this._inputEl.focus({ preventScroll: true });
    this.dispatchEvent(new CustomEvent("dp-change", {
      bubbles: true,
      composed: true,
      detail: { values: this.values, options: this._options.filter((o) => this._values.includes(o.value)) },
    }));
  }

  _create(text) {
    const clean = text.trim();
    if (!clean) return;
    const val = clean.toLowerCase().replace(/\s+/g, "-") + "-" + (this._options.length + 1);
    const opt = { value: val, label: clean, group: "新建项", avatar: clean.slice(0, 2).toUpperCase() };
    this._options.push(opt);
    this._query = "";
    this._inputEl.value = "";
    this._toggle(opt.value);
    this.dispatchEvent(new CustomEvent("dp-create", { bubbles: true, composed: true, detail: { option: opt } }));
  }

  _onKeyDown(e) {
    const rows = this._filteredRows();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this._open = true;
      if (rows.length) this._activeIdx = (this._activeIdx + 1) % rows.length;
      this._render();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this._open = true;
      if (rows.length) this._activeIdx = (this._activeIdx - 1 + rows.length) % rows.length;
      this._render();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const row = rows[this._activeIdx];
      if (!row) return;
      if (row.kind === "create") this._create(row.text);
      else this._toggle(row.option.value);
    } else if (e.key === "Backspace" && !this._query && this._values.length) {
      e.preventDefault();
      if (this._armed) {
        this._toggle(this._values[this._values.length - 1]);
      } else {
        this._armed = true;
        this._render();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (this._open && !this.hasAttribute("open")) {
        this._open = false;
      } else if (this._query) {
        this._query = "";
        this._inputEl.value = "";
      }
      this._armed = false;
      this._render();
    }
  }

  _highlightNode(text, q) {
    const span = document.createElement("span");
    if (!q) {
      span.textContent = text;
      return span;
    }
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) {
      span.textContent = text;
      return span;
    }
    span.append(
      document.createTextNode(text.slice(0, idx)),
      Object.assign(document.createElement("mark"), { textContent: text.slice(idx, idx + q.length) }),
      document.createTextNode(text.slice(idx + q.length))
    );
    return span;
  }

  _render() {
    const label = this.getAttribute("label") || "";
    const maxTags = Number(this.getAttribute("max-visible-tags") || 3);
    const mult = this._isMultiple();

    this._labelEl.textContent = label;
    this._labelEl.hidden = !label;
    this._fieldEl.dataset.open = String(this._open);
    this._inputEl.disabled = this.hasAttribute("disabled");
    this._inputEl.setAttribute("aria-expanded", String(this._open));
    this._inputEl.placeholder = this._values.length ? (mult ? "继续搜索…" : "") : (this.getAttribute("placeholder") || "搜索或选择…");

    this._fieldEl.querySelectorAll(".chip").forEach((c) => c.remove());
    const chosenOpts = this._values.map((v) => this._options.find((o) => o.value === v)).filter(Boolean);
    const visible = mult ? chosenOpts.slice(0, maxTags) : chosenOpts.slice(0, 1);
    const hiddenCount = mult ? Math.max(0, chosenOpts.length - maxTags) : 0;

    const chipFrag = document.createDocumentFragment();
    visible.forEach((opt, i) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      if (this._armed && hiddenCount === 0 && i === visible.length - 1) chip.classList.add("armed");
      if (opt.color) {
        const d = document.createElement("span");
        d.className = "dot";
        d.style.background = opt.color;
        chip.appendChild(d);
      } else if (opt.avatar) {
        const av = document.createElement("span");
        av.className = "av";
        av.textContent = opt.avatar;
        chip.appendChild(av);
      }
      const t = document.createElement("span");
      t.textContent = opt.label;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "rm";
      rm.setAttribute("aria-label", `移除 ${opt.label}`);
      rm.innerHTML = `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;
      rm.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this._toggle(opt.value);
      });
      chip.append(t, rm);
      chipFrag.appendChild(chip);
    });
    if (hiddenCount > 0) {
      const more = document.createElement("span");
      more.className = "chip more" + (this._armed ? " armed" : "");
      more.textContent = `+${hiddenCount}`;
      chipFrag.appendChild(more);
    }
    this._fieldEl.insertBefore(chipFrag, this._inputEl);

    this._panelEl.hidden = !this._open;
    this._countEl.textContent = `${this._values.length} 已选`;
    if (!this._open) return;

    const rows = this._filteredRows();
    if (this._activeIdx >= rows.length) this._activeIdx = Math.max(0, rows.length - 1);
    this._listEl.innerHTML = "";
    this._listEl.setAttribute("aria-multiselectable", String(mult));

    if (!rows.length) {
      this._listEl.innerHTML = `<div class="empty">无匹配结果</div>`;
      return;
    }

    let lastGroup = null;
    const q = this._query.trim();
    rows.forEach((row, idx) => {
      if (row.kind === "option") {
        const opt = row.option;
        if (opt.group && opt.group !== lastGroup) {
          lastGroup = opt.group;
          const gEl = document.createElement("div");
          gEl.className = "g-title";
          gEl.textContent = opt.group;
          this._listEl.appendChild(gEl);
        }
        const selected = this._values.includes(opt.value);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt" + (idx === this._activeIdx ? " active" : "");
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(selected));

        const left = document.createElement("span");
        left.className = "o-left";
        if (opt.color) {
          const d = document.createElement("span");
          d.className = "dot";
          d.style.background = opt.color;
          left.appendChild(d);
        } else if (opt.avatar) {
          const av = document.createElement("span");
          av.className = "o-av";
          av.textContent = opt.avatar;
          left.appendChild(av);
        }
        const main = document.createElement("span");
        main.className = "o-main";
        const lSpan = this._highlightNode(opt.label, q);
        lSpan.className = "o-label";
        main.appendChild(lSpan);
        if (opt.hint) {
          const hSpan = this._highlightNode(opt.hint, q);
          hSpan.className = "o-hint";
          main.appendChild(hSpan);
        }
        left.appendChild(main);

        const chk = document.createElement("span");
        chk.innerHTML = `<svg class="check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>`;
        btn.append(left, chk.firstElementChild);

        btn.addEventListener("pointerenter", () => {
          this._activeIdx = idx;
          this._listEl.querySelectorAll(".opt").forEach((el, j) => el.classList.toggle("active", j === idx));
        });
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this._toggle(opt.value);
        });
        this._listEl.appendChild(btn);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt create-row" + (idx === this._activeIdx ? " active" : "");
        btn.setAttribute("role", "option");
        btn.textContent = `+ 创建 “${row.text}”`;
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this._create(row.text);
        });
        this._listEl.appendChild(btn);
      }
    });
  }
}

if (!customElements.get("dp-combobox")) {
  customElements.define("dp-combobox", DpCombobox);
}
