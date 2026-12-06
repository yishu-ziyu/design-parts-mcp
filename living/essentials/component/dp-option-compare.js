// dp-option-compare.js — 零依赖原生自定义组件（方案对比切换）
// 同一个位置放 2～4 个备选方案：顶部页签切换，内容按方向横向滑入，也可以直接左右拖。
// 所有方案叠在同一格里，容器高度取最高的那个，切换时下方内容不会跳。
// 底部一个「采用这个方案」按钮记下最终选择；split 模式把两个方案并排放着比。
//
// 用法（每个方案是一个带 data-value 的子元素，内容随意）：
//   <dp-option-compare value="b" chosen="a" aria-label="回复草稿">
//     <section data-value="a" data-label="简短" data-note="62 字，语气直接">……</section>
//     <section data-value="b" data-label="稳妥" data-note="118 字，先确认再给方案">……</section>
//     <section data-value="c" data-label="详细">……</section>
//   </dp-option-compare>
//
// 属性：
//   value:        当前显示的方案（缺省取第一个）
//   chosen:       已采用的方案，页签上会打勾
//   mode:         "single" | "split"   （默认 single：一次看一个；split：当前方案和 compare 指定的方案并排）
//   compare:      split 模式下右侧放哪个方案（缺省取当前方案的下一个）
//   theme:        "light" | "dark"     （默认 light）
//   duration:     滑动时长，默认 320    （同步 --oc-dur）
//   choose-label / chosen-label: 底部按钮文字，默认「采用这个方案」/「已采用」
//   no-footer:    布尔属性，不显示底部的说明和采用按钮
//   reduced-motion / aria-label
//
// 事件：
//   dp-change  detail: { value, previous }
//   dp-choose  detail: { value }

const STYLE = `
:host {
  display: block;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--oc-dur, 320ms);
  --_ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_gap: 20px;

  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_wash-2: color-mix(in srgb, var(--dp-ink, #17181a) 10%, transparent);
  --_solid: var(--dp-ink, #17181a);
  --_solid-ink: var(--dp-surface, #ffffff);
  --_accent: var(--dp-accent, #2558e8);
  --_accent-wash: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_radius: var(--dp-radius, 10px);
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_wash-2: color-mix(in srgb, var(--dp-ink, #f2f2f0) 13%, transparent);
  --_solid: var(--dp-ink, #f2f2f0);
  --_solid-ink: var(--dp-surface, #17181a);
  --_accent: var(--dp-accent, #5b8cff);
  --_accent-wash: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
}

* { box-sizing: border-box; }

.head { display: flex; align-items: center; gap: 8px; }
.tabs { display: flex; gap: 4px; min-width: 0; }
.tab {
  appearance: none;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  margin: 0;
  padding: 0 11px;
  border: 0;
  border-radius: var(--_radius);
  background: transparent;
  color: var(--_muted);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.tab[aria-selected="true"] { background: var(--_wash); color: var(--_ink); }
.tab:focus-visible { outline: 2px solid var(--_ink); outline-offset: 1px; }
.tab svg { display: none; width: 12px; height: 12px; color: var(--_accent); }
.tab[data-chosen] svg { display: block; }
@media (hover: hover) and (pointer: fine) {
  .tab:not([aria-selected="true"]):hover { color: var(--_ink-2); }
}
.pager { margin-left: auto; font-size: 12px; color: var(--_muted); font-variant-numeric: tabular-nums; white-space: nowrap; }

.caps { display: none; grid-template-columns: 1fr 1fr; gap: var(--_gap); margin-top: 12px; font-size: 12px; color: var(--_muted); }

.view {
  display: grid;
  margin-top: 12px;
  overflow: hidden;
  touch-action: pan-y;
}
/* 每个方案都放在同一格，靠横向位移排成一排；--dp-oc-i 是它的序号，--_cur 是当前序号 */
::slotted(*) {
  grid-area: 1 / 1;
  min-width: 0;
  translate: calc((var(--dp-oc-i, 0) - var(--_cur, 0)) * (100% + var(--_gap)) + var(--_dx, 0px)) 0;
  transition: translate var(--_dur) var(--_ease-drawer);
}
:host([dragging]) ::slotted(*) { transition: none; user-select: none; -webkit-user-select: none; }

.foot { display: flex; align-items: center; gap: 12px; margin-top: 14px; padding-top: 12px; box-shadow: inset 0 1px 0 var(--_hair); }
:host([no-footer]) .foot { display: none; }
.note { flex: 1; min-width: 0; font-size: 12px; line-height: 1.4; color: var(--_muted); font-variant-numeric: tabular-nums; }
.choose {
  appearance: none;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  margin: 0;
  padding: 0 14px;
  border: 0;
  border-radius: var(--_radius);
  background: var(--_solid);
  color: var(--_solid-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 160ms ease, color 160ms ease, scale 100ms var(--_ease-out);
}
.choose:active { scale: 0.97; }
.choose:focus-visible { outline: 2px solid var(--_ink); outline-offset: 2px; }
.choose svg { display: none; width: 14px; height: 14px; }
.choose[aria-pressed="true"] { background: var(--_accent-wash); color: var(--_accent); }
.choose[aria-pressed="true"] svg { display: block; }

/* 并排模式：只显示两个方案，不做位移 */
:host([mode="split"]) .view { grid-template-columns: 1fr 1fr; column-gap: var(--_gap); touch-action: auto; }
:host([mode="split"]) .caps { display: grid; }
:host([mode="split"]) .pager { display: none; }
:host([mode="split"]) ::slotted(*) { translate: none; transition: none; display: none; }
:host([mode="split"]) ::slotted([data-oc-state="current"]) { display: block; grid-area: 1 / 1; }
:host([mode="split"]) ::slotted([data-oc-state="peer"]) { display: block; grid-area: 1 / 2; }

:host([reduced-motion]) ::slotted(*) { transition: none; }
:host([reduced-motion]) .tab,
:host([reduced-motion]) .choose { transition: none; scale: 1; }
@media (prefers-reduced-motion: reduce) {
  ::slotted(*) { transition: none; }
  .tab, .choose { transition: none; scale: 1; }
}
`;

