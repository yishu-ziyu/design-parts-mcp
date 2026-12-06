// Visual reference: affectui.com public Agent Inbox showcase (https://www.affectui.com/components/agent-inbox)
// Implemented from scratch as a zero-dependency native Web Component (<dp-agent-inbox>) with status filter tabs, expandable step traces & inline approve/reject/retry actions.

const STYLES = `
:host {
  --ai-bg: var(--dp-surface, #ffffff);
  --ai-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --ai-ink: var(--dp-ink, #17181a);
  --ai-ink-2: var(--dp-ink-2, #3d3d3a);
  --ai-muted: var(--dp-muted, #787874);
  --ai-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --ai-radius: var(--dp-radius, 15px);
  --ai-accent: var(--dp-accent, #2558e8);
  --ai-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --ai-warn: #b45309;
  --ai-warn-soft: rgba(217, 119, 6, 0.12);
  --ai-danger: var(--dp-danger, #c93b2b);
  --ai-danger-soft: rgba(201, 59, 43, 0.12);
  --ai-good: var(--dp-success, #1f7a4c);
  --ai-good-soft: rgba(31, 122, 76, 0.12);
  --ai-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ai-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ai-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(500px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ai-font);
  color: var(--ai-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ai-bg: var(--dp-surface, #1c1d21);
  --ai-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --ai-ink: var(--dp-ink, #f2f2f0);
  --ai-ink-2: var(--dp-ink-2, #c8c8c2);
  --ai-muted: var(--dp-muted, #92928c);
  --ai-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --ai-accent: var(--dp-accent, #5b8cff);
  --ai-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --ai-warn: #fbbf24;
  --ai-warn-soft: rgba(245, 158, 11, 0.16);
  --ai-danger: var(--dp-danger, #f06a5c);
  --ai-danger-soft: rgba(240, 106, 92, 0.16);
  --ai-good: var(--dp-success, #4ec283);
  --ai-good-soft: rgba(78, 194, 131, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--ai-bg);
  border: 1px solid var(--ai-line);
  border-radius: var(--ai-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.head {
  padding: 12px 14px 10px;
  border-bottom: 1px solid var(--ai-line);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.h-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.title { font-size: 13.5px; font-weight: 700; color: var(--ai-ink); }
.summary { font-family: var(--ai-mono); font-size: 11.5px; color: var(--ai-muted); font-variant-numeric: tabular-nums; }

.tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.tab {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ai-muted);
  font-family: var(--ai-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.tab[aria-pressed="true"] {
  background: var(--ai-subtle);
  border-color: var(--ai-line);
  color: var(--ai-ink);
}

.t-cnt { font-family: var(--ai-mono); font-size: 10.5px; opacity: 0.8; }

.list { display: flex; flex-direction: column; }

.row {
  border-bottom: 1px solid var(--ai-line);
  padding: 11px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.row:last-child { border-bottom: 0; }

.row-head {
  width: 100%;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  font-family: var(--ai-font);
}

.rh-left { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.r-title { font-size: 13px; font-weight: 600; color: var(--ai-ink); }
.r-desc { font-size: 12px; color: var(--ai-muted); line-height: 1.45; }

.badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  flex-shrink: 0;
}

.badge.needs { background: var(--ai-warn-soft); color: var(--ai-warn); }
.badge.running { background: var(--ai-accent-soft); color: var(--ai-accent); }
.badge.failed { background: var(--ai-danger-soft); color: var(--ai-danger); }
.badge.done { background: var(--ai-good-soft); color: var(--ai-good); }

.meta-line {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--ai-mono);
  font-size: 11px;
  color: var(--ai-muted);
}

.trace {
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--ai-subtle);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.t-step {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ai-ink-2);
}

.t-time { font-family: var(--ai-mono); font-size: 10.5px; color: var(--ai-muted); flex-shrink: 0; }

.acts {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  padding-top: 4px;
}

.btn {
  appearance: none;
  border: 1px solid var(--ai-line);
  background: var(--ai-bg);
  color: var(--ai-ink);
  font-family: var(--ai-font);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.btn.primary {
  background: var(--ai-ink);
  border-color: var(--ai-ink);
  color: var(--ai-bg);
  font-weight: 600;
}

.empty { padding: 24px 14px; text-align: center; font-size: 12.5px; color: var(--ai-muted); }

@media (hover: hover) and (pointer: fine) {
  .tab:not([aria-pressed="true"]):hover { color: var(--ai-ink); }
  .btn:not(.primary):hover { background: var(--ai-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .tab, .btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .tab,
:host([reduced-motion]) .btn { transition-duration: 1ms !important; }
`;

const TABS = [
  { id: "all", label: "全部" },
  { id: "needs", label: "待你处理" },
  { id: "running", label: "运行中" },
  { id: "failed", label: "失败" },
  { id: "done", label: "已完成" },
];

const STATUS_LABEL = { needs: "待确认", running: "运行中", failed: "失败", done: "已完成" };

