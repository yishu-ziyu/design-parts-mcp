/**
 * <dp-computer-use-stream> — 屏幕操作动作流与迷你屏幕联动回放条
 *
 * 灵感来自 axstream.dev 的「桌面操作流式动作语言」：把 Agent 操作屏幕的过程写成一行行结构化动作令牌，
 * 同时在迷你桌面上同步准星、点击脉冲和键帽。只取"动作令牌 + 屏幕联动 + 回放条"这一思路，
 * 令牌写法、迷你桌面插画和全部代码均为原创，未使用原站代码、素材或文案。
 *
 * 属性：theme="dark" / reduced-motion / speed（0.25–4，默认 1）/ loop / autoplay（默认开，写 autoplay="false" 关闭）
 * 方法：play() pause() replay() seek(step) takeover() release()
 * 事件：dp-step { index, verb, args, source } / dp-mode { mode } / dp-takeover / dp-release / dp-replay
 * 主题令牌：--dp-surface / --dp-surface-subtle / --dp-ink / --dp-muted / --dp-accent / --dp-line / --dp-radius / --dp-font
 */

const W = 1280;
const H = 800;
const GAP = 170;
const REST = [1040, 620];
const ROW_Y0 = 206;
const ROW_PITCH = 94;
const VIEW_TOP = 196;
const VIEW_BOTTOM = 716;

const ROWS = [
  { t: "季度营收简报", m: "更新于 周二 · 12 页", tag: "已发布" },
  { t: "周活跃趋势", m: "更新于 周一 · 6 页", tag: "草稿" },
  { t: "季度渠道复盘", m: "更新于 上周 · 18 页", tag: "已发布" },
  { t: "季度预算对照", m: "更新于 周三 · 9 页", tag: "待审阅" },
  { t: "用户访谈摘录", m: "更新于 上周 · 22 页", tag: "已发布" },
  { t: "发布节奏回看", m: "更新于 三天前 · 7 页", tag: "草稿" },
  { t: "客服响应统计", m: "更新于 本月 · 5 页", tag: "已发布" },
  { t: "季度目标进度", m: "更新于 昨天 · 14 页", tag: "待审阅" },
];
const PALETTE = ["导出为 PDF", "导出为图片", "复制分享链接", "新建报告"];

const STEPS = [
  { v: "move", a: [420, 150], dur: 720, hold: 1, note: "定位顶部搜索框" },
  { v: "click", dur: 440, hold: 0.55, note: "点击，让输入框获得焦点" },
  { v: "type", text: "季度", dur: 600, hold: 1, note: "输入关键词，只留下相关报告" },
  { v: "scroll", a: [0, 200], dur: 720, hold: 1, note: "向下翻，找预算那一行" },
  { v: "move", a: [760, 330], dur: 680, hold: 1, note: "指向「季度预算对照」" },
  { v: "click", dur: 440, hold: 0.55, note: "选中这一行" },
  { v: "key", keys: ["⌘", "K"], dur: 580, hold: 0.62, note: "唤起命令面板" },
  { v: "type", text: "导出", dur: 600, hold: 1, note: "在面板里搜索动作" },
  { v: "key", keys: ["↵"], dur: 500, hold: 0.62, note: "确认执行「导出为 PDF」" },
  { v: "wait", a: [1200], dur: 1300, hold: 0.7, note: "等待导出完成" },
];
const ST = [];
const LEAD = 300;
let TOTAL = LEAD;
for (const s of STEPS) {
  ST.push(TOTAL);
  TOTAL += s.dur + GAP;
}
TOTAL -= GAP;

const KEY_NAMES = { Enter: "↵", Escape: "esc", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Backspace: "⌫", " ": "space", Tab: "tab" };

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (ms) => (ms / 1000).toFixed(1);

function hit(x, y, scroll) {
  if (x >= 360 && x <= 780 && y >= 128 && y <= 174) return { k: "search" };
  if (y >= VIEW_TOP && y <= VIEW_BOTTOM && x >= 360 && x <= 1170) {
    for (let i = 0; i < ROWS.length; i++) {
      const top = ROW_Y0 + i * ROW_PITCH - scroll;
      if (y >= top && y <= top + 84) return { k: "row", i };
    }
  }
  return null;
}

/** 由时间直接算出整个场景状态：回放、定格、拖动回放条共用同一条时间轴 */
function compute(t, rm) {
  const s = { cx: REST[0], cy: REST[1], focus: false, q: "", scroll: 0, sel: -1, pal: false, pt: "", exp: false, prog: 0, toast: 0, idx: -1, p: 0, path: null, pulse: null, keys: null, keyp: 0, press: 0, ind: 0 };
  for (let i = 0; i < STEPS.length; i++) {
    if (t < ST[i]) break;
    const st = STEPS[i];
    let p = clamp((t - ST[i]) / st.dur);
    if (rm && p < 1) p = st.hold;
    s.idx = i;
    s.p = p;
    s.path = null;
    s.pulse = null;
    s.keys = null;
    s.press = 0;
    s.ind = 0;
    if (st.v === "move") {
      const [x1, y1] = [s.cx, s.cy];
      const [x2, y2] = st.a;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const qx = (x1 + x2) / 2 + (-dy / len) * len * 0.12;
      const qy = (y1 + y2) / 2 + (dx / len) * len * 0.12;
      const e = ease(p);
      const u = 1 - e;
      s.cx = u * u * x1 + 2 * u * e * qx + e * e * x2;
      s.cy = u * u * y1 + 2 * u * e * qy + e * e * y2;
      s.path = { x1, y1, qx, qy, x2, y2 };
    } else if (st.v === "click") {
      s.pulse = { x: s.cx, y: s.cy, p };
      s.press = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) : 0;
      if (p >= 0.3) {
        const h = hit(s.cx, s.cy, s.scroll);
        s.focus = !!h && h.k === "search";
        if (h && h.k === "row") s.sel = h.i;
      }
    } else if (st.v === "type") {
      const len = st.text.length;
      const n = p >= 1 ? len : Math.floor(p * len);
      const txt = st.text.slice(0, n);
      if (s.pal) s.pt = txt;
      else if (s.focus) s.q = txt;
      s.keys = [st.text[Math.max(0, Math.min(len - 1, n - 1))]];
      s.keyp = p >= 1 ? 0.6 : clamp(((p * len) % 1) * 0.8 + 0.1);
    } else if (st.v === "key") {
      s.keys = st.keys;
      s.keyp = p;
      if (p >= 0.4) {
        if (st.keys.includes("⌘") && st.keys.includes("K")) {
          s.pal = true;
          s.pt = "";
        } else if (st.keys.includes("↵") && s.pal) {
          s.pal = false;
          s.exp = true;
          s.focus = false;
        }
      }
    } else if (st.v === "scroll") {
      s.scroll += st.a[1] * ease(p);
      s.ind = Math.sin(p * Math.PI);
    } else if (st.v === "wait") {
      if (s.exp) s.prog = p;
      s.toast = clamp((p - 0.92) / 0.08);
    }
    if (p < 1) break;
  }
  return s;
}

