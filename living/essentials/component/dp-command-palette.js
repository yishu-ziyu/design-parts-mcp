// dp-command-palette.js — 零依赖原生自定义组件（命令面板）
// 一个输入框加一列命令：边打字边模糊筛选并标出命中的字，方向键移动高亮行，回车执行，
// 每行右侧显示键帽形状的快捷键。中文输入法拼写途中不筛选、不误触回车。
//
// 命令写成子元素（只当数据读）：
//   <dp-command-palette variant="modal" placeholder="搜索或输入命令">
//     <option value="inbox" data-group="导航" data-kbd="G I">打开收件箱</option>
//     <option value="export" data-group="操作" data-hint="Markdown" data-keywords="daochu export">导出当前笔记</option>
//   </dp-command-palette>
// 也可以用 JS 传入：el.items = [{ id, label, group?, hint?, kbd?, keywords?, icon? }]
//
// 属性：
//   variant:     "inline" | "modal"   （默认 inline：直接嵌在页面里；modal：盖在页面上的浮层）
//   open:        布尔属性，modal 时是否打开
//   contained:   布尔属性，modal 的浮层只盖住最近的定位祖先，不盖整个窗口
//   hotkey:      modal 的全局唤起键，默认 "mod+k"（⌘K / Ctrl+K），写 "off" 关闭
//   placeholder / empty-text / aria-label
//   theme:       "light" | "dark"     （默认 light）
//   duration:    浮层进场时长，默认 180 （同步 --cp-dur）
//   reduced-motion
//
// 属性（JS）：items、query
// 方法：show({ focus })、hide()、toggle()
// 事件：
//   dp-run    detail: { id, label, item }   可用 preventDefault() 阻止 modal 自动关闭
//   dp-query  detail: { query, count }
//   dp-open / dp-close

