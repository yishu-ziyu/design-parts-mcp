// <dp-ai-margin-handwriting> · 页边手写批注阅读卡
// 原创实现：笔记本纸面上，点选高亮句后，手绘波浪线、弯箭头与页边短批注一笔一笔写出。
// 零依赖、单文件；主题走 --dp-* 令牌，支持 theme="dark" 与 reduced-motion。

const TAG = "dp-ai-margin-handwriting";
const SVGNS = "http://www.w3.org/2000/svg";
const INKS = ["blue", "red", "pencil"];
const PAPERS = ["ruled", "grid", "plain"];
const LINE = 32; // 横线间距，正文与页边批注都落在同一行格上

const I18N = {
  zh: {
    ink: "墨水",
    inks: { blue: "钢笔蓝", red: "批阅朱红", pencil: "铅笔灰" },
    ask: "让助手追问一句",
    askDone: "追问已问完",
    foldOn: "收起批注",
    foldOff: "显示批注",
    hint0: "点一下有底色的句子，或用鼠标选中它，页边会一笔一笔写出批注。",
    hint1: "再点一次可以擦掉；也可以让助手追问一句。",
    hintFold: "批注已收起，现在只读原文。",
    wrote: "已在页边写下：",
    erased: "已擦掉这句的批注",
    folded: "批注已收起，只读原文",
    unfolded: "批注已展开",
    noteLabel: "页边批注",
    followLabel: "助手追问",
    sentence: "可批注的句子",
  },
  en: {
    ink: "Ink",
    inks: { blue: "Pen blue", red: "Marking red", pencil: "Pencil grey" },
    ask: "Ask a follow-up",
    askDone: "All asked",
    foldOn: "Hide notes",
    foldOff: "Show notes",
    hint0: "Tap a shaded sentence, or select it, and the margin note is written stroke by stroke.",
    hint1: "Tap again to erase it, or ask the assistant for a follow-up.",
    hintFold: "Notes are hidden. You are reading the original text only.",
    wrote: "Written in the margin: ",
    erased: "Note erased",
    folded: "Notes hidden, original text only",
    unfolded: "Notes shown",
    noteLabel: "Margin note",
    followLabel: "Assistant follow-up",
    sentence: "Annotatable sentence",
  },
};

const CONTENT = {
  zh: {
    title: "慢读一页",
    foot: "第 42 页",
    paras: [
      [
        "一本读得很慢的书，页边总留着几行字。",
        { t: "批注的价值不在于多，而在于恰好落在读者停顿的那一句。", n: "停顿处，才值得落笔", f: ["没停顿的句子呢？", "停顿要怎么被看见？", "写多了会不会吵？"] },
        "它们不替原文说话，只是在旁边轻轻问一句：你为什么会在这里停下？",
      ],
      [
        { t: "如果助手把答案直接写进正文，读者就失去了自己想的那一步。", n: "留一步给读者自己想", f: ["答案该藏多深？", "什么时候才该出手？", "读者想要答案呢？"] },
        "所以页边是个好位置：靠得够近，能指到那句话；又留得够远，随时可以合上。",
      ],
      [
        "手写还有一个好处：",
        { t: "线条是一笔一笔出现的，读者能看见思考的先后。", n: "先后顺序本身就是信息", f: ["画多快才不催人？", "减弱动效时怎么办？", "笔迹能擦掉吗？"] },
        "这比整块文字突然弹出来，要温柔得多。",
      ],
    ],
  },
  en: {
    title: "One slow page",
    foot: "p. 42",
    paras: [
      [
        "A book read slowly always has a few lines in its margins. ",
        { t: "A note is worth less for being many than for landing exactly where the reader paused.", n: "Write where they paused", f: ["And where they did not?", "How is a pause seen?", "Too many notes, too loud?"] },
        " They never speak for the text; they only ask, quietly: why did you stop here?",
      ],
      [
        { t: "If the assistant writes the answer straight into the text, the reader loses the step of thinking for themselves.", n: "Leave one step to them", f: ["How deep to hide it?", "When to step in?", "What if they want it?"] },
        " That is why the margin works: close enough to point at the line, far enough to close at any time.",
      ],
      [
        "Handwriting has one more gift: ",
        { t: "the lines appear one stroke at a time, so the reader sees the order of the thinking.", n: "The order is information", f: ["How fast is not pushy?", "And with reduced motion?", "Can it be erased?"] },
        " That is far gentler than a whole block of text popping up at once.",
      ],
    ],
  },
};

