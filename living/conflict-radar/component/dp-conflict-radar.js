/**
 * <dp-conflict-radar> — 多分支冲突解决对照表
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/conflict-radar）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 文件 × 分支代理二维重叠对照表，点击冲突文件并排查看各方一句话改法并择一保留，全部解决后解锁合并。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --cr-bg: var(--dp-surface, #ffffff);
  --cr-subtle: var(--dp-surface-subtle, #f4f5f7);
  --cr-ink: var(--dp-ink, #171717);
  --cr-ink-2: var(--dp-ink-2, #404040);
  --cr-muted: var(--dp-muted, #737373);
  --cr-accent: var(--dp-accent, #2558e8);
  --cr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --cr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --cr-radius: var(--dp-radius, 14px);
  --cr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cr-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --cr-warn: #b45309;
  --cr-warn-soft: rgba(217, 119, 6, 0.15);
  --cr-ok: #15803d;
  --cr-ok-soft: rgba(22, 163, 74, 0.14);
  --cr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--cr-font);
  color: var(--cr-ink);
}

:host([theme="dark"]) {
  --cr-bg: var(--dp-surface, #1d1f24);
  --cr-subtle: var(--dp-surface-subtle, #262930);
  --cr-ink: var(--dp-ink, #f1f3f5);
  --cr-ink-2: var(--dp-ink-2, #cbd5e1);
  --cr-muted: var(--dp-muted, #94a3b8);
  --cr-accent: var(--dp-accent, #60a5fa);
  --cr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --cr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --cr-warn: #fbbf24;
  --cr-warn-soft: rgba(251, 191, 36, 0.18);
  --cr-ok: #4ade80;
  --cr-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--cr-bg);
  border: 1px solid var(--cr-line);
  border-radius: var(--cr-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--cr-line);
}

.h-left { display: flex; flex-direction: column; gap: 3px; }
.title { font-size: 13.5px; font-weight: 650; }
.legend { display: inline-flex; gap: 10px; font-size: 11px; color: var(--cr-muted); }
.lg { display: inline-flex; align-items: center; gap: 4px; }
.sw { width: 8px; height: 4px; border-radius: 99px; display: inline-block; }

.merge-btn {
  appearance: none;
  border: 1px solid var(--cr-ink);
  background: var(--cr-ink);
  color: var(--cr-bg);
  font-family: var(--cr-font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 8px;
  cursor: pointer;
}

.merge-btn:disabled {
  background: var(--cr-subtle);
  border-color: var(--cr-line);
  color: var(--cr-muted);
  cursor: not-allowed;
}

.tbl-wrap { overflow-x: auto; }

table {
  width: 100%;
  min-width: 440px;
  border-collapse: collapse;
  font-size: 12px;
}

th, td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--cr-line);
  text-align: center;
}

th:first-child, td:first-child { text-align: left; }

th {
  font-weight: 600;
  color: var(--cr-ink);
  background: var(--cr-subtle);
  font-size: 11.5px;
}

.sub-br { display: block; font-family: var(--cr-mono); font-size: 10px; color: var(--cr-muted); font-weight: 400; }

.f-row { cursor: pointer; transition: background-color 140ms var(--cr-ease); }
.f-row.active { background: var(--cr-subtle); }

.path { font-family: var(--cr-mono); font-size: 11.5px; color: var(--cr-ink); }
.dir { color: var(--cr-muted); }

.pill {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  font-family: var(--cr-mono);
  white-space: nowrap;
}

.pill.changed { background: var(--cr-accent-soft); color: var(--cr-accent); }
.pill.conflict { background: var(--cr-warn-soft); color: var(--cr-warn); }
.pill.kept { background: var(--cr-ok-soft); color: var(--cr-ok); }
.dot-none { color: var(--cr-muted); opacity: 0.45; }

.resolve-box {
  padding: 12px 14px;
  background: var(--cr-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.r-head { font-size: 12px; font-weight: 600; color: var(--cr-ink); display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }

.choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 480px) {
  .choices { grid-template-columns: 1fr; }
}

.choice {
  appearance: none;
  border: 1px solid var(--cr-line);
  background: var(--cr-bg);
  color: var(--cr-ink);
  font-family: var(--cr-font);
  padding: 9px 10px;
  border-radius: 9px;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 140ms var(--cr-ease);
}

.choice.selected { border-color: var(--cr-ok); background: var(--cr-ok-soft); }
.c-top { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 650; }
.c-way { font-size: 11.5px; color: var(--cr-ink-2); line-height: 1.45; }

.merged-msg {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--cr-ok);
}

@media (hover: hover) and (pointer: fine) {
  .f-row:hover { background: var(--cr-subtle); }
  .choice:hover { border-color: var(--cr-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .f-row, .choice { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .f-row,
:host([reduced-motion]) .choice { transition-duration: 1ms !important; }
`;

export class DpConflictRadar extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._agents = [];
    this._files = [];
    this._activePath = null;
    this._merged = false;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set radarData(obj) {
    if (!obj) return;
    this._agents = structuredClone(obj.agents || []);
    this._files = structuredClone(obj.files || []);
    this._merged = false;
    const firstConflict = this._files.find((f) => this._isConflict(f));
    this._activePath = firstConflict?.path ?? this._files[0]?.path ?? null;
    this._render();
  }

  _isConflict(f) {
    return Object.keys(f.edits || {}).length > 1 && !f.keptAgent;
  }

  get unresolvedCount() {
    return this._files.filter((f) => this._isConflict(f)).length;
  }

  pickKeep(filePath, agentId) {
    const f = this._files.find((x) => x.path === filePath);
    if (!f) return;
    f.keptAgent = agentId;
    this._merged = false;
    const next = this._files.find((x) => this._isConflict(x));
    if (next) this._activePath = next.path;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-resolve", { bubbles: true, composed: true, detail: { path: filePath, keptAgent: agentId, remaining: this.unresolvedCount } }));
  }

  mergeAll() {
    if (this.unresolvedCount > 0) return;
    this._merged = true;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-merge", { bubbles: true, composed: true, detail: { files: this._files.length } }));
  }

  _render() {
    this._card.innerHTML = "";
    const unresolved = this.unresolvedCount;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left">
        <span class="title"></span>
        <span class="legend">
          <span class="lg"><span class="sw" style="background:var(--cr-accent)"></span>单方改动</span>
          <span class="lg"><span class="sw" style="background:var(--cr-warn)"></span>重叠冲突</span>
          <span class="lg"><span class="sw" style="background:var(--cr-ok)"></span>已保留</span>
        </span>
      </div>
      <button class="merge-btn" type="button" ${unresolved > 0 || this._merged ? "disabled" : ""}>
        ${this._merged ? "✓ 已合并全部改动" : unresolved > 0 ? `剩余 ${unresolved} 处冲突` : "合并全部改动"}
      </button>
    `;
    head.querySelector(".title").textContent = this.getAttribute("title") || "并行分支冲突对照";
    head.querySelector(".merge-btn").addEventListener("click", () => this.mergeAll());
    this._card.appendChild(head);

    const wrap = document.createElement("div");
    wrap.className = "tbl-wrap";
    const tbl = document.createElement("table");
    const thead = document.createElement("thead");
    thead.innerHTML = `<tr><th>文件</th>${this._agents.map((a) => `<th>${a.name}<span class="sub-br">${a.branch}</span></th>`).join("")}</tr>`;
    tbl.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const f of this._files) {
      const tr = document.createElement("tr");
      tr.className = "f-row" + (this._activePath === f.path ? " active" : "");
      const idx = f.path.lastIndexOf("/");
      const dir = idx >= 0 ? f.path.slice(0, idx + 1) : "";
      const name = idx >= 0 ? f.path.slice(idx + 1) : f.path;
      const multi = Object.keys(f.edits || {}).length > 1;

      const cells = this._agents.map((a) => {
        const ed = f.edits?.[a.id];
        if (!ed) return `<td><span class="dot-none">·</span></td>`;
        if (f.keptAgent === a.id) return `<td><span class="pill kept">已保留</span></td>`;
        if (multi && !f.keptAgent) return `<td><span class="pill conflict">冲突 ${ed.lines}</span></td>`;
        if (multi && f.keptAgent && f.keptAgent !== a.id) return `<td><span class="dot-none">略过</span></td>`;
        return `<td><span class="pill changed">${ed.lines}</span></td>`;
      }).join("");

      tr.innerHTML = `<td class="path"><span class="dir">${dir}</span>${name}</td>${cells}`;
      tr.addEventListener("click", () => { this._activePath = f.path; this._render(); });
      tbody.appendChild(tr);
    }
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    this._card.appendChild(wrap);

    const box = document.createElement("div");
    box.className = "resolve-box";
    box.setAttribute("aria-live", "polite");
    const active = this._files.find((x) => x.path === this._activePath);
    if (this._merged) {
      box.innerHTML = `<span class="merged-msg">✓ 全部文件冲突已裁决并合入目标分支</span>`;
    } else if (active && Object.keys(active.edits || {}).length > 1) {
      box.innerHTML = `<div class="r-head"><span>裁决冲突：${active.path}</span><span style="color:var(--cr-muted);font-weight:400">点选要保留的分支改法</span></div><div class="choices"></div>`;
      const ch = box.querySelector(".choices");
      for (const a of this._agents) {
        const ed = active.edits?.[a.id];
        if (!ed) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice" + (active.keptAgent === a.id ? " selected" : "");
        btn.innerHTML = `<span class="c-top"><span>${a.name}</span><span style="font-family:var(--cr-mono);color:var(--cr-muted)">${ed.lines}</span></span><span class="c-way"></span>`;
        btn.querySelector(".c-way").textContent = ed.way;
        btn.addEventListener("click", () => this.pickKeep(active.path, a.id));
        ch.appendChild(btn);
      }
    } else {
      box.innerHTML = `<span style="font-size:12px;color:var(--cr-muted)">${active ? `${active.path} 仅单方改动，无冲突；点击标橙文件进行裁决` : "点击标橙冲突文件查看各方改法"}</span>`;
    }
    this._card.appendChild(box);
  }
}

if (!customElements.get("dp-conflict-radar")) {
  customElements.define("dp-conflict-radar", DpConflictRadar);
}
