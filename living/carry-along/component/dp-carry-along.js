/**
 * <dp-carry-along> — 跟着指针走的「帮手光标」：点一下把东西拿在手上，双击放下，晃一晃丢掉。
 *
 * 移植自 Rrrima/fairy-cursor（https://github.com/Rrrima/fairy-cursor）：
 *   sources/core/FollowMotion.swift（三种跟随手感与弹簧参数）
 *   sources/core/ShakeDetector.swift（晃动识别与两段式丢弃）
 *   sources/app/FairyView.swift、site/index.html（叠放、倾斜、离场与便签开合）
 * 原项目是 macOS 应用；这里是零依赖网页版重写。
 *
 * MIT License
 *
 * Copyright (c) 2026 Rima Cao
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
 *
 * 用法：给内容里能拿起的元素加 data-carry，能放下的地方加 data-drop。
 * 事件：dp-carry、dp-deliver（在目标上 preventDefault() 表示拒收；detail.landOn(el) 指定落到哪个元素上）、dp-discard。
 * 扩展：el.use({ id, activate(host) { return () => {} } })，内置 noteCapability()。
 */

/* 数值取自上游 FollowMotion.swift */
const FOLLOW = { close: 42, calm: 16 };
const SPRING = { k: 95, c: 14, leanK: 110, leanC: 13, perSpeed: 0.014, limit: 11 };
const SHEET_W = 132, SHEET_H = 112, VISIBLE = 4, OFFSET = { x: 14, y: 18 };

/** 上游 ShakeDetector：沿一条线快速来回。转圈、走折线不算。 */
class Shake {
  constructor({ window = 1000, cooldown = 1000 } = {}) { this.window = window; this.cooldown = cooldown; this.fired = -1e9; this.reset(); }
  reset() { this.last = this.anchor = this.far = this.dir = null; this.turns = []; }
  feed(x, y, t) {
    const p = { x, y, t }, len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
    if (this.last && (t - this.last.t > 300 || len(this.last, p) > 500)) this.reset();
    this.last = p;
    const unit = (a, b) => { const l = len(a, b) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };
    if (!this.anchor) { this.anchor = p; return false; }
    if (!this.dir) {
      if (this.far && len(this.far, p) >= 30 && len(this.far, p) > len(this.anchor, p)) {
        this.dir = unit(this.far, p); this.anchor = this.far; this.far = p;
      } else if (len(this.anchor, p) >= 30) { this.dir = unit(this.anchor, p); this.far = p; }
      else if (!this.far || len(this.anchor, p) > len(this.anchor, this.far)) this.far = p;
      return false;
    }
    const along = (q) => (q.x - this.anchor.x) * this.dir.x + (q.y - this.anchor.y) * this.dir.y;
    if (along(p) >= along(this.far)) { this.far = p; return false; }
    const back = len(this.far, p);
    if (back < 30) return false;
    const cos = ((p.x - this.far.x) * this.dir.x + (p.y - this.far.y) * this.dir.y) / back;
    const speed = len(this.anchor, this.far) / Math.max(this.far.t - this.anchor.t, 1) * 1000;
    if (cos <= -0.82 && speed >= 220) this.turns.push(t);
    else if (cos > -0.82) this.turns = [];
    this.anchor = this.far; this.dir = unit(this.far, p); this.far = p;
    this.turns = this.turns.filter((s) => t - s <= this.window);
    if (t - this.fired <= this.cooldown || this.turns.length < 4) return false;
    this.fired = t; this.reset();
    return true;
  }
}

