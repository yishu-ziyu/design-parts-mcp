// dp-word-rotator.js — 零依赖原生自定义组件（轮换词标题）
// 固定标题骨架，仅轮换关键词并切换强调色；新词逐字错峰（18ms）从上方 0.5em、
// 模糊 5px 透明落定，位移按二阶弹簧积分可轻微过冲，模糊与透明度单调收敛。
//
// 属性：
//   line1:          标题第一行文案（可选）
//   prefix:         轮换词前固定文案（可选）
//   suffix:         轮换词后固定文案（可选）
//   words:          词表 JSON 数组 [{ text, color?, darkColor? }]（也可直接设 JS 属性 el.words）
//   palette:        "vivid" | "editorial" | "mono"   （默认 vivid）
//   align:          "center" | "left"                （默认 center）
//   theme:          "light" | "dark"                 （默认 light）
//   stagger:        逐字错峰间隔，默认 18（ms）
//   stiffness:      弹簧刚度，默认 420
//   damping:        弹簧阻尼，默认 30
//   mass:           弹簧质量，默认 0.9
//   blur:           入场模糊半径，默认 5（px）
//   period:         轮换周期，默认 6（s，支持 "6" / "6s" / "6000ms"）
//   hide-dots:      隐藏底部进度点（布尔属性）
//   reduced-motion: 减弱动效（布尔属性）
//
// 方法：next()、goTo(index)、replay()、pause()、resume()
// 事件：dp-word-change（detail: { index, word, color }）

const PALETTES = {
  light: {
    vivid: ["var(--dp-accent, #2558e8)", "#b8431c", "#7c3aed", "var(--dp-ink, #17181a)"],
    editorial: ["#2f6b4f", "#b4532a", "#8f6a20", "#4f5d75"],
    mono: ["var(--dp-ink, #17181a)", "#3d3d3a", "var(--dp-ink, #17181a)", "#52524e"],
  },
  dark: {
    vivid: ["var(--dp-accent, #5b8cff)", "#f08558", "#b287ff", "var(--dp-ink, #f2f2f0)"],
    editorial: ["#58b989", "#e08156", "#d8b057", "#92a4c4"],
    mono: ["var(--dp-ink, #f2f2f0)", "#c8c8c2", "var(--dp-ink, #f2f2f0)", "#a6a69e"],
  },
};

const STYLE = `
:host {
  display: block;
  font-family: var(--dp-font, inherit);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);
  --_ink: var(--wr-ink, var(--dp-ink, #17181a));
  --_dot-idle: rgba(23, 24, 26, 0.16);
  --_dot-hover: rgba(23, 24, 26, 0.32);
  --_focus: var(--dp-accent, #2558e8);
  color: var(--_ink);
  text-align: center;
}

:host([align="left"]) {
  text-align: left;
}

:host([theme="dark"]) {
  --_ink: var(--wr-ink, var(--dp-ink, #f2f2f0));
  --_dot-idle: rgba(255, 255, 255, 0.18);
  --_dot-hover: rgba(255, 255, 255, 0.38);
  --_focus: var(--dp-accent, #5b8cff);
}

* { box-sizing: border-box; }

.wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}

:host([align="left"]) .wrap {
  align-items: flex-start;
}

.heading {
  margin: 0;
  font-family: var(--dp-font, inherit);
  font-size: var(--wr-size, 22px);
  font-weight: var(--wr-weight, 550);
  line-height: var(--wr-line-height, 1.45);
  letter-spacing: var(--wr-tracking, -0.02em);
  color: var(--_ink);
}

.line1 {
  display: block;
}
.line1:empty {
  display: none;
}

.line2 {
  display: inline;
}

.word-slot {
  display: inline-block;
  vertical-align: baseline;
  text-align: left;
  white-space: nowrap;
  color: var(--_word-color, var(--_ink));
  transition: color 200ms var(--_ease-out);
  cursor: pointer;
}

.char {
  display: inline-block;
  will-change: transform, filter, opacity;
}

.dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  margin-top: var(--wr-dots-gap, 18px);
}

:host([align="left"]) .dots {
  justify-content: flex-start;
  margin-left: -6px;
}

:host([hide-dots]) .dots,
.dots:empty {
  display: none;
}

.dot {
  appearance: none;
  -webkit-appearance: none;
  border: 0;
  background: none;
  padding: 6px;
  margin: 0;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.dot::before {
  content: "";
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--_dot-idle);
  transition: background-color 280ms var(--_ease-out), transform 320ms var(--_ease-spring);
}

@media (hover: hover) and (pointer: fine) {
  .dot:hover::before {
    background: var(--_dot-hover);
  }
}

.dot[aria-current="true"]::before {
  background: var(--c, var(--_ink));
  transform: scale(1.4);
}

.dot:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 0;
}

:host([reduced-motion]) .word-slot,
:host([reduced-motion]) .dot::before {
  transition: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .word-slot,
  .dot::before {
    transition: none !important;
  }
}
`;

