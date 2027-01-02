/**
 * <dp-drag-ripple-sort> — 带邻居波纹避让动效的拖拽排序列表与卡片栏
 *
 * 机制灵感来源：Vibe Design Tips 第 005 期（@Kubai087）
 *   https://vibedesign.tips/005-drag-ripple/
 * 本组件为从零原创编写的零依赖原生 Web Component，吸收其指针手势、
 * 抬起避让、落点细线与 A * 0.7^n 邻居波纹扩散参数思路，文案与图形均为自制。
 *
 * 属性：
 *   layout="list" | "dock"   纵向列表或横向卡片栏（默认 list）
 *   ripple="8"               波纹首项偏移像素（列表默认 8，卡片栏默认 10）
 *   items='[...]'            自定义 JSON 条目数组：[{ id, title, meta, icon }]
 *   theme="dark"             深色主题
 *   reduced-motion           减弱动效（仅保留落点指示线，关闭邻居波纹与弹跳）
 *
 * 事件：
 *   dp-reorder   detail: { from, to, item, items }
 *   dp-cancel    detail: { index, item }
 *
 * 方法：
 *   replay()     自动演示一次完整的抬起、跨位波纹避让与弹簧落位
 *   reset()      恢复初始排序
 */

const ICONS = {
  tone: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" opacity=".2"/>',
  crop: '<path d="M6 3v12a3 3 0 0 0 3 3h12"/><path d="M3 6h12a3 3 0 0 1 3 3v12"/>',
  grain: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="9.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="11.5" cy="13.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="14.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15" r="1.1" fill="currentColor" stroke="none"/>',
  vignette: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><ellipse cx="12" cy="12" rx="5" ry="3.6" stroke-dasharray="2.5 2"/>',
  export: '<path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M5 16v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/>',
  layers: '<path d="m12 4 8 4.5-8 4.5-8-4.5Z"/><path d="m4 12.5 8 4.5 8-4.5"/><path d="m4 16.5 8 4.5 8-4.5"/>',
};

const DEFAULT_ITEMS = [
  { id: "tone", title: "色彩校准", meta: "+0.4 EV · 曲线", icon: "tone" },
  { id: "crop", title: "构图裁切", meta: "4:5 比例锁定", icon: "crop" },
  { id: "grain", title: "颗粒质感", meta: "细银盐 18%", icon: "grain" },
  { id: "vignette", title: "暗角收边", meta: "柔光过渡", icon: "vignette" },
  { id: "export", title: "导出印前", meta: "Display P3", icon: "export" },
];

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f2);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
  --_radius: var(--dp-radius, 13px);
  --_drop-line: color-mix(in srgb, var(--_ink) 20%, transparent);
  --_shadow-item: 0 1px 2px rgba(24, 24, 27, 0.04);
  --_shadow-lift: 0 14px 30px -10px rgba(24, 24, 27, 0.22), 0 4px 10px -2px rgba(24, 24, 27, 0.10);
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --_ease-pop: cubic-bezier(0.24, 1.24, 0.38, 1);
  display: block;
  width: 100%;
  max-width: 460px;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

:host([layout="dock"]) {
  max-width: 560px;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #202125);
  --_subtle: var(--dp-surface-subtle, #16171a);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9aa0);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_drop-line: color-mix(in srgb, var(--_ink) 24%, transparent);
  --_shadow-item: 0 1px 2px rgba(0, 0, 0, 0.26);
  --_shadow-lift: 0 18px 36px -10px rgba(0, 0, 0, 0.62), 0 4px 12px -2px rgba(0, 0, 0, 0.42);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  padding: 14px;
  border-radius: calc(var(--_radius) + 6px);
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
  padding: 0 2px;
}

.head-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--_accent);
  flex: none;
}

.head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.status-pill {
  font-size: 11px;
  line-height: 1;
  padding: 5px 8px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.status-pill[data-active="1"] {
  color: var(--_accent);
  border-color: color-mix(in srgb, var(--_accent) 42%, var(--_line));
}

.reset-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_muted);
  font: inherit;
  font-size: 11px;
  line-height: 1;
  padding: 5px 9px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 140ms var(--_ease-out), border-color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.reset-btn:active {
  transform: scale(0.96);
}

.reset-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.track {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 2px 0;
}

:host([layout="dock"]) .track {
  flex-direction: row;
  align-items: stretch;
  gap: 8px;
  padding: 6px 2px;
}

