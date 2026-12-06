// dp-day-timeline.js — 零依赖原生自定义组件（日程时间轴）
// 一天的竖向时间轴：日程块按起止时间摆放，时间重叠的自动并排。
// 按住日程块上下拖动改时间：块跟手走，一个虚线框按 15 分钟一格标出将要落下的位置；
// 拖出当天范围有渐增阻尼，松手按速度投影吸附到最近一格，落位途中可以再次抓住。
// 拖底边改时长。键盘：↑↓ 挪一格，Shift+↑↓ 改结束时间，回车打开。
//
// 日程写成子元素（只当数据读，拖动后组件会把新时间写回 data-start / data-end）：
//   <dp-day-timeline start-hour="9" end-hour="18" now="14:20" aria-label="周三的日程">
//     <option value="standup" data-start="09:30" data-end="10:00">晨会</option>
//     <option value="review" data-start="14:00" data-end="15:30" data-tone="accent">设计评审</option>
//   </dp-day-timeline>
// 也可以用 JS 传入：el.events = [{ id, title, start: "09:30", end: "10:00", tone? }]
//
// 属性：
//   start-hour / end-hour: 显示的起止整点，默认 9 / 18
//   step:      吸附粒度（分钟），默认 15
//   now:       当前时间线，"HH:MM" 或 "auto"（跟随系统时间）；不写则不显示
//   density:   "comfortable" | "compact"   （默认 comfortable：每小时 44px；compact：32px）
//   theme:     "light" | "dark"            （默认 light）
//   duration:  松手落位时长，默认 260       （同步 --tl-dur）
//   readonly:  布尔属性，只看不能拖
//   reduced-motion / aria-label
//
// data-tone 可选："accent"（松绿）、"warn"（琥珀），不写为中性灰。
//
// 事件：
//   dp-move       detail: { id, start, end, previous: { start, end }, kind: "move" | "resize" }
//   dp-drag-step  detail: { id, start, end }   拖动途中每越过一格
//   dp-select     detail: { id }               点选
//   dp-open       detail: { id }               回车或空格

