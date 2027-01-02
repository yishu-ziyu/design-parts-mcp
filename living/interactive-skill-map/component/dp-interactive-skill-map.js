// <dp-interactive-skill-map>：可点击的技能路线图。
// 主干必修 + 虚线选修，悬停/聚焦高亮整条先修链，点击在旁边（或下方）展开紧凑详情卡，
// 详情卡里有三态切换（未开始 / 正在学 / 已掌握）和 3 个实践检查点，顶部总进度条随之变化。
// 零依赖，Shadow DOM。所有文字一律走 textContent，数据查表一律走 Map。

const TAG = "dp-interactive-skill-map";
const STATUSES = ["todo", "learning", "done"];
const SVG_NS = "http:" + "//www.w3.org/2000/svg";

const DEFAULT_LABELS = {
  heading: "前端入门路线",
  required: "必修",
  optional: "选修",
  todo: "未开始",
  learning: "正在学",
  done: "已掌握",
  overall: "必修掌握度",
  requiredUnit: "必修 {done} / {total}",
  optionalUnit: "选修 {done} / {total}",
  next: "下一步：{title}",
  finished: "必修已全部掌握",
  legendSolid: "必修主干",
  legendDashed: "选修分支",
  mapLabel: "技能路线图",
  hint: "点一个技能，这里会显示一句话定义、先修路径和检查点。",
  close: "收起详情",
  status: "学习状态",
  define: "一句话定义",
  why: "为什么要学",
  path: "先修路径",
  checks: "实践检查点",
  noPrereq: "没有先修，可以直接开始。",
  gap: "先修还差 {n} 项，建议先补上。",
  ready: "先修都已掌握，可以放心往下学。",
  announce: "{title}：{status}。必修 {done} / {total}。",
};

const DEFAULT_DATA = {
  title: "前端入门路线",
  nodes: [
    {
      id: "html", title: "网页结构", needs: [],
      def: "用标签把内容分成标题、段落、链接和图片，让浏览器知道每一块是什么。",
      why: "所有页面都从结构开始，结构清楚，样式和脚本才有地方落脚。",
      checks: ["手写一个含标题、列表、链接、图片的页面", "把无意义的容器换成语义标签", "在浏览器开发者面板里查看并修改节点"],
    },
    {
      id: "css", title: "样式布局", needs: ["html"],
      def: "用规则决定元素的颜色、间距和位置，弹性盒与网格是现代布局的两把主力。",
      why: "同一份结构要同时适配手机和桌面，全靠布局规则。",
      checks: ["用弹性盒做一个居中的卡片列表", "用网格做一个两栏变一栏的页面", "把窗口缩到 366 像素宽，确认没有横向滚动条"],
    },
    {
      id: "js", title: "脚本基础", needs: ["html"],
      def: "用变量、函数和条件，让页面按你写的规则计算和判断。",
      why: "没有脚本，页面只是一张海报；有了脚本，它才能回应用户。",
      checks: ["写一个函数并用不同输入验证结果", "用数组方法把一组数据整理成新列表", "读懂控制台报错并定位到出错的那一行"],
    },
    {
      id: "dom", title: "页面交互", needs: ["js", "css"],
      def: "用脚本找到页面上的节点，监听点击与输入，再改变它们的内容和样式。",
      why: "所有点击、展开、表单校验，都建立在这套读写之上。",
      checks: ["给按钮绑定点击并切换一个样式类", "做一个带实时校验的表单", "用事件委托处理一组动态生成的列表项"],
    },
    {
      id: "http", title: "网络请求", needs: ["js"],
      def: "向服务器发出请求、拿回数据，并处理成功、失败和等待三种情况。",
      why: "页面里的内容大多来自别处，请求就是连接它们的管道。",
      checks: ["请求一个公开接口并渲染结果", "故意断开网络，确认界面给出失败提示", "给请求加上加载中的占位"],
    },
    {
      id: "ts", title: "类型约束", optional: true, needs: ["js"],
      def: "给数据标注形状，让编辑器在运行之前就指出错配。",
      why: "项目变大以后，类型是最便宜的说明书，也是最有效的安全网。",
      checks: ["给一个函数的入参和返回值加类型", "把一段无类型脚本迁移成带类型的版本", "用联合类型表达加载中、成功、失败三种状态"],
    },
    {
      id: "fw", title: "组件框架", needs: ["dom", "http"],
      def: "把界面拆成可复用的组件，数据一变，界面自动跟着变。",
      why: "界面变大后手动改节点会失控，声明式写法让状态和画面始终一致。",
      checks: ["拆出一个可复用的卡片组件", "用状态驱动一个可展开的列表", "在两个组件之间传递数据与事件"],
    },
    {
      id: "a11y", title: "无障碍", optional: true, needs: ["dom"],
      def: "让只用键盘的人和使用读屏软件的人，也能完整使用页面。",
      why: "它同时改善所有人的使用体验，也是不少行业的硬性要求。",
      checks: ["只用键盘完成页面上的主要操作", "给图标按钮补上可读的名称", "检查文字与背景的对比度是否达标"],
    },
    {
      id: "test", title: "自动测试", optional: true, needs: ["fw", "ts"],
      def: "写一小段程序替你反复验证功能，改动之后立刻知道有没有弄坏。",
      why: "放心重构和升级的底气，来自一套跑得快的测试。",
      checks: ["为一个纯函数写三条用例", "为组件写一条「点击后内容变化」的测试", "让测试在提交前自动运行"],
    },
    {
      id: "deploy", title: "构建发布", needs: ["fw"],
      def: "把源码打包压缩，放到公开地址，并确认线上版本和本地一致。",
      why: "做出来的东西只有别人能打开，才算完成。",
      checks: ["在本地完成一次生产构建并预览", "把构建结果发布到一个公开地址", "线上打开后检查控制台没有报错"],
    },
  ],
};

