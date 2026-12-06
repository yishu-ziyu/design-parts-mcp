// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/tag-input.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-tag-input>) with batch paste splitting, duplicate flash & two-step Backspace.

const STYLES = `
:host {
  --ti-bg: var(--dp-surface, #ffffff);
  --ti-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --ti-ink: var(--dp-ink, #17181a);
  --ti-ink-2: var(--dp-ink-2, #3d3d3a);
  --ti-muted: var(--dp-muted, #787874);
  --ti-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --ti-radius: var(--dp-radius, 12px);
  --ti-accent: var(--dp-accent, #2558e8);
  --ti-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --ti-danger: var(--dp-danger, #c93b2b);
  --ti-danger-soft: rgba(201, 59, 43, 0.12);
  --ti-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ti-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  display: block;
  width: min(420px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--ti-font);
  color: var(--ti-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ti-bg: var(--dp-surface, #1c1d21);
  --ti-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --ti-ink: var(--dp-ink, #f2f2f0);
  --ti-ink-2: var(--dp-ink-2, #c8c8c2);
  --ti-muted: var(--dp-muted, #92928c);
  --ti-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --ti-accent: var(--dp-accent, #5b8cff);
  --ti-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --ti-danger: var(--dp-danger, #f06a5c);
  --ti-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  background: var(--ti-bg);
  border: 1px solid var(--ti-line);
  border-radius: var(--ti-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.label {
  font-size: 13px;
  font-weight: 600;
  color: var(--ti-ink);
}

.count {
  font-size: 11.5px;
  color: var(--ti-muted);
  font-variant-numeric: tabular-nums;
}

.box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 5px 8px;
  border-radius: calc(var(--ti-radius) - 3px);
  border: 1px solid var(--ti-line);
  background: var(--ti-bg);
  cursor: text;
  transition: border-color 160ms var(--ti-ease), box-shadow 160ms var(--ti-ease);
}

.box:focus-within {
  border-color: var(--ti-accent);
  box-shadow: 0 0 0 3px var(--ti-accent-soft);
}

.box.invalid {
  border-color: var(--ti-danger);
  box-shadow: 0 0 0 3px var(--ti-danger-soft);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 6px 0 8px;
  border-radius: 7px;
  background: var(--ti-subtle);
  border: 1px solid var(--ti-line);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ti-ink);
  max-width: 100%;
  animation: ti-in 180ms var(--ti-ease) both;
  transition: border-color 140ms var(--ti-ease), background-color 140ms var(--ti-ease);
}

.chip:focus-visible {
  outline: 2px solid var(--ti-accent);
  outline-offset: 1px;
}

.chip.armed {
  border-color: var(--ti-danger);
  background: var(--ti-danger-soft);
  color: var(--ti-danger);
}

.chip.flash {
  animation: ti-flash 650ms var(--ti-ease);
}

.av {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: var(--ti-accent-soft);
  color: var(--ti-accent);
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.chip-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
}

.rm {
  appearance: none;
  border: 0;
  background: transparent;
  width: 16px;
  height: 16px;
  padding: 0;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ti-muted);
  cursor: pointer;
}

.input {
  flex: 1 1 88px;
  min-width: 72px;
  height: 26px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ti-ink);
  font-family: var(--ti-font);
  font-size: 13px;
  padding: 0 2px;
}

.input::placeholder { color: var(--ti-muted); }

.msg {
  font-size: 12px;
  line-height: 1.4;
  color: var(--ti-muted);
  min-height: 17px;
}

.msg.error { color: var(--ti-danger); font-weight: 500; }

@media (hover: hover) and (pointer: fine) {
  .rm:hover {
    background: var(--ti-line);
    color: var(--ti-ink);
  }
}

@keyframes ti-in {
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes ti-flash {
  0%, 100% { background: var(--ti-subtle); border-color: var(--ti-line); }
  30% { background: var(--ti-accent-soft); border-color: var(--ti-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .chip, .box { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .chip,
:host([reduced-motion]) .box {
  animation: none !important;
  transition-duration: 1ms !important;
}
`;

