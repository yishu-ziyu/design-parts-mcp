/**
 * <dp-judge-bracket> — 评测两两淘汰赛
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/judge-bracket）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 将多模型 Best-of-N 评比呈为半决赛→决赛对阵图，点击任一场并排对比两份方案代码与评委理由，逐场裁决晋级。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --jb-bg: var(--dp-surface, #ffffff);
  --jb-subtle: var(--dp-surface-subtle, #f4f5f7);
  --jb-ink: var(--dp-ink, #171717);
  --jb-ink-2: var(--dp-ink-2, #404040);
  --jb-muted: var(--dp-muted, #737373);
  --jb-accent: var(--dp-accent, #2558e8);
  --jb-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --jb-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --jb-radius: var(--dp-radius, 14px);
  --jb-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --jb-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --jb-ok: #15803d;
  --jb-ok-soft: rgba(22, 163, 74, 0.14);
  --jb-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--jb-font);
  color: var(--jb-ink);
}

:host([theme="dark"]) {
  --jb-bg: var(--dp-surface, #1d1f24);
  --jb-subtle: var(--dp-surface-subtle, #262930);
  --jb-ink: var(--dp-ink, #f1f3f5);
  --jb-ink-2: var(--dp-ink-2, #cbd5e1);
  --jb-muted: var(--dp-muted, #94a3b8);
  --jb-accent: var(--dp-accent, #60a5fa);
  --jb-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --jb-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --jb-ok: #4ade80;
  --jb-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--jb-bg);
  border: 1px solid var(--jb-line);
  border-radius: var(--jb-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--jb-line);
}

.h-left { display: flex; flex-direction: column; gap: 2px; }
.title { font-size: 13.5px; font-weight: 650; }
.sub { font-size: 11.5px; color: var(--jb-muted); }

.next-btn {
  appearance: none;
  border: 1px solid var(--jb-ink);
  background: var(--jb-ink);
  color: var(--jb-bg);
  font-family: var(--jb-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.bracket {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 12px 14px;
  align-items: center;
}

@media (max-width: 500px) {
  .bracket { grid-template-columns: 1fr; }
}

.col { display: flex; flex-direction: column; gap: 8px; }
.c-lbl { font-size: 10.5px; font-weight: 700; color: var(--jb-muted); letter-spacing: 0.04em; }

.match-box {
  appearance: none;
  border: 1px solid var(--jb-line);
  background: var(--jb-bg);
  color: var(--jb-ink);
  font-family: var(--jb-font);
  border-radius: 10px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: left;
  cursor: pointer;
  transition: border-color 140ms var(--jb-ease);
}

.match-box.active { border-color: var(--jb-accent); box-shadow: 0 0 0 2px var(--jb-accent-soft); }

.slot {
  padding: 5px 7px;
  border-radius: 6px;
  background: var(--jb-subtle);
  font-size: 11.5px;
  font-weight: 600;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
}

.slot.win { background: var(--jb-ok-soft); color: var(--jb-ok); }
.slot.lose { opacity: 0.45; }
.slot.tbd { color: var(--jb-muted); font-weight: 400; border: 1px dashed var(--jb-line); background: transparent; }

.champ {
  border: 1.5px dashed var(--jb-line);
  border-radius: 10px;
  padding: 12px 10px;
  text-align: center;
  font-size: 12px;
  color: var(--jb-muted);
}

.champ.crowned {
  border-style: solid;
  border-color: var(--jb-ok);
  background: var(--jb-ok-soft);
  color: var(--jb-ok);
  font-weight: 700;
}

.compare {
  border-top: 1px solid var(--jb-line);
  background: var(--jb-subtle);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cmp-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 650; flex-wrap: wrap; gap: 6px; }

.sides {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 480px) {
  .sides { grid-template-columns: 1fr; }
}

.side {
  background: var(--jb-bg);
  border: 1px solid var(--jb-line);
  border-radius: 9px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.side.winner { border-color: var(--jb-ok); }
.sd-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.sd-name { font-size: 12px; font-weight: 650; }
.sd-meta { font-family: var(--jb-mono); font-size: 10.5px; color: var(--jb-muted); }
.sd-desc { font-size: 11.5px; line-height: 1.45; color: var(--jb-ink-2); }
.sd-code {
  margin: 0;
  padding: 6px 7px;
  border-radius: 6px;
  background: var(--jb-subtle);
  font-family: var(--jb-mono);
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--jb-ink);
  white-space: pre-wrap;
  word-break: break-all;
}

.why { font-size: 11.5px; color: var(--jb-ok); font-weight: 500; }

@media (hover: hover) and (pointer: fine) {
  .match-box:hover { border-color: var(--jb-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .match-box { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .match-box { transition-duration: 1ms !important; }
`;

export class DpJudgeBracket extends HTMLElement {
  static observedAttributes = ["task", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._matches = [];
    this._activeId = "sf1";

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set tournament(obj) {
    if (!obj) return;
    this._candidates = structuredClone(obj.candidates || {});
    this._matches = structuredClone(obj.matches || []);
    this._activeId = this._matches[0]?.id ?? null;
    this._render();
  }

  get judgedCount() { return this._matches.filter((m) => m.judged).length; }

  judgeNext() {
    const next = this._matches.find((m) => !m.judged && m.a && m.b);
    if (!next) {
      // reset
      this._matches.forEach((m) => {
        m.judged = false;
        if (m.round === "final") { m.a = null; m.b = null; }
      });
      this._activeId = this._matches[0]?.id ?? null;
      this._render();
      return;
    }
    next.judged = true;
    this._activeId = next.id;
    const fin = this._matches.find((m) => m.round === "final");
    if (fin && next.round === "semi") {
      if (!fin.a) fin.a = next.winner;
      else if (!fin.b) fin.b = next.winner;
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-judge", { bubbles: true, composed: true, detail: { matchId: next.id, winner: next.winner } }));
  }

  _render() {
    this._card.innerHTML = "";
    if (!this._matches.length) return;

    const judged = this.judgedCount;
    const allDone = judged === this._matches.length;
    const fin = this._matches.find((m) => m.round === "final");
    const champion = fin?.judged ? this._candidates[fin.winner] : null;

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <div class="h-left">
        <span class="title">模型评测淘汰赛</span>
        <span class="sub">${this.getAttribute("task") || ""} · 已评 ${judged} / ${this._matches.length} 场</span>
      </div>
      <button class="next-btn" type="button">${allDone ? "重新评判" : "评判下一场"}</button>
    `;
    head.querySelector(".next-btn").addEventListener("click", () => this.judgeNext());
    this._card.appendChild(head);

    const br = document.createElement("div");
    br.className = "bracket";

    const semis = this._matches.filter((m) => m.round === "semi");
    const c1 = document.createElement("div");
    c1.className = "col";
    c1.innerHTML = `<span class="c-lbl">半决赛</span>`;
    for (const m of semis) c1.appendChild(this._matchEl(m));

    const c2 = document.createElement("div");
    c2.className = "col";
    c2.innerHTML = `<span class="c-lbl">决赛</span>`;
    if (fin) c2.appendChild(this._matchEl(fin));

    const c3 = document.createElement("div");
    c3.className = "col";
    c3.innerHTML = `<span class="c-lbl">最终胜出</span><div class="champ${champion ? " crowned" : ""}">${champion ? `★ ${champion.name}` : "等待决赛结果"}</div>`;

    br.append(c1, c2, c3);
    this._card.appendChild(br);

    const cur = this._matches.find((m) => m.id === this._activeId) || this._matches[0];
    const cmp = document.createElement("div");
    cmp.className = "compare";
    cmp.setAttribute("aria-live", "polite");
    const ca = cur.a ? this._candidates[cur.a] : null;
    const cb = cur.b ? this._candidates[cur.b] : null;
    cmp.innerHTML = `<div class="cmp-head"><span>${cur.label} · 并排对照</span><span style="color:var(--jb-muted);font-weight:500">${cur.judged ? `胜出：${this._candidates[cur.winner]?.name}` : "待评委裁决"}</span></div>`;

    if (ca && cb) {
      const sides = document.createElement("div");
      sides.className = "sides";
      for (const [id, c] of [[cur.a, ca], [cur.b, cb]]) {
        const isWin = cur.judged && cur.winner === id;
        const s = document.createElement("div");
        s.className = "side" + (isWin ? " winner" : "");
        s.innerHTML = `
          <span class="sd-top"><span class="sd-name">${c.name}${isWin ? " ✓" : ""}</span><span class="sd-meta">${c.model}</span></span>
          <span class="sd-meta">${c.stats}</span>
          <span class="sd-desc"></span>
          <pre class="sd-code"></pre>
        `;
        s.querySelector(".sd-desc").textContent = c.summary;
        s.querySelector(".sd-code").textContent = c.code;
        sides.appendChild(s);
      }
      cmp.appendChild(sides);
      if (cur.judged && cur.reason) {
        const w = document.createElement("span");
        w.className = "why";
        w.textContent = `评委理由：${cur.reason}`;
        cmp.appendChild(w);
      }
    } else {
      cmp.innerHTML += `<span class="sub">先完成两场半决赛，胜出者将自动晋级决赛对阵</span>`;
    }
    this._card.appendChild(cmp);
  }

  _matchEl(m) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "match-box" + (this._activeId === m.id ? " active" : "");
    for (const id of [m.a, m.b]) {
      const c = id ? this._candidates[id] : null;
      const cls = !c ? " tbd" : m.judged ? (m.winner === id ? " win" : " lose") : "";
      const row = document.createElement("span");
      row.className = "slot" + cls;
      row.innerHTML = `<span>${c ? c.name : "待定"}</span>${m.judged && m.winner === id ? "<span>✓</span>" : ""}`;
      b.appendChild(row);
    }
    b.addEventListener("click", () => { this._activeId = m.id; this._render(); });
    return b;
  }
}

if (!customElements.get("dp-judge-bracket")) {
  customElements.define("dp-judge-bracket", DpJudgeBracket);
}