const str = (v) => (typeof v === "string" ? v : v == null ? "" : String(v));
const fmt = (tpl, vars) => str(tpl).replace(/\{(\w+)\}/g, (m, k) => (vars && Object.hasOwn(vars, k) ? String(vars[k]) : m));
const normStatus = (v) => (v === "mastered" ? "done" : STATUSES.includes(v) ? v : null);

function parseJson(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch { return null; }
}

/** 清洗外部数据：去重、剔除悬空/环形先修、算层级与层内顺序。失败返回 null。 */
function buildModel(raw) {
  let title = "";
  let list = raw;
  if (raw && !Array.isArray(raw) && typeof raw === "object") {
    title = str(raw.title);
    list = raw.nodes;
  }
  if (!Array.isArray(list)) return null;
  const nodes = new Map();
  for (const n of list) {
    if (!n || typeof n !== "object") continue;
    const id = str(n.id).trim();
    if (!id || nodes.has(id)) continue;
    nodes.set(id, {
      id,
      title: str(n.title) || id,
      optional: n.optional === true,
      needs: Array.isArray(n.needs) ? n.needs.map(str) : [],
      def: str(n.def),
      why: str(n.why),
      checks: Array.isArray(n.checks) ? n.checks.slice(0, 3).map(str) : [],
      depth: 0,
    });
  }
  if (!nodes.size) return null;
  for (const n of nodes.values()) n.needs = [...new Set(n.needs)].filter((x) => x !== n.id && nodes.has(x));

  const mark = new Map(); // 1 访问中 2 完成
  const visit = (n) => {
    mark.set(n.id, 1);
    n.needs = n.needs.filter((id) => mark.get(id) !== 1); // 丢掉会成环的边
    let d = 0;
    for (const id of n.needs) {
      const p = nodes.get(id);
      if (mark.get(id) !== 2) visit(p);
      d = Math.max(d, p.depth + 1);
    }
    n.depth = d;
    mark.set(n.id, 2);
  };
  for (const n of nodes.values()) if (mark.get(n.id) !== 2) visit(n);

  const layers = [];
  for (const n of nodes.values()) (layers[n.depth] ||= []).push(n.id);
  const pos = new Map();
  layers.forEach((l) => l.forEach((id, i) => pos.set(id, i)));
  for (let pass = 0; pass < 2; pass++) {
    for (let d = 1; d < layers.length; d++) {
      const score = (id) => {
        const ns = nodes.get(id).needs.map((x) => pos.get(x));
        return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : pos.get(id);
      };
      layers[d].sort((a, b) => score(a) - score(b) || pos.get(a) - pos.get(b));
      layers[d].forEach((id, i) => pos.set(id, i));
    }
  }
  return { title, nodes, layers };
}