.drop-hint {
  position: absolute;
  left: 8px;
  right: 8px;
  top: 0;
  height: 2px;
  border-radius: 999px;
  background: var(--_drop-line);
  pointer-events: none;
  z-index: 12;
  opacity: 0;
  transform-origin: 50% 50%;
  transform: translate3d(0, 0, 0) scaleX(0.08);
  transition: opacity 140ms var(--_ease-out), transform 180ms var(--_ease-out);
}

.drop-hint::before,
.drop-hint::after {
  content: "";
  position: absolute;
  top: 50%;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--_accent);
  opacity: 0.72;
  transform: translateY(-50%);
}

.drop-hint::before { left: -2px; }
.drop-hint::after { right: -2px; }

:host([layout="dock"]) .drop-hint {
  left: 0;
  right: auto;
  top: 10px;
  bottom: 10px;
  width: 2px;
  height: auto;
  transform: translate3d(0, 0, 0) scaleY(0.08);
}

:host([layout="dock"]) .drop-hint::before {
  left: 50%;
  top: -2px;
  transform: translateX(-50%);
}

:host([layout="dock"]) .drop-hint::after {
  left: 50%;
  right: auto;
  top: auto;
  bottom: -2px;
  transform: translateX(-50%);
}

.drop-hint[data-visible="1"] {
  opacity: 1;
}

.item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  padding: 11px 12px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-item);
  cursor: grab;
  touch-action: none;
  will-change: transform;
  transform-origin: 50% 50%;
  transition: border-color 160ms var(--_ease-out), box-shadow 200ms var(--_ease-out), opacity 160ms var(--_ease-out);
}

:host([layout="dock"]) .item {
  flex: 1 1 0;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 7px;
  padding: 12px 6px 10px;
  text-align: center;
}

.item:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
  z-index: 6;
}

.item[data-dragging="1"] {
  cursor: grabbing;
  z-index: 30;
  pointer-events: none;
  box-shadow: var(--_shadow-lift);
  border-color: color-mix(in srgb, var(--_accent) 44%, var(--_line));
}

.item[data-kb-grabbed="1"] {
  z-index: 20;
  border-color: var(--_accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--_accent) 20%, transparent), var(--_shadow-lift);
}

.item[data-settling="1"] {
  z-index: 22;
}

.icon-wrap {
  width: 34px;
  height: 34px;
  border-radius: max(6px, calc(var(--_radius) - 4px));
  background: var(--_subtle);
  border: 1px solid var(--_line);
  display: grid;
  place-items: center;
  color: var(--_ink);
  flex: none;
}

