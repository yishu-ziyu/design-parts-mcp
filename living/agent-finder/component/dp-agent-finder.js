/**
 * <dp-agent-finder> — Finder 式调用浏览器
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/agent-finder）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 将多 Agent 运行呈为窗口式目录：文件夹代表代理、文档代表调用记录，支持网格/列表切换、搜索与右侧快速预览。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --af-bg: var(--dp-surface, #ffffff);
  --af-subtle: var(--dp-surface-subtle, #f4f5f7);
  --af-ink: var(--dp-ink, #171717);
  --af-ink-2: var(--dp-ink-2, #404040);
  --af-muted: var(--dp-muted, #737373);
  --af-accent: var(--dp-accent, #2558e8);
  --af-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --af-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --af-radius: var(--dp-radius, 14px);
  --af-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --af-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --af-warn: #d97706;
  --af-danger: #dc2626;
  --af-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--af-font);
  color: var(--af-ink);
}

:host([theme="dark"]) {
  --af-bg: var(--dp-surface, #1d1f24);
  --af-subtle: var(--dp-surface-subtle, #262930);
  --af-ink: var(--dp-ink, #f1f3f5);
  --af-ink-2: var(--dp-ink-2, #cbd5e1);
  --af-muted: var(--dp-muted, #94a3b8);
  --af-accent: var(--dp-accent, #60a5fa);
  --af-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --af-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --af-warn: #fbbf24;
  --af-danger: #f87171;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.win {
  background: var(--af-bg);
  border: 1px solid var(--af-line);
  border-radius: var(--af-radius);
  overflow: hidden;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--af-line);
  background: var(--af-subtle);
}

.b-left { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }

.nav-btn, .view-btn {
  appearance: none;
  border: 1px solid var(--af-line);
  background: var(--af-bg);
  color: var(--af-ink);
  font-family: var(--af-font);
  font-size: 11.5px;
  font-weight: 600;
  height: 26px;
  padding: 0 8px;
  border-radius: 7px;
  cursor: pointer;
}

.nav-btn:disabled { opacity: 0.35; cursor: default; }
.view-btn[aria-pressed="true"] { background: var(--af-accent-soft); border-color: var(--af-accent); color: var(--af-accent); }

.crumb { font-size: 13px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.b-right { display: inline-flex; align-items: center; gap: 6px; }

.search {
  border: 1px solid var(--af-line);
  background: var(--af-bg);
  color: var(--af-ink);
  font-family: var(--af-font);
  font-size: 12px;
  height: 26px;
  width: 126px;
  padding: 0 8px;
  border-radius: 7px;
  outline: 0;
}

.split {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.95fr);
  min-height: 230px;
}

@media (max-width: 520px) {
  .split { grid-template-columns: 1fr; }
  .pane { border-right: 0 !important; border-bottom: 1px solid var(--af-line); }
}

.pane {
  padding: 12px;
  border-right: 1px solid var(--af-line);
}

.grid-view {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 420px) {
  .grid-view { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.item-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--af-ink);
  font-family: var(--af-font);
  border-radius: 10px;
  padding: 9px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  text-align: center;
  transition: background-color 140ms var(--af-ease), border-color 140ms var(--af-ease);
}

.item-btn.active { background: var(--af-accent-soft); border-color: var(--af-accent); }

.list-view { display: flex; flex-direction: column; gap: 3px; }
.list-view .item-btn {
  flex-direction: row;
  justify-content: space-between;
  padding: 7px 9px;
  text-align: left;
}

.folder-ico {
  width: 38px;
  height: 30px;
  border-radius: 7px;
  background: linear-gradient(180deg, #60a5fa, #3b82f6);
  position: relative;
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.9);
  font-size: 11px;
  font-weight: 700;
}

.doc-ico {
  width: 32px;
  height: 34px;
  border-radius: 6px;
  background: var(--af-subtle);
  border: 1px solid var(--af-line);
  display: grid;
  place-items: center;
  font-family: var(--af-mono);
  font-size: 9.5px;
  font-weight: 700;
  color: var(--af-accent);
}

.list-view .folder-ico, .list-view .doc-ico { width: 22px; height: 20px; font-size: 9px; flex: none; }

.i-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-weight: 600;
  max-width: 100%;
}

.i-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dot { width: 6px; height: 6px; border-radius: 50%; flex: none; }
.dot.running { background: var(--af-accent); }
.dot.warn { background: var(--af-warn); }
.dot.failed { background: var(--af-danger); }

.ql {
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: var(--af-subtle);
}

.ql-title { font-size: 13px; font-weight: 650; }
.ql-sub { font-size: 11.5px; color: var(--af-muted); }

.kv-list { display: flex; flex-direction: column; gap: 5px; }
.kv { display: flex; justify-content: space-between; font-size: 11.5px; }
.kv span:first-child { color: var(--af-muted); }
.kv b { font-family: var(--af-mono); font-variant-numeric: tabular-nums; }

.code {
  margin: 0;
  padding: 7px 8px;
  border-radius: 8px;
  background: var(--af-bg);
  border: 1px solid var(--af-line);
  font-family: var(--af-mono);
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--af-ink-2);
  white-space: pre-wrap;
  overflow-x: auto;
}

.open-btn {
  appearance: none;
  border: 1px solid var(--af-accent);
  background: var(--af-accent);
  color: #ffffff;
  font-family: var(--af-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 7px;
  cursor: pointer;
  align-self: flex-start;
}

.foot {
  border-top: 1px solid var(--af-line);
  padding: 7px 12px;
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--af-muted);
  font-variant-numeric: tabular-nums;
}

@media (hover: hover) and (pointer: fine) {
  .item-btn:not(.active):hover { background: var(--af-subtle); }
  .nav-btn:hover:not(:disabled), .view-btn:hover { background: var(--af-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .item-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .item-btn { transition-duration: 1ms !important; }
`;

export class DpAgentFinder extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._run = null;
    this._folderId = null;
    this._selectedId = null;
    this._view = "grid";
    this._query = "";

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="win" part="surface"></div>`;
    this._win = this.shadowRoot.querySelector(".win");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set runData(obj) {
    this._run = obj ? structuredClone(obj) : null;
    this._folderId = null;
    this._selectedId = null;
    this._query = "";
    this._render();
  }

  get currentFolderId() { return this._folderId; }

  openFolder(id) {
    this._folderId = id;
    const f = this._run?.folders?.find((x) => x.id === id);
    this._selectedId = f?.calls?.[0]?.id ?? null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-open-folder", { bubbles: true, composed: true, detail: { id } }));
  }

  goBack() {
    this._folderId = null;
    this._selectedId = null;
    this._render();
  }

  _render() {
    this._win.innerHTML = "";
    const r = this._run;
    if (!r) return;

    const curFolder = this._folderId ? r.folders.find((x) => x.id === this._folderId) : null;
    const rawItems = curFolder ? curFolder.calls : r.folders;
    const q = this._query.trim().toLowerCase();
    const items = q ? rawItems.filter((x) => x.name.toLowerCase().includes(q)) : rawItems;

    const bar = document.createElement("div");
    bar.className = "bar";
    bar.innerHTML = `
      <div class="b-left">
        <button class="nav-btn back-btn" type="button" ${!curFolder ? "disabled" : ""} aria-label="返回上级">‹ 返回</button>
        <span class="crumb">${curFolder ? `${r.title} / ${curFolder.name}` : r.title}</span>
      </div>
      <div class="b-right">
        <button class="view-btn g-btn" type="button" aria-pressed="${this._view === "grid"}">图标</button>
        <button class="view-btn l-btn" type="button" aria-pressed="${this._view === "list"}">列表</button>
        <input class="search" type="text" placeholder="筛选名称…" aria-label="筛选名称" />
      </div>
    `;
    const sIn = bar.querySelector(".search");
    sIn.value = this._query;
    sIn.addEventListener("input", () => { this._query = sIn.value; this._render(); });
    bar.querySelector(".back-btn").addEventListener("click", () => this.goBack());
    bar.querySelector(".g-btn").addEventListener("click", () => { this._view = "grid"; this._render(); });
    bar.querySelector(".l-btn").addEventListener("click", () => { this._view = "list"; this._render(); });
    this._win.appendChild(bar);

    const split = document.createElement("div");
    split.className = "split";

    const pane = document.createElement("div");
    pane.className = "pane";
    const listWrap = document.createElement("div");
    listWrap.className = this._view === "grid" ? "grid-view" : "list-view";

    for (const it of items) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "item-btn" + (this._selectedId === it.id ? " active" : "");
      const ico = curFolder
        ? `<span class="doc-ico">${it.ext || "JSON"}</span>`
        : `<span class="folder-ico">${it.calls?.length || 0}</span>`;
      const dot = it.status ? `<span class="dot ${it.status}"></span>` : "";
      b.innerHTML = `${ico}<span class="i-label">${dot}<span class="i-name"></span></span>`;
      b.querySelector(".i-name").textContent = it.name;
      b.addEventListener("click", () => { this._selectedId = it.id; this._render(); });
      if (!curFolder) b.addEventListener("dblclick", () => this.openFolder(it.id));
      listWrap.appendChild(b);
    }
    pane.appendChild(listWrap);

    const ql = document.createElement("div");
    ql.className = "ql";
    ql.setAttribute("aria-live", "polite");
    const sel = rawItems.find((x) => x.id === this._selectedId);

    if (curFolder && sel) {
      ql.innerHTML = `
        <span class="ql-title"></span>
        <span class="ql-sub">${sel.latency} · ${sel.tokens}</span>
        <span class="ql-sub">输入参数</span>
        <pre class="code in-code"></pre>
        <span class="ql-sub">返回摘要</span>
        <pre class="code out-code"></pre>
      `;
      ql.querySelector(".ql-title").textContent = sel.name;
      ql.querySelector(".in-code").textContent = sel.input;
      ql.querySelector(".out-code").textContent = sel.output;
    } else if (!curFolder && sel) {
      ql.innerHTML = `
        <span class="ql-title"></span>
        <span class="ql-sub">${sel.model} · 共 ${sel.calls.length} 次调用</span>
        <div class="kv-list">
          <div class="kv"><span>当前状态</span><b>${sel.statusLabel}</b></div>
          <div class="kv"><span>消耗用量</span><b>${sel.tokens}</b></div>
          <div class="kv"><span>累计耗时</span><b>${sel.duration}</b></div>
        </div>
        <button class="open-btn" type="button">打开文件夹查看调用 →</button>
      `;
      ql.querySelector(".ql-title").textContent = sel.name;
      ql.querySelector(".open-btn").addEventListener("click", () => this.openFolder(sel.id));
    } else {
      ql.innerHTML = `
        <span class="ql-title">${r.title}</span>
        <span class="ql-sub">${r.summary}</span>
        <div class="kv-list">
          <div class="kv"><span>子代理目录</span><b>${r.folders.length}</b></div>
          <div class="kv"><span>总调用次数</span><b>${r.totalCalls}</b></div>
          <div class="kv"><span>失败次数</span><b style="color:var(--af-danger)">${r.failedCalls}</b></div>
          <div class="kv"><span>总费用</span><b>${r.cost}</b></div>
        </div>
      `;
    }

    split.append(pane, ql);
    this._win.appendChild(split);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.innerHTML = `<span>${curFolder ? `${curFolder.name}（${items.length} 条记录）` : `${items.length} 个代理目录`}</span><span>点击项查看快速预览，双击进入</span>`;
    this._win.appendChild(foot);
  }
}

if (!customElements.get("dp-agent-finder")) {
  customElements.define("dp-agent-finder", DpAgentFinder);
}