const CSS = `
:host {
  --_bg: var(--dp-surface, #ffffff);
  --_bg2: var(--dp-surface-subtle, #f5f5f4);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_r: var(--dp-radius, 12px);
  --_font: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif);
  --_on-accent: #ffffff;
  --_ease: cubic-bezier(0.23, 1, 0.32, 1);
  display: block;
  min-width: 0;
  max-width: 100%;
  color: var(--_ink);
  font-family: var(--_font);
}
:host([theme="dark"]) {
  --_bg: var(--dp-surface, #18181b);
  --_bg2: var(--dp-surface-subtle, #222226);
  --_ink: var(--dp-ink, #f4f4f5);
  --_muted: var(--dp-muted, #a1a1aa);
  --_accent: var(--dp-accent, #6ea0ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.14));
  --_on-accent: #0b1220;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
button { font: inherit; color: inherit; }
button:focus-visible, input:focus-visible, .card:focus-visible, .ctitle:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.root {
  min-width: 0;
  padding: 16px;
  background: var(--_bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_r) + 4px);
  font-size: 13px;
  line-height: 1.5;
}

/* 顶部进度 */
.top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0; }
.heading { margin: 0; font-size: 16px; line-height: 1.3; font-weight: 650; min-width: 0; overflow-wrap: anywhere; }
.pct { font-size: 22px; font-weight: 650; font-variant-numeric: tabular-nums; color: var(--_accent); line-height: 1; }
.bar {
  display: flex;
  height: 8px;
  margin-top: 10px;
  border-radius: 999px;
  background: var(--_bg2);
  box-shadow: inset 0 0 0 1px var(--_line);
}
.bar i { display: block; height: 100%; border-radius: 999px; transition: width 320ms var(--_ease); }
.f-done { background: var(--_accent); }
.f-learn { background: color-mix(in srgb, var(--_accent) 38%, var(--_bg2)); margin-left: 2px; }
.sub { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin-top: 8px; color: var(--_muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.next {
  margin-left: auto;
  max-width: 100%;
  padding: 3px 10px;
  border: 1px solid var(--_line);
  border-radius: 999px;
  background: var(--_bg);
  color: var(--_accent);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out;
}
.next[data-finished="1"] { color: var(--_muted); cursor: default; border-style: dashed; }

/* 主体 */
.body { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; margin-top: 14px; min-width: 0; }
.root[data-side="1"] .body { grid-template-columns: minmax(0, 1fr) 296px; align-items: stretch; }
.root[data-side="1"] .card { align-self: start; }
.root[data-side="1"] .mapbox { display: flex; flex-direction: column; }
.root[data-side="1"] .vp { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: center; }

.mapbox {
  min-width: 0;
  padding: 12px;
  background: var(--_bg2);
  border-radius: var(--_r);
  border: 1px solid var(--_line);
}
.legend { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0 2px 10px; color: var(--_muted); font-size: 11.5px; }
.legend span { display: inline-flex; align-items: center; gap: 6px; }
.legend i { display: block; width: 22px; height: 0; border-top: 2px solid var(--_muted); opacity: 0.7; }
.legend i.dashed { border-top-style: dashed; }
.vp { overflow-x: auto; overscroll-behavior-x: contain; }
.canvas { position: relative; min-width: 0; }
.edges { position: absolute; left: 0; top: 0; pointer-events: none; overflow: visible; }
.edge { fill: none; stroke: var(--_muted); stroke-opacity: 0.5; stroke-width: 1.5; transition: stroke-opacity 160ms ease-out, stroke 160ms ease-out; }
.edge.opt { stroke-dasharray: 5 4; }
.edge.on { stroke: var(--_accent); stroke-opacity: 1; stroke-width: 2.2; }
.edge.dim { stroke-opacity: 0.12; }
.ah { fill: var(--_muted); fill-opacity: 0.7; }
.ah-on { fill: var(--_accent); }

.layers { position: relative; display: flex; min-width: 0; }
.layer { display: flex; min-width: 0; }
.root[data-map="h"] .layers { flex-direction: row; gap: 34px; }
.root[data-map="h"] .layer { flex: 1 1 0; flex-direction: column; justify-content: space-around; gap: 16px; }
.root[data-map="h"] .node { min-height: 54px; }
.root[data-map="v"] .layers { flex-direction: column; gap: 26px; }
.root[data-map="v"] .layer { flex-direction: row; justify-content: center; gap: 10px; }
.root[data-map="v"] .node { flex: 1 1 0; max-width: 176px; }

.node {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 1px 8px;
  min-width: 0;
  min-height: 46px;
  padding: 7px 10px;
  text-align: left;
  background: var(--_bg);
  color: var(--_ink);
  border: 1.5px solid var(--_line);
  border-radius: calc(var(--_r) - 2px);
  cursor: pointer;
  transition: border-color 160ms ease-out, background-color 160ms ease-out, box-shadow 160ms ease-out, opacity 160ms ease-out;
}
.node[data-opt="1"] { border-style: dashed; border-color: color-mix(in srgb, var(--_muted) 55%, transparent); }
.node[data-status="done"] { background: color-mix(in srgb, var(--_accent) 12%, var(--_bg)); }
.node[data-status="learning"] { border-color: color-mix(in srgb, var(--_accent) 55%, transparent); }
.node[data-chain="1"] { border-color: color-mix(in srgb, var(--_accent) 70%, transparent); }
.node[data-dim="1"] { opacity: 0.4; }
.node[aria-current="true"] { border-color: var(--_accent); border-style: solid; box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 24%, transparent); }
.dot {
  grid-row: 1 / span 2;
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.5px solid var(--_muted);
  background: transparent;
  transition: background-color 160ms ease-out, border-color 160ms ease-out;
}
.dot svg { display: block; width: 100%; height: 100%; opacity: 0; transition: opacity 140ms ease-out; }
.dot path { fill: none; stroke: var(--_on-accent); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.node[data-status="learning"] .dot { border-color: var(--_accent); background: conic-gradient(var(--_accent) 0 50%, transparent 0 100%); }
.node[data-status="done"] .dot { border-color: var(--_accent); background: var(--_accent); }
.node[data-status="done"] .dot svg { opacity: 1; }
.t { font-size: 13px; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; }
.k { grid-column: 2; font-size: 10.5px; color: var(--_muted); line-height: 1.2; }

/* 详情卡 */
.card {
  min-width: 0;
  padding: 14px;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_r);
}
.root[data-side="0"] .card[data-empty="1"] { display: none; }
.card.enter { animation: dp-sm-in 240ms var(--_ease) both; }
.root[data-side="0"] .card.enter { animation-name: dp-sm-up; }
@keyframes dp-sm-in { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }
@keyframes dp-sm-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.hint { margin: 0; color: var(--_muted); font-size: 12.5px; }
.ch { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.tag { display: inline-block; padding: 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--_accent) 14%, var(--_bg)); color: var(--_accent); font-size: 11px; font-weight: 600; }
.tag[data-opt="1"] { background: var(--_bg2); color: var(--_muted); }
.ctitle { margin: 4px 0 0; font-size: 16px; line-height: 1.3; font-weight: 650; overflow-wrap: anywhere; }
.close {
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: -4px -6px 0 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--_muted);
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}
.close svg { width: 14px; height: 14px; }
.close path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; margin-top: 10px; padding: 3px; background: var(--_bg2); border-radius: calc(var(--_r) - 2px); border: 1px solid var(--_line); }
.seg button {
  min-height: 34px;
  padding: 4px 2px;
  border: 0;
  border-radius: calc(var(--_r) - 5px);
  background: transparent;
  color: var(--_muted);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out;
}
.seg button[aria-checked="true"] { background: var(--_accent); color: var(--_on-accent); }
.seg button[data-s="todo"][aria-checked="true"] { background: var(--_bg); color: var(--_ink); box-shadow: 0 0 0 1px var(--_line), 0 1px 3px color-mix(in srgb, var(--_ink) 14%, transparent); }
.seg button[data-s="learning"][aria-checked="true"] { background: color-mix(in srgb, var(--_accent) 24%, var(--_bg)); color: var(--_ink); box-shadow: inset 0 0 0 1.5px var(--_accent); }
.lab { margin: 14px 0 4px; color: var(--_muted); font-size: 11.5px; font-weight: 600; letter-spacing: 0.02em; }
.def { margin: 0; font-size: 14px; line-height: 1.55; font-weight: 550; }
.why { margin: 0; color: var(--_ink); opacity: 0.82; }
.path { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-height: 28px;
  padding: 2px 10px 2px 8px;
  border: 1px solid var(--_line);
  border-radius: 999px;
  background: var(--_bg2);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 140ms ease-out, background-color 140ms ease-out;
}
.chip b { display: block; flex: none; width: 8px; height: 8px; border-radius: 50%; border: 1.5px solid var(--_muted); }
.chip[data-status="learning"] b { border-color: var(--_accent); background: conic-gradient(var(--_accent) 0 50%, transparent 0 100%); }
.chip[data-status="done"] b { border-color: var(--_accent); background: var(--_accent); }
.gap { margin: 6px 0 0; color: var(--_muted); font-size: 12px; }
.checks { margin: 0; padding: 0; list-style: none; display: grid; gap: 2px; }
.chk { display: flex; align-items: flex-start; gap: 8px; min-height: 32px; padding: 5px 2px; cursor: pointer; }
.chk input { flex: none; width: 16px; height: 16px; margin: 2px 0 0; accent-color: var(--_accent); cursor: pointer; }
.chk span { min-width: 0; overflow-wrap: anywhere; }
.chk input:checked + span { color: var(--_muted); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--_muted) 60%, transparent); }

.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

@media (hover: hover) and (pointer: fine) {
  .node:hover { border-color: color-mix(in srgb, var(--_accent) 60%, transparent); }
  .next:hover { background: var(--_bg2); border-color: var(--_accent); }
  .close:hover { background: var(--_bg2); color: var(--_ink); }
  .seg button:hover:not([aria-checked="true"]) { color: var(--_ink); background: color-mix(in srgb, var(--_ink) 7%, transparent); }
  .chip:hover { border-color: var(--_accent); }
}
@media (prefers-reduced-motion: reduce) {
  .card.enter { animation: none; }
  .bar i, .node, .edge, .dot, .dot svg, .chip, .seg button, .close, .next { transition-duration: 0.01ms; }
}
:host([reduced-motion]) .card.enter { animation: none; }
:host([reduced-motion]) .bar i,
:host([reduced-motion]) .node,
:host([reduced-motion]) .edge,
:host([reduced-motion]) .dot,
:host([reduced-motion]) .dot svg,
:host([reduced-motion]) .chip,
:host([reduced-motion]) .seg button,
:host([reduced-motion]) .close,
:host([reduced-motion]) .next { transition-duration: 0.01ms; }
`;

