/**
 * <dp-web-search-pill> — AI 联网搜索胶囊
 *
 * 灵感来自 aicss.dev 上「AI 联网搜索」组件的整体思路：回答顶部用一枚胶囊交代检索过程，
 * 读完来源后收拢成紧凑标签，点开才展开来源。本实现只参考其交互思路，
 * 站点徽标、动效参数、版式与全部示例文案均为原创自写，未复制任何源码、图形或文案。
 *
 * 流程：拆解检索词 → 正在扫描站点（徽标错峰叠放轮转 + 柔和扫光）→ 已读 N 篇来源（收拢）→ 点击展开来源抽屉。
 *
 * 属性：mode（quick 单轮快搜 | deep 多轮深搜 | none 检索无结果）/ lang（zh | en）/ speed（0.25–4，默认 1）/
 *       open（检索完成后自动展开）/ manual（不自动播放，直接给出完成态）/ theme="dark" / reduced-motion
 * 属性对象：sources（来源数组）、queries（检索词数组）
 *   来源字段：domain、title、excerpt、mark（摘录里要高亮的原文片段）、trust（official|academic|media|community|personal）、glyph、url
 * 方法：replay()、open()、close()、toggle()、reveal(index)
 * 事件：dp-phase、dp-done、dp-toggle
 */

const TRUST = {
  official: 3,
  academic: 3,
  media: 2,
  community: 1,
  personal: 1,
};

// 站点徽标：8 枚原创纯 SVG 图形，颜色由色相驱动（虚构站点，不对应任何真实品牌）
const GLYPHS = {
  leaf: '<path d="M6.5 17.5c0-6.5 3.8-10.5 11-11.5 0 7.5-3.8 11.5-10.3 11.5z"/><path d="M6.5 17.5l5.5-5.5"/>',
  wave: '<path d="M4 9.5c2.5-2.6 4.5 2.6 8 0s5.5 2.6 8 0"/><path d="M4 14.5c2.5-2.6 4.5 2.6 8 0s5.5 2.6 8 0"/>',
  book: '<path d="M4.5 6h5a2 2 0 0 1 2 2v10a2 2 0 0 0-2-2h-5z"/><path d="M19.5 6h-5a2 2 0 0 0-2 2v10a2 2 0 0 1 2-2h5z"/>',
  bolt: '<path d="M13 4 6.5 13h4.8l-.8 7 7-9.5h-4.8z" fill="currentColor"/>',
  grid: '<rect x="5" y="5" width="6" height="6" rx="1.6" fill="currentColor"/><rect x="13" y="5" width="6" height="6" rx="1.6" fill="currentColor" opacity=".55"/><rect x="5" y="13" width="6" height="6" rx="1.6" fill="currentColor" opacity=".55"/><rect x="13" y="13" width="6" height="6" rx="1.6" fill="currentColor"/>',
  spark: '<path d="M12 4.5l1.8 5.7 5.7 1.8-5.7 1.8L12 19.5l-1.8-5.7L4.5 12l5.7-1.8z" fill="currentColor"/>',
  ring: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/>',
  tri: '<path d="M12 5.5l7 12.5H5z"/>',
};
const GLYPH_KEYS = Object.keys(GLYPHS);
const HUES = [28, 205, 152, 268, 342, 96, 178, 48];