const STYLE = `
:host {
  display: block;
  max-width: 100%;
  --_bg: var(--dp-surface, #fffdf8);
  --_bg2: var(--dp-surface-subtle, #f1e9dc);
  --_ink: var(--dp-ink, #2a2520);
  --_muted: var(--dp-muted, #6f6455);
  --_accent: var(--dp-accent, #b4641a);
  --_line: var(--dp-line, rgba(60, 48, 32, 0.14));
  --_r: var(--dp-radius, 14px);
  --_font: var(--dp-font, "Songti SC", "Noto Serif SC", Georgia, serif);
  --_hand: "Bradley Hand", "Noteworthy", "Segoe Print", "Kaiti SC", "STKaiti", "KaiTi", cursive;
  --_blue: #2b4d9b;
  --_red: #c4402f;
  --_pencil: var(--dp-muted, #5f5a53);
  --_shadow: rgba(60, 40, 20, 0.28);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1f1c18);
  --_bg2: var(--dp-surface-subtle, #2a2622);
  --_ink: var(--dp-ink, #f1e9dc);
  --_muted: var(--dp-muted, #a79b8a);
  --_accent: var(--dp-accent, #e8a85a);
  --_line: var(--dp-line, rgba(241, 233, 220, 0.14));
  --_blue: #8eaef2;
  --_red: #ff8f7b;
  --_pencil: var(--dp-muted, #b9b0a3);
  --_shadow: rgba(0, 0, 0, 0.6);
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

.card {
  --_pen: var(--_blue);
  --_sw: 2.1;
  --_op: 0.95;
  position: relative;
  padding: 12px;
  background: var(--_bg2);
  border: 1px solid var(--dp-line, var(--_line));
  border-radius: var(--_r);
  color: var(--_ink);
  font-family: var(--_font);
  -webkit-text-size-adjust: 100%;
}
.card[data-ink="red"] { --_pen: var(--_red); --_sw: 2.6; --_op: 0.92; }
.card[data-ink="pencil"] { --_pen: var(--_pencil); --_sw: 1.5; --_op: 0.82; }
.card.snap * { transition: none !important; }

/* 工具条 */
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
.inks { display: inline-flex; gap: 2px; padding: 3px; background: var(--_bg); border: 1px solid var(--_line); border-radius: 999px; max-width: 100%; }
.ink-btn {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px;
  min-height: 32px; padding: 0 10px 0 8px; border-radius: 999px; cursor: pointer;
  font: 500 13px/1 var(--_font); color: var(--_muted); white-space: nowrap;
  transition: background-color 0.18s ease-out, color 0.18s ease-out, box-shadow 0.18s ease-out;
}
.ink-btn .dot { width: 12px; height: 12px; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18); transition: transform 0.22s cubic-bezier(0.3, 1.4, 0.5, 1); }
.ink-btn[data-ink="blue"] { --c: var(--_blue); }
.ink-btn[data-ink="red"] { --c: var(--_red); }
.ink-btn[data-ink="pencil"] { --c: var(--_pencil); }
.ink-btn[aria-checked="true"] { background: var(--_bg2); color: var(--_ink); box-shadow: 0 0 0 1px var(--_line); }
.ink-btn[aria-checked="true"] .dot { transform: scale(1.25); }
.ink-btn:focus-visible, .act:focus-visible, .hl:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.acts { display: inline-flex; flex-wrap: wrap; gap: 8px; }
.act {
  all: unset; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 36px; padding: 0 14px; border-radius: calc(var(--_r) * 0.7); cursor: pointer;
  font: 600 13px/1 var(--_font); white-space: nowrap;
  background: var(--_bg); color: var(--_ink); border: 1px solid var(--_line);
  transition: transform 0.14s ease-out, background-color 0.18s ease-out, color 0.18s ease-out, opacity 0.18s ease-out;
}
.act.ask { background: var(--_accent); color: var(--_bg); border-color: transparent; }
.act[aria-pressed="true"] { background: var(--_ink); color: var(--_bg); border-color: transparent; }
.act:active { transform: scale(0.97); }
.act[disabled] { opacity: 0.45; cursor: default; }
.act svg { width: 14px; height: 14px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; overflow: visible; }
.hint { margin: 10px 2px 10px; min-height: 3em; font-size: 13px; line-height: 1.5; color: var(--_muted); }

/* 纸面 */
.sheet {
  position: relative; display: block;
  background-color: var(--_bg);
  background-image: linear-gradient(to bottom, transparent 31px, var(--_line) 31px);
  background-size: 100% 32px;
  border-radius: calc(var(--_r) * 0.6);
  box-shadow: 0 1px 0 var(--_line), 0 10px 26px -16px var(--_shadow);
}
.card[data-paper="grid"] .sheet {
  background-image: linear-gradient(to bottom, transparent 31px, var(--_line) 31px), linear-gradient(to right, transparent 31px, var(--_line) 31px);
  background-size: 100% 32px, 32px 100%;
}
.card[data-paper="plain"] .sheet { background-image: none; }
.holes { position: absolute; left: 0; top: 0; bottom: 0; width: 30px; pointer-events: none; background: radial-gradient(circle at 16px 48px, var(--_bg2) 0 5px, transparent 5.6px) 0 0 / 30px 192px repeat-y; }
.page { position: relative; padding: 32px 16px 32px 40px; }
.title { margin: 0 0 32px; font-size: 22px; line-height: 32px; font-weight: 650; letter-spacing: 0.02em; }
.para { margin: 0 0 32px; }
.para p { margin: 0; font-size: 16px; line-height: 32px; text-align: justify; text-justify: inter-ideograph; overflow-wrap: anywhere; }
.foot { height: 32px; line-height: 32px; text-align: center; font-size: 13px; color: var(--_muted); letter-spacing: 0.08em; }
.hl {
  cursor: pointer; border-radius: 4px; padding: 1px 1px; margin: 0 -1px;
  background-color: color-mix(in srgb, var(--_accent) 16%, transparent);
  -webkit-box-decoration-break: clone; box-decoration-break: clone;
  transition: background-color 0.22s ease-out, box-shadow 0.22s ease-out;
}
.hl[aria-pressed="true"] { background-color: color-mix(in srgb, var(--_accent) 30%, transparent); }
.hl.cur { box-shadow: 0 0 0 2px color-mix(in srgb, var(--_accent) 30%, transparent); }
.hl::selection, .para p::selection { background: color-mix(in srgb, var(--_accent) 38%, transparent); }
.card.folded .hl { background-color: transparent; box-shadow: none; cursor: text; }

/* 页边（宽屏）与行间贴纸槽（窄屏） */
.margin { display: none; }
.slot { position: relative; height: 0; transition: height 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
.layer { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 1; }
.card.wide .sheet { display: grid; grid-template-columns: minmax(0, 1fr) clamp(170px, 34%, 250px); }
.card.wide .page { padding-right: 28px; }
.card.wide .margin { display: block; position: relative; border-left: 1px solid color-mix(in srgb, var(--_accent) 42%, transparent); }
.card.wide .slot { display: none; }
.card.folded .margin, .card.folded .layer { opacity: 0; }
.margin, .layer { transition: opacity 0.26s ease-out; }

.thread { position: relative; z-index: 2; }
.card.wide .thread { position: absolute; left: 0; right: 8px; top: 0; transition: top 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
.card:not(.wide) .thread {
  margin: 0 4px 0 auto; width: min(100%, 300px); padding: 16px 10px 8px 14px;
  opacity: 0; transform: translateY(6px) rotate(-0.8deg) scale(0.96); transform-origin: 20% 0;
  transition: opacity 0.28s ease-out, transform 0.34s cubic-bezier(0.2, 0.9, 0.3, 1.1);
}
.card:not(.wide) .thread.in { opacity: 1; transform: rotate(-0.8deg); }
.card:not(.wide) .thread::before {
  content: ""; position: absolute; inset: 10px 0 0 0; z-index: -1; border-radius: 4px;
  background: color-mix(in srgb, var(--_bg2) 78%, var(--_accent) 10%);
  box-shadow: 0 1px 0 var(--_line), 0 8px 14px -10px var(--_shadow);
}
.card:not(.wide) .thread::after {
  content: ""; position: absolute; top: 4px; left: 42%; width: 44px; height: 12px; border-radius: 2px; transform: rotate(-3deg);
  background: color-mix(in srgb, var(--_accent) 34%, transparent);
}
.card.folded:not(.wide) .thread { opacity: 0; pointer-events: none; }

.note { position: relative; padding: 0 0 0 16px; font-family: var(--_hand); font-size: 17px; line-height: 32px; color: var(--_pen); transition: color 0.3s ease-out; overflow-wrap: anywhere; }
.card:not(.wide) .note { line-height: 26px; padding-left: 6px; }
.note.follow { padding-left: 40px; }
.card:not(.wide) .note.follow { padding-left: 30px; }
.note .ink-text { white-space: pre-wrap; }
.ch { opacity: 0; transition: opacity 0.14s ease-out; }
.note.on .ch { opacity: 1; }
.note.writing .ink-text::after { content: ""; display: inline-block; width: 2px; height: 1.05em; margin-left: 2px; vertical-align: -0.15em; background: var(--_pen); animation: nib 0.7s steps(2, jump-none) infinite; }
.note.done { animation: breathe 5.6s ease-in-out infinite; animation-delay: var(--ph, 0s); transform-origin: 0 50%; }
.tail { position: absolute; overflow: visible; fill: none; pointer-events: none; }
.tail.enter { left: -4px; top: -22px; width: 32px; height: 28px; }
.tail.elbow { left: 12px; top: 2px; width: 24px; height: 30px; }
.card:not(.wide) .tail.elbow { left: 4px; top: 0; height: 26px; }
.card.wide .tail.enter { display: none; }

/* 笔画：pathLength=1，用 stroke-dashoffset 从头画到尾；独立 --t/--d 避免切墨水被画笔延迟卡住 */
.pen {
  fill: none; stroke: var(--_pen); stroke-width: var(--_sw); stroke-linecap: round; stroke-linejoin: round; opacity: var(--_op);
  stroke-dasharray: 1 2; stroke-dashoffset: 1.1;
  transition: stroke-dashoffset var(--t, 0.6s) cubic-bezier(0.45, 0.05, 0.3, 1) var(--d, 0ms),
              stroke 0.28s ease-out 0ms,
              stroke-width 0.28s ease-out 0ms,
              opacity 0.28s ease-out 0ms;
}
.sg { opacity: 0; transition: opacity 0.18s ease-out; }
.sg.on { opacity: 1; }
.sg.on .pen, .note.on .pen { stroke-dashoffset: 0; }
.sg:not(.on) .pen, .note:not(.on) .pen { --d: 0ms; --t: 0.22s; }
.sg.done { animation: ink-breathe 4.8s ease-in-out infinite; }

.live { position: absolute; }

@keyframes nib { 0% { opacity: 1; } 100% { opacity: 0.1; } }
@keyframes breathe { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-1.5px) rotate(-0.5deg); } }
@keyframes ink-breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.74; } }

@media (hover: hover) and (pointer: fine) {
  .hl:hover { background-color: color-mix(in srgb, var(--_accent) 26%, transparent); }
  .card.folded .hl:hover { background-color: transparent; }
  .ink-btn:hover { color: var(--_ink); }
  .act:hover:not([disabled]) { background: var(--_bg2); }
  .act.ask:hover:not([disabled]) { background: color-mix(in srgb, var(--_accent) 86%, var(--_ink)); }
  .act[aria-pressed="true"]:hover { background: color-mix(in srgb, var(--_ink) 86%, var(--_bg)); }
}
@media (pointer: coarse) {
  .ink-btn { min-height: 40px; }
  .act { min-height: 44px; }
}
@media (max-width: 420px) {
  .page { padding-left: 36px; padding-right: 12px; }
  .ink-btn { padding: 0 8px 0 7px; gap: 5px; }
}
@media (prefers-reduced-motion: reduce) {
  .pen { --t: 0.01ms !important; --d: 0ms !important; transition-duration: 0.01ms !important; transition-delay: 0ms !important; }
  .ch, .thread, .slot { transition-delay: 0ms !important; transition-duration: 0.18s !important; }
  .card *, .card *::after { animation: none !important; }
}
:host([reduced-motion]) .pen { --t: 0.01ms !important; --d: 0ms !important; transition-duration: 0.01ms !important; transition-delay: 0ms !important; }
:host([reduced-motion]) .ch, :host([reduced-motion]) .thread, :host([reduced-motion]) .slot { transition-delay: 0ms !important; transition-duration: 0.18s !important; }
:host([reduced-motion]) .card *, :host([reduced-motion]) .card *::after { animation: none !important; }
`;

