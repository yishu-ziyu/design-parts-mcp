// Visual reference: affectui.com public Decision Card showcase (https://www.affectui.com/components/decision-card)
// Implemented from scratch as a zero-dependency native Web Component (<dp-decision-card>) with numbered options, recommended badge, keyboard 1–4 pick & custom answer row.

const STYLES = `
:host {
  --dc-bg: var(--dp-surface, #ffffff);
  --dc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --dc-ink: var(--dp-ink, #17181a);
  --dc-ink-2: var(--dp-ink-2, #3d3d3a);
  --dc-muted: var(--dp-muted, #787874);
  --dc-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --dc-radius: var(--dp-radius, 15px);
  --dc-accent: var(--dp-accent, #2558e8);
  --dc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --dc-warn: #b45309;
  --dc-warn-soft: rgba(217, 119, 6, 0.13);
  --dc-good: var(--dp-success, #1f7a4c);
  --dc-good-soft: rgba(31, 122, 76, 0.12);
  --dc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --dc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --dc-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(460px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--dc-font);
  color: var(--dc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --dc-bg: var(--dp-surface, #1c1d21);
  --dc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --dc-ink: var(--dp-ink, #f2f2f0);
  --dc-ink-2: var(--dp-ink-2, #c8c8c2);
  --dc-muted: var(--dp-muted, #92928c);
  --dc-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --dc-accent: var(--dp-accent, #5b8cff);
  --dc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --dc-warn: #fbbf24;
  --dc-warn-soft: rgba(245, 158, 11, 0.16);
  --dc-good: var(--dp-success, #4ec283);
  --dc-good-soft: rgba(78, 194, 131, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--dc-bg);
  border: 1px solid var(--dc-line);
  border-radius: var(--dc-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
}

.t-left { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }

.need {
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--dc-warn-soft);
  color: var(--dc-warn);
}

.task { color: var(--dc-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.pager {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--dc-muted);
  font-family: var(--dc-mono);
  flex-shrink: 0;
}

.later {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dc-muted);
  font-family: var(--dc-font);
  font-size: 11.5px;
  cursor: pointer;
  padding: 2px 5px;
  border-radius: 5px;
}

.q {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--dc-ink);
}

.opts {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.opt {
  width: 100%;
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  padding: 8px 9px;
  border-radius: 10px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  font-family: var(--dc-font);
  transition: background-color 140ms var(--dc-ease), border-color 140ms var(--dc-ease);
}

.opt.picked {
  background: var(--dc-accent-soft);
  border-color: color-mix(in srgb, var(--dc-accent) 40%, transparent);
}

.o-left { display: flex; align-items: flex-start; gap: 9px; min-width: 0; }

.num {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: var(--dc-subtle);
  border: 1px solid var(--dc-line);
  font-family: var(--dc-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--dc-ink-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.opt.picked .num {
  background: var(--dc-accent);
  border-color: var(--dc-accent);
  color: #ffffff;
}

.o-body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.o-title { font-size: 13px; font-weight: 600; color: var(--dc-ink); }
.o-desc { font-size: 12px; line-height: 1.45; color: var(--dc-muted); }

.rec {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--dc-subtle);
  color: var(--dc-ink-2);
  flex-shrink: 0;
}

.custom-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px 9px;
  border-radius: 10px;
  border: 1px solid var(--dc-line);
  background: var(--dc-subtle);
}

.custom-row:focus-within {
  border-color: var(--dc-accent);
  background: var(--dc-bg);
}

.c-in {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--dc-ink);
  font-family: var(--dc-font);
  font-size: 12.5px;
}

.c-send {
  appearance: none;
  border: 0;
  background: var(--dc-accent);
  color: #ffffff;
  font-family: var(--dc-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.resolved {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--dc-good-soft);
  color: var(--dc-good);
  font-size: 12.5px;
  font-weight: 600;
}

[hidden] { display: none !important; }

.undo {
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: var(--dc-font);
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .opt:not(.picked):hover { background: var(--dc-subtle); }
  .later:hover { background: var(--dc-subtle); color: var(--dc-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .opt { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .opt { transition-duration: 1ms !important; }
`;

