/**
 * <dp-agent-branches> — 多分支并行合流图
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/agent-branches）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * Git 风格彩色分叉与汇合曲线、主控虚线等待、阶段进度切换与底部各分支 200k 上下文窗口占用对比。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --ab-bg: var(--dp-surface, #ffffff);
  --ab-subtle: var(--dp-surface-subtle, #f4f5f7);
  --ab-ink: var(--dp-ink, #171717);
  --ab-ink-2: var(--dp-ink-2, #404040);
  --ab-muted: var(--dp-muted, #737373);
  --ab-accent: var(--dp-accent, #2558e8);
  --ab-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --ab-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --ab-radius: var(--dp-radius, 14px);
  --ab-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ab-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --ab-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--ab-font);
  color: var(--ab-ink);
}

:host([theme="dark"]) {
  --ab-bg: var(--dp-surface, #1d1f24);
  --ab-subtle: var(--dp-surface-subtle, #262930);
  --ab-ink: var(--dp-ink, #f1f3f5);
  --ab-ink-2: var(--dp-ink-2, #cbd5e1);
  --ab-muted: var(--dp-muted, #94a3b8);
  --ab-accent: var(--dp-accent, #60a5fa);
  --ab-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --ab-line: var(--dp-line, rgba(255, 255, 255, 0.1));
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--ab-bg);
  border: 1px solid var(--ab-line);
  border-radius: var(--ab-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--ab-line);
}

.h-left { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; }
.title { font-weight: 650; color: var(--ab-ink); }
.status { font-size: 12px; color: var(--ab-muted); }

.h-right { display: inline-flex; align-items: center; gap: 6px; }
.clock {
  font-family: var(--ab-mono);
  font-size: 11.5px;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--ab-subtle);
  color: var(--ab-ink-2);
  font-variant-numeric: tabular-nums;
}

.step-btn {
  appearance: none;
  border: 1px solid var(--ab-line);
  background: var(--ab-bg);
  color: var(--ab-ink);
  font-family: var(--ab-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  cursor: pointer;
}

.graph-wrap {
  padding: 12px 14px 10px;
  overflow-x: auto;
}

.svg {
  display: block;
  width: 100%;
  min-width: 480px;
  height: auto;
}

.ctx-box {
  border-top: 1px solid var(--ab-line);
  padding: 11px 14px 13px;
  background: var(--ab-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ctx-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--ab-muted);
}

.ctx-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px 14px;
}

@media (max-width: 460px) {
  .ctx-grid { grid-template-columns: 1fr; }
}

.ctx-row {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  padding: 4px 6px;
  border-radius: 7px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: var(--ab-ink);
  font-family: var(--ab-font);
  text-align: left;
  transition: background-color 140ms var(--ab-ease), border-color 140ms var(--ab-ease);
}

.ctx-row.active {
  background: var(--ab-bg);
  border-color: var(--ab-line);
}

.c-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

.dot { width: 7px; height: 7px; border-radius: 2px; flex: none; }

.bar {
  display: block;
  height: 5px;
  border-radius: 999px;
  background: var(--ab-line);
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 260ms var(--ab-ease);
}

.c-val {
  font-family: var(--ab-mono);
  font-size: 11px;
  color: var(--ab-muted);
  font-variant-numeric: tabular-nums;
  min-width: 34px;
  text-align: right;
}

@media (hover: hover) and (pointer: fine) {
  .step-btn:hover, .ctx-row:hover { background: var(--ab-bg); }
}

@media (prefers-reduced-motion: reduce) {
  .fill, .ctx-row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .fill,
:host([reduced-motion]) .ctx-row { transition-duration: 1ms !important; }
`;

export class DpAgentBranches extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._run = null;
    this._phase = 1; // 0 = 拆分中, 1 = 并行中, 2 = 已汇合
    this._selectedId = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set runData(obj) {
    this._run = obj ? structuredClone(obj) : null;
    this._phase = 1;
    this._selectedId = null;
    this._render();
  }

  get phase() { return this._phase; }

  nextPhase() {
    this._phase = (this._phase + 1) % 3;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-phase-change", { bubbles: true, composed: true, detail: { phase: this._phase } }));
  }

  _render() {
    this._card.innerHTML = "";
    const r = this._run;
    if (!r) return;

    const phaseMeta = [
      { label: "主控拆解任务", clock: "0:08 / 1:04", join: "0/3", pct: 0.25 },
      { label: `${r.branches.length} 个子代理并行运行中`, clock: "0:34 / 1:04", join: "2/3", pct: 0.68 },
      { label: "全部分支已汇合并成稿", clock: "1:04 / 1:04", join: "3/3", pct: 1 },
    ][this._phase];

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="title"></span><span class="status">${phaseMeta.label}</span></span>
      <span class="h-right"><span class="clock">${phaseMeta.clock}</span><button class="step-btn" type="button">切换阶段</button></span>
    `;
    head.querySelector(".title").textContent = this.getAttribute("title") || r.title || "多分支并行运行";
    head.querySelector(".step-btn").addEventListener("click", () => this.nextPhase());
    this._card.appendChild(head);

    const W = 540;
    const H = 190;
    const leadY = 34;
    const forkX = 112;
    const joinX = 416;
    const endX = 516;
    const laneYs = [82, 124, 166];

    const paths = [];
    const pills = [];
    // 1. Background rails & curves first (always behind pills and badges)
    paths.push(`<line x1="98" y1="${leadY}" x2="${forkX}" y2="${leadY}" stroke="var(--ab-accent)" stroke-width="2"/>`);
    paths.push(`<line x1="${forkX}" y1="${leadY}" x2="${joinX - 18}" y2="${leadY}" stroke="var(--ab-accent)" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.55"/>`);
    paths.push(`<line x1="${joinX + 18}" y1="${leadY}" x2="${joinX + 14 + 84}" y2="${leadY}" stroke="var(--ab-accent)" stroke-width="2" opacity="${this._phase === 2 ? 1 : 0.28}"/>`);

    r.branches.forEach((b, i) => {
      const y = laneYs[i] || 82 + i * 42;
      const active = !this._selectedId || this._selectedId === b.id;
      const op = active ? 1 : 0.28;
      const done = this._phase === 2 || (this._phase === 1 && i < 2);
      paths.push(`<path d="M ${forkX} ${leadY} C ${forkX + 24} ${leadY}, ${forkX + 16} ${y}, ${forkX + 44} ${y}" fill="none" stroke="${b.color}" stroke-width="1.8" opacity="${op}"/>`);
      paths.push(`<path d="M ${joinX - 38} ${y} C ${joinX - 16} ${y}, ${joinX - 24} ${leadY}, ${joinX} ${leadY}" fill="none" stroke="${b.color}" stroke-width="1.8" stroke-dasharray="${done ? "" : "4 3"}" opacity="${done ? op : op * 0.45}"/>`);
      paths.push(`<line x1="${forkX + 44}" y1="${y}" x2="${joinX - 38}" y2="${y}" stroke="${b.color}" stroke-width="1.8" opacity="${op * 0.45}"/>`);

      pills.push(`<text x="${forkX + 46}" y="${y - 11}" font-size="10.5" font-weight="600" fill="${b.color}" opacity="${op}">${b.name}</text>`);
      const stepW = 104;
      b.steps.slice(0, 2).forEach((st, si) => {
        const sx = forkX + 44 + si * (stepW + 8);
        const stepActive = this._phase === 2 || (this._phase === 1 && (si === 0 || i < 2)) || (this._phase === 0 && si === 0);
        pills.push(`<rect x="${sx}" y="${y - 7}" width="${stepW}" height="22" rx="6" fill="var(--ab-bg)"/>`);
        pills.push(`<rect x="${sx}" y="${y - 7}" width="${stepW}" height="22" rx="6" fill="${stepActive ? b.soft : "var(--ab-subtle)"}" stroke="${stepActive ? b.color : "var(--ab-line)"}" stroke-width="1" opacity="${op}"/>`);
        pills.push(`<text x="${sx + stepW / 2}" y="${y + 8}" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--ab-ink)" opacity="${op}">${st}</text>`);
      });
    });

    // 2. Foreground lead pills, fork dot & join badge on top of all lines
    pills.push(`<rect x="22" y="22" width="76" height="24" rx="7" fill="var(--ab-bg)"/>`);
    pills.push(`<rect x="22" y="22" width="76" height="24" rx="7" fill="var(--ab-accent-soft)" stroke="var(--ab-accent)" stroke-width="1"/>`);
    pills.push(`<text x="60" y="38" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ab-accent)">规划拆解</text>`);

    pills.push(`<rect x="${joinX + 26}" y="22" width="84" height="24" rx="7" fill="var(--ab-bg)"/>`);
    pills.push(`<rect x="${joinX + 26}" y="22" width="84" height="24" rx="7" fill="${this._phase === 2 ? "var(--ab-accent-soft)" : "var(--ab-subtle)"}" stroke="${this._phase === 2 ? "var(--ab-accent)" : "var(--ab-line)"}" stroke-width="1"/>`);
    pills.push(`<text x="${joinX + 68}" y="38" text-anchor="middle" font-size="11" font-weight="600" fill="${this._phase === 2 ? "var(--ab-accent)" : "var(--ab-muted)"}">汇总定稿</text>`);

    pills.push(`<circle cx="${forkX}" cy="${leadY}" r="4.5" fill="var(--ab-bg)" stroke="var(--ab-accent)" stroke-width="2"/>`);
    pills.push(`<rect x="${joinX - 18}" y="24" width="36" height="20" rx="10" fill="var(--ab-bg)" stroke="var(--ab-accent)" stroke-width="1.2"/>`);
    pills.push(`<text x="${joinX}" y="38" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ab-accent)">${phaseMeta.join}</text>`);

    const gWrap = document.createElement("div");
    gWrap.className = "graph-wrap";
    gWrap.innerHTML = `<svg class="svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="多分支并行合流图">${paths.join("")}${pills.join("")}</svg>`;
    this._card.appendChild(gWrap);

    const ctx = document.createElement("div");
    ctx.className = "ctx-box";
    ctx.innerHTML = `<div class="ctx-head"><span>各分支上下文占用（点击筛选高亮分支）</span><span>每窗口上限 200k</span></div><div class="ctx-grid"></div>`;
    const grid = ctx.querySelector(".ctx-grid");

    const allRows = [{ id: "lead", name: r.leadName || "主控代理", color: "var(--ab-accent)", k: r.leadK || 7 }, ...r.branches];
    for (const item of allRows) {
      const usedK = item.id === "lead" ? item.k : Math.round(item.k * phaseMeta.pct);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ctx-row" + (this._selectedId === item.id ? " active" : "");
      btn.innerHTML = `
        <span class="c-name"><span class="dot" style="background:${item.color}"></span><span></span></span>
        <span class="bar"><span class="fill" style="width:${Math.min(100, (usedK / 200) * 100)}%;background:${item.color}"></span></span>
        <span class="c-val">${usedK}k</span>
      `;
      btn.querySelector(".c-name span:last-child").textContent = item.name;
      btn.addEventListener("click", () => {
        if (item.id === "lead") this._selectedId = null;
        else this._selectedId = this._selectedId === item.id ? null : item.id;
        this._render();
      });
      grid.appendChild(btn);
    }

    this._card.appendChild(ctx);
  }
}

if (!customElements.get("dp-agent-branches")) {
  customElements.define("dp-agent-branches", DpAgentBranches);
}
