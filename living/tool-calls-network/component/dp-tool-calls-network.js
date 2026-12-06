/**
 * <dp-tool-calls-network> — DevTools 调用请求详情表
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/tool-calls-network）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 仿浏览器开发者工具 Network 面板：支持全部/模型/动作/报错筛选、搜索与耗时排序，点行检视请求与返回 JSON。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --tn-bg: var(--dp-surface, #ffffff);
  --tn-subtle: var(--dp-surface-subtle, #f4f5f7);
  --tn-ink: var(--dp-ink, #171717);
  --tn-ink-2: var(--dp-ink-2, #404040);
  --tn-muted: var(--dp-muted, #737373);
  --tn-accent: var(--dp-accent, #2558e8);
  --tn-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --tn-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --tn-radius: var(--dp-radius, 14px);
  --tn-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tn-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --tn-danger: #dc2626;
  --tn-warn: #d97706;
  --tn-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--tn-font);
  color: var(--tn-ink);
}

:host([theme="dark"]) {
  --tn-bg: var(--dp-surface, #1d1f24);
  --tn-subtle: var(--dp-surface-subtle, #262930);
  --tn-ink: var(--dp-ink, #f1f3f5);
  --tn-ink-2: var(--dp-ink-2, #cbd5e1);
  --tn-muted: var(--dp-muted, #94a3b8);
  --tn-accent: var(--dp-accent, #60a5fa);
  --tn-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --tn-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --tn-danger: #f87171;
  --tn-warn: #fbbf24;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--tn-bg);
  border: 1px solid var(--tn-line);
  border-radius: var(--tn-radius);
  overflow: hidden;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--tn-line);
  background: var(--tn-subtle);
}

.tabs { display: inline-flex; flex-wrap: wrap; gap: 3px; }
.tab {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--tn-muted);
  font-family: var(--tn-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.tab[aria-pressed="true"] { background: var(--tn-bg); border-color: var(--tn-line); color: var(--tn-ink); }

.search {
  border: 1px solid var(--tn-line);
  background: var(--tn-bg);
  color: var(--tn-ink);
  font-family: var(--tn-font);
  font-size: 11.5px;
  height: 26px;
  width: 130px;
  padding: 0 8px;
  border-radius: 7px;
  outline: 0;
}

.tbl-wrap { overflow-x: auto; }
table { width: 100%; min-width: 450px; border-collapse: collapse; font-size: 11.5px; }
th, td { padding: 7px 10px; border-bottom: 1px solid var(--tn-line); text-align: left; }
th { font-size: 11px; color: var(--tn-muted); font-weight: 600; background: var(--tn-subtle); }

.sort-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 0;
}

.row { cursor: pointer; transition: background-color 140ms var(--tn-ease); }
.row.active { background: var(--tn-accent-soft); }
.row.err td:first-child { color: var(--tn-danger); }

.name-cell { font-family: var(--tn-mono); font-weight: 600; }
.arg { font-family: var(--tn-font); font-weight: 400; color: var(--tn-muted); margin-left: 4px; }
.num { font-family: var(--tn-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }

.wf { position: relative; width: 90px; height: 10px; background: var(--tn-subtle); border-radius: 4px; overflow: hidden; }
.wf-bar { position: absolute; top: 1px; height: 8px; min-width: 4px; border-radius: 3px; background: var(--tn-accent); }
.row.err .wf-bar { background: var(--tn-danger); }

.inspector {
  background: var(--tn-subtle);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ins-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; font-size: 12px; font-weight: 650; }
.ins-tabs { display: inline-flex; gap: 4px; }

.code {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--tn-bg);
  border: 1px solid var(--tn-line);
  font-family: var(--tn-mono);
  font-size: 11px;
  line-height: 1.5;
  color: var(--tn-ink-2);
  white-space: pre-wrap;
  overflow-x: auto;
}

.foot {
  border-top: 1px solid var(--tn-line);
  padding: 7px 12px;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  font-family: var(--tn-mono);
  font-size: 11px;
  color: var(--tn-muted);
}

@media (hover: hover) and (pointer: fine) {
  .row:not(.active):hover { background: var(--tn-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpToolCallsNetwork extends HTMLElement {
  static observedAttributes = ["filter", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._calls = [];
    this._filter = "all";
    this._query = "";
    this._sortByTime = false;
    this._selectedId = null;
    this._tab = "req";

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("filter")) this._filter = this.getAttribute("filter");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "filter" && next) this._filter = next;
    this._render();
  }

  set calls(arr) {
    this._calls = Array.isArray(arr) ? structuredClone(arr) : [];
    this._selectedId = this._calls[0]?.id ?? null;
    this._render();
  }

  get visibleCount() { return this._filtered().length; }

  _filtered() {
    const q = this._query.trim().toLowerCase();
    let list = this._calls.filter((c) => {
      if (this._filter === "llm" && c.kind !== "llm") return false;
      if (this._filter === "action" && c.kind !== "action") return false;
      if (this._filter === "error" && !c.error) return false;
      if (q && !`${c.name} ${c.arg} ${c.agent}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (this._sortByTime) list = [...list].sort((a, b) => b.ms - a.ms);
    return list;
  }

  _render() {
    this._card.innerHTML = "";
    const filtered = this._filtered();
    const maxEnd = Math.max(...this._calls.map((c) => c.startMs + c.ms), 1);

    const tabs = [
      { id: "all", label: `全部 ${this._calls.length}` },
      { id: "llm", label: `模型 ${this._calls.filter((c) => c.kind === "llm").length}` },
      { id: "action", label: `动作 ${this._calls.filter((c) => c.kind === "action").length}` },
      { id: "error", label: `异常 ${this._calls.filter((c) => c.error).length}` },
    ];

    const bar = document.createElement("div");
    bar.className = "bar";
    const tWrap = document.createElement("div");
    tWrap.className = "tabs";
    for (const t of tabs) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tab"; b.textContent = t.label;
      b.setAttribute("aria-pressed", String(this._filter === t.id));
      b.addEventListener("click", () => { this._filter = t.id; this.setAttribute("filter", t.id); this._render(); });
      tWrap.appendChild(b);
    }
    const sIn = document.createElement("input");
    sIn.type = "text"; sIn.className = "search"; sIn.placeholder = "过滤调用…"; sIn.value = this._query;
    sIn.setAttribute("aria-label", "过滤调用");
    sIn.addEventListener("input", () => { this._query = sIn.value; this._render(); });
    bar.append(tWrap, sIn);
    this._card.appendChild(bar);

    const wrap = document.createElement("div");
    wrap.className = "tbl-wrap";
    const tbl = document.createElement("table");
    tbl.innerHTML = `<thead><tr><th>调用名称</th><th>代理</th><th>体量</th><th><button class="sort-btn" type="button">耗时 ${this._sortByTime ? "↓" : "↕"}</button></th><th>瀑布</th></tr></thead><tbody></tbody>`;
    tbl.querySelector(".sort-btn").addEventListener("click", () => { this._sortByTime = !this._sortByTime; this._render(); });

    const tbody = tbl.querySelector("tbody");
    for (const c of filtered) {
      const tr = document.createElement("tr");
      tr.className = "row" + (this._selectedId === c.id ? " active" : "") + (c.error ? " err" : "");
      const lPct = ((c.startMs / maxEnd) * 100).toFixed(1);
      const wPct = Math.max(4, ((c.ms / maxEnd) * 100)).toFixed(1);
      tr.innerHTML = `
        <td class="name-cell">${c.name}<span class="arg">${c.arg}</span></td>
        <td>${c.agent}</td>
        <td class="num">${c.size}</td>
        <td class="num">${c.ms >= 1000 ? `${(c.ms / 1000).toFixed(1)}s` : `${c.ms}ms`}</td>
        <td><div class="wf"><div class="wf-bar" style="left:${lPct}%;width:${wPct}%"></div></div></td>
      `;
      tr.addEventListener("click", () => { this._selectedId = c.id; this._render(); });
      tbody.appendChild(tr);
    }
    wrap.appendChild(tbl);
    this._card.appendChild(wrap);

    const sel = filtered.find((x) => x.id === this._selectedId) || filtered[0];
    if (sel) {
      const ins = document.createElement("div");
      ins.className = "inspector";
      ins.innerHTML = `
        <div class="ins-head">
          <span>${sel.name}（${sel.error ? "报错重试" : "200 正常"}）</span>
          <span class="ins-tabs">
            <button class="tab req-tab" type="button" aria-pressed="${this._tab === "req"}">请求 JSON</button>
            <button class="tab res-tab" type="button" aria-pressed="${this._tab === "res"}">返回 JSON</button>
          </span>
        </div>
        <pre class="code"></pre>
      `;
      ins.querySelector(".code").textContent = this._tab === "req" ? sel.request : sel.response;
      ins.querySelector(".req-tab").addEventListener("click", () => { this._tab = "req"; this._render(); });
      ins.querySelector(".res-tab").addEventListener("click", () => { this._tab = "res"; this._render(); });
      this._card.appendChild(ins);
    }

    const errCnt = this._calls.filter((c) => c.error).length;
    const foot = document.createElement("div");
    foot.className = "foot";
    foot.innerHTML = `<span>显示 ${filtered.length} / ${this._calls.length} 次调用 · ${errCnt} 次异常</span><span>总耗时 ${(maxEnd / 1000).toFixed(1)}s</span>`;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-tool-calls-network")) {
  customElements.define("dp-tool-calls-network", DpToolCallsNetwork);
}
