// dp-peek-list.js — 零依赖原生自定义组件（方向键露出下一项列表）
// 固定可视高度为「上边距 + N 个完整行 + 露出高度」，免滚动条即暗示下方还有内容；
// 方向键或 j/k 移动选中项时，提前将下一项（或上一项）完整滚入视野并留出呼吸边距，
// 抵达首尾时不再多余滚动。
//
// 属性：
//   items:          列表 JSON 数组 [{ id?, label, icon?, dot?, badge? }]（也可设 JS 属性 el.items）
//   density:        "comfortable" | "compact"  （默认 comfortable：行高 32.5px / 间距 2.5px）
//   theme:          "light" | "dark"           （默认 light）
//   rows:           完整可见行数，默认 6
//   pad:            上下呼吸边距，默认 7.5（px）
//   peek:           底边露出高度，默认 17（px）
//   smooth:         是否启用平滑滚动（布尔属性，默认关闭即瞬时滚动）
//   selected:       当前选中索引，默认 0
//   empty-text:     空状态文案，默认 "没有匹配项"
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：move(delta)、select(index, opts)、activate(index?)、reveal()、scrollToTop()
// 事件：
//   dp-select   detail: { index, item }
//   dp-activate detail: { index, item }

const DENSITY = {
  comfortable: { row: 32.5, gap: 2.5, pitch: 35 },
  compact: { row: 28, gap: 2, pitch: 30 },
};

const STYLE = `
:host {
  display: block;
  width: 100%;
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_row: 32.5px;
  --_gap: 2.5px;
  --_font: 14px;
  --_item-pad: 0 12px 0 10px;
  --_item-radius: var(--dp-radius, 8px);
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_icon: var(--dp-muted, #5c5c58);
  --_sel: var(--dp-surface-subtle, rgba(23, 24, 26, 0.065));
  --_go: color-mix(in srgb, var(--dp-ink, #17181a) 13%, transparent);
  --_dot-ring: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_accent: var(--dp-accent, #2558e8);
  --_focus: var(--dp-accent, #2558e8);
}

:host([density="compact"]) {
  --_row: 28px;
  --_gap: 2px;
  --_font: 13px;
  --_item-pad: 0 10px 0 9px;
  --_item-radius: var(--dp-radius, 7px);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_icon: var(--dp-muted, #8f9096);
  --_sel: var(--dp-surface-subtle, rgba(255, 255, 255, 0.09));
  --_go: color-mix(in srgb, var(--dp-ink, #f2f2f0) 17%, transparent);
  --_dot-ring: var(--dp-line, rgba(255, 255, 255, 0.16));
  --_accent: var(--dp-accent, #5b8cff);
  --_focus: var(--dp-accent, #5b8cff);
}

* { box-sizing: border-box; }

.list {
  position: relative;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 7.5px 8px 8px;
  border-radius: var(--_item-radius);
  background: var(--_surface);
  cursor: default;
  outline: none;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
}
.list::-webkit-scrollbar {
  display: none;
}
.list:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: -2px;
  border-radius: 10px;
}

.item {
  display: flex;
  align-items: center;
  gap: 11px;
  height: var(--_row);
  margin-bottom: var(--_gap);
  padding: var(--_item-pad);
  border-radius: var(--_item-radius);
  font-size: var(--_font);
  line-height: 1.3;
  color: var(--_ink-2);
  white-space: nowrap;
  user-select: none;
  -webkit-user-select: none;
  cursor: pointer;
}
.item:last-child {
  margin-bottom: 0;
}
.item.sel {
  background: var(--_sel);
  color: var(--_ink);
}
.item.go {
  animation: pl-go 320ms var(--_ease-out);
}
@keyframes pl-go {
  40% { background: var(--_go); }
}

.ico {
  flex: none;
  width: 16px;
  height: 16px;
  display: inline-grid;
  place-items: center;
  color: var(--_icon);
}
.item.sel .ico {
  color: var(--_ink);
}
.ico svg {
  width: 16px;
  height: 16px;
  display: block;
}

.dot {
  flex: none;
  width: 8px;
  height: 8px;
  margin: 0 4px;
  border-radius: 3px;
  box-shadow: inset 0 0 0 0.5px var(--_dot-ring);
}

.label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.badge {
  margin-left: auto;
  padding-left: 8px;
  font-style: normal;
  font-size: 12px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.empty {
  padding: 24px 10px;
  font-size: 13px;
  color: var(--_muted);
}

:host([reduced-motion]) .item.go {
  animation: none !important;
}
@media (prefers-reduced-motion: reduce) {
  .item.go {
    animation: none !important;
  }
}
`;

