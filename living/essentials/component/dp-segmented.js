// dp-segmented.js — 零依赖原生自定义组件（滑块分段控件）
// 一条轨道上放 2～5 个互斥选项，白色滑块在选项之间平移并跟随宽度变化。
// 可以点选，也可以按住滑块横向拖动：越界有渐增阻尼，松手按速度投影落到最近一格。
//
// 选项写成子元素（不会直接显示，只当数据读）：
//   <dp-segmented value="unread" aria-label="筛选">
//     <option value="all" data-count="12">全部</option>
//     <option value="unread" data-count="5">未读</option>
//     <option value="done" disabled>已归档</option>
//   </dp-segmented>
// 也可以用 JS 传入：el.options = [{ value, label, count?, disabled? }]
//
// 属性：
//   value:    当前选中项的 value（缺省取第一项）
//   variant:  "pill" | "line"        （默认 pill：浅底轨道加白色滑块；line：底部下划线）
//   size:     "sm" | "md" | "lg"     （默认 md，36px 高）
//   theme:    "light" | "dark"       （默认 light）
//   full:     布尔属性，撑满容器并等分每一格
//   duration: 滑块平移时长，默认 240   （同步 --seg-dur）
//   disabled / reduced-motion / aria-label
//
// 事件：
//   dp-change  detail: { value, previous }   选中项变化（点击、键盘、拖动松手）
//   dp-input   detail: { value }             拖动途中滑块越过另一格

const STYLE = `
:host {
  display: inline-block;
  vertical-align: middle;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--seg-dur, 240ms);
  --_ease: cubic-bezier(0.4, 0, 0.2, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_h: 36px;
  --_pad: 3px;
  --_font: 13px;
  --_px: 14px;
  --_radius: var(--dp-radius, 11px);

  --_track: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_thumb: var(--dp-surface, #ffffff);
  --_thumb-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.10)),
    0 1px 2px rgba(23, 24, 26, 0.10),
    0 3px 8px -2px rgba(23, 24, 26, 0.12);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #74746f);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_accent: var(--dp-accent, #2558e8);
}
:host([full]) { display: block; }
:host([theme="dark"]) {
  --_track: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_thumb: var(--dp-surface, #34353c);
  --_thumb-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.16)),
    0 1px 2px rgba(0, 0, 0, 0.36),
    0 4px 10px -2px rgba(0, 0, 0, 0.44);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #96968f);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_accent: var(--dp-accent, #5b8cff);
}
:host([size="sm"]) { --_h: 30px; --_font: 12px; --_px: 10px; --_radius: var(--dp-radius, 9px); }
:host([size="lg"]) { --_h: 44px; --_font: 14px; --_px: 18px; --_radius: var(--dp-radius, 13px); }
:host([disabled]) { opacity: 0.5; pointer-events: none; }

* { box-sizing: border-box; }

.track {
  position: relative;
  display: inline-flex;
  height: var(--_h);
  padding: var(--_pad);
  border-radius: var(--_radius);
  background: var(--_track);
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}
:host([full]) .track { display: flex; }

.thumb {
  position: absolute;
  top: var(--_pad);
  left: 0;
  width: var(--_w, 0px);
  height: calc(100% - var(--_pad) * 2);
  translate: var(--_x, 0px) 0;
  border-radius: calc(var(--_radius) - var(--_pad));
  background: var(--_thumb);
  box-shadow: var(--_thumb-shadow);
  pointer-events: none;
  opacity: 0;
  transition: scale 160ms var(--_ease-out);
}
.thumb.ready { opacity: 1; }
.thumb.anim {
  transition:
    translate var(--_dur) var(--_ease),
    width var(--_dur) var(--_ease),
    scale 160ms var(--_ease-out);
}
.thumb.drag { transition: width 160ms var(--_ease-out), scale 160ms var(--_ease-out); }
.thumb.press { scale: 0.97; }

.seg {
  position: relative;
  z-index: 1;
  flex: none;
  appearance: none;
  margin: 0;
  border: 0;
  height: 100%;
  padding: 0 var(--_px);
  border-radius: calc(var(--_radius) - var(--_pad));
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font: inherit;
  font-size: var(--_font);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  color: var(--_muted);
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: color 160ms ease;
}
:host([full]) .seg { flex: 1 1 0; min-width: 0; }
.seg[aria-checked="true"],
.seg[data-over] { color: var(--_ink); }
.track.dragging .seg[aria-checked="true"]:not([data-over]) { color: var(--_muted); }
.seg:disabled { opacity: 0.4; cursor: not-allowed; }
.seg:focus-visible { outline: 2px solid var(--_accent); outline-offset: 1px; }
.ct {
  font-size: 12px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

@media (hover: hover) and (pointer: fine) {
  .seg:enabled:not([aria-checked="true"]):hover { color: var(--_ink-2); }
}

/* 下划线变体：轨道只留一根发丝线，滑块变成 2px 粗线 */
:host([variant="line"]) .track {
  padding: 0;
  gap: 4px;
  border-radius: 0;
  background: none;
  box-shadow: inset 0 -1px 0 var(--_line);
}
:host([variant="line"]) .thumb {
  top: auto;
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--_accent);
  box-shadow: none;
}
:host([variant="line"]) .thumb.press { scale: 1; }
:host([variant="line"]) .seg { border-radius: 6px; padding: 0 calc(var(--_px) - 4px); }

:host([reduced-motion]) .thumb,
:host([reduced-motion]) .seg { transition: none !important; }
:host([reduced-motion]) .thumb.press { scale: 1; }
@media (prefers-reduced-motion: reduce) {
  .thumb, .seg { transition: none !important; }
  .thumb.press { scale: 1; }
}
`;

