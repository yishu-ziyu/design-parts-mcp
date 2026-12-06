// Visual reference: affectui.com public Chat Composer showcase (https://www.affectui.com/components/chat-composer)
// Implemented from scratch as a zero-dependency native Web Component (<dp-chat-composer>) with model picker, approval mode, folder binding, app connectors & voice toggle.

const STYLES = `
:host {
  --cc-bg: var(--dp-surface, #ffffff);
  --cc-subtle: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --cc-ink: var(--dp-ink, #17181a);
  --cc-ink-2: var(--dp-ink-2, #3d3d3a);
  --cc-muted: var(--dp-muted, #787874);
  --cc-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --cc-radius: var(--dp-radius, 18px);
  --cc-accent: var(--dp-accent, #2558e8);
  --cc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --cc-danger: var(--dp-danger, #c93b2b);
  --cc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --cc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  display: block;
  width: min(500px, 100%);
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-family: var(--cc-font);
  color: var(--cc-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cc-bg: var(--dp-surface, #1c1d21);
  --cc-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.075));
  --cc-ink: var(--dp-ink, #f2f2f0);
  --cc-ink-2: var(--dp-ink-2, #c8c8c2);
  --cc-muted: var(--dp-muted, #92928c);
  --cc-line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --cc-accent: var(--dp-accent, #5b8cff);
  --cc-accent-soft: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --cc-danger: var(--dp-danger, #f06a5c);
}

*, *::before, *::after { box-sizing: border-box; }

.shell {
  background: var(--cc-subtle);
  border: 1px solid var(--cc-line);
  border-radius: var(--cc-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.main-box {
  background: var(--cc-bg);
  border-bottom: 1px solid var(--cc-line);
  border-radius: calc(var(--cc-radius) - 1px);
  padding: 13px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ta {
  width: 100%;
  min-height: 44px;
  max-height: 140px;
  resize: none;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--cc-ink);
  font-family: var(--cc-font);
  font-size: 14px;
  line-height: 1.5;
}

.ta::placeholder { color: var(--cc-muted); }

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

.left, .right {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.chip-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--cc-ink-2);
  font-family: var(--cc-font);
  font-size: 12px;
  font-weight: 500;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: background-color 140ms var(--cc-ease), color 140ms var(--cc-ease), border-color 140ms var(--cc-ease);
}

.chip-btn[aria-pressed="true"] {
  background: var(--cc-accent-soft);
  color: var(--cc-accent);
  border-color: color-mix(in srgb, var(--cc-accent) 28%, transparent);
}

.sel {
  border: 0;
  background: transparent;
  color: var(--cc-ink);
  font-family: var(--cc-font);
  font-size: 12px;
  font-weight: 600;
  height: 28px;
  padding: 0 6px;
  border-radius: 8px;
  cursor: pointer;
}

.send {
  appearance: none;
  border: 0;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--cc-subtle);
  color: var(--cc-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 150ms var(--cc-ease), color 150ms var(--cc-ease), transform 120ms var(--cc-ease);
}

.send.ready {
  background: var(--cc-accent);
  color: #ffffff;
}

.send:active { transform: scale(0.94); }

.tray {
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--cc-muted);
}

.folder-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--cc-ink-2);
  font-family: var(--cc-font);
  font-size: 12px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.apps {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.app-dot {
  appearance: none;
  border: 1px solid var(--cc-line);
  background: var(--cc-bg);
  color: var(--cc-muted);
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  cursor: pointer;
  transition: border-color 140ms var(--cc-ease), color 140ms var(--cc-ease), background-color 140ms var(--cc-ease);
}

.app-dot[aria-pressed="true"] {
  border-color: var(--cc-accent);
  background: var(--cc-accent-soft);
  color: var(--cc-accent);
}

.receipt {
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--cc-bg);
  border: 1px solid var(--cc-line);
  font-size: 12px;
  color: var(--cc-ink-2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.receipt[hidden] { display: none; }

@media (hover: hover) and (pointer: fine) {
  .chip-btn:hover, .folder-btn:hover, .sel:hover { background: var(--cc-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .chip-btn, .send, .app-dot { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .chip-btn,
:host([reduced-motion]) .send,
:host([reduced-motion]) .app-dot { transition-duration: 1ms !important; }
`;

const APPROVALS = [
  { id: "ask", label: "执行前询问" },
  { id: "risky", label: "高危时询问" },
  { id: "auto", label: "自动放行" },
];