const STYLES = `
:host {
  display: block; position: relative; isolation: isolate; min-width: 0;
  --fc-surface: var(--dp-surface, #fffdf9);
  --fc-subtle: var(--dp-surface-subtle, #f5f1ea);
  --fc-ink: var(--dp-ink, #2b2722);
  --fc-muted: var(--dp-muted, #756d63);
  --fc-accent: var(--dp-accent, #3b76d6);
  --fc-line: var(--dp-line, rgba(62, 46, 28, 0.12));
  --fc-radius: var(--dp-radius, 18px);
  --fc-shadow: 0 16px 32px -12px rgba(48, 34, 18, 0.30), 0 3px 8px rgba(48, 34, 18, 0.09);
  --fc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  background: var(--fc-surface); color: var(--fc-ink); border-radius: var(--fc-radius);
  box-shadow: inset 0 0 0 1px var(--fc-line);
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  -webkit-tap-highlight-color: transparent;
}
:host([theme="dark"]) {
  --fc-surface: var(--dp-surface, #201e1b);
  --fc-subtle: var(--dp-surface-subtle, #2b2824);
  --fc-ink: var(--dp-ink, #f3eee6);
  --fc-muted: var(--dp-muted, #a89f92);
  --fc-accent: var(--dp-accent, #80aaf2);
  --fc-line: var(--dp-line, rgba(255, 244, 228, 0.12));
  --fc-shadow: 0 18px 36px -12px rgba(0, 0, 0, 0.66), 0 3px 8px rgba(0, 0, 0, 0.36);
}
*, *::before, *::after { box-sizing: border-box; }
.layer { position: absolute; inset: 0; pointer-events: none; z-index: 10; }
.layer > * { position: absolute; left: 0; top: 0; }
.sheet { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
.face {
  position: relative; overflow: hidden; border-radius: 9px; background: var(--fc-surface);
  box-shadow: 0 0 0 2.5px var(--fc-surface), 0 0 0 3.5px var(--fc-line), var(--fc-shadow);
  transform-origin: 50% 50%;
  transition: opacity 0.26s var(--fc-ease), filter 0.26s var(--fc-ease), transform 0.26s var(--fc-ease);
}
.face ::slotted(*) { position: absolute !important; left: 0; top: 0; margin: 0 !important; transform-origin: 0 0; pointer-events: none; }
.sheet.dissolve .face { opacity: 0; filter: blur(7px); transform: scale(0.72); }
.sheet.drop .face { opacity: 0; }
.hint {
  font-size: 12px; font-weight: 500; white-space: nowrap; color: var(--fc-muted);
  padding: 3px 9px; border-radius: 999px; background: var(--fc-surface); box-shadow: 0 0 0 1px var(--fc-line);
  opacity: 0; transition: opacity 0.18s var(--fc-ease);
}
.hint.on { opacity: 1; }
.arrow { width: 0; height: 0; opacity: 0; z-index: 3; transition: opacity 0.16s var(--fc-ease); }
.arrow.on { opacity: 1; }
.arrow svg { position: absolute; left: -3px; top: -3px; transform-origin: 3px 3px; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.26)); }
.pill, .note { border: 1px solid var(--fc-line); box-shadow: var(--fc-shadow); }
.pill {
  width: 46px; height: 34px; margin: -17px 0 0 -23px; border-radius: 12px; opacity: 0;
  background: color-mix(in srgb, var(--fc-surface) 55%, transparent);
  -webkit-backdrop-filter: blur(14px) saturate(1.5); backdrop-filter: blur(14px) saturate(1.5);
  transition: opacity 0.14s var(--fc-ease);
}
.pill.on { opacity: 1; }
.note {
  width: 224px; padding: 12px 14px; border-radius: 14px; background: var(--fc-surface); pointer-events: auto; z-index: 2;
  transform-origin: 0 0; opacity: 0; visibility: hidden; transform: scale(0.3);
  transition: opacity 0.22s var(--fc-ease), transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), visibility 0s 0.22s;
}
.note.open { opacity: 1; visibility: visible; transform: none; transition: opacity 0.22s var(--fc-ease), transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1); }
.note textarea { display: block; width: 100%; height: 68px; resize: none; border: 0; outline: 0; padding: 0; background: none; color: var(--fc-ink); font-family: inherit; font-size: 15px; line-height: 1.5; caret-color: var(--fc-accent); }
.note:focus-within { border-color: var(--fc-accent); }
.row { display: flex; justify-content: flex-end; gap: 4px; margin-top: 6px; }
button { font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; border: 0; border-radius: 999px; padding: 5px 11px; background: var(--fc-subtle); color: var(--fc-ink); }
button:active { transform: scale(0.97); }
button:focus-visible { outline: 2px solid var(--fc-accent); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) { button:hover { background: var(--fc-line); } }
.let { position: absolute; right: 12px; bottom: 12px; z-index: 11; display: none; box-shadow: var(--fc-shadow); }
.let.on { display: block; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
:host([reduced-motion]) .face, :host([reduced-motion]) .note, :host([reduced-motion]) .hint,
:host([reduced-motion]) .arrow, :host([reduced-motion]) .pill { transition: none; }
:host([reduced-motion]) .sheet.dissolve .face { filter: none; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .face, .note, .note.open, .hint, .arrow, .pill { transition: none; }
  .sheet.dissolve .face { filter: none; transform: none; }
}
`;

