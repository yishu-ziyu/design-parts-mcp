/**
 * <dp-smart-recommendation> — 带置信度建议卡
 *
 * 开源移植自 flohoeller/affectui（components/smart-recommendation.tsx）
 * Original Copyright (c) 2026 Florian Höller (adfects), MIT License
 *
 * 零依赖重写为原生 Web Component，接入 Studio --dp-* 语义变量：
 * 可折叠理由白卡 + 底托盘三格信号把握度（弱/中/强）+ 备选方案弹层切换 + 一键采纳与撤销。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 450px;
  min-width: 0;
  --sr-bg: var(--dp-surface, #ffffff);
  --sr-subtle: var(--dp-surface-subtle, #f1f2f4);
  --sr-ink: var(--dp-ink, #171717);
  --sr-ink-2: var(--dp-ink-2, #404040);
  --sr-muted: var(--dp-muted, #737373);
  --sr-accent: var(--dp-accent, #2558e8);
  --sr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --sr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --sr-radius: var(--dp-radius, 14px);
  --sr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --sr-ok: #15803d;
  --sr-warn: #d97706;
  --sr-alt-bg: rgba(124, 58, 237, 0.12);
  --sr-alt-ink: #7c3aed;
  --sr-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--sr-font);
  color: var(--sr-ink);
}

:host([theme="dark"]) {
  --sr-bg: var(--dp-surface, #202226);
  --sr-subtle: var(--dp-surface-subtle, #15171a);
  --sr-ink: var(--dp-ink, #f1f3f5);
  --sr-ink-2: var(--dp-ink-2, #cbd5e1);
  --sr-muted: var(--dp-muted, #94a3b8);
  --sr-accent: var(--dp-accent, #60a5fa);
  --sr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --sr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --sr-ok: #4ade80;
  --sr-warn: #fbbf24;
  --sr-alt-bg: rgba(167, 139, 250, 0.18);
  --sr-alt-ink: #c4b5fd;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.tray {
  background: var(--sr-subtle);
  border: 1px solid var(--sr-line);
  border-radius: calc(var(--sr-radius) + 4px);
  padding: 6px;
}

.card {
  background: var(--sr-bg);
  border: 1px solid var(--sr-line);
  border-radius: var(--sr-radius);
  padding: 5px 6px 6px;
}

.head {
  appearance: none;
  border: 0;
  background: transparent;
  width: 100%;
  padding: 7px 8px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  cursor: pointer;
  color: var(--sr-ink);
  font-family: var(--sr-font);
  transition: background-color 140ms var(--sr-ease);
}

.spark { color: var(--sr-accent); flex: none; }
.title { font-size: 13.5px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.alt-pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--sr-alt-bg);
  color: var(--sr-alt-ink);
  font-size: 11px;
  font-weight: 600;
  flex: none;
}

.chev {
  margin-left: auto;
  display: grid;
  color: var(--sr-muted);
  transition: transform 240ms var(--sr-ease);
}

.head[aria-expanded="false"] .chev { transform: rotate(-90deg); }

.body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 280ms var(--sr-ease);
}

.body[data-open] { grid-template-rows: 1fr; }

.reason {
  min-height: 0;
  overflow: hidden;
  margin: 0;
  padding: 0 8px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--sr-ink-2);
}

.body[data-open] .reason { padding-bottom: 8px; }

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 9px 6px 5px 10px;
}

.sig {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--sr-muted);
  white-space: nowrap;
}

.bars { display: inline-flex; align-items: flex-end; gap: 2px; }
.bars i { display: block; width: 3px; border-radius: 1px; background: var(--sr-line); }
.bars i:nth-child(1) { height: 6px; }
.bars i:nth-child(2) { height: 9px; }
.bars i:nth-child(3) { height: 12px; }
.bars[data-lv="1"] i[data-on] { background: var(--sr-warn); }
.bars[data-lv="2"] i[data-on] { background: var(--sr-accent); }
.bars[data-lv="3"] i[data-on] { background: var(--sr-ok); }

.acts {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex-wrap: wrap;
}

.btn {
  appearance: none;
  border: 1px solid var(--sr-line);
  background: var(--sr-bg);
  color: var(--sr-ink);
  font-family: var(--sr-font);
  font-size: 12px;
  font-weight: 600;
  height: 30px;
  padding: 0 11px;
  border-radius: 9px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms var(--sr-ease), transform 120ms var(--sr-ease);
}

.btn:active { transform: scale(0.97); }

.btn.primary {
  background: var(--sr-ink);
  border-color: var(--sr-ink);
  color: var(--sr-bg);
}

.done {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--sr-ok);
}

.menu {
  position: absolute;
  bottom: calc(100% + 7px);
  right: 0;
  z-index: 10;
  width: min(250px, 82vw);
  padding: 4px;
  border-radius: 11px;
  background: var(--sr-bg);
  border: 1px solid var(--sr-line);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.16);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.opt {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--sr-ink);
  font-family: var(--sr-font);
  font-size: 12.5px;
  padding: 7px 9px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  cursor: pointer;
}

.opt[aria-checked="true"] { background: var(--sr-accent-soft); }

.opt-l { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.opt-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }

.rec-tag {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--sr-accent-soft);
  color: var(--sr-accent);
  font-size: 10.5px;
  font-weight: 600;
  flex: none;
}

@media (hover: hover) and (pointer: fine) {
  .head:hover, .btn:not(.primary):hover, .opt:hover { background: var(--sr-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .body, .chev, .btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .body,
:host([reduced-motion]) .chev,
:host([reduced-motion]) .btn { transition-duration: 1ms !important; }
`;

const SIG_TEXT = ["暂无把握", "弱把握", "中等把握", "强把握"];

export class DpSmartRecommendation extends HTMLElement {
  static observedAttributes = ["title", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._options = [];
    this._chosen = 0;
    this._accepted = null;
    this._open = true;
    this._menu = false;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section class="tray"></section>`;
    this._tray = this.shadowRoot.querySelector(".tray");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set options(arr) {
    this._options = Array.isArray(arr) ? structuredClone(arr) : [];
    this._chosen = 0;
    this._accepted = null;
    this._open = true;
    this._menu = false;
    this._render();
  }

  get acceptedId() {
    return this._accepted !== null ? this._options[this._accepted]?.id ?? null : null;
  }

  selectOption(idx) {
    if (idx < 0 || idx >= this._options.length) return;
    this._chosen = idx;
    this._menu = false;
    this._open = true;
    this._render();
  }

  accept() {
    if (!this._options[this._chosen]) return;
    this._accepted = this._chosen;
    this._menu = false;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-accept", { bubbles: true, composed: true, detail: this._options[this._chosen] }));
  }

  undo() {
    const prev = this._accepted !== null ? this._options[this._accepted] : null;
    this._accepted = null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-undo", { bubbles: true, composed: true, detail: prev }));
  }

  _barsHtml(lv) {
    const n = Math.max(0, Math.min(3, Number(lv) || 0));
    return `<span class="bars" data-lv="${n}" aria-hidden="true">${[1, 2, 3].map((k) => `<i${n >= k ? " data-on" : ""}></i>`).join("")}</span>`;
  }

  _render() {
    const cur = this._options[this._chosen];
    this._tray.innerHTML = "";
    if (!cur) return;

    const lv = Math.max(0, Math.min(3, Number(cur.signal) || 0));
    const isAlt = this._chosen > 0;
    const isDone = this._accepted === this._chosen;

    const card = document.createElement("div");
    card.className = "card";
    card.setAttribute("part", "surface");
    card.innerHTML = `
      <button class="head" type="button" aria-expanded="${this._open}">
        <svg class="spark" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9 3.5H4A1.5 1.5 0 0 0 2.5 5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V8"/><path d="M12.5 1.5v4M10.5 3.5h4"/></svg>
        <span class="title"></span>
        ${isAlt ? `<span class="alt-pill">备选</span>` : ""}
        <span class="chev"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m4.5 6.25 3.5 3.5 3.5-3.5"/></svg></span>
      </button>
      <div class="body"${this._open ? " data-open" : ""}>
        <p class="reason"></p>
      </div>
    `;
    card.querySelector(".title").textContent = this.getAttribute("title") || "智能建议";
    card.querySelector(".reason").textContent = cur.reason || "";
    card.querySelector(".head").addEventListener("click", () => { this._open = !this._open; this._render(); });
    this._tray.appendChild(card);

    const foot = document.createElement("footer");
    foot.className = "foot";
    const sig = document.createElement("span");
    sig.className = "sig";
    sig.innerHTML = `${this._barsHtml(lv)}<span>${SIG_TEXT[lv]}</span>`;

    const acts = document.createElement("div");
    acts.className = "acts";

    if (this._options.length > 1 && !isDone) {
      const altBtn = document.createElement("button");
      altBtn.type = "button";
      altBtn.className = "btn alt-btn";
      altBtn.textContent = "备选方案";
      altBtn.setAttribute("aria-expanded", String(this._menu));
      altBtn.addEventListener("click", () => { this._menu = !this._menu; this._render(); });
      acts.appendChild(altBtn);

      if (this._menu) {
        const menu = document.createElement("div");
        menu.className = "menu";
        menu.setAttribute("role", "menu");
        this._options.forEach((o, i) => {
          const ob = document.createElement("button");
          ob.type = "button";
          ob.className = "opt";
          ob.setAttribute("role", "menuitemradio");
          ob.setAttribute("aria-checked", String(i === this._chosen));
          ob.innerHTML = `<span class="opt-l"><span class="opt-name"></span>${i === 0 ? `<span class="rec-tag">推荐</span>` : ""}</span>${this._barsHtml(o.signal)}`;
          ob.querySelector(".opt-name").textContent = o.label;
          ob.addEventListener("click", () => this.selectOption(i));
          menu.appendChild(ob);
        });
        acts.appendChild(menu);
      }
    }

    if (isDone) {
      const dn = document.createElement("span");
      dn.className = "done";
      dn.setAttribute("role", "status");
      dn.innerHTML = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m3.5 8.5 3 3 6-6.5"/></svg><span></span>`;
      dn.querySelector("span").textContent = `已采纳：${cur.label}`;
      const ub = document.createElement("button");
      ub.type = "button"; ub.className = "btn undo-btn"; ub.textContent = "撤销";
      ub.addEventListener("click", () => this.undo());
      acts.append(dn, ub);
    } else {
      const acc = document.createElement("button");
      acc.type = "button";
      acc.className = "btn primary acc-btn";
      acc.textContent = `采纳${cur.label}`;
      acc.addEventListener("click", () => this.accept());
      acts.appendChild(acc);
    }

    foot.append(sig, acts);
    this._tray.appendChild(foot);
  }
}

if (!customElements.get("dp-smart-recommendation")) {
  customElements.define("dp-smart-recommendation", DpSmartRecommendation);
}
