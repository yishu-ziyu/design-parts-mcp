// Ported & adapted from flohoeller/affectui (https://github.com/flohoeller/affectui, components/resizable.tsx)
// Copyright (c) 2026 Florian Höller (adfects) — Licensed under the MIT License
// Modified: rewritten as a zero-dependency native Web Component (<dp-resizable>) with pointer/keyboard dragging, min/max clamping, double-click reset & collapse snap.

const STYLES = `
:host {
  --rs-bg: var(--dp-surface, #ffffff);
  --rs-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --rs-ink: var(--dp-ink, #17181a);
  --rs-ink-2: var(--dp-ink-2, #3d3d3a);
  --rs-muted: var(--dp-muted, #787874);
  --rs-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --rs-radius: var(--dp-radius, 14px);
  --rs-accent: var(--dp-accent, #2558e8);
  --rs-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --rs-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --rs-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rs-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(500px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--rs-font);
  color: var(--rs-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --rs-bg: var(--dp-surface, #1c1d21);
  --rs-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --rs-ink: var(--dp-ink, #f2f2f0);
  --rs-ink-2: var(--dp-ink-2, #c8c8c2);
  --rs-muted: var(--dp-muted, #92928c);
  --rs-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --rs-accent: var(--dp-accent, #5b8cff);
  --rs-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
}

*, *::before, *::after { box-sizing: border-box; }

.frame {
  width: 100%;
  height: 210px;
  background: var(--rs-bg);
  border: 1px solid var(--rs-line);
  border-radius: var(--rs-radius);
  display: flex;
  overflow: hidden;
  user-select: none;
}

:host([orientation="vertical"]) .frame {
  flex-direction: column;
  height: 248px;
}

.pane {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px;
  transition: flex-basis 180ms var(--rs-ease);
}

.frame.dragging .pane { transition: none; }

.pane-a {
  background: var(--rs-subtle);
  flex: 0 0 var(--split, 38%);
}

.pane-b {
  background: var(--rs-bg);
  flex: 1 1 0%;
}

.pane.collapsed {
  padding: 0;
}

.p-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.p-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--rs-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.p-pct {
  font-family: var(--rs-mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--rs-bg);
  border: 1px solid var(--rs-line);
  color: var(--rs-muted);
  flex-shrink: 0;
}

.pane-b .p-pct { background: var(--rs-subtle); }

.p-desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--rs-muted);
  margin: 0;
}

.handle {
  position: relative;
  flex: 0 0 10px;
  background: transparent;
  cursor: col-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  outline: none;
  touch-action: none;
}

:host([orientation="vertical"]) .handle {
  cursor: row-resize;
}

.handle::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: var(--rs-line);
  transform: translateX(-50%);
  transition: background-color 140ms var(--rs-ease), width 140ms var(--rs-ease);
}

:host([orientation="vertical"]) .handle::before {
  top: 50%;
  bottom: auto;
  left: 0;
  right: 0;
  width: auto;
  height: 1px;
  transform: translateY(-50%);
}

.grip {
  position: relative;
  z-index: 1;
  width: 4px;
  height: 28px;
  border-radius: 999px;
  background: var(--rs-line);
  transition: background-color 140ms var(--rs-ease), transform 140ms var(--rs-ease);
}

:host([orientation="vertical"]) .grip {
  width: 28px;
  height: 4px;
}

.handle:focus-visible::before,
.frame.dragging .handle::before {
  background: var(--rs-accent);
  width: 2px;
}

:host([orientation="vertical"]) .handle:focus-visible::before,
:host([orientation="vertical"]) .frame.dragging .handle::before {
  width: auto;
  height: 2px;
}

.handle:focus-visible .grip,
.frame.dragging .grip {
  background: var(--rs-accent);
  transform: scale(1.1);
}

.foot {
  margin-top: 7px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--rs-muted);
}

.fold-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--rs-accent);
  font-family: var(--rs-font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

@media (hover: hover) and (pointer: fine) {
  .handle:hover::before { background: var(--rs-accent); }
  .handle:hover .grip { background: var(--rs-accent); }
  .fold-btn:hover { background: var(--rs-accent-soft); }
}

@media (prefers-reduced-motion: reduce) {
  .pane, .handle::before, .grip { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .pane,
:host([reduced-motion]) .handle::before,
:host([reduced-motion]) .grip { transition-duration: 1ms !important; }
`;

