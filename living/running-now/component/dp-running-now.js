/**
 * <dp-running-now> — 后台运行状态胶囊
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/running-now）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 嵌入顶栏的紧凑实时状态胶囊，点开展示固定顺序的后台任务进度环、暂停/继续开关与待确认直达入口。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 520px;
  min-width: 0;
  --rn-bg: var(--dp-surface, #ffffff);
  --rn-subtle: var(--dp-surface-subtle, #f4f5f7);
  --rn-ink: var(--dp-ink, #171717);
  --rn-ink-2: var(--dp-ink-2, #404040);
  --rn-muted: var(--dp-muted, #737373);
  --rn-accent: var(--dp-accent, #2558e8);
  --rn-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --rn-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --rn-radius: var(--dp-radius, 14px);
  --rn-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rn-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --rn-run: #0ea5e9;
  --rn-warn: #b45309;
  --rn-warn-soft: rgba(217, 119, 6, 0.14);
  --rn-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--rn-font);
  color: var(--rn-ink);
}

:host([theme="dark"]) {
  --rn-bg: var(--dp-surface, #1d1f24);
  --rn-subtle: var(--dp-surface-subtle, #262930);
  --rn-ink: var(--dp-ink, #f1f3f5);
  --rn-ink-2: var(--dp-ink-2, #cbd5e1);
  --rn-muted: var(--dp-muted, #94a3b8);
  --rn-accent: var(--dp-accent, #60a5fa);
  --rn-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --rn-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --rn-run: #38bdf8;
  --rn-warn: #fbbf24;
  --rn-warn-soft: rgba(251, 191, 36, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.shell {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.topbar {
  width: 100%;
  background: var(--rn-bg);
  border: 1px solid var(--rn-line);
  border-radius: var(--rn-radius);
  padding: 9px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.crumb {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--rn-ink);
}

.logo {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  background: var(--rn-ink);
  color: var(--rn-bg);
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 700;
}

.crumb-dim { color: var(--rn-muted); font-weight: 500; }

.pill {
  appearance: none;
  border: 1px solid var(--rn-line);
  background: var(--rn-subtle);
  color: var(--rn-ink);
  font-family: var(--rn-font);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  transition: background-color 140ms var(--rn-ease);
}

.p-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.p-dot.run { border: 1.8px solid var(--rn-run); }
.p-dot.warn { background: var(--rn-warn); }

.pop {
  width: 100%;
  max-width: 340px;
  background: var(--rn-bg);
  border: 1px solid var(--rn-line);
  border-radius: var(--rn-radius);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.p-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 13px 7px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--rn-muted);
}

.list { display: flex; flex-direction: column; padding: 0 6px 6px; }

.row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 8px;
  border-radius: 9px;
  transition: background-color 140ms var(--rn-ease);
}

.ring { width: 18px; height: 18px; flex: none; }

.info { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.r-title { font-size: 12.5px; font-weight: 600; color: var(--rn-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.r-step { font-size: 11.5px; color: var(--rn-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.right { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.frac { font-family: var(--rn-mono); font-size: 11.5px; color: var(--rn-muted); font-variant-numeric: tabular-nums; }

.need-tag {
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--rn-warn-soft);
  color: var(--rn-warn);
  font-size: 11px;
  font-weight: 600;
}

.icon-btn, .open-btn {
  appearance: none;
  border: 1px solid var(--rn-line);
  background: var(--rn-bg);
  color: var(--rn-ink);
  font-family: var(--rn-font);
  border-radius: 7px;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: background-color 140ms var(--rn-ease);
}

.icon-btn { width: 26px; height: 26px; padding: 0; color: var(--rn-muted); }
.open-btn { height: 24px; padding: 0 8px; font-size: 11.5px; font-weight: 600; }

.p-foot {
  border-top: 1px solid var(--rn-line);
  padding: 9px 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--rn-ink-2);
}

@media (hover: hover) and (pointer: fine) {
  .pill:hover, .row:hover, .icon-btn:hover, .open-btn:hover { background: var(--rn-subtle); color: var(--rn-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .pill, .row, .icon-btn, .open-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .pill,
:host([reduced-motion]) .row,
:host([reduced-motion]) .icon-btn,
:host([reduced-motion]) .open-btn { transition-duration: 1ms !important; }
`;

export class DpRunningNow extends HTMLElement {
  static observedAttributes = ["workspace", "open", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tasks = [];
    this._open = true;
    this._lastOpened = "";

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="shell"></div>`;
    this._shell = this.shadowRoot.querySelector(".shell");
  }

  connectedCallback() {
    if (this.hasAttribute("open")) this._open = this.getAttribute("open") !== "false";
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "open") this._open = next !== "false";
    this._render();
  }

  set tasks(arr) {
    this._tasks = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }

  get runningCount() { return this._tasks.filter((t) => t.state === "running").length; }
  get needsCount() { return this._tasks.filter((t) => t.state === "needs-you").length; }

  togglePause(id) {
    const t = this._tasks.find((x) => x.id === id);
    if (!t) return;
    t.state = t.state === "paused" ? "running" : "paused";
    this._render();
    this.dispatchEvent(new CustomEvent("dp-task-control", { bubbles: true, composed: true, detail: { id, state: t.state } }));
  }

  openTask(id) {
    const t = this._tasks.find((x) => x.id === id);
    if (!t) return;
    t.state = "done";
    t.done = t.total;
    t.step = "已确认并完成";
    this._lastOpened = t.title;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-task-control", { bubbles: true, composed: true, detail: { id, action: "open", state: t.state } }));
  }

  _ringSvg(t) {
    const r = 7;
    const c = 2 * Math.PI * r;
    const ratio = t.total ? Math.min(1, t.done / t.total) : 0;
    const stroke = t.state === "done" ? "var(--rn-accent)" : t.state === "paused" ? "var(--rn-muted)" : "var(--rn-warn)";
    return `<svg class="ring" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="${r}" fill="none" stroke="var(--rn-line)" stroke-width="2"/>
      <circle cx="9" cy="9" r="${r}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - ratio)).toFixed(1)}" transform="rotate(-90 9 9)"/>
    </svg>`;
  }

  _render() {
    const ws = this.getAttribute("workspace") || "工作区 / 后台任务";
    const runCnt = this.runningCount;
    const needCnt = this.needsCount;

    this._shell.innerHTML = "";
    const bar = document.createElement("div");
    bar.className = "topbar";
    bar.setAttribute("part", "surface");
    bar.innerHTML = `
      <span class="crumb"><span class="logo">A</span><span>${ws}</span></span>
      <button class="pill" type="button" aria-expanded="${this._open}">
        <span class="p-dot run"></span><span><b>${runCnt}</b> 运行中</span>
        ${needCnt > 0 ? `<span style="opacity:.45">·</span><span class="p-dot warn"></span><span><b>${needCnt}</b> 待处理</span>` : ""}
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="${this._open ? "m4.5 9.5 3.5-3.5 3.5 3.5" : "m4.5 6.5 3.5 3.5 3.5-3.5"}"/></svg>
      </button>
    `;
    bar.querySelector(".pill").addEventListener("click", () => { this._open = !this._open; this._render(); });
    this._shell.appendChild(bar);

    if (!this._open) return;

    const pop = document.createElement("div");
    pop.className = "pop";
    pop.innerHTML = `<div class="p-head"><span>后台任务</span><span>${this._tasks.length}</span></div><div class="list"></div><div class="p-foot"><span>${this._lastOpened ? `刚确认：${this._lastOpened}` : "保持固定排序，行位不跳动"}</span><span>›</span></div>`;
    const list = pop.querySelector(".list");

    for (const t of this._tasks) {
      const row = document.createElement("div");
      row.className = "row";
      const rightHtml = t.state === "needs-you"
        ? `<span class="need-tag">待确认</span><button class="open-btn" type="button">处理</button>`
        : t.state === "done"
          ? `<span class="frac">完成</span>`
          : `<span class="frac">${t.done}/${t.total}</span><button class="icon-btn" type="button" aria-label="${t.state === "paused" ? "继续任务" : "暂停任务"}">${
              t.state === "paused"
                ? `<svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.5 12.5 8 5 12.5z"/></svg>`
                : `<svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3.5" width="2.8" height="9" rx="1"/><rect x="9.2" y="3.5" width="2.8" height="9" rx="1"/></svg>`
            }</button>`;

      row.innerHTML = `${this._ringSvg(t)}<div class="info"><span class="r-title"></span><span class="r-step"></span></div><div class="right">${rightHtml}</div>`;
      row.querySelector(".r-title").textContent = t.title;
      row.querySelector(".r-step").textContent = t.state === "paused" ? `已暂停 · ${t.step}` : t.step;
      row.querySelector(".icon-btn")?.addEventListener("click", () => this.togglePause(t.id));
      row.querySelector(".open-btn")?.addEventListener("click", () => this.openTask(t.id));
      list.appendChild(row);
    }

    this._shell.appendChild(pop);
  }
}

if (!customElements.get("dp-running-now")) {
  customElements.define("dp-running-now", DpRunningNow);
}
