/**
 * <dp-handdrawn-calendar-card> — 手绘月历卡（暖纸、手写数字、盖印章、撕页）
 *
 * 视觉灵感来自 X 上一条 Little Letter 月历展示（https://x.com/i/status/2117795966032199885，无公开代码、无许可声明）。
 * 只取「暖纸 + 手写数字 + 印章」的整体印象，字形、印章、动效全部原创自绘，零依赖原生 Web Component。
 *
 * 属性：month（YYYY-MM）/ writing（hand|print）/ stamp（star|coffee|leaf|ring）/ lang（zh|en）/
 *       week-start（0|1）/ today（YYYY-MM-DD，缺省取本机日期）/ theme="dark" / reduced-motion
 * 属性对象：stamps（{ "YYYY-MM-DD": "star" ... }，可读可写）
 * 方法：next() prev() goto("YYYY-MM") stampDate(iso, type?, { animate }) clearMonth()
 * 事件：dp-stamp { date, stamp, removed }、dp-month { year, month }、dp-select { stamp }、dp-writing { writing }
 */

const STAMP_INK = { star: "vermilion", coffee: "indigo", leaf: "indigo", ring: "vermilion" };
const STAMP_KEYS = Object.keys(STAMP_INK);

const TXT = {
  zh: {
    week: ["日", "一", "二", "三", "四", "五", "六"],
    wlong: (i) => "星期" + ["日", "一", "二", "三", "四", "五", "六"][i],
    monthWord: () => "月",
    prev: "上个月", next: "下个月",
    stamps: { star: "星芒", coffee: "咖啡", leaf: "叶片", ring: "红圈" },
    trayLabel: "选一枚印章", modeLabel: "数字的笔迹",
    hand: "手写体", print: "印刷体",
    clear: "清空本月", count: (n) => "本月 " + n + " 枚",
    date: (m, d, w) => m + " 月 " + d + " 日，" + w,
    grid: (y, m) => y + " 年 " + m + " 月",
    stamped: (name, m, d) => "已在 " + m + " 月 " + d + " 日盖上「" + name + "」",
    lifted: (m, d) => "已揭掉 " + m + " 月 " + d + " 日的印章",
    moved: (y, m) => "现在是 " + y + " 年 " + m + " 月",
    picked: (name) => "已选「" + name + "」印章",
    cleared: "本月印章已清空",
    wrote: (w) => (w === "hand" ? "数字换成手写体" : "数字换成印刷体"),
  },
  en: {
    week: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    wlong: (i) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i],
    monthWord: (m) => ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1],
    prev: "Previous month", next: "Next month",
    stamps: { star: "Spark", coffee: "Coffee", leaf: "Leaf", ring: "Circle" },
    trayLabel: "Pick a stamp", modeLabel: "Numeral hand",
    hand: "Handwritten", print: "Printed",
    clear: "Clear month", count: (n) => n + (n === 1 ? " stamp" : " stamps") + " this month",
    date: (m, d, w) => w + ", month " + m + " day " + d,
    grid: (y, m) => y + "-" + String(m).padStart(2, "0"),
    stamped: (name, m, d) => name + " stamp on " + m + "/" + d,
    lifted: (m, d) => "Stamp lifted from " + m + "/" + d,
    moved: (y, m) => "Now showing " + y + "-" + String(m).padStart(2, "0"),
    picked: (name) => name + " stamp selected",
    cleared: "Stamps cleared for this month",
    wrote: (w) => (w === "hand" ? "Numerals set in handwriting" : "Numerals set in print"),
  },
};

/* ---------- 自绘数字字形：每个 10 × 14 单元，单笔描线 ---------- */
const HAND = [
  "M5.2 1.2 C2.6 .9 1.3 4 1.4 7.3 C1.5 10.6 2.6 13.2 5.1 12.9 C7.7 12.6 8.7 9.7 8.5 6.6 C8.3 3.6 7.2 1.3 4.6 1.5",
  "M2.4 4.4 C3.4 3.4 4.6 2.2 5.8 1 C5.9 4.8 5.6 9 5.7 13.1",
  "M1.9 3.8 C2.3 1.8 4 .8 5.6 1.1 C7.4 1.5 8.3 3 7.6 4.7 C6.6 7.2 3.6 9.6 1.5 12.6 C3.9 12.4 6.3 12.7 8.9 12.5",
  "M1.8 2.4 C3.4 .7 7.2 .7 7.9 3 C8.4 5 6 6.1 4.3 6.3 C6.6 6.3 8.9 7.6 8.5 10.2 C8 12.9 3.6 13.6 1.3 11.6",
  "M6.9 13 C7.1 9 6.8 4.6 6.9 .9 C5 4 3.2 6.6 1.2 9.2 C3.8 9.5 6.4 9.3 9 9.3",
  "M8 1.3 C6 1.2 4 1.5 2.4 1.4 C2.3 3.3 2 5 1.9 6.4 C3.8 5.2 7.3 5.5 8.3 8.2 C9.1 11.3 6 13.5 3.3 12.9 C2.4 12.7 1.7 12 1.3 11",
  "M7.4 1.6 C4.3 2.2 2 5.2 1.6 8.8 C1.3 11.6 3 13.2 5 12.9 C7.3 12.6 8.5 10.6 8.2 8.6 C7.9 6.6 6.2 5.8 4.7 6.2 C3.3 6.5 2.2 7.6 1.8 9.2",
  "M1.3 1.6 C3.6 1.2 6.2 1.4 8.7 1.1 C7 5.2 5.4 9 4.2 13.1 M3.3 7.2 C4.6 7 5.9 7 7 7",
  "M5.1 6.5 C2.9 6 1.9 4.8 2.1 3.4 C2.4 1.8 3.8 .9 5.2 1.1 C6.8 1.3 8 2.4 7.8 3.9 C7.6 5.3 6.3 6.1 5.1 6.5 C2.8 7.2 1.3 8.4 1.5 10.3 C1.7 12.1 3.2 13.1 5 13 C7 12.9 8.6 11.8 8.5 10 C8.4 8.3 7 7.2 5.1 6.5",
  "M8.2 5.3 C8 3.2 6.8 1.2 5 1.2 C3 1.2 1.7 2.8 1.8 4.6 C1.9 6.4 3.3 7.6 5.1 7.5 C6.9 7.4 8.2 6.2 8.3 4.4 C8.4 7.6 7 11.2 3.4 13",
];
const PRINT = [
  "M5 1 C2.2 1 1.5 4 1.5 7 C1.5 10 2.2 13 5 13 C7.8 13 8.5 10 8.5 7 C8.5 4 7.8 1 5 1 Z",
  "M2.2 3.6 L5.4 1 L5.4 13 M2.6 13 L8.2 13",
  "M1.8 4 C1.8 2.2 3.2 1 5 1 C6.8 1 8.2 2.2 8.2 4 C8.2 6 6.5 7.4 5 8.8 L1.8 13 L8.4 13",
  "M2 1.2 L8 1.2 L4.8 5.6 C7 5.6 8.6 6.9 8.6 9.2 C8.6 11.5 7 13 4.8 13 C3.2 13 2.2 12.4 1.5 11.4",
  "M7 13 L7 1 L1.2 9.3 L9 9.3",
  "M8.2 1.2 L2.6 1.2 L2.1 6.2 C3 5.5 4 5.2 5 5.2 C7.2 5.2 8.6 6.8 8.6 9 C8.6 11.3 7.2 13 5 13 C3.3 13 2.2 12.3 1.6 11.3",
  "M7.8 1.6 C4 2 1.6 5 1.6 9 C1.6 11.4 3 13 5 13 C7 13 8.4 11.4 8.4 9.2 C8.4 7.2 7 5.8 5 5.8 C3.2 5.8 2 6.9 1.7 8.6",
  "M1.3 1.2 L8.7 1.2 L4.2 13",
  "M5 6.6 C3 6.6 2 5.4 2 3.9 C2 2.3 3.2 1 5 1 C6.8 1 8 2.3 8 3.9 C8 5.4 7 6.6 5 6.6 C2.8 6.6 1.4 7.9 1.4 9.9 C1.4 11.8 2.9 13 5 13 C7.1 13 8.6 11.8 8.6 9.9 C8.6 7.9 7.2 6.6 5 6.6 Z",
  "M8.3 4.8 C8.3 2.6 7 1 5 1 C3 1 1.7 2.6 1.7 4.6 C1.7 6.6 3.1 8 5 8 C6.9 8 8.3 6.6 8.3 4.8 C8.3 9 7 12.2 3.6 13",
];
const ADV = 8.5;