function parseSvgSafe(markup) {
  if (!markup || typeof markup !== "string") return null;
  try {
    const doc = new DOMParser().parseFromString(markup.trim(), "text/html");
    const svg = doc.querySelector("svg");
    if (!svg) return null;
    svg.querySelectorAll("script, foreignObject").forEach((n) => n.remove());
    const walk = (el) => {
      for (const attr of [...el.attributes]) {
        if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
      }
      for (const child of el.children) walk(child);
    };
    walk(svg);
    svg.setAttribute("aria-hidden", "true");
    return document.importNode(svg, true);
  } catch {
    return null;
  }
}

export class DpPeekList extends HTMLElement {
  static observedAttributes = [
    "items",
    "density",
    "theme",
    "rows",
    "pad",
    "peek",
    "smooth",
    "naive",
    "selected",
    "empty-text",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._items = [];
    this._selected = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="list" part="list" role="listbox" tabindex="0" aria-label="可选列表"></div>
    `;
    this._list = root.querySelector(".list");

    this._list.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === "ArrowDown" || k === "j" || k === "J") {
        e.preventDefault();
        this.move(1);
      } else if (k === "ArrowUp" || k === "k" || k === "K") {
        e.preventDefault();
        this.move(-1);
      } else if (k === "Home") {
        e.preventDefault();
        this.select(0, { reveal: true, emit: true });
      } else if (k === "End") {
        e.preventDefault();
        this.select(this._items.length - 1, { reveal: true, emit: true });
      } else if (k === "Enter" || k === " ") {
        e.preventDefault();
        this.activate();
      }
    });

    this._list.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const row = e.target?.closest?.(".item");
      if (!row) return;
      const idx = Number(row.dataset.index);
      if (idx !== this._selected) {
        this.select(idx, { reveal: false, emit: true });
      }
    });

    this._list.addEventListener("click", (e) => {
      const row = e.target?.closest?.(".item");
      if (!row) return;
      const idx = Number(row.dataset.index);
      this.select(idx, { reveal: false, emit: idx !== this._selected });
      this.activate(idx);
    });
  }

  get items() {
    return this._items;
  }
  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this._selected = Math.min(this._selected, Math.max(0, this._items.length - 1));
    this._render();
  }

  get selected() {
    return this._selected;
  }
  set selected(idx) {
    this.select(idx, { reveal: true, emit: false });
  }

  get smooth() {
    if (!this.hasAttribute("smooth")) return false;
    return this.getAttribute("smooth") !== "false";
  }
  set smooth(val) {
    this.toggleAttribute("smooth", Boolean(val));
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get _metrics() {
    const mode = this.getAttribute("density") === "compact" ? "compact" : "comfortable";
    const { row, gap, pitch } = DENSITY[mode];
    const padRaw = parseFloat(this.getAttribute("pad"));
    const pad = Number.isNaN(padRaw) ? 7.5 : Math.max(0, padRaw);
    const peekRaw = parseFloat(this.getAttribute("peek"));
    const peek = Number.isNaN(peekRaw) ? 17 : Math.max(0, peekRaw);
    const rowsRaw = parseInt(this.getAttribute("rows"), 10);
    const rows = Number.isNaN(rowsRaw) ? 6 : Math.max(1, rowsRaw);
    return { row, gap, pitch, pad, peek, rows };
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._items.length) {
      try {
        const parsed = JSON.parse(script.textContent);
        if (Array.isArray(parsed)) this._items = parsed;
      } catch {}
    }
    this._syncSize();
    this._render();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "items" && newVal) {
      try {
        this._items = JSON.parse(newVal);
        this._selected = 0;
      } catch {}
      if (this.isConnected) this._render();
      return;
    }
    if (name === "density" || name === "rows" || name === "pad" || name === "peek") {
      this._syncSize();
      if (name === "pad" || name === "density") this.reveal();
      return;
    }
    if (name === "selected") {
      const n = parseInt(newVal, 10);
      if (!Number.isNaN(n) && n !== this._selected) {
        this.select(n, { reveal: true, emit: false });
      }
      return;
    }
    if (name === "empty-text" && !this._items.length) {
      this._render();
    }
  }

  _syncSize() {
    const { pitch, pad, peek, rows } = this._metrics;
    this._list.style.height = `${pad + rows * pitch + peek}px`;
    this._list.style.paddingTop = `${pad}px`;
    this._list.style.paddingBottom = `${Math.max(8, pad)}px`;
  }

  _render() {
    this._list.replaceChildren();
    if (!this._items.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.part.add("empty");
      empty.textContent = this.getAttribute("empty-text") || "没有匹配项";
      this._list.append(empty);
      this._list.removeAttribute("aria-activedescendant");
      return;
    }

    const frag = document.createDocumentFragment();
    this._items.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = idx === this._selected ? "item sel" : "item";
      row.part.add("item");
      row.id = `opt-${idx}`;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(idx === this._selected));
      row.dataset.index = String(idx);

      if (item.dot) {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.background = item.dot;
        dot.setAttribute("aria-hidden", "true");
        row.append(dot);
      } else if (item.icon) {
        const ico = document.createElement("span");
        ico.className = "ico";
        ico.setAttribute("aria-hidden", "true");
        const svg = parseSvgSafe(item.icon);
        if (svg) ico.append(svg);
        row.append(ico);
      }

      const label = document.createElement("span");
      label.className = "label";
      label.textContent = item.label ?? String(item);
      row.append(label);

      const badgeText = item.badge ?? item.meta;
      if (badgeText !== undefined && badgeText !== null && badgeText !== "") {
        const badge = document.createElement("em");
        badge.className = "badge";
        badge.textContent = String(badgeText);
        row.append(badge);
      }

      frag.append(row);
    });
    this._list.append(frag);
    this._list.setAttribute("aria-activedescendant", `opt-${this._selected}`);
  }

  // 核心视窗露出：选中项临近边缘时，提前将下一项（或上一项）完整滚入并留出 pad 边距；到首尾不多滚
  // 当设置 naive 属性时退化为普通撞边滚动，方便在舞台里同屏对比手感差异
  reveal() {
    if (!this._items.length) return;
    const { row, pitch, pad } = this._metrics;
    const sel = this._selected;
    const top = pad + sel * pitch;
    const bot = top + row;
    const isNaive = this.hasAttribute("naive") && this.getAttribute("naive") !== "false";
    const nextBot = !isNaive && sel < this._items.length - 1 ? bot + pitch : bot;
    const prevTop = !isNaive && sel > 0 ? top - pitch : top;
    const vh = this._list.clientHeight;
    if (!vh) return;

    let to = null;
    if (nextBot + pad > this._list.scrollTop + vh) {
      to = nextBot + pad - vh;
    } else if (prevTop - pad < this._list.scrollTop) {
      to = Math.max(0, prevTop - pad);
    }
    if (to === null) return;
    const anim = this.smooth && !this._isReduced;
    this._list.scrollTo({ top: to, behavior: anim ? "smooth" : "instant" });
  }

  select(index, { reveal = true, emit = true } = {}) {
    if (!this._items.length) return;
    const clamped = Math.max(0, Math.min(this._items.length - 1, Number(index) || 0));
    const prev = this._selected;
    if (clamped !== prev) {
      const prevEl = this._list.querySelector(`.item[data-index="${prev}"]`);
      if (prevEl) {
        prevEl.classList.remove("sel");
        prevEl.setAttribute("aria-selected", "false");
      }
      this._selected = clamped;
      const nextEl = this._list.querySelector(`.item[data-index="${clamped}"]`);
      if (nextEl) {
        nextEl.classList.add("sel");
        nextEl.setAttribute("aria-selected", "true");
      }
      this._list.setAttribute("aria-activedescendant", `opt-${clamped}`);
      if (this.getAttribute("selected") !== String(clamped)) {
        this.setAttribute("selected", String(clamped));
      }
      if (emit) {
        this.dispatchEvent(
          new CustomEvent("dp-select", {
            bubbles: true,
            composed: true,
            detail: { index: clamped, item: this._items[clamped] },
          })
        );
      }
    }
    if (reveal) this.reveal();
  }

  move(delta) {
    if (!this._items.length) return;
    this.select(this._selected + Number(delta || 0), { reveal: true, emit: true });
  }

  activate(index = this._selected) {
    if (!this._items.length) return;
    const idx = Math.max(0, Math.min(this._items.length - 1, Number(index) || 0));
    const el = this._list.querySelector(`.item[data-index="${idx}"]`);
    if (el && !this._isReduced) {
      el.classList.remove("go");
      void el.offsetWidth;
      el.classList.add("go");
    }
    this.dispatchEvent(
      new CustomEvent("dp-activate", {
        bubbles: true,
        composed: true,
        detail: { index: idx, item: this._items[idx] },
      })
    );
  }

  scrollToTop() {
    this._list.scrollTop = 0;
  }
}

if (!customElements.get("dp-peek-list")) {
  customElements.define("dp-peek-list", DpPeekList);
}