.icon-wrap svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.copy {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.title {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  font-size: 11.5px;
  line-height: 1.25;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

:host([layout="dock"]) .copy {
  flex: 0 0 auto;
  width: 100%;
  align-items: center;
}

:host([layout="dock"]) .title {
  font-size: 12px;
  max-width: 100%;
}

:host([layout="dock"]) .meta {
  display: none;
}

.index-badge {
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  min-width: 16px;
  text-align: right;
  flex: none;
}

:host([layout="dock"]) .index-badge {
  display: none;
}

.grip {
  width: 16px;
  height: 16px;
  color: var(--_muted);
  opacity: 0.65;
  display: grid;
  place-items: center;
  flex: none;
  transition: opacity 150ms var(--_ease-out), color 150ms var(--_ease-out);
}

.grip svg {
  width: 14px;
  height: 14px;
  fill: currentColor;
}

:host([layout="dock"]) .grip {
  display: none;
}

.foot {
  margin-top: 10px;
  padding: 0 2px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--_muted);
  line-height: 1.4;
}

.kbd-hint {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

kbd {
  font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 5px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  color: var(--_ink);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

:host([data-grabbing="1"]),
:host([data-grabbing="1"]) .shell,
:host([data-grabbing="1"]) .track {
  cursor: grabbing;
}

@media (hover: hover) and (pointer: fine) {
  .item:hover {
    border-color: color-mix(in srgb, var(--_ink) 22%, var(--_line));
  }
  .item:hover .grip {
    opacity: 1;
    color: var(--_ink);
  }
  .reset-btn:hover {
    color: var(--_ink);
    border-color: color-mix(in srgb, var(--_ink) 24%, var(--_line));
  }
}

@media (max-width: 420px) {
  .shell {
    padding: 11px;
  }
  :host([layout="dock"]) .track {
    gap: 6px;
  }
  :host([layout="dock"]) .item {
    padding: 10px 4px 8px;
    gap: 5px;
  }
  :host([layout="dock"]) .icon-wrap {
    width: 30px;
    height: 30px;
  }
  :host([layout="dock"]) .title {
    font-size: 11px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .drop-hint,
  .item,
  .reset-btn,
  .grip {
    transition: none !important;
  }
}

:host([reduced-motion]) .drop-hint,
:host([reduced-motion]) .item,
:host([reduced-motion]) .reset-btn,
:host([reduced-motion]) .grip {
  transition: none !important;
}
`;

function parseItems(raw) {
  if (!raw) return DEFAULT_ITEMS.map((d) => ({ ...d }));
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((entry, idx) => ({
        id: String(entry.id ?? `item-${idx}`),
        title: String(entry.title ?? `条目 ${idx + 1}`),
        meta: entry.meta ? String(entry.meta) : "",
        icon: typeof entry.icon === "string" && Object.hasOwn(ICONS, entry.icon) ? entry.icon : "layers",
      }));
    }
  } catch {}
  return DEFAULT_ITEMS.map((d) => ({ ...d }));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export class DpDragRippleSort extends HTMLElement {
  static observedAttributes = ["layout", "ripple", "items", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialItems = DEFAULT_ITEMS.map((d) => ({ ...d }));
    this._items = DEFAULT_ITEMS.map((d) => ({ ...d }));
    this._drag = null;
    this._kb = null;
    this._springs = new Map();
    this._rafId = 0;
    this._lastTime = 0;
    this._demoToken = 0;
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onWindowKeyDown = this._handleWindowKeyDown.bind(this);
    this._tick = this._stepSprings.bind(this);
    this._renderScaffold();
  }

  connectedCallback() {
    this._renderItems();
  }

  disconnectedCallback() {
    this._pendingCommit = null;
    this._cancelActive(false);
    this._stopRaf();
    this._demoToken++;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "items") {
      this._initialItems = parseItems(newVal);
      this._items = this._initialItems.map((d) => ({ ...d }));
      this._cancelActive(false);
      this._renderItems();
    } else if (name === "layout") {
      this._cancelActive(false);
      this._renderItems();
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion() && this._drag) {
        this._updateTargets();
      }
    }
  }

  get layout() {
    return this.getAttribute("layout") === "dock" ? "dock" : "list";
  }

  set layout(val) {
    if (val === "dock") this.setAttribute("layout", "dock");
    else this.removeAttribute("layout");
  }

  get rippleAmplitude() {
    const attr = Number(this.getAttribute("ripple"));
    if (Number.isFinite(attr) && attr >= 0 && attr <= 32) return attr;
    return this.layout === "dock" ? 10 : 8;
  }

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _renderScaffold() {
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <div class="head">
          <div class="head-title">
            <span class="dot" aria-hidden="true"></span>
            <span>处理链路顺序</span>
          </div>
          <div class="head-actions">
            <span class="status-pill" id="statusPill">拖动或空格重排</span>
            <button type="button" class="reset-btn" id="resetBtn">重置</button>
          </div>
        </div>
        <div class="track" id="track" role="list" aria-label="可拖拽排序列表">
          <div class="drop-hint" id="dropHint" aria-hidden="true"></div>
        </div>
        <div class="foot">
          <span class="kbd-hint">
            <kbd>Space</kbd> 抓取 · <kbd>↑</kbd><kbd>↓</kbd> 挪位 · <kbd>Esc</kbd> 取消
          </span>
        </div>
        <div class="sr-only" id="live" aria-live="polite" aria-atomic="true"></div>
      </div>
    `;
    this.$track = this.shadowRoot.getElementById("track");
    this.$dropHint = this.shadowRoot.getElementById("dropHint");
    this.$status = this.shadowRoot.getElementById("statusPill");
    this.$live = this.shadowRoot.getElementById("live");
    this.$reset = this.shadowRoot.getElementById("resetBtn");

    this.$reset.addEventListener("click", () => this.reset());
  }

  _renderItems() {
    if (!this.$track) return;
    this._stopRaf();
    this._springs.clear();

    const oldNodes = this.$track.querySelectorAll(".item");
    oldNodes.forEach((n) => n.remove());

    const total = this._items.length;
    this._items.forEach((item, idx) => {
      const el = document.createElement("div");
      el.className = "item";
      el.setAttribute("role", "listitem");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-roledescription", "可排序项");
      el.setAttribute(
        "aria-label",
        `${item.title}${item.meta ? `，${item.meta}` : ""}，第 ${idx + 1} 项，共 ${total} 项`
      );
      el.dataset.index = String(idx);
      el.dataset.id = item.id;
      const iconMarkup = Object.hasOwn(ICONS, item.icon) ? ICONS[item.icon] : ICONS.layers;
      el.innerHTML = `
        <span class="icon-wrap" aria-hidden="true">
          <svg viewBox="0 0 24 24">${iconMarkup}</svg>
        </span>
        <span class="copy">
          <span class="title">${escapeHtml(item.title)}</span>
          <span class="meta">${escapeHtml(item.meta)}</span>
        </span>
        <span class="index-badge" aria-hidden="true">0${idx + 1}</span>
        <span class="grip" aria-hidden="true">
          <svg viewBox="0 0 16 16">
            <circle cx="5.5" cy="4" r="1.2"/><circle cx="10.5" cy="4" r="1.2"/>
            <circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/>
            <circle cx="5.5" cy="12" r="1.2"/><circle cx="10.5" cy="12" r="1.2"/>
          </svg>
        </span>
      `;
      el.addEventListener("pointerdown", (e) => this._onItemPointerDown(e, idx));
      el.addEventListener("keydown", (e) => this._onItemKeyDown(e, idx));
      this.$track.appendChild(el);
    });

    this._hideDropHint();
    this._setStatus("拖动或空格重排", false);
  }

  _itemEls() {
    return [...this.$track.querySelectorAll(".item")];
  }

  _setStatus(text, active) {
    if (!this.$status) return;
    this.$status.textContent = text;
    if (active) this.$status.setAttribute("data-active", "1");
    else this.$status.removeAttribute("data-active");
  }

  _announce(text) {
    if (!this.$live) return;
    this.$live.textContent = "";
    requestAnimationFrame(() => {
      if (this.$live) this.$live.textContent = text;
    });
  }

  _measureLayout() {
    const els = this._itemEls();
    const trackRect = this.$track.getBoundingClientRect();
    const rects = els.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left - trackRect.left,
        top: r.top - trackRect.top,
        width: r.width,
        height: r.height,
        cx: r.left - trackRect.left + r.width / 2,
        cy: r.top - trackRect.top + r.height / 2,
        absLeft: r.left,
        absTop: r.top,
      };
    });
    const isDock = this.layout === "dock";
    const gap =
      rects.length > 1
        ? isDock
          ? rects[1].left - (rects[0].left + rects[0].width)
          : rects[1].top - (rects[0].top + rects[0].height)
        : 8;
    return { els, trackRect, rects, gap, isDock };
  }

  _ensureSpring(idx) {
    let s = this._springs.get(idx);
    if (!s) {
      s = {
        x: 0,
        y: 0,
        scale: 1,
        vx: 0,
        vy: 0,
        vs: 0,
        tx: 0,
        ty: 0,
        ts: 1,
        pendingTx: 0,
        pendingTy: 0,
        pendingTs: 1,
        activateAt: 0,
        k: 360,
        d: 30,
        lastStr: "",
      };
      this._springs.set(idx, s);
    }
    return s;
  }

  _setSpringTarget(idx, tx, ty, ts, delayMs, k = 360, d = 30) {
    const s = this._ensureSpring(idx);
    s.k = k;
    s.d = d;
    if (this._isReducedMotion()) {
      s.x = s.tx = s.pendingTx = tx;
      s.y = s.ty = s.pendingTy = ty;
      s.scale = s.ts = s.pendingTs = ts;
      s.vx = s.vy = s.vs = 0;
      s.activateAt = 0;
      this._writeItemTransform(idx, s);
      return;
    }
    if (delayMs > 0) {
      s.pendingTx = tx;
      s.pendingTy = ty;
      s.pendingTs = ts;
      s.activateAt = performance.now() + delayMs;
    } else {
      s.tx = s.pendingTx = tx;
      s.ty = s.pendingTy = ty;
      s.ts = s.pendingTs = ts;
      s.activateAt = 0;
    }
    this._startRaf();
  }

  _writeItemTransform(idx, s) {
    const els = this._itemEls();
    const el = els[idx];
    if (!el) return;
    const x = Math.abs(s.x) < 0.04 ? 0 : Math.round(s.x * 100) / 100;
    const y = Math.abs(s.y) < 0.04 ? 0 : Math.round(s.y * 100) / 100;
    const sc = Math.abs(s.scale - 1) < 0.0005 ? 1 : Math.round(s.scale * 1000) / 1000;
    const str =
      x === 0 && y === 0 && sc === 1
        ? ""
        : sc === 1
          ? `translate3d(${x}px, ${y}px, 0)`
          : `translate3d(${x}px, ${y}px, 0) scale(${sc})`;
    if (str !== s.lastStr) {
      el.style.transform = str;
      s.lastStr = str;
    }
  }

  _startRaf() {
    if (this._rafId) return;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  _stopRaf() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  _stepSprings(now) {
    this._rafId = 0;
    const dt = Math.min(0.032, Math.max(0.004, (now - this._lastTime) / 1000));
    this._lastTime = now;
    let moving = false;

    for (const [idx, s] of this._springs.entries()) {
      if (s.activateAt > 0) {
        if (now >= s.activateAt) {
          s.tx = s.pendingTx;
          s.ty = s.pendingTy;
          s.ts = s.pendingTs;
          s.activateAt = 0;
        } else {
          moving = true;
        }
      }

      const ax = (s.tx - s.x) * s.k - s.vx * s.d;
      const ay = (s.ty - s.y) * s.k - s.vy * s.d;
      const as = (s.ts - s.scale) * s.k - s.vs * s.d;

      s.vx += ax * dt;
      s.vy += ay * dt;
      s.vs += as * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.scale += s.vs * dt;

      const settled =
        s.activateAt === 0 &&
        Math.abs(s.tx - s.x) < 0.25 &&
        Math.abs(s.ty - s.y) < 0.25 &&
        Math.abs(s.ts - s.scale) < 0.002 &&
        Math.abs(s.vx) < 1.2 &&
        Math.abs(s.vy) < 1.2 &&
        Math.abs(s.vs) < 0.01;

      if (settled) {
        s.x = s.tx;
        s.y = s.ty;
        s.scale = s.ts;
        s.vx = s.vy = s.vs = 0;
      } else {
        moving = true;
      }
      this._writeItemTransform(idx, s);
    }

    if (moving) {
      this._rafId = requestAnimationFrame(this._tick);
    } else if (this._pendingCommit) {
      const done = this._pendingCommit;
      this._pendingCommit = null;
      done();
    }
  }

  _flushPendingCommit() {
    if (this._pendingCommit) {
      const done = this._pendingCommit;
      this._pendingCommit = null;
      this._stopRaf();
      done();
    }
  }

  _onItemPointerDown(e, idx) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (this._drag || this._kb) return;
    this._flushPendingCommit();
    this._demoToken++;
    e.preventDefault();

    const m = this._measureLayout();
    const el = m.els[idx];
    if (!el) return;

    this._drag = {
      pointerId: e.pointerId,
      dragIdx: idx,
      targetGap: idx,
      outside: false,
      startX: e.clientX,
      startY: e.clientY,
      curX: e.clientX,
      curY: e.clientY,
      moved: false,
      measure: m,
    };

    try {
      el.setPointerCapture(e.pointerId);
    } catch {}

    window.addEventListener("pointermove", this._onPointerMove, { passive: false });
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);
    window.addEventListener("keydown", this._onWindowKeyDown);
  }

  _beginDragVisual() {
    const d = this._drag;
    if (!d) return;
    const el = d.measure.els[d.dragIdx];
    this.setAttribute("data-grabbing", "1");
    el.setAttribute("data-dragging", "1");
    this._setStatus("拖至目标位置 · Esc 取消", true);
    this._updateTargets();
  }

  _handlePointerMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;
    e.preventDefault();

    d.curX = e.clientX;
    d.curY = e.clientY;
    const dx = d.curX - d.startX;
    const dy = d.curY - d.startY;

    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      d.moved = true;
      this._beginDragVisual();
    }

    this._updateDragFromPointer(dx, dy, e.clientX, e.clientY);
  }

  _updateDragFromPointer(dx, dy, clientX, clientY) {
    const d = this._drag;
    if (!d) return;
    const { trackRect, rects, isDock } = d.measure;
    const margin = 76;
    const outside =
      clientX < trackRect.left - margin ||
      clientX > trackRect.right + margin ||
      clientY < trackRect.top - margin ||
      clientY > trackRect.bottom + margin;

    const prevGap = d.targetGap;
    const prevOutside = d.outside;
    d.outside = outside;

    // 计算折叠后的相邻槽位中心，定位落点间隙 targetGap (0 .. N-1)
    const nOthers = rects.length - 1;
    let gap = d.dragIdx;
    if (!outside) {
      const localCoord = isDock ? clientX - trackRect.left : clientY - trackRect.top;
      gap = nOthers;
      for (let ci = 0; ci < nOthers; ci++) {
        const slot = rects[ci];
        const mid = isDock ? slot.left + slot.width / 2 : slot.top + slot.height / 2;
        if (localCoord < mid) {
          gap = ci;
          break;
        }
      }
    }
    d.targetGap = gap;

    // 抬起偏移：横向栏抬到上方，纵向列表侧移并缩至 90%，绝不遮挡落点线
    const liftX = isDock ? 0 : 14;
    const liftY = isDock ? -28 : 0;
    const liftScale = isDock ? 0.94 : 0.9;
    // 跟手采用高刚度临界阻尼，贴手但保留手部质感
    this._setSpringTarget(d.dragIdx, dx + liftX, dy + liftY, liftScale, 0, 520, 44);

    if (prevGap !== d.targetGap || prevOutside !== d.outside) {
      this._updateTargets();
    }
  }

  _updateTargets() {
    const d = this._drag;
    if (!d) return;
    const { rects, gap: itemGap, isDock } = d.measure;
    const dragIdx = d.dragIdx;
    const reduced = this._isReducedMotion();
    const amp = reduced ? 0 : this.rippleAmplitude;
    const showGap = !d.outside && d.targetGap !== dragIdx;

    if (d.outside) {
      this._setStatus("松手将取消排序", true);
    } else if (d.targetGap === dragIdx) {
      this._setStatus("原位 · 拖离以重排", true);
    } else {
      this._setStatus(`移至第 ${d.targetGap + 1} 位 · Esc 取消`, true);
    }

    // 计算其余各项的折叠槽位与邻居波纹避让：A * 0.7^n，延迟 24ms * n
    for (let origIdx = 0; origIdx < rects.length; origIdx++) {
      if (origIdx === dragIdx) continue;
      const collapsedIdx = origIdx > dragIdx ? origIdx - 1 : origIdx;
      const baseX = isDock ? rects[collapsedIdx].left - rects[origIdx].left : 0;
      const baseY = isDock ? 0 : rects[collapsedIdx].top - rects[origIdx].top;

      let ripple = 0;
      let delay = 0;
      if (showGap && amp > 0) {
        if (collapsedIdx < d.targetGap) {
          const dist = d.targetGap - 1 - collapsedIdx;
          ripple = -amp * Math.pow(0.7, dist);
          delay = 24 * dist;
        } else {
          const dist = collapsedIdx - d.targetGap;
          ripple = amp * Math.pow(0.7, dist);
          delay = 24 * dist;
        }
      }

      const tx = baseX + (isDock ? ripple : 0);
      const ty = baseY + (isDock ? 0 : ripple);
      this._setSpringTarget(origIdx, tx, ty, 1, delay, 360, 29);
    }

    if (showGap) {
      this._positionDropHint(d.targetGap, rects, itemGap, isDock);
    } else {
      this._hideDropHint();
    }
  }

  _positionDropHint(targetGap, rects, itemGap, isDock) {
    const hint = this.$dropHint;
    if (!hint || rects.length === 0) return;
    const nOthers = rects.length - 1;
    let pos = 0;
    if (targetGap === 0) {
      pos = isDock ? Math.max(0, rects[0].left - itemGap / 2) : Math.max(0, rects[0].top - itemGap / 2);
    } else if (targetGap >= nOthers) {
      const last = rects[nOthers - 1];
      pos = isDock ? last.left + last.width + itemGap / 2 : last.top + last.height + itemGap / 2;
    } else {
      const prev = rects[targetGap - 1];
      const next = rects[targetGap];
      pos = isDock
        ? (prev.left + prev.width + next.left) / 2
        : (prev.top + prev.height + next.top) / 2;
    }
    hint.setAttribute("data-visible", "1");
    if (isDock) {
      hint.style.transform = `translate3d(${Math.round(pos - 1)}px, 0, 0) scaleY(1)`;
    } else {
      hint.style.transform = `translate3d(0, ${Math.round(pos - 1)}px, 0) scaleX(1)`;
    }
  }

  _hideDropHint() {
    if (!this.$dropHint) return;
    this.$dropHint.removeAttribute("data-visible");
    const isDock = this.layout === "dock";
    this.$dropHint.style.transform = isDock
      ? "translate3d(0, 0, 0) scaleY(0.08)"
      : "translate3d(0, 0, 0) scaleX(0.08)";
  }

  _handlePointerUp(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this._cleanupPointerListeners();
    if (!d.moved) {
      this._drag = null;
      return;
    }
    if (d.outside || d.targetGap === d.dragIdx) {
      this._finishDragCancel();
    } else {
      this._finishDragCommit(d.dragIdx, d.targetGap);
    }
  }

  _handleWindowKeyDown(e) {
    if (e.key === "Escape" && this._drag) {
      e.preventDefault();
      this._cleanupPointerListeners();
      this._finishDragCancel();
    }
  }

  _cleanupPointerListeners() {
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("pointercancel", this._onPointerUp);
    window.removeEventListener("keydown", this._onWindowKeyDown);
  }

  _finishDragCancel() {
    const d = this._drag;
    if (!d) return;
    const dragIdx = d.dragIdx;
    const { els } = d.measure;
    this._drag = null;
    this.removeAttribute("data-grabbing");
    this._hideDropHint();
    if (els[dragIdx]) {
      els[dragIdx].removeAttribute("data-dragging");
      els[dragIdx].setAttribute("data-settling", "1");
    }

    const finalize = () => {
      if (els[dragIdx]) els[dragIdx].removeAttribute("data-settling");
      this._setStatus("已取消排序", false);
      this._announce(`已取消拖拽，${this._items[dragIdx]?.title ?? ""}回到第 ${dragIdx + 1} 位`);
      this.dispatchEvent(
        new CustomEvent("dp-cancel", {
          bubbles: true,
          composed: true,
          detail: { index: dragIdx, item: this._items[dragIdx] },
        })
      );
    };

    if (this._isReducedMotion()) {
      for (let i = 0; i < els.length; i++) {
        this._setSpringTarget(i, 0, 0, 1, 0, 380, 30);
      }
      finalize();
      return;
    }

    this._pendingCommit = finalize;
    for (let i = 0; i < els.length; i++) {
      this._setSpringTarget(i, 0, 0, 1, 0, 420, 36);
    }
  }

  _finishDragCommit(fromIdx, toIdx, restoreFocus = false) {
    const d = this._drag;
    if (!d) return;
    const { els, rects, isDock } = d.measure;
    this._drag = null;
    this.removeAttribute("data-grabbing");
    this._hideDropHint();
    if (els[fromIdx]) {
      els[fromIdx].removeAttribute("data-dragging");
      els[fromIdx].setAttribute("data-settling", "1");
    }

    const finalize = () => {
      const moved = this._items.splice(fromIdx, 1)[0];
      this._items.splice(toIdx, 0, moved);
      this._renderItems();
      if (restoreFocus) this._itemEls()[toIdx]?.focus();
      this._setStatus(`已移至第 ${toIdx + 1} 位`, false);
      this._announce(`已将 ${moved.title} 移至第 ${toIdx + 1} 位`);
      this.dispatchEvent(
        new CustomEvent("dp-reorder", {
          bubbles: true,
          composed: true,
          detail: { from: fromIdx, to: toIdx, item: moved, items: this._items.map((x) => ({ ...x })) },
        })
      );
    };

    if (this._isReducedMotion()) {
      finalize();
      return;
    }

    this._pendingCommit = finalize;
    for (let origIdx = 0; origIdx < rects.length; origIdx++) {
      let destIdx = origIdx;
      if (origIdx === fromIdx) {
        destIdx = toIdx;
      } else if (fromIdx < toIdx && origIdx > fromIdx && origIdx <= toIdx) {
        destIdx = origIdx - 1;
      } else if (fromIdx > toIdx && origIdx >= toIdx && origIdx < fromIdx) {
        destIdx = origIdx + 1;
      }
      const tx = isDock ? rects[destIdx].left - rects[origIdx].left : 0;
      const ty = isDock ? 0 : rects[destIdx].top - rects[origIdx].top;
      this._setSpringTarget(origIdx, tx, ty, 1, 0, 420, 36);
    }
  }

  _onItemKeyDown(e, idx) {
    const isDock = this.layout === "dock";
    const prevKey = isDock ? "ArrowLeft" : "ArrowUp";
    const nextKey = isDock ? "ArrowRight" : "ArrowDown";

    // Alt + 方向键快速挪位
    if (e.altKey && (e.key === prevKey || e.key === nextKey)) {
      e.preventDefault();
      const target = e.key === prevKey ? Math.max(0, idx - 1) : Math.min(this._items.length - 1, idx + 1);
      if (target !== idx) {
        const moved = this._items.splice(idx, 1)[0];
        this._items.splice(target, 0, moved);
        this._renderItems();
        this._itemEls()[target]?.focus();
        this._announce(`已将 ${moved.title} 移至第 ${target + 1} 位`);
        this.dispatchEvent(
          new CustomEvent("dp-reorder", {
            bubbles: true,
            composed: true,
            detail: { from: idx, to: target, item: moved, items: this._items.map((x) => ({ ...x })) },
          })
        );
      }
      return;
    }

    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!this._kb) {
        this._flushPendingCommit();
        const m = this._measureLayout();
        this._kb = { dragIdx: idx, targetGap: idx, measure: m };
        const el = m.els[idx];
        el.setAttribute("data-kb-grabbed", "1");
        this._drag = {
          dragIdx: idx,
          targetGap: idx,
          outside: false,
          measure: m,
        };
        const liftX = isDock ? 0 : 10;
        const liftY = isDock ? -18 : 0;
        this._setSpringTarget(idx, liftX, liftY, isDock ? 0.96 : 0.95, 0, 420, 32);
        this._updateTargets();
        this._announce(
          `已抓取 ${this._items[idx].title}，当前第 ${idx + 1} 位。用方向键调整落点，回车确认，Esc 取消`
        );
      } else {
        const from = this._kb.dragIdx;
        const to = this._kb.targetGap;
        const els = this._kb.measure.els;
        els[from]?.removeAttribute("data-kb-grabbed");
        this._kb = null;
        if (to === from) {
          this._finishDragCancel();
          this._itemEls()[from]?.focus();
        } else {
          this._finishDragCommit(from, to, true);
        }
      }
      return;
    }

    if (this._kb) {
      if (e.key === prevKey || e.key === nextKey) {
        e.preventDefault();
        const delta = e.key === prevKey ? -1 : 1;
        const nextGap = Math.max(0, Math.min(this._items.length - 1, this._kb.targetGap + delta));
        if (nextGap !== this._kb.targetGap) {
          this._kb.targetGap = nextGap;
          this._drag.targetGap = nextGap;
          const { rects } = this._kb.measure;
          const fromRect = rects[this._kb.dragIdx];
          const toRect = rects[nextGap];
          const dx = isDock ? toRect.left - fromRect.left : 10;
          const dy = isDock ? -18 : toRect.top - fromRect.top;
          this._setSpringTarget(this._kb.dragIdx, dx, dy, isDock ? 0.96 : 0.95, 0, 400, 32);
          this._updateTargets();
          this._announce(`目标第 ${nextGap + 1} 位`);
        }
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        const from = this._kb.dragIdx;
        this._kb.measure.els[from]?.removeAttribute("data-kb-grabbed");
        this._kb = null;
        this._finishDragCancel();
        this._itemEls()[from]?.focus();
        return;
      }
    } else if (e.key === prevKey || e.key === nextKey) {
      e.preventDefault();
      const els = this._itemEls();
      const next = e.key === prevKey ? Math.max(0, idx - 1) : Math.min(els.length - 1, idx + 1);
      els[next]?.focus();
    }
  }

  _cancelActive(emit) {
    this._cleanupPointerListeners();
    this._kb = null;
    if (this._drag) {
      this._drag = null;
      this.removeAttribute("data-grabbing");
    }
    if (emit) this._renderItems();
  }

  reset() {
    this._demoToken++;
    this._cancelActive(false);
    this._items = this._initialItems.map((d) => ({ ...d }));
    this._renderItems();
    this._announce("已恢复初始排序");
  }

  async replay() {
    const token = ++this._demoToken;
    this._cancelActive(false);
    this._items = this._initialItems.map((d) => ({ ...d }));
    this._renderItems();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(240);
    if (token !== this._demoToken || this._items.length < 4) return;

    const m = this._measureLayout();
    const fromIdx = 1;
    const isDock = m.isDock;
    const fromRect = m.rects[fromIdx];
    this._drag = {
      dragIdx: fromIdx,
      targetGap: fromIdx,
      outside: false,
      measure: m,
    };
    m.els[fromIdx].setAttribute("data-dragging", "1");
    this.setAttribute("data-grabbing", "1");

    const stops = [2, 3, 4, 3];
    for (const gap of stops) {
      if (token !== this._demoToken) return;
      this._drag.targetGap = gap;
      const refRect = m.rects[Math.min(gap, m.rects.length - 1)];
      const dx = isDock ? refRect.left - fromRect.left : 14;
      const dy = isDock ? -28 : refRect.top - fromRect.top;
      this._setSpringTarget(fromIdx, dx, dy, isDock ? 0.94 : 0.9, 0, 320, 32);
      this._updateTargets();
      await wait(440);
    }
    if (token !== this._demoToken) return;
    this._finishDragCommit(fromIdx, 3);
  }
}

if (!customElements.get("dp-drag-ripple-sort")) {
  customElements.define("dp-drag-ripple-sort", DpDragRippleSort);
}
