/**
 * <dp-agent-cursors> — 文档多 Agent 光标
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/agent-cursors）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 模拟多人协作文档里的多 Agent 具名光标、彩色行内改写建议（逐条或全部采纳）与页边代码批注。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 560px;
  min-width: 0;
  --ac-bg: var(--dp-surface, #ffffff);
  --ac-subtle: var(--dp-surface-subtle, #f4f5f7);
  --ac-ink: var(--dp-ink, #171717);
  --ac-ink-2: var(--dp-ink-2, #404040);
  --ac-muted: var(--dp-muted, #737373);
  --ac-accent: var(--dp-accent, #2558e8);
  --ac-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --ac-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --ac-radius: var(--dp-radius, 14px);
  --ac-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ac-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --ac-ok: #15803d;
  --ac-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--ac-font);
  color: var(--ac-ink);
}

:host([theme="dark"]) {
  --ac-bg: var(--dp-surface, #1d1f24);
  --ac-subtle: var(--dp-surface-subtle, #262930);
  --ac-ink: var(--dp-ink, #f1f3f5);
  --ac-ink-2: var(--dp-ink-2, #cbd5e1);
  --ac-muted: var(--dp-muted, #94a3b8);
  --ac-accent: var(--dp-accent, #60a5fa);
  --ac-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --ac-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --ac-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--ac-bg);
  border: 1px solid var(--ac-line);
  border-radius: var(--ac-radius);
  overflow: hidden;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--ac-line);
  background: var(--ac-subtle);
}

.path { font-size: 12px; color: var(--ac-muted); font-weight: 500; }

.presence {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.chips { display: inline-flex; align-items: center; gap: 4px; }

.agent-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  background: var(--ac-bg);
  border: 1px solid var(--ac-line);
  color: var(--ac-ink);
}

.a-dot { width: 6px; height: 6px; border-radius: 50%; flex: none; }

.cost { font-family: var(--ac-mono); font-size: 11.5px; color: var(--ac-muted); }

.acc-all {
  appearance: none;
  border: 1px solid var(--ac-line);
  background: var(--ac-bg);
  color: var(--ac-ink);
  font-family: var(--ac-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  transition: background-color 140ms var(--ac-ease);
}

.acc-all:disabled { opacity: 0.45; cursor: default; }

.doc {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.h2 { margin: 0; font-size: 16px; font-weight: 700; color: var(--ac-ink); letter-spacing: -0.01em; }

.para {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--ac-ink-2);
}

.sug {
  position: relative;
  display: inline;
  padding: 1px 4px;
  border-radius: 5px;
  border-bottom: 1.8px solid var(--s-color, var(--ac-accent));
  background: var(--s-soft, var(--ac-accent-soft));
  color: var(--ac-ink);
  cursor: pointer;
}

.caret-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  vertical-align: middle;
  margin-left: 3px;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--s-color, var(--ac-accent));
  color: #ffffff;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}

.sug.accepted {
  background: transparent;
  border-bottom-color: transparent;
  padding: 0;
  cursor: default;
}

.code-box {
  background: var(--ac-subtle);
  border: 1px solid var(--ac-line);
  border-radius: 10px;
  padding: 10px 12px;
  font-family: var(--ac-mono);
  font-size: 12px;
  line-height: 1.6;
  color: var(--ac-ink);
  white-space: pre-wrap;
  overflow-x: auto;
}

.comment-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--ac-line);
  background: var(--ac-subtle);
}

.c-left { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.c-head { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--ac-ink); }
.c-txt { font-size: 12px; line-height: 1.45; color: var(--ac-ink-2); }

.c-btn {
  appearance: none;
  border: 1px solid var(--ac-accent);
  background: var(--ac-accent-soft);
  color: var(--ac-accent);
  font-family: var(--ac-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
}

.c-done { font-size: 11.5px; font-weight: 600; color: var(--ac-ok); white-space: nowrap; }

.foot {
  padding: 8px 14px;
  border-top: 1px solid var(--ac-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  font-size: 11.5px;
  color: var(--ac-muted);
}

.foot span:last-child { white-space: nowrap; flex-shrink: 0; }

@media (hover: hover) and (pointer: fine) {
  .acc-all:hover:not(:disabled) { background: var(--ac-bg); border-color: var(--ac-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .acc-all { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .acc-all { transition-duration: 1ms !important; }
`;

export class DpAgentCursors extends HTMLElement {
  static observedAttributes = ["path", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._doc = null;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set documentData(obj) {
    this._doc = obj ? structuredClone(obj) : null;
    this._render();
  }

  get pendingCount() {
    if (!this._doc) return 0;
    const s = (this._doc.suggestions || []).filter((x) => !x.accepted).length;
    const c = this._doc.comment && !this._doc.comment.applied ? 1 : 0;
    return s + c;
  }

  acceptSuggestion(id) {
    const s = (this._doc?.suggestions || []).find((x) => x.id === id);
    if (!s || s.accepted) return;
    s.accepted = true;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-accept", { bubbles: true, composed: true, detail: { id } }));
  }

  applyComment() {
    if (!this._doc?.comment || this._doc.comment.applied) return;
    this._doc.comment.applied = true;
    if (this._doc.comment.fixedCode) this._doc.code = this._doc.comment.fixedCode;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-accept", { bubbles: true, composed: true, detail: { id: "comment" } }));
  }

  acceptAll() {
    if (!this._doc) return;
    for (const s of this._doc.suggestions || []) s.accepted = true;
    if (this._doc.comment && !this._doc.comment.applied) {
      this._doc.comment.applied = true;
      if (this._doc.comment.fixedCode) this._doc.code = this._doc.comment.fixedCode;
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-accept", { bubbles: true, composed: true, detail: { all: true } }));
  }

  _render() {
    this._card.innerHTML = "";
    const d = this._doc;
    if (!d) return;

    const pending = this.pendingCount;
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.innerHTML = `
      <span class="path"></span>
      <div class="presence">
        <span class="chips"></span>
        <span class="cost">${d.cost || "$0.07"}</span>
        <button class="acc-all" type="button" ${pending === 0 ? "disabled" : ""}>${pending === 0 ? "已全部采纳" : `全部采纳 (${pending})`}</button>
      </div>
    `;
    bar.querySelector(".path").textContent = this.getAttribute("path") || d.path || "协作文档";
    const chips = bar.querySelector(".chips");
    for (const a of d.agents || []) {
      const sp = document.createElement("span");
      sp.className = "agent-chip";
      sp.innerHTML = `<span class="a-dot" style="background:${a.color}"></span><span></span>`;
      sp.querySelector("span:last-child").textContent = a.name;
      chips.appendChild(sp);
    }
    bar.querySelector(".acc-all").addEventListener("click", () => this.acceptAll());
    this._card.appendChild(bar);

    const doc = document.createElement("div");
    doc.className = "doc";
    const h2 = document.createElement("h2");
    h2.className = "h2";
    h2.textContent = d.title || "";
    doc.appendChild(h2);

    for (const para of d.paragraphs || []) {
      const p = document.createElement("p");
      p.className = "para";
      for (const seg of para) {
        if (seg.sugId) {
          const sug = (d.suggestions || []).find((x) => x.id === seg.sugId);
          const btn = document.createElement("span");
          btn.className = "sug" + (sug?.accepted ? " accepted" : "");
          btn.style.setProperty("--s-color", sug?.color || "var(--ac-accent)");
          btn.style.setProperty("--s-soft", sug?.soft || "var(--ac-accent-soft)");
          btn.textContent = sug?.text || seg.text;
          if (!sug?.accepted) {
            btn.setAttribute("role", "button");
            btn.tabIndex = 0;
            btn.title = "点击采纳此条建议";
            const tag = document.createElement("span");
            tag.className = "caret-tag";
            tag.textContent = `${sug.agent} · ${sug.activity}`;
            btn.appendChild(tag);
            btn.addEventListener("click", () => this.acceptSuggestion(sug.id));
            btn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.acceptSuggestion(sug.id); } });
          }
          p.appendChild(btn);
        } else {
          p.appendChild(document.createTextNode(seg.text));
        }
      }
      doc.appendChild(p);
    }

    if (d.code) {
      const pre = document.createElement("div");
      pre.className = "code-box";
      pre.textContent = d.code;
      doc.appendChild(pre);
    }

    if (d.comment) {
      const cc = document.createElement("div");
      cc.className = "comment-card";
      cc.innerHTML = `
        <div class="c-left">
          <span class="c-head"><span class="a-dot" style="background:${d.comment.color}"></span><span>${d.comment.agent}</span><span style="color:var(--ac-muted);font-weight:400">· 页边批注</span></span>
          <span class="c-txt"></span>
        </div>
        ${d.comment.applied
          ? `<span class="c-done">✓ 已统一日期格式</span>`
          : `<button class="c-btn" type="button">应用批注</button>`}
      `;
      cc.querySelector(".c-txt").textContent = d.comment.text;
      cc.querySelector(".c-btn")?.addEventListener("click", () => this.applyComment());
      doc.appendChild(cc);
    }

    this._card.appendChild(doc);

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.setAttribute("aria-live", "polite");
    foot.innerHTML = `<span>点击彩色建议片段逐条采纳，或点右上一次性合入</span><span>待采纳 ${pending} 处</span>`;
    this._card.appendChild(foot);
  }
}

if (!customElements.get("dp-agent-cursors")) {
  customElements.define("dp-agent-cursors", DpAgentCursors);
}
