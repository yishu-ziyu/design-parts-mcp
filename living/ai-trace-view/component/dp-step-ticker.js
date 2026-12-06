// dp-step-ticker.js — 零依赖原生自定义组件（AI 当前步骤状态行）
// 单行展示多步任务的实时进展：换步时先按 --top-fade 模糊淡出，等待 swap-delay 后切换新文案再淡入；
// 全部完成后收起左侧状态图标，平稳切到总结句与来源图标叠片。
//
// 属性：
//   variant:        "pill" | "inline"            （默认 inline；pill 为悬浮胶囊）
//   tone:           "neutral" | "accent"         （默认 neutral；accent 为松绿）
//   theme:          "light" | "dark"             （默认 light）
//   fade-duration:  淡入淡出时长，默认 280ms     （同步 --top-fade）
//   blur:           换字模糊半径，默认 4px       （同步 --top-blur）
//   swap-delay:     换字延迟毫秒数，默认 180
//   working-label:  首步前的过渡文案，默认 "正在处理…"
//   summary:        结束时的总结文案（也可用 JS 属性或 JSON 脚本传入）
//   loop:           自动循环演示（布尔属性，生产使用默认不循环）
//   reduced-motion: 减弱动效（布尔属性）
//
// JS 属性：steps、summary、sources、swapDelay
// 方法：replay()、setStep(index)、complete(summary?, sources?)
// 事件：
//   dp-step-change  detail: { index, step }
//   dp-complete     detail: { summary, sources }
//   dp-toggle       detail: { expanded }

const DEFAULT_SOURCE_ICONS = {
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
};