const SHELL = `
<style>${STYLE}</style>
<div class="card" data-ink="blue" data-paper="ruled">
  <div class="bar">
    <div class="inks" role="radiogroup"></div>
    <div class="acts">
      <button type="button" class="act ask"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 13.5l.7-3L11 2.7a1.4 1.4 0 0 1 2 2L5.2 12.5l-2.7 1z"/><path d="M9.6 4.1l2.3 2.3"/></svg><span class="lab"></span></button>
      <button type="button" class="act fold" aria-pressed="false"><span class="lab"></span></button>
    </div>
  </div>
  <p class="hint" aria-live="off"></p>
  <div class="sheet">
    <div class="holes" aria-hidden="true"></div>
    <div class="page"></div>
    <div class="margin"></div>
    <svg class="layer" aria-hidden="true" focusable="false"></svg>
  </div>
  <div class="sr live" role="status" aria-live="polite"></div>
</div>`;

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const f1 = (n) => Math.round(n * 10) / 10;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 手绘波浪下划线：半个波长一段二次曲线，振幅和倾斜带一点随机 */
function wavePath(x0, x1, y, rand) {
  const wl = 11 + rand() * 3;
  const amp = 1.5 + rand() * 0.8;
  const drift = (rand() - 0.5) * 2.4;
  const w = Math.max(6, x1 - x0);
  const n = Math.max(2, Math.round(w / wl));
  const step = w / n;
  let d = `M${f1(x0)} ${f1(y)}`;
  for (let i = 0; i < n; i++) {
    const sx = x0 + step * i;
    const dir = i % 2 ? 1 : -1;
    const a = amp * (0.8 + rand() * 0.5);
    const cy = y + drift * ((i + 0.5) / n) + dir * a * 2;
    d += ` Q${f1(sx + step / 2)} ${f1(cy)} ${f1(sx + step)} ${f1(y + drift * ((i + 1) / n))}`;
  }
  return d;
}