function tokenParts(st) {
  switch (st.v) {
    case "move": return ["move", `(${st.a[0]}, ${st.a[1]})`];
    case "click": return ["click", ""];
    case "type": return ["type", `("${st.text}")`];
    case "key": return ["key", `(${st.keys.join("")})`];
    case "scroll": return ["scroll", `(${st.a[0]}, ${st.a[1]})`];
    default: return ["wait", `(${st.a[0]}ms)`];
  }
}
const kindOf = (v) => (v === "move" || v === "click" || v === "scroll" ? "pointer" : v === "wait" ? "wait" : "kbd");

const rowSvg = (r, i) => `
<g class="row" data-r="${i}">
  <rect class="row-bg" x="360" y="0" width="810" height="84" rx="14"/>
  <rect class="row-ico" x="380" y="18" width="48" height="48" rx="12"/>
  <rect class="row-bar" x="391" y="42" width="6" height="14" rx="2"/>
  <rect class="row-bar" x="402" y="34" width="6" height="22" rx="2"/>
  <rect class="row-bar" x="413" y="26" width="6" height="30" rx="2"/>
  <text class="row-t" x="448" y="36">${esc(r.t)}</text>
  <text class="row-m" x="448" y="62">${esc(r.m)}</text>
  <text class="row-tag" x="1148" y="48" text-anchor="end">${esc(r.tag)}</text>
  <rect class="prog-bg" x="448" y="71" width="560" height="6" rx="3"/>
  <rect class="prog" x="448" y="71" width="0" height="6" rx="3"/>
</g>`;

const SCENE = `
<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="w0"/><stop offset="1" class="w1"/></linearGradient>
    <clipPath id="rows-clip"><rect x="340" y="${VIEW_TOP}" width="850" height="${VIEW_BOTTOM - VIEW_TOP}"/></clipPath>
    <clipPath id="win-clip"><rect x="80" y="70" width="1120" height="660" rx="18"/></clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#wall)"/>
  <rect class="mb" width="${W}" height="36"/>
  <circle class="fill-accent" cx="28" cy="18" r="7"/>
  <text class="mb-t strong" x="52" y="25">Atlas</text>
  <text class="mb-t" x="132" y="25">编辑</text><text class="mb-t" x="202" y="25">视图</text><text class="mb-t" x="272" y="25">窗口</text>
  <text class="mb-t dim" x="1252" y="25" text-anchor="end">周四  09:41</text>

  <g class="win-g">
    <rect class="win-bg" x="80" y="70" width="1120" height="660" rx="18"/>
    <g clip-path="url(#win-clip)">
      <rect class="side" x="80" y="114" width="250" height="616"/>
      <line class="hair" x1="80" y1="114" x2="1200" y2="114"/>
      <line class="hair" x1="330" y1="114" x2="330" y2="730"/>
      <circle class="dim-fill" cx="112" cy="92" r="7"/><circle class="dim-fill" cx="138" cy="92" r="7"/><circle class="dim-fill" cx="164" cy="92" r="7"/>
      <text class="win-t" x="640" y="99" text-anchor="middle">周报 — Atlas</text>
      <rect class="side-sel" x="96" y="142" width="218" height="44" rx="10"/>
      <text class="side-t" x="118" y="172">最近</text>
      <text class="side-t dim" x="118" y="228">共享</text>
      <text class="side-t dim" x="118" y="284">已归档</text>
      <circle class="fill-accent soft" cx="114" cy="692" r="16"/>
      <text class="side-m" x="142" y="699">自动操作中</text>

      <rect class="field" x="360" y="128" width="420" height="46" rx="12"/>
      <circle class="stroke-dim" cx="386" cy="149" r="8"/><line class="stroke-dim" x1="392" y1="155" x2="398" y2="161"/>
      <text class="field-ph" x="412" y="159">搜索报告</text>
      <text class="field-t" x="412" y="159"></text>
      <rect class="caret" x="412" y="139" width="3" height="26" rx="1.5"/>
      <rect class="btn" x="1020" y="128" width="150" height="46" rx="12"/>
      <text class="btn-t" x="1095" y="159" text-anchor="middle">导出 PDF</text>

      <g clip-path="url(#rows-clip)"><g class="rows">${ROWS.map(rowSvg).join("")}</g></g>
      <rect class="sbar" x="1180" y="206" width="6" height="200" rx="3"/>
    </g>
  </g>

  <rect class="dock" x="470" y="748" width="340" height="44" rx="14"/>
  <rect class="dock-i a" x="490" y="754" width="32" height="32" rx="9"/><rect class="dock-i" x="554" y="754" width="32" height="32" rx="9"/><rect class="dock-i" x="618" y="754" width="32" height="32" rx="9"/><rect class="dock-i" x="682" y="754" width="32" height="32" rx="9"/><rect class="dock-i" x="746" y="754" width="32" height="32" rx="9"/>

  <g class="pal" display="none">
    <rect class="dim-wash" x="80" y="70" width="1120" height="660" rx="18"/>
    <rect class="pal-bg" x="360" y="170" width="560" height="304" rx="18"/>
    <text class="pal-ph" x="392" y="222">输入要执行的动作</text>
    <text class="pal-t" x="392" y="222"></text>
    <rect class="caret pal-caret" x="392" y="196" width="3" height="32" rx="1.5"/>
    <line class="hair" x1="360" y1="250" x2="920" y2="250"/>
    ${PALETTE.map((p, i) => `<g class="pal-i" data-p="${i}"><rect class="pal-hi" x="376" y="0" width="528" height="48" rx="10"/><text class="pal-lb" x="400" y="32">${esc(p)}</text></g>`).join("")}
  </g>

  <g class="toast" opacity="0"><rect x="460" y="654" width="360" height="56" rx="28"/><text x="640" y="690" text-anchor="middle">已导出 1 份 PDF ✓</text></g>

  <circle class="hp" cx="0" cy="0" r="40"/>
  <g class="trail" display="none"><path class="trail-p" d=""/><circle class="trail-t" r="14"/></g>
  <circle class="pulse-o" r="20" opacity="0"/><circle class="pulse-i" r="10" opacity="0"/>
  <g class="cur agent"><circle class="cr-ring" r="20"/><circle class="cr-dot" r="5"/><path class="cr-tick" d="M-34 0H-26M26 0H34M0-34V-26M0 26V34"/></g>
  <g class="cur human" display="none"><path class="hc" d="M0 0L0 32L9 24L15 38L21 35.500L15 22L27 22Z"/></g>
</svg>`;

