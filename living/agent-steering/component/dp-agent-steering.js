// Visual reference: affectui.com public Agent Steering showcase (https://www.affectui.com/components/agent-steering)
// Implemented from scratch as a zero-dependency native Web Component (<dp-agent-steering>) with live step queue, queued next-step steering notes & immediate interrupt insertion.

const STYLES = `
:host {
  --as-bg: var(--dp-surface, #ffffff);
  --as-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --as-ink: var(--dp-ink, #17181a);
  --as-ink-2: var(--dp-ink-2, #3d3d3a);
  --as-muted: var(--dp-muted, #787874);
  --as-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --as-radius: var(--dp-radius, 15px);
  --as-accent: var(--dp-accent, #2558e8);
  --as-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --as-warn: #b45309;
  --as-warn-soft: rgba(217, 119, 6, 0.12);
  --as-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --as-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --as-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(440px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--as-font);
  color: var(--as-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --as-bg: var(--dp-surface, #1c1d21);
  --as-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --as-ink: var(--dp-ink, #f2f2f0);
  --as-ink-2: var(--dp-ink-2, #c8c8c2);
  --as-muted: var(--dp-muted, #92928c);
  --as-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --as-accent: var(--dp-accent, #5b8cff);
  --as-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --as-warn: #fbbf24;
  --as-warn-soft: rgba(245, 158, 11, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--as-bg);
  border: 1px solid var(--as-line);
  border-radius: var(--as-radius);
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.h-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.title { font-size: 13.5px; font-weight: 700; color: var(--as-ink); }
.sub { font-size: 11.5px; color: var(--as-muted); font-family: var(--as-mono); }

.h-right { display: inline-flex; align-items: center; gap: 7px; flex-shrink: 0; }

.run-pill {
  font-family: var(--as-mono);
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--as-accent-soft);
  color: var(--as-accent);
  font-variant-numeric: tabular-nums;
}

.step-btn {
  appearance: none;
  border: 1px solid var(--as-line);
  background: var(--as-subtle);
  color: var(--as-ink);
  font-family: var(--as-font);
  font-size: 11.5px;
  font-weight: 500;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 2px 0;
}

.s-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  animation: as-in 190ms var(--as-ease) both;
}

.s-row.steer {
  padding: 6px 9px;
  border-radius: 8px;
  background: var(--as-warn-soft);
  border: 1px solid color-mix(in srgb, var(--as-warn) 28%, transparent);
}

.s-left { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }

.dot {
  width: 15px;
  height: 15px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.dot.done { background: var(--as-accent); color: #ffffff; }
.dot.active { border: 2px solid var(--as-accent); border-top-color: transparent; animation: as-spin 900ms linear infinite; }
.dot.todo { border: 1.5px dashed var(--as-muted); opacity: 0.6; }
.dot.steer { background: var(--as-warn); color: #ffffff; }

.s-txt { color: var(--as-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.s-row.done .s-txt { color: var(--as-ink-2); }
.s-row.active .s-txt { color: var(--as-ink); font-weight: 600; }
.s-row.steer .s-txt { color: var(--as-ink); font-weight: 500; }

.dur { font-family: var(--as-mono); font-size: 11px; color: var(--as-muted); flex-shrink: 0; }

.steer-box {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 6px 5px 11px;
  border-radius: 10px;
  border: 1px solid var(--as-line);
  background: var(--as-subtle);
}

.steer-box:focus-within {
  border-color: var(--as-accent);
  background: var(--as-bg);
}

.in {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--as-ink);
  font-family: var(--as-font);
  font-size: 12.5px;
  padding: 5px 0;
}

.in::placeholder { color: var(--as-muted); }

.act-btn {
  appearance: none;
  border: 1px solid var(--as-line);
  background: var(--as-bg);
  color: var(--as-ink-2);
  font-family: var(--as-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 9px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
}

.act-btn.now {
  background: var(--as-ink);
  border-color: var(--as-ink);
  color: var(--as-bg);
}

.hints {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11px;
  color: var(--as-muted);
}

.kbd {
  font-family: var(--as-mono);
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 4px;
  border: 1px solid var(--as-line);
  background: var(--as-subtle);
  color: var(--as-ink-2);
}

@media (hover: hover) and (pointer: fine) {
  .step-btn:hover { border-color: color-mix(in srgb, var(--as-ink) 25%, var(--as-line)); }
  .act-btn:not(.now):hover { background: var(--as-subtle); }
}

@keyframes as-spin { to { transform: rotate(360deg); } }
@keyframes as-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

@media (prefers-reduced-motion: reduce) {
  .dot.active, .s-row { animation: none !important; }
}

:host([reduced-motion]) .dot.active,
:host([reduced-motion]) .s-row { animation: none !important; }
`;

