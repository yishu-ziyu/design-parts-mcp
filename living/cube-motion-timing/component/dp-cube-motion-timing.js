/*
 * <dp-cube-motion-timing> — 进场 / 退场 / 换态 / 入视：常见写法与固定时序的同步对照
 *
 * 时长、缓动、位移、错开间隔与 rise / leave / morph / reveal 的做法
 * 改写自 danielwh2/cube-motion（src/tokens.ts、rise.ts、leave.ts、morph.ts、reveal.ts）
 * https://github.com/danielwh2/cube-motion
 * 对照界面、时序条与“常见写法”一栏为本库自写。
 *
 * MIT License
 *
 * Copyright (c) 2026 Daniel Belyi
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

export const CUBE = {
  ease: "cubic-bezier(0.2, 0, 0, 1)",
  enter: 640, leave: 320, morph: 220, morphLead: 130, fit: 400,
  text: { char: 180, lead: 60, stagger: 35 },
  stagger: { rise: 70, leave: 40, reveal: 60 },
  lift: 12, scale: 0.8, blur: "blur(4px)", inset: 0.1,
};
/* “常见写法”是对照用的假想默认值，不来自上游 */
export const PLAIN = { ease: "ease", ms: 300 };

const JOBS = {
  rise: { label: "进场", line: "一个接一个，轻轻抬上来。" },
  leave: { label: "退场", line: "每张只用进场一半的时间，依次离开。" },
  morph: { label: "换态", line: "相同的字不动，只换变了的。" },
  reveal: { label: "入视", line: "真正滚进视野，才抬上来。" },
};
const AXIS = 1000;

