/**
 * <dp-expressive-morph-bar> — 形变操作栏
 *
 * 思路参考 Material 3 Expressive 的「连接按钮组」与形状形变（来源：https://github.com/lnkiai/m3e-canvas，MIT；
 * 只取机制思路，代码、图标、文案全部原创自写）。
 *
 * 属性：scene（media | canvas | format）/ stiffness（soft | standard | snappy）/
 *       shape（pill | petal，激活后的轮廓）/ lang（zh | en）/ theme="dark" / reduced-motion
 * 方法：activate(indexOrId)、state（只读快照）
 * 事件：dp-change（detail: { scene, id, on, state }）、dp-scene
 */

const ICONS = {
  prev: '<path d="M18 6v12L9 12z" fill="currentColor"/><path d="M6 6v12"/>',
  next: '<path d="M6 6v12l9-6z" fill="currentColor"/><path d="M18 6v12"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.4"/>',
  loop: '<path d="M17 2.5l3 3-3 3"/><path d="M4 11V9.5a4 4 0 0 1 4-4h12"/><path d="M7 21.5l-3-3 3-3"/><path d="M20 13v1.5a4 4 0 0 1-4 4H4"/>',
  select: '<path d="M5 3.5l14 6.5-6 2-2 6.5z"/>',
  pen: '<path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>',
  eraser: '<path d="M7 20l-3.3-3.3a2 2 0 0 1 0-2.8L14 3.6a2 2 0 0 1 2.8 0l3.6 3.6a2 2 0 0 1 0 2.8L12 18.4"/><path d="M7 20h13M8.5 9l7 7"/>',
  shape: '<rect x="3.5" y="11" width="9.5" height="9.5" rx="2.2"/><circle cx="15" cy="9" r="5.5"/>',
  text: '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>',
  bold: '<path d="M7 4.5h6a3.8 3.8 0 0 1 0 7.6H7zM7 12.1h7.2a3.7 3.7 0 0 1 0 7.4H7z" stroke-width="2.4"/>',
  italic: '<path d="M10 4.5h8M6 19.5h8M15.2 4.5L8.8 19.5"/>',
  underline: '<path d="M7 4.5v7a5 5 0 0 0 10 0v-7M5 20h14"/>',
  strike: '<path d="M4.5 12h15"/><path d="M16.3 7.4C15.8 5.9 14.3 5 12.2 5c-2.5 0-4.2 1.2-4.2 3 0 1.4 1 2.3 3.6 3M8 16.6c.5 1.6 2.1 2.4 4.4 2.4 2.5 0 4.1-1.2 4.1-3"/>',
};

// kind: radio 单选 / toggle 开关 / tap 点一下（短暂变圆再回）
const SCENES = {
  media: {
    kind: "toggle",
    items: [
      { id: "prev", icon: "prev", kind: "tap", w: 1 },
      { id: "play", icon: "play", iconOn: "pause", kind: "toggle", w: 1.7 },
      { id: "next", icon: "next", kind: "tap", w: 1 },
      { id: "loop", icon: "loop", kind: "toggle", w: 1 },
    ],
    zh: { name: "媒体控制", prev: "上一首", play: "播放", playOn: "暂停", next: "下一首", loop: "循环" },
    en: { name: "Media", prev: "Previous", play: "Play", playOn: "Pause", next: "Next", loop: "Repeat" },
    init: { play: false, loop: false },
  },
  canvas: {
    kind: "radio",
    items: [
      { id: "select", icon: "select", kind: "radio", w: 1 },
      { id: "pen", icon: "pen", kind: "radio", w: 1 },
      { id: "eraser", icon: "eraser", kind: "radio", w: 1 },
      { id: "shape", icon: "shape", kind: "radio", w: 1 },
      { id: "text", icon: "text", kind: "radio", w: 1 },
    ],
    zh: { name: "画布工具", select: "选择", pen: "画笔", eraser: "橡皮", shape: "形状", text: "文字" },
    en: { name: "Canvas", select: "Select", pen: "Pen", eraser: "Eraser", shape: "Shape", text: "Text" },
    init: { pen: true },
  },
  format: {
    kind: "toggle",
    items: [
      { id: "bold", icon: "bold", kind: "toggle", w: 1 },
      { id: "italic", icon: "italic", kind: "toggle", w: 1 },
      { id: "underline", icon: "underline", kind: "toggle", w: 1 },
      { id: "strike", icon: "strike", kind: "toggle", w: 1 },
    ],
    zh: { name: "格式切换", bold: "加粗", italic: "斜体", underline: "下划线", strike: "删除线" },
    en: { name: "Format", bold: "Bold", italic: "Italic", underline: "Underline", strike: "Strike" },
    init: { bold: true },
  },
};

