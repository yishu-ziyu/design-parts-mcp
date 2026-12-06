// dp-transcript-follow.js — 零依赖原生自定义组件（转录跟随与回到当前位置）
// 播放时自动平滑滚动并将当前句锚定在可视区指定偏移处；
// 仅当真实用户滚动（滚轮、触控、滚动键、拖滚动条）时脱离跟随并浮出「回到当前位置」胶囊，
// 箭头实时指向当前行方向，点击平滑回到当前行并恢复跟随。
//
// 属性：
//   pill-position: "bottom-center" | "bottom-right"  （默认 bottom-center）
//   theme:         "light" | "dark"                  （默认 light）
//   follow:        跟随时当前行距顶像素，默认 78
//   rate:          播放倍速，默认 2
//   heading:       顶部标题（可选）
//   pill-label:    悬浮胶囊文案，默认 "回到当前位置"
//   no-header:     隐藏顶部播放条（布尔属性）
//   reduced-motion: 减弱动效（布尔属性）
//
// JS 属性：
//   items: Array<{ type?: "heading" | "line", time?: string, seconds?: number, text: string, duration?: number }>
//   也支持 <script type="application/json">{ heading, items }</script>
//
// 方法：jumpToCurrent(instant?), detach(), scrollByOffset(dy), play(), pause(), seek(sec), replay()
// 事件：
//   dp-follow-change  detail: { following: boolean, direction: "up" | "down" }
//   dp-line-select    detail: { index: number, time: string, seconds: number, text: string }

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 392px;
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  /* 浅色主题 */
  --_surface: var(--dp-surface, #ffffff);
  --_surface-fade-0: color-mix(in srgb, var(--dp-surface, #ffffff) 0%, transparent);
  --_pop-bg: var(--dp-surface, #ffffff);
  --_pop-hover: var(--dp-surface-subtle, #f5f5f3);
  --_ink: var(--dp-ink, #17181a);
  --_ink-2: var(--dp-ink-2, #3d3d3a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.085));
  --_wash: var(--dp-surface-subtle, rgba(23, 24, 26, 0.05));
  --_dash: var(--tf-accent, var(--dp-accent, #2558e8));
  --_scroll-thumb: color-mix(in srgb, var(--dp-ink, #17181a) 16%, transparent);
  --_focus: var(--dp-accent, #2558e8);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
  --_shadow-pop:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 2px 6px rgba(23, 24, 26, 0.06),
    0 14px 32px -10px rgba(23, 24, 26, 0.22);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1c1d21);
  --_surface-fade-0: color-mix(in srgb, var(--dp-surface, #1c1d21) 0%, transparent);
  --_pop-bg: color-mix(in srgb, var(--dp-surface, #1c1d21) 88%, #ffffff);
  --_pop-hover: color-mix(in srgb, var(--dp-surface, #1c1d21) 80%, #ffffff);
  --_ink: var(--dp-ink, #f2f2f0);
  --_ink-2: var(--dp-ink-2, #c8c8c2);
  --_muted: var(--dp-muted, #8b8b85);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_wash: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --_dash: var(--tf-accent, var(--dp-accent, #5b8cff));
  --_scroll-thumb: color-mix(in srgb, var(--dp-ink, #f2f2f0) 18%, transparent);
  --_focus: var(--dp-accent, #5b8cff);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.32),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.56);
  --_shadow-pop:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.16)),
    0 4px 12px rgba(0, 0, 0, 0.44),
    0 18px 36px -10px rgba(0, 0, 0, 0.64);
}

* {
  box-sizing: border-box;
}

.reader {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: var(--tf-height, 440px);
  overflow: hidden;
  border-radius: var(--tf-radius, var(--dp-radius, 20px));
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: var(--tf-shadow, var(--_shadow-card));
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  font-weight: 400;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  height: 54px;
  padding: 0 12px 0 20px;
  border-bottom: 1px solid var(--_hair);
}
:host([no-header]) header {
  display: none;
}

header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.clock {
  margin-left: auto;
  font-family: var(--dp-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  color: var(--_muted);
}

.rate-badge {
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  color: var(--_ink-2);
  padding: 0 6px;
  height: 20px;
  line-height: 20px;
  border-radius: 6px;
  background: var(--_wash);
  flex: none;
}

.pp {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--_ink);
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms var(--_ease-out), transform 120ms var(--_ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .pp:hover { background: var(--_wash); }
}
.pp:active { transform: scale(0.96); }
.pp:focus-visible { outline: 2px solid var(--_focus); outline-offset: 2px; }

.scroll-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
}

.scroll {
  position: relative;
  height: 100%;
  overflow-y: auto;
  padding: 16px 20px 124px;
  scrollbar-width: thin;
  scrollbar-color: var(--_scroll-thumb) transparent;
  overscroll-behavior: contain;
}
.scroll:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: -2px;
}

.sec-head {
  margin: 20px 0 12px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
}
.sec-head:first-child {
  margin-top: 0;
}

.ln {
  position: relative;
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  margin: 0 0 12px;
  padding: 0;
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  border-radius: 6px;
}
.ln:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 3px;
}

.ts {
  position: relative;
  z-index: 1;
  width: fit-content;
  height: fit-content;
  font-family: var(--dp-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  line-height: 24px;
  color: var(--_muted);
  transition: color 180ms var(--_ease-out);
}

.tx {
  font-size: 14px;
  line-height: 24px;
  color: var(--_ink-2);
  transition: color 180ms var(--_ease-out), opacity 180ms var(--_ease-out);
}

.ln.past .tx {
  opacity: 0.48;
}

@media (hover: hover) and (pointer: fine) {
  .ln:hover .tx {
    color: var(--_ink);
    opacity: 1;
  }
}

.ln.on .ts,
.ln.on .tx {
  color: var(--_ink);
  opacity: 1;
}

/* 2px 进度线：宽等于时间戳文字宽，沿当前段自上而下滑行 */
.pl {
  position: absolute;
  left: 0;
  top: 0;
  height: 2px;
  border-radius: 1px;
  background: var(--_dash);
  display: none;
  pointer-events: none;
  transition: transform 240ms linear;
}
.ln.on .pl {
  display: block;
}

.fade {
  position: absolute;
  left: 0;
  right: 10px;
  bottom: 0;
  height: 68px;
  background: linear-gradient(var(--_surface-fade-0), var(--_surface) 74%);
  pointer-events: none;
}
.fade.top {
  top: 0;
  bottom: auto;
  height: 22px;
  background: linear-gradient(var(--_surface), var(--_surface-fade-0));
}

/* 回到当前位置胶囊：scale(0.95) + opacity 进场，更快退场 */
.now-pill {
  position: absolute;
  left: 50%;
  bottom: 20px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 12px 0 9px;
  border: 0;
  border-radius: 999px;
  background: var(--_pop-bg);
  color: var(--_ink-2);
  box-shadow: var(--_shadow-pop);
  font-family: inherit;
  font-weight: 500;
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transform-origin: center bottom;
  opacity: 0;
  translate: -50% 6px;
  scale: 0.95;
  pointer-events: none;
  transition:
    opacity 130ms var(--_ease-out),
    translate 130ms var(--_ease-out),
    scale 130ms var(--_ease-out),
    background-color 120ms var(--_ease-out),
    color 120ms var(--_ease-out);
}

:host([pill-position="bottom-right"]) .now-pill {
  left: auto;
  right: 16px;
  transform-origin: right bottom;
  translate: 0 6px;
}

.now-pill.on {
  opacity: 1;
  translate: -50% 0;
  scale: 1;
  pointer-events: auto;
  transition:
    opacity 200ms var(--_ease-out),
    translate 200ms var(--_ease-out),
    scale 200ms var(--_ease-out),
    background-color 120ms var(--_ease-out),
    color 120ms var(--_ease-out);
}

:host([pill-position="bottom-right"]) .now-pill.on {
  translate: 0 0;
}

@media (hover: hover) and (pointer: fine) {
  .now-pill.on:hover {
    background: var(--_pop-hover);
    color: var(--_ink);
  }
}

.now-pill.on:active,
.now-pill.on.is-pressed {
  scale: 0.97;
}

.now-pill:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 2px;
}

.now-pill svg {
  flex: none;
  transition: transform 200ms var(--_ease-out);
}
.now-pill.up svg {
  transform: rotate(180deg);
}

:host([reduced-motion]) .now-pill,
:host([reduced-motion]) .now-pill svg,
:host([reduced-motion]) .tx,
:host([reduced-motion]) .ts,
:host([reduced-motion]) .pl,
:host([reduced-motion]) .pp {
  transition: opacity 140ms linear !important;
}
:host([reduced-motion]) .now-pill {
  scale: 1 !important;
  translate: -50% 0 !important;
}
:host([reduced-motion][pill-position="bottom-right"]) .now-pill {
  translate: 0 0 !important;
}

@media (prefers-reduced-motion: reduce) {
  .now-pill,
  .now-pill svg,
  .tx,
  .ts,
  .pl,
  .pp {
    transition: opacity 140ms linear !important;
  }
  .now-pill {
    scale: 1 !important;
    translate: -50% 0 !important;
  }
  :host([pill-position="bottom-right"]) .now-pill {
    translate: 0 0 !important;
  }
}
`;

function parseTime(t) {
  if (typeof t === "number" && Number.isFinite(t)) return t;
  return String(t ?? "0:00")
    .split(":")
    .reduce((acc, part) => acc * 60 + (Number(part) || 0), 0);
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export class DpTranscriptFollow extends HTMLElement {
  static observedAttributes = [
    "pill-position",
    "theme",
    "follow",
    "rate",
    "heading",
    "pill-label",
    "no-header",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._items = [];
    this._lines = [];
    this._time = 0;
    this._cur = -1;
    this._playing = true;
    this._following = true;
    this._direction = "down";
    this._raf = 0;
    this._lastNow = 0;
    this._pressTimer = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <section class="reader" part="reader" aria-label="转录正文">
        <header part="header">
          <h2 class="title" part="heading"></h2>
          <span class="clock" part="clock">0:00</span>
          <span class="rate-badge" part="rate">2×</span>
          <button class="pp" part="play-button" type="button" aria-label="暂停">
            <svg class="pp-icon" width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
              <rect x="3" y="2" width="3" height="10" rx="1"/>
              <rect x="8" y="2" width="3" height="10" rx="1"/>
            </svg>
          </button>
        </header>
        <div class="scroll-wrap">
          <div class="scroll" part="scroll" tabindex="0" aria-label="转录列表"></div>
          <div class="fade top" aria-hidden="true"></div>
          <div class="fade" aria-hidden="true"></div>
          <button class="now-pill" part="pill" type="button" inert>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5"/>
            </svg>
            <span class="pill-text">回到当前位置</span>
          </button>
        </div>
      </section>
    `;

    this._titleEl = root.querySelector(".title");
    this._clockEl = root.querySelector(".clock");
    this._rateEl = root.querySelector(".rate-badge");
    this._ppBtn = root.querySelector(".pp");
    this._ppIcon = root.querySelector(".pp-icon");
    this._scrollEl = root.querySelector(".scroll");
    this._pillBtn = root.querySelector(".now-pill");
    this._pillText = root.querySelector(".pill-text");

    const userDetach = () => {
      if (this._following) this._setFollowing(false);
    };

    this._scrollEl.addEventListener("wheel", userDetach, { passive: true });
    this._scrollEl.addEventListener("touchmove", userDetach, { passive: true });
    this._scrollEl.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) {
        userDetach();
      }
    });
    this._scrollEl.addEventListener("pointerdown", (e) => {
      if (e.target === this._scrollEl && e.offsetX > this._scrollEl.clientWidth) userDetach();
    });
    this._scrollEl.addEventListener("scroll", () => this._updateDirection(), { passive: true });

    this._pillBtn.addEventListener("click", () => this.jumpToCurrent());

    this._scrollEl.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(".ln[data-i]");
      if (!btn) return;
      const idx = Number(btn.dataset.i);
      const line = this._lines[idx];
      if (!line) return;
      this._setFollowing(true);
      this._setTime(line.s);
      this.dispatchEvent(
        new CustomEvent("dp-line-select", {
          bubbles: true,
          composed: true,
          detail: { index: idx, time: line.time, seconds: line.s, text: line.text },
        })
      );
    });

    this._ppBtn.addEventListener("click", () => {
      if (this._playing) this.pause();
      else this.play();
    });

    this._tick = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - this._lastNow) / 1000));
      this._lastNow = now;
      if (this._playing && this._lines.length) {
        this._setTime(this._time + dt * this.rate);
      }
      this._raf = requestAnimationFrame(this._tick);
    };
  }

  get items() {
    return this._items;
  }
  set items(list) {
    this._items = Array.isArray(list) ? list : [];
    this._renderItems();
    if (this._lines.length) {
      this._cur = -1;
      this._setTime(this._lines[0].s, { instant: true });
    }
  }

  get followOffset() {
    const v = parseFloat(this.getAttribute("follow"));
    return Number.isFinite(v) ? v : 78;
  }
  set followOffset(v) {
    this.setAttribute("follow", String(v));
  }

  get rate() {
    const v = parseFloat(this.getAttribute("rate"));
    return Number.isFinite(v) && v > 0 ? v : 2;
  }
  set rate(v) {
    this.setAttribute("rate", String(v));
  }

  get following() {
    return this._following;
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  connectedCallback() {
    const script = this.querySelector('script[type="application/json"]');
    if (script && !this._items.length) {
      try {
        const data = JSON.parse(script.textContent);
        if (data.heading && !this.hasAttribute("heading")) this.setAttribute("heading", data.heading);
        if (Array.isArray(data.items)) this._items = data.items;
      } catch {}
    }
    this._syncProps();
    this._renderItems();
    if (this._lines.length) {
      this._cur = -1;
      this._setTime(this._lines[0].s, { instant: true });
    }
    this._lastNow = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    clearTimeout(this._pressTimer);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncProps();
    if (name === "follow" && this._following) {
      this._scrollToCurrent();
    }
  }

  _syncProps() {
    this._titleEl.textContent = this.getAttribute("heading") ?? "";
    this._pillText.textContent = this.getAttribute("pill-label") || "回到当前位置";
    this._rateEl.textContent = `${+this.rate.toFixed(2)}×`;
    this._syncPlayIcon();
  }

  _syncPlayIcon() {
    this._ppBtn.setAttribute("aria-label", this._playing ? "暂停" : "播放");
    this._ppIcon.innerHTML = this._playing
      ? '<rect x="3" y="2" width="3" height="10" rx="1"/><rect x="8" y="2" width="3" height="10" rx="1"/>'
      : '<path d="M4 2.4v9.2a.6.6 0 0 0 .9.5l7.3-4.6a.6.6 0 0 0 0-1L4.9 1.9a.6.6 0 0 0-.9.5Z"/>';
  }

  _renderItems() {
    this._scrollEl.replaceChildren();
    this._lines = [];
    this._items.forEach((raw) => {
      if (raw.type === "heading") {
        const h = document.createElement("h3");
        h.className = "sec-head";
        h.textContent = raw.text ?? "";
        this._scrollEl.append(h);
        return;
      }
      const idx = this._lines.length;
      const seconds = typeof raw.seconds === "number" ? raw.seconds : parseTime(raw.time);
      const timeLabel = raw.time ?? formatTime(seconds);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ln";
      btn.dataset.i = String(idx);

      const ts = document.createElement("span");
      ts.className = "ts";
      ts.textContent = timeLabel;

      const tx = document.createElement("span");
      tx.className = "tx";
      tx.textContent = raw.text ?? "";

      const pl = document.createElement("i");
      pl.className = "pl";
      pl.setAttribute("aria-hidden", "true");

      btn.append(ts, tx, pl);
      this._scrollEl.append(btn);
      this._lines.push({ s: seconds, dur: raw.duration ?? 8, time: timeLabel, text: raw.text ?? "", el: btn, ts, pl });
    });

    this._lines.forEach((line, i) => {
      if (this._lines[i + 1]) {
        const span = this._lines[i + 1].s - line.s;
        line.dur = span > 0 ? span : 8;
      }
    });
  }

  _lineAt(t) {
    let idx = 0;
    for (let i = 0; i < this._lines.length; i++) {
      if (this._lines[i].s <= t) idx = i;
    }
    return idx;
  }

  _setTime(t, opt = {}) {
    if (!this._lines.length) return;
    this._time = t;
    let i = this._lineAt(this._time);
    const last = this._lines[this._lines.length - 1];
    if (this._time >= last.s + last.dur && i === this._lines.length - 1) {
      this._time = this._lines[0].s;
      i = 0;
    }
    const line = this._lines[i];
    const progress = Math.max(0, Math.min(1, (this._time - line.s) / line.dur));
    const changed = i !== this._cur;

    if (changed) {
      this._lines.forEach((x, k) => {
        x.el.classList.toggle("on", k === i);
        x.el.classList.toggle("past", k < i);
        x.el.setAttribute("aria-current", k === i ? "true" : "false");
      });
      this._cur = i;
      line.pl.style.width = `${line.ts.offsetWidth}px`;
    }

    line.pl.style.transform = `translateY(${progress * Math.max(0, line.el.offsetHeight - 2)}px)`;
    this._clockEl.textContent = formatTime(this._time);

    if (changed && !opt.noscroll) this._scrollToCurrent(opt.instant);
    if (changed) this._updateDirection();
  }

  _scrollToCurrent(instant = false) {
    if (!this._following || this._cur < 0) return;
    const line = this._lines[this._cur];
    if (!line) return;
    const y = Math.max(0, line.el.offsetTop - this.followOffset);
    this._scrollEl.scrollTo({
      top: y,
      behavior: instant || this._isReduced ? "instant" : "smooth",
    });
  }

  _updateDirection() {
    if (this._cur < 0) return;
    const line = this._lines[this._cur];
    if (!line) return;
    const up = line.el.offsetTop < this._scrollEl.scrollTop + this.followOffset;
    this._direction = up ? "up" : "down";
    this._pillBtn.classList.toggle("up", up);
  }

  _setFollowing(on, silent = false) {
    const next = Boolean(on);
    const changed = next !== this._following;
    this._following = next;
    this._pillBtn.classList.toggle("on", !next);
    this._pillBtn.inert = next;
    if (!next) this._updateDirection();
    if (changed && !silent) {
      this.dispatchEvent(
        new CustomEvent("dp-follow-change", {
          bubbles: true,
          composed: true,
          detail: { following: next, direction: this._direction },
        })
      );
    }
  }

  detach() {
    this._setFollowing(false);
  }

  scrollByOffset(dy) {
    this._scrollEl.scrollBy({
      top: dy,
      behavior: this._isReduced ? "instant" : "smooth",
    });
  }

  flashPillPress(ms = 120) {
    this._pillBtn.classList.add("is-pressed");
    clearTimeout(this._pressTimer);
    this._pressTimer = setTimeout(() => this._pillBtn.classList.remove("is-pressed"), ms);
  }

  jumpToCurrent(instant = false) {
    this._setFollowing(true);
    this._scrollToCurrent(instant);
  }

  play() {
    this._playing = true;
    this._lastNow = performance.now();
    this._syncPlayIcon();
  }

  pause() {
    this._playing = false;
    this._syncPlayIcon();
  }

  seek(seconds) {
    this._setTime(parseTime(seconds));
  }

  replay() {
    if (!this._lines.length) return;
    this._setFollowing(true, true);
    this._playing = true;
    this._syncPlayIcon();
    this._cur = -1;
    this._setTime(this._lines[0].s, { instant: true });
  }
}

if (!customElements.get("dp-transcript-follow")) {
  customElements.define("dp-transcript-follow", DpTranscriptFollow);
}
