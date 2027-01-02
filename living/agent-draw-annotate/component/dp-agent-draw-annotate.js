// Reference: X bookmark 209 https://x.com/i/status/2123184382659928336 (offpolicyinc.com/draw/mcp/ whiteboard agent annotation concept)
// Implemented from scratch as a zero-dependency native Web Component (<dp-agent-draw-annotate>).
// Supports freehand user lasso circling, preset critique capsules, stroke-by-stroke hand-drawn SVG feedback
// with moving AI pen tip, bidirectional hover/focus/pin linking with bottom diagnostics, dark mode,
// reduced-motion, and clean remount lifecycle.

const SVG_NS = "http://www.w3.org/2000/svg";
const VB_W = 680;
const VB_H = 356;

const INK_MODES = {
  marker: "marker",
  blueprint: "blueprint",
  mono: "mono",
};

const CIRCLED_NUMS = ["①", "②", "③"];

// Deterministic pseudo-random helper so hand-drawn strokes stay crisp & reproducible across replays
function createRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function jitter(rng, amp) {
  return (rng() - 0.5) * 2 * amp;
}

function fmt(n) {
  return Math.round(n * 10) / 10;
}

// Organic felt-tip rectangle with slightly bowed edges and natural overshoot closure
function buildSketchRect(x, y, w, h, seed) {
  const rng = createRng(seed);
  const r = Math.min(10, w * 0.14, h * 0.18);
  const j = 1.6;
  const x0 = x + jitter(rng, j);
  const y0 = y + jitter(rng, j);
  const x1 = x + w + jitter(rng, j);
  const y1 = y + h + jitter(rng, j);

  const topMidX = (x0 + x1) * 0.5 + jitter(rng, 2.2);
  const topMidY = y0 + jitter(rng, 2.0);
  const rightMidX = x1 + jitter(rng, 2.0);
  const rightMidY = (y0 + y1) * 0.5 + jitter(rng, 2.2);
  const botMidX = (x0 + x1) * 0.5 + jitter(rng, 2.2);
  const botMidY = y1 + jitter(rng, 2.0);
  const leftMidX = x0 + jitter(rng, 2.0);
  const leftMidY = (y0 + y1) * 0.5 + jitter(rng, 2.2);

  const startX = x0 + r + jitter(rng, 1.5);
  const startY = y0 + jitter(rng, 1.2);
  const overX = startX + Math.min(18, w * 0.18);
  const overY = y0 + jitter(rng, 1.6);

  const stroke = [
    `M ${fmt(startX)} ${fmt(startY)}`,
    `Q ${fmt(topMidX)} ${fmt(topMidY)} ${fmt(x1 - r)} ${fmt(y0 + jitter(rng, 1.2))}`,
    `Q ${fmt(x1 + jitter(rng, 1.2))} ${fmt(y0 + jitter(rng, 1.2))} ${fmt(x1 + jitter(rng, 1.2))} ${fmt(y0 + r)}`,
    `Q ${fmt(rightMidX)} ${fmt(rightMidY)} ${fmt(x1 + jitter(rng, 1.2))} ${fmt(y1 - r)}`,
    `Q ${fmt(x1 + jitter(rng, 1.2))} ${fmt(y1 + jitter(rng, 1.2))} ${fmt(x1 - r)} ${fmt(y1 + jitter(rng, 1.2))}`,
    `Q ${fmt(botMidX)} ${fmt(botMidY)} ${fmt(x0 + r)} ${fmt(y1 + jitter(rng, 1.2))}`,
    `Q ${fmt(x0 + jitter(rng, 1.2))} ${fmt(y1 + jitter(rng, 1.2))} ${fmt(x0 + jitter(rng, 1.2))} ${fmt(y1 - r)}`,
    `Q ${fmt(leftMidX)} ${fmt(leftMidY)} ${fmt(x0 + jitter(rng, 1.2))} ${fmt(y0 + r)}`,
    `Q ${fmt(x0 + jitter(rng, 1.2))} ${fmt(y0 + jitter(rng, 1.2))} ${fmt(overX)} ${fmt(overY)}`,
  ].join(" ");

  const fill = [
    `M ${fmt(x + r)} ${fmt(y)}`,
    `L ${fmt(x + w - r)} ${fmt(y)}`,
    `Q ${fmt(x + w)} ${fmt(y)} ${fmt(x + w)} ${fmt(y + r)}`,
    `L ${fmt(x + w)} ${fmt(y + h - r)}`,
    `Q ${fmt(x + w)} ${fmt(y + h)} ${fmt(x + w - r)} ${fmt(y + h)}`,
    `L ${fmt(x + r)} ${fmt(y + h)}`,
    `Q ${fmt(x)} ${fmt(y + h)} ${fmt(x)} ${fmt(y + h - r)}`,
    `L ${fmt(x)} ${fmt(y + r)}`,
    `Q ${fmt(x)} ${fmt(y)} ${fmt(x + r)} ${fmt(y)} Z`,
  ].join(" ");

  return { stroke, fill };
}

