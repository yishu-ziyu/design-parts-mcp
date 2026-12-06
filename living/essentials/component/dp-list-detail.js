// dp-list-detail.js — 零依赖原生自定义组件（列表推入详情）
// 窄屏：点列表里的一行，详情页从右侧推入，列表向左退后三成并压暗；
// 返回可以点左上角、按 Esc，或按住详情页往右拖（过四成宽度或甩得够快就返回，否则弹回）。
// 宽屏：自动变成左列表、右详情的双栏，选中的行带 aria-current。
// 组件只管导航和转场，列表和详情的内容都由外面放进插槽。
//
// 用法：
//   <dp-list-detail list-title="收件箱" style="height: 420px">
//     <div slot="list">
//       <button data-id="m1">林夏 · 第四季度排期初稿</button>
//       <button data-id="m2">周叙 · 设计评审纪要</button>
//     </div>
//     <article slot="detail">……选中那一条的内容……</article>
//     <p slot="empty">选一条查看详情</p>
//   </dp-list-detail>
//   el.addEventListener("dp-open", (e) => { 按 e.detail.id 填好 detail 插槽的内容 });
//
// 属性：
//   open:         布尔属性，详情是否打开
//   selected:     当前打开的那一行的 data-id
//   layout:       "auto" | "stack" | "split"（默认 auto：宽度不小于 breakpoint 时双栏，否则推入）
//   breakpoint:   auto 时切到双栏的宽度，默认 560
//   list-title / detail-title: 两个页面的标题
//   theme:        "light" | "dark"   （默认 light）
//   duration:     推入时长，默认 380  （同步 --ld-dur）
//   reduced-motion
//
// 插槽：list、detail、empty（双栏下还没选中时显示）、list-actions（列表标题右侧）
// 方法：show(id)、back()
// 事件：
//   dp-open  detail: { id }   在转场开始前发出，这时把详情内容换好
//   dp-back

const STYLE = `
:host {
  display: block;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--ld-dur, 380ms);
  --_ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_surface: var(--ld-surface, var(--dp-surface, #ffffff));
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_accent: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 0px);
  --_dim: rgba(23, 24, 26, 0.10);
  --_edge: -8px 0 24px -12px rgba(23, 24, 26, 0.22), -0.5px 0 0 var(--dp-line, rgba(23, 24, 26, 0.10));
}
:host([theme="dark"]) {
  --_surface: var(--ld-surface, var(--dp-surface, #1c1d21));
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_accent: var(--dp-accent, #5b8cff);
  --_dim: rgba(0, 0, 0, 0.34);
  --_edge: -10px 0 28px -12px rgba(0, 0, 0, 0.6), -0.5px 0 0 var(--dp-line, rgba(255, 255, 255, 0.12));
}

* { box-sizing: border-box; }

.frame {
  --_p: 0;
  position: relative;
  display: grid;
  height: 100%;
  overflow: hidden;
  border-radius: var(--_radius);
  color: var(--_ink);
}
.pane {
  position: relative;
  grid-area: 1 / 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--_surface);
}
.scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }

.nav {
  flex: none;
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 14px;
  box-shadow: inset 0 -1px 0 var(--_hair);
}
.title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.015em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.list .title { flex: 1; min-width: 0; }
.detail .nav { padding-left: 6px; }
.detail .title { position: absolute; left: 50%; max-width: 46%; translate: -50% 0; }
.back {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  max-width: 40%;
  margin: 0;
  padding: 0 8px 0 4px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--_ink-2);
  font: inherit;
  font-size: 14px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, scale 100ms var(--_ease-out);
}
.back span { overflow: hidden; text-overflow: ellipsis; }
.back svg { flex: none; width: 18px; height: 18px; }
.back:active { scale: 0.96; }
.back:focus-visible { outline: 2px solid var(--_accent); outline-offset: 1px; }
@media (hover: hover) and (pointer: fine) {
  .back:hover { background: var(--_wash); }
}
.empty { display: none; }

/* 推入：--_p 从 0 到 1。列表向左退 28% 并压暗，详情从整屏之外推进来 */
.frame:not(.split) .list {
  translate: calc(var(--_p) * -28%) 0;
  transition: translate var(--_dur) var(--_ease-drawer);
}
.frame:not(.split) .list::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--_dim);
  opacity: var(--_p);
  pointer-events: none;
  transition: opacity var(--_dur) var(--_ease-drawer);
}
.frame:not(.split) .detail {
  position: relative;
  z-index: 1;
  translate: calc((1 - var(--_p)) * 100%) 0;
  box-shadow: var(--_edge);
  visibility: hidden;
  touch-action: pan-y;
  transition: translate var(--_dur) var(--_ease-drawer), visibility 0s linear var(--_dur);
}
.frame:not(.split).open .detail,
.frame:not(.split).drag .detail { visibility: visible; transition: translate var(--_dur) var(--_ease-drawer), visibility 0s; }
.frame.drag .list,
.frame.drag .list::after,
.frame.drag .detail { transition: none !important; }

/* 双栏：两个面板并排，不做位移 */
.frame.split { grid-template-columns: minmax(150px, 38%) minmax(0, 1fr); }
.frame.split .list { grid-area: 1 / 1; box-shadow: inset -1px 0 0 var(--_hair); }
.frame.split .detail { grid-area: 1 / 2; }
.frame.split .back { display: none; }
.frame.split .detail .nav { padding-left: 14px; }
.frame.split .detail .title { position: static; max-width: none; translate: none; }
.frame.split:not(.open) .detail .nav,
.frame.split:not(.open) .detail .scroll { display: none; }
.frame.split:not(.open) .empty {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 16px;
  font-size: 13px;
  color: var(--_muted);
  text-align: center;
}

:host([reduced-motion]) .list,
:host([reduced-motion]) .list::after,
:host([reduced-motion]) .detail,
:host([reduced-motion]) .back { transition: none !important; scale: 1 !important; }
@media (prefers-reduced-motion: reduce) {
  .list, .list::after, .detail, .back { transition: none !important; scale: 1 !important; }
}
`;

