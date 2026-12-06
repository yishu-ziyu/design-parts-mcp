// Visual reference: affectui.com public Review Center showcase (https://www.affectui.com/components/review-center)
// Implemented from scratch as a zero-dependency native Web Component (<dp-review-center>) with risk-sorted queue, shaky-span highlight & single-key A/E/R/S triage.

const STYLES = `
:host {
  --rc-bg: var(--dp-surface, #ffffff);
  --rc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --rc-ink: var(--dp-ink, #17181a);
  --rc-ink-2: var(--dp-ink-2, #3d3d3a);
  --rc-muted: var(--dp-muted, #787874);
  --rc-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --rc-radius: var(--dp-radius, 15px);
  --rc-accent: var(--dp-accent, #2558e8);
  --rc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --rc-warn: #b45309;
  --rc-warn-soft: rgba(217, 119, 6, 0.16);
  --rc-danger: var(--dp-danger, #c93b2b);
  --rc-danger-soft: rgba(201, 59, 43, 0.13);
  --rc-good: var(--dp-success, #1f7a4c);
  --rc-good-soft: rgba(31, 122, 76, 0.13);
  --rc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --rc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --rc-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(620px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--rc-font);
  color: var(--rc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --rc-bg: var(--dp-surface, #1c1d21);
  --rc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --rc-ink: var(--dp-ink, #f2f2f0);
  --rc-ink-2: var(--dp-ink-2, #c8c8c2);
  --rc-muted: var(--dp-muted, #92928c);
  --rc-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --rc-accent: var(--dp-accent, #5b8cff);
  --rc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --rc-warn: #fbbf24;
  --rc-warn-soft: rgba(245, 158, 11, 0.22);
  --rc-danger: var(--dp-danger, #f06a5c);
  --rc-danger-soft: rgba(240, 106, 92, 0.18);
  --rc-good: var(--dp-success, #4ec283);
  --rc-good-soft: rgba(78, 194, 131, 0.18);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--rc-bg);
  border: 1px solid var(--rc-line);
  border-radius: var(--rc-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  outline: none;
}

.top {
  padding: 11px 14px;
  border-bottom: 1px solid var(--rc-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.t-left { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; }
.prog { width: 72px; height: 5px; border-radius: 999px; background: var(--rc-subtle); overflow: hidden; }
.prog-fill { height: 100%; background: var(--rc-accent); transition: width 260ms var(--rc-ease); }
.stat { font-family: var(--rc-mono); font-size: 11.5px; color: var(--rc-muted); font-variant-numeric: tabular-nums; }

.split {
  display: grid;
  grid-template-columns: 204px minmax(0, 1fr);
  min-width: 0;
}

@media (max-width: 560px) {
  .split { grid-template-columns: 1fr; }
  .queue { border-right: 0 !important; border-bottom: 1px solid var(--rc-line); max-height: 220px; }
}

.queue {
  border-right: 1px solid var(--rc-line);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}

.q-item {
  width: 100%;
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  padding: 7px 8px;
  border-radius: 8px;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-family: var(--rc-font);
}

.q-item.active { background: var(--rc-subtle); border-color: var(--rc-line); }
.q-item.decided { opacity: 0.45; }
.q-t { font-size: 12px; font-weight: 600; color: var(--rc-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.q-m { font-size: 11px; color: var(--rc-muted); display: flex; justify-content: space-between; }

.inspector {
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.ins-head { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

.risk {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
}

.risk.high { background: var(--rc-danger-soft); color: var(--rc-danger); }
.risk.mid { background: var(--rc-warn-soft); color: var(--rc-warn); }
.risk.low { background: var(--rc-accent-soft); color: var(--rc-accent); }

.ins-title { margin: 0; font-size: 14px; font-weight: 700; color: var(--rc-ink); }
.ins-why { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--rc-ink-2); }

.snippet {
  padding: 10px 11px;
  border-radius: 9px;
  background: var(--rc-subtle);
  border: 1px solid var(--rc-line);
  font-family: var(--rc-mono);
  font-size: 12px;
  line-height: 1.6;
  color: var(--rc-ink);
  overflow-x: auto;
}

.shaky {
  background: var(--rc-warn-soft);
  color: var(--rc-ink);
  border-bottom: 1.5px solid var(--rc-warn);
  padding: 1px 3px;
  border-radius: 3px;
}

.note { font-size: 11.5px; color: var(--rc-warn); font-weight: 500; }

.edit-ta {
  width: 100%;
  min-height: 64px;
  border: 1px solid var(--rc-accent);
  border-radius: 8px;
  background: var(--rc-bg);
  color: var(--rc-ink);
  font-family: var(--rc-mono);
  font-size: 12px;
  padding: 8px;
  outline: 0;
}

.acts {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 4px;
}

.btn {
  appearance: none;
  border: 1px solid var(--rc-line);
  background: var(--rc-bg);
  color: var(--rc-ink);
  font-family: var(--rc-font);
  font-size: 12px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.btn.primary { background: var(--rc-ink); border-color: var(--rc-ink); color: var(--rc-bg); }
.btn.danger { color: var(--rc-danger); }

.kbd {
  font-family: var(--rc-mono);
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(128, 128, 128, 0.22);
}

@media (hover: hover) and (pointer: fine) {
  .q-item:not(.active):hover { background: var(--rc-subtle); }
  .btn:not(.primary):hover { background: var(--rc-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .prog-fill { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .prog-fill { transition-duration: 1ms !important; }
`;

