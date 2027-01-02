// dp-time-loupe-memory.js — 零依赖原生自定义组件（时间刻度回忆镜）
// 上方为带光学圆镜聚焦视口的风物回忆卡片（纯原创 SVG 风物插画、经纬/年份档案水印与指针微视差），
// 下方为可横向拖动、滚轮、悬停探查与方向键拨动的精密时间刻度放大镜（Loupe）：
// 划过刻度时近处刻度按高斯曲线 exp(-d² / 2σ²) 平滑拉长加亮，并实时联动切换对应年份与城市的回忆，
// 支持「时间轴 / 地点簇」双维过滤；静止后自动停止动画循环零耗电。
//
// 属性：
//   mode:           "time" | "place"（默认 "time"）
//   cluster:        "all" | "bay" | "town" | "valley" | "plain"（默认 "all"）
//   value:          当前回忆索引（默认 4）
//   spread:         高斯放大曲线宽度 σ（2.0–7.5，默认 4.2）
//   theme:          "light" | "dark"（默认 "light"）
//   reduced-motion: 减弱动效
//
// 方法：select(index)、setMode(mode)、setCluster(cluster)、replay()
// 事件：
//   dp-scrub   detail: { index, item, mode, cluster }
//   dp-change  detail: { index, item, mode, cluster }
//   dp-filter  detail: { mode, cluster, count }

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const TICK_COUNT = 49;

const CLUSTERS = {
  all: { key: "all", label: "全部足迹", dot: "#2558e8" },
  bay: { key: "bay", label: "海湾", dot: "#1e78b4" },
  town: { key: "town", label: "古城", dot: "#b86b2b" },
  valley: { key: "valley", label: "山谷", dot: "#2e8462" },
  plain: { key: "plain", label: "原野", dot: "#a6573b" },
};

const CLUSTER_ORDER = ["all", "bay", "town", "valley", "plain"];

const DEFAULT_MEMORIES = [
  {
    id: "m-2016-qingdao",
    year: "2016",
    month: "08月",
    city: "青岛 · 小麦岛",
    shortCity: "青岛",
    coords: "36°03'N · 120°25'E",
    cluster: "bay",
    title: "退潮后的礁石栈道",
    note: "咸风卷过防波堤，灯塔在薄雾尽头亮起第一束暖光。",
    scene: "lighthouse",
    tone: "#2d6ea3",
    palette: ["#1e4369", "#5c92b8", "#e8c492", "#162d47"],
  },
  {
    id: "m-2017-suzhou",
    year: "2017",
    month: "11月",
    city: "苏州 · 平江路",
    shortCity: "苏州",
    coords: "31°19'N · 120°38'E",
    cluster: "town",
    title: "青瓦细雨与石拱桥",
    note: "乌篷船划开水面涟漪，白墙屋檐滴落一串银珠。",
    scene: "bridge",
    tone: "#5d7285",
    palette: ["#3a4b5c", "#8fa3b0", "#d9d4c7", "#232f3b"],
  },
  {
    id: "m-2018-mogan",
    year: "2018",
    month: "05月",
    city: "莫干山 · 翠竹岭",
    shortCity: "莫干山",
    coords: "30°36'N · 119°51'E",
    cluster: "valley",
    title: "骤雨初歇的竹海雾廊",
    note: "山岚从林梢漫过石阶，空气里浮着清冽松针气。",
    scene: "bamboo",
    tone: "#2e7a5a",
    palette: ["#1c4738", "#4d8a6f", "#cfe3d4", "#122e24"],
  },
  {
    id: "m-2019-dunhuang",
    year: "2019",
    month: "09月",
    city: "敦煌 · 鸣沙脊",
    shortCity: "敦煌",
    coords: "40°05'N · 94°40'E",
    cluster: "plain",
    title: "风蚀沙丘上的月牙泉",
    note: "晚霞把沙脊染成琥珀，驼铃声消散在干爽暮风里。",
    scene: "dunes",
    tone: "#c26c34",
    palette: ["#6b3522", "#d4844c", "#f3cfa1", "#3e1f16"],
  },
  {
    id: "m-2020-xiamen",
    year: "2020",
    month: "04月",
    city: "厦门 · 沙坡尾",
    shortCity: "厦门",
    coords: "24°26'N · 118°05'E",
    cluster: "bay",
    title: "避风坞里的木船桅杆",
    note: "老码头浮标随浪轻晃，晚潮映出橙红天际线。",
    scene: "harbor",
    tone: "#c96944",
    palette: ["#2c3e59", "#c97455", "#f2c38f", "#1a2638"],
  },
  {
    id: "m-2021-dali",
    year: "2021",
    month: "10月",
    city: "大理 · 喜洲巷",
    shortCity: "大理",
    coords: "25°51'N · 100°08'E",
    cluster: "town",
    title: "稻浪边上的白族照壁",
    note: "风吹过金色稻田，苍山云帽低垂在飞檐正上方。",
    scene: "courtyard",
    tone: "#b38436",
    palette: ["#395c78", "#89abc4", "#e3c57b", "#293c4d"],
  },
  {
    id: "m-2022-hulunbuir",
    year: "2022",
    month: "07月",
    city: "呼伦贝尔 · 莫日格勒",
    shortCity: "呼伦贝尔",
    coords: "49°28'N · 119°42'E",
    cluster: "plain",
    title: "九曲河湾与积云低影",
    note: "银色曲水绕过青草坡，云影在原野上缓慢推移。",
    scene: "riverbend",
    tone: "#458759",
    palette: ["#3a6d9c", "#83b8d9", "#72a66d", "#2c5439"],
  },
  {
    id: "m-2023-changbai",
    year: "2023",
    month: "02月",
    city: "长白山 · 林海雪径",
    shortCity: "长白山",
    coords: "42°01'N · 128°03'E",
    cluster: "valley",
    title: "静雪覆盖的冷杉谷地",
    note: "脚下新雪发出清脆声响，远峰方向飘来薄霜云烟。",
    scene: "snowpine",
    tone: "#52789c",
    palette: ["#304c69", "#7e9fba", "#e6eef5", "#1c2d40"],
  },
  {
    id: "m-2024-zhoushan",
    year: "2024",
    month: "06月",
    city: "舟山 · 枸杞岛",
    shortCity: "舟山",
    coords: "30°43'N · 122°46'E",
    cluster: "bay",
    title: "悬崖公路与蓝海浮筏",
    note: "盘山路转过岬角，整片蔚蓝海域在眼前豁然展开。",
    scene: "cliffsea",
    tone: "#20729e",
    palette: ["#154c73", "#3891b8", "#b9dfed", "#0f314a"],
  },
  {
    id: "m-2024-quanzhou",
    year: "2024",
    month: "11月",
    city: "泉州 · 西街钟楼",
    shortCity: "泉州",
    coords: "24°54'N · 118°35'E",
    cluster: "town",
    title: "红砖骑楼与东西双塔",
    note: "午后斜阳穿过燕尾脊，老街飘来温热茶香与古乐。",
    scene: "pagoda",
    tone: "#b3553b",
    palette: ["#572c27", "#b86246", "#f0c999", "#361a18"],
  },
  {
    id: "m-2025-linzhi",
    year: "2025",
    month: "04月",
    city: "林芝 · 雅江峡谷",
    shortCity: "林芝",
    coords: "29°38'N · 94°21'E",
    cluster: "valley",
    title: "雪峰脚下的春桃河岸",
    note: "冰川融水奔涌成碧玉色，野桃枝桠在风里轻颤。",
    scene: "canyon",
    tone: "#3c8c7e",
    palette: ["#275463", "#5ba39b", "#f0c7cf", "#1b3640"],
  },
  {
    id: "m-2026-hemu",
    year: "2026",
    month: "01月",
    city: "阿勒泰 · 禾木木屋",
    shortCity: "阿勒泰",
    coords: "48°34'N · 87°26'E",
    cluster: "plain",
    title: "晨炊升起的桦林冬村",
    note: "松木小屋亮起琥珀窗灯，炊烟笔直融入淡蓝霜空。",
    scene: "cabin",
    tone: "#5c6f8c",
    palette: ["#24334a", "#6580a3", "#f0bc75", "#172130"],
  },
];