const STYLE = `
:host {
  display: block;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--cp-dur, 180ms);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_kbd: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --_accent: var(--dp-accent, #2558e8);
  --_mark: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --_radius: var(--dp-radius, 16px);
  --_scrim: rgba(23, 24, 26, 0.18);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10);
  --_shadow-pop:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 4px 8px rgba(23, 24, 26, 0.06),
    0 24px 48px -12px rgba(23, 24, 26, 0.28);
}
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #25262b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #94948e);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_kbd: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_accent: var(--dp-accent, #5b8cff);
  --_mark: var(--dp-accent-soft, rgba(91, 140, 255, 0.22));
  --_scrim: rgba(0, 0, 0, 0.46);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.14)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48);
  --_shadow-pop:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.16)),
    0 6px 14px rgba(0, 0, 0, 0.42),
    0 28px 52px -12px rgba(0, 0, 0, 0.66);
}
:host([variant="modal"]) { display: contents; }

* { box-sizing: border-box; }

.layer { display: block; }
.backdrop { display: none; }

:host([variant="modal"]) .layer {
  position: fixed;
  inset: 0;
  z-index: var(--cp-z, 60);
  display: grid;
  justify-items: center;
  align-items: start;
  padding: var(--cp-top, 12vh) 16px 16px;
  border-radius: inherit;
  visibility: hidden;
  pointer-events: none;
  transition: visibility 0s linear calc(var(--_dur) * 0.7);
}
:host([variant="modal"][contained]) .layer {
  position: absolute;
  padding: var(--cp-top, 44px) 12px 12px;
}
:host([variant="modal"][open]) .layer {
  visibility: visible;
  pointer-events: auto;
  transition: visibility 0s;
}
:host([variant="modal"]) .backdrop {
  display: block;
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--_scrim);
  opacity: 0;
  transition: opacity calc(var(--_dur) * 0.7) var(--_ease-out);
}
:host([variant="modal"][open]) .backdrop {
  opacity: 1;
  transition: opacity var(--_dur) var(--_ease-out);
}

.panel {
  position: relative;
  width: min(var(--cp-width, 560px), 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--_radius);
  background: var(--_surface);
  box-shadow: var(--_shadow-card);
  color: var(--_ink);
}
:host([variant="modal"]) .panel {
  box-shadow: var(--_shadow-pop);
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
  transform-origin: 50% 0;
  transition:
    opacity calc(var(--_dur) * 0.7) var(--_ease-out),
    transform calc(var(--_dur) * 0.7) var(--_ease-out);
}
:host([variant="modal"][open]) .panel {
  opacity: 1;
  transform: none;
  transition:
    opacity var(--_dur) var(--_ease-out),
    transform var(--_dur) var(--_ease-out);
}

.search {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 14px;
  box-shadow: inset 0 -1px 0 var(--_hair);
}
.search > svg { flex: none; width: 16px; height: 16px; color: var(--_muted); }
input {
  flex: 1;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--_ink);
  font: inherit;
  font-size: 15px;
  letter-spacing: -0.01em;
}
input::placeholder { color: var(--_muted); }

.list {
  position: relative;
  max-height: var(--cp-list-height, 268px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  scrollbar-width: thin;
}
.group { padding: 8px 10px 4px; font-size: 12px; line-height: 1.2; color: var(--_muted); }
.item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 38px;
  padding: 0 10px;
  border-radius: 9px;
  font-size: 14px;
  line-height: 1.2;
  letter-spacing: -0.005em;
  cursor: default;
}
/* 高亮行跟着方向键瞬间切换：键盘是每天按几百次的操作，不加过渡 */
.item[aria-selected="true"] { background: var(--_wash); }
.ic { flex: none; display: inline-grid; place-items: center; width: 16px; height: 16px; color: var(--_muted); }
.ic svg { display: block; width: 16px; height: 16px; }
.lb { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
mark {
  background: var(--_mark);
  color: var(--_accent);
  border-radius: 3px;
  box-shadow: 0 0 0 1.5px var(--_mark);
}
.hint { flex: none; font-size: 12px; color: var(--_muted); white-space: nowrap; }
.keys { flex: none; display: inline-flex; gap: 3px; }
kbd {
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 6px;
  display: inline-grid;
  place-items: center;
  background: var(--_kbd);
  color: var(--_muted);
  font: 500 12px/1 var(--dp-mono, "Geist Mono", ui-monospace, "SF Mono", monospace);
  font-variant-numeric: tabular-nums;
}
.empty { padding: 30px 16px 34px; text-align: center; font-size: 13px; color: var(--_muted); }

.foot {
  flex: none;
  display: flex;
  align-items: center;
  gap: 14px;
  height: 36px;
  padding: 0 14px;
  box-shadow: inset 0 1px 0 var(--_hair);
  font-size: 12px;
  color: var(--_muted);
  white-space: nowrap;
}
.foot span { display: inline-flex; align-items: center; gap: 4px; }
.foot .count { margin-left: auto; font-variant-numeric: tabular-nums; }
:host(:not([variant="modal"])) .foot .esc { display: none; }

:host([reduced-motion]) .panel,
:host([reduced-motion]) .backdrop,
:host([reduced-motion]) .layer { transform: none !important; transition-duration: 0s !important; transition-delay: 0s !important; }
@media (prefers-reduced-motion: reduce) {
  .panel, .backdrop, .layer { transform: none !important; transition-duration: 0s !important; transition-delay: 0s !important; }
}
`;

const SEARCH_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10.4 10.4 3.1 3.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

function svgFromString(markup) {
  if (!markup) return null;
  return new DOMParser().parseFromString(String(markup), "text/html").querySelector("svg");
}

// 模糊匹配：整段连续命中优先，其次按顺序跳着命中；返回分数和命中的字符位置
function matchOne(q, text) {
  const t = text.toLowerCase();
  const at = t.indexOf(q);
  if (at >= 0) {
    const idx = [];
    for (let i = 0; i < q.length; i++) idx.push(at + i);
    return { score: 100 + (at === 0 ? 20 : 0) - at - (t.length - q.length) * 0.1, idx };
  }
  const idx = [];
  let from = 0;
  let last = -2;
  let score = 40;
  for (const ch of q) {
    const f = t.indexOf(ch, from);
    if (f < 0) return null;
    score += f === last + 1 ? 3 : -(f - from) * 0.5;
    idx.push(f);
    last = f;
    from = f + 1;
  }
  return { score, idx };
}