// 越界阻尼：拖得越远，每多拖 1px 实际走得越少，最多走 dim 像素
const rubber = (over, dim = 56) => (1 - 1 / ((over * 0.55) / dim + 1)) * dim;

export class DpSegmented extends HTMLElement {
  static observedAttributes = [
    "value",
    "variant",
    "size",
    "theme",
    "full",
    "disabled",
    "duration",
    "reduced-motion",
    "aria-label",
  ];

  constructor() {
    super();
    this._options = null;
    this._data = [];
    this._btns = [];
    this._drag = null;
    this._ready = false;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `<style>${STYLE}</style><div class="track" part="track" role="radiogroup"><span class="thumb" part="thumb" aria-hidden="true"></span></div>`;
    this._track = root.querySelector(".track");
    this._thumb = root.querySelector(".thumb");

    this._mo = new MutationObserver((records) => {
      if (records.some((r) => r.target !== this || r.type === "childList")) this._render();
    });
    this._ro = new ResizeObserver(() => this._place(false));

    this._track.addEventListener("click", (e) => {
      const btn = e.target.closest?.(".seg");
      if (btn && !btn.disabled) this._commit(btn.dataset.value, true);
    });
    this._track.addEventListener("keydown", (e) => this._onKey(e));
    this._track.addEventListener("pointerdown", (e) => this._onDown(e));
    this._track.addEventListener("pointermove", (e) => this._onMove(e));
    this._track.addEventListener("pointerup", (e) => this._onUp(e, false));
    this._track.addEventListener("pointercancel", (e) => this._onUp(e, true));
  }

  get options() {
    return this._data.map((d) => ({ ...d }));
  }
  set options(list) {
    this._options = Array.isArray(list) ? list.map((d) => ({ ...d, value: String(d.value) })) : null;
    this._render();
  }