export class DpAgentSteering extends HTMLElement {
  static observedAttributes = ["title", "model", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._steps = [];
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <div class="h-meta">
            <span class="title"></span>
            <span class="sub"></span>
          </div>
          <div class="h-right">
            <span class="run-pill">运行中</span>
            <button class="step-btn" type="button">推进一步</button>
          </div>
        </div>
        <div class="steps" aria-live="polite"></div>
        <div class="steer-box">
          <input class="in" type="text" placeholder="写一条纠偏指令，无需重启整轮…" />
          <button class="act-btn queue-btn" type="button">排下一步</button>
          <button class="act-btn now now-btn" type="button">立即插队</button>
        </div>
        <div class="hints">
          <span><span class="kbd">↵</span> 排入下一步</span>
          <span><span class="kbd">⌘↵</span> 立即打断插入</span>
        </div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._subEl = this.shadowRoot.querySelector(".sub");
    this._stepsEl = this.shadowRoot.querySelector(".steps");
    this._inEl = this.shadowRoot.querySelector(".in");
    this._advBtn = this.shadowRoot.querySelector(".step-btn");

    this._advBtn.addEventListener("click", () => this.advance());
    this.shadowRoot.querySelector(".queue-btn").addEventListener("click", () => this.steer(this._inEl.value, "next"));
    this.shadowRoot.querySelector(".now-btn").addEventListener("click", () => this.steer(this._inEl.value, "now"));
    this._inEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.steer(this._inEl.value, e.metaKey || e.ctrlKey ? "now" : "next");
      }
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set steps(arr) {
    this._steps = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }

  get steps() { return structuredClone(this._steps); }

  steer(raw, mode = "next") {
    const text = String(raw || "").trim();
    if (!text) return;
    const activeIdx = this._steps.findIndex((s) => s.state === "active");
    const insertAt = activeIdx === -1 ? this._steps.length : (mode === "now" ? activeIdx : activeIdx + 1);
    const note = { id: `st-${Date.now()}`, label: `纠偏：${text}`, state: mode === "now" ? "active" : "todo", steer: true, dur: mode === "now" ? "已接管" : "已排队" };
    if (mode === "now" && activeIdx !== -1) this._steps[activeIdx].state = "todo";
    this._steps.splice(insertAt, 0, note);
    this._inEl.value = "";
    this._render();
    this.dispatchEvent(new CustomEvent("dp-steer", { bubbles: true, composed: true, detail: { text, mode } }));
  }

  advance() {
    const idx = this._steps.findIndex((s) => s.state === "active");
    if (idx === -1) return;
    this._steps[idx].state = "done";
    this._steps[idx].dur = "1.1s";
    if (this._steps[idx + 1]) this._steps[idx + 1].state = "active";
    this._render();
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "后台执行任务";
    const activeIdx = this._steps.findIndex((s) => s.state === "active");
    const stepNo = activeIdx === -1 ? this._steps.length : activeIdx + 1;
    this._subEl.textContent = `${this.getAttribute("model") || "Opus 5.5"} · 第 ${stepNo} / ${this._steps.length} 步`;
    this._advBtn.disabled = activeIdx === -1;

    this._stepsEl.innerHTML = "";
    for (const s of this._steps) {
      const row = document.createElement("div");
      row.className = `s-row ${s.state}${s.steer ? " steer" : ""}`;
      const ico = s.state === "done"
        ? `<svg width="9" height="9" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>`
        : s.steer
          ? `<svg width="9" height="9" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 3v10M4 7l4-4 4 4"/></svg>`
          : "";
      row.innerHTML = `<span class="s-left"><span class="dot ${s.steer && s.state !== "done" ? "steer" : s.state}">${ico}</span><span class="s-txt"></span></span><span class="dur">${s.dur || ""}</span>`;
      row.querySelector(".s-txt").textContent = s.label;
      this._stepsEl.appendChild(row);
    }
  }
}

if (!customElements.get("dp-agent-steering")) {
  customElements.define("dp-agent-steering", DpAgentSteering);
}