const STYLES = `
:host {
  display: block; width: 100%; max-width: 760px; min-width: 0;
  --c-bg: var(--dp-surface, #f6f5f1);
  --c-card: var(--dp-surface-subtle, #edebe7);
  --c-ink: var(--dp-ink, #1b1b1d);
  --c-muted: var(--dp-muted, #6c6a66);
  --c-accent: var(--dp-accent, #3d63d6);
  --c-soft: var(--dp-accent-soft, rgba(61, 99, 214, .13));
  --c-line: var(--dp-line, rgba(27, 27, 29, .1));
  --c-radius: var(--dp-radius, 14px);
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  color: var(--c-ink);
}
:host([theme="dark"]) {
  --c-bg: var(--dp-surface, #1b1b1d);
  --c-card: var(--dp-surface-subtle, #262629);
  --c-ink: var(--dp-ink, #f5f4f0);
  --c-muted: var(--dp-muted, #a3a1a8);
  --c-accent: var(--dp-accent, #a9b6f0);
  --c-soft: var(--dp-accent-soft, rgba(169, 182, 240, .17));
  --c-line: var(--dp-line, rgba(255, 255, 255, .1));
}
* { box-sizing: border-box; }
.frame { background: var(--c-bg); border: 1px solid var(--c-line); border-radius: var(--c-radius); padding: 18px; container-type: inline-size; }
.bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
.group { display: flex; gap: 4px; }
button { font: inherit; font-size: 13px; color: var(--c-muted); background: transparent; border: 0; border-radius: 8px; min-height: 34px; padding: 0 12px; cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 120ms cubic-bezier(.2,0,0,1); }
button[aria-pressed="true"] { background: var(--c-soft); color: var(--c-accent); font-weight: 600; }
.play { background: var(--c-ink); color: var(--c-bg); font-weight: 600; }
button:active { transform: scale(.97); }
button:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) {
  button:not(.play):hover { color: var(--c-ink); }
  .play:hover { opacity: .88; }
}
.head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; margin: 22px 2px 16px; }
.clip { overflow: hidden; }
.word { display: block; margin: 0; font-size: 46px; line-height: 1.12; font-weight: 500; letter-spacing: -.035em; }
.line { margin: 0; font-size: 13px; color: var(--c-muted); }
.lanes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; }
@container (max-width: 520px) { .lanes { grid-template-columns: minmax(0, 1fr); } .word { font-size: 38px; } }
.lane { min-width: 0; }
.name { display: flex; justify-content: space-between; gap: 8px; margin: 0 2px 8px; font-size: 12px; font-weight: 600; color: var(--c-muted); }
.name span { font-weight: 400; font-variant-numeric: tabular-nums; }
.lane.cube .name b { color: var(--c-accent); }
.demo { height: 210px; position: relative; overflow: hidden; border: 1px solid var(--c-line); border-radius: 10px; }
.list { padding: 15px 14px; display: grid; gap: 12px; }
.demo.scroll .list { padding-top: 75px; padding-bottom: 40px; }
.viewport { height: 100%; overflow: hidden; }
.card { height: 52px; display: flex; align-items: center; gap: 12px; padding: 0 12px; background: var(--c-card); border-radius: 6px; }
.glyph { width: 24px; height: 24px; flex: none; border: 1.5px solid var(--c-accent); border-radius: 7px; }
.card:nth-child(3n+2) .glyph { border-radius: 50%; }
.card:nth-child(3n) .glyph { width: 20px; height: 20px; margin: 0 2px; transform: rotate(45deg); border-radius: 4px; }
.text { flex: 1; display: grid; gap: 7px; }
.text i { display: block; height: 4px; border-radius: 2px; background: var(--c-ink); opacity: .2; width: 82%; }
.text i + i { height: 3px; width: 52%; opacity: .1; }
.card:nth-child(2) .text i:first-child { width: 60%; }
.card:nth-child(2) .text i + i { width: 70%; }
.morph { height: 100%; display: grid; place-items: center; }
.pill { position: relative; display: inline-block; white-space: nowrap; font-size: 30px; font-weight: 500; letter-spacing: -.02em; line-height: 1.4; }
.face { display: inline-block; white-space: pre; }
.face.out { position: absolute; left: 0; top: 0; pointer-events: none; }
.face i { font-style: normal; display: inline-block; }
.face i.new { color: var(--c-accent); }
.time { margin-top: 10px; padding: 0 2px; }
.tracks { position: relative; display: grid; gap: 4px; align-content: center; height: 52px; overflow: hidden; }
.track { position: relative; height: 4px; background: var(--c-line); border-radius: 2px; }
.seg { position: absolute; inset-block: 0; background: var(--c-muted); border-radius: 2px; }
.cube .seg { background: var(--c-accent); }
.head-line { position: absolute; inset: 0; pointer-events: none; opacity: 0; }
.head-line::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 1px; background: var(--c-ink); }
.axis i { font-style: normal; }
.axis { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--c-muted); font-variant-numeric: tabular-nums; }
.note { margin: 6px 0 0; font-size: 12px; line-height: 1.5; color: var(--c-muted); min-height: 36px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { button { transition: none; } .head-line { display: none; } }
:host([reduced-motion]) button { transition: none; }
:host([reduced-motion]) .head-line { display: none; }
`;

const card = '<div class="card"><span class="glyph"></span><span class="text"><i></i><i></i></span></div>';
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s) => segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : Array.from(s);
const prefix = (a, b) => { let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++; return p; };

/* 打断时从当前画面接着走：先读现值，再取消旧动画 */
const takeOver = (el, keys, fallback) => {
  let from = fallback;
  if (el.getAnimations().length) {
    const cs = getComputedStyle(el);
    from = Object.fromEntries(keys.map((k) => [k, cs[k]]));
  }
  el.getAnimations().forEach((a) => a.cancel());
  return from;
};

