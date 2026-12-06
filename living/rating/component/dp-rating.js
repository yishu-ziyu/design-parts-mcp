// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/rating.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-rating>) supporting interactive stars, half-star read-only display, thumbs mode & single-tab-stop arrow nav.

const STYLES = `
:host {
  --rt-bg: var(--dp-surface, #ffffff);
  --rt-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --rt-ink: var(--dp-ink, #17181a);
  --rt-ink-2: var(--dp-ink-2, #3d3d3a);
  --rt-muted: var(--dp-muted, #787874);
  --rt-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --rt-radius: var(--dp-radius, 14px);
  --rt-accent: var(--dp-accent, #2558e8);
  --rt-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --rt-star: #f59e0b;
  --rt-danger: var(--dp-danger, #c93b2b);
  --rt-danger-soft: rgba(201, 59, 43, 0.12);
  --rt-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --rt-pop: cubic-bezier(0.34, 1.56, 0.64, 1);
  --rt-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rt-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(340px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--rt-font);
  color: var(--rt-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --rt-bg: var(--dp-surface, #1c1d21);
  --rt-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --rt-ink: var(--dp-ink, #f2f2f0);
  --rt-ink-2: var(--dp-ink-2, #c8c8c2);
  --rt-muted: var(--dp-muted, #92928c);
  --rt-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --rt-accent: var(--dp-accent, #5b8cff);
  --rt-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --rt-star: #fbbf24;
  --rt-danger: var(--dp-danger, #f06a5c);
  --rt-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--rt-bg);
  border: 1px solid var(--rt-line);
  border-radius: var(--rt-radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.label {
  font-size: 13px;
  font-weight: 600;
  color: var(--rt-ink);
}

.readout {
  font-size: 12px;
  font-weight: 500;
  color: var(--rt-muted);
  font-variant-numeric: tabular-nums;
}

.row {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.star-btn {
  appearance: none;
  border: 0;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--rt-line);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 160ms var(--rt-ease), color 150ms var(--rt-ease), background-color 140ms var(--rt-ease);
}

.star-btn.lit { color: var(--rt-star); }
.star-btn.pop { animation: rt-pop 240ms var(--rt-pop) both; }
.star-btn:focus-visible { outline: 2px solid var(--rt-accent); outline-offset: 1px; }
.star-btn:disabled { cursor: default; }

.thumb-btn {
  appearance: none;
  border: 1px solid var(--rt-line);
  height: 34px;
  padding: 0 12px;
  border-radius: 9px;
  background: var(--rt-subtle);
  color: var(--rt-ink-2);
  font-family: var(--rt-font);
  font-size: 12.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms var(--rt-ease), border-color 140ms var(--rt-ease), color 140ms var(--rt-ease), transform 140ms var(--rt-ease);
}

.thumb-btn:active { transform: scale(0.96); }
.thumb-btn[aria-checked="true"][data-dir="up"] {
  background: var(--rt-accent-soft);
  border-color: var(--rt-accent);
  color: var(--rt-accent);
  font-weight: 600;
}
.thumb-btn[aria-checked="true"][data-dir="down"] {
  background: var(--rt-danger-soft);
  border-color: var(--rt-danger);
  color: var(--rt-danger);
  font-weight: 600;
}
.thumb-btn:focus-visible { outline: 2px solid var(--rt-accent); outline-offset: 1px; }

.hint {
  font-size: 11.5px;
  color: var(--rt-muted);
}

@media (hover: hover) and (pointer: fine) {
  .star-btn:not(:disabled):hover { background: var(--rt-subtle); transform: scale(1.08); }
  .thumb-btn:hover { background: var(--rt-bg); }
}

@keyframes rt-pop {
  0% { transform: scale(0.84); }
  60% { transform: scale(1.16); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .star-btn, .thumb-btn { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .star-btn,
:host([reduced-motion]) .thumb-btn { animation: none !important; transition-duration: 1ms !important; }
`;

const STAR_LABELS = ["未评分", "较差", "一般", "不错", "很满意", "非常推荐"];

