/**
 * <dp-root-cause-tree> — 故障根因假设树
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/root-cause-tree）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 自顶向下展开故障现象与 OR/AND 逻辑假设，逐项排查排除非根因，确认根因后点亮通向顶层故障的因果路径。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 580px;
  min-width: 0;
  --rc2-bg: var(--dp-surface, #ffffff);
  --rc2-subtle: var(--dp-surface-subtle, #f4f5f7);
  --rc2-ink: var(--dp-ink, #171717);
  --rc2-ink-2: var(--dp-ink-2, #404040);
  --rc2-muted: var(--dp-muted, #737373);
  --rc2-accent: var(--dp-accent, #2558e8);
  --rc2-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --rc2-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --rc2-radius: var(--dp-radius, 14px);
  --rc2-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rc2-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --rc2-danger: #dc2626;
  --rc2-danger-soft: rgba(220, 38, 38, 0.14);
  --rc2-ok: #15803d;
  --rc2-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--rc2-font);
  color: var(--rc2-ink);
}

:host([theme="dark"]) {
  --rc2-bg: var(--dp-surface, #1d1f24);
  --rc2-subtle: var(--dp-surface-subtle, #262930);
  --rc2-ink: var(--dp-ink, #f1f3f5);
  --rc2-ink-2: var(--dp-ink-2, #cbd5e1);
  --rc2-muted: var(--dp-muted, #94a3b8);
  --rc2-accent: var(--dp-accent, #60a5fa);
  --rc2-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --rc2-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --rc2-danger: #f87171;
  --rc2-danger-soft: rgba(248, 113, 113, 0.18);
  --rc2-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--rc2-bg);
  border: 1px solid var(--rc2-line);
  border-radius: var(--rc2-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--rc2-line);
}

.h-left { display: flex; flex-direction: column; gap: 1px; }
.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 11.5px; color: var(--rc2-muted); }

.step-btn {
  appearance: none;
  border: 1px solid var(--rc2-ink);
  background: var(--rc2-ink);
  color: var(--rc2-bg);
  font-family: var(--rc2-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.tree {
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
}

.gate {
  font-family: var(--rc2-mono);
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--rc2-subtle);
  border: 1px solid var(--rc2-line);
  color: var(--rc2-muted);
}

.gate.lit { border-color: var(--rc2-danger); color: var(--rc2-danger); background: var(--rc2-danger-soft); }

.row {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.row.two { grid-template-columns: repeat(2, minmax(0, 1fr)); max-width: 390px; }

@media (max-width: 480px) {
  .row, .row.two { grid-template-columns: 1fr; max-width: 100%; }
}

.node {
  appearance: none;
  border: 1px solid var(--rc2-line);
  background: var(--rc2-bg);
  color: var(--rc2-ink);
  font-family: var(--rc2-font);
  border-radius: 10px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: left;
  cursor: pointer;
  transition: opacity 180ms var(--rc2-ease), border-color 180ms var(--rc2-ease);
}

.node.root-node { width: 100%; max-width: 260px; border-color: var(--rc2-danger); }
.node.active { box-shadow: 0 0 0 2px var(--rc2-accent-soft); border-color: var(--rc2-accent); }
.node.ruled { opacity: 0.44; }
.node.ruled .n-title { text-decoration: line-through; }
.node.confirmed { border-color: var(--rc2-danger); background: var(--rc2-danger-soft); }

.n-title { font-size: 12px; font-weight: 650; }
.n-file {
  font-family: var(--rc2-mono);
  font-size: 10.5px;
  color: var(--rc2-muted);
  background: var(--rc2-subtle);
  padding: 1px 6px;
  border-radius: 5px;
  align-self: flex-start;
}

.n-st { font-size: 11px; font-weight: 600; color: var(--rc2-muted); }
.node.confirmed .n-st, .node.root-node .n-st { color: var(--rc2-danger); }
.node.ruled .n-st { color: var(--rc2-ok); }

.proof {
  border-top: 1px solid var(--rc2-line);
  background: var(--rc2-subtle);
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.p-t { font-size: 12px; font-weight: 650; }
.p-d { font-size: 12px; color: var(--rc2-ink-2); line-height: 1.5; }

@media (hover: hover) and (pointer: fine) {
  .node:hover { border-color: var(--rc2-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .node { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .node { transition-duration: 1ms !important; }
`;

export class DpRootCauseTree extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tree = null;
    this._checked = 0;
    this._selectedId = "root";

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set treeData(obj) {
    this._tree = obj ? structuredClone(obj) : null;
    this._checked = 0;
    this._selectedId = "root";
    this._render();
  }

  get checkedCount() { return this._checked; }

  stepCheck() {
    if (!this._tree) return;
    const seq = this._tree.checkOrder || [];
    if (this._checked >= seq.length) {
      this._checked = 0;
      this._selectedId = "root";
    } else {
      const id = seq[this._checked];
      this._checked += 1;
      this._selectedId = id;
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-check-step", { bubbles: true, composed: true, detail: { checked: this._checked } }));
  }

  _stateOf(h) {
    const seq = this._tree?.checkOrder || [];
    const pos = seq.indexOf(h.id);
    if (pos === -1 || pos >= this._checked) return "pending";
    return h.isCause ? "confirmed" : "ruled";
  }

  _nodeBtn(n, st, isRoot = false) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "node" + (isRoot ? " root-node" : "") + (st === "ruled" ? " ruled" : st === "confirmed" ? " confirmed" : "") + (this._selectedId === n.id ? " active" : "");
    const stTxt = isRoot ? `✕ ${n.badge}` : st === "confirmed" ? "✕ 确认为根因" : st === "ruled" ? "✓ 已排除" : "○ 待核查";
    b.innerHTML = `<span class="n-title"></span><span class="n-file">${n.file}</span><span class="n-st">${stTxt}</span>`;
    b.querySelector(".n-title").textContent = n.title;
    b.addEventListener("click", () => { this._selectedId = n.id; this._render(); });
    return b;
  }

  _render() {
    this._card.innerHTML = "";
    const t = this._tree;
    if (!t) return;

    const allH = [...t.level1, ...t.level2];
    const ruled = allH.filter((h) => this._stateOf(h) === "ruled").length;
    const confirmed = allH.some((h) => this._stateOf(h) === "confirmed");
    const doneAll = this._checked >= (t.checkOrder?.length || 0);

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left">
        <span class="title">故障根因假设树</span>
        <span class="sub">${allH.length} 条假设 · 已排除 ${ruled} 条${confirmed ? " · 已定位根因" : ""}</span>
      </div>
      <button class="step-btn" type="button">${doneAll ? "重新排查" : "排查下一假设"}</button>
    `;
    head.querySelector(".step-btn").addEventListener("click", () => this.stepCheck());
    this._card.appendChild(head);

    const tree = document.createElement("div");
    tree.className = "tree";
    tree.appendChild(this._nodeBtn(t.root, "root", true));

    const g1 = document.createElement("span");
    g1.className = "gate" + (confirmed ? " lit" : "");
    g1.textContent = "OR（任一成立即触发故障）";
    tree.appendChild(g1);

    const r1 = document.createElement("div");
    r1.className = "row";
    for (const h of t.level1) r1.appendChild(this._nodeBtn(h, this._stateOf(h)));
    tree.appendChild(r1);

    const g2 = document.createElement("span");
    g2.className = "gate" + (t.level2.every((h) => this._stateOf(h) === "confirmed") ? " lit" : "");
    g2.textContent = "AND（子条件共同导致）";
    tree.appendChild(g2);

    const r2 = document.createElement("div");
    r2.className = "row two";
    for (const h of t.level2) r2.appendChild(this._nodeBtn(h, this._stateOf(h)));
    tree.appendChild(r2);

    this._card.appendChild(tree);

    const sel = this._selectedId === "root" ? t.root : allH.find((x) => x.id === this._selectedId) || t.root;
    const proof = document.createElement("div");
    proof.className = "proof";
    proof.setAttribute("aria-live", "polite");
    proof.innerHTML = `<span class="p-t">${sel.title}（${sel.file}）</span><span class="p-d"></span>`;
    proof.querySelector(".p-d").textContent = sel.evidence;
    this._card.appendChild(proof);
  }
}

if (!customElements.get("dp-root-cause-tree")) {
  customElements.define("dp-root-cause-tree", DpRootCauseTree);
}
