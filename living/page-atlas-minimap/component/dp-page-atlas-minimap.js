/**
 * <dp-page-atlas-minimap> — 多屏全景微缩地图
 *
 * 灵感源自 Page Atlas 多屏全景鸟瞰微缩地图方法论。
 * 全部原生 Web Component 源码、弹簧相机、三次贝塞尔粒子引擎、
 * 6 张精细矢量微缩真界面与 18 组内部控件态均为零依赖原创实现（MIT 许可）。
 *
 * 属性：
 *   path="all|happy|error"      路径高亮模式（默认 all）
 *   layout="flow|compact"       画布拓扑排布（默认 flow）
 *   focus=""|<screen-id>        当前放大检视的微缩屏 id
 *   theme="light|dark"          深浅色主题
 *   reduced-motion              减弱动效布尔属性
 *
 * 方法：
 *   focusScreen(id), resetOverview(), setPath(mode), zoomBy(factor), step(delta), replay()
 *
 * 事件：
 *   dp-focus       { detail: { screenId, screen, stateIndex, mode } }
 *   dp-path        { detail: { path } }
 *   dp-edge-hover  { detail: { edgeId, edge } }
 *   dp-state       { detail: { screenId, stateIndex, stateLabel } }
 */

const CARD_W = 206;
const CARD_H = 152;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2.65;

const SCREENS = [
  {
    id: "entry",
    code: "01",
    name: "入口页",
    route: "/atlas/entry",
    lane: "happy",
    summary: "展示近期专题索引与顶部筛选，右上主按钮负责唤起配置弹层。",
    states: [
      { label: "默认列表", desc: "4 张近期专题卡静态排布，右上「+ 新建」常亮待命" },
      { label: "筛选高亮", desc: "左侧「待整理」过滤激活，保留 2 张匹配专题卡" },
      { label: "触发聚焦", desc: "右上主按钮亮起焦点环，点击后唤起参数配置弹层" },
    ],
  },
  {
    id: "config",
    code: "02",
    name: "配置弹层",
    route: "/atlas/config",
    lane: "happy",
    summary: "居中模态配置面板，用于选定时间范围、开关选项与表单校验。",
    states: [
      { label: "默认预设", desc: "「近7天」已选、自动摘要开启，主提交按钮就绪" },
      { label: "深度范围", desc: "切至「全部」并勾选附带锚点，预估耗时同步更新" },
      { label: "校验拦截", desc: "专题名为空时亮起警示描边，阻断提交并提示补填" },
    ],
  },
  {
    id: "loading",
    code: "03",
    name: "加载态",
    route: "/atlas/loading",
    lane: "happy",
    summary: "三阶段进度步进与结构化骨架占位，超时或零命中将切入兜底分支。",
    states: [
      { label: "扫描 36%", desc: "阶段 1 索引扫描中，骨架占位保持真实行高防抖动" },
      { label: "归类 78%", desc: "前两步完成打钩，正在拼装章节卡片与摘要区块" },
      { label: "慢响应预警", desc: "进度停在 91% 并提示上游较慢，随时切入兜底态" },
    ],
  },
  {
    id: "workbench",
    code: "04",
    name: "结果工作台",
    route: "/atlas/result",
    lane: "happy",
    summary: "左栏目录树配右栏结构化要点，支持批注高亮与一键确认导出。",
    states: [
      { label: "双栏审阅", desc: "左侧第 1 节激活，右侧展示主题摘要与三条关键要点" },
      { label: "批注高亮", desc: "右侧核心句亮起主题色批注带与行内修订微胶囊" },
      { label: "导出就绪", desc: "全部章节标绿复核完毕，右上「确认导出」高亮" },
    ],
  },
  {
    id: "fallback",
    code: "05",
    name: "异常空状态",
    route: "/atlas/fallback",
    lane: "error",
    summary: "承接上游超时或零命中，提供缓存快照重试与返回放宽条件两条退路。",
    states: [
      { label: "上游超时", desc: "标明 ERR_TIMEOUT，主按钮聚焦「缓存重试」快速恢复" },
      { label: "零命中空态", desc: "标明 EMPTY_SCOPE，主操作切换为「返回放宽筛选」" },
      { label: "快照可用", desc: "检测到 12 分钟前本地缓存快照，支持降级秒开恢复" },
    ],
  },
  {
    id: "receipt",
    code: "06",
    name: "导出回执",
    route: "/atlas/receipt",
    lane: "happy",
    summary: "确认导出后的轻回执卡，汇总体积与耗时并提供短链复制与入口闭环。",
    states: [
      { label: "导出完成", desc: "绿色完成章点亮，展示格式、体积与耗时三行校验" },
      { label: "已复制短链", desc: "右侧复制按钮切为「已复制 ✓」，短链框亮强调描边" },
      { label: "闭环返回", desc: "底部「返回入口」按钮高亮，准备开启下一轮专题" },
    ],
  },
];

const SCREEN_MAP = Object.create(null);
for (let i = 0; i < SCREENS.length; i++) {
  SCREEN_MAP[SCREENS[i].id] = { ...SCREENS[i], index: i };
}

const EDGES = [
  { id: "e1", from: "entry", to: "config", kind: "happy", trigger: "点击新建", detail: "点击入口页主按钮唤起参数配置弹层" },
  { id: "e2", from: "config", to: "loading", kind: "happy", trigger: "提交校验", detail: "参数校验通过后进入三阶段流式生成态" },
  { id: "e3", from: "loading", to: "workbench", kind: "happy", trigger: "拼装完成", detail: "全部阶段返回正常，进入双栏结果工作台" },
  { id: "e4", from: "workbench", to: "receipt", kind: "happy", trigger: "确认导出", detail: "审阅完毕触发导出归档并生成校验回执" },
  { id: "e5", from: "receipt", to: "entry", kind: "happy", trigger: "闭环返回入口", detail: "完成一次全流程后回到入口页开启新专题" },
  { id: "e6", from: "loading", to: "fallback", kind: "error", trigger: "超时/零命中", detail: "上游超时或匹配为空时自动转入异常兜底页" },
  { id: "e9", from: "fallback", to: "loading", kind: "error", trigger: "缓存重试", detail: "触发降级重试，携带缓存策略重新进入加载态" },
  { id: "e7", from: "fallback", to: "config", kind: "error", trigger: "放宽条件", detail: "回到配置弹层调整时间区间与筛选维度" },
  { id: "e8", from: "config", to: "entry", kind: "error", trigger: "取消配置", detail: "点击取消或按 Esc 关闭弹层并保留入口上下文" },
];

const EDGE_MAP = Object.create(null);
for (const e of EDGES) EDGE_MAP[e.id] = e;

const LAYOUTS = {
  flow: {
    label: "流式全景",
    bounds: { cx: 564, cy: 320, w: 1084, h: 556 },
    nodes: {
      entry: { x: 138, y: 312 },
      config: { x: 422, y: 170 },
      loading: { x: 706, y: 170 },
      workbench: { x: 990, y: 170 },
      fallback: { x: 706, y: 454 },
      receipt: { x: 990, y: 454 },
    },
    curves: {
      e1: { p0: [241, 286], p1: [282, 286], p2: [278, 170], p3: [319, 170], lt: 0.5 },
      e2: { p0: [525, 170], p1: [550, 126], p2: [578, 126], p3: [603, 170], lt: 0.5 },
      e3: { p0: [809, 170], p1: [834, 126], p2: [862, 126], p3: [887, 170], lt: 0.5 },
      e4: { p0: [990, 246], p1: [990, 290], p2: [990, 334], p3: [990, 378], lt: 0.5 },
      e5: { p0: [940, 530], p1: [836, 598], p2: [228, 598], p3: [138, 388], lt: 0.52 },
      e6: { p0: [686, 246], p1: [646, 286], p2: [646, 338], p3: [686, 378], lt: 0.5 },
      e9: { p0: [726, 378], p1: [766, 338], p2: [766, 286], p3: [726, 246], lt: 0.5 },
      e7: { p0: [603, 454], p1: [464, 454], p2: [422, 366], p3: [422, 246], lt: 0.48 },
      e8: { p0: [380, 94], p1: [322, 38], p2: [164, 52], p3: [138, 236], lt: 0.48 },
    },
  },
  compact: {
    label: "紧凑棋盘",
    bounds: { cx: 472, cy: 312, w: 840, h: 556 },
    nodes: {
      entry: { x: 180, y: 166 },
      config: { x: 472, y: 166 },
      loading: { x: 764, y: 166 },
      receipt: { x: 180, y: 446 },
      fallback: { x: 472, y: 446 },
      workbench: { x: 764, y: 446 },
    },
    curves: {
      e1: { p0: [283, 166], p1: [312, 166], p2: [340, 166], p3: [369, 166], lt: 0.5 },
      e2: { p0: [575, 166], p1: [604, 166], p2: [632, 166], p3: [661, 166], lt: 0.5 },
      e3: { p0: [764, 242], p1: [764, 284], p2: [764, 328], p3: [764, 370], lt: 0.5 },
      e4: { p0: [712, 522], p1: [618, 588], p2: [326, 588], p3: [232, 522], lt: 0.5 },
      e5: { p0: [180, 370], p1: [180, 328], p2: [180, 284], p3: [180, 242], lt: 0.5 },
      e6: { p0: [686, 242], p1: [612, 258], p2: [552, 288], p3: [514, 370], lt: 0.48 },
      e9: { p0: [560, 370], p1: [634, 366], p2: [692, 336], p3: [724, 242], lt: 0.52 },
      e7: { p0: [472, 370], p1: [472, 328], p2: [472, 284], p3: [472, 242], lt: 0.5 },
      e8: { p0: [430, 90], p1: [378, 34], p2: [274, 34], p3: [222, 90], lt: 0.5 },
    },
  },
};

