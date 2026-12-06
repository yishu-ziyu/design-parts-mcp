/**
 * <dp-email-draft> — 邮件草稿审校卡
 *
 * 开源移植自 flohoeller/affectui（components/email-draft.tsx）
 * Original Copyright (c) 2026 Florian Höller (adfects), MIT License
 *
 * 零依赖重写为原生 Web Component，接入 Studio --dp-* 语义变量：
 * 灰托盘展示业务单号、状态与金额，白卡承载收件人切换、附件移出与恢复、
 * 语气切换、点击原地改写及发送/放弃折叠回执（附撤销复原）。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 520px;
  min-width: 0;
  --ed-bg: var(--dp-surface, #ffffff);
  --ed-subtle: var(--dp-surface-subtle, #f1f2f4);
  --ed-ink: var(--dp-ink, #171717);
  --ed-ink-2: var(--dp-ink-2, #404040);
  --ed-muted: var(--dp-muted, #737373);
  --ed-accent: var(--dp-accent, #2558e8);
  --ed-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --ed-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --ed-radius: var(--dp-radius, 14px);
  --ed-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --ed-warn: #b45309;
  --ed-warn-soft: rgba(217, 119, 6, 0.14);
  --ed-ok: #15803d;
  --ed-ok-soft: rgba(22, 163, 74, 0.14);
  --ed-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--ed-font);
  color: var(--ed-ink);
}

:host([theme="dark"]) {
  --ed-bg: var(--dp-surface, #202226);
  --ed-subtle: var(--dp-surface-subtle, #15171a);
  --ed-ink: var(--dp-ink, #f1f3f5);
  --ed-ink-2: var(--dp-ink-2, #cbd5e1);
  --ed-muted: var(--dp-muted, #94a3b8);
  --ed-accent: var(--dp-accent, #60a5fa);
  --ed-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --ed-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --ed-warn: #fbbf24;
  --ed-warn-soft: rgba(251, 191, 36, 0.16);
  --ed-ok: #4ade80;
  --ed-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.tray {
  background: var(--ed-subtle);
  border: 1px solid var(--ed-line);
  border-radius: calc(var(--ed-radius) + 4px);
  padding: 6px;
}

.record {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 10px 9px;
}

.ref-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ref-id {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ed-ink);
  white-space: nowrap;
}

.status-chip {
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--ed-warn-soft);
  color: var(--ed-warn);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.amount {
  margin-left: auto;
  font-size: 13.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.account {
  font-size: 12px;
  color: var(--ed-muted);
}

.card, .receipt {
  background: var(--ed-bg);
  border: 1px solid var(--ed-line);
  border-radius: var(--ed-radius);
}

.card.sending { opacity: 0.7; pointer-events: none; }

.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 14px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ed-line);
}

.to-wrap {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.lbl { font-size: 12px; color: var(--ed-muted); }

.rec-btn {
  appearance: none;
  border: 1px solid var(--ed-line);
  background: var(--ed-subtle);
  color: var(--ed-ink);
  font-family: var(--ed-font);
  font-size: 12px;
  font-weight: 500;
  height: 26px;
  padding: 0 7px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  max-width: 100%;
  transition: background-color 140ms var(--ed-ease);
}

.rec-email { color: var(--ed-muted); font-size: 11.5px; }

.menu {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  z-index: 10;
  min-width: 220px;
  max-width: min(260px, 84vw);
  padding: 4px;
  border-radius: 10px;
  background: var(--ed-bg);
  border: 1px solid var(--ed-line);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-opt {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ed-ink);
  font-family: var(--ed-font);
  font-size: 12.5px;
  padding: 6px 8px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  cursor: pointer;
}

.menu-opt[aria-selected="true"] { background: var(--ed-accent-soft); }

.m-av {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--ed-subtle);
  border: 1px solid var(--ed-line);
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 600;
  flex: none;
}

.m-info { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.m-info small { font-size: 11px; color: var(--ed-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.file-chip, .attach-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--ed-muted);
  max-width: 100%;
}

.file-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 170px; }

.file-x, .attach-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ed-muted);
  font-family: var(--ed-font);
  cursor: pointer;
  border-radius: 6px;
  padding: 2px 5px;
}

.body { padding: 12px 14px 4px; }

.draft-p {
  margin: 0;
  padding: 5px 7px;
  margin-inline: -7px;
  border-radius: 8px;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--ed-ink-2);
  cursor: text;
  transition: background-color 140ms var(--ed-ease);
}

.draft-link {
  color: var(--ed-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.draft-ta {
  width: 100%;
  min-height: 78px;
  border: 1px solid var(--ed-accent);
  border-radius: 8px;
  background: var(--ed-subtle);
  color: var(--ed-ink);
  font-family: var(--ed-font);
  font-size: 13.5px;
  line-height: 1.6;
  padding: 6px 8px;
  outline: 0;
  resize: vertical;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px 12px 14px;
}

.tones { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; }

.tone-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ed-muted);
  font-family: var(--ed-font);
  font-size: 12px;
  font-weight: 500;
  height: 26px;
  padding: 0 8px;
  border-radius: 7px;
  cursor: pointer;
  transition: background-color 140ms var(--ed-ease), color 140ms var(--ed-ease);
}

.tone-btn[aria-pressed="true"] {
  background: var(--ed-subtle);
  border-color: var(--ed-line);
  color: var(--ed-ink);
  font-weight: 600;
}

.btns { display: flex; gap: 7px; margin-left: auto; }

.btn {
  appearance: none;
  border: 1px solid var(--ed-line);
  background: var(--ed-bg);
  color: var(--ed-ink);
  font-family: var(--ed-font);
  font-size: 12.5px;
  font-weight: 600;
  height: 32px;
  padding: 0 12px;
  border-radius: 9px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 140ms var(--ed-ease), transform 120ms var(--ed-ease);
}

.btn:active { transform: scale(0.97); }

.btn.primary {
  background: var(--ed-ink);
  border-color: var(--ed-ink);
  color: var(--ed-bg);
}

.spin {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1.8px solid currentColor;
  border-right-color: transparent;
  animation: ed-spin 650ms linear infinite;
}

.receipt {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  font-size: 13px;
  color: var(--ed-ink-2);
}

.r-ico {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex: none;
  background: var(--ed-subtle);
  color: var(--ed-muted);
}

.r-ico.ok { background: var(--ed-ok-soft); color: var(--ed-ok); }

.r-txt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.undo-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ed-accent);
  font-family: var(--ed-font);
  font-size: 12.5px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 9px 10px 5px;
}

.agent { font-size: 12.5px; font-weight: 500; color: var(--ed-ink); }

.badge {
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
}

.badge.ok { background: var(--ed-ok-soft); color: var(--ed-ok); }
.badge.muted { background: var(--ed-bg); color: var(--ed-muted); border: 1px solid var(--ed-line); }

.hint { margin-left: auto; font-size: 11.5px; color: var(--ed-muted); }

@media (max-width: 460px) {
  .rec-email, .hint { display: none; }
}

@keyframes ed-spin { to { transform: rotate(360deg); } }

@media (hover: hover) and (pointer: fine) {
  .draft-p:hover, .menu-opt:hover, .btn:not(.primary):hover, .undo-btn:hover { background: var(--ed-subtle); }
  .tone-btn:hover { color: var(--ed-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .spin { animation: none !important; }
  .btn, .tone-btn, .draft-p { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .spin { animation: none !important; }
:host([reduced-motion]) .btn,
:host([reduced-motion]) .tone-btn,
:host([reduced-motion]) .draft-p { transition-duration: 1ms !important; }
`;

export class DpEmailDraft extends HTMLElement {
  static observedAttributes = ["theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = {
      reference: "",
      account: "",
      amount: "",
      status: "",
      agent: "邮件助手",
      contacts: [],
      attachment: null,
      tones: [],
      linkLabel: "",
    };
    this._contactIdx = 0;
    this._file = null;
    this._toneId = "";
    this._edited = null;
    this._editing = false;
    this._menuOpen = false;
    this._phase = "draft"; // draft | sending | sent | discarded

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="tray"></div>`;
    this._tray = this.shadowRoot.querySelector(".tray");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() {}

  set draft(obj) {
    if (!obj || typeof obj !== "object") return;
    this._data = structuredClone(obj);
    this._contactIdx = 0;
    this._file = obj.attachment ?? null;
    this._toneId = obj.tones?.[0]?.id ?? "";
    this._edited = null;
    this._editing = false;
    this._menuOpen = false;
    this._phase = "draft";
    this._render();
  }

  get phase() { return this._phase; }

  pickTone(id) {
    this._toneId = id;
    this._edited = null;
    this._editing = false;
    this._render();
  }

  send() {
    if (this._phase !== "draft") return;
    this._editing = false;
    this._menuOpen = false;
    this._phase = "sending";
    this._render();
    const delay = this.hasAttribute("reduced-motion") ? 80 : 480;
    setTimeout(() => {
      if (this._phase !== "sending") return;
      this._phase = "sent";
      this._render();
      this.dispatchEvent(new CustomEvent("dp-send", {
        bubbles: true, composed: true,
        detail: { to: this._curContact(), body: this._curBody(), attachment: this._file },
      }));
    }, delay);
  }

  discard() {
    this._editing = false;
    this._menuOpen = false;
    this._phase = "discarded";
    this._render();
    this.dispatchEvent(new CustomEvent("dp-discard", { bubbles: true, composed: true }));
  }

  undo() {
    this._phase = "draft";
    this._render();
  }

  _curContact() {
    return this._data.contacts?.[this._contactIdx] || { name: "收件人", email: "" };
  }

  _curBody() {
    if (this._edited !== null) return this._edited;
    const t = (this._data.tones || []).find((x) => x.id === this._toneId) || this._data.tones?.[0];
    const c = this._curContact();
    return (t?.template || "").replace(/\{name\}/g, c.name);
  }

  _render() {
    const d = this._data;
    const to = this._curContact();
    const isOpen = this._phase === "draft" || this._phase === "sending";
    const badge = this._phase === "sent"
      ? { txt: "已发送", cls: "ok" }
      : this._phase === "discarded"
        ? { txt: "已放弃", cls: "muted" }
        : { txt: "待审核", cls: "ok" };

    this._tray.innerHTML = "";

    const rec = document.createElement("div");
    rec.className = "record";
    rec.innerHTML = `
      <div class="ref-row">
        <span class="ref-id"></span>
        ${d.status ? `<span class="status-chip"></span>` : ""}
        <span class="amount"></span>
      </div>
      <span class="account"></span>
    `;
    rec.querySelector(".ref-id").textContent = d.reference || "";
    if (d.status) rec.querySelector(".status-chip").textContent = d.status;
    rec.querySelector(".amount").textContent = d.amount || "";
    rec.querySelector(".account").textContent = d.account || "";
    this._tray.appendChild(rec);

    if (isOpen) {
      const card = document.createElement("div");
      card.className = "card" + (this._phase === "sending" ? " sending" : "");
      card.setAttribute("part", "surface");

      const meta = document.createElement("div");
      meta.className = "meta";

      const toWrap = document.createElement("div");
      toWrap.className = "to-wrap";
      const lbl = document.createElement("span");
      lbl.className = "lbl";
      lbl.textContent = "收件人";
      const rBtn = document.createElement("button");
      rBtn.type = "button";
      rBtn.className = "rec-btn";
      rBtn.setAttribute("aria-expanded", String(this._menuOpen));
      rBtn.innerHTML = `<span></span><span class="rec-email"></span><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg>`;
      rBtn.querySelector("span").textContent = to.name;
      rBtn.querySelector(".rec-email").textContent = to.email ? `(${to.email})` : "";
      rBtn.addEventListener("click", () => { this._menuOpen = !this._menuOpen; this._render(); });
      toWrap.append(lbl, rBtn);

      if (this._menuOpen && d.contacts?.length) {
        const menu = document.createElement("div");
        menu.className = "menu";
        menu.setAttribute("role", "listbox");
        d.contacts.forEach((c, i) => {
          const opt = document.createElement("button");
          opt.type = "button";
          opt.className = "menu-opt";
          opt.setAttribute("role", "option");
          opt.setAttribute("aria-selected", String(i === this._contactIdx));
          opt.innerHTML = `<span class="m-av"></span><span class="m-info"><b></b><small></small></span>`;
          opt.querySelector(".m-av").textContent = c.name.slice(0, 1);
          opt.querySelector("b").textContent = c.name;
          opt.querySelector("small").textContent = c.email;
          opt.addEventListener("click", () => {
            this._contactIdx = i;
            this._menuOpen = false;
            this._render();
          });
          menu.appendChild(opt);
        });
        toWrap.appendChild(menu);
      }
      meta.appendChild(toWrap);

      if (this._file) {
        const fc = document.createElement("span");
        fc.className = "file-chip";
        fc.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m15.5 7.5-6.4 6.4a1.8 1.8 0 0 0 2.5 2.5l6.7-6.7a3.5 3.5 0 0 0-5-5l-6.9 6.9a5.2 5.2 0 0 0 7.4 7.4l6-6"/></svg><span class="file-name"></span><button class="file-x" type="button" aria-label="移除附件">×</button>`;
        fc.querySelector(".file-name").textContent = this._file;
        fc.querySelector(".file-x").addEventListener("click", () => { this._file = null; this._render(); });
        meta.appendChild(fc);
      } else if (d.attachment) {
        const ab = document.createElement("button");
        ab.type = "button";
        ab.className = "attach-btn";
        ab.textContent = `+ 附上 ${d.attachment}`;
        ab.addEventListener("click", () => { this._file = d.attachment; this._render(); });
        meta.appendChild(ab);
      }
      card.appendChild(meta);

      const bodyDiv = document.createElement("div");
      bodyDiv.className = "body";
      if (this._editing) {
        const ta = document.createElement("textarea");
        ta.className = "draft-ta";
        ta.value = this._curBody();
        ta.setAttribute("aria-label", "编辑邮件正文");
        ta.addEventListener("input", () => { this._edited = ta.value; });
        ta.addEventListener("keydown", (e) => {
          if (e.key === "Escape") { this._editing = false; this._render(); }
          else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); this.send(); }
        });
        ta.addEventListener("blur", () => { this._editing = false; this._render(); });
        bodyDiv.appendChild(ta);
        requestAnimationFrame(() => ta.focus());
      } else {
        const p = document.createElement("p");
        p.className = "draft-p";
        p.title = "点击原地修改正文";
        p.append(document.createTextNode(this._curBody()));
        if (d.linkLabel) {
          const sp = document.createElement("span");
          sp.className = "draft-link";
          sp.textContent = ` ${d.linkLabel}`;
          p.appendChild(sp);
        }
        p.addEventListener("click", () => { this._edited = this._curBody(); this._editing = true; this._render(); });
        bodyDiv.appendChild(p);
      }
      card.appendChild(bodyDiv);

      const acts = document.createElement("div");
      acts.className = "actions";
      const tonesEl = document.createElement("div");
      tonesEl.className = "tones";
      tonesEl.setAttribute("role", "group");
      tonesEl.setAttribute("aria-label", "切换语气");
      for (const t of d.tones || []) {
        const tb = document.createElement("button");
        tb.type = "button";
        tb.className = "tone-btn";
        tb.textContent = t.label;
        tb.setAttribute("aria-pressed", String(this._toneId === t.id && this._edited === null));
        tb.addEventListener("click", () => this.pickTone(t.id));
        tonesEl.appendChild(tb);
      }
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "tone-btn";
      editBtn.textContent = "改写";
      editBtn.setAttribute("aria-pressed", String(this._editing));
      editBtn.addEventListener("click", () => { this._edited = this._curBody(); this._editing = true; this._render(); });
      tonesEl.appendChild(editBtn);

      const btns = document.createElement("div");
      btns.className = "btns";
      const disc = document.createElement("button");
      disc.type = "button"; disc.className = "btn disc-btn"; disc.textContent = "放弃";
      disc.addEventListener("click", () => this.discard());
      const sendB = document.createElement("button");
      sendB.type = "button"; sendB.className = "btn primary send-btn";
      sendB.innerHTML = this._phase === "sending" ? `<span class="spin"></span>发送中` : "发送邮件";
      sendB.addEventListener("click", () => this.send());
      btns.append(disc, sendB);

      acts.append(tonesEl, btns);
      card.appendChild(acts);
      this._tray.appendChild(card);
    } else {
      const rc = document.createElement("div");
      rc.className = "receipt";
      rc.setAttribute("role", "status");
      rc.setAttribute("part", "surface");
      rc.innerHTML = `
        <span class="r-ico${this._phase === "sent" ? " ok" : ""}">
          ${this._phase === "sent"
            ? `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m3.5 8.5 3 3 6-6.5"/></svg>`
            : `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`}
        </span>
        <span class="r-txt"></span>
        <button class="undo-btn" type="button">撤销</button>
      `;
      rc.querySelector(".r-txt").textContent = this._phase === "sent"
        ? `已发送至 ${to.name}${this._file ? `（含附件 ${this._file}）` : ""}`
        : "草稿已放弃";
      rc.querySelector(".undo-btn").addEventListener("click", () => this.undo());
      this._tray.appendChild(rc);
    }

    const foot = document.createElement("div");
    foot.className = "foot";
    foot.innerHTML = `<span class="agent"></span><span class="badge ${badge.cls}">${badge.txt}</span>${isOpen ? `<span class="hint">⌘ Enter 快速发送</span>` : ""}`;
    foot.querySelector(".agent").textContent = d.agent || "邮件助手";
    this._tray.appendChild(foot);
  }
}

if (!customElements.get("dp-email-draft")) {
  customElements.define("dp-email-draft", DpEmailDraft);
}