const TEXT = {
  zh: { group: "形变操作栏", none: "未开启", on: "开启", off: "关闭", playing: "正在播放", paused: "已暂停", loopOn: "循环开", loopOff: "循环关", tool: "当前工具", styles: "已开启" },
  en: { group: "Morphing toolbar", none: "none on", on: "on", off: "off", playing: "Playing", paused: "Paused", loopOn: "repeat on", loopOff: "repeat off", tool: "Tool", styles: "On" },
};

// 弹簧刚度：k 越大越快，c 越小越弹
const SPRINGS = {
  soft: { k: 150, c: 9.5 },
  standard: { k: 300, c: 18 },
  snappy: { k: 620, c: 25 },
};

const OUT = 24; // 外侧大圆角（px，随 --dp-radius 缩放见 CSS）
const SEAM = 6; // 内缝小圆角

const STYLES = `
:host {
  display: block; width: 100%; max-width: 520px; min-width: 0; container-type: inline-size;
  --_bg: var(--dp-surface, #ffffff);
  --_sub: var(--dp-surface-subtle, #eeedf2);
  --_ink: var(--dp-ink, #1b1b1f);
  --_muted: var(--dp-muted, #6f6e76);
  --_accent: var(--dp-accent, #5b45d6);
  --_line: var(--dp-line, rgba(27, 27, 31, 0.12));
  --_r: var(--dp-radius, 6px);
  --_on-accent: var(--dp-on-accent, #ffffff);
  --_h: 60px;
  color: var(--_ink);
  font-family: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Segoe UI", sans-serif);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1d1c22);
  --_sub: var(--dp-surface-subtle, #2c2b34);
  --_ink: var(--dp-ink, #ececf1);
  --_muted: var(--dp-muted, #9d9ca8);
  --_accent: var(--dp-accent, #b7a8ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --_on-accent: var(--dp-on-accent, #1b1240);
}
.track {
  display: flex; gap: 3px; padding: 6px; box-sizing: border-box; width: 100%;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 4 + 6px);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--_ink) 8%, transparent), 0 10px 24px -14px color-mix(in srgb, var(--_ink) 26%, transparent);
}
button {
  all: unset; box-sizing: border-box;
  flex: 1 1 0; min-width: 0; height: var(--_h);
  display: flex; align-items: center; justify-content: center; gap: 8px;
  background: var(--_sub); color: var(--_ink);
  border-radius: calc(var(--_r) * 4) var(--_r) var(--_r) calc(var(--_r) * 4);
  cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  font-size: 14px; font-weight: 600; letter-spacing: 0.01em; white-space: nowrap;
  transition: background-color 140ms ease-out, color 140ms ease-out, box-shadow 140ms ease-out;
}
button[aria-pressed="true"] { background: var(--_accent); color: var(--_on-accent); }
button[data-pressed] { box-shadow: inset 0 0 0 999px color-mix(in srgb, var(--_ink) 10%, transparent); }
button:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.ico { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.lab { min-width: 0; overflow: visible; text-overflow: clip; }
.status {
  margin: 10px 4px 0; min-height: 18px; font-size: 13px; line-height: 18px; color: var(--_muted);
  font-variant-numeric: tabular-nums;
}
.status b { color: var(--_ink); font-weight: 600; }
@media (hover: hover) and (pointer: fine) {
  button:not([aria-pressed="true"]):hover { background: color-mix(in srgb, var(--_accent) 14%, var(--_sub)); }
  button[aria-pressed="true"]:hover { background: color-mix(in srgb, var(--_accent) 88%, var(--_ink)); }
}
@container (max-width: 460px) {
  button { flex-direction: column; gap: 4px; font-size: 11px; --_h: 64px; }
  .ico { width: 21px; height: 21px; }
  .track { gap: 2px; padding: 5px; }
}
@container (max-width: 300px) {
  .lab { display: none; }
  button { --_h: 52px; }
}
:host([reduced-motion]) button { transition: none; }
@media (prefers-reduced-motion: reduce) { button { transition: none; } }
`;

