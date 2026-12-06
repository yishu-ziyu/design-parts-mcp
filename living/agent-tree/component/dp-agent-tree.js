// Independent zero-dependency Web Component (<dp-agent-tree>) for multi-agent hierarchical execution trees.
// Visual reference: affectui.com public Agent Tree layout principles; implemented from scratch with --dp-* theme tokens & WAI-ARIA tree navigation.

const STATUS_META = {
  running: { label: "运行中", tone: "running" },
  waiting: { label: "等待中", tone: "waiting" },
  done: { label: "已完成", tone: "done" },
  failed: { label: "失败", tone: "failed" },
};

const STYLES = `
:host {
  --at-bg: var(--dp-surface, #ffffff);
  --at-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --at-ink: var(--dp-ink, #17181a);
  --at-ink-2: var(--dp-ink-2, #3d3d3a);
  --at-muted: var(--dp-muted, #787874);
  --at-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --at-radius: var(--dp-radius, 14px);
  --at-accent: var(--dp-accent, #2558e8);
  --at-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --at-success: var(--dp-success, #1f7a4c);
  --at-danger: var(--dp-danger, #c93b2b);
  --at-warn: #b45309;
  --at-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif);
  --at-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(490px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--at-font);
  color: var(--at-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --at-bg: var(--dp-surface, #1c1d21);
  --at-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --at-ink: var(--dp-ink, #f2f2f0);
  --at-ink-2: var(--dp-ink-2, #c8c8c2);
  --at-muted: var(--dp-muted, #92928c);
  --at-line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --at-accent: var(--dp-accent, #5b8cff);
  --at-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --at-success: var(--dp-success, #4ec283);
  --at-danger: var(--dp-danger, #f06a5c);
  --at-warn: #f59e0b;
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  width: 100%;
  background: var(--at-bg);
  color: var(--at-ink);
  border: 1px solid var(--at-line);
  border-radius: var(--at-radius);
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  background: var(--at-subtle);
  border-bottom: 1px solid var(--at-line);
  flex-wrap: wrap;
}

.head-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--at-ink);
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.summary-pills {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--at-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--at-muted);
}

.pill-dot {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.pill-dot i {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  display: inline-block;
}

.tree {
  margin: 0;
  padding: 6px 8px;
  list-style: none;
}

.empty {
  padding: 20px 14px;
  text-align: center;
  font-size: 12.5px;
  color: var(--at-muted);
}

.row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 4px 8px;
  border-radius: 8px;
  cursor: pointer;
  user-select: none;
  transition: background-color 120ms ease-out;
}

:host([density="compact"]) .row {
  min-height: 28px;
  padding: 2px 7px;
}

.row[aria-selected="true"] {
  background: var(--at-accent-soft);
}

.row:focus-visible {
  outline: 2px solid var(--at-accent);
  outline-offset: -2px;
}

.indent {
  display: inline-flex;
  align-items: stretch;
  align-self: stretch;
  flex-shrink: 0;
}

.guide {
  width: 16px;
  position: relative;
  flex-shrink: 0;
}

.guide::before {
  content: "";
  position: absolute;
  left: 7px;
  top: -4px;
  bottom: -4px;
  width: 1px;
  background: var(--at-line);
}

.toggle {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--at-muted);
  width: 18px;
  height: 18px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  cursor: pointer;
  flex-shrink: 0;
}

.toggle.is-leaf {
  visibility: hidden;
  pointer-events: none;
}

.chev {
  width: 12px;
  height: 12px;
  transition: transform 160ms cubic-bezier(0.2, 0, 0, 1);
}

.row[aria-expanded="false"] .chev {
  transform: rotate(-90deg);
}

.status-dot {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.status-dot[data-tone="running"]::after {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--at-accent);
  animation: at-pulse 1.4s ease-in-out infinite;
}

.status-dot[data-tone="waiting"]::after {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 999px;
  border: 1.6px solid var(--at-warn);
  background: transparent;
}

.status-dot[data-tone="done"] {
  color: var(--at-success);
}

.status-dot[data-tone="failed"] {
  color: var(--at-danger);
}

.node-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  flex: 1 1 auto;
}

.node-name {
  font-size: 13px;
  font-weight: 550;
  color: var(--at-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row[data-status="failed"] .node-name {
  color: var(--at-danger);
}

.node-role {
  font-size: 11.5px;
  color: var(--at-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 1;
}

.node-right {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}

.dur {
  font-family: var(--at-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--at-muted);
}

.detail-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  background: var(--at-subtle);
  border-top: 1px solid var(--at-line);
  font-size: 12px;
  line-height: 1.45;
  color: var(--at-ink-2);
}

.detail-tag {
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}

.detail-tag[data-tone="running"] { color: var(--at-accent); }
.detail-tag[data-tone="waiting"] { color: var(--at-warn); }
.detail-tag[data-tone="done"] { color: var(--at-success); }
.detail-tag[data-tone="failed"] { color: var(--at-danger); }

@keyframes at-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.42; transform: scale(0.75); }
}

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--at-subtle); }
  .row[aria-selected="true"]:hover { background: var(--at-accent-soft); }
  .toggle:hover { color: var(--at-ink); }
}

:host([reduced-motion]) *,
:host([reduced-motion]) *::before,
:host([reduced-motion]) *::after {
  animation-duration: 0.01ms !important;
  transition-duration: 0.01ms !important;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;

function escHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class DpAgentTree extends HTMLElement {
  static get observedAttributes() {
    return ["title", "density", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._nodes = [];
    this._collapsed = new Set();
    this._selectedId = "";
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  connectedCallback() {
    this.render();
    this.shadowRoot.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener("keydown", this._onKeyDown);
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get nodes() {
    return this._nodes;
  }

  set nodes(val) {
    this._nodes = Array.isArray(val) ? val : [];
    if (!this._selectedId && this._nodes.length) {
      this._selectedId = String(this._nodes[0].id ?? "");
    }
    if (this.isConnected) this.render();
  }

  selectNode(id) {
    this._selectedId = String(id ?? "");
    const flat = this._flattenAll(this._nodes);
    const hit = flat.find((x) => x.node.id === this._selectedId)?.node || null;
    this.render();
    if (hit) {
      this.dispatchEvent(
        new CustomEvent("dp-select", { bubbles: true, composed: true, detail: { ...hit } })
      );
    }
  }

  toggleNode(id) {
    if (this._collapsed.has(id)) this._collapsed.delete(id);
    else this._collapsed.add(id);
    this.render();
  }

  expandAll() {
    this._collapsed.clear();
    this.render();
  }

  collapseAll() {
    for (const item of this._flattenAll(this._nodes)) {
      if (item.node.children?.length) this._collapsed.add(item.node.id);
    }
    this.render();
  }

  _flattenAll(list, depth = 0, parentId = null, out = []) {
    for (const n of list || []) {
      const id = String(n.id ?? "");
      out.push({ node: n, depth, parentId, hasChildren: Boolean(n.children?.length) });
      if (n.children?.length) this._flattenAll(n.children, depth + 1, id, out);
    }
    return out;
  }

  _flattenVisible(list, depth = 0, parentId = null, out = []) {
    for (const n of list || []) {
      const id = String(n.id ?? "");
      const hasChildren = Boolean(n.children?.length);
      out.push({ node: n, depth, parentId, hasChildren });
      if (hasChildren && !this._collapsed.has(id)) {
        this._flattenVisible(n.children, depth + 1, id, out);
      }
    }
    return out;
  }

  _onKeyDown(e) {
    const rows = [...this.shadowRoot.querySelectorAll(".row")];
    if (!rows.length) return;
    const active = this.shadowRoot.activeElement;
    const idx = rows.indexOf(active);
    if (idx === -1) return;
    const id = active.dataset.id;
    const visible = this._flattenVisible(this._nodes);
    const cur = visible[idx];
    if (!cur) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      rows[Math.min(rows.length - 1, idx + 1)]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      rows[Math.max(0, idx - 1)]?.focus();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (cur.hasChildren && this._collapsed.has(id)) {
        this.toggleNode(id);
        requestAnimationFrame(() => this.shadowRoot.querySelector(`.row[data-id="${CSS.escape(id)}"]`)?.focus());
      } else if (cur.hasChildren) {
        rows[idx + 1]?.focus();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (cur.hasChildren && !this._collapsed.has(id)) {
        this.toggleNode(id);
        requestAnimationFrame(() => this.shadowRoot.querySelector(`.row[data-id="${CSS.escape(id)}"]`)?.focus());
      } else if (cur.parentId) {
        this.shadowRoot.querySelector(`.row[data-id="${CSS.escape(cur.parentId)}"]`)?.focus();
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.selectNode(id);
      requestAnimationFrame(() => this.shadowRoot.querySelector(`.row[data-id="${CSS.escape(id)}"]`)?.focus());
    }
  }

  render() {
    const title = this.getAttribute("title") || "协作树";
    const all = this._flattenAll(this._nodes);
    const visible = this._flattenVisible(this._nodes);
    const counts = { running: 0, done: 0, failed: 0 };
    for (const item of all) {
      const s = item.node.status || "waiting";
      if (s === "running") counts.running++;
      else if (s === "done") counts.done++;
      else if (s === "failed") counts.failed++;
    }
    const selected = all.find((x) => String(x.node.id) === this._selectedId)?.node || null;

    const statusIcon = (s) => {
      if (s === "done") {
        return `<svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m3 7.2 2.5 2.5L11 4.2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      }
      if (s === "failed") {
        return `<svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m4 4 6 6m0-6-6 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
      }
      return "";
    };

    const rowsHtml = !visible.length
      ? `<div class="empty">暂无协作节点，请通过 nodes 属性传入层级树数据。</div>`
      : `<ul class="tree" role="tree" aria-label="${escHtml(title)}">
          ${visible
            .map(({ node, depth, hasChildren }, i) => {
              const id = String(node.id ?? i);
              const st = STATUS_META[node.status] ? node.status : "waiting";
              const isCollapsed = this._collapsed.has(id);
              const isSelected = id === this._selectedId;
              const guides = Array.from({ length: depth }, () => `<span class="guide" aria-hidden="true"></span>`).join("");
              return `
                <li
                  class="row"
                  role="treeitem"
                  tabindex="${isSelected || (!this._selectedId && i === 0) ? "0" : "-1"}"
                  data-id="${escHtml(id)}"
                  data-status="${st}"
                  aria-selected="${isSelected}"
                  ${hasChildren ? `aria-expanded="${!isCollapsed}"` : ""}
                >
                  ${depth ? `<span class="indent">${guides}</span>` : ""}
                  <button type="button" class="toggle ${hasChildren ? "" : "is-leaf"}" data-toggle="${escHtml(id)}" tabindex="-1" aria-label="${isCollapsed ? "展开子节点" : "收起子节点"}">
                    <svg class="chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                  <span class="status-dot" data-tone="${st}" aria-label="${STATUS_META[st].label}">${statusIcon(st)}</span>
                  <span class="node-main">
                    <span class="node-name">${escHtml(node.name || id)}</span>
                    ${node.role ? `<span class="node-role">${escHtml(node.role)}</span>` : ""}
                  </span>
                  <span class="node-right">
                    ${node.duration ? `<span class="dur">${escHtml(node.duration)}</span>` : ""}
                  </span>
                </li>`;
            })
            .join("")}
        </ul>`;

    const detailHtml = selected
      ? `<div class="detail-bar" role="status" aria-live="polite">
          <span>${escHtml(selected.detail || `${selected.name} · ${STATUS_META[selected.status]?.label || ""}`)}</span>
          <span class="detail-tag" data-tone="${STATUS_META[selected.status] ? selected.status : "waiting"}">${STATUS_META[selected.status]?.label || "等待中"}</span>
        </div>`
      : "";

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="card" role="region" aria-label="多 Agent 协作树">
        <div class="head">
          <span class="head-title">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="4" cy="3.5" r="1.8" stroke="currentColor" stroke-width="1.35"/><circle cx="12" cy="8" r="1.8" stroke="currentColor" stroke-width="1.35"/><circle cx="12" cy="12.5" r="1.8" stroke="currentColor" stroke-width="1.35"/><path d="M4 5.3v7.2h6.2M4 8h6.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
            <span>${escHtml(title)}</span>
          </span>
          <span class="summary-pills">
            <span class="pill-dot"><i style="background:var(--at-accent)"></i>${counts.running}</span>
            <span class="pill-dot"><i style="background:var(--at-success)"></i>${counts.done}</span>
            ${counts.failed ? `<span class="pill-dot"><i style="background:var(--at-danger)"></i>${counts.failed}</span>` : ""}
          </span>
        </div>
        ${rowsHtml}
        ${detailHtml}
      </section>
    `;

    this.shadowRoot.querySelectorAll("[data-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleNode(btn.dataset.toggle);
      });
    });
    this.shadowRoot.querySelectorAll(".row").forEach((row) => {
      row.addEventListener("click", () => this.selectNode(row.dataset.id));
    });
  }
}

if (!customElements.get("dp-agent-tree")) {
  customElements.define("dp-agent-tree", DpAgentTree);
}