export class DpChatComposer extends HTMLElement {
  static observedAttributes = ["placeholder", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._approvalIdx = 0;
    this._folderIdx = 0;
    this._folders = ["未绑定目录"];
    this._models = ["自动选择"];
    this._apps = [];
    this._voice = false;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <div class="main-box" part="surface">
          <textarea class="ta" rows="2"></textarea>
          <div class="bar">
            <div class="left">
              <button class="chip-btn approval-btn" type="button"></button>
            </div>
            <div class="right">
              <select class="sel model-sel" aria-label="选择模型"></select>
              <button class="chip-btn voice-btn" type="button" aria-label="语音输入" aria-pressed="false">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
              </button>
              <button class="send" type="button" aria-label="发送指令">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12.5V3.5M4 7.5l4-4 4 4"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="tray">
          <button class="folder-btn" type="button">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--cc-accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            <span class="f-txt"></span>
          </button>
          <div class="apps"></div>
        </div>
      </div>
      <div class="receipt" role="status" aria-live="polite" hidden></div>
    `;
    this._ta = this.shadowRoot.querySelector(".ta");
    this._appBtn = this.shadowRoot.querySelector(".approval-btn");
    this._modelSel = this.shadowRoot.querySelector(".model-sel");
    this._voiceBtn = this.shadowRoot.querySelector(".voice-btn");
    this._sendBtn = this.shadowRoot.querySelector(".send");
    this._folderBtn = this.shadowRoot.querySelector(".folder-btn");
    this._fTxt = this.shadowRoot.querySelector(".f-txt");
    this._appsEl = this.shadowRoot.querySelector(".apps");
    this._receipt = this.shadowRoot.querySelector(".receipt");

    this._ta.addEventListener("input", () => this._syncSend());
    this._ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); this.submit(); }
    });
    this._appBtn.addEventListener("click", () => {
      this._approvalIdx = (this._approvalIdx + 1) % APPROVALS.length;
      this._render();
    });
    this._voiceBtn.addEventListener("click", () => {
      this._voice = !this._voice;
      if (this._voice && !this._ta.value.trim()) this._ta.value = "请整理当前目录待办并输出摘要";
      this._render();
    });
    this._folderBtn.addEventListener("click", () => {
      this._folderIdx = (this._folderIdx + 1) % this._folders.length;
      this._render();
    });
    this._sendBtn.addEventListener("click", () => this.submit());
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set value(v) { this._ta.value = String(v ?? ""); this._syncSend(); }
  get value() { return this._ta.value; }

  set folders(arr) {
    this._folders = Array.isArray(arr) && arr.length ? arr.map(String) : ["未绑定目录"];
    this._folderIdx = 0;
    this._render();
  }

  set models(arr) {
    this._models = Array.isArray(arr) && arr.length ? arr.map(String) : ["自动选择"];
    this._modelSel.innerHTML = "";
    this._render();
  }

  set apps(arr) {
    this._apps = Array.isArray(arr) ? structuredClone(arr) : [];
    this._render();
  }

  submit() {
    const text = this._ta.value.trim();
    if (!text) return;
    const payload = {
      text,
      model: this._modelSel.value,
      approval: APPROVALS[this._approvalIdx].id,
      folder: this._folders[this._folderIdx],
      apps: this._apps.filter((a) => a.on).map((a) => a.label),
    };
    this._ta.value = "";
    this._voice = false;
    this._receipt.hidden = false;
    this._receipt.textContent = `已发送至 ${payload.model}（${APPROVALS[this._approvalIdx].label} · ${payload.folder}）：「${payload.text.slice(0, 26)}」`;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-submit", { bubbles: true, composed: true, detail: payload }));
  }

  _syncSend() {
    this._sendBtn.classList.toggle("ready", this._ta.value.trim().length > 0);
  }

  _render() {
    this._ta.placeholder = this.getAttribute("placeholder") || "输入指令，按回车发送…";
    const curAp = APPROVALS[this._approvalIdx];
    this._appBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg><span>${curAp.label}</span>`;
    this._appBtn.setAttribute("aria-pressed", String(curAp.id === "ask"));

    if (this._modelSel.options.length !== this._models.length) {
      this._modelSel.innerHTML = this._models.map((m) => `<option value="${m}">${m}</option>`).join("");
    }
    this._voiceBtn.setAttribute("aria-pressed", String(this._voice));
    this._fTxt.textContent = this._folders[this._folderIdx];

    this._appsEl.innerHTML = "";
    for (const a of this._apps) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "app-dot";
      b.setAttribute("aria-pressed", String(a.on));
      b.textContent = a.label;
      b.addEventListener("click", () => { a.on = !a.on; this._render(); });
      this._appsEl.appendChild(b);
    }
    this._syncSend();
  }
}

if (!customElements.get("dp-chat-composer")) {
  customElements.define("dp-chat-composer", DpChatComposer);
}