export class DpTagInput extends HTMLElement {
  static observedAttributes = ["label", "hint", "placeholder", "max", "avatar", "split-on-space", "disabled", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tags = [];
    this._armed = false;
    this._flashTag = null;
    this._problem = "";
    this._validator = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap" part="surface">
        <div class="head">
          <label class="label" for="ti-in"></label>
          <span class="count"></span>
        </div>
        <div class="box">
          <input id="ti-in" class="input" type="text" autocomplete="off" />
        </div>
        <div class="msg" role="status" aria-live="polite"></div>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._countEl = this.shadowRoot.querySelector(".count");
    this._boxEl = this.shadowRoot.querySelector(".box");
    this._inputEl = this.shadowRoot.querySelector(".input");
    this._msgEl = this.shadowRoot.querySelector(".msg");

    this._boxEl.addEventListener("click", (e) => {
      if (e.target === this._boxEl) this._inputEl.focus();
    });
    this._inputEl.addEventListener("keydown", (e) => this._onKeyDown(e));
    this._inputEl.addEventListener("paste", (e) => this._onPaste(e));
    this._inputEl.addEventListener("input", () => {
      this._armed = false;
      if (this._problem) {
        this._problem = "";
        this._renderMeta();
      }
      this._updateArmedVisual();
    });
  }

  connectedCallback() {
    this._render();
  }

  attributeChangedCallback() {
    this._render();
  }

  get tags() {
    return [...this._tags];
  }

  set tags(arr) {
    this._tags = Array.isArray(arr) ? arr.map((s) => String(s).trim()).filter(Boolean) : [];
    this._armed = false;
    this._render();
  }

  set validator(fn) {
    this._validator = typeof fn === "function" ? fn : null;
  }

  _max() {
    const m = Number(this.getAttribute("max"));
    return Number.isFinite(m) && m > 0 ? Math.floor(m) : null;
  }

  _splitRe() {
    return this.hasAttribute("split-on-space") ? /[\s,;，；\n]+/ : /[,;，；\n]+/;
  }

