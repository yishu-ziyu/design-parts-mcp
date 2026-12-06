// Visual reference: affectui.com public Agent Ledger showcase (https://www.affectui.com/components/agent-ledger)
// Implemented from scratch as a zero-dependency native Web Component (<dp-agent-ledger>) with cascading dependency highlight on Undo hover & locked irreversible action markers.

const STYLES = `
:host {
  --al-bg: var(--dp-surface, #ffffff);
  --al-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --al-ink: var(--dp-ink, #17181a);
  --al-ink-2: var(--dp-ink-2, #3d3d3a);
  --al-muted: var(--dp-muted, #787874);
  --al-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --al-radius: var(--dp-radius, 15px);
  --al-accent: var(--dp-accent, #2558e8);
  --al-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --al-warn: #b45309;
  --al-warn-soft: rgba(217, 119, 6, 0.13);
  --al-danger: var(--dp-danger, #c93b2b);
  --al-danger-soft: rgba(201, 59, 43, 0.12);
  --al-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --al-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --al-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(490px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--al-font);
  color: var(--al-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --al-bg: var(--dp-surface, #1c1d21);
  --al-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --al-ink: var(--dp-ink, #f2f2f0);
  --al-ink-2: var(--dp-ink-2, #c8c8c2);
  --al-muted: var(--dp-muted, #92928c);
  --al-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --al-accent: var(--dp-accent, #5b8cff);
  --al-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --al-warn: #fbbf24;
  --al-warn-soft: rgba(245, 158, 11, 0.16);
  --al-danger: var(--dp-danger, #f06a5c);
  --al-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--al-bg);
  border: 1px solid var(--al-line);
  border-radius: var(--al-radius);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.h-left { display: inline-flex; align-items: baseline; gap: 7px; }
.title { font-size: 13.5px; font-weight: 700; color: var(--al-ink); }
.agent { font-size: 12px; color: var(--al-muted); }
.cnt { font-family: var(--al-mono); font-size: 11.5px; color: var(--al-muted); font-variant-numeric: tabular-nums; }

.list { display: flex; flex-direction: column; gap: 7px; }

.row {
  border: 1px solid var(--al-line);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--al-bg);
  transition: border-color 150ms var(--al-ease), background-color 150ms var(--al-ease), opacity 180ms var(--al-ease);
}

.row.cascade {
  border-color: color-mix(in srgb, var(--al-warn) 50%, var(--al-line));
  background: var(--al-warn-soft);
}

.row.blocked {
  border-color: color-mix(in srgb, var(--al-danger) 50%, var(--al-line));
  background: var(--al-danger-soft);
}

.row.undone {
  opacity: 0.48;
  background: var(--al-subtle);
}

.r-left { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }

.r-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--al-ink);
}

.row.undone .r-title { text-decoration: line-through; }

.r-meta {
  font-family: var(--al-mono);
  font-size: 11px;
  color: var(--al-muted);
}

.impact {
  font-size: 11px;
  font-weight: 600;
  color: var(--al-warn);
}

.row.blocked .impact { color: var(--al-danger); }

.undo-btn {
  appearance: none;
  border: 1px solid var(--al-line);
  background: var(--al-bg);
  color: var(--al-ink);
  font-family: var(--al-font);
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 7px;
  cursor: pointer;
  flex-shrink: 0;
}

.lock-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  background: var(--al-danger-soft);
  color: var(--al-danger);
  flex-shrink: 0;
}

.undone-pill {
  font-size: 11px;
  font-weight: 600;
  color: var(--al-muted);
  flex-shrink: 0;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--al-line);
  font-size: 11.5px;
  color: var(--al-muted);
}

.reset-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--al-accent);
  font-family: var(--al-font);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}

@media (hover: hover) and (pointer: fine) {
  .undo-btn:hover { border-color: var(--al-warn); color: var(--al-warn); }
  .reset-btn:hover { background: var(--al-accent-soft); }
}

@media (prefers-reduced-motion: reduce) {
  .row { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .row { transition-duration: 1ms !important; }
`;