/* ---------- 印章造型：以 (0,0) 为中心的 40 × 40 ---------- */
const STAMP_DEFS = `
<g id="sp-star">
  <path d="M0 -17 C1.2 -6 6 -1.4 17 0 C6 1.4 1.2 6 0 17 C-1.2 6 -6 1.4 -17 0 C-6 -1.4 -1.2 -6 0 -17 Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>
  <path d="M-10.5 -10 L-4.6 -4.4 M10.2 -10.4 L4.4 -4.6 M-10.2 10.2 L-4.4 4.6 M10.5 10 L4.6 4.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="13.5" cy="-14" r="1.7" fill="currentColor"/><circle cx="-14" cy="13" r="1.4" fill="currentColor"/>
</g>
<g id="sp-coffee">
  <path d="M-12 -3 H10 L8.6 9 Q8 14 3.5 14 H-5.5 Q-10.5 14 -11 9 Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M10.2 0 H13 Q17.5 0 17 5 Q16.5 9.5 9.2 9.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M-15 18 H16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M-5 -7 Q-8 -10.5 -5 -13.5 Q-2.6 -16 -5 -18.5 M3 -7 Q0 -10.5 3 -13.5 Q5.4 -16 3 -18.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
</g>
<g id="sp-leaf">
  <path d="M-11 11 C-15 -6 -2 -16 15 -15 C16 3 7 13 -11 11 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M-11 11 L-16.5 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M-8 8 C-3 3 3 -3 10 -9 M-3 3.6 L-3.6 -2.4 M2 -1.6 L0.4 -7.6 M1.6 -1.6 L8 0.8" fill="none" style="stroke: var(--vein, var(--hc-bg))" stroke-width="1.5" stroke-linecap="round"/>
</g>
<g id="sp-ring">
  <path d="M2 -16.5 C10 -17 17.5 -10 16.5 -1 C15.5 8.5 7 16.5 -2.5 16 C-12 15.5 -17.5 7.5 -16 -2 C-14.5 -11 -7 -16 3.5 -15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  <path d="M-11.5 -9.5 C-5 -13.5 3 -13.6 9 -10.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>
</g>`;

const FILTERS = `
<filter id="rough" x="-15%" y="-15%" width="130%" height="130%">
  <feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="4" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale=".55" xChannelSelector="R" yChannelSelector="G"/>
</filter>
${[3, 11, 27].map((seed, i) => `
<filter id="ink${i}" x="-15%" y="-15%" width="130%" height="130%">
  <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="${seed}" result="lo"/>
  <feDisplacementMap in="SourceGraphic" in2="lo" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="wob"/>
  <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="2" seed="${seed + 5}" result="hi"/>
  <feColorMatrix in="hi" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 0 0 0 -1.25" result="mask"/>
  <feComposite in="wob" in2="mask" operator="in"/>
</filter>`).join("")}`;

const TODAY_HAND = "M17 3 C27 2 33 8 32 15 C31 23 22 28 13 27 C5 26 1 19 3 12 C5 6 12 3 20 4";

