// dp-shimmer-row.js — 零依赖原生自定义组件（运行中扫光步骤行）
// 用 CSS mask-image 让一道半透明淡带掠过正在运行的图标、文字与内嵌标签，
// 保持原本字色与标签图形不变；运行结束去掉 active 即立刻停住，形成克制的完成信号。
//
// 属性：
//   active:         运行中开关（布尔属性）
//   label:          默认文本（未传入默认插槽时显示）
//   icon:           "live" | "search" | "read" | "dot" | "none"（默认 search）
//   variant:        "row" | "pill"              （默认 row；pill 为状态胶囊）
//   emphasis:       "primary" | "muted"         （默认 muted；primary 用于顶行实时状态）
//   theme:          "light" | "dark"            （默认 light）
//   duration:       扫光一轮时长，默认 1500ms   （同步 --sweep-dur）
//   depth:          淡带最小不透明度，默认 0.28 （同步 --sweep-depth）
//   band:           淡带半宽百分比，默认 12%    （同步 --sweep-band）
//   live:           标记为实时播报区（加 role="status" 与 aria-live="polite"）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：默认插槽（文案与芯片）、slot="icon"（自定义图标）、slot="trailing"（尾部箭头或角标）
// 方法：flashSwap()
// 事件：dp-active-change（detail: { active: boolean }）

const PRESET_ICONS = {
  search:
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="6.2" cy="6.2" r="3.9"/><path d="m9.2 9.2 2.6 2.6"/></svg>',
  read:
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 1.8h4.7l2.8 2.8v7.1a.6.6 0 0 1-.6.6H3.5a.6.6 0 0 1-.6-.6V2.4a.6.6 0 0 1 .6-.6z"/><path d="M8 1.8v3h3M5 7.4h4M5 9.6h3"/></svg>',
  live:
    '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="6.2" cy="6.2" r="3.9"/><circle cx="6.2" cy="6.2" r="1.2" fill="currentColor" stroke="none"/><path d="m9.2 9.2 2.6 2.6"/></svg>',
  dot:
    '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="3" fill="currentColor"/></svg>',
};

const STYLE = `
:host {
  display: block;
  min-width: 0;
  --_dur: var(--sweep-dur, 1500ms);
  --_depth: var(--sweep-depth, 0.28);
  --_band: var(--sweep-band, 12%);
  --_ease: cubic-bezier(0.2, 0.8, 0.2, 1);

  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #8a8a86);
  --_icon-muted: var(--dp-muted, #b4b4b0);
  --_live: var(--dp-accent, #2558e8);
  --_pill-bg: var(--dp-surface, #f6f6f4);
  --_pill-border: var(--dp-line, rgba(23, 24, 26, 0.09));
  --_pill-active-border: color-mix(in srgb, var(--dp-accent, #2558e8) 32%, transparent);
  --_pill-shadow: 0 1px 2px rgba(23, 24, 26, 0.04), 0 4px 12px -6px rgba(23, 24, 26, 0.10);
  --_focus: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 8px);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_icon-muted: var(--dp-muted, #696a70);
  --_live: var(--dp-accent, #5b8cff);
  --_pill-bg: var(--dp-surface, #25262b);
  --_pill-border: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_pill-active-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 38%, transparent);
  --_pill-shadow: 0 1px 2px rgba(0, 0, 0, 0.30), 0 8px 18px -8px rgba(0, 0, 0, 0.48);
  --_focus: var(--dp-accent, #5b8cff);
}

:host(:focus-visible) {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
  border-radius: 8px;
}

:host([variant="pill"]:focus-visible) {
  border-radius: 999px;
}

* { box-sizing: border-box; }

.row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  min-width: 0;
  height: 28px;
  border-radius: var(--_radius);
  background: var(--_surface);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 13px;
  line-height: 1.4;
  color: var(--_muted);
  -webkit-font-smoothing: antialiased;
  transition:
    background-color 160ms var(--_ease),
    box-shadow 180ms var(--_ease),
    padding 180ms var(--_ease);
}

:host([emphasis="primary"]) .row {
  color: var(--_ink);
}

:host([variant="pill"]) .row {
  height: 32px;
  padding: 0 12px 0 10px;
  border-radius: 999px;
  background: var(--_pill-bg);
  box-shadow: inset 0 0 0 0.5px var(--_pill-border), var(--_pill-shadow);
}

:host([variant="pill"][active]) .row {
  box-shadow: inset 0 0 0 0.5px var(--_pill-active-border), var(--_pill-shadow);
}

/* 扫光载体：包含图标、文字与内嵌芯片，mask-image 掠过整个内容带 */
.band {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  white-space: nowrap;
}

.ic {
  width: 14px;
  height: 14px;
  flex: none;
  display: grid;
  place-items: center;
  color: var(--_icon-muted);
  transition: color 180ms ease;
}

:host([active]) .ic,
:host([emphasis="primary"]) .ic {
  color: var(--_live);
}

.ic[hidden] {
  display: none;
}

.ic svg,
.ic ::slotted(svg) {
  width: 14px;
  height: 14px;
  display: block;
}

.ic-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.ic-fallback:empty,
.lbl-fallback:empty {
  display: none;
}

.lbl {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  white-space: nowrap;
}

.lbl-fallback {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lbl.swap {
  animation: dp-sr-swap 220ms var(--_ease);
}

@keyframes dp-sr-swap {
  from {
    opacity: 0.25;
    filter: blur(1.5px);
  }
  to {
    opacity: 1;
    filter: none;
  }
}

.trailing {
  display: inline-flex;
  align-items: center;
  flex: none;
  color: var(--_icon-muted);
}

.trailing:empty {
  display: none;
}

/* 核心机制：28% 不透明度的淡带以 260% mask 宽度从右向左匀速扫过 */
:host([active]) .band {
  --_grad: linear-gradient(
    90deg,
    #000 0%,
    #000 calc(50% - var(--_band)),
    rgba(0, 0, 0, var(--_depth)) 50%,
    #000 calc(50% + var(--_band)),
    #000 100%
  );
  -webkit-mask-image: var(--_grad);
  mask-image: var(--_grad);
  -webkit-mask-size: 260% 100%;
  mask-size: 260% 100%;
  animation: dp-sr-sweep var(--_dur) linear infinite;
}

@keyframes dp-sr-sweep {
  from {
    -webkit-mask-position: 100% 0;
    mask-position: 100% 0;
  }
  to {
    -webkit-mask-position: 0% 0;
    mask-position: 0% 0;
  }
}

:host([reduced-motion][active]) .band {
  animation: none;
  -webkit-mask-image: none;
  mask-image: none;
}
:host([reduced-motion]) .lbl.swap {
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  :host([active]) .band {
    animation: none;
    -webkit-mask-image: none;
    mask-image: none;
  }
  .lbl.swap {
    animation: none;
  }
}
`;