const TEXT = {
  zh: {
    decompose: "正在拆解问题",
    scan: (d) => "正在扫描 " + d,
    round2: "第 2 轮 · 补充检索",
    done: (n) => "已读 " + n + " 篇来源",
    doneDeep: (n) => "两轮检索 · 已读 " + n + " 篇",
    none: "未找到相关来源",
    sources: "来源",
    queries: "检索词",
    added: "追加",
    again: "重新检索",
    round: (n) => "第 " + n + " 轮",
    round2Title: "补充检索",
    emptyTitle: "换个说法再试试",
    emptyBody: "没有找到足够可靠的网页，回答只会依据已有知识。",
    tips: ["去掉限定词", "放宽时间范围", "换成英文关键词"],
    trust: { official: "官方", academic: "学术", media: "媒体", community: "社区", personal: "个人" },
    expand: "展开来源",
    collapse: "收起来源",
    liveStart: "正在联网检索",
    liveNone: "检索完成，没有找到相关来源",
    liveDone: (n) => "检索完成，已读 " + n + " 篇来源",
    queryList: "检索词列表",
    sourceList: "来源列表",
    more: (n) => "另有 " + n + " 篇",
    queries0: [
      "手冲 研磨度 对照",
      "研磨粗细 萃取时间 关系",
      "粉水比 水温 调整顺序",
      "过萃 欠萃 判断方法",
      "锥形 平底 滤杯 研磨差异",
    ],
    sources0: [
      { domain: "beanatlas.org", title: "研磨度速查：从细到粗的五档对照", excerpt: "手冲常用中细到中等研磨，颗粒接近粗砂糖；若水流过快、口感发酸，先调细一档再测试。", mark: "先调细一档", trust: "official", glyph: "leaf" },
      { domain: "ledgerdaily.com", title: "家用磨豆机实测：刻度数字并不通用", excerpt: "同一刻度在不同磨豆机上差异很大，建议以萃取时间为准，总时长 2:30 至 3:30 较稳妥。", mark: "以萃取时间为准", trust: "media", glyph: "book" },
      { domain: "harborfoodlab.edu", title: "颗粒大小与萃取率的关系", excerpt: "颗粒越细，比表面积越大，萃取越快；过细会让细粉堵塞滤纸，出水变慢并带来苦涩。", mark: "细粉堵塞滤纸", trust: "academic", glyph: "ring" },
      { domain: "pourovercorner.net", title: "一次只改一个变量：手冲调参记录帖", excerpt: "先固定粉水比 1:15 与水温，只动研磨；每次记录总时长与口感，三杯之内通常能找到方向。", mark: "只动研磨", trust: "community", glyph: "wave" },
      { domain: "slowmornings.blog", title: "我为什么把研磨调细了两格", excerpt: "浅烘豆更硬，需要比深烘再细一些；深烘豆容易出苦，宁可略粗。", mark: "浅烘豆更硬", trust: "personal", glyph: "spark" },
      { domain: "brewstandards.org", title: "冲煮参数参考范围", excerpt: "粉水比 1:15 至 1:17、水温 90 至 96 度，是多数手冲方案的通用区间。", mark: "1:15 至 1:17", trust: "official", glyph: "grid" },
      { domain: "kettlecup.com", title: "滤杯形状如何影响水流", excerpt: "锥形滤杯出水较慢，宜略粗；平底滤杯出水均匀，可略细。", mark: "锥形滤杯出水较慢", trust: "media", glyph: "tri" },
      { domain: "grindersforum.net", title: "过萃与欠萃的口感判断", excerpt: "发酸、发涩多为欠萃；发苦、发干多为过萃，先调研磨再调水温。", mark: "发酸、发涩多为欠萃", trust: "community", glyph: "bolt" },
    ],
  },
  en: {
    decompose: "Breaking down the question",
    scan: (d) => "Scanning " + d,
    round2: "Round 2 · follow-up search",
    done: (n) => "Read " + n + " sources",
    doneDeep: (n) => "2 rounds · read " + n,
    none: "No relevant sources",
    sources: "Sources",
    queries: "Queries",
    added: "added",
    again: "Search again",
    round: (n) => "Round " + n,
    round2Title: "follow-up",
    emptyTitle: "Try different wording",
    emptyBody: "No reliable pages turned up, so the answer will rely on what the model already knows.",
    tips: ["Drop qualifiers", "Widen the date range", "Try other keywords"],
    trust: { official: "Official", academic: "Academic", media: "News", community: "Forum", personal: "Blog" },
    expand: "Show sources",
    collapse: "Hide sources",
    liveStart: "Searching the web",
    liveNone: "Search finished, no relevant sources found",
    liveDone: (n) => "Search finished, read " + n + " sources",
    queryList: "Search queries",
    sourceList: "Source list",
    more: (n) => n + " more",
    queries0: [
      "pour-over grind size chart",
      "grind size brew time relation",
      "ratio water temperature order",
      "under over extraction signs",
      "cone flat dripper grind gap",
    ],
    sources0: [
      { domain: "beanatlas.org", title: "Grind size cheat sheet: five steps from fine to coarse", excerpt: "Pour-over usually sits between medium-fine and medium, close to coarse sugar. If water runs through fast and tastes sour, go one step finer and retest.", mark: "go one step finer", trust: "official", glyph: "leaf" },
      { domain: "ledgerdaily.com", title: "Home grinders tested: dial numbers do not transfer", excerpt: "The same setting differs a lot between grinders, so anchor on brew time instead: a total of 2:30 to 3:30 is a safe window.", mark: "anchor on brew time", trust: "media", glyph: "book" },
      { domain: "harborfoodlab.edu", title: "Particle size and extraction yield", excerpt: "Finer particles expose more surface and extract faster; too fine and the fines clog the filter, slowing the flow and adding bitterness.", mark: "fines clog the filter", trust: "academic", glyph: "ring" },
      { domain: "pourovercorner.net", title: "Change one variable at a time: a tuning log", excerpt: "Lock the 1:15 ratio and the temperature, move only the grind, and note time and taste for each cup. Three cups usually show the direction.", mark: "move only the grind", trust: "community", glyph: "wave" },
      { domain: "slowmornings.blog", title: "Why I went two clicks finer", excerpt: "Light roasts are harder and want a finer grind than dark roasts. Dark roasts turn bitter quickly, so err coarse.", mark: "Light roasts are harder", trust: "personal", glyph: "spark" },
      { domain: "brewstandards.org", title: "Reference ranges for brewing", excerpt: "A ratio of 1:15 to 1:17 and water at 90 to 96 degrees covers most pour-over recipes.", mark: "1:15 to 1:17", trust: "official", glyph: "grid" },
      { domain: "kettlecup.com", title: "How dripper shape changes flow", excerpt: "Cone drippers drain slowly and suit a slightly coarser grind; flat-bed drippers drain evenly and can go finer.", mark: "Cone drippers drain slowly", trust: "media", glyph: "tri" },
      { domain: "grindersforum.net", title: "Reading under- and over-extraction by taste", excerpt: "Sour and astringent usually means under-extracted; bitter and dry means over-extracted. Fix the grind first, then the temperature.", mark: "Sour and astringent", trust: "community", glyph: "bolt" },
    ],
  },
};

const ICON_SEARCH = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.2"/><path d="m10.3 10.3 3 3"/></svg>';