export class DpRating extends HTMLElement {
  static observedAttributes = ["variant", "value", "max", "read-only", "label", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hover = null;
    this._popIdx = -1;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <span class="label"></span>
          <span class="readout" role="status" aria-live="polite"></span>
        </div>
        <div class="row" role="radiogroup"></div>
        <span class="hint"></span>
      </div>
    `;
    this._labelEl = this.shadowRoot.querySelector(".label");
    this._readoutEl = this.shadowRoot.querySelector(".readout");
    this._rowEl = this.shadowRoot.querySelector(".row");
    this._hintEl = this.shadowRoot.querySelector(".hint");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  _variant() { return this.getAttribute("variant") === "thumbs" ? "thumbs" : "stars"; }
  _max() { return Math.max(3, Math.min(10, Number(this.getAttribute("max") || 5))); }
  _readOnly() { return this.hasAttribute("read-only"); }

  _setStar(n) {
    if (this._readOnly()) return;
    const cur = Number(this.getAttribute("value") || 0);
    const next = cur === n ? 0 : n;
    this._popIdx = next > 0 ? next : -1;
    if (next === 0) this.removeAttribute("value");
    else this.setAttribute("value", String(next));
    this._render();
    this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: next || null } }));
  }

  _setThumb(dir) {
    if (this._readOnly()) return;
    const cur = this.getAttribute("value") || "";
    const next = cur === dir ? "" : dir;
    if (!next) this.removeAttribute("value");
    else this.setAttribute("value", next);
    this._render();
    this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value: next || null } }));
  }

  _starSvg(fillMode, uid) {
    const d = "M12 2.4l2.9 5.88 6.5.95-4.7 4.58 1.11 6.47L12 17.22l-5.81 3.06 1.11-6.47-4.7-4.58 6.5-.95L12 2.4z";
    if (fillMode === "half") {
      return `<svg width="22" height="22" viewBox="0 0 24 24"><defs><clipPath id="${uid}"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="${d}" fill="currentColor" opacity="0.22"/><path d="${d}" fill="currentColor" clip-path="url(#${uid})"/></svg>`;
    }
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="${d}" fill="${fillMode === "full" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  }

  _render() {
    const variant = this._variant();
    const ro = this._readOnly();
    this._labelEl.textContent = this.getAttribute("label") || (variant === "thumbs" ? "这条回答有帮助吗？" : "体验满意度评分");
    this._rowEl.innerHTML = "";

    if (variant === "thumbs") {
      const val = this.getAttribute("value") || "";
      this._readoutEl.textContent = val === "up" ? "已赞同" : val === "down" ? "待改进" : "未表态";
      this._hintEl.textContent = "再次点击已选按钮可撤销表态";
      const opts = [
        { dir: "up", text: "有帮助", path: "M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0 3.3-6.6a1.5 1.5 0 0 1 2.8.7V9h5.3a2 2 0 0 1 1.97 2.33l-1 6A2 2 0 0 1 17.4 19H7" },
        { dir: "down", text: "需改进", path: "M17 13V4h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3zm0 0-3.3 6.6a1.5 1.5 0 0 1-2.8-.7V15H5.6a2 2 0 0 1-1.97-2.33l1-6A2 2 0 0 1 6.6 5H17" },
      ];
      opts.forEach((o, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "thumb-btn";
        btn.dataset.dir = o.dir;
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(val === o.dir));
        btn.tabIndex = val ? (val === o.dir ? 0 : -1) : (i === 0 ? 0 : -1);
        btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${o.path}"/></svg><span>${o.text}</span>`;
        btn.addEventListener("click", () => this._setThumb(o.dir));
        btn.addEventListener("keydown", (e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const next = o.dir === "up" ? "down" : "up";
            this._setThumb(next);
            this._rowEl.querySelector(`[data-dir="${next}"]`)?.focus();
          }
        });
        this._rowEl.appendChild(btn);
      });
      return;
    }

    const max = this._max();
    const num = Number(this.getAttribute("value") || 0);
    const display = this._hover != null && !ro ? this._hover : num;
    if (ro) {
      this._readoutEl.textContent = `${num.toFixed(1)} / ${max}`;
      this._hintEl.textContent = "只读展示模式，自动四舍五入显示半星";
    } else {
      const idx = Math.min(STAR_LABELS.length - 1, Math.round(display));
      this._readoutEl.textContent = display ? `${display} / ${max} · ${STAR_LABELS[idx]}` : "未评分";
      this._hintEl.textContent = "悬停预览，再点已选星清除；支持左右方向键调节";
    }

    for (let i = 1; i <= max; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "star-btn";
      btn.disabled = ro;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-label", `${i} 分（满分 ${max} 分）`);
      btn.setAttribute("aria-checked", String(Math.round(num) === i));
      btn.tabIndex = ro ? -1 : (Math.round(num) === i || (!num && i === 1) ? 0 : -1);

      let mode = "empty";
      if (display >= i) mode = "full";
      else if (ro && display >= i - 0.5) mode = "half";
      if (mode !== "empty") btn.classList.add("lit");
      if (this._popIdx === i) btn.classList.add("pop");

      btn.innerHTML = this._starSvg(mode, `hs-${i}`);
      if (!ro) {
        btn.addEventListener("pointerenter", () => { this._hover = i; this._render(); });
        btn.addEventListener("pointerleave", () => { this._hover = null; this._render(); });
        btn.addEventListener("click", () => this._setStar(i));
        btn.addEventListener("keydown", (e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            const n = Math.min(max, (num || 0) + 1);
            this._setStar(n);
            this._rowEl.children[n - 1]?.focus();
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            const n = Math.max(1, (num || 2) - 1);
            this._setStar(n);
            this._rowEl.children[n - 1]?.focus();
          } else if (e.key === "Backspace" || e.key === "Delete") {
            e.preventDefault();
            if (num) this._setStar(num);
          }
        });
      }
      this._rowEl.appendChild(btn);
    }
    this._popIdx = -1;
  }
}

if (!customElements.get("dp-rating")) {
  customElements.define("dp-rating", DpRating);
}
