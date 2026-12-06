/**
 * <dp-blur-crossfade> — 模糊过渡自适应盒
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/motion/blur-crossfade）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 内容切换时旧内容柔焦淡出并微放大、新内容自 98% 锐化落位，同时外框平滑过渡至新高度零跳动。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 440px;
  min-width: 0;
  --bc-bg: var(--dp-surface, #ffffff);
  --bc-subtle: var(--dp-surface-subtle, #f4f5f7);
  --bc-ink: var(--dp-ink, #171717);
  --bc-ink-2: var(--dp-ink-2, #404040);
  --bc-muted: var(--dp-muted, #737373);
  --bc-accent: var(--dp-accent, #2558e8);
  --bc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --bc-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --bc-radius: var(--dp-radius, 14px);
  --bc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --bc-ok: #15803d;
  --bc-ok-soft: rgba(22, 163, 74, 0.14);
  --bc-dur: 420ms;
  --bc-blur: 10px;
  --bc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--bc-font);
  color: var(--bc-ink);
}

:host([theme="dark"]) {
  --bc-bg: var(--dp-surface, #1d1f24);
  --bc-subtle: var(--dp-surface-subtle, #262930);
  --bc-ink: var(--dp-ink, #f1f3f5);
  --bc-ink-2: var(--dp-ink-2, #cbd5e1);
  --bc-muted: var(--dp-muted, #94a3b8);
  --bc-accent: var(--dp-accent, #60a5fa);
  --bc-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --bc-line: var(--dp-line, rgba(255, 255, 255, 0.1));
  --bc-ok: #4ade80;
  --bc-ok-soft: rgba(74, 222, 128, 0.16);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.card {
  background: var(--bc-bg);
  border: 1px solid var(--bc-line);
  border-radius: var(--bc-radius);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.title { font-size: 14px; font-weight: 650; color: var(--bc-ink); }
.sub { font-size: 12px; color: var(--bc-muted); }

.act-btn {
  appearance: none;
  border: 1px solid var(--bc-ink);
  background: var(--bc-ink);
  color: var(--bc-bg);
  font-family: var(--bc-font);
  font-size: 12px;
  font-weight: 600;
  min-width: 82px;
  height: 32px;
  padding: 0 12px;
  border-radius: 9px;
  cursor: pointer;
  overflow: hidden;
  display: inline-grid;
  place-items: center;
  transition: transform 140ms var(--bc-ease);
}

.act-btn:active { transform: scale(0.97); }
.act-btn.done { background: var(--bc-ok); border-color: var(--bc-ok); color: #ffffff; }

.morph-box {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  background: var(--bc-subtle);
  border: 1px solid var(--bc-line);
  transition: height var(--bc-dur) var(--bc-ease);
}

.layer {
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.layer.leaving {
  position: absolute;
  inset: 0 0 auto 0;
  pointer-events: none;
  animation: bc-out var(--bc-dur) var(--bc-ease) both;
}

.layer.entering {
  animation: bc-in var(--bc-dur) var(--bc-ease) both;
}

.badge {
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 650;
  background: var(--bc-accent-soft);
  color: var(--bc-accent);
}

.badge.ok { background: var(--bc-ok-soft); color: var(--bc-ok); }

.copy {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--bc-ink-2);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.dots { display: inline-flex; align-items: center; gap: 5px; }
.dot {
  appearance: none;
  border: 0;
  padding: 0;
  height: 6px;
  width: 6px;
  border-radius: 999px;
  background: var(--bc-line);
  cursor: pointer;
  transition: width 220ms var(--bc-ease), background-color 220ms var(--bc-ease);
}
.dot[aria-current="true"] { width: 18px; background: var(--bc-ink); }

.next-btn {
  appearance: none;
  border: 1px solid var(--bc-line);
  background: var(--bc-bg);
  color: var(--bc-ink);
  font-family: var(--bc-font);
  font-size: 12px;
  font-weight: 600;
  height: 30px;
  padding: 0 11px;
  border-radius: 8px;
  cursor: pointer;
}

@keyframes bc-out {
  from { opacity: 1; filter: blur(0); transform: scale(1); }
  to { opacity: 0; filter: blur(var(--bc-blur)); transform: scale(1.015); }
}

@keyframes bc-in {
  from { opacity: 0; filter: blur(var(--bc-blur)); transform: scale(0.98); }
  to { opacity: 1; filter: blur(0); transform: scale(1); }
}

@media (hover: hover) and (pointer: fine) {
  .next-btn:hover { background: var(--bc-subtle); }
}

@media (prefers-reduced-motion: reduce) {
  .morph-box, .dot, .act-btn { transition-duration: 1ms !important; }
  .layer.leaving, .layer.entering { animation: none !important; }
}

:host([reduced-motion]) .morph-box,
:host([reduced-motion]) .dot,
:host([reduced-motion]) .act-btn { transition-duration: 1ms !important; }
:host([reduced-motion]) .layer.leaving,
:host([reduced-motion]) .layer.entering { animation: none !important; }
`;

export class DpBlurCrossfade extends HTMLElement {
  static observedAttributes = ["title", "subtitle", "duration", "blur", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._slides = [];
    this._idx = 0;
    this._pubState = "idle"; // idle | busy | done

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <div class="top">
          <div class="meta">
            <span class="title"></span>
            <span class="sub"></span>
          </div>
          <button class="act-btn" type="button" aria-live="polite">立即发布</button>
        </div>
        <div class="morph-box" aria-live="polite"></div>
        <div class="foot">
          <div class="dots" role="group" aria-label="切换内容页"></div>
          <button class="next-btn" type="button">下一条 →</button>
        </div>
      </div>
    `;

    this._titleEl = this.shadowRoot.querySelector(".title");
    this._subEl = this.shadowRoot.querySelector(".sub");
    this._actBtn = this.shadowRoot.querySelector(".act-btn");
    this._box = this.shadowRoot.querySelector(".morph-box");
    this._dots = this.shadowRoot.querySelector(".dots");

    this._actBtn.addEventListener("click", () => this.triggerPublish());
    this.shadowRoot.querySelector(".next-btn").addEventListener("click", () => this.next());
  }

  connectedCallback() { this._syncVars(); this._renderStatic(); this._renderSlide(false); }

  attributeChangedCallback() {
    this._syncVars();
    this._renderStatic();
  }

  set slides(arr) {
    this._slides = Array.isArray(arr) ? structuredClone(arr) : [];
    this._idx = 0;
    this._renderSlide(false);
  }

  get activeIndex() { return this._idx; }
  get publishState() { return this._pubState; }

  goTo(idx) {
    if (!this._slides.length) return;
    const next = ((idx % this._slides.length) + this._slides.length) % this._slides.length;
    if (next === this._idx) return;
    this._idx = next;
    this._renderSlide(true);
    this.dispatchEvent(new CustomEvent("dp-swap", { bubbles: true, composed: true, detail: { index: this._idx, id: this._slides[this._idx]?.id } }));
  }

  next() { this.goTo(this._idx + 1); }

  triggerPublish() {
    if (this._pubState === "busy") return;
    if (this._pubState === "done") {
      this._pubState = "idle";
      this._syncPubBtn();
      return;
    }
    this._pubState = "busy";
    this._syncPubBtn();
    const wait = this.hasAttribute("reduced-motion") ? 80 : 650;
    setTimeout(() => {
      this._pubState = "done";
      this._syncPubBtn();
      this.dispatchEvent(new CustomEvent("dp-publish", { bubbles: true, composed: true, detail: { state: "done" } }));
    }, wait);
  }

  _syncVars() {
    const dur = Number(this.getAttribute("duration")) || 420;
    const blur = Number(this.getAttribute("blur")) || 10;
    this.style.setProperty("--bc-dur", `${dur}ms`);
    this.style.setProperty("--bc-blur", `${blur}px`);
  }

  _renderStatic() {
    this._titleEl.textContent = this.getAttribute("title") || "版本 2.4 发布";
    this._subEl.textContent = this.getAttribute("subtitle") || "3 项变更 · 待发布";
    this._syncPubBtn();
  }

  _syncPubBtn() {
    this._actBtn.classList.toggle("done", this._pubState === "done");
    this._actBtn.textContent = this._pubState === "busy" ? "发布中…" : this._pubState === "done" ? "✓ 已发布" : "立即发布";
  }

  _buildLayer(s) {
    const el = document.createElement("div");
    el.className = "layer";
    el.innerHTML = `<span class="badge${s.tone === "ok" ? " ok" : ""}"></span><p class="copy"></p>`;
    el.querySelector(".badge").textContent = s.badge || "";
    el.querySelector(".copy").textContent = s.body || "";
    return el;
  }

  _renderDots() {
    this._dots.innerHTML = "";
    this._slides.forEach((s, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dot";
      b.setAttribute("aria-label", s.badge || `第 ${i + 1} 条`);
      b.setAttribute("aria-current", String(i === this._idx));
      b.addEventListener("click", () => this.goTo(i));
      this._dots.appendChild(b);
    });
  }

  _renderSlide(animate) {
    this._renderDots();
    const cur = this._slides[this._idx];
    if (!cur) return;

    const oldLayer = this._box.querySelector(".layer:not(.leaving)");
    const prevH = oldLayer ? this._box.offsetHeight : 0;

    // Clean any stale leaving layers
    this._box.querySelectorAll(".layer.leaving").forEach((n) => n.remove());

    const nextLayer = this._buildLayer(cur);
    if (animate && oldLayer && !this.hasAttribute("reduced-motion")) {
      this._box.style.height = `${prevH}px`;
      oldLayer.classList.remove("entering");
      oldLayer.classList.add("leaving");
      oldLayer.setAttribute("aria-hidden", "true");
      oldLayer.inert = true;

      nextLayer.classList.add("entering");
      this._box.appendChild(nextLayer);

      const targetH = nextLayer.offsetHeight;
      requestAnimationFrame(() => {
        this._box.style.height = `${targetH}px`;
      });

      const dur = Number(this.getAttribute("duration")) || 420;
      setTimeout(() => {
        oldLayer.remove();
        this._box.style.height = "";
      }, dur + 30);
    } else {
      this._box.innerHTML = "";
      this._box.style.height = "";
      this._box.appendChild(nextLayer);
    }
  }
}

if (!customElements.get("dp-blur-crossfade")) {
  customElements.define("dp-blur-crossfade", DpBlurCrossfade);
}
