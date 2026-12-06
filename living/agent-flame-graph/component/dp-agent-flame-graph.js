/**
 * <dp-agent-flame-graph> — 调用栈火焰图
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/agent-flame-graph）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 主控→子代理→模型与工具调用分层堆叠，按耗时/Token/费用编码宽度，点击任意块放大钻入并支持关键字检索高亮。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --fg-bg: var(--dp-surface, #ffffff);
  --fg-subtle: var(--dp-surface-subtle, #f4f5f7);
  --fg-ink: var(--dp-ink, #171717);
  --fg-ink-2: var(--dp-ink-2, #404040);
  --fg-muted: var(--dp-muted, #737373);
  --fg-accent: var(--dp-accent, #2558e8);
  --fg-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --fg-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --fg-radius: var(--dp-radius, 14px);
  --fg-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --fg-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --fg-danger: #dc2626;
  --fg-danger-soft: rgba(220, 38, 38, 0.16);
  --fg-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--fg-font);
  color: var(--fg-ink);
}

:host([theme="dark"]) {
  --fg-bg: var(--dp-surface, #1d1f24);
  --fg-subtle: var(--dp-surface-subtle, #262930);
  --fg-ink: var(--dp-ink, #f1f3f5);
  --fg-ink-2: var(--dp-ink-2, #cbd5e1);
  --fg-muted: var(--dp-muted, #94a3b8);
  --fg-accent: var(--dp-accent, #60a5fa);
  --fg-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --fg-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --fg-danger: #f87171;
  --fg-danger-soft: rgba(248, 113, 113, 0.2);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--fg-bg);
  border: 1px solid var(--fg-line);
  border-radius: var(--fg-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--fg-line);
}

.h-left { display: flex; flex-direction: column; gap: 2px; }
.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 11.5px; color: var(--fg-muted); font-family: var(--fg-mono); }

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--fg-subtle);
  border: 1px solid var(--fg-line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--fg-muted);
  font-family: var(--fg-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] { background: var(--fg-bg); color: var(--fg-ink); }

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 14px;
  background: var(--fg-subtle);
  border-bottom: 1px solid var(--fg-line);
}

.crumbs { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 12px; }

.crumb-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--fg-accent);
  font-family: var(--fg-font);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 5px;
  border-radius: 5px;
  cursor: pointer;
}

.search {
  border: 1px solid var(--fg-line);
  background: var(--fg-bg);
  color: var(--fg-ink);
  font-family: var(--fg-font);
  font-size: 11.5px;
  height: 26px;
  width: 140px;
  padding: 0 8px;
  border-radius: 7px;
  outline: 0;
}

.flame {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.level {
  display: flex;
  width: 100%;
  gap: 3px;
  min-height: 28px;
}

.frame {
  appearance: none;
  border: 1px solid var(--f-stroke, var(--fg-line));
  background: var(--f-fill, var(--fg-subtle));
  color: var(--fg-ink);
  font-family: var(--fg-font);
  height: 28px;
  border-radius: 6px;
  padding: 0 7px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 24px;
  overflow: hidden;
  cursor: pointer;
  transition: opacity 150ms var(--fg-ease), transform 140ms var(--fg-ease);
}

.frame.dim { opacity: 0.28; }
.frame.hit { box-shadow: 0 0 0 1.8px var(--fg-accent); opacity: 1; }
.frame.err { background: var(--fg-danger-soft); border-color: var(--fg-danger); color: var(--fg-danger); }

.f-name { font-size: 11px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.f-val { font-family: var(--fg-mono); font-size: 10px; color: var(--fg-muted); flex: none; }

.foot {
  border-top: 1px solid var(--fg-line);
  padding: 9px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 11.5px;
  color: var(--fg-ink-2);
  background: var(--fg-subtle);
}

@media (hover: hover) and (pointer: fine) {
  .frame:hover { transform: translateY(-1px); }
}

@media (prefers-reduced-motion: reduce) {
  .frame { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .frame { transition-duration: 1ms !important; }
`;

const METRICS = [
  { id: "time", label: "耗时", fmt: (v) => `${v}s` },
  { id: "tokens", label: "Token", fmt: (v) => `${v}k` },
  { id: "cost", label: "费用", fmt: (v) => `$${v.toFixed(2)}` },
];

export class DpAgentFlameGraph extends HTMLElement {
  static observedAttributes = ["metric", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._root = null;
    this._metric = "time";
    this._zoomPath = [];
    this._query = "";
    this._active = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("metric")) this._metric = this.getAttribute("metric");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "metric" && next) this._metric = next;
    this._render();
  }

  set flameData(obj) {
    this._root = obj ? structuredClone(obj) : null;
    this._zoomPath = [];
    this._active = this._root;
    this._render();
  }

  get zoomDepth() { return this._zoomPath.length; }

  zoomTo(nodeId) {
    const path = this._findPath(this._root, nodeId);
    if (!path) return;
    this._zoomPath = path.slice(1);
    this._active = path[path.length - 1];
    this._render();
    this.dispatchEvent(new CustomEvent("dp-zoom", { bubbles: true, composed: true, detail: { id: nodeId, depth: this._zoomPath.length } }));
  }

  resetZoom() {
    this._zoomPath = [];
    this._active = this._root;
    this._render();
  }

  _findPath(node, id) {
    if (!node) return null;
    if (node.id === id) return [node];
    for (const c of node.children || []) {
      const sub = this._findPath(c, id);
      if (sub) return [node, ...sub];
    }
    return null;
  }

  _collectLevels(rootNode) {
    const levels = [];
    const walk = (n, depth) => {
      (levels[depth] ||= []).push(n);
      for (const c of n.children || []) walk(c, depth + 1);
    };
    walk(rootNode, 0);
    return levels;
  }

  _render() {
    this._card.innerHTML = "";
    if (!this._root) return;

    const mMeta = METRICS.find((m) => m.id === this._metric) || METRICS[0];
    const focusRoot = this._zoomPath.length ? this._zoomPath[this._zoomPath.length - 1] : this._root;
    const totalVal = focusRoot[this._metric] || 1;
    const q = this._query.trim().toLowerCase();

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left">
        <span class="title"></span>
        <span class="sub">${this._root.time}s · ${this._root.tokens}k tokens · $${this._root.cost.toFixed(2)}</span>
      </div>
      <div class="seg" role="group" aria-label="度量维度"></div>
    `;
    head.querySelector(".title").textContent = this._root.name;
    const seg = head.querySelector(".seg");
    for (const m of METRICS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "seg-btn";
      b.textContent = m.label;
      b.setAttribute("aria-pressed", String(this._metric === m.id));
      b.addEventListener("click", () => { this._metric = m.id; this.setAttribute("metric", m.id); this._render(); });
      seg.appendChild(b);
    }
    this._card.appendChild(head);

    const tb = document.createElement("div");
    tb.className = "toolbar";
    const crumbs = document.createElement("div");
    crumbs.className = "crumbs";
    const rootBtn = document.createElement("button");
    rootBtn.type = "button"; rootBtn.className = "crumb-btn"; rootBtn.textContent = "全部运行";
    rootBtn.addEventListener("click", () => this.resetZoom());
    crumbs.appendChild(rootBtn);
    this._zoomPath.forEach((z, idx) => {
      crumbs.appendChild(document.createTextNode(" › "));
      const zb = document.createElement("button");
      zb.type = "button"; zb.className = "crumb-btn"; zb.textContent = z.name;
      zb.addEventListener("click", () => { this._zoomPath = this._zoomPath.slice(0, idx + 1); this._active = z; this._render(); });
      crumbs.appendChild(zb);
    });

    const sIn = document.createElement("input");
    sIn.type = "text"; sIn.className = "search"; sIn.placeholder = "高亮模型或调用…"; sIn.value = this._query;
    sIn.setAttribute("aria-label", "高亮调用");
    sIn.addEventListener("input", () => { this._query = sIn.value; this._render(); });
    tb.append(crumbs, sIn);
    this._card.appendChild(tb);

    const flame = document.createElement("div");
    flame.className = "flame";
    const levels = this._collectLevels(focusRoot);

    for (const row of levels) {
      const lvEl = document.createElement("div");
      lvEl.className = "level";
      for (const n of row) {
        const val = n[this._metric] || 0;
        const pct = Math.max(8, (val / totalVal) * 100);
        const match = q && n.name.toLowerCase().includes(q);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "frame" + (n.error ? " err" : "") + (q ? (match ? " hit" : " dim") : "");
        btn.style.flex = `0 1 ${pct.toFixed(1)}%`;
        btn.style.setProperty("--f-fill", n.soft || "var(--fg-subtle)");
        btn.style.setProperty("--f-stroke", n.color || "var(--fg-line)");
        btn.innerHTML = `<span class="f-name"></span><span class="f-val">${mMeta.fmt(val)}</span>`;
        btn.querySelector(".f-name").textContent = n.name;
        btn.addEventListener("click", () => {
          if (n.children?.length && n.id !== focusRoot.id) this.zoomTo(n.id);
          else { this._active = n; this._render(); }
        });
        lvEl.appendChild(btn);
      }
      flame.appendChild(lvEl);
    }
    this._card.appendChild(flame);

    const cur = this._active || focusRoot;
    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.innerHTML = `<span>当前聚焦：<b>${cur.name}</b>（${cur.time}s · ${cur.tokens}k · $${cur.cost.toFixed(2)}）</span><span>点击含子项色块放大查看</span>`;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-agent-flame-graph")) {
  customElements.define("dp-agent-flame-graph", DpAgentFlameGraph);
}
