/**
 * <dp-rams-focal-keypad> — 一颗黄键：单焦点功能色键垫计算器
 *
 * 灵感：Dieter Rams 与 Dietrich Lubs 于 1987 年设计的 Braun ET66 计算器，
 * 整块面板用克制的深炭、暖棕、苔绿、砖红分层，只有最高频的「=」使用高明度信号黄。
 * 本组件的键帽造型、配色、计算引擎、液晶读数与对照面板均为本库独立编写，零外部依赖；
 * 没有复制任何品牌素材、字体或源码。
 *
 * 属性：palette("focal"|"festive") / lang("zh"|"en") / theme("dark") / reduced-motion / global-keys
 * 事件：dp-press {key}、dp-result {expression,value}、dp-palette-change {palette}
 * 方法：press(key)、clear()、setPalette(name)、get value
 */

const COPY = {
  zh: {
    pad: "计算器键垫，聚焦后可直接用键盘输入数字与运算符",
    mode: "配色对照",
    focal: "单焦点 · ET66",
    festive: "多主色 · 失焦",
    focalNote: "只有「=」发亮：视线一落就是提交键",
    festiveNote: "六类主色同时抢眼：找不到该按哪一颗",
    meter: (n, t) => `信号键 ${n} / ${t}`,
    meterLabel: "信号色占比",
    error: "Error",
    keys: {
      mc: "清除记忆", mr: "读取记忆", "m+": "记忆加", "m-": "记忆减",
      ac: "全部清除", bs: "退格", sg: "正负号",
      "/": "除", "*": "乘", "-": "减", "+": "加", ".": "小数点", "=": "等于，主提交键",
    },
    opWord: { "/": "÷", "*": "×", "-": "−", "+": "+" },
    memory: "记忆中有数值",
  },
  en: {
    pad: "Calculator keypad. Focus it and type digits and operators directly",
    mode: "Palette comparison",
    focal: "Single focus · ET66",
    festive: "Multi hue · scattered",
    focalNote: "Only \"=\" glows: the eye lands on submit",
    festiveNote: "Six loud hues compete: no obvious next key",
    meter: (n, t) => `Signal keys ${n} / ${t}`,
    meterLabel: "Signal colour share",
    error: "Error",
    keys: {
      mc: "Memory clear", mr: "Memory recall", "m+": "Memory add", "m-": "Memory subtract",
      ac: "All clear", bs: "Backspace", sg: "Toggle sign",
      "/": "Divide", "*": "Multiply", "-": "Subtract", "+": "Add", ".": "Decimal point", "=": "Equals, primary submit",
    },
    opWord: { "/": "÷", "*": "×", "-": "−", "+": "+" },
    memory: "Memory holds a value",
  },
};

// [id, 键帽字, 分类, 是否双宽]
const KEYS = [
  ["mc", "MC", "mem"], ["mr", "MR", "mem"], ["m+", "M+", "mem"], ["m-", "M−", "mem"],
  ["ac", "AC", "clr"], ["bs", "⌫", "clr"], ["sg", "±", "num"], ["/", "÷", "op"],
  ["7", "7", "num"], ["8", "8", "num"], ["9", "9", "num"], ["*", "×", "op"],
  ["4", "4", "num"], ["5", "5", "num"], ["6", "6", "num"], ["-", "−", "op"],
  ["1", "1", "num"], ["2", "2", "num"], ["3", "3", "num"], ["+", "+", "op"],
  ["0", "0", "num", true], [".", ".", "num"], ["=", "=", "eq"],
];

const ALIASES = {
  x: "*", X: "*", "×": "*", "÷": "/", "−": "-", "–": "-", ",": ".", Enter: "=", Return: "=",
  Backspace: "bs", Delete: "ac", Escape: "ac", c: "ac", C: "ac",
};

