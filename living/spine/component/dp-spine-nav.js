// dp-spine-nav.js — 零依赖原生自定义组件（脊柱侧栏导航）
// 父项不对称弹簧展开（300ms 弹簧展开 / 100ms 利落收起）；
// 悬停或聚焦子项时左侧脊柱条按行分档弹簧升高，离开时冻结当前高度再淡出不跳变；
// 选中项发光圆点首次直接落位、切换时平滑滑移；可配极短 Web Audio 正弦微音效。
//
// 属性：
//   items:           导航树 JSON 数组 [{ id, label, icon?, count?, expanded?, children?: [...] }]
//   value:           当前选中项 id
//   brand:           顶栏品牌名（可选）
//   logo:            顶栏图标 SVG 字符串（可选）
//   action-label:    顶栏右上角「+」按钮无障碍标签（可选，不传则不显示按钮）
//   accent:          "blue" | "emerald" | "amber"  （默认 blue）
//   theme:           "light" | "dark"              （默认 light）
//   spring-duration: 弹簧展开与脊柱时长，默认 300ms（同步 --sp-spring）
//   dot-duration:    光点滑动时长，默认 200ms      （同步 --sp-dot）
//   sound:           是否启用微音效（布尔属性，默认不开启；设置 sound 或 sound="true" 开启）
//   reduced-motion:  减弱动效（布尔属性；声音不算动效，照常响应）
//
// 方法：select(id, opts)、toggleGroup(id, open, opts)、replay()
// 事件：
//   dp-nav-select  detail: { id, item, parentId }
//   dp-nav-toggle  detail: { id, expanded }
//   dp-nav-action  detail: { label }

const PATCH = {
  pop: { f0: 400, f1: 200, attack: 0, decay: 0.04, gain: 0.1 },
  tap: { f0: 1200, f1: 1200, attack: 0, decay: 0.012, gain: 0.08 },
  swoosh: { f0: 600, f1: 1400, attack: 0.005, decay: 0.04, gain: 0.05 },
};

const ROW = 37; // 行高 36px + 间距 1px：脊柱三档 10 / 47 / 84px，光点 0 / 37 / 74px

let sharedAudioCtx = null;
let hasUserGesture = false;
let gestureBound = false;

function ensureGestureListener() {
  if (gestureBound || typeof window === "undefined") return;
  gestureBound = true;
  const mark = () => {
    hasUserGesture = true;
  };
  window.addEventListener("pointerdown", mark, { capture: true, passive: true });
  window.addEventListener("keydown", mark, { capture: true, passive: true });
}

