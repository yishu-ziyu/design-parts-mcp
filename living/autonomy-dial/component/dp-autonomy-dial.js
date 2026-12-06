// Visual reference: affectui.com public Autonomy Dial showcase (https://www.affectui.com/components/autonomy-dial)
// Implemented from scratch as a zero-dependency native Web Component (<dp-autonomy-dial>) with three autonomy stops, dynamic action migration & locked destructive safeguards.

const STYLES = `
:host {
  --ad-bg: var(--dp-surface, #ffffff);
  --ad-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.048));
  --ad-ink: var(--dp-ink, #17181a);
  --ad-ink-2: var(--dp-ink-2, #3d3d3a);
  --ad-muted: var(--dp-muted, #787874);
  --ad-line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --ad-radius: var(--dp-radius, 16px);
  --ad-accent: var(--dp-accent, #2558e8);
  --ad-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --ad-warn: #b45309;
  --ad-warn-soft: rgba(217, 119, 6, 0.12);
  --ad-danger: var(--dp-danger, #c93b2b);
  --ad-danger-soft: rgba(201, 59, 43, 0.12);
  --ad-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ad-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ad-mono: var(--dp-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace);
  display: block;
  width: min(410px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--ad-font);
  color: var(--ad-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --ad-bg: var(--dp-surface, #1c1d21);
  --ad-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --ad-ink: var(--dp-ink, #f2f2f0);
  --ad-ink-2: var(--dp-ink-2, #c8c8c2);
  --ad-muted: var(--dp-muted, #92928c);
  --ad-line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --ad-accent: var(--dp-accent, #5b8cff);
  --ad-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --ad-warn: #fbbf24;
  --ad-warn-soft: rgba(245, 158, 11, 0.16);
  --ad-danger: var(--dp-danger, #f06a5c);
  --ad-danger-soft: rgba(240, 106, 92, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--ad-bg);
  border: 1px solid var(--ad-line);
  border-radius: var(--ad-radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.head { display: flex; flex-direction: column; gap: 2px; }
.title { font-size: 14px; font-weight: 700; color: var(--ad-ink); }
.sub { font-size: 12px; color: var(--ad-muted); }

.dial {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 3px;
  border-radius: 10px;
  background: var(--ad-subtle);
  border: 1px solid var(--ad-line);
  gap: 3px;
}

.stop {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ad-muted);
  font-family: var(--ad-font);
  font-size: 12.5px;
  font-weight: 600;
  padding: 7px 6px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 160ms var(--ad-ease), color 160ms var(--ad-ease);
}

.stop[aria-pressed="true"] {
  background: var(--ad-bg);
  color: var(--ad-ink);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.sec { display: flex; flex-direction: column; gap: 6px; }

.sec-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ad-muted);
}

.cnt {
  font-family: var(--ad-mono);
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--ad-subtle);
  color: var(--ad-ink-2);
  font-variant-numeric: tabular-nums;
}

.list { display: flex; flex-direction: column; gap: 4px; }

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--ad-subtle) 55%, transparent);
  font-size: 12.5px;
  animation: ad-in 190ms var(--ad-ease) both;
}

.r-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.r-name { font-weight: 500; color: var(--ad-ink); }

.tag {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 5px;
  flex-shrink: 0;
}

.tag.risky { background: var(--ad-warn-soft); color: var(--ad-warn); }
.tag.destructive { background: var(--ad-danger-soft); color: var(--ad-danger); }

.lock { color: var(--ad-muted); flex-shrink: 0; }
.none { font-size: 12px; color: var(--ad-muted); padding: 4px 2px; }

.foot {
  padding-top: 8px;
  border-top: 1px solid var(--ad-line);
  font-size: 11.5px;
  color: var(--ad-muted);
}

@media (hover: hover) and (pointer: fine) {
  .stop:not([aria-pressed="true"]):hover { color: var(--ad-ink); }
}

@keyframes ad-in {
  from { opacity: 0; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .stop, .row { animation: none !important; transition-duration: 1ms !important; }
}

:host([reduced-motion]) .stop,
:host([reduced-motion]) .row { animation: none !important; transition-duration: 1ms !important; }
`;