function matchItem(tokens, item) {
  const idx = new Set();
  let score = 0;
  for (const q of tokens) {
    const onLabel = matchOne(q, item.label);
    if (onLabel) {
      score += onLabel.score;
      onLabel.idx.forEach((i) => idx.add(i));
      continue;
    }
    const extra = `${item.keywords ?? ""} ${item.hint ?? ""} ${item.group ?? ""}`.toLowerCase();
    if (extra.includes(q)) score += 30;
    else return null;
  }
  return { score, idx };
}

export class DpCommandPalette extends HTMLElement {
  static observedAttributes = [
    "open",
    "variant",
    "contained",
    "placeholder",
    "empty-text",
    "theme",
    "duration",
    "hotkey",
    "reduced-motion",
    "aria-label",
  ];

  constructor() {
    super();
    this._itemsData = null;
    this._items = [];
    this._view = [];
    this._els = [];
    this._active = 0;
    this._composing = false;
    this._restore = null;
    this._focusOnOpen = true;

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="layer" part="layer">
        <div class="backdrop" part="backdrop"></div>
        <div class="panel" part="panel" role="dialog" aria-label="命令面板">
          <div class="search" part="search">
            ${SEARCH_SVG}
            <input part="input" type="text" role="combobox" aria-expanded="true" aria-controls="cp-list"
              aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="搜索或输入命令" />
          </div>
          <div class="list" part="list" id="cp-list" role="listbox"></div>
          <div class="foot" part="footer" aria-hidden="true">
            <span><kbd>↑</kbd><kbd>↓</kbd>移动</span>
            <span><kbd>↵</kbd>执行</span>
            <span class="esc"><kbd>esc</kbd>关闭</span>
            <span class="count"></span>
          </div>
        </div>
      </div>
    `;
    this._panel = root.querySelector(".panel");
    this._input = root.querySelector("input");
    this._list = root.querySelector(".list");
    this._count = root.querySelector(".count");

    this._mo = new MutationObserver((records) => {
      if (records.some((r) => r.target !== this || r.type === "childList")) this._readAndFilter();
    });
    this._onDocKey = (e) => {
      if (!this._isModal) return;
      const spec = (this.getAttribute("hotkey") || "mod+k").toLowerCase();
      if (spec === "off") return;
      const parts = spec.split("+");
      const key = parts[parts.length - 1];
      const needMod = parts.includes("mod") || parts.includes("meta") || parts.includes("ctrl");
      if (e.key.toLowerCase() !== key || needMod !== (e.metaKey || e.ctrlKey) || e.altKey) return;
      e.preventDefault();
      this.toggle();
    };

    root.querySelector(".backdrop").addEventListener("click", () => this.hide());
    this._input.addEventListener("compositionstart", () => (this._composing = true));
    this._input.addEventListener("compositionend", () => {
      this._composing = false;
      this._filter();
    });
    this._input.addEventListener("input", () => {
      if (!this._composing) this._filter();
    });
    this._input.addEventListener("keydown", (e) => this._onKey(e));
    this._panel.addEventListener("keydown", (e) => {
      // 面板里只有输入框一个可聚焦控件，Tab 留在原地
      if (e.key === "Tab" && this._isModal) e.preventDefault();
    });
    this._list.addEventListener("pointermove", (e) => {
      const el = e.target.closest?.(".item");
      if (!el) return;
      const i = this._els.indexOf(el);
      if (i >= 0 && i !== this._active) this._setActive(i, false);
    });
    this._list.addEventListener("mousedown", (e) => e.preventDefault());
    this._list.addEventListener("click", (e) => {
      const el = e.target.closest?.(".item");
      if (!el) return;
      this._setActive(this._els.indexOf(el), false);
      this._run();
    });
  }

  get _isModal() {
    return this.getAttribute("variant") === "modal";
  }

  get items() {
    return this._items.map((it) => ({ ...it }));
  }
  set items(list) {
    this._itemsData = Array.isArray(list) ? list : null;
    this._readAndFilter();
  }

  get query() {
    return this._input.value;
  }
  set query(v) {
    this._input.value = String(v ?? "");
    this._filter();
  }

  get open() {
    return this.hasAttribute("open");
  }
  set open(v) {
    this.toggleAttribute("open", Boolean(v));
  }

  show({ focus = true } = {}) {
    this._focusOnOpen = focus;
    this.setAttribute("open", "");
  }
  hide() {
    this.removeAttribute("open");
  }
  toggle() {
    if (this.open) this.hide();
    else this.show();
  }
  focus(opts) {
    this._input.focus(opts);
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
    document.addEventListener("keydown", this._onDocKey);
    this._readAndFilter();
  }

  disconnectedCallback() {
    this._mo.disconnect();
    document.removeEventListener("keydown", this._onDocKey);
  }

  attributeChangedCallback(name, old, val) {
    if (name === "open") {
      if ((old === null) === (val === null) || !this._isModal) return;
      if (val !== null) {
        const active = document.activeElement;
        this._restore = active instanceof HTMLElement && active !== document.body ? active : null;
        this._input.value = "";
        this._filter();
        this._list.scrollTop = 0;
        if (this._focusOnOpen) this._input.focus({ preventScroll: true });
        this._focusOnOpen = true;
        this.dispatchEvent(new CustomEvent("dp-open", { bubbles: true, composed: true }));
      } else {
        const hadFocus = Boolean(this.shadowRoot.activeElement);
        if (hadFocus) {
          this._input.blur();
          this._restore?.focus?.({ preventScroll: true });
        }
        this._restore = null;
        this.dispatchEvent(new CustomEvent("dp-close", { bubbles: true, composed: true }));
      }
      return;
    }
    if (name === "placeholder") this._input.placeholder = val ?? "搜索或输入命令";
    else if (name === "aria-label") this._panel.setAttribute("aria-label", val ?? "命令面板");
    else if (name === "empty-text") this._renderList();
    else if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--cp-dur");
      else this.style.setProperty("--cp-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
    }
  }

  _readChildren() {
    return [...this.children]
      .filter((el) => el.hasAttribute("value"))
      .map((el) => ({
        id: el.getAttribute("value"),
        label: el.textContent.trim(),
        group: el.dataset.group ?? "",
        hint: el.dataset.hint ?? "",
        kbd: el.dataset.kbd ?? "",
        keywords: el.dataset.keywords ?? "",
        iconNode: el.querySelector("svg"),
      }));
  }

  _readAndFilter() {
    const raw = this._itemsData ?? this._readChildren();
    this._items = raw.map((it) => ({ ...it, id: String(it.id), label: String(it.label ?? it.id) }));
    this._filter();
  }

  _filter() {
    const q = this._input.value.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.length) {
      // 没有输入时按分组显示，分组顺序取每组第一次出现的位置
      const order = [];
      for (const it of this._items) if (!order.includes(it.group ?? "")) order.push(it.group ?? "");
      this._view = order.flatMap((g) => this._items.filter((it) => (it.group ?? "") === g).map((item) => ({ item, idx: null })));
      this._grouped = true;
    } else {
      this._view = this._items
        .map((item, pos) => {
          const m = matchItem(tokens, item);
          return m ? { item, idx: m.idx, score: m.score, pos } : null;
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score || a.pos - b.pos);
      this._grouped = false;
    }
    this._active = 0;
    this._renderList();
    this.dispatchEvent(
      new CustomEvent("dp-query", { bubbles: true, composed: true, detail: { query: this._input.value, count: this._view.length } })
    );
  }

  _renderList() {
    this._list.textContent = "";
    this._els = [];
    if (!this._view.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.setAttribute("role", "status");
      empty.textContent = this.getAttribute("empty-text") || "没有匹配的命令";
      this._list.append(empty);
    }
    let lastGroup = null;
    this._view.forEach(({ item, idx }, n) => {
      if (this._grouped && item.group && item.group !== lastGroup) {
        const g = document.createElement("div");
        g.className = "group";
        g.setAttribute("role", "presentation");
        g.textContent = item.group;
        this._list.append(g);
      }
      lastGroup = item.group;

      const el = document.createElement("div");
      el.className = "item";
      el.id = `cp-opt-${n}`;
      el.setAttribute("role", "option");
      el.setAttribute("part", "item");
      el.dataset.id = item.id;

      const icon = item.iconNode ? item.iconNode.cloneNode(true) : svgFromString(item.icon);
      if (icon) {
        const ic = document.createElement("span");
        ic.className = "ic";
        ic.setAttribute("aria-hidden", "true");
        ic.append(icon);
        el.append(ic);
      }

      const lb = document.createElement("span");
      lb.className = "lb";
      if (idx && idx.size) {
        let run = "";
        let runOn = false;
        const flush = () => {
          if (!run) return;
          if (runOn) {
            const mk = document.createElement("mark");
            mk.textContent = run;
            lb.append(mk);
          } else lb.append(run);
          run = "";
        };
        [...item.label].forEach((ch, i) => {
          const on = idx.has(i);
          if (on !== runOn) {
            flush();
            runOn = on;
          }
          run += ch;
        });
        flush();
      } else lb.textContent = item.label;
      el.append(lb);

      if (item.hint) {
        const hint = document.createElement("span");
        hint.className = "hint";
        hint.textContent = item.hint;
        el.append(hint);
      }
      if (item.kbd) {
        const keys = document.createElement("span");
        keys.className = "keys";
        keys.setAttribute("aria-label", `快捷键 ${item.kbd}`);
        for (const k of String(item.kbd).split(/\s+/).filter(Boolean)) {
          const kbd = document.createElement("kbd");
          kbd.textContent = k;
          keys.append(kbd);
        }
        el.append(keys);
      }
      this._list.append(el);
      this._els.push(el);
    });
    this._count.textContent = this._view.length ? `${this._view.length} 条` : "";
    this._setActive(Math.min(this._active, this._els.length - 1), true);
  }

  _setActive(i, scroll) {
    this._active = i;
    this._els.forEach((el, n) => el.setAttribute("aria-selected", String(n === i)));
    const el = this._els[i];
    if (!el) {
      this._input.removeAttribute("aria-activedescendant");
      return;
    }
    this._input.setAttribute("aria-activedescendant", el.id);
    if (!scroll) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (i === 0) this._list.scrollTop = 0;
    else if (top < this._list.scrollTop + 6) this._list.scrollTop = top - 6;
    else if (bottom > this._list.scrollTop + this._list.clientHeight - 6) {
      this._list.scrollTop = bottom - this._list.clientHeight + 6;
    }
  }

  _run() {
    const entry = this._view[this._active];
    if (!entry) return;
    const { item } = entry;
    const ev = new CustomEvent("dp-run", {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { id: item.id, label: item.label, item: { ...item } },
    });
    const proceed = this.dispatchEvent(ev);
    if (proceed && this._isModal) this.hide();
  }

  _onKey(e) {
    // 输入法拼写途中的回车是「确认候选字」，不是执行命令
    if (e.isComposing || this._composing || e.keyCode === 229) return;
    const n = this._els.length;
    if (e.key === "ArrowDown" && n) {
      e.preventDefault();
      this._setActive((this._active + 1) % n, true);
    } else if (e.key === "ArrowUp" && n) {
      e.preventDefault();
      this._setActive((this._active - 1 + n) % n, true);
    } else if (e.key === "Home" && n && !this._input.value) {
      e.preventDefault();
      this._setActive(0, true);
    } else if (e.key === "End" && n && !this._input.value) {
      e.preventDefault();
      this._setActive(n - 1, true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      this._run();
    } else if (e.key === "Escape") {
      if (this._input.value) {
        e.preventDefault();
        e.stopPropagation();
        this.query = "";
      } else if (this._isModal && this.open) {
        e.preventDefault();
        e.stopPropagation();
        this.hide();
      }
    }
  }
}

if (!customElements.get("dp-command-palette")) {
  customElements.define("dp-command-palette", DpCommandPalette);
}