export class DpAgentInbox extends HTMLElement {
  static observedAttributes = ["filter", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tasks = [];
    this._filter = "all";
    this._expanded = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <div class="h-top">
            <span class="title">后台任务收件箱</span>
            <span class="summary"></span>
          </div>
          <div class="tabs" role="group" aria-label="任务状态筛选"></div>
        </div>
        <div class="list"></div>
      </div>
    `;
    this._sumEl = this.shadowRoot.querySelector(".summary");
    this._tabsEl = this.shadowRoot.querySelector(".tabs");
    this._listEl = this.shadowRoot.querySelector(".list");
  }

  connectedCallback() {
    if (this.getAttribute("filter")) this._filter = this.getAttribute("filter");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "filter" && next) this._filter = next;
    this._render();
  }

  set tasks(arr) {
    this._tasks = Array.isArray(arr) ? structuredClone(arr) : [];
    const firstNeeds = this._tasks.find((t) => t.status === "needs") || this._tasks[0];
    this._expanded = firstNeeds?.id ?? null;
    this._render();
  }

  act(id, action) {
    const t = this._tasks.find((x) => x.id === id);
    if (!t) return;
    if (action === "approve") {
      t.status = "done";
      t.steps = [...(t.steps || []), { text: "已批准并完成执行", ago: "刚刚" }];
    } else if (action === "reject") {
      t.status = "failed";
      t.steps = [...(t.steps || []), { text: "已由人工拒绝终止", ago: "刚刚" }];
    } else if (action === "retry") {
      t.status = "running";
      t.steps = [...(t.steps || []), { text: "已重新发起任务运行", ago: "刚刚" }];
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-task-action", { bubbles: true, composed: true, detail: { id, action, status: t.status } }));
  }

  _render() {
    const needsCnt = this._tasks.filter((t) => t.status === "needs").length;
    this._sumEl.textContent = `${needsCnt} 项待确认 · 共 ${this._tasks.length} 项`;

    this._tabsEl.innerHTML = "";
    for (const tab of TABS) {
      const cnt = tab.id === "all" ? this._tasks.length : this._tasks.filter((t) => t.status === tab.id).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tab";
      b.setAttribute("aria-pressed", String(this._filter === tab.id));
      b.innerHTML = `<span>${tab.label}</span><span class="t-cnt">${cnt}</span>`;
      b.addEventListener("click", () => { this._filter = tab.id; this._render(); });
      this._tabsEl.appendChild(b);
    }

    const shown = this._filter === "all" ? this._tasks : this._tasks.filter((t) => t.status === this._filter);
    this._listEl.innerHTML = "";
    if (!shown.length) {
      this._listEl.innerHTML = `<div class="empty">当前筛选下没有任务</div>`;
      return;
    }

    for (const t of shown) {
      const isOpen = this._expanded === t.id;
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `
        <button class="row-head" type="button" aria-expanded="${isOpen}">
          <span class="rh-left">
            <span class="r-title"></span>
            <span class="r-desc"></span>
          </span>
          <span class="badge ${t.status}">${STATUS_LABEL[t.status] || t.status}</span>
        </button>
        <div class="meta-line"><span>${t.model || ""}</span><span>·</span><span>${t.elapsed || ""}</span></div>
      `;
      row.querySelector(".r-title").textContent = t.title;
      row.querySelector(".r-desc").textContent = t.summary || "";
      row.querySelector(".row-head").addEventListener("click", () => {
        this._expanded = isOpen ? null : t.id;
        this._render();
      });

      if (isOpen) {
        const trace = document.createElement("div");
        trace.className = "trace";
        for (const st of t.steps || []) {
          const line = document.createElement("div");
          line.className = "t-step";
          line.innerHTML = `<span>• ${st.text}</span><span class="t-time">${st.ago || ""}</span>`;
          trace.appendChild(line);
        }
        const acts = document.createElement("div");
        acts.className = "acts";
        if (t.status === "needs") {
          const rej = document.createElement("button");
          rej.type = "button"; rej.className = "btn"; rej.textContent = "拒绝";
          rej.addEventListener("click", () => this.act(t.id, "reject"));
          const app = document.createElement("button");
          app.type = "button"; app.className = "btn primary"; app.textContent = "批准执行";
          app.addEventListener("click", () => this.act(t.id, "approve"));
          acts.append(rej, app);
        } else if (t.status === "failed") {
          const ret = document.createElement("button");
          ret.type = "button"; ret.className = "btn primary"; ret.textContent = "重试任务";
          ret.addEventListener("click", () => this.act(t.id, "retry"));
          acts.append(ret);
        }
        if (acts.children.length) trace.appendChild(acts);
        row.appendChild(trace);
      }
      this._listEl.appendChild(row);
    }
  }
}

if (!customElements.get("dp-agent-inbox")) {
  customElements.define("dp-agent-inbox", DpAgentInbox);
}
