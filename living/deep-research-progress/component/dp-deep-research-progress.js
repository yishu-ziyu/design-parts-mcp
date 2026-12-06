/**
 * <dp-deep-research-progress> — 深度研究双栏联动
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/deep-research-progress）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 左栏检索来源与右栏生长中的报告章节双向点亮关联，支持逐步推进研究完成度并实时更新引用与字数。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 600px;
  min-width: 0;
  --dr-bg: var(--dp-surface, #ffffff);
  --dr-subtle: var(--dp-surface-subtle, #f4f5f7);
  --dr-ink: var(--dp-ink, #171717);
  --dr-ink-2: var(--dp-ink-2, #404040);
  --dr-muted: var(--dp-muted, #737373);
  --dr-accent: var(--dp-accent, #2558e8);
  --dr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --dr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --dr-radius: var(--dp-radius, 14px);
  --dr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --dr-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --dr-ok: #15803d;
  --dr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--dr-font);
  color: var(--dr-ink);
}

:host([theme="dark"]) {
  --dr-bg: var(--dp-surface, #1d1f24);
  --dr-subtle: var(--dp-surface-subtle, #262930);
  --dr-ink: var(--dp-ink, #f1f3f5);
  --dr-ink-2: var(--dp-ink-2, #cbd5e1);
  --dr-muted: var(--dp-muted, #94a3b8);
  --dr-accent: var(--dp-accent, #60a5fa);
  --dr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --dr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --dr-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--dr-bg);
  border: 1px solid var(--dr-line);
  border-radius: var(--dr-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--dr-line);
}

.h-left { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; }
.title { font-weight: 650; }
.model {
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--dr-subtle);
  color: var(--dr-muted);
  font-size: 11.5px;
}

.h-right { display: inline-flex; align-items: center; gap: 7px; }
.time { font-family: var(--dr-mono); font-size: 11.5px; color: var(--dr-muted); font-variant-numeric: tabular-nums; }

.act-btn {
  appearance: none;
  border: 1px solid var(--dr-line);
  background: var(--dr-bg);
  color: var(--dr-ink);
  font-family: var(--dr-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}

.split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 14px;
  padding: 12px 14px;
}

@media (max-width: 520px) {
  .split { grid-template-columns: 1fr; }
}

.col { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.col-lbl { font-size: 11.5px; font-weight: 600; color: var(--dr-muted); padding-bottom: 2px; }

.src-row {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  padding: 7px 8px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  cursor: pointer;
  color: var(--dr-ink);
  font-family: var(--dr-font);
  transition: background-color 140ms var(--dr-ease), border-color 140ms var(--dr-ease), opacity 140ms var(--dr-ease);
}

.src-row.unread { opacity: 0.45; }
.src-row.linked { background: var(--dr-accent-soft); border-color: var(--dr-accent); opacity: 1; }

.s-badge {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  flex: none;
  display: grid;
  place-items: center;
  font-size: 10.5px;
  font-weight: 700;
  color: #ffffff;
}

.s-info { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.s-title { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.s-dom { font-size: 11px; color: var(--dr-muted); font-family: var(--dr-mono); }
.s-chk { font-size: 11px; color: var(--dr-ok); font-weight: 700; flex: none; }

.sec-card {
  appearance: none;
  border: 1px solid var(--dr-line);
  background: var(--dr-bg);
  color: var(--dr-ink);
  font-family: var(--dr-font);
  border-radius: 10px;
  padding: 8px 10px;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 140ms var(--dr-ease), background-color 140ms var(--dr-ease);
}

.sec-card.active { border-color: var(--dr-accent); background: var(--dr-accent-soft); }
.sec-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.sec-name { font-size: 12px; font-weight: 600; }
.sec-words { font-family: var(--dr-mono); font-size: 11px; color: var(--dr-muted); font-variant-numeric: tabular-nums; }
.sec-sub { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--dr-muted); }
.cites { display: inline-flex; gap: 3px; }
.c-dot { width: 14px; height: 14px; border-radius: 4px; display: grid; place-items: center; font-size: 9px; font-weight: 700; color: #ffffff; }

.foot {
  border-top: 1px solid var(--dr-line);
  background: var(--dr-subtle);
  padding: 9px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 11.5px;
  color: var(--dr-muted);
  font-variant-numeric: tabular-nums;
}

.metrics { display: inline-flex; flex-wrap: wrap; gap: 12px; }
.metrics b { color: var(--dr-ink); font-family: var(--dr-mono); }

@media (hover: hover) and (pointer: fine) {
  .act-btn:hover, .src-row:hover { background: var(--dr-subtle); }
  .sec-card:hover { border-color: var(--dr-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .src-row, .sec-card { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .src-row,
:host([reduced-motion]) .sec-card { transition-duration: 1ms !important; }
`;

export class DpDeepResearchProgress extends HTMLElement {
  static observedAttributes = ["model", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._sources = [];
    this._sections = [];
    this._activeSectionId = null;
    this._elapsed = 74;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set researchData(obj) {
    if (!obj) return;
    this._sources = structuredClone(obj.sources || []);
    this._sections = structuredClone(obj.sections || []);
    this._activeSectionId = this._sections[0]?.id ?? null;
    this._elapsed = obj.elapsed || 74;
    this._render();
  }

  get doneSections() { return this._sections.filter((s) => s.state === "done").length; }

  advance() {
    const unread = this._sources.find((s) => !s.read);
    if (unread) unread.read = true;
    const writing = this._sections.find((s) => s.state === "writing");
    if (writing) {
      writing.state = "done";
      writing.words = (writing.words || 320) + 260;
      const next = this._sections.find((s) => s.state === "waiting");
      if (next) {
        next.state = "writing";
        next.words = 310;
        this._activeSectionId = next.id;
      }
    }
    this._elapsed += 28;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-advance", { bubbles: true, composed: true, detail: { doneSections: this.doneSections } }));
  }

  _render() {
    this._card.innerHTML = "";
    const readCnt = this._sources.filter((s) => s.read).length;
    const totalWords = this._sections.reduce((s, x) => s + (x.words || 0), 0);
    const doneCnt = this.doneSections;
    const allDone = doneCnt === this._sections.length && this._sections.length > 0;
    const activeSec = this._sections.find((s) => s.id === this._activeSectionId) || this._sections[0];
    const linkedSrcs = new Set(activeSec?.sourceIds || []);

    const mins = Math.floor(this._elapsed / 60);
    const secs = String(this._elapsed % 60).padStart(2, "0");

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left"><span class="title">深度调研助手</span><span class="model">${this.getAttribute("model") || "Opus 5.5"}</span></span>
      <span class="h-right"><span class="time">${mins}:${secs}</span><button class="act-btn" type="button" ${allDone ? "disabled" : ""}>${allDone ? "报告已完成" : "推进下一节"}</button></span>
    `;
    head.querySelector(".act-btn").addEventListener("click", () => this.advance());
    this._card.appendChild(head);

    const split = document.createElement("div");
    split.className = "split";

    const sCol = document.createElement("div");
    sCol.className = "col";
    sCol.innerHTML = `<span class="col-lbl">已检索来源（点击章节看引用连线）</span>`;
    for (const s of this._sources) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "src-row" + (!s.read ? " unread" : "") + (linkedSrcs.has(s.id) ? " linked" : "");
      btn.innerHTML = `
        <span class="s-badge" style="background:${s.color}">${s.mark}</span>
        <span class="s-info"><span class="s-title"></span><span class="s-dom"></span></span>
        <span class="s-chk">${s.read ? "✓" : "…"}</span>
      `;
      btn.querySelector(".s-title").textContent = s.title;
      btn.querySelector(".s-dom").textContent = s.domain;
      btn.addEventListener("click", () => {
        const hit = this._sections.find((sec) => (sec.sourceIds || []).includes(s.id));
        if (hit) { this._activeSectionId = hit.id; this._render(); }
      });
      sCol.appendChild(btn);
    }

    const rCol = document.createElement("div");
    rCol.className = "col";
    rCol.innerHTML = `<span class="col-lbl">报告章节进度</span>`;
    this._sections.forEach((sec, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sec-card" + (this._activeSectionId === sec.id ? " active" : "");
      const stTxt = sec.state === "done" ? "已完成" : sec.state === "writing" ? "撰写中…" : "等待来源汇入";
      const citeBadges = (sec.sourceIds || []).map((sid) => {
        const src = this._sources.find((x) => x.id === sid);
        return src ? `<span class="c-dot" style="background:${src.color}" title="${src.domain}">${src.mark}</span>` : "";
      }).join("");
      btn.innerHTML = `
        <span class="sec-top"><span class="sec-name">${i + 1}. ${sec.title}</span><span class="sec-words">${sec.words ? `${sec.words} 字` : "—"}</span></span>
        <span class="sec-sub"><span>${stTxt}</span><span class="cites">${citeBadges}</span></span>
      `;
      btn.addEventListener("click", () => { this._activeSectionId = sec.id; this._render(); });
      rCol.appendChild(btn);
    });

    split.append(sCol, rCol);
    this._card.appendChild(split);

    const citeTotal = this._sections.reduce((s, x) => s + (x.sourceIds?.length || 0), 0);
    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.innerHTML = `
      <span class="metrics">
        <span>来源 <b>${readCnt}/${this._sources.length}</b></span>
        <span>引用 <b>${citeTotal}</b></span>
        <span>字数 <b>${totalWords}</b></span>
      </span>
      <span>已完成 <b>${doneCnt}/${this._sections.length}</b> 节</span>
    `;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-deep-research-progress")) {
  customElements.define("dp-deep-research-progress", DpDeepResearchProgress);
}
