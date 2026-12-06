// dp-source-chip.js — 零依赖原生自定义组件（来源与引用标签）
// 图标加短标签的轻量出处标记：默认用于步骤行，inline 模式缩一号夹在正文句末当引用；
// 悬停轻度加深底色，按下 100ms 微缩，支持 <a> 链接或 <button> 按钮语义与键盘焦点。
//
// 属性：
//   label:          来源名称（也可通过默认插槽传入）
//   icon:           "chat" | "notes" | "mail" | "code" | "issue" | "doc" | "link" | "none"
//   meta:           可选补充元信息（如页码、编号）
//   href:           可选跳转地址（提供时渲染 <a>，否则渲染 <button>）
//   target / rel:   链接打开方式（仅 href 存在时生效）
//   variant:        "subtle" | "outline" | "inline"  （默认 subtle）
//   inline:         行内小号开关（布尔属性，可与 subtle / outline 叠加）
//   tone:           "neutral" | "accent" | "brand"   （默认 neutral）
//   theme:          "light" | "dark"                 （默认 light）
//   alpha:          静止底色透明度，默认 0.035       （同步 --chip-alpha）
//   hover-alpha:    悬停底色透明度，默认 0.07        （同步 --chip-hover）
//   radius:         圆角半径，默认 6px               （同步 --chip-radius）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：默认插槽（标签文案）、slot="icon"（自定义 12px 图标）
// 事件：dp-chip-select（cancelable，detail: { label, href, icon, meta }）

const ICON_PRESETS = {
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
  link: {
    color: "#587291",
    svg: '<path d="M5 7 7 5M4.6 5.6l-.8.8a1.4 1.4 0 0 0 2 2l.8-.8M7.4 6.4l.8-.8a1.4 1.4 0 0 0-2-2l-.8.8" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/>',
  },
};

const STYLE = `
:host {
  display: inline-flex;
  vertical-align: middle;
  --_alpha: var(--chip-alpha, 0.042);
  --_hover: var(--chip-hover, 0.08);
  --_radius: var(--chip-radius, min(var(--dp-radius, 6px), 8px));
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_ink: var(--dp-ink, #17181a);
  --_meta: var(--dp-muted, #767672);
  --_bg: var(--dp-surface-subtle, rgba(23, 24, 26, var(--_alpha)));
  --_bg-hover: color-mix(in srgb, var(--dp-ink, #17181a) 8%, transparent);
  --_border: var(--dp-line, rgba(23, 24, 26, 0.14));
  --_focus: var(--dp-accent, #2558e8);
  --_ic-code: #2f3033;
}

:host([inline]),
:host([variant="inline"]) {
  vertical-align: 1px;
}

:host([tone="accent"]) {
  --_ink: var(--dp-accent, #2558e8);
  --_meta: color-mix(in srgb, var(--dp-accent, #2558e8) 78%, var(--dp-muted, #767672));
  --_bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_bg-hover: color-mix(in srgb, var(--dp-accent, #2558e8) 17%, transparent);
  --_border: color-mix(in srgb, var(--dp-accent, #2558e8) 34%, transparent);
  --_focus: var(--dp-accent, #2558e8);
}

:host([tone="brand"]) {
  --_ink: var(--dp-accent, #2558e8);
  --_meta: color-mix(in srgb, var(--dp-accent, #2558e8) 76%, var(--dp-muted, #767672));
  --_bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.10));
  --_bg-hover: color-mix(in srgb, var(--dp-accent, #2558e8) 18%, transparent);
  --_border: color-mix(in srgb, var(--dp-accent, #2558e8) 34%, transparent);
  --_focus: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_ink: var(--dp-ink, #f2f2f0);
  --_meta: var(--dp-muted, #969690);
  --_bg: var(--dp-surface-subtle, rgba(255, 255, 255, calc(var(--_alpha) * 2)));
  --_bg-hover: color-mix(in srgb, var(--dp-ink, #f2f2f0) 14%, transparent);
  --_border: var(--dp-line, rgba(255, 255, 255, 0.18));
  --_focus: var(--dp-accent, #5b8cff);
  --_ic-code: #4d515c;
}

:host([theme="dark"][tone="accent"]),
:host([theme="dark"][tone="brand"]) {
  --_ink: var(--dp-accent, #5b8cff);
  --_meta: color-mix(in srgb, var(--dp-accent, #5b8cff) 78%, var(--dp-muted, #969690));
  --_bg: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --_bg-hover: color-mix(in srgb, var(--dp-accent, #5b8cff) 24%, transparent);
  --_border: color-mix(in srgb, var(--dp-accent, #5b8cff) 42%, transparent);
  --_focus: var(--dp-accent, #5b8cff);
}

* { box-sizing: border-box; }

.mount {
  display: inline-flex;
}

.chip {
  appearance: none;
  border: 0;
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 6px 0 4px;
  border-radius: var(--_radius);
  background: var(--_bg);
  box-shadow: inset 0 0 0 0.5px var(--_border);
  color: var(--_ink);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 500;
  font-size: 12px;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, box-shadow 120ms ease, color 120ms ease;
}

:host([variant="outline"]) .chip {
  background: var(--dp-surface, transparent);
  box-shadow: inset 0 0 0 1px var(--_border);
}

:host([inline]) .chip,
:host([variant="inline"]) .chip {
  height: 18px;
  font-size: 12px;
  padding: 0 5px 0 3px;
}

@media (hover: hover) and (pointer: fine) {
  .chip:hover {
    background: var(--_bg-hover);
  }
  :host([variant="outline"]) .chip:hover {
    background: var(--_bg-hover);
  }
}

.chip:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 1px;
}

@media (prefers-reduced-motion: no-preference) {
  :host(:not([reduced-motion])) .chip:not(:focus-visible) {
    transition:
      background-color 120ms ease,
      box-shadow 120ms ease,
      color 120ms ease,
      transform 100ms var(--_ease-out);
  }
  :host(:not([reduced-motion])) .chip:not(:focus-visible):active {
    transform: scale(0.97);
  }
}

.ic {
  width: 12px;
  height: 12px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

:host([inline]) .ic,
:host([variant="inline"]) .ic {
  width: 11px;
  height: 11px;
}

.ic[hidden] {
  display: none;
}

.ic svg,
.ic ::slotted(svg) {
  width: 100%;
  height: 100%;
  display: block;
}

.ic-fallback {
  width: 100%;
  height: 100%;
  display: inline-flex;
}

.ic-fallback:empty,
.lbl-fallback:empty,
.meta:empty {
  display: none;
}

.meta {
  font-family: var(--dp-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-size: 11px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: var(--_meta);
  margin-left: 1px;
}
`;

