/**
 * <dp-warm-craft-trinkets> — 温暖手绘书桌：五件小物件，各藏一个物理小彩蛋
 *
 * 灵感来自 X 收藏里对 Allo 网站（温暖精致的手绘桌面小物件与隐藏彩蛋）的印象；
 * 只取「桌面小物件 + 每件藏一个小动作」这个思路，图形、动效、文案全部原创自写，未复制任何源码或素材。
 *
 * 物件与彩蛋：
 *   黄铜台灯 —— 拉灯绳，局部暖光圈亮起 / 熄灭，整张桌子随之明暗
 *   发条计时器 —— 点一下加 10 秒，或转动钥匙设定时间；指针与钥匙一起倒着走，每秒一声「滴答」晃动，到点「叮」
 *   印泥印章 —— 按下印章，蘸印泥后在纸面盖出彩色徽记；点印泥盒换颜色
 *   咖啡杯 —— 轻碰杯子，升起几缕矢量热气
 *   折角便签本 —— 翻开右下角，读一句藏着的小寄语
 *
 * 所有物件都能拖动摆桌，「复位摆桌」一键归位。
 *
 * 属性：theme="dark" / reduced-motion / lamp（on|off，默认 on）/ ink（0-3，印泥初始颜色）/ notes（用 | 分隔的便签寄语）
 * 方法：reset()；属性：lampOn
 * 事件：dp-lamp、dp-timer、dp-stamp、dp-steam、dp-note、dp-move、dp-reset
 */

const TAG = "dp-warm-craft-trinkets";

const DEFAULT_NOTES = [
  "慢一点，东西会自己落位",
  "桌面乱一点，手感才对",
  "台灯亮着，你就还在场",
  "先喝口热的，再继续",
  "折个角，当作今天的记号",
  "没做完的，明天也认得你",
];
const HINT = "翻开右下角 ↘";
const MAX_PRINTS = 14;
const ITEM_IDS = ["lamp", "note", "timer", "cup", "stamp"];
// 默认摆位：item 中心点占桌面宽高的比例
const LAYOUTS = {
  wide: { lamp: [0.13, 0.46], note: [0.33, 0.28], timer: [0.6, 0.3], cup: [0.86, 0.38], stamp: [0.52, 0.72] },
  narrow: { lamp: [0.25, 0.2], note: [0.74, 0.17], timer: [0.25, 0.52], cup: [0.74, 0.5], stamp: [0.5, 0.78] },
};
const NARROW_BELOW = 560;

function star(cx, cy, R, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * (Math.PI / 180);
    const rad = i % 2 === 0 ? R : r;
    pts.push((cx + Math.cos(a) * rad).toFixed(1) + " " + (cy + Math.sin(a) * rad).toFixed(1));
  }
  return "M" + pts.join("L") + "Z";
}
function ticks(cx, cy, r1, r2, n) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n * (Math.PI / 180);
    const s = Math.sin(a), c = -Math.cos(a);
    const long = i % 3 === 0;
    const rr1 = long ? r1 - 3 : r1;
    d += "M" + (cx + s * rr1).toFixed(1) + " " + (cy + c * rr1).toFixed(1) + "L" + (cx + s * r2).toFixed(1) + " " + (cy + c * r2).toFixed(1);
  }
  return d;
}
function leaves(n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    out += '<ellipse cx="32" cy="12" rx="3.2" ry="6.5" fill="currentColor" transform="rotate(' + ((360 / n) * i).toFixed(1) + ' 32 32)"/>';
  }
  return out;
}

// 五种徽记（全部原创矢量，用 currentColor 上色）
const BADGES = [
  '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="3.2"/><circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2 3"/><path d="' + star(32, 33, 14, 5.8) + '" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="6" width="52" height="52" rx="9" fill="none" stroke="currentColor" stroke-width="3.2"/><rect x="11" y="11" width="42" height="42" rx="5" fill="none" stroke="currentColor" stroke-width="1.2"/><text x="32" y="43" text-anchor="middle" font-size="29" font-weight="700" fill="currentColor" style="font-family:inherit">好</text></svg>',
  '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' + leaves(10) + '<path d="M32 42 C22 34 24 26 29 26 C31 26 32 28 32 29 C32 28 33 26 35 26 C40 26 42 34 32 42Z" fill="var(--_bg, #fff)"/></svg>',
  '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="3"/><path d="M40 14 A19 19 0 1 0 40 50 A15 15 0 1 1 40 14Z" fill="currentColor"/><circle cx="44" cy="24" r="2.4" fill="currentColor"/><circle cx="48" cy="35" r="1.6" fill="currentColor"/><circle cx="41" cy="44" r="1.8" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 L56 18 L56 46 L32 60 L8 46 L8 18Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M22 31 h20 v8 a8 8 0 0 1 -8 8 h-4 a8 8 0 0 1 -8 -8z" fill="currentColor"/><path d="M42 34 h3 a4 4 0 0 1 0 8 h-3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M28 27 c-2-3 2-4 0-8 M36 27 c-2-3 2-4 0-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
];