const MAX_DIGITS = 12;

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 340px;
  min-width: 0;
  container-type: inline-size;

  --_bg: var(--dp-surface, #f3f0e9);
  --_bg2: var(--dp-surface-subtle, #e3dfd4);
  --_ink: var(--dp-ink, #1d1b17);
  --_muted: var(--dp-muted, #6f6a5f);
  --_accent: var(--dp-accent, #f7c600);
  --_line: var(--dp-line, rgba(29, 27, 23, 0.16));
  --_r: var(--dp-radius, 14px);
  --_font: var(--dp-font, "Helvetica Neue", Helvetica, Arial, sans-serif);
  --_case-lift: rgba(255, 255, 255, 0.6);
  --_case-drop: rgba(40, 34, 20, 0.34);
  --_well: rgba(29, 27, 23, 0.16);

  font-family: var(--_font);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #2a2823);
  --_bg2: var(--dp-surface-subtle, #14130f);
  --_ink: var(--dp-ink, #ece8de);
  --_muted: var(--dp-muted, #9b9588);
  --_line: var(--dp-line, rgba(236, 232, 222, 0.16));
  --_case-lift: rgba(255, 255, 255, 0.08);
  --_case-drop: rgba(0, 0, 0, 0.7);
  --_well: rgba(0, 0, 0, 0.42);
}

* { box-sizing: border-box; }

.root { display: grid; gap: 12px; min-width: 0; }

/* 对照开关 */
.mode {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2px;
  padding: 3px;
  background-color: var(--_bg2);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 0.8);
}
.mode button {
  appearance: none;
  border: 0;
  margin: 0;
  min-width: 0;
  min-height: 34px;
  padding: 0 8px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--_muted);
  background-color: transparent;
  border-radius: calc(var(--_r) * 0.6);
  cursor: pointer;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  transition: background-color 180ms ease-out, color 180ms ease-out, box-shadow 180ms ease-out;
}
.mode button[aria-pressed="true"] {
  color: var(--_ink);
  background-color: var(--_bg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18), 0 0 0 1px var(--_line);
}
.mode button:focus-visible,
.case:focus-visible {
  outline: 2px solid var(--_ink);
  outline-offset: 2px;
}

/* 机身 */
.case {
  display: grid;
  gap: 14px;
  padding: 14px;
  background-color: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_r);
  box-shadow:
    inset 0 1px 0 var(--_case-lift),
    0 2px 3px rgba(0, 0, 0, 0.1),
    0 20px 34px -20px var(--_case-drop);
  outline-offset: 3px;
  touch-action: manipulation;
}

/* 液晶 */
.lcd {
  display: grid;
  gap: 2px;
  padding: 8px 12px 10px;
  min-width: 0;
  background-color: var(--_bg2);
  background-image: repeating-linear-gradient(180deg, rgba(0, 0, 0, 0.045) 0, rgba(0, 0, 0, 0.045) 1px, transparent 1px, transparent 3px);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) * 0.6);
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.28), inset 0 -1px 0 var(--_case-lift);
}
.lcd-top {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 16px;
  min-width: 0;
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--_muted);
}
.ind {
  padding: 0 5px;
  line-height: 15px;
  border: 1px solid currentColor;
  border-radius: 3px;
  opacity: 0;
  transition: opacity 120ms ease-out;
}
.ind[data-on="1"] { opacity: 1; color: var(--_ink); }
.tape {
  flex: 1 1 auto;
  min-width: 0;
  text-align: right;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.readout {
  display: block;
  min-width: 0;
  text-align: right;
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: clamp(24px, 10.4cqi, 38px);
  line-height: 1.22;
  font-weight: 500;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
}
.readout[data-len="long"] { font-size: clamp(20px, 8.2cqi, 31px); }
.readout[data-err="1"] { letter-spacing: 0.08em; }

/* 键垫 */
.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
  min-width: 0;
}
.well {
  display: block;
  padding: 3px;
  min-width: 0;
  border-radius: calc(var(--_r) * 0.72);
  background-color: var(--_well);
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.3), 0 1px 0 var(--_case-lift);
}
.well[data-wide] { grid-column: span 2; }