export class DpResizable extends HTMLElement {
  static observedAttributes = ["split", "min", "max", "orientation", "pane-a-title", "pane-b-title", "pane-a-desc", "pane-b-desc", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._split = 38;
    this._saved = 38;
    this._collapsed = false;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="frame" part="surface">
        <div class="pane pane-a">
          <div class="p-head">
            <span class="p-title a-title"></span>
            <span class="p-pct a-pct"></span>
          </div>
          <p class="p-desc a-desc"></p>
        </div>
        <div class="handle" role="separator" tabindex="0" aria-label="拖拽调整分栏比例">
          <span class="grip" aria-hidden="true"></span>
        </div>
        <div class="pane pane-b">
          <div class="p-head">
            <span class="p-title b-title"></span>
            <span class="p-pct b-pct"></span>
          </div>
          <p class="p-desc b-desc"></p>
        </div>
      </div>
      <div class="foot">
        <span>拖动分隔条、双击复原，或聚焦后按方向键与回车折叠</span>
        <button class="fold-btn" type="button"></button>
      </div>
    `;
    this._frame = this.shadowRoot.querySelector(".frame");
    this._paneA = this.shadowRoot.querySelector(".pane-a");
    this._handle = this.shadowRoot.querySelector(".handle");
    this._aTitle = this.shadowRoot.querySelector(".a-title");
    this._bTitle = this.shadowRoot.querySelector(".b-title");
    this._aDesc = this.shadowRoot.querySelector(".a-desc");
    this._bDesc = this.shadowRoot.querySelector(".b-desc");
    this._aPct = this.shadowRoot.querySelector(".a-pct");
    this._bPct = this.shadowRoot.querySelector(".b-pct");
    this._foldBtn = this.shadowRoot.querySelector(".fold-btn");

    this._handle.addEventListener("pointerdown", (e) => this._startDrag(e));
    this._handle.addEventListener("dblclick", () => {
      this._collapsed = false;
      this._setSplit(38, true);
    });
    this._handle.addEventListener("keydown", (e) => this._onKey(e));
    this._foldBtn.addEventListener("click", () => this.toggleCollapse());
  }

  connectedCallback() {
    const init = Number(this.getAttribute("split") || 38);
    this._split = Number.isFinite(init) ? this._clamp(init) : 38;
    this._saved = this._split;
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "split" && next != null && Number.isFinite(Number(next))) {
      this._collapsed = Number(next) === 0;
      this._split = this._collapsed ? 0 : this._clamp(Number(next));
    }
    this._render();
  }

  _min() { return Math.max(15, Number(this.getAttribute("min") || 22)); }
  _max() { return Math.min(82, Number(this.getAttribute("max") || 75)); }
  _clamp(v) { return Math.max(this._min(), Math.min(this._max(), Math.round(v))); }
  _isVert() { return this.getAttribute("orientation") === "vertical"; }

  toggleCollapse() {
    if (this._collapsed) {
      this._collapsed = false;
      this._setSplit(this._saved || 38, true);
    } else {
      this._saved = this._split || 38;
      this._collapsed = true;
      this._setSplit(0, true);
    }
  }

  _setSplit(pct, emit) {
    this._split = pct === 0 ? 0 : this._clamp(pct);
    this._collapsed = this._split === 0;
    if (!this._collapsed) this._saved = this._split;
    this._render();
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-resize", { bubbles: true, composed: true, detail: { split: this._split, collapsed: this._collapsed } }));
    }
  }

  _startDrag(e) {
    e.preventDefault();
    this._handle.setPointerCapture(e.pointerId);
    this._frame.classList.add("dragging");
    const rect = this._frame.getBoundingClientRect();
    const vert = this._isVert();
    const min = this._min();

    const onMove = (ev) => {
      const raw = vert
        ? ((ev.clientY - rect.top) / rect.height) * 100
        : ((ev.clientX - rect.left) / rect.width) * 100;
      if (raw < min * 0.5) {
        this._setSplit(0, true);
      } else {
        this._setSplit(raw, true);
      }
    };
    const onUp = () => {
      this._frame.classList.remove("dragging");
      this._handle.removeEventListener("pointermove", onMove);
      this._handle.removeEventListener("pointerup", onUp);
      this._handle.removeEventListener("pointercancel", onUp);
    };
    this._handle.addEventListener("pointermove", onMove);
    this._handle.addEventListener("pointerup", onUp);
    this._handle.addEventListener("pointercancel", onUp);
  }

  _onKey(e) {
    const vert = this._isVert();
    const incKey = vert ? "ArrowDown" : "ArrowRight";
    const decKey = vert ? "ArrowUp" : "ArrowLeft";
    if (e.key === incKey) { e.preventDefault(); this._setSplit((this._collapsed ? this._min() : this._split + 4), true); }
    else if (e.key === decKey) { e.preventDefault(); this._setSplit(this._split - 4, true); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.toggleCollapse(); }
    else if (e.key === "Home") { e.preventDefault(); this._setSplit(this._min(), true); }
    else if (e.key === "End") { e.preventDefault(); this._setSplit(this._max(), true); }
  }

  _render() {
    const aPct = this._split;
    const bPct = 100 - aPct;
    this._frame.style.setProperty("--split", `${aPct}%`);
    this._paneA.classList.toggle("collapsed", this._collapsed);
    this._handle.setAttribute("aria-orientation", this._isVert() ? "horizontal" : "vertical");
    this._handle.setAttribute("aria-valuenow", String(aPct));
    this._handle.setAttribute("aria-valuemin", "0");
    this._handle.setAttribute("aria-valuemax", String(this._max()));

    this._aTitle.textContent = this.getAttribute("pane-a-title") || "侧栏目录";
    this._bTitle.textContent = this.getAttribute("pane-b-title") || "主编辑区";
    this._aDesc.textContent = this.getAttribute("pane-a-desc") || "拖拽过半阈值会自动贴边折叠";
    this._bDesc.textContent = this.getAttribute("pane-b-desc") || "剩余空间自动平滑分配，不挤压内容";
    this._aPct.textContent = `${aPct}%`;
    this._bPct.textContent = `${bPct}%`;
    this._foldBtn.textContent = this._collapsed ? "展开侧栏" : "折叠侧栏";
  }
}

if (!customElements.get("dp-resizable")) {
  customElements.define("dp-resizable", DpResizable);
}