export class DpCubeMotionTiming extends HTMLElement {
  static observedAttributes = ["job", "from", "to", "slow", "theme", "reduced-motion"];

  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    const lane = (kind, name) => `
      <section class="lane ${kind}" data-kind="${kind}" aria-label="${name}">
        <p class="name"><b>${name}</b><span></span></p>
        <div class="demo" aria-hidden="true"></div>
        <div class="time" aria-hidden="true">
          <div class="tracks"></div>
          <div class="axis"><i>0</i><i>500</i><i>1000ms</i></div>
        </div>
        <p class="note"></p>
      </section>`;
    root.innerHTML = `<style>${STYLES}</style>
      <div class="frame" part="surface">
        <div class="bar">
          <div class="group" role="group" aria-label="动作类型">${Object.entries(JOBS).map(([k, v]) => `<button type="button" data-job="${k}">${v.label}</button>`).join("")}</div>
          <div class="group"><button type="button" class="slow">¼ 慢放</button><button type="button" class="play">再放一次</button></div>
        </div>
        <div class="head"><div class="clip"><h3 class="word"></h3></div><p class="line"></p></div>
        <div class="lanes">${lane("plain", "常见写法")}${lane("cube", "固定时序")}</div>
        <p class="sr" aria-live="polite"></p>
      </div>`;
    this._lanes = [...root.querySelectorAll(".lane")];
    this._observers = [];
    this._frames = [];
    this._on = false;
    this._flip = false;
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.job) {
        if (b.dataset.job === this.job) this.play();
        else this.setAttribute("job", b.dataset.job);
      } else if (b.classList.contains("slow")) this.toggleAttribute("slow");
      else this.play();
    });
  }

  get job() { const j = this.getAttribute("job"); return Object.hasOwn(JOBS, j) ? j : "rise"; }
  get still() { return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  get words() { return [this.getAttribute("from") || "保存草稿", this.getAttribute("to") || "保存成功"]; }

  connectedCallback() {
    this._on = true;
    this._build();
    this._first = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { this._first.disconnect(); this.play(); }
    }, { threshold: 0.3 });
    this._first.observe(this);
  }

  disconnectedCallback() {
    this._on = false;
    this._first?.disconnect();
    this._stop();
  }

  attributeChangedCallback(name, old, value) {
    if (!this._on || old === value) return;
    if (name === "theme") return;
    if (name === "slow") { this._pressed(); this.play(); return; }
    this._build();
    this.play();
  }

  _pressed() {
    this.shadowRoot.querySelectorAll("[data-job]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.job === this.job)));
    this.shadowRoot.querySelector(".slow").setAttribute("aria-pressed", String(this.hasAttribute("slow")));
  }

  _stop() {
    this._observers.splice(0).forEach((o) => o.disconnect());
    this._frames.splice(0).forEach(cancelAnimationFrame);
  }

  _animate(el, from, to, duration, delay, easing, fill = "backwards") {
    const a = el.animate([from, to], { duration, delay, easing, fill });
    a.playbackRate = this.hasAttribute("slow") ? 0.25 : 1;
    return a;
  }

  /* 一组元素进场或退场。plain 与 cube 只有时长、缓动和错开间隔不同 */
  _lift(els, cube, leaving, gap = cube ? CUBE.stagger[leaving ? "leave" : "rise"] : 0) {
    const still = this.still;
    const off = still ? { opacity: 0 } : { opacity: 0, translate: `0 ${CUBE.lift}px` };
    const on = still ? { opacity: 1 } : { opacity: 1, translate: "0 0" };
    els.forEach((el, i) => {
      const from = takeOver(el, Object.keys(on), leaving ? on : off);
      const ms = cube ? (leaving ? CUBE.leave : CUBE.enter) : PLAIN.ms;
      this._animate(el, from, leaving ? off : on, ms, i * gap, cube ? CUBE.ease : PLAIN.ease, leaving ? "both" : "backwards");
    });
  }

  _build() {
    this._stop();
    const job = this.job;
    const [from, to] = this.words;
    this._flip = false;
    this._pressed();
    this.shadowRoot.querySelector(".word").textContent = job;
    this.shadowRoot.querySelector(".line").textContent = JOBS[job].line;
    for (const lane of this._lanes) {
      const cube = lane.dataset.kind === "cube";
      const demo = lane.querySelector(".demo");
      demo.classList.toggle("scroll", job === "reveal");
      if (job === "morph") demo.innerHTML = '<div class="morph"><span class="pill"></span></div>';
      else if (job === "reveal") demo.innerHTML = `<div class="viewport"><div class="list">${card.repeat(7)}</div></div>`;
      else demo.innerHTML = `<div class="list">${card.repeat(3)}</div>`;
      if (job === "morph") this._face(demo.querySelector(".pill"), from, to, cube);
      this._timeline(lane, cube, job);
    }
  }

  _face(pill, text, other, cube) {
    const p = prefix(graphemes(text), graphemes(other));
    const face = document.createElement("span");
    face.className = "face";
    graphemes(text).forEach((g, i) => {
      const c = document.createElement("i");
      c.textContent = g;
      if (cube && i >= p) c.className = "new";
      face.append(c);
    });
    pill.replaceChildren(face);
    return face;
  }

  _morph(lane, cube) {
    const pill = lane.querySelector(".pill");
    const [a, b] = this._flip ? this.words : [...this.words].reverse();
    const next = b, prev = a;
    pill.getAnimations({ subtree: true }).forEach((x) => x.cancel());
    const out = this._face(pill, prev, next, cube);
    const before = pill.getBoundingClientRect().width;
    const inn = this._face(pill, next, prev, cube);
    const after = pill.getBoundingClientRect().width;
    out.classList.add("out");
    pill.append(out);
    const done = [];
    const hidden = this.still ? { opacity: 0 } : { opacity: 0, filter: CUBE.blur };
    const shown = this.still ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)" };
    if (cube && !this.still) {
      const olds = [...out.children], news = [...inn.children];
      const p = prefix(graphemes(prev), graphemes(next));
      olds.forEach((c, i) => {
        if (i < p) c.style.visibility = "hidden";
        else done.push(this._animate(c, shown, hidden, CUBE.text.char, (i - p) * CUBE.text.stagger, CUBE.ease, "both"));
      });
      news.forEach((c, i) => {
        if (i >= p) done.push(this._animate(c, hidden, shown, CUBE.text.char, CUBE.text.lead + (i - p) * CUBE.text.stagger, CUBE.ease, "both"));
      });
      if (before !== after) this._animate(pill, { width: `${before}px` }, { width: `${after}px` }, CUBE.fit, 0, CUBE.ease);
    } else {
      const ms = cube ? CUBE.morph : PLAIN.ms;
      const ease = cube ? CUBE.ease : PLAIN.ease;
      done.push(this._animate(out, shown, hidden, ms, 0, ease, "both"));
      done.push(this._animate(inn, hidden, shown, ms, 0, ease, "both"));
    }
    Promise.all(done.map((x) => x.finished)).then(() => out.remove(), () => {});
  }

  _reveal(lane, cube) {
    const view = lane.querySelector(".viewport");
    const cards = [...view.querySelectorAll(".card")];
    view.scrollTop = 0;
    const pending = new Set(cards);
    cards.forEach((c) => { c.getAnimations().forEach((a) => a.cancel()); c.style.opacity = "0"; });
    const io = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting && pending.has(e.target)).map((e) => e.target);
      if (!seen.length) return;
      seen.forEach((el) => { pending.delete(el); el.style.opacity = ""; io.unobserve(el); });
      this._lift(seen, cube, false, cube ? CUBE.stagger.reveal : 0);
    }, { root: view, rootMargin: `0px 0px -${cube ? view.clientHeight * CUBE.inset : 0}px 0px` });
    cards.forEach((c) => io.observe(c));
    this._observers.push(io);
    const total = this.hasAttribute("slow") ? 7200 : 1800;
    const max = view.scrollHeight - view.clientHeight;
    let start;
    const slot = this._frames.length;
    /* 减弱动效：不做自动滚动动画，停半拍直接到底 */
    const still = this.still;
    const step = (now) => {
      start ??= now + total * 0.35;
      const t = Math.min(1, Math.max(0, (now - start) / total));
      view.scrollTop = still ? (t > 0 ? max : 0) : max * t * t * (3 - 2 * t);
      if (t < 1) this._frames[slot] = requestAnimationFrame(step);
    };
    this._frames.push(requestAnimationFrame(step));
  }

  _spans(cube, job) {
    const three = (ms, gap) => [0, 1, 2].map((i) => [i * gap, ms]);
    if (job === "rise") return three(cube ? CUBE.enter : PLAIN.ms, cube ? CUBE.stagger.rise : 0);
    if (job === "leave") return three(cube ? CUBE.leave : PLAIN.ms, cube ? CUBE.stagger.leave : 0);
    if (job === "reveal") return three(cube ? CUBE.enter : PLAIN.ms, cube ? CUBE.stagger.reveal : 0);
    if (!cube) return [[0, PLAIN.ms], [0, PLAIN.ms]];
    const [a, b] = this.words.map(graphemes);
    const p = prefix(a, b);
    const run = (list, lead) => {
      const n = list.length - p;
      return n > 0 ? [lead, (n - 1) * CUBE.text.stagger + CUBE.text.char] : null;
    };
    return [run(a, 0), run(b, CUBE.text.lead), [0, CUBE.fit]].filter(Boolean);
  }

  _timeline(lane, cube, job) {
    const spans = this._spans(cube, job);
    lane.querySelector(".tracks").innerHTML = spans.map(([d, ms]) =>
      `<div class="track"><div class="seg" style="left:${d / AXIS * 100}%;width:${Math.min(ms, AXIS - d) / AXIS * 100}%"></div></div>`).join("") + '<div class="head-line"></div>';
    lane.querySelector(".name span").textContent = `全部完成 ${Math.max(...spans.map(([d, ms]) => d + ms))}ms`;
    const c = CUBE;
    lane.querySelector(".note").textContent = !cube
      ? {
          rise: `${PLAIN.ms}ms · ease · 三张一起动`,
          leave: `${PLAIN.ms}ms · ease · 三张一起走，时长和进场相同`,
          morph: `整块淡入淡出 ${PLAIN.ms}ms · 宽度直接跳`,
          reveal: `刚露边就触发 · ${PLAIN.ms}ms 一起出现`,
        }[job]
      : {
          rise: `${c.enter}ms · 抬 ${c.lift}px · 每张隔 ${c.stagger.rise}ms`,
          leave: `${c.leave}ms · 落 ${c.lift}px · 每张隔 ${c.stagger.leave}ms`,
          morph: `每字 ${c.text.char}ms · 隔 ${c.text.stagger}ms · 宽度 ${c.fit}ms 跟随`,
          reveal: `进到底部 10% 以内才触发 · ${c.enter}ms · 隔 ${c.stagger.reveal}ms`,
        }[job];
  }

  play() {
    if (!this._on) return;
    const job = this.job;
    this._stop();
    if (job === "morph") this._flip = !this._flip;
    for (const lane of this._lanes) {
      const cube = lane.dataset.kind === "cube";
      if (job === "morph") this._morph(lane, cube);
      else if (job === "reveal") this._reveal(lane, cube);
      else {
        const els = [...lane.querySelectorAll(".card")];
        /* 退场放完后再点：先让卡片回到原位，停一拍再走 */
        if (job === "leave") {
          els.forEach((el, i) => {
            el.getAnimations().forEach((a) => a.cancel());
            const ms = cube ? CUBE.leave : PLAIN.ms;
            const off = this.still ? { opacity: 0 } : { opacity: 0, translate: `0 ${CUBE.lift}px` };
            const on = this.still ? { opacity: 1 } : { opacity: 1, translate: "0 0" };
            const hold = 400 + i * (cube ? CUBE.stagger.leave : 0);
            this._animate(el, on, off, ms, hold, cube ? CUBE.ease : PLAIN.ease, "both");
          });
        } else this._lift(els, cube, false);
      }
      const head = lane.querySelector(".head-line");
      head.getAnimations().forEach((a) => a.cancel());
      if (!this.still) {
        const run = this._animate(head, { transform: "translateX(0)", opacity: .5 }, { transform: "translateX(100%)", opacity: .5 }, AXIS, job === "leave" ? 400 : 0, "linear", "none");
        run.id = "head";
      }
    }
    const word = this.shadowRoot.querySelector(".word");
    word.getAnimations().forEach((a) => a.cancel());
    if (!this.still) this._animate(word, { translate: "0 100%" }, { translate: "0 0" }, CUBE.enter, 0, CUBE.ease);
    this.shadowRoot.querySelector(".sr").textContent = `正在对照${JOBS[job].label}`;
    this.dispatchEvent(new CustomEvent("dp-motion-play", { bubbles: true, detail: { job } }));
  }
}

if (!customElements.get("dp-cube-motion-timing")) {
  customElements.define("dp-cube-motion-timing", DpCubeMotionTiming);
}