const STYLES = `
:host {
  display: block; width: 100%; max-width: 980px; min-width: 0;
  --_bg: var(--dp-surface, #faf3e6);
  --_bg2: var(--dp-surface-subtle, #efe3cd);
  --_ink: var(--dp-ink, #3a2c20);
  --_muted: var(--dp-muted, #8a7560);
  --_accent: var(--dp-accent, #c4622d);
  --_line: var(--dp-line, rgba(58, 44, 32, 0.18));
  --_radius: var(--dp-radius, 16px);
  --_paper: #fff6e4;
  --_note: #f6e29a;
  --_note2: #fff1b8;
  --_notedark: #e4c874;
  --_cup: #fff8ea;
  --_brass: #dcaa4c;
  --_brass2: #b98a2e;
  --_coffee: #6a3f22;
  --_wood: #c99a5f;
  --_tray: #6b4f3a;
  --_dim: color-mix(in srgb, var(--_ink) 30%, transparent);
  --_dim2: color-mix(in srgb, var(--_ink) 14%, transparent);
  --_ik0: var(--_accent);
  --_ik1: #2f5d8a;
  --_ik2: #3f7d5a;
  --_ik3: #c9902d;
  --_grain: 0.4;
  color: var(--_ink);
  font-family: var(--dp-font, "Noto Serif SC", "Songti SC", Georgia, serif);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #2a221b);
  --_bg2: var(--dp-surface-subtle, #372c23);
  --_ink: var(--dp-ink, #f3e6d2);
  --_muted: var(--dp-muted, #b09c84);
  --_accent: var(--dp-accent, #e58a4e);
  --_line: var(--dp-line, rgba(243, 230, 210, 0.16));
  --_paper: #4a3b2c;
  --_note: #7a6634;
  --_note2: #8c7740;
  --_notedark: #5b4b25;
  --_cup: #5a4838;
  --_brass: #c1923c;
  --_brass2: #97711f;
  --_coffee: #3e2413;
  --_wood: #9c7442;
  --_tray: #4a3728;
  --_dim: color-mix(in srgb, #000 48%, transparent);
  --_dim2: color-mix(in srgb, #000 30%, transparent);
  --_ik1: #6aa0d4;
  --_ik2: #6cb78a;
  --_ik3: #e0b056;
  --_grain: 0.1;
}
* { box-sizing: border-box; }
.wrap { container-type: inline-size; width: 100%; }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 14px; margin-bottom: 10px; }
.hint { margin: 0; flex: 1 1 240px; font-size: 13px; line-height: 1.55; color: var(--_muted); }
.reset {
  display: inline-flex; align-items: center; gap: 6px; flex: none;
  min-height: 36px; padding: 0 14px 0 11px; border: 1px solid var(--_line); border-radius: 999px;
  background: var(--_bg2); color: var(--_ink); font: inherit; font-size: 13px; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1), transform 140ms cubic-bezier(0.23, 1, 0.32, 1), border-color 160ms cubic-bezier(0.23, 1, 0.32, 1);
}
.reset svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; transition: transform 320ms cubic-bezier(0.23, 1, 0.32, 1); }
.reset:active { transform: scale(0.96); }
.reset:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.reset.spin svg { transform: rotate(-360deg); }

.desk-stage {
  position: relative; width: 100%; height: 500px; border-radius: calc(var(--_radius) * 1.5);
  overflow: hidden;
  background-color: var(--_bg);
  background-image:
    linear-gradient(180deg, color-mix(in srgb, var(--_ink) 4%, transparent), transparent 22%, transparent 78%, color-mix(in srgb, var(--_ink) 7%, transparent));
  border: 1.5px solid var(--_line);
  box-shadow: inset 0 0 0 5px color-mix(in srgb, var(--_bg) 70%, transparent), 0 10px 30px -14px color-mix(in srgb, var(--_ink) 30%, transparent);
  isolation: isolate;
  user-select: none; -webkit-user-select: none;
  --lx: 13%; --ly: 50%;
}
@container (max-width: 559px) { .desk-stage { height: 600px; } }
.desk-stage::before {
  content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit; opacity: var(--_grain);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .18 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.mat {
  position: absolute; inset: 14px; z-index: 0; pointer-events: none; border-radius: var(--_radius);
  background-color: var(--_bg2); border: 1.5px dashed var(--_line);
}
.prints { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.items { position: absolute; inset: 0; z-index: 2; }
.print {
  position: absolute; width: clamp(54px, 9cqw, 84px); aspect-ratio: 1; translate: -50% -50%; rotate: var(--rot, 0deg);
  opacity: 0.88; mix-blend-mode: multiply; filter: url(#dp-grain);
  animation: thud 420ms cubic-bezier(0.2, 0.9, 0.3, 1) both;
}
:host([theme="dark"]) .print { mix-blend-mode: normal; opacity: 0.8; }
.print svg { display: block; width: 100%; height: 100%; overflow: visible; }
.print.out { opacity: 0; transition: opacity 300ms cubic-bezier(0.23, 1, 0.32, 1); animation: none; }
@keyframes thud { from { scale: 1.22; opacity: 0; } to { scale: 1; opacity: 0.88; } }

.item {
  position: absolute; left: calc(var(--x) * 100%); top: calc(var(--y) * 100%);
  width: var(--w); translate: -50% -50%; touch-action: none; cursor: grab; outline: none;
  transition: transform 220ms cubic-bezier(0.23, 1, 0.32, 1), filter 220ms cubic-bezier(0.23, 1, 0.32, 1);
  -webkit-tap-highlight-color: transparent;
}
.item.settling {
  transition: left 520ms cubic-bezier(0.23, 1, 0.32, 1), top 520ms cubic-bezier(0.23, 1, 0.32, 1), transform 220ms cubic-bezier(0.23, 1, 0.32, 1);
}
.item.lift { cursor: grabbing; transform: translateY(-6px) rotate(-1.4deg); filter: drop-shadow(0 12px 8px color-mix(in srgb, var(--_ink) 24%, transparent)); transition: none; }
.item:focus-visible::after {
  content: ""; position: absolute; inset: -6px; border: 2px dashed var(--_accent); border-radius: 14px; pointer-events: none;
}
.item[data-id="lamp"] { --w: clamp(100px, 15cqw, 140px); aspect-ratio: 120 / 150; }
.item[data-id="note"] { --w: clamp(100px, 15cqw, 140px); aspect-ratio: 1; }
.item[data-id="timer"] { --w: clamp(100px, 15cqw, 140px); aspect-ratio: 120 / 130; }
.item[data-id="cup"] { --w: clamp(100px, 15cqw, 140px); aspect-ratio: 120 / 170; }
.item[data-id="stamp"] { --w: clamp(100px, 15cqw, 140px); aspect-ratio: 120 / 140; }
.art { position: absolute; inset: 0; display: block; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.o { stroke: var(--_ink); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; }
.ln { fill: none; stroke: var(--_ink); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.soft { opacity: 0.4; stroke-width: 1.7; }
.shd { fill: var(--_ink); opacity: 0.14; }
.brass { fill: var(--_brass); }
.brass2 { fill: var(--_brass2); }
.acc { fill: var(--_accent); }
.paper { fill: var(--_paper); }
.cupf { fill: var(--_cup); }
.cof { fill: var(--_coffee); }
.wood { fill: var(--_wood); }
.tray { fill: var(--_tray); }
.padf { fill: var(--_pad); }

.hot {
  position: absolute; z-index: 3; display: block; margin: 0; padding: 0; border: 0; border-radius: 10px;
  background: transparent; color: inherit; font: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1);
}
.hot:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.hot::before { content: ""; position: absolute; inset: -8px -12px; }
.hot svg { display: block; width: 100%; height: 100%; overflow: visible; pointer-events: none; }

/* 台灯 */
.cord { left: 61.5%; top: 45.3%; width: 10%; height: 26.7%; border-radius: 6px; z-index: 0; transition: transform 380ms cubic-bezier(0.3, 1.5, 0.5, 1); }
.cord.pulling { transition: none; }
.lamp-art { z-index: 1; }
.cord svg .line { stroke: var(--_ink); stroke-width: 1.6; stroke-linecap: round; fill: none; }
.cord svg .bead { fill: var(--_brass); stroke: var(--_ink); stroke-width: 1.8; }
.bulb { fill: #cdb994; transition: fill 260ms cubic-bezier(0.23, 1, 0.32, 1); }
.bulb-glow { fill: #ffd98a; opacity: 0; transition: opacity 320ms cubic-bezier(0.23, 1, 0.32, 1); }
.desk-stage[data-lamp="on"] .bulb { fill: #ffe596; }
.desk-stage[data-lamp="on"] .bulb-glow { opacity: 0.85; }
.dusk, .glow { position: absolute; inset: 0; z-index: 5; pointer-events: none; border-radius: inherit; transition: opacity 420ms cubic-bezier(0.23, 1, 0.32, 1); }
.dusk-flat { background: var(--_dim); opacity: 0; }
.dusk-pool { background: radial-gradient(ellipse 52% 72% at var(--lx) var(--ly), transparent 0, transparent 30%, var(--_dim2) 100%); opacity: 1; }
.glow {
  background: radial-gradient(ellipse 36% 52% at var(--lx) var(--ly), rgba(255, 204, 116, 0.5) 0, rgba(255, 204, 116, 0.22) 52%, rgba(255, 204, 116, 0) 100%);
  opacity: 1;
}
:host([theme="dark"]) .glow { mix-blend-mode: screen; }
.desk-stage[data-lamp="off"] .dusk-flat { opacity: 1; }
.desk-stage[data-lamp="off"] .dusk-pool, .desk-stage[data-lamp="off"] .glow { opacity: 0; }

/* 便签本 */
.note-under { z-index: 0; }
.note-under .n-back { fill: var(--_notedark); }
.note-sheet { z-index: 1; clip-path: polygon(0 0, 100% 0, 100% 74%, 74% 100%, 0 100%); transition: clip-path 360ms cubic-bezier(0.23, 1, 0.32, 1); }
.note-sheet .n-face { fill: var(--_note); }
.note-sheet .n-tape { fill: var(--_accent); opacity: 0.9; }
.note-flap {
  position: absolute; z-index: 2; right: 3%; bottom: 3%; width: 20%; aspect-ratio: 1; overflow: visible; pointer-events: none;
  transition: width 360ms cubic-bezier(0.23, 1, 0.32, 1);
}
.note-flap polygon { fill: var(--_note2); stroke: var(--_ink); stroke-width: 1.6px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.note-flap path { fill: none; stroke: var(--_ink); stroke-width: 1.2px; vector-effect: non-scaling-stroke; opacity: 0.3; stroke-linecap: round; }
.note.open .note-sheet { clip-path: polygon(0 0, 100% 0, 100% 46%, 46% 100%, 0 100%); }
.note.open .note-flap { width: 48%; }
.note-sparkle { fill: var(--_accent); opacity: 0; transition: opacity 260ms cubic-bezier(0.23, 1, 0.32, 1) 120ms; }
.note.open .note-sparkle { opacity: 0.9; }
.msg {
  position: absolute; z-index: 2; inset: 16% 10% 40% 12%; margin: 0; pointer-events: none;
  font-size: calc(var(--w) * 0.108); line-height: 1.42; font-weight: 600; color: var(--_ink); word-break: break-all;
  transition: opacity 160ms cubic-bezier(0.23, 1, 0.32, 1);
}
.msg.is-hint { color: color-mix(in srgb, var(--_ink) 68%, var(--_note)); font-weight: 500; }
.msg.fade { opacity: 0; }
.corner { z-index: 4; right: 3%; bottom: 3%; width: 22%; height: 22%; border-radius: 6px; transition: width 360ms cubic-bezier(0.23, 1, 0.32, 1), height 360ms cubic-bezier(0.23, 1, 0.32, 1), background-color 160ms cubic-bezier(0.23, 1, 0.32, 1); }
.note.open .corner { width: 50%; height: 50%; }

/* 计时器 */
.tbody { transform-box: fill-box; transform-origin: 50% 100%; transition: transform 90ms cubic-bezier(0.23, 1, 0.32, 1); }
.timer.t1 .tbody { transform: rotate(1.7deg); }
.timer.t2 .tbody { transform: rotate(-1.7deg); }
.timer.ring .tbody { animation: ring 1.3s cubic-bezier(0.36, 0.07, 0.19, 0.97) both; }
@keyframes ring {
  0%, 100% { transform: rotate(0); }
  10% { transform: rotate(-4deg); } 20% { transform: rotate(4deg); } 30% { transform: rotate(-3.6deg); }
  40% { transform: rotate(3.4deg); } 50% { transform: rotate(-2.4deg); } 60% { transform: rotate(2deg); }
  70% { transform: rotate(-1.2deg); } 80% { transform: rotate(0.8deg); }
}
.digits { font-family: inherit; font-size: 15px; font-weight: 700; fill: var(--_ink); font-variant-numeric: tabular-nums; letter-spacing: 0.02em; }
.key { left: 78.3%; top: 44.6%; width: 20%; height: 21.5%; border-radius: 50%; }
.key svg { transform-origin: 50% 50%; }
.key svg .kf { fill: var(--_brass); stroke: var(--_ink); stroke-width: 1.8; stroke-linejoin: round; }

/* 咖啡杯 */
.wisp { fill: none; stroke: var(--_muted); stroke-width: 3.2; stroke-linecap: round; stroke-dasharray: 34 66; stroke-dashoffset: 34; opacity: 0; animation: rise 3.4s cubic-bezier(0.3, 0.2, 0.4, 1) infinite; }
.wisp.b { animation-delay: 1.1s; animation-duration: 3.9s; }
.wisp.c { animation-delay: 0.5s; animation-duration: 3.1s; }
.wisp.d { animation-delay: 1.7s; animation-duration: 3.6s; }
.wisp.e { animation-delay: 2.3s; animation-duration: 3.3s; }
@keyframes rise {
  0% { stroke-dashoffset: 34; opacity: 0; }
  18% { opacity: 0.85; }
  70% { opacity: 0.6; }
  100% { stroke-dashoffset: -66; opacity: 0; }
}
.steam-idle { opacity: 0.34; transition: opacity 500ms cubic-bezier(0.23, 1, 0.32, 1); }
.steam-more { opacity: 0; transition: opacity 500ms cubic-bezier(0.23, 1, 0.32, 1); }
.cup.puff .steam-idle { opacity: 1; }
.cup.puff .steam-more { opacity: 1; }
.cupbody { transform-box: fill-box; transform-origin: 50% 100%; }
.cup.nudge .cupbody { animation: nudge 520ms cubic-bezier(0.3, 0.9, 0.4, 1) both; }
@keyframes nudge {
  0% { transform: rotate(0) translateX(0); } 25% { transform: rotate(-3.2deg) translateX(-2px); }
  55% { transform: rotate(2deg) translateX(1px); } 100% { transform: rotate(0) translateX(0); }
}
.ripple { fill: none; stroke: var(--_cup); stroke-width: 1.6; opacity: 0; transform-box: fill-box; transform-origin: 50% 50%; }
.cup.nudge .ripple { animation: ripple 720ms cubic-bezier(0.23, 1, 0.32, 1) both; }
@keyframes ripple { from { opacity: 0.8; scale: 0.5; } to { opacity: 0; scale: 1.08; } }
.cupbtn { left: 16%; top: 38%; width: 68%; height: 52%; border-radius: 16px; }

/* 印章 */
.sbody { transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1); }
.stamp.press .sbody { animation: dip 520ms cubic-bezier(0.3, 0.9, 0.4, 1) both; }
@keyframes dip {
  0% { transform: translateY(0); } 38% { transform: translateY(20px); } 50% { transform: translateY(20px); } 100% { transform: translateY(0); }
}
.stampbtn { left: 26%; top: 2%; width: 48%; height: 60%; border-radius: 14px; }
.padbtn { left: 7%; top: 69%; width: 86%; height: 27%; border-radius: 10px; }
.desk-stage[data-ink="0"] { --_pad: var(--_ik0); }
.desk-stage[data-ink="1"] { --_pad: var(--_ik1); }
.desk-stage[data-ink="2"] { --_pad: var(--_ik2); }
.desk-stage[data-ink="3"] { --_pad: var(--_ik3); }
.padf { transition: fill 200ms cubic-bezier(0.23, 1, 0.32, 1); }

.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; clip-path: inset(50%); white-space: nowrap; }

@media (hover: hover) and (pointer: fine) {
  .reset:hover { background: color-mix(in srgb, var(--_accent) 12%, var(--_bg2)); border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line)); }
  .hot:hover { background: color-mix(in srgb, var(--_accent) 12%, transparent); }
  .item:not(.lift):hover { transform: translateY(-2px); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition-duration: 0.001ms !important; }
  .wisp { stroke-dashoffset: 0; opacity: 0.6; }
  .steam-more .wisp, .steam-idle .wisp { stroke-dasharray: none; }
  .print { animation: none !important; }
}
:host([reduced-motion]) *, :host([reduced-motion]) *::before, :host([reduced-motion]) *::after { animation: none !important; transition-duration: 0.001ms !important; }
:host([reduced-motion]) .wisp { stroke-dasharray: none; stroke-dashoffset: 0; opacity: 0.6; }
:host([reduced-motion]) .print { animation: none !important; }
`;