/** 弯箭头：从句尾沿行间空隙滑向页边，箭头指向批注 */
function arrowPaths(sx, sy, ex, ey) {
  const dx = Math.max(20, ex - sx);
  const dip = dx > 70 ? 6 : 4;
  const c1x = sx + dx * 0.38, c1y = sy + dip;
  const c2x = ex - Math.min(34, dx * 0.28), c2y = ey + (dx > 70 ? 10 : 5);
  const shaft = `M${f1(sx)} ${f1(sy)} C${f1(c1x)} ${f1(c1y)} ${f1(c2x)} ${f1(c2y)} ${f1(ex)} ${f1(ey)}`;
  const th = Math.atan2(ey - c2y, ex - c2x);
  const L = 9;
  const p = (s) => `${f1(ex + L * Math.cos(th + Math.PI + s))} ${f1(ey + L * Math.sin(th + Math.PI + s))}`;
  return { shaft, head: `M${p(0.5)} L${f1(ex)} ${f1(ey)} L${p(-0.5)}` };
}

function sanitizeContent(v) {
  if (!v || typeof v !== "object" || !Array.isArray(v.paras)) return null;
  const str = (x) => String(x ?? "");
  const paras = [];
  for (const para of v.paras) {
    if (!Array.isArray(para)) continue;
    const segs = [];
    for (const s of para) {
      if (typeof s === "string") segs.push(s);
      else if (s && typeof s === "object" && s.t) {
        segs.push({ t: str(s.t), n: str(s.n), f: Array.isArray(s.f) ? s.f.map(str).slice(0, 6) : [] });
      }
    }
    if (segs.length) paras.push(segs);
  }
  return paras.length ? { title: str(v.title), foot: str(v.foot), paras } : null;
}