const STYLE = `
:host {
  display: block;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_hour: var(--tl-hour, 44px);
  --_gutter: var(--tl-gutter, 48px);
  --_dur: var(--tl-dur, 260ms);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  --_surface: var(--tl-surface, var(--dp-surface, #ffffff));
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #8a8a86);
  --_hair: var(--dp-line, rgba(23, 24, 26, 0.08));
  --_slot: color-mix(in srgb, var(--dp-ink, #17181a) 30%, transparent);
  --_n-bg: var(--dp-surface-subtle, rgba(23, 24, 26, 0.06));
  --_n-bar: var(--dp-muted, #6a6c73);
  --_n-ink: var(--dp-ink, #17181a);
  --_a-bg: var(--dp-accent-soft, rgba(37, 88, 232, 0.11));
  --_a-bar: var(--dp-accent, #2558e8);
  --_a-ink: var(--dp-accent, #1d46be);
  --_w-bg: rgba(186, 122, 22, 0.14);
  --_w-bar: #b47a16;
  --_w-ink: #73490a;
  --_radius: var(--dp-radius, 8px);
  --_lift:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.14)),
    0 2px 4px rgba(23, 24, 26, 0.06),
    0 12px 24px -8px rgba(23, 24, 26, 0.26);
}
:host([theme="dark"]) {
  --_surface: var(--tl-surface, var(--dp-surface, #1c1d21));
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #8b8b85);
  --_hair: var(--dp-line, rgba(255, 255, 255, 0.10));
  --_slot: color-mix(in srgb, var(--dp-ink, #f2f2f0) 36%, transparent);
  --_n-bg: var(--dp-surface-subtle, rgba(255, 255, 255, 0.09));
  --_n-bar: var(--dp-muted, #9a9ca4);
  --_n-ink: var(--dp-ink, #f2f2f0);
  --_a-bg: var(--dp-accent-soft, rgba(91, 140, 255, 0.18));
  --_a-bar: var(--dp-accent, #5b8cff);
  --_a-ink: color-mix(in srgb, var(--dp-accent, #5b8cff) 72%, #ffffff);
  --_w-bg: rgba(224, 164, 60, 0.18);
  --_w-bar: #e0a43c;
  --_w-ink: #f1cf8f;
  --_lift:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.18)),
    0 4px 10px rgba(0, 0, 0, 0.40),
    0 14px 28px -8px rgba(0, 0, 0, 0.62);
}
:host([density="compact"]) { --_hour: var(--tl-hour, 32px); }

* { box-sizing: border-box; }

.grid {
  position: relative;
  height: calc(var(--_hours, 9) * var(--_hour));
  margin: 8px 0;
  background: var(--_surface);
  border-radius: var(--_radius);
  user-select: none;
  -webkit-user-select: none;
}
.hl {
  position: absolute;
  left: 0;
  top: calc(var(--_n) * var(--_hour));
  width: calc(var(--_gutter) - 10px);
  translate: 0 -50%;
  text-align: right;
  font-size: 12px;
  line-height: 1;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}
.hr {
  position: absolute;
  left: var(--_gutter);
  right: 0;
  top: calc(var(--_n) * var(--_hour));
  border-top: 1px solid var(--_hair);
}
.col { position: absolute; left: var(--_gutter); right: 0; top: 0; bottom: 0; }

.ev {
  --_bg: var(--_n-bg);
  --_bar: var(--_n-bar);
  --_e-ink: var(--_n-ink);
  position: absolute;
  left: calc(var(--_l, 0) * 100%);
  width: calc(var(--_w, 1) * 100% - 3px);
  translate: 0 var(--_dy, 0px);
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 4px 8px 4px 13px;
  border-radius: var(--_radius);
  background: linear-gradient(var(--_bg), var(--_bg)), var(--_surface);
  color: var(--_e-ink);
  overflow: hidden;
  cursor: grab;
  touch-action: none;
  outline: none;
  transition:
    left 200ms var(--_ease-out),
    width 200ms var(--_ease-out),
    scale 160ms var(--_ease-out),
    box-shadow 160ms var(--_ease-out);
}
.ev[data-tone="accent"] { --_bg: var(--_a-bg); --_bar: var(--_a-bar); --_e-ink: var(--_a-ink); }
.ev[data-tone="warn"] { --_bg: var(--_w-bg); --_bar: var(--_w-bar); --_e-ink: var(--_w-ink); }
.ev::before {
  content: "";
  position: absolute;
  left: 4px;
  top: 4px;
  bottom: 4px;
  width: 3px;
  border-radius: 2px;
  background: var(--_bar);
}
.ev.settle {
  transition:
    translate var(--_dur) var(--_ease-out),
    left 200ms var(--_ease-out),
    width 200ms var(--_ease-out),
    scale 160ms var(--_ease-out),
    box-shadow 160ms var(--_ease-out);
}
.ev.lift { z-index: 5; scale: 1.015; box-shadow: var(--_lift); cursor: grabbing; }
.ev[data-selected] { box-shadow: inset 0 0 0 1.5px var(--_bar); }
.ev.lift[data-selected] { box-shadow: inset 0 0 0 1.5px var(--_bar), var(--_lift); }
.ev:focus-visible { outline: 2px solid var(--_ink); outline-offset: 1px; z-index: 4; }
:host([readonly]) .ev { cursor: default; }

.tt {
  font-size: 13px;
  font-weight: 550;
  line-height: 1.25;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm { font-size: 12px; line-height: 1.2; opacity: 0.72; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ev.short { flex-direction: row; align-items: center; gap: 6px; padding-top: 0; padding-bottom: 0; }
.ev.short .tt { flex: 1 1 auto; min-width: 0; }
.ev.short .tm { flex: 0 0 auto; min-width: 0; overflow: hidden; }
/* 并排变窄时优先保证标题完整，短块直接隐藏与时间轴重复的时间副文 */
.ev.narrow { padding-left: 11px; padding-right: 6px; }
.ev.narrow .tt { font-size: 12px; }
.ev.short.narrow .tm { display: none; }

.grip { position: absolute; left: 0; right: 0; bottom: 0; height: 8px; cursor: ns-resize; }
.grip::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: 2px;
  width: 18px;
  height: 3px;
  margin-left: -9px;
  border-radius: 2px;
  background: var(--_bar);
  opacity: 0;
  transition: opacity 120ms ease;
}
.ev:focus-visible .grip::after, .ev.lift .grip::after { opacity: 0.6; }
@media (hover: hover) and (pointer: fine) {
  .ev:hover .grip::after { opacity: 0.6; }
}
:host([readonly]) .grip { display: none; }

/* 落点框：只在拖动时出现，按吸附粒度一格一格跳 */
.slot {
  position: absolute;
  left: 0;
  right: 3px;
  border-radius: 8px;
  border: 1.5px dashed var(--_slot);
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease, top 90ms var(--_ease-out), height 90ms var(--_ease-out);
}
.slot.on { opacity: 1; }

.now { position: absolute; left: -5px; right: 0; height: 0; border-top: 1.5px solid var(--_ink); pointer-events: none; z-index: 3; }
.now::before {
  content: "";
  position: absolute;
  left: -3px;
  top: -4.5px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--_ink);
}
.now[hidden] { display: none; }

.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

:host([reduced-motion]) .ev,
:host([reduced-motion]) .slot,
:host([reduced-motion]) .grip::after { transition: none !important; scale: 1 !important; }
@media (prefers-reduced-motion: reduce) {
  .ev, .slot, .grip::after { transition: none !important; scale: 1 !important; }
}
`;