.key {
  --k: #3a3935;
  --kfg: #f2efe7;
  --k-wall: color-mix(in srgb, var(--k) 52%, #000);
  appearance: none;
  display: grid;
  place-items: center;
  width: 100%;
  height: clamp(44px, 14.2cqi, 54px);
  margin: 0;
  padding: 0;
  border: 0;
  font: inherit;
  font-size: clamp(16px, 5.6cqi, 20px);
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.01em;
  color: var(--kfg);
  background-color: var(--k);
  background-image:
    radial-gradient(120% 95% at 50% 108%, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0) 64%),
    linear-gradient(180deg, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.07) 34%, rgba(255, 255, 255, 0.08) 100%);
  border-radius: calc(var(--_r) * 0.58);
  box-shadow:
    inset 0 2px 2px rgba(0, 0, 0, 0.34),
    inset 0 -2px 3px rgba(255, 255, 255, 0.16),
    inset 2px 0 2px rgba(0, 0, 0, 0.1),
    0 2px 0 var(--k-wall),
    0 5px 6px -1px rgba(0, 0, 0, 0.42);
  text-shadow: 0 -1px 0 rgba(0, 0, 0, 0.4);
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  transform: translateY(0);
  transition:
    transform 90ms cubic-bezier(0.2, 0.7, 0.3, 1),
    box-shadow 90ms cubic-bezier(0.2, 0.7, 0.3, 1),
    background-color 260ms ease-out,
    color 260ms ease-out;
}
.key[data-cat="num"] { --k: var(--c-num); --kfg: var(--c-num-fg); }
.key[data-cat="op"]  { --k: var(--c-op);  --kfg: var(--c-op-fg); }
.key[data-cat="mem"] { --k: var(--c-mem); --kfg: var(--c-mem-fg); font-size: clamp(13px, 4.4cqi, 16px); font-weight: 600; letter-spacing: 0.04em; }
.key[data-cat="clr"] { --k: var(--c-clr); --kfg: var(--c-clr-fg); font-size: clamp(14px, 4.8cqi, 17px); font-weight: 600; letter-spacing: 0.04em; }
.key[data-cat="eq"]  {
  --k: var(--c-eq);
  --kfg: var(--c-eq-fg);
  font-size: clamp(22px, 7.4cqi, 28px);
  font-weight: 700;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.32);
}