class DpAiMarginHandwriting extends HTMLElement {
  static get observedAttributes() {
    return ["ink", "paper", "folded", "lang", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._raf = 0;
    this._until = 0;
    this._timers = new Set();
    this._items = [];
    this._cur = null;
    this._wide = null;
    this._data = null;
    this._busyUntil = 0;
  }

  /* ---------- 公开接口 ---------- */
  get ink() { const v = this.getAttribute("ink"); return INKS.includes(v) ? v : "blue"; }
  set ink(v) { this.setAttribute("ink", String(v)); }
  get paper() { const v = this.getAttribute("paper"); return PAPERS.includes(v) ? v : "ruled"; }
  set paper(v) { this.setAttribute("paper", String(v)); }
  get folded() { return this.hasAttribute("folded"); }
  set folded(v) { this.toggleAttribute("folded", !!v); }
  get data() { return this._data; }
  set data(v) {
    this._data = sanitizeContent(v);
    if (this._built) this._renderContent();
  }
  reveal(ref) { const it = this._find(ref); if (it && !it.on && !this.folded) this._activate(it); }
  hide(ref) { const it = this._find(ref); if (it && it.on) this._retract(it); }
  askFollowUp() { this._askFollow(); }
  fold(v = true) { this.folded = v; }
  reset() { if (this._built) this._renderContent(false); }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (this._ac) return;
    if (!this._built) {
      this.shadowRoot.innerHTML = SHELL;
      const q = (s) => this.shadowRoot.querySelector(s);
      this._card = q(".card");
      this._inks = q(".inks");
      this._ask = q(".ask");
      this._foldBtn = q(".fold");
      this._hint = q(".hint");
      this._sheet = q(".sheet");
      this._page = q(".page");
      this._margin = q(".margin");
      this._layer = q(".layer");
      this._live = q(".live");
      this._built = true;
      this._renderContent(true);
    }
    this._ac = new AbortController();
    this._bind(this._ac.signal);
    this._ro = new ResizeObserver(() => this._kick(0));
    this._ro.observe(this);
    this._ro.observe(this._sheet);
    this._applyCard();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (this._ac) this._kick(0); });
    }
    this._settle();
    this._kick(0);
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._until = 0;
    this._clearTimers();
    this._busyUntil = 0;
    this._settle();
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._built || oldV === newV) return;
    if (name === "lang") this._renderContent(true);
    else if (name === "ink") { this._applyCard(); this.dispatchEvent(new CustomEvent("dp-ink-change", { detail: { ink: this.ink }, bubbles: true, composed: true })); }
    else if (name === "paper") this._applyCard();
    else if (name === "folded") this._applyFold(true);
  }

  /* ---------- 工具 ---------- */
  _lang() { const v = this.getAttribute("lang"); return Object.hasOwn(I18N, v) ? v : "zh"; }
  _t() { return I18N[this._lang()]; }
  _reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  _later(fn, ms) {
    const id = setTimeout(() => { this._timers.delete(id); fn(); }, Math.max(0, ms));
    this._timers.add(id);
    return id;
  }
  _clearTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
  }
  _say(msg) { if (this._live) this._live.textContent = msg; }
  _find(ref) {
    if (typeof ref === "number") return this._items[ref] || null;
    return this._items.find((i) => i.id === String(ref)) || null;
  }
  /** 卸载或重置时：把写到一半的笔迹直接收笔，避免重挂后停在半截 */
  _settle() {
    if (!this._built) return;
    for (const it of this._items) {
      if (!it.on) continue;
      for (const p of it.g.querySelectorAll(".pen")) { p.style.setProperty("--d", "0ms"); p.style.setProperty("--t", "0ms"); }
      it.g.classList.add("on", "done");
      it.thread.classList.add("in");
      it.thread.style.transitionDelay = "";
      for (const n of it.notes) {
        n.classList.remove("writing");
        n._chars.forEach((c) => { c.style.transitionDelay = "0ms"; });
        for (const p of n._tails) { p.style.setProperty("--d", "0ms"); p.style.setProperty("--t", "0ms"); }
        n.classList.add("on", "done");
      }
    }
  }

  /* ---------- 事件 ---------- */
  _bind(signal) {
    const on = (t, type, fn, opt) => t.addEventListener(type, fn, { signal, ...opt });
    on(this._sheet, "click", (e) => {
      const hl = e.target.closest(".hl");
      if (!hl || this.folded) return;
      if (this._selRange()) return; // 选中文字时由 pointerup 处理
      const it = this._find(hl.dataset.id);
      if (it) this._toggle(it);
    });
    on(this._sheet, "keydown", (e) => {
      const hl = e.target.closest?.(".hl");
      if (hl && (e.key === "Enter" || e.key === " ") && !this.folded) {
        e.preventDefault();
        const it = this._find(hl.dataset.id);
        if (it) this._toggle(it);
      } else if (e.key === "Escape" && this._cur && this._cur.on) {
        this._retract(this._cur);
      }
    });
    on(this._page, "pointerup", () => {
      this._later(() => {
        if (this.folded) return;
        const r = this._selRange();
        if (!r) return;
        const it = this._items.find((i) => r.intersectsNode(i.span));
        if (it && !it.on) this._activate(it);
      }, 0);
    });
    on(this._inks, "click", (e) => {
      const b = e.target.closest(".ink-btn");
      if (b && Object.hasOwn({ blue: 1, red: 1, pencil: 1 }, b.dataset.ink)) this.ink = b.dataset.ink;
    });
    on(this._inks, "keydown", (e) => {
      const i = INKS.indexOf(this.ink);
      let n = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % INKS.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i + INKS.length - 1) % INKS.length;
      if (n < 0) return;
      e.preventDefault();
      this.ink = INKS[n];
      this._inks.querySelector(`[data-ink="${INKS[n]}"]`)?.focus();
    });
    on(this._ask, "click", () => this._askFollow());
    on(this._foldBtn, "click", () => { this.folded = !this.folded; });
  }

  _selRange() {
    try {
      const root = this.shadowRoot;
      if (typeof root.getSelection === "function") {
        const s = root.getSelection();
        return s && s.rangeCount && !s.isCollapsed ? s.getRangeAt(0) : null;
      }
      const s = document.getSelection();
      if (!s || s.isCollapsed || typeof s.getComposedRanges !== "function") return null;
      const [sr] = s.getComposedRanges({ shadowRoots: [root] });
      if (!sr || sr.collapsed) return null;
      const r = document.createRange();
      r.setStart(sr.startContainer, sr.startOffset);
      r.setEnd(sr.endContainer, sr.endOffset);
      return r;
    } catch {
      return null;
    }
  }

  /* ---------- 内容渲染 ---------- */
  _content() { return this._data || CONTENT[this._lang()]; }

  _renderContent(autoOpen = false) {
    this._clearTimers();
    this._items = [];
    this._cur = null;
    this._page.textContent = "";
    this._margin.textContent = "";
    this._layer.textContent = "";
    const c = this._content();
    this._page.append(el("h2", "title", c.title));
    let idx = 0;
    c.paras.forEach((segs, pi) => {
      const box = el("div", "para");
      const p = el("p");
      for (const s of segs) {
        if (typeof s === "string") { p.append(document.createTextNode(s)); continue; }
        const id = `s${idx}`;
        const span = el("span", "hl", s.t);
        span.dataset.id = id;
        span.setAttribute("role", "button");
        span.setAttribute("tabindex", "0");
        span.setAttribute("aria-pressed", "false");
        span.setAttribute("aria-roledescription", this._t().sentence);
        p.append(span);
        const thread = el("div", "thread");
        thread.hidden = true;
        const g = svgEl("g", { class: "sg" });
        this._layer.append(g);
        const item = { id, index: idx, para: pi, span, thread, g, text: s.t, noteText: s.n, pool: s.f || [], asked: 0, on: false, notes: [], ul: [], arrow: null, head: null, rects: [] };
        if (s.n) {
          const note = this._makeNote(s.n, "first");
          thread.append(note);
          item.notes.push(note);
        }
        this._items.push(item);
        idx++;
      }
      box.append(p);
      const slot = el("div", "slot");
      slot.dataset.dpClipOk = "1";
      box.append(slot);
      this._page.append(box);
    });
    this._page.append(el("div", "foot", c.foot));
    this._wide = null;
    this._applyLabels();
    this._applyFold(false);
    this._syncUi();
    this._kick(0);
    if (autoOpen && !this.folded && this.hasAttribute("open")) {
      const raw = (this.getAttribute("open") || "").trim();
      const refs = raw ? raw.split(",").map((s) => s.trim()).filter(Boolean) : ["0"];
      this._later(() => {
        if (!this._ac || this.folded) return;
        for (const r of refs) {
          const idxNum = Number(r);
          const it = Number.isInteger(idxNum) ? this._find(idxNum) : this._find(r);
          if (it && !it.on) this._activate(it);
        }
      }, 120);
    }
  }

  _makeNote(text, kind) {
    const t = this._t();
    const n = el("div", `note ${kind}`);
    n.setAttribute("role", "note");
    n.setAttribute("aria-label", kind === "follow" ? t.followLabel : t.noteLabel);
    const r = rng(text);
    n.style.setProperty("--ph", `${-(r() * 5).toFixed(2)}s`);
    n.append(el("span", "sr", text));
    const vis = el("span", "ink-text");
    vis.setAttribute("aria-hidden", "true");
    n._chars = [];
    n._offs = [];
    let acc = 0;
    for (const ch of [...text]) {
      const s = el("span", "ch", ch);
      vis.append(s);
      n._chars.push(s);
      n._offs.push(acc);
      // 呼吸节奏：字与字之间略有快慢，标点后停一口气
      acc += 44 + r() * 26;
      if (/[，。、；：！？,.;:!?]/.test(ch)) acc += 170;
      else if (ch === " ") acc += 30;
    }
    n._total = acc;
    n.append(vis);
    n._tails = [];
    if (kind === "follow") {
      const s = svgEl("svg", { class: "tail elbow", viewBox: "0 0 24 30", "aria-hidden": "true", focusable: "false" });
      s.append(svgEl("path", { class: "pen", pathLength: "1", d: "M5 3 C4 14 8 21 18 21" }), svgEl("path", { class: "pen", pathLength: "1", d: "M13 15.5 L19 21 L12.5 25.5" }));
      n.prepend(s);
      n._tails.push(...s.querySelectorAll(".pen"));
    } else {
      const s = svgEl("svg", { class: "tail enter", viewBox: "0 0 32 28", "aria-hidden": "true", focusable: "false" });
      s.append(svgEl("path", { class: "pen", pathLength: "1", d: "M4 2 C6 13 15 20 27 22" }), svgEl("path", { class: "pen", pathLength: "1", d: "M20 17 L27.5 22 L19.5 26" }));
      n.prepend(s);
      n._tails.push(...s.querySelectorAll(".pen"));
    }
    return n;
  }

  /* ---------- 状态同步 ---------- */
  _applyCard() {
    this._card.dataset.ink = this.ink;
    this._card.dataset.paper = this.paper;
    for (const b of this._inks.children) {
      const v = b.dataset.ink === this.ink;
      b.setAttribute("aria-checked", String(v));
      b.tabIndex = v ? 0 : -1;
    }
  }

  _applyLabels() {
    const t = this._t();
    this._inks.setAttribute("aria-label", t.ink);
    this._inks.textContent = "";
    for (const k of INKS) {
      const b = el("button", "ink-btn");
      b.type = "button";
      b.dataset.ink = k;
      b.setAttribute("role", "radio");
      b.append(el("i", "dot"), el("span", "lab", t.inks[k]));
      this._inks.append(b);
    }
    this._applyCard();
  }

  _applyFold(announce) {
    const t = this._t();
    const fold = this.folded;
    const was = this._card.classList.contains("folded");
    this._card.classList.toggle("folded", fold);
    this._foldBtn.setAttribute("aria-pressed", String(fold));
    this._margin.toggleAttribute("inert", fold);
    this._margin.setAttribute("aria-hidden", String(fold));
    for (const it of this._items) {
      it.span.tabIndex = fold ? -1 : 0;
      it.span.setAttribute("aria-disabled", String(fold));
      if (fold) it.thread.setAttribute("aria-hidden", "true");
      else it.thread.removeAttribute("aria-hidden");
    }
    if (announce && was && !fold) {
      // 展开：已写过的批注重新一笔一笔画一遍
      this._card.classList.add("snap");
      for (const it of this._items) if (it.on) this._reset(it);
      void this._sheet.offsetWidth;
      this._card.classList.remove("snap");
      let extra = 260;
      this._items.filter((i) => i.on).forEach((it) => { extra += this._playIn(it, extra).end + 120; });
    }
    this._syncUi();
    this._kick(announce ? 460 : 0);
    if (announce) {
      this._say(fold ? t.folded : t.unfolded);
      this.dispatchEvent(new CustomEvent("dp-fold", { detail: { folded: fold }, bubbles: true, composed: true }));
    }
  }

  _syncUi() {
    const t = this._t();
    const fold = this.folded;
    const anyOn = this._items.some((i) => i.on);
    const remain = this._items.some((i) => i.asked < i.pool.length);
    this._ask.querySelector(".lab").textContent = remain ? t.ask : t.askDone;
    this._ask.disabled = fold || !remain;
    this._foldBtn.querySelector(".lab").textContent = fold ? t.foldOff : t.foldOn;
    this._hint.textContent = fold ? t.hintFold : anyOn ? t.hint1 : t.hint0;
  }

  /* ---------- 落笔 / 擦掉 ---------- */
  _toggle(it) { if (it.on) this._retract(it); else this._activate(it); }

  _activate(it) {
    if (it.on) return { base: 0, end: 0 };
    it.on = true;
    this._cur = it;
    it.thread.hidden = false;
    it.span.setAttribute("aria-pressed", "true");
    this._items.forEach((i) => i.span.classList.toggle("cur", i === it));
    this._layout();
    void this._sheet.offsetWidth;
    const r = this._playIn(it, 0);
    this._syncUi();
    this._kick(this._reduced() ? 60 : 700);
    if (it.notes[0]) {
      this._say(this._t().wrote + it.noteText);
      this.dispatchEvent(new CustomEvent("dp-annotate", { detail: { id: it.id, kind: "note", text: it.noteText }, bubbles: true, composed: true }));
    }
    return r;
  }

  /** 按顺序落笔：下划线 → 弯箭头 → 箭头头 → 批注文字 */
  _playIn(it, extra) {
    const red = this._reduced();
    const set = (p, delay, dur) => {
      p.style.setProperty("--d", `${red ? 0 : Math.round(delay)}ms`);
      p.style.setProperty("--t", `${red ? 0 : Math.round(dur)}ms`);
    };
    let t = extra;
    it.ul.forEach((p, i) => {
      const w = it.rects[i] ? it.rects[i].x1 - it.rects[i].x0 : 90;
      const d = clamp(w * 2.6, 300, 900);
      set(p, t, d);
      t += d * 0.86;
    });
    if (it.arrow) {
      set(it.arrow, t, 560);
      t += 470;
      set(it.head, t, 200);
      t += 170;
    }
    const base = t;
    it.g.classList.add("on");
    it.thread.classList.add("in");
    it.thread.style.transitionDelay = this._wide ? "" : `${red ? 0 : Math.max(0, Math.round(base - 320))}ms`;
    let cursor = base;
    it.notes.forEach((n) => { cursor = this._write(n, cursor) + 260; });
    const end = cursor - 260;
    this._later(() => { if (it.on) it.g.classList.add("done"); }, end + 120);
    return { base, end };
  }

  _write(note, base) {
    const red = this._reduced();
    note.classList.remove("done");
    const b = red ? 0 : base;
    note._chars.forEach((c, i) => { c.style.transitionDelay = `${red ? 0 : Math.round(b + note._offs[i])}ms`; });
    note._tails.forEach((p, i) => {
      p.style.setProperty("--d", `${red ? 0 : Math.max(0, Math.round(b - 360 + i * 240))}ms`);
      p.style.setProperty("--t", red ? "0ms" : i ? "200ms" : "420ms");
    });
    if (!red) note.classList.add("writing");
    void note.offsetWidth;
    note.classList.add("on");
    const end = b + (red ? 0 : note._total + 160);
    this._later(() => { note.classList.remove("writing"); note.classList.add("done"); }, end);
    return end;
  }

  _reset(it) {
    it.g.classList.remove("on", "done");
    it.thread.classList.remove("in");
    it.thread.style.transitionDelay = "";
    for (const n of it.notes) n.classList.remove("on", "writing", "done");
  }

  _retract(it) {
    if (!it.on) return;
    it.on = false;
    it.g.classList.remove("on", "done");
    it.thread.classList.remove("in");
    it.thread.style.transitionDelay = "";
    for (const n of it.notes) {
      n.classList.remove("on", "writing", "done");
      n._chars.forEach((c) => { c.style.transitionDelay = "0ms"; });
    }
    for (const n of it.notes.slice(1)) n.remove();
    it.notes = it.notes.slice(0, 1);
    it.asked = 0;
    it.span.setAttribute("aria-pressed", "false");
    it.span.classList.remove("cur");
    if (this._cur === it) this._cur = null;
    this._later(() => { if (!it.on) it.thread.hidden = true; this._kick(0); }, 320);
    this._syncUi();
    this._say(this._t().erased);
    this._kick(460);
  }

  /* ---------- 让助手追问一句 ---------- */
  _askFollow() {
    if (this.folded || performance.now() < this._busyUntil) return;
    const n = this._items.length;
    if (!n) return;
    const start = this._cur ? this._cur.index : 0;
    let target = null;
    for (let k = 0; k < n; k++) {
      const it = this._items[(start + k) % n];
      if (it.asked < it.pool.length) { target = it; break; }
    }
    if (!target) return;
    let lead = 0;
    if (!target.on) lead = this._activate(target).end + 260;
    const text = target.pool[target.asked++];
    const note = this._makeNote(text, "follow");
    target.thread.append(note);
    target.notes.push(note);
    this._cur = target;
    this._items.forEach((i) => i.span.classList.toggle("cur", i === target));
    this._layout();
    void this._sheet.offsetWidth;
    const end = this._write(note, lead);
    this._busyUntil = performance.now() + (this._reduced() ? 200 : end + 200);
    this._syncUi();
    this._kick(this._reduced() ? 60 : 600);
    this._say(this._t().followLabel + "：" + text);
    this.dispatchEvent(new CustomEvent("dp-annotate", { detail: { id: target.id, kind: "follow", text }, bubbles: true, composed: true }));
  }

  /* ---------- 版面 ---------- */
  _kick(ms) {
    if (!this._ac) return;
    this._until = Math.max(this._until, performance.now() + ms);
    if (this._raf) return;
    const tick = () => {
      this._raf = 0;
      if (!this._ac) return;
      this._layout();
      if (performance.now() < this._until) this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _place() {
    for (const it of this._items) {
      const box = this._page.querySelectorAll(".slot")[it.para];
      const target = this._wide ? this._margin : box;
      if (it.thread.parentNode !== target) target.append(it.thread);
    }
  }

  _layout() {
    if (!this._built || !this.isConnected || !this._sheet) return;
    const w = this.getBoundingClientRect().width;
    if (!w) return;
    const wide = w >= 600;
    if (wide !== this._wide) {
      this._wide = wide;
      this._card.classList.toggle("wide", wide);
      this._place();
    }
    const sr = this._sheet.getBoundingClientRect();
    const rangeAll = document.createRange();
    for (const it of this._items) {
      if (!it.on) continue;
      rangeAll.selectNodeContents(it.span);
      const lines = [];
      for (const x of rangeAll.getClientRects()) {
        if (x.width < 3 || x.height < 4) continue;
        const L = lines.find((l) => Math.abs(l.top - x.top) < 6);
        if (L) { L.left = Math.min(L.left, x.left); L.right = Math.max(L.right, x.right); }
        else lines.push({ left: x.left, right: x.right, top: x.top, bottom: x.bottom });
      }
      lines.sort((a, b) => a.top - b.top);
      it.rects = lines.map((l) => ({ x0: l.left - sr.left, x1: l.right - sr.left, top: l.top - sr.top, bottom: l.bottom - sr.top }));
    }
    if (this._wide) this._layoutMargin(sr);
    else this._layoutSlots();
    this._drawPaths(sr);
  }

  _layoutMargin(sr) {
    const mTop = this._margin.getBoundingClientRect().top - sr.top;
    const vis = this._items.filter((i) => i.on && i.rects.length).sort((a, b) => a.rects[0].top - b.rects[0].top);
    let floor = 0;
    for (const it of vis) {
      const want = Math.floor((it.rects[0].top + 8) / LINE) * LINE - mTop;
      const top = Math.max(want, floor, 0);
      it.thread.style.top = `${top}px`;
      floor = top + it.thread.offsetHeight;
    }
    this._margin.style.minHeight = floor ? `${floor}px` : "";
  }

  _layoutSlots() {
    const slots = this._page.querySelectorAll(".slot");
    slots.forEach((slot, pi) => {
      let h = 0;
      if (!this.folded) {
        for (const it of this._items) if (it.para === pi && it.on) h += it.thread.offsetHeight + 6;
      }
      const px = h ? Math.ceil(h / LINE) * LINE : 0;
      if (slot.style.height !== `${px}px`) slot.style.height = `${px}px`;
    });
    this._margin.style.minHeight = "";
  }

  _drawPaths(sr) {
    for (const it of this._items) {
      if (!it.on || !it.rects.length) continue;
      // 下划线：每一行一条
      while (it.ul.length < it.rects.length) {
        const p = svgEl("path", { class: "pen", pathLength: "1" });
        it.g.append(p);
        it.ul.push(p);
      }
      while (it.ul.length > it.rects.length) it.ul.pop().remove();
      it.rects.forEach((r, i) => it.ul[i].setAttribute("d", wavePath(r.x0, r.x1, r.bottom + 1, rng(it.id + i))));
      // 弯箭头：仅宽屏，多行时优先从最靠右那一行尾端起笔，避免横穿正文
      const first = it.notes[0];
      if (this._wide && first) {
        const nr = first.getBoundingClientRect();
        const last = it.rects[it.rects.length - 1];
        const anchor = it.rects.length > 1 && it.rects[0].x1 > last.x1 + 32 ? it.rects[0] : last;
        const sx = anchor.x1 + 3, sy = anchor.bottom + 2;
        const ex = nr.left - sr.left - 3, ey = nr.top - sr.top + 16;
        const a = arrowPaths(sx, sy, Math.max(ex, sx + 20), ey);
        if (!it.arrow) {
          it.arrow = svgEl("path", { class: "pen", pathLength: "1" });
          it.head = svgEl("path", { class: "pen", pathLength: "1" });
          it.g.append(it.arrow, it.head);
        }
        it.arrow.setAttribute("d", a.shaft);
        it.head.setAttribute("d", a.head);
      } else if (it.arrow) {
        it.arrow.remove();
        it.head.remove();
        it.arrow = it.head = null;
      }
    }
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, DpAiMarginHandwriting);
export { DpAiMarginHandwriting };