const STYLES = `
:host {
  display: block; width: 100%; max-width: 440px; min-width: 0;
  --_bg: var(--dp-surface, #ffffff);
  --_wash: var(--dp-surface-subtle, #f4f3f0);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #74736d);
  --_accent: var(--dp-accent, #2f5be7);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_ease: cubic-bezier(0.23, 1, 0.32, 1);
  --_soft: cubic-bezier(0.4, 0.05, 0.2, 1);
  color: var(--_ink);
  font-family: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Segoe UI", sans-serif);
  font-size: 13px; line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #1c1c1f);
  --_wash: var(--dp-surface-subtle, #27272b);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9c9b95);
  --_accent: var(--dp-accent, #7fa2ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.13));
}
*, *::before, *::after { box-sizing: border-box; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-align: left; }
.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; clip: rect(0 0 0 0); clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

.root { position: relative; display: block; }

/* ---------- 胶囊 ---------- */
.pill {
  position: relative; display: inline-flex; align-items: center; gap: 8px;
  max-width: 100%; min-height: 36px; padding: 0 12px 0 11px;
  border: 1px solid var(--_line); border-radius: 999px;
  background: var(--_bg); color: var(--_ink);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--_ink) 7%, transparent), 0 8px 18px -10px color-mix(in srgb, var(--_ink) 20%, transparent);
  white-space: nowrap; overflow: hidden;
  transition: width 340ms var(--_ease), background-color 180ms ease-out, border-color 180ms ease-out, transform 140ms var(--_ease);
  -webkit-tap-highlight-color: transparent;
}
.pill[data-state="busy"] { min-width: min(100%, 300px); cursor: progress; }
.pill:active:not([data-state="busy"]) { transform: scale(0.98); }
.pill::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: linear-gradient(100deg, transparent 30%, color-mix(in srgb, var(--_accent) 15%, transparent) 50%, transparent 70%);
  transform: translateX(-100%);
}
.pill[data-state="busy"]::after { opacity: 1; animation: sweep 1.9s var(--_soft) infinite; }

.lead { position: relative; flex: none; width: 16px; height: 16px; }
.lead svg { position: absolute; inset: 0; width: 16px; height: 16px; transition: opacity 200ms ease-out, transform 260ms var(--_ease); }
.i-spin { color: var(--_accent); animation: spin 0.95s linear infinite; }
.i-ok { color: var(--_accent); opacity: 0; transform: scale(0.8); }
.i-none { color: var(--_muted); opacity: 0; transform: scale(0.8); }
.i-ok path { stroke-dasharray: 14; stroke-dashoffset: 14; transition: stroke-dashoffset 380ms var(--_ease) 120ms; }
.pill[data-state="done"] .i-spin, .pill[data-state="none"] .i-spin { opacity: 0; animation: none; }
.pill[data-state="done"] .i-ok { opacity: 1; transform: none; }
.pill[data-state="done"] .i-ok path { stroke-dashoffset: 0; }
.pill[data-state="none"] .i-none { opacity: 1; transform: none; }


.lbl { flex: 1 1 auto; min-width: 0; font-weight: 550; letter-spacing: 0.005em; font-variant-numeric: tabular-nums; }
.pill[data-state="busy"] .txt {
  color: transparent; background-clip: text; -webkit-background-clip: text;
  background-image: linear-gradient(100deg, var(--_muted) 0%, var(--_muted) 38%, var(--_ink) 50%, var(--_muted) 62%, var(--_muted) 100%);
  background-size: 260% 100%; animation: shimmer 2s linear infinite;
}
.txt { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pill[data-state="none"] .lbl { color: var(--_muted); }

/* 站点徽标叠放 */
.stack { position: relative; flex: none; height: 24px; --step: 14px; --n: 0; width: calc(24px + (var(--n) - 1) * var(--step)); }
.stack[data-n="0"] { width: 0; }
.pill[data-state="done"] .stack { --step: 14px; }
.bd {
  position: absolute; left: 0; top: 0; width: 24px; height: 24px; border-radius: 50%;
  display: grid; place-items: center; --i: 0; --h: 200;
  background: hsl(var(--h) 66% 92%); color: hsl(var(--h) 52% 36%);
  box-shadow: 0 0 0 2px var(--_bg);
  transform: translateX(calc(var(--i) * var(--step)));
  transition: transform 460ms var(--_ease), opacity 280ms ease-out, box-shadow 200ms ease-out;
}
:host([theme="dark"]) .bd { background: hsl(var(--h) 34% 24%); color: hsl(var(--h) 72% 76%); }
.bd svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.bd[data-s="pre"] { opacity: 0; transform: translateX(calc(var(--i) * var(--step) + 16px)) scale(0.92); }
.bd[data-s="out"] { opacity: 0; transform: translateX(calc(-1 * var(--step))) scale(0.92); }
.bd.ghost { background: transparent; color: var(--_muted); box-shadow: 0 0 0 2px var(--_bg), inset 0 0 0 1.5px var(--_line); }
.bd.ghost svg { opacity: 0.6; }
.pill[data-state="busy"] .bd[data-front]::after {
  content: ""; position: absolute; inset: -2px; border-radius: 50%; border: 1.5px solid var(--_accent);
  opacity: 0; animation: ping 1.3s var(--_ease) infinite;
}
.more { flex: none; font-size: 12px; font-weight: 600; color: var(--_muted); font-variant-numeric: tabular-nums; margin-left: -2px; }
.more[hidden] { display: none; }

.chev { flex: none; display: none; width: 14px; height: 14px; color: var(--_muted); transition: transform 320ms var(--_ease); }
.pill:not([data-state="busy"]) .chev { display: block; }
.pill[aria-expanded="true"] .chev { transform: rotate(180deg); }

/* ---------- 检索词 ---------- */
.qwrap { display: grid; grid-template-rows: 1fr; margin-top: 8px; transition: grid-template-rows 380ms var(--_ease), margin-top 380ms var(--_ease), opacity 240ms ease-out; }
.qwrap[data-collapsed] { grid-template-rows: 0fr; margin-top: 0; opacity: 0; }
.qrow { min-height: 0; overflow: hidden; display: flex; flex-wrap: wrap; gap: 6px; padding: 1px; }
.chip {
  display: inline-flex; align-items: center; gap: 5px; max-width: 100%; min-width: 0; height: 24px; padding: 0 9px;
  border-radius: 999px; background: var(--_wash); color: var(--_muted); font-size: 12px;
  box-shadow: inset 0 0 0 1px transparent;
  opacity: 0; transform: translateY(5px) scale(0.96); filter: blur(2px);
  transition: opacity 320ms ease-out, transform 380ms var(--_ease), filter 320ms ease-out;
}
.chip[data-in] { opacity: 1; transform: none; filter: none; }
.chip > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chip svg { flex: none; }
.chip.add { color: var(--_ink); background: color-mix(in srgb, var(--_accent) 12%, var(--_bg)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--_accent) 32%, transparent); }
.chip b { flex: none; font-weight: 600; font-size: 11px; color: var(--_accent); }

/* ---------- 来源抽屉 ---------- */
.drawer { display: grid; grid-template-rows: 0fr; margin-top: 0; opacity: 0; visibility: hidden; transition: grid-template-rows 420ms var(--_ease), margin-top 420ms var(--_ease), opacity 220ms ease-out, visibility 0s linear 420ms; }
.drawer[data-open] { grid-template-rows: 1fr; margin-top: 8px; opacity: 1; visibility: visible; transition-delay: 0s; }
.sheet { min-height: 0; overflow: hidden; padding: 0 2px 10px; margin: 0 -2px -10px; }
.panel {
  border: 1px solid var(--_line); border-radius: calc(var(--_radius) + 4px); background: var(--_bg); padding: 12px;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--_ink) 6%, transparent), 0 14px 30px -16px color-mix(in srgb, var(--_ink) 26%, transparent);
}
.dh { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0 2px 8px; }
.dh h3 { margin: 0; font-size: 13px; font-weight: 650; }
.dh span { color: var(--_muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.dq { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 10px; padding: 0; list-style: none; }
.dq .chip { opacity: 1; transform: none; filter: none; }
.list { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; max-height: min(400px, 58vh); overflow: auto; overscroll-behavior: contain; padding: 2px; scrollbar-width: thin; }
.rd { margin: 4px 2px 0; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; color: var(--_muted); display: flex; align-items: center; gap: 8px; }
.rd::after { content: ""; flex: 1; height: 1px; background: var(--_line); }
.card {
  display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 10px; padding: 10px 11px;
  border-radius: var(--_radius); background: var(--_wash); box-shadow: inset 0 0 0 1px transparent;
  opacity: 0; transform: translateY(8px) scale(0.98);
  transition: opacity 260ms ease-out, transform 420ms var(--_ease), box-shadow 180ms ease-out, background-color 180ms ease-out;
}
.drawer[data-open] .card { opacity: 1; transform: none; transition-delay: calc(var(--k, 0) * 48ms + 60ms), calc(var(--k, 0) * 48ms + 60ms), 0s, 0s; }
.card .bd { position: relative; width: 28px; height: 28px; transform: none; box-shadow: 0 0 0 1px var(--_line); }
.card .bd svg { width: 17px; height: 17px; }
.card.flash { box-shadow: inset 0 0 0 1.5px var(--_accent); }
.cb { min-width: 0; }
.meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.dom { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--_muted); }
.trust { flex: none; display: inline-flex; align-items: center; gap: 3px; font-size: 11px; font-weight: 600; color: var(--_muted); }
.trust i { display: block; width: 9px; height: 4px; border-radius: 2px; background: var(--_line); }
.trust i[data-on] { background: var(--_accent); }
.trust b { font-weight: 600; margin-left: 3px; color: var(--_ink); }
.ttl { margin-top: 2px; font-size: 14px; font-weight: 620; line-height: 1.35; overflow-wrap: anywhere; }
.ttl a { color: inherit; text-decoration: none; }
.exc { margin: 4px 0 0; color: var(--_muted); font-size: 13px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.exc mark { color: var(--_ink); background: color-mix(in srgb, var(--_accent) 20%, transparent); border-radius: 3px; padding: 0 2px; margin: 0 -1px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.empty { padding: 6px 4px 4px; }
.empty strong { display: block; font-size: 14px; font-weight: 650; }
.empty p { margin: 4px 0 10px; color: var(--_muted); }
.tips { display: flex; flex-wrap: wrap; gap: 6px; }
.tips span { height: 26px; display: inline-flex; align-items: center; padding: 0 10px; border-radius: 999px; background: var(--_wash); font-size: 12px; color: var(--_ink); }
.foot { display: flex; justify-content: flex-end; margin-top: 10px; }
.again { height: 30px; padding: 0 12px; border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--_ink); box-shadow: inset 0 0 0 1px var(--_line); transition: background-color 160ms ease-out, transform 140ms var(--_ease); }
.again:active { transform: scale(0.97); }

@media (hover: hover) and (pointer: fine) {
  .pill:not([data-state="busy"]):hover { background: color-mix(in srgb, var(--_wash) 70%, var(--_bg)); }
  .pill:not([data-state="busy"]):hover .chev { color: var(--_ink); }
  .card:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--_accent) 38%, transparent); }
  .ttl a:hover { text-decoration: underline; text-underline-offset: 2px; }
  .again:hover { background: var(--_wash); }
}

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes sweep { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes shimmer { from { background-position: 130% 0; } to { background-position: -130% 0; } }
@keyframes ping { 0% { opacity: 0.6; transform: scale(0.9); } 70%, 100% { opacity: 0; transform: scale(1.45); } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; transition-delay: 0s !important; }
  .pill::after { display: none; }
  .pill[data-state="busy"] .txt { color: var(--_muted); background: none; }
  .chip, .card { transform: none !important; filter: none !important; transition: opacity 140ms linear !important; }
  .drawer { transition: opacity 140ms linear !important; }
  .bd[data-s="pre"], .bd[data-s="out"] { transform: translateX(calc(var(--i) * var(--step))); }
}
:host([reduced-motion]) *, :host([reduced-motion]) *::before, :host([reduced-motion]) *::after { animation: none !important; transition-duration: 0.01ms !important; transition-delay: 0s !important; }
:host([reduced-motion]) .pill::after { display: none; }
:host([reduced-motion]) .pill[data-state="busy"] .txt { color: var(--_muted); background: none; }
:host([reduced-motion]) .chip, :host([reduced-motion]) .card { transform: none !important; filter: none !important; transition: opacity 140ms linear !important; }
:host([reduced-motion]) .drawer { transition: opacity 140ms linear !important; }
:host([reduced-motion]) .bd[data-s="pre"], :host([reduced-motion]) .bd[data-s="out"] { transform: translateX(calc(var(--i) * var(--step))); }
`;