const STYLE = `
:host {
  display: block;
  min-width: 0;
  --_fade: var(--top-fade, 280ms);
  --_blur: var(--top-blur, 4px);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_accent: var(--dp-accent, #2558e8);
  --_live: var(--dp-accent, #2558e8);
  --_shimmer-base: var(--dp-ink-2, #3d3d3a);
  --_shimmer-hi: color-mix(in srgb, var(--dp-ink, #17181a) 22%, var(--dp-surface, #ffffff));
  --_chip-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.042));
  --_chip-border: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --_pill-bg: var(--dp-surface, #f6f6f4);
  --_pill-border: var(--dp-line, rgba(23, 24, 26, 0.09));
  --_pill-shadow: 0 1px 2px rgba(23, 24, 26, 0.05), 0 4px 12px -6px rgba(23, 24, 26, 0.12);
  --_ring: var(--dp-surface, #ffffff);
  --_focus: var(--dp-accent, #2558e8);
  --_radius: var(--dp-radius, 8px);
  --_chip-radius: min(var(--dp-radius, 6px), 8px);
  --_ic-code: #2f3033;
}

:host([tone="accent"]) {
  --_live: var(--dp-accent, #2558e8);
  --_shimmer-base: var(--dp-accent, #2558e8);
  --_shimmer-hi: color-mix(in srgb, var(--dp-accent, #2558e8) 38%, #ffffff);
  --_chip-bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.09));
  --_chip-border: color-mix(in srgb, var(--dp-accent, #2558e8) 22%, transparent);
  --_pill-bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.08));
  --_pill-border: color-mix(in srgb, var(--dp-accent, #2558e8) 24%, transparent);
  --_focus: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, transparent);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #d0d0ca);
  --_muted: var(--dp-muted, #8b8b85);
  --_accent: var(--dp-accent, #5b8cff);
  --_live: var(--dp-accent, #5b8cff);
  --_shimmer-base: var(--dp-ink-2, #b8b8b2);
  --_shimmer-hi: #ffffff;
  --_chip-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_chip-border: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.07));
  --_pill-bg: var(--dp-surface, #26282e);
  --_pill-border: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_pill-shadow: 0 1px 2px rgba(0, 0, 0, 0.32), 0 8px 20px -8px rgba(0, 0, 0, 0.50);
  --_ring: var(--dp-surface, #1c1d21);
  --_focus: var(--dp-accent, #5b8cff);
  --_ic-code: #4d515c;
}

:host([theme="dark"][tone="accent"]) {
  --_live: var(--dp-accent, #5b8cff);
  --_shimmer-base: var(--dp-accent, #5b8cff);
  --_shimmer-hi: color-mix(in srgb, var(--dp-accent, #5b8cff) 32%, #ffffff);
  --_chip-bg: var(--dp-accent-soft, rgba(91, 140, 255, 0.16));
  --_chip-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 30%, transparent);
  --_pill-bg: var(--dp-accent-soft, rgba(91, 140, 255, 0.14));
  --_pill-border: color-mix(in srgb, var(--dp-accent, #5b8cff) 28%, transparent);
  --_focus: var(--dp-accent, #5b8cff);
}

:host([variant="pill"]) {
  --_ring: var(--_pill-bg);
}

* { box-sizing: border-box; }

.ticker {
  appearance: none;
  border: 0;
  margin: 0;
  padding: 0 4px;
  margin-left: -4px;
  background: var(--_surface);
  display: inline-flex;
  align-items: center;
  max-width: calc(100% + 4px);
  min-width: 0;
  height: 28px;
  border-radius: var(--_radius);
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 13px;
  line-height: 1.4;
  color: var(--_muted);
  text-align: left;
  cursor: pointer;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 140ms var(--_ease-out),
    box-shadow 180ms var(--_ease-out),
    padding 180ms var(--_ease-out);
}

:host([variant="pill"]) .ticker {
  margin-left: 0;
  max-width: 100%;
  height: 32px;
  padding: 0 11px 0 10px;
  border-radius: 999px;
  background: var(--_pill-bg);
  box-shadow: inset 0 0 0 0.5px var(--_pill-border), var(--_pill-shadow);
}

@media (hover: hover) and (pointer: fine) {
  .ticker:hover {
    background: var(--_wash);
  }
  :host([variant="pill"]) .ticker:hover {
    background: var(--_pill-bg);
    box-shadow: inset 0 0 0 0.5px var(--_pill-border), var(--_pill-shadow), inset 0 0 0 999px var(--_wash);
  }
}

.ticker:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

/* 左侧运行状态图标：完成时收起宽度，让总结句平稳贴左 */
.live {
  width: 16px;
  height: 16px;
  flex: none;
  margin-right: 8px;
  color: var(--_live);
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    opacity var(--_fade) ease,
    width var(--_fade) var(--_ease-out),
    margin-right var(--_fade) var(--_ease-out);
}

.ticker.done .live {
  opacity: 0;
  width: 0;
  margin-right: 0;
}

.live svg {
  width: 16px;
  height: 16px;
  display: block;
  flex: none;
}

/* 换步核心：模糊淡出 -> 延迟换内容 -> 淡入 */
.lab {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  white-space: nowrap;
  transition: opacity var(--_fade) ease, filter var(--_fade) ease;
}

.lab.out {
  opacity: 0;
  filter: blur(var(--_blur));
}

.v {
  color: var(--_ink-2);
  flex: none;
  font-weight: 450;
}

.tail {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--_muted);
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 6px 0 4px;
  margin: 0 4px;
  flex: none;
  border-radius: var(--_chip-radius);
  background: var(--_chip-bg);
  box-shadow: inset 0 0 0 0.5px var(--_chip-border);
  color: var(--_ink);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}

.src {
  width: 12px;
  height: 12px;
  flex: none;
  display: block;
}

.stack {
  display: inline-flex;
  align-items: center;
  margin: 0 2px 0 8px;
  flex: none;
}

.stack .src {
  margin-left: -3px;
  border-radius: 3px;
  box-shadow: 0 0 0 1.5px var(--_ring);
}

.stack .src:first-child {
  margin-left: 0;
}

.sum {
  color: var(--_ink-2);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.car {
  width: 12px;
  height: 12px;
  margin-left: 4px;
  flex: none;
  stroke: var(--_muted);
  fill: none;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 240ms var(--_ease-out);
}

.car.down {
  transform: rotate(90deg);
}

/* 动词光带：1.5s 一轮线性掠过 */
.sh {
  background: linear-gradient(
    100deg,
    var(--_shimmer-base) 30%,
    var(--_shimmer-hi) 50%,
    var(--_shimmer-base) 70%
  );
  background-size: 280% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: dp-ticker-sh 1.5s linear infinite;
}

@keyframes dp-ticker-sh {
  from { background-position: 130% 0; }
  to { background-position: -60% 0; }
}

:host([reduced-motion]) .lab,
:host([reduced-motion]) .live {
  transition-property: opacity;
}
:host([reduced-motion]) .lab.out {
  filter: none;
}
:host([reduced-motion]) .sh {
  animation: none;
  background: none;
  -webkit-text-fill-color: currentColor;
}
:host([reduced-motion]) .car {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .lab,
  .live {
    transition-property: opacity;
  }
  .lab.out {
    filter: none;
  }
  .sh {
    animation: none;
    background: none;
    -webkit-text-fill-color: currentColor;
  }
  .car {
    transition: none;
  }
}
`;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSourceIcon(src, icons = DEFAULT_SOURCE_ICONS) {
  const key = typeof src === "string" ? src : src?.icon || src?.key || "";
  const preset = icons[key] || DEFAULT_SOURCE_ICONS[key];
  const color = (typeof src === "object" && src?.color) || preset?.color || "#6a87b5";
  const inner =
    (typeof src === "object" && src?.svg) ||
    preset?.svg ||
    '<circle cx="6" cy="6" r="2.5" fill="#fff"/>';
  return `<svg class="src" viewBox="0 0 12 12" aria-hidden="true"><rect width="12" height="12" rx="3" fill="${color}"/>${inner}</svg>`;
}