const LEVELS = [
  { id: "ask", label: "全部先问", summary: "所有操作都先征得你确认再执行" },
  { id: "risky", label: "高风险再问", summary: "安全操作直接完成，高风险操作暂停询问" },
  { id: "auto", label: "尽量自动", summary: "常规与中等风险自动执行，加锁项仍强制询问" },
];

export class DpAutonomyDial extends HTMLElement {
  static observedAttributes = ["level", "agent-name", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._level = "risky";
    this._actions = [];
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="head">
          <span class="title"></span>
          <span class="sub">控制它在不打扰你的前提下能自主执行哪些操作</span>
        </div>
        <div class="dial" role="group" aria-label="自主权限档位"></div>
        <div class="sec">
          <div class="sec-head"><span>自动执行</span><span class="cnt auto-cnt">0</span></div>
          <div class="list auto-list"></div>
        </div>
        <div class="sec">
          <div class="sec-head"><span>先问再做</span><span class="cnt ask-cnt">0</span></div>
          <div class="list ask-list"></div>
        </div>
        <div class="foot" role="status" aria-live="polite"></div>
      </div>
    `;
    this._titleEl = this.shadowRoot.querySelector(".title");
    this._dialEl = this.shadowRoot.querySelector(".dial");
    this._autoCnt = this.shadowRoot.querySelector(".auto-cnt");
    this._askCnt = this.shadowRoot.querySelector(".ask-cnt");
    this._autoList = this.shadowRoot.querySelector(".auto-list");
    this._askList = this.shadowRoot.querySelector(".ask-list");
    this._footEl = this.shadowRoot.querySelector(".foot");
  }

  connectedCallback() {
    if (this.getAttribute("level")) this._level = this.getAttribute("level");
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "level" && next) this._level = next;
    this._render();
  }

  set actions(arr) {
    this._actions = Array.isArray(arr) ? arr : [];
    this._render();
  }

  _runsAuto(a) {
    if (a.locked) return false;
    if (this._level === "ask") return false;
    if (this._level === "risky") return a.risk === "safe";
    return a.risk !== "destructive";
  }

  _renderRow(a) {
    const row = document.createElement("div");
    row.className = "row";
    const badge = a.risk === "risky"
      ? `<span class="tag risky">有风险</span>`
      : a.risk === "destructive"
        ? `<span class="tag destructive">不可逆</span>`
        : "";
    const lock = a.locked
      ? `<svg class="lock" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" title="高危保护：始终先问"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`
      : "";
    row.innerHTML = `<span class="r-left"><span class="r-name"></span>${badge}</span>${lock}`;
    row.querySelector(".r-name").textContent = a.label;
    return row;
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("agent-name") || "智能体自主权限";
    this._dialEl.innerHTML = "";
    for (const lv of LEVELS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stop";
      btn.setAttribute("aria-pressed", String(lv.id === this._level));
      btn.textContent = lv.label;
      btn.addEventListener("click", () => {
        this._level = lv.id;
        this.setAttribute("level", lv.id);
        this.dispatchEvent(new CustomEvent("dp-level-change", { bubbles: true, composed: true, detail: { level: lv.id } }));
        this._render();
      });
      this._dialEl.appendChild(btn);
    }

    const autos = this._actions.filter((a) => this._runsAuto(a));
    const asks = this._actions.filter((a) => !this._runsAuto(a));
    this._autoCnt.textContent = String(autos.length);
    this._askCnt.textContent = String(asks.length);

    this._autoList.innerHTML = "";
    if (!autos.length) this._autoList.innerHTML = `<span class="none">当前档位下不自动执行任何动作</span>`;
    else autos.forEach((a) => this._autoList.appendChild(this._renderRow(a)));

    this._askList.innerHTML = "";
    if (!asks.length) this._askList.innerHTML = `<span class="none">无</span>`;
    else asks.forEach((a) => this._askList.appendChild(this._renderRow(a)));

    const lvMeta = LEVELS.find((x) => x.id === this._level) || LEVELS[1];
    this._footEl.textContent = `${lvMeta.label}：${autos.length} 项自动执行，${asks.length} 项先问再做`;
  }
}

if (!customElements.get("dp-autonomy-dial")) {
  customElements.define("dp-autonomy-dial", DpAutonomyDial);
}