export class DpSourceChip extends HTMLElement {
  static registerSourceIcons(map) {
    if (map && typeof map === "object") Object.assign(ICON_PRESETS, map);
  }
  static observedAttributes = [
    "label",
    "icon",
    "meta",
    "href",
    "target",
    "rel",
    "variant",
    "inline",
    "tone",
    "theme",
    "alpha",
    "hover-alpha",
    "radius",
    "reduced-motion",
    "aria-label",
  ];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `<style>${STYLE}</style><span class="mount"></span>`;
    this._mount = root.querySelector(".mount");
    this._el = null;
    this._isLink = null;
    this._buildControl(false);
  }

  _buildControl(isLink) {
    if (this._isLink === isLink && this._el) return;
    this._isLink = isLink;
    const el = document.createElement(isLink ? "a" : "button");
    el.className = "chip";
    el.setAttribute("part", "chip");
    if (!isLink) el.type = "button";

    el.innerHTML = `
      <span class="ic" part="icon" aria-hidden="true"><slot name="icon"></slot><span class="ic-fallback"></span></span>
      <span class="lbl" part="label"><slot></slot><span class="lbl-fallback"></span></span>
      <span class="meta" part="meta"></span>
    `;

    this._el = el;
    this._ic = el.querySelector(".ic");
    this._icSlot = el.querySelector('slot[name="icon"]');
    this._icFallback = el.querySelector(".ic-fallback");
    this._defaultSlot = el.querySelector("slot:not([name])");
    this._lblFallback = el.querySelector(".lbl-fallback");
    this._metaEl = el.querySelector(".meta");

    this._icSlot.addEventListener("slotchange", () => this._syncIcon());
    this._defaultSlot.addEventListener("slotchange", () => this._syncText());

    el.addEventListener("click", (e) => {
      const ev = new CustomEvent("dp-chip-select", {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: {
          label: this._resolvedLabel(),
          href: this.getAttribute("href") || null,
          icon: this.getAttribute("icon") || null,
          meta: this.getAttribute("meta") || null,
        },
      });
      if (!this.dispatchEvent(ev)) {
        e.preventDefault();
      }
    });

    this._mount.replaceChildren(el);
  }

  _resolvedLabel() {
    const slotted = this._defaultSlot
      .assignedNodes({ flatten: true })
      .map((n) => n.textContent || "")
      .join("")
      .trim();
    return slotted || this.getAttribute("label") || "";
  }

  connectedCallback() {
    this._sync();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._sync();
  }

  _syncIcon() {
    const hasSlotted = this._icSlot.assignedNodes({ flatten: true }).some(
      (n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())
    );
    const key = this.getAttribute("icon");
    if (hasSlotted) {
      this._ic.hidden = false;
      this._icFallback.innerHTML = "";
    } else if (!key || key === "none") {
      this._ic.hidden = true;
      this._icFallback.innerHTML = "";
    } else {
      const preset = ICON_PRESETS[key] || ICON_PRESETS.doc;
      this._ic.hidden = false;
      this._icFallback.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect width="12" height="12" rx="3" fill="${preset.color}"/>${preset.svg}</svg>`;
    }
  }

  _syncText() {
    const slotted = this._defaultSlot
      .assignedNodes({ flatten: true })
      .map((n) => n.textContent || "")
      .join("")
      .trim();
    this._lblFallback.textContent = slotted ? "" : this.getAttribute("label") || "";

    const meta = this.getAttribute("meta") || "";
    this._metaEl.textContent = meta;

    const explicitAria = this.getAttribute("aria-label");
    if (explicitAria !== null) {
      this._el.setAttribute("aria-label", explicitAria);
    } else {
      const lbl = this._resolvedLabel();
      this._el.setAttribute("aria-label", lbl ? `来源：${lbl}${meta ? ` ${meta}` : ""}` : "来源");
    }
  }

  _sync() {
    const href = this.getAttribute("href");
    const isLink = href !== null && href !== "";
    this._buildControl(isLink);

    if (isLink) {
      this._el.setAttribute("href", href);
      const target = this.getAttribute("target");
      if (target) this._el.setAttribute("target", target);
      else this._el.removeAttribute("target");
      const rel = this.getAttribute("rel");
      if (rel) this._el.setAttribute("rel", rel);
      else this._el.removeAttribute("rel");
    }

    this._syncIcon();
    this._syncText();

    const map = [
      ["alpha", "--chip-alpha", (v) => v],
      ["hover-alpha", "--chip-hover", (v) => v],
      ["radius", "--chip-radius", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}px` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }
}

if (!customElements.get("dp-source-chip")) {
  customElements.define("dp-source-chip", DpSourceChip);
}