.key:active,
.key[data-flash] {
  transform: translateY(2px);
  box-shadow:
    inset 0 3px 5px rgba(0, 0, 0, 0.5),
    inset 0 -1px 2px rgba(255, 255, 255, 0.1),
    inset 2px 0 3px rgba(0, 0, 0, 0.14),
    0 0 0 var(--k-wall),
    0 1px 2px rgba(0, 0, 0, 0.3);
}
.key:focus-visible {
  outline: 2px solid var(--_ink);
  outline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .key:hover { background-color: color-mix(in srgb, var(--k) 90%, #fff); }
  .mode button:not([aria-pressed="true"]):hover { color: var(--_ink); background-color: color-mix(in srgb, var(--_bg) 55%, transparent); }
}

/* 调色盘：克制的单焦点 */
.root {
  --c-num: #3a3935;      --c-num-fg: #f2efe7;
  --c-op: #7f5a3d;       --c-op-fg: #f7eee3;
  --c-mem: #66763f;      --c-mem-fg: #f2f5e6;
  --c-clr: #a84532;      --c-clr-fg: #fbece7;
  --c-eq: var(--_accent); --c-eq-fg: #16120a;
}
/* 调色盘：常见的多主色 */
.root[data-palette="festive"] {
  --c-num: #1f6fe0;      --c-num-fg: #ffffff;
  --c-op: #f26b1d;       --c-op-fg: #1a0f05;
  --c-mem: #8e44ad;      --c-mem-fg: #ffffff;
  --c-clr: #e0245e;      --c-clr-fg: #ffffff;
  --c-eq: #1f8f3f;       --c-eq-fg: #ffffff;
}

/* 信号色计量条 */
.foot { display: grid; gap: 7px; padding: 0 2px; min-width: 0; }
.meter {
  display: grid;
  grid-template-columns: repeat(23, minmax(0, 1fr));
  gap: 3px;
  height: 8px;
}
.tick {
  border-radius: 2px;
  background-color: color-mix(in srgb, var(--_muted) 24%, transparent);
  transition: background-color 260ms ease-out;
}
.tick[data-signal="1"] { background-color: var(--tc, var(--_accent)); }
.note {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 10px;
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--_muted);
}
.note b { font-weight: 700; color: var(--_ink); font-variant-numeric: tabular-nums; }

:host([reduced-motion]) .key,
:host([reduced-motion]) .mode button,
:host([reduced-motion]) .tick,
:host([reduced-motion]) .ind { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .key, .mode button, .tick, .ind { transition: none; }
}
`;

const round = (n) => Number(Number(n).toPrecision(12));

function fmt(n) {
  if (!Number.isFinite(n)) return null;
  const r = round(n);
  if (r === 0) return "0";
  const abs = Math.abs(r);
  if (abs >= 1e12 || abs < 1e-9) {
    return r.toExponential(6).replace(/\.?0+e/, "e").replace("e+", "e");
  }
  for (let p = MAX_DIGITS; p >= 3; p--) {
    const s = String(Number(r.toPrecision(p)));
    if (!s.includes("e") && s.replace("-", "").length <= MAX_DIGITS + 1) return s;
  }
  return r.toExponential(5).replace(/\.?0+e/, "e").replace("e+", "e");
}

function calc(a, op, b) {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return b === 0 ? NaN : a / b;
    default: return b;
  }
}

function normalizeKey(raw) {
  const k = String(raw);
  if (Object.hasOwn(ALIASES, k)) return ALIASES[k];
  if (/^[0-9]$/.test(k)) return k;
  if (["+", "-", "*", "/", ".", "="].includes(k)) return k;
  const lower = k.toLowerCase();
  if (["mc", "mr", "m+", "m-", "ac", "bs", "sg"].includes(lower)) return lower;
  return null;
}

class DpRamsFocalKeypad extends HTMLElement {
  static get observedAttributes() { return ["palette", "lang"]; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._ac = null;
    this._flashTimers = new Map();
    this._keyEls = new Map();
    this._handledKeys = new WeakSet();
    this._reset();
    this._mem = 0;
  }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (!this._initialized) {
      this._build();
      this._initialized = true;
    }
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this.addEventListener("keydown", (e) => this._onKeydown(e), { signal });
    document.addEventListener("keydown", (e) => this._onKeydown(e, true), { signal });
    this._grid.addEventListener("click", (e) => {
      const btn = e.target instanceof Element ? e.target.closest("button[data-key]") : null;
      if (btn) this.press(btn.dataset.key);
    }, { signal });
    // 鼠标按键不抢走焦点，让随后的键盘输入和回车仍然落在整块键垫上
    this._grid.addEventListener("mousedown", (e) => {
      e.preventDefault();
      this._case.focus({ preventScroll: true });
    }, { signal });
    this._modeBar.addEventListener("click", (e) => {
      const btn = e.target instanceof Element ? e.target.closest("button[data-palette]") : null;
      if (btn) this.setPalette(btn.dataset.palette);
    }, { signal });

    this._applyPalette();
    this._applyLang();
    this._render();
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    for (const t of this._flashTimers.values()) clearTimeout(t);
    this._flashTimers.clear();
    for (const el of this._keyEls.values()) el.removeAttribute("data-flash");
  }

  attributeChangedCallback(name) {
    if (!this._initialized) return;
    if (name === "palette") this._applyPalette();
    if (name === "lang") { this._applyLang(); this._render(); }
  }

  /* ---------- 公共 API ---------- */
  get value() { return this._err ? NaN : Number(this._cur); }

  get palette() { return this.getAttribute("palette") === "festive" ? "festive" : "focal"; }
  set palette(v) { this.setPalette(v); }

  setPalette(name) {
    const next = name === "festive" ? "festive" : "focal";
    if (this.getAttribute("palette") !== next) this.setAttribute("palette", next);
  }

  clear() { this.press("ac"); }

  press(raw, { flash = true } = {}) {
    const key = normalizeKey(raw);
    if (!key) return false;
    if (flash) this._flash(key);
    if (/^[0-9]$/.test(key)) this._digit(key);
    else if (key === ".") this._dot();
    else if (["+", "-", "*", "/"].includes(key)) this._operator(key);
    else if (key === "=") this._equals();
    else if (key === "ac") { this._reset(); }
    else if (key === "bs") this._back();
    else if (key === "sg") this._sign();
    else this._memory(key);
    this._render();
    this.dispatchEvent(new CustomEvent("dp-press", { detail: { key }, bubbles: true, composed: true }));
    return true;
  }

  /* ---------- 计算状态 ---------- */
  _reset() {
    this._cur = "0";
    this._acc = null;
    this._op = null;
    this._fresh = false;
    this._awaiting = false;
    this._done = false;
    this._lastOp = null;
    this._lastB = null;
    this._err = false;
    this._tape = "";
  }

  _setError() {
    this._err = true;
    this._cur = "0";
    this._acc = null;
    this._op = null;
    this._awaiting = false;
    this._fresh = true;
    this._done = false;
    this._tape = "";
  }

  _show(n) {
    const s = fmt(n);
    if (s === null) { this._setError(); return false; }
    this._cur = s;
    return true;
  }

  _digit(d) {
    if (this._err) this._reset();
    if (this._fresh) {
      this._cur = "0";
      this._fresh = false;
      if (this._done) { this._done = false; this._tape = ""; }
    }
    this._awaiting = false;
    const neg = this._cur.startsWith("-");
    const body = neg ? this._cur.slice(1) : this._cur;
    if (body === "0") { this._cur = (neg ? "-" : "") + d; return; }
    if (body.replace(".", "").length < MAX_DIGITS) this._cur += d;
  }

  _dot() {
    if (this._err) this._reset();
    if (this._fresh) {
      this._cur = "0";
      this._fresh = false;
      if (this._done) { this._done = false; this._tape = ""; }
    }
    this._awaiting = false;
    if (!this._cur.includes(".")) this._cur += ".";
  }

  _operator(op) {
    if (this._err) return;
    const t = this._t().opWord;
    if (this._op && !this._awaiting) {
      const result = round(calc(this._acc, this._op, Number(this._cur)));
      if (!this._show(result)) return;
      this._acc = result;
    } else if (!this._op) {
      this._acc = Number(this._cur);
    }
    this._op = op;
    this._awaiting = true;
    this._fresh = true;
    this._done = false;
    this._tape = `${fmt(this._acc)} ${t[op]}`;
  }

  _equals() {
    if (this._err) return;
    const t = this._t().opWord;
    if (this._op) {
      const a = this._acc;
      const b = Number(this._cur);
      const op = this._op;
      const result = round(calc(a, op, b));
      this._lastOp = op;
      this._lastB = b;
      this._acc = null;
      this._op = null;
      this._awaiting = false;
      if (!this._show(result)) return;
      this._tape = `${fmt(a)} ${t[op]} ${fmt(b)} =`;
      this._fresh = true;
      this._done = true;
      this._emitResult();
    } else if (this._done && this._lastOp) {
      const a = Number(this._cur);
      const result = round(calc(a, this._lastOp, this._lastB));
      if (!this._show(result)) return;
      this._tape = `${fmt(a)} ${t[this._lastOp]} ${fmt(this._lastB)} =`;
      this._fresh = true;
      this._emitResult();
    }
  }

  _back() {
    if (this._err) { this._reset(); return; }
    if (this._fresh) return;
    let next = this._cur.slice(0, -1);
    if (next === "" || next === "-") next = "0";
    this._cur = next;
  }

  _sign() {
    if (this._err) return;
    if (this._fresh && this._awaiting) {
      this._cur = "-0";
      this._fresh = false;
      this._awaiting = false;
      return;
    }
    this._cur = this._cur.startsWith("-") ? this._cur.slice(1) : `-${this._cur}`;
  }

  _memory(key) {
    if (key === "mc") { this._mem = 0; return; }
    if (this._err) return;
    if (key === "mr") {
      if (!this._show(this._mem)) return;
      this._fresh = true;
      this._awaiting = false;
      if (this._done) this._done = false;
      return;
    }
    const v = Number(this._cur);
    this._mem = round(this._mem + (key === "m+" ? v : -v));
    this._fresh = true;
  }

  _emitResult() {
    this.dispatchEvent(new CustomEvent("dp-result", {
      detail: { expression: this._tape, value: Number(this._cur) },
      bubbles: true,
      composed: true,
    }));
  }

  /* ---------- 键盘 ---------- */
  _onKeydown(e, fromDocument = false) {
    if (this._handledKeys.has(e)) return;
    if (fromDocument && !this.hasAttribute("global-keys")) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;

    const path = e.composedPath ? e.composedPath() : [];
    const origin = path[0] instanceof Element ? path[0] : null;
    if (origin && !this.shadowRoot.contains(origin) && origin !== this) {
      const tag = origin.tagName;
      if (origin.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    }
    // 焦点在某个按钮上时，回车和空格交给按钮自己的点击，避免重复触发
    if (origin && origin.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;

    const key = normalizeKey(e.key);
    if (!key) return;
    this._handledKeys.add(e);
    e.preventDefault();
    this.press(key);
  }

  _flash(key) {
    const el = this._keyEls.get(key);
    if (!el) return;
    const prev = this._flashTimers.get(key);
    if (prev) clearTimeout(prev);
    el.setAttribute("data-flash", "");
    this._flashTimers.set(key, setTimeout(() => {
      el.removeAttribute("data-flash");
      this._flashTimers.delete(key);
    }, 130));
  }

  /* ---------- 渲染 ---------- */
  _t() {
    const l = this.getAttribute("lang");
    return COPY[l && Object.hasOwn(COPY, l) ? l : "zh"];
  }

  _build() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;

    const wrap = document.createElement("div");
    wrap.className = "root";

    const mode = document.createElement("div");
    mode.className = "mode";
    mode.setAttribute("role", "group");
    for (const id of ["focal", "festive"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.palette = id;
      mode.appendChild(b);
    }

    const pad = document.createElement("div");
    pad.className = "pad";

    const kase = document.createElement("div");
    kase.className = "case";
    kase.tabIndex = 0;
    kase.setAttribute("role", "group");

    const lcd = document.createElement("div");
    lcd.className = "lcd";
    const top = document.createElement("div");
    top.className = "lcd-top";
    top.setAttribute("aria-hidden", "true");
    const indM = document.createElement("span");
    indM.className = "ind";
    indM.textContent = "M";
    const indOp = document.createElement("span");
    indOp.className = "ind";
    const tape = document.createElement("span");
    tape.className = "tape";
    top.append(indM, indOp, tape);
    const readout = document.createElement("output");
    readout.className = "readout";
    readout.setAttribute("data-dp-clip-ok", "1");
    readout.setAttribute("aria-live", "polite");
    readout.setAttribute("aria-atomic", "true");
    lcd.append(top, readout);

    const grid = document.createElement("div");
    grid.className = "grid";
    for (const [id, label, cat, wide] of KEYS) {
      const well = document.createElement("span");
      well.className = "well";
      if (wide) well.setAttribute("data-wide", "");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "key";
      b.dataset.key = id;
      b.dataset.cat = cat;
      b.tabIndex = -1;
      b.textContent = label;
      well.appendChild(b);
      grid.appendChild(well);
      this._keyEls.set(id, b);
    }
    kase.append(lcd, grid);
    pad.appendChild(kase);

    const foot = document.createElement("div");
    foot.className = "foot";
    const meter = document.createElement("div");
    meter.className = "meter";
    meter.setAttribute("role", "img");
    for (let i = 0; i < KEYS.length; i++) {
      const tick = document.createElement("span");
      tick.className = "tick";
      meter.appendChild(tick);
    }
    const note = document.createElement("p");
    note.className = "note";
    const noteA = document.createElement("span");
    const noteB = document.createElement("b");
    note.append(noteA, noteB);
    foot.append(meter, note);

    wrap.append(mode, pad, foot);
    root.append(style, wrap);

    this._modeBar = mode;
    this._root = wrap;
    this._case = kase;
    this._grid = grid;
    this._readout = readout;
    this._tapeEl = tape;
    this._indM = indM;
    this._indOp = indOp;
    this._meter = meter;
    this._noteA = noteA;
    this._noteB = noteB;
  }

  _applyPalette() {
    const p = this.palette;
    this._root.setAttribute("data-palette", p);
    for (const b of this._modeBar.querySelectorAll("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.palette === p));
    }
    const ticks = this._meter.children;
    let signal = 0;
    KEYS.forEach(([, , cat], i) => {
      const on = p === "festive" || cat === "eq";
      if (on) signal++;
      ticks[i].dataset.signal = on ? "1" : "0";
      // 计量条的色块直接取对应键帽的实际颜色
      ticks[i].style.setProperty("--tc", `var(--c-${cat})`);
    });
    this._signal = signal;
    this._updateNote();
    if (this._lastPalette && this._lastPalette !== p) {
      this.dispatchEvent(new CustomEvent("dp-palette-change", { detail: { palette: p }, bubbles: true, composed: true }));
    }
    this._lastPalette = p;
  }

  _updateNote() {
    const t = this._t();
    this._meter.setAttribute("aria-label", `${t.meterLabel}：${t.meter(this._signal, KEYS.length)}`);
    this._noteA.textContent = this.palette === "festive" ? t.festiveNote : t.focalNote;
    this._noteB.textContent = `${this._signal} / ${KEYS.length}`;
  }

  _applyLang() {
    const t = this._t();
    this._case.setAttribute("aria-label", t.pad);
    this._modeBar.setAttribute("aria-label", t.mode);
    for (const b of this._modeBar.querySelectorAll("button")) {
      b.textContent = b.dataset.palette === "festive" ? t.festive : t.focal;
    }
    for (const [id, btn] of this._keyEls) {
      if (Object.hasOwn(t.keys, id)) btn.setAttribute("aria-label", t.keys[id]);
      else btn.removeAttribute("aria-label");
    }
    this._updateNote();
  }

  _render() {
    const t = this._t();
    const text = this._err ? t.error : this._cur;
    this._readout.textContent = text;
    this._readout.dataset.len = text.length > 9 ? "long" : "short";
    this._readout.dataset.err = this._err ? "1" : "0";
    this._indM.dataset.on = this._mem !== 0 ? "1" : "0";
    this._indM.setAttribute("title", t.memory);
    const opSym = this._op ? t.opWord[this._op] : "";
    this._indOp.textContent = opSym;
    this._indOp.dataset.on = this._op ? "1" : "0";
    this._tapeEl.textContent = this._tape;
  }
}

if (!customElements.get("dp-rams-focal-keypad")) {
  customElements.define("dp-rams-focal-keypad", DpRamsFocalKeypad);
}
