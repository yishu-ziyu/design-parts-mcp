/**
 * <dp-tilt-card> — 3D 倾斜反光卡
 *
 * 视觉与交互参考 affectui.com（https://www.affectui.com/motion/tilt-card）公开展示形态，
 * 零依赖独立编写为原生 Web Component，未复制闭源源码。
 * 指针移入时以 requestAnimationFrame 批写 CSS 变量驱动 3D 倾斜与跟随柔光，移出平滑回正，触屏与减弱动效自动停用倾斜。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 360px;
  min-width: 0;
  --tc-bg: var(--dp-surface, #ffffff);
  --tc-subtle: var(--dp-surface-subtle, #f4f5f7);
  --tc-ink: var(--dp-ink, #171717);
  --tc-muted: var(--dp-muted, #737373);
  --tc-accent: var(--dp-accent, #2558e8);
  --tc-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.14));
  --tc-line: var(--dp-line, rgba(17, 24, 39, 0.12));
  --tc-radius: var(--dp-radius, 18px);
  --tc-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --tc-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --tc-persp: 900px;
  --rx: 0deg;
  --ry: 0deg;
  --sc: 1;
  --gx: 50%;
  --gy: 50%;
  --go: 0;
  font-family: var(--tc-font);
  color: var(--tc-ink);
}

:host([theme="dark"]) {
  --tc-bg: var(--dp-surface, #1d1f24);
  --tc-subtle: var(--dp-surface-subtle, #262930);
  --tc-ink: var(--dp-ink, #f1f3f5);
  --tc-muted: var(--dp-muted, #94a3b8);
  --tc-accent: var(--dp-accent, #60a5fa);
  --tc-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.2));
  --tc-line: var(--dp-line, rgba(255, 255, 255, 0.14));
}

*, *::before, *::after { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  perspective: var(--tc-persp);
}

.surface {
  position: relative;
  width: 100%;
  min-height: 204px;
  border-radius: var(--tc-radius);
  border: 1px solid var(--tc-line);
  background: var(--tc-bg);
  box-shadow: 0 14px 30px -14px rgba(17, 24, 39, 0.22);
  overflow: hidden;
  transform: rotateX(var(--rx)) rotateY(var(--ry)) scale(var(--sc));
  transform-style: preserve-3d;
  transition: transform 520ms cubic-bezier(0.22, 1.32, 0.36, 1), box-shadow 260ms ease-out;
  will-change: transform;
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.surface.active {
  transition: transform 90ms ease-out, box-shadow 220ms ease-out;
  box-shadow: 0 22px 40px -14px rgba(17, 24, 39, 0.32);
}

.surface:focus-within {
  box-shadow: 0 20px 36px -14px rgba(17, 24, 39, 0.28);
}

.accent-wash {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(circle at 86% 18%, var(--tc-accent-soft), transparent 56%),
    linear-gradient(135deg, transparent 42%, var(--tc-subtle) 100%);
  opacity: 0.9;
}

.glare {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: var(--go);
  background: radial-gradient(circle 190px at var(--gx) var(--gy), rgba(255, 255, 255, 0.48), transparent 72%);
  transition: opacity 240ms ease-out;
}

:host([theme="dark"]) .glare {
  background: radial-gradient(circle 190px at var(--gx) var(--gy), rgba(255, 255, 255, 0.18), transparent 72%);
}

.body {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  height: 100%;
}

.top { display: flex; align-items: center; justify-content: space-between; }
.brand { font-size: 14px; font-weight: 700; color: var(--tc-ink); letter-spacing: -0.01em; }
.badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--tc-accent-soft);
  color: var(--tc-accent);
  font-size: 11px;
  font-weight: 650;
}

.chip {
  width: 34px;
  height: 24px;
  border-radius: 5px;
  background: linear-gradient(135deg, #f3d27a, #d4a644);
  border: 1px solid rgba(0, 0, 0, 0.14);
}

.digits {
  font-family: var(--tc-mono);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--tc-ink);
}

.meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 11px;
}

.m-col { display: flex; flex-direction: column; gap: 2px; }
.m-lbl { color: var(--tc-muted); font-size: 10px; letter-spacing: 0.05em; }
.m-val { font-weight: 600; color: var(--tc-ink); }

.hint {
  font-size: 12px;
  color: var(--tc-muted);
}

@media (prefers-reduced-motion: reduce) {
  .surface { transform: none !important; transition-duration: 1ms !important; }
  .glare { display: none !important; }
}

:host([reduced-motion]) .surface { transform: none !important; transition-duration: 1ms !important; }
:host([reduced-motion]) .glare { display: none !important; }
`;

export class DpTiltCard extends HTMLElement {
  static observedAttributes = ["max-tilt", "glare", "brand", "member", "since", "digits", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._raf = 0;
    this._tilted = false;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="wrap">
        <div class="surface" part="surface" tabindex="0" aria-label="可倾斜展示卡">
          <div class="accent-wash" aria-hidden="true"></div>
          <div class="glare" aria-hidden="true"></div>
          <div class="body">
            <slot>
              <div class="top"><span class="brand"></span><span class="badge">PRO</span></div>
              <div class="chip" aria-hidden="true"></div>
              <div class="digits"></div>
              <div class="meta">
                <span class="m-col"><span class="m-lbl">持卡成员</span><span class="m-val m-member"></span></span>
                <span class="m-col"><span class="m-lbl">加入年份</span><span class="m-val m-since"></span></span>
              </div>
            </slot>
          </div>
        </div>
        <span class="hint">移动鼠标划过卡片体验 3D 倾斜与高光跟随</span>
      </div>
    `;

    this._surf = this.shadowRoot.querySelector(".surface");
    this._glare = this.shadowRoot.querySelector(".glare");
    this._brandEl = this.shadowRoot.querySelector(".brand");
    this._digitsEl = this.shadowRoot.querySelector(".digits");
    this._memberEl = this.shadowRoot.querySelector(".m-member");
    this._sinceEl = this.shadowRoot.querySelector(".m-since");

    this._surf.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || this.hasAttribute("reduced-motion")) return;
      this._scheduleTilt(e.clientX, e.clientY);
    });
    this._surf.addEventListener("pointerleave", () => this.resetTilt());
  }

  connectedCallback() { this._sync(); }
  attributeChangedCallback() { this._sync(); }
  disconnectedCallback() { cancelAnimationFrame(this._raf); }

  get isTilted() { return this._tilted; }

  tiltAt(nx, ny) {
    const maxTilt = Number(this.getAttribute("max-tilt")) || 10;
    const rx = ((0.5 - ny) * 2 * maxTilt).toFixed(2);
    const ry = ((nx - 0.5) * 2 * maxTilt).toFixed(2);
    const showGlare = this.getAttribute("glare") !== "false";
    this._tilted = true;
    this._surf.classList.add("active");
    this.style.setProperty("--rx", `${rx}deg`);
    this.style.setProperty("--ry", `${ry}deg`);
    this.style.setProperty("--sc", "1.02");
    this.style.setProperty("--gx", `${(nx * 100).toFixed(1)}%`);
    this.style.setProperty("--gy", `${(ny * 100).toFixed(1)}%`);
    this.style.setProperty("--go", showGlare ? "1" : "0");
  }

  resetTilt() {
    cancelAnimationFrame(this._raf);
    this._tilted = false;
    this._surf.classList.remove("active");
    this.style.setProperty("--rx", "0deg");
    this.style.setProperty("--ry", "0deg");
    this.style.setProperty("--sc", "1");
    this.style.setProperty("--go", "0");
  }

  _scheduleTilt(cx, cy) {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => {
      const rect = this._surf.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (cx - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (cy - rect.top) / rect.height));
      this.tiltAt(nx, ny);
    });
  }

  _sync() {
    this._brandEl.textContent = this.getAttribute("brand") || "Studio Pass";
    this._digitsEl.textContent = this.getAttribute("digits") || "•••• •••• •••• 4821";
    this._memberEl.textContent = this.getAttribute("member") || "设计工程团队";
    this._sinceEl.textContent = this.getAttribute("since") || "2026 / 12";
    this._glare.hidden = this.getAttribute("glare") === "false";
  }
}

if (!customElements.get("dp-tilt-card")) {
  customElements.define("dp-tilt-card", DpTiltCard);
}