function safeUrl(u) {
  try {
    const url = new URL(String(u));
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function glyphSvg(key) {
  const k = Object.hasOwn(GLYPHS, key) ? key : "ring";
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + GLYPHS[k] + "</svg>";
}

function normalizeSource(s, i) {
  const o = s && typeof s === "object" ? s : {};
  const str = (v) => (typeof v === "string" ? v : "");
  return {
    domain: str(o.domain),
    title: str(o.title),
    excerpt: str(o.excerpt),
    mark: str(o.mark),
    trust: typeof o.trust === "string" && Object.hasOwn(TRUST, o.trust) ? o.trust : "community",
    glyph: typeof o.glyph === "string" && Object.hasOwn(GLYPHS, o.glyph) ? o.glyph : GLYPH_KEYS[i % GLYPH_KEYS.length],
    url: safeUrl(o.url),
    hue: HUES[i % HUES.length],
    key: "s" + i,
  };
}

export class DpWebSearchPill extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "lang", "speed", "open", "manual"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._timers = new Set();
    this._anims = new Set();
    this._run = 0;
    this._raf = 0;
    this._morphT = 0;
    this._labelT = 0;
    this._openT = 0;
    this._seen = [];
    this._els = new Map();
    this._phase = "idle";
    this._isOpen = false;
    this._sources = null;
    this._queries = null;
    this._plan = null;
    this._instant = false;
    this._selfOpen = false;
  }

  /* ---------- 生命周期 ---------- */
  connectedCallback() {
    if (!this._built) this._build();
    this._start();
  }

  disconnectedCallback() {
    this._stop();
  }

  attributeChangedCallback(name, old, next) {
    if (old === next || !this._built || !this.isConnected) return;
    if (name === "open") {
      if (this._selfOpen) return;
      this._setOpen(next !== null, false);
      return;
    }
    this._start();
  }

  _stop() {
    this._run++;
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    for (const a of this._anims) a.cancel();
    this._anims.clear();
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._morphT = 0;
    this._labelT = 0;
    this._openT = 0;
    if (this._built) this.$.pill.style.width = "";
  }

  /* ---------- 数据 ---------- */
  get mode() {
    const m = this.getAttribute("mode");
    return m === "deep" || m === "none" ? m : "quick";
  }
  set mode(v) { this.setAttribute("mode", v); }
  get lang() { return this.getAttribute("lang") === "en" ? "en" : "zh"; }
  set lang(v) { this.setAttribute("lang", v); }
  get T() { return Object.hasOwn(TEXT, this.lang) ? TEXT[this.lang] : TEXT.zh; }
  get speed() {
    const n = Number(this.getAttribute("speed"));
    return Number.isFinite(n) && n > 0 ? Math.min(4, Math.max(0.25, n)) : 1;
  }
  get sources() { return this._sources; }
  set sources(v) {
    this._sources = Array.isArray(v) && v.length ? v.slice(0, 12) : null;
    if (this._built && this.isConnected) this._start();
  }
  get queries() { return this._queries; }
  set queries(v) {
    this._queries = Array.isArray(v) && v.length ? v.filter((q) => typeof q === "string").slice(0, 6) : null;
    if (this._built && this.isConnected) this._start();
  }
  get phase() { return this._phase; }
  get isOpen() { return this._isOpen; }

  _reduced() {
    return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _makePlan() {
    const T = this.T;
    const mode = this.mode;
    const all = (this._sources || T.sources0).map(normalizeSource);
    const qs = this._queries || T.queries0;
    if (mode === "none") {
      const ghosts = T.sources0.slice(0, 3).map(normalizeSource).map((s) => ({ ...s, ghost: true, key: "g" + s.key }));
      return { mode, q1: qs.slice(0, 3), q2: [], r1: [], r2: [], ghosts };
    }
    if (mode === "deep" && all.length >= 4 && qs.length >= 3) {
      const half = Math.ceil(all.length / 2);
      const split = qs.length >= 4 ? qs.length - 2 : qs.length - 1;
      return { mode, q1: qs.slice(0, split), q2: qs.slice(split), r1: all.slice(0, half), r2: all.slice(half), ghosts: [] };
    }
    return { mode: "quick", q1: qs.slice(0, 2), q2: [], r1: all.slice(0, 4), r2: [], ghosts: [] };
  }

  /* ---------- 公开方法 ---------- */
  replay() { this._start(); }
  open() { this._setOpen(true, false); }
  close() { this._setOpen(false, false); }
  toggle() { this._setOpen(!this._isOpen, false); }
  reveal(index) {
    if (this._phase !== "done") return;
    this._setOpen(true, false);
    const card = this.$.list.querySelectorAll(".card")[index];
    if (!card) return;
    card.focus({ preventScroll: true });
    card.scrollIntoView?.({ block: "nearest", behavior: this._reduced() ? "auto" : "smooth" });
    card.classList.add("flash");
    this._later(() => card.classList.remove("flash"), 1400);
  }

  /* ---------- 定时与动画的统一托管 ---------- */
  _later(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }
  _unlater(id) {
    if (!id) return;
    clearTimeout(id);
    this._timers.delete(id);
  }
  _wait(ms, run) {
    const f = this._reduced() ? 0.5 : 1;
    return new Promise((res) => {
      const id = setTimeout(() => {
        this._timers.delete(id);
        res(run === this._run);
      }, (ms * f) / this.speed);
      this._timers.add(id);
    });
  }
  _anim(el, frames, opts) {
    if (!el.animate) return null;
    const a = el.animate(frames, opts);
    this._anims.add(a);
    a.addEventListener("finish", () => this._anims.delete(a));
    a.addEventListener("cancel", () => this._anims.delete(a));
    return a;
  }

  /* ---------- 构建（只做一次，监听也只绑一次） ---------- */
  _build() {
    this._built = true;
    const uid = "d" + Math.random().toString(36).slice(2, 7);
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="root">
        <button class="pill" type="button" data-state="busy" aria-controls="${uid}" aria-disabled="true">
          <span class="lead" aria-hidden="true">
            <svg class="i-spin" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-opacity=".22" stroke-width="2"/><path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <svg class="i-ok" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" fill="currentColor" fill-opacity=".14"/><path d="M4.9 8.3l2.2 2.2 4-4.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <svg class="i-none" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.4 2.4"/><path d="M5.6 8h4.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </span>
          <span class="lbl"><span class="txt" data-dp-clip-ok="1"></span></span>
          <span class="stack" data-n="0" aria-hidden="true"></span>
          <span class="more" hidden aria-hidden="true"></span>
          <svg class="chev" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 5.2l4 3.8 4-3.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="qwrap"><div class="qrow" role="list" data-dp-clip-ok="1"></div></div>
        <div class="drawer" id="${uid}" inert>
          <div class="sheet" data-dp-clip-ok="1"><div class="panel"></div></div>
        </div>
        <span class="sr" aria-live="polite"></span>
      </div>`;
    const q = (s) => this.shadowRoot.querySelector(s);
    this.$ = { pill: q(".pill"), txt: q(".txt"), lbl: q(".lbl"), stack: q(".stack"), more: q(".more"), qwrap: q(".qwrap"), qrow: q(".qrow"), drawer: q(".drawer"), panel: q(".panel"), sr: q(".sr"), list: document.createElement("ul") };
    this.$.pill.addEventListener("click", () => {
      if (this._phase !== "done" && this._phase !== "none") return;
      this._setOpen(!this._isOpen, true);
    });
    this.$.pill.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && (this._phase === "done" || this._phase === "none")) {
        e.preventDefault();
        this._setOpen(true, false);
        this.$.list.querySelector(".card")?.focus({ preventScroll: true });
      } else if (e.key === "Escape" && this._isOpen) {
        e.preventDefault();
        this._setOpen(false, false);
      }
    });
    this.$.drawer.addEventListener("keydown", (e) => this._drawerKey(e));
    this.$.drawer.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest(".again")) this._start();
    });
  }

  _drawerKey(e) {
    const cards = [...this.$.list.querySelectorAll(".card")];
    const cur = cards.indexOf(this.shadowRoot.activeElement?.closest?.(".card") ?? null);
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(cards.length - 1, cur + 1);
    else if (e.key === "ArrowUp") next = cur <= 0 ? -2 : cur - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = cards.length - 1;
    else if (e.key === "Escape") {
      e.preventDefault();
      this._setOpen(false, false);
      this.$.pill.focus({ preventScroll: true });
      return;
    } else return;
    if (!cards.length) return;
    e.preventDefault();
    if (next === -2) this.$.pill.focus({ preventScroll: true });
    else cards[next]?.focus({ preventScroll: false });
  }

  /* ---------- 播放 ---------- */
  _start() {
    this._stop();
    this._resetScene();
    this._plan = this._makePlan();
    if (this.hasAttribute("manual")) this._showFinal();
    else this._play();
  }

  _resetScene() {
    const { pill, txt, stack, more, qrow, qwrap, drawer, panel } = this.$;
    this._seen = [];
    this._els.clear();
    stack.textContent = "";
    stack.dataset.n = "0";
    stack.style.setProperty("--n", "0");
    more.hidden = true;
    qrow.textContent = "";
    qwrap.removeAttribute("data-collapsed");
    panel.textContent = "";
    drawer.removeAttribute("data-open");
    drawer.inert = true;
    if (this._isOpen || this.hasAttribute("open") && this._didOpen) {
      this._selfOpen = true;
      this.removeAttribute("open");
      this._selfOpen = false;
    }
    this._isOpen = false;
    pill.dataset.state = "busy";
    pill.setAttribute("aria-disabled", "true");
    pill.removeAttribute("aria-expanded");
    pill.setAttribute("aria-busy", "true");
    pill.removeAttribute("aria-label");
    txt.textContent = "";
    this._phase = "idle";
  }

  _setPhase(p) {
    this._phase = p;
    this.dispatchEvent(new CustomEvent("dp-phase", { detail: { phase: p, mode: this.mode }, bubbles: true, composed: true }));
  }

  _announce(text) {
    this.$.sr.textContent = text;
  }

  async _play() {
    const run = this._run;
    const T = this.T;
    const plan = this._plan;
    const w = (ms) => this._wait(ms, run);
    this._setPhase("decompose");
    this._setLabelNow(T.decompose);
    this._announce(T.liveStart);
    for (const q of plan.q1) {
      this._addChip(q, false);
      if (!(await w(170))) return;
    }
    if (!(await w(560))) return;

    this._setPhase("scan");
    const first = plan.mode === "none" ? plan.ghosts : plan.r1;
    const per = plan.mode === "deep" ? 540 : 640;
    if (!(await this._scan(first, per, run))) return;

    if (plan.q2.length && plan.r2.length) {
      if (!(await w(260))) return;
      this._label(T.round2);
      for (const q of plan.q2) {
        this._addChip(q, true);
        if (!(await w(200))) return;
      }
      if (!(await w(620))) return;
      if (!(await this._scan(plan.r2, per, run))) return;
    }
    if (!(await w(360))) return;
    this._finish(false);
  }

  async _scan(list, per, run) {
    const T = this.T;
    for (const item of list) {
      this._label(T.scan(item.domain));
      this._seen.push(item);
      this._layout();
      if (!(await this._wait(per, run))) return false;
    }
    return true;
  }

  _showFinal() {
    const plan = this._plan;
    for (const q of plan.q1) this._addChip(q, false, true);
    for (const q of plan.q2) this._addChip(q, true, true);
    this._seen = plan.mode === "none" ? [] : plan.r1.concat(plan.r2);
    this._finish(true);
  }

  /* ---------- 视图更新 ---------- */
  _setLabelNow(text) {
    this.$.txt.textContent = text;
  }

  // 文字换档：旧字上滑淡出，新字自下而上入场；extra 在换字瞬间一并改版面，并带胶囊宽度过渡
  _label(text, extra) {
    const el = this.$.txt;
    if (!extra && el.textContent === text) return;
    this._unlater(this._labelT);
    this._labelT = 0;
    if (this._instant || !el.animate) {
      this._morph(() => { el.textContent = text; extra?.(); });
      return;
    }
    const reduced = this._reduced();
    const out = this._anim(el, reduced ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: "translateY(-5px)", filter: "blur(2px)" }], { duration: 110, easing: "ease-out", fill: "forwards" });
    this._labelT = this._later(() => {
      this._labelT = 0;
      this._morph(() => { el.textContent = text; extra?.(); });
      out?.cancel();
      this._anim(el, reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(6px)", filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    }, reduced ? 70 : 110);
  }

  _morph(mutate) {
    const p = this.$.pill;
    if (this._reduced() || this._instant) {
      mutate();
      return;
    }
    const w0 = p.getBoundingClientRect().width;
    p.style.width = "";
    mutate();
    const w1 = p.getBoundingClientRect().width;
    if (Math.abs(w0 - w1) < 1) return;
    p.style.transition = "none";
    p.style.width = w0 + "px";
    void p.offsetWidth;
    p.style.transition = "";
    p.style.width = w1 + "px";
    this._unlater(this._morphT);
    this._morphT = this._later(() => {
      this._morphT = 0;
      p.style.width = "";
    }, 420);
  }

  _addChip(text, added, instant) {
    const T = this.T;
    const c = document.createElement("span");
    c.className = "chip" + (added ? " add" : "");
    c.setAttribute("role", "listitem");
    c.insertAdjacentHTML("afterbegin", ICON_SEARCH);
    const s = document.createElement("span");
    s.textContent = text;
    c.append(s);
    if (added) {
      const b = document.createElement("b");
      b.textContent = T.added;
      c.append(b);
    }
    this.$.qrow.append(c);
    if (instant) {
      c.dataset.in = "";
    } else {
      void c.offsetWidth;
      c.dataset.in = "";
    }
  }

  _makeBadge(item) {
    const b = document.createElement("span");
    b.className = "bd" + (item.ghost ? " ghost" : "");
    b.style.setProperty("--h", String(item.hue));
    b.innerHTML = glyphSvg(item.glyph);
    return b;
  }

  // 徽标叠放：只保留最近 max 枚，新的从右侧滑入，最旧的向左淡出
  _layout() {
    const done = this._phase === "done";
    const max = 4;
    const n = this._seen.length;
    const start = Math.max(0, n - max);
    const fresh = [];
    this._seen.forEach((it, k) => {
      let el = this._els.get(it.key);
      if (k < start) {
        if (el && el.dataset.s !== "out") {
          el.dataset.s = "out";
          el.style.setProperty("--i", "-1");
          el.style.zIndex = "0";
          el.removeAttribute("data-front");
          const key = it.key;
          this._later(() => {
            const cur = this._els.get(key);
            if (cur && cur.dataset.s === "out") {
              cur.remove();
              this._els.delete(key);
            }
          }, 560);
        }
        return;
      }
      if (!el || el.dataset.s === "out") {
        if (el) el.remove();
        el = this._makeBadge(it);
        el.dataset.s = this._instant ? "in" : "pre";
        this._els.set(it.key, el);
        this.$.stack.append(el);
        fresh.push(el);
      }
      el.style.setProperty("--i", String(k - start));
      el.style.zIndex = String(k - start + 1);
      if (k === n - 1) el.setAttribute("data-front", "");
      else el.removeAttribute("data-front");
    });
    const vis = n - start;
    this.$.stack.style.setProperty("--n", String(vis));
    this.$.stack.dataset.n = String(vis);
    if (fresh.length) {
      void this.$.stack.offsetWidth;
      for (const el of fresh) el.dataset.s = "in";
    }
    const real = this._seen.filter((s) => !s.ghost).length;
    const extra = done ? real - vis : 0;
    this.$.more.hidden = extra <= 0;
    if (extra > 0) this.$.more.textContent = "+" + extra;
  }

  // 收拢：徽标收紧、文字改成「已读 N 篇来源」、检索词折起、抽屉备好
  _finish(instant) {
    const T = this.T;
    const plan = this._plan;
    const { pill } = this.$;
    const real = plan.mode === "none" ? [] : plan.r1.concat(plan.r2);
    const none = plan.mode === "none" || real.length === 0;
    const text = none ? T.none : plan.r2.length ? T.doneDeep(real.length) : T.done(real.length);
    this._instant = !!instant;
    this._setPhase(none ? "none" : "done");
    const apply = () => {
      pill.dataset.state = none ? "none" : "done";
      pill.removeAttribute("aria-busy");
      pill.removeAttribute("aria-disabled");
      pill.setAttribute("aria-expanded", "false");
      if (none) {
        for (const it of this._seen) {
          const el = this._els.get(it.key);
          if (el) el.dataset.s = "out";
        }
        this._seen = [];
        this.$.stack.style.setProperty("--n", "0");
        this.$.stack.dataset.n = "0";
        this._later(() => {
          this.$.stack.textContent = "";
          this._els.clear();
        }, 560);
      } else {
        this._layout();
      }
      this._refreshPillLabel();
      this.dispatchEvent(new CustomEvent("dp-done", { detail: { count: real.length, mode: plan.mode, empty: none }, bubbles: true, composed: true }));
    };
    this.$.qwrap.toggleAttribute("data-collapsed", true);
    this._buildDrawer(plan, real, none);
    this._announce(none ? T.liveNone : T.liveDone(real.length));
    if (instant) {
      this.$.txt.textContent = text;
      apply();
    } else {
      this._label(text, apply);
    }
    this._instant = false;
    if (this.hasAttribute("open")) {
      this._openT = this._later(() => { this._openT = 0; this._setOpen(true, false); }, instant ? 0 : 520);
    }
  }

  _refreshPillLabel() {
    const T = this.T;
    const t = this.$.txt.textContent || "";
    if (this._phase === "done" || this._phase === "none") {
      this.$.pill.setAttribute("aria-label", t + "，" + (this._isOpen ? T.collapse : T.expand));
    }
  }

  _buildDrawer(plan, real, none) {
    const T = this.T;
    const panel = this.$.panel;
    panel.textContent = "";
    const head = document.createElement("div");
    head.className = "dh";
    const h = document.createElement("h3");
    h.textContent = T.sources;
    const sub = document.createElement("span");
    sub.textContent = none ? "0" : String(real.length);
    head.append(h, sub);
    panel.append(head);

    const qs = plan.q1.concat(plan.q2);
    if (qs.length) {
      const dq = document.createElement("ul");
      dq.className = "dq";
      dq.setAttribute("aria-label", T.queryList);
      for (const q of qs) {
        const li = document.createElement("li");
        li.className = "chip";
        li.insertAdjacentHTML("afterbegin", ICON_SEARCH);
        const s = document.createElement("span");
        s.textContent = q;
        li.append(s);
        dq.append(li);
      }
      panel.append(dq);
    }

    if (none) {
      const box = document.createElement("div");
      box.className = "empty";
      const t = document.createElement("strong");
      t.textContent = T.emptyTitle;
      const p = document.createElement("p");
      p.textContent = T.emptyBody;
      const tips = document.createElement("div");
      tips.className = "tips";
      for (const x of T.tips) {
        const sp = document.createElement("span");
        sp.textContent = x;
        tips.append(sp);
      }
      box.append(t, p, tips);
      panel.append(box);
      this.$.list = document.createElement("ul");
    } else {
      const list = document.createElement("ul");
      list.className = "list";
      list.setAttribute("aria-label", T.sourceList);
      let k = 0;
      const addRound = (n, items) => {
        if (plan.r2.length) {
          const rd = document.createElement("li");
          rd.className = "rd";
          rd.setAttribute("role", "presentation");
          rd.textContent = T.round(n) + (n === 2 ? " · " + T.round2Title : "");
          list.append(rd);
        }
        for (const s of items) list.append(this._makeCard(s, k++));
      };
      addRound(1, plan.r1);
      if (plan.r2.length) addRound(2, plan.r2);
      panel.append(list);
      this.$.list = list;
    }

    const foot = document.createElement("div");
    foot.className = "foot";
    const again = document.createElement("button");
    again.type = "button";
    again.className = "again";
    again.textContent = T.again;
    foot.append(again);
    panel.append(foot);
  }

  _makeCard(s, k) {
    const T = this.T;
    const li = document.createElement("li");
    li.className = "card";
    li.tabIndex = 0;
    li.style.setProperty("--k", String(k));
    const bd = this._makeBadge(s);
    const body = document.createElement("div");
    body.className = "cb";

    const meta = document.createElement("div");
    meta.className = "meta";
    const dom = document.createElement("span");
    dom.className = "dom";
    dom.textContent = s.domain;
    const trust = document.createElement("span");
    trust.className = "trust";
    const lv = TRUST[s.trust];
    for (let i = 0; i < 3; i++) {
      const bar = document.createElement("i");
      if (i < lv) bar.dataset.on = "";
      trust.append(bar);
    }
    const tl = document.createElement("b");
    tl.textContent = T.trust[s.trust];
    trust.append(tl);
    meta.append(dom, trust);

    const ttl = document.createElement("div");
    ttl.className = "ttl";
    if (s.url) {
      const a = document.createElement("a");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = s.title;
      ttl.append(a);
    } else {
      ttl.textContent = s.title;
    }

    const exc = document.createElement("p");
    exc.className = "exc";
    const at = s.mark ? s.excerpt.indexOf(s.mark) : -1;
    if (at >= 0) {
      const m = document.createElement("mark");
      m.textContent = s.mark;
      exc.append(s.excerpt.slice(0, at), m, s.excerpt.slice(at + s.mark.length));
    } else {
      exc.textContent = s.excerpt;
    }
    body.append(meta, ttl, exc);
    li.append(bd, body);
    return li;
  }

  _setOpen(v, fromUser) {
    if (this._phase !== "done" && this._phase !== "none") return;
    if (v === this._isOpen) return;
    this._isOpen = v;
    this._didOpen = true;
    const { drawer, pill } = this.$;
    if (!v && this.shadowRoot.activeElement && drawer.contains(this.shadowRoot.activeElement)) pill.focus({ preventScroll: true });
    drawer.toggleAttribute("data-open", v);
    drawer.inert = !v;
    pill.setAttribute("aria-expanded", String(v));
    this._refreshPillLabel();
    this._selfOpen = true;
    this.toggleAttribute("open", v);
    this._selfOpen = false;
    this.dispatchEvent(new CustomEvent("dp-toggle", { detail: { open: v, user: !!fromUser }, bubbles: true, composed: true }));
  }
}

if (!customElements.get("dp-web-search-pill")) customElements.define("dp-web-search-pill", DpWebSearchPill);