export class DpReviewCenter extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._items = [];
    this._idx = 0;
    this._editing = false;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface" tabindex="0">
        <div class="top">
          <span class="t-left"><span>风险审批台</span><span class="prog"><span class="prog-fill"></span></span></span>
          <span class="stat" role="status" aria-live="polite"></span>
        </div>
        <div class="split">
          <div class="queue"></div>
          <div class="inspector"></div>
        </div>
      </div>
    `;
    this._card = this.shadowRoot.querySelector(".card");
    this._fill = this.shadowRoot.querySelector(".prog-fill");
    this._stat = this.shadowRoot.querySelector(".stat");
    this._queue = this.shadowRoot.querySelector(".queue");
    this._insp = this.shadowRoot.querySelector(".inspector");

    this._card.addEventListener("keydown", (e) => {
      if (this._editing) return;
      const k = e.key.toLowerCase();
      if (k === "a") { e.preventDefault(); this.decide("approved"); }
      else if (k === "r") { e.preventDefault(); this.decide("rejected"); }
      else if (k === "s") { e.preventDefault(); this.skip(); }
      else if (k === "e") { e.preventDefault(); this._editing = true; this._render(); }
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set items(arr) {
    this._items = Array.isArray(arr) ? structuredClone(arr) : [];
    this._idx = 0;
    this._editing = false;
    this._render();
  }

  get reviewedCount() { return this._items.filter((x) => x.verdict).length; }

  decide(verdict) {
    const cur = this._items[this._idx];
    if (!cur) return;
    cur.verdict = verdict;
    this._editing = false;
    const nextPending = this._items.findIndex((x, i) => i > this._idx && !x.verdict);
    if (nextPending !== -1) this._idx = nextPending;
    else {
      const anyPending = this._items.findIndex((x) => !x.verdict);
      if (anyPending !== -1) this._idx = anyPending;
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-review", { bubbles: true, composed: true, detail: { id: cur.id, verdict } }));
  }

  skip() {
    if (!this._items.length) return;
    this._idx = (this._idx + 1) % this._items.length;
    this._editing = false;
    this._render();
  }

  _render() {
    const total = this._items.length || 1;
    const done = this.reviewedCount;
    this._fill.style.width = `${Math.round((done / total) * 100)}%`;
    this._stat.textContent = `已审 ${done} / ${this._items.length} · 快捷键 A / E / R / S`;

    this._queue.innerHTML = "";
    this._items.forEach((it, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "q-item" + (i === this._idx ? " active" : "") + (it.verdict ? " decided" : "");
      b.innerHTML = `<span class="q-t"></span><span class="q-m"><span>${it.kind}</span><span>${it.verdict ? (it.verdict === "approved" ? "已批" : "已拒") : it.age}</span></span>`;
      b.querySelector(".q-t").textContent = it.title;
      b.addEventListener("click", () => { this._idx = i; this._editing = false; this._render(); });
      this._queue.appendChild(b);
    });

    const cur = this._items[this._idx];
    this._insp.innerHTML = "";
    if (!cur) return;

    const riskLbl = cur.risk === "high" ? "高风险" : cur.risk === "mid" ? "存疑" : "常规";
    const head = document.createElement("div");
    head.className = "ins-head";
    head.innerHTML = `<span class="risk ${cur.risk}">${riskLbl}</span><span class="stat">${cur.agent} · ${cur.age}</span>`;

    const h4 = document.createElement("h4");
    h4.className = "ins-title";
    h4.textContent = cur.title;

    const why = document.createElement("p");
    why.className = "ins-why";
    why.textContent = cur.why;

    this._insp.append(head, h4, why);

    if (this._editing) {
      const ta = document.createElement("textarea");
      ta.className = "edit-ta";
      ta.value = `${cur.before}${cur.shaky}${cur.after}`;
      const saveRow = document.createElement("div");
      saveRow.className = "acts";
      const ok = document.createElement("button");
      ok.type = "button"; ok.className = "btn primary"; ok.textContent = "保存并批准";
      ok.addEventListener("click", () => {
        cur.before = ta.value; cur.shaky = ""; cur.after = "";
        this.decide("approved");
      });
      const can = document.createElement("button");
      can.type = "button"; can.className = "btn"; can.textContent = "取消";
      can.addEventListener("click", () => { this._editing = false; this._render(); });
      saveRow.append(ok, can);
      this._insp.append(ta, saveRow);
    } else {
      const snip = document.createElement("div");
      snip.className = "snippet";
      snip.append(
        document.createTextNode(cur.before || ""),
        cur.shaky ? Object.assign(document.createElement("span"), { className: "shaky", textContent: cur.shaky }) : document.createTextNode(""),
        document.createTextNode(cur.after || "")
      );
      this._insp.appendChild(snip);
      if (cur.note) {
        const nt = document.createElement("span");
        nt.className = "note";
        nt.textContent = `存疑说明：${cur.note}`;
        this._insp.appendChild(nt);
      }

      const acts = document.createElement("div");
      acts.className = "acts";
      const bA = document.createElement("button");
      bA.type = "button"; bA.className = "btn primary"; bA.innerHTML = `批准 <span class="kbd">A</span>`;
      bA.addEventListener("click", () => this.decide("approved"));
      const bE = document.createElement("button");
      bE.type = "button"; bE.className = "btn"; bE.innerHTML = `修改 <span class="kbd">E</span>`;
      bE.addEventListener("click", () => { this._editing = true; this._render(); });
      const bR = document.createElement("button");
      bR.type = "button"; bR.className = "btn danger"; bR.innerHTML = `拒绝 <span class="kbd">R</span>`;
      bR.addEventListener("click", () => this.decide("rejected"));
      const bS = document.createElement("button");
      bS.type = "button"; bS.className = "btn"; bS.innerHTML = `跳过 <span class="kbd">S</span>`;
      bS.addEventListener("click", () => this.skip());
      acts.append(bA, bE, bR, bS);
      this._insp.appendChild(acts);
    }
  }
}

if (!customElements.get("dp-review-center")) {
  customElements.define("dp-review-center", DpReviewCenter);
}