const STYLES = `
:host {
  display: block; width: 100%; max-width: 980px; min-width: 0; container-type: inline-size;
  --_bg: var(--dp-surface, #ffffff);
  --_bg2: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_r: var(--dp-radius, 14px);
  --_tint: color-mix(in srgb, var(--_accent) 12%, var(--_bg));
  --_mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--_ink);
  font-family: var(--dp-font, system-ui, -apple-system, "PingFang SC", sans-serif);
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #18181b);
  --_bg2: var(--dp-surface-subtle, #232327);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #60a5fa);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
}
*, *::before, *::after { box-sizing: border-box; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:focus-visible, .screen:focus-visible { outline: 2px solid var(--_ink); outline-offset: 2px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.card { background: var(--_bg); color: var(--_ink); border: 1px solid var(--_line); border-radius: var(--_r); padding: 14px; display: grid; gap: 12px; min-width: 0; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-width: 0; }
.ttl { display: grid; gap: 1px; min-width: 0; }
.ttl b { font-size: 14px; font-weight: 650; letter-spacing: 0.01em; }
.ttl span { font: 11.5px/1.3 var(--_mono); color: var(--_muted); }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--_line); background: var(--_bg2); font-size: 12px; white-space: nowrap; transition: background-color 0.16s ease-out, color 0.16s ease-out, border-color 0.16s ease-out; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--_muted); }
.chip[data-mode="live"] .dot, .chip[data-mode="replay"] .dot { background: var(--_accent); animation: beat 1.3s ease-out infinite; }
.chip[data-mode="takeover"] { background: var(--_ink); color: var(--_bg); border-color: var(--_ink); }
.chip[data-mode="takeover"] .dot { background: var(--_bg); }
@keyframes beat { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--_accent) 55%, transparent); } 100% { box-shadow: 0 0 0 7px transparent; } }

.main { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); min-width: 0; }
.screen-col { order: -1; min-width: 0; }
.stream-col { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
@container (min-width: 600px) {
  .main { grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.35fr); }
  .screen-col { order: 0; }
  .list-wrap { flex: 1 1 auto; min-height: 150px; height: auto; }
}
.sh { display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; color: var(--_muted); }
.sh b { color: var(--_ink); font-weight: 600; letter-spacing: 0.02em; }
.sh span { font-family: var(--_mono); font-variant-numeric: tabular-nums; }
.list-wrap { position: relative; height: 176px; border: 1px solid var(--_line); border-radius: calc(var(--_r) - 4px); background: var(--_bg2); min-width: 0; }
.list { position: absolute; inset: 0; margin: 0; padding: 6px; list-style: none; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.list li { margin: 0; }
.empty { position: absolute; inset: 0; display: grid; place-items: center; color: var(--_muted); font-size: 12px; pointer-events: none; }
.list-wrap[data-has] .empty { display: none; }
.tok { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; gap: 8px; width: 100%; padding: 6px 8px; border-radius: 8px; text-align: left; position: relative; transition: background-color 0.14s ease-out, opacity 0.14s ease-out; }
.tok .n { font: 11px var(--_mono); color: var(--_muted); font-variant-numeric: tabular-nums; }
.tok .code { font: 12.5px/1.3 var(--_mono); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tok .code b { font-weight: 650; }
.tok .code i { font-style: normal; color: var(--_muted); }
.tok .ts { font: 11px var(--_mono); color: var(--_muted); font-variant-numeric: tabular-nums; }
.tok[data-k="pointer"] .code b { color: var(--_accent); }
.tok[data-k="wait"] .code b { color: var(--_muted); }
.tok[aria-current="step"] { background: var(--_tint); }
.tok[aria-current="step"]::before { content: ""; position: absolute; left: 0; top: 7px; bottom: 7px; width: 3px; border-radius: 2px; background: var(--_accent); }
.tok[data-after] { opacity: 0.45; }
li.human { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 8px; border: 1px dashed var(--_line); margin-top: 4px; }
li.human .n { font: 600 11px var(--_mono); color: var(--_ink); }
li.human .code { font: 12.5px/1.3 var(--_mono); }
li.human .ts { font: 11px var(--_mono); color: var(--_muted); }
.now { font-size: 12px; line-height: 1.45; color: var(--_muted); min-height: 2.9em; }
.now b { color: var(--_ink); font-weight: 600; }

.screen { position: relative; aspect-ratio: 16 / 10; border: 1px solid var(--_line); border-radius: calc(var(--_r) - 4px); background: var(--_bg2); overflow: hidden; }
.screen.viewport svg { display: block; width: 100%; height: 100%; }
.screen[data-human] { outline: 2px dashed var(--_accent); outline-offset: -2px; cursor: crosshair; touch-action: none; }
.badge { position: absolute; left: 8px; top: 8px; padding: 2px 8px; border-radius: 999px; background: var(--_ink); color: var(--_bg); font-size: 11px; display: none; pointer-events: none; }
.screen[data-human] .badge { display: block; }
.keys-pos { position: absolute; left: 0; right: 0; bottom: 7%; display: flex; justify-content: center; pointer-events: none; }
.keys-pos.human { bottom: 19%; }
.keys { display: flex; gap: 5px; opacity: 0; }
.cap { min-width: 26px; height: 26px; padding: 0 7px; display: inline-grid; place-items: center; border-radius: 7px; background: var(--_bg); color: var(--_ink); border: 1px solid var(--_line); box-shadow: 0 2px 0 var(--_line), 0 6px 14px rgba(0, 0, 0, 0.14); font: 600 clamp(11px, 2.6cqi, 14px) var(--_mono); }
.human .cap { background: var(--_ink); color: var(--_bg); border-color: var(--_ink); }

/* 迷你桌面 */
svg { font-family: inherit; }
.w0 { stop-color: color-mix(in srgb, var(--_accent) 24%, var(--_bg2)); }
.w1 { stop-color: var(--_bg2); }
.mb { fill: color-mix(in srgb, var(--_bg) 78%, transparent); }
.mb-t { font-size: 20px; fill: var(--_ink); }
.mb-t.strong { font-weight: 700; }
.dim, .dim-fill { fill: var(--_muted); }
.dim-fill { opacity: 0.45; }
.fill-accent { fill: var(--_accent); }
.fill-accent.soft { opacity: 0.35; }
.win-g { filter: drop-shadow(0 18px 30px color-mix(in srgb, var(--_ink) 22%, transparent)); }
.win-bg { fill: var(--_bg); stroke: var(--_line); stroke-width: 2; }
.side { fill: var(--_bg2); }
.hair { stroke: var(--_line); stroke-width: 2; }
.win-t { font-size: 20px; fill: var(--_muted); }
.side-sel { fill: var(--_tint); }
.side-t { font-size: 24px; fill: var(--_ink); font-weight: 600; }
.side-t.dim { fill: var(--_muted); font-weight: 500; }
.side-m { font-size: 19px; fill: var(--_muted); }
.field { fill: var(--_bg2); stroke: var(--_line); stroke-width: 2; }
.field.on { stroke: var(--_accent); stroke-width: 3; }
.stroke-dim { fill: none; stroke: var(--_muted); stroke-width: 3; stroke-linecap: round; }
.field-ph { font-size: 24px; fill: var(--_muted); }
.field-t { font-size: 24px; fill: var(--_ink); }
.caret { fill: var(--_accent); animation: blink 1s steps(2, jump-none) infinite; }
@keyframes blink { 0% { opacity: 1; } 100% { opacity: 0; } }
.btn { fill: var(--_accent); }
.btn-t { font-size: 22px; font-weight: 600; fill: var(--_bg); }
.row-bg { fill: var(--_bg2); stroke: transparent; stroke-width: 3; }
.row.sel .row-bg { fill: var(--_tint); stroke: var(--_accent); }
.row-ico { fill: var(--_tint); }
.row-bar { fill: var(--_accent); }
.row-t { font-size: 27px; font-weight: 650; fill: var(--_ink); }
.row-m { font-size: 20px; fill: var(--_muted); }
.row-tag { font-size: 20px; fill: var(--_muted); }
.prog-bg { fill: var(--_line); opacity: 0; }
.prog { fill: var(--_accent); opacity: 0; }
.sbar { fill: var(--_muted); opacity: 0; }
.dock { fill: color-mix(in srgb, var(--_bg) 60%, transparent); stroke: var(--_line); stroke-width: 2; }
.dock-i { fill: color-mix(in srgb, var(--_muted) 38%, var(--_bg)); }
.dock-i.a { fill: var(--_accent); }
.dim-wash { fill: color-mix(in srgb, var(--_ink) 24%, transparent); }
.pal-bg { fill: var(--_bg); stroke: var(--_line); stroke-width: 2; }
.pal-ph { font-size: 28px; fill: var(--_muted); }
.pal-t { font-size: 28px; fill: var(--_ink); }
.pal-hi { fill: var(--_tint); }
.pal-lb { font-size: 25px; fill: var(--_ink); }
.toast rect { fill: var(--_ink); }
.toast text { font-size: 24px; font-weight: 600; fill: var(--_bg); }
.cr-ring { fill: color-mix(in srgb, var(--_accent) 14%, transparent); stroke: var(--_accent); stroke-width: 3.5; }
.cr-dot { fill: var(--_accent); }
.cr-tick { stroke: var(--_accent); stroke-width: 3.5; stroke-linecap: round; fill: none; }
.agent.ghost { opacity: 0.38; }
.trail-p { fill: none; stroke: var(--_accent); stroke-width: 3; stroke-dasharray: 3 11; stroke-linecap: round; opacity: 0.75; }
.trail-t { fill: none; stroke: var(--_accent); stroke-width: 3; opacity: 0.5; }
.pulse-o { fill: none; stroke: var(--_accent); stroke-width: 4; }
.pulse-i { fill: var(--_accent); }
.hc { fill: var(--_ink); stroke: var(--_bg); stroke-width: 2.5; stroke-linejoin: round; }
.hp { fill: none; stroke: var(--_ink); stroke-width: 4; opacity: 0; transform-box: fill-box; transform-origin: center; }
.hp.go { animation: hp 0.6s ease-out; }
@keyframes hp { 0% { opacity: 0.85; transform: scale(0.3); } 100% { opacity: 0; transform: scale(1.5); } }

.foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.btns { display: flex; gap: 6px; flex: none; }
.b { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--_line); background: var(--_bg2); font-size: 12.5px; font-weight: 550; white-space: nowrap; transition: background-color 0.14s ease-out, color 0.14s ease-out, border-color 0.14s ease-out, transform 0.14s ease-out; }
.b:active { transform: scale(0.96); }
.b svg { width: 13px; height: 13px; fill: currentColor; flex: none; }
.b[aria-pressed="true"] { background: var(--_ink); color: var(--_bg); border-color: var(--_ink); }
.b .i-play { display: none; }
.b[data-state="paused"] .i-play { display: block; }
.b[data-state="paused"] .i-pause { display: none; }
.scrubrow { flex: 1 1 220px; min-width: 0; display: flex; align-items: center; gap: 10px; }
.scrub { position: relative; flex: 1 1 auto; min-width: 0; height: 24px; }
.ticks { position: absolute; left: 0; right: 0; top: 50%; height: 0; pointer-events: none; }
.tick { position: absolute; top: -7px; width: 2px; height: 14px; margin-left: -1px; border-radius: 1px; background: color-mix(in srgb, var(--_muted) 55%, transparent); }
.tick[data-k="pointer"] { background: color-mix(in srgb, var(--_accent) 70%, transparent); }
.tick[data-k="kbd"] { background: color-mix(in srgb, var(--_ink) 60%, transparent); }
input[type="range"] { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; background: transparent; -webkit-appearance: none; appearance: none; cursor: pointer; border-radius: 6px; }
input[type="range"]:focus-visible { outline: 2px solid var(--_ink); outline-offset: 1px; }
input[type="range"]::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--_accent) var(--p, 0%), color-mix(in srgb, var(--_muted) 28%, transparent) var(--p, 0%)); }
input[type="range"]::-moz-range-track { height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--_muted) 28%, transparent); }
input[type="range"]::-moz-range-progress { height: 4px; border-radius: 2px; background: var(--_accent); }
input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5px; border-radius: 50%; background: var(--_accent); border: 2px solid var(--_bg); box-shadow: 0 0 0 1px var(--_accent); }
input[type="range"]::-moz-range-thumb { width: 10px; height: 10px; border-radius: 50%; background: var(--_accent); border: 2px solid var(--_bg); box-shadow: 0 0 0 1px var(--_accent); }
.time { font: 11.5px var(--_mono); color: var(--_muted); font-variant-numeric: tabular-nums; white-space: nowrap; }

@media (hover: hover) and (pointer: fine) {
  .tok:hover { background: color-mix(in srgb, var(--_ink) 7%, transparent); }
  .tok[aria-current="step"]:hover { background: var(--_tint); }
  .b:hover { background: color-mix(in srgb, var(--_ink) 9%, var(--_bg2)); }
  .b[aria-pressed="true"]:hover { background: var(--_ink); }
  input[type="range"]:hover::-webkit-slider-thumb { box-shadow: 0 0 0 4px color-mix(in srgb, var(--_accent) 22%, transparent); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
:host([reduced-motion]) *, :host([reduced-motion]) *::before, :host([reduced-motion]) *::after { animation: none !important; transition: none !important; }
:host([reduced-motion]) .b:active { transform: none; }
:host([reduced-motion]) .caret { opacity: 1; }
`;

