/**
 * <dp-away-summary> — 离线期间动态摘要
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/away-summary）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 展示离开时长、待拍板 / 失败 / 已完成分组动态与单行就地操作，支持展开更多与一键折叠成单行分割线。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 540px;
  min-width: 0;
  --as-bg: var(--dp-surface, #ffffff);
  --as-subtle: var(--dp-surface-subtle, #f4f5f7);
  --as-ink: var(--dp-ink, #171717);
  --as-ink-2: var(--dp-ink-2, #404040);
  --as-muted: var(--dp-muted, #737373);
  --as-accent: var(--dp-accent, #2558e8);
  --as-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --as-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --as-radius: var(--dp-radius, 14px);
  --as-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --as-warn: #d97706;
  --as-danger: #dc2626;
  --as-ok: #15803d;
  --as-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--as-font);
  color: var(--as-ink);
}

:host([theme="dark"]) {
  --as-bg: var(--dp-surface, #1d1f24);
  --as-subtle: var(--dp-surface-subtle, #262930);
  --as-ink: var(--dp-ink, #f1f3f5);
  --as-ink-2: var(--dp-ink-2, #cbd5e1);
  --as-muted: var(--dp-muted, #94a3b8);
  --as-accent: var(--dp-accent, #60a5fa);
  --as-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --as-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --as-warn: #fbbf24;
  --as-danger: #f87171;
  --as-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--as-bg);
  border: 1px solid var(--as-line);
  border-radius: var(--as-radius);
  overflow: hidden;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--as-line);
}

.h-left { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.h-title { font-weight: 650; color: var(--as-ink); }
.h-dur { color: var(--as-muted); font-variant-numeric: tabular-nums; }

.counts {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11.5px;
  color: var(--as-muted);
  font-variant-numeric: tabular-nums;
}

.c-item { display: inline-flex; align-items: center; gap: 4px; }
.dot { width: 6px; height: 6px; border-radius: 50%; flex: none; }
.dot.needs { background: var(--as-warn); }
.dot.failed { background: var(--as-danger); }
.dot.done { background: var(--as-accent); }

.list { display: flex; flex-direction: column; }

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--as-line);
  transition: background-color 140ms var(--as-ease);
}

.row:last-child { border-bottom: 0; }

.r-left {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  flex: 1;
}

.ico {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  margin-top: 2px;
  flex: none;
  display: grid;
  place-items: center;
}

.ico.needs { border: 2px solid var(--as-warn); color: var(--as-warn); }
.ico.failed { background: var(--as-danger); color: #ffffff; }
.ico.done { background: var(--as-accent); color: #ffffff; }

.r-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.r-title { font-size: 13px; font-weight: 600; color: var(--as-ink); }
.r-sub { font-size: 12px; color: var(--as-muted); line-height: 1.4; }

.act-btn {
  appearance: none;
  border: 1px solid var(--as-line);
  background: var(--as-bg);
  color: var(--as-ink);
  font-family: var(--as-font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 8px;
  cursor: pointer;
  flex: none;
  white-space: nowrap;
  transition: background-color 140ms var(--as-ease);
}

.act-btn.ghost { border-color: transparent; background: transparent; color: var(--as-ink-2); }

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  background: var(--as-subtle);
  border-top: 1px solid var(--as-line);
}

.link-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--as-muted);
  font-family: var(--as-font);
  font-size: 12px;
  font-weight: 600;
  padding: 3px 6px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.link-btn.ack { color: var(--as-ink); }

.divider {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 2px;
}

.div-line { flex: 1; height: 1px; background: var(--as-line); }

.div-btn {
  appearance: none;
  border: 1px solid var(--as-line);
  background: var(--as-bg);
  color: var(--as-muted);
  font-family: var(--as-font);
  font-size: 12px;
  padding: 4px 11px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .row:hover { background: var(--as-subtle); }
  .act-btn:hover, .link-btn:hover, .div-btn:hover { background: var(--as-subtle); color: var(--as-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .row, .act-btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .row,
:host([reduced-motion]) .act-btn { transition-duration: 1ms !important; }
`;

export class DpAwaySummary extends HTMLElement {
  static observedAttributes = ["away", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._items = [];
    this._showAll = false;
    this._collapsed = false;
    this._visibleLimit = 5;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="root"></div>`;
    this._root = this.shadowRoot.querySelector(".root");
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  set items(arr) {
    this._items = Array.isArray(arr) ? structuredClone(arr) : [];
    this._showAll = false;
    this._collapsed = false;
    this._render();
  }

  get collapsed() { return this._collapsed; }

  act(id) {
    const it = this._items.find((x) => x.id === id);
    if (!it) return;
    const prev = it.status;
    if (it.status === "needs") {
      it.status = "done";
      it.sub = `已拍板处理 · ${it.sub}`;
    } else if (it.status === "failed") {
      it.status = "done";
      it.sub = "已自动重试并通过检查";
    }
    this._render();
    this.dispatchEvent(new CustomEvent("dp-away-action", { bubbles: true, composed: true, detail: { id, from: prev, status: it.status } }));
  }

  dismiss() {
    this._collapsed = true;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-dismiss", { bubbles: true, composed: true }));
  }

  expand() {
    this._collapsed = false;
    this._render();
  }

  _render() {
    const away = this.getAttribute("away") || "2 小时 14 分";
    this._root.innerHTML = "";

    if (this._collapsed) {
      const div = document.createElement("div");
      div.className = "divider";
      div.innerHTML = `<span class="div-line"></span><button class="div-btn" type="button" part="surface"></button><span class="div-line"></span>`;
      const btn = div.querySelector(".div-btn");
      btn.textContent = `离开 ${away} · ${this._items.length} 条动态已收起 · 展开`;
      btn.addEventListener("click", () => this.expand());
      this._root.appendChild(div);
      return;
    }

    const needsCnt = this._items.filter((x) => x.status === "needs").length;
    const failCnt = this._items.filter((x) => x.status === "failed").length;
    const doneCnt = this._items.filter((x) => x.status === "done").length;

    const card = document.createElement("div");
    card.className = "card";
    card.setAttribute("part", "surface");
    card.innerHTML = `
      <div class="head">
        <span class="h-left"><span class="h-title">离开期间动态</span><span class="h-dur">· ${away}</span></span>
        <span class="counts" aria-live="polite">
          <span class="c-item"><span class="dot needs"></span>${needsCnt} 待拍板</span>
          <span class="c-item"><span class="dot failed"></span>${failCnt} 失败</span>
          <span class="c-item"><span class="dot done"></span>${doneCnt} 完成</span>
        </span>
      </div>
      <div class="list"></div>
      <div class="foot">
        <button class="link-btn more-btn" type="button"></button>
        <button class="link-btn ack ack-btn" type="button">✓ 知道了</button>
      </div>
    `;

    const order = { needs: 0, failed: 1, done: 2 };
    const sorted = [...this._items].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
    const shown = this._showAll ? sorted : sorted.slice(0, this._visibleLimit);
    const hiddenCnt = Math.max(0, sorted.length - shown.length);

    const list = card.querySelector(".list");
    for (const it of shown) {
      const row = document.createElement("div");
      row.className = "row";
      const icoSvg = it.status === "needs"
        ? `<span style="width:4px;height:4px;border-radius:50%;background:currentColor"></span>`
        : it.status === "failed"
          ? `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 4v4.5M8 11.5h.01"/></svg>`
          : `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m3.5 8.5 3 3 6-6.5"/></svg>`;
      const btnLabel = it.status === "needs" ? "拍板" : it.status === "failed" ? "重试" : "查看";
      row.innerHTML = `
        <div class="r-left">
          <span class="ico ${it.status}">${icoSvg}</span>
          <div class="r-body">
            <span class="r-title"></span>
            <span class="r-sub"></span>
          </div>
        </div>
        <button class="act-btn${it.status === "done" ? " ghost" : ""}" type="button">${btnLabel}</button>
      `;
      row.querySelector(".r-title").textContent = it.title;
      row.querySelector(".r-sub").textContent = it.sub;
      row.querySelector(".act-btn").addEventListener("click", () => this.act(it.id));
      list.appendChild(row);
    }

    const moreBtn = card.querySelector(".more-btn");
    if (sorted.length > this._visibleLimit) {
      moreBtn.textContent = this._showAll ? "收起已完成项 ▴" : `展开其余 ${hiddenCnt} 项 ▾`;
      moreBtn.addEventListener("click", () => { this._showAll = !this._showAll; this._render(); });
    } else {
      moreBtn.hidden = true;
    }

    card.querySelector(".ack-btn").addEventListener("click", () => this.dismiss());
    this._root.appendChild(card);
  }
}

if (!customElements.get("dp-away-summary")) {
  customElements.define("dp-away-summary", DpAwaySummary);
}
