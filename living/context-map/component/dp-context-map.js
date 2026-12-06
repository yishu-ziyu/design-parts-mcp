/**
 * <dp-context-map> — 上下文动态矩形树图
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/components/context-map）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 用面积比例编码上下文窗口各类占用与虚线空闲区，一键对比压缩前后的容量释放并点击展开子项。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 580px;
  min-width: 0;
  --cm-bg: var(--dp-surface, #ffffff);
  --cm-subtle: var(--dp-surface-subtle, #f4f5f7);
  --cm-ink: var(--dp-ink, #171717);
  --cm-ink-2: var(--dp-ink-2, #404040);
  --cm-muted: var(--dp-muted, #737373);
  --cm-accent: var(--dp-accent, #2558e8);
  --cm-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --cm-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --cm-radius: var(--dp-radius, 14px);
  --cm-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --cm-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --cm-ok: #15803d;
  --cm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--cm-font);
  color: var(--cm-ink);
}

:host([theme="dark"]) {
  --cm-bg: var(--dp-surface, #1d1f24);
  --cm-subtle: var(--dp-surface-subtle, #262930);
  --cm-ink: var(--dp-ink, #f1f3f5);
  --cm-ink-2: var(--dp-ink-2, #cbd5e1);
  --cm-muted: var(--dp-muted, #94a3b8);
  --cm-accent: var(--dp-accent, #60a5fa);
  --cm-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --cm-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --cm-ok: #4ade80;
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--cm-bg);
  border: 1px solid var(--cm-line);
  border-radius: var(--cm-radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.h-left { display: inline-flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.title { font-size: 13.5px; font-weight: 650; }
.sess {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--cm-subtle);
  border: 1px solid var(--cm-line);
  font-size: 11.5px;
  color: var(--cm-ink-2);
}

.h-right { display: inline-flex; align-items: center; gap: 7px; }
.usage { font-family: var(--cm-mono); font-size: 12px; color: var(--cm-ink-2); font-variant-numeric: tabular-nums; }
.pct {
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--cm-subtle);
  font-family: var(--cm-mono);
  font-size: 11px;
  font-weight: 700;
}

.comp-btn {
  appearance: none;
  border: 1px solid var(--cm-accent);
  background: var(--cm-accent-soft);
  color: var(--cm-accent);
  font-family: var(--cm-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 7px;
  cursor: pointer;
}

.map {
  display: flex;
  gap: 6px;
  min-height: 175px;
  padding: 6px;
  border-radius: 12px;
  border: 1px solid var(--cm-line);
  background: var(--cm-subtle);
}

@media (max-width: 460px) {
  .map { flex-direction: column; }
}

.used-col {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-content: stretch;
  transition: flex-grow 320ms var(--cm-ease);
}

.tile {
  appearance: none;
  border: 1px solid var(--t-stroke, var(--cm-line));
  background: var(--t-fill, var(--cm-bg));
  color: var(--cm-ink);
  font-family: var(--cm-font);
  border-radius: 9px;
  padding: 8px 9px;
  min-width: 96px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  text-align: left;
  cursor: pointer;
  transition: border-color 150ms var(--cm-ease), transform 140ms var(--cm-ease);
}

.tile.active { box-shadow: 0 0 0 2px var(--cm-accent); }
.t-name { font-size: 11.5px; font-weight: 650; }
.t-val { font-family: var(--cm-mono); font-size: 11px; color: var(--cm-muted); font-variant-numeric: tabular-nums; }

.free {
  border: 1.5px dashed var(--cm-line);
  border-radius: 9px;
  padding: 9px 10px;
  min-width: 82px;
  background: repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 6px,
    var(--cm-line) 6px,
    var(--cm-line) 7px
  );
  display: flex;
  flex-direction: column;
  gap: 2px;
  transition: flex-grow 320ms var(--cm-ease);
}

.free-lbl { font-size: 11.5px; font-weight: 600; color: var(--cm-muted); }
.free-val { font-family: var(--cm-mono); font-size: 11px; color: var(--cm-muted); }

.detail {
  padding: 9px 11px;
  border-radius: 9px;
  background: var(--cm-subtle);
  font-size: 12px;
  color: var(--cm-ink-2);
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

.saved { color: var(--cm-ok); font-weight: 600; }

@media (hover: hover) and (pointer: fine) {
  .tile:hover { transform: translateY(-1px); }
}

@media (prefers-reduced-motion: reduce) {
  .used-col, .free, .tile { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .used-col,
:host([reduced-motion]) .free,
:host([reduced-motion]) .tile { transition-duration: 1ms !important; }
`;

export class DpContextMap extends HTMLElement {
  static observedAttributes = ["session", "compacted", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = null;
    this._compacted = false;
    this._selectedId = null;

    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="card" part="surface"></div>`;
    this._card = this.shadowRoot.querySelector(".card");
  }

  connectedCallback() {
    if (this.hasAttribute("compacted")) this._compacted = this.getAttribute("compacted") === "true";
    this._render();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "compacted") this._compacted = next === "true";
    this._render();
  }

  set mapData(obj) {
    this._data = obj ? structuredClone(obj) : null;
    this._selectedId = obj?.before?.[0]?.id ?? null;
    this._render();
  }

  get usedTokens() {
    const blocks = this._curBlocks();
    return blocks.reduce((s, b) => s + (b.k || 0), 0);
  }

  toggleCompact() {
    this._compacted = !this._compacted;
    this.setAttribute("compacted", String(this._compacted));
    this._selectedId = this._curBlocks()[0]?.id ?? null;
    this._render();
    this.dispatchEvent(new CustomEvent("dp-compact", { bubbles: true, composed: true, detail: { compacted: this._compacted, usedK: this.usedTokens } }));
  }

  _curBlocks() {
    if (!this._data) return [];
    return this._compacted ? (this._data.after || []) : (this._data.before || []);
  }

  _render() {
    this._card.innerHTML = "";
    const d = this._data;
    if (!d) return;

    const limit = d.limitK || 200;
    const blocks = this._curBlocks();
    const used = blocks.reduce((s, b) => s + b.k, 0);
    const free = Math.max(0, limit - used);
    const pct = Math.round((used / limit) * 100);
    const beforeSum = (d.before || []).reduce((s, b) => s + b.k, 0);
    const afterSum = (d.after || []).reduce((s, b) => s + b.k, 0);

    const head = document.createElement("div");
    head.className = "head";
    head.innerHTML = `
      <span class="h-left">
        <span class="title">上下文矩形树图</span>
        <span class="sess">${this.getAttribute("session") || d.session || "当前会话"} · ${limit}k</span>
      </span>
      <span class="h-right">
        <span class="usage">${used.toFixed(1)}k / ${limit}k</span>
        <span class="pct">${pct}%</span>
        <button class="comp-btn" type="button">${this._compacted ? "还原压缩前" : "模拟压缩"}</button>
      </span>
    `;
    head.querySelector(".comp-btn").addEventListener("click", () => this.toggleCompact());
    this._card.appendChild(head);

    const map = document.createElement("div");
    map.className = "map";

    const usedCol = document.createElement("div");
    usedCol.className = "used-col";
    usedCol.style.flex = `${Math.max(18, pct)} 1 0`;

    for (const b of blocks) {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "tile" + (this._selectedId === b.id ? " active" : "");
      t.style.flex = `${Math.max(8, Math.round(b.k))} 1 110px`;
      t.style.setProperty("--t-fill", b.soft);
      t.style.setProperty("--t-stroke", b.color);
      t.innerHTML = `<span class="t-name"></span><span class="t-val">${b.k}k</span>`;
      t.querySelector(".t-name").textContent = b.label;
      t.addEventListener("click", () => { this._selectedId = b.id; this._render(); });
      usedCol.appendChild(t);
    }

    const freeEl = document.createElement("div");
    freeEl.className = "free";
    freeEl.style.flex = `${Math.max(15, 100 - pct)} 1 0`;
    freeEl.innerHTML = `<span class="free-lbl">空闲空间</span><span class="free-val">${free.toFixed(1)}k</span>`;

    map.append(usedCol, freeEl);
    this._card.appendChild(map);

    const sel = blocks.find((x) => x.id === this._selectedId) || blocks[0];
    const det = document.createElement("div");
    det.className = "detail";
    det.setAttribute("aria-live", "polite");
    det.innerHTML = `
      <span><b>${sel?.label || ""}</b>：${sel?.note || ""}</span>
      ${this._compacted ? `<span class="saved">已释放 ${(beforeSum - afterSum).toFixed(1)}k 空间</span>` : `<span>点击色块查看构成，点右上体验压缩对比</span>`}
    `;
    this._card.appendChild(det);
  }
}

if (!customElements.get("dp-context-map")) {
  customElements.define("dp-context-map", DpContextMap);
}