export class DpDecisionCard extends HTMLElement {
  static observedAttributes = ["task", "question", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._options = [];
    this._chosen = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface" tabindex="0">
        <div class="top">
          <span class="t-left"><span class="need">待你决策</span><span class="task"></span></span>
          <span class="pager"><span>1 / 3</span><button class="later" type="button">稍后处理</button></span>
        </div>
        <h3 class="q"></h3>
        <div class="opts"></div>
        <div class="custom-row">
          <span class="num custom-num">5</span>
          <input class="c-in" type="text" placeholder="或输入你自己的方案…" />
          <button class="c-send" type="button">确定</button>
        </div>
        <div class="resolved" role="status" aria-live="polite" hidden>
          <span class="res-txt"></span>
          <button class="undo" type="button">重选</button>
        </div>
      </div>
    `;
    this._card = this.shadowRoot.querySelector(".card");
    this._taskEl = this.shadowRoot.querySelector(".task");
    this._qEl = this.shadowRoot.querySelector(".q");
    this._optsEl = this.shadowRoot.querySelector(".opts");
    this._customRow = this.shadowRoot.querySelector(".custom-row");
    this._customNum = this.shadowRoot.querySelector(".custom-num");
    this._cIn = this.shadowRoot.querySelector(".c-in");
    this._resEl = this.shadowRoot.querySelector(".resolved");
    this._resTxt = this.shadowRoot.querySelector(".res-txt");

    this.shadowRoot.querySelector(".later").addEventListener("click", () => {
      this._chosen = { value: "later", label: "稍后处理", deferred: true };
      this._render();
      this.dispatchEvent(new CustomEvent("dp-defer", { bubbles: true, composed: true, detail: { task: this.getAttribute("task") || "" } }));
    });
    this.shadowRoot.querySelector(".c-send").addEventListener("click", () => {
      if (this._cIn.value.trim()) this.choose({ value: "custom", label: this._cIn.value.trim() });
    });
    this._cIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && this._cIn.value.trim()) this.choose({ value: "custom", label: this._cIn.value.trim() });
    });
    this.shadowRoot.querySelector(".undo").addEventListener("click", () => {
      this._chosen = null;
      this._render();
    });
    this._card.addEventListener("keydown", (e) => {
      if (this.shadowRoot.activeElement === this._cIn || this._chosen) return;
      const n = Number(e.key);
      if (n >= 1 && n <= this._options.length) {
        e.preventDefault();
        this.choose(this._options[n - 1]);
      }
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set options(arr) {
    this._options = Array.isArray(arr) ? arr : [];
    this._render();
  }

  choose(opt) {
    this._chosen = opt;
    this._cIn.value = "";
    this._render();
    this.dispatchEvent(new CustomEvent("dp-choose", { bubbles: true, composed: true, detail: opt }));
  }

  _render() {
    this._taskEl.textContent = this.getAttribute("task") || "后台管线";
    this._qEl.textContent = this.getAttribute("question") || "请选择一个继续执行的方案";
    this._customNum.textContent = String(this._options.length + 1);

    this._optsEl.hidden = Boolean(this._chosen);
    this._customRow.hidden = Boolean(this._chosen);
    this._resEl.hidden = !this._chosen;

    if (this._chosen) {
      this._resTxt.textContent = this._chosen.deferred
        ? "已延后处理：该项已暂存，可随时点右侧恢复选择"
        : `已选定：${this._chosen.label}（Agent 已继续执行）`;
      return;
    }

    this._optsEl.innerHTML = "";
    this._options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt";
      btn.innerHTML = `
        <span class="o-left">
          <span class="num">${i + 1}</span>
          <span class="o-body">
            <span class="o-title"></span>
            <span class="o-desc"></span>
          </span>
        </span>
        ${opt.recommended ? `<span class="rec">推荐</span>` : ""}
      `;
      btn.querySelector(".o-title").textContent = opt.label;
      btn.querySelector(".o-desc").textContent = opt.description || "";
      btn.addEventListener("click", () => this.choose(opt));
      this._optsEl.appendChild(btn);
    });
  }
}

if (!customElements.get("dp-decision-card")) {
  customElements.define("dp-decision-card", DpDecisionCard);
}
