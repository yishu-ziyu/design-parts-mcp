/**
 * <dp-rerank-list> — 检索重排与截断线
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/rerank-list）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 一键对比向量初筛与交叉编码重排的名次变化，并用虚线截断标出哪些片段最终送入提示词（可调 Top-K）。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 560px;
  min-width: 0;
  --rr-bg: var(--dp-surface, #ffffff);
  --rr-subtle: var(--dp-surface-subtle, #f4f5f7);
  --rr-ink: var(--dp-ink, #171717);
  --rr-ink-2: var(--dp-ink-2, #404040);
  --rr-muted: var(--dp-muted, #737373);
  --rr-accent: var(--dp-accent, #2558e8);
  --rr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --rr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --rr-radius: var(--dp-radius, 14px);
  --rr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rr-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --rr-ok: #15803d;
  --rr-danger: #dc2626;
  --rr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--rr-font);
  color: var(--rr-ink);
}

:host([theme="dark"]) {
  --rr-bg: var(--dp-surface, #1d1f24);
  --rr-subtle: var(--dp-surface-subtle, #262930);
  --rr-ink: var(--dp-ink, #f1f3f5);
  --rr-ink-2: var(--dp-ink-2, #cbd5e1);
  --rr-muted: var(--dp-muted, #94a3b8);
  --rr-accent: var(--dp-accent, #60a5fa);
  --rr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --rr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --rr-ok: #4ade80;
  --rr-danger: #f87171;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--rr-bg);
  border: 1px solid var(--rr-line);
  border-radius: var(--rr-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--rr-line);
}

.h-left { display: flex; flex-direction: column; gap: 1px; }
.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 11px; color: var(--rr-muted); }

.controls { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }

.seg { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--rr-subtle); border: 1px solid var(--rr-line); gap: 2px; }
.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--rr-muted);
  font-family: var(--rr-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
}
.seg-btn[aria-pressed="true"] { background: var(--rr-bg); color: var(--rr-ink); }

.k-sel {
  appearance: none;
  border: 1px solid var(--rr-line);
  background: var(--rr-subtle);
  color: var(--rr-ink);
  font-family: var(--rr-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.query {
  padding: 9px 14px;
  border-bottom: 1px solid var(--rr-line);
  background: var(--rr-subtle);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--rr-ink);
}

.list { padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; }

.row {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) 86px;
  align-items: center;
  gap: 9px;
  padding: 7px 8px;
  border-radius: 9px;
  transition: opacity 200ms var(--rr-ease), background-color 140ms var(--rr-ease);
}

.row.dropped { opacity: 0.44; }

.rank-col { display: flex; flex-direction: column; align-items: center; font-family: var(--rr-mono); }
.rank { font-size: 12px; font-weight: 700; color: var(--rr-ink); }
.delta { font-size: 10px; font-weight: 700; }
.delta.up { color: var(--rr-ok); }
.delta.dn { color: var(--rr-danger); }
.delta.same { color: var(--rr-muted); }

.body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.c-title { font-size: 12px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.c-snip { font-size: 11.5px; color: var(--rr-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.score-col { display: flex; align-items: center; gap: 6px; justify-content: flex-end; }
.bar { display: block; width: 42px; height: 5px; border-radius: 99px; background: var(--rr-subtle); overflow: hidden; }
.fill { display: block; height: 100%; border-radius: 99px; background: var(--rr-accent); transition: width 220ms var(--rr-ease); }
.row.dropped .fill { background: var(--rr-muted); }
.num { font-family: var(--rr-mono); font-size: 11.5px; font-weight: 600; font-variant-numeric: tabular-nums; }

.cutoff {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px;
}

.cut-line { flex: 1; border-top: 1.5px dashed var(--rr-accent); }
.cut-pill {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--rr-accent);
  background: var(--rr-accent-soft);
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--rr-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .row, .fill { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .row,
:host([reduced-motion]) .fill { transition-duration: 1ms !important; }
`;

export class DpRerankList extends HTMLElement {
  static observedAttributes = ["mode", "topk", "query", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._chunks = [];
    this._mode = "rerank"; // vector | rerank
    this._topK = 3;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.getAttribute("mode")) this._mode = this.getAttribute("mode");
    if (this.getAttribute("topk")) this._topK = Number(this.getAttribute("topk")) || 3;
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "mode" && next) this._mode = next;
    if (name === "topk" && next) this._topK = Number(next) || 3;
    this._render();
  }

  set chunks(arr) {
    this._chunks = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }

  get topChunkIds() {
    return this._sorted().slice(0, this._topK).map((x) => x.id);
  }

  _sorted() {
    const isRe = this._mode === "rerank";
    return [...this._chunks].sort((a, b) => (isRe ? b.rerank - a.rerank : b.vector - a.vector));
  }

  _render() {
    this._card.innerHTML = "";
    if (!this._chunks.length) return;
    const isRe = this._mode === "rerank";
    const vecOrder = [...this._chunks].sort((a, b) => b.vector - a.vector).map((x) => x.id);
    const ordered = this._sorted();

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left"><span class="title">检索重排器</span><span class="sub">共召回 ${this._chunks.length} 条片段</span></div>
      <div class="controls">
        <div class="seg" role="group" aria-label="排序阶段">
          <button class="seg-btn v-btn" type="button" aria-pressed="${!isRe}">向量初筛</button>
          <button class="seg-btn r-btn" type="button" aria-pressed="${isRe}">重排精排</button>
        </div>
        <select class="k-sel" aria-label="保留条数">
          <option value="2" ${this._topK === 2 ? "selected" : ""}>截断 Top 2</option>
          <option value="3" ${this._topK === 3 ? "selected" : ""}>截断 Top 3</option>
          <option value="4" ${this._topK === 4 ? "selected" : ""}>截断 Top 4</option>
        </select>
      </div>
    `;
    head.querySelector(".v-btn").addEventListener("click", () => { this._mode = "vector"; this.setAttribute("mode", "vector"); this._render(); this.dispatchEvent(new CustomEvent("dp-mode-change", { bubbles: true, composed: true, detail: { mode: "vector" } })); });
    head.querySelector(".r-btn").addEventListener("click", () => { this._mode = "rerank"; this.setAttribute("mode", "rerank"); this._render(); this.dispatchEvent(new CustomEvent("dp-mode-change", { bubbles: true, composed: true, detail: { mode: "rerank" } })); });
    head.querySelector(".k-sel").addEventListener("change", (e) => { this._topK = Number(e.target.value); this.setAttribute("topk", String(this._topK)); this._render(); });
    this._card.appendChild(head);

    const q = document.createElement("div");
    q.className = "query";
    q.textContent = `问题：${this.getAttribute("query") || ""}`;
    this._card.appendChild(q);

    const list = document.createElement("div");
    list.className = "list";
    ordered.forEach((c, idx) => {
      if (idx === this._topK) {
        const cut = document.createElement("div");
        cut.className = "cutoff";
        cut.innerHTML = `<span class="cut-line"></span><span class="cut-pill">以上 ${this._topK} 条送入提示词 · 以下截断丢弃</span><span class="cut-line"></span>`;
        list.appendChild(cut);
      }
      const vecRank = vecOrder.indexOf(c.id);
      const diff = vecRank - idx; // positive = moved up
      const score = isRe ? c.rerank : c.vector;
      const dHtml = !isRe
        ? `<span class="delta same">—</span>`
        : diff > 0
          ? `<span class="delta up">↑${diff}</span>`
          : diff < 0
            ? `<span class="delta dn">↓${Math.abs(diff)}</span>`
            : `<span class="delta same">·</span>`;

      const row = document.createElement("div");
      row.className = "row" + (idx >= this._topK ? " dropped" : "");
      row.innerHTML = `
        <span class="rank-col"><span class="rank">${idx + 1}</span>${dHtml}</span>
        <span class="body"><span class="c-title"></span><span class="c-snip"></span></span>
        <span class="score-col"><span class="bar"><span class="fill" style="width:${Math.round(score * 100)}%"></span></span><span class="num">${score.toFixed(2)}</span></span>
      `;
      row.querySelector(".c-title").textContent = c.title;
      row.querySelector(".c-snip").textContent = c.snippet;
      list.appendChild(row);
    });

    this._card.appendChild(list);
  }
}

if (!customElements.get("dp-rerank-list")) {
  customElements.define("dp-rerank-list", DpRerankList);
}