const TEMPLATE = `
<style>${CSS}</style>
<div class="root" data-side="0" data-map="v">
  <header>
    <div class="top"><h3 class="heading"></h3><span class="pct"></span></div>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i class="f-done"></i><i class="f-learn"></i></div>
    <div class="sub"><span class="req"></span><span class="opt"></span><button type="button" class="next"></button></div>
  </header>
  <div class="body">
    <section class="mapbox">
      <div class="legend"><span><i></i><em class="lg1"></em></span><span><i class="dashed"></i><em class="lg2"></em></span></div>
      <div class="vp" role="group">
        <div class="canvas">
          <svg class="edges" aria-hidden="true"><defs>
            <marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="ah" d="M0 0.8 L7.2 4 L0 7.2 Z"/></marker>
            <marker id="ah-on" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="ah-on" d="M0 0.8 L7.2 4 L0 7.2 Z"/></marker>
          </defs><g class="eg"></g></svg>
          <div class="layers"></div>
        </div>
      </div>
    </section>
    <aside class="card" data-empty="1" tabindex="-1">
      <p class="hint"></p>
      <div class="content" hidden>
        <div class="ch">
          <div><span class="tag"></span><h4 class="ctitle" tabindex="-1"></h4></div>
          <button type="button" class="close"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3 L11 11 M11 3 L3 11"/></svg></button>
        </div>
        <div class="seg" role="radiogroup">
          <button type="button" role="radio" data-s="todo"></button>
          <button type="button" role="radio" data-s="learning"></button>
          <button type="button" role="radio" data-s="done"></button>
        </div>
        <p class="lab l-def"></p><p class="def"></p>
        <p class="lab l-why"></p><p class="why"></p>
        <p class="lab l-path"></p><div class="path"></div><p class="gap"></p>
        <p class="lab l-chk"></p><ul class="checks"></ul>
      </div>
    </aside>
  </div>
  <div class="sr" aria-live="polite"></div>
</div>`;

const CHECK_PATH = "M4.6 9.4 L7.7 12.4 L13.4 5.8";

function svgEl(name, attrs) {
  const el = document.createElementNS(SVG_NS, name);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}