const STYLES = `
:host {
  display: block; width: 100%; max-width: 400px; min-width: 0;
  --hc-bg: var(--dp-surface, #f8f1e3);
  --hc-wash: var(--dp-surface-subtle, #eadfc8);
  --hc-ink: var(--dp-ink, #3b2f25);
  --hc-muted: var(--dp-muted, #85745f);
  --hc-accent: var(--dp-accent, #c8432a);
  --hc-line: var(--dp-line, rgba(59, 47, 37, 0.2));
  --hc-radius: var(--dp-radius, 14px);
  --hc-font: var(--dp-font, "Songti SC", "Noto Serif SC", Georgia, serif);
  --hc-hand: var(--dp-font-hand, "Kaiti SC", "STKaiti", "KaiTi", "Bradley Hand", "Segoe Print", var(--hc-font));
  --hc-indigo: #2f4b8f;
  --hc-hi: rgba(255, 255, 255, 0.85);
  --hc-lo: rgba(59, 47, 37, 0.3);
  --hc-grain: 0.32;
  --hc-grain-blend: multiply;
  --hc-stamp-blend: multiply;
  color: var(--hc-ink);
  font-family: var(--hc-font);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --hc-bg: var(--dp-surface, #2b2620);
  --hc-wash: var(--dp-surface-subtle, #201c18);
  --hc-ink: var(--dp-ink, #f1e6d2);
  --hc-muted: var(--dp-muted, #a8997f);
  --hc-accent: var(--dp-accent, #e56b4e);
  --hc-line: var(--dp-line, rgba(241, 230, 210, 0.2));
  --hc-indigo: #8aa4e6;
  --hc-hi: rgba(255, 255, 255, 0.1);
  --hc-lo: rgba(0, 0, 0, 0.5);
  --hc-grain: 0.12;
  --hc-grain-blend: soft-light;
  --hc-stamp-blend: normal;
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:focus-visible { outline: 2px solid var(--hc-accent); outline-offset: 2px; }
.defs { position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none; }

.card {
  --sw: 1.7; --cap: round; --join: round; --hand: 1; --lab: var(--hc-hand);
  position: relative; isolation: isolate;
  background: var(--hc-wash); border-radius: var(--hc-radius);
  padding: 26px 12px 14px;
  box-shadow: 0 0 0 1px var(--hc-line), 0 1px 2px rgba(60, 40, 20, 0.08), 0 14px 30px -14px rgba(60, 40, 20, 0.28);
}
.card[data-writing="print"] { --sw: 1.15; --cap: butt; --join: miter; --hand: 0; --lab: var(--hc-font); }
.card::before {
  content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; border-radius: inherit;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .18  0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: var(--hc-grain); mix-blend-mode: var(--hc-grain-blend);
}
.rings { position: absolute; z-index: 2; left: 18px; right: 18px; top: 7px; display: flex; justify-content: space-between; pointer-events: none; }
.rings i { position: relative; width: 9px; height: 9px; border-radius: 50%; background: color-mix(in srgb, var(--hc-ink) 72%, var(--hc-wash)); box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.5), 0 1px 0 var(--hc-hi); }
.rings i::after { content: ""; position: absolute; left: 2.5px; top: -9px; width: 4px; height: 17px; border-radius: 3px; background: linear-gradient(90deg, color-mix(in srgb, var(--hc-muted) 70%, var(--hc-bg)), var(--hc-muted)); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); }

.book { position: relative; z-index: 1; display: grid; min-width: 0; }
.page {
  grid-area: 1 / 1; position: relative; z-index: 1; min-width: 0;
  background: var(--hc-bg); border-radius: calc(var(--hc-radius) - 4px);
  padding: 10px 8px 8px; transform-origin: 12% 0;
  box-shadow: 0 0 0 1px var(--hc-line), 0 1px 0 var(--hc-hi) inset;
}
.page::before { content: ""; position: absolute; left: 10px; right: 10px; top: 0; border-top: 1.5px dashed var(--hc-line); pointer-events: none; }
.page[data-old] { z-index: 3; pointer-events: none; }
.page.tear-off {
  clip-path: polygon(0 4px, 4% 0, 8% 4px, 12% 1px, 16% 5px, 20% 0, 25% 4px, 30% 1px, 35% 5px, 41% 0, 46% 4px, 52% 1px, 58% 5px, 63% 0, 69% 4px, 75% 1px, 80% 5px, 86% 0, 92% 4px, 96% 1px, 100% 4px, 100% 100%, 0 100%);
  animation: tear 560ms cubic-bezier(0.5, 0.05, 0.75, 0.4) forwards;
}
.page.drop-in { z-index: 4; animation: drop-in 520ms cubic-bezier(0.2, 0.8, 0.25, 1) both; }
.page.reveal { animation: reveal 520ms cubic-bezier(0.2, 0.8, 0.25, 1) both; }
@keyframes tear {
  0% { transform: none; opacity: 1; }
  22% { transform: rotate(-1.6deg) translateY(3px); opacity: 1; }
  100% { transform: translate(16%, -108%) rotate(9deg); opacity: 0; }
}
@keyframes drop-in {
  0% { transform: translate(-10%, -100%) rotate(-8deg); opacity: 0; }
  30% { opacity: 1; }
  72% { transform: translateY(3px) rotate(0.5deg); opacity: 1; }
  100% { transform: none; opacity: 1; }
}
@keyframes reveal { from { transform: scale(0.985); } to { transform: none; } }

.nav { position: absolute; z-index: 6; right: 4px; top: 6px; display: flex; gap: 0; }
.nav button { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; color: var(--hc-ink); transition: background-color 0.15s ease-out, transform 0.12s ease-out; }
.nav button:active { transform: scale(0.92); }
.nav svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

.ph { display: flex; align-items: flex-end; gap: 8px; padding: 6px 86px 6px 6px; min-height: 58px; }
.bm .num { --h: 40px; }
.mn { font-family: var(--lab); font-size: 20px; line-height: 1; padding-bottom: 3px; color: var(--hc-ink); }
.yr { margin-left: 2px; padding-bottom: 4px; color: var(--hc-muted); }
.yr .num { --h: 16px; }

.wk { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); text-align: center; padding: 4px 0 6px; font-family: var(--lab); font-size: 13px; color: var(--hc-muted); }
.wk .we { color: color-mix(in srgb, var(--hc-accent) 75%, var(--hc-muted)); }
.body { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.row { display: contents; }
.c { min-width: 0; min-height: 54px; position: relative; }
.lines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; fill: none; stroke-linecap: round; }
.lines .l1 { stroke: var(--hc-line); stroke-width: 1.4; }
.lines .l2 { stroke: var(--hc-line); stroke-width: 0.9; opacity: 0.7; }
.card[data-writing="print"] .lines .l1 { stroke-width: 1; stroke-linecap: butt; }

.day { position: relative; display: block; width: 100%; height: 100%; min-height: 54px; text-align: left; padding: 7px 0 0 8px; border-radius: 6px; z-index: 1; transition: background-color 0.15s ease-out; }
.day.thud { animation: thud 240ms cubic-bezier(0.3, 0.7, 0.3, 1); }
@keyframes thud { 0% { transform: none; } 35% { transform: scale(0.955) translateY(1px); } 100% { transform: none; } }
.day:focus-visible { outline: 2px dashed var(--hc-accent); outline-offset: -3px; }
.day.we .num { color: color-mix(in srgb, var(--hc-accent) 70%, var(--hc-ink)); }
.day .num { --h: 16px; }

.num {
  display: block; height: var(--h); width: calc(var(--h) * var(--r)); overflow: visible;
  fill: none; stroke: currentColor; stroke-width: var(--sw); stroke-linecap: var(--cap); stroke-linejoin: var(--join);
  transform-origin: 50% 60%;
  transform: rotate(calc(var(--rot, 0deg) * var(--hand))) translateY(calc(var(--dy, 0px) * var(--hand)));
}
.writing .num path { stroke-dasharray: 1 2; animation: write 520ms cubic-bezier(0.3, 0.6, 0.3, 1) both; animation-delay: calc(var(--i, 0) * 16ms); }
@keyframes write { from { stroke-dashoffset: 1.04; } to { stroke-dashoffset: 0; } }

.today { position: absolute; left: 1px; top: 1px; width: 36px; height: 32px; fill: none; stroke: color-mix(in srgb, var(--hc-ink) 62%, transparent); stroke-width: 1.3; stroke-linecap: round; pointer-events: none; overflow: visible; }

.st {
  position: absolute; left: 56%; top: 62%; width: min(84%, 50px); aspect-ratio: 1; translate: -50% -50%;
  transform: translate(var(--x, 0px), var(--y, 0px)) rotate(var(--r, 0deg));
  overflow: visible; pointer-events: none; mix-blend-mode: var(--hc-stamp-blend);
  --c: var(--hc-accent);
}
.st[data-t="coffee"], .st[data-t="leaf"] { --c: var(--hc-indigo); }
.st[data-t="ring"] { left: -3px; top: -4px; width: 38px; translate: none; }
.st .ink { color: var(--c); }
.st .dhi { color: var(--hc-hi); transform: translate(0.9px, 0.9px); --vein: transparent; }
.st .dlo { color: var(--hc-lo); transform: translate(-0.7px, -0.7px); --vein: transparent; }
.st.fresh { animation: press 360ms cubic-bezier(0.2, 0.9, 0.3, 1.15) both; }
.st.fresh .ink { animation: sink 520ms ease-out both; }
.st.fresh .dhi, .st.fresh .dlo { animation: dent 420ms ease-out 110ms both; }
.st.lift { animation: lift 200ms ease-out forwards; }
.st.ghost { opacity: 0.2; mix-blend-mode: normal; --vein: transparent; }
@keyframes press {
  0% { opacity: 0; transform: translate(var(--x, 0px), var(--y, 0px)) rotate(calc(var(--r, 0deg) - 7deg)) scale(1.5); }
  55% { opacity: 1; transform: translate(var(--x, 0px), var(--y, 0px)) rotate(var(--r, 0deg)) scale(0.92); }
  100% { opacity: 1; transform: translate(var(--x, 0px), var(--y, 0px)) rotate(var(--r, 0deg)) scale(1); }
}
@keyframes sink { from { opacity: 0.55; } to { opacity: 0.92; } }
@keyframes dent { from { opacity: 0; } to { opacity: 1; } }
@keyframes lift { to { opacity: 0; transform: translate(var(--x, 0px), calc(var(--y, 0px) - 6px)) rotate(var(--r, 0deg)) scale(1.12); } }
.rip { position: absolute; left: 56%; top: 62%; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; border: 1.5px solid var(--hc-muted); opacity: 0; pointer-events: none; animation: rip 480ms ease-out both; }
@keyframes rip { 0% { opacity: 0.45; transform: scale(0.5); } 100% { opacity: 0; transform: scale(1.7); } }

.foot { position: relative; z-index: 1; margin-top: 12px; }
.tray { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.sb {
  position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 6px 2px 5px;
  border: 1px solid var(--hc-line); border-radius: calc(var(--hc-radius) - 4px); background: var(--hc-bg);
  font-family: var(--lab); font-size: 12px; color: var(--hc-ink);
  transition: background-color 0.15s ease-out, border-color 0.15s ease-out, box-shadow 0.15s ease-out, transform 0.12s ease-out;
}
.sb:active { transform: scale(0.96); }
.sb svg { width: 30px; height: 30px; overflow: visible; color: var(--hc-accent); }
.sb[data-t="coffee"] svg, .sb[data-t="leaf"] svg { color: var(--hc-indigo); }
.sb[aria-checked="true"] { border-color: var(--sc); background: color-mix(in srgb, var(--sc) 11%, var(--hc-bg)); box-shadow: inset 0 0 0 1px var(--sc); }
.sb { --sc: var(--hc-accent); }
.sb[data-t="coffee"], .sb[data-t="leaf"] { --sc: var(--hc-indigo); }
.sb .n { position: absolute; top: 3px; right: 4px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px; background: var(--sc); color: var(--hc-bg); font-family: var(--hc-font); font-size: 10px; line-height: 16px; text-align: center; }
.sb .n:empty { display: none; }

.opts { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; justify-content: space-between; margin-top: 10px; }
.seg { display: inline-flex; padding: 2px; border-radius: 999px; background: var(--hc-bg); box-shadow: inset 0 0 0 1px var(--hc-line); }
.seg button { padding: 5px 12px; border-radius: 999px; font-family: var(--hc-font); font-size: 12px; color: var(--hc-muted); transition: background-color 0.15s ease-out, color 0.15s ease-out; }
.seg button[data-writing="hand"] { font-family: var(--hc-hand); font-size: 13px; }
.seg button[aria-checked="true"] { background: var(--hc-ink); color: var(--hc-bg); }
.meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--hc-muted); }
.meta button { padding: 4px 6px; border-radius: 6px; color: var(--hc-muted); text-decoration: underline dotted; text-underline-offset: 3px; transition: color 0.15s ease-out, background-color 0.15s ease-out; }
.meta button[disabled] { opacity: 0.4; cursor: default; }
.live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

@media (hover: hover) and (pointer: fine) {
  .day:hover { background: color-mix(in srgb, var(--hc-accent) 8%, transparent); }
  .nav button:hover { background: color-mix(in srgb, var(--hc-ink) 9%, transparent); }
  .sb:hover { background: color-mix(in srgb, var(--hc-ink) 6%, var(--hc-bg)); }
  .seg button[aria-checked="false"]:hover { color: var(--hc-ink); }
  .meta button:not([disabled]):hover { color: var(--hc-ink); background: color-mix(in srgb, var(--hc-ink) 8%, transparent); }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
:host([reduced-motion]) *, :host([reduced-motion]) *::before, :host([reduced-motion]) *::after { animation: none !important; transition: none !important; }
`;