const TEMPLATE = `
<style>${STYLES}</style>
<section class="card" part="card">
  <div class="head">
    <div class="ttl"><b>Computer Use</b><span>1280×800 · ${STEPS.length} 步</span></div>
    <span class="chip" data-mode="live" role="status" aria-live="polite"><i class="dot"></i><span class="chip-t">直播中</span></span>
  </div>
  <div class="main">
    <div class="stream-col">
      <div class="sh"><b>动作流</b><span class="count">0/${STEPS.length}</span></div>
      <div class="list-wrap"><ol class="list" aria-label="动作令牌流，点击任意一步可回溯定格"></ol><div class="empty">等待第一个动作…</div></div>
      <div class="now"></div>
    </div>
    <div class="screen-col">
      <div class="screen viewport" role="group" aria-label="迷你桌面同步视图" tabindex="-1">
        ${SCENE}
        <span class="badge">你在控制</span>
        <div class="keys-pos"><div class="keys agent-keys"></div></div>
        <div class="keys-pos human"><div class="keys human-keys"></div></div>
        <span class="sr"></span>
      </div>
    </div>
  </div>
  <div class="foot">
    <div class="btns">
      <button type="button" class="b b-play" data-state="playing"><svg class="i-pause" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.4" height="12" rx="1"/><rect x="9.600" y="2" width="3.4" height="12" rx="1"/></svg><svg class="i-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.500v11l9-5.500z"/></svg><span>暂停</span></button>
      <button type="button" class="b b-take" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.500v11l3-2.500 2 4.500 2-1-2-4.500h4z"/></svg><span>接管</span></button>
      <button type="button" class="b b-replay"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2a6 6 0 1 0 6 6h-2a4 4 0 1 1-1.200-2.800L9 7h5V2l-1.800 1.800A6 6 0 0 0 8 2z"/></svg><span>重播</span></button>
    </div>
    <div class="scrubrow">
      <div class="scrub"><div class="ticks"></div><input class="range" type="range" min="0" max="${TOTAL}" step="50" value="0" aria-label="回放进度"></div>
      <span class="time">0.0 / ${fmt(TOTAL)}s</span>
    </div>
  </div>
</section>`;