const toMin = (s) => {
  const [h, m] = String(s ?? "").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
const fmt = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rubber = (over, dim = 64) => (1 - 1 / ((over * 0.55) / dim + 1)) * dim;

// 时间重叠的日程分到并排的列里：同一簇里谁先空出来就接着用那一列
function packColumns(events) {
  const out = new Map();
  const sorted = [...events].sort((a, b) => a.s - b.s || b.e - a.e);
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const colEnds = [];
    for (const ev of cluster) {
      let c = colEnds.findIndex((end) => end <= ev.s);
      if (c < 0) {
        c = colEnds.length;
        colEnds.push(ev.e);
      } else colEnds[c] = ev.e;
      out.set(ev.id, { col: c, cols: 1 });
    }
    for (const ev of cluster) out.get(ev.id).cols = colEnds.length;
    cluster = [];
    clusterEnd = -1;
  };
  for (const ev of sorted) {
    if (cluster.length && ev.s >= clusterEnd) flush();
    cluster.push(ev);
    clusterEnd = Math.max(clusterEnd, ev.e);
  }
  if (cluster.length) flush();
  return out;
}

export class DpDayTimeline extends HTMLElement {
  static observedAttributes = [
    "start-hour",
    "end-hour",
    "step",
    "now",
    "density",
    "theme",
    "duration",
    "readonly",
    "reduced-motion",
    "aria-label",
  ];

