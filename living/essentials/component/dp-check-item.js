// dp-check-item.js — 零依赖原生自定义组件（勾选任务项）
// 一行可勾选的待办：点一下，圆框填满、对勾一笔画出，随后一条细线从左到右划过文字，
// 文字退成灰色。取消勾选时反向收回且更快。多行文字的划线会按阅读顺序逐行走完。
//
// 用法：
//   <dp-check-item value="ticket" checked>
//     订周三去杭州的高铁票
//     <span slot="meta">今天 18:00 前</span>
//   </dp-check-item>
//
// 属性：
//   checked:   布尔属性，是否已完成
//   value:     这一项的标识，随事件带出
//   variant:   "circle" | "square"   （默认 circle：待办清单；square：核对清单）
//   tone:      "ink" | "accent"      （默认 ink；accent 为松绿）
//   size:      "sm" | "md"           （默认 md，最小行高 40px）
//   theme:     "light" | "dark"      （默认 light）
//   no-strike: 布尔属性，完成后只变灰、不划线
//   duration:  划线时长，默认 280     （同步 --ck-dur）
//   disabled / reduced-motion
//
// 插槽：默认插槽放任务文字（行内文本）；meta 插槽放时间、负责人等次要信息
// 事件：dp-change  detail: { checked, value }

const STYLE = `
:host {
  display: block;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_dur: var(--ck-dur, 280ms);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --_spring: linear(
    0, .0018, .007 1.16%, .0264 2.32%, .065, .1161 5.23%, .2294 7.84%,
    .6219 15.97%, .7307 18.58%, .8142, .8845 23.23%, .9479, .9955 28.45%,
    1.0159, 1.0323 31.35%, 1.0492, 1.0602 35.42%, 1.0666 37.74%,
    1.0679 40.35%, 1.0651 42.68%, 1.059 45.29%, 1.028 54.87%,
    1.0158 59.22%, 1.0071, 1.0011 67.35%, .997 72.29%, .9954 78.1%, .9991 99.87%
  );
  --_box: 20px;
  --_font: 14px;
  --_min: 40px;

  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #8a8a86);
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.045));
  --_border: var(--dp-line, rgba(23, 24, 26, 0.26));
  --_border-hover: color-mix(in srgb, var(--dp-ink, #17181a) 46%, transparent);
  --_fill: var(--dp-ink, #17181a);
  --_tick: var(--dp-surface, #ffffff);
  --_accent: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 10px);
}
:host([tone="accent"]) { --_fill: var(--dp-accent, #2558e8); --_tick: #ffffff; }
:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_border: var(--dp-line, rgba(255, 255, 255, 0.30));
  --_border-hover: color-mix(in srgb, var(--dp-ink, #f2f2f0) 52%, transparent);
  --_fill: var(--dp-ink, #f2f2f0);
  --_tick: var(--dp-surface, #17181a);
  --_accent: var(--dp-accent, #5b8cff);
}
:host([theme="dark"][tone="accent"]) { --_fill: var(--dp-accent, #5b8cff); --_tick: #ffffff; }
:host([size="sm"]) { --_box: 18px; --_font: 13px; --_min: 34px; }

* { box-sizing: border-box; }

.row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  min-height: var(--_min);
  margin: 0;
  padding: calc((var(--_min) - var(--_box)) / 2) 10px;
  border: 0;
  border-radius: var(--_radius);
  background: var(--_surface);
  color: var(--_ink);
  font: inherit;
  font-size: var(--_font);
  line-height: calc(var(--_box));
  letter-spacing: -0.005em;
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease;
}
.row:focus-visible { outline: 2px solid var(--_accent); outline-offset: -2px; }
.row:disabled { cursor: not-allowed; opacity: 0.5; }

.box {
  flex: none;
  width: var(--_box);
  height: var(--_box);
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: transparent;
  box-shadow: inset 0 0 0 1.5px var(--_border);
  /* 松手回到原大小用弹簧，随时可以被下一次按下打断 */
  transition:
    scale 380ms var(--_spring),
    background-color 140ms var(--_ease-out),
    box-shadow 140ms var(--_ease-out);
}
:host([variant="square"]) .box { border-radius: 6px; }
.row:enabled:active .box { scale: 0.88; transition-duration: 100ms, 140ms, 140ms; transition-timing-function: var(--_ease-out); }
.box svg { display: block; width: 100%; height: 100%; }
.tick {
  fill: none;
  stroke: var(--_tick);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 15;
  stroke-dashoffset: 15;
  transition: stroke-dashoffset 100ms var(--_ease-out);
}

.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ink {
  color: var(--_ink);
  background-image: linear-gradient(currentColor, currentColor);
  background-repeat: no-repeat;
  background-position: 0 56%;
  background-size: 0% 1.5px;
  transition: background-size 120ms var(--_ease-out), color 120ms var(--_ease-out);
}
.meta { font-size: 12px; line-height: 1.4; color: var(--_muted); font-variant-numeric: tabular-nums; }
.meta.empty { display: none; }

/* 已完成：先填框，60ms 后画勾，再过 20ms 开始划线，三步首尾相接而不是一起发生 */
.row[aria-checked="true"] .box {
  background: var(--_fill);
  box-shadow: inset 0 0 0 1.5px var(--_fill);
}
.row[aria-checked="true"] .tick {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 200ms var(--_ease-out) 60ms;
}
.row[aria-checked="true"] .ink {
  color: var(--_muted);
  background-size: 100% 1.5px;
  transition: background-size var(--_dur) var(--_ease-in-out) 80ms, color 240ms var(--_ease-out) 80ms;
}
:host([no-strike]) .ink { background-image: none; }

@media (hover: hover) and (pointer: fine) {
  .row:enabled:hover { background: var(--_wash); }
  .row:enabled:hover[aria-checked="false"] .box { box-shadow: inset 0 0 0 1.5px var(--_border-hover); }
}

:host([reduced-motion]) .box,
:host([reduced-motion]) .tick,
:host([reduced-motion]) .ink,
:host([reduced-motion]) .row { transition: none !important; scale: 1 !important; }
@media (prefers-reduced-motion: reduce) {
  .box, .tick, .ink, .row { transition: none !important; scale: 1 !important; }
}
`;