const DEFAULT_PALETTE = ["#1e4369", "#5c92b8", "#e8c492", "#162d47"];
const SAFE_HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function sanitizeHex(val, fallback) {
  return typeof val === "string" && SAFE_HEX_RE.test(val.trim()) ? val.trim() : fallback;
}

function sanitizePalette(palette) {
  if (!Array.isArray(palette) || palette.length < 4) return DEFAULT_PALETTE.slice();
  return [
    sanitizeHex(palette[0], DEFAULT_PALETTE[0]),
    sanitizeHex(palette[1], DEFAULT_PALETTE[1]),
    sanitizeHex(palette[2], DEFAULT_PALETTE[2]),
    sanitizeHex(palette[3], DEFAULT_PALETTE[3]),
  ];
}

// 纯原创 SVG 风物插画库（每幅严格独立绘制，支持动态色板与独立渐变 ID 前缀注入）
const SCENES = {
  lighthouse(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="62%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
        <linearGradient id="${px}beam" x1="0" y1="0.5" x2="1" y2="0.4">
          <stop offset="0%" stop-color="#fff4d2" stop-opacity="0.72"/><stop offset="100%" stop-color="#fff4d2" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <circle cx="348" cy="84" r="24" fill="${p[2]}" opacity="0.82"/>
      <polygon points="244,96 472,48 472,126" fill="url(#${px}beam)"/>
      <path d="M0 176 Q120 166 240 176 T480 174 L480 280 L0 280 Z" fill="${p[3]}" opacity="0.88"/>
      <path d="M0 198 Q90 190 190 199 T390 197 T480 202" fill="none" stroke="${p[2]}" stroke-width="1.4" opacity="0.45"/>
      <path d="M40 226 Q150 218 265 227 T460 224" fill="none" stroke="${p[2]}" stroke-width="1.1" opacity="0.32"/>
      <path d="M168 184 L208 156 L278 158 L314 186 Z" fill="${p[3]}"/>
      <path d="M229 162 L235 96 L249 96 L255 162 Z" fill="#f5f0e6"/>
      <rect x="232" y="114" width="20" height="10" fill="#c9523b" opacity="0.88"/>
      <rect x="231" y="138" width="22" height="10" fill="#c9523b" opacity="0.88"/>
      <rect x="234" y="88" width="16" height="9" rx="1" fill="#fff3c4"/>
      <polygon points="232,88 242,76 252,88" fill="${p[3]}"/>
      <path d="M76 173 L92 152 L98 173 Z" fill="#f7f4ec" opacity="0.72"/>
      <path d="M352 175 L364 160 L369 175 Z" fill="#f7f4ec" opacity="0.56"/>
    `;
  },
  bridge(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <path d="M0 156 L58 122 L116 146 L116 200 L0 200 Z" fill="#ede9df" opacity="0.9"/>
      <path d="M-8 156 L58 118 L122 146 L116 151 L58 126 L0 160 Z" fill="${p[3]}"/>
      <path d="M364 148 L422 114 L480 144 L480 200 L364 200 Z" fill="#e8e3d8" opacity="0.88"/>
      <path d="M358 148 L422 110 L488 144 L480 150 L422 119 L364 152 Z" fill="${p[3]}"/>
      <rect x="0" y="182" width="480" height="98" fill="${p[0]}" opacity="0.82"/>
      <path d="M98 186 Q240 108 382 186 L382 204 L318 204 A78 62 0 0 0 162 204 L98 204 Z" fill="${p[3]}"/>
      <path d="M168 204 A72 52 0 0 1 312 204" fill="none" stroke="${p[2]}" stroke-width="2" opacity="0.55"/>
      <ellipse cx="240" cy="226" rx="68" ry="18" fill="${p[2]}" opacity="0.22"/>
      <path d="M196 226 Q240 218 284 226 Q240 233 196 226 Z" fill="${p[3]}" opacity="0.92"/>
      <path d="M222 222 Q240 212 258 222 Z" fill="#6b5c4c"/>
      <g stroke="#ffffff" stroke-opacity="0.26" stroke-width="1">
        <line x1="88" y1="36" x2="78" y2="72"/><line x1="164" y1="22" x2="154" y2="62"/>
        <line x1="256" y1="42" x2="246" y2="82"/><line x1="334" y1="28" x2="324" y2="66"/>
        <line x1="406" y1="54" x2="396" y2="92"/>
      </g>
    `;
  },
  bamboo(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="55%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <path d="M0 170 Q110 112 220 156 T480 132 L480 280 L0 280 Z" fill="${p[1]}" opacity="0.55"/>
      <path d="M0 206 Q145 148 280 192 T480 174 L480 280 L0 280 Z" fill="${p[0]}" opacity="0.72"/>
      <ellipse cx="240" cy="186" rx="230" ry="26" fill="${p[2]}" opacity="0.48"/>
      <g stroke="${p[3]}" stroke-linecap="round">
        <line x1="92" y1="280" x2="104" y2="28" stroke-width="6"/>
        <line x1="142" y1="280" x2="132" y2="54" stroke-width="4.5" opacity="0.82"/>
        <line x1="242" y1="280" x2="248" y2="18" stroke-width="7"/>
        <line x1="338" y1="280" x2="326" y2="42" stroke-width="5.5" opacity="0.88"/>
        <line x1="392" y1="280" x2="404" y2="66" stroke-width="4" opacity="0.75"/>
      </g>
      <g fill="${p[3]}" opacity="0.9">
        <ellipse cx="268" cy="76" rx="22" ry="5" transform="rotate(-18 268 76)"/>
        <ellipse cx="220" cy="108" rx="20" ry="4.5" transform="rotate(20 220 108)"/>
        <ellipse cx="122" cy="96" rx="18" ry="4" transform="rotate(-14 122 96)"/>
        <ellipse cx="352" cy="112" rx="21" ry="4.5" transform="rotate(16 352 112)"/>
        <ellipse cx="272" cy="146" rx="19" ry="4.5" transform="rotate(-24 272 146)"/>
      </g>
    `;
  },
  dunes(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="56%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <circle cx="242" cy="114" r="34" fill="${p[2]}" opacity="0.85"/>
      <path d="M0 176 Q116 122 232 164 T480 144 L480 280 L0 280 Z" fill="#c77944"/>
      <path d="M0 202 Q158 148 286 196 T480 182 L480 280 L0 280 Z" fill="${p[0]}" opacity="0.88"/>
      <path d="M180 218 Q242 204 304 218 Q246 238 180 218 Z" fill="#3a7a8c" opacity="0.92"/>
      <path d="M196 218 Q242 211 286 218" fill="none" stroke="#d8f0f5" stroke-width="1.4" opacity="0.65"/>
      <path d="M0 236 Q132 198 264 244 T480 228 L480 280 L0 280 Z" fill="${p[3]}"/>
      <circle cx="152" cy="64" r="2.2" fill="#fff5df" opacity="0.8"/>
    `;
  },
  harbor(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="60%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <circle cx="242" cy="136" r="28" fill="${p[2]}" opacity="0.88"/>
      <rect x="0" y="168" width="480" height="112" fill="${p[3]}" opacity="0.9"/>
      <rect x="196" y="178" width="92" height="3" rx="1.5" fill="${p[2]}" opacity="0.58"/>
      <rect x="212" y="192" width="60" height="2.5" rx="1" fill="${p[2]}" opacity="0.42"/>
      <rect x="224" y="206" width="36" height="2" rx="1" fill="${p[2]}" opacity="0.28"/>
      <path d="M98 188 L178 188 L166 206 L112 206 Z" fill="#182230"/>
      <line x1="138" y1="188" x2="138" y2="112" stroke="#182230" stroke-width="3"/>
      <line x1="138" y1="126" x2="164" y2="170" stroke="#182230" stroke-width="1.4" opacity="0.72"/>
      <path d="M294 196 L388 196 L376 214 L308 214 Z" fill="#121b26"/>
      <line x1="340" y1="196" x2="340" y2="104" stroke="#121b26" stroke-width="3.2"/>
      <line x1="340" y1="120" x2="308" y2="176" stroke="#121b26" stroke-width="1.4" opacity="0.72"/>
      <rect x="318" y="178" width="22" height="18" rx="2" fill="#e6b078" opacity="0.85"/>
    `;
  },
  courtyard(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="65%" stop-color="${p[1]}"/><stop offset="100%" stop-color="#e9edf0"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <path d="M0 148 L96 92 L182 126 L264 78 L368 122 L480 86 L480 200 L0 200 Z" fill="${p[3]}" opacity="0.74"/>
      <ellipse cx="256" cy="96" rx="92" ry="13" fill="#ffffff" opacity="0.68"/>
      <rect x="0" y="182" width="480" height="98" fill="${p[2]}"/>
      <path d="M0 206 Q120 194 240 206 T480 204" fill="none" stroke="#b38834" stroke-width="2" opacity="0.55"/>
      <path d="M0 232 Q120 220 240 232 T480 230" fill="none" stroke="#9e7426" stroke-width="2" opacity="0.48"/>
      <rect x="176" y="128" width="128" height="72" fill="#f7f5ef"/>
      <path d="M162 132 Q240 104 318 132 L308 138 Q240 116 172 138 Z" fill="${p[3]}"/>
      <rect x="218" y="152" width="44" height="48" rx="22" fill="${p[0]}" opacity="0.22"/>
      <rect x="190" y="148" width="16" height="24" rx="2" fill="${p[3]}" opacity="0.55"/>
      <rect x="274" y="148" width="16" height="24" rx="2" fill="${p[3]}" opacity="0.55"/>
    `;
  },
  riverbend(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="100%" stop-color="${p[1]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <g fill="#ffffff" opacity="0.82">
        <ellipse cx="148" cy="76" rx="48" ry="16"/><ellipse cx="176" cy="68" rx="28" ry="14"/>
        <ellipse cx="336" cy="64" rx="56" ry="18"/><ellipse cx="364" cy="56" rx="30" ry="14"/>
      </g>
      <path d="M0 144 Q130 124 256 140 T480 132 L480 280 L0 280 Z" fill="${p[2]}"/>
      <path d="M0 186 Q142 162 276 184 T480 172 L480 280 L0 280 Z" fill="${p[3]}" opacity="0.72"/>
      <path d="M214 140 C276 156, 152 174, 248 196 C334 216, 148 242, 232 280" fill="none" stroke="#d5eef7" stroke-width="22" stroke-linecap="round" opacity="0.92"/>
      <path d="M214 140 C276 156, 152 174, 248 196 C334 216, 148 242, 232 280" fill="none" stroke="#7fb9d6" stroke-width="11" stroke-linecap="round" opacity="0.75"/>
    `;
  },
  snowpine(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="68%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <circle cx="240" cy="94" r="24" fill="#ffffff" opacity="0.75"/>
      <path d="M0 178 Q128 142 246 168 T480 156 L480 280 L0 280 Z" fill="${p[2]}"/>
      <path d="M0 218 Q170 192 316 218 T480 208 L480 280 L0 280 Z" fill="#cddbe8"/>
      <g fill="${p[3]}">
        <polygon points="118,224 140,148 162,224"/>
        <polygon points="168,236 196,130 224,236"/>
        <polygon points="244,240 268,144 292,240"/>
        <polygon points="316,232 344,126 372,232"/>
      </g>
      <g fill="#ffffff" opacity="0.78">
        <polygon points="131,178 140,148 149,178"/>
        <polygon points="184,166 196,130 208,166"/>
        <polygon points="258,176 268,144 278,176"/>
        <polygon points="332,162 344,126 356,162"/>
        <circle cx="92" cy="72" r="2"/><circle cx="176" cy="54" r="2.2"/><circle cx="298" cy="64" r="1.8"/>
        <circle cx="372" cy="84" r="2.4"/><circle cx="212" cy="108" r="1.8"/>
      </g>
    `;
  },
  cliffsea(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <rect x="0" y="138" width="480" height="142" fill="${p[0]}"/>
      <path d="M180 166 L360 166 M198 184 L388 184 M222 204 L416 204" stroke="${p[2]}" stroke-width="1.3" stroke-dasharray="6 8" opacity="0.52"/>
      <path d="M0 112 L138 144 L218 228 L178 280 L0 280 Z" fill="#2c5c4b"/>
      <path d="M0 150 Q94 176 148 232 L134 242 Q80 188 0 166 Z" fill="#e6e2d5" opacity="0.9"/>
      <path d="M312 86 Q320 79 328 86 Q336 79 344 86" fill="none" stroke="${p[3]}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M358 106 Q364 101 370 106 Q376 101 382 106" fill="none" stroke="${p[3]}" stroke-width="1.5" stroke-linecap="round"/>
    `;
  },
  pagoda(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="58%" stop-color="${p[1]}"/><stop offset="100%" stop-color="${p[2]}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <circle cx="240" cy="116" r="34" fill="${p[2]}" opacity="0.88"/>
      <g fill="${p[3]}">
        <path d="M214 196 L224 102 L256 102 L266 196 Z"/>
        <path d="M196 176 Q240 164 284 176 L276 184 L204 184 Z"/>
        <path d="M202 148 Q240 136 278 148 L272 155 L208 155 Z"/>
        <path d="M210 120 Q240 108 270 120 L264 127 L216 127 Z"/>
        <polygon points="222,102 240,74 258,102"/>
        <rect x="0" y="196" width="480" height="84"/>
      </g>
      <g fill="${p[1]}" opacity="0.82">
        <path d="M52 280 L52 222 A24 24 0 0 1 100 222 L100 280 Z"/>
        <path d="M126 280 L126 222 A24 24 0 0 1 174 222 L174 280 Z"/>
        <path d="M306 280 L306 222 A24 24 0 0 1 354 222 L354 280 Z"/>
        <path d="M380 280 L380 222 A24 24 0 0 1 428 222 L428 280 Z"/>
      </g>
    `;
  },
  canyon(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="72%" stop-color="${p[1]}"/><stop offset="100%" stop-color="#e8f2f2"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <polygon points="108,184 240,56 372,184" fill="#edf4f7"/>
      <polygon points="240,56 290,148 240,126 196,154" fill="#d0e2eb"/>
      <path d="M0 156 L176 194 L144 280 L0 280 Z" fill="${p[3]}"/>
      <path d="M480 150 L304 194 L336 280 L480 280 Z" fill="${p[3]}" opacity="0.92"/>
      <path d="M174 194 L306 194 L344 280 L136 280 Z" fill="#46a39c"/>
      <g fill="${p[2]}" opacity="0.92">
        <circle cx="144" cy="196" r="14"/><circle cx="164" cy="204" r="11"/><circle cx="126" cy="208" r="10"/>
        <circle cx="336" cy="196" r="13"/><circle cx="318" cy="206" r="10"/>
      </g>
    `;
  },
  cabin(p, px) {
    return `
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p[0]}"/><stop offset="68%" stop-color="${p[1]}"/><stop offset="100%" stop-color="#d8e3f0"/>
        </linearGradient>
      </defs>
      <rect width="480" height="280" fill="url(#${px}sky)"/>
      <path d="M0 194 Q120 170 240 190 T480 178 L480 280 L0 280 Z" fill="#e6edf5"/>
      <path d="M254 114 Q264 90 256 66 Q248 48 260 32" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.58"/>
      <rect x="190" y="152" width="100" height="58" fill="#543c2c"/>
      <polygon points="174,154 240,104 306,154" fill="${p[3]}"/>
      <polygon points="184,150 240,108 296,150" fill="#f2f6fa" opacity="0.88"/>
      <rect x="210" y="168" width="22" height="20" rx="2" fill="${p[2]}"/>
      <rect x="248" y="168" width="22" height="20" rx="2" fill="${p[2]}"/>
      <g stroke="#dce3eb" stroke-width="4" stroke-linecap="round">
        <line x1="92" y1="242" x2="92" y2="122"/>
        <line x1="122" y1="234" x2="122" y2="136"/>
        <line x1="364" y1="238" x2="364" y2="126"/>
        <line x1="396" y1="246" x2="396" y2="138"/>
      </g>
    `;
  },
};

function renderSceneSvg(sceneKey, palette, idPrefix = "sc-") {
  const fn = Object.hasOwn(SCENES, sceneKey) ? SCENES[sceneKey] : SCENES.lighthouse;
  const safePalette = sanitizePalette(palette);
  const safePrefix = typeof idPrefix === "string" && /^[a-zA-Z0-9_-]+$/.test(idPrefix) ? idPrefix : "sc-";
  return `<svg viewBox="0 0 480 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${fn(safePalette, safePrefix)}</svg>`;
}