function splitGraphemes(text) {
  const str = String(text ?? "");
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return [...seg.segment(str)].map((s) => s.segment);
  }
  return [...str];
}

function parseMs(raw, fallback, defaultUnit = "ms") {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const s = String(raw).trim();
  const n = parseFloat(s);
  if (Number.isNaN(n)) return fallback;
  if (s.endsWith("ms")) return n;
  if (s.endsWith("s")) return n * 1000;
  return defaultUnit === "s" ? n * 1000 : n;
}

function normalizeWords(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (typeof item === "string") return { text: item };
      if (!item || typeof item !== "object") return null;
      const text = item.text ?? item.word ?? "";
      if (!text) return null;
      return {
        text: String(text),
        color: item.color ?? item.tint ?? null,
        darkColor: item.darkColor ?? item.darkTint ?? null,
      };
    })
    .filter(Boolean);
}

export class DpWordRotator extends HTMLElement {
  static observedAttributes = [
    "line1",
    "prefix",
    "suffix",
    "words",
    "palette",
    "align",
    "theme",
    "stagger",
    "stiffness",
    "damping",
    "mass",
    "blur",
    "period",
    "hide-dots",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._words = [];
    this._index = 0;
    this._cycleTimer = 0;
    this._swapTimer = 0;
    this._previewTimer = 0;
    this._paused = false;
    this._springCache = null;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="wrap" part="container">
        <div class="heading" part="heading" role="heading" aria-level="1">
          <span class="line1" part="line1" aria-hidden="true"></span>
          <span class="line2" aria-hidden="true">
            <span class="prefix" part="prefix"></span><span class="word-slot" part="word"></span><span class="suffix" part="suffix"></span>
          </span>
        </div>
        <div class="dots" part="dots" role="group" aria-label="轮换词切换"></div>
      </div>
    `;

    this._heading = root.querySelector(".heading");
    this._line1El = root.querySelector(".line1");
    this._prefixEl = root.querySelector(".prefix");
    this._wordEl = root.querySelector(".word-slot");
    this._suffixEl = root.querySelector(".suffix");
    this._dotsEl = root.querySelector(".dots");

    this._wordEl.addEventListener("click", () => this.next());
    this._dotsEl.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("button[data-i]");
      if (!btn) return;
      this.goTo(Number(btn.dataset.i));
    });
  }

  get words() {
    return this._words;
  }
  set words(list) {
    this._words = normalizeWords(list);
    this._index = 0;
    this._syncStatic();
    this._renderDots();
    if (this.isConnected) this.replay();
  }

  get index() {
    return this._index;
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get _cfg() {
    const stagger = Math.max(0, parseMs(this.getAttribute("stagger"), 18, "ms"));
    const stiffness = Math.max(60, parseFloat(this.getAttribute("stiffness")) || 420);
    const damping = Math.max(6, parseFloat(this.getAttribute("damping")) || 30);
    const mass = Math.max(0.2, parseFloat(this.getAttribute("mass")) || 0.9);
    const blurRaw = parseFloat(this.getAttribute("blur"));
    const blur = Number.isNaN(blurRaw) ? 5 : Math.max(0, blurRaw);
    const period = Math.max(1500, parseMs(this.getAttribute("period"), 6000, "s"));
    return { stagger, stiffness, damping, mass, blur, period };
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._words.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (Array.isArray(data)) this._words = normalizeWords(data);
        else if (data && typeof data === "object") {
          if (data.line1 && !this.hasAttribute("line1")) this.setAttribute("line1", data.line1);
          if (data.prefix && !this.hasAttribute("prefix")) this.setAttribute("prefix", data.prefix);
          if (data.suffix && !this.hasAttribute("suffix")) this.setAttribute("suffix", data.suffix);
          if (Array.isArray(data.words)) this._words = normalizeWords(data.words);
        }
      } catch {}
    }
    this._syncStatic();
    this._renderDots();
    if (this._words.length) {
      this._paint(this._index, true, false);
      this._startTimer();
    }
  }

  disconnectedCallback() {
    clearInterval(this._cycleTimer);
    clearTimeout(this._swapTimer);
    clearTimeout(this._previewTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "words" && newVal) {
      try {
        this._words = normalizeWords(JSON.parse(newVal));
        this._index = 0;
      } catch {}
      this._syncStatic();
      this._renderDots();
      if (this.isConnected) this.replay();
      return;
    }
    if (name === "line1" || name === "prefix" || name === "suffix") {
      this._syncStatic();
      return;
    }
    if (name === "palette" || name === "theme") {
      this._recolor();
      return;
    }
    if (name === "period") {
      if (this.isConnected && !this._paused) this._startTimer();
      return;
    }
    if (name === "stagger" || name === "stiffness" || name === "damping" || name === "mass" || name === "blur") {
      this._springCache = null;
      if (this.isConnected && oldVal !== null && this._words.length) {
        clearTimeout(this._previewTimer);
        this._previewTimer = setTimeout(() => this._paint(this._index, true, false), 160);
      }
    }
  }

  _colorFor(idx) {
    const mode = this.getAttribute("theme") === "dark" ? "dark" : "light";
    const palName = this.getAttribute("palette") || "vivid";
    const pal = PALETTES[mode][palName] ?? PALETTES[mode].vivid;
    const w = this._words[idx];
    if (palName === "vivid" && w) {
      if (mode === "dark" && w.darkColor) return w.darkColor;
      if (mode === "light" && w.color) return w.color;
    }
    return pal[idx % pal.length];
  }

  _syncStatic() {
    const line1 = this.getAttribute("line1") ?? "";
    const prefix = this.getAttribute("prefix") ?? "";
    const suffix = this.getAttribute("suffix") ?? "";
    this._line1El.textContent = line1;
    this._prefixEl.textContent = prefix;
    this._suffixEl.textContent = suffix;
    const allWords = this._words.map((w) => w.text).join("、");
    this._heading.setAttribute("aria-label", `${line1}${prefix}${allWords}${suffix}`);
  }

  _renderDots() {
    this._dotsEl.replaceChildren();
    if (this._words.length <= 1) return;
    this._words.forEach((w, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dot";
      btn.part.add("dot");
      btn.dataset.i = String(idx);
      btn.style.setProperty("--c", this._colorFor(idx));
      btn.setAttribute("aria-label", `切换到「${w.text}」`);
      if (idx === this._index) btn.setAttribute("aria-current", "true");
      this._dotsEl.append(btn);
    });
  }

  _recolor() {
    if (!this._words.length) return;
    this._wordEl.style.setProperty("--_word-color", this._colorFor(this._index));
    this._dotsEl.querySelectorAll(".dot").forEach((btn, idx) => {
      btn.style.setProperty("--c", this._colorFor(idx));
    });
  }

  // 二阶弹簧离散积分生成逐帧关键帧：位移允许自然过冲，模糊与透明度单调收敛到 1
  _springFrames() {
    const { stiffness, damping, mass, blur } = this._cfg;
    const key = `${stiffness}:${damping}:${mass}:${blur}`;
    if (this._springCache && this._springCache.key === key) return this._springCache;

    const dt = 1 / 120;
    let x = 0;
    let v = 0;
    let t = 0;
    const xs = [0];
    while (t < 2) {
      v += ((-stiffness * (x - 1) - damping * v) / mass) * dt;
      x += v * dt;
      t += dt;
      xs.push(x);
      if (Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01) break;
    }
    xs[xs.length - 1] = 1;

    const frames = xs.map((val, i) => {
      const k = Math.min(1, Math.max(0, val));
      return {
        offset: i / (xs.length - 1),
        transform: `translateY(${(-0.5 * (1 - val)).toFixed(4)}em)`,
        filter: `blur(${(blur * (1 - k)).toFixed(3)}px)`,
        opacity: k.toFixed(3),
      };
    });
    this._springCache = { key, frames, duration: Math.max(80, t * 1000) };
    return this._springCache;
  }

  _paint(idx, immediate, emit) {
    if (!this._words.length) return;
    const w = this._words[idx];
    const color = this._colorFor(idx);
    const cfg = this._cfg;

    this._dotsEl.querySelectorAll(".dot").forEach((btn, n) => {
      if (n === idx) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });

    const enter = () => {
      const prevW = this._wordEl.getBoundingClientRect().width;
      this._wordEl.style.setProperty("--_word-color", color);
      this._wordEl.replaceChildren();

      const chars = splitGraphemes(w.text);
      for (const ch of chars) {
        const span = document.createElement("span");
        span.className = "char";
        span.textContent = ch === " " ? "\u00a0" : ch;
        this._wordEl.append(span);
      }

      const nextW = this._wordEl.getBoundingClientRect().width;
      if (!immediate && !this._isReduced && prevW > 0 && nextW > 0 && Math.abs(nextW - prevW) > 1) {
        this._wordEl.animate([{ width: `${prevW}px` }, { width: `${nextW}px` }], {
          duration: 220,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        });
      }

      if (this._isReduced) {
        this._wordEl.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 180,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        });
      } else {
        const { frames, duration } = this._springFrames();
        [...this._wordEl.children].forEach((s, n) => {
          s.animate(frames, {
            duration,
            delay: n * cfg.stagger,
            fill: "backwards",
            easing: "linear",
          });
        });
      }

      if (emit) {
        this.dispatchEvent(
          new CustomEvent("dp-word-change", {
            bubbles: true,
            composed: true,
            detail: { index: idx, word: w.text, color },
          })
        );
      }
    };

    clearTimeout(this._swapTimer);
    const oldChars = [...this._wordEl.children];
    if (immediate || !oldChars.length) {
      enter();
      return;
    }

    // 旧词用强 ease-out 干脆退场并轻度虚化，再用新词逐字落定
    const outDur = this._isReduced ? 100 : 130;
    const outBlur = this._isReduced ? 0 : cfg.blur * 0.55;
    oldChars.forEach((s) => {
      s.animate(
        [
          { opacity: 1, filter: "blur(0px)" },
          { opacity: 0, filter: `blur(${outBlur.toFixed(2)}px)` },
        ],
        {
          duration: outDur,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          fill: "forwards",
        }
      );
    });
    this._swapTimer = setTimeout(enter, outDur);
  }

  _startTimer() {
    clearInterval(this._cycleTimer);
    if (this._paused || this._words.length <= 1) return;
    this._cycleTimer = setInterval(() => {
      this._index = (this._index + 1) % this._words.length;
      this._paint(this._index, false, true);
    }, this._cfg.period);
  }

  next() {
    if (this._words.length <= 1) return;
    this._index = (this._index + 1) % this._words.length;
    this._paint(this._index, false, true);
    this._startTimer();
  }

  goTo(idx) {
    if (!this._words.length) return;
    const target = ((Number(idx) % this._words.length) + this._words.length) % this._words.length;
    if (target === this._index) return;
    this._index = target;
    this._paint(this._index, false, true);
    this._startTimer();
  }

  replay() {
    if (!this._words.length) return;
    this._index = 0;
    this._wordEl.replaceChildren();
    this._paint(0, true, false);
    this._startTimer();
  }

  pause() {
    this._paused = true;
    clearInterval(this._cycleTimer);
  }

  resume() {
    this._paused = false;
    this._startTimer();
  }
}

if (!customElements.get("dp-word-rotator")) {
  customElements.define("dp-word-rotator", DpWordRotator);
}