class DpInteractiveSkillMap extends HTMLElement {
  static get observedAttributes() {
    return ["data", "progress", "selected", "orientation", "labels", "heading", "storage-key"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._rawData = null;
    this._dataFromProp = false;
    this._labels = { ...DEFAULT_LABELS };
    this._model = null;
    this._status = new Map();
    this._checks = new Map();
    this._selected = null;
    this._hover = null;
    this._focus = null;
    this._btns = new Map();
    this._edgeEls = [];
    this._ro = null;
    this._raf = 0;
    this._tick = false;
    for (const p of ["data", "progress", "labels"]) {
      if (Object.prototype.hasOwnProperty.call(this, p)) {
        const v = this[p];
        delete this[p];
        this[p] = v;
      }
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
      this._readAttrs();
      this._rebuild();
      this._restoreProgress();
      const sel = this.getAttribute("selected");
      if (sel) this._select(sel, { silent: true });
    }
    if (this._ro) this._ro.disconnect();
    this._ro = new ResizeObserver(() => this._schedule());
    this._ro.observe(this);
    this._ro.observe(this._r.canvas);
    this._schedule();
  }

  disconnectedCallback() {
    if (this._ro) this._ro.disconnect();
    this._ro = null;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._hover = null;
    this._focus = null;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._built || oldV === newV) return;
    if (name === "data") {
      if (!this._dataFromProp) { this._rawData = parseJson(newV); this._rebuild(); }
    } else if (name === "progress") {
      this._applyProgress(parseJson(newV));
    } else if (name === "selected") {
      if (newV) this._select(newV, { silent: true }); else this.clearSelection();
    } else if (name === "orientation") {
      this._schedule();
    } else if (name === "labels") {
      this._labels = { ...DEFAULT_LABELS, ...this._pickLabels(parseJson(newV)) };
      this._rebuild();
    } else if (name === "heading") {
      this._renderProgress();
    } else if (name === "storage-key") {
      this._loadStore();
      this._refreshAll();
    }
  }

  // ---- 公共接口 ----
  get data() { return this._rawData; }
  set data(v) {
    this._dataFromProp = v != null;
    this._rawData = v == null ? parseJson(this.getAttribute("data")) : v;
    if (this._built) this._rebuild();
  }
  get labels() { return { ...this._labels }; }
  set labels(v) {
    this._labels = { ...DEFAULT_LABELS, ...this._pickLabels(v) };
    if (this._built) this._rebuild();
  }
  get progress() {
    const out = {};
    if (this._model) for (const id of this._model.nodes.keys()) { const s = this._status.get(id); if (s && s !== "todo") out[id] = s; }
    return out;
  }
  set progress(v) { if (this._built) this._applyProgress(v); else this._pendingProgress = v; }
  get selected() { return this._selected; }
  get summary() { return this._summary(); }
  select(id) { this._select(str(id), { user: false }); }
  clearSelection() { this._close(false); }
  setStatus(id, status) { this._setStatus(str(id), status); }
  reset() {
    this._status.clear();
    this._checks.clear();
    this._saveStore();
    this._refreshAll();
  }

  // ---- 构建 ----
  _pickLabels(v) {
    const out = {};
    if (v && typeof v === "object") for (const k of Object.keys(DEFAULT_LABELS)) if (typeof v[k] === "string") out[k] = v[k];
    return out;
  }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = TEMPLATE;
    const q = (s) => root.querySelector(s);
    this._root = q(".root");
    this._r = {
      heading: q(".heading"), pct: q(".pct"), bar: q(".bar"), fDone: q(".f-done"), fLearn: q(".f-learn"),
      req: q(".req"), opt: q(".opt"), next: q(".next"),
      lg1: q(".lg1"), lg2: q(".lg2"), vp: q(".vp"), canvas: q(".canvas"), svg: q(".edges"), eg: q(".eg"), layers: q(".layers"),
      card: q(".card"), hint: q(".hint"), content: q(".content"), tag: q(".tag"), ctitle: q(".ctitle"), close: q(".close"),
      seg: q(".seg"), segBtns: [...root.querySelectorAll(".seg button")],
      lDef: q(".l-def"), def: q(".def"), lWhy: q(".l-why"), why: q(".why"), lPath: q(".l-path"), path: q(".path"), gap: q(".gap"),
      lChk: q(".l-chk"), checks: q(".checks"), live: q(".sr"),
    };
    const cardId = `dp-sm-card-${Math.random().toString(36).slice(2, 8)}`;
    this._r.card.id = cardId;
    this._cardId = cardId;

