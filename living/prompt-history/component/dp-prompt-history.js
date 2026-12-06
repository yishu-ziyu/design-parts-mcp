// Visual reference: affectui.com public Prompt History showcase (https://www.affectui.com/components/prompt-history)
// Implemented from scratch as a zero-dependency native Web Component (<dp-prompt-history>) with git-style prompt rail, inline edit branching & faded alternate version switching.

const STYLES = `
:host {
  --ph-bg: var(--dp-surface, #ffffff);
  --ph-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --ph-ink: var(--dp-ink, #17181a);
  --ph-ink-2: var(--dp-ink-2, #3d3d3a);
  --ph-muted: var(--dp-muted, #787874);
  --ph-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --ph-radius: var(--dp-radius, 15px);
  --ph-accent: var(--dp-accent, #2558e8);
  --ph-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --ph-branch: #7c3aed;
  --ph-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ph-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ph-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(490px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ph-font);
  color: var(--ph-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ph-bg: var(--dp-surface, #1c1d21);
  --ph-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --ph-ink: var(--dp-ink, #f2f2f0);
  --ph-ink-2: var(--dp-ink-2, #c8c8c2);
  --ph-muted: var(--dp-muted, #92928c);
  --ph-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --ph-accent: var(--dp-accent, #5b8cff);
  --ph-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --ph-branch: #c4b5fd;
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--ph-bg);
  border: 1px solid var(--ph-line);
  border-radius: var(--ph-radius);
  padding: 14px 16px;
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

.h-left { display: inline-flex; align-items: baseline; gap: 7px; }
.title { font-size: 13px; font-weight: 700; color: var(--ph-ink); }
.topic { font-size: 12px; color: var(--ph-muted); }
.meta { font-family: var(--ph-mono); font-size: 11.5px; color: var(--ph-muted); font-variant-numeric: tabular-nums; }

.rail {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 8px;
  border-radius: 9px;
  transition: background-color 140ms var(--ph-ease), opacity 180ms var(--ph-ease);
}

.row.alt {
  margin-left: 18px;
  opacity: 0.56;
  border-left: 2px dashed var(--ph-line);
  border-radius: 0 9px 9px 0;
}

.row.editing { background: var(--ph-subtle); }

.node-col {
  width: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  position: relative;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--ph-accent);
  position: relative;
  z-index: 1;
}

.row.forked .dot { background: var(--ph-branch); }
.row.alt .dot { background: var(--ph-muted); }

.txt-btn {
  flex: 1;
  min-width: 0;
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  text-align: left;
  font-family: var(--ph-font);
  font-size: 13px;
  font-weight: 500;
  color: var(--ph-ink);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.edit-in {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--ph-accent);
  border-radius: 7px;
  background: var(--ph-bg);
  color: var(--ph-ink);
  font-family: var(--ph-font);
  font-size: 12.5px;
  padding: 4px 8px;
  outline: 0;
}

.artifact {
  font-size: 11px;
  font-family: var(--ph-mono);
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--ph-subtle);
  color: var(--ph-ink-2);
  flex-shrink: 0;
}

.cost {
  font-family: var(--ph-mono);
  font-size: 11px;
  color: var(--ph-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.mini-btn {
  appearance: none;
  border: 1px solid var(--ph-line);
  background: var(--ph-bg);
  color: var(--ph-ink-2);
  font-family: var(--ph-font);
  font-size: 11px;
  font-weight: 500;
  padding: 3px 7px;
  border-radius: 6px;
  cursor: pointer;
  flex-shrink: 0;
}

.mini-btn.go {
  background: var(--ph-accent);
  border-color: var(--ph-accent);
  color: #ffffff;
}

.foot {
  padding-top: 8px;
  border-top: 1px solid var(--ph-line);
  font-size: 11.5px;
  color: var(--ph-muted);
}

@media (max-width: 460px) {
  .row { flex-wrap: wrap; row-gap: 6px; }
  .txt-btn { flex: 1 1 calc(100% - 28px); white-space: normal; line-height: 1.4; }
  .row .artifact { margin-left: 28px; }
  .row.alt .mini-btn { margin-left: 28px; }
}

@media (hover: hover) and (pointer: fine) {
  .row:not(.editing):hover { background: var(--ph-subtle); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpPromptHistory extends HTMLElement {
  static observedAttributes = ["topic", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._branches = [];
    this._activeBranch = 0;
    this._editIdx = -1;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <span class="h-left"><span class="title">提示词版本轨</span><span class="topic"></span></span>
          <span class="meta"></span>
        </div>
        <div class="rail"></div>
        <div class="foot">点击任意提示词原地改写并分出新分支；旧分支灰显保留，随时可切回</div>
      </div>
    `;
    this._topicEl = this.shadowRoot.querySelector(".topic");
    this._metaEl = this.shadowRoot.querySelector(".meta");
    this._railEl = this.shadowRoot.querySelector(".rail");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set prompts(arr) {
    this._branches = [{ id: "main", items: Array.isArray(arr) ? structuredClone(arr) : [] }];
    this._activeBranch = 0;
    this._editIdx = -1;
    this._render();
  }

  get branchCount() { return this._branches.length; }

  forkAt(idx, newText) {
    const text = String(newText || "").trim();
    if (!text) return;
    const cur = this._branches[this._activeBranch];
    if (!cur || !cur.items[idx]) return;
    const prefix = structuredClone(cur.items.slice(0, idx));
    const forkedItem = { ...structuredClone(cur.items[idx]), text, forked: true, cost: 0.03 };
    const nextBranch = { id: `v${this._branches.length + 1}`, forkFrom: idx, items: [...prefix, forkedItem] };
    this._branches.push(nextBranch);
    this._activeBranch = this._branches.length - 1;
    this._editIdx = -1;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-fork", { bubbles: true, composed: true, detail: { branch: nextBranch.id, text } }));
  }

  _render() {
    this._topicEl.textContent = this.getAttribute("topic") || "";
    const cur = this._branches[this._activeBranch];
    if (!cur) return;
    const costSum = cur.items.reduce((a, x) => a + (x.cost || 0), 0);
    this._metaEl.textContent = `${cur.items.length} 条提示 · ${this._branches.length} 个分支 · $${costSum.toFixed(2)}`;

    this._railEl.innerHTML = "";
    cur.items.forEach((p, idx) => {
      const row = document.createElement("div");
      row.className = "row" + (p.forked ? " forked" : "") + (this._editIdx === idx ? " editing" : "");
      if (this._editIdx === idx) {
        row.innerHTML = `<span class="node-col"><span class="dot"></span></span><input class="edit-in" type="text" /><button class="mini-btn go" type="button">分叉</button><button class="mini-btn cancel" type="button">取消</button>`;
        const inp = row.querySelector(".edit-in");
        inp.value = p.text;
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") this.forkAt(idx, inp.value);
          else if (e.key === "Escape") { this._editIdx = -1; this._render(); }
        });
        row.querySelector(".go").addEventListener("click", () => this.forkAt(idx, inp.value));
        row.querySelector(".cancel").addEventListener("click", () => { this._editIdx = -1; this._render(); });
        requestAnimationFrame(() => { inp.focus(); inp.select(); });
      } else {
        row.innerHTML = `
          <span class="node-col"><span class="dot"></span></span>
          <button class="txt-btn" type="button"></button>
          ${p.artifact ? `<span class="artifact"></span>` : ""}
          <span class="cost">$${(p.cost || 0).toFixed(2)}</span>
          <button class="mini-btn edit-btn" type="button">分叉编辑</button>
        `;
        row.querySelector(".txt-btn").textContent = p.text;
        if (p.artifact) row.querySelector(".artifact").textContent = p.artifact;
        const startEdit = () => { this._editIdx = idx; this._render(); };
        row.querySelector(".txt-btn").addEventListener("click", startEdit);
        row.querySelector(".edit-btn").addEventListener("click", startEdit);
      }
      this._railEl.appendChild(row);
    });

    // Show inactive branches as faded switchable rows
    this._branches.forEach((br, bi) => {
      if (bi === this._activeBranch) return;
      const last = br.items.at(-1);
      if (!last) return;
      const alt = document.createElement("div");
      alt.className = "row alt";
      alt.innerHTML = `<span class="node-col"><span class="dot"></span></span><button class="txt-btn" type="button"></button><button class="mini-btn" type="button">切回 ${br.id}</button>`;
      alt.querySelector(".txt-btn").textContent = `${br.id}：${last.text}`;
      const sw = () => { this._activeBranch = bi; this._editIdx = -1; this._render(); };
      alt.querySelector(".txt-btn").addEventListener("click", sw);
      alt.querySelector(".mini-btn").addEventListener("click", sw);
      this._railEl.appendChild(alt);
    });
  }
}

if (!customElements.get("dp-prompt-history")) {
  customElements.define("dp-prompt-history", DpPromptHistory);
}
