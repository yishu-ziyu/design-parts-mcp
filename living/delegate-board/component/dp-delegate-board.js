/**
 * <dp-delegate-board> — 拖拽派单负载看板
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/delegate-board）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 左侧待派发任务可拖拽或点击指派给右侧各智能体，悬停即时预览预计忙碌截止时刻，支持自动均衡分派。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --db-bg: var(--dp-surface, #ffffff);
  --db-subtle: var(--dp-surface-subtle, #f4f5f7);
  --db-ink: var(--dp-ink, #171717);
  --db-ink-2: var(--dp-ink-2, #404040);
  --db-muted: var(--dp-muted, #737373);
  --db-accent: var(--dp-accent, #2558e8);
  --db-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --db-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --db-radius: var(--dp-radius, 14px);
  --db-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --db-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --db-ok: #15803d;
  --db-ok-soft: rgba(22, 163, 74, 0.13);
  --db-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--db-font);
  color: var(--db-ink);
}

:host([theme="dark"]) {
  --db-bg: var(--dp-surface, #1d1f24);
  --db-subtle: var(--dp-surface-subtle, #262930);
  --db-ink: var(--dp-ink, #f1f3f5);
  --db-ink-2: var(--dp-ink-2, #cbd5e1);
  --db-muted: var(--dp-muted, #94a3b8);
  --db-accent: var(--dp-accent, #60a5fa);
  --db-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --db-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --db-ok: #4ade80;
  --db-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--db-bg);
  border: 1px solid var(--db-line);
  border-radius: var(--db-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--db-line);
}

.h-left { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; }
.title { font-weight: 650; }
.sub { font-size: 12px; color: var(--db-muted); }

.auto-btn {
  appearance: none;
  border: 1px solid var(--db-accent);
  background: var(--db-accent-soft);
  color: var(--db-accent);
  font-family: var(--db-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.auto-btn:disabled { opacity: 0.4; cursor: default; }

.split {
  display: grid;
  grid-template-columns: 205px minmax(0, 1fr);
}

@media (max-width: 540px) {
  .split { grid-template-columns: 1fr; }
  .left { border-right: 0 !important; border-bottom: 1px solid var(--db-line); }
}

.left {
  padding: 10px;
  border-right: 1px solid var(--db-line);
  background: var(--db-subtle);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.col-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--db-muted);
  padding: 0 2px;
}

.task-card {
  appearance: none;
  border: 1px solid var(--db-line);
  background: var(--db-bg);
  color: var(--db-ink);
  font-family: var(--db-font);
  border-radius: 9px;
  padding: 8px 9px;
  text-align: left;
  cursor: grab;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: border-color 140ms var(--db-ease), transform 140ms var(--db-ease);
}

.task-card.selected { border-color: var(--db-accent); box-shadow: 0 0 0 2px var(--db-accent-soft); }
.t-name { font-size: 12px; font-weight: 600; }
.t-dur { font-size: 11px; color: var(--db-muted); font-family: var(--db-mono); }

.right {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.agent-card {
  border: 1px solid var(--db-line);
  border-radius: 10px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: var(--db-bg);
  transition: border-color 140ms var(--db-ease), background-color 140ms var(--db-ease);
}

.agent-card.targetable { cursor: pointer; }
.agent-card.drop-over { border-color: var(--db-accent); background: var(--db-accent-soft); }

.a-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.a-id { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.a-name { font-size: 12.5px; font-weight: 650; }
.a-meta { font-size: 11px; color: var(--db-muted); font-family: var(--db-mono); }

.busy-tag {
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  font-family: var(--db-mono);
  white-space: nowrap;
  background: var(--db-subtle);
  color: var(--db-ink-2);
}

.busy-tag.free { background: var(--db-ok-soft); color: var(--db-ok); }
.busy-tag.preview { background: var(--db-accent); color: #ffffff; }

.chips { display: flex; flex-wrap: wrap; gap: 5px; }
.chip {
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11px;
  background: var(--db-subtle);
  color: var(--db-ink-2);
  border: 1px solid var(--db-line);
}

.foot {
  padding: 8px 14px;
  border-top: 1px solid var(--db-line);
  font-size: 11.5px;
  color: var(--db-muted);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .task-card:hover { border-color: var(--db-accent); }
  .agent-card.targetable:hover { border-color: var(--db-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .task-card, .agent-card { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .task-card,
:host([reduced-motion]) .agent-card { transition-duration: 1ms !important; }
`;

function fmtClock(baseMin, addMin) {
  const tot = (baseMin + addMin) % (24 * 60);
  const h = String(Math.floor(tot / 60)).padStart(2, "0");
  const m = String(tot % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export class DpDelegateBoard extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._unassigned = [];
    this._agents = [];
    this._selectedTaskId = null;
    this._hoverAgentId = null;
    this._baseMin = 16 * 60 + 25; // 16:25

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set boardData(obj) {
    if (!obj) return;
    this._unassigned = structuredClone(obj.unassigned || []);
    this._agents = structuredClone(obj.agents || []);
    this._selectedTaskId = this._unassigned[0]?.id ?? null;
    this._hoverAgentId = null;
    this._render();
  }

  get unassignedCount() { return this._unassigned.length; }

  assign(taskId, agentId) {
    const idx = this._unassigned.findIndex((t) => t.id === taskId);
    const ag = this._agents.find((a) => a.id === agentId);
    if (idx === -1 || !ag) return;
    const [task] = this._unassigned.splice(idx, 1);
    ag.queue.push(task);
    this._selectedTaskId = this._unassigned[0]?.id ?? null;
    this._hoverAgentId = null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-assign", { bubbles: true, composed: true, detail: { taskId, agentId } }));
  }

  autoAssignAll() {
    while (this._unassigned.length > 0) {
      const task = this._unassigned[0];
      const best = [...this._agents].sort((a, b) => this._busyMins(a) - this._busyMins(b))[0];
      if (!best) break;
      this.assign(task.id, best.id);
    }
  }

  _busyMins(ag) {
    return (ag.queue || []).reduce((s, t) => s + (t.mins || 0), 0);
  }

  _totalCost() {
    return this._agents.reduce((sum, ag) => sum + this._busyMins(ag) * (ag.rate || 0), 0);
  }

  _render() {
    this._card.innerHTML = "";
    const selTask = this._unassigned.find((t) => t.id === this._selectedTaskId) || null;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="title">派单负载看板</span><span class="sub">拖拽或点选左侧任务交给右侧智能体</span></span>
      <button class="auto-btn" type="button" ${this._unassigned.length === 0 ? "disabled" : ""}>自动均衡分派</button>
    `;
    head.querySelector(".auto-btn").addEventListener("click", () => this.autoAssignAll());
    this._card.appendChild(head);

    const split = document.createElement("div");
    split.className = "split";

    const left = document.createElement("div");
    left.className = "left";
    left.innerHTML = `<div class="col-head"><span>待分配任务</span><span>${this._unassigned.length}</span></div>`;
    if (!this._unassigned.length) {
      left.innerHTML += `<span style="font-size:12px;color:var(--db-muted);padding:8px 2px">全部任务已派发完毕</span>`;
    } else {
      for (const t of this._unassigned) {
        const tc = document.createElement("button");
        tc.type = "button";
        tc.className = "task-card" + (this._selectedTaskId === t.id ? " selected" : "");
        tc.draggable = true;
        tc.innerHTML = `<span class="t-name"></span><span class="t-dur">约 ${t.mins} 分钟</span>`;
        tc.querySelector(".t-name").textContent = t.title;
        tc.addEventListener("click", () => { this._selectedTaskId = t.id; this._render(); });
        tc.addEventListener("dragstart", (e) => {
          this._selectedTaskId = t.id;
          e.dataTransfer?.setData("text/plain", t.id);
        });
        left.appendChild(tc);
      }
    }

    const right = document.createElement("div");
    right.className = "right";
    right.innerHTML = `<div class="col-head"><span>智能体队列</span><span style="font-family:var(--db-mono)">队列预估 ¥${this._totalCost().toFixed(2)}</span></div>`;

    for (const ag of this._agents) {
      const mins = this._busyMins(ag);
      const isHover = selTask && this._hoverAgentId === ag.id;
      const previewMins = isHover ? mins + selTask.mins : mins;

      const ac = document.createElement("div");
      ac.className = "agent-card" + (selTask ? " targetable" : "") + (isHover ? " drop-over" : "");
      const statusTxt = isHover
        ? `接单后忙至 ${fmtClock(this._baseMin, previewMins)}`
        : mins === 0
          ? "空闲"
          : `忙至 ${fmtClock(this._baseMin, mins)}`;

      ac.innerHTML = `
        <div class="a-top">
          <div class="a-id">
            <span class="a-name"></span>
            <span class="a-meta">${ag.model} · ¥${ag.rate.toFixed(2)}/分</span>
          </div>
          <span class="busy-tag${isHover ? " preview" : mins === 0 ? " free" : ""}">${statusTxt}</span>
        </div>
        ${ag.queue.length ? `<div class="chips">${ag.queue.map((q) => `<span class="chip">${q.title}</span>`).join("")}</div>` : ""}
      `;
      ac.querySelector(".a-name").textContent = ag.name;

      ac.addEventListener("pointerenter", () => { if (selTask) { this._hoverAgentId = ag.id; this._render(); } });
      ac.addEventListener("pointerleave", () => { if (this._hoverAgentId === ag.id) { this._hoverAgentId = null; this._render(); } });
      ac.addEventListener("dragover", (e) => { e.preventDefault(); if (this._hoverAgentId !== ag.id) { this._hoverAgentId = ag.id; this._render(); } });
      ac.addEventListener("drop", (e) => {
        e.preventDefault();
        const tid = e.dataTransfer?.getData("text/plain") || this._selectedTaskId;
        if (tid) this.assign(tid, ag.id);
      });
      ac.addEventListener("click", () => { if (selTask) this.assign(selTask.id, ag.id); });
      right.appendChild(ac);
    }

    split.append(left, right);
    this._card.appendChild(split);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.innerHTML = `<span>${selTask ? `已选中「${selTask.title}」，点击右侧任一智能体即可派单` : "当前无待派任务"}</span><span>基准时刻 16:25</span>`;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-delegate-board")) {
  customElements.define("dp-delegate-board", DpDelegateBoard);
}