function renderChip(chip, icons = DEFAULT_SOURCE_ICONS) {
  if (!chip) return "";
  const key = typeof chip === "string" ? chip : chip.icon || chip.key || "";
  const preset = icons[key] || DEFAULT_SOURCE_ICONS[key];
  const label = (typeof chip === "object" && chip.label) || preset?.label || String(chip);
  return `<span class="chip">${renderSourceIcon(chip, icons)}${escapeHtml(label)}</span>`;
}

export class DpStepTicker extends HTMLElement {
  static registerSourceIcons(map) {
    if (map && typeof map === "object") Object.assign(DEFAULT_SOURCE_ICONS, map);
  }
  static observedAttributes = [
    "variant",
    "tone",
    "theme",
    "fade-duration",
    "blur",
    "swap-delay",
    "working-label",
    "summary",
    "loop",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._steps = [];
    this._summary = "";
    this._sources = [];
    this._sourceIcons = null;
    this._doneAt = null;
    this._loopEnd = null;
    this._swapDelay = 180;
    this._key = "";
    this._currentIndex = -1;
    this._completed = false;
    this._expanded = false;
    this._swapTimer = 0;
    this._raf = 0;
    this._t0 = 0;
    this._playing = false;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open", delegatesFocus: true });
    root.innerHTML = `
      <style>${STYLE}</style>
      <button class="ticker" part="ticker" type="button" aria-expanded="false">
        <span class="live" part="indicator" aria-hidden="true">
          <svg viewBox="0 0 16 16">
            <circle cx="5" cy="5" r="2" fill="currentColor"/>
            <circle cx="5" cy="11" r="2" fill="currentColor" opacity=".55"/>
            <circle cx="11" cy="8" r="2" fill="currentColor" opacity=".8"/>
          </svg>
        </span>
        <span class="lab" part="label" role="status" aria-live="polite"></span>
      </button>
    `;
    this._btn = root.querySelector(".ticker");
    this._lab = root.querySelector(".lab");

    this._btn.addEventListener("click", () => {
      this._expanded = !this._expanded;
      this._btn.setAttribute("aria-expanded", String(this._expanded));
      const car = this._lab.querySelector(".car");
      if (car && this._completed) car.classList.toggle("down", this._expanded);
      this.dispatchEvent(
        new CustomEvent("dp-toggle", {
          bubbles: true,
          composed: true,
          detail: { expanded: this._expanded, completed: this._completed },
        })
      );
    });
  }

