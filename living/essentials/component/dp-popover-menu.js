// dp-popover-menu.js — 零依赖原生自定义组件（锚定弹出菜单）
// 点触发按钮，菜单从按钮所在的那个角长出来（0.95 起步，不从 0 放大），
// 下方或右侧放不下时自动翻到另一边。方向键移动、首字母跳转、Esc 关闭并把焦点还给触发按钮。
//
// 触发按钮放进 trigger 插槽，菜单项写成子元素（只当数据读）：
//   <dp-popover-menu placement="bottom-end">
//     <button slot="trigger" aria-label="更多操作">⋯</button>
//     <option value="rename" data-kbd="R">重命名</option>
//     <option value="copy" data-kbd="⌘ L">复制链接</option>
//     <hr>
//     <option value="delete" data-tone="danger">删除</option>
//   </dp-popover-menu>
// 子元素写法：<option value>（可带 disabled、selected、data-kbd、data-tone="danger"，
// 内部可以放一枚 svg 图标）、<hr> 分隔线、<optgroup label="分组名"> 分组小标题。
// 也可以用 JS 传入：el.items = [{ value, label, kbd?, tone?, disabled?, checked?, icon? },
//                              { type: "separator" }, { type: "label", label }]
//
// 属性：
//   open:      布尔属性，是否展开
//   placement: "bottom-start" | "bottom-end" | "top-start" | "top-end"（默认 bottom-start，放不下自动翻转）
//   size:      "sm" | "md"            （默认 md，行高 34px）
//   theme:     "light" | "dark"       （默认 light）
//   duration:  进场时长，默认 160      （同步 --pm-dur，退场取 0.7 倍）
//   scale:     进场起始缩放，默认 0.95 （同步 --pm-scale）
//   reduced-motion / aria-label
//
// 方法：show({ focus: "first" | "last" | "panel" | "none" })、hide({ focus: boolean })、toggle()
// 事件：
//   dp-select  detail: { value, label }
//   dp-open / dp-close

const STYLE = `
:host {
  display: inline-block;
  position: relative;
  vertical-align: middle;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--pm-dur, 160ms);
  --_scale: var(--pm-scale, 0.95);
  --_gap: var(--pm-gap, 6px);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_row: 34px;
  --_font: 14px;

  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.09));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_wash-2: color-mix(in srgb, var(--dp-ink, #17181a) 10%, transparent);
  --_accent: var(--dp-accent, #2558e8);
  --_danger: var(--dp-danger, #c0392f);
  --_danger-wash: color-mix(in srgb, var(--dp-danger, #c93b3b) 10%, transparent);
  --_kbd: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --_radius: var(--dp-radius, 13px);
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 2px 4px rgba(23, 24, 26, 0.05),
    0 16px 36px -10px rgba(23, 24, 26, 0.20);
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #25262b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #94948e);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_wash-2: color-mix(in srgb, var(--dp-ink, #f2f2f0) 13%, transparent);
  --_accent: var(--dp-accent, #5b8cff);
  --_danger: var(--dp-danger, #f08a80);
  --_danger-wash: color-mix(in srgb, var(--dp-danger, #e86060) 16%, transparent);
  --_kbd: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.16)),
    0 4px 10px rgba(0, 0, 0, 0.40),
    0 18px 38px -10px rgba(0, 0, 0, 0.62);
}
:host([size="sm"]) { --_row: 30px; --_font: 13px; }

* { box-sizing: border-box; }

.panel {
  position: absolute;
  z-index: var(--pm-z, 40);
  min-width: var(--pm-min-width, 188px);
  max-width: min(280px, calc(100vw - 16px));
  padding: 5px;
  border-radius: var(--_radius);
  background: var(--_surface);
  box-shadow: var(--_shadow);
  color: var(--_ink);
  outline: none;
  opacity: 0;
  transform: scale(var(--_scale));
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity calc(var(--_dur) * 0.7) var(--_ease-out),
    transform calc(var(--_dur) * 0.7) var(--_ease-out),
    visibility 0s linear calc(var(--_dur) * 0.7);
}
.panel.open {
  opacity: 1;
  transform: none;
  visibility: visible;
  pointer-events: auto;
  transition:
    opacity var(--_dur) var(--_ease-out),
    transform var(--_dur) var(--_ease-out),
    visibility 0s;
}
.panel[data-side="bottom"] { top: calc(100% + var(--_gap)); }
.panel[data-side="top"] { bottom: calc(100% + var(--_gap)); }
.panel[data-align="start"] { left: 0; }
.panel[data-align="end"] { right: 0; }
.panel[data-side="bottom"][data-align="start"] { transform-origin: 0 0; }
.panel[data-side="bottom"][data-align="end"] { transform-origin: 100% 0; }
.panel[data-side="top"][data-align="start"] { transform-origin: 0 100%; }
.panel[data-side="top"][data-align="end"] { transform-origin: 100% 100%; }

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: var(--_row);
  margin: 0;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--_font);
  line-height: 1.2;
  letter-spacing: -0.005em;
  text-align: left;
  white-space: nowrap;
  cursor: default;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}
/* 菜单里「焦点所在行」就是高亮行，鼠标滑过和方向键共用一个状态，不做过渡 */
.item:focus { background: var(--_wash); }
.item:active { background: var(--_wash-2); }
.item[data-tone="danger"] { color: var(--_danger); }
.item[data-tone="danger"]:focus { background: var(--_danger-wash); }
.item[aria-disabled="true"] { opacity: 0.45; }
.item[aria-disabled="true"]:active { background: transparent; }

.lb { flex: 1; min-width: 0; display: inline-flex; align-items: center; gap: 10px; }
.lb svg { width: 16px; height: 16px; flex: none; color: var(--_muted); }
.item[data-tone="danger"] .lb svg { color: currentColor; }
.check { flex: none; width: 16px; height: 16px; color: var(--_accent); }
.check svg { display: block; width: 16px; height: 16px; }
.keys { flex: none; display: inline-flex; gap: 3px; margin-left: 14px; }
kbd {
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 5px;
  display: inline-grid;
  place-items: center;
  background: var(--_kbd);
  color: var(--_muted);
  font: 500 12px/1 var(--dp-mono, "Geist Mono", ui-monospace, "SF Mono", monospace);
  font-variant-numeric: tabular-nums;
}
.sep { height: 1px; margin: 5px 8px; background: var(--_hair); }
.group { padding: 8px 10px 4px; font-size: 12px; line-height: 1.2; color: var(--_muted); }

:host([reduced-motion]) .panel,
:host([reduced-motion]) .panel.open { transform: none; transition-duration: 0s, 0s, 0s; transition-delay: 0s; }
@media (prefers-reduced-motion: reduce) {
  .panel, .panel.open { transform: none; transition-duration: 0s, 0s, 0s; transition-delay: 0s; }
}
`;