const CHECK_SVG =
  '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.8 7.4 5.6 10.1 11.2 4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const rubber = (over, dim = 72) => (1 - 1 / ((over * 0.55) / dim + 1)) * dim;

export class DpOptionCompare extends HTMLElement {
  static observedAttributes = [
    "value",
    "chosen",
    "mode",
    "compare",
    "theme",
    "duration",
    "choose-label",
    "chosen-label",
    "no-footer",
    "reduced-motion",
    "aria-label",
  ];

  constructor() {
    super();
    this._panes = [];
    this._tabs = [];
    this._drag = null;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="head" part="head">
        <div class="tabs" part="tabs" role="tablist"></div>
        <span class="pager" part="pager" aria-hidden="true"></span>
      </div>
      <div class="caps" part="captions" aria-hidden="true"><span></span><span></span></div>
      <div class="view" part="view"><slot></slot></div>
      <div class="foot" part="footer">
        <span class="note" part="note"></span>
        <button class="choose" part="choose" type="button" aria-pressed="false">${CHECK_SVG}<span></span></button>
      </div>
    `;
    this._tablist = root.querySelector(".tabs");
    this._pager = root.querySelector(".pager");
    this._caps = [...root.querySelectorAll(".caps span")];
    this._view = root.querySelector(".view");
    this._note = root.querySelector(".note");
    this._choose = root.querySelector(".choose");
    this._chooseText = this._choose.querySelector("span");

    root.querySelector("slot").addEventListener("slotchange", () => this._collect());
    this._tablist.addEventListener("click", (e) => {
      const tab = e.target.closest?.(".tab");
      if (tab) this._go(tab.dataset.value, true);
    });
    this._tablist.addEventListener("keydown", (e) => {
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      const n = this._panes.length;
      if (!n) return;
      let i = this._index();
      if (dir) i = (i + dir + n) % n;
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = n - 1;
      else return;
      e.preventDefault();
      this._go(this._panes[i].dataset.value, true);
      this._tabs[i].focus();
    });
    this._choose.addEventListener("click", () => {
      const value = this.value;
      if (!value) return;
      this.setAttribute("chosen", value);
      this.dispatchEvent(new CustomEvent("dp-choose", { bubbles: true, composed: true, detail: { value } }));
    });

    this._view.addEventListener("pointerdown", (e) => this._onDown(e));
    this._view.addEventListener("pointermove", (e) => this._onMove(e));
    this._view.addEventListener("pointerup", (e) => this._onUp(e, false));
    this._view.addEventListener("pointercancel", (e) => this._onUp(e, true));
  }

  get value() {
    const v = this.getAttribute("value");
    if (v !== null && this._panes.some((p) => p.dataset.value === v)) return v;
    return this._panes[0]?.dataset.value ?? "";
  }
  set value(v) {
    this.setAttribute("value", String(v));
  }

  get chosen() {
    return this.getAttribute("chosen") ?? "";
  }
  set chosen(v) {
    if (v === null || v === "") this.removeAttribute("chosen");
    else this.setAttribute("chosen", String(v));
  }

  connectedCallback() {
    this._collect();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--oc-dur");
      else this.style.setProperty("--oc-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
      return;
    }
    if (name === "aria-label") {
      if (val === null) this._tablist.removeAttribute("aria-label");
      else this._tablist.setAttribute("aria-label", val);
      return;
    }
    this._sync();
  }

  _index() {
    return Math.max(0, this._panes.findIndex((p) => p.dataset.value === this.value));
  }

  _collect() {
    this._panes = [...this.children].filter((el) => el.hasAttribute("data-value") && !el.hasAttribute("slot"));
    this._tablist.textContent = "";
    this._tabs = this._panes.map((pane, i) => {
      pane.style.setProperty("--dp-oc-i", String(i));
      pane.setAttribute("role", "tabpanel");
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("part", "tab");
      tab.dataset.value = pane.dataset.value;
      tab.innerHTML = CHECK_SVG;
      tab.prepend(pane.dataset.label || `方案 ${i + 1}`);
      this._tablist.append(tab);
      return tab;
    });
    this._sync();
  }

  _sync() {
    const n = this._panes.length;
    if (!n) return;
    const i = this._index();
    const value = this._panes[i].dataset.value;
    const chosen = this.chosen;
    const split = this.getAttribute("mode") === "split";
    const peerValue = this.getAttribute("compare");
    let peer = this._panes.findIndex((p) => p.dataset.value === peerValue);
    if (peer < 0 || peer === i) peer = (i + 1) % n;

    this.style.setProperty("--_cur", String(i));
    this._panes.forEach((pane, k) => {
      const state = k === i ? "current" : split && k === peer ? "peer" : "idle";
      pane.dataset.ocState = state;
      // 看不见的方案不进 Tab 顺序，也不被读屏读到
      pane.inert = state === "idle";
    });
    this._tabs.forEach((tab, k) => {
      const on = k === i;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      tab.toggleAttribute("data-chosen", this._panes[k].dataset.value === chosen);
    });
    this._pager.textContent = `${i + 1} / ${n}`;
    this._caps[0].textContent = this._panes[i].dataset.label || `方案 ${i + 1}`;
    this._caps[1].textContent = this._panes[peer].dataset.label || `方案 ${peer + 1}`;
    this._note.textContent = this._panes[i].dataset.note ?? "";
    const isChosen = chosen === value;
    this._choose.setAttribute("aria-pressed", String(isChosen));
    this._chooseText.textContent = isChosen
      ? this.getAttribute("chosen-label") || "已采用"
      : this.getAttribute("choose-label") || "采用这个方案";
  }

  _go(value, fromUser) {
    const previous = this.value;
    if (value === previous) return;
    this.setAttribute("value", value);
    if (fromUser) {
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value, previous } }));
    }
  }

  _onDown(e) {
    if (e.button !== 0 || this.getAttribute("mode") === "split" || this._panes.length < 2) return;
    if (e.pointerType === "mouse" && e.target.closest?.("a, button, input, textarea, select, [contenteditable]")) return;
    // 滑动途中再次按住：从此刻的位移接手
    const cur = this._panes[this._index()];
    const offset = cur.getBoundingClientRect().left - this._view.getBoundingClientRect().left;
    this._drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin: offset,
      dx: offset,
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
      if (Math.abs(mx) < 6) {
        if (Math.abs(my) > 10) this._drag = null;
        return;
      }
      if (Math.abs(my) > Math.abs(mx)) {
        this._drag = null;
        return;
      }
      d.moved = true;
      this._view.setPointerCapture(e.pointerId);
      this.toggleAttribute("dragging", true);
    }
    const i = this._index();
    let dx = d.origin + mx;
    // 第一个往右拉、最后一个往左拉：没有更多方案了，给渐增阻尼
    if (i === 0 && dx > 0) dx = rubber(dx);
    else if (i === this._panes.length - 1 && dx < 0) dx = -rubber(-dx);
    d.dx = dx;
    this.style.setProperty("--_dx", `${dx}px`);
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();
  }

  _onUp(e, cancelled) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = null;
    if (!d.moved) return;
    const width = this._view.offsetWidth;
    const a = d.samples[0];
    const z = d.samples[d.samples.length - 1];
    const dt = Math.max(1, z.t - a.t);
    const v = dt > 120 ? 0 : (z.x - a.x) / dt;
    const projected = d.dx + v * 160;
    const i = this._index();
    let next = i;
    if (!cancelled) {
      if (projected < -width * 0.3 && i < this._panes.length - 1) next = i + 1;
      else if (projected > width * 0.3 && i > 0) next = i - 1;
    }
    // 先撤掉 dragging 让过渡恢复，再把拖动位移归零并换页，两者合成一次滑动
    void this._view.offsetWidth;
    this.removeAttribute("dragging");
    this.style.setProperty("--_dx", "0px");
    if (next !== i) this._go(this._panes[next].dataset.value, true);
  }
}

if (!customElements.get("dp-option-compare")) {
  customElements.define("dp-option-compare", DpOptionCompare);
}