    // 事件只在这里绑一次（节点挂在持久的 shadowRoot 内，重挂不会重复绑定）
    const layers = this._r.layers;
    layers.addEventListener("click", (e) => {
      const b = e.target.closest(".node");
      if (b) this._select(b.dataset.id, { user: true });
    });
    layers.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch") return;
      const b = e.target.closest(".node");
      const id = b ? b.dataset.id : null;
      if (id !== this._hover) { this._hover = id; this._applyHighlight(); }
    });
    layers.addEventListener("pointerleave", () => {
      if (this._hover) { this._hover = null; this._applyHighlight(); }
    });
    layers.addEventListener("focusin", (e) => {
      const b = e.target.closest(".node");
      this._focus = b ? b.dataset.id : null;
      this._applyHighlight();
    });
    layers.addEventListener("focusout", () => { this._focus = null; this._applyHighlight(); });
    layers.addEventListener("keydown", (e) => this._onNodeKey(e));
    this._r.close.addEventListener("click", () => this._close(true));
    this._r.card.addEventListener("keydown", (e) => { if (e.key === "Escape" && this._selected) { e.stopPropagation(); this._close(true); } });
    this._r.seg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b && this._selected) this._setStatus(this._selected, b.dataset.s);
    });
    this._r.seg.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!step || !this._selected) return;
      e.preventDefault();
      const cur = STATUSES.indexOf(this._status.get(this._selected) || "todo");
      const next = STATUSES[(cur + step + STATUSES.length) % STATUSES.length];
      this._setStatus(this._selected, next);
      const btn = this._r.segBtns.find((x) => x.dataset.s === next);
      if (btn) btn.focus();
    });
    this._r.checks.addEventListener("change", (e) => {
      const input = e.target.closest("input");
      if (!input || !this._selected) return;
      const arr = this._checks.get(this._selected) || [false, false, false];
      arr[Number(input.dataset.i)] = input.checked;
      this._checks.set(this._selected, arr);
      this._saveStore();
      this.dispatchEvent(new CustomEvent("dp-check", { bubbles: true, composed: true, detail: { id: this._selected, checks: [...arr] } }));
    });
    this._r.path.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      this._select(b.dataset.id, { user: true, focusCard: true });
    });
    this._r.next.addEventListener("click", () => {
      const id = this._nextId();
      if (id) this._select(id, { user: true });
    });
  }

  _readAttrs() {
    if (!this._dataFromProp) this._rawData = parseJson(this.getAttribute("data"));
    const lab = parseJson(this.getAttribute("labels"));
    if (lab) this._labels = { ...DEFAULT_LABELS, ...this._pickLabels(lab) };
  }

  _restoreProgress() {
    this._loadStore();
    const pv = this._pendingProgress !== undefined ? this._pendingProgress : parseJson(this.getAttribute("progress"));
    this._pendingProgress = undefined;
    if (pv) this._applyProgressRaw(pv);
    this._refreshAll();
  }

  _rebuild() {
    const L = this._labels;
    this._model = buildModel(this._rawData) || buildModel(DEFAULT_DATA);
    if (this._selected && !this._model.nodes.has(this._selected)) this._selected = null;
    const r = this._r;
    r.layers.replaceChildren();
    this._btns = new Map();
    const { nodes, layers } = this._model;
    layers.forEach((ids) => {
      const col = document.createElement("div");
      col.className = "layer";
      for (const id of ids) {
        const n = nodes.get(id);
        const b = document.createElement("button");
        b.type = "button";
        b.className = "node";
        b.dataset.id = id;
        b.dataset.opt = n.optional ? "1" : "0";
        b.setAttribute("aria-controls", this._cardId);
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.setAttribute("aria-hidden", "true");
        dot.innerHTML = `<svg viewBox="0 0 18 18"><path d="${CHECK_PATH}"/></svg>`;
        const t = document.createElement("span");
        t.className = "t";
        t.textContent = n.title;
        const k = document.createElement("span");
        k.className = "k";
        k.textContent = n.optional ? L.optional : L.required;
        b.append(dot, t, k);
        col.appendChild(b);
        this._btns.set(id, b);
      }
      r.layers.appendChild(col);
    });
    // 边
    r.eg.replaceChildren();
    this._edgeEls = [];
    for (const n of nodes.values()) {
      for (const from of n.needs) {
        const opt = nodes.get(from).optional || n.optional;
        const el = svgEl("path", { class: opt ? "edge opt" : "edge", "marker-end": "url(#ah)" });
        r.eg.appendChild(el);
        this._edgeEls.push({ el, from, to: n.id, opt });
      }
    }
    // 静态文案
    r.lg1.textContent = L.legendSolid;
    r.lg2.textContent = L.legendDashed;
    r.vp.setAttribute("aria-label", L.mapLabel);
    r.hint.textContent = L.hint;
    r.close.setAttribute("aria-label", L.close);
    r.seg.setAttribute("aria-label", L.status);
    for (const b of r.segBtns) b.textContent = Object.hasOwn(L, b.dataset.s) ? L[b.dataset.s] : "";
    r.lDef.textContent = L.define;
    r.lWhy.textContent = L.why;
    r.lPath.textContent = L.path;
    r.lChk.textContent = L.checks;
    r.card.setAttribute("aria-label", L.define);
    this._refreshAll();
    if (this._selected) this._showCard(this._selected, false);
    else this._hideCard();
    this._schedule();
  }

  _refreshAll() {
    if (!this._model) return;
    for (const id of this._model.nodes.keys()) this._paintNode(id);
    this._renderProgress();
    if (this._selected) { this._fillStatus(); this._fillPath(); this._fillChecks(); }
    this._applyHighlight();
  }

  _paintNode(id) {
    const b = this._btns.get(id);
    if (!b) return;
    const n = this._model.nodes.get(id);
    const L = this._labels;
    const s = this._status.get(id) || "todo";
    b.dataset.status = s;
    const statusLabel = Object.hasOwn(L, s) ? L[s] : s;
    b.setAttribute("aria-label", `${n.title}，${n.optional ? L.optional : L.required}，${statusLabel}`);
    if (this._selected === id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  }

  // ---- 进度 ----
  _summary() {
    const out = { total: 0, done: 0, learning: 0, required: 0, requiredDone: 0, requiredLearning: 0, optional: 0, optionalDone: 0 };
    if (!this._model) return out;
    for (const n of this._model.nodes.values()) {
      const s = this._status.get(n.id) || "todo";
      out.total++;
      if (s === "done") out.done++;
      if (s === "learning") out.learning++;
      if (n.optional) { out.optional++; if (s === "done") out.optionalDone++; }
      else { out.required++; if (s === "done") out.requiredDone++; if (s === "learning") out.requiredLearning++; }
    }
    return out;
  }

  _nextId() {
    const { nodes, layers } = this._model;
    for (const ids of layers) {
      for (const id of ids) {
        const n = nodes.get(id);
        if (n.optional || (this._status.get(id) || "todo") === "done") continue;
        if (n.needs.every((p) => nodes.get(p).optional || (this._status.get(p) || "todo") === "done")) return id;
      }
    }
    return null;
  }

  _renderProgress() {
    if (!this._model) return;
    const L = this._labels;
    const r = this._r;
    const s = this._summary();
    const base = s.required || s.total;
    const done = s.required ? s.requiredDone : s.done;
    const learn = s.required ? s.requiredLearning : s.learning;
    const pct = base ? Math.round((done / base) * 100) : 0;
    r.heading.textContent = this.getAttribute("heading") || this._model.title || L.heading;
    r.pct.textContent = `${pct}%`;
    r.fDone.style.width = `${base ? (done / base) * 100 : 0}%`;
    r.fLearn.style.width = `${base ? (learn / base) * 100 : 0}%`;
    r.fLearn.style.marginLeft = learn && done ? "2px" : "0";
    r.bar.setAttribute("aria-valuenow", String(pct));
    r.bar.setAttribute("aria-label", L.overall);
    r.bar.setAttribute("aria-valuetext", `${L.overall} ${pct}%`);
    r.req.textContent = fmt(L.requiredUnit, { done, total: base });
    r.opt.textContent = s.optional ? fmt(L.optionalUnit, { done: s.optionalDone, total: s.optional }) : "";
    r.opt.hidden = !s.optional;
    const next = this._nextId();
    r.next.dataset.finished = next ? "0" : "1";
    r.next.disabled = !next;
    r.next.textContent = next ? fmt(L.next, { title: this._model.nodes.get(next).title }) : L.finished;
  }

  // ---- 选中与详情卡 ----
  _select(id, opts = {}) {
    if (!this._model || !this._model.nodes.has(id)) return;
    const changed = this._selected !== id;
    const prev = this._selected;
    this._selected = id;
    if (prev && prev !== id) this._paintNode(prev);
    this._paintNode(id);
    this._showCard(id, changed);
    this._applyHighlight();
    if (opts.focusCard) this._r.ctitle.focus({ preventScroll: true });
    if (opts.user && this._root.dataset.side === "0" && changed) {
      const reduce = this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
      this._r.card.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    }
    if (changed && !opts.silent) this.dispatchEvent(new CustomEvent("dp-select", { bubbles: true, composed: true, detail: { id } }));
  }

  _close(focusBack) {
    const prev = this._selected;
    this._selected = null;
    if (prev) this._paintNode(prev);
    this._hideCard();
    this._applyHighlight();
    if (focusBack && prev && this._btns.has(prev)) this._btns.get(prev).focus({ preventScroll: true });
    if (prev) this.dispatchEvent(new CustomEvent("dp-select", { bubbles: true, composed: true, detail: { id: null } }));
  }

  _hideCard() {
    this._r.card.dataset.empty = "1";
    this._r.content.hidden = true;
    this._r.hint.hidden = false;
  }

  _showCard(id, animate) {
    const n = this._model.nodes.get(id);
    const L = this._labels;
    const r = this._r;
    r.card.dataset.empty = "0";
    r.hint.hidden = true;
    r.content.hidden = false;
    r.tag.textContent = n.optional ? L.optional : L.required;
    r.tag.dataset.opt = n.optional ? "1" : "0";
    r.ctitle.textContent = n.title;
    r.def.textContent = n.def || "—";
    r.why.textContent = n.why || "—";
    r.card.setAttribute("aria-label", n.title);
    this._fillStatus();
    this._fillPath();
    const list = r.checks;
    list.replaceChildren();
    const saved = this._checks.get(id) || [];
    n.checks.forEach((text, i) => {
      const li = document.createElement("li");
      const label = document.createElement("label");
      label.className = "chk";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.i = String(i);
      input.checked = saved[i] === true;
      const span = document.createElement("span");
      span.textContent = text;
      label.append(input, span);
      li.appendChild(label);
      list.appendChild(li);
    });
    r.lChk.hidden = !n.checks.length;
    if (animate) {
      r.card.classList.remove("enter");
      void r.card.offsetWidth;
      r.card.classList.add("enter");
    }
  }

  _fillChecks() {
    if (!this._selected) return;
    const saved = this._checks.get(this._selected) || [];
    this._r.checks.querySelectorAll("input").forEach((input) => { input.checked = saved[Number(input.dataset.i)] === true; });
  }

  _fillStatus() {
    const cur = this._status.get(this._selected) || "todo";
    for (const b of this._r.segBtns) {
      const on = b.dataset.s === cur;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    }
  }

  _ancestors(id) {
    const { nodes } = this._model;
    const seen = new Set([id]);
    const stack = [id];
    while (stack.length) {
      for (const p of nodes.get(stack.pop()).needs) if (!seen.has(p)) { seen.add(p); stack.push(p); }
    }
    return seen;
  }

  _fillPath() {
    const id = this._selected;
    if (!id) return;
    const { nodes, layers } = this._model;
    const L = this._labels;
    const r = this._r;
    const set = this._ancestors(id);
    set.delete(id);
    const order = [];
    for (const ids of layers) for (const x of ids) if (set.has(x)) order.push(x);
    r.path.replaceChildren();
    let gap = 0;
    for (const x of order) {
      const s = this._status.get(x) || "todo";
      if (s !== "done") gap++;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.dataset.id = x;
      b.dataset.status = s;
      const dot = document.createElement("b");
      dot.setAttribute("aria-hidden", "true");
      const t = document.createElement("span");
      t.textContent = nodes.get(x).title;
      b.setAttribute("aria-label", `${nodes.get(x).title}，${L[s]}`);
      b.append(dot, t);
      r.path.appendChild(b);
    }
    r.gap.textContent = !order.length ? L.noPrereq : gap ? fmt(L.gap, { n: gap }) : L.ready;
  }

  _setStatus(id, status) {
    const s = normStatus(status);
    if (!s || !this._model || !this._model.nodes.has(id)) return;
    if ((this._status.get(id) || "todo") === s) return;
    if (s === "todo") this._status.delete(id); else this._status.set(id, s);
    this._paintNode(id);
    this._renderProgress();
    if (this._selected) { this._fillStatus(); this._fillPath(); }
    this._saveStore();
    const sum = this._summary();
    this._tick = !this._tick;
    this._r.live.textContent = fmt(this._labels.announce, {
      title: this._model.nodes.get(id).title, status: this._labels[s], done: sum.required ? sum.requiredDone : sum.done, total: sum.required || sum.total,
    }) + (this._tick ? "" : "\u200b");
    this.dispatchEvent(new CustomEvent("dp-status", { bubbles: true, composed: true, detail: { id, status: s, summary: sum } }));
  }

  _applyProgressRaw(map) {
    if (!map || typeof map !== "object" || !this._model) return;
    this._status.clear();
    for (const [id, v] of Object.entries(map)) {
      const s = normStatus(v);
      if (s && s !== "todo" && this._model.nodes.has(id)) this._status.set(id, s);
    }
  }

  _applyProgress(map) {
    this._applyProgressRaw(map);
    this._saveStore();
    this._refreshAll();
  }

  // ---- 持久化（可选）----
  _loadStore() {
    const key = this.getAttribute("storage-key");
    if (!key) return;
    try {
      const v = JSON.parse(localStorage.getItem(key) || "null");
      if (!v || typeof v !== "object") return;
      this._status.clear();
      this._checks.clear();
      if (v.p && typeof v.p === "object") for (const [id, s] of Object.entries(v.p)) { const n = normStatus(s); if (n && n !== "todo") this._status.set(id, n); }
      if (v.c && typeof v.c === "object") for (const [id, a] of Object.entries(v.c)) if (Array.isArray(a)) this._checks.set(id, a.slice(0, 3).map((x) => x === true));
    } catch { /* 存储不可用时静默退回内存 */ }
  }

  _saveStore() {
    const key = this.getAttribute("storage-key");
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify({ p: Object.fromEntries(this._status), c: Object.fromEntries(this._checks) }));
    } catch { /* 忽略 */ }
  }

  // ---- 高亮、布局、连线 ----
  _applyHighlight() {
    if (!this._model) return;
    const focus = this._hover || this._focus || this._selected;
    const chain = focus && this._model.nodes.has(focus) ? this._ancestors(focus) : null;
    for (const [id, b] of this._btns) {
      b.dataset.chain = chain && chain.has(id) ? "1" : "0";
      b.dataset.dim = chain && !chain.has(id) ? "1" : "0";
    }
    for (const e of this._edgeEls) {
      const on = !!chain && chain.has(e.from) && chain.has(e.to);
      e.el.setAttribute("class", `edge${e.opt ? " opt" : ""}${on ? " on" : chain ? " dim" : ""}`);
      e.el.setAttribute("marker-end", on ? "url(#ah-on)" : "url(#ah)");
    }
  }

  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      if (!this.isConnected) return;
      this._layout();
      this._drawEdges();
    });
  }

  _layout() {
    if (!this._model) return;
    const W = this.getBoundingClientRect().width || this.clientWidth;
    if (!W) return;
    const count = this._model.layers.length;
    const side = W >= 760;
    const avail = (side ? W - 296 - 14 : W) - 32 - 26;
    const o = this.getAttribute("orientation") || "auto";
    const horiz = o === "horizontal" || (o !== "vertical" && avail >= count * 100 + (count - 1) * 34);
    this._root.dataset.side = side ? "1" : "0";
    this._root.dataset.map = horiz ? "h" : "v";
    this._r.canvas.style.minWidth = horiz ? `${count * 104 + (count - 1) * 34}px` : "";
  }

  _drawEdges() {
    const { canvas, svg } = this._r;
    const cr = canvas.getBoundingClientRect();
    if (!cr.width || !this._edgeEls.length) return;
    svg.setAttribute("width", String(cr.width));
    svg.setAttribute("height", String(cr.height));
    svg.setAttribute("viewBox", `0 0 ${cr.width} ${cr.height}`);
    const horiz = this._root.dataset.map === "h";
    for (const e of this._edgeEls) {
      const a = this._btns.get(e.from).getBoundingClientRect();
      const b = this._btns.get(e.to).getBoundingClientRect();
      let d;
      if (horiz) {
        const x1 = a.right - cr.left, y1 = a.top + a.height / 2 - cr.top;
        const x2 = b.left - cr.left - 2, y2 = b.top + b.height / 2 - cr.top;
        const k = Math.max(18, (x2 - x1) / 2);
        d = `M${x1} ${y1} C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`;
      } else {
        const x1 = a.left + a.width / 2 - cr.left, y1 = a.bottom - cr.top;
        const x2 = b.left + b.width / 2 - cr.left, y2 = b.top - cr.top - 2;
        const k = Math.max(14, (y2 - y1) / 2);
        d = `M${x1} ${y1} C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`;
      }
      e.el.setAttribute("d", d);
    }
  }

  _onNodeKey(e) {
    const dirs = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    const dir = Object.hasOwn(dirs, e.key) ? dirs[e.key] : null;
    const cur = e.target.closest(".node");
    if (e.key === "Escape" && this._selected) { this._close(false); return; }
    if (!dir || !cur) return;
    const c = cur.getBoundingClientRect();
    const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    let best = null, bestScore = Infinity;
    for (const b of this._btns.values()) {
      if (b === cur) continue;
      const r = b.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      const main = dx * dir[0] + dy * dir[1];
      if (main <= 4) continue;
      const cross = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      const score = main + cross * 2.2;
      if (score < bestScore) { bestScore = score; best = b; }
    }
    if (best) { e.preventDefault(); best.focus(); }
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, DpInteractiveSkillMap);
export { DpInteractiveSkillMap };
