/**
 * <dp-number-ticker> — 逐位滚动数字
 *
 * 开源移植自 flohoeller/affectui（motion/number-ticker.tsx）
 * Original Copyright (c) 2026 Florian Höller (adfects), MIT License
 *
 * 零依赖重写为原生 Web Component，接入 Studio --dp-* 语义变量：
 * 每一位数字都是独立的 0-9-0 纵列滚轮，增大向上滚、减小向下滚，
 * 千分位逗号与货币符号原地不动，读屏器通过 sr-only 直读完整数值。
 */

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 420px;
  min-width: 0;
  --nt-bg: var(--dp-surface, #ffffff);
  --nt-subtle: var(--dp-surface-subtle, #f4f5f7);
  --nt-ink: var(--dp-ink, #171717);
  --nt-muted: var(--dp-muted, #737373);
  --nt-accent: var(--dp-accent, #2558e8);
  --nt-accent-soft: var(--dp-accent-soft, rgba(37, 88, 232, 0.13));
  --nt-line: var(--dp-line, rgba(17, 24, 39, 0.1));
  --nt-radius: var(--dp-radius, 14px);
  --nt-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --nt-lh: 1.18em;
  --nt-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--nt-font);
  color: var(--nt-ink);
}

:host([theme="dark"]) {
  --nt-bg: var(--dp-surface, #1d1f24);
  --nt-subtle: var(--dp-surface-subtle, #262930);
  --nt-ink: var(--dp-ink, #f1f3f5);
  --nt-muted: var(--dp-muted, #94a3b8);
  --nt-accent: var(--dp-accent, #60a5fa);
  --nt-accent-soft: var(--dp-accent-soft, rgba(96, 165, 250, 0.18));
  --nt-line: var(--dp-line, rgba(255, 255, 255, 0.1));
}

*, *::before, *::after { box-sizing: border-box; }

.card {
  background: var(--nt-bg);
  border: 1px solid var(--nt-line);
  border-radius: var(--nt-radius);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.caption {
  font-size: 12px;
  font-weight: 600;
  color: var(--nt-muted);
}

.ticker {
  position: relative;
  display: inline-flex;
  font-size: 38px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: var(--nt-lh);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--nt-ink);
}

@media (max-width: 400px) {
  .ticker { font-size: 30px; }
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

.track {
  display: inline-flex;
  align-items: flex-start;
  height: var(--nt-lh);
  line-height: var(--nt-lh);
}

.col {
  display: inline-block;
  height: var(--nt-lh);
  overflow: hidden;
  -webkit-mask-image: linear-gradient(transparent, #000 15%, #000 85%, transparent);
  mask-image: linear-gradient(transparent, #000 15%, #000 85%, transparent);
}

.stack {
  display: flex;
  flex-direction: column;
  will-change: transform;
}

.cell, .static {
  display: block;
  height: var(--nt-lh);
  text-align: center;
}

.static { color: var(--nt-accent); }

.controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}

.btn {
  appearance: none;
  border: 1px solid var(--nt-line);
  background: var(--nt-subtle);
  color: var(--nt-ink);
  font-family: var(--nt-font);
  font-size: 12px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 140ms var(--nt-ease);
}

.btn.accent {
  background: var(--nt-accent-soft);
  border-color: var(--nt-accent);
  color: var(--nt-accent);
}

@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--nt-bg); }
}

@media (prefers-reduced-motion: reduce) {
  .btn { transition-duration: 1ms !important; }
}

:host([reduced-motion]) .btn { transition-duration: 1ms !important; }
`;

const mod10 = (n) => ((n % 10) + 10) % 10;
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

function splitParts(text) {
  const chars = Array.from(text);
  const parts = [];
  let d = 0, s = 0;
  for (let i = chars.length - 1; i >= 0; i--) {
    const c = chars[i];
    if (c >= "0" && c <= "9") parts.unshift({ key: `d${d++}`, digit: c.charCodeAt(0) - 48 });
    else parts.unshift({ key: `s${s++}`, char: c });
  }
  return parts;
}

export class DpNumberTicker extends HTMLElement {
  static observedAttributes = ["value", "prefix", "suffix", "label", "duration", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._val = 0;
    this._prev = 0;
    this._rolls = new Map();
    this._stacks = new Map();
    this._raf = 0;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="card" part="surface">
        <span class="caption"></span>
        <span class="ticker" aria-live="polite">
          <span class="sr"></span>
          <span class="track" aria-hidden="true"></span>
        </span>
        <div class="controls">
          <button class="btn dec-btn" type="button">−1,250</button>
          <button class="btn accent inc-btn" type="button">+2,480</button>
          <button class="btn zero-btn" type="button">归零重滚</button>
        </div>
      </div>
    `;

    this._capEl = this.shadowRoot.querySelector(".caption");
    this._srEl = this.shadowRoot.querySelector(".sr");
    this._trackEl = this.shadowRoot.querySelector(".track");

    this.shadowRoot.querySelector(".dec-btn").addEventListener("click", () => this.step(-1250));
    this.shadowRoot.querySelector(".inc-btn").addEventListener("click", () => this.step(2480));
    this.shadowRoot.querySelector(".zero-btn").addEventListener("click", () => this.replayFromZero());
  }

  connectedCallback() {
    const init = Number(this.getAttribute("value"));
    this._val = Number.isFinite(init) ? init : 48240;
    this._render(false);
    // Roll in gently from 0 on initial mount unless reduced-motion
    if (!this.hasAttribute("reduced-motion")) {
      const target = this._val;
      this._rolls.clear();
      this._prev = 0;
      this._val = target;
      this._animateTo(target, true);
    }
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
  }

  attributeChangedCallback(name, _old, next) {
    if (name === "value" && next !== null) {
      const num = Number(next);
      if (Number.isFinite(num) && num !== this._val) this.setValue(num);
    } else {
      this._capEl.textContent = this.getAttribute("label") || "本月累计处理量";
    }
  }

  get value() { return this._val; }

  setValue(next) {
    const num = Math.max(0, Math.round(Number(next) || 0));
    const up = num >= this._val;
    this._prev = this._val;
    this._val = num;
    this._animateTo(num, up);
    this.dispatchEvent(new CustomEvent("dp-value-change", { bubbles: true, composed: true, detail: { value: num } }));
  }

  step(delta) {
    this.setValue(this._val + delta);
  }

  replayFromZero() {
    const target = this._val || 48240;
    this._rolls.clear();
    this._prev = 0;
    this._animateTo(target, true);
  }

  _format(num) {
    const pre = this.getAttribute("prefix") || "";
    const suf = this.getAttribute("suffix") || "";
    return `${pre}${new Intl.NumberFormat("en-US").format(num)}${suf}`;
  }

  _render(keepPositions) {
    this._capEl.textContent = this.getAttribute("label") || "本月累计处理量";
    const text = this._format(this._val);
    this._srEl.textContent = text;
    const parts = splitParts(text);

    this._trackEl.innerHTML = "";
    this._stacks.clear();
    for (const p of parts) {
      if ("digit" in p) {
        const col = document.createElement("span");
        col.className = "col";
        const stack = document.createElement("span");
        stack.className = "stack";
        stack.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<span class="cell">${n}</span>`).join("");
        const pos = keepPositions ? (this._rolls.get(p.key)?.pos ?? 0) : p.digit;
        stack.style.transform = `translateY(${(-mod10(pos) / 11) * 100}%)`;
        this._stacks.set(p.key, stack);
        col.appendChild(stack);
        this._trackEl.appendChild(col);
      } else {
        const st = document.createElement("span");
        st.className = "static";
        st.textContent = p.char;
        this._trackEl.appendChild(st);
      }
    }
    return parts;
  }

  _animateTo(target, up) {
    cancelAnimationFrame(this._raf);
    this._val = target;
    const parts = this._render(true);
    const reduce = this.hasAttribute("reduced-motion") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const keys = new Set();

    for (const p of parts) {
      if (!("digit" in p)) continue;
      keys.add(p.key);
      const r = this._rolls.get(p.key) || { pos: 0, from: 0, to: 0 };
      const delta = up ? mod10(p.digit - r.pos) : -mod10(r.pos - p.digit);
      r.from = r.pos;
      r.to = r.pos + delta;
      if (reduce) r.pos = r.from = r.to;
      this._rolls.set(p.key, r);
    }
    for (const k of this._rolls.keys()) if (!keys.has(k)) this._rolls.delete(k);

    const apply = () => {
      for (const [k, r] of this._rolls) {
        const el = this._stacks.get(k);
        if (el) el.style.transform = `translateY(${(-mod10(r.pos) / 11) * 100}%)`;
      }
    };
    if (reduce) { apply(); return; }

    const dur = Math.max(120, Number(this.getAttribute("duration")) || 820);
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const e = easeOutQuart(t);
      for (const r of this._rolls.values()) r.pos = r.from + (r.to - r.from) * e;
      apply();
      if (t < 1) this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }
}

if (!customElements.get("dp-number-ticker")) {
  customElements.define("dp-number-ticker", DpNumberTicker);
}