export class DpShimmerRow extends HTMLElement {
  static observedAttributes = [
    "active",
    "label",
    "icon",
    "variant",
    "emphasis",
    "theme",
    "duration",
    "depth",
    "band",
    "live",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="row" part="row">
        <span class="band" part="band">
          <span class="ic" part="icon"><slot name="icon"></slot><span class="ic-fallback"></span></span>
          <span class="lbl" part="label"><slot></slot><span class="lbl-fallback"></span></span>
        </span>
        <span class="trailing" part="trailing"><slot name="trailing"></slot></span>
      </div>
    `;
    this._row = root.querySelector(".row");
    this._ic = root.querySelector(".ic");
    this._icSlot = root.querySelector('slot[name="icon"]');
    this._icFallback = root.querySelector(".ic-fallback");
    this._lbl = root.querySelector(".lbl");
    this._defaultSlot = root.querySelector("slot:not([name])");
    this._lblFallback = root.querySelector(".lbl-fallback");

    this._icSlot.addEventListener("slotchange", () => this._syncIcon());
    this._defaultSlot.addEventListener("slotchange", () => this._syncLabel());
  }

  get active() {
    return this.hasAttribute("active");
  }
  set active(v) {
    this.toggleAttribute("active", Boolean(v));
  }

  get label() {
    return this.getAttribute("label") ?? "";
  }
  set label(v) {
    if (v == null) this.removeAttribute("label");
    else this.setAttribute("label", String(v));
  }

  connectedCallback() {
    this._sync();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._sync();
    if (name === "active") {
      this.dispatchEvent(
        new CustomEvent("dp-active-change", {
          bubbles: true,
          composed: true,
          detail: { active: this.active },
        })
      );
    }
  }

  flashSwap() {
    if (this._reducedMQ.matches || this.hasAttribute("reduced-motion")) return;
    this._lbl.classList.remove("swap");
    void this._lbl.offsetWidth;
    this._lbl.classList.add("swap");
  }

  _syncIcon() {
    const hasSlotted = this._icSlot.assignedNodes({ flatten: true }).some(
      (n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())
    );
    const iconName = this.getAttribute("icon") || "search";
    if (hasSlotted) {
      this._ic.hidden = false;
      this._icFallback.innerHTML = "";
    } else if (iconName === "none") {
      this._ic.hidden = true;
      this._icFallback.innerHTML = "";
    } else {
      this._ic.hidden = false;
      this._icFallback.innerHTML = PRESET_ICONS[iconName] || PRESET_ICONS.search;
    }
  }

  _syncLabel() {
    const hasSlotted = this._defaultSlot.assignedNodes({ flatten: true }).some(
      (n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())
    );
    this._lblFallback.textContent = hasSlotted ? "" : this.getAttribute("label") ?? "";
  }

  _sync() {
    this._syncIcon();
    this._syncLabel();

    if (this.hasAttribute("live")) {
      this._lbl.setAttribute("role", "status");
      this._lbl.setAttribute("aria-live", "polite");
    } else {
      this._lbl.removeAttribute("role");
      this._lbl.removeAttribute("aria-live");
    }

    this._row.setAttribute("aria-busy", String(this.active));

    const map = [
      ["duration", "--sweep-dur", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}ms` : v)],
      ["depth", "--sweep-depth", (v) => v],
      ["band", "--sweep-band", (v) => (/^\d+(\.\d+)?$/.test(v) ? `${v}%` : v)],
    ];
    for (const [attr, cssVar, fmt] of map) {
      const v = this.getAttribute(attr);
      if (v !== null && v !== "") this.style.setProperty(cssVar, fmt(v));
      else this.style.removeProperty(cssVar);
    }
  }
}

if (!customElements.get("dp-shimmer-row")) {
  customElements.define("dp-shimmer-row", DpShimmerRow);
}
