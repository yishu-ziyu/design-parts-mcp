/**
 * <dp-grid-background> — 漂移柔边网格背景
 *
 * 开源移植自 flohoeller/affectui（motion/grid-background.tsx）
 * Original Copyright (c) 2026 Florian Höller (adfects), MIT License
 *
 * 零依赖重写为原生 Web Component，接入 Studio --dp-* 语义变量：
 * 单格无缝循环漂移的精细线网格 + 椭圆径向柔边淡出遮罩 + 中心圆扩张显影，
 * 支持斜向/上下左右五种漂移方向、格距与速度控制，减弱动效时自动静止。
 */

const STYLES = `
@property --gb-r {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 100%;
}

:host {
  display: block;
  width: 100%;
  max-width: 560px;
  min-width: 0;
  --gb-bg: var(--dp-surface, #ffffff);
  --gb-subtle: var(--dp-surface-subtle, #f4f5f7);
  --gb-ink: var(--dp-ink, #171717);
  --gb-muted: var(--dp-muted, #737373);
  --gb-accent: var(--dp-accent, #2558e8);
  --gb-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --gb-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --gb-radius: var(--dp-radius, 14px);
  --gb-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --gb-size: 36px;
  --gb-dx: -36px;
  --gb-dy: 36px;
  --gb-speed: 3.2s;
  --gb-fade: 74%;
  --gb-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--gb-font);
  color: var(--gb-ink);
}

:host([theme="dark"]) {
  --gb-bg: var(--dp-surface, #1a1c22);
  --gb-subtle: var(--dp-surface-subtle, #242730);
  --gb-ink: var(--dp-ink, #f1f3f5);
  --gb-muted: var(--dp-muted, #94a3b8);
  --gb-accent: var(--dp-accent, #60a5fa);
  --gb-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --gb-line: var(--dp-line, rgba(255, 255, 255, 0.11));
}

*, *::before, *::after { box-sizing: border-box; }

.frame {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-height: 220px;
  background: var(--gb-bg);
  border: 1px solid var(--gb-line);
  border-radius: var(--gb-radius);
  display: grid;
  place-items: center;
  padding: 28px 20px;
}

.grid-mask {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  -webkit-mask-image: radial-gradient(ellipse at center, #000 22%, transparent var(--gb-fade));
  mask-image: radial-gradient(ellipse at center, #000 22%, transparent var(--gb-fade));
}

.reveal {
  position: absolute;
  inset: 0;
  overflow: hidden;
  -webkit-mask-image: radial-gradient(circle farthest-corner at center, #000 var(--gb-r), transparent calc(var(--gb-r) + 14%));
  mask-image: radial-gradient(circle farthest-corner at center, #000 var(--gb-r), transparent calc(var(--gb-r) + 14%));
}

.reveal.animating {
  animation: gb-reveal 1.4s var(--gb-ease) forwards;
}

.lines {
  position: absolute;
  inset: calc(var(--gb-size) * -1);
  background-image:
    linear-gradient(to right, var(--gb-line) 1px, transparent 1px),
    linear-gradient(to bottom, var(--gb-line) 1px, transparent 1px);
  background-size: var(--gb-size) var(--gb-size);
  animation: gb-drift var(--gb-speed) linear infinite;
}

:host([speed="0"]) .lines { animation: none; }

.content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  max-width: 360px;
}

.pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--gb-subtle);
  border: 1px solid var(--gb-line);
  color: var(--gb-accent);
  font-size: 11.5px;
  font-weight: 600;
}

.heading {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--gb-ink);
}

.desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--gb-muted);
}

@keyframes gb-drift {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(var(--gb-dx), var(--gb-dy), 0); }
}

@keyframes gb-reveal {
  from { --gb-r: 0%; }
  to { --gb-r: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .lines, .reveal.animating { animation: none !important; }
  .reveal { -webkit-mask-image: none; mask-image: none; }
}

:host([reduced-motion]) .lines,
:host([reduced-motion]) .reveal.animating { animation: none !important; }
:host([reduced-motion]) .reveal { -webkit-mask-image: none; mask-image: none; }
`;

const OFFSETS = {
  diagonal: [-1, 1],
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export class DpGridBackground extends HTMLElement {
  static observedAttributes = ["direction", "size", "speed", "badge", "heading", "desc", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="frame" part="surface">
        <div class="grid-mask" aria-hidden="true">
          <div class="reveal"><div class="lines"></div></div>
        </div>
        <div class="content">
          <slot>
            <span class="pill"></span>
            <h3 class="heading"></h3>
            <p class="desc"></p>
          </slot>
        </div>
      </div>
    `;
    this._revealEl = this.shadowRoot.querySelector(".reveal");
    this._pillEl = this.shadowRoot.querySelector(".pill");
    this._headEl = this.shadowRoot.querySelector(".heading");
    this._descEl = this.shadowRoot.querySelector(".desc");
  }

  connectedCallback() {
    this._sync();
    this.replayReveal();
  }

  attributeChangedCallback() {
    this._sync();
  }

  replayReveal() {
    if (this.hasAttribute("reduced-motion")) return;
    this._revealEl.classList.remove("animating");
    void this._revealEl.offsetWidth;
    this._revealEl.classList.add("animating");
  }

  _sync() {
    const size = Math.max(16, Number(this.getAttribute("size")) || 36);
    const speed = Number(this.getAttribute("speed") ?? 3.2);
    const dir = this.getAttribute("direction") || "diagonal";
    const [dx, dy] = OFFSETS[dir] || OFFSETS.diagonal;

    this.style.setProperty("--gb-size", `${size}px`);
    this.style.setProperty("--gb-dx", `${dx * size}px`);
    this.style.setProperty("--gb-dy", `${dy * size}px`);
    this.style.setProperty("--gb-speed", `${Math.max(0.2, speed)}s`);

    this._pillEl.textContent = this.getAttribute("badge") || "无损循环网格";
    this._headEl.textContent = this.getAttribute("heading") || "边缘渐隐的漂移画布";
    this._descEl.textContent = this.getAttribute("desc") || "平移整格距离实现零接缝循环，减弱动效时自动保持静止。";
  }
}

if (!customElements.get("dp-grid-background")) {
  customElements.define("dp-grid-background", DpGridBackground);
}