let serial = 0;

export class DpCarryAlong extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><slot></slot>
      <div class="layer" aria-hidden="true"><div class="sheets"></div><div class="hint"></div>
        <div class="arrow"><svg width="26" height="26" viewBox="0 0 26 26"><path d="M4.2 4.2 9.3 20.2 12.2 13.1 19.4 10.2Z" fill="#fff" stroke="#fff" stroke-width="5.4" stroke-linejoin="round"/><path d="M4.2 4.2 9.3 20.2 12.2 13.1 19.4 10.2Z" fill="#1d1d1f" stroke="#1d1d1f" stroke-width="2.6" stroke-linejoin="round"/></svg></div></div>
      <div class="extras layer"></div>
      <button class="let" type="button"></button>
      <div class="sr" role="status" aria-live="polite"></div>`;
    const q = (s) => this.shadowRoot.querySelector(s);
    this._sheetsEl = q(".sheets"); this._hintEl = q(".hint"); this._arrowEl = q(".arrow");
    this._letEl = q(".let"); this._liveEl = q(".sr"); this.extras = q(".extras");
    this._sheets = []; this._released = []; this._caps = new Map();
    this._to = { x: 0, y: 0 }; this._tilts = 0;
    this._m = { x: 0, y: 0, vx: 0, vy: 0, lean: 0, lv: 0 };
    this._shake = new Shake(); this._shakeAll = new Shake({ window: 1400, cooldown: 1500 }); this._armed = 0;
    this._frame = this._frame.bind(this);
    this._letEl.addEventListener("click", (e) => { e.stopPropagation(); this.discard(); });
  }

  connectedCallback() {
    this._abort = new AbortController();
    const on = (type, fn) => this.addEventListener(type, fn, { signal: this._abort.signal });
    const hit = (e, sel) => e.composedPath().find((n) => n !== this && n.matches?.(sel));
    on("pointermove", (e) => { if (e.pointerType !== "touch") this._pointer(e); });
    on("pointerdown", (e) => { this._touch = e.pointerType === "touch"; this._pointer(e); });
    on("click", (e) => {
      const src = hit(e, "[data-carry]"), drop = hit(e, "[data-drop]");
      if (src) this.carry(src);
      else if (drop && this._touch && this.held) this.deliver(drop);
    });
    on("dblclick", (e) => { const drop = hit(e, "[data-drop]"); if (drop && !this._touch) { e.preventDefault(); this.deliver(drop); } });
    on("mousedown", (e) => { if (e.detail > 1 && hit(e, "[data-drop]") && !hit(e, "input, textarea")) e.preventDefault(); });
    on("keydown", (e) => this._key(e, hit));
    this._prepare();
    this._observer = new MutationObserver(() => this._prepare());
    this._observer.observe(this, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    this._abort?.abort(); this._observer?.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    for (const off of this._caps.values()) off();
    this._caps.clear();
    for (const s of this._sheets) this._remove(s);
    this._sheets = [];
  }

  get held() { return this._active().length; }
  get still() { return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  get follow() { const v = this.getAttribute("follow"); return v === "close" || v === "calm" ? v : "lively"; }
  _active() { return this._sheets.filter((s) => !s.leaving); }
  _text(name, fallback) { return this.getAttribute(name) ?? fallback; }
  say(text) { this._liveEl.textContent = text; }

  _prepare() {
    for (const el of this.querySelectorAll("[data-carry], [data-drop]")) {
      if (el.closest("[slot^=dp-held]")) continue;
      if (!el.matches("button, a[href], input, textarea, [tabindex]")) { el.tabIndex = 0; if (!el.hasAttribute("role")) el.setAttribute("role", "button"); }
    }
  }

  _local(x, y) { const r = this.getBoundingClientRect(), k = r.width / this.offsetWidth || 1; return { x: (x - r.left) / k, y: (y - r.top) / k }; }
  _rect(el) {
    const r = el.getBoundingClientRect(), o = this._local(r.left, r.top), k = this.getBoundingClientRect().width / this.offsetWidth || 1;
    return { x: o.x, y: o.y, w: r.width / k, h: r.height / k };
  }

  _pointer(e) {
    const p = this._local(e.clientX, e.clientY);
    this._arrowEl.classList.remove("on");
    this._move(p.x, p.y, e.timeStamp);
    this.dispatchEvent(new CustomEvent("dp-move", { detail: p }));
  }

  /** 用脚本或键盘移动光标（组件内坐标）。cursor 为真时画出箭头。 */
  moveTo(x, y, { cursor = true } = {}) {
    this._arrowEl.classList.toggle("on", cursor);
    this._move(x, y, performance.now());
  }

  _move(x, y, t) {
    this._to = { x, y };
    this._arrowEl.style.transform = `translate(${x}px, ${y}px)`;
    this._arrowEl.firstElementChild.style.transform = `rotate(${this._m.lean}deg)`;
    if (this.held && !this._touch) {
      if (t <= this._armed && this._shakeAll.feed(x, y, t)) { this._armed = 0; this._shake.reset(); this.discardAll(); }
      else if (this._shake.feed(x, y, t)) { this._shakeAll.reset(); this._armed = t + 1600; this.discard(); }
    }
    this._wake();
  }

  /** 把一个元素的副本拿到手上。from 可指定起飞位置（组件内坐标）。 */
  carry(source, { from } = {}) {
    if (!source || this._active().some((s) => s.source === source)) return false;
    const r = this._rect(source);
    if (!r.w || !r.h) return false;
    const k = Math.min(1, SHEET_W / r.w, SHEET_H / r.h);
    const name = "dp-held-" + ++serial;
    const copy = source.cloneNode(true);
    for (const n of [copy, ...copy.querySelectorAll("*")]) for (const a of ["id", "data-carry", "data-drop", "tabindex", "role"]) n.removeAttribute(a);
    /* 副本挂在宿主页面里：摘掉 name 和所属表单，免得和原控件同组抢走选中，或跟着表单提交、校验 */
    for (const n of [copy, ...copy.querySelectorAll("*")]) {
      if (!n.matches("input, select, textarea, button, fieldset, output, object, details") && !n.localName.includes("-")) continue;
      n.removeAttribute("name");
      n.setAttribute("form", "dp-no-form");
    }
    copy.slot = name; copy.inert = true; copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { width: r.w + "px", height: r.h + "px", transform: `scale(${k})`, visibility: "visible" });
    const el = document.createElement("div");
    el.className = "sheet";
    el.innerHTML = `<div class="face" style="width:${r.w * k}px;height:${r.h * k}px"><slot name="${name}"></slot></div>`;
    this.append(copy);
    this._sheetsEl.append(el);
    const o = from ?? r;
    const sheet = { el, copy, source, w: r.w * k, h: r.h * k, x: o.x, y: o.y, s: r.w / (r.w * k), rot: 0, vx: 0, vy: 0, vs: 0, vr: 0,
      tilt: (this._tilts++ % 2 ? 4 : -5), label: source.getAttribute("data-label") || source.textContent.trim().slice(0, 20) };
    if (!this.held) { this._shake.reset(); Object.assign(this._m, { x: this._to.x + OFFSET.x, y: this._to.y + OFFSET.y, vx: 0, vy: 0, lean: 0, lv: 0 }); }
    this._sheets.push(sheet);
    const n = this.held;
    this._flash(n > 1
      ? `手上 ${n} 件 · ${this._text("discard-hint", this._touch ? "点目标放下最上面一件" : "晃一晃丢掉")}`
      : this._text("hold-hint", this._touch ? "点目标放下" : "双击放下 · 晃一晃丢掉"));
    this.say(`已拿起${sheet.label}，共 ${n} 件`);
    this.dispatchEvent(new CustomEvent("dp-carry", { bubbles: true, composed: true, detail: { source } }));
    this._wake();
    return true;
  }

  /** 把最上面一件放进目标。目标监听 dp-deliver 后可 preventDefault() 拒收，或用 detail.landOn(el) 让卡片飞到 el 的位置再交接。 */
  deliver(target) {
    const top = this._active().at(-1);
    if (!top || !target) return false;
    let land = null;
    const landOn = (el) => { land = el; };
    const ok = target.dispatchEvent(new CustomEvent("dp-deliver", { bubbles: true, composed: true, cancelable: true, detail: { source: top.source, landOn } }));
    if (!ok) {
      top.no = performance.now();
      this._flash(this._text("reject-hint", "这里放不下"));
      this.say("这里放不下");
      this._wake();
      return false;
    }
    const r = this._rect(land ?? target), s = land ? r.w / top.w : 0.35;
    top.leaving = "drop";
    top.to = { x: r.x + (r.w - top.w * s) / 2, y: r.y + (r.h - top.h * s) / 2, s };
    if (land) {
      land.style.visibility = "hidden";
      setTimeout(() => { land.style.visibility = ""; }, this.still ? 0 : 320);
    }
    this._release([top], 320, "drop");
    this.say(`已放下${top.label}`);
    return true;
  }

  discard() { this._discard(this._active().slice(-1)); }
  discardAll() { this._discard(this._active()); }
  _discard(list) {
    if (!list.length) return;
    for (const s of list) { s.leaving = "dissolve"; s.to = { x: s.x, y: s.y + 26, s: 1 }; s.el.classList.add("dissolve"); }
    this._release(list, 280);
    this.say(`丢掉了 ${list.length} 件，按 Ctrl 或 Command 加 Z 找回`);
    this.dispatchEvent(new CustomEvent("dp-discard", { bubbles: true, composed: true, detail: { sources: list.map((s) => s.source) } }));
  }

  restore() {
    const batch = this._released.pop();
    for (const source of batch ?? []) if (source.isConnected) this.carry(source);
  }

  _release(list, after, cls) {
    this._released.push(list.map((s) => s.source));
    this._released = this._released.slice(-3);
    this._hintEl.classList.remove("on");
    this._letEl.classList.toggle("on", !!this._touch && this.held > 0);
    setTimeout(() => {
      if (cls) for (const s of list) s.el.classList.add(cls);
      setTimeout(() => {
        for (const s of list) this._remove(s);
        this._sheets = this._sheets.filter((s) => !list.includes(s));
        this._wake();
      }, this.still ? 0 : 280);
    }, this.still ? 0 : cls ? after : 0);
    this._wake();
  }

  _remove(s) { s.el.remove(); s.copy.remove(); }

  _flash(text) {
    this._hintEl.textContent = text;
    this._hintEl.classList.add("on");
    this._letEl.textContent = "放开这一件";
    this._letEl.classList.toggle("on", !!this._touch);
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => this._hintEl.classList.remove("on"), 2400);
  }

  _key(e, hit) {
    if (e.composedPath()[0].matches?.("input, textarea, [contenteditable]")) return;
    const src = hit(e, "[data-carry]"), drop = hit(e, "[data-drop]");
    // 区域里自带的按钮、链接等仍按它自己的方式响应回车和空格
    const host = src || drop;
    const control = e.composedPath()[0].closest?.("button, a[href], summary, select, label");
    if ((e.key === "Enter" || e.key === " ") && control && control !== host && host?.contains(control)) return;
    if ((e.key === "Enter" || e.key === " ") && (src || drop)) {
      e.preventDefault();
      if (e.repeat) return;
      this._touch = false;
      const r = this._rect(src || drop);
      this.moveTo(r.x + r.w * 0.6, r.y + r.h * 0.6);
      src ? this.carry(src) : this.deliver(drop);
    } else if (this.held && (e.key === "Backspace" || e.key === "Delete")) { e.preventDefault(); this.discard(); }
    else if (this.held && e.key === "Escape") { e.preventDefault(); this.discardAll(); }
    else if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey) && this._released.length) { e.preventDefault(); this.restore(); }
  }

  _wake() { if (!this._raf && this.isConnected) { this._last = 0; this._raf = requestAnimationFrame(this._frame); } }

  _frame(now) {
    const dt = this._last ? Math.min((now - this._last) / 1000, 0.05) : 1 / 60;
    this._last = now;
    const m = this._m, still = this.still, style = this.follow;
    const active = this._active(), top = active.at(-1);
    /* 靠近右边或下边时，整叠翻到指针另一侧 */
    let tx = this._to.x + OFFSET.x, ty = this._to.y + OFFSET.y;
    if (tx + SHEET_W + 16 > this.offsetWidth) tx = this._to.x - OFFSET.x - (top?.w ?? SHEET_W);
    if (ty + (top?.h ?? SHEET_H) + 34 > this.offsetHeight) ty = this._to.y - OFFSET.y - (top?.h ?? SHEET_H);
    if (still) Object.assign(m, { x: tx, y: ty, vx: 0, vy: 0, lean: 0, lv: 0 });
    else if (style !== "lively") {
      const a = 1 - Math.exp(-dt * FOLLOW[style]);
      m.x += (tx - m.x) * a; m.y += (ty - m.y) * a; m.lean -= m.lean * a; m.vx = m.vy = m.lv = 0;
    } else {
      for (let left = dt; left > 0; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        m.vx += (-SPRING.k * (m.x - tx) - SPRING.c * m.vx) * h; m.vy += (-SPRING.k * (m.y - ty) - SPRING.c * m.vy) * h;
        m.x += m.vx * h; m.y += m.vy * h;
        const want = Math.max(-SPRING.limit, Math.min(SPRING.limit, m.vx * SPRING.perSpeed));
        m.lv += (-SPRING.leanK * (m.lean - want) - SPRING.leanC * m.lv) * h; m.lean += m.lv * h;
      }
    }
    let busy = Math.abs(m.x - tx) + Math.abs(m.y - ty) + Math.abs(m.vx) * 0.02 + Math.abs(m.lean) > 0.2;
    this._sheets.forEach((s, i) => {
      const depth = s.leaving ? 0 : active.length - 1 - active.indexOf(s);
      const shown = Math.min(depth, VISIBLE - 1);
      const goal = s.leaving ? s.to : { x: m.x + shown * 7, y: m.y - shown * 8, s: 1 - shown * 0.05 };
      const rot = s.leaving ? 0 : (active.length > 1 ? s.tilt : 0) + m.lean;
      if (still) Object.assign(s, { x: goal.x, y: goal.y, s: goal.s, rot: s.leaving ? 0 : (active.length > 1 ? s.tilt : 0) });
      else {
        for (let left = dt; left > 0; left -= 1 / 240) {
          const h = Math.min(left, 1 / 240);
          /* 手上的纸：刚拿起时从原处弹过来，之后紧贴整叠 */
          for (const [p, v, to, k, c] of [["x", "vx", goal.x, 420, 34], ["y", "vy", goal.y, 420, 34], ["s", "vs", goal.s, 170, 22], ["rot", "vr", rot, 150, 16]]) {
            s[v] += (-k * (s[p] - to) - c * s[v]) * h; s[p] += s[v] * h;
          }
        }
        busy ||= Math.abs(s.x - goal.x) + Math.abs(s.y - goal.y) + Math.abs(s.rot - rot) + Math.abs(s.s - goal.s) * 100 > 0.3;
      }
      let no = 0;
      if (s.no) { const p = (now - s.no) / 420; if (p >= 1) s.no = 0; else { busy = true; if (!still) no = Math.sin(p * Math.PI * 6) * 7 * (1 - p); } }
      s.el.style.transform = `translate(${s.x + no}px, ${s.y}px) rotate(${s.rot}deg) scale(${s.s})`;
      s.el.style.zIndex = i;
      s.el.style.visibility = depth < VISIBLE ? "" : "hidden";
    });
    if (top) this._hintEl.style.transform = `translate(${Math.max(4, Math.min(top.x, this.offsetWidth - this._hintEl.offsetWidth - 6))}px, ${top.y + top.h + 12}px)`;
    this._raf = busy ? requestAnimationFrame(this._frame) : 0;
  }

  /** 装一个能力模块，返回卸载函数。同 id 只装一次。 */
  use(capability) {
    if (this._caps.has(capability.id)) return this._caps.get(capability.id);
    const ctl = new AbortController();
    const host = {
      element: this, layer: this.extras,
      pointer: () => ({ ...this._to }),
      say: (t) => this.say(t),
      listen: (target, type, fn) => target.addEventListener(type, fn, { signal: ctl.signal }),
    };
    const cleanup = capability.activate(host);
    const off = () => { ctl.abort(); cleanup?.(); this._caps.delete(capability.id); };
    this._caps.set(capability.id, off);
    return off;
  }
}

/** 内置能力：按住 Option / Alt 点空白处，从指针长出一张便签；写完可以拿在手上。 */
export function noteCapability({ placeholder = "记一句…" } = {}) {
  const api = {
    id: "note",
    open() {},
    activate(host) {
      const el = host.element;
      const pill = document.createElement("div"); pill.className = "pill";
      const note = document.createElement("div"); note.className = "note";
      note.innerHTML = '<textarea aria-label="便签内容"></textarea><div class="row"><button type="button" data-act="close">收起</button><button type="button" data-act="take">拿在手上</button></div>';
      const area = note.querySelector("textarea"); area.placeholder = placeholder;
      host.layer.removeAttribute("aria-hidden");
      host.layer.append(pill, note);
      /* 能拿起的副本要在组件外层样式里渲染，所以单独生成一张纸 */
      const papers = [];
      const close = () => note.classList.remove("open");
      api.open = (x, y) => {
        const px = Math.max(8, Math.min(x ?? el.offsetWidth / 2 - 112, el.offsetWidth - 232));
        const py = Math.max(8, Math.min(y ?? el.offsetHeight / 2 - 60, el.offsetHeight - 132));
        note.style.left = px + "px"; note.style.top = py + "px";
        pill.classList.remove("on");
        note.classList.add("open");
        area.focus({ preventScroll: true });
      };
      host.listen(el, "click", (e) => { const busy = e.composedPath().some((n) => n === note || (n !== el && n.matches?.("[data-carry], [data-drop]")));
        if (e.altKey && !busy) { const p = host.pointer(); api.open(p.x, p.y); } });
      host.listen(el, "dp-move", (e) => { pill.style.left = e.detail.x + "px"; pill.style.top = e.detail.y + "px"; });
      host.listen(el, "pointermove", (e) => pill.classList.toggle("on", e.altKey && !note.classList.contains("open")));
      host.listen(el, "pointerleave", () => pill.classList.remove("on"));
      host.listen(window, "keyup", (e) => { if (e.key === "Alt") pill.classList.remove("on"); });
      host.listen(note, "keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { close(); el.focus?.(); } });
      host.listen(note, "click", (e) => {
        e.stopPropagation();
        const act = e.target.dataset?.act;
        if (act === "take" && area.value.trim()) {
          const paper = document.createElement("div");
          papers.push(paper);
          paper.textContent = area.value;
          paper.setAttribute("data-label", "便签");
          paper.style.cssText = "position:absolute;left:0;top:0;width:200px;height:112px;overflow:hidden;padding:14px 16px;box-sizing:border-box;font-size:15px;line-height:1.5;white-space:pre-wrap;visibility:hidden;background:var(--fc-subtle)";
          el.append(paper);
          el.carry(paper, { from: { x: note.offsetLeft, y: note.offsetTop, w: 200, h: 112 } });          area.value = "";
          close();
        } else if (act === "close") close();
      });
      return () => { pill.remove(); note.remove(); papers.forEach((p) => p.remove()); };
    },
  };
  return api;
}

if (!customElements.get("dp-carry-along")) customElements.define("dp-carry-along", DpCarryAlong);