const STYLE = `
:host {
  display: block;
  width: 100%;
  max-width: 560px;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f4f3ef);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6f6e68);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --_radius: var(--dp-radius, 18px);
  --_shadow:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 8px 24px -8px rgba(23, 24, 26, 0.12);
  --_hud-bg: rgba(20, 22, 26, 0.56);
  --_hud-border: rgba(255, 255, 255, 0.22);
  --_tick-idle: color-mix(in srgb, var(--_ink) 22%, transparent);
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1a1b1f);
  --_surface-subtle: var(--dp-surface-subtle, #24262c);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #98999f);
  --_accent: var(--dp-accent, #6190ff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_shadow:
    0 1px 2px rgba(0, 0, 0, 0.36),
    0 14px 32px -10px rgba(0, 0, 0, 0.55);
  --_hud-bg: rgba(14, 15, 19, 0.68);
  --_hud-border: rgba(255, 255, 255, 0.18);
  --_tick-idle: color-mix(in srgb, var(--_ink) 24%, transparent);
}

* {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  user-select: none;
  -webkit-user-select: none;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.title-group {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.heading {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.counter {
  font-family: "Geist Mono", ui-monospace, SFMono-Regular, monospace;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

.mode-seg {
  position: relative;
  display: inline-grid;
  grid-template-columns: 1fr 1fr;
  padding: 3px;
  border-radius: calc(var(--_radius) - 6px);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  flex-shrink: 0;
}

.seg-pill {
  position: absolute;
  top: 3px;
  left: 3px;
  width: calc(50% - 3px);
  height: calc(100% - 6px);
  border-radius: calc(var(--_radius) - 9px);
  background: var(--_surface);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
  pointer-events: none;
}

.mode-seg[data-mode="place"] .seg-pill {
  transform: translateX(100%);
}

.seg-btn {
  position: relative;
  z-index: 1;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font: 500 12px/1 inherit;
  padding: 6px 11px;
  border-radius: calc(var(--_radius) - 9px);
  cursor: pointer;
  white-space: nowrap;
  transition: color 160ms ease-out;
}

.seg-btn[aria-selected="true"] {
  color: var(--_ink);
}

.seg-btn:focus-visible,
.cluster-chip:focus-visible,
.ruler-track:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 地点簇二级过滤抽屉 */
.cluster-drawer {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 240ms cubic-bezier(0.23, 1, 0.32, 1),
    opacity 180ms ease-out;
}

.cluster-drawer[data-open="true"] {
  grid-template-rows: 1fr;
  opacity: 1;
}

.cluster-drawer-inner {
  overflow: hidden;
  min-height: 0;
}

.cluster-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 2px;
}

.cluster-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--_line);
  background: var(--_surface-subtle);
  color: var(--_muted);
  font: 500 12px/1 inherit;
  padding: 6px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition:
    background-color 160ms ease-out,
    border-color 160ms ease-out,
    color 160ms ease-out,
    transform 120ms ease-out;
}

.cluster-chip:active {
  transform: scale(0.96);
}

.cluster-chip[aria-pressed="true"] {
  background: color-mix(in srgb, var(--_accent) 14%, var(--_surface));
  border-color: var(--_accent);
  color: var(--_ink);
}

.chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.chip-num {
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

/* 回忆视窗（含圆形光学聚焦镜） */
.viewport {
  position: relative;
  width: 100%;
  height: 244px;
  border-radius: calc(var(--_radius) - 4px);
  overflow: hidden;
  border: 1px solid var(--_line);
  background: #1d2430;
  isolation: isolate;
}

.scene-ambient {
  position: absolute;
  inset: -8px;
  filter: blur(2.4px) saturate(0.76) brightness(0.84);
  transform: scale(1.04);
  transition: opacity 220ms ease-out;
}

.scene-ambient svg,
.loupe-scene svg {
  width: 100%;
  height: 100%;
  display: block;
}

.vignette {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 50% 50%, transparent 32%, rgba(10, 12, 18, 0.44) 100%),
    linear-gradient(180deg, rgba(10, 12, 18, 0.34) 0%, transparent 32%, transparent 70%, rgba(10, 12, 18, 0.32) 100%);
  pointer-events: none;
}

/* 中央光学圆镜视野 */
.loupe-lens {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 168px;
  height: 168px;
  margin-left: -84px;
  margin-top: -84px;
  border-radius: 50%;
  overflow: hidden;
  box-shadow:
    0 0 0 1.5px rgba(255, 255, 255, 0.62),
    0 0 0 5px rgba(15, 18, 24, 0.24),
    0 14px 32px rgba(0, 0, 0, 0.34),
    inset 0 1px 1px rgba(255, 255, 255, 0.42);
  transform: translate3d(var(--lx, 0px), var(--ly, 0px), 0) scale(1);
  transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
  will-change: transform;
}

.viewport[data-switching="true"] .loupe-lens {
  transform: translate3d(var(--lx, 0px), var(--ly, 0px), 0) scale(0.96);
}

.loupe-scene {
  position: absolute;
  width: 480px;
  height: 244px;
  left: 50%;
  top: 50%;
  margin-left: -240px;
  margin-top: -122px;
  transform: translate3d(var(--sx, 0px), var(--sy, 0px), 0) scale(1.12);
  transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1), opacity 180ms ease-out;
  will-change: transform, opacity;
}

.loupe-reticle-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.loupe-glare {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0.05) 36%, transparent 62%);
  pointer-events: none;
}

.loupe-mag {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(14, 16, 20, 0.54);
  color: rgba(255, 255, 255, 0.9);
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 10px;
  line-height: 1.2;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
}

/* 四角经纬/年份光学水印 */
.hud-top {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}

.hud-year-box {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 10px;
  background: var(--_hud-bg);
  border: 1px solid var(--_hud-border);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #ffffff;
}

.hud-year {
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 17px;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.hud-month {
  font-size: 11px;
  opacity: 0.8;
  font-variant-numeric: tabular-nums;
}

.hud-coords {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 10px;
  background: var(--_hud-bg);
  border: 1px solid var(--_hud-border);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: rgba(255, 255, 255, 0.92);
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 11px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.hud-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--_accent);
  flex-shrink: 0;
}

/* 回忆纪事文字区 */
.caption {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 2px 2px 0;
}

.caption-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.caption-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}

.place-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--_accent);
}

.sep-dot {
  color: var(--_muted);
  opacity: 0.55;
  font-size: 12px;
}

.mem-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--_ink);
  letter-spacing: -0.01em;
}

.cluster-tag {
  flex-shrink: 0;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
  font-size: 11px;
  font-weight: 500;
}

.mem-note {
  margin: 0;
  font-size: 13px;
  line-height: 1.48;
  color: var(--_muted);
}

/* 下方精密时间刻度放大镜（Time Loupe Ruler） */
.ruler-deck {
  position: relative;
  border-radius: calc(var(--_radius) - 4px);
  background: var(--_surface-subtle);
  border: 1px solid var(--_line);
  padding: 35px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.loupe-readout {
  position: absolute;
  top: 7px;
  left: 14px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  color: var(--_ink);
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  will-change: transform;
}

.ruler-track {
  position: relative;
  width: 100%;
  height: 54px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 4px 2px 10px;
  cursor: ew-resize;
  touch-action: pan-y;
  border-radius: 8px;
}

.ruler-track[data-dragging="true"] {
  cursor: grabbing;
}

.tick-col {
  position: relative;
  width: 2px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  pointer-events: none;
}

.tick-bar {
  width: 2px;
  height: 12px;
  border-radius: 999px;
  background: var(--_tick-idle);
  transform-origin: center bottom;
  will-change: transform, background-color;
}

.tick-anchor-dot {
  position: absolute;
  bottom: -7px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--_muted);
  opacity: 0.48;
  transition: transform 160ms ease-out, background-color 160ms ease-out, opacity 160ms ease-out;
}

.tick-col[data-active-anchor="true"] .tick-anchor-dot {
  background: var(--_accent);
  opacity: 1;
  transform: scale(1.35);
}

.loupe-needle {
  position: absolute;
  top: 2px;
  bottom: 6px;
  left: 0;
  width: 2px;
  margin-left: -1px;
  border-radius: 999px;
  background: var(--_accent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--_accent) 55%, transparent);
  pointer-events: none;
  will-change: transform;
}

.loupe-needle::before {
  content: "";
  position: absolute;
  top: -3px;
  left: 50%;
  width: 6px;
  height: 6px;
  margin-left: -3px;
  border-radius: 50%;
  background: var(--_accent);
}

.ruler-axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

.axis-hint {
  font-family: inherit;
  font-size: 11px;
  opacity: 0.78;
  text-align: center;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--_ink);
  }
  .cluster-chip:hover {
    border-color: color-mix(in srgb, var(--_accent) 50%, var(--_line));
    color: var(--_ink);
  }
}

@media (max-width: 420px) {
  .shell {
    padding: 12px;
    gap: 10px;
  }
  .viewport {
    height: 212px;
  }
  .loupe-lens {
    width: 138px;
    height: 138px;
    margin-left: -69px;
    margin-top: -69px;
  }
  .loupe-mag {
    font-size: 9px;
    padding: 2px 6px;
    bottom: 8px;
  }
  .loupe-scene {
    height: 212px;
    margin-top: -106px;
  }
  .hud-year {
    font-size: 15px;
  }
  .hud-coords {
    font-size: 10px;
    padding: 5px 7px;
  }
  .axis-hint {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .seg-pill,
  .cluster-drawer,
  .loupe-lens,
  .loupe-scene,
  .scene-ambient,
  .cluster-chip {
    transition-duration: 0.01ms !important;
  }
}

:host([reduced-motion]) .seg-pill,
:host([reduced-motion]) .cluster-drawer,
:host([reduced-motion]) .loupe-lens,
:host([reduced-motion]) .loupe-scene,
:host([reduced-motion]) .scene-ambient,
:host([reduced-motion]) .cluster-chip {
  transition-duration: 0.01ms !important;
}
`;