const BACK_SVG =
  '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3.8 5.8 9l5.2 5.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const rubber = (over, dim = 40) => (1 - 1 / ((over * 0.55) / dim + 1)) * dim;

export class DpListDetail extends HTMLElement {
  static observedAttributes = [
    "open",
    "selected",
    "layout",
    "breakpoint",
    "list-title",
    "detail-title",
    "theme",
    "duration",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._split = false;
    this._drag = null;
    this._origin = null;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="frame" part="frame">
        <section class="pane list" part="list-pane">
          <header class="nav" part="list-nav">
            <h2 class="title" id="lt"></h2>
            <slot name="list-actions"></slot>
          </header>
          <div class="scroll"><slot name="list"></slot></div>
        </section>
        <section class="pane detail" part="detail-pane" aria-labelledby="dt">
          <header class="nav" part="detail-nav">
            <button class="back" part="back" type="button">${BACK_SVG}<span></span></button>
            <h2 class="title" id="dt"></h2>
          </header>
          <div class="scroll"><slot name="detail"></slot></div>
          <div class="empty" part="empty"><slot name="empty">选一条查看详情</slot></div>
        </section>
      </div>
    `;
    this._frame = root.querySelector(".frame");
    this._listPane = root.querySelector(".list");
    this._detailPane = root.querySelector(".detail");
    this._listTitle = root.querySelector("#lt");
    this._detailTitle = root.querySelector("#dt");
    this._back = root.querySelector(".back");
    this._backText = this._back.querySelector("span");

    this._ro = new ResizeObserver(() => this._syncLayout());

    this._back.addEventListener("click", () => this.back());
    this.addEventListener("click", (e) => {
      const row = e.target instanceof Element ? e.target.closest("[data-id]") : null;
      if (!row || !row.closest('[slot="list"]') || !this.contains(row)) return;
      this._origin = row;
      this.show(row.dataset.id);
    });
    this.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !this.open || this._split) return;
      e.preventDefault();
      this.back();
    });

    this._detailPane.addEventListener("pointerdown", (e) => this._onDown(e));
    this._detailPane.addEventListener("pointermove", (e) => this._onMove(e));
    this._detailPane.addEventListener("pointerup", (e) => this._onUp(e, false));
    this._detailPane.addEventListener("pointercancel", (e) => this._onUp(e, true));
  }

  get open() {
    return this.hasAttribute("open");
  }
  set open(v) {
    this.toggleAttribute("open", Boolean(v));
  }

  get selected() {
    return this.getAttribute("selected") ?? "";
  }
  set selected(v) {
    if (v === null || v === "") this.removeAttribute("selected");
    else this.setAttribute("selected", String(v));
  }

  show(id) {
    const key = String(id);
    this.setAttribute("selected", key);
    this.dispatchEvent(new CustomEvent("dp-open", { bubbles: true, composed: true, detail: { id: key } }));
    const wasOpen = this.open;
    this.setAttribute("open", "");
    if (!wasOpen && !this._split && this._origin) {
      // 用键盘或鼠标点进来的，把焦点带到返回按钮上，返回时再还给那一行
      this._back.focus({ preventScroll: true });
    }
  }

  back() {
    if (!this.open) return;
    // 详情页一关就不能聚焦了，所以先记下焦点原本在不在里面
    const hadFocus = Boolean(this.shadowRoot.activeElement) || this.matches(":focus-within");
    this.removeAttribute("open");
    this.dispatchEvent(new CustomEvent("dp-back", { bubbles: true, composed: true }));
    const origin = this._origin;
    this._origin = null;
    if (origin?.isConnected && hadFocus) origin.focus({ preventScroll: true });
  }

  connectedCallback() {
    this._ro.observe(this);
    this._syncLayout();
    this._sync();
  }

  disconnectedCallback() {
    this._ro.disconnect();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--ld-dur");
      else this.style.setProperty("--ld-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
      return;
    }
    if (name === "layout" || name === "breakpoint") this._syncLayout();
    this._sync();
  }

  _syncLayout() {
    const layout = this.getAttribute("layout") || "auto";
    const bp = Number(this.getAttribute("breakpoint")) || 560;
    const split = layout === "split" || (layout === "auto" && this.offsetWidth >= bp);
    if (split === this._split) return;
    this._split = split;
    this._frame.classList.toggle("split", split);
    this._sync();
  }

  _sync() {
    const open = this.open;
    this._frame.classList.toggle("open", open);
    if (!this._drag?.moved) this._frame.style.setProperty("--_p", open ? "1" : "0");
    const listTitle = this.getAttribute("list-title") ?? "";
    this._listTitle.textContent = listTitle;
    this._detailTitle.textContent = this.getAttribute("detail-title") ?? "";
    this._backText.textContent = listTitle;
    this._back.setAttribute("aria-label", listTitle ? `返回${listTitle}` : "返回");
    // 推入模式下被盖住的那一页不进 Tab 顺序
    this._listPane.inert = !this._split && open;
    this._detailPane.inert = !this._split && !open;
    const selected = this.selected;
    for (const row of this.querySelectorAll('[slot="list"] [data-id]')) {
      if (this._split && open && row.dataset.id === selected) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    }
  }

  _onDown(e) {
    if (e.button !== 0 || this._split || !this.open) return;
    const rect = this._detailPane.getBoundingClientRect();
    const frameRect = this._frame.getBoundingClientRect();
    // 鼠标只认左边缘和标题栏，免得和选中文字打架；触屏整页都能拖
    if (e.pointerType === "mouse") {
      const onNav = Boolean(e.target.closest?.(".nav")) && !e.target.closest?.(".back");
      if (!onNav && e.clientX - rect.left > 28) return;
    }
    if (e.target.closest?.(".back")) return;
    this._drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin: rect.left - frameRect.left,
      x: rect.left - frameRect.left,
      width: frameRect.width,
      moved: false,
      samples: [{ x: e.clientX, t: e.timeStamp }],
    };
  }

  _onMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const mx = e.clientX - d.startX;
    const my = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.abs(mx) < 8) {
        if (Math.abs(my) > 10) this._drag = null;
        return;
      }
      if (Math.abs(my) > Math.abs(mx)) {
        this._drag = null;
        return;
      }
      d.moved = true;
      this._detailPane.setPointerCapture(e.pointerId);
      this._frame.classList.add("drag");
    }
    let x = d.origin + mx;
    if (x < 0) x = -rubber(-x);
    d.x = Math.min(x, d.width);
    this._frame.style.setProperty("--_p", String(1 - d.x / d.width));
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
  }

  _onUp(e, cancelled) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = null;
    if (!d.moved) return;
    const a = d.samples[0];
    const z = d.samples[d.samples.length - 1];
    const dt = Math.max(1, z.t - a.t);
    const v = dt > 120 ? 0 : (z.x - a.x) / dt;
    const leave = !cancelled && d.x + v * 180 > d.width * 0.4;
    void this._frame.offsetWidth;
    this._frame.classList.remove("drag");
    if (leave) this.back();
    else this._frame.style.setProperty("--_p", "1");
  }
}

if (!customElements.get("dp-list-detail")) {
  customElements.define("dp-list-detail", DpListDetail);
}
