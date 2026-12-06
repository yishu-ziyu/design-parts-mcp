/**
 * <dp-comment-thread> — AI 协同评论串
 *
 * 开源移植自 flohoeller/affectui（components/comment-thread.tsx）
 * Original Copyright (c) 2026 Florian Höller (adfects), MIT License
 *
 * 零依赖重写为原生 Web Component，接入 Studio --dp-* 语义变量：
 * 灰底外托盘承托白卡消息流，支持 /edit 命令着灰、AI 执行结果绿勾折叠树状明细、
 * 思考中扫光态与原地发送回复触发异步应答。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 440px;
  min-width: 0;
  --ct-bg: var(--dp-surface, #ffffff);
  --ct-subtle: var(--dp-surface-subtle, #f1f2f4);
  --ct-ink: var(--dp-ink, #171717);
  --ct-ink-2: var(--dp-ink-2, #404040);
  --ct-muted: var(--dp-muted, #737373);
  --ct-accent: var(--dp-accent, #2558e8);
  --ct-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --ct-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --ct-radius: var(--dp-radius, 14px);
  --ct-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ct-ok: #15803d;
  --ct-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--ct-font);
  color: var(--ct-ink);
}

:host([theme="dark"]) {
  --ct-bg: var(--dp-surface, #202226);
  --ct-subtle: var(--dp-surface-subtle, #15171a);
  --ct-ink: var(--dp-ink, #f1f3f5);
  --ct-ink-2: var(--dp-ink-2, #cbd5e1);
  --ct-muted: var(--dp-muted, #94a3b8);
  --ct-accent: var(--dp-accent, #60a5fa);
  --ct-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --ct-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --ct-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.tray {
  background: var(--ct-subtle);
  border: 1px solid var(--ct-line);
  border-radius: calc(var(--ct-radius) + 4px);
  padding: 6px;
  display: flex;
  flex-direction: column;
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px 8px 12px;
}

.title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ct-ink);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cnt {
  margin-right: auto;
  font-size: 11.5px;
  color: var(--ct-muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.card {
  background: var(--ct-bg);
  border: 1px solid var(--ct-line);
  border-radius: var(--ct-radius);
  overflow: hidden;
}

.scroll {
  display: flex;
  flex-direction: column;
  gap: 15px;
  max-height: 310px;
  overflow-y: auto;
  padding: 14px 16px;
}

.msg {
  min-width: 0;
  animation: ct-in 280ms var(--ct-ease) both;
}

.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.avatar {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  flex: none;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 700;
  background: var(--ct-accent-soft);
  color: var(--ct-accent);
}

.avatar.ai {
  background: linear-gradient(135deg, #5b9dff 0%, #2558e8 52%, #8b5cf6 100%);
  color: #ffffff;
}

.name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ct-ink);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--ct-muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.text {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ct-ink-2);
  overflow-wrap: anywhere;
}

.cmd {
  color: var(--ct-accent);
  font-weight: 600;
}

.status-wrap { margin-top: 7px; }

.status-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 3px 6px 3px 4px;
  margin-left: -4px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  color: var(--ct-ink);
  font-family: var(--ct-font);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms var(--ct-ease);
}

.status-btn:disabled { cursor: default; }

.chk {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--ct-ok);
  color: #ffffff;
  display: grid;
  place-items: center;
  flex: none;
}

.st-txt {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chev {
  display: grid;
  color: var(--ct-muted);
  flex: none;
  transition: transform 220ms var(--ct-ease);
}

.status-btn[aria-expanded="true"] .chev { transform: rotate(180deg); }

.details {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 260ms var(--ct-ease);
}

.details[data-open] { grid-template-rows: 1fr; }

.details ul {
  min-height: 0;
  overflow: hidden;
  margin: 0;
  padding: 0 0 0 24px;
  list-style: none;
}

.details li {
  position: relative;
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ct-muted);
}

.details li::before {
  content: "";
  position: absolute;
  left: -15px;
  top: -3px;
  width: 9px;
  height: 11px;
  border-left: 1.25px solid var(--ct-line);
  border-bottom: 1.25px solid var(--ct-line);
  border-bottom-left-radius: 4px;
}

.thinking {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: var(--ct-muted);
  animation: ct-pulse 1.2s ease-out infinite;
}

.composer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 6px 4px 12px;
}

.in {
  flex: 1;
  min-width: 0;
  height: 30px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ct-ink);
  font-family: var(--ct-font);
  font-size: 13px;
}

.in::placeholder { color: var(--ct-muted); }

.send {
  appearance: none;
  border: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  flex: none;
  display: grid;
  place-items: center;
  background: var(--ct-ink);
  color: var(--ct-bg);
  cursor: pointer;
  transition: opacity 150ms var(--ct-ease), transform 140ms var(--ct-ease);
}

.send:disabled { opacity: 0.28; cursor: default; }
.send:not(:disabled):active { transform: scale(0.94); }

@keyframes ct-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes ct-pulse {
  0%, 100% { opacity: 0.48; }
  50% { opacity: 1; }
}

@media (hover: hover) and (pointer: fine) {
  .status-btn:hover:not(:disabled) { background: var(--ct-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .msg, .thinking { animation: none !important; }
  .details, .chev, .send { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .msg,
:host([reduced-motion]) .thinking { animation: none !important; }
:host([reduced-motion]) .details,
:host([reduced-motion]) .chev,
:host([reduced-motion]) .send { transition-duration: 1ms !important; }
`;

const initialsOf = (name) =>
  String(name || "?")
    .trim()
    .slice(0, 2)
    .toUpperCase();

export class DpCommentThread extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._messages = [];
    this._openIds = new Set();
    this._thinking = false;
    this._currentUser = { name: "你" };
    this._assistant = { name: "协作助手", assistant: true };
    this._replyHandler = null;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="tray" aria-label="协同评论串">
        <header class="head">
          <h3 class="title"></h3>
          <span class="cnt"></span>
        </header>
        <div class="card" part="surface">
          <div class="scroll" aria-live="polite"></div>
        </div>
        <form class="composer">
          <input class="in" type="text" placeholder="回复，或用 /edit 直接让助手改写…" aria-label="输入回复" />
          <button class="send" type="submit" aria-label="发送回复" disabled>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg>
          </button>
        </form>
      </section>
    `;

    this._titleEl = this.shadowRoot.querySelector(".title");
    this._cntEl = this.shadowRoot.querySelector(".cnt");
    this._scrollEl = this.shadowRoot.querySelector(".scroll");
    this._inEl = this.shadowRoot.querySelector(".in");
    this._sendBtn = this.shadowRoot.querySelector(".send");

    this._inEl.addEventListener("input", () => this._syncSend());
    this.shadowRoot.querySelector(".composer").addEventListener("submit", (e) => {
      e.preventDefault();
      this.sendReply(this._inEl.value);
    });
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set messages(arr) {
    this._messages = Array.isArray(arr) ? structuredClone(arr) : [];
    this._openIds.clear();
    this._thinking = false;
    this._render();
  }

  get messageCount() { return this._messages.length; }

  set currentUser(u) { if (u) this._currentUser = u; }
  set assistant(a) { if (a) this._assistant = a; }
  set onReply(fn) { this._replyHandler = typeof fn === "function" ? fn : null; }

  toggleDetails(id) {
    if (this._openIds.has(id)) this._openIds.delete(id);
    else this._openIds.add(id);
    this._render();
  }

  async sendReply(raw) {
    const text = String(raw || "").trim();
    if (!text || this._thinking) return;
    this._inEl.value = "";
    this._messages.push({ id: `m-${Date.now()}`, author: this._currentUser, time: "刚刚", text });
    this._render();
    this.dispatchEvent(new CustomEvent("dp-reply", { bubbles: true, composed: true, detail: { text } }));

    const result = this._replyHandler ? this._replyHandler(text) : null;
    if (!result) return;
    this._thinking = true;
    this._render();
    try {
      const reply = await result;
      if (reply) this._messages.push({ id: `a-${Date.now()}`, author: this._assistant, time: "刚刚", ...reply });
    } finally {
      this._thinking = false;
      this._render();
    }
  }

  _syncSend() {
    this._sendBtn.disabled = !this._inEl.value.trim() || this._thinking;
  }

  _render() {
    this._titleEl.textContent = this.getAttribute("title") || "评论讨论";
    this._cntEl.textContent = `${this._messages.length} 条消息`;
    this._scrollEl.innerHTML = "";

    for (const m of this._messages) {
      const art = document.createElement("article");
      art.className = "msg";
      const isOpen = this._openIds.has(m.id);
      const isAi = Boolean(m.author?.assistant);
      const isCmd = /^\/edit\b/i.test((m.text || "").trim());

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.innerHTML = `<span class="avatar${isAi ? " ai" : ""}">${isAi ? "AI" : initialsOf(m.author?.name)}</span><span class="name"></span><span class="time"></span>`;
      meta.querySelector(".name").textContent = m.author?.name || "成员";
      meta.querySelector(".time").textContent = m.time || "刚刚";
      art.appendChild(meta);

      if (m.text) {
        const p = document.createElement("p");
        p.className = "text";
        if (isCmd) {
          const sp = document.createElement("span");
          sp.className = "cmd";
          sp.textContent = "/edit ";
          p.append(sp, document.createTextNode(m.text.trim().replace(/^\/edit\s*/i, "")));
        } else {
          p.textContent = m.text;
        }
        art.appendChild(p);
      }

      if (m.status) {
        const wrap = document.createElement("div");
        wrap.className = "status-wrap";
        const hasDetails = Array.isArray(m.details) && m.details.length > 0;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "status-btn";
        btn.disabled = !hasDetails;
        btn.setAttribute("aria-expanded", String(isOpen));
        btn.innerHTML = `
          <span class="chk"><svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-6.5"/></svg></span>
          <span class="st-txt"></span>
          ${hasDetails ? `<span class="chev"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 6.25 3.5 3.5 3.5-3.5"/></svg></span>` : ""}
        `;
        btn.querySelector(".st-txt").textContent = m.status;
        if (hasDetails) btn.addEventListener("click", () => this.toggleDetails(m.id));
        wrap.appendChild(btn);

        if (hasDetails) {
          const det = document.createElement("div");
          det.className = "details";
          if (isOpen) det.setAttribute("data-open", "");
          const ul = document.createElement("ul");
          for (const d of m.details) {
            const li = document.createElement("li");
            li.textContent = d;
            ul.appendChild(li);
          }
          det.appendChild(ul);
          wrap.appendChild(det);
        }
        art.appendChild(wrap);
      }

      this._scrollEl.appendChild(art);
    }

    if (this._thinking) {
      const th = document.createElement("article");
      th.className = "msg";
      th.innerHTML = `<div class="meta"><span class="avatar ai">AI</span><span class="name"></span></div><p class="thinking">正在处理你的指令…</p>`;
      th.querySelector(".name").textContent = this._assistant.name;
      this._scrollEl.appendChild(th);
    }

    this._syncSend();
    this._scrollEl.scrollTop = this._scrollEl.scrollHeight;
  }
}

if (!customElements.get("dp-comment-thread")) {
  customElements.define("dp-comment-thread", DpCommentThread);
}