export class DpAgentLedger extends HTMLElement {
  static observedAttributes = ["agent", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._source = [];
    this._entries = [];
    this._hoverUndoId = null;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <span class="h-left"><span class="title">变更账本</span><span class="agent"></span></span>
          <span class="cnt"></span>
        </div>
        <div class="list"></div>
        <div class="foot">
          <span class="f-msg" role="status" aria-live="polite">悬停「撤销」预览连带受影响的后续变更</span>
          <button class="reset-btn" type="button" hidden>恢复账本</button>
        </div>
      </div>
    `;
    this._agentEl = this.shadowRoot.querySelector(".agent");
    this._cntEl = this.shadowRoot.querySelector(".cnt");
    this._listEl = this.shadowRoot.querySelector(".list");
    this._msgEl = this.shadowRoot.querySelector(".f-msg");
    this._resetBtn = this.shadowRoot.querySelector(".reset-btn");
    this._resetBtn.addEventListener("click", () => this.reset());
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set entries(arr) {
    this._source = Array.isArray(arr) ? structuredClone(arr) : [];
    this.reset();
  }

  reset() {
    this._entries = this._source.map((e) => ({ ...structuredClone(e), undone: false }));
    this._hoverUndoId = null;
    this._render();
  }

  _dependentsOf(id) {
    const out = new Set([id]);
    let added = true;
    while (added) {
      added = false;
      for (const e of this._entries) {
        if (!e.undone && !out.has(e.id) && (e.dependsOn || []).some((d) => out.has(d))) {
          out.add(e.id);
          added = true;
        }
      }
    }
    return out;
  }

  undo(id) {
    const affected = this._dependentsOf(id);
    let reverted = 0;
    for (const e of this._entries) {
      if (affected.has(e.id) && !e.irreversible && !e.undone) {
        e.undone = true;
        reverted++;
      }
    }
    this._hoverUndoId = null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-undo", { bubbles: true, composed: true, detail: { id, reverted } }));
  }

  _render() {
    this._agentEl.textContent = this.getAttribute("agent") || "";
    const activeCnt = this._entries.filter((e) => !e.undone).length;
    this._cntEl.textContent = `${activeCnt} / ${this._entries.length} 项生效`;
    this._resetBtn.hidden = activeCnt === this._entries.length;

    const previewSet = this._hoverUndoId ? this._dependentsOf(this._hoverUndoId) : new Set();
    const blockedCount = [...previewSet].filter((id) => this._entries.find((e) => e.id === id)?.irreversible).length;
    if (this._hoverUndoId) {
      const revCount = previewSet.size - blockedCount;
      this._msgEl.textContent = blockedCount
        ? `将连带撤销 ${revCount} 项，另有 ${blockedCount} 项已发出无法撤回`
        : `将一并撤销 ${revCount} 项关联变更`;
    } else {
      this._msgEl.textContent = "悬停「撤销」预览连带受影响的后续变更";
    }

    this._listEl.innerHTML = "";
    for (const e of this._entries) {
      const inCascade = previewSet.has(e.id);
      const isBlocked = inCascade && e.irreversible;
      const row = document.createElement("div");
      row.className = "row" + (e.undone ? " undone" : isBlocked ? " blocked" : inCascade ? " cascade" : "");

      const impactHtml = !e.undone && inCascade && e.id !== this._hoverUndoId
        ? `<span class="impact">${e.irreversible ? "⚠ 依赖该步，但已外部发出无法撤回" : "↳ 依赖该步，将一并回滚"}</span>`
        : "";

      row.innerHTML = `
        <div class="r-left">
          <span class="r-title"></span>
          <span class="r-meta"></span>
          ${impactHtml}
        </div>
      `;
      row.querySelector(".r-title").textContent = e.title;
      row.querySelector(".r-meta").textContent = `${e.detail} · ${e.ago} · ${e.target}`;

      if (e.undone) {
        const sp = document.createElement("span");
        sp.className = "undone-pill";
        sp.textContent = "已撤销";
        row.appendChild(sp);
      } else if (e.irreversible) {
        const lk = document.createElement("span");
        lk.className = "lock-pill";
        lk.textContent = "不可撤回";
        row.appendChild(lk);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "undo-btn";
        btn.textContent = "撤销";
        btn.addEventListener("pointerenter", () => { this._hoverUndoId = e.id; this._render(); });
        btn.addEventListener("pointerleave", () => { this._hoverUndoId = null; this._render(); });
        btn.addEventListener("click", () => this.undo(e.id));
        row.appendChild(btn);
      }
      this._listEl.appendChild(row);
    }
  }
}

if (!customElements.get("dp-agent-ledger")) {
  customElements.define("dp-agent-ledger", DpAgentLedger);
}