const CHECK_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.4 12.5 4.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function svgFromString(markup) {
  if (!markup) return null;
  // 用 text/html 解析，svg 才会带正确的命名空间并显示出来
  return new DOMParser().parseFromString(String(markup), "text/html").querySelector("svg");
}

export class DpPopoverMenu extends HTMLElement {
  static observedAttributes = ["open", "placement", "size", "theme", "duration", "scale", "reduced-motion", "aria-label"];

  constructor() {
    super();
    this._itemsData = null;
    this._focusOnOpen = "panel";
    this._typed = "";
    this._typedTimer = 0;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLE}</style><slot name="trigger"></slot><div class="panel" part="panel" role="menu" tabindex="-1" data-side="bottom" data-align="start"></div>`;
    this._panel = root.querySelector(".panel");
    this._slot = root.querySelector("slot");

    // 触发按钮自身的变化（如 aria-expanded）不重建菜单，否则刚给到菜单项的焦点会丢
    this._mo = new MutationObserver((records) => {
      const relevant = records.some((r) => {
        if (r.target === this) return r.type === "childList";
        const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        return !el?.closest?.('[slot="trigger"]');
      });
      if (relevant) this._render();
    });
    this._onDocDown = (e) => {
      if (!e.composedPath().includes(this)) this.hide({ focus: false });
    };
    this._onResize = () => this.open && this._position();

    this._slot.addEventListener("slotchange", () => this._syncTrigger());
    this._slot.addEventListener("click", (e) => {
      if (this.open) this.hide();
      else this.show({ focus: e.detail === 0 ? "first" : "panel" });
    });
    this.addEventListener("keydown", (e) => {
      const onTrigger = e.target instanceof Element && e.target.closest('[slot="trigger"]') && this.contains(e.target);
      if (!onTrigger || this.open) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        this.show({ focus: e.key === "ArrowDown" ? "first" : "last" });
      }
    });

    this._panel.addEventListener("click", (e) => {
      const item = e.target.closest?.(".item");
      if (!item || item.getAttribute("aria-disabled") === "true") return;
      const detail = { value: item.dataset.value, label: item.querySelector(".lb").textContent.trim() };
      this.hide();
      this.dispatchEvent(new CustomEvent("dp-select", { bubbles: true, composed: true, detail }));
    });
    this._panel.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const item = e.target.closest?.(".item");
      if (item && item.getAttribute("aria-disabled") !== "true" && this.shadowRoot.activeElement !== item) {
        item.focus({ preventScroll: true });
      }
    });
    this._panel.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && this.open) this._panel.focus({ preventScroll: true });
    });
    this._panel.addEventListener("keydown", (e) => this._onPanelKey(e));
  }

  get items() {
    return this._itemsData;
  }
  set items(list) {
    this._itemsData = Array.isArray(list) ? list : null;
    this._render();
  }

  get open() {
    return this.hasAttribute("open");
  }
  set open(v) {
    this.toggleAttribute("open", Boolean(v));
  }

  show({ focus = "panel" } = {}) {
    this._focusOnOpen = focus;
    this.setAttribute("open", "");
  }
  hide({ focus = true } = {}) {
    if (!this.open) return;
    const hadFocus = Boolean(this.shadowRoot.activeElement);
    this.removeAttribute("open");
    if (focus && hadFocus) this._trigger()?.focus({ preventScroll: true });
  }
  toggle() {
    if (this.open) this.hide();
    else this.show();
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
    this._syncPlacement();
    this._render();
    this._syncTrigger();
    if (this.open) this._applyOpen(true);
  }

  disconnectedCallback() {
    this._mo.disconnect();
    document.removeEventListener("pointerdown", this._onDocDown, true);
    window.removeEventListener("resize", this._onResize);
  }

  attributeChangedCallback(name, old, val) {
    if (name === "open") {
      if ((old === null) !== (val === null) && this.isConnected) this._applyOpen(val !== null);
      return;
    }
    if (name === "aria-label") {
      if (val === null) this._panel.removeAttribute("aria-label");
      else this._panel.setAttribute("aria-label", val);
      return;
    }
    if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--pm-dur");
      else this.style.setProperty("--pm-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
      return;
    }
    if (name === "scale") {
      if (val === null || val === "") this.style.removeProperty("--pm-scale");
      else this.style.setProperty("--pm-scale", val);
      return;
    }
    if (name === "placement") {
      this._syncPlacement();
      if (this.open) this._position();
    }
  }

  _syncPlacement() {
    const raw = (this.getAttribute("placement") || "bottom-start").split("-");
    this._panel.dataset.side = raw[0] === "top" ? "top" : "bottom";
    this._panel.dataset.align = raw[1] === "end" ? "end" : "start";
  }

  _trigger() {
    return this._slot.assignedElements()[0] ?? null;
  }

  _syncTrigger() {
    const t = this._trigger();
    if (!t) return;
    t.setAttribute("aria-haspopup", "menu");
    t.setAttribute("aria-expanded", String(this.open));
  }

  _readChildren() {
    const out = [];
    const readOption = (el) => ({
      type: "item",
      value: el.getAttribute("value"),
      nodes: [...el.childNodes].map((n) => n.cloneNode(true)),
      kbd: el.dataset.kbd ?? "",
      tone: el.dataset.tone ?? "",
      disabled: el.hasAttribute("disabled"),
      checked: el.hasAttribute("selected") ? true : null,
    });
    for (const el of this.children) {
      if (el.getAttribute("slot") === "trigger") continue;
      if (el.tagName === "HR") out.push({ type: "separator" });
      else if (el.tagName === "OPTGROUP") {
        out.push({ type: "label", label: el.getAttribute("label") ?? "" });
        for (const c of el.children) if (c.hasAttribute("value")) out.push(readOption(c));
      } else if (el.hasAttribute("value")) out.push(readOption(el));
    }
    return out;
  }

  _render() {
    const data = this._itemsData ?? this._readChildren();
    this._panel.textContent = "";
    for (const it of data) {
      if (it.type === "separator") {
        const sep = document.createElement("div");
        sep.className = "sep";
        sep.setAttribute("role", "separator");
        this._panel.append(sep);
        continue;
      }
      if (it.type === "label") {
        const g = document.createElement("div");
        g.className = "group";
        g.textContent = it.label ?? "";
        this._panel.append(g);
        continue;
      }
      const b = document.createElement("button");
      b.type = "button";
      b.className = "item";
      b.setAttribute("part", "item");
      b.tabIndex = -1;
      b.dataset.value = String(it.value ?? "");
      if (it.tone) b.dataset.tone = it.tone;
      if (it.disabled) b.setAttribute("aria-disabled", "true");
      const hasCheck = it.checked !== null && it.checked !== undefined;
      b.setAttribute("role", hasCheck ? "menuitemradio" : "menuitem");
      if (hasCheck) b.setAttribute("aria-checked", String(Boolean(it.checked)));

      const lb = document.createElement("span");
      lb.className = "lb";
      if (it.nodes) lb.append(...it.nodes);
      else {
        const icon = svgFromString(it.icon);
        if (icon) lb.append(icon);
        lb.append(String(it.label ?? it.value ?? ""));
      }
      b.append(lb);
      if (hasCheck && it.checked) {
        const ck = document.createElement("span");
        ck.className = "check";
        ck.innerHTML = CHECK_SVG;
        b.append(ck);
      }
      if (it.kbd) {
        const keys = document.createElement("span");
        keys.className = "keys";
        keys.setAttribute("aria-hidden", "true");
        for (const k of String(it.kbd).split(/\s+/).filter(Boolean)) {
          const kbd = document.createElement("kbd");
          kbd.textContent = k;
          keys.append(kbd);
        }
        b.append(keys);
      }
      this._panel.append(b);
    }
    if (this.open) this._position();
  }

  _focusable() {
    return [...this._panel.querySelectorAll('.item:not([aria-disabled="true"])')];
  }

  _position() {
    const [sideRaw, alignRaw] = (this.getAttribute("placement") || "bottom-start").split("-");
    let side = sideRaw === "top" ? "top" : "bottom";
    let align = alignRaw === "end" ? "end" : "start";
    const host = this.getBoundingClientRect();
    const h = this._panel.offsetHeight;
    const w = this._panel.offsetWidth;
    const gap = 6;
    const below = window.innerHeight - host.bottom - gap;
    const above = host.top - gap;
    if (side === "bottom" && h > below && above > below) side = "top";
    else if (side === "top" && h > above && below > above) side = "bottom";
    const fitsStart = host.left + w <= window.innerWidth - 8;
    const fitsEnd = host.right - w >= 8;
    if (align === "start" && !fitsStart && fitsEnd) align = "end";
    else if (align === "end" && !fitsEnd && fitsStart) align = "start";
    this._panel.dataset.side = side;
    this._panel.dataset.align = align;
  }

  _applyOpen(open) {
    this._syncTrigger();
    if (open) {
      this._position();
      this._panel.classList.add("open");
      document.addEventListener("pointerdown", this._onDocDown, true);
      window.addEventListener("resize", this._onResize);
      const list = this._focusable();
      const how = this._focusOnOpen;
      this._focusOnOpen = "panel";
      if (how === "first") list[0]?.focus({ preventScroll: true });
      else if (how === "last") list[list.length - 1]?.focus({ preventScroll: true });
      else if (how !== "none") this._panel.focus({ preventScroll: true });
      this.dispatchEvent(new CustomEvent("dp-open", { bubbles: true, composed: true }));
    } else {
      this._panel.classList.remove("open");
      document.removeEventListener("pointerdown", this._onDocDown, true);
      window.removeEventListener("resize", this._onResize);
      this.dispatchEvent(new CustomEvent("dp-close", { bubbles: true, composed: true }));
    }
  }

  _onPanelKey(e) {
    const list = this._focusable();
    const i = list.indexOf(this.shadowRoot.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.hide();
      return;
    }
    if (e.key === "Tab") {
      this.hide({ focus: false });
      return;
    }
    if (!list.length) return;
    let n = -1;
    if (e.key === "ArrowDown") n = i < 0 ? 0 : (i + 1) % list.length;
    else if (e.key === "ArrowUp") n = i < 0 ? list.length - 1 : (i - 1 + list.length) % list.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = list.length - 1;
    else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // 首字母跳转：连续敲的字符拼成前缀，停顿 500ms 清空
      clearTimeout(this._typedTimer);
      this._typed += e.key.toLowerCase();
      this._typedTimer = setTimeout(() => (this._typed = ""), 500);
      const order = [...list.slice(i + 1), ...list.slice(0, i + 1)];
      const hit = order.find((b) => b.querySelector(".lb").textContent.trim().toLowerCase().startsWith(this._typed));
      if (hit) hit.focus({ preventScroll: true });
      return;
    } else return;
    e.preventDefault();
    list[n].focus({ preventScroll: true });
  }
}

if (!customElements.get("dp-popover-menu")) {
  customElements.define("dp-popover-menu", DpPopoverMenu);
}
