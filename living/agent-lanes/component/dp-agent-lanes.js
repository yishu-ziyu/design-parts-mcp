/**
 * <dp-agent-lanes> — 实时并行泳道轴
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/agent-lanes）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 每位 Agent 独占一条横向时间泳道，展示进行中任务、交接流向箭头与挂在待确认块上的就地审批。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --al2-bg: var(--dp-surface, #ffffff);
  --al2-subtle: var(--dp-surface-subtle, #f4f5f7);
  --al2-ink: var(--dp-ink, #171717);
  --al2-ink-2: var(--dp-ink-2, #404040);
  --al2-muted: var(--dp-muted, #737373);
  --al2-accent: var(--dp-accent, #2558e8);
  --al2-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --al2-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --al2-radius: var(--dp-radius, 14px);
  --al2-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --al2-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --al2-warn: #b45309;
  --al2-warn-soft: rgba(217, 119, 6, 0.15);
  --al2-danger: #dc2626;
  --al2-danger-soft: rgba(220, 38, 38, 0.12);
  --al2-ok: #15803d;
  --al2-ok-soft: rgba(22, 163, 74, 0.13);
  --al2-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--al2-font);
  color: var(--al2-ink);
}

:host([theme="dark"]) {
  --al2-bg: var(--dp-surface, #1d1f24);
  --al2-subtle: var(--dp-surface-subtle, #262930);
  --al2-ink: var(--dp-ink, #f1f3f5);
  --al2-ink-2: var(--dp-ink-2, #cbd5e1);
  --al2-muted: var(--dp-muted, #94a3b8);
  --al2-accent: var(--dp-accent, #60a5fa);
  --al2-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --al2-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --al2-warn: #fbbf24;
  --al2-warn-soft: rgba(251, 191, 36, 0.18);
  --al2-danger: #f87171;
  --al2-danger-soft: rgba(248, 113, 113, 0.16);
  --al2-ok: #4ade80;
  --al2-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--al2-bg);
  border: 1px solid var(--al2-line);
  border-radius: var(--al2-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--al2-line);
}

.h-left { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 13px; }
.title { font-weight: 650; }
.stat { font-size: 12px; color: var(--al2-muted); font-variant-numeric: tabular-nums; }
.stat.run { color: var(--al2-accent); font-weight: 600; }
.stat.warn { color: var(--al2-warn); font-weight: 600; }

.win-btn {
  appearance: none;
  border: 1px solid var(--al2-line);
  background: var(--al2-subtle);
  color: var(--al2-ink-2);
  font-family: var(--al2-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  cursor: pointer;
}

.body { overflow-x: auto; padding: 10px 14px 12px; }

.grid { min-width: 470px; display: flex; flex-direction: column; gap: 6px; }

.axis {
  display: grid;
  grid-template-columns: 116px 1fr;
  align-items: center;
  gap: 10px;
  padding-bottom: 4px;
}

.ticks {
  display: flex;
  justify-content: space-between;
  font-family: var(--al2-mono);
  font-size: 10.5px;
  color: var(--al2-muted);
}

.now-pill {
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--al2-accent-soft);
  color: var(--al2-accent);
  font-weight: 700;
}

.lane {
  display: grid;
  grid-template-columns: 116px 1fr;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 4px 0;
  border-top: 1px solid var(--al2-line);
}

.agent { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.a-top { display: flex; align-items: center; gap: 5px; }
.a-name { font-size: 12.5px; font-weight: 600; color: var(--al2-ink); }
.a-model { font-size: 10.5px; color: var(--al2-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.a-tag {
  padding: 1px 5px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 600;
  background: var(--al2-subtle);
  color: var(--al2-muted);
}

.a-tag.warn { background: var(--al2-warn-soft); color: var(--al2-warn); }

.track {
  position: relative;
  height: 32px;
  background: linear-gradient(90deg, transparent 98.5%, var(--al2-accent-soft) 98.5%);
}

.block {
  position: absolute;
  top: 2px;
  height: 28px;
  border-radius: 8px;
  padding: 0 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 500;
  border: 1px solid var(--al2-line);
  background: var(--al2-subtle);
  color: var(--al2-ink);
  overflow: hidden;
  white-space: nowrap;
  cursor: pointer;
  transition: transform 140ms var(--al2-ease);
}

.block.running { background: var(--al2-accent-soft); border-color: var(--al2-accent); color: var(--al2-accent); font-weight: 600; }
.block.waiting { background: var(--al2-warn-soft); border-color: var(--al2-warn); color: var(--al2-warn); font-weight: 600; }
.block.failed { background: var(--al2-danger-soft); border-color: var(--al2-danger); color: var(--al2-danger); }
.block.approved { background: var(--al2-ok-soft); border-color: var(--al2-ok); color: var(--al2-ok); }

.b-txt { overflow: hidden; text-overflow: ellipsis; }

.approve-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--al2-line);
  background: var(--al2-subtle);
  font-size: 12px;
}

.ap-info { color: var(--al2-ink-2); }
.ap-btns { display: inline-flex; gap: 6px; }

.btn {
  appearance: none;
  border: 1px solid var(--al2-line);
  background: var(--al2-bg);
  color: var(--al2-ink);
  font-family: var(--al2-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.btn.primary { background: var(--al2-ink); border-color: var(--al2-ink); color: var(--al2-bg); }

@media (hover: hover) and (pointer: fine) {
  .block:hover { transform: translateY(-1px); }
  .win-btn:hover, .btn:not(.primary):hover { background: var(--al2-bg); }
}

@media (prefers-reduced-motion: reduce) {
  .block { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .block { transition-duration: 1ms !important; }
`;

export class DpAgentLanes extends HTMLElement {
  static observedAttributes = ["window", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._agents = [];
    this._tasks = [];
    this._window = "30m";
    this._focusedTaskId = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set laneData(obj) {
    if (!obj) return;
    this._agents = structuredClone(obj.agents || []);
    this._tasks = structuredClone(obj.tasks || []);
    this._focusedTaskId = this._tasks.find((t) => t.status === "waiting")?.id ?? null;
    this._render();
  }

  get waitingCount() { return this._tasks.filter((t) => t.status === "waiting").length; }

  resolveTask(id, decision) {
    const t = this._tasks.find((x) => x.id === id);
    if (!t) return;
    t.status = decision === "approve" ? "approved" : "failed";
    this._focusedTaskId = this._tasks.find((x) => x.status === "waiting")?.id ?? null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-lane-decision", { bubbles: true, composed: true, detail: { id, decision } }));
  }

  _render() {
    this._card.innerHTML = "";
    const runCnt = this._tasks.filter((t) => t.status === "running").length;
    const waitCnt = this.waitingCount;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left">
        <span class="title">并行泳道</span>
        <span class="stat run">● ${runCnt} 运行中</span>
        <span class="stat${waitCnt ? " warn" : ""}">● ${waitCnt} 待确认</span>
      </span>
      <button class="win-btn" type="button">${this._window === "30m" ? "近 30 分钟" : "近 2 小时"}</button>
    `;
    head.querySelector(".win-btn").addEventListener("click", () => {
      this._window = this._window === "30m" ? "2h" : "30m";
      this._render();
    });
    this._card.appendChild(head);

    const body = document.createElement("div");
    body.className = "body";
    const grid = document.createElement("div");
    grid.className = "grid";

    const ticks = this._window === "30m"
      ? ["-25m", "-20m", "-15m", "-10m", "-5m"]
      : ["-100m", "-80m", "-60m", "-40m", "-20m"];

    const axis = document.createElement("div");
    axis.className = "axis";
    axis.innerHTML = `<span></span><div class="ticks">${ticks.map((t) => `<span>${t}</span>`).join("")}<span class="now-pill">现在</span></div>`;
    grid.appendChild(axis);

    for (const ag of this._agents) {
      const agTasks = this._tasks.filter((t) => t.agentId === ag.id);
      const hasWait = agTasks.some((t) => t.status === "waiting");
      const hasRun = agTasks.some((t) => t.status === "running");

      const lane = document.createElement("div");
      lane.className = "lane";
      lane.innerHTML = `
        <div class="agent">
          <span class="a-top">
            <span class="a-name"></span>
            ${hasWait ? `<span class="a-tag warn">待确认</span>` : !hasRun ? `<span class="a-tag">空闲</span>` : ""}
          </span>
          <span class="a-model"></span>
        </div>
        <div class="track"></div>
      `;
      lane.querySelector(".a-name").textContent = ag.name;
      lane.querySelector(".a-model").textContent = ag.model || "";

      const track = lane.querySelector(".track");
      for (const t of agTasks) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `block ${t.status}`;
        b.style.left = `${t.start}%`;
        b.style.width = `${t.width}%`;
        b.innerHTML = `<span class="b-txt"></span>${t.handoff ? `<span title="已交接给下游泳道">↳</span>` : ""}`;
        b.querySelector(".b-txt").textContent = t.title;
        b.addEventListener("click", () => { this._focusedTaskId = t.id; this._render(); });
        track.appendChild(b);
      }
      grid.appendChild(lane);
    }

    body.appendChild(grid);
    this._card.appendChild(body);

    const focused = this._tasks.find((t) => t.id === this._focusedTaskId);
    const bar = document.createElement("div");
    bar.className = "approve-bar";
    bar.setAttribute("aria-live", "polite");
    if (focused && focused.status === "waiting") {
      bar.innerHTML = `
        <span class="ap-info">待确认：<b>${focused.title}</b>（${focused.note || "执行前需要你放行"}）</span>
        <span class="ap-btns">
          <button class="btn rej-btn" type="button">拒绝</button>
          <button class="btn primary app-btn" type="button">批准执行</button>
        </span>
      `;
      bar.querySelector(".rej-btn").addEventListener("click", () => this.resolveTask(focused.id, "reject"));
      bar.querySelector(".app-btn").addEventListener("click", () => this.resolveTask(focused.id, "approve"));
    } else if (focused) {
      bar.innerHTML = `<span class="ap-info">已选中「${focused.title}」· 状态：${focused.status === "running" ? "运行中" : focused.status === "approved" ? "已批准" : focused.status === "failed" ? "已失败/拒绝" : "已完成"}</span>`;
    } else {
      bar.innerHTML = `<span class="ap-info">所有泳道无阻塞待确认项，点击任意任务块查看状态</span>`;
    }
    this._card.appendChild(bar);
  }
}

if (!customElements.get("dp-agent-lanes")) {
  customElements.define("dp-agent-lanes", DpAgentLanes);
}