  constructor() {
    super();
    this._eventsProp = null;
    this._events = [];
    this._els = new Map();
    this._drag = null;
    this._selected = null;
    this._nowTimer = 0;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="grid" part="grid" role="group">
        <div class="lines" aria-hidden="true"></div>
        <div class="col" part="column">
          <div class="slot" aria-hidden="true"></div>
          <div class="now" part="now" aria-hidden="true" hidden></div>
        </div>
        <div class="sr" aria-live="polite"></div>
      </div>
    `;
    this._grid = root.querySelector(".grid");
    this._lines = root.querySelector(".lines");
    this._col = root.querySelector(".col");
    this._slot = root.querySelector(".slot");
    this._now = root.querySelector(".now");
    this._sr = root.querySelector(".sr");

    this._mo = new MutationObserver((records) => {
      if (records.some((r) => r.target !== this || r.type === "childList")) this._readAndRender();
    });
    this._ro = new ResizeObserver(() => {
      if (!this._drag?.moved) this._layout();
    });

    this._col.addEventListener("pointerdown", (e) => this._onDown(e));
    this._col.addEventListener("pointermove", (e) => this._onMove(e));
    this._col.addEventListener("pointerup", (e) => this._onUp(e, false));
    this._col.addEventListener("pointercancel", (e) => this._onUp(e, true));
    this._col.addEventListener("keydown", (e) => this._onKey(e));
    this._col.addEventListener("transitionend", (e) => {
      if (e.propertyName === "translate") e.target.classList?.remove("settle");
    });
  }

  get events() {
    return this._events.map((ev) => ({ id: ev.id, title: ev.title, start: fmt(ev.s), end: fmt(ev.e), tone: ev.tone }));
  }
  set events(list) {
    this._eventsProp = Array.isArray(list) ? list : null;
    this._readAndRender();
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }
  get _step() {
    return Math.max(5, Number(this.getAttribute("step")) || 15);
  }
  get _day() {
    const start = clamp(Number(this.getAttribute("start-hour") ?? 9) || 0, 0, 23);
    const end = clamp(Number(this.getAttribute("end-hour") ?? 18) || 24, start + 1, 24);
    return { start: start * 60, end: end * 60, hours: end - start };
  }
  // 每分钟对应多少像素，按实际渲染高度量，换密度或改 --tl-hour 后都准
  get _ppm() {
    const d = this._day;
    return this._col.offsetHeight / (d.end - d.start) || 0;
  }

  connectedCallback() {
    this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
    this._ro.observe(this._grid);
    this._renderFrame();
    this._readAndRender();
    this._syncNow();
  }

  disconnectedCallback() {
    this._mo.disconnect();
    this._ro.disconnect();
    clearInterval(this._nowTimer);
  }

  attributeChangedCallback(name, _old, val) {
    if (name === "aria-label") {
      if (val === null) this._grid.removeAttribute("aria-label");
      else this._grid.setAttribute("aria-label", val);
      return;
    }
    if (name === "duration") {
      if (val === null || val === "") this.style.removeProperty("--tl-dur");
      else this.style.setProperty("--tl-dur", /^\d+(\.\d+)?$/.test(val) ? `${val}ms` : val);
      return;
    }
    if (!this.isConnected) return;
    if (name === "start-hour" || name === "end-hour") {
      this._renderFrame();
      this._layout();
      this._placeNow();
    } else if (name === "now") this._syncNow();
    else if (name === "density") requestAnimationFrame(() => { this._layout(); this._placeNow(); });
  }

  _renderFrame() {
    const d = this._day;
    this._grid.style.setProperty("--_hours", String(d.hours));
    this._lines.textContent = "";
    for (let n = 0; n <= d.hours; n++) {
      const label = document.createElement("div");
      label.className = "hl";
      label.style.setProperty("--_n", String(n));
      label.textContent = fmt(d.start + n * 60);
      const line = document.createElement("div");
      line.className = "hr";
      line.style.setProperty("--_n", String(n));
      this._lines.append(label, line);
    }
  }

  _readAndRender() {
    const raw =
      this._eventsProp ??
      [...this.children]
        .filter((el) => el.hasAttribute("value"))
        .map((el) => ({
          id: el.getAttribute("value"),
          title: el.textContent.trim(),
          start: el.dataset.start,
          end: el.dataset.end,
          tone: el.dataset.tone ?? "",
        }));
    this._events = raw.map((r) => {
      const s = toMin(r.start);
      return { id: String(r.id), title: String(r.title ?? r.id), tone: r.tone ?? "", s, e: Math.max(toMin(r.end), s + 5) };
    });
    for (const el of this._els.values()) el.remove();
    this._els.clear();
    for (const ev of this._events) {
      const el = document.createElement("div");
      el.className = "ev";
      el.setAttribute("part", "event");
      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.dataset.id = ev.id;
      if (ev.tone) el.dataset.tone = ev.tone;
      if (ev.id === this._selected) el.toggleAttribute("data-selected", true);
      const tt = document.createElement("span");
      tt.className = "tt";
      tt.textContent = ev.title;
      const tm = document.createElement("span");
      tm.className = "tm";
      const grip = document.createElement("span");
      grip.className = "grip";
      grip.setAttribute("aria-hidden", "true");
      el.append(tt, tm, grip);
      this._col.append(el);
      this._els.set(ev.id, el);
    }
    this._layout();
  }

  _paintTime(el, s, e) {
    el.querySelector(".tm").textContent = `${fmt(s)} – ${fmt(e)}`;
  }

  _layout() {
    const ppm = this._ppm;
    if (!ppm) return;
    const d = this._day;
    const cols = packColumns(this._events);
    for (const ev of this._events) {
      const el = this._els.get(ev.id);
      if (!el) continue;
      const top = (ev.s - d.start) * ppm + 1;
      const height = Math.max(18, (ev.e - ev.s) * ppm - 2);
      el._top = top;
      el.style.top = `${top}px`;
      el.style.height = `${height}px`;
      const c = cols.get(ev.id);
      el.style.setProperty("--_l", String(c.col / c.cols));
      el.style.setProperty("--_w", String(1 / c.cols));
      el.classList.toggle("short", height < 36);
      el.classList.toggle("narrow", c.cols > 1);
      this._paintTime(el, ev.s, ev.e);
      el.title = `${ev.title}（${fmt(ev.s)} – ${fmt(ev.e)}）`;
      el.setAttribute("aria-label", `${ev.title}，${fmt(ev.s)} 到 ${fmt(ev.e)}`);
    }
  }

  _syncNow() {
    clearInterval(this._nowTimer);
    if (this.getAttribute("now") === "auto") this._nowTimer = setInterval(() => this._placeNow(), 30000);
    this._placeNow();
  }

  _placeNow() {
    const raw = this.getAttribute("now");
    const d = this._day;
    let min = null;
    if (raw === "auto") {
      const t = new Date();
      min = t.getHours() * 60 + t.getMinutes();
    } else if (raw) min = toMin(raw);
    const show = min !== null && min >= d.start && min <= d.end && this._ppm > 0;
    this._now.hidden = !show;
    if (show) this._now.style.top = `${(min - d.start) * this._ppm}px`;
  }

  _select(id) {
    this._selected = id;
    for (const [key, el] of this._els) el.toggleAttribute("data-selected", key === id);
  }

  _visualTop(el) {
    return el.getBoundingClientRect().top - this._col.getBoundingClientRect().top;
  }

  // 从当前看到的位置滑到新的落位：先把位置换成终点，再用位移补回视觉差，然后过渡到 0
  _settle(el, fromVisualTop) {
    this._layout();
    if (this._isReduced) {
      el.style.setProperty("--_dy", "0px");
      return;
    }
    el.classList.remove("settle");
    el.style.setProperty("--_dy", `${fromVisualTop - el._top}px`);
    void el.offsetHeight;
    el.classList.add("settle");
    el.style.setProperty("--_dy", "0px");
  }

  _commit(ev, s, e, kind) {
    const previous = { start: fmt(ev.s), end: fmt(ev.e) };
    const changed = s !== ev.s || e !== ev.e;
    ev.s = s;
    ev.e = e;
    if (!changed) return false;
    if (!this._eventsProp) {
      const child = [...this.children].find((c) => c.getAttribute("value") === ev.id);
      if (child) {
        child.dataset.start = fmt(s);
        child.dataset.end = fmt(e);
        this._mo.takeRecords();
      }
    }
    this._sr.textContent = `${ev.title} 改到 ${fmt(s)} 到 ${fmt(e)}`;
    this.dispatchEvent(
      new CustomEvent("dp-move", {
        bubbles: true,
        composed: true,
        detail: { id: ev.id, start: fmt(s), end: fmt(e), previous, kind },
      })
    );
    return true;
  }

  _onDown(e) {
    if (e.button !== 0) return;
    const el = e.target.closest?.(".ev");
    if (!el) return;
    const ev = this._events.find((x) => x.id === el.dataset.id);
    if (!ev) return;
    const visualTop = this._visualTop(el);
    // 落位途中再次按住：把块钉在此刻看到的位置，从这里继续拖
    el.classList.remove("settle");
    el.style.setProperty("--_dy", `${visualTop - el._top}px`);
    this._drag = {
      id: e.pointerId,
      el,
      ev,
      mode: e.target.closest(".grip") ? "resize" : "move",
      startY: e.clientY,
      originTop: visualTop,
      top: visualTop,
      s: ev.s,
      e: ev.e,
      moved: false,
      samples: [{ y: e.clientY, t: e.timeStamp }],
    };
  }

  _onMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id || this.hasAttribute("readonly")) return;
    const dy = e.clientY - d.startY;
    const ppm = this._ppm;
    const day = this._day;
    const step = this._step;
    if (!d.moved) {
      if (Math.abs(dy) < 4) return;
      d.moved = true;
      this._col.setPointerCapture(e.pointerId);
      d.el.classList.add("lift");
      this._select(d.ev.id);
    }
    d.samples.push({ y: e.clientY, t: e.timeStamp });
    if (d.samples.length > 6) d.samples.shift();

    const dur = d.ev.e - d.ev.s;
    let s = d.s;
    let end = d.e;
    if (d.mode === "move") {
      const maxTop = (day.end - day.start - dur) * ppm;
      let top = d.originTop + dy;
      if (top < 0) top = -rubber(-top);
      else if (top > maxTop) top = maxTop + rubber(top - maxTop);
      d.top = top;
      d.el.style.setProperty("--_dy", `${top - d.el._top}px`);
      s = clamp(day.start + Math.round(top / ppm / step) * step, day.start, day.end - dur);
      end = s + dur;
    } else {
      const bottomMin = d.ev.e + dy / ppm;
      end = clamp(Math.round(bottomMin / step) * step, d.ev.s + step, day.end);
      d.el.style.height = `${Math.max(18, (end - d.ev.s) * ppm - 2)}px`;
    }
    this._slot.style.top = `${(s - day.start) * ppm + 1}px`;
    this._slot.style.height = `${Math.max(18, (end - s) * ppm - 2)}px`;
    this._slot.classList.toggle("on", d.mode === "move");
    if (s !== d.s || end !== d.e) {
      d.s = s;
      d.e = end;
      this._paintTime(d.el, s, end);
      this.dispatchEvent(
        new CustomEvent("dp-drag-step", { bubbles: true, composed: true, detail: { id: d.ev.id, start: fmt(s), end: fmt(end) } })
      );
    }
  }

  _onUp(e, cancelled) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = null;
    this._slot.classList.remove("on");
    d.el.classList.remove("lift");
    if (!d.moved) {
      d.el.style.setProperty("--_dy", "0px");
      if (!cancelled) {
        this._select(d.ev.id);
        this.dispatchEvent(new CustomEvent("dp-select", { bubbles: true, composed: true, detail: { id: d.ev.id } }));
      }
      return;
    }
    const day = this._day;
    const step = this._step;
    const ppm = this._ppm;
    const dur = d.ev.e - d.ev.s;
    let s = d.ev.s;
    let end = d.ev.e;
    if (!cancelled && d.mode === "move") {
      // 速度投影：按最近的手速再往前算 100ms，落到那一格
      const a = d.samples[0];
      const z = d.samples[d.samples.length - 1];
      const dt = Math.max(1, z.t - a.t);
      const v = dt > 120 ? 0 : (z.y - a.y) / dt;
      s = clamp(day.start + Math.round((d.top + v * 100) / ppm / step) * step, day.start, day.end - dur);
      end = s + dur;
    } else if (!cancelled) {
      end = d.e;
    }
    const from = this._visualTop(d.el);
    this._commit(d.ev, s, end, d.mode);
    this._settle(d.el, from);
  }

  _onKey(e) {
    const el = e.target.closest?.(".ev");
    if (!el) return;
    const ev = this._events.find((x) => x.id === el.dataset.id);
    if (!ev) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._select(ev.id);
      this.dispatchEvent(new CustomEvent("dp-open", { bubbles: true, composed: true, detail: { id: ev.id } }));
      return;
    }
    const dir = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!dir || this.hasAttribute("readonly")) return;
    e.preventDefault();
    const day = this._day;
    const step = this._step;
    const dur = ev.e - ev.s;
    let s = ev.s;
    let end = ev.e;
    if (e.shiftKey) end = clamp(ev.e + dir * step, ev.s + step, day.end);
    else {
      s = clamp(ev.s + dir * step, day.start, day.end - dur);
      end = s + dur;
    }
    const from = this._visualTop(el);
    this._select(ev.id);
    if (this._commit(ev, s, end, e.shiftKey ? "resize" : "move")) this._settle(el, from);
  }
}

if (!customElements.get("dp-day-timeline")) {
  customElements.define("dp-day-timeline", DpDayTimeline);
}