const TEMPLATE = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <filter id="dp-wob" x="-6%" y="-6%" width="112%" height="112%">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="dp-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="t"/>
      <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.3" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/>
    </filter>
  </defs>
</svg>
<div class="wrap">
  <div class="bar">
    <p class="hint" id="hint">拉台灯绳、拧发条、盖章、碰杯子、翻便签角；按住物件空白处可以拖动摆桌。</p>
    <button class="reset" type="button" data-act="reset" aria-label="复位摆桌">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M3 2.6v3h3"/></svg>
      <span>复位摆桌</span>
    </button>
  </div>
  <div class="desk-stage" data-dp-clip-ok="1" data-lamp="on" data-ink="0" role="group" aria-label="手绘书桌：五件可拖动的桌面小物件">
    <div class="mat"></div>
    <div class="prints" aria-hidden="true"></div>
    <div class="items">

      <div class="item lamp" data-id="lamp" tabindex="0" role="group" aria-roledescription="可拖动摆件" aria-label="黄铜台灯">
        <button class="hot cord" type="button" data-hot="cord" aria-pressed="true" aria-label="台灯拉绳，点按或下拉切换灯光">
          <svg viewBox="0 0 12 40" aria-hidden="true"><line class="line" x1="6" y1="-24" x2="6" y2="24"/><circle class="bead" cx="6" cy="29" r="4.8"/></svg>
        </button>
        <svg class="art lamp-art" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
          <ellipse class="shd" cx="60" cy="141" rx="42" ry="6"/>
          <g filter="url(#dp-wob)">
            <path class="o brass2" d="M27 139 C27 125 43 119 60 119 C77 119 93 125 93 139 C80 144 40 144 27 139Z"/>
            <rect class="o brass" x="54.5" y="64" width="11" height="58" rx="5"/>
            <path class="o brass" d="M31 68 C29 42 45 21 60 21 C75 21 91 42 89 68 C78 72 42 72 31 68Z"/>
            <path class="ln soft" d="M42 46 C46 36 52 31 57 29"/>
            <path class="ln soft" d="M44 61 C55 65 65 65 76 61"/>
            <ellipse class="o bulb" cx="60" cy="74" rx="9" ry="5.5"/>
          </g>
          <ellipse class="bulb-glow" cx="60" cy="80" rx="32" ry="13"/>
        </svg>
      </div>

      <div class="item note" data-id="note" tabindex="0" role="group" aria-roledescription="可拖动摆件" aria-label="折角便签本">
        <svg class="art note-under" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <rect class="o n-back" x="3" y="3" width="94" height="94" rx="6"/>
          <path class="note-sparkle" d="M82 66 L84.4 73.6 L92 76 L84.4 78.4 L82 86 L79.6 78.4 L72 76 L79.6 73.6Z"/>
        </svg>
        <svg class="art note-sheet" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <rect x="6" y="7" width="94" height="93" rx="6" fill="var(--_ink)" opacity="0.14"/>
          <g filter="url(#dp-wob)">
            <rect class="o n-face" x="3" y="3" width="94" height="94" rx="6"/>
            <rect class="o n-tape" x="33" y="1.5" width="34" height="9" rx="2" transform="rotate(-2 50 6)"/>
            <path class="ln soft" d="M12 38 H88 M12 52 H88 M12 66 H60"/>
          </g>
        </svg>
        <p class="msg is-hint" id="msg"></p>
        <svg class="note-flap" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><polygon points="0.2,0.2 9.8,0.2 0.2,9.8"/><path d="M2 2.4 L5.4 2.4 M2 4.2 L3.8 4.2"/></svg>
        <button class="hot corner" type="button" data-hot="corner" aria-expanded="false" aria-label="翻便签右下角，读一句小寄语"></button>
      </div>

      <div class="item timer" data-id="timer" tabindex="0" role="group" aria-roledescription="可拖动摆件" aria-label="发条计时器">
        <svg class="art" viewBox="0 0 120 130" aria-hidden="true" focusable="false">
          <ellipse class="shd" cx="52" cy="124" rx="38" ry="5.5"/>
          <g class="tbody">
            <g filter="url(#dp-wob)">
              <path class="o brass2" d="M26 106 L17 122 L30 121 L37 111Z"/>
              <path class="o brass2" d="M78 106 L87 122 L74 121 L67 111Z"/>
              <rect class="o brass" x="43" y="18" width="18" height="10" rx="4"/>
              <circle class="o acc" cx="52" cy="72" r="43"/>
              <circle class="o paper" cx="52" cy="72" r="33"/>
              <path class="ln" d="@TICKS@"/>
            </g>
            <g id="hand"><path class="ln" d="M52 72 L52 46" stroke-width="3"/><path class="ln" d="M52 46 L49 51 M52 46 L55 51" stroke-width="2"/></g>
            <circle class="o brass" cx="52" cy="72" r="4.2"/>
            <text class="digits" id="digits" x="52" y="98" text-anchor="middle">0:00</text>
          </g>
        </svg>
        <button class="hot key" type="button" data-hot="key" aria-label="发条钥匙：点按加十秒，拖动转动设定时间，方向键微调">
          <svg id="keysvg" viewBox="0 0 24 28" aria-hidden="true"><rect class="kf" x="0.8" y="11.4" width="9" height="5.2" rx="2"/><ellipse class="kf" cx="15" cy="6.4" rx="6" ry="5.2"/><ellipse class="kf" cx="15" cy="21.6" rx="6" ry="5.2"/><circle class="kf" cx="12" cy="14" r="3.4"/></svg>
        </button>
      </div>

      <div class="item cup" data-id="cup" tabindex="0" role="group" aria-roledescription="可拖动摆件" aria-label="咖啡杯">
        <svg class="art" viewBox="0 -40 120 170" aria-hidden="true" focusable="false">
          <ellipse class="shd" cx="60" cy="126" rx="48" ry="6"/>
          <g class="steam-idle">
            <path class="wisp a" pathLength="100" d="M50 58 C42 46 58 38 50 24 C44 12 56 2 50 -14"/>
            <path class="wisp b" pathLength="100" d="M64 58 C56 44 72 36 64 20 C58 8 70 -2 64 -24"/>
          </g>
          <g class="steam-more">
            <path class="wisp c" pathLength="100" d="M74 58 C68 46 82 38 74 26 C70 16 78 6 74 -8"/>
            <path class="wisp d" pathLength="100" d="M42 58 C36 48 48 42 42 30 C38 22 46 14 42 2"/>
            <path class="wisp e" pathLength="100" d="M57 58 C51 50 63 42 57 32 C53 24 61 16 57 4"/>
          </g>
          <g class="cupbody">
            <g filter="url(#dp-wob)">
              <ellipse class="o cupf" cx="60" cy="116" rx="50" ry="10"/>
              <path class="o cupf" d="M28 68 C27 98 40 118 60 118 C80 118 93 98 92 68Z"/>
              <path class="ln" d="M91 78 C110 74 112 102 89 102"/>
              <ellipse class="o cof" cx="60" cy="68" rx="32" ry="8"/>
              <path class="ln soft" d="M40 90 C44 102 50 108 56 110"/>
            </g>
            <ellipse class="ripple" cx="60" cy="68" rx="28" ry="6"/>
          </g>
        </svg>
        <button class="hot cupbtn" type="button" data-hot="cup" aria-label="咖啡杯：轻碰一下，升起热气"></button>
      </div>

      <div class="item stamp" data-id="stamp" tabindex="0" role="group" aria-roledescription="可拖动摆件" aria-label="印泥印章">
        <svg class="art" viewBox="0 0 120 140" aria-hidden="true" focusable="false">
          <ellipse class="shd" cx="60" cy="136" rx="50" ry="5"/>
          <g filter="url(#dp-wob)">
            <rect class="o tray" x="9" y="98" width="102" height="34" rx="9"/>
            <rect class="o padf" x="16" y="104" width="88" height="21" rx="6"/>
          </g>
          <g class="sbody">
            <g filter="url(#dp-wob)">
              <ellipse class="o acc" cx="60" cy="24" rx="16" ry="14"/>
              <path class="o wood" d="M50 36 L70 36 L73 66 L47 66Z"/>
              <rect class="o brass" x="41" y="64" width="38" height="8" rx="3"/>
              <rect class="o wood" x="37" y="72" width="46" height="10" rx="3"/>
              <rect class="padf" x="39" y="79.5" width="42" height="3.2" rx="1.6"/>
              <path class="ln soft" d="M55 42 L56 60"/>
            </g>
          </g>
        </svg>
        <button class="hot stampbtn" type="button" data-hot="stamp" aria-label="印章：按下蘸印泥，在纸面盖一枚徽记"></button>
        <button class="hot padbtn" type="button" data-hot="pad" aria-label="印泥盒：点一下换印泥颜色"></button>
      </div>

    </div>
    <div class="dusk dusk-flat"></div>
    <div class="dusk dusk-pool"></div>
    <div class="glow"></div>
  </div>
  <p class="sr" id="live" role="status" aria-live="polite"></p>