export class DpComputerUseStream extends HTMLElement {
  static get observedAttributes() {
    return ["reduced-motion", "speed", "theme"];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = TEMPLATE;
    const q = (s) => this._root.querySelector(s);
    this.$ = {
      chip: q(".chip"), chipT: q(".chip-t"), count: q(".count"), wrap: q(".list-wrap"), list: q(".list"), now: q(".now"),
      screen: q(".screen"), svg: q(".screen svg"), sr: q(".sr"), keys: q(".agent-keys"), hkeys: q(".human-keys"),
      play: q(".b-play"), take: q(".b-take"), replay: q(".b-replay"), range: q(".range"), ticks: q(".ticks"), time: q(".time"),
      field: q(".field"), fieldT: q(".field-t"), fieldPh: q(".field-ph"), caret: q(".caret:not(.pal-caret)"), palCaret: q(".pal-caret"),
      rows: q(".rows"), sbar: q(".sbar"), pal: q(".pal"), palT: q(".pal-t"), palPh: q(".pal-ph"), toast: q(".toast"),
      agent: q(".agent"), human: q(".human"), hp: q(".hp"), trail: q(".trail"), trailP: q(".trail-p"), trailT: q(".trail-t"),
      pulseO: q(".pulse-o"), pulseI: q(".pulse-i"), ring: q(".cr-ring"),
    };
    this.$.rowEls = [...this._root.querySelectorAll(".row")];
    this.$.palEls = [...this._root.querySelectorAll(".pal-i")];
    this.t = 0;
    this._playing = false;
    this._human = false;
    this._resumeAfterHuman = false;
    this._wasPlaying = false;
    this._replaying = false;
    this._started = false;
    this._revealed = -1;
    this._idx = -2;
    this._mode = "";
    this._keysSig = "";
    this._hx = REST[0];
    this._hy = REST[1];
    this._raf = 0;
    this._last = 0;
    this._startTimer = 0;
    this._loopTimer = 0;
    this._kcTimer = 0;
    this._ac = null;

    for (let i = 0; i < STEPS.length; i++) {
      const tk = document.createElement("span");
      tk.className = "tick";
      tk.dataset.k = kindOf(STEPS[i].v);
      tk.style.left = `calc(7px + (100% - 14px) * ${(ST[i] / TOTAL).toFixed(4)})`;
      this.$.ticks.appendChild(tk);
    }
    this._render();
  }

  connectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    this._bind(this._ac.signal);
    if (this._wasPlaying) {
      this._wasPlaying = false;
      this.play();
    } else if (!this._started && this.getAttribute("autoplay") !== "false") {
      this._started = true;
      this.play();
    } else {
      this._render();
    }
  }

  disconnectedCallback() {
    if (this._ac) this._ac.abort();
    this._ac = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._startTimer) clearTimeout(this._startTimer);
    this._startTimer = 0;
    if (this._loopTimer) clearTimeout(this._loopTimer);
    this._loopTimer = 0;
    if (this._kcTimer) clearTimeout(this._kcTimer);
    this._kcTimer = 0;
    this._wasPlaying = this._playing || (this._human && this._resumeAfterHuman);
    this._playing = false;
    this._last = 0;
    if (this._human) this._setHuman(false, true);
  }

  attributeChangedCallback() {
    this._render();
  }

  /* ---------- 公开方法 ---------- */
  play() {
    if (this._human) this._setHuman(false, true);
    if (this.t >= TOTAL) return this.replay();
    if (this._playing) return;
    if (this._loopTimer) { clearTimeout(this._loopTimer); this._loopTimer = 0; }
    this._playing = true;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._tick);
    this._render();
  }

  pause() {
    this._playing = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._loopTimer) { clearTimeout(this._loopTimer); this._loopTimer = 0; }
    this._render();
  }

  replay() {
    if (this._human) this._setHuman(false, true);
    this._playing = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._loopTimer) { clearTimeout(this._loopTimer); this._loopTimer = 0; }
    this.t = 0;
    this._revealed = -1;
    this._idx = -2;
    this._replaying = true;
    this.$.list.textContent = "";
    this.$.wrap.removeAttribute("data-has");
    this._emit("dp-replay", {});
    this.play();
  }

  seek(step) {
    const i = clamp(Math.round(Number(step)), 0, STEPS.length - 1);
    if (Number.isNaN(i)) return;
    if (this._human) this._setHuman(false, false);
    this.pause();
    this.t = ST[i] + STEPS[i].dur * STEPS[i].hold;
    this._render("seek");
  }

  takeover() {
    if (!this._human) this._setHuman(true);
  }

  release() {
    if (this._human) this._setHuman(false, true);
  }

  /* ---------- 内部 ---------- */
  _tick = (ts) => {
    this._raf = 0;
    if (!this._playing || !this.isConnected) return;
    const dt = Math.max(0, Math.min(64, ts - this._last));
    this._last = ts;
    this.t = Math.min(TOTAL, this.t + dt * this._speed());
    this._render("play");
    if (this.t >= TOTAL) {
      this._playing = false;
      this._render();
      if (this.hasAttribute("loop")) {
        this._loopTimer = setTimeout(() => {
          this._loopTimer = 0;
          this.replay();
        }, 1800);
      }
      return;
    }
    this._raf = requestAnimationFrame(this._tick);
  };

  _speed() {
    const v = parseFloat(this.getAttribute("speed"));
    return Number.isFinite(v) ? clamp(v, 0.25, 4) : 1;
  }

  _rm() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  _modeName() {
    if (this._human) return "takeover";
    if (this._playing) return this._replaying ? "replay" : "live";
    return this.t >= TOTAL ? "done" : "paused";
  }

  _setHuman(on, resume) {
    if (on === this._human) return;
    const $ = this.$;
    if (on) {
      this._resumeAfterHuman = this._playing;
      this.pause();
      this._human = true;
      const s = compute(this.t, this._rm());
      this._hx = s.cx;
      this._hy = s.cy;
      this._emit("dp-takeover", { step: this._idx });
    } else {
      this._human = false;
      if (this._kcTimer) clearTimeout(this._kcTimer);
      this._kcTimer = 0;
      $.hkeys.style.opacity = "0";
      const go = resume && this._resumeAfterHuman;
      this._resumeAfterHuman = false;
      this._emit("dp-release", { step: this._idx });
      this._render();
      if (go && this.isConnected) this.play();
      return;
    }
    this._render();
    if (this.isConnected) $.screen.focus({ preventScroll: true });
  }

  _bind(signal) {
    const $ = this.$;
    $.play.addEventListener("click", () => {
      if (this._human) this._setHuman(false, false);
      if (this._playing) this.pause();
      else this.play();
    }, { signal });
    $.take.addEventListener("click", () => (this._human ? this._setHuman(false, true) : this._setHuman(true)), { signal });
    $.replay.addEventListener("click", () => this.replay(), { signal });
    $.range.addEventListener("input", () => {
      if (this._human) this._setHuman(false, false);
      this.pause();
      this.t = Number($.range.value) || 0;
      this._render("seek");
    }, { signal });
    $.list.addEventListener("click", (e) => {
      const b = e.target instanceof Element ? e.target.closest("button.tok") : null;
      if (b) this.seek(Number(b.dataset.i));
    }, { signal });
    $.list.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const toks = [...$.list.querySelectorAll("button.tok")];
      const at = toks.indexOf(this._root.activeElement);
      if (at < 0) return;
      e.preventDefault();
      const nx = toks[clamp(at + (e.key === "ArrowDown" ? 1 : -1), 0, toks.length - 1)];
      if (nx) nx.focus();
    }, { signal });
    const toLogical = (e) => {
      const r = $.svg.getBoundingClientRect();
      const sc = Math.max(r.width / W, r.height / H) || 1;
      return { x: clamp((e.clientX - r.left - (r.width - W * sc) / 2) / sc, 0, W), y: clamp((e.clientY - r.top - (r.height - H * sc) / 2) / sc, 0, H) };
    };
    $.screen.addEventListener("pointermove", (e) => {
      if (!this._human) return;
      const p = toLogical(e);
      this._hx = p.x;
      this._hy = p.y;
      this._placeHuman();
    }, { signal });
    $.screen.addEventListener("pointerdown", (e) => {
      if (!this._human) return;
      const p = toLogical(e);
      this._hx = p.x;
      this._hy = p.y;
      this._placeHuman();
      $.hp.setAttribute("cx", String(Math.round(p.x)));
      $.hp.setAttribute("cy", String(Math.round(p.y)));
      $.hp.classList.remove("go");
      void $.hp.getBoundingClientRect();
      $.hp.classList.add("go");
      this._logHuman("click", `(${Math.round(p.x)}, ${Math.round(p.y)})`);
    }, { signal });
    $.screen.addEventListener("keydown", (e) => {
      if (!this._human || e.key === "Tab" || ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      e.preventDefault();
      const mods = (e.metaKey ? "⌘" : "") + (e.ctrlKey ? "⌃" : "") + (e.altKey ? "⌥" : "") + (e.shiftKey && e.key.length > 1 ? "⇧" : "");
      const base = Object.hasOwn(KEY_NAMES, e.key) ? KEY_NAMES[e.key] : e.key.length === 1 ? e.key.toUpperCase() : e.key;
      this._logHuman("key", `(${mods}${base})`);
      this._flashHumanKeys(mods ? [...mods, base] : [base]);
    }, { signal });
  }

  _flashHumanKeys(keys) {
    const k = this.$.hkeys;
    k.textContent = "";
    for (const c of keys) {
      const cap = document.createElement("span");
      cap.className = "cap";
      cap.textContent = c;
      k.appendChild(cap);
    }
    k.style.opacity = "1";
    if (this._kcTimer) clearTimeout(this._kcTimer);
    this._kcTimer = setTimeout(() => {
      this._kcTimer = 0;
      k.style.opacity = "0";
    }, 900);
  }

  _placeHuman() {
    this.$.human.setAttribute("transform", `translate(${this._hx.toFixed(1)} ${this._hy.toFixed(1)})`);
  }

  _logHuman(name, args) {
    const li = document.createElement("li");
    li.className = "human";
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = "你";
    const code = document.createElement("span");
    code.className = "code";
    const b = document.createElement("b");
    b.textContent = name;
    const a = document.createElement("i");
    a.textContent = args;
    code.append(b, a);
    const ts = document.createElement("span");
    ts.className = "ts";
    ts.textContent = "+" + fmt(this.t) + "s";
    li.append(n, code, ts);
    const list = this.$.list;
    list.appendChild(li);
    const hs = list.querySelectorAll("li.human");
    if (hs.length > 5) hs[0].remove();
    this.$.wrap.setAttribute("data-has", "");
    list.scrollTop = list.scrollHeight;
  }

  _addTok(i) {
    const st = STEPS[i];
    const [name, args] = tokenParts(st);
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tok";
    b.dataset.i = String(i);
    b.dataset.k = kindOf(st.v);
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = String(i + 1).padStart(2, "0");
    const code = document.createElement("span");
    code.className = "code";
    const nm = document.createElement("b");
    nm.textContent = name;
    const ar = document.createElement("i");
    ar.textContent = args;
    code.append(nm, ar);
    const ts = document.createElement("span");
    ts.className = "ts";
    ts.textContent = "+" + fmt(ST[i]) + "s";
    b.append(n, code, ts);
    b.setAttribute("aria-label", `第 ${i + 1} 步 ${name}${args}，${st.note}`);
    li.appendChild(b);
    this.$.list.appendChild(li);
    this.$.wrap.setAttribute("data-has", "");
    return li;
  }

  _syncList(idx) {
    const list = this.$.list;
    let added = false;
    const near = list.scrollHeight - list.scrollTop - list.clientHeight < 48;
    while (this._revealed < idx) {
      this._addTok(++this._revealed);
      added = true;
    }
    if (added && near) {
      const top = list.scrollHeight;
      if (this._rm() || !list.scrollTo) list.scrollTop = top;
      else list.scrollTo({ top, behavior: "smooth" });
    }
    const toks = list.querySelectorAll("button.tok");
    for (const b of toks) {
      const i = Number(b.dataset.i);
      if (i === idx) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
      if (i > idx) b.setAttribute("data-after", "");
      else b.removeAttribute("data-after");
    }
    const cur = list.querySelector('button.tok[aria-current="step"]');
    if (cur && !added) {
      const li = cur.parentElement;
      if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop - 6;
      else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight + 6;
    }
    this.$.count.textContent = `${Math.max(0, idx + 1)}/${STEPS.length}`;
  }

  _keys(keys, p, human) {
    const el = human ? this.$.hkeys : this.$.keys;
    const sig = keys ? keys.join("|") : "";
    if (!human && sig !== this._keysSig) {
      this._keysSig = sig;
      el.textContent = "";
      if (keys) {
        for (const c of keys) {
          const cap = document.createElement("span");
          cap.className = "cap";
          cap.textContent = c;
          el.appendChild(cap);
        }
      }
    }
    if (!keys) {
      el.style.opacity = "0";
      return;
    }
    const a = clamp(p / 0.15) * clamp((1 - p) / 0.22);
    el.style.opacity = String(a);
    el.style.transform = this._rm() ? "none" : `scale(${(0.92 + 0.08 * clamp(p / 0.15)).toFixed(3)})`;
  }

  _render(source) {
    const $ = this.$;
    const rm = this._rm();
    const s = compute(this.t, rm);
    const set = (el, k, v) => el.setAttribute(k, typeof v === "number" ? String(Math.round(v * 100) / 100) : v);

    // 屏幕：准星、轨迹、脉冲
    set($.agent, "transform", `translate(${s.cx.toFixed(1)} ${s.cy.toFixed(1)})`);
    $.agent.classList.toggle("ghost", this._human);
    set($.ring, "r", 20 - 6 * s.press);
    if (s.path) {
      $.trail.removeAttribute("display");
      set($.trailP, "d", `M${s.path.x1.toFixed(1)} ${s.path.y1.toFixed(1)}Q${s.path.qx.toFixed(1)} ${s.path.qy.toFixed(1)} ${s.path.x2} ${s.path.y2}`);
      set($.trailT, "cx", s.path.x2);
      set($.trailT, "cy", s.path.y2);
    } else $.trail.setAttribute("display", "none");
    if (s.pulse) {
      const p = s.pulse.p;
      for (const el of [$.pulseO, $.pulseI]) {
        set(el, "cx", s.pulse.x);
        set(el, "cy", s.pulse.y);
      }
      set($.pulseO, "r", lerp(16, 78, 1 - Math.pow(1 - p, 3)));
      set($.pulseO, "opacity", 0.85 * (1 - p));
      set($.pulseI, "r", lerp(10, 20, p));
      set($.pulseI, "opacity", 0.38 * (1 - p));
    } else {
      $.pulseO.setAttribute("opacity", "0");
      $.pulseI.setAttribute("opacity", "0");
    }
    if (this._human) {
      $.human.removeAttribute("display");
      this._placeHuman();
    } else $.human.setAttribute("display", "none");

    // 屏幕：窗口内容
    $.field.classList.toggle("on", s.focus);
    $.fieldT.textContent = s.q;
    $.fieldPh.setAttribute("display", s.q || s.focus ? "none" : "inline");
    const caretX = 412 + s.q.length * 25;
    set($.caret, "x", caretX);
    $.caret.setAttribute("display", s.focus && !s.pal ? "inline" : "none");
    $.rowEls.forEach((g, i) => {
      set(g, "transform", `translate(0 ${ROW_Y0 + i * ROW_PITCH - s.scroll})`);
      const on = !s.q || ROWS[i].t.includes(s.q);
      g.setAttribute("opacity", on ? "1" : "0.32");
      g.classList.toggle("sel", s.sel === i);
      const showP = s.exp && s.sel === i;
      const bar = g.querySelector(".prog");
      g.querySelector(".prog-bg").setAttribute("opacity", showP ? "1" : "0");
      bar.setAttribute("opacity", showP ? "1" : "0");
      bar.setAttribute("width", String(Math.round(560 * (showP ? s.prog : 0))));
    });
    const viewH = VIEW_BOTTOM - ROW_Y0;
    const contentH = ROWS.length * ROW_PITCH - 10;
    const maxScroll = Math.max(1, contentH - viewH);
    const thumb = Math.round(viewH * (viewH / contentH));
    set($.sbar, "height", thumb);
    set($.sbar, "y", ROW_Y0 + clamp(s.scroll / maxScroll) * (viewH - thumb));
    set($.sbar, "opacity", 0.55 * s.ind);
    if (s.pal) {
      $.pal.removeAttribute("display");
      $.palT.textContent = s.pt;
      $.palPh.setAttribute("display", s.pt ? "none" : "inline");
      set($.palCaret, "x", 392 + s.pt.length * 29);
      const vis = PALETTE.map((l, i) => i).filter((i) => !s.pt || PALETTE[i].includes(s.pt));
      $.palEls.forEach((g, i) => {
        const at = vis.indexOf(i);
        g.setAttribute("display", at < 0 ? "none" : "inline");
        if (at >= 0) {
          set(g, "transform", `translate(0 ${262 + at * 54})`);
          g.querySelector(".pal-hi").setAttribute("opacity", at === 0 ? "1" : "0");
        }
      });
    } else $.pal.setAttribute("display", "none");
    set($.toast, "opacity", s.toast);

    // 键帽
    this._keys(s.keys, s.keyp, false);

    // 动作流与说明
    if (s.idx > this._revealed || s.idx !== this._idx) {
      this._syncList(s.idx);
      if (s.idx !== this._idx) {
        this._idx = s.idx;
        if (s.idx >= 0 && source) {
          const st = STEPS[s.idx];
          const [name, args] = tokenParts(st);
          this._emit("dp-step", { index: s.idx, verb: name, args, source: source === "play" ? "agent" : "seek" });
        }
      }
    }
    const note = this._human ? "你正在操作，Agent 已暂停，点「交还 Agent」继续。" : s.idx < 0 ? "Agent 准备中…" : null;
    $.now.textContent = "";
    if (note) $.now.textContent = note;
    else {
      const b = document.createElement("b");
      b.textContent = `第 ${s.idx + 1} 步`;
      $.now.append(b, ` · ${STEPS[s.idx].note}`);
    }

    // 回放条
    $.range.value = String(Math.round(this.t));
    $.range.style.setProperty("--p", `${((this.t / TOTAL) * 100).toFixed(2)}%`);
    $.range.setAttribute("aria-valuetext", `${fmt(this.t)} 秒，第 ${Math.max(0, s.idx + 1)} 步`);
    $.time.textContent = `${fmt(this.t)} / ${fmt(TOTAL)}s`;

    // 模式与按钮
    const mode = this._modeName();
    if (mode !== this._mode) {
      this._mode = mode;
      const label = { live: "直播中", replay: "回放中", paused: "已暂停", takeover: "人工接管", done: "已完成" }[mode];
      $.chip.dataset.mode = mode;
      $.chipT.textContent = mode === "paused" && s.idx >= 0 ? `已定格 · 第 ${s.idx + 1} 步` : label;
      this._emit("dp-mode", { mode });
    } else if (mode === "paused") {
      $.chipT.textContent = s.idx >= 0 ? `已定格 · 第 ${s.idx + 1} 步` : "已暂停";
    }
    const playing = this._playing;
    $.play.dataset.state = playing ? "playing" : "paused";
    $.play.lastElementChild.textContent = playing ? "暂停" : this.t >= TOTAL ? "再看一遍" : "继续";
    $.take.setAttribute("aria-pressed", String(this._human));
    $.take.lastElementChild.textContent = this._human ? "交还 Agent" : "接管";
    if (this._human) $.screen.setAttribute("data-human", "");
    else $.screen.removeAttribute("data-human");
    $.screen.tabIndex = this._human ? 0 : -1;
    $.screen.setAttribute("aria-label", this._human ? "迷你桌面，接管中：用鼠标点击或按键操作，会记入动作流" : "迷你桌面同步视图");
    if (s.idx >= 0) {
      const [name, args] = tokenParts(STEPS[s.idx]);
      $.sr.textContent = `当前动作：${name}${args}，${STEPS[s.idx].note}`;
    } else $.sr.textContent = "尚无动作";
  }
}

if (!customElements.get("dp-computer-use-stream")) customElements.define("dp-computer-use-stream", DpComputerUseStream);