export class DpCheckItem extends HTMLElement {
  static observedAttributes = ["checked", "disabled", "variant", "tone", "size", "theme", "duration", "reduced-motion", "aria-label"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <button class="row" part="row" type="button" role="checkbox" aria-checked="false">
        <span class="box" part="box" aria-hidden="true">
          <svg viewBox="0 0 20 20"><path class="tick" d="M5.6 10.4 8.7 13.4 14.4 6.9"/></svg>
        </span>
        <span class="body">
          <span class="label" part="label"><span class="ink"><slot></slot></span></span>
          <span class="meta empty" part="meta"><slot name="meta"></slot></span>
        </span>
      </button>
    `;
    this._row = root.querySelector(".row");
    this._meta = root.querySelector(".meta");
    const metaSlot = root.querySelector('slot[name="meta"]');
    metaSlot.addEventListener("slotchange", () => {
      this._meta.classList.toggle("empty", metaSlot.assignedNodes().length === 0);
    });

    this._row.addEventListener("click", () => {
      if (this.disabled) return;
      this.checked = !this.checked;
      this.dispatchEvent(
        new CustomEvent("dp-change", {
          bubbles: true,
          composed: true,
          detail: { checked: this.checked, value: this.getAttribute("value") },
        })
      );
    });
  }

  get checked() {
    return this.hasAttribute("checked");
  }
  set checked(v) {
    this.toggleAttribute("checked", Boolean(v));
  }

  get disabled() {
    return this.hasAttribute("disabled");
  }
  set disabled(v) {
    this.toggleAttribute("disabled", Boolean(v));
  }

  get value() {
    return this.getAttribute("value") ?? "";
  }
  set value(v) {
    this.setAttribute("value", String(v));
  }

  connectedCallback() {
    this._sync();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--ck-dur");
      else this.style.setProperty("--ck-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
      return;
    }
    this._sync();
  }

  _sync() {
    this._row.setAttribute("aria-checked", String(this.checked));
    this._row.disabled = this.disabled;
    const label = this.getAttribute("aria-label");
    if (label === null) this._row.removeAttribute("aria-label");
    else this._row.setAttribute("aria-label", label);
  }
}

if (!customElements.get("dp-check-item")) {
  customElements.define("dp-check-item", DpCheckItem);
}