// Organic hand-drawn oval loop around focal buttons or pills
function buildSketchOval(x, y, w, h, seed) {
  const rng = createRng(seed);
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const rx = w * 0.54;
  const ry = h * 0.58;
  const steps = 16;
  const pts = [];
  const startAngle = -Math.PI * 0.72;
  const sweep = Math.PI * 2.14;
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + (sweep * i) / steps;
    const radJ = 1 + jitter(rng, 0.045);
    pts.push({
      x: cx + Math.cos(a) * rx * radJ + jitter(rng, 0.9),
      y: cy + Math.sin(a) * ry * radJ + jitter(rng, 0.9),
    });
  }
  let d = `M ${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    d += ` Q ${fmt(pts[i].x)} ${fmt(pts[i].y)} ${fmt(mx)} ${fmt(my)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${fmt(last.x)} ${fmt(last.y)}`;

  const fill = `M ${fmt(cx - rx * 0.94)} ${fmt(cy)} A ${fmt(rx * 0.94)} ${fmt(ry * 0.94)} 0 1 0 ${fmt(cx + rx * 0.94)} ${fmt(cy)} A ${fmt(rx * 0.94)} ${fmt(ry * 0.94)} 0 1 0 ${fmt(cx - rx * 0.94)} ${fmt(cy)} Z`;
  return { stroke: d, fill };
}

// Hand-drawn curved relocation arrow + two-wing open arrowhead aligned to tangent
function buildSketchArrow(x1, y1, cx, cy, x2, y2, seed) {
  const rng = createRng(seed);
  const mx = cx + jitter(rng, 2.2);
  const my = cy + jitter(rng, 2.2);
  const shaft = `M ${fmt(x1 + jitter(rng, 0.8))} ${fmt(y1 + jitter(rng, 0.8))} Q ${fmt(mx)} ${fmt(my)} ${fmt(x2)} ${fmt(y2)}`;

  const tx = x2 - mx;
  const ty = y2 - my;
  const angle = Math.atan2(ty, tx);
  const wingLen = 10.5;
  const spread = 0.52;
  const wx1 = x2 - Math.cos(angle - spread) * wingLen + jitter(rng, 0.8);
  const wy1 = y2 - Math.sin(angle - spread) * wingLen + jitter(rng, 0.8);
  const wx2 = x2 - Math.cos(angle + spread) * wingLen + jitter(rng, 0.8);
  const wy2 = y2 - Math.sin(angle + spread) * wingLen + jitter(rng, 0.8);

  const head = `M ${fmt(wx1)} ${fmt(wy1)} L ${fmt(x2)} ${fmt(y2)} L ${fmt(wx2)} ${fmt(wy2)}`;
  return { shaft, head };
}

// Smooth user freehand polyline into organic quadratic Bezier path
function smoothUserStroke(points) {
  if (!points.length) return "";
  if (points.length === 1) {
    return `M ${fmt(points[0].x)} ${fmt(points[0].y)} L ${fmt(points[0].x + 0.5)} ${fmt(points[0].y + 0.5)}`;
  }
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) * 0.5;
    const my = (points[i].y + points[i + 1].y) * 0.5;
    d += ` Q ${fmt(points[i].x)} ${fmt(points[i].y)} ${fmt(mx)} ${fmt(my)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${fmt(last.x)} ${fmt(last.y)}`;
  return d;
}

const PRESETS = {
  landing: {
    id: "landing",
    name: "定价页草图",
    urlLabel: "acme-cloud.app/pricing",
    defaultQuestion: "hierarchy",
    regions: {
      nav: { id: "nav", label: "顶部导航栏", x: 24, y: 42, w: 632, h: 38 },
      hero: { id: "hero", label: "首屏标题与入口", x: 24, y: 82, w: 632, h: 80 },
      cards: { id: "cards", label: "三档方案卡片区", x: 36, y: 168, w: 608, h: 126 },
      footer: { id: "footer", label: "底部周期与保障条", x: 36, y: 298, w: 608, h: 34 },
    },
    questions: [
      {
        key: "hierarchy",
        label: "主次哪不对？",
        summary: "已标出 3 处主次失衡",
        annotations: [
          {
            id: 1,
            shape: "oval",
            box: { x: 466, y: 46, w: 176, h: 28 },
            arrow: { x1: 594, y1: 75, cx: 616, cy: 108, x2: 564, y2: 122 },
            badge: { x: 454, y: 58 },
            title: "顶栏按钮抢戏",
            tag: "降噪",
            detail: "右上深色「预约演示」与主推档同权，降为轻文字链避免截走首屏视线。",
            seed: 101,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 242, y: 170, w: 196, h: 122 },
            arrow: { x1: 340, y1: 169, cx: 340, cy: 152, x2: 340, y2: 146 },
            badge: { x: 246, y: 172 },
            title: "主推档缺少提权",
            tag: "提权",
            detail: "中间「成长版」与两侧完全平权，加主色描边与微抬升明确默认推荐。",
            seed: 102,
          },
          {
            id: 3,
            shape: "oval",
            box: { x: 464, y: 256, w: 162, h: 26 },
            arrow: { x1: 464, y1: 270, cx: 432, cy: 296, x2: 416, y2: 273 },
            badge: { x: 632, y: 266 },
            title: "强按钮错放右端",
            tag: "左移",
            detail: "「企业版」实心强按钮把注意力拽偏，改空心描边，将实心权重还给中间卡。",
            seed: 103,
          },
        ],
      },
      {
        key: "mobile",
        label: "移动端怎么折？",
        summary: "已绘出 3 处窄屏折行策略",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 146, y: 48, w: 238, h: 24 },
            arrow: { x1: 386, y1: 58, cx: 492, cy: 36, x2: 618, y2: 54 },
            badge: { x: 146, y: 58 },
            title: "导航收进抽屉",
            tag: "折叠",
            detail: "窄屏隐藏 4 项平铺导航，右上合并为单图标抽屉，只留品牌标与单入口。",
            seed: 201,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 244, y: 172, w: 192, h: 118 },
            arrow: { x1: 244, y1: 212, cx: 148, cy: 142, x2: 96, y2: 184 },
            ghost: { x: 44, y: 174, w: 184, h: 114 },
            badge: { x: 436, y: 176 },
            title: "主推卡折至首位",
            tag: "重排",
            detail: "3 列切为单列纵排时，把「成长版」提至第一张，省去下滑两屏找主力档。",
            seed: 202,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 52, y: 302, w: 188, h: 26 },
            arrow: { x1: 146, y1: 300, cx: 182, cy: 236, x2: 268, y2: 164 },
            badge: { x: 46, y: 314 },
            title: "计费切换上提",
            tag: "上移",
            detail: "年付立省提示埋在最底部，移动端挪到首卡上方，方便直接切换看价。",
            seed: 203,
          },
        ],
      },
      {
        key: "flow",
        label: "转化路径哪里断？",
        summary: "已标出 3 处动线断点",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 232, y: 130, w: 216, h: 28 },
            arrow: { x1: 340, y1: 158, cx: 340, cy: 170, x2: 340, y2: 184 },
            badge: { x: 226, y: 144 },
            title: "首屏双键分流",
            tag: "收束",
            detail: "两个等权按钮在看价前就要求决策，次按钮改为向下锚定方案对比区。",
            seed: 301,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 254, y: 212, w: 172, h: 40 },
            arrow: { x1: 340, y1: 252, cx: 340, cy: 258, x2: 340, y2: 266 },
            badge: { x: 432, y: 230 },
            title: "档位增量不明",
            tag: "补强",
            detail: "三张卡权益条目外观雷同，首行高亮核心增量后再自然落到下单按钮。",
            seed: 302,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 248, y: 302, w: 216, h: 26 },
            arrow: { x1: 356, y1: 301, cx: 392, cy: 292, x2: 382, y2: 278 },
            badge: { x: 470, y: 314 },
            title: "信任背书太远",
            tag: "贴近",
            detail: "「随时变更」离按钮隔了一整块留白，紧贴主按钮下方补充轻提示降低犹豫。",
            seed: 303,
          },
        ],
      },
    ],
    regionFeedback: {
      nav: {
        summary: "已圈选「顶部导航栏」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "oval",
            box: { x: 550, y: 46, w: 94, h: 28 },
            arrow: { x1: 596, y1: 75, cx: 564, cy: 102, x2: 512, y2: 96 },
            badge: { x: 644, y: 58 },
            title: "降级次要强按钮",
            tag: "减重",
            detail: "导航栏右侧保留一个主入口即可，「预约演示」改为纯文字链接释放重心。",
            seed: 401,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 146, y: 48, w: 236, h: 24 },
            arrow: { x1: 264, y1: 72, cx: 264, cy: 86, x2: 264, y2: 92 },
            badge: { x: 146, y: 58 },
            title: "当前页态不清晰",
            tag: "高亮",
            detail: "「价格」页签缺少下划线或底色锚点，补上选中态减少导航迷失。",
            seed: 402,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 34, y: 47, w: 86, h: 26 },
            arrow: { x1: 120, y1: 60, cx: 132, cy: 60, x2: 144, y2: 60 },
            badge: { x: 34, y: 60 },
            title: "收紧左侧间距",
            tag: "对齐",
            detail: "品牌标与导航链接左缘可再靠近 16px，使整条顶栏重心更紧凑稳定。",
            seed: 403,
          },
        ],
      },
      hero: {
        summary: "已圈选「首屏标题与入口」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 196, y: 86, w: 288, h: 38 },
            arrow: { x1: 340, y1: 124, cx: 340, cy: 132, x2: 340, y2: 138 },
            badge: { x: 194, y: 102 },
            title: "标题副文压行距",
            tag: "精简",
            detail: "说明文压成单行价值主张，让三档方案卡在首屏露头更高。",
            seed: 411,
          },
          {
            id: 2,
            shape: "oval",
            box: { x: 342, y: 131, w: 104, h: 26 },
            arrow: { x1: 394, y1: 158, cx: 382, cy: 174, x2: 356, y2: 180 },
            badge: { x: 454, y: 144 },
            title: "次入口改锚点链",
            tag: "导流",
            detail: "首屏无需并排两个大按钮，右按钮改为轻链直接引流至下方方案区。",
            seed: 412,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 234, y: 131, w: 100, h: 26 },
            arrow: { x1: 284, y1: 158, cx: 296, cy: 170, x2: 314, y2: 176 },
            badge: { x: 226, y: 144 },
            title: "收拢至单主入口",
            tag: "聚焦",
            detail: "主按钮居中独占视线，或直接以月付/年付分段开关替代双按钮。",
            seed: 413,
          },
        ],
      },
      cards: {
        summary: "已圈选「三档方案卡片区」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 242, y: 170, w: 196, h: 122 },
            arrow: { x1: 340, y1: 170, cx: 340, cy: 154, x2: 340, y2: 148 },
            badge: { x: 246, y: 172 },
            title: "中间主推卡加框",
            tag: "主推",
            detail: "给「成长版」补主色外描边与「推荐」徽标，一眼拉开主次层级。",
            seed: 421,
          },
          {
            id: 2,
            shape: "oval",
            box: { x: 464, y: 256, w: 162, h: 26 },
            arrow: { x1: 464, y1: 269, cx: 432, cy: 292, x2: 416, y2: 272 },
            badge: { x: 632, y: 268 },
            title: "对调实心主按钮",
            tag: "纠偏",
            detail: "将深色实心按钮从「企业版」挪回「成长版」，避免把中小客户导去询价。",
            seed: 422,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 46, y: 214, w: 176, h: 36 },
            arrow: { x1: 222, y1: 232, cx: 234, cy: 232, x2: 246, y2: 232 },
            badge: { x: 46, y: 232 },
            title: "对齐核心权益行",
            tag: "易扫",
            detail: "三列特性行数与高度保持基线对齐，横向扫读一眼能比出差异点。",
            seed: 423,
          },
        ],
      },
      footer: {
        summary: "已圈选「底部周期与保障条」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 46, y: 301, w: 184, h: 26 },
            arrow: { x1: 138, y1: 300, cx: 180, cy: 226, x2: 274, y2: 164 },
            badge: { x: 46, y: 314 },
            title: "年付优惠提前",
            tag: "上移",
            detail: "把「年付立省 20%」做成卡片正上方的切换开关，而非藏在页底纯文字里。",
            seed: 431,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 244, y: 301, w: 204, h: 26 },
            arrow: { x1: 346, y1: 300, cx: 346, cy: 288, x2: 346, y2: 280 },
            badge: { x: 454, y: 314 },
            title: "保障紧贴主按钮",
            tag: "安心",
            detail: "将「随时变更」提至主推卡按钮正下方，下单前一眼消除顾虑。",
            seed: 432,
          },
          {
            id: 3,
            shape: "oval",
            box: { x: 526, y: 301, w: 108, h: 26 },
            arrow: { x1: 580, y1: 300, cx: 598, cy: 288, x2: 616, y2: 284 },
            badge: { x: 636, y: 314 },
            title: "拆分常见问答",
            tag: "独立",
            detail: "页底细条承载信息过杂，把常见问题独立为下方折叠区。",
            seed: 433,
          },
        ],
      },
    },
  },

  workspace: {
    id: "workspace",
    name: "工作台草图",
    urlLabel: "studio.app/board/release-q2",
    defaultQuestion: "hierarchy",
    regions: {
      topbar: { id: "topbar", label: "顶部操作条", x: 24, y: 42, w: 632, h: 38 },
      sidebar: { id: "sidebar", label: "左侧导航树", x: 24, y: 82, w: 162, h: 256 },
      canvas: { id: "canvas", label: "中央主画布", x: 188, y: 82, w: 294, h: 256 },
      inspector: { id: "inspector", label: "右侧属性栏", x: 484, y: 82, w: 172, h: 256 },
    },
    questions: [
      {
        key: "hierarchy",
        label: "主次哪不对？",
        summary: "已标出 3 处主次失衡",
        annotations: [
          {
            id: 1,
            shape: "oval",
            box: { x: 414, y: 47, w: 230, h: 28 },
            arrow: { x1: 526, y1: 76, cx: 562, cy: 96, x2: 610, y2: 75 },
            badge: { x: 410, y: 60 },
            title: "顶栏按钮过密",
            tag: "收拢",
            detail: "右上并排 4 个等权动作互相抢焦，只留「发布」实心主色，其余收进次级菜单。",
            seed: 501,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 192, y: 88, w: 286, h: 244 },
            arrow: { x1: 192, y1: 210, cx: 162, cy: 210, x2: 146, y2: 210 },
            badge: { x: 204, y: 96 },
            title: "主画布被夹太窄",
            tag: "拓宽",
            detail: "左右侧栏合占过半宽度，主内容区仅剩 44%，默认收窄左栏释放画布空间。",
            seed: 502,
          },
          {
            id: 3,
            shape: "oval",
            box: { x: 496, y: 296, w: 148, h: 28 },
            arrow: { x1: 570, y1: 294, cx: 632, cy: 192, x2: 612, y2: 78 },
            badge: { x: 492, y: 310 },
            title: "底部提交键冲突",
            tag: "归一",
            detail: "右侧栏底部另设「应用改动」与顶栏「发布」语义打架，改为即时生效并移除。",
            seed: 503,
          },
        ],
      },
      {
        key: "mobile",
        label: "移动端怎么折？",
        summary: "已绘出 3 处窄屏折行策略",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 28, y: 88, w: 152, h: 244 },
            arrow: { x1: 104, y1: 88, cx: 74, cy: 62, x2: 48, y2: 60 },
            badge: { x: 176, y: 102 },
            title: "左栏折为抽屉",
            tag: "隐藏",
            detail: "移动端收起固定左栏，点左上菜单键滑出导航，让首屏完整呈现中央主画布。",
            seed: 601,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 488, y: 88, w: 162, h: 244 },
            arrow: { x1: 488, y1: 274, cx: 406, cy: 332, x2: 334, y2: 320 },
            ghost: { x: 204, y: 246, w: 262, h: 82 },
            badge: { x: 492, y: 102 },
            title: "属性变底部抽屉",
            tag: "底抽",
            detail: "右栏属性不常驻占屏，改为选中画布卡片时从底部滑出半高调节面板。",
            seed: 602,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 262, y: 48, w: 274, h: 26 },
            arrow: { x1: 398, y1: 74, cx: 398, cy: 96, x2: 344, y2: 104 },
            badge: { x: 260, y: 60 },
            title: "搜索折入二层",
            tag: "精简",
            detail: "窄屏顶栏保留返回、标题与主按钮三槽位，搜索与筛选收进下拉展开行。",
            seed: 603,
          },
        ],
      },
      {
        key: "density",
        label: "信息密度怎么降？",
        summary: "已标出 3 处降噪减密建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 34, y: 152, w: 140, h: 88 },
            arrow: { x1: 104, y1: 152, cx: 88, cy: 136, x2: 88, y2: 126 },
            badge: { x: 176, y: 192 },
            title: "默认折叠子树",
            tag: "减层",
            detail: "左栏同时展开全部二级分支扫读负担重，仅展开当前模块其余收起带角标。",
            seed: 701,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 202, y: 138, w: 266, h: 66 },
            arrow: { x1: 335, y1: 205, cx: 335, cy: 214, x2: 335, y2: 222 },
            badge: { x: 468, y: 152 },
            title: "拉开指标呼吸感",
            tag: "留白",
            detail: "概览指标卡与下方趋势块间距过紧，加大分段留白并收敛次级辅助标签。",
            seed: 702,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 496, y: 186, w: 148, h: 98 },
            arrow: { x1: 570, y1: 285, cx: 598, cy: 274, x2: 618, y2: 262 },
            badge: { x: 492, y: 200 },
            title: "低频参数折叠",
            tag: "分层",
            detail: "右侧 5 组参数全部摊开显得拥挤，常驻前 2 项高频设定，其余归入高级折叠组。",
            seed: 703,
          },
        ],
      },
    ],
    regionFeedback: {
      topbar: {
        summary: "已圈选「顶部操作条」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "oval",
            box: { x: 416, y: 47, w: 150, h: 28 },
            arrow: { x1: 490, y1: 76, cx: 526, cy: 96, x2: 564, y2: 75 },
            badge: { x: 410, y: 60 },
            title: "合并次级动作",
            tag: "收拢",
            detail: "「导入」「筛选」「分享」并排挤压标题，将低频项归入溢出菜单留出空白。",
            seed: 801,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 262, y: 49, w: 138, h: 24 },
            arrow: { x1: 262, y1: 61, cx: 242, cy: 61, x2: 224, y2: 61 },
            badge: { x: 260, y: 60 },
            title: "搜索改为唤起键",
            tag: "轻量",
            detail: "顶栏直接铺长搜索框占空间，收为带快捷键提示的轻胶囊，点按再展开。",
            seed: 802,
          },
          {
            id: 3,
            shape: "oval",
            box: { x: 574, y: 47, w: 70, h: 28 },
            arrow: { x1: 608, y1: 76, cx: 608, cy: 92, x2: 608, y2: 102 },
            badge: { x: 644, y: 60 },
            title: "锚定唯一主操作",
            tag: "主焦",
            detail: "保持「发布」为全页唯一实心主按钮，右上落点清晰不易误触。",
            seed: 803,
          },
        ],
      },
      sidebar: {
        summary: "已圈选「左侧导航树」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 28, y: 88, w: 152, h: 244 },
            arrow: { x1: 180, y1: 204, cx: 162, cy: 204, x2: 146, y2: 204 },
            badge: { x: 176, y: 100 },
            title: "左栏收窄 32px",
            tag: "瘦身",
            detail: "侧栏偏宽且右侧留白空洞，收窄后可把宝贵横向空间直接让给中央画布。",
            seed: 811,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 34, y: 152, w: 140, h: 88 },
            arrow: { x1: 104, y1: 152, cx: 92, cy: 136, x2: 92, y2: 126 },
            badge: { x: 176, y: 194 },
            title: "折叠非当前分支",
            tag: "减噪",
            detail: "二三级菜单默认全部展开过长，只展开激活分组，降低左侧视觉重量。",
            seed: 812,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 34, y: 294, w: 140, h: 32 },
            arrow: { x1: 104, y1: 294, cx: 104, cy: 282, x2: 104, y2: 274 },
            badge: { x: 36, y: 310 },
            title: "底部设置加分隔",
            tag: "分组",
            detail: "「偏好项」与业务菜单混排，补一条细横线沉底区隔主导航与低频配置。",
            seed: 813,
          },
        ],
      },
      canvas: {
        summary: "已圈选「中央主画布」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 194, y: 90, w: 282, h: 42 },
            arrow: { x1: 335, y1: 132, cx: 335, cy: 140, x2: 335, y2: 146 },
            badge: { x: 202, y: 102 },
            title: "强化主标题层级",
            tag: "定锚",
            detail: "画布标题与上方状态条字重接近，增大标题对比度让视线一落屏即锁定主题。",
            seed: 821,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 200, y: 140, w: 270, h: 64 },
            arrow: { x1: 200, y1: 172, cx: 176, cy: 172, x2: 164, y2: 172 },
            badge: { x: 468, y: 156 },
            title: "三列卡片需让宽",
            tag: "舒展",
            detail: "当前宽度下指标数值快贴边，收窄左侧导航后中央指标区呼吸感显著提升。",
            seed: 822,
          },
          {
            id: 3,
            shape: "rect",
            box: { x: 200, y: 214, w: 270, h: 112 },
            arrow: { x1: 335, y1: 214, cx: 335, cy: 206, x2: 335, y2: 198 },
            badge: { x: 204, y: 228 },
            title: "主图表优先露头",
            tag: "提位",
            detail: "核心趋势视图偏靠下，精简顶部摘要高度可让主图完整落进首屏黄金区。",
            seed: 823,
          },
        ],
      },
      inspector: {
        summary: "已圈选「右侧属性栏」并回画建议",
        annotations: [
          {
            id: 1,
            shape: "rect",
            box: { x: 488, y: 88, w: 162, h: 244 },
            arrow: { x1: 488, y1: 186, cx: 512, cy: 186, x2: 526, y2: 186 },
            badge: { x: 492, y: 102 },
            title: "支持一键折叠",
            tag: "按需",
            detail: "浏览态不需要常驻属性栏，提供折叠按钮让主画布一键横向扩展。",
            seed: 831,
          },
          {
            id: 2,
            shape: "rect",
            box: { x: 496, y: 186, w: 148, h: 98 },
            arrow: { x1: 570, y1: 285, cx: 598, cy: 274, x2: 616, y2: 262 },
            badge: { x: 492, y: 202 },
            title: "收起低频项",
            tag: "分层",
            detail: "将 5 组参数按频次分主次，高优两项常显，其余折叠降低表单压迫感。",
            seed: 832,
          },
          {
            id: 3,
            shape: "oval",
            box: { x: 496, y: 296, w: 148, h: 28 },
            arrow: { x1: 570, y1: 294, cx: 632, cy: 194, x2: 612, y2: 78 },
            badge: { x: 492, y: 310 },
            title: "去掉重复提交键",
            tag: "直改",
            detail: "属性改动应实时反映在画布上，底部确认按钮与顶栏「发布」重复可直接移除。",
            seed: 833,
          },
        ],
      },
    },
  },
};

function renderWireframeMarkup(presetId) {
  if (presetId === "workspace") {
    return `
      <!-- Outer App Window -->
      <rect class="wf-window" x="22" y="16" width="636" height="324" rx="10" />
      <line class="wf-divider" x1="22" y1="42" x2="658" y2="42" />
      <circle class="wf-dot" cx="38" cy="29" r="3.5" />
      <circle class="wf-dot" cx="50" cy="29" r="3.5" />
      <circle class="wf-dot" cx="62" cy="29" r="3.5" />
      <rect class="wf-url" x="218" y="22" width="244" height="14" rx="7" />
      <text class="wf-url-txt" x="340" y="32" text-anchor="middle">studio.app/board/release-q2</text>

      <!-- Region Hit Targets (subtle interactive zones) -->
      <rect class="wf-zone" data-region="topbar" x="24" y="42" width="632" height="38" />
      <rect class="wf-zone" data-region="sidebar" x="24" y="80" width="162" height="258" />
      <rect class="wf-zone" data-region="canvas" x="186" y="80" width="298" height="258" />
      <rect class="wf-zone" data-region="inspector" x="484" y="80" width="172" height="258" />

      <!-- Top Bar -->
      <line class="wf-divider" x1="22" y1="80" x2="658" y2="80" />
      <text class="wf-txt-strong" x="38" y="65">看板 / Q2 发布</text>
      <rect class="wf-pill" x="266" y="51" width="130" height="20" rx="6" />
      <text class="wf-txt-muted" x="280" y="64">搜索节点…</text>
      <rect class="wf-btn" x="420" y="50" width="44" height="22" rx="5" />
      <text class="wf-btn-txt" x="442" y="64" text-anchor="middle">导入</text>
      <rect class="wf-btn" x="470" y="50" width="44" height="22" rx="5" />
      <text class="wf-btn-txt" x="492" y="64" text-anchor="middle">筛选</text>
      <rect class="wf-btn" x="520" y="50" width="44" height="22" rx="5" />
      <text class="wf-btn-txt" x="542" y="64" text-anchor="middle">分享</text>
      <rect class="wf-btn-solid" x="576" y="50" width="64" height="22" rx="5" />
      <text class="wf-btn-solid-txt" x="608" y="64" text-anchor="middle">发布</text>

      <!-- Left Sidebar -->
      <line class="wf-divider" x1="186" y1="80" x2="186" y2="340" />
      <rect class="wf-side-active" x="34" y="92" width="140" height="24" rx="5" />
      <text class="wf-txt-strong" x="46" y="108">总览看板</text>
      <text class="wf-txt-mid" x="46" y="136">迭代规划</text>
      <text class="wf-txt-muted" x="58" y="164">↳ 视觉走查</text>
      <text class="wf-txt-muted" x="58" y="186">↳ 交互原型</text>
      <text class="wf-txt-muted" x="58" y="208">↳ 动效核对</text>
      <text class="wf-txt-muted" x="58" y="230">↳ 响应式验证</text>
      <text class="wf-txt-mid" x="46" y="256">组件资源</text>
      <text class="wf-txt-mid" x="46" y="280">协作成员</text>
      <text class="wf-txt-muted" x="46" y="314">偏好项</text>

      <!-- Main Canvas -->
      <text class="wf-txt-title" x="204" y="110">Q2 交互改版进度</text>
      <text class="wf-txt-muted" x="204" y="126">更新于 12 分钟前 · 4 人查看中</text>
      <rect class="wf-card" x="202" y="140" width="128" height="60" rx="7" />
      <text class="wf-txt-muted" x="214" y="158">已完成模块</text>
      <text class="wf-txt-num" x="214" y="184">18 / 24</text>
      <rect class="wf-card" x="340" y="140" width="128" height="60" rx="7" />
      <text class="wf-txt-muted" x="352" y="158">待评审项</text>
      <text class="wf-txt-num" x="352" y="184">06 处</text>
      <rect class="wf-card" x="202" y="214" width="266" height="110" rx="7" />
      <text class="wf-txt-strong" x="216" y="236">版本验收曲线</text>
      <path class="wf-spark" d="M 218 300 L 258 286 L 298 292 L 342 264 L 388 270 L 448 244" />
      <line class="wf-bar-soft" x1="218" y1="308" x2="450" y2="308" />

      <!-- Right Inspector -->
      <line class="wf-divider" x1="484" y1="80" x2="484" y2="340" />
      <text class="wf-txt-strong" x="498" y="106">属性面板</text>
      <text class="wf-txt-muted" x="498" y="128">布局网格</text>
      <rect class="wf-pill" x="498" y="136" width="144" height="18" rx="4" />
      <text class="wf-txt-muted" x="498" y="172">响应断点</text>
      <rect class="wf-pill" x="498" y="180" width="144" height="18" rx="4" />
      <text class="wf-txt-muted" x="498" y="214">阴影层级</text>
      <rect class="wf-pill" x="498" y="222" width="144" height="18" rx="4" />
      <text class="wf-txt-muted" x="498" y="254">动效阻尼</text>
      <rect class="wf-pill" x="498" y="262" width="144" height="18" rx="4" />
      <rect class="wf-btn-solid" x="498" y="298" width="144" height="24" rx="5" />
      <text class="wf-btn-solid-txt" x="570" y="314" text-anchor="middle">应用改动</text>
    `;
  }

  // Default: landing pricing sketch
  return `
    <!-- Outer Browser Window -->
    <rect class="wf-window" x="22" y="16" width="636" height="324" rx="10" />
    <line class="wf-divider" x1="22" y1="42" x2="658" y2="42" />
    <circle class="wf-dot" cx="38" cy="29" r="3.5" />
    <circle class="wf-dot" cx="50" cy="29" r="3.5" />
    <circle class="wf-dot" cx="62" cy="29" r="3.5" />
    <rect class="wf-url" x="218" y="22" width="244" height="14" rx="7" />
    <text class="wf-url-txt" x="340" y="32" text-anchor="middle">acme-cloud.app/pricing</text>

    <!-- Region Hit Targets -->
    <rect class="wf-zone" data-region="nav" x="24" y="42" width="632" height="38" />
    <rect class="wf-zone" data-region="hero" x="24" y="80" width="632" height="84" />
    <rect class="wf-zone" data-region="cards" x="36" y="166" width="608" height="128" />
    <rect class="wf-zone" data-region="footer" x="36" y="296" width="608" height="38" />

    <!-- Top Nav -->
    <line class="wf-divider" x1="22" y1="80" x2="658" y2="80" />
    <rect class="wf-logo" x="38" y="53" width="14" height="14" rx="4" />
    <text class="wf-txt-strong" x="60" y="64">云矩</text>
    <text class="wf-txt-mid" x="158" y="64">功能</text>
    <text class="wf-txt-mid" x="216" y="64">价格</text>
    <text class="wf-txt-mid" x="274" y="64">案例</text>
    <text class="wf-txt-mid" x="332" y="64">文档</text>
    <rect class="wf-btn" x="472" y="50" width="74" height="22" rx="5" />
    <text class="wf-btn-txt" x="509" y="64" text-anchor="middle">免费试用</text>
    <rect class="wf-btn-solid" x="554" y="50" width="84" height="22" rx="5" />
    <text class="wf-btn-solid-txt" x="596" y="64" text-anchor="middle">预约演示</text>

    <!-- Hero -->
    <text class="wf-txt-title" x="340" y="106" text-anchor="middle">选择适合团队规模的订阅方案</text>
    <text class="wf-txt-muted" x="340" y="122" text-anchor="middle">灵活按席位扩展，包含云端同步、版本回溯与多端协作支持</text>
    <rect class="wf-btn-solid" x="238" y="133" width="94" height="22" rx="5" />
    <text class="wf-btn-solid-txt" x="285" y="147" text-anchor="middle">立即开通</text>
    <rect class="wf-btn" x="346" y="133" width="96" height="22" rx="5" />
    <text class="wf-btn-txt" x="394" y="147" text-anchor="middle">对比全部方案</text>

    <!-- 3 Pricing Cards -->
    <!-- Card 1 -->
    <rect class="wf-card" x="42" y="174" width="186" height="114" rx="8" />
    <text class="wf-txt-strong" x="58" y="196">入门版</text>
    <text class="wf-txt-num" x="150" y="197">¥39/月</text>
    <rect class="wf-skel" x="58" y="212" width="132" height="6" rx="3" />
    <rect class="wf-skel" x="58" y="225" width="108" height="6" rx="3" />
    <rect class="wf-skel" x="58" y="238" width="120" height="6" rx="3" />
    <rect class="wf-btn" x="58" y="256" width="154" height="22" rx="5" />
    <text class="wf-btn-txt" x="135" y="270" text-anchor="middle">选择入门</text>

    <!-- Card 2 (Center - intentionally lacking emphasis so AI critiques it) -->
    <rect class="wf-card" x="247" y="174" width="186" height="114" rx="8" />
    <text class="wf-txt-strong" x="263" y="196">成长版</text>
    <text class="wf-txt-num" x="352" y="197">¥129/月</text>
    <rect class="wf-skel" x="263" y="212" width="138" height="6" rx="3" />
    <rect class="wf-skel" x="263" y="225" width="118" height="6" rx="3" />
    <rect class="wf-skel" x="263" y="238" width="128" height="6" rx="3" />
    <rect class="wf-btn" x="263" y="256" width="154" height="22" rx="5" />
    <text class="wf-btn-txt" x="340" y="270" text-anchor="middle">选择成长</text>

    <!-- Card 3 (Right - intentionally has loud solid button stealing focus) -->
    <rect class="wf-card" x="452" y="174" width="186" height="114" rx="8" />
    <text class="wf-txt-strong" x="468" y="196">企业版</text>
    <text class="wf-txt-num" x="556" y="197">¥499/月</text>
    <rect class="wf-skel" x="468" y="212" width="134" height="6" rx="3" />
    <rect class="wf-skel" x="468" y="225" width="114" height="6" rx="3" />
    <rect class="wf-skel" x="468" y="238" width="124" height="6" rx="3" />
    <rect class="wf-btn-solid" x="468" y="256" width="154" height="22" rx="5" />
    <text class="wf-btn-solid-txt" x="545" y="270" text-anchor="middle">联系顾问</text>

    <!-- Footer Strip -->
    <rect class="wf-footer-bar" x="42" y="300" width="596" height="28" rx="6" />
    <text class="wf-txt-muted" x="58" y="318">年付立省 20%（底端切换）</text>
    <text class="wf-txt-muted" x="346" y="318" text-anchor="middle">支持随时变更 · 7×24 保障</text>
    <text class="wf-txt-mid" x="622" y="318" text-anchor="end">常见问答 →</text>
  `;
}

const STYLE_CSS = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f5f4f0);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #686b73);
  --_accent: var(--dp-accent, #2563eb);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.12));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif);

  --_c1: var(--_accent);
  --_c2: #d97706;
  --_c3: #0d9488;
  --_user-ink: #7c3aed;
  --_wf-card: var(--_surface);
  --_wf-soft: rgba(24, 24, 27, 0.05);
  --_wf-skel: rgba(24, 24, 27, 0.12);
  --_wf-solid-bg: #27272a;
  --_wf-solid-fg: #fafafa;
  --_dot: rgba(24, 24, 27, 0.13);
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 8px 24px rgba(0, 0, 0, 0.05);

  display: block;
  width: 100%;
  max-width: 740px;
  font-family: var(--_font);
  color: var(--_ink);
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #16171a);
  --_subtle: var(--dp-surface-subtle, #1f2127);
  --_ink: var(--dp-ink, #f4f4f6);
  --_muted: var(--dp-muted, #9ca3af);
  --_accent: var(--dp-accent, #60a5fa);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));

  --_c1: var(--_accent);
  --_c2: #fbbf24;
  --_c3: #2dd4bf;
  --_user-ink: #c084fc;
  --_wf-soft: rgba(255, 255, 255, 0.06);
  --_wf-skel: rgba(255, 255, 255, 0.14);
  --_wf-solid-bg: #e4e4e7;
  --_wf-solid-fg: #18181b;
  --_dot: rgba(255, 255, 255, 0.12);
  --_shadow: 0 1px 2px rgba(0, 0, 0, 0.25), 0 10px 28px rgba(0, 0, 0, 0.32);
}

:host([ink="blueprint"]) {
  --_c1: var(--_accent);
  --_c2: #dc2626;
  --_c3: #e11d48;
  --_user-ink: #2563eb;
}

:host([theme="dark"][ink="blueprint"]) {
  --_c2: #f87171;
  --_c3: #fb7185;
  --_user-ink: #93c5fd;
}

:host([ink="mono"]) {
  --_c1: var(--_accent);
  --_c2: var(--_ink);
  --_c3: var(--_muted);
  --_user-ink: var(--_ink);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  background: var(--_surface);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Header */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
}

.sketch-pill {
  font-size: 11px;
  font-weight: 500;
  color: var(--_muted);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: 999px;
  padding: 2px 8px;
  line-height: 1.4;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 500;
  color: var(--_muted);
  padding: 2px 4px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--_accent);
  flex-shrink: 0;
  transition: transform 200ms ease-out, opacity 200ms ease-out;
}

.status-pill[data-drawing="true"] .status-dot {
  animation: dp-pulse 900ms cubic-bezier(0.25, 0.8, 0.25, 1) infinite;
}

@keyframes dp-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.35); opacity: 0.45; }
}

.actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.icon-btn {
  appearance: none;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: var(--_ink);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.55);
  padding: 5px 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  line-height: 1.3;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out, color 140ms ease-out;
}

.icon-btn:active {
  transform: scale(0.97);
}

.icon-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.icon-btn svg {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

/* Question Capsules Row */
.prompt-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.capsules {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.capsule {
  appearance: none;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: var(--_ink);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: 999px;
  padding: 5px 11px;
  cursor: pointer;
  line-height: 1.35;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
}

.capsule:active {
  transform: scale(0.97);
}

.capsule:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.capsule[aria-pressed="true"] {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.capsule-kbd {
  font-size: 10px;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}

.draw-hint {
  font-size: 11.5px;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px dashed var(--_line);
  transition: border-color 160ms ease-out, color 160ms ease-out;
}

.draw-hint[data-active="true"] {
  color: var(--_ink);
  border-color: var(--_accent);
  border-style: solid;
}

/* Dot-Grid Whiteboard Stage */
.board-wrap {
  position: relative;
  width: 100%;
  background-color: var(--_subtle);
  background-image: radial-gradient(circle, var(--_dot) 1.1px, transparent 1.1px);
  background-size: 16px 16px;
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.78);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

.board-svg {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 680 / 356;
  touch-action: none;
  cursor: crosshair;
}

/* Wireframe SVG Styling */
.wf-window {
  fill: var(--_wf-card);
  stroke: var(--_line);
  stroke-width: 1.25;
}

.wf-divider {
  stroke: var(--_line);
  stroke-width: 1;
}

.wf-dot {
  fill: var(--_wf-skel);
}

.wf-url {
  fill: var(--_wf-soft);
}

.wf-url-txt {
  fill: var(--_muted);
  font-size: 8.5px;
  font-family: var(--_font);
}

.wf-logo {
  fill: var(--_ink);
  opacity: 0.85;
}

.wf-zone {
  fill: transparent;
  stroke: transparent;
  stroke-width: 1.5;
  stroke-dasharray: 4 3;
  transition: fill 160ms ease-out, stroke 160ms ease-out;
}

.wf-zone[data-hovered="true"] {
  fill: color-mix(in srgb, var(--_accent) 5%, transparent);
  stroke: color-mix(in srgb, var(--_accent) 32%, transparent);
}

.wf-card {
  fill: var(--_wf-card);
  stroke: var(--_line);
  stroke-width: 1.1;
}

.wf-footer-bar {
  fill: var(--_wf-soft);
  stroke: var(--_line);
  stroke-width: 1;
}

.wf-pill {
  fill: var(--_wf-soft);
  stroke: var(--_line);
  stroke-width: 0.9;
}

.wf-side-active {
  fill: var(--_wf-soft);
}

.wf-btn {
  fill: var(--_wf-card);
  stroke: var(--_line);
  stroke-width: 1.1;
}

.wf-btn-solid {
  fill: var(--_wf-solid-bg);
}

.wf-btn-txt {
  fill: var(--_ink);
  font-size: 9.5px;
  font-weight: 500;
  font-family: var(--_font);
}

.wf-btn-solid-txt {
  fill: var(--_wf-solid-fg);
  font-size: 9.5px;
  font-weight: 600;
  font-family: var(--_font);
}

.wf-txt-title {
  fill: var(--_ink);
  font-size: 13.5px;
  font-weight: 650;
  font-family: var(--_font);
}

.wf-txt-strong {
  fill: var(--_ink);
  font-size: 10.5px;
  font-weight: 600;
  font-family: var(--_font);
}

.wf-txt-num {
  fill: var(--_ink);
  font-size: 11px;
  font-weight: 650;
  font-family: var(--_font);
}

.wf-txt-mid {
  fill: var(--_ink);
  opacity: 0.78;
  font-size: 10px;
  font-family: var(--_font);
}

.wf-txt-muted {
  fill: var(--_muted);
  font-size: 9px;
  font-family: var(--_font);
}

.wf-skel {
  fill: var(--_wf-skel);
}

.wf-spark {
  fill: none;
  stroke: var(--_muted);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.wf-bar-soft {
  stroke: var(--_line);
  stroke-width: 1;
}

/* User Freehand Lasso */
.user-lasso-path {
  fill: color-mix(in srgb, var(--_user-ink) 8%, transparent);
  stroke: var(--_user-ink);
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 6 4;
  opacity: 0.85;
  pointer-events: none;
  transition: opacity 220ms ease-out;
}

.user-lasso-path[data-settled="true"] {
  opacity: 0.48;
}

/* AI Hand-Drawn Annotations */
.anno-group {
  transition: opacity 180ms ease-out;
}

.anno-group[data-color="1"] { --_mark: var(--_c1); }
.anno-group[data-color="2"] { --_mark: var(--_c2); }
.anno-group[data-color="3"] { --_mark: var(--_c3); }

.anno-group[data-dimmed="true"] {
  opacity: 0.24;
}

.anno-wash {
  fill: var(--_mark);
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms ease-out;
}

.anno-group[data-drawn="true"] .anno-wash {
  opacity: 0.11;
}

.anno-group[data-highlighted="true"] .anno-wash {
  opacity: 0.2;
}

.anno-stroke {
  fill: none;
  stroke: var(--_mark);
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
  transition: stroke-width 160ms ease-out;
}

.anno-group[data-highlighted="true"] .anno-stroke {
  stroke-width: 3.4;
}

.anno-arrow-shaft,
.anno-arrow-head {
  fill: none;
  stroke: var(--_mark);
  stroke-width: 2.3;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
  transition: stroke-width 160ms ease-out;
}

.anno-group[data-highlighted="true"] .anno-arrow-shaft,
.anno-group[data-highlighted="true"] .anno-arrow-head {
  stroke-width: 3.1;
}

.anno-ghost {
  fill: color-mix(in srgb, var(--_mark) 6%, transparent);
  stroke: var(--_mark);
  stroke-width: 1.5;
  stroke-dasharray: 5 4;
  opacity: 0;
  pointer-events: none;
  transition: opacity 240ms ease-out;
}

.anno-group[data-drawn="true"] .anno-ghost {
  opacity: 0.65;
}

/* Interactive Numbered Badge ① ② ③ */
.anno-badge {
  cursor: pointer;
  outline: none;
  transform-box: fill-box;
  transform-origin: center;
  opacity: 0.96;
  transform: scale(0.92);
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out;
}

.anno-group[data-drawn="true"] .anno-badge {
  opacity: 1;
  transform: scale(1);
}

.anno-group[data-highlighted="true"] .anno-badge {
  transform: scale(1.14);
}

.anno-badge:focus-visible .badge-halo {
  stroke: var(--_ink);
  stroke-width: 2.5;
}

.badge-halo {
  fill: var(--_surface);
  stroke: var(--_surface);
  stroke-width: 2;
}

.badge-circle {
  fill: var(--_mark);
}

.badge-text {
  fill: #ffffff;
  font-size: 11px;
  font-weight: 700;
  font-family: var(--_font);
  dominant-baseline: central;
  text-anchor: middle;
  pointer-events: none;
}

:host([theme="dark"]) .anno-group[data-color="2"] .badge-text,
:host([theme="dark"]) .anno-group[data-color="3"] .badge-text {
  fill: #111214;
}

:host([theme="dark"][ink="mono"]) .anno-group[data-color="2"] .badge-text,
:host([theme="dark"][ink="mono"]) .anno-group[data-color="3"] .badge-text {
  fill: #111214;
}

/* Moving AI Pen Nib */
.ai-pen {
  pointer-events: none;
  opacity: 0;
  transition: opacity 150ms ease-out;
}

.ai-pen[data-visible="true"] {
  opacity: 1;
}

.ai-pen-body {
  fill: var(--_ink);
  stroke: var(--_surface);
  stroke-width: 1.5;
}

.ai-pen-tip {
  fill: var(--_accent);
}

/* Bottom Diagnostic Strip */
.diag-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.diag-card {
  appearance: none;
  text-align: left;
  font: inherit;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.68);
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  cursor: pointer;
  color: var(--_ink);
  transition: border-color 160ms ease-out, background-color 160ms ease-out, opacity 180ms ease-out, transform 140ms ease-out, box-shadow 160ms ease-out;
}

.diag-card[data-color="1"] { --_mark: var(--_c1); }
.diag-card[data-color="2"] { --_mark: var(--_c2); }
.diag-card[data-color="3"] { --_mark: var(--_c3); }

.diag-card:active {
  transform: scale(0.985);
}

.diag-card:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.diag-card[data-dimmed="true"] {
  opacity: 0.45;
}

.diag-card[data-highlighted="true"] {
  background: var(--_surface);
  border-color: var(--_mark);
  box-shadow: 0 0 0 1px var(--_mark);
}

.diag-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.diag-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.diag-num {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  background: var(--_mark);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

:host([theme="dark"]) .diag-card[data-color="2"] .diag-num,
:host([theme="dark"]) .diag-card[data-color="3"] .diag-num {
  color: #111214;
}

.diag-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--_ink);
  line-height: 1.3;
}

.diag-tag {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--_mark);
  background: color-mix(in srgb, var(--_mark) 12%, transparent);
  padding: 1px 6px;
  border-radius: 999px;
  flex-shrink: 0;
  line-height: 1.5;
}

.diag-desc {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.48;
  color: var(--_muted);
}

.diag-empty {
  grid-column: 1 / -1;
  background: var(--_subtle);
  border: 1px dashed var(--_line);
  border-radius: calc(var(--_radius) * 0.68);
  padding: 14px 16px;
  text-align: center;
  font-size: 12.5px;
  color: var(--_muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Hover styles strictly guarded for fine pointer devices */
@media (hover: hover) and (pointer: fine) {
  .icon-btn:hover {
    border-color: var(--_accent);
    color: var(--_accent);
  }
  .capsule:hover {
    border-color: var(--_accent);
  }
  .capsule[aria-pressed="true"]:hover {
    filter: brightness(1.06);
  }
  .diag-card:hover {
    border-color: var(--_mark);
  }
  .anno-badge:hover {
    transform: scale(1.12);
  }
}

/* Responsive layout for narrow mobile viewports */
@media (max-width: 580px) {
  .shell {
    padding: 12px;
    gap: 10px;
  }
  .diag-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .draw-hint {
    width: 100%;
    justify-content: center;
  }
}

/* Reduced motion support (both OS preference and host attribute) */
@media (prefers-reduced-motion: reduce) {
  .status-pill[data-drawing="true"] .status-dot {
    animation: none;
  }
  .icon-btn,
  .capsule,
  .anno-group,
  .anno-wash,
  .anno-badge,
  .diag-card,
  .ai-pen,
  .user-lasso-path {
    transition: none;
  }
}

:host([reduced-motion]) .status-pill[data-drawing="true"] .status-dot {
  animation: none;
}

:host([reduced-motion]) .icon-btn,
:host([reduced-motion]) .capsule,
:host([reduced-motion]) .anno-group,
:host([reduced-motion]) .anno-wash,
:host([reduced-motion]) .anno-badge,
:host([reduced-motion]) .diag-card,
:host([reduced-motion]) .ai-pen,
:host([reduced-motion]) .user-lasso-path {
  transition: none;
}
`;

export class DpAgentDrawAnnotate extends HTMLElement {
  static get observedAttributes() {
    return ["preset", "question", "ink", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._timers = new Set();
    this._animRun = 0;

    this._presetId = "landing";
    this._inkMode = "marker";
    this._activeQuestion = "hierarchy";
    this._activeRegion = null;
    this._annotations = [];
    this._hoveredId = null;
    this._pinnedId = null;
    this._isCleared = false;

    // Freehand drawing state
    this._drawing = false;
    this._activePointerId = null;
    this._userPoints = [];
    this._userPathD = "";
  }

  connectedCallback() {
    this._syncAttributesFromHost();
    if (!this._built) {
      this._buildShell();
      this._built = true;
    }
    this._bindEvents();

    if (!this._isCleared) {
      if (this._activeRegion) {
        this._applyRegion(this._activeRegion, false);
      } else {
        this._applyQuestion(this._activeQuestion, true);
      }
    } else {
      this._renderWireframe();
      this._renderCapsules();
      this._renderEmptyState();
    }
  }

  disconnectedCallback() {
    this._cancelAnimations();
    this._drawing = false;
    this._activePointerId = null;
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "preset") {
      const next = Object.hasOwn(PRESETS, newVal) ? newVal : "landing";
      if (next !== this._presetId) {
        this._presetId = next;
        this._activeRegion = null;
        this._userPathD = "";
        this._pinnedId = null;
        this._hoveredId = null;
        this._activeQuestion = PRESETS[next].defaultQuestion;
        if (this.isConnected && this._built) {
          this._isCleared = false;
          this._renderWireframe();
          this._renderCapsules();
          this._applyQuestion(this._activeQuestion, true);
        }
      }
    } else if (name === "question") {
      const preset = PRESETS[this._presetId];
      if (preset && preset.questions.some((q) => q.key === newVal)) {
        this._activeQuestion = newVal;
        this._activeRegion = null;
        if (this.isConnected && this._built) {
          this._applyQuestion(newVal, true);
        }
      }
    } else if (name === "ink") {
      this._inkMode = Object.hasOwn(INK_MODES, newVal) ? newVal : "marker";
    } else if (name === "reduced-motion") {
      if (this.isConnected && this._built && this._annotations.length && this._isReducedMotion()) {
        this._cancelAnimations();
        this._revealAllAnnotationsInstant();
      }
    }
  }

  // ---- Public API ----

  ask(questionKey) {
    const preset = PRESETS[this._presetId];
    if (!preset) return;
    const found = preset.questions.find((q) => q.key === questionKey);
    if (!found) return;
    this._isCleared = false;
    this._activeRegion = null;
    this._userPathD = "";
    this._activeQuestion = found.key;
    this._pinnedId = null;
    this._hoveredId = null;
    if (this.isConnected && this._built) {
      this._renderUserInk(false);
      this._applyQuestion(found.key, true);
    }
  }

  inspectRegion(regionKey) {
    const preset = PRESETS[this._presetId];
    if (!preset || !Object.hasOwn(preset.regions, regionKey)) return;
    const reg = preset.regions[regionKey];
    const loop = buildSketchRect(reg.x + 4, reg.y + 4, reg.w - 8, reg.h - 8, reg.x * 7 + reg.y);
    this._isCleared = false;
    this._userPathD = loop.stroke;
    this._activeRegion = regionKey;
    this._activeQuestion = null;
    this._pinnedId = null;
    this._hoveredId = null;
    if (this.isConnected && this._built) {
      this._renderUserInk(true);
      this._applyRegion(regionKey, true);
    }
  }

  replay() {
    if (!this.isConnected || !this._built) return;
    if (this._isCleared || !this._annotations.length) {
      this.ask(PRESETS[this._presetId].defaultQuestion);
      return;
    }
    this._pinnedId = null;
    this._hoveredId = null;
    this._renderAnnotations(this._annotations, true, "replay");
  }

  clear() {
    this._cancelAnimations();
    this._isCleared = true;
    this._activeQuestion = null;
    this._activeRegion = null;
    this._annotations = [];
    this._hoveredId = null;
    this._pinnedId = null;
    this._userPoints = [];
    this._userPathD = "";
    if (this.isConnected && this._built) {
      this._renderCapsules();
      this._renderUserInk(false);
      this._aiLayer.replaceChildren();
      this._hidePen();
      this._renderEmptyState();
      this._setStatus("白板已清空 · 可随时圈选", false);
      this._setDrawHint("✎ 在画布随手圈选区块", false);
      this._announce("已清空笔迹，请在画布圈选任意区域或点击快捷问题。");
    }
    this.dispatchEvent(new CustomEvent("dp-clear", {
      bubbles: true,
      composed: true,
      detail: { preset: this._presetId },
    }));
  }

  focusAnnotation(id) {
    if (id === null || id === undefined) {
      this._pinnedId = null;
    } else {
      const target = this._annotations.find((a) => a.id === Number(id));
      this._pinnedId = target ? target.id : null;
    }
    this._syncHighlightState();
  }

  // ---- Internal helpers ----

  _syncAttributesFromHost() {
    const p = this.getAttribute("preset");
    this._presetId = Object.hasOwn(PRESETS, p) ? p : "landing";
    const ink = this.getAttribute("ink");
    this._inkMode = Object.hasOwn(INK_MODES, ink) ? ink : "marker";
    const q = this.getAttribute("question");
    const preset = PRESETS[this._presetId];
    if (q && preset.questions.some((item) => item.key === q)) {
      this._activeQuestion = q;
    } else {
      this._activeQuestion = preset.defaultQuestion;
    }
  }

  _isReducedMotion() {
    return this.hasAttribute("reduced-motion") || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _cancelAnimations() {
    this._animRun++;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    for (const id of this._timers) {
      clearTimeout(id);
    }
    this._timers.clear();
  }

  _buildShell() {
    const root = this.shadowRoot;
    root.innerHTML = `
      <style>${STYLE_CSS}</style>
      <section class="shell" aria-label="AI 白板回画标注工作区">
        <header class="topbar">
          <div class="title-group">
            <h2 class="title">AI 白板回画</h2>
            <span class="sketch-pill" part="sketch-pill"></span>
            <span class="status-pill" data-drawing="false">
              <span class="status-dot" aria-hidden="true"></span>
              <span class="status-text">准备就绪</span>
            </span>
          </div>
          <div class="actions">
            <button type="button" class="icon-btn" data-action="replay" title="重播 AI 手绘笔迹 (R)">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8a5 5 0 1 0 1.4-3.45L3 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M3 2.8V6h3.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>重播笔迹</span>
            </button>
            <button type="button" class="icon-btn" data-action="clear" title="清空画布笔迹 (C)">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 4.5h10M6.2 4.5V3.3c0-.44.36-.8.8-.8h2c.44 0 .8.36.8.8v1.2M5 4.5l.6 8.2c.03.45.4.8.85.8h3.1c.45 0 .82-.35.85-.8L11 4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>清笔迹</span>
            </button>
          </div>
        </header>

        <div class="prompt-row">
          <div class="capsules" role="group" aria-label="快捷诊断问题"></div>
          <span class="draw-hint" data-active="false">✎ 在画布随手圈选区块</span>
        </div>

        <div class="board-wrap" data-dp-clip-ok="1">
          <svg class="board-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="可手绘圈选的界面架构白板画布">
            <g class="layer-wireframe"></g>
            <g class="layer-user-ink"></g>
            <g class="layer-ai-marks"></g>
            <g class="ai-pen" data-visible="false" aria-hidden="true">
              <path class="ai-pen-body" d="M 0 0 L 5 -13 L 13 -16 L 17 -12 L 14 -4 Z" />
              <circle class="ai-pen-tip" cx="0" cy="0" r="2.6" />
            </g>
          </svg>
        </div>

        <div class="diag-grid" role="list" aria-label="AI 标注诊断列表"></div>
        <div class="sr-only" aria-live="polite" aria-atomic="true"></div>
      </section>
    `;

    this._sketchPill = root.querySelector(".sketch-pill");
    this._statusPill = root.querySelector(".status-pill");
    this._statusText = root.querySelector(".status-text");
    this._capsulesEl = root.querySelector(".capsules");
    this._drawHintEl = root.querySelector(".draw-hint");
    this._svg = root.querySelector(".board-svg");
    this._wfLayer = root.querySelector(".layer-wireframe");
    this._userLayer = root.querySelector(".layer-user-ink");
    this._aiLayer = root.querySelector(".layer-ai-marks");
    this._penEl = root.querySelector(".ai-pen");
    this._diagGrid = root.querySelector(".diag-grid");
    this._liveEl = root.querySelector(".sr-only");

    this._renderWireframe();
    this._renderCapsules();
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;
    const root = this.shadowRoot;

    // Header actions
    root.querySelector('[data-action="replay"]').addEventListener("click", () => {
      this.replay();
    }, { signal });
    root.querySelector('[data-action="clear"]').addEventListener("click", () => {
      this.clear();
    }, { signal });

    // Capsule clicks
    this._capsulesEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".capsule");
      if (!btn) return;
      const key = btn.dataset.key;
      if (key) this.ask(key);
    }, { signal });

    // Diagnostic card bidirectional hover / focus / click
    this._diagGrid.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(".diag-card");
      if (!card) return;
      this._hoveredId = Number(card.dataset.annoId);
      this._syncHighlightState();
    }, { capture: true, signal });

    this._diagGrid.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(".diag-card");
      if (!card) return;
      if (this._hoveredId === Number(card.dataset.annoId)) {
        this._hoveredId = null;
        this._syncHighlightState();
      }
    }, { capture: true, signal });

    this._diagGrid.addEventListener("focusin", (e) => {
      const card = e.target.closest(".diag-card");
      if (!card) return;
      this._hoveredId = Number(card.dataset.annoId);
      this._syncHighlightState();
    }, { signal });

    this._diagGrid.addEventListener("focusout", (e) => {
      const card = e.target.closest(".diag-card");
      if (!card) return;
      if (this._hoveredId === Number(card.dataset.annoId)) {
        this._hoveredId = null;
        this._syncHighlightState();
      }
    }, { signal });

    this._diagGrid.addEventListener("click", (e) => {
      const card = e.target.closest(".diag-card");
      if (!card) return;
      this._togglePin(Number(card.dataset.annoId));
    }, { signal });

    // SVG Badge bidirectional hover / focus / click / keyboard
    this._aiLayer.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      const badge = e.target.closest(".anno-badge");
      if (!badge) return;
      this._hoveredId = Number(badge.dataset.annoId);
      this._syncHighlightState();
    }, { capture: true, signal });

    this._aiLayer.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      const badge = e.target.closest(".anno-badge");
      if (!badge) return;
      if (this._hoveredId === Number(badge.dataset.annoId)) {
        this._hoveredId = null;
        this._syncHighlightState();
      }
    }, { capture: true, signal });

    this._aiLayer.addEventListener("focusin", (e) => {
      const badge = e.target.closest(".anno-badge");
      if (!badge) return;
      this._hoveredId = Number(badge.dataset.annoId);
      this._syncHighlightState();
    }, { signal });

    this._aiLayer.addEventListener("focusout", (e) => {
      const badge = e.target.closest(".anno-badge");
      if (!badge) return;
      if (this._hoveredId === Number(badge.dataset.annoId)) {
        this._hoveredId = null;
        this._syncHighlightState();
      }
    }, { signal });

    this._aiLayer.addEventListener("click", (e) => {
      const badge = e.target.closest(".anno-badge");
      if (!badge) return;
      e.stopPropagation();
      this._togglePin(Number(badge.dataset.annoId));
    }, { signal });

    this._aiLayer.addEventListener("keydown", (e) => {
      const badge = e.target.closest(".anno-badge");
      if (!badge) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this._togglePin(Number(badge.dataset.annoId));
      }
    }, { signal });

    // Whiteboard freehand pointer drawing
    this._svg.addEventListener("pointerdown", (e) => this._onBoardPointerDown(e), { signal });
    this._svg.addEventListener("pointermove", (e) => this._onBoardPointerMove(e), { signal });
    this._svg.addEventListener("pointerup", (e) => this._onBoardPointerUp(e), { signal });
    this._svg.addEventListener("pointercancel", (e) => this._onBoardPointerCancel(e), { signal });
    this._svg.addEventListener("pointerleave", () => this._clearHoveredZone(), { signal });

    // Keyboard shortcuts scoped to component shell
    root.querySelector(".shell").addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const preset = PRESETS[this._presetId];
      if (!preset) return;
      if (e.key === "1" || e.key === "2" || e.key === "3") {
        const idx = Number(e.key) - 1;
        if (preset.questions[idx]) {
          e.preventDefault();
          this.ask(preset.questions[idx].key);
        }
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        this.replay();
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        this.clear();
      } else if (e.key === "Escape") {
        if (this._pinnedId !== null) {
          e.preventDefault();
          this._pinnedId = null;
          this._syncHighlightState();
        }
      }
    }, { signal });
  }

  _clientToSvg(clientX, clientY) {
    const rect = this._svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    const x = ((clientX - rect.left) / rect.width) * VB_W;
    const y = ((clientY - rect.top) / rect.height) * VB_H;
    return {
      x: Math.max(8, Math.min(VB_W - 8, x)),
      y: Math.max(8, Math.min(VB_H - 8, y)),
    };
  }

  _clearHoveredZone() {
    if (!this._wfLayer) return;
    this._wfLayer.querySelectorAll(".wf-zone[data-hovered='true']").forEach((z) => {
      z.setAttribute("data-hovered", "false");
    });
  }

  _highlightZoneAt(pt) {
    const preset = PRESETS[this._presetId];
    if (!preset) return;
    let matchedId = null;
    for (const key of Object.keys(preset.regions)) {
      if (!Object.hasOwn(preset.regions, key)) continue;
      const r = preset.regions[key];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        matchedId = r.id;
        break;
      }
    }
    this._wfLayer.querySelectorAll(".wf-zone").forEach((z) => {
      z.setAttribute("data-hovered", z.dataset.region === matchedId ? "true" : "false");
    });
  }

  _onBoardPointerDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest(".anno-badge")) return;

    const pt = this._clientToSvg(e.clientX, e.clientY);
    this._drawing = true;
    this._activePointerId = e.pointerId;
    this._userPoints = [pt];
    this._userPathD = smoothUserStroke(this._userPoints);
    this._renderUserInk(false);
    this._setStatus("正在圈选区域…", true);
    try {
      this._svg.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
  }

  _onBoardPointerMove(e) {
    const pt = this._clientToSvg(e.clientX, e.clientY);
    if (!this._drawing) {
      if (e.pointerType === "mouse") {
        this._highlightZoneAt(pt);
      }
      return;
    }
    if (e.pointerId !== this._activePointerId) return;

    const last = this._userPoints[this._userPoints.length - 1];
    const dist = Math.hypot(pt.x - last.x, pt.y - last.y);
    if (dist >= 4.5) {
      this._userPoints.push(pt);
      this._userPathD = smoothUserStroke(this._userPoints);
      this._renderUserInk(false);
    }
  }

  _onBoardPointerUp(e) {
    if (!this._drawing || e.pointerId !== this._activePointerId) return;
    this._drawing = false;
    this._activePointerId = null;
    try {
      if (this._svg.hasPointerCapture(e.pointerId)) {
        this._svg.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const pts = this._userPoints;
    if (!pts.length) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const span = Math.hypot(maxX - minX, maxY - minY);
    const regionKey = this._matchRegionFromBounds({ minX, minY, maxX, maxY, span });

    if (span < 18) {
      // Quick tap on a wireframe region draws a neat hand-drawn user loop around it
      const reg = PRESETS[this._presetId].regions[regionKey];
      this._userPathD = buildSketchRect(reg.x + 6, reg.y + 5, reg.w - 12, reg.h - 10, Math.round(minX + minY)).stroke;
    } else {
      // Close the user's lasso softly toward its start point
      const closed = [...pts, { x: pts[0].x, y: pts[0].y }];
      this._userPathD = smoothUserStroke(closed);
    }

    this._isCleared = false;
    this._activeQuestion = null;
    this._activeRegion = regionKey;
    this._pinnedId = null;
    this._hoveredId = null;
    this._renderUserInk(true);
    this._applyRegion(regionKey, true);
  }

  _onBoardPointerCancel(e) {
    if (!this._drawing || e.pointerId !== this._activePointerId) return;
    this._drawing = false;
    this._activePointerId = null;
    this._userPoints = [];
    this._userPathD = "";
    this._renderUserInk(false);
    this._setStatus("已取消圈选", false);
  }

  _matchRegionFromBounds({ minX, minY, maxX, maxY, span }) {
    const regions = PRESETS[this._presetId].regions;
    const keys = Object.keys(regions);
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;

    if (span < 18) {
      for (const k of keys) {
        if (!Object.hasOwn(regions, k)) continue;
        const r = regions[k];
        if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) {
          return k;
        }
      }
    }

    let bestKey = keys[0];
    let bestScore = -1;
    for (const k of keys) {
      if (!Object.hasOwn(regions, k)) continue;
      const r = regions[k];
      const ox = Math.max(0, Math.min(maxX, r.x + r.w) - Math.max(minX, r.x));
      const oy = Math.max(0, Math.min(maxY, r.y + r.h) - Math.max(minY, r.y));
      const overlap = ox * oy;
      if (overlap > bestScore) {
        bestScore = overlap;
        bestKey = k;
      }
    }

    if (bestScore <= 0) {
      let minDist = Infinity;
      for (const k of keys) {
        if (!Object.hasOwn(regions, k)) continue;
        const r = regions[k];
        const d = Math.hypot(cx - (r.x + r.w * 0.5), cy - (r.y + r.h * 0.5));
        if (d < minDist) {
          minDist = d;
          bestKey = k;
        }
      }
    }
    return bestKey;
  }

  _renderWireframe() {
    const preset = PRESETS[this._presetId];
    if (!preset) return;
    this._sketchPill.textContent = preset.name;
    this._wfLayer.innerHTML = renderWireframeMarkup(preset.id);
  }

  _renderCapsules() {
    const preset = PRESETS[this._presetId];
    if (!preset) return;
    this._capsulesEl.replaceChildren();
    preset.questions.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "capsule";
      btn.dataset.key = q.key;
      btn.setAttribute("aria-pressed", String(this._activeQuestion === q.key));

      const labelSpan = document.createElement("span");
      labelSpan.textContent = q.label;

      const kbdSpan = document.createElement("span");
      kbdSpan.className = "capsule-kbd";
      kbdSpan.textContent = String(idx + 1);

      btn.append(labelSpan, kbdSpan);
      this._capsulesEl.appendChild(btn);
    });
  }

  _renderUserInk(settled) {
    this._userLayer.replaceChildren();
    if (!this._userPathD) return;
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("class", "user-lasso-path");
    p.setAttribute("data-settled", settled ? "true" : "false");
    p.setAttribute("d", this._userPathD);
    this._userLayer.appendChild(p);
  }

  _applyQuestion(questionKey, animate) {
    const preset = PRESETS[this._presetId];
    if (!preset) return;
    const q = preset.questions.find((item) => item.key === questionKey) || preset.questions[0];
    this._activeQuestion = q.key;
    this._activeRegion = null;
    this._annotations = q.annotations;
    this._renderCapsules();
    this._setDrawHint("✎ 在画布随手圈选区块", false);
    this._renderAnnotations(q.annotations, animate, "preset", q.summary);
  }

  _applyRegion(regionKey, animate) {
    const preset = PRESETS[this._presetId];
    if (!preset || !Object.hasOwn(preset.regionFeedback, regionKey)) return;
    const fb = preset.regionFeedback[regionKey];
    const reg = preset.regions[regionKey];
    this._annotations = fb.annotations;
    this._renderCapsules();
    this._setDrawHint(`✎ 已圈选：${reg.label}`, true);
    this._renderAnnotations(fb.annotations, animate, "lasso", fb.summary);
  }

  _renderDiagCards(annotations) {
    this._diagGrid.replaceChildren();
    for (const item of annotations) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "diag-card";
      card.dataset.annoId = String(item.id);
      card.dataset.color = String(item.id);
      card.setAttribute("role", "listitem");
      card.setAttribute("aria-pressed", String(this._pinnedId === item.id));

      const head = document.createElement("div");
      head.className = "diag-head";

      const titleWrap = document.createElement("span");
      titleWrap.className = "diag-title-wrap";

      const num = document.createElement("span");
      num.className = "diag-num";
      num.textContent = String(item.id);
      num.setAttribute("aria-hidden", "true");

      const title = document.createElement("span");
      title.className = "diag-title";
      title.textContent = item.title;

      const tag = document.createElement("span");
      tag.className = "diag-tag";
      tag.textContent = item.tag;

      titleWrap.append(num, title);
      head.append(titleWrap, tag);

      const desc = document.createElement("p");
      desc.className = "diag-desc";
      desc.textContent = item.detail;

      card.append(head, desc);
      this._diagGrid.appendChild(card);
    }
  }

  _renderEmptyState() {
    this._diagGrid.replaceChildren();
    const box = document.createElement("div");
    box.className = "diag-empty";
    box.textContent = "在上方点阵白板中按住拖动圈选任意区块，或点击预设问题胶囊，查看 AI 逐笔手绘建议。";
    this._diagGrid.appendChild(box);
  }

  _renderAnnotations(annotations, animate, source, finalSummary) {
    this._cancelAnimations();
    const runId = this._animRun;
    this._aiLayer.replaceChildren();
    this._renderDiagCards(annotations);

    const strokeEntries = [];

    for (const item of annotations) {
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "anno-group");
      g.dataset.annoId = String(item.id);
      g.dataset.color = String(item.id);
      g.dataset.drawn = "false";
      g.dataset.highlighted = "false";
      g.dataset.dimmed = "false";

      // Optional dashed ghost target box (e.g. mobile reflow slot)
      if (item.ghost) {
        const ghost = document.createElementNS(SVG_NS, "rect");
        ghost.setAttribute("class", "anno-ghost");
        ghost.setAttribute("x", String(item.ghost.x));
        ghost.setAttribute("y", String(item.ghost.y));
        ghost.setAttribute("width", String(item.ghost.w));
        ghost.setAttribute("height", String(item.ghost.h));
        ghost.setAttribute("rx", "7");
        g.appendChild(ghost);
      }

      const geom = item.shape === "oval"
        ? buildSketchOval(item.box.x, item.box.y, item.box.w, item.box.h, item.seed)
        : buildSketchRect(item.box.x, item.box.y, item.box.w, item.box.h, item.seed);

      const wash = document.createElementNS(SVG_NS, "path");
      wash.setAttribute("class", "anno-wash");
      wash.setAttribute("d", geom.fill);
      g.appendChild(wash);

      const mainStroke = document.createElementNS(SVG_NS, "path");
      mainStroke.setAttribute("class", "anno-stroke");
      mainStroke.setAttribute("d", geom.stroke);
      g.appendChild(mainStroke);

      const arrowGeom = buildSketchArrow(
        item.arrow.x1, item.arrow.y1,
        item.arrow.cx, item.arrow.cy,
        item.arrow.x2, item.arrow.y2,
        item.seed + 19
      );

      const shaft = document.createElementNS(SVG_NS, "path");
      shaft.setAttribute("class", "anno-arrow-shaft");
      shaft.setAttribute("d", arrowGeom.shaft);
      g.appendChild(shaft);

      const head = document.createElementNS(SVG_NS, "path");
      head.setAttribute("class", "anno-arrow-head");
      head.setAttribute("d", arrowGeom.head);
      g.appendChild(head);

      // Interactive numbered badge ① ② ③
      const badgeG = document.createElementNS(SVG_NS, "g");
      badgeG.setAttribute("class", "anno-badge");
      badgeG.dataset.annoId = String(item.id);
      badgeG.setAttribute("role", "button");
      badgeG.setAttribute("tabindex", "0");
      badgeG.setAttribute("aria-pressed", "false");
      badgeG.setAttribute("aria-label", `${CIRCLED_NUMS[item.id - 1] || item.id} ${item.title}：${item.detail}`);

      const halo = document.createElementNS(SVG_NS, "circle");
      halo.setAttribute("class", "badge-halo");
      halo.setAttribute("cx", String(item.badge.x));
      halo.setAttribute("cy", String(item.badge.y));
      halo.setAttribute("r", "12.5");

      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("class", "badge-circle");
      circle.setAttribute("cx", String(item.badge.x));
      circle.setAttribute("cy", String(item.badge.y));
      circle.setAttribute("r", "10.5");

      const txt = document.createElementNS(SVG_NS, "text");
      txt.setAttribute("class", "badge-text");
      txt.setAttribute("x", String(item.badge.x));
      txt.setAttribute("y", String(item.badge.y));
      txt.textContent = String(item.id);

      badgeG.append(halo, circle, txt);
      g.appendChild(badgeG);
      this._aiLayer.appendChild(g);

      strokeEntries.push({ item, g, mainStroke, shaft, head });
    }

    const doneText = finalSummary || `已标出 ${annotations.length} 处建议`;

    if (!animate || this._isReducedMotion()) {
      this._revealAllAnnotationsInstant(doneText);
      this._emitAnnotate(source, annotations);
      return;
    }

    // Prepare dash lengths so strokes start hidden and draw progressively
    const prepared = strokeEntries.map((entry) => {
      const mLen = this._safePathLength(entry.mainStroke);
      const sLen = this._safePathLength(entry.shaft);
      const hLen = this._safePathLength(entry.head);
      for (const [el, len] of [[entry.mainStroke, mLen], [entry.shaft, sLen], [entry.head, hLen]]) {
        el.style.strokeDasharray = `${len} ${len + 2}`;
        el.style.strokeDashoffset = `${len}`;
      }
      return { ...entry, mLen, sLen, hLen };
    });

    this._setStatus(`AI 正在落笔 1/${prepared.length}…`, true);
    this._animateEntriesSequentially(prepared, 0, runId, source, doneText);
  }

  _safePathLength(pathEl) {
    try {
      const len = pathEl.getTotalLength();
      return Number.isFinite(len) && len > 1 ? len : 160;
    } catch {
      return 160;
    }
  }

  _revealAllAnnotationsInstant(summaryText) {
    this._hidePen();
    this._aiLayer.querySelectorAll(".anno-group").forEach((g) => {
      g.dataset.drawn = "true";
      g.querySelectorAll(".anno-stroke, .anno-arrow-shaft, .anno-arrow-head").forEach((p) => {
        p.style.strokeDasharray = "";
        p.style.strokeDashoffset = "0";
      });
    });
    if (summaryText) {
      this._setStatus(summaryText, false);
      this._announce(summaryText);
    }
    this._syncHighlightState();
  }

  _animateEntriesSequentially(entries, idx, runId, source, doneText) {
    if (runId !== this._animRun || !this.isConnected) return;
    if (idx >= entries.length) {
      this._hidePen();
      this._setStatus(doneText, false);
      this._announce(`${doneText}。可悬停或点击编号 ① ② ③ 查看详细诊断。`);
      this._emitAnnotate(source, entries.map((e) => e.item));
      return;
    }

    const entry = entries[idx];
    this._setStatus(`AI 正在落笔 ${idx + 1}/${entries.length}…`, true);

    const durMain = 260;
    const durShaft = 160;
    const durHead = 75;
    const totalDur = durMain + durShaft + durHead;
    const startTime = performance.now();

    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    const step = (now) => {
      if (runId !== this._animRun || !this.isConnected) return;
      const elapsed = now - startTime;

      if (elapsed < durMain) {
        const p = easeOut(Math.max(0, Math.min(1, elapsed / durMain)));
        entry.mainStroke.style.strokeDashoffset = String(entry.mLen * (1 - p));
        this._movePenToPath(entry.mainStroke, entry.mLen * p);
      } else if (elapsed < durMain + durShaft) {
        entry.mainStroke.style.strokeDashoffset = "0";
        const p = easeOut(Math.max(0, Math.min(1, (elapsed - durMain) / durShaft)));
        entry.shaft.style.strokeDashoffset = String(entry.sLen * (1 - p));
        this._movePenToPath(entry.shaft, entry.sLen * p);
      } else if (elapsed < totalDur) {
        entry.mainStroke.style.strokeDashoffset = "0";
        entry.shaft.style.strokeDashoffset = "0";
        const p = easeOut(Math.max(0, Math.min(1, (elapsed - durMain - durShaft) / durHead)));
        entry.head.style.strokeDashoffset = String(entry.hLen * (1 - p));
        this._movePenToPath(entry.head, entry.hLen * p);
      } else {
        entry.mainStroke.style.strokeDashoffset = "0";
        entry.shaft.style.strokeDashoffset = "0";
        entry.head.style.strokeDashoffset = "0";
        entry.g.dataset.drawn = "true";
        this._rafId = 0;

        this.dispatchEvent(new CustomEvent("dp-stroke", {
          bubbles: true,
          composed: true,
          detail: { id: entry.item.id, index: idx, total: entries.length },
        }));

        this._setTimer(() => {
          this._animateEntriesSequentially(entries, idx + 1, runId, source, doneText);
        }, 110);
        return;
      }

      this._rafId = requestAnimationFrame(step);
    };

    this._rafId = requestAnimationFrame(step);
  }

  _movePenToPath(pathEl, dist) {
    if (!this._penEl) return;
    try {
      const pt = pathEl.getPointAtLength(dist);
      this._penEl.setAttribute("transform", `translate(${fmt(pt.x)}, ${fmt(pt.y)})`);
      this._penEl.setAttribute("data-visible", "true");
    } catch {
      this._hidePen();
    }
  }

  _hidePen() {
    if (this._penEl) {
      this._penEl.setAttribute("data-visible", "false");
    }
  }

  _togglePin(id) {
    this._pinnedId = this._pinnedId === id ? null : id;
    this._syncHighlightState();
    const item = this._annotations.find((a) => a.id === id);
    if (item) {
      this._announce(
        this._pinnedId === id
          ? `已锁定 ${CIRCLED_NUMS[id - 1] || id} ${item.title}：${item.detail}`
          : "已取消锁定，恢复显示全部标注。"
      );
      this.dispatchEvent(new CustomEvent("dp-focus", {
        bubbles: true,
        composed: true,
        detail: { id, pinned: this._pinnedId === id, title: item.title },
      }));
    }
  }

  _syncHighlightState() {
    const activeId = this._hoveredId !== null ? this._hoveredId : this._pinnedId;

    this._aiLayer.querySelectorAll(".anno-group").forEach((g) => {
      const id = Number(g.dataset.annoId);
      const isHit = activeId === id;
      const isDim = activeId !== null && activeId !== id;
      g.dataset.highlighted = isHit ? "true" : "false";
      g.dataset.dimmed = isDim ? "true" : "false";
      const badge = g.querySelector(".anno-badge");
      if (badge) {
        badge.setAttribute("aria-pressed", String(this._pinnedId === id));
      }
    });

    this._diagGrid.querySelectorAll(".diag-card").forEach((card) => {
      const id = Number(card.dataset.annoId);
      const isHit = activeId === id;
      const isDim = activeId !== null && activeId !== id;
      card.dataset.highlighted = isHit ? "true" : "false";
      card.dataset.dimmed = isDim ? "true" : "false";
      card.setAttribute("aria-pressed", String(this._pinnedId === id));
    });
  }

  _setStatus(text, isDrawing) {
    if (this._statusText) this._statusText.textContent = text;
    if (this._statusPill) this._statusPill.setAttribute("data-drawing", isDrawing ? "true" : "false");
  }

  _setDrawHint(text, active) {
    if (this._drawHintEl) {
      this._drawHintEl.textContent = text;
      this._drawHintEl.setAttribute("data-active", active ? "true" : "false");
    }
  }

  _announce(text) {
    if (this._liveEl) this._liveEl.textContent = text;
  }

  _emitAnnotate(source, annotations) {
    this.dispatchEvent(new CustomEvent("dp-annotate", {
      bubbles: true,
      composed: true,
      detail: {
        source,
        preset: this._presetId,
        topic: this._activeRegion || this._activeQuestion,
        count: annotations.length,
      },
    }));
  }
}

if (!customElements.get("dp-agent-draw-annotate")) {
  customElements.define("dp-agent-draw-annotate", DpAgentDrawAnnotate);
}