  get value() {
    const v = this.getAttribute("value");
    if (v !== null && this._data.some((d) => d.value === v)) return v;
    return this._data.find((d) => !d.disabled)?.value ?? "";
  }
  set value(v) {
    this.setAttribute("value", String(v));
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    this._mo.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["value", "disabled", "data-count"],
    });
    this._ro.observe(this._track);
    this._render();
    document.fonts?.ready.then(() => this._place(false));
  }

  disconnectedCallback() {
    this._mo.disconnect();
    this._ro.disconnect();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === "aria-label") {
      if (val === null) this._track.removeAttribute("aria-label");
      else this._track.setAttribute("aria-label", val);
      return;
    }
    if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--seg-dur");
      else this.style.setProperty("--seg-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
      return;
    }
    this._sync(name === "value");
  }

  _readChildren() {
    return [...this.children]
      .filter((el) => el.hasAttribute("value"))
      .map((el) => ({
        value: el.getAttribute("value"),
        label: el.textContent.trim(),
        count: el.dataset.count ?? null,
        disabled: el.hasAttribute("disabled"),
      }));
  }

  _render() {
    const hadFocus = this.shadowRoot.activeElement?.dataset?.value ?? null;
    this._data = this._options ?? this._readChildren();
    for (const b of this._btns) b.remove();
    this._btns = this._data.map((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "seg";
      b.setAttribute("role", "radio");
      b.setAttribute("part", "segment");
      b.dataset.value = d.value;
      b.disabled = Boolean(d.disabled);
      const lb = document.createElement("span");
      lb.className = "lb";
      lb.textContent = d.label ?? d.value;
      b.append(lb);
      if (d.count !== null && d.count !== undefined && d.count !== "") {
        const ct = document.createElement("span");
        ct.className = "ct";
        ct.textContent = String(d.count);
        b.append(ct);
      }
      this._track.append(b);
      return b;
    });
    this._sync(false);
    if (hadFocus !== null) this._btns.find((b) => b.dataset.value === hadFocus)?.focus();
  }

  _sync(animate) {
    const v = this.value;
    for (const b of this._btns) {
      const on = b.dataset.value === v;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    }
    this._place(animate && this._ready);
  }

  _selectedBtn() {
    return this._btns.find((b) => b.getAttribute("aria-checked") === "true") ?? null;
  }

  _place(animate) {
    if (this._drag?.moved) return;
    const btn = this._selectedBtn();
    if (!btn || !btn.offsetWidth) return;
    this._thumb.classList.toggle("anim", Boolean(animate) && !this._isReduced);
    this._thumb.style.setProperty("--_x", `${btn.offsetLeft}px`);
    this._thumb.style.setProperty("--_w", `${btn.offsetWidth}px`);
    if (!this._ready) {
      this._ready = true;
      this._thumb.classList.add("ready");
    }
  }

  _commit(value, fromUser) {
    const previous = this.value;
    if (value === previous) {
      this._place(true);
      return;
    }
    this.setAttribute("value", value);
    if (fromUser) {
      this.dispatchEvent(new CustomEvent("dp-change", { bubbles: true, composed: true, detail: { value, previous } }));
    }
  }

  _enabled() {
    return this._btns.filter((b) => !b.disabled);
  }

  _nearest(centerX) {
    let best = null;
    let bestDist = Infinity;
    for (const b of this._enabled()) {
      const dist = Math.abs(b.offsetLeft + b.offsetWidth / 2 - centerX);
      if (dist < bestDist) {
        best = b;
        bestDist = dist;
      }
    }
    return best;
  }

  _onKey(e) {
    const list = this._enabled();
    if (!list.length) return;
    const i = list.findIndex((b) => b.dataset.value === this.value);
    let n;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % list.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + list.length) % list.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = list.length - 1;
    else return;
    e.preventDefault();
    this._commit(list[n].dataset.value, true);
    list[n].focus();
  }

  _onDown(e) {
    if (e.button !== 0 || this.hasAttribute("disabled")) return;
    const btn = e.target.closest?.(".seg");
    if (!btn || btn.getAttribute("aria-checked") !== "true") return;
    // 回弹途中再次按住：从滑块此刻的真实位置接手，不跳回终点
    const tr = this._track.getBoundingClientRect();
    const th = this._thumb.getBoundingClientRect();
    this._drag = {
      id: e.pointerId,
      startX: e.clientX,
      originX: th.left - tr.left,
      x: th.left - tr.left,
      w: btn.offsetWidth,
      moved: false,
      over: btn.dataset.value,
      samples: [{ x: e.clientX, t: e.timeStamp }],
    };
    this._thumb.classList.add("press");
  }

  _onMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(dx) < 4) return;
      d.moved = true;
      this._track.setPointerCapture(e.pointerId);
      this._track.classList.add("dragging");
      this._thumb.classList.remove("anim");
      this._thumb.classList.add("drag");
    }
    const list = this._enabled();
    const first = list[0];
    const last = list[list.length - 1];
    const min = first.offsetLeft;
    const max = last.offsetLeft + last.offsetWidth - d.w;
    let x = d.originX + dx;
    if (x < min) x = min - rubber(min - x);
    else if (x > max) x = max + rubber(x - max);
    d.x = x;
    this._thumb.style.setProperty("--_x", `${x}px`);
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();

    const near = this._nearest(x + d.w / 2);
    if (near && near.dataset.value !== d.over) {
      d.over = near.dataset.value;
      d.w = near.offsetWidth;
      this._thumb.style.setProperty("--_w", `${d.w}px`);
      for (const b of this._btns) b.toggleAttribute("data-over", b === near);
      this.dispatchEvent(new CustomEvent("dp-input", { bubbles: true, composed: true, detail: { value: d.over } }));
    } else if (near) {
      near.toggleAttribute("data-over", true);
    }
  }

  _onUp(e, cancelled) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = null;
    this._thumb.classList.remove("press", "drag");
    this._track.classList.remove("dragging");
    for (const b of this._btns) b.removeAttribute("data-over");
    if (!d.moved) return;
    if (cancelled) {
      this._place(true);
      return;
    }
    // 速度投影：按最近约 80ms 的手速再往前算 120ms，决定落在哪一格
    const a = d.samples[0];
    const z = d.samples[d.samples.length - 1];
    const dt = Math.max(1, z.t - a.t);
    const v = dt > 120 ? 0 : (z.x - a.x) / dt;
    const target = this._nearest(d.x + d.w / 2 + v * 120);
    this._commit(target ? target.dataset.value : this.value, true);
  }
}

if (!customElements.get("dp-segmented")) {
  customElements.define("dp-segmented", DpSegmented);
}