const PATH_MODES = {
  all: "全部路径",
  happy: "正常主路径",
  error: "异常兜底路径",
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function cubicPoint(c, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const a = mt2 * mt;
  const b = 3 * mt2 * t;
  const d = 3 * mt * t2;
  const e = t2 * t;
  return [
    a * c.p0[0] + b * c.p1[0] + d * c.p2[0] + e * c.p3[0],
    a * c.p0[1] + b * c.p1[1] + d * c.p2[1] + e * c.p3[1],
  ];
}

function cubicTangent(c, t) {
  const mt = 1 - t;
  const dx =
    3 * mt * mt * (c.p1[0] - c.p0[0]) +
    6 * mt * t * (c.p2[0] - c.p1[0]) +
    3 * t * t * (c.p3[0] - c.p2[0]);
  const dy =
    3 * mt * mt * (c.p1[1] - c.p0[1]) +
    6 * mt * t * (c.p2[1] - c.p1[1]) +
    3 * t * t * (c.p3[1] - c.p2[1]);
  return Math.atan2(dy, dx);
}

function curvePathD(c) {
  return `M ${c.p0[0]} ${c.p0[1]} C ${c.p1[0]} ${c.p1[1]}, ${c.p2[0]} ${c.p2[1]}, ${c.p3[0]} ${c.p3[1]}`;
}

function arrowHeadPath(c) {
  const [x, y] = c.p3;
  const ang = cubicTangent(c, 0.99);
  const len = 7.5;
  const wing = 4.2;
  const bx = x - Math.cos(ang) * len;
  const by = y - Math.sin(ang) * len;
  const lx = bx - Math.sin(ang) * wing;
  const ly = by + Math.cos(ang) * wing;
  const rx = bx + Math.sin(ang) * wing;
  const ry = by - Math.cos(ang) * wing;
  return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${lx.toFixed(1)} ${ly.toFixed(1)} L ${rx.toFixed(1)} ${ry.toFixed(1)} Z`;
}

/** 渲染 6 张精细矢量微缩真界面（支持按内部控件状态实时切换视觉表现） */
function renderScreenSvg(screenId, stateIdx) {
  if (screenId === "entry") {
    const filtered = stateIdx === 1;
    const armed = stateIdx === 2;
    return `
      <svg class="mini-ui" viewBox="0 0 206 124" fill="none" aria-hidden="true">
        <rect width="206" height="124" class="u-bg"/>
        <!-- 顶部导航条 -->
        <rect x="0" y="0" width="206" height="22" class="u-subtle"/>
        <line x1="0" y1="22" x2="206" y2="22" class="u-line"/>
        <rect x="8" y="6" width="54" height="10" rx="5" class="u-card u-line"/>
        <circle cx="14" cy="11" r="2.2" class="u-muted-stroke"/>
        <rect x="19" y="9.5" width="28" height="3" rx="1.5" class="u-muted-fill" opacity="0.45"/>
        <!-- 主 CTA 按钮 -->
        ${armed ? `<rect x="151" y="3.5" width="49" height="15" rx="5.5" class="u-accent-ring"/>` : ""}
        <rect x="153" y="5.5" width="45" height="11" rx="4" class="u-accent-fill"/>
        <rect x="161" y="9.5" width="29" height="3" rx="1.5" class="u-on-accent"/>
        <!-- 左侧筛选栏 -->
        <rect x="0" y="22" width="44" height="102" class="u-subtle" opacity="0.55"/>
        <line x1="44" y1="22" x2="44" y2="124" class="u-line"/>
        <rect x="6" y="30" width="32" height="11" rx="3" class="${filtered ? "u-muted-soft" : "u-accent-soft"}"/>
        <rect x="11" y="34" width="18" height="3" rx="1.5" class="${filtered ? "u-muted-fill" : "u-accent-fill"}"/>
        <rect x="6" y="45" width="32" height="11" rx="3" class="${filtered ? "u-accent-soft" : "u-transparent"}"/>
        <rect x="11" y="49" width="20" height="3" rx="1.5" class="${filtered ? "u-accent-fill" : "u-muted-fill"}" opacity="${filtered ? "1" : "0.6"}"/>
        <rect x="11" y="64" width="16" height="3" rx="1.5" class="u-muted-fill" opacity="0.45"/>
        <rect x="11" y="77" width="21" height="3" rx="1.5" class="u-muted-fill" opacity="0.45"/>
        <!-- 右侧 2x2 专题卡片网格 -->
        <rect x="52" y="30" width="68" height="40" rx="5" class="u-card u-line"/>
        <rect x="58" y="36" width="22" height="5" rx="2.5" class="u-accent-soft"/>
        <rect x="58" y="46" width="46" height="4" rx="2" class="u-ink-fill" opacity="0.82"/>
        <rect x="58" y="54" width="54" height="3" rx="1.5" class="u-muted-fill" opacity="0.45"/>
        <rect x="58" y="60" width="36" height="3" rx="1.5" class="u-muted-fill" opacity="0.35"/>

        <rect x="128" y="30" width="68" height="40" rx="5" class="u-card u-line" opacity="${filtered ? "0.28" : "1"}"/>
        <rect x="134" y="36" width="18" height="5" rx="2.5" class="u-ok-soft"/>
        <rect x="134" y="46" width="42" height="4" rx="2" class="u-ink-fill" opacity="${filtered ? "0.24" : "0.8"}"/>
        <rect x="134" y="54" width="52" height="3" rx="1.5" class="u-muted-fill" opacity="${filtered ? "0.18" : "0.45"}"/>
        <rect x="134" y="60" width="30" height="3" rx="1.5" class="u-muted-fill" opacity="${filtered ? "0.15" : "0.35"}"/>

        <rect x="52" y="77" width="68" height="40" rx="5" class="u-card u-line" opacity="${filtered ? "0.28" : "1"}"/>
        <rect x="58" y="83" width="24" height="5" rx="2.5" class="u-muted-soft"/>
        <rect x="58" y="93" width="48" height="4" rx="2" class="u-ink-fill" opacity="${filtered ? "0.24" : "0.78"}"/>
        <rect x="58" y="101" width="50" height="3" rx="1.5" class="u-muted-fill" opacity="${filtered ? "0.18" : "0.42"}"/>

        <rect x="128" y="77" width="68" height="40" rx="5" class="u-card ${filtered ? "u-accent-stroke" : "u-line"}"/>
        <rect x="134" y="83" width="24" height="5" rx="2.5" class="u-accent-soft"/>
        <rect x="134" y="93" width="44" height="4" rx="2" class="u-ink-fill" opacity="0.82"/>
        <rect x="134" y="101" width="52" height="3" rx="1.5" class="u-muted-fill" opacity="0.45"/>
        <rect x="134" y="107" width="32" height="3" rx="1.5" class="u-muted-fill" opacity="0.35"/>
      </svg>`;
  }

  if (screenId === "config") {
    const deep = stateIdx === 1;
    const invalid = stateIdx === 2;
    return `
      <svg class="mini-ui" viewBox="0 0 206 124" fill="none" aria-hidden="true">
        <rect width="206" height="124" class="u-subtle"/>
        <!-- 底层淡化背景卡 -->
        <rect x="10" y="12" width="58" height="38" rx="4" class="u-card" opacity="0.42"/>
        <rect x="138" y="12" width="58" height="38" rx="4" class="u-card" opacity="0.42"/>
        <rect x="10" y="74" width="58" height="38" rx="4" class="u-card" opacity="0.42"/>
        <rect x="138" y="74" width="58" height="38" rx="4" class="u-card" opacity="0.42"/>
        <!-- 柔和遮罩 -->
        <rect width="206" height="124" class="u-scrim"/>
        <!-- 居中配置模态框 -->
        <rect x="33" y="12" width="140" height="100" rx="8" class="u-card u-line"/>
        <rect x="43" y="21" width="48" height="4.5" rx="2" class="u-ink-fill" opacity="0.85"/>
        <circle cx="161" cy="23" r="3" class="u-muted-soft"/>
        <line x1="33" y1="31" x2="173" y2="31" class="u-line"/>
        <!-- 主题输入框 -->
        <rect x="43" y="37" width="120" height="16" rx="4" class="${invalid ? "u-err-soft u-err-stroke" : "u-subtle u-line"}"/>
        <rect x="49" y="43.5" width="${invalid ? "32" : "66"}" height="3" rx="1.5" class="${invalid ? "u-err-fill" : "u-ink-fill"}" opacity="${invalid ? "0.9" : "0.65"}"/>
        ${invalid ? `<rect x="43" y="55" width="56" height="2.8" rx="1.4" class="u-err-fill" opacity="0.85"/>` : ""}
        <!-- 范围分段胶囊 -->
        <rect x="43" y="61" width="36" height="13" rx="4" class="${deep ? "u-subtle u-line" : "u-accent-soft u-accent-stroke"}"/>
        <rect x="51" y="66" width="20" height="3" rx="1.5" class="${deep ? "u-muted-fill" : "u-accent-fill"}"/>
        <rect x="84" y="61" width="36" height="13" rx="4" class="u-subtle u-line"/>
        <rect x="92" y="66" width="20" height="3" rx="1.5" class="u-muted-fill" opacity="0.65"/>
        <rect x="125" y="61" width="38" height="13" rx="4" class="${deep ? "u-accent-soft u-accent-stroke" : "u-subtle u-line"}"/>
        <rect x="134" y="66" width="20" height="3" rx="1.5" class="${deep ? "u-accent-fill" : "u-muted-fill"}" opacity="${deep ? "1" : "0.65"}"/>
        <!-- 开关选项行 -->
        <rect x="43" y="81" width="44" height="3" rx="1.5" class="u-muted-fill" opacity="0.7"/>
        <rect x="145" y="78" width="18" height="9" rx="4.5" class="${deep ? "u-accent-fill" : "u-muted-soft"}"/>
        <circle cx="${deep ? "158.5" : "149.5"}" cy="82.5" r="3.2" class="u-on-accent"/>
        <!-- 底部操作条 -->
        <line x1="33" y1="92" x2="173" y2="92" class="u-line"/>
        <rect x="96" y="96.5" width="28" height="11" rx="3.5" class="u-subtle u-line"/>
        <rect x="103" y="100.5" width="14" height="3" rx="1.5" class="u-muted-fill"/>
        <rect x="129" y="96.5" width="34" height="11" rx="3.5" class="${invalid ? "u-muted-soft" : "u-accent-fill"}"/>
        <rect x="136" y="100.5" width="20" height="3" rx="1.5" class="${invalid ? "u-muted-fill" : "u-on-accent"}"/>
      </svg>`;
  }

  if (screenId === "loading") {
    const pct = stateIdx === 0 ? 36 : stateIdx === 1 ? 78 : 91;
    const warn = stateIdx === 2;
    const barW = Math.round((134 * pct) / 100);
    return `
      <svg class="mini-ui" viewBox="0 0 206 124" fill="none" aria-hidden="true">
        <rect width="206" height="124" class="u-bg"/>
        <!-- 顶部步骤条 -->
        <rect x="26" y="13" width="154" height="22" rx="6" class="u-subtle u-line"/>
        <circle cx="44" cy="24" r="5" class="${stateIdx >= 1 ? "u-ok-fill" : "u-accent-fill"}"/>
        <line x1="52" y1="24" x2="95" y2="24" class="${stateIdx >= 1 ? "u-ok-stroke" : "u-line"}" stroke-width="1.5"/>
        <circle cx="103" cy="24" r="5" class="${stateIdx >= 2 ? "u-ok-fill" : stateIdx === 1 ? "u-accent-fill" : "u-muted-soft"}"/>
        <line x1="111" y1="24" x2="154" y2="24" class="${stateIdx >= 2 ? "u-err-stroke" : "u-line"}" stroke-width="1.5"/>
        <circle cx="162" cy="24" r="5" class="${warn ? "u-err-fill" : "u-muted-soft"}"/>
        <!-- 进度条与百分比 -->
        <rect x="26" y="43" width="134" height="6" rx="3" class="u-subtle"/>
        <rect x="26" y="43" width="${barW}" height="6" rx="3" class="${warn ? "u-err-fill" : "u-accent-fill"}"/>
        <text x="165" y="48.5" font-size="7.5" font-family="ui-monospace, monospace" font-weight="600" class="${warn ? "u-err-fill" : "u-ink-fill"}">${pct}%</text>
        <!-- 结构化骨架块 -->
        <rect x="26" y="56" width="154" height="40" rx="6" class="u-card u-line"/>
        <rect x="34" y="63" width="76" height="4.5" rx="2" class="u-ink-fill" opacity="0.22"/>
        <rect x="34" y="72" width="136" height="4" rx="2" class="u-muted-soft"/>
        <rect x="34" y="80" width="112" height="4" rx="2" class="u-muted-soft" opacity="0.72"/>
        ${warn
          ? `<rect x="34" y="87" width="84" height="5" rx="2.5" class="u-err-soft"/><rect x="38" y="88.5" width="54" height="2" rx="1" class="u-err-fill"/>`
          : `<rect x="34" y="87" width="58" height="4" rx="2" class="u-accent-soft"/>`
        }
        <!-- 底部中止按钮 -->
        <rect x="78" y="103" width="50" height="12" rx="4" class="u-subtle u-line"/>
        <rect x="91" y="107.5" width="24" height="3" rx="1.5" class="u-muted-fill"/>
      </svg>`;
  }

  if (screenId === "workbench") {
    const annotated = stateIdx === 1;
    const ready = stateIdx === 2;
    return `
      <svg class="mini-ui" viewBox="0 0 206 124" fill="none" aria-hidden="true">
        <rect width="206" height="124" class="u-bg"/>
        <!-- 顶栏 -->
        <rect x="0" y="0" width="206" height="22" class="u-subtle"/>
        <line x1="0" y1="22" x2="206" y2="22" class="u-line"/>
        <rect x="8" y="8.5" width="44" height="4.5" rx="2" class="u-ink-fill" opacity="0.82"/>
        <rect x="122" y="5.5" width="30" height="11" rx="3.5" class="u-card u-line"/>
        <rect x="129" y="9.5" width="16" height="3" rx="1.5" class="u-muted-fill"/>
        ${ready ? `<rect x="154" y="3.5" width="46" height="15" rx="5.5" class="u-accent-ring"/>` : ""}
        <rect x="156" y="5.5" width="42" height="11" rx="3.5" class="u-accent-fill"/>
        <rect x="163" y="9.5" width="28" height="3" rx="1.5" class="u-on-accent"/>
        <!-- 左栏目录树 -->
        <rect x="0" y="22" width="56" height="102" class="u-subtle" opacity="0.5"/>
        <line x1="56" y1="22" x2="56" y2="124" class="u-line"/>
        <rect x="6" y="30" width="44" height="12" rx="3.5" class="u-accent-soft"/>
        <circle cx="12" cy="36" r="2.2" class="${ready ? "u-ok-fill" : "u-accent-fill"}"/>
        <rect x="18" y="34.5" width="26" height="3" rx="1.5" class="u-accent-fill"/>
        <circle cx="12" cy="51" r="2.2" class="${ready ? "u-ok-fill" : "u-muted-fill"}" opacity="${ready ? "1" : "0.55"}"/>
        <rect x="18" y="49.5" width="28" height="3" rx="1.5" class="u-muted-fill" opacity="0.65"/>
        <circle cx="12" cy="65" r="2.2" class="${ready ? "u-ok-fill" : "u-muted-fill"}" opacity="${ready ? "1" : "0.55"}"/>
        <rect x="18" y="63.5" width="24" height="3" rx="1.5" class="u-muted-fill" opacity="0.65"/>
        <circle cx="12" cy="79" r="2.2" class="${ready ? "u-ok-fill" : "u-muted-fill"}" opacity="${ready ? "1" : "0.55"}"/>
        <rect x="18" y="77.5" width="30" height="3" rx="1.5" class="u-muted-fill" opacity="0.55"/>
        <!-- 右栏工作区文档 -->
        <rect x="65" y="30" width="131" height="34" rx="5" class="u-card u-line"/>
        <rect x="72" y="37" width="54" height="4.5" rx="2" class="u-ink-fill" opacity="0.86"/>
        <rect x="72" y="46" width="114" height="3.2" rx="1.6" class="u-muted-fill" opacity="0.52"/>
        <rect x="72" y="53" width="92" height="3.2" rx="1.6" class="u-muted-fill" opacity="0.42"/>
        <!-- 要点高亮批注块 -->
        <rect x="65" y="71" width="131" height="44" rx="5" class="${annotated ? "u-accent-soft u-accent-stroke" : "u-card u-line"}"/>
        <rect x="65" y="71" width="3.5" height="44" rx="1.5" class="u-accent-fill"/>
        <rect x="75" y="78" width="66" height="4" rx="2" class="u-ink-fill" opacity="0.82"/>
        <rect x="75" y="87" width="108" height="3" rx="1.5" class="u-muted-fill" opacity="0.55"/>
        <rect x="75" y="94" width="84" height="3" rx="1.5" class="u-muted-fill" opacity="0.45"/>
        ${annotated
          ? `<rect x="148" y="76" width="42" height="10" rx="5" class="u-accent-fill"/><rect x="155" y="79.5" width="28" height="3" rx="1.5" class="u-on-accent"/>`
          : `<rect x="75" y="103" width="26" height="5" rx="2.5" class="u-ok-soft"/><rect x="106" y="103" width="30" height="5" rx="2.5" class="u-muted-soft"/>`
        }
      </svg>`;
  }

  if (screenId === "fallback") {
    const emptyScope = stateIdx === 1;
    const hasCache = stateIdx === 2;
    const codeText = emptyScope ? "EMPTY_SCOPE" : hasCache ? "CACHE_READY" : "ERR_TIMEOUT";
    return `
      <svg class="mini-ui" viewBox="0 0 206 124" fill="none" aria-hidden="true">
        <rect width="206" height="124" class="u-bg"/>
        <rect x="24" y="12" width="158" height="100" rx="8" class="u-card u-line"/>
        <!-- 顶部状态圆环图标 -->
        <circle cx="103" cy="33" r="12" class="${hasCache ? "u-ok-soft" : "u-err-soft"}"/>
        <circle cx="103" cy="33" r="8" class="${hasCache ? "u-ok-stroke" : "u-err-stroke"}" stroke-width="1.6"/>
        ${hasCache
          ? `<path d="M99.5 33 L102 35.6 L107 30.4" class="u-ok-stroke" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<line x1="103" y1="29.5" x2="103" y2="33.8" class="u-err-stroke" stroke-width="1.8" stroke-linecap="round"/><circle cx="103" cy="36.8" r="1" class="u-err-fill"/>`
        }
        <!-- 错误码胶囊 -->
        <rect x="70" y="50" width="66" height="12" rx="6" class="${hasCache ? "u-ok-soft" : "u-err-soft"}"/>
        <text x="103" y="58.5" text-anchor="middle" font-size="6.8" font-family="ui-monospace, monospace" font-weight="700" class="${hasCache ? "u-ok-fill" : "u-err-fill"}">${codeText}</text>
        <!-- 说明行 -->
        <rect x="52" y="68" width="102" height="3.5" rx="1.75" class="u-ink-fill" opacity="0.68"/>
        <rect x="64" y="76" width="78" height="3" rx="1.5" class="u-muted-fill" opacity="0.48"/>
        <!-- 双操作按钮 -->
        <rect x="44" y="88" width="54" height="14" rx="4" class="${emptyScope ? "u-accent-fill" : "u-subtle u-line"}"/>
        <rect x="55" y="93.5" width="32" height="3" rx="1.5" class="${emptyScope ? "u-on-accent" : "u-muted-fill"}"/>
        <rect x="106" y="88" width="56" height="14" rx="4" class="${emptyScope ? "u-subtle u-line" : hasCache ? "u-ok-fill" : "u-err-fill"}"/>
        <rect x="118" y="93.5" width="32" height="3" rx="1.5" class="${emptyScope ? "u-muted-fill" : "u-on-accent"}"/>
      </svg>`;
  }

  // receipt
  const copied = stateIdx === 1;
  const looping = stateIdx === 2;
  return `
    <svg class="mini-ui" viewBox="0 0 206 124" fill="none" aria-hidden="true">
      <rect width="206" height="124" class="u-bg"/>
      <rect x="28" y="10" width="150" height="104" rx="8" class="u-card u-line"/>
      <!-- 绿色完成章 -->
      <circle cx="103" cy="28" r="10.5" class="u-ok-soft"/>
      <circle cx="103" cy="28" r="7" class="u-ok-fill"/>
      <path d="M99.8 28 L102 30.3 L106.5 25.8" class="u-on-accent-stroke" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- 三行回执校验表 -->
      <rect x="42" y="45" width="122" height="27" rx="5" class="u-subtle u-line"/>
      <rect x="48" y="50" width="24" height="3" rx="1.5" class="u-muted-fill" opacity="0.65"/>
      <rect x="128" y="50" width="30" height="3" rx="1.5" class="u-ink-fill" opacity="0.78"/>
      <line x1="48" y1="58" x2="158" y2="58" class="u-line"/>
      <rect x="48" y="63" width="28" height="3" rx="1.5" class="u-muted-fill" opacity="0.65"/>
      <rect x="134" y="63" width="24" height="3" rx="1.5" class="u-ok-fill" opacity="0.85"/>
      <!-- 短链复制条 -->
      <rect x="42" y="77" width="84" height="12" rx="4" class="${copied ? "u-accent-soft u-accent-stroke" : "u-subtle u-line"}"/>
      <rect x="48" y="81.5" width="54" height="3" rx="1.5" class="${copied ? "u-accent-fill" : "u-muted-fill"}" opacity="0.75"/>
      <rect x="130" y="77" width="34" height="12" rx="4" class="${copied ? "u-ok-fill" : "u-card u-line"}"/>
      <rect x="137" y="81.5" width="20" height="3" rx="1.5" class="${copied ? "u-on-accent" : "u-ink-fill"}" opacity="${copied ? "1" : "0.7"}"/>
      <!-- 底部返回入口闭环按钮 -->
      ${looping ? `<rect x="61" y="93" width="84" height="16" rx="5.5" class="u-accent-ring"/>` : ""}
      <rect x="63" y="95" width="80" height="12" rx="4" class="${looping ? "u-accent-fill" : "u-subtle u-line"}"/>
      <rect x="83" y="99.5" width="40" height="3" rx="1.5" class="${looping ? "u-on-accent" : "u-ink-fill"}" opacity="${looping ? "1" : "0.75"}"/>
    </svg>`;
}

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6b6a65);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 16px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --_error: #d94b3d;
  --_ok: #1b8a5a;
  --_grid-dot: rgba(23, 24, 26, 0.12);
  --_scrim: rgba(23, 24, 26, 0.16);
  --_shadow-card: 0 2px 8px -2px rgba(23, 24, 26, 0.08), 0 10px 24px -10px rgba(23, 24, 26, 0.14);
  --_shadow-focus: 0 8px 24px -6px rgba(23, 24, 26, 0.18), 0 20px 44px -14px rgba(23, 24, 26, 0.22);
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1a1b20);
  --_surface-subtle: var(--dp-surface-subtle, #121318);
  --_ink: var(--dp-ink, #f2f2ee);
  --_muted: var(--dp-muted, #94948d);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.13));
  --_error: #f16d5f;
  --_ok: #38b882;
  --_grid-dot: rgba(255, 255, 255, 0.12);
  --_scrim: rgba(0, 0, 0, 0.42);
  --_shadow-card: 0 4px 12px -2px rgba(0, 0, 0, 0.36), 0 14px 28px -12px rgba(0, 0, 0, 0.52);
  --_shadow-focus: 0 10px 28px -6px rgba(0, 0, 0, 0.56), 0 24px 48px -14px rgba(0, 0, 0, 0.68);
}

*, *::before, *::after { box-sizing: border-box; }

button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible,
.screen-card:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.shell {
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow-card);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 顶栏控制区 */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 11px 14px;
  background: var(--_surface);
  border-bottom: 1px solid var(--_line);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand-mark {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--_accent) 13%, var(--_surface));
  border: 1px solid color-mix(in srgb, var(--_accent) 30%, transparent);
  color: var(--_accent);
  display: grid;
  place-items: center;
  flex: none;
}

.brand-title {
  font-size: 13px;
  font-weight: 650;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.brand-meta {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.seg-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 9px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  gap: 2px;
  max-width: 100%;
}

.seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 500;
  color: var(--_muted);
  white-space: nowrap;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
}

.seg-btn:active { transform: scale(0.97); }

.seg-btn[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
}
.dot-all { background: var(--_ink); opacity: 0.55; }
.dot-happy { background: var(--_accent); }
.dot-error { background: var(--_error); }

.tools-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.zoom-bar {
  display: inline-flex;
  align-items: center;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  border-radius: 8px;
  padding: 2px;
}

.icon-btn {
  height: 24px;
  min-width: 24px;
  padding: 0 6px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 550;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  transition: background-color 140ms ease-out, color 140ms ease-out, transform 110ms ease-out;
}

.icon-btn:active { transform: scale(0.96); }

.zoom-readout {
  font-family: var(--_mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  min-width: 40px;
  text-align: center;
  padding: 0 2px;
}

.layout-btn {
  height: 28px;
  padding: 0 9px;
  border-radius: 8px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-size: 11.5px;
  font-weight: 500;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background-color 150ms ease-out, color 150ms ease-out, transform 110ms ease-out;
}

.layout-btn:active { transform: scale(0.97); }

/* 主画布视口 */
.viewport {
  position: relative;
  width: 100%;
  height: 432px;
  background-color: var(--_surface-subtle);
  background-image: radial-gradient(var(--_grid-dot) 1px, transparent 1px);
  background-size: 20px 20px;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  cursor: grab;
}

.viewport.is-dragging {
  cursor: grabbing;
}

.world {
  position: absolute;
  left: 0;
  top: 0;
  width: 1200px;
  height: 640px;
  transform-origin: 0 0;
  will-change: transform;
}

/* 有向贝塞尔 SVG 边层 */
.edge-svg {
  position: absolute;
  inset: 0;
  width: 1200px;
  height: 640px;
  overflow: visible;
  pointer-events: none;
}

.edge-group {
  transition: opacity 220ms ease-out;
}

.edge-group.is-dim {
  opacity: 0.16;
}

.edge-path {
  fill: none;
  stroke-width: 1.8;
  stroke-linecap: round;
  transition: stroke 180ms ease-out, stroke-width 180ms ease-out, opacity 200ms ease-out;
}

.edge-path.kind-happy {
  stroke: var(--_accent);
  opacity: 0.72;
}

.edge-path.kind-error {
  stroke: var(--_error);
  stroke-dasharray: 5 4;
  opacity: 0.78;
}

.edge-group.is-hot .edge-path {
  stroke-width: 2.8;
  opacity: 1;
}

.edge-glow {
  fill: none;
  stroke-width: 8;
  stroke-linecap: round;
  opacity: 0;
  transition: opacity 180ms ease-out;
}

.edge-glow.kind-happy { stroke: var(--_accent); }
.edge-glow.kind-error { stroke: var(--_error); }

.edge-group.is-hot .edge-glow {
  opacity: 0.16;
}

.edge-arrow {
  transition: opacity 180ms ease-out;
}
.edge-arrow.kind-happy { fill: var(--_accent); opacity: 0.85; }
.edge-arrow.kind-error { fill: var(--_error); opacity: 0.88; }
.edge-group.is-hot .edge-arrow { opacity: 1; }

.edge-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 22;
  pointer-events: stroke;
  cursor: pointer;
}

.particle-halo.kind-happy { fill: var(--_accent); }
.particle-halo.kind-error { fill: var(--_error); }
.particle-core.kind-happy { fill: var(--_accent); }
.particle-core.kind-error { fill: var(--_error); }

/* 触发条件胶囊 */
.edge-pills {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.edge-pill {
  position: absolute;
  transform: translate(-50%, -50%);
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2.5px 7px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  font-size: 9.5px;
  font-weight: 550;
  line-height: 1.3;
  color: var(--_ink);
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  transition: opacity 200ms ease-out, border-color 160ms ease-out, background-color 160ms ease-out, transform 180ms cubic-bezier(0.23, 1, 0.32, 1), left 320ms cubic-bezier(0.23, 1, 0.32, 1), top 320ms cubic-bezier(0.23, 1, 0.32, 1);
}

.edge-pill.is-dim {
  opacity: 0.16;
  pointer-events: none;
}

.edge-pill.is-hot {
  transform: translate(-50%, -50%) scale(1.07);
  z-index: 6;
}

.edge-pill.kind-happy.is-hot {
  border-color: var(--_accent);
  color: var(--_accent);
}

.edge-pill.kind-error.is-hot {
  border-color: var(--_error);
  color: var(--_error);
}

.edge-pill-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex: none;
}
.edge-pill.kind-happy .edge-pill-dot { background: var(--_accent); }
.edge-pill.kind-error .edge-pill-dot { background: var(--_error); }

/* 6 张微缩真界面卡片 */
.screen-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.screen-card {
  position: absolute;
  width: 206px;
  height: 152px;
  transform: translate(-50%, -50%);
  pointer-events: auto;
  border-radius: 10px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-card);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  text-align: left;
  cursor: pointer;
  transition: opacity 220ms ease-out, border-color 180ms ease-out, box-shadow 220ms ease-out, transform 200ms cubic-bezier(0.23, 1, 0.32, 1), left 340ms cubic-bezier(0.23, 1, 0.32, 1), top 340ms cubic-bezier(0.23, 1, 0.32, 1);
}

.screen-card.is-dim {
  opacity: 0.28;
}

.screen-card.is-linked {
  border-color: var(--_accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--_accent) 20%, transparent), var(--_shadow-card);
}

.screen-card.lane-error.is-linked {
  border-color: var(--_error);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--_error) 22%, transparent), var(--_shadow-card);
}

.screen-card.is-focused {
  border-color: var(--_accent);
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--_accent) 24%, transparent), var(--_shadow-focus);
  z-index: 8;
}

.screen-card.lane-error.is-focused {
  border-color: var(--_error);
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--_error) 24%, transparent), var(--_shadow-focus);
}

.chrome {
  height: 28px;
  flex: none;
  padding: 0 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  background: var(--_surface);
  border-bottom: 1px solid var(--_line);
}

.chrome-left {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.step-badge {
  font-family: var(--_mono);
  font-size: 9px;
  font-weight: 700;
  padding: 1px 4.5px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--_accent) 12%, var(--_surface));
  color: var(--_accent);
  flex: none;
}

.screen-card.lane-error .step-badge {
  background: color-mix(in srgb, var(--_error) 14%, var(--_surface));
  color: var(--_error);
}

.screen-name {
  font-size: 10.5px;
  font-weight: 650;
  color: var(--_ink);
  white-space: nowrap;
}

.screen-route {
  font-family: var(--_mono);
  font-size: 8.5px;
  color: var(--_muted);
  white-space: nowrap;
}

.art-host {
  flex: 1;
  width: 100%;
  height: 124px;
  overflow: hidden;
  display: block;
}

.mini-ui {
  width: 100%;
  height: 100%;
  display: block;
}

/* 微缩真界面内部矢量令牌映射 */
.u-bg { fill: var(--_surface); }
.u-card { fill: var(--_surface); }
.u-subtle { fill: var(--_surface-subtle); }
.u-scrim { fill: var(--_scrim); }
.u-transparent { fill: transparent; }
.u-line { stroke: var(--_line); stroke-width: 0.9; }
.u-ink-fill { fill: var(--_ink); }
.u-muted-fill { fill: var(--_muted); }
.u-muted-stroke { stroke: var(--_muted); stroke-width: 1; }
.u-muted-soft { fill: color-mix(in srgb, var(--_muted) 15%, transparent); }
.u-accent-fill { fill: var(--_accent); }
.u-accent-stroke { stroke: var(--_accent); stroke-width: 1.1; }
.u-accent-soft { fill: color-mix(in srgb, var(--_accent) 14%, transparent); }
.u-accent-ring { fill: none; stroke: var(--_accent); stroke-width: 1.4; stroke-dasharray: 3 2; }
.u-ok-fill { fill: var(--_ok); }
.u-ok-stroke { stroke: var(--_ok); }
.u-ok-soft { fill: color-mix(in srgb, var(--_ok) 15%, transparent); }
.u-err-fill { fill: var(--_error); }
.u-err-stroke { stroke: var(--_error); stroke-width: 1.1; }
.u-err-soft { fill: color-mix(in srgb, var(--_error) 14%, transparent); }
.u-on-accent { fill: #ffffff; }
.u-on-accent-stroke { stroke: #ffffff; }

/* 视口浮动 HUD：左上状态胶囊 */
.hud-top {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
  z-index: 12;
}

.hud-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_surface) 92%, transparent);
  border: 1px solid var(--_line);
  font-size: 11.5px;
  color: var(--_ink);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  max-width: 100%;
}

.hud-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hud-back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--_accent) 13%, var(--_surface));
  color: var(--_accent);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 140ms ease-out, transform 110ms ease-out;
}
.hud-back:active { transform: scale(0.96); }
.hud-back[hidden] { display: none; }

/* 角落微缩雷达导航 */
.radar {
  position: absolute;
  left: 10px;
  bottom: 10px;
  width: 112px;
  height: 64px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--_surface) 92%, transparent);
  border: 1px solid var(--_line);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  z-index: 12;
  cursor: crosshair;
  overflow: hidden;
}

.radar-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.radar-node {
  fill: color-mix(in srgb, var(--_muted) 36%, transparent);
  stroke: var(--_line);
  stroke-width: 0.6;
}
.radar-node.lane-error {
  fill: color-mix(in srgb, var(--_error) 35%, transparent);
}
.radar-node.is-focused {
  fill: var(--_accent);
}
.radar-node.lane-error.is-focused {
  fill: var(--_error);
}

.radar-view {
  fill: color-mix(in srgb, var(--_accent) 12%, transparent);
  stroke: var(--_accent);
  stroke-width: 1.1;
}

/* 底部检视与快捷跳转条 */
.dock-bar {
  padding: 11px 14px;
  background: var(--_surface);
  border-top: 1px solid var(--_line);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 10px;
}

.dock-row[hidden] { display: none; }

.screen-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.screen-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4.5px 8.5px;
  border-radius: 7px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-size: 11.5px;
  font-weight: 500;
  color: var(--_ink);
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 110ms ease-out;
}

.screen-chip:active { transform: scale(0.97); }

.screen-chip[aria-pressed="true"] {
  background: color-mix(in srgb, var(--_accent) 12%, var(--_surface));
  border-color: var(--_accent);
  color: var(--_accent);
}

.screen-chip.lane-error[aria-pressed="true"] {
  background: color-mix(in srgb, var(--_error) 12%, var(--_surface));
  border-color: var(--_error);
  color: var(--_error);
}

.chip-num {
  font-family: var(--_mono);
  font-size: 10px;
  color: var(--_muted);
}

.screen-chip[aria-pressed="true"] .chip-num {
  color: inherit;
}

.status-line {
  font-size: 12px;
  color: var(--_muted);
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.status-badge {
  font-family: var(--_mono);
  font-size: 10.5px;
  padding: 1.5px 6px;
  border-radius: 5px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  color: var(--_ink);
  flex: none;
}

.status-badge.kind-happy {
  border-color: color-mix(in srgb, var(--_accent) 45%, transparent);
  color: var(--_accent);
}

.status-badge.kind-error {
  border-color: color-mix(in srgb, var(--_error) 45%, transparent);
  color: var(--_error);
}

/* 聚焦单屏时的内部控件状态检视面板 */
.inspector {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.inspector[hidden] { display: none; }

.inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.inspector-title-wrap {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.inspector-title {
  font-size: 13px;
  font-weight: 650;
  color: var(--_ink);
}

.inspector-route {
  font-family: var(--_mono);
  font-size: 11px;
  color: var(--_muted);
}

.state-pills {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.state-pill {
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-size: 11.5px;
  font-weight: 550;
  color: var(--_muted);
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 110ms ease-out;
}

.state-pill:active { transform: scale(0.97); }

.state-pill[aria-pressed="true"] {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.inspector-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.inspector-desc {
  font-size: 12px;
  color: var(--_muted);
  line-height: 1.45;
}

.out-edges {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.jump-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8.5px;
  border-radius: 7px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-size: 11.5px;
  font-weight: 550;
  color: var(--_ink);
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 110ms ease-out;
}
.jump-btn:active { transform: scale(0.97); }
.jump-btn.kind-happy { color: var(--_accent); border-color: color-mix(in srgb, var(--_accent) 34%, transparent); }
.jump-btn.kind-error { color: var(--_error); border-color: color-mix(in srgb, var(--_error) 34%, transparent); }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover { color: var(--_ink); }
  .icon-btn:hover { background: var(--_surface); color: var(--_ink); }
  .layout-btn:hover { color: var(--_ink); border-color: color-mix(in srgb, var(--_ink) 22%, transparent); }
  .hud-back:hover { background: color-mix(in srgb, var(--_accent) 20%, var(--_surface)); }
  .screen-card:hover {
    border-color: color-mix(in srgb, var(--_accent) 60%, var(--_line));
    box-shadow: var(--_shadow-focus);
  }
  .screen-card.lane-error:hover {
    border-color: color-mix(in srgb, var(--_error) 65%, var(--_line));
  }
  .edge-pill:hover {
    transform: translate(-50%, -50%) scale(1.07);
    border-color: var(--_accent);
  }
  .edge-pill.kind-error:hover {
    border-color: var(--_error);
  }
  .screen-chip:hover {
    border-color: color-mix(in srgb, var(--_ink) 24%, transparent);
  }
  .state-pill:hover { color: var(--_ink); }
  .state-pill[aria-pressed="true"]:hover { color: #ffffff; }
  .jump-btn:hover {
    background: color-mix(in srgb, var(--_accent) 10%, var(--_surface));
  }
  .jump-btn.kind-error:hover {
    background: color-mix(in srgb, var(--_error) 10%, var(--_surface));
  }
}

@media (max-width: 560px) {
  .toolbar {
    padding: 9px 10px;
    gap: 7px;
  }
  .brand-meta { display: none; }
  .seg-group {
    width: 100%;
    justify-content: space-between;
  }
  .seg-btn {
    flex: 1;
    justify-content: center;
    padding: 5px 4px;
    font-size: 11.5px;
  }
  .tools-right {
    width: 100%;
    justify-content: space-between;
  }
  .viewport {
    height: 310px;
  }
  .radar {
    display: none;
  }
  .dock-bar {
    padding: 10px;
  }
  .screen-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: 100%;
    gap: 5px;
  }
  .screen-chip {
    justify-content: center;
    padding: 5px 4px;
    font-size: 11px;
  }
  .chip-num { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .screen-card,
  .edge-group,
  .edge-path,
  .edge-pill,
  .seg-btn,
  .icon-btn,
  .layout-btn,
  .screen-chip,
  .state-pill,
  .jump-btn {
    transition: none !important;
  }
}

:host([reduced-motion]) .screen-card,
:host([reduced-motion]) .edge-group,
:host([reduced-motion]) .edge-path,
:host([reduced-motion]) .edge-pill,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .icon-btn,
:host([reduced-motion]) .layout-btn,
:host([reduced-motion]) .screen-chip,
:host([reduced-motion]) .state-pill,
:host([reduced-motion]) .jump-btn {
  transition: none !important;
}
`;

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

class DpPageAtlasMinimap extends HTMLElement {
  static get observedAttributes() {
    return ["path", "layout", "focus", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._abort = null;
    this._ro = null;

    this._pathMode = "all";
    this._layoutKey = "flow";
    this._focusedId = "";
    this._hoveredEdgeId = "";
    this._screenStates = Object.create(null);
    for (const s of SCREENS) this._screenStates[s.id] = 0;

    this._vw = 780;
    this._vh = 432;
    this._cam = { x: 564, y: 316, s: 0.68 };
    this._vel = { x: 0, y: 0, s: 0 };
    this._target = { x: 564, y: 316, s: 0.68 };

    this._camRaf = 0;
    this._particleRaf = 0;
    this._initRaf = 0;
    this._lastCamTs = 0;
    this._lastParticleTs = 0;
    this._particlePhase = 0;
    this._replayTimer = null;
    this._dragResetTimer = null;
    this._replayRun = 0;

    this._drag = null;
    this._radarDrag = false;
    this._justDragged = false;

    this._dom = Object.create(null);
    this._cardEls = Object.create(null);
    this._chipEls = Object.create(null);
    this._edgeEls = Object.create(null);
    this._pillEls = Object.create(null);
    this._particleEls = Object.create(null);
    this._radarNodeEls = Object.create(null);
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }

    this._syncFromAttributes();

    this._abort?.abort();
    this._abort = new AbortController();
    this._bindEvents(this._abort.signal);

    this._ro?.disconnect();
    this._ro = new ResizeObserver(() => this._measureAndFit(false));
    if (this._dom.viewport) this._ro.observe(this._dom.viewport);

    this._initRaf = requestAnimationFrame(() => {
      this._initRaf = 0;
      this._measureAndFit(true);
      this._applyLayoutGeometry();
      this._updateHighlightClasses();
      this._updateDock();
      this._syncParticleLoop();
    });
  }

  disconnectedCallback() {
    if (this._initRaf) {
      cancelAnimationFrame(this._initRaf);
      this._initRaf = 0;
    }
    if (this._camRaf) {
      cancelAnimationFrame(this._camRaf);
      this._camRaf = 0;
    }
    if (this._particleRaf) {
      cancelAnimationFrame(this._particleRaf);
      this._particleRaf = 0;
    }
    if (this._replayTimer !== null) {
      clearTimeout(this._replayTimer);
      this._replayTimer = null;
    }
    if (this._dragResetTimer !== null) {
      clearTimeout(this._dragResetTimer);
      this._dragResetTimer = null;
    }
    this._justDragged = false;
    this._replayRun++;
    this._drag = null;
    this._radarDrag = false;
    this._ro?.disconnect();
    this._ro = null;
    this._abort?.abort();
    this._abort = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "path") {
      const next = Object.hasOwn(PATH_MODES, newVal) ? newVal : "all";
      if (next !== this._pathMode) {
        this._pathMode = next;
        this._updatePathButtons();
        this._updateHighlightClasses();
        this._updateDock();
        this._syncParticleLoop();
      }
    } else if (name === "layout") {
      const next = Object.hasOwn(LAYOUTS, newVal) ? newVal : "flow";
      if (next !== this._layoutKey) {
        this._layoutKey = next;
        this._applyLayoutGeometry();
        this._updateLayoutButton();
        if (this._focusedId) {
          this._aimAtScreen(this._focusedId, false);
        } else {
          this._aimOverview(false);
        }
        this._renderRadar();
      }
    } else if (name === "focus") {
      const next = newVal && Object.hasOwn(SCREEN_MAP, newVal) ? newVal : "";
      if (next !== this._focusedId) {
        this._focusedId = next;
        if (next) this._aimAtScreen(next, false);
        else this._aimOverview(false);
        this._updateHighlightClasses();
        this._updateDock();
        this._syncParticleLoop();
      }
    } else if (name === "reduced-motion") {
      if (this._isReducedMotion()) {
        this._snapCameraToTarget();
      }
      this._syncParticleLoop();
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _syncFromAttributes() {
    const p = this.getAttribute("path");
    this._pathMode = p && Object.hasOwn(PATH_MODES, p) ? p : "all";
    const l = this.getAttribute("layout");
    this._layoutKey = l && Object.hasOwn(LAYOUTS, l) ? l : "flow";
    const f = this.getAttribute("focus");
    this._focusedId = f && Object.hasOwn(SCREEN_MAP, f) ? f : "";
    this._updatePathButtons();
    this._updateLayoutButton();
  }

  _buildDom() {
    const root = this.shadowRoot;
    root.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const shell = document.createElement("div");
    shell.className = "shell";
    shell.setAttribute("role", "region");
    shell.setAttribute("aria-label", "多屏全景微缩地图");
    shell.setAttribute("aria-roledescription", "page atlas minimap");

    // 顶栏
    const toolbar = document.createElement("div");
    toolbar.className = "toolbar";

    const brand = document.createElement("div");
    brand.className = "brand";
    brand.innerHTML = `
      <span class="brand-mark" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <rect x="1" y="1" width="5" height="4" rx="1" stroke="currentColor" stroke-width="1.3"/>
          <rect x="8" y="1" width="5" height="4" rx="1" stroke="currentColor" stroke-width="1.3"/>
          <rect x="8" y="9" width="5" height="4" rx="1" stroke="currentColor" stroke-width="1.3"/>
          <path d="M6 3H8M10.5 5V9M3.5 5V11H8" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/>
        </svg>
      </span>
      <span class="brand-title">多屏全景地图</span>
      <span class="brand-meta">6 屏 · 9 路径</span>
    `;

    const segGroup = document.createElement("div");
    segGroup.className = "seg-group";
    segGroup.setAttribute("role", "group");
    segGroup.setAttribute("aria-label", "路径分支高亮切换");

    this._dom.pathBtns = Object.create(null);
    for (const [key, label] of Object.entries(PATH_MODES)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.dataset.path = key;
      btn.setAttribute("aria-pressed", key === this._pathMode ? "true" : "false");
      const dot = document.createElement("span");
      dot.className = `dot dot-${key}`;
      dot.setAttribute("aria-hidden", "true");
      const span = document.createElement("span");
      span.textContent = label;
      btn.append(dot, span);
      segGroup.appendChild(btn);
      this._dom.pathBtns[key] = btn;
    }

    const toolsRight = document.createElement("div");
    toolsRight.className = "tools-right";

    const zoomBar = document.createElement("div");
    zoomBar.className = "zoom-bar";
    zoomBar.setAttribute("role", "group");
    zoomBar.setAttribute("aria-label", "地图缩放控制");

    const zoomOut = document.createElement("button");
    zoomOut.type = "button";
    zoomOut.className = "icon-btn";
    zoomOut.dataset.action = "zoom-out";
    zoomOut.setAttribute("aria-label", "缩小视图");
    zoomOut.textContent = "−";

    const zoomReadout = document.createElement("span");
    zoomReadout.className = "zoom-readout";
    zoomReadout.textContent = "100%";

    const zoomIn = document.createElement("button");
    zoomIn.type = "button";
    zoomIn.className = "icon-btn";
    zoomIn.dataset.action = "zoom-in";
    zoomIn.setAttribute("aria-label", "放大视图");
    zoomIn.textContent = "+";

    const zoomFit = document.createElement("button");
    zoomFit.type = "button";
    zoomFit.className = "icon-btn";
    zoomFit.dataset.action = "reset";
    zoomFit.setAttribute("aria-label", "适配全景");
    zoomFit.textContent = "全景";

    zoomBar.append(zoomOut, zoomReadout, zoomIn, zoomFit);

    const layoutBtn = document.createElement("button");
    layoutBtn.type = "button";
    layoutBtn.className = "layout-btn";
    layoutBtn.dataset.action = "toggle-layout";
    layoutBtn.setAttribute("aria-label", "切换地图拓扑排布");

    toolsRight.append(zoomBar, layoutBtn);
    toolbar.append(brand, segGroup, toolsRight);

    // 主画布视口
    const viewport = document.createElement("div");
    viewport.className = "viewport";
    viewport.setAttribute("data-dp-clip-ok", "viewport");
    viewport.setAttribute("tabindex", "0");
    viewport.setAttribute("aria-label", "可拖拽缩放的产品全景画布，按数字键 1 到 6 聚焦屏幕，按 Esc 回到全景");

    // 浮动 HUD
    const hudTop = document.createElement("div");
    hudTop.className = "hud-top";

    const hudPill = document.createElement("div");
    hudPill.className = "hud-pill";
    const hudText = document.createElement("span");
    hudText.className = "hud-text";
    hudText.textContent = "鸟瞰全景 · 拖拽平移，点击屏幕放大检视";
    const hudBack = document.createElement("button");
    hudBack.type = "button";
    hudBack.className = "hud-back";
    hudBack.dataset.action = "reset";
    hudBack.textContent = "← 返回全景";
    hudBack.hidden = true;
    hudPill.append(hudText, hudBack);
    hudTop.appendChild(hudPill);

    // 世界坐标系容器
    const world = document.createElement("div");
    world.className = "world";

    // 有向贝塞尔边 SVG
    const edgeSvg = svgEl("svg", {
      class: "edge-svg",
      viewBox: "0 0 1200 640",
      "aria-hidden": "true",
    });

    const edgesGroup = svgEl("g", { class: "edges-layer" });
    const particlesGroup = svgEl("g", { class: "particles-layer" });
    edgeSvg.append(edgesGroup, particlesGroup);

    const pillsLayer = document.createElement("div");
    pillsLayer.className = "edge-pills";

    for (const edge of EDGES) {
      const g = svgEl("g", { class: `edge-group kind-${edge.kind}`, "data-edge": edge.id });
      const glow = svgEl("path", { class: `edge-glow kind-${edge.kind}` });
      const stroke = svgEl("path", { class: `edge-path kind-${edge.kind}` });
      const arrow = svgEl("path", { class: `edge-arrow kind-${edge.kind}` });
      const hit = svgEl("path", { class: "edge-hit", "data-edge": edge.id });
      g.append(glow, stroke, arrow, hit);
      edgesGroup.appendChild(g);
      this._edgeEls[edge.id] = { g, glow, stroke, arrow, hit };

      // 3 枚沿线流动粒子
      const pSet = [];
      for (let i = 0; i < 3; i++) {
        const halo = svgEl("circle", {
          class: `particle-halo kind-${edge.kind}`,
          r: "5.2",
          display: "none",
        });
        const core = svgEl("circle", {
          class: `particle-core kind-${edge.kind}`,
          r: "2.4",
          display: "none",
        });
        particlesGroup.append(halo, core);
        pSet.push({ halo, core, offset: i / 3 });
      }
      this._particleEls[edge.id] = pSet;

      // 触发条件胶囊
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `edge-pill kind-${edge.kind}`;
      pill.dataset.edge = edge.id;
      pill.setAttribute("aria-label", `${SCREEN_MAP[edge.from].name}到${SCREEN_MAP[edge.to].name}：${edge.trigger}`);
      const pDot = document.createElement("span");
      pDot.className = "edge-pill-dot";
      pDot.setAttribute("aria-hidden", "true");
      const pTxt = document.createElement("span");
      pTxt.textContent = edge.trigger;
      pill.append(pDot, pTxt);
      pillsLayer.appendChild(pill);
      this._pillEls[edge.id] = pill;
    }

    // 6 张微缩真界面卡片
    const screenLayer = document.createElement("div");
    screenLayer.className = "screen-layer";

    for (const s of SCREENS) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `screen-card lane-${s.lane}`;
      card.dataset.screen = s.id;
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-label", `${s.code} ${s.name}（${s.route}），点击放大检视内部控件状态`);

      const chrome = document.createElement("div");
      chrome.className = "chrome";

      const chromeLeft = document.createElement("div");
      chromeLeft.className = "chrome-left";

      const badge = document.createElement("span");
      badge.className = "step-badge";
      badge.textContent = s.code;

      const sName = document.createElement("span");
      sName.className = "screen-name";
      sName.textContent = s.name;

      chromeLeft.append(badge, sName);

      const route = document.createElement("span");
      route.className = "screen-route";
      route.textContent = s.route.replace("/atlas", "");

      chrome.append(chromeLeft, route);

      const artHost = document.createElement("div");
      artHost.className = "art-host";
      artHost.innerHTML = renderScreenSvg(s.id, 0);

      card.append(chrome, artHost);
      screenLayer.appendChild(card);
      this._cardEls[s.id] = { card, artHost };
    }

    world.append(edgeSvg, pillsLayer, screenLayer);

    // 角落微缩雷达导航
    const radar = document.createElement("div");
    radar.className = "radar";
    radar.setAttribute("aria-hidden", "true");
    const radarSvg = svgEl("svg", { class: "radar-svg", viewBox: "0 0 120 68" });
    for (const s of SCREENS) {
      const rNode = svgEl("rect", {
        class: `radar-node lane-${s.lane}`,
        rx: "2",
        width: "16",
        height: "11",
      });
      radarSvg.appendChild(rNode);
      this._radarNodeEls[s.id] = rNode;
    }
    const radarView = svgEl("rect", { class: "radar-view", rx: "2", x: "4", y: "4", width: "60", height: "36" });
    radarSvg.appendChild(radarView);
    radar.appendChild(radarSvg);

    viewport.append(hudTop, world, radar);

    // 底部快捷栏 + 单屏控件状态检视面板
    const dockBar = document.createElement("div");
    dockBar.className = "dock-bar";

    const overviewRow = document.createElement("div");
    overviewRow.className = "dock-row";

    const strip = document.createElement("div");
    strip.className = "screen-strip";
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", "快速聚焦微缩屏幕");

    for (const s of SCREENS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `screen-chip lane-${s.lane}`;
      chip.dataset.screen = s.id;
      chip.setAttribute("aria-pressed", "false");
      const num = document.createElement("span");
      num.className = "chip-num";
      num.textContent = s.code;
      const lbl = document.createElement("span");
      lbl.textContent = s.name;
      chip.append(num, lbl);
      strip.appendChild(chip);
      this._chipEls[s.id] = chip;
    }

    const statusLine = document.createElement("div");
    statusLine.className = "status-line";
    const statusBadge = document.createElement("span");
    statusBadge.className = "status-badge";
    statusBadge.textContent = "全景";
    const statusText = document.createElement("span");
    statusText.textContent = "正常主路径 5 条 · 异常兜底 4 条";
    statusLine.append(statusBadge, statusText);

    overviewRow.append(strip, statusLine);

    const inspector = document.createElement("div");
    inspector.className = "inspector";
    inspector.hidden = true;

    const inspectorHead = document.createElement("div");
    inspectorHead.className = "inspector-head";
    const inspectorTitleWrap = document.createElement("div");
    inspectorTitleWrap.className = "inspector-title-wrap";
    const inspectorTitle = document.createElement("span");
    inspectorTitle.className = "inspector-title";
    const inspectorRoute = document.createElement("span");
    inspectorRoute.className = "inspector-route";
    inspectorTitleWrap.append(inspectorTitle, inspectorRoute);

    const statePills = document.createElement("div");
    statePills.className = "state-pills";
    statePills.setAttribute("role", "group");
    statePills.setAttribute("aria-label", "切换内部控件状态");

    inspectorHead.append(inspectorTitleWrap, statePills);

    const inspectorFoot = document.createElement("div");
    inspectorFoot.className = "inspector-foot";
    const inspectorDesc = document.createElement("div");
    inspectorDesc.className = "inspector-desc";
    const outEdges = document.createElement("div");
    outEdges.className = "out-edges";
    inspectorFoot.append(inspectorDesc, outEdges);

    inspector.append(inspectorHead, inspectorFoot);

    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");

    dockBar.append(overviewRow, inspector, live);
    shell.append(toolbar, viewport, dockBar);
    root.appendChild(shell);

    this._dom.shell = shell;
    this._dom.viewport = viewport;
    this._dom.world = world;
    this._dom.zoomReadout = zoomReadout;
    this._dom.layoutBtn = layoutBtn;
    this._dom.hudText = hudText;
    this._dom.hudBack = hudBack;
    this._dom.radar = radar;
    this._dom.radarView = radarView;
    this._dom.overviewRow = overviewRow;
    this._dom.statusBadge = statusBadge;
    this._dom.statusText = statusText;
    this._dom.inspector = inspector;
    this._dom.inspectorTitle = inspectorTitle;
    this._dom.inspectorRoute = inspectorRoute;
    this._dom.statePills = statePills;
    this._dom.inspectorDesc = inspectorDesc;
    this._dom.outEdges = outEdges;
    this._dom.live = live;
  }

  _bindEvents(signal) {
    const root = this.shadowRoot;
    const { viewport, radar } = this._dom;

    // 统一点击委托
    root.addEventListener(
      "click",
      (ev) => {
        const target = ev.target instanceof Element ? ev.target : null;
        if (!target) return;

        const pathBtn = target.closest(".seg-btn");
        if (pathBtn) {
          this._cancelReplay();
          this.setPath(pathBtn.dataset.path || "all");
          return;
        }

        const actionBtn = target.closest("[data-action]");
        if (actionBtn) {
          this._cancelReplay();
          const act = actionBtn.dataset.action;
          if (act === "zoom-in") this.zoomBy(1.24);
          else if (act === "zoom-out") this.zoomBy(1 / 1.24);
          else if (act === "reset") this.resetOverview();
          else if (act === "toggle-layout") {
            const next = this._layoutKey === "flow" ? "compact" : "flow";
            this._layoutKey = next;
            this.setAttribute("layout", next);
            this._applyLayoutGeometry();
            this._updateLayoutButton();
            if (this._focusedId) this._aimAtScreen(this._focusedId, false);
            else this._aimOverview(false);
            this._renderRadar();
          }
          return;
        }

        const statePill = target.closest(".state-pill");
        if (statePill && this._focusedId) {
          this._cancelReplay();
          const idx = Number(statePill.dataset.stateIdx || 0);
          this._setScreenState(this._focusedId, idx);
          return;
        }

        const jumpBtn = target.closest(".jump-btn");
        if (jumpBtn) {
          this._cancelReplay();
          const toId = jumpBtn.dataset.to;
          if (toId && Object.hasOwn(SCREEN_MAP, toId)) {
            this.focusScreen(toId);
          }
          return;
        }

        const chip = target.closest(".screen-chip");
        if (chip) {
          this._cancelReplay();
          const sid = chip.dataset.screen;
          if (sid) {
            if (this._focusedId === sid) this.resetOverview();
            else this.focusScreen(sid);
          }
          return;
        }

        const pill = target.closest(".edge-pill");
        if (pill) {
          this._cancelReplay();
          const edge = pill.dataset.edge && Object.hasOwn(EDGE_MAP, pill.dataset.edge) ? EDGE_MAP[pill.dataset.edge] : null;
          if (edge) this.focusScreen(edge.to);
          return;
        }

        const card = target.closest(".screen-card");
        if (card) {
          if (this._justDragged) return;
          this._cancelReplay();
          const sid = card.dataset.screen;
          if (sid) {
            if (this._focusedId === sid) {
              // 聚焦后再点击微缩屏本身，顺次切下一内部控件态，增强可探索感
              const cur = this._screenStates[sid] ?? 0;
              const next = (cur + 1) % SCREEN_MAP[sid].states.length;
              this._setScreenState(sid, next);
            } else {
              this.focusScreen(sid);
            }
          }
          return;
        }

        // 点击空白画布退回全景
        if (target === viewport || target === this._dom.world) {
          if (!this._justDragged && this._focusedId) {
            this._cancelReplay();
            this.resetOverview();
          }
        }
      },
      { signal }
    );

    // 悬停路径或触发胶囊触发沿线粒子流
    const setEdgeHover = (edgeId) => {
      if (this._hoveredEdgeId === edgeId) return;
      this._hoveredEdgeId = edgeId;
      this._updateHighlightClasses();
      this._updateStatusLine();
      this._syncParticleLoop();
      const edge = edgeId && Object.hasOwn(EDGE_MAP, edgeId) ? EDGE_MAP[edgeId] : null;
      this.dispatchEvent(new CustomEvent("dp-edge-hover", { detail: { edgeId, edge } }));
    };

    root.addEventListener(
      "pointerover",
      (ev) => {
        const el = ev.target instanceof Element ? ev.target : null;
        if (!el) return;
        const edgeHost = el.closest("[data-edge]");
        if (edgeHost) {
          const eid = edgeHost.getAttribute("data-edge") || "";
          if (Object.hasOwn(EDGE_MAP, eid)) setEdgeHover(eid);
        }
      },
      { signal }
    );

    root.addEventListener(
      "pointerout",
      (ev) => {
        const el = ev.target instanceof Element ? ev.target : null;
        if (!el) return;
        const leaving = el.closest("[data-edge]");
        if (!leaving) return;
        const rel = ev.relatedTarget instanceof Element ? ev.relatedTarget.closest("[data-edge]") : null;
        if (!rel || rel.getAttribute("data-edge") !== leaving.getAttribute("data-edge")) {
          setEdgeHover("");
        }
      },
      { signal }
    );

    // 拖拽平移画布
    viewport.addEventListener(
      "pointerdown",
      (ev) => {
        if (ev.button !== 0) return;
        const target = ev.target instanceof Element ? ev.target : null;
        if (target && (target.closest(".hud-pill") || target.closest(".radar") || target.closest(".edge-pill"))) {
          return;
        }
        this._cancelReplay();
        this._justDragged = false;
        this._drag = {
          pointerId: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          camX: this._cam.x,
          camY: this._cam.y,
          moved: false,
        };
      },
      { signal }
    );

    viewport.addEventListener(
      "pointermove",
      (ev) => {
        if (!this._drag || ev.pointerId !== this._drag.pointerId) return;
        const dx = ev.clientX - this._drag.startX;
        const dy = ev.clientY - this._drag.startY;
        if (!this._drag.moved && Math.hypot(dx, dy) > 4) {
          this._drag.moved = true;
          this._justDragged = true;
          viewport.classList.add("is-dragging");
          try {
            viewport.setPointerCapture(ev.pointerId);
          } catch {}
        }
        if (!this._drag.moved) return;
        const nextX = this._drag.camX - dx / this._cam.s;
        const nextY = this._drag.camY - dy / this._cam.s;
        const clamped = this._clampCamera(nextX, nextY, this._cam.s);
        this._cam.x = clamped.x;
        this._cam.y = clamped.y;
        this._target.x = clamped.x;
        this._target.y = clamped.y;
        this._vel.x = 0;
        this._vel.y = 0;
        this._applyCameraTransform();
      },
      { signal }
    );

    const endDrag = (ev) => {
      if (!this._drag || ev.pointerId !== this._drag.pointerId) return;
      const wasMoved = this._drag.moved;
      this._drag = null;
      viewport.classList.remove("is-dragging");
      if (wasMoved) {
        try {
          viewport.releasePointerCapture(ev.pointerId);
        } catch {}
        if (this._dragResetTimer !== null) clearTimeout(this._dragResetTimer);
        this._dragResetTimer = setTimeout(() => {
          this._dragResetTimer = null;
          this._justDragged = false;
        }, 40);
      }
    };

    viewport.addEventListener("pointerup", endDrag, { signal });
    viewport.addEventListener("pointercancel", endDrag, { signal });

    // 双击空白回全景
    viewport.addEventListener(
      "dblclick",
      (ev) => {
        const target = ev.target instanceof Element ? ev.target : null;
        if (target && target.closest(".screen-card, .hud-pill, .radar, .edge-pill")) return;
        this._cancelReplay();
        this.resetOverview();
      },
      { signal }
    );

    // 滚轮以指针为锚点缩放
    viewport.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        this._cancelReplay();
        const rect = viewport.getBoundingClientRect();
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;
        const factor = Math.exp(-ev.deltaY * 0.0018);
        const nextScale = clamp(this._target.s * factor, MIN_ZOOM, MAX_ZOOM);
        const ratio = nextScale / this._cam.s;
        const worldX = (px - this._vw / 2) / this._cam.s + this._cam.x;
        const worldY = (py - this._vh / 2) / this._cam.s + this._cam.y;
        const nx = worldX - (px - this._vw / 2) / nextScale;
        const ny = worldY - (py - this._vh / 2) / nextScale;
        const clamped = this._clampCamera(nx, ny, nextScale);
        if (Math.abs(ratio - 1) > 0.001) {
          this._target = clamped;
          if (this._isReducedMotion()) this._snapCameraToTarget();
          else this._kickCameraSpring();
        }
      },
      { signal, passive: false }
    );

    // 角落雷达拖拽/点击定位
    const panFromRadar = (ev) => {
      const rect = radar.getBoundingClientRect();
      const layout = LAYOUTS[this._layoutKey];
      const b = layout.bounds;
      const rx = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
      const ry = clamp((ev.clientY - rect.top) / rect.height, 0, 1);
      const wx = b.cx - b.w / 2 + rx * b.w;
      const wy = b.cy - b.h / 2 + ry * b.h;
      const clamped = this._clampCamera(wx, wy, this._target.s);
      this._target.x = clamped.x;
      this._target.y = clamped.y;
      if (this._isReducedMotion()) this._snapCameraToTarget();
      else this._kickCameraSpring();
    };

    radar.addEventListener(
      "pointerdown",
      (ev) => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        this._cancelReplay();
        this._radarDrag = true;
        try {
          radar.setPointerCapture(ev.pointerId);
        } catch {}
        panFromRadar(ev);
      },
      { signal }
    );

    radar.addEventListener(
      "pointermove",
      (ev) => {
        if (!this._radarDrag) return;
        ev.stopPropagation();
        panFromRadar(ev);
      },
      { signal }
    );

    const endRadar = (ev) => {
      if (!this._radarDrag) return;
      this._radarDrag = false;
      try {
        radar.releasePointerCapture(ev.pointerId);
      } catch {}
    };
    radar.addEventListener("pointerup", endRadar, { signal });
    radar.addEventListener("pointercancel", endRadar, { signal });

    // 键盘快捷键
    root.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key === "Escape") {
          if (this._focusedId) {
            ev.preventDefault();
            this._cancelReplay();
            this.resetOverview();
          }
          return;
        }
        if (ev.key >= "1" && ev.key <= "6") {
          ev.preventDefault();
          this._cancelReplay();
          const s = SCREENS[Number(ev.key) - 1];
          if (s) this.focusScreen(s.id);
          return;
        }
        if (ev.key === "ArrowRight") {
          ev.preventDefault();
          this._cancelReplay();
          this.step(1);
          return;
        }
        if (ev.key === "ArrowLeft") {
          ev.preventDefault();
          this._cancelReplay();
          this.step(-1);
          return;
        }
        if (ev.key === "+" || ev.key === "=") {
          ev.preventDefault();
          this._cancelReplay();
          this.zoomBy(1.22);
          return;
        }
        if (ev.key === "-") {
          ev.preventDefault();
          this._cancelReplay();
          this.zoomBy(1 / 1.22);
          return;
        }
        if (ev.key === "0") {
          ev.preventDefault();
          this._cancelReplay();
          this.resetOverview();
        }
      },
      { signal }
    );
  }

  _clampCamera(x, y, s) {
    const b = LAYOUTS[this._layoutKey].bounds;
    const padX = b.w * 0.42;
    const padY = b.h * 0.42;
    return {
      x: clamp(x, b.cx - padX, b.cx + padX),
      y: clamp(y, b.cy - padY, b.cy + padY),
      s: clamp(s, MIN_ZOOM, MAX_ZOOM),
    };
  }

  _overviewCamera() {
    const b = LAYOUTS[this._layoutKey].bounds;
    const padX = this._vw < 440 ? 12 : 24;
    const padTop = this._vw < 440 ? 44 : 42;
    const padBot = this._vw < 440 ? 14 : 20;
    const sx = (this._vw - padX * 2) / b.w;
    const sy = (this._vh - padTop - padBot) / b.h;
    const s = clamp(Math.min(sx, sy), MIN_ZOOM, 1.05);
    const offsetY = (padTop - padBot) / (2 * s);
    return { x: b.cx, y: b.cy - offsetY, s };
  }

  _measureAndFit(snap) {
    const vp = this._dom.viewport;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    this._vw = rect.width;
    this._vh = rect.height;
    if (this._focusedId) {
      this._aimAtScreen(this._focusedId, snap);
    } else {
      this._aimOverview(snap);
    }
  }

  _aimOverview(snap) {
    this._target = this._overviewCamera();
    if (snap || this._isReducedMotion()) this._snapCameraToTarget();
    else this._kickCameraSpring();
  }

  _aimAtScreen(screenId, snap) {
    if (!Object.hasOwn(SCREEN_MAP, screenId)) return;
    const pos = LAYOUTS[this._layoutKey].nodes[screenId];
    const targetW = this._vw * (this._vw < 460 ? 0.78 : 0.56);
    const targetH = this._vh * (this._vw < 460 ? 0.68 : 0.72);
    const s = clamp(Math.min(targetW / CARD_W, targetH / CARD_H), 1.15, 2.25);
    this._target = { x: pos.x, y: pos.y + (this._vw < 460 ? -6 : -4), s };
    if (snap || this._isReducedMotion()) this._snapCameraToTarget();
    else this._kickCameraSpring();
  }

  _snapCameraToTarget() {
    if (this._camRaf) {
      cancelAnimationFrame(this._camRaf);
      this._camRaf = 0;
    }
    this._cam.x = this._target.x;
    this._cam.y = this._target.y;
    this._cam.s = this._target.s;
    this._vel.x = 0;
    this._vel.y = 0;
    this._vel.s = 0;
    this._applyCameraTransform();
  }

  _kickCameraSpring() {
    if (this._camRaf) return;
    this._lastCamTs = performance.now();
    const step = (now) => {
      const dt = Math.min((now - this._lastCamTs) / 1000, 0.04);
      this._lastCamTs = now;
      const k = 148;
      const d = 24;

      const ax = (this._target.x - this._cam.x) * k - this._vel.x * d;
      const ay = (this._target.y - this._cam.y) * k - this._vel.y * d;
      const as = (this._target.s - this._cam.s) * k - this._vel.s * d;

      this._vel.x += ax * dt;
      this._vel.y += ay * dt;
      this._vel.s += as * dt;

      this._cam.x += this._vel.x * dt;
      this._cam.y += this._vel.y * dt;
      this._cam.s += this._vel.s * dt;

      this._applyCameraTransform();

      const err =
        Math.abs(this._target.x - this._cam.x) +
        Math.abs(this._target.y - this._cam.y) +
        Math.abs(this._target.s - this._cam.s) * 200;
      const spd =
        Math.abs(this._vel.x) + Math.abs(this._vel.y) + Math.abs(this._vel.s) * 200;

      if (err < 0.08 && spd < 0.35) {
        this._cam.x = this._target.x;
        this._cam.y = this._target.y;
        this._cam.s = this._target.s;
        this._vel.x = 0;
        this._vel.y = 0;
        this._vel.s = 0;
        this._applyCameraTransform();
        this._camRaf = 0;
        return;
      }
      this._camRaf = requestAnimationFrame(step);
    };
    this._camRaf = requestAnimationFrame(step);
  }

  _applyCameraTransform() {
    const { world, viewport, zoomReadout } = this._dom;
    if (!world || !viewport) return;
    const tx = this._vw / 2 - this._cam.x * this._cam.s;
    const ty = this._vh / 2 - this._cam.y * this._cam.s;
    world.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${this._cam.s.toFixed(4)})`;

    // 工程点阵随相机平移与缩放联动
    const grid = clamp(24 * this._cam.s, 11, 44);
    viewport.style.backgroundSize = `${grid.toFixed(1)}px ${grid.toFixed(1)}px`;
    viewport.style.backgroundPosition = `${(tx % grid).toFixed(1)}px ${(ty % grid).toFixed(1)}px`;

    if (zoomReadout) {
      zoomReadout.textContent = `${Math.round(this._cam.s * 100)}%`;
    }
    this._renderRadar();
  }

  _applyLayoutGeometry() {
    const layout = LAYOUTS[this._layoutKey];
    for (const s of SCREENS) {
      const pos = layout.nodes[s.id];
      const entry = this._cardEls[s.id];
      if (entry) {
        entry.card.style.left = `${pos.x}px`;
        entry.card.style.top = `${pos.y}px`;
      }
    }
    for (const e of EDGES) {
      const c = layout.curves[e.id];
      const d = curvePathD(c);
      const els = this._edgeEls[e.id];
      if (els) {
        els.glow.setAttribute("d", d);
        els.stroke.setAttribute("d", d);
        els.hit.setAttribute("d", d);
        els.arrow.setAttribute("d", arrowHeadPath(c));
      }
      const pill = this._pillEls[e.id];
      if (pill) {
        const [mx, my] = cubicPoint(c, c.lt ?? 0.5);
        pill.style.left = `${mx.toFixed(1)}px`;
        pill.style.top = `${my.toFixed(1)}px`;
      }
    }
    this._positionParticles();
    this._renderRadar();
  }

  _renderRadar() {
    const layout = LAYOUTS[this._layoutKey];
    const b = layout.bounds;
    const rw = 120;
    const rh = 68;
    const sx = rw / b.w;
    const sy = rh / b.h;
    const minX = b.cx - b.w / 2;
    const minY = b.cy - b.h / 2;

    for (const s of SCREENS) {
      const pos = layout.nodes[s.id];
      const node = this._radarNodeEls[s.id];
      if (!node) continue;
      const nw = CARD_W * sx;
      const nh = CARD_H * sy;
      node.setAttribute("x", ((pos.x - minX) * sx - nw / 2).toFixed(1));
      node.setAttribute("y", ((pos.y - minY) * sy - nh / 2).toFixed(1));
      node.setAttribute("width", nw.toFixed(1));
      node.setAttribute("height", nh.toFixed(1));
      node.classList.toggle("is-focused", this._focusedId === s.id);
    }

    if (this._dom.radarView) {
      const viewWorldW = this._vw / this._cam.s;
      const viewWorldH = this._vh / this._cam.s;
      const vx = (this._cam.x - viewWorldW / 2 - minX) * sx;
      const vy = (this._cam.y - viewWorldH / 2 - minY) * sy;
      const vw = viewWorldW * sx;
      const vh = viewWorldH * sy;
      this._dom.radarView.setAttribute("x", clamp(vx, 1, rw - 8).toFixed(1));
      this._dom.radarView.setAttribute("y", clamp(vy, 1, rh - 8).toFixed(1));
      this._dom.radarView.setAttribute("width", clamp(vw, 10, rw - 2).toFixed(1));
      this._dom.radarView.setAttribute("height", clamp(vh, 8, rh - 2).toFixed(1));
    }
  }

  _isEdgeInActivePath(edge) {
    if (this._pathMode === "all") return true;
    return edge.kind === this._pathMode;
  }

  _isScreenInActivePath(screen) {
    if (this._pathMode === "all") return true;
    if (this._pathMode === "happy") return screen.lane === "happy";
    // error 分支涉及：entry / config / loading / fallback
    return screen.id === "entry" || screen.id === "config" || screen.id === "loading" || screen.id === "fallback";
  }

  _updateHighlightClasses() {
    const hoverEdge = this._hoveredEdgeId && Object.hasOwn(EDGE_MAP, this._hoveredEdgeId) ? EDGE_MAP[this._hoveredEdgeId] : null;

    for (const s of SCREENS) {
      const { card } = this._cardEls[s.id];
      const chip = this._chipEls[s.id];
      const isFocused = this._focusedId === s.id;
      const inPath = this._isScreenInActivePath(s);
      const isLinkedByHover = hoverEdge && (hoverEdge.from === s.id || hoverEdge.to === s.id);
      const isAdjacentToFocus =
        this._focusedId &&
        EDGES.some((e) => (e.from === this._focusedId && e.to === s.id) || (e.to === this._focusedId && e.from === s.id));

      let dim = false;
      if (hoverEdge) {
        dim = !isLinkedByHover;
      } else if (this._focusedId) {
        dim = !isFocused && !isAdjacentToFocus;
      } else {
        dim = !inPath;
      }

      card.classList.toggle("is-focused", isFocused);
      card.classList.toggle("is-linked", Boolean(isLinkedByHover));
      card.classList.toggle("is-dim", dim);
      card.setAttribute("aria-pressed", isFocused ? "true" : "false");

      if (chip) {
        chip.setAttribute("aria-pressed", isFocused ? "true" : "false");
      }
    }

    for (const e of EDGES) {
      const { g } = this._edgeEls[e.id];
      const pill = this._pillEls[e.id];
      const inPath = this._isEdgeInActivePath(e);
      const isHovered = this._hoveredEdgeId === e.id;
      const touchesFocus = this._focusedId && (e.from === this._focusedId || e.to === this._focusedId);

      let dim = false;
      let hot = false;
      if (hoverEdge) {
        hot = isHovered;
        dim = !isHovered;
      } else if (this._focusedId) {
        hot = touchesFocus && inPath;
        dim = !touchesFocus || !inPath;
      } else {
        hot = this._pathMode !== "all" && inPath;
        dim = !inPath;
      }

      g.classList.toggle("is-hot", hot);
      g.classList.toggle("is-dim", dim);
      pill.classList.toggle("is-hot", hot);
      pill.classList.toggle("is-dim", dim);
    }

    this._renderRadar();
  }

  _edgeNeedsParticles(edge) {
    if (this._hoveredEdgeId) return this._hoveredEdgeId === edge.id;
    if (this._focusedId) {
      return (edge.from === this._focusedId || edge.to === this._focusedId) && this._isEdgeInActivePath(edge);
    }
    if (this._pathMode !== "all") return this._isEdgeInActivePath(edge);
    return false;
  }

  _syncParticleLoop() {
    const anyActive = EDGES.some((e) => this._edgeNeedsParticles(e));
    if (!anyActive || this._isReducedMotion()) {
      if (this._particleRaf) {
        cancelAnimationFrame(this._particleRaf);
        this._particleRaf = 0;
      }
      this._positionParticles();
      return;
    }
    if (this._particleRaf) return;
    this._lastParticleTs = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this._lastParticleTs) / 1000, 0.05);
      this._lastParticleTs = now;
      const speed = this._hoveredEdgeId ? 0.54 : 0.3;
      this._particlePhase = (this._particlePhase + dt * speed) % 1;
      this._positionParticles();
      this._particleRaf = requestAnimationFrame(tick);
    };
    this._particleRaf = requestAnimationFrame(tick);
  }

  _positionParticles() {
    const layout = LAYOUTS[this._layoutKey];
    const reduced = this._isReducedMotion();
    for (const e of EDGES) {
      const active = this._edgeNeedsParticles(e);
      const pSet = this._particleEls[e.id];
      const curve = layout.curves[e.id];
      if (!pSet || !curve) continue;
      const isHover = this._hoveredEdgeId === e.id;
      for (let i = 0; i < pSet.length; i++) {
        const { halo, core, offset } = pSet[i];
        if (!active) {
          halo.setAttribute("display", "none");
          core.setAttribute("display", "none");
          continue;
        }
        halo.removeAttribute("display");
        core.removeAttribute("display");
        // 减弱动效时显示静态方向刻度点
        const t = reduced ? 0.24 + i * 0.26 : (this._particlePhase + offset) % 1;
        const [x, y] = cubicPoint(curve, t);
        const edgeFade = reduced ? 0.9 : Math.sin(t * Math.PI);
        const haloR = isHover ? 6.6 : 4.8;
        const coreR = isHover ? 3.0 : 2.3;
        halo.setAttribute("cx", x.toFixed(1));
        halo.setAttribute("cy", y.toFixed(1));
        halo.setAttribute("r", haloR.toFixed(1));
        halo.style.opacity = (edgeFade * (isHover ? 0.36 : 0.24)).toFixed(2);
        core.setAttribute("cx", x.toFixed(1));
        core.setAttribute("cy", y.toFixed(1));
        core.setAttribute("r", coreR.toFixed(1));
        core.style.opacity = (edgeFade * 0.98).toFixed(2);
      }
    }
  }

  _updatePathButtons() {
    if (!this._dom.pathBtns) return;
    for (const [k, btn] of Object.entries(this._dom.pathBtns)) {
      btn.setAttribute("aria-pressed", k === this._pathMode ? "true" : "false");
    }
  }

  _updateLayoutButton() {
    if (!this._dom.layoutBtn) return;
    const label = LAYOUTS[this._layoutKey].label;
    this._dom.layoutBtn.textContent = label;
  }

  _updateStatusLine() {
    const { statusBadge, statusText } = this._dom;
    if (!statusBadge || !statusText) return;
    if (this._hoveredEdgeId && Object.hasOwn(EDGE_MAP, this._hoveredEdgeId)) {
      const e = EDGE_MAP[this._hoveredEdgeId];
      statusBadge.className = `status-badge kind-${e.kind}`;
      statusBadge.textContent = e.kind === "happy" ? "主路径" : "异常分支";
      statusText.textContent = `${SCREEN_MAP[e.from].name} → ${SCREEN_MAP[e.to].name} · ${e.detail}`;
      return;
    }
    statusBadge.className = `status-badge${this._pathMode !== "all" ? ` kind-${this._pathMode}` : ""}`;
    if (this._pathMode === "happy") {
      statusBadge.textContent = "正常主路径";
      statusText.textContent = "入口页 → 配置弹层 → 加载态 → 结果工作台 → 导出回执（5 屏闭环）";
    } else if (this._pathMode === "error") {
      statusBadge.textContent = "异常兜底";
      statusText.textContent = "包含取消配置、上游超时/零命中、缓存重试与返回改参（4 条分支）";
    } else {
      statusBadge.textContent = "全景总览";
      statusText.textContent = "悬停连线观察流向粒子 · 点击任意微缩屏放大检视控件状态";
    }
  }

  _updateDock() {
    const { hudText, hudBack, overviewRow, inspector, inspectorTitle, inspectorRoute, statePills, inspectorDesc, outEdges } =
      this._dom;

    if (!this._focusedId) {
      hudText.textContent = `鸟瞰全景 · ${PATH_MODES[this._pathMode]} · 拖拽平移或点击微缩屏`;
      hudBack.hidden = true;
      overviewRow.hidden = false;
      inspector.hidden = true;
      this._updateStatusLine();
      return;
    }

    const screen = SCREEN_MAP[this._focusedId];
    const stIdx = this._screenStates[screen.id] ?? 0;
    const st = screen.states[stIdx] ?? screen.states[0];

    hudText.textContent = `检视 ${screen.code} ${screen.name} · 再点屏幕切下一控件态`;
    hudBack.hidden = false;
    overviewRow.hidden = true;
    inspector.hidden = false;

    inspectorTitle.textContent = `${screen.code} ${screen.name}`;
    inspectorRoute.textContent = screen.route;
    inspectorDesc.textContent = `${st.label}：${st.desc}`;

    statePills.innerHTML = "";
    screen.states.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "state-pill";
      btn.dataset.stateIdx = String(idx);
      btn.setAttribute("aria-pressed", idx === stIdx ? "true" : "false");
      btn.textContent = item.label;
      statePills.appendChild(btn);
    });

    outEdges.innerHTML = "";
    const outs = EDGES.filter((e) => e.from === screen.id);
    for (const e of outs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `jump-btn kind-${e.kind}`;
      btn.dataset.to = e.to;
      btn.dataset.edge = e.id;
      btn.textContent = `→ ${e.trigger}（${SCREEN_MAP[e.to].name}）`;
      outEdges.appendChild(btn);
    }
  }

  _setScreenState(screenId, stateIdx) {
    if (!Object.hasOwn(SCREEN_MAP, screenId)) return;
    const screen = SCREEN_MAP[screenId];
    const clamped = clamp(stateIdx, 0, screen.states.length - 1);
    this._screenStates[screenId] = clamped;
    const entry = this._cardEls[screenId];
    if (entry) {
      entry.artHost.innerHTML = renderScreenSvg(screenId, clamped);
    }
    this._updateDock();
    const stateLabel = screen.states[clamped].label;
    this._announce(`${screen.name}已切换至「${stateLabel}」控件态`);
    this.dispatchEvent(
      new CustomEvent("dp-state", {
        detail: { screenId, stateIndex: clamped, stateLabel },
      })
    );
  }

  _announce(msg) {
    if (this._dom.live) this._dom.live.textContent = msg;
  }

  _cancelReplay() {
    this._replayRun++;
    if (this._replayTimer !== null) {
      clearTimeout(this._replayTimer);
      this._replayTimer = null;
    }
  }

  // ---------- 公开方法 ----------

  setPath(mode) {
    const next = Object.hasOwn(PATH_MODES, mode) ? mode : "all";
    this._pathMode = next;
    this.setAttribute("path", next);
    this._updatePathButtons();
    this._updateHighlightClasses();
    this._updateDock();
    this._syncParticleLoop();
    this._announce(`已切换路径高亮：${PATH_MODES[next]}`);
    this.dispatchEvent(new CustomEvent("dp-path", { detail: { path: next } }));
  }

  focusScreen(id) {
    if (!Object.hasOwn(SCREEN_MAP, id)) return;
    this._focusedId = id;
    this.setAttribute("focus", id);
    this._aimAtScreen(id, false);
    this._updateHighlightClasses();
    this._updateDock();
    this._syncParticleLoop();
    const s = SCREEN_MAP[id];
    const stIdx = this._screenStates[id] ?? 0;
    this._announce(`已放大检视 ${s.code} ${s.name}，当前控件态：${s.states[stIdx].label}`);
    this.dispatchEvent(
      new CustomEvent("dp-focus", {
        detail: { screenId: id, screen: s, stateIndex: stIdx, mode: "focus" },
      })
    );
  }

  resetOverview() {
    this._focusedId = "";
    this.removeAttribute("focus");
    this._hoveredEdgeId = "";
    this._aimOverview(false);
    this._updateHighlightClasses();
    this._updateDock();
    this._syncParticleLoop();
    this._announce("已返回多屏全景视图");
    this.dispatchEvent(
      new CustomEvent("dp-focus", {
        detail: { screenId: "", screen: null, stateIndex: -1, mode: "overview" },
      })
    );
  }

  zoomBy(factor) {
    const nextScale = clamp(this._target.s * factor, MIN_ZOOM, MAX_ZOOM);
    const clamped = this._clampCamera(this._target.x, this._target.y, nextScale);
    this._target = clamped;
    if (this._isReducedMotion()) this._snapCameraToTarget();
    else this._kickCameraSpring();
  }

  step(delta) {
    const curIdx = this._focusedId && Object.hasOwn(SCREEN_MAP, this._focusedId) ? SCREEN_MAP[this._focusedId].index : -1;
    const nextIdx = curIdx < 0 ? (delta > 0 ? 0 : SCREENS.length - 1) : (curIdx + delta + SCREENS.length) % SCREENS.length;
    this.focusScreen(SCREENS[nextIdx].id);
  }

  replay() {
    this._cancelReplay();
    const runId = this._replayRun;
    const pace = this._isReducedMotion() ? 850 : 1250;
    const steps = [
      () => {
        this.resetOverview();
        this.setPath("happy");
      },
      () => {
        this.focusScreen("loading");
      },
      () => {
        this._setScreenState("loading", 2);
      },
      () => {
        this.setPath("error");
        this.focusScreen("fallback");
      },
      () => {
        this._setScreenState("fallback", 2);
      },
      () => {
        this.setPath("all");
        this.resetOverview();
      },
    ];
    let idx = 0;
    const next = () => {
      if (runId !== this._replayRun || !this.isConnected) return;
      steps[idx]();
      idx++;
      if (idx < steps.length) {
        this._replayTimer = setTimeout(next, pace);
      } else {
        this._replayTimer = null;
      }
    };
    next();
  }
}

if (!customElements.get("dp-page-atlas-minimap")) {
  customElements.define("dp-page-atlas-minimap", DpPageAtlasMinimap);
}

export { DpPageAtlasMinimap };
