/**
 * <dp-text-reveal> — 柔焦文字入场
 *
 * 开源移植自 flohoeller/affectui（motion/text-reveal.tsx）
 * Original Copyright (c) 2026 Florian Höller (adfects), MIT License
 *
 * 零依赖重写为原生 Web Component，接入 Studio --dp-* 语义变量：
 * 支持按词或按字（Intl.Segmenter）依次从柔焦模糊向上浮现，
 * 读屏器通过 sr-only 一次读出完整句子，减弱动效时直接清晰显现。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 500px;
  min-width: 0;
  --tr-bg: var(--dp-surface, #ffffff);
  --tr-subtle: var(--dp-surface-subtle, #f4f5f7);
  --tr-ink: var(--dp-ink, #171717);
  --tr-muted: var(--dp-muted, #737373);
  --tr-accent: var(--dp-accent, #2558e8);
  --tr-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.12));
  --tr-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --tr-radius: var(--dp-radius, 14px);
  --tr-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tr-blur: 8px;
  --tr-rise: 0.35em;
  --tr-dur: 680ms;
  --tr-stagger: 36ms;
  --tr-ease: cubic-bezier(0.2, 0.7, 0.2, 1);
  font-family: var(--tr-font);
  color: var(--tr-ink);
}

:host([theme="dark"]) {
  --tr-bg: var(--dp-surface, #1d1f24);
  --tr-subtle: var(--dp-surface-subtle, #262930);
  --tr-ink: var(--dp-ink, #f1f3f5);
  --tr-muted: var(--dp-muted, #94a3b8);
  --tr-accent: var(--dp-accent, #60a5fa);
  --tr-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --tr-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --tr-blur: 6px;
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--tr-bg);
  border: 1px solid var(--tr-line);
  border-radius: var(--tr-radius);
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.stage {
  position: relative;
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  line-height: 1.5;
  letter-spacing: -0.015em;
  color: var(--tr-ink);
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.p {
  display: inline-block;
  opacity: 0;
  filter: blur(var(--tr-blur));
  transform: translateY(var(--tr-rise));
  will-change: opacity, filter, transform;
}

.stage.shown .p {
  animation: tr-in var(--tr-dur) var(--tr-ease) both;
  animation-delay: calc(var(--i, 0) * var(--tr-stagger));
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--tr-line);
}

.seg {
  display: inline-flex;
  padding: 2px;
  border-radius: 8px;
  background: var(--tr-subtle);
  border: 1px solid var(--tr-line);
  gap: 2px;
}

.seg-btn, .replay-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--tr-muted);
  font-family: var(--tr-font);
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
}

.seg-btn[aria-pressed="true"] { background: var(--tr-bg); color: var(--tr-ink); }

.replay-btn {
  border: 1px solid var(--tr-accent);
  background: var(--tr-accent-soft);
  color: var(--tr-accent);
  padding: 4px 10px;
  border-radius: 7px;
}

@keyframes tr-in {
  from {
    opacity: 0;
    filter: blur(var(--tr-blur));
    transform: translateY(var(--tr-rise));
  }
  to {
    opacity: 1;
    filter: blur(0);
    transform: none;
  }
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover { color: var(--tr-ink); }
}

@media (prefers-reduced-motion: reduce) {
  .p, .stage.shown .p { opacity: 1 !important; filter: none !important; transform: none !important; animation: none !important; }
}

:host([reduced-motion]) .p,
:host([reduced-motion]) .stage.shown .p { opacity: 1 !important; filter: none !important; transform: none !important; animation: none !important; }
`;

function segmentText(text, by) {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("zh-CN", { granularity: by === "char" ? "grapheme" : "word" });
    return Array.from(seg.segment(text), (x) => x.segment);
  }
  return by === "char" ? Array.from(text) : text.split(/(\s+)/);
}

export class DpTextReveal extends HTMLElement {
  static observedAttributes = ["text", "by", "stagger", "duration", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._by = "word";

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <p class="stage">
          <span class="sr"></span>
          <span class="visual" aria-hidden="true"></span>
        </p>
        <div class="bar">
          <div class="seg" role="group" aria-label="拆解粒度">
            <button class="seg-btn w-btn" type="button" aria-pressed="true">按词显现</button>
            <button class="seg-btn c-btn" type="button" aria-pressed="false">逐字显现</button>
          </div>
          <button class="replay-btn" type="button">重播入场</button>
        </div>
      </div>
    `;

    this._stage = this.shadowRoot.querySelector(".stage");
    this._sr = this.shadowRoot.querySelector(".sr");
    this._visual = this.shadowRoot.querySelector(".visual");
    this._wBtn = this.shadowRoot.querySelector(".w-btn");
    this._cBtn = this.shadowRoot.querySelector(".c-btn");

    this._wBtn.addEventListener("click", () => { this._by = "word"; this.setAttribute("by", "word"); this.replay(); });
    this._cBtn.addEventListener("click", () => { this._by = "char"; this.setAttribute("by", "char"); this.replay(); });
    this.shadowRoot.querySelector(".replay-btn").addEventListener("click", () => this.replay());
  }

  connectedCallback() {
    if (this.getAttribute("by")) this._by = this.getAttribute("by");
    this.replay();
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "by" && next) this._by = next;
    this._syncTokens();
    if (name === "text" || name === "by") this.replay();
  }

  get mode() { return this._by; }

  _syncTokens() {
    const stagger = Number(this.getAttribute("stagger")) || (this._by === "char" ? 24 : 46);
    const dur = Number(this.getAttribute("duration")) || 680;
    this.style.setProperty("--tr-stagger", `${stagger}ms`);
    this.style.setProperty("--tr-dur", `${dur}ms`);
    this._wBtn.setAttribute("aria-pressed", String(this._by === "word"));
    this._cBtn.setAttribute("aria-pressed", String(this._by === "char"));
  }

  replay() {
    this._syncTokens();
    const text = this.getAttribute("text") || "把细节做到位，文字就会自己站稳版面。";
    this._sr.textContent = text;
    this._stage.classList.remove("shown");
    this._visual.innerHTML = "";

    const pieces = segmentText(text, this._by);
    let idx = 0;
    for (const part of pieces) {
      if (/^\s+$/.test(part)) {
        this._visual.appendChild(document.createTextNode(part));
        continue;
      }
      const sp = document.createElement("span");
      sp.className = "p";
      sp.style.setProperty("--i", String(idx++));
      sp.textContent = part;
      this._visual.appendChild(sp);
    }

    void this._stage.offsetWidth;
    this._stage.classList.add("shown");
    this.dispatchEvent(new CustomEvent("dp-reveal", { bubbles: true, composed: true, detail: { by: this._by, count: idx } }));
  }
}

if (!customElements.get("dp-text-reveal")) {
  customElements.define("dp-text-reveal", DpTextReveal);
}
