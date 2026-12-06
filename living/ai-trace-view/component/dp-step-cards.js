// dp-step-cards.js — 零依赖原生自定义组件（AI 步骤结果手风琴卡）
// 每一步是一行标题 + 可折叠结果卡；按时间表播放时，新卡展开与旧卡收起在同一帧沿同一条曲线过渡，
// 保持视口总高度平稳。任意时刻点击或键盘操作都可接管并手动开合。
//
// 属性：
//   variant:        "card" | "minimal"          （默认 card；minimal 为极简无框）
//   density:        "comfortable" | "compact"   （默认 comfortable）
//   theme:          "light" | "dark"            （默认 light）
//   fold-duration:  高度过渡时长，默认 550ms    （同步 --fold-dur）
//   keep:           同时展开上限，默认 2
//   speed:          自动播放倍速，默认 1
//   loop:           自动循环演示（布尔属性）
//   reduced-motion: 减弱动效（布尔属性）
//
// JS 属性：steps（数组，也可通过子级 <script type="application/json"> 传入）
// 方法：replay()、toggle(index, force?)、expandAll()、collapseAll()
// 事件：dp-step-toggle（detail: { index, open, step }）

const DEFAULT_SOURCE_ICONS = {
  chat: {
    color: "#6a87b5",
    svg: '<path d="M3.3 3.3h5.4a.8.8 0 0 1 .8.8v3a.8.8 0 0 1-.8.8H5.6L4.1 9.2V7.9h-.8a.8.8 0 0 1-.8-.8v-3a.8.8 0 0 1 .8-.8z" fill="#fff"/>',
  },
  notes: {
    color: "#84a065",
    svg: '<path d="M3.6 4h4.8M3.6 6h4.8M3.6 8h2.8" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>',
  },
  mail: {
    color: "#c9725f",
    svg: '<rect x="2.7" y="3.5" width="6.6" height="5" rx=".9" fill="none" stroke="#fff" stroke-width="1"/><path d="m3 4 3 2.3L9 4" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>',
  },
  code: {
    color: "var(--_ic-code)",
    svg: '<g fill="none" stroke="#fff" stroke-width="1"><circle cx="4.3" cy="3.6" r=".9"/><circle cx="4.3" cy="8.4" r=".9"/><circle cx="7.8" cy="5.2" r=".9"/><path d="M4.3 4.5v3M7.8 6.1c0 1-1 1.4-2.6 1.7"/></g>',
  },
  issue: {
    color: "#8a78c0",
    svg: '<circle cx="6" cy="6" r="3" fill="none" stroke="#fff" stroke-width="1"/><path d="m4.7 6 .9.9 1.7-1.8" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  doc: {
    color: "#5f8c8a",
    svg: '<path d="M3.7 2.8h3.3l1.7 1.7v4.7H3.7ZM4.9 5.9h2.4M4.9 7.5h1.8" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
};

const KIND_ICONS = {
  search:
    '<svg class="si" viewBox="0 0 12 12" aria-hidden="true"><circle cx="5.2" cy="5.2" r="3.6"/><path d="m8 8 2.8 2.8"/></svg>',
  read:
    '<svg class="si" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8h4l2 2v6.4H3ZM4.8 6h2.6M4.8 8h2.6"/></svg>',
};

const CARET_SVG =
  '<svg class="car" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';

const STYLE = `
:host {
  display: block;
  min-width: 0;
  --_fold-dur: var(--fold-dur, 550ms);
  --_fold-ease: var(--fold-ease, cubic-bezier(0.3, 0.8, 0.3, 1));
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_preview: var(--dp-muted, #666560);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.085));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --_wash-active: color-mix(in srgb, var(--dp-ink, #17181a) 7.5%, transparent);
  --_chip-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.042));
  --_chip-border: var(--dp-line, rgba(23, 24, 26, 0.07));
  --_rc-bg: var(--dp-surface-subtle, #f7f7f6);
  --_rc-shadow: 0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.08)), 0 2px 6px -2px rgba(23, 24, 26, 0.06);
  --_divider: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_av-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_av-ink: var(--dp-ink-2, #5c5b57);
  --_dot: var(--dp-accent, #2558e8);
  --_focus: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 12px);
  --_chip-radius: min(var(--dp-radius, 6px), 8px);
  --_ic-code: #2f3033;

  --_line-h: 28px;
  --_it-one-h: 32px;
  --_it-two-h: 52px;
  --_it-px: 12px;
  --_it-py: 8px;
  --_rc-mt: 4px;
  --_rc-mb: 12px;
  --_more-h: 28px;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #d0d0ca);
  --_muted: var(--dp-muted, #8b8b85);
  --_preview: var(--dp-muted, #a5a59f);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_wash-active: rgba(255, 255, 255, 0.11);
  --_chip-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_chip-border: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_rc-bg: var(--dp-surface-subtle, #25262b);
  --_rc-shadow: 0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.10)), 0 3px 10px -3px rgba(0, 0, 0, 0.42);
  --_divider: var(--dp-line, rgba(255, 255, 255, 0.08));
  --_av-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.10));
  --_av-ink: var(--dp-ink-2, #c8c8c2);
  --_dot: var(--dp-accent, #5b8cff);
  --_focus: var(--dp-accent, #5b8cff);
  --_ic-code: #4d515c;
}

:host([density="compact"]) {
  --_line-h: 26px;
  --_it-one-h: 28px;
  --_it-two-h: 44px;
  --_it-px: 10px;
  --_it-py: 6px;
  --_rc-mt: 2px;
  --_rc-mb: 8px;
  --_more-h: 24px;
}

* { box-sizing: border-box; }

.list {
  position: relative;
  padding-left: 20px;
  background: var(--_surface);
  border-radius: var(--_radius);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 13px;
  line-height: 1.4;
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

/* 左侧竖向引导线 */
.list::before {
  content: "";
  position: absolute;
  left: 8px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: var(--_hair);
}

.step {
  height: 0;
  opacity: 0;
  overflow: clip;
  transition: height var(--_fold-dur) var(--_fold-ease), opacity 400ms ease;
}

.step.in {
  opacity: 1;
}

.line {
  appearance: none;
  border: 0;
  margin: 0;
  background: transparent;
  display: flex;
  align-items: center;
  width: 100%;
  height: var(--_line-h);
  padding: 0 4px;
  border-radius: 8px;
  white-space: nowrap;
  font-family: inherit;
  font-weight: 400;
  font-size: 13px;
  line-height: 1;
  color: var(--_muted);
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .line:hover {
    background: var(--_wash);
  }
}
.line:active {
  background: var(--_wash-active);
}
.line:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: -2px;
}

.si {
  width: 12px;
  height: 12px;
  margin-right: 8px;
  flex: none;
  stroke: var(--_muted);
  fill: none;
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.v {
  color: var(--_ink-2);
  flex: none;
}

.tail {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 6px 0 4px;
  margin: 0 4px;
  flex: none;
  border-radius: var(--_chip-radius);
  background: var(--_chip-bg);
  box-shadow: inset 0 0 0 0.5px var(--_chip-border);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}

.src {
  width: 12px;
  height: 12px;
  flex: none;
  display: block;
}

.car {
  width: 12px;
  height: 12px;
  margin-left: 4px;
  flex: none;
  stroke: var(--_muted);
  fill: none;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 280ms var(--_ease-out);
}

.step.open .car {
  transform: rotate(90deg);
}

/* 核心折叠外壳：与 .step 共用同一曲线与时长 */
.wrap {
  height: 0;
  overflow: clip;
  transition: height var(--_fold-dur) var(--_fold-ease);
}

.rc {
  margin: var(--_rc-mt) 0 var(--_rc-mb) 20px;
  border-radius: var(--_radius);
  background: var(--_rc-bg);
  box-shadow: var(--_rc-shadow);
  overflow: hidden;
}

/* 极简无框变体：去掉外框底色与投影，改用细左线对齐条目 */
:host([variant="minimal"]) .rc {
  margin: var(--_rc-mt) 0 var(--_rc-mb) 10px;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  border-left: 1px solid var(--_hair);
  padding-left: 4px;
}

.it {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  column-gap: 8px;
  align-items: center;
  min-height: var(--_it-one-h);
  padding: 0 var(--_it-px);
  transition: background-color 120ms ease;
}

.it + .it,
.more {
  box-shadow: inset 0 0.5px 0 var(--_divider);
}

:host([variant="minimal"]) .it {
  border-radius: 8px;
  padding: 0 8px;
}

:host([variant="minimal"]) .it + .it,
:host([variant="minimal"]) .more {
  box-shadow: inset 0 0.5px 0 var(--_divider);
}

@media (hover: hover) and (pointer: fine) {
  :host([variant="minimal"]) .it:hover {
    background: var(--_wash);
  }
}

.it.two {
  align-items: start;
  padding-top: var(--_it-py);
  padding-bottom: var(--_it-py);
  min-height: var(--_it-two-h);
}

.nm {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
  white-space: nowrap;
}

.nm b {
  font-weight: 550;
  letter-spacing: -0.01em;
  color: var(--_ink);
  overflow: hidden;
  text-overflow: ellipsis;
}

.nm span {
  color: var(--_muted);
  font-size: 12px;
  flex: none;
}

.tm {
  color: var(--_muted);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.tx {
  grid-column: 2 / 4;
  margin-top: 2px;
  font-size: 12px;
  line-height: 16px;
  color: var(--_preview);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.av {
  width: 20px;
  height: 20px;
  border-radius: var(--_chip-radius);
  background: var(--_av-bg);
  color: var(--_av-ink);
  font-size: 12px;
  font-weight: 500;
  display: grid;
  place-items: center;
  margin-top: -1px;
}

.it:not(.two) .av,
.it:not(.two) .gl {
  margin-top: 0;
}

.gl {
  width: 20px;
  height: 18px;
  display: grid;
  place-items: center;
  margin-top: 1px;
}

.gl svg {
  width: 12px;
  height: 12px;
  display: block;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--_dot);
}

.more {
  height: var(--_more-h);
  line-height: var(--_more-h);
  padding: 0 var(--_it-px);
  color: var(--_muted);
  font-size: 12px;
}

:host([variant="minimal"]) .more {
  padding: 0 8px;
}

:host([reduced-motion]) .step,
:host([reduced-motion]) .wrap,
:host([reduced-motion]) .car {
  transition: opacity 180ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .step,
  .wrap,
  .car {
    transition: opacity 180ms ease;
  }
}
`;

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function makeSourceIcon(source, icons = DEFAULT_SOURCE_ICONS) {
  const key = typeof source === "string" ? source : source?.icon || source?.key || "";
  const preset = icons[key] || DEFAULT_SOURCE_ICONS[key];
  const color = (typeof source === "object" && source?.color) || preset?.color || "#6a87b5";
  const inner =
    (typeof source === "object" && source?.svg) ||
    preset?.svg ||
    '<circle cx="6" cy="6" r="2.5" fill="#fff"/>';
  const wrap = document.createElement("span");
  wrap.innerHTML = `<svg class="src" viewBox="0 0 12 12" aria-hidden="true"><rect width="12" height="12" rx="3" fill="${color}"/>${inner}</svg>`;
  return wrap.firstElementChild;
}

function makeLead(lead) {
  if (!lead) return createEl("span", "gl");
  if (lead.type === "avatar") {
    return createEl("span", "av", lead.text || "");
  }
  const gl = createEl("span", "gl");
  if (lead.type === "dot") {
    const dot = createEl("span", "dot");
    if (lead.color) dot.style.background = lead.color;
    gl.append(dot);
  } else if (lead.type === "pr") {
    const c = lead.color || "#7d6bcf";
    gl.innerHTML = `<svg viewBox="0 0 12 12" fill="none" stroke="${c}" stroke-width="1.15" stroke-linecap="round" aria-hidden="true"><circle cx="3" cy="2.5" r="1.2"/><circle cx="3" cy="9.5" r="1.2"/><circle cx="9" cy="6" r="1.2"/><path d="M3 3.7v4.6M4.2 6h3.6"/></svg>`;
  } else if (lead.type === "icon") {
    gl.append(makeSourceIcon(lead.icon || lead));
  }
  return gl;
}

export class DpStepCards extends HTMLElement {
  static registerSourceIcons(map) {
    if (map && typeof map === "object") Object.assign(DEFAULT_SOURCE_ICONS, map);
  }
  static observedAttributes = [
    "variant",
    "density",
    "theme",
    "fold-duration",
    "keep",
    "speed",
    "loop",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._steps = [];
    this._sourceIcons = null;
    this._nodes = [];
    this._keep = 2;
    this._speed = 1;
    this._allClose = 8500;
    this._loopEnd = 13000;
    this._manual = false;
    this._t = 0;
    this._last = 0;
    this._raf = 0;
    this._ro = null;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLE}</style><div class="list" part="list" role="list"></div>`;
    this._list = root.querySelector(".list");
  }

  get sourceIcons() {
    return this._sourceIcons ? { ...DEFAULT_SOURCE_ICONS, ...this._sourceIcons } : { ...DEFAULT_SOURCE_ICONS };
  }
  set sourceIcons(map) {
    this._sourceIcons = map && typeof map === "object" ? { ...map } : null;
  }

  get steps() {
    return this._steps;
  }
  set steps(list) {
    this._steps = Array.isArray(list) ? list : [];
    this._build();
    if (this.isConnected && this._steps.length) this.replay();
  }

  get keep() {
    return this._keep;
  }
  set keep(v) {
    const n = Math.max(1, Math.round(Number(v) || 2));
    this._keep = n;
    this.setAttribute("keep", String(n));
  }

  get speed() {
    return this._speed;
  }
  set speed(v) {
    const n = Math.max(0.1, Number(v) || 1);
    this._speed = n;
    this.setAttribute("speed", String(n));
  }

  get manual() {
    return this._manual;
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._steps.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (Array.isArray(data.steps)) this._steps = data.steps;
        if (typeof data.allClose === "number") this._allClose = data.allClose;
        if (typeof data.loopEnd === "number") this._loopEnd = data.loopEnd;
      } catch {}
    }

    this._syncProps();
    this._build();

    if (typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver(() => this._remeasure());
      this._ro.observe(this._list);
    }

    if (this._steps.length) this.replay();
    document.fonts?.ready?.then(() => this._remeasure());
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
    if (name === "variant" || name === "density") {
      requestAnimationFrame(() => this._remeasure());
    }
  }

  _syncProps() {
    const dur = this.getAttribute("fold-duration");
    if (dur !== null && dur !== "") {
      this.style.setProperty("--fold-dur", /^\d+(\.\d+)?$/.test(dur) ? `${dur}ms` : dur);
    } else {
      this.style.removeProperty("--fold-dur");
    }

    const keepAttr = this.getAttribute("keep");
    if (keepAttr !== null && keepAttr !== "") {
      const n = Math.max(1, Math.round(parseFloat(keepAttr) || 2));
      this._keep = n;
    } else {
      this._keep = 2;
    }

    const speedAttr = this.getAttribute("speed");
    if (speedAttr !== null && speedAttr !== "") {
      const s = parseFloat(speedAttr);
      this._speed = Number.isFinite(s) && s > 0 ? s : 1;
    } else {
      this._speed = 1;
    }
  }

  _build() {
    this._list.replaceChildren();
    this._nodes = this._steps.map((step, i) => {
      const stepEl = createEl("div", "step");
      stepEl.setAttribute("role", "listitem");
      stepEl.setAttribute("part", "step");

      const btn = createEl("button", "line");
      btn.type = "button";
      btn.setAttribute("part", "header");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", `panel-${i}`);

      const kindSvg = KIND_ICONS[step.kind] || KIND_ICONS.read;
      const iconHolder = document.createElement("span");
      iconHolder.innerHTML = kindSvg;
      btn.append(iconHolder.firstElementChild);

      if (step.verb) btn.append(createEl("span", "v", step.verb));

      if (step.source) {
        const icons = this.sourceIcons;
        const key = typeof step.source === "string" ? step.source : step.source.icon || "";
        const preset = icons[key] || DEFAULT_SOURCE_ICONS[key];
        const label =
          (typeof step.source === "object" && step.source.label) || preset?.label || String(step.source);
        const chip = createEl("span", "chip");
        chip.append(makeSourceIcon(step.source, icons), document.createTextNode(label));
        btn.append(chip);
      }

      if (step.tail) btn.append(createEl("span", "tail", step.tail));

      const caretHolder = document.createElement("span");
      caretHolder.innerHTML = CARET_SVG;
      btn.append(caretHolder.firstElementChild);

      const wrap = createEl("div", "wrap");
      wrap.id = `panel-${i}`;
      wrap.setAttribute("role", "region");
      wrap.setAttribute("part", "panel");
      const srcName =
        (typeof step.source === "object" && step.source?.label) ||
        this.sourceIcons[step.source]?.label ||
        `步骤 ${i + 1}`;
      wrap.setAttribute("aria-label", `${srcName}的结果`);
      wrap.inert = true;

      const rc = createEl("div", "rc");
      rc.setAttribute("part", "card");

      const items = Array.isArray(step.items) ? step.items : [];
      items.forEach((item) => {
        const hasPreview = Boolean(item.preview);
        const row = createEl("div", hasPreview ? "it two" : "it");
        row.append(makeLead(item.lead));

        const nm = createEl("div", "nm");
        nm.append(createEl("b", "", item.title || ""));
        if (item.meta) nm.append(createEl("span", "", item.meta));
        row.append(nm);

        row.append(createEl("span", "tm", item.time || ""));
        if (hasPreview) row.append(createEl("div", "tx", item.preview));
        rc.append(row);
      });

      if (step.more) {
        rc.append(createEl("div", "more", step.more));
      }

      wrap.append(rc);
      stepEl.append(btn, wrap);
      this._list.append(stepEl);

      const node = {
        index: i,
        step,
        el: stepEl,
        line: btn,
        wrap,
        rc,
        vis: false,
        isOpen: false,
      };

      btn.addEventListener("click", () => {
        this._enterManual();
        this.toggle(i);
      });

      btn.addEventListener("keydown", (e) => {
        const visible = this._nodes.filter((n) => n.vis);
        const pos = visible.indexOf(node);
        if (pos < 0) return;
        let next = null;
        if (e.key === "ArrowDown") next = visible[(pos + 1) % visible.length];
        else if (e.key === "ArrowUp") next = visible[(pos - 1 + visible.length) % visible.length];
        else if (e.key === "Home") next = visible[0];
        else if (e.key === "End") next = visible[visible.length - 1];
        if (next) {
          e.preventDefault();
          next.line.focus();
        }
      });

      return node;
    });
  }

  _cardHeight(node) {
    const cs = getComputedStyle(node.rc);
    const mt = parseFloat(cs.marginTop) || 0;
    const mb = parseFloat(cs.marginBottom) || 0;
    const h = Math.max(node.rc.offsetHeight, Math.ceil(node.rc.getBoundingClientRect().height));
    return h + mt + mb + 2;
  }

  _apply(node) {
    const lineH = node.line.offsetHeight || 28;
    const h = node.isOpen ? this._cardHeight(node) : 0;
    node.wrap.style.height = `${h}px`;
    node.el.style.height = `${node.vis ? lineH + h : 0}px`;
    node.el.classList.toggle("in", node.vis);
    node.el.classList.toggle("open", node.isOpen);
    node.line.setAttribute("aria-expanded", String(node.isOpen));
    node.wrap.inert = !node.isOpen;
    node.line.tabIndex = node.vis ? 0 : -1;
  }

  _remeasure() {
    this._nodes.forEach((n) => {
      if (n.vis) this._apply(n);
    });
  }

  _enterManual() {
    this._manual = true;
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._nodes.forEach((n) => {
      if (!n.vis) {
        n.vis = true;
        this._apply(n);
      }
    });
  }

  toggle(index, force) {
    const node = this._nodes[index];
    if (!node) return;
    if (!node.vis) node.vis = true;
    const nextOpen = typeof force === "boolean" ? force : !node.isOpen;
    node.isOpen = nextOpen;
    this._apply(node);
    this.dispatchEvent(
      new CustomEvent("dp-step-toggle", {
        bubbles: true,
        composed: true,
        detail: { index, open: nextOpen, step: node.step },
      })
    );
  }

  expandAll() {
    this._enterManual();
    this._nodes.forEach((n) => {
      n.vis = true;
      n.isOpen = true;
      this._apply(n);
    });
  }

  collapseAll() {
    this._enterManual();
    this._nodes.forEach((n) => {
      n.vis = true;
      n.isOpen = false;
      this._apply(n);
    });
  }

  _renderTimeline(tMs) {
    const timings = this._nodes.map((n, i) => ({
      at: typeof n.step.at === "number" ? n.step.at : 550 + i * 1500,
      openAt: typeof n.step.openAt === "number" ? n.step.openAt : 900 + i * 1500,
    }));

    this._nodes.forEach((n, i) => {
      const next = timings[i + this._keep];
      const closeAt = Math.min(next ? next.openAt : this._allClose, this._allClose);
      const vis = tMs >= timings[i].at;
      const open = tMs >= timings[i].openAt && tMs < closeAt;
      if (vis !== n.vis || open !== n.isOpen) {
        n.vis = vis;
        n.isOpen = open;
        this._apply(n);
      }
    });
  }

  replay() {
    cancelAnimationFrame(this._raf);
    this._manual = false;
    this._nodes.forEach((n) => {
      n.vis = false;
      n.isOpen = false;
      this._apply(n);
    });
    if (!this._nodes.length) return;

    this._t = -200;
    this._last = performance.now();

    const loop = (now) => {
      if (this._manual) return;
      this._t += (now - this._last) * this._speed;
      this._last = now;
      if (this._t > this._loopEnd) {
        if (this.hasAttribute("loop")) {
          this._t = 0;
        } else {
          this._renderTimeline(this._loopEnd);
          return;
        }
      }
      this._renderTimeline(this._t);
      this._raf = requestAnimationFrame(loop);
    };

    this._raf = requestAnimationFrame(loop);
  }
}

if (!customElements.get("dp-step-cards")) {
  customElements.define("dp-step-cards", DpStepCards);
}