</div>
`;

const INK_NAMES = ["朱红", "靛蓝", "松绿", "赭黄"];

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function fmtTime(s) {
  const n = Math.ceil(Math.max(0, s) - 1e-6);
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}

class DpWarmCraftTrinkets extends HTMLElement {
  static get observedAttributes() { return ["theme", "reduced-motion", "lamp", "ink", "notes"]; }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._timeouts = new Set();
    this._tInt = 0;
    this._tLast = 0;
    this._placed = false;
    this._touched = false;
    this._layoutKey = "";
    this._z = 10;
    this._pos = {};
    this._drag = null;
    this._cord = null;
    this._keyDrag = null;
    this._suppressClick = "";
    this._lamp = true;
    this._ink = 0;
    this._badge = 0;
    this._side = 1;
    this._tSec = 0;
    this._tRun = false;
    this._tDrag = false;
    this._ringing = false;
    this._tickFlip = false;
    this._notes = DEFAULT_NOTES.slice();
    this._noteIdx = -1;
    this._noteOpen = false;
    this._puffT = 0;
    this._nudgeT = 0;
    this._pressT = 0;
    this._ringT = 0;
    this._spinT = 0;
  }

  get lampOn() { return this._lamp; }
  set lampOn(v) {
    this._lamp = !!v;
    if (this._built) this._setLamp(this._lamp, false);
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
      this._readAttrs();
    }
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    this._bind(this._ac.signal);
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    if (typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver(() => this._onResize());
      this._ro.observe(this.$desk);
    }
    this._onResize();
    if (this._tRun) this._startTimerLoop();
  }

  disconnectedCallback() {
    if (this._ac) { this._ac.abort(); this._ac = null; }
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    for (const id of this._timeouts) clearTimeout(id);
    this._timeouts.clear();
    this._puffT = 0; this._nudgeT = 0; this._pressT = 0; this._ringT = 0; this._spinT = 0;
    if (this._tInt) { clearInterval(this._tInt); this._tInt = 0; }
    // 取消进行中的拖拽 / 拉绳 / 转钥匙 / 响铃状态
    this._drag = null; this._cord = null; this._keyDrag = null; this._tDrag = false; this._ringing = false;
    if (this._built) {
      for (const it of Object.values(this.$it)) it.classList.remove("lift", "settling", "press", "puff", "nudge", "t1", "t2", "ring");
      this.$cord.classList.remove("pulling");
      this.$cord.style.transform = "";
      this._paintTimer();
    }
  }

  attributeChangedCallback(name, _old, val) {
    if (!this._built) return;
    if (name === "lamp") this._setLamp(val !== "off", false);
    else if (name === "ink") this._setInk(parseInt(val, 10) || 0);
    else if (name === "notes") this._parseNotes(val);
  }

  _readAttrs() {
    this._setLamp(this.getAttribute("lamp") !== "off", false);
    this._setInk(parseInt(this.getAttribute("ink"), 10) || 0);
    this._parseNotes(this.getAttribute("notes"));
    this._paintTimer();
    this._paintNote();
  }

  _later(fn, ms) {
    const id = setTimeout(() => { this._timeouts.delete(id); fn(); }, ms);
    this._timeouts.add(id);
    return id;
  }
  _cancel(id) {
    if (id) { clearTimeout(id); this._timeouts.delete(id); }
    return 0;
  }
  _say(text) { this.$live.textContent = text; }
  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail: detail || {}, bubbles: true, composed: true }));
  }

  /* ---------- 构建 ---------- */
  _build() {
    const style = document.createElement("style");
    style.textContent = STYLES;
    const tpl = document.createElement("template");
    tpl.innerHTML = TEMPLATE.replace("@TICKS@", ticks(52, 72, 30, 32.5, 12));
    this._root.append(style, tpl.content.cloneNode(true));
    const $ = (s) => this._root.querySelector(s);
    this.$desk = $(".desk-stage");
    this.$prints = $(".prints");
    this.$live = $("#live");
    this.$msg = $("#msg");
    this.$hand = $("#hand");
    this.$digits = $("#digits");
    this.$keysvg = $("#keysvg");
    this.$cord = $(".cord");
    this.$reset = $(".reset");
    this.$it = {};
    for (const id of ITEM_IDS) this.$it[id] = $('.item[data-id="' + id + '"]');
  }

  _bind(signal) {
    const r = this._root;
    r.addEventListener("pointerdown", (e) => this._onDown(e), { signal });
    r.addEventListener("pointermove", (e) => this._onMove(e), { signal });
    r.addEventListener("pointerup", (e) => this._onUp(e), { signal });
    r.addEventListener("pointercancel", (e) => this._onUp(e), { signal });
    r.addEventListener("lostpointercapture", (e) => this._onUp(e), { signal });
    r.addEventListener("click", (e) => this._onClick(e), { signal });
    r.addEventListener("keydown", (e) => this._onKey(e), { signal });
  }

  /* ---------- 布局 ---------- */
  _onResize() {
    const w = this.$desk.clientWidth;
    if (!w) return;
    const key = w < NARROW_BELOW ? "narrow" : "wide";
    if (!this._placed || (!this._touched && key !== this._layoutKey)) {
      this._layoutKey = key;
      for (const id of ITEM_IDS) this._pos[id] = LAYOUTS[key][id].slice();
      this._placed = true;
      this._paintPositions();
    } else {
      this._clampAll();
    }
  }
  _paintPositions() {
    for (const id of ITEM_IDS) {
      this.$it[id].style.setProperty("--x", String(this._pos[id][0]));
      this.$it[id].style.setProperty("--y", String(this._pos[id][1]));
    }
    this._syncLamp();
  }
  _clampAll() {
    const dw = this.$desk.clientWidth, dh = this.$desk.clientHeight;
    if (!dw || !dh) return;
    for (const id of ITEM_IDS) {
      const it = this.$it[id];
      const hx = it.offsetWidth / 2 / dw, hy = it.offsetHeight / 2 / dh;
      this._pos[id][0] = clamp(this._pos[id][0], hx, 1 - hx);
      this._pos[id][1] = clamp(this._pos[id][1], hy, 1 - hy);
    }
    this._paintPositions();
  }
  _syncLamp() {
    const p = this._pos.lamp;
    if (!p) return;
    this.$desk.style.setProperty("--lx", (p[0] * 100).toFixed(2) + "%");
    this.$desk.style.setProperty("--ly", (p[1] * 100 + 6).toFixed(2) + "%");
  }

  /* ---------- 指针 ---------- */
  _onDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const hot = e.target.closest ? e.target.closest("[data-hot]") : null;
    if (hot) {
      const kind = hot.dataset.hot;
      if (kind === "cord") this._startCord(e, hot);
      else if (kind === "key") this._startKey(e, hot);
      return;
    }
    const item = e.target.closest ? e.target.closest(".item") : null;
    if (item) this._startDrag(e, item);
  }
  _onMove(e) {
    if (this._drag && e.pointerId === this._drag.pid) this._moveDrag(e);
    else if (this._cord && e.pointerId === this._cord.pid) this._moveCord(e);
    else if (this._keyDrag && e.pointerId === this._keyDrag.pid) this._moveKey(e);
  }
  _onUp(e) {
    if (this._drag && e.pointerId === this._drag.pid) this._endDrag(e);
    else if (this._cord && e.pointerId === this._cord.pid) this._endCord(e);
    else if (this._keyDrag && e.pointerId === this._keyDrag.pid) this._endKey(e);
  }

  _startDrag(e, item) {
    const id = item.dataset.id;
    const d = this.$desk.getBoundingClientRect();
    if (!id || !Object.hasOwn(this._pos, id) || !d.width || !d.height) return;
    const p = this._pos[id];
    this._drag = {
      id, item, pid: e.pointerId, sx: e.clientX, sy: e.clientY, px: p[0], py: p[1],
      dw: d.width, dh: d.height, hw: item.offsetWidth / 2, hh: item.offsetHeight / 2, moved: false,
    };
    item.classList.remove("settling");
    item.classList.add("lift");
    item.style.zIndex = String(++this._z);
    try { item.setPointerCapture(e.pointerId); } catch (_) { /* 指针已结束 */ }
  }
  _moveDrag(e) {
    const g = this._drag;
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) > 3) g.moved = true;
    const nx = clamp(g.px + dx / g.dw, g.hw / g.dw, 1 - g.hw / g.dw);
    const ny = clamp(g.py + dy / g.dh, g.hh / g.dh, 1 - g.hh / g.dh);
    this._pos[g.id][0] = nx;
    this._pos[g.id][1] = ny;
    g.item.style.setProperty("--x", nx.toFixed(4));
    g.item.style.setProperty("--y", ny.toFixed(4));
    if (g.id === "lamp") this._syncLamp();
  }
  _endDrag() {
    const g = this._drag;
    this._drag = null;
    g.item.classList.remove("lift");
    try { g.item.releasePointerCapture(g.pid); } catch (_) { /* 已释放 */ }
    if (g.moved) {
      this._touched = true;
      this._emit("dp-move", { id: g.id, x: this._pos[g.id][0], y: this._pos[g.id][1] });
    }
  }

  _onKey(e) {
    const item = e.target;
    if (item && item.classList && item.classList.contains("item")) {
      const id = item.dataset.id;
      if (!id || !Object.hasOwn(this._pos, id)) return;
      const step = e.shiftKey ? 0.06 : 0.02;
      let dx = 0, dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;
      e.preventDefault();
      const dw = this.$desk.clientWidth, dh = this.$desk.clientHeight;
      if (!dw || !dh) return;
      const hx = item.offsetWidth / 2 / dw, hy = item.offsetHeight / 2 / dh;
      this._pos[id][0] = clamp(this._pos[id][0] + dx, hx, 1 - hx);
      this._pos[id][1] = clamp(this._pos[id][1] + dy, hy, 1 - hy);
      item.style.setProperty("--x", this._pos[id][0].toFixed(4));
      item.style.setProperty("--y", this._pos[id][1].toFixed(4));
      if (id === "lamp") this._syncLamp();
      this._touched = true;
      this._emit("dp-move", { id, x: this._pos[id][0], y: this._pos[id][1] });
      return;
    }
    const hot = e.target.closest ? e.target.closest('[data-hot="key"]') : null;
    if (hot) {
      let d = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") d = 5;
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") d = -5;
      else return;
      e.preventDefault();
      this._tSec = clamp(this._tSec + d, 0, 60);
      this._ringing = false;
      this._tRun = this._tSec > 0;
      if (this._tRun) this._startTimerLoop();
      this._paintTimer();
      this._say("发条剩余 " + Math.ceil(this._tSec) + " 秒");
    }
  }

  _onClick(e) {
    const t = e.target;
    const act = t.closest ? t.closest("[data-act]") : null;
    if (act && act.dataset.act === "reset") { this.reset(); return; }
    const hot = t.closest ? t.closest("[data-hot]") : null;
    if (!hot) return;
    const kind = hot.dataset.hot;
    if (this._suppressClick === kind) { this._suppressClick = ""; return; }
    if (kind === "cord") this._toggleLamp();
    else if (kind === "key") this._wind(10);
    else if (kind === "corner") this._flip();
    else if (kind === "cup") this._puff();
    else if (kind === "stamp") this._stamp();
    else if (kind === "pad") this._setInk(this._ink + 1, true);
  }

  /* ---------- 台灯 ---------- */
  _setLamp(on, announce) {
    this._lamp = on;
    this.$desk.dataset.lamp = on ? "on" : "off";
    this.$cord.setAttribute("aria-pressed", on ? "true" : "false");
    if (announce) {
      this._say(on ? "台灯亮了，桌面多了一圈暖光" : "台灯灭了，桌面暗下来");
      this._emit("dp-lamp", { on });
    }
  }
  _toggleLamp() { this._setLamp(!this._lamp, true); }
  _startCord(e, hot) {
    this._cord = { pid: e.pointerId, sy: e.clientY, dy: 0, hot };
    hot.classList.add("pulling");
    try { hot.setPointerCapture(e.pointerId); } catch (_) { /* 已结束 */ }
  }
  _moveCord(e) {
    const c = this._cord;
    const raw = Math.max(0, e.clientY - c.sy);
    // 越拉越紧：超过 20px 后按阻尼增长
    c.dy = raw <= 20 ? raw : 20 + (raw - 20) * 0.25;
    c.dy = Math.min(c.dy, 30);
    c.hot.style.transform = "translateY(" + c.dy.toFixed(1) + "px)";
  }
  _endCord() {
    const c = this._cord;
    this._cord = null;
    c.hot.classList.remove("pulling");
    c.hot.style.transform = "";
    try { c.hot.releasePointerCapture(c.pid); } catch (_) { /* 已释放 */ }
    if (c.dy >= 12) {
      this._suppressClick = "cord";
      this._later(() => { if (this._suppressClick === "cord") this._suppressClick = ""; }, 120);
      this._toggleLamp();
    }
  }

  /* ---------- 发条计时器 ---------- */
  _wind(sec) {
    this._ringing = false;
    this._ringT = this._cancel(this._ringT);
    this.$it.timer.classList.remove("ring");
    this._tSec = clamp(this._tSec + sec, 0, 60);
    this._tRun = this._tSec > 0;
    if (this._tRun) this._startTimerLoop();
    this._paintTimer();
    this._say("发条上紧了，剩余 " + Math.ceil(this._tSec) + " 秒");
    this._emit("dp-timer", { state: "start", seconds: this._tSec });
  }
  _startTimerLoop() {
    if (this._tInt) return;
    this._tLast = performance.now();
    this._tInt = setInterval(() => this._tStep(), 100);
  }
  _stopTimerLoop() {
    if (this._tInt) { clearInterval(this._tInt); this._tInt = 0; }
  }
  _tStep() {
    const now = performance.now();
    const dt = Math.min(1, (now - this._tLast) / 1000);
    this._tLast = now;
    if (this._tDrag || !this._tRun) return;
    const before = Math.ceil(this._tSec);
    this._tSec = Math.max(0, this._tSec - dt);
    if (Math.ceil(this._tSec) !== before && this._tSec > 0) this._tickSwing();
    if (this._tSec <= 0) this._finishTimer();
    this._paintTimer();
  }
  _tickSwing() {
    this._tickFlip = !this._tickFlip;
    const c = this.$it.timer.classList;
    c.toggle("t1", this._tickFlip);
    c.toggle("t2", !this._tickFlip);
  }
  _finishTimer() {
    this._tRun = false;
    this._stopTimerLoop();
    this._ringing = true;
    const c = this.$it.timer.classList;
    c.remove("t1", "t2");
    c.add("ring");
    this._ringT = this._cancel(this._ringT);
    this._ringT = this._later(() => {
      this._ringT = 0;
      this._ringing = false;
      this.$it.timer.classList.remove("ring");
      this._paintTimer();
    }, 1500);
    this._say("叮，发条计时结束");
    this._emit("dp-timer", { state: "done", seconds: 0 });
  }
  _paintTimer() {
    if (!this._built) return;
    const s = Math.max(0, this._tSec);
    const a = s * 6;
    this.$hand.setAttribute("transform", "rotate(" + a.toFixed(1) + " 52 72)");
    this.$digits.textContent = this._ringing ? "叮!" : fmtTime(s);
    if (!this._keyDrag) this.$keysvg.style.transform = "rotate(" + a.toFixed(1) + "deg)";
  }
  _startKey(e, hot) {
    const r = hot.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const ang = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
    this._keyDrag = { pid: e.pointerId, hot, cx, cy, last: ang, acc: 0, start: this._tSec, moved: false };
    this._tDrag = true;
    try { hot.setPointerCapture(e.pointerId); } catch (_) { /* 已结束 */ }
  }
  _moveKey(e) {
    const k = this._keyDrag;
    const ang = Math.atan2(e.clientY - k.cy, e.clientX - k.cx) * 180 / Math.PI;
    let d = ang - k.last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    k.last = ang;
    k.acc += d;
    if (Math.abs(k.acc) > 5) k.moved = true;
    if (!k.moved) return;
    this._ringing = false;
    this._tSec = clamp(k.start + k.acc / 6, 0, 60);
    this.$it.timer.classList.remove("ring");
    this._paintTimer();
    this.$keysvg.style.transform = "rotate(" + (this._tSec * 6).toFixed(1) + "deg)";
  }
  _endKey() {
    const k = this._keyDrag;
    this._keyDrag = null;
    this._tDrag = false;
    try { k.hot.releasePointerCapture(k.pid); } catch (_) { /* 已释放 */ }
    if (k.moved) {
      this._suppressClick = "key";
      this._later(() => { if (this._suppressClick === "key") this._suppressClick = ""; }, 120);
      this._tRun = this._tSec > 0;
      if (this._tRun) { this._startTimerLoop(); this._tLast = performance.now(); }
      this._paintTimer();
      this._say(this._tRun ? "发条上紧了，剩余 " + Math.ceil(this._tSec) + " 秒" : "发条回到零");
      this._emit("dp-timer", { state: this._tRun ? "start" : "reset", seconds: this._tSec });
    } else {
      this._paintTimer();
    }
  }

  /* ---------- 咖啡杯 ---------- */
  _puff() {
    const c = this.$it.cup.classList;
    c.remove("nudge");
    void this.$it.cup.offsetWidth; // 重启轻碰动画
    c.add("nudge", "puff");
    this._nudgeT = this._cancel(this._nudgeT);
    this._nudgeT = this._later(() => { this._nudgeT = 0; c.remove("nudge"); }, 760);
    this._puffT = this._cancel(this._puffT);
    this._puffT = this._later(() => { this._puffT = 0; c.remove("puff"); }, 5200);
    this._say("杯口升起几缕热气");
    this._emit("dp-steam", {});
  }

  /* ---------- 便签 ---------- */
  _parseNotes(val) {
    let list = DEFAULT_NOTES.slice();
    if (typeof val === "string" && val.trim()) {
      const parsed = val.split("|").map((s) => s.trim()).filter(Boolean).slice(0, 12);
      if (parsed.length) list = parsed;
    }
    this._notes = list;
    this._noteIdx = -1;
    this._noteOpen = false;
    this.$it.note.classList.remove("open");
    this._paintNote();
  }
  _paintNote() {
    if (!this._built) return;
    const open = this._noteOpen;
    this.$msg.classList.toggle("is-hint", !open);
    this.$msg.textContent = open ? this._notes[this._noteIdx] : HINT;
    const corner = this.$it.note.querySelector(".corner");
    corner.setAttribute("aria-expanded", open ? "true" : "false");
  }
  _flip() {
    const open = !this._noteOpen;
    this._noteOpen = open;
    if (open) this._noteIdx = (this._noteIdx + 1) % this._notes.length;
    this.$it.note.classList.toggle("open", open);
    this.$msg.classList.add("fade");
    this._later(() => { this._paintNote(); this.$msg.classList.remove("fade"); }, 150);
    this._say(open ? "便签角翻开：" + this._notes[this._noteIdx] : "便签角折回去了");
    this._emit("dp-note", { open, index: this._noteIdx });
  }

  /* ---------- 印章 ---------- */
  _setInk(i, announce) {
    this._ink = ((i % 4) + 4) % 4;
    this.$desk.dataset.ink = String(this._ink);
    if (announce) {
      this._say("印泥换成" + INK_NAMES[this._ink]);
      this._emit("dp-stamp", { ink: this._ink, printed: false });
    }
  }
  _stamp() {
    const c = this.$it.stamp.classList;
    c.remove("press");
    void this.$it.stamp.offsetWidth;
    c.add("press");
    this._pressT = this._cancel(this._pressT);
    this._pressT = this._later(() => { this._pressT = 0; c.remove("press"); }, 560);
    this._later(() => this._print(), 260);
  }
  _print() {
    const dr = this.$desk.getBoundingClientRect();
    const dw = dr.width, dh = dr.height;
    if (!dw || !dh) return;
    const it = this.$it.stamp;
    const bw = clamp(dw * 0.09, 54, 84);
    const p = this._pos.stamp;
    const cx = p[0] * dw, cy = p[1] * dh, hh = it.offsetHeight / 2;
    this._side = -this._side;
    let px = cx + this._side * (10 + Math.random() * 26);
    let py = cy + hh + bw / 2 + 4;
    if (py + bw / 2 > dh - 8) py = cy - hh - bw / 2 - 4;
    px = clamp(px, bw / 2 + 8, dw - bw / 2 - 8);
    py = clamp(py, bw / 2 + 8, dh - bw / 2 - 8);
    const el = document.createElement("div");
    el.className = "print";
    el.style.left = ((px / dw) * 100).toFixed(2) + "%";
    el.style.top = ((py / dh) * 100).toFixed(2) + "%";
    el.style.setProperty("--rot", (Math.random() * 28 - 14).toFixed(1) + "deg");
    el.style.color = "var(--_ik" + this._ink + ")";
    el.innerHTML = BADGES[this._badge % BADGES.length];
    this._badge++;
    this.$prints.appendChild(el);
    const live = [...this.$prints.children].filter((n) => !n.classList.contains("out"));
    for (let i = 0; i < live.length - MAX_PRINTS; i++) this._dropPrint(live[i]);
    this._say("盖出一枚" + INK_NAMES[this._ink] + "徽记");
    this._emit("dp-stamp", { ink: this._ink, printed: true, count: Math.min(live.length, MAX_PRINTS) });
  }
  _dropPrint(el) {
    if (!el || el.classList.contains("out")) return;
    el.classList.add("out");
    this._later(() => el.remove(), 320);
  }

  /* ---------- 公开演示方法 ---------- */
  toggleLamp() { if (this._built) this._toggleLamp(); }
  windTimer(sec = 10) { if (this._built) this._wind(Number(sec) || 10); }
  stamp() { if (this._built) this._stamp(); }
  puffSteam() { if (this._built) this._puff(); }
  flipNote() { if (this._built) this._flip(); }

  /* ---------- 复位 ---------- */
  reset() {
    if (!this._built) return;
    const dw = this.$desk.clientWidth;
    const key = dw && dw < NARROW_BELOW ? "narrow" : "wide";
    this._layoutKey = key;
    this._touched = false;
    for (const id of ITEM_IDS) {
      this._pos[id] = LAYOUTS[key][id].slice();
      const it = this.$it[id];
      it.classList.add("settling");
      it.style.zIndex = "";
      this._later(() => it.classList.remove("settling"), 560);
    }
    this._paintPositions();
    this._setLamp(this.getAttribute("lamp") !== "off", false);
    this._setInk(parseInt(this.getAttribute("ink"), 10) || 0);
    // 计时器归零
    this._tSec = 0; this._tRun = false; this._tDrag = false; this._ringing = false;
    this._stopTimerLoop();
    this._ringT = this._cancel(this._ringT);
    this.$it.timer.classList.remove("t1", "t2", "ring");
    this._paintTimer();
    // 杯子、便签、纸面
    this._puffT = this._cancel(this._puffT);
    this.$it.cup.classList.remove("puff", "nudge");
    this._noteOpen = false;
    this._noteIdx = -1;
    this.$it.note.classList.remove("open");
    this._paintNote();
    for (const el of Array.from(this.$prints.children)) this._dropPrint(el);
    this._badge = 0;
    // 复位图标转一圈
    this.$reset.classList.add("spin");
    this._spinT = this._cancel(this._spinT);
    this._spinT = this._later(() => { this._spinT = 0; this.$reset.classList.remove("spin"); }, 420);
    this._say("桌面已复位");
    this._emit("dp-reset", {});
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, DpWarmCraftTrinkets);
export { DpWarmCraftTrinkets };