function playTone(name) {
  if (!hasUserGesture || typeof window === "undefined") return;
  const p = PATCH[name];
  if (!p) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx({ latencyHint: "interactive" });
    if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume();
    const t = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const g = sharedAudioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(p.f0, t);
    if (p.f1 !== p.f0) {
      osc.frequency.exponentialRampToValueAtTime(p.f1, t + p.attack + p.decay);
    }
    if (p.attack > 0) {
      g.gain.setValueAtTime(1e-4, t);
      g.gain.linearRampToValueAtTime(p.gain, t + p.attack);
    } else {
      g.gain.setValueAtTime(p.gain, t);
    }
    g.gain.setTargetAtTime(1e-4, t + p.attack, p.decay / 3);
    osc.connect(g).connect(sharedAudioCtx.destination);
    osc.start(t);
    osc.stop(t + p.attack + p.decay + 0.1);
  } catch {}
}

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 272px;
  --_spring: var(--sp-spring, 300ms);
  --_dot: var(--sp-dot, 200ms);
  --_ease: cubic-bezier(0.4, 0, 0.2, 1);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_springy: linear(
    0, 0.0018, 0.007 1.16%, 0.0264 2.32%, 0.065, 0.1161 5.23%, 0.2294 7.84%,
    0.6219 15.97%, 0.7307 18.58%, 0.8142, 0.8845 23.23%, 0.9479, 0.9955 28.45%,
    1.0159, 1.0323 31.35%, 1.0492, 1.0602 35.42%, 1.0666 37.74%, 1.0679 40.35%,
    1.0651 42.68%, 1.059 45.29%, 1.028 54.87%, 1.0158 59.22%, 1.0071,
    1.0011 67.35%, 0.997 72.29%, 0.9954 78.1%, 0.9991 99.87%
  );

  /* 浅色默认编辑风侧栏 */
  --_surface: var(--dp-surface, #ffffff);
  --_ink: var(--dp-ink, #17181a);
  --_low: var(--dp-muted, #6e737e);
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.055));
  --_bar: var(--dp-line, rgba(23, 24, 26, 0.09));
  --_bullet: color-mix(in srgb, var(--dp-ink, #17181a) 22%, transparent);
  --_plus-bg: var(--dp-surface-subtle, #f4f4f2);
  --_plus-hover: color-mix(in srgb, var(--dp-ink, #17181a) 9%, var(--dp-surface, #ffffff));
  --_plus-shadow:
    0 0 0 1px var(--dp-line, rgba(23, 24, 26, 0.10)),
    0 2px 4px rgba(23, 24, 26, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    inset 0 -1.5px 0 rgba(23, 24, 26, 0.06);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);

  /* 默认钴蓝强调色（浅色） */
  --_accent: var(--dp-accent, #2558e8);
  --_accent-bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_accent-glow: color-mix(in srgb, var(--dp-accent, #2558e8) 55%, transparent);
  --_accent-count: color-mix(in srgb, var(--dp-accent, #2558e8) 80%, transparent);
}

:host([accent="emerald"]) {
  --_accent: #23704f;
  --_accent-bg: rgba(35, 112, 79, 0.10);
  --_accent-glow: rgba(35, 112, 79, 0.52);
  --_accent-count: rgba(35, 112, 79, 0.82);
}

:host([accent="amber"]) {
  --_accent: #b96b12;
  --_accent-bg: rgba(185, 107, 18, 0.11);
  --_accent-glow: rgba(185, 107, 18, 0.52);
  --_accent-count: rgba(185, 107, 18, 0.82);
}

/* 深色侧栏 */
:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_ink: var(--dp-ink, #f2f2f0);
  --_low: var(--dp-muted, #818794);
  --_wash: var(--dp-surface-subtle, rgba(248, 248, 250, 0.07));
  --_bar: var(--dp-line, rgba(248, 248, 250, 0.11));
  --_bullet: color-mix(in srgb, var(--dp-ink, #f2f2f0) 22%, transparent);
  --_plus-bg: var(--dp-surface-subtle, #2f3137);
  --_plus-hover: #383a42;
  --_plus-shadow:
    0 0 0 1px rgba(15, 15, 15, 0.35),
    0 7px 4px rgba(0, 0, 0, 0.08),
    0 3px 3px rgba(0, 0, 0, 0.14),
    0 1px 2px rgba(0, 0, 0, 0.16),
    inset 0 0 2px rgba(255, 255, 255, 0.08),
    inset 0 -2px 0 rgba(0, 0, 0, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.10);
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.58);

  --_accent: var(--dp-accent, #5b8cff);
  --_accent-bg: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --_accent-glow: color-mix(in srgb, var(--dp-accent, #5b8cff) 85%, transparent);
  --_accent-count: color-mix(in srgb, var(--dp-accent, #5b8cff) 82%, transparent);
}

:host([theme="dark"][accent="emerald"]) {
  --_accent: #58b989;
  --_accent-bg: rgba(88, 185, 137, 0.16);
  --_accent-glow: rgba(88, 185, 137, 0.80);
  --_accent-count: rgba(88, 185, 137, 0.82);
}

:host([theme="dark"][accent="amber"]) {
  --_accent: #e89b3c;
  --_accent-bg: rgba(232, 155, 60, 0.16);
  --_accent-glow: rgba(232, 155, 60, 0.80);
  --_accent-count: rgba(232, 155, 60, 0.82);
}

* { box-sizing: border-box; }

.side {
  width: 100%;
  padding: 16px 12px 14px;
  border-radius: var(--sp-radius, var(--dp-radius, 20px));
  background: var(--_surface);
  color: var(--_ink);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  box-shadow: var(--sp-shadow, var(--_card-shadow));
  -webkit-font-smoothing: antialiased;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

button {
  border: 0;
  background: none;
  color: inherit;
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  cursor: pointer;
  text-align: left;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 16px;
}
.head[hidden] {
  display: none;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.logo {
  width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  flex: none;
}
.logo:empty {
  display: none;
}
.logo svg {
  width: 24px;
  height: 24px;
  display: block;
}

.plus {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  color: var(--_ink);
  background: var(--_plus-bg);
  border-radius: 10px;
  box-shadow: var(--_plus-shadow);
  transition: background-color 120ms var(--_ease-out), transform 120ms var(--_ease-out);
}
.plus[hidden] {
  display: none;
}
.plus svg {
  width: 12px;
  height: 12px;
  display: block;
}

.item,
.subitem {
  width: 100%;
  height: 36px;
  display: flex;
  align-items: center;
  border-radius: 12px;
  user-select: none;
  -webkit-user-select: none;
  transition: background-color 120ms var(--_ease-out), color 120ms var(--_ease-out), transform 120ms var(--_ease-out);
}
.item {
  padding: 0 12px;
  gap: 10px;
}
.subitem {
  padding: 0 14px 0 18px;
  gap: 16px;
}

@media (hover: hover) and (pointer: fine) {
  .plus:hover {
    background: var(--_plus-hover);
  }
  .item:hover,
  .subitem:hover {
    background: var(--_wash);
  }
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .plus:active {
    transform: scale(0.94);
  }
  :host(:not([reduced-motion])) .item:active,
  :host(:not([reduced-motion])) .subitem:active {
    transform: scale(0.98);
  }
}

.item[data-current],
.subitem[data-current] {
  background: var(--_accent-bg);
  color: var(--_accent);
}

.ico {
  width: 18px;
  height: 18px;
  color: var(--_low);
  flex: none;
  display: inline-grid;
  place-items: center;
}
.ico svg {
  width: 18px;
  height: 18px;
  display: block;
}
.item[data-current] .ico {
  color: var(--_accent);
}

.bullet {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--_bullet);
  flex: none;
}

.count {
  margin-left: auto;
  color: var(--_low);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.subitem[data-current] .count,
.item[data-current] .count {
  color: var(--_accent-count);
}

/* 不对称手风琴：展开走弹簧，收起直给 */
.chev {
  width: 16px;
  height: 16px;
  margin-left: auto;
  color: var(--_low);
  flex: none;
  rotate: -90deg;
  transition: rotate 200ms var(--_ease);
}
[aria-expanded="true"] .chev {
  rotate: 0deg;
  transition: rotate var(--_spring) var(--_springy);
}

.subnav {
  interpolate-size: allow-keywords;
  visibility: hidden;
  height: 0;
  overflow: hidden;
  position: relative;
  transition: height 100ms var(--_ease), visibility 0s 100ms;
}
[aria-expanded="true"] + .subnav {
  visibility: visible;
  height: var(--_open-h, auto);
  transition: height var(--_spring) var(--_springy), visibility 0s;
}

/* 脊柱条：直接过渡 height，跨浏览器 Shadow DOM 一致支持弹簧回弹 */
.bar {
  width: 10px;
  min-height: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--_bar);
  position: absolute;
  left: 16px;
  top: 14px;
  pointer-events: none;
  opacity: 0;
  transition: height 100ms var(--_ease), opacity 100ms var(--_ease);
}
.bar[data-visible] {
  opacity: 1;
}
.bar[data-visible]:not([data-instant]) {
  transition: height var(--_spring) var(--_springy), opacity 200ms var(--_ease);
}

/* 选中发光圆点：首次出现直接落位，已显示时平滑滑移 */
.dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--_accent);
  box-shadow: 0 0 10px var(--_accent-glow), inset 0 1px rgba(255, 255, 255, 0.30);
  position: absolute;
  left: 18px;
  top: 16px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 200ms var(--_ease);
}
.dot[data-visible] {
  opacity: 1;
}
.dot[data-visible]:not([data-instant]) {
  transition: translate var(--_dot) var(--_ease), opacity 200ms var(--_ease);
}

:host([reduced-motion]) *,
:host([reduced-motion]) .side {
  transition-duration: 0s !important;
  transition-delay: 0s !important;
}
@media (prefers-reduced-motion: reduce) {
  *, .side {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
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

function freezeProp(el, prop) {
  if (!el || typeof el.getAnimations !== "function") return;
  el.getAnimations().forEach((a) => {
    if (a.transitionProperty === prop) {
      try {
        a.commitStyles();
      } catch {}
      a.cancel();
    }
  });
}

const CHEV_SVG =
  '<svg class="chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10.75 7L8 9.75L5.25 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export class DpSpineNav extends HTMLElement {
  static observedAttributes = [
    "items",
    "value",
    "brand",
    "logo",
    "action-label",
    "accent",
    "theme",
    "spring-duration",
    "dot-duration",
    "sound",
    "reduced-motion",
  ];

  constructor() {
    super();
    ensureGestureListener();
    this._items = [];
    this._groups = new Map();
    this._replayTimer = 0;

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <aside class="side" part="sidebar">
        <header class="head" part="header" hidden>
          <span class="brand" part="brand">
            <span class="logo" aria-hidden="true"></span>
            <span class="brand-text"></span>
          </span>
          <button class="plus" part="action" type="button" hidden>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                <path d="M10.75 6H1.25M6 10.75V1.25"/>
              </g>
            </svg>
          </button>
        </header>
        <nav part="nav" aria-label="侧栏导航">
          <ul class="root-list"></ul>
        </nav>
      </aside>
    `;

    this._head = root.querySelector(".head");
    this._logoEl = root.querySelector(".logo");
    this._brandText = root.querySelector(".brand-text");
    this._plusBtn = root.querySelector(".plus");
    this._nav = root.querySelector("nav");
    this._rootList = root.querySelector(".root-list");

    this._plusBtn.addEventListener("click", () => {
      if (this.sound) playTone("swoosh");
      this.dispatchEvent(
        new CustomEvent("dp-nav-action", {
          bubbles: true,
          composed: true,
          detail: { label: this.getAttribute("action-label") || "" },
        })
      );
    });

    this._nav.addEventListener("keydown", (e) => this._handleKeydown(e));
  }

  get items() {
    return this._items;
  }
  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this._render();
  }

  get value() {
    return this.getAttribute("value") || "";
  }
  set value(id) {
    this.select(id, { silent: true });
  }

  get sound() {
    return this.hasAttribute("sound") && this.getAttribute("sound") !== "false";
  }
  set sound(v) {
    if (v) this.setAttribute("sound", "true");
    else this.removeAttribute("sound");
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._items.length) {
      try {
        const parsed = JSON.parse(script.textContent);
        if (Array.isArray(parsed)) this._items = parsed;
      } catch {}
    }
    this._syncHeader();
    this._syncProps();
    this._render();
  }

  disconnectedCallback() {
    clearTimeout(this._replayTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "items" && newVal) {
      try {
        this._items = JSON.parse(newVal);
      } catch {}
      if (this.isConnected) this._render();
      return;
    }
    if (name === "brand" || name === "logo" || name === "action-label") {
      this._syncHeader();
      return;
    }
    if (name === "spring-duration" || name === "dot-duration") {
      this._syncProps();
      return;
    }
    if (name === "value" && this.isConnected) {
      this._syncCurrent(newVal);
    }
  }

  _syncHeader() {
    const brand = this.getAttribute("brand") || "";
    const logo = this.getAttribute("logo") || "";
    const actionLabel = this.getAttribute("action-label") || "";

    this._brandText.textContent = brand;
    this._logoEl.replaceChildren();
    if (logo) {
      const svg = parseSvgSafe(logo);
      if (svg) this._logoEl.append(svg);
    }

    if (actionLabel) {
      this._plusBtn.hidden = false;
      this._plusBtn.setAttribute("aria-label", actionLabel);
    } else {
      this._plusBtn.hidden = true;
    }

    this._head.hidden = !brand && !logo && !actionLabel;
    if (brand) this._nav.setAttribute("aria-label", `${brand}导航`);
  }

  _syncProps() {
    const map = [
      ["spring-duration", "--sp-spring", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["dot-duration", "--sp-dot", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }

  _render() {
    this._rootList.replaceChildren();
    this._groups.clear();

    const currentVal = this.getAttribute("value") || "";

    this._items.forEach((entry, idx) => {
      const li = document.createElement("li");
      const id = String(entry.id ?? idx);
      const hasChildren = Array.isArray(entry.children) && entry.children.length > 0;

      if (!hasChildren) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "item";
        btn.part.add("item");
        btn.dataset.id = id;
        if (id === currentVal) btn.setAttribute("data-current", "");

        if (entry.icon) {
          const ico = document.createElement("span");
          ico.className = "ico";
          const svg = parseSvgSafe(entry.icon);
          if (svg) ico.append(svg);
          btn.append(ico);
        }

        const lab = document.createElement("span");
        lab.textContent = entry.label ?? "";
        btn.append(lab);

        if (entry.count !== undefined && entry.count !== null && entry.count !== "") {
          const cnt = document.createElement("span");
          cnt.className = "count";
          cnt.textContent = String(entry.count);
          btn.append(cnt);
        }

        btn.addEventListener("click", () => this._onSelect(id, entry, null));
        li.append(btn);
        this._rootList.append(li);
        return;
      }

      // 可展开分组
      const subId = `sub-${id}`;
      const expanded = Boolean(entry.expanded);

      const parentBtn = document.createElement("button");
      parentBtn.type = "button";
      parentBtn.className = "item";
      parentBtn.part.add("group-button");
      parentBtn.dataset.parent = id;
      parentBtn.setAttribute("aria-expanded", String(expanded));
      parentBtn.setAttribute("aria-controls", subId);

      if (entry.icon) {
        const ico = document.createElement("span");
        ico.className = "ico";
        const svg = parseSvgSafe(entry.icon);
        if (svg) ico.append(svg);
        parentBtn.append(ico);
      }

      const lab = document.createElement("span");
      lab.textContent = entry.label ?? "";
      parentBtn.append(lab);

      const chev = parseSvgSafe(CHEV_SVG);
      if (chev) parentBtn.append(chev);

      const subnav = document.createElement("div");
      subnav.className = "subnav";
      subnav.part.add("subnav");
      subnav.id = subId;
      subnav.toggleAttribute("inert", !expanded);
      const openH = entry.children.length * 36 + Math.max(0, entry.children.length - 1);
      subnav.style.setProperty("--_open-h", `${openH}px`);

      const subUl = document.createElement("ul");
      const leaves = [];

      entry.children.forEach((child, cIdx) => {
        const cId = String(child.id ?? `${id}-${cIdx}`);
        const cLi = document.createElement("li");
        const cBtn = document.createElement("button");
        cBtn.type = "button";
        cBtn.className = "subitem";
        cBtn.part.add("subitem");
        cBtn.dataset.id = cId;
        cBtn.dataset.parentId = id;
        if (cId === currentVal) cBtn.setAttribute("data-current", "");

        const bullet = document.createElement("span");
        bullet.className = "bullet";
        bullet.setAttribute("aria-hidden", "true");

        const cLab = document.createElement("span");
        cLab.textContent = child.label ?? "";

        cBtn.append(bullet, cLab);

        if (child.count !== undefined && child.count !== null && child.count !== "") {
          const cnt = document.createElement("span");
          cnt.className = "count";
          cnt.textContent = String(child.count);
          cBtn.append(cnt);
        }

        cBtn.addEventListener("click", () => this._onSelect(cId, child, id));
        cLi.append(cBtn);
        subUl.append(cLi);
        leaves.push(cLi);
      });

      const bar = document.createElement("div");
      bar.className = "bar";
      bar.part.add("spine-bar");
      bar.setAttribute("aria-hidden", "true");

      const dot = document.createElement("div");
      dot.className = "dot";
      dot.part.add("active-dot");
      dot.setAttribute("aria-hidden", "true");

      subnav.append(subUl, bar, dot);

      const group = { id, parentBtn, subnav, bar, dot, leaves, entry };
      this._groups.set(id, group);

      leaves.forEach((cLi, cIdx) => {
        cLi.addEventListener("pointerenter", (e) => {
          if (e.pointerType === "touch") return;
          this._showBar(group, cIdx);
        });
        cLi.addEventListener("focusin", () => this._showBar(group, cIdx));
      });
      subnav.addEventListener("pointerleave", () => this._hideBar(group));
      subnav.addEventListener("focusout", (e) => {
        if (!subnav.contains(e.relatedTarget)) this._hideBar(group);
      });

      parentBtn.addEventListener("click", () => {
        const nextOpen = parentBtn.getAttribute("aria-expanded") !== "true";
        this.toggleGroup(id, nextOpen, { instant: false, silent: false });
      });

      li.append(parentBtn, subnav);
      this._rootList.append(li);
    });

    this._positionAllDots();
  }

  _showBar(group, idx) {
    const { bar } = group;
    const h = `${10 + ROW * idx}px`;
    if (!bar.hasAttribute("data-visible")) {
      bar.setAttribute("data-instant", "");
      bar.style.height = h;
      void bar.offsetHeight;
      bar.setAttribute("data-visible", "");
      return;
    }
    bar.removeAttribute("data-instant");
    bar.style.height = h;
  }

  _hideBar(group) {
    const { bar } = group;
    freezeProp(bar, "height");
    bar.setAttribute("data-instant", "");
    bar.removeAttribute("data-visible");
  }

  _positionDot(group) {
    const { dot, leaves } = group;
    const idx = leaves.findIndex((li) => li.querySelector("[data-current]"));
    if (idx === -1) {
      freezeProp(dot, "translate");
      dot.setAttribute("data-instant", "");
      dot.removeAttribute("data-visible");
      return;
    }
    const pos = `0 ${ROW * idx}px`;
    if (!dot.hasAttribute("data-visible")) {
      dot.setAttribute("data-instant", "");
      dot.style.translate = pos;
      void dot.offsetHeight;
      dot.setAttribute("data-visible", "");
      return;
    }
    if (dot.style.translate !== pos) {
      dot.removeAttribute("data-instant");
      dot.style.translate = pos;
    }
  }

  _positionAllDots() {
    this._groups.forEach((group) => this._positionDot(group));
  }

  _syncCurrent(id) {
    this._nav.querySelectorAll("[data-current]").forEach((el) => el.removeAttribute("data-current"));
    if (id) {
      const target = this._nav.querySelector(`button[data-id="${CSS.escape(String(id))}"]`);
      if (target) target.setAttribute("data-current", "");
    }
    this._positionAllDots();
  }

  _onSelect(id, item, parentId) {
    if (this.sound) playTone("tap");
    this.setAttribute("value", id);
    this._syncCurrent(id);
    this.dispatchEvent(
      new CustomEvent("dp-nav-select", {
        bubbles: true,
        composed: true,
        detail: { id, item, parentId },
      })
    );
  }

  _visibleButtons() {
    return [...this._nav.querySelectorAll("button")].filter((btn) => !btn.closest("[inert]"));
  }

  _handleKeydown(e) {
    const visible = this._visibleButtons();
    if (!visible.length) return;
    const active = this.shadowRoot.activeElement;
    const idx = visible.indexOf(active);

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const delta = e.key === "ArrowDown" ? 1 : -1;
      const next = idx === -1 ? 0 : (idx + delta + visible.length) % visible.length;
      visible[next].focus();
      return;
    }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      visible[e.key === "Home" ? 0 : visible.length - 1].focus();
      return;
    }
    if (e.key === "ArrowRight" && active?.dataset.parent) {
      e.preventDefault();
      const group = this._groups.get(active.dataset.parent);
      if (!group) return;
      if (active.getAttribute("aria-expanded") !== "true") {
        this.toggleGroup(group.id, true, { instant: false, silent: false });
      } else {
        group.leaves[0]?.querySelector("button")?.focus();
      }
      return;
    }
    if (e.key === "ArrowLeft") {
      if (active?.dataset.parent && active.getAttribute("aria-expanded") === "true") {
        e.preventDefault();
        this.toggleGroup(active.dataset.parent, false, { instant: false, silent: false });
      } else if (active?.dataset.parentId) {
        e.preventDefault();
        const group = this._groups.get(active.dataset.parentId);
        group?.parentBtn.focus();
      }
    }
  }

  select(id, { silent = true } = {}) {
    const strId = String(id ?? "");
    if (!silent && this.sound) playTone("tap");
    this.setAttribute("value", strId);
    this._syncCurrent(strId);
  }

  toggleGroup(id, open, { instant = false, silent = true } = {}) {
    const group = this._groups.get(String(id));
    if (!group) return;
    const { parentBtn, subnav } = group;
    const next = open === undefined ? parentBtn.getAttribute("aria-expanded") !== "true" : Boolean(open);

    if (instant) {
      const had = this.hasAttribute("reduced-motion");
      this.setAttribute("reduced-motion", "");
      parentBtn.setAttribute("aria-expanded", String(next));
      subnav.toggleAttribute("inert", !next);
      if (!next) this._hideBar(group);
      void subnav.offsetHeight;
      if (!had) this.removeAttribute("reduced-motion");
    } else {
      if (!silent && this.sound) playTone("pop");
      parentBtn.setAttribute("aria-expanded", String(next));
      subnav.toggleAttribute("inert", !next);
      if (!next) this._hideBar(group);
    }

    if (!silent) {
      this.dispatchEvent(
        new CustomEvent("dp-nav-toggle", {
          bubbles: true,
          composed: true,
          detail: { id: group.id, expanded: next },
        })
      );
    }
  }

  replay() {
    clearTimeout(this._replayTimer);
    const ids = [...this._groups.keys()];
    ids.forEach((id) => this.toggleGroup(id, false, { instant: true, silent: true }));
    this._replayTimer = setTimeout(() => {
      ids.forEach((id) => this.toggleGroup(id, true, { instant: false, silent: true }));
    }, 420);
  }
}

if (!customElements.get("dp-spine-nav")) {
  customElements.define("dp-spine-nav", DpSpineNav);
}