class DpExpressiveMorphBar extends HTMLElement {
  static get observedAttributes() {
    return ["scene", "stiffness", "shape", "lang"];
  }

  constructor() {
    super();
    this._initialized = false;
    this._btns = [];
    this._raf = 0;
    this._last = 0;
    this._timers = new Set();
    this._ro = null;
    this._pressed = -1;
    this._pointerId = null;
    this._H = 60;
    this._store = {};
    this._focus = 0;
  }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true;
      const root = this.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = STYLES;
      this.track = document.createElement("div");
      this.track.className = "track";
      this.track.setAttribute("role", "toolbar");
      this.status = document.createElement("div");
      this.status.className = "status";
      this.status.setAttribute("aria-live", "polite");
      root.append(style, this.track, this.status);
      this._bind();
    }
    this._build(true);
    if (this._ro) this._ro.disconnect();
    if (typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver(() => this._measure());
      this._ro.observe(this.track);
    }
  }

  disconnectedCallback() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._last = 0;
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    this._pressed = -1;
    this._pointerId = null;
    for (const b of this._btns) b.el.removeAttribute("data-pressed");
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._initialized || oldV === newV) return;
    if (name === "scene") this._build(false);
    else if (name === "lang") this._build(true);
    else this._retarget();
  }

  /* ---------- 读取配置 ---------- */
  get scene() {
    const s = this.getAttribute("scene");
    return s && Object.hasOwn(SCENES, s) ? s : "canvas";
  }
  set scene(v) { this.setAttribute("scene", v); }
  get stiffness() {
    const s = this.getAttribute("stiffness");
    return s && Object.hasOwn(SPRINGS, s) ? s : "standard";
  }
  set stiffness(v) { this.setAttribute("stiffness", v); }
  get shape() { return this.getAttribute("shape") === "petal" ? "petal" : "pill"; }
  set shape(v) { this.setAttribute("shape", v); }
  get _lang() { return this.getAttribute("lang") === "en" ? "en" : "zh"; }
  get _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  get state() {
    return { scene: this.scene, ...this._sceneState() };
  }
  _sceneState() {
    if (!Object.hasOwn(this._store, this.scene)) this._store[this.scene] = { ...SCENES[this.scene].init };
    return this._store[this.scene];
  }

  /* ---------- 构建 ---------- */
  _build(snap) {
    const key = this.scene;
    const def = SCENES[key];
    const L = def[this._lang];
    this.track.setAttribute("aria-label", TEXT[this._lang].group + " · " + L.name);
    this.track.replaceChildren();
    this._btns = [];
    def.items.forEach((it, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.i = String(i);
      el.tabIndex = i === this._focus ? 0 : -1;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "ico");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      const lab = document.createElement("span");
      lab.className = "lab";
      el.append(svg, lab);
      this.track.append(el);
      this._btns.push({
        el, svg, lab, it,
        w: snap ? it.w : 0.3, vw: 0,
        r: snap ? null : [this._H / 2, this._H / 2, this._H / 2, this._H / 2],
        vr: [0, 0, 0, 0],
      });
    });
    if (this._focus >= this._btns.length) this._focus = 0;
    this._measure(true);
    this._paintAll();
    for (let i = 0; i < this._btns.length; i++) {
      const b = this._btns[i];
      if (!b.r) b.r = this._targetRadii(i);
    }
    this._apply();
    this._retarget(snap);
    if (!snap) this.dispatchEvent(new CustomEvent("dp-scene", { detail: { scene: key } }));
  }

  _measure(silent) {
    const first = this._btns[0];
    if (!first) return;
    const h = first.el.getBoundingClientRect().height || 60;
    if (Math.abs(h - this._H) > 0.5) {
      this._H = h;
      if (!silent) this._retarget();
    }
  }

  _paintAll() {
    const st = this._sceneState();
    const L = SCENES[this.scene][this._lang];
    this._btns.forEach((b) => {
      const on = !!st[b.it.id];
      const iconKey = on && b.it.iconOn ? b.it.iconOn : b.it.icon;
      b.svg.innerHTML = Object.hasOwn(ICONS, iconKey) ? ICONS[iconKey] : "";
      const label = on && b.it.iconOn ? L.playOn : L[b.it.id];
      b.lab.textContent = label;
      b.el.setAttribute("aria-label", label);
      if (b.it.kind === "tap") b.el.removeAttribute("aria-pressed");
      else b.el.setAttribute("aria-pressed", on ? "true" : "false");
    });
    this._paintStatus();
  }

  _paintStatus() {
    const st = this._sceneState();
    const T = TEXT[this._lang];
    const L = SCENES[this.scene][this._lang];
    const sc = this.scene;
    let txt;
    if (sc === "media") {
      txt = (st.play ? T.playing : T.paused) + " · " + (st.loop ? T.loopOn : T.loopOff);
    } else if (sc === "canvas") {
      const id = Object.keys(st).find((k) => st[k]);
      txt = T.tool + " · " + (id ? L[id] : T.none);
    } else {
      const ids = SCENES.format.items.map((x) => x.id).filter((k) => st[k]);
      txt = T.styles + " · " + (ids.length ? ids.map((k) => L[k]).join(" ") : T.none);
    }
    this.status.textContent = txt;
  }

  /* ---------- 事件 ---------- */
  _bind() {
    const tr = this.track;
    tr.addEventListener("pointerdown", (e) => {
      const b = e.target.closest ? e.target.closest("button") : null;
      if (!b || (e.pointerType === "mouse" && e.button !== 0)) return;
      this._pressed = Number(b.dataset.i);
      this._pointerId = e.pointerId;
      b.setAttribute("data-pressed", "");
      try { b.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ }
      this._retarget();
    });
    const release = (e) => {
      if (this._pointerId !== null && e.pointerId !== this._pointerId) return;
      this._releasePress();
    };
    tr.addEventListener("pointerup", release);
    tr.addEventListener("pointercancel", release);
    tr.addEventListener("lostpointercapture", release);
    tr.addEventListener("click", (e) => {
      const b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      this._fire(Number(b.dataset.i));
    });
    tr.addEventListener("keydown", (e) => {
      const n = this._btns.length;
      const cur = Number(e.target.dataset ? e.target.dataset.i : -1);
      if (e.key === " " || e.key === "Enter") {
        if (!e.repeat && cur >= 0) {
          this._pressed = cur;
          e.target.setAttribute("data-pressed", "");
          this._retarget();
        }
        return;
      }
      let next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (cur - 1 + n) % n;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = n - 1;
      if (next < 0) return;
      e.preventDefault();
      this._focusAt(next);
    });
    tr.addEventListener("keyup", (e) => {
      if (e.key === " " || e.key === "Enter") this._releasePress();
    });
    tr.addEventListener("focusin", (e) => {
      const i = Number(e.target.dataset ? e.target.dataset.i : -1);
      if (i >= 0) this._focusAt(i, true);
    });
  }

  _focusAt(i, noFocus) {
    this._focus = i;
    this._btns.forEach((b, k) => { b.el.tabIndex = k === i ? 0 : -1; });
    if (!noFocus) this._btns[i].el.focus();
  }

  _releasePress() {
    if (this._pressed < 0) return;
    const b = this._btns[this._pressed];
    if (b) b.el.removeAttribute("data-pressed");
    this._pressed = -1;
    this._pointerId = null;
    this._retarget();
  }

  /** 公开：按序号或 id 触发一次点击效果 */
  activate(which) {
    let i = typeof which === "number" ? which : this._btns.findIndex((b) => b.it.id === which);
    if (i < 0 || i >= this._btns.length) return;
    this._pressed = i;
    this._btns[i].el.setAttribute("data-pressed", "");
    this._retarget();
    const t = setTimeout(() => {
      this._timers.delete(t);
      this._releasePress();
      this._fire(i);
    }, 140);
    this._timers.add(t);
  }

  _fire(i) {
    const b = this._btns[i];
    if (!b) return;
    const st = this._sceneState();
    const id = b.it.id;
    if (b.it.kind === "radio") {
      for (const k of Object.keys(st)) st[k] = false;
      for (const x of this._btns) st[x.it.id] = false;
      st[id] = true;
    } else if (b.it.kind === "toggle") {
      st[id] = !st[id];
    } else {
      b.flash = true;
      const t = setTimeout(() => {
        this._timers.delete(t);
        b.flash = false;
        this._retarget();
      }, 260);
      this._timers.add(t);
    }
    this._paintAll();
    this._retarget();
    this.dispatchEvent(new CustomEvent("dp-change", { detail: { scene: this.scene, id, on: !!st[id], state: { ...st } } }));
  }

  /* ---------- 形状目标与弹簧 ---------- */
  _unit() {
    const v = parseFloat(getComputedStyle(this).getPropertyValue("--dp-radius"));
    return Number.isFinite(v) && v > 0 ? v : 6;
  }

  _targetRadii(i) {
    const n = this._btns.length;
    const b = this._btns[i];
    const u = this._unit();
    const H = this._H;
    const full = H / 2;
    const out = Math.min(u * 4, full);
    const seam = Math.min(u, full);
    const on = !!this._sceneState()[b.it.id] || b.flash;
    const pressed = this._pressed === i;
    if (pressed) return on ? [full * 0.55, full * 0.55, full * 0.55, full * 0.55] : [seam * 1.6, seam * 1.6, seam * 1.6, seam * 1.6];
    if (on) {
      return this.shape === "petal" ? [full, H * 0.16, full, H * 0.16] : [full, full, full, full];
    }
    const l = i === 0 ? out : seam;
    const r = i === n - 1 ? out : seam;
    return [l, r, r, l];
  }

  _targetWeight(i) {
    const b = this._btns[i];
    const on = !!this._sceneState()[b.it.id];
    if (this._pressed === i) return b.it.w * 1.42;
    return b.it.w * (on ? 1.1 : 1);
  }

  _retarget(snap) {
    if (!this._btns.length) return;
    if (snap || this._reduced) {
      for (let i = 0; i < this._btns.length; i++) {
        const b = this._btns[i];
        b.w = this._targetWeight(i);
        b.r = this._targetRadii(i);
        b.vw = 0;
        b.vr = [0, 0, 0, 0];
      }
      this._apply();
      return;
    }
    if (!this._raf && this.isConnected) {
      this._last = 0;
      this._raf = requestAnimationFrame((t) => this._tick(t));
    }
  }

  _tick(t) {
    this._raf = 0;
    const dt = this._last ? Math.min((t - this._last) / 1000, 1 / 30) : 1 / 60;
    this._last = t;
    const { k, c } = SPRINGS[this.stiffness];
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    let moving = false;
    for (let i = 0; i < this._btns.length; i++) {
      const b = this._btns[i];
      const tw = this._targetWeight(i);
      const tr = this._targetRadii(i);
      for (let s = 0; s < steps; s++) {
        b.vw += (-k * (b.w - tw) - c * b.vw) * h;
        b.w += b.vw * h;
        for (let j = 0; j < 4; j++) {
          b.vr[j] += (-k * (b.r[j] - tr[j]) - c * b.vr[j]) * h;
          b.r[j] += b.vr[j] * h;
        }
      }
      if (Math.abs(b.w - tw) > 0.002 || Math.abs(b.vw) > 0.01) moving = true;
      for (let j = 0; j < 4; j++) {
        if (Math.abs(b.r[j] - tr[j]) > 0.05 || Math.abs(b.vr[j]) > 0.2) moving = true;
      }
    }
    if (!moving) {
      for (let i = 0; i < this._btns.length; i++) {
        const b = this._btns[i];
        b.w = this._targetWeight(i);
        b.r = this._targetRadii(i);
        b.vw = 0;
        b.vr = [0, 0, 0, 0];
      }
    }
    this._apply();
    if (moving) this._raf = requestAnimationFrame((x) => this._tick(x));
    else this._last = 0;
  }

  _apply() {
    for (const b of this._btns) {
      b.el.style.flexGrow = String(Math.max(0.2, b.w));
      b.el.style.borderRadius = b.r.map((v) => Math.max(0, v).toFixed(2) + "px").join(" ");
    }
  }
}

if (!customElements.get("dp-expressive-morph-bar")) customElements.define("dp-expressive-morph-bar", DpExpressiveMorphBar);
export { DpExpressiveMorphBar };