/* ---------- 工具函数 ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pad = (n) => String(n).padStart(2, "0");
const hash = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const validISO = (s) => {
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1) return false;
  return d <= new Date(y, mo, 0).getDate();
};

function numSvg(str, hand, seed) {
  const set = hand ? HAND : PRINT;
  const n = str.length;
  const w = (n - 1) * ADV + 10;
  let paths = "";
  for (let i = 0; i < n; i++) {
    const d = set[+str[i]];
    paths += `<path pathLength="1" d="${d}" transform="translate(${(i * ADV).toFixed(1)} 0)"/>`;
  }
  const r = rng(hash(seed));
  const rot = ((r() - 0.5) * 6).toFixed(2);
  const dy = ((r() - 0.5) * 2).toFixed(2);
  return `<svg class="num" viewBox="0 0 ${w} 14" style="--r:${(w / 14).toFixed(4)};--rot:${rot}deg;--dy:${dy}px" aria-hidden="true"><g${hand ? ' filter="url(#rough)"' : ""}>${paths}</g></svg>`;
}

function stampSvg(type, rec, fresh, extra = "") {
  const id = "#sp-" + type;
  return `<svg class="st${fresh ? " fresh" : ""}${extra}" data-t="${type}" viewBox="-20 -20 40 40" style="--r:${rec.r.toFixed(1)}deg;--x:${rec.x.toFixed(1)}px;--y:${rec.y.toFixed(1)}px" aria-hidden="true"><use class="dhi" href="${id}"/><use class="dlo" href="${id}"/><g filter="url(#ink${rec.k})"><use class="ink" href="${id}"/></g></svg>`;
}

function wobble(rnd, x1, y1, x2, y2, amp) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (!amp) return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  const n = Math.max(2, Math.round(len / 34));
  const dx = (x2 - x1) / len, dy = (y2 - y1) / len;
  const sx = x1 - dx * (rnd() * 3 - 0.5), sy = y1 - dy * (rnd() * 3 - 0.5);
  const ex = x2 + dx * (rnd() * 3 - 0.5), ey = y2 + dy * (rnd() * 3 - 0.5);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = (rnd() - 0.5) * 2 * amp;
    pts.push([sx + (ex - sx) * t - dy * off, sy + (ey - sy) * t + dx * off]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return d + ` L${pts[n][0].toFixed(1)} ${pts[n][1].toFixed(1)}`;
}

class DpHanddrawnCalendarCard extends HTMLElement {
  static get observedAttributes() {
    return ["month", "writing", "stamp", "lang", "week-start", "today"];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._built = false;
    this._stamps = new Map();
    this._timers = new Set();
    this._raf = 0;
    this._ro = null;
    this._tearTimer = 0;
    this._writeTimer = 0;
    this._ym = null;
    this._focusDay = 0;
    this._wantFocus = 0;
    this._ghost = null;
  }

  /* ----- 属性与对外接口 ----- */
  get writing() { return this.getAttribute("writing") === "print" ? "print" : "hand"; }
  set writing(v) { this.setAttribute("writing", v === "print" ? "print" : "hand"); }
  get stamp() { const v = this.getAttribute("stamp"); return v && Object.hasOwn(STAMP_INK, v) ? v : "star"; }
  set stamp(v) { if (Object.hasOwn(STAMP_INK, v)) this.setAttribute("stamp", v); }
  get month() { return this._ym ? this._ym.y + "-" + pad(this._ym.m) : this.getAttribute("month") || ""; }
  set month(v) { this.setAttribute("month", String(v)); }
  get stamps() {
    const out = {};
    for (const [iso, rec] of this._stamps) out[iso] = rec.t;
    return out;
  }
  set stamps(obj) {
    this._stamps.clear();
    if (obj && typeof obj === "object") {
      for (const [iso, t] of Object.entries(obj)) {
        if (validISO(iso) && typeof t === "string" && Object.hasOwn(STAMP_INK, t)) this._stamps.set(iso, this._mkRec(t, iso));
      }
    }
    if (this._built && this.isConnected) { this._mountPage(); this._updateCounts(); }
  }

  next() { this._shift(1); }
  prev() { this._shift(-1); }
  goto(ym) { if (/^\d{4}-\d{1,2}$/.test(String(ym))) this.setAttribute("month", String(ym)); }
  stampDate(iso, type, opts = {}) {
    if (!validISO(iso)) return;
    const t = type && Object.hasOwn(STAMP_INK, type) ? type : this.stamp;
    const animate = opts.animate !== false;
    const [y, m] = iso.split("-").map(Number);
    if (!this._ym || this._ym.y !== y || this._ym.m !== m) this.setAttribute("month", y + "-" + pad(m));
    this._putStamp(iso, t, animate);
  }
  clearMonth() {
    if (!this._ym) return;
    const pre = this._ym.y + "-" + pad(this._ym.m) + "-";
    let any = false;
    for (const iso of [...this._stamps.keys()]) if (iso.startsWith(pre)) { this._stamps.delete(iso); any = true; }
    if (!any) return;
    this._mountPage();
    this._updateCounts();
    this._say(this._t().cleared);
    this._emit("dp-stamp", { date: null, stamp: null, removed: true });
  }

  /* ----- 生命周期 ----- */
  connectedCallback() {
    if (!this._built) this._build();
    if (this._ro) this._ro.disconnect();
    this._ym = this._parseYM(this.getAttribute("month"));
    this._ro = new ResizeObserver((entries) => { for (const e of entries) this._drawLines(e.target); });
    this._syncCard();
    this._renderChrome();
    this._focusDay = this._defaultFocus();
    this._mountPage();
    this._updateCounts();
  }

  disconnectedCallback() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    this._tearTimer = 0;
    this._writeTimer = 0;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    this._hideGhost();
    this._wantFocus = 0;
    if (this._book) this._book.textContent = "";
  }

  attributeChangedCallback(name, old, val) {
    if (!this._built || !this.isConnected || old === val) return;
    if (name === "month") {
      const ny = this._parseYM(val);
      const cur = this._ym;
      if (cur && ny.y === cur.y && ny.m === cur.m) return;
      const dir = !cur ? 0 : ny.y * 12 + ny.m > cur.y * 12 + cur.m ? 1 : -1;
      this._ym = ny;
      this._focusDay = Math.min(this._focusDay || 1, new Date(ny.y, ny.m, 0).getDate());
      this._show(dir);
      this._say(this._t().moved(ny.y, ny.m));
      this._emit("dp-month", { year: ny.y, month: ny.m });
    } else if (name === "writing") {
      this._syncCard();
      this._syncMode();
      this._restyle();
      this._say(this._t().wrote(this.writing));
      this._emit("dp-writing", { writing: this.writing });
    } else if (name === "stamp") {
      this._syncTray();
      this._hideGhost();
    } else if (name === "lang" || name === "week-start" || name === "today") {
      this._syncCard();
      this._renderChrome();
      this._focusDay = this._defaultFocus();
      this._mountPage();
      this._updateCounts();
    }
  }

  /* ----- 构建骨架（只执行一次，事件全部委托） ----- */
  _build() {
    const r = this._root;
    r.innerHTML = `<style>${STYLES}</style>
<svg class="defs" aria-hidden="true" focusable="false"><defs>${STAMP_DEFS}${FILTERS}</defs></svg>
<div class="card" part="card" data-writing="hand">
  <div class="rings" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div class="book" data-dp-clip-ok="1"></div>
  <div class="nav"><button type="button" class="pv"></button><button type="button" class="nx"></button></div>
  <div class="foot"></div>
  <div class="live" aria-live="polite"></div>
</div>`;
    this._card = r.querySelector(".card");
    this._book = r.querySelector(".book");
    this._foot = r.querySelector(".foot");
    this._live = r.querySelector(".live");
    this._pv = r.querySelector(".pv");
    this._nx = r.querySelector(".nx");
    this._pv.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.2 C10 6.4 7.6 8.2 6.2 10.1 C8 11.7 10.4 13.6 12.8 15.8"/></svg>';
    this._nx.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.2 C10 6.4 12.4 8.2 13.8 10.1 C12 11.7 9.6 13.6 7.2 15.8"/></svg>';
    this._ghost = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this._ghost.setAttribute("class", "st ghost");
    this._ghost.setAttribute("viewBox", "-20 -20 40 40");
    this._ghost.setAttribute("aria-hidden", "true");
    this._ghost.style.setProperty("--r", "-6deg");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    this._ghost.appendChild(use);
    this._ghostUse = use;

    this._pv.addEventListener("click", () => this.prev());
    this._nx.addEventListener("click", () => this.next());
    this._book.addEventListener("click", (e) => {
      const b = e.target.closest("button.day");
      if (!b || b.closest(".page[data-old]")) return;
      this._focusDay = +b.dataset.d;
      this._rove(b);
      this._stampBtn(b);
    });
    this._book.addEventListener("keydown", (e) => this._onKey(e));
    this._book.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const b = e.target.closest("button.day");
      if (b && !b.closest(".page[data-old]")) this._showGhost(b); else this._hideGhost();
    });
    this._book.addEventListener("pointerleave", () => this._hideGhost());
    this._book.addEventListener("focusin", (e) => {
      const b = e.target.closest("button.day");
      if (!b) return;
      this._focusDay = +b.dataset.d;
      if (b.matches(":focus-visible")) this._showGhost(b);
    });
    this._book.addEventListener("focusout", () => this._hideGhost());

    this._foot.addEventListener("click", (e) => {
      const s = e.target.closest("button[data-stamp]");
      if (s) { this._pick(s.dataset.stamp); return; }
      const w = e.target.closest("button[data-writing]");
      if (w) { this.writing = w.dataset.writing; return; }
      if (e.target.closest("button.clr")) this.clearMonth();
    });
    this._foot.addEventListener("keydown", (e) => {
      const btn = e.target.closest('button[role="radio"]');
      if (!btn) return;
      const group = [...btn.parentElement.querySelectorAll('button[role="radio"]')];
      const i = group.indexOf(btn);
      let j = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % group.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + group.length) % group.length;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = group.length - 1;
      if (j < 0) return;
      e.preventDefault();
      group[j].focus();
      group[j].click();
    });
    this._built = true;
  }

  /* ----- 状态读取 ----- */
  _lang() { return this.getAttribute("lang") === "en" ? "en" : "zh"; }
  _t() { return TXT[this._lang()]; }
  _ws() { return this.getAttribute("week-start") === "0" ? 0 : 1; }
  _reduced() { return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  _today() {
    const a = this.getAttribute("today");
    if (a && validISO(a)) { const [y, m, d] = a.split("-").map(Number); return { y, m, d }; }
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
  }
  _parseYM(s) {
    const m = /^(\d{4})-(\d{1,2})$/.exec(String(s || ""));
    if (m && +m[2] >= 1 && +m[2] <= 12) return { y: +m[1], m: +m[2] };
    const t = this._today();
    return { y: t.y, m: t.m };
  }
  _defaultFocus() {
    const t = this._today();
    const { y, m } = this._ym;
    return t.y === y && t.m === m ? t.d : 1;
  }
  _later(fn, ms) {
    const id = setTimeout(() => { this._timers.delete(id); fn(); }, ms);
    this._timers.add(id);
    return id;
  }
  _emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail })); }
  _say(text) { if (this._live) this._live.textContent = text; }
  _shift(delta) {
    const { y, m } = this._ym || this._parseYM(null);
    const t = y * 12 + (m - 1) + delta;
    this.setAttribute("month", Math.floor(t / 12) + "-" + pad((t % 12) + 1));
  }
  _mkRec(type, seedStr) {
    const r = rng(hash(seedStr + type));
    const ring = type === "ring";
    return { t: type, r: (r() - 0.5) * (ring ? 14 : 26), x: (r() - 0.5) * (ring ? 3 : 7), y: (r() - 0.5) * (ring ? 3 : 6), k: Math.floor(r() * 3) };
  }

  /* ----- 外壳与脚部 ----- */
  _syncCard() {
    this._card.setAttribute("data-writing", this.writing);
    this._card.setAttribute("lang", this._lang());
  }

  _renderChrome() {
    const L = this._t();
    this._pv.setAttribute("aria-label", L.prev);
    this._nx.setAttribute("aria-label", L.next);
    let tray = "";
    for (const k of STAMP_KEYS) {
      tray += `<button type="button" class="sb" role="radio" data-stamp="${k}" data-t="${k}" aria-checked="false" tabindex="-1" aria-label="${esc(L.stamps[k])}"><svg viewBox="-20 -20 40 40" aria-hidden="true"><use href="#sp-${k}"/></svg><span>${esc(L.stamps[k])}</span><span class="n" aria-hidden="true"></span></button>`;
    }
    this._foot.innerHTML = `<div class="tray" role="radiogroup" aria-label="${esc(L.trayLabel)}">${tray}</div>
<div class="opts">
  <div class="seg" role="radiogroup" aria-label="${esc(L.modeLabel)}">
    <button type="button" role="radio" data-writing="hand" aria-checked="false" tabindex="-1">${esc(L.hand)}</button>
    <button type="button" role="radio" data-writing="print" aria-checked="false" tabindex="-1">${esc(L.print)}</button>
  </div>
  <div class="meta"><span class="cnt"></span><button type="button" class="clr">${esc(L.clear)}</button></div>
</div>`;
    this._syncTray();
    this._syncMode();
  }

  _syncTray() {
    const cur = this.stamp;
    for (const b of this._foot.querySelectorAll(".sb")) {
      const on = b.dataset.stamp === cur;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    }
  }
  _syncMode() {
    const cur = this.writing;
    for (const b of this._foot.querySelectorAll(".seg button")) {
      const on = b.dataset.writing === cur;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    }
  }
  _pick(type) {
    if (!Object.hasOwn(STAMP_INK, type)) return;
    this.setAttribute("stamp", type);
    this._say(this._t().picked(this._t().stamps[type]));
    this._emit("dp-select", { stamp: type });
  }
  _updateCounts() {
    if (!this._ym || !this._foot) return;
    const pre = this._ym.y + "-" + pad(this._ym.m) + "-";
    const c = { star: 0, coffee: 0, leaf: 0, ring: 0 };
    for (const [iso, rec] of this._stamps) if (iso.startsWith(pre)) c[rec.t]++;
    let total = 0;
    for (const b of this._foot.querySelectorAll(".sb")) {
      const n = c[b.dataset.stamp] || 0;
      total += n;
      b.querySelector(".n").textContent = n ? String(n) : "";
    }
    const cnt = this._foot.querySelector(".cnt");
    if (cnt) cnt.textContent = this._t().count(total);
    const clr = this._foot.querySelector(".clr");
    if (clr) clr.disabled = total === 0;
  }

  /* ----- 页面 ----- */
  _makePage(y, m) {
    const L = this._t();
    const hand = this.writing === "hand";
    const ws = this._ws();
    const dim = new Date(y, m, 0).getDate();
    const off = (new Date(y, m - 1, 1).getDay() - ws + 7) % 7;
    const today = this._today();
    const focus = Math.min(Math.max(this._focusDay || 1, 1), dim);
    let head = "";
    for (let i = 0; i < 7; i++) {
      const wd = (i + ws) % 7;
      head += `<span role="columnheader"${wd === 0 || wd === 6 ? ' class="we"' : ""}>${esc(L.week[wd])}</span>`;
    }
    let rows = "";
    for (let r = 0; r < 6; r++) {
      let cells = "";
      for (let c = 0; c < 7; c++) {
        const d = r * 7 + c - off + 1;
        if (d < 1 || d > dim) { cells += '<div role="gridcell" class="c" aria-hidden="true"></div>'; continue; }
        const iso = y + "-" + pad(m) + "-" + pad(d);
        const wd = (c + ws) % 7;
        const rec = this._stamps.get(iso);
        const isToday = today.y === y && today.m === m && today.d === d;
        const label = L.date(m, d, L.wlong(wd)) + (rec ? "，" + L.stamps[rec.t] : "");
        cells += `<div role="gridcell" class="c"><button type="button" class="day${wd === 0 || wd === 6 ? " we" : ""}" data-d="${d}" data-iso="${iso}" tabindex="${d === focus ? 0 : -1}" aria-label="${esc(label)}" aria-pressed="${rec ? "true" : "false"}" style="--i:${r * 7 + c}"${isToday ? ' aria-current="date"' : ""}>${numSvg(String(d), hand, iso)}${isToday ? `<svg class="today" viewBox="0 0 34 30" aria-hidden="true">${hand ? `<path d="${TODAY_HAND}"/>` : '<ellipse cx="17" cy="15" rx="15" ry="12.5"/>'}</svg>` : ""}${rec ? stampSvg(rec.t, rec, false) : ""}</button></div>`;
      }
      rows += `<div role="row" class="row">${cells}</div>`;
    }
    const monthWord = L.monthWord(m);
    const html = `<section class="page"><header class="ph"><span class="bm">${numSvg(String(m), hand, "m" + m)}</span><span class="mn">${esc(monthWord)}</span><span class="yr">${numSvg(String(y), hand, "y" + y)}</span></header>
<div class="grid" role="grid" aria-label="${esc(L.grid(y, m))}"><div class="wk" role="row">${head}</div><div class="body" role="rowgroup" data-seed="${y}-${m}"><svg class="lines" aria-hidden="true"></svg>${rows}</div></div></section>`;
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    return tpl.content.firstElementChild;
  }

  _attachPage(page) {
    this._book.appendChild(page);
    const body = page.querySelector(".body");
    if (this._ro) this._ro.observe(body);
    this._drawLines(body);
  }

  _dropPage(page) {
    const body = page.querySelector(".body");
    if (this._ro && body) this._ro.unobserve(body);
    if (this._ghost && page.contains(this._ghost)) this._ghost.remove();
    page.remove();
  }

  _finishTear() {
    if (this._tearTimer) { clearTimeout(this._tearTimer); this._timers.delete(this._tearTimer); this._tearTimer = 0; }
    for (const old of [...this._book.querySelectorAll(".page[data-old]")]) this._dropPage(old);
    for (const p of this._book.querySelectorAll(".page")) p.classList.remove("drop-in", "reveal", "tear-off");
  }

  _mountPage() {
    if (!this._book || !this._ym) return;
    this._finishTear();
    for (const p of [...this._book.querySelectorAll(".page")]) this._dropPage(p);
    this._attachPage(this._makePage(this._ym.y, this._ym.m));
    this._applyWantFocus();
  }

  _show(dir) {
    const { y, m } = this._ym;
    this._finishTear();
    const oldPage = this._book.querySelector(".page");
    if (!oldPage || !dir || this._reduced()) { this._mountPage(); this._updateCounts(); return; }
    const hadFocus = this._root.activeElement && oldPage.contains(this._root.activeElement);
    if (hadFocus && !this._wantFocus) this._wantFocus = this._focusDay;
    this._hideGhost();
    const np = this._makePage(y, m);
    oldPage.setAttribute("data-old", "");
    oldPage.setAttribute("inert", "");
    oldPage.setAttribute("aria-hidden", "true");
    if (dir > 0) { np.classList.add("reveal"); oldPage.classList.add("tear-off"); } else { np.classList.add("drop-in"); }
    this._attachPage(np);
    this._updateCounts();
    this._applyWantFocus();
    this._tearTimer = this._later(() => { this._tearTimer = 0; this._finishTear(); }, 580);
  }

  _applyWantFocus() {
    if (!this._wantFocus) return;
    const day = this._wantFocus;
    this._wantFocus = 0;
    this._focusDay = day;
    const b = this._curPage()?.querySelector(`button.day[data-d="${day}"]`);
    if (b) { this._rove(b); b.focus({ preventScroll: true }); }
  }
  _curPage() {
    const pages = this._book.querySelectorAll(".page:not([data-old])");
    return pages[pages.length - 1] || null;
  }
  _rove(btn) {
    for (const b of btn.closest(".body").querySelectorAll('button.day[tabindex="0"]')) b.tabIndex = -1;
    btn.tabIndex = 0;
  }

  _restyle() {
    if (!this._book || !this._ym) return;
    const active = this._root.activeElement;
    if (active && active.closest && active.closest(".book")) this._wantFocus = this._focusDay;
    this._mountPage();
    if (this._reduced()) return;
    const page = this._curPage();
    if (!page) return;
    page.classList.add("writing");
    if (this._writeTimer) { clearTimeout(this._writeTimer); this._timers.delete(this._writeTimer); }
    this._writeTimer = this._later(() => { this._writeTimer = 0; page.classList.remove("writing"); }, 1300);
  }

  _drawLines(body) {
    const svg = body && body.querySelector(".lines");
    if (!svg) return;
    const w = body.clientWidth, h = body.clientHeight;
    if (!w || !h) return;
    const hand = this.writing === "hand";
    const rnd = rng(hash(body.dataset.seed || "x"));
    const amp = hand ? 1.4 : 0;
    let d1 = "", d2 = "";
    for (let r = 0; r <= 6; r++) {
      const y = (r * h) / 6;
      d1 += wobble(rnd, 0, y, w, y, amp);
      if (hand) d2 += wobble(rnd, 0, y, w, y, amp);
    }
    for (let c = 1; c <= 6; c++) {
      const x = (c * w) / 7;
      d1 += wobble(rnd, x, 0, x, h, amp);
      if (hand) d2 += wobble(rnd, x, 0, x, h, amp);
    }
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `<path class="l1" d="${d1}"/>${hand ? `<path class="l2" d="${d2}"/>` : ""}`;
  }

  /* ----- 盖章 ----- */
  _stampBtn(btn) {
    const iso = btn.dataset.iso;
    const cur = this._stamps.get(iso);
    const type = this.stamp;
    if (cur && cur.t === type) this._removeStamp(iso, btn);
    else this._putStamp(iso, type, true, btn);
  }

  _btnFor(iso) {
    const page = this._curPage();
    return page ? page.querySelector(`button.day[data-iso="${iso}"]`) : null;
  }

  _putStamp(iso, type, animate, btn) {
    const b = btn || this._btnFor(iso);
    const r = rng((Math.random() * 4294967296) >>> 0);
    const rec = animate ? { ...this._mkRec(type, iso + r()), ...this._jitter(type, r) } : this._mkRec(type, iso);
    this._stamps.set(iso, rec);
    if (b) this._paintCell(b, iso, animate && !this._reduced());
    this._updateCounts();
    const [, m, d] = iso.split("-").map(Number);
    this._say(this._t().stamped(this._t().stamps[type], m, d));
    this._emit("dp-stamp", { date: iso, stamp: type, removed: false });
  }
  _jitter(type, r) {
    const ring = type === "ring";
    return { r: (r() - 0.5) * (ring ? 14 : 26), x: (r() - 0.5) * (ring ? 3 : 7), y: (r() - 0.5) * (ring ? 3 : 6), k: Math.floor(r() * 3) };
  }

  _removeStamp(iso, btn) {
    const b = btn || this._btnFor(iso);
    this._stamps.delete(iso);
    if (b) {
      const st = b.querySelector(".st:not(.ghost)");
      if (st && !this._reduced()) {
        st.classList.remove("fresh");
        st.classList.add("lift");
        this._later(() => st.remove(), 210);
      } else if (st) st.remove();
      this._labelCell(b, iso);
    }
    this._updateCounts();
    const [, m, d] = iso.split("-").map(Number);
    this._say(this._t().lifted(m, d));
    this._emit("dp-stamp", { date: iso, stamp: null, removed: true });
  }

  _labelCell(btn, iso) {
    const L = this._t();
    const [y, m, d] = iso.split("-").map(Number);
    const rec = this._stamps.get(iso);
    const wd = new Date(y, m - 1, d).getDay();
    btn.setAttribute("aria-label", L.date(m, d, L.wlong(wd)) + (rec ? "，" + L.stamps[rec.t] : ""));
    btn.setAttribute("aria-pressed", rec ? "true" : "false");
  }

  _paintCell(btn, iso, fresh) {
    this._hideGhost();
    for (const n of btn.querySelectorAll(".st, .rip")) n.remove();
    const rec = this._stamps.get(iso);
    if (rec) {
      btn.insertAdjacentHTML("beforeend", stampSvg(rec.t, rec, fresh));
      if (fresh && rec.t !== "ring") btn.insertAdjacentHTML("beforeend", '<i class="rip"></i>');
    }
    this._labelCell(btn, iso);
    if (fresh) {
      btn.classList.remove("thud");
      void btn.offsetWidth;
      btn.classList.add("thud");
    }
  }

  _showGhost(btn) {
    const iso = btn.dataset.iso;
    const cur = this._stamps.get(iso);
    if (cur && cur.t === this.stamp) { this._hideGhost(); return; }
    const t = this.stamp;
    this._ghost.setAttribute("data-t", t);
    this._ghostUse.setAttribute("href", "#sp-" + t);
    if (this._ghost.parentNode !== btn) btn.appendChild(this._ghost);
  }
  _hideGhost() { if (this._ghost && this._ghost.parentNode) this._ghost.remove(); }

  /* ----- 键盘 ----- */
  _onKey(e) {
    const b = e.target.closest("button.day");
    if (!b || b.closest(".page[data-old]")) return;
    const { y, m } = this._ym;
    const d = +b.dataset.d;
    const key = e.key;
    let delta = 0;
    if (key === "ArrowRight") delta = 1;
    else if (key === "ArrowLeft") delta = -1;
    else if (key === "ArrowDown") delta = 7;
    else if (key === "ArrowUp") delta = -7;
    if (delta) {
      e.preventDefault();
      const dt = new Date(y, m - 1, d + delta);
      this._goDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    } else if (key === "Home" || key === "End") {
      e.preventDefault();
      const ws = this._ws();
      const wd = new Date(y, m - 1, d).getDay();
      const col = (wd - ws + 7) % 7;
      const dim = new Date(y, m, 0).getDate();
      const t = key === "Home" ? Math.max(1, d - col) : Math.min(dim, d + (6 - col));
      this._goDate(y, m, t);
    } else if (key === "PageUp" || key === "PageDown") {
      e.preventDefault();
      const dir = key === "PageDown" ? 1 : -1;
      const t = y * 12 + (m - 1) + dir;
      const ny = Math.floor(t / 12), nm = (t % 12) + 1;
      this._goDate(ny, nm, Math.min(d, new Date(ny, nm, 0).getDate()));
    } else if (key === "Delete" || key === "Backspace") {
      e.preventDefault();
      if (this._stamps.has(b.dataset.iso)) this._removeStamp(b.dataset.iso, b);
    } else if (/^[1-4]$/.test(key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      this._pick(STAMP_KEYS[+key - 1]);
    } else if (key === "Enter" || key === " ") {
      e.preventDefault();
      this._focusDay = d;
      this._stampBtn(b);
    }
  }
  _goDate(y, m, d) {
    if (this._ym.y === y && this._ym.m === m) {
      const b = this._curPage()?.querySelector(`button.day[data-d="${d}"]`);
      if (b) { this._rove(b); b.focus({ preventScroll: true }); }
    } else {
      this._wantFocus = d;
      this._focusDay = d;
      this.setAttribute("month", y + "-" + pad(m));
    }
  }
}

if (!customElements.get("dp-handdrawn-calendar-card")) customElements.define("dp-handdrawn-calendar-card", DpHanddrawnCalendarCard);
export { DpHanddrawnCalendarCard };
