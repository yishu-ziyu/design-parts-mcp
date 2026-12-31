/**
 * <dp-middle-truncate> — 文件名中间截断（零依赖原生 Web Component）
 * MIT License · Copyright (c) 2026 yishu-ziyu · 本库自写代码，未使用第三方源码。
 *
 * 属性：name（完整文件名，缺省取标签内文字）、mode="middle|end"、tail（尾部保留几段，默认 2）、
 *       min-head（开头至少几个字，默认 4）、theme="dark"、reduced-motion
 * 样式：--dp-ink、--dp-font、--dp-selection（选中底色，用半透明色）；字号字重随外层继承。
 * 事件：dp-truncate（detail: { truncated, shown, name }），显示结果变化时触发。
 */
const STYLE = `
:host { display: block; position: relative; min-width: 0; white-space: pre; line-height: 1.4;
  color: var(--dp-ink, #1d1d1f); font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif); }
:host([theme="dark"]) { color: var(--dp-ink, #f2f2f0); }
:host([hidden]) { display: none; }
/* 占位层放完整名字：撑出固有宽度（变宽时能长回来），读屏和复制拿到的也是它 */
.full { display: block; overflow: hidden; color: transparent; }
.shown, .probe { position: absolute; left: 0; top: 0; pointer-events: none; user-select: none; -webkit-user-select: none; }
.probe { visibility: hidden; }
/* 系统默认选中色会把透明的全名显出来；底色用半透明，截断后的字在上面才读得清 */
.full::selection, slot::selection, :host::selection { color: transparent; background: var(--dp-selection, rgba(47, 111, 237, .26)); }
@media (prefers-reduced-motion: reduce) { .shown { transition: none !important; animation: none !important; } }
:host([reduced-motion]) .shown { transition: none !important; animation: none !important; }
`;

const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
const graphemes = (s) => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s));
const SEP = /[-_ .]/;
const trimSep = (s) => s.replace(/[-_ .]+$/, "");

/** 二分找最大的 n（0..max），使 fits(make(n)) 成立；都放不下返回 -1 */
function longest(max, make, fits) {
  let lo = 0, hi = max, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fits(make(mid))) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return best;
}

/** 纯函数：fits(text) 由调用方提供（DOM、canvas 都行） */
export function truncateName(name, fits, { mode = "middle", tail = 2, minHead = 4, ellipsis = "…" } = {}) {
  if (fits(name)) return name;
  const all = graphemes(name);
  if (mode === "end") {
    const n = longest(all.length - 1, (k) => all.slice(0, k).join("") + ellipsis, fits);
    return n < 0 ? ellipsis : all.slice(0, n).join("") + ellipsis;
  }
  const ext = (name.match(/(?<=.)\.[^.\s]{1,8}$/) || [""])[0];
  const stem = graphemes(name.slice(0, name.length - ext.length));
  // 尾部起点：倒数第 tail 个分隔符之后；没有分隔符（如纯中文名）就留最后 6 个字
  let start = -1;
  for (let i = stem.length - 2, seen = 0; i > 0; i--) {
    if (SEP.test(stem[i])) { start = i + 1; if (++seen >= tail) break; }
  }
  if (start < 0) start = Math.max(0, stem.length - 6);
  const floor = Math.min(minHead, stem.length);
  // 先整段保尾；开头不够 floor 个字时，尾部从左边逐字让位，扩展名始终留着
  for (let s = Math.max(start, floor); s <= stem.length; s++) {
    const end = stem.slice(s).join("") + ext;
    const make = (k) => trimSep(stem.slice(0, k).join("")) + ellipsis + end;
    const n = longest(s - 1, make, fits);
    // 完整的尾巴优先：宁可开头只剩 2 个字，也不先啃版本号
    if (n >= (s === Math.max(start, floor) ? Math.min(2, floor) : floor)) return make(n);
  }
  const make = (k) => stem.slice(0, k).join("") + ellipsis + ext;
  const n = longest(Math.max(0, floor - 1), make, fits);
  return make(Math.max(0, n));
}

export class DpMiddleTruncate extends HTMLElement {
  static observedAttributes = ["name", "mode", "tail", "min-head", "ellipsis"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLE}</style><span class="full" part="full"><slot></slot></span><span class="shown" part="shown" aria-hidden="true"></span><span class="probe" aria-hidden="true"></span>`;
    [, this._shown, this._probe] = root.querySelectorAll("span");
    this._refit = () => this.refit();
  }

  get name() { return this.getAttribute("name") ?? this.textContent.trim(); }
  set name(v) { this.setAttribute("name", v); }
  get shown() { return this._shown.textContent; }

  connectedCallback() {
    this._ro = new ResizeObserver(this._refit);
    this._ro.observe(this);
    this._mo = new MutationObserver(this._refit);
    this._mo.observe(this, { childList: true, characterData: true, subtree: true });
    document.fonts?.ready.then(this._refit);
    document.fonts?.addEventListener("loadingdone", this._refit);
    this.refit();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    this._mo?.disconnect();
    document.fonts?.removeEventListener("loadingdone", this._refit);
  }

  attributeChangedCallback() { if (this.isConnected) this.refit(); }

  refit() {
    const name = this.name;
    // 完整名字留在普通 DOM 里，选中复制才拿得到
    if (this.hasAttribute("name") && this.textContent !== name) this.textContent = name;
    const width = this.clientWidth;
    if (!width) return;
    const text = truncateName(name, (s) => {
      this._probe.textContent = s;
      return this._probe.offsetWidth <= width;
    }, {
      mode: this.getAttribute("mode") === "end" ? "end" : "middle",
      tail: Math.max(1, Number(this.getAttribute("tail")) || 2),
      minHead: Math.max(1, Number(this.getAttribute("min-head")) || 4),
      ellipsis: this.getAttribute("ellipsis") || "…",
    });
    this._probe.textContent = "";
    if (text === this._shown.textContent) return;
    this._shown.textContent = text;
    const truncated = text !== name;
    if (truncated) this.title = name; else this.removeAttribute("title");
    this.dispatchEvent(new CustomEvent("dp-truncate", { bubbles: true, composed: true, detail: { truncated, shown: text, name } }));
  }
}

if (!customElements.get("dp-middle-truncate")) customElements.define("dp-middle-truncate", DpMiddleTruncate);