export class DpTimeLoupeMemory extends HTMLElement {
  static observedAttributes = ["mode", "cluster", "value", "spread", "theme", "reduced-motion"];

  constructor() {
    super();
    this._allItems = DEFAULT_MEMORIES.slice();
    this._filtered = this._allItems.slice();
    this._mode = "time";
    this._cluster = "all";
    this._index = 4;
    this._spread = 4.2;

    // 连续放大镜位置与物理状态（归一化 0..1）
    this._pos = 0;
    this._targetPos = 0;
    this._vel = 0;
    this._hoverPos = -1;
    this._dragging = false;
    this._pointerId = null;
    this._lastDragX = 0;
    this._lastDragT = 0;
    this._dragVelPx = 0;
    this._lastRenderedId = "";

    // 生命周期资源句柄
    this._booted = false;
    this._ac = null;
    this._ro = null;
    this._raf = 0;
    this._demoRaf = 0;
    this._switchTimer = 0;
    this._wheelTimer = 0;
    this._tickCols = [];
    this._tickBars = [];
    this._anchorMap = new Map();
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <section class="shell" aria-label="时间刻度回忆镜">
        <header class="header">
          <div class="title-group">
            <h2 class="heading">时间刻度回忆镜</h2>
            <span class="counter" id="counter">05 / 12</span>
          </div>
          <div class="mode-seg" id="modeSeg" role="tablist" aria-label="筛选维度" data-mode="time">
            <span class="seg-pill" aria-hidden="true"></span>
            <button class="seg-btn" id="btnTime" type="button" role="tab" aria-selected="true" data-mode="time">时间轴</button>
            <button class="seg-btn" id="btnPlace" type="button" role="tab" aria-selected="false" data-mode="place">地点簇</button>
          </div>
        </header>

        <div class="cluster-drawer" id="clusterDrawer" data-open="false" aria-hidden="true" inert>
          <div class="cluster-drawer-inner">
            <div class="cluster-bar" id="clusterBar" role="group" aria-label="按风物地点簇筛选"></div>
          </div>
        </div>

        <div class="viewport" id="viewport" data-dp-clip-ok="viewport">
          <div class="scene-ambient" id="sceneAmbient" aria-hidden="true"></div>
          <div class="vignette" aria-hidden="true"></div>

          <div class="loupe-lens" id="loupeWindow" data-dp-clip-ok="lens">
            <div class="loupe-scene" id="loupeScene" aria-hidden="true"></div>
            <svg class="loupe-reticle-svg" viewBox="0 0 168 168" aria-hidden="true">
              <circle cx="84" cy="84" r="76" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.75" stroke-dasharray="2 5"/>
              <line x1="84" y1="6" x2="84" y2="15" stroke="rgba(255,255,255,0.58)" stroke-width="1"/>
              <line x1="84" y1="153" x2="84" y2="162" stroke="rgba(255,255,255,0.58)" stroke-width="1"/>
              <line x1="6" y1="84" x2="15" y2="84" stroke="rgba(255,255,255,0.58)" stroke-width="1"/>
              <line x1="153" y1="84" x2="162" y2="84" stroke="rgba(255,255,255,0.58)" stroke-width="1"/>
              <circle cx="84" cy="84" r="2.2" fill="none" stroke="rgba(255,255,255,0.52)" stroke-width="1"/>
            </svg>
            <div class="loupe-glare" aria-hidden="true"></div>
            <span class="loupe-mag" aria-hidden="true">1.12× LOUPE</span>
          </div>

          <div class="hud-top">
            <div class="hud-year-box">
              <span class="hud-year" id="hudYear">2020</span>
              <span class="hud-month" id="hudMonth">04月</span>
            </div>
            <div class="hud-coords">
              <span class="hud-dot" id="hudDot" aria-hidden="true"></span>
              <span id="hudCoords">24°26'N · 118°05'E</span>
            </div>
          </div>
        </div>

        <div class="caption">
          <div class="caption-row">
            <div class="caption-main">
              <span class="place-name" id="placeName">厦门 · 沙坡尾</span>
              <span class="sep-dot" aria-hidden="true">·</span>
              <span class="mem-title" id="memTitle">避风坞里的木船桅杆</span>
            </div>
            <span class="cluster-tag" id="clusterTag">海湾</span>
          </div>
          <p class="mem-note" id="memNote">老码头浮标随浪轻晃，晚潮映出橙红天际线。</p>
        </div>

        <div class="ruler-deck" id="rulerDeck">
          <div class="loupe-readout" id="loupeReadout" aria-hidden="true">2020 · 厦门</div>
          <div
            class="ruler-track"
            id="rulerTrack"
            data-dp-clip-ok="track"
            role="slider"
            tabindex="0"
            aria-label="时间刻度放大镜"
            aria-valuemin="1"
            aria-valuemax="12"
            aria-valuenow="5"
          ></div>
          <div class="ruler-axis">
            <span id="axisStart">2016</span>
            <span class="axis-hint">拖动刻度 / 滚轮 / 方向键翻阅回忆</span>
            <span id="axisEnd">2026</span>
          </div>
        </div>

        <div class="sr-only" id="live" aria-live="polite" aria-atomic="true"></div>
      </section>
    `;

    this._counterEl = root.getElementById("counter");
    this._modeSeg = root.getElementById("modeSeg");
    this._btnTime = root.getElementById("btnTime");
    this._btnPlace = root.getElementById("btnPlace");
    this._clusterDrawer = root.getElementById("clusterDrawer");
    this._clusterBar = root.getElementById("clusterBar");
    this._viewport = root.getElementById("viewport");
    this._sceneAmbient = root.getElementById("sceneAmbient");
    this._loupeWindow = root.getElementById("loupeWindow");
    this._loupeScene = root.getElementById("loupeScene");
    this._hudYear = root.getElementById("hudYear");
    this._hudMonth = root.getElementById("hudMonth");
    this._hudDot = root.getElementById("hudDot");
    this._hudCoords = root.getElementById("hudCoords");
    this._placeName = root.getElementById("placeName");
    this._memTitle = root.getElementById("memTitle");
    this._clusterTag = root.getElementById("clusterTag");
    this._memNote = root.getElementById("memNote");
    this._rulerDeck = root.getElementById("rulerDeck");
    this._loupeReadout = root.getElementById("loupeReadout");
    this._rulerTrack = root.getElementById("rulerTrack");
    this._axisStart = root.getElementById("axisStart");
    this._axisEnd = root.getElementById("axisEnd");
    this._liveEl = root.getElementById("live");

    this._buildTicks();
    this._buildClusterChips();
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  get items() {
    return this._allItems.slice();
  }

  set items(list) {
    if (!Array.isArray(list) || !list.length) return;
    this._allItems = list.map((it, idx) => ({
      id: String(it.id ?? `mem-${idx}`),
      year: String(it.year ?? "2024"),
      month: String(it.month ?? ""),
      city: String(it.city ?? ""),
      shortCity: String(it.shortCity ?? it.city ?? ""),
      coords: String(it.coords ?? ""),
      cluster: Object.hasOwn(CLUSTERS, it.cluster) ? it.cluster : "bay",
      title: String(it.title ?? ""),
      note: String(it.note ?? ""),
      scene: Object.hasOwn(SCENES, it.scene) ? it.scene : "lighthouse",
      tone: sanitizeHex(it.tone, "#2558e8"),
      palette: sanitizePalette(it.palette),
    }));
    this._lastRenderedId = "";
    this._buildClusterChips();
    this._applyFilter(false);
  }

  connectedCallback() {
    if (!this._booted) {
      this._booted = true;
      this._syncAttrs();
    }
    this._bindEvents();
    this._setupResizeObserver();
    this._applyFilter(true);
    this._paintRuler();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    if (this._demoRaf) {
      cancelAnimationFrame(this._demoRaf);
      this._demoRaf = 0;
    }
    if (this._switchTimer) {
      clearTimeout(this._switchTimer);
      this._switchTimer = 0;
    }
    if (this._wheelTimer) {
      clearTimeout(this._wheelTimer);
      this._wheelTimer = 0;
    }
    this._dragging = false;
    this._pointerId = null;
    this._hoverPos = -1;
    delete this._rulerTrack.dataset.dragging;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    this._syncAttrs();
    if (!this.isConnected) return;
    if (name === "mode" || name === "cluster") {
      this._applyFilter(false);
    } else if (name === "value") {
      const idx = clamp(parseInt(newVal, 10) || 0, 0, Math.max(0, this._filtered.length - 1));
      this.select(idx, false);
    } else if (name === "spread" || name === "theme" || name === "reduced-motion") {
      this._paintRuler();
    }
  }

  _syncAttrs() {
    const m = this.getAttribute("mode");
    this._mode = m === "place" ? "place" : "time";
    const c = this.getAttribute("cluster");
    this._cluster = c && Object.hasOwn(CLUSTERS, c) ? c : "all";
    const s = parseFloat(this.getAttribute("spread"));
    this._spread = Number.isFinite(s) ? clamp(s, 2.0, 7.5) : 4.2;
    const v = parseInt(this.getAttribute("value"), 10);
    if (Number.isFinite(v)) {
      this._index = Math.max(0, v);
    }
  }

  _buildTicks() {
    this._tickCols = [];
    this._tickBars = [];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < TICK_COUNT; i++) {
      const col = document.createElement("span");
      col.className = "tick-col";
      const bar = document.createElement("span");
      bar.className = "tick-bar";
      col.appendChild(bar);
      frag.appendChild(col);
      this._tickCols.push(col);
      this._tickBars.push(bar);
    }
    const needle = document.createElement("span");
    needle.className = "loupe-needle";
    needle.setAttribute("aria-hidden", "true");
    this._needle = needle;
    frag.appendChild(needle);
    this._rulerTrack.replaceChildren(frag);
  }

  _buildClusterChips() {
    const counts = { all: this._allItems.length };
    for (const key of CLUSTER_ORDER) {
      if (key !== "all") counts[key] = 0;
    }
    for (const item of this._allItems) {
      if (Object.hasOwn(counts, item.cluster)) counts[item.cluster]++;
    }

    const frag = document.createDocumentFragment();
    for (const key of CLUSTER_ORDER) {
      const meta = CLUSTERS[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cluster-chip";
      btn.dataset.cluster = key;
      btn.setAttribute("aria-pressed", key === this._cluster ? "true" : "false");

      const dot = document.createElement("span");
      dot.className = "chip-dot";
      dot.style.background = meta.dot;

      const label = document.createElement("span");
      label.textContent = meta.label;

      const num = document.createElement("span");
      num.className = "chip-num";
      num.textContent = String(counts[key] ?? 0);

      btn.append(dot, label, num);
      frag.appendChild(btn);
    }
    this._clusterBar.replaceChildren(frag);
  }

  _setupResizeObserver() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => {
        this._paintRuler();
      });
      this._ro.observe(this._rulerTrack);
    }
  }

  _bindEvents() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    const ac = new AbortController();
    this._ac = ac;
    const { signal } = ac;

    // 模式切换
    this._btnTime.addEventListener("click", () => this.setMode("time"), { signal });
    this._btnPlace.addEventListener("click", () => this.setMode("place"), { signal });

    // 地点簇筛选
    this._clusterBar.addEventListener(
      "click",
      (e) => {
        const btn = e.target instanceof Element ? e.target.closest(".cluster-chip") : null;
        if (!btn) return;
        const c = btn.dataset.cluster;
        if (c && Object.hasOwn(CLUSTERS, c)) this.setCluster(c);
      },
      { signal }
    );

    // 卡片视窗指针微视差（仅桌面细指针）
    this._viewport.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || this._isReduced) return;
        const r = this._viewport.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        const nx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
        const ny = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
        const lx = (nx * 24).toFixed(2);
        const ly = (ny * 18).toFixed(2);
        const sx = (-nx * 14).toFixed(2);
        const sy = (-ny * 10).toFixed(2);
        this._loupeWindow.style.setProperty("--lx", `${lx}px`);
        this._loupeWindow.style.setProperty("--ly", `${ly}px`);
        this._loupeScene.style.setProperty("--sx", `${sx}px`);
        this._loupeScene.style.setProperty("--sy", `${sy}px`);
      },
      { signal }
    );

    this._viewport.addEventListener(
      "pointerleave",
      () => {
        this._loupeWindow.style.setProperty("--lx", "0px");
        this._loupeWindow.style.setProperty("--ly", "0px");
        this._loupeScene.style.setProperty("--sx", "0px");
        this._loupeScene.style.setProperty("--sy", "0px");
      },
      { signal }
    );

    // 刻度放大镜：横向拖动 + 悬停波峰
    this._rulerTrack.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        this._stopDemo();
        this._dragging = true;
        this._pointerId = e.pointerId;
        this._rulerTrack.dataset.dragging = "true";
        this._lastDragX = e.clientX;
        this._lastDragT = performance.now();
        this._dragVelPx = 0;
        this._vel = 0;
        try {
          this._rulerTrack.setPointerCapture(e.pointerId);
        } catch {}
        const f = this._fracFromClientX(e.clientX);
        this._pos = f;
        this._targetPos = f;
        this._syncIndexFromPos(f, true);
        this._paintRuler();
      },
      { signal }
    );

    this._rulerTrack.addEventListener(
      "pointermove",
      (e) => {
        const f = this._fracFromClientX(e.clientX);
        if (this._dragging && e.pointerId === this._pointerId) {
          const now = performance.now();
          const dt = Math.max(0.008, (now - this._lastDragT) / 1000);
          const v = (e.clientX - this._lastDragX) / dt;
          this._dragVelPx = this._dragVelPx * 0.45 + v * 0.55;
          this._lastDragX = e.clientX;
          this._lastDragT = now;
          this._pos = f;
          this._targetPos = f;
          this._syncIndexFromPos(f, true);
          this._paintRuler();
          return;
        }
        if (e.pointerType === "mouse") {
          this._hoverPos = f;
          this._paintRuler();
        }
      },
      { signal }
    );

    const endDrag = (e) => {
      if (!this._dragging || e.pointerId !== this._pointerId) return;
      this._dragging = false;
      this._pointerId = null;
      delete this._rulerTrack.dataset.dragging;
      try {
        this._rulerTrack.releasePointerCapture(e.pointerId);
      } catch {}

      // 依据松手速度做轻度惯性预测并吸附至最近回忆锚点
      const r = this._rulerTrack.getBoundingClientRect();
      const width = Math.max(1, r.width);
      const inertia = this._isReduced ? 0 : clamp((this._dragVelPx / width) * 0.14, -0.25, 0.25);
      const projected = clamp(this._pos + inertia, 0, 1);
      const targetIdx = this._nearestIndex(projected);
      this._index = targetIdx;
      this._targetPos = this._fracForIndex(targetIdx);
      this._vel = this._isReduced ? 0 : clamp(this._dragVelPx / width, -3, 3);
      this._renderActiveMemory(true);
      this._emit("dp-change");
      this._startSpring();
    };

    this._rulerTrack.addEventListener("pointerup", endDrag, { signal });
    this._rulerTrack.addEventListener("pointercancel", endDrag, { signal });
    this._rulerTrack.addEventListener(
      "pointerleave",
      () => {
        if (!this._dragging && this._hoverPos >= 0) {
          this._hoverPos = -1;
          this._paintRuler();
        }
      },
      { signal }
    );

    // 滚轮微调（在刻度尺区域内响应水平或垂直滚轮）
    this._rulerTrack.addEventListener(
      "wheel",
      (e) => {
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(delta) < 1) return;
        e.preventDefault();
        this._stopDemo();
        const step = delta > 0 ? 1 : -1;
        const nextIdx = clamp(this._index + step, 0, this._filtered.length - 1);
        if (nextIdx !== this._index) {
          this.select(nextIdx, true);
        }
      },
      { passive: false, signal }
    );

    // 键盘无障碍拨动
    this._rulerTrack.addEventListener(
      "keydown",
      (e) => {
        const maxIdx = Math.max(0, this._filtered.length - 1);
        let next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") next = this._index + 1;
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = this._index - 1;
        else if (e.key === "PageUp") next = this._index - 3;
        else if (e.key === "PageDown") next = this._index + 3;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = maxIdx;
        if (next === null) return;
        e.preventDefault();
        this._stopDemo();
        this.select(clamp(next, 0, maxIdx), true);
      },
      { signal }
    );
  }

  _fracFromClientX(clientX) {
    const r = this._rulerTrack.getBoundingClientRect();
    if (r.width <= 0) return 0.5;
    return clamp((clientX - r.left) / r.width, 0, 1);
  }

  _fracForIndex(idx) {
    const n = this._filtered.length;
    if (n <= 1) return 0.5;
    return clamp(idx / (n - 1), 0, 1);
  }

  _nearestIndex(frac) {
    const n = this._filtered.length;
    if (n <= 1) return 0;
    return clamp(Math.round(frac * (n - 1)), 0, n - 1);
  }

  _syncIndexFromPos(frac, emitScrub) {
    const idx = this._nearestIndex(frac);
    if (idx !== this._index) {
      this._index = idx;
      this._renderActiveMemory(false);
      if (emitScrub) this._emit("dp-scrub");
    }
  }

  _applyFilter(instant) {
    const isPlace = this._mode === "place";
    this._modeSeg.dataset.mode = this._mode;
    this._btnTime.setAttribute("aria-selected", isPlace ? "false" : "true");
    this._btnPlace.setAttribute("aria-selected", isPlace ? "true" : "false");

    this._clusterDrawer.dataset.open = isPlace ? "true" : "false";
    this._clusterDrawer.setAttribute("aria-hidden", isPlace ? "false" : "true");
    this._clusterDrawer.inert = !isPlace;

    // 同步地点胶囊高亮态
    const chips = this._clusterBar.querySelectorAll(".cluster-chip");
    for (const chip of chips) {
      chip.setAttribute("aria-pressed", chip.dataset.cluster === this._cluster ? "true" : "false");
    }

    const activeCluster = isPlace ? this._cluster : "all";
    this._filtered = activeCluster === "all"
      ? this._allItems.slice()
      : this._allItems.filter((it) => it.cluster === activeCluster);

    if (!this._filtered.length) {
      this._filtered = this._allItems.slice();
    }

    this._index = clamp(this._index, 0, this._filtered.length - 1);
    this._rebuildAnchorMarks();

    const target = this._fracForIndex(this._index);
    this._targetPos = target;
    if (instant || this._isReduced) {
      this._pos = target;
      this._vel = 0;
    } else {
      this._startSpring();
    }

    const first = this._filtered[0];
    const last = this._filtered[this._filtered.length - 1];
    this._axisStart.textContent = first ? first.year : "";
    this._axisEnd.textContent = last ? last.year : "";

    this._renderActiveMemory(false);
    this._paintRuler();
  }

  _rebuildAnchorMarks() {
    this._anchorMap.clear();
    const n = this._filtered.length;
    for (let i = 0; i < this._tickCols.length; i++) {
      const col = this._tickCols[i];
      delete col.dataset.anchorIdx;
      delete col.dataset.activeAnchor;
      const oldDot = col.querySelector(".tick-anchor-dot");
      if (oldDot) oldDot.remove();
    }
    for (let idx = 0; idx < n; idx++) {
      const f = this._fracForIndex(idx);
      const tickIdx = Math.round(f * (TICK_COUNT - 1));
      this._anchorMap.set(tickIdx, idx);
      const col = this._tickCols[tickIdx];
      if (col) {
        col.dataset.anchorIdx = String(idx);
        const dot = document.createElement("span");
        dot.className = "tick-anchor-dot";
        dot.setAttribute("aria-hidden", "true");
        col.appendChild(dot);
      }
    }
  }

  _renderActiveMemory(announce) {
    const item = this._filtered[this._index];
    if (!item) return;

    const total = this._filtered.length;
    const pad = (n) => String(n).padStart(2, "0");
    const clusterMeta = Object.hasOwn(CLUSTERS, item.cluster) ? CLUSTERS[item.cluster] : CLUSTERS.bay;

    if (this._mode === "place" && this._cluster !== "all") {
      this._counterEl.textContent = `${clusterMeta.label} · ${pad(this._index + 1)} / ${pad(total)}`;
    } else {
      this._counterEl.textContent = `${pad(this._index + 1)} / ${pad(total)}`;
    }

    // 仅在切换不同回忆时重绘 SVG 并触发轻快对焦脉冲（双图层使用独立渐变 ID 前缀避免碰撞）
    if (this._lastRenderedId !== item.id) {
      this._lastRenderedId = item.id;
      this._sceneAmbient.innerHTML = renderSceneSvg(item.scene, item.palette, "amb-");
      this._loupeScene.innerHTML = renderSceneSvg(item.scene, item.palette, "loupe-");

      if (!this._isReduced) {
        this._viewport.dataset.switching = "true";
        if (this._switchTimer) clearTimeout(this._switchTimer);
        this._switchTimer = setTimeout(() => {
          this._switchTimer = 0;
          delete this._viewport.dataset.switching;
        }, 110);
      }
    }

    this._hudYear.textContent = item.year;
    this._hudMonth.textContent = item.month;
    this._hudCoords.textContent = item.coords;
    this._hudDot.style.background = clusterMeta.dot;
    this._placeName.textContent = item.city;
    this._memTitle.textContent = item.title;
    this._clusterTag.textContent = clusterMeta.label;
    this._memNote.textContent = item.note;
    this._loupeReadout.textContent = `${item.year} · ${item.shortCity}`;

    // 同步 slider ARIA
    this._rulerTrack.setAttribute("aria-valuemin", "1");
    this._rulerTrack.setAttribute("aria-valuemax", String(total));
    this._rulerTrack.setAttribute("aria-valuenow", String(this._index + 1));
    this._rulerTrack.setAttribute("aria-valuetext", `${item.year}年${item.month} ${item.city}：${item.title}`);

    if (announce) {
      this._liveEl.textContent = `${item.year}年${item.month}，${item.city}，${item.title}`;
    }

    // 更新锚点高亮
    for (const [tickIdx, memIdx] of this._anchorMap.entries()) {
      const col = this._tickCols[tickIdx];
      if (col) {
        col.dataset.activeAnchor = memIdx === this._index ? "true" : "false";
      }
    }
  }

  _paintRuler() {
    const n = TICK_COUNT;
    const sigma = this._spread;
    const twoSigmaSq = 2 * sigma * sigma;
    const focusTick = this._pos * (n - 1);
    const hoverTick = this._hoverPos >= 0 ? this._hoverPos * (n - 1) : -999;

    for (let i = 0; i < n; i++) {
      const bar = this._tickBars[i];
      if (!bar) continue;
      const dFocus = i - focusTick;
      const gFocus = Math.exp(-(dFocus * dFocus) / twoSigmaSq);
      let gHover = 0;
      if (!this._dragging && this._hoverPos >= 0 && !this._isReduced) {
        const dHover = i - hoverTick;
        gHover = Math.exp(-(dHover * dHover) / (twoSigmaSq * 0.72)) * 0.42;
      }

      const w = Math.max(gFocus, gHover);
      const isAnchor = this._anchorMap.has(i);
      const anchorBoost = isAnchor ? 0.34 : 0;
      const scaleY = this._isReduced
        ? (gFocus > 0.75 ? 2.4 : 1 + anchorBoost)
        : 1 + anchorBoost + w * 2.18;

      bar.style.transform = `scaleY(${scaleY.toFixed(3)})`;

      if (gFocus > 0.62) {
        bar.style.background = "var(--_accent)";
        bar.style.opacity = "1";
      } else if (w > 0.16) {
        bar.style.background = "var(--_ink)";
        bar.style.opacity = (0.36 + w * 0.62).toFixed(2);
      } else {
        bar.style.background = "var(--_tick-idle)";
        bar.style.opacity = isAnchor ? "0.78" : "0.52";
      }
    }

    // 定位放大镜准星与顶部游标读数（自动夹紧左右边界防溢出）
    const trackW = this._rulerTrack.clientWidth;
    if (trackW > 0) {
      const x = clamp(this._pos * trackW, 2, trackW - 2);
      this._needle.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;

      const deckW = this._rulerDeck.clientWidth;
      const pillW = this._loupeReadout.offsetWidth || 84;
      const padLeft = 14;
      const rawLeft = padLeft + x - pillW / 2;
      const clampedLeft = clamp(rawLeft, 10, Math.max(10, deckW - pillW - 10));
      this._loupeReadout.style.transform = `translate3d(${(clampedLeft - padLeft).toFixed(1)}px, 0, 0)`;
    }

    // 视差联动：刻度轻微拨动带动圆镜内风物微幅横移（未鼠标悬停时）
    if (!this._isReduced) {
      const drift = (this._pos - 0.5) * -18;
      this._loupeScene.style.setProperty("--sx", `${drift.toFixed(1)}px`);
    }
  }

  _startSpring() {
    if (this._isReduced) {
      this._pos = this._targetPos;
      this._vel = 0;
      this._paintRuler();
      return;
    }
    if (this._raf) return;
    let prev = performance.now();
    const stiff = 260;
    const damp = 28;

    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - prev) / 1000));
      prev = now;
      if (this._dragging) {
        this._raf = 0;
        return;
      }
      const force = stiff * (this._targetPos - this._pos) - damp * this._vel;
      this._vel += force * dt;
      this._pos = clamp(this._pos + this._vel * dt, 0, 1);

      const done = Math.abs(this._targetPos - this._pos) < 0.0008 && Math.abs(this._vel) < 0.002;
      if (done) {
        this._pos = this._targetPos;
        this._vel = 0;
        this._raf = 0;
      } else {
        this._raf = requestAnimationFrame(step);
      }
      this._paintRuler();
    };

    this._raf = requestAnimationFrame(step);
  }

  _stopDemo() {
    if (this._demoRaf) {
      cancelAnimationFrame(this._demoRaf);
      this._demoRaf = 0;
    }
  }

  _emit(name) {
    const item = this._filtered[this._index] ?? null;
    this.dispatchEvent(
      new CustomEvent(name, {
        bubbles: true,
        composed: true,
        detail: {
          index: this._index,
          item,
          mode: this._mode,
          cluster: this._cluster,
          count: this._filtered.length,
        },
      })
    );
  }

  select(index, announce = true) {
    const next = clamp(Math.round(Number(index) || 0), 0, Math.max(0, this._filtered.length - 1));
    this._index = next;
    this._targetPos = this._fracForIndex(next);
    this._renderActiveMemory(announce);
    this._startSpring();
    this._emit("dp-change");
  }

  setMode(mode) {
    const next = mode === "place" ? "place" : "time";
    if (this._mode === next) return;
    this._stopDemo();
    this._mode = next;
    this._applyFilter(false);
    this._emit("dp-filter");
  }

  setCluster(cluster) {
    if (!Object.hasOwn(CLUSTERS, cluster)) return;
    this._stopDemo();
    this._mode = "place";
    this._cluster = cluster;
    this._index = 0;
    this._applyFilter(false);
    this._emit("dp-filter");
  }

  replay() {
    this._stopDemo();
    this._mode = "time";
    this._cluster = "all";
    this._applyFilter(true);
    const waypoints = [
      { to: 0.08, dur: 380 },
      { to: 0.92, dur: 1150 },
      { to: this._fracForIndex(3), dur: 760 },
    ];
    let stageIdx = 0;
    let startT = performance.now();
    let from = this._pos;

    const run = (now) => {
      const seg = waypoints[stageIdx];
      if (!seg) {
        this._demoRaf = 0;
        return;
      }
      const p = clamp((now - startT) / seg.dur, 0, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      const cur = from + (seg.to - from) * ease;
      this._pos = cur;
      this._targetPos = cur;
      this._syncIndexFromPos(cur, false);
      this._paintRuler();

      if (p < 1) {
        this._demoRaf = requestAnimationFrame(run);
      } else {
        stageIdx++;
        from = seg.to;
        startT = now;
        if (stageIdx < waypoints.length) {
          this._demoRaf = requestAnimationFrame(run);
        } else {
          this._demoRaf = 0;
          this.select(3, false);
        }
      }
    };
    this._demoRaf = requestAnimationFrame(run);
  }
}

if (!customElements.get("dp-time-loupe-memory")) {
  customElements.define("dp-time-loupe-memory", DpTimeLoupeMemory);
}