  get sourceIcons() {
    return this._sourceIcons ? { ...DEFAULT_SOURCE_ICONS, ...this._sourceIcons } : { ...DEFAULT_SOURCE_ICONS };
  }
  set sourceIcons(map) {
    this._sourceIcons = map && typeof map === "object" ? { ...map } : null;
  }

  get steps() {
    return this._steps;
  }
  set steps(list) {
    this._steps = Array.isArray(list) ? list : [];
    if (this.isConnected && this._steps.length) this.replay();
  }

  get summary() {
    return this._summary || this.getAttribute("summary") || "";
  }
  set summary(val) {
    this._summary = val == null ? "" : String(val);
    if (this._completed) this._renderSummary(true);
  }

  get sources() {
    return this._sources;
  }
  set sources(list) {
    this._sources = Array.isArray(list) ? list : [];
    if (this._completed) this._renderSummary(true);
  }

  get swapDelay() {
    return this._swapDelay;
  }
  set swapDelay(v) {
    const n = Number(v);
    this._swapDelay = Number.isFinite(n) && n >= 0 ? n : 180;
  }

  get currentIndex() {
    return this._currentIndex;
  }

  get completed() {
    return this._completed;
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._steps.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (Array.isArray(data.steps)) this._steps = data.steps;
        if (typeof data.summary === "string") this._summary = data.summary;
        if (Array.isArray(data.sources)) this._sources = data.sources;
        if (typeof data.doneAt === "number") this._doneAt = data.doneAt;
        if (typeof data.loopEnd === "number") this._loopEnd = data.loopEnd;
        if (typeof data.workingLabel === "string" && !this.hasAttribute("working-label")) {
          this.setAttribute("working-label", data.workingLabel);
        }
      } catch {}
    }
    this._syncProps();
    if (this._steps.length) {
      this.replay();
    } else if (this.summary) {
      this.complete();
    } else {
      this._renderWorking(true);
    }
  }

  disconnectedCallback() {
    this._stopPlayback();
    clearTimeout(this._swapTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
  }

  _syncProps() {
    const fade = this.getAttribute("fade-duration");
    if (fade !== null && fade !== "") {
      this.style.setProperty("--top-fade", /^\d+(\.\d+)?$/.test(fade) ? `${fade}ms` : fade);
    } else {
      this.style.removeProperty("--top-fade");
    }

    const blur = this.getAttribute("blur");
    if (blur !== null && blur !== "") {
      this.style.setProperty("--top-blur", /^\d+(\.\d+)?$/.test(blur) ? `${blur}px` : blur);
    } else {
      this.style.removeProperty("--top-blur");
    }

    const delay = this.getAttribute("swap-delay");
    if (delay !== null && delay !== "") {
      const n = parseFloat(delay);
      if (Number.isFinite(n) && n >= 0) this._swapDelay = n;
    } else {
      this._swapDelay = 180;
    }
  }

  _stopPlayback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._playing = false;
  }

  _caret(down) {
    return `<svg class="car${down ? " down" : ""}" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>`;
  }

  _swapContent(html, key, done, immediate = false) {
    if (key === this._key && !immediate) return;
    this._key = key;
    clearTimeout(this._swapTimer);

    const commit = () => {
      this._lab.innerHTML = html;
      this._btn.classList.toggle("done", done);
      this._lab.classList.remove("out");
    };

    const delay = immediate ? 0 : this._isReduced ? Math.min(this._swapDelay, 60) : this._swapDelay;
    if (delay === 0 || !this._lab.innerHTML) {
      commit();
      return;
    }
    this._lab.classList.add("out");
    this._swapTimer = setTimeout(commit, delay);
  }

  _renderWorking(immediate = false) {
    const working = this.getAttribute("working-label") || "正在处理…";
    this._completed = false;
    this._currentIndex = -1;
    this._btn.setAttribute("aria-expanded", "false");
    this._swapContent(`<span class="v sh">${escapeHtml(working)}</span>${this._caret(false)}`, "working", false, immediate);
  }

  _renderStep(index, immediate = false) {
    const step = this._steps[index];
    if (!step) return;
    this._completed = false;
    this._currentIndex = index;
    this._expanded = true;
    this._btn.setAttribute("aria-expanded", "true");

    let html = "";
    if (step.verb || step.chip || step.tail) {
      const verb = step.verb ? `<span class="v sh">${escapeHtml(step.verb)}</span>` : "";
      const chip = step.chip ? renderChip(step.chip, this.sourceIcons) : "";
      const tail = step.tail ? `<span class="tail">${escapeHtml(step.tail)}</span>` : "";
      html = `${verb}${chip}${tail}${this._caret(true)}`;
    } else {
      html = `<span class="v sh">${escapeHtml(step.label || "")}</span>${this._caret(true)}`;
    }

    const key = `step-${index}`;
    const changed = key !== this._key;
    this._swapContent(html, key, false, immediate);
    if (changed) {
      this.dispatchEvent(
        new CustomEvent("dp-step-change", {
          bubbles: true,
          composed: true,
          detail: { index, step },
        })
      );
    }
  }

  _renderSummary(immediate = false) {
    const text = this.summary || `已完成 ${this._steps.length} 个步骤`;
    const icons = this._sources.map((s) => renderSourceIcon(s, this.sourceIcons)).join("");
    const stack = icons ? `<span class="stack" part="sources">${icons}</span>` : "";
    const wasCompleted = this._completed;
    this._completed = true;
    this._expanded = false;
    this._btn.setAttribute("aria-expanded", "false");
    this._swapContent(
      `<span class="sum">${escapeHtml(text)}</span>${stack}${this._caret(false)}`,
      `done:${text}:${this._sources.length}`,
      true,
      immediate
    );
    if (!wasCompleted) {
      this.dispatchEvent(
        new CustomEvent("dp-complete", {
          bubbles: true,
          composed: true,
          detail: { summary: text, sources: this._sources },
        })
      );
    }
  }

  setStep(index) {
    this._stopPlayback();
    if (index < 0) {
      this._renderWorking(false);
      return;
    }
    const clamped = Math.max(0, Math.min(this._steps.length - 1, Math.floor(index)));
    this._renderStep(clamped, false);
  }

  complete(summary, sources) {
    this._stopPlayback();
    if (typeof summary === "string") this._summary = summary;
    if (Array.isArray(sources)) this._sources = sources;
    this._renderSummary(false);
  }

  replay() {
    this._stopPlayback();
    clearTimeout(this._swapTimer);
    this._key = "";
    this._completed = false;
    this._currentIndex = -1;

    if (!this._steps.length) {
      this._renderWorking(true);
      return;
    }

    const schedule = this._steps.map((s, i) => {
      const at = typeof s.at === "number" ? s.at : 550 + i * 1650;
      return at;
    });
    const lastAt = schedule[schedule.length - 1] ?? 0;
    const doneAt = typeof this._doneAt === "number" ? this._doneAt : lastAt + 2400;
    const loopEnd = typeof this._loopEnd === "number" ? this._loopEnd : doneAt + 3000;

    this._t0 = performance.now();
    this._playing = true;
    this._renderWorking(true);

    const tick = (now) => {
      if (!this._playing) return;
      let elapsed = now - this._t0;
      if (elapsed >= loopEnd) {
        if (this.hasAttribute("loop")) {
          this._t0 = now;
          elapsed = 0;
          this._key = "";
          this._completed = false;
          this._renderWorking(false);
        } else {
          this._stopPlayback();
          return;
        }
      }

      if (elapsed >= doneAt) {
        this._renderSummary(false);
        if (!this.hasAttribute("loop")) {
          this._stopPlayback();
          return;
        }
      } else {
        let activeIdx = -1;
        for (let i = 0; i < schedule.length; i++) {
          if (elapsed >= schedule[i]) activeIdx = i;
        }
        if (activeIdx < 0) {
          this._renderWorking(false);
        } else {
          this._renderStep(activeIdx, false);
        }
      }

      this._raf = requestAnimationFrame(tick);
    };

    this._raf = requestAnimationFrame(tick);
  }
}

if (!customElements.get("dp-step-ticker")) {
  customElements.define("dp-step-ticker", DpStepTicker);
}
