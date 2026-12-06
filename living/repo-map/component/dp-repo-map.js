/**
 * <dp-repo-map> — 代码库热力矩形图
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/repo-map）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 按代码行数映射文件方块面积，实时标注多位编程代理正在修改的文件与碰撞提示，点击筛选代理轨迹。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --rm-bg: var(--dp-surface, #ffffff);
  --rm-subtle: var(--dp-surface-subtle, #f4f5f7);
  --rm-ink: var(--dp-ink, #171717);
  --rm-ink-2: var(--dp-ink-2, #404040);
  --rm-muted: var(--dp-muted, #737373);
  --rm-accent: var(--dp-accent, #2558e8);
  --rm-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --rm-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --rm-radius: var(--dp-radius, 14px);
  --rm-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rm-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --rm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--rm-font);
  color: var(--rm-ink);
}

:host([theme="dark"]) {
  --rm-bg: var(--dp-surface, #1d1f24);
  --rm-subtle: var(--dp-surface-subtle, #262930);
  --rm-ink: var(--dp-ink, #f1f3f5);
  --rm-ink-2: var(--dp-ink-2, #cbd5e1);
  --rm-muted: var(--dp-muted, #94a3b8);
  --rm-accent: var(--dp-accent, #60a5fa);
  --rm-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --rm-line: var(--dp-line, rgba(255, 255, 255, 0.1));
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--rm-bg);
  border: 1px solid var(--rm-line);
  border-radius: var(--rm-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.h-left { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; }
.repo { font-weight: 650; }
.branch {
  font-family: var(--rm-mono);
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--rm-subtle);
  color: var(--rm-muted);
}
.cnt { font-size: 11.5px; color: var(--rm-muted); font-variant-numeric: tabular-nums; }

.agents { display: flex; flex-wrap: wrap; gap: 6px; }
.ag-btn {
  appearance: none;
  border: 1px solid var(--rm-line);
  background: var(--rm-bg);
  color: var(--rm-ink);
  font-family: var(--rm-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
}

.ag-btn[aria-pressed="true"] { border-color: var(--rm-accent); background: var(--rm-accent-soft); }
.dot { width: 7px; height: 7px; border-radius: 2px; flex: none; }

.dirs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 480px) {
  .dirs { grid-template-columns: 1fr; }
}

.dir-box {
  border: 1px solid var(--rm-line);
  border-radius: 10px;
  background: var(--rm-subtle);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dir-lbl { font-family: var(--rm-mono); font-size: 11px; color: var(--rm-muted); font-weight: 600; }

.tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tile {
  appearance: none;
  border: 1px solid var(--t-stroke, var(--rm-line));
  background: var(--t-fill, var(--rm-bg));
  color: var(--rm-ink);
  font-family: var(--rm-font);
  border-radius: 8px;
  padding: 7px 8px;
  min-width: 90px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  text-align: left;
  cursor: pointer;
  transition: opacity 150ms var(--rm-ease), transform 140ms var(--rm-ease);
}

.tile.dim { opacity: 0.34; }
.tile.active { box-shadow: 0 0 0 2px var(--rm-accent); }

.t-name { font-family: var(--rm-mono); font-size: 11px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.t-meta { display: flex; align-items: center; justify-content: space-between; gap: 4px; font-family: var(--rm-mono); font-size: 10px; color: var(--rm-muted); }
.dots { display: inline-flex; gap: 3px; }

.foot {
  border-top: 1px solid var(--rm-line);
  padding-top: 8px;
  font-size: 11.5px;
  color: var(--rm-ink-2);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .tile:hover { transform: translateY(-1px); }
}

@media (prefers-reduced-motion: reduce) {
  .tile { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .tile { transition-duration: 1ms !important; }
`;

export class DpRepoMap extends HTMLElement {
  static observedAttributes = ["repo", "branch", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._agents = [];
    this._dirs = [];
    this._filterAgent = null;
    this._selectedPath = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set repoData(obj) {
    if (!obj) return;
    this._agents = structuredClone(obj.agents || []);
    this._dirs = structuredClone(obj.dirs || []);
    this._filterAgent = null;
    const firstEdited = this._allFiles().find((f) => f.editors?.length);
    this._selectedPath = firstEdited?.path ?? null;
    this._render();
  }

  _allFiles() {
    return this._dirs.flatMap((d) => d.files.map((f) => ({ ...f, dir: d.name, path: `${d.name}/${f.name}` })));
  }

  get filteredAgent() { return this._filterAgent; }

  _render() {
    this._card.innerHTML = "";
    const all = this._allFiles();
    const changedCnt = all.filter((f) => f.editors?.length).length;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="repo">${this.getAttribute("repo") || "acme/web"}</span><span class="branch">${this.getAttribute("branch") || "feat/refresh"}</span></span>
      <span class="cnt">已改 ${changedCnt} / ${all.length} 项</span>
    `;
    this._card.appendChild(head);

    const agWrap = document.createElement("div");
    agWrap.className = "agents";
    for (const a of this._agents) {
      const cnt = all.filter((f) => (f.editors || []).includes(a.id)).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ag-btn";
      b.setAttribute("aria-pressed", String(this._filterAgent === a.id));
      b.innerHTML = `<span class="dot" style="background:${a.color}"></span><span>${a.name}</span><span style="color:var(--rm-muted)">${cnt}</span>`;
      b.addEventListener("click", () => {
        this._filterAgent = this._filterAgent === a.id ? null : a.id;
        this._render();
        this.dispatchEvent(new CustomEvent("dp-filter", { bubbles: true, composed: true, detail: { agent: this._filterAgent } }));
      });
      agWrap.appendChild(b);
    }
    this._card.appendChild(agWrap);

    const dirsEl = document.createElement("div");
    dirsEl.className = "dirs";
    for (const d of this._dirs) {
      const box = document.createElement("div");
      box.className = "dir-box";
      box.innerHTML = `<span class="dir-lbl">${d.name}</span><div class="tiles"></div>`;
      const tiles = box.querySelector(".tiles");
      for (const f of d.files) {
        const path = `${d.name}/${f.name}`;
        const eds = (f.editors || []).map((id) => this._agents.find((x) => x.id === id)).filter(Boolean);
        const primaryEd = eds[0];
        const match = !this._filterAgent || (f.editors || []).includes(this._filterAgent);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tile" + (!match ? " dim" : "") + (this._selectedPath === path ? " active" : "");
        btn.style.flex = `${Math.max(1, Math.round(f.lines / 60))} 1 92px`;
        if (primaryEd) {
          btn.style.setProperty("--t-fill", primaryEd.soft);
          btn.style.setProperty("--t-stroke", primaryEd.color);
        }
        btn.innerHTML = `
          <span class="t-name">${f.name}</span>
          <span class="t-meta"><span>${f.diff || `${f.lines} 行`}</span><span class="dots">${eds.map((e) => `<span class="dot" style="background:${e.color}"></span>`).join("")}</span></span>
        `;
        btn.addEventListener("click", () => { this._selectedPath = path; this._render(); });
        tiles.appendChild(btn);
      }
      dirsEl.appendChild(box);
    }
    this._card.appendChild(dirsEl);

    const sel = all.find((x) => x.path === this._selectedPath);
    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    if (sel) {
      const names = (sel.editors || []).map((id) => this._agents.find((x) => x.id === id)?.name).filter(Boolean);
      foot.innerHTML = `<span><b>${sel.path}</b>（${sel.lines} 行${sel.diff ? ` · ${sel.diff}` : ""}）</span><span>${names.length > 1 ? `⚠ ${names.join(" + ")} 同时改动` : names.length === 1 ? `由 ${names[0]} 修改` : "未改动"}</span>`;
    } else {
      foot.textContent = "点击代理胶囊筛选轨迹，点击色块查看详情";
    }
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-repo-map")) {
  customElements.define("dp-repo-map", DpRepoMap);
}