  _commit(raw) {
    const parts = String(raw).split(this._splitRe()).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) {
      this._inputEl.value = "";
      return;
    }
    const max = this._max();
    const added = [];
    const leftover = [];
    let why = "";
    for (const p of parts) {
      const check = this._validator ? this._validator(p) : true;
      if (check !== true) {
        leftover.push(p);
        why ||= typeof check === "string" ? check : `「${p}」格式无效`;
      } else if (this._tags.includes(p) || added.includes(p)) {
        this._flashTag = p;
        why ||= `「${p}」已存在`;
      } else if (max != null && this._tags.length + added.length >= max) {
        leftover.push(p);
        why ||= `最多可添加 ${max} 项`;
      } else {
        added.push(p);
      }
    }
    if (added.length) {
      this._tags = [...this._tags, ...added];
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { tags: this.tags, added } }));
    }
    this._inputEl.value = leftover.join(", ");
    this._problem = why;
    this._armed = false;
    this._render();
    if (this._flashTag) {
      const target = this._flashTag;
      this._flashTag = null;
      this.dispatchEvent(new CustomEvent("dp-duplicate", { bubbles: true, composed: true, detail: { tag: target } }));
    }
  }

  _remove(tag) {
    this._tags = this._tags.filter((t) => t !== tag);
    this._armed = false;
    this._problem = "";
    this._render();
    this._inputEl.focus();
    this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { tags: this.tags, removed: tag } }));
  }

  _onKeyDown(e) {
    if (e.isComposing) return;
    const val = this._inputEl.value;
    const sep = e.key === "," || e.key === ";" || e.key === "，" || (this.hasAttribute("split-on-space") && e.key === " ");
    if ((e.key === "Enter" || e.key === "Tab" || sep) && val.trim()) {
      e.preventDefault();
      this._commit(val);
      return;
    }
    if (sep) {
      e.preventDefault();
      return;
    }
    if (e.key === "Backspace" && !val && this._tags.length) {
      e.preventDefault();
      if (this._armed) {
        this._remove(this._tags[this._tags.length - 1]);
      } else {
        this._armed = true;
        this._updateArmedVisual();
      }
      return;
    }
    if (e.key === "ArrowLeft" && this._inputEl.selectionStart === 0 && this._tags.length) {
      e.preventDefault();
      const chips = [...this._boxEl.querySelectorAll(".chip")];
      chips.at(-1)?.focus();
      return;
    }
    if (e.key === "Escape" && val) {
      e.preventDefault();
      this._inputEl.value = "";
      this._problem = "";
      this._renderMeta();
    }
  }

  _onPaste(e) {
    const text = e.clipboardData?.getData("text") || "";
    if (this._splitRe().test(text)) {
      e.preventDefault();
      this._commit(this._inputEl.value + text);
    }
  }

  _updateArmedVisual() {
    const chips = [...this._boxEl.querySelectorAll(".chip")];
    chips.forEach((c, idx) => c.classList.toggle("armed", this._armed && idx === chips.length - 1));
  }

  _renderMeta() {
    const max = this._max();
    this._countEl.textContent = max ? `${this._tags.length} / ${max}` : `${this._tags.length} 项`;
    this._boxEl.classList.toggle("invalid", Boolean(this._problem));
    this._msgEl.className = "msg" + (this._problem ? " error" : "");
    this._msgEl.textContent = this._problem || this.getAttribute("hint") || "回车或逗号确认，支持一次粘贴多条";
  }

  _render() {
    this._labelEl.textContent = this.getAttribute("label") || "标签列表";
    const disabled = this.hasAttribute("disabled");
    const showAv = this.hasAttribute("avatar");
    const max = this._max();
    const full = max != null && this._tags.length >= max;

    this._boxEl.querySelectorAll(".chip").forEach((n) => n.remove());
    const frag = document.createDocumentFragment();
    this._tags.forEach((tag, i) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      if (this._armed && i === this._tags.length - 1) chip.classList.add("armed");
      if (this._flashTag === tag) chip.classList.add("flash");
      chip.tabIndex = disabled ? -1 : 0;

      if (showAv) {
        const av = document.createElement("span");
        av.className = "av";
        av.textContent = tag.slice(0, 1).toUpperCase();
        chip.appendChild(av);
      }

      const txt = document.createElement("span");
      txt.className = "chip-text";
      txt.textContent = tag;
      chip.appendChild(txt);

      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "rm";
      rm.disabled = disabled;
      rm.setAttribute("aria-label", `移除 ${tag}`);
      rm.innerHTML = `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;
      rm.addEventListener("click", (e) => {
        e.stopPropagation();
        this._remove(tag);
      });
      chip.appendChild(rm);

      chip.addEventListener("keydown", (e) => {
        const chips = [...this._boxEl.querySelectorAll(".chip")];
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          chips[Math.max(0, i - 1)]?.focus();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          if (i + 1 < chips.length) chips[i + 1].focus();
          else this._inputEl.focus();
        } else if (e.key === "Backspace" || e.key === "Delete") {
          e.preventDefault();
          this._remove(tag);
        }
      });

      frag.appendChild(chip);
    });

    this._boxEl.insertBefore(frag, this._inputEl);
    this._inputEl.disabled = disabled || full;
    this._inputEl.placeholder = full ? "已达上限" : (this._tags.length ? "继续添加…" : (this.getAttribute("placeholder") || "输入内容后回车…"));
    this._renderMeta();
  }
}

if (!customElements.get("dp-tag-input")) {
  customElements.define("dp-tag-input", DpTagInput);
}
