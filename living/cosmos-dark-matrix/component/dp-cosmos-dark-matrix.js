// dp-cosmos-dark-matrix.js — 杉浦黑底尺度矩阵（零依赖原生 Web Component）
// 灵感源自杉浦康平 1979《全宇宙誌》造本法则：跨页黑底精密矩阵、星散实咬合对数网格、右下角固定锚点零位移。

const X_SCALES = [
  { col: 0, exp: -9, tag: "纳米", short: "10⁻⁹" },
  { col: 1, exp: -6, tag: "微米", short: "10⁻⁶" },
  { col: 2, exp: -3, tag: "毫米", short: "10⁻³" },
  { col: 3, exp: 0, tag: "米", short: "10⁰" },
  { col: 4, exp: 3, tag: "千米", short: "10³" },
  { col: 5, exp: 6, tag: "兆米", short: "10⁶" },
  { col: 6, exp: 9, tag: "吉米", short: "10⁹" },
  { col: 7, exp: 12, tag: "太米", short: "10¹²" },
  { col: 8, exp: 15, tag: "拍米", short: "10¹⁵" },
  { col: 9, exp: 18, tag: "艾米", short: "10¹⁸" },
  { col: 10, exp: 21, tag: "泽米", short: "10²¹" },
];

const Y_SCALES = [
  { row: 0, exp: 18, tag: "宇龄", short: "10¹⁸" },
  { row: 1, exp: 14, tag: "纪元", short: "10¹⁴" },
  { row: 2, exp: 10, tag: "世纪", short: "10¹⁰" },
  { row: 3, exp: 6, tag: "朔望", short: "10⁶" },
  { row: 4, exp: 2, tag: "瞬刻", short: "10²" },
  { row: 5, exp: -2, tag: "振频", short: "10⁻²" },
  { row: 6, exp: -6, tag: "微瞬", short: "10⁻⁶" },
];

// 18 枚原创天体与微观几何图符，严格咬合对数网格整数交点 (col, row)
// 右下角 (col >= 7, row >= 4) 位于光锥视界 R = c·t 下方，自然留白承载固定读数锚点
const SPECIMENS = [
  {
    id: "carbon-lattice",
    num: "01",
    col: 0,
    row: 6,
    name: "碳六晶格",
    en: "C60 LATTICE",
    realm: "微观晶态",
    note: "六角键合微晶核在微秒级声子驻波中维持对称共振。",
    glyph: "hex-lattice",
  },
  {
    id: "helix-fold",
    num: "02",
    col: 0,
    row: 4,
    name: "螺旋折叠链",
    en: "HELIX FOLD",
    realm: "分子构象",
    note: "纳米长链分子于热浴扰动里完成二级螺旋折叠定型。",
    glyph: "double-helix",
  },
  {
    id: "micro-cavity",
    num: "03",
    col: 1,
    row: 5,
    name: "微腔共振环",
    en: "OPTICAL RING",
    realm: "光子微腔",
    note: "微米回音壁微腔内光波往复干涉形成清晰节点环。",
    glyph: "cavity-ring",
  },
  {
    id: "spore-shell",
    num: "04",
    col: 1,
    row: 3,
    name: "硅藻分裂核",
    en: "DIATOM SHELL",
    realm: "微生形态",
    note: "微米硅质双壳沿几何中轴在旬日周期内完成对称分裂。",
    glyph: "diatom-shell",
  },
  {
    id: "piezo-wafer",
    num: "05",
    col: 2,
    row: 6,
    name: "石英谐振片",
    en: "PIEZO WAFER",
    realm: "精密晶体",
    note: "毫米切角石英片在兆赫频段输出等间距节拍脉冲。",
    glyph: "piezo-diamond",
  },
  {
    id: "manganese-node",
    num: "06",
    col: 2,
    row: 2,
    name: "深海锰结核",
    en: "MINERAL NODE",
    realm: "缓慢沉积",
    note: "毫米级矿物薄壳以数百年为步长逐圈包裹同心纹层。",
    glyph: "accretion-rings",
  },
  {
    id: "chladni-plate",
    num: "07",
    col: 3,
    row: 5,
    name: "克拉尼振板",
    en: "CHLADNI NODE",
    realm: "声学驻波",
    note: "米级弹性薄板受低频激振，沙粒沿双曲节线汇成几何图。",
    glyph: "chladni-square",
  },
  {
    id: "foucault-arc",
    num: "08",
    col: 3,
    row: 3,
    name: "傅科长摆轨",
    en: "FOUCAULT ARC",
    realm: "惯性进动",
    note: "单摆振面随行星自转缓慢偏转，在数日间织出玫瑰线。",
    glyph: "foucault-rosette",
  },
  {
    id: "aurora-arc",
    num: "09",
    col: 4,
    row: 4,
    name: "极光磁弧",
    en: "AURORA CURTAIN",
    realm: "磁层电离",
    note: "千米尺度高空磁力线帘幕在百秒内明灭起伏。",
    glyph: "aurora-dipole",
  },
  {
    id: "impact-crater",
    num: "10",
    col: 4,
    row: 1,
    name: "环形陨击坑",
    en: "IMPACT BASIN",
    realm: "地貌演化",
    note: "千米撞击环壁历经百万年风化仍保留放射状溅射纹。",
    glyph: "crater-basin",
  },
  {
    id: "ms-pulsar",
    num: "11",
    col: 5,
    row: 5,
    name: "毫秒脉冲星",
    en: "MS PULSAR",
    realm: "致密星体",
    note: "高密度中子星每百分之一秒扫过一对极窄射电灯塔束。",
    glyph: "pulsar-beam",
  },
  {
    id: "ice-ring-moon",
    num: "12",
    col: 5,
    row: 2,
    name: "冰环卫星群",
    en: "RING SHEPHERD",
    realm: "行星系统",
    note: "希尔球内碎冰环带受牧羊卫星轨道共振切出暗缝。",
    glyph: "ringed-planet",
  },
  {
    id: "solar-granule",
    num: "13",
    col: 6,
    row: 3,
    name: "恒星光球冕",
    en: "PHOTOSPHERE",
    realm: "恒星活动",
    note: "十亿米光球在数十日自转周期里翻涌磁环与日冕羽流。",
    glyph: "solar-corona",
  },
  {
    id: "white-dwarf",
    num: "14",
    col: 6,
    row: 0,
    name: "白矮星冷核",
    en: "WHITE DWARF",
    realm: "晚年残骸",
    note: "恒星简并核历经百亿年静默冷却，辐射层渐趋结晶。",
    glyph: "dwarf-halo",
  },
  {
    id: "proto-disc",
    num: "15",
    col: 7,
    row: 1,
    name: "原行星尘盘",
    en: "PROTO DISC",
    realm: "轨道凝聚",
    note: "太米尺度星周尘埃在百万年间沿黄道面聚合为行星胎。",
    glyph: "ecliptic-orbits",
  },
  {
    id: "remnant-shell",
    num: "16",
    col: 8,
    row: 2,
    name: "超新星遗迹",
    en: "SHOCK SHELL",
    realm: "星际激波",
    note: "拍米级膨胀激波壳层在数百年内刻画出双极喷流弧。",
    glyph: "bipolar-nebula",
  },
  {
    id: "spiral-galaxy",
    num: "17",
    col: 9,
    row: 1,
    name: "旋涡星系臂",
    en: "SPIRAL ARMS",
    realm: "星系结构",
    note: "双臂对数螺线绕银核缓转，电离氢星团沿密度波排列。",
    glyph: "spiral-arms",
  },
  {
    id: "cosmic-web",
    num: "18",
    col: 10,
    row: 0,
    name: "宇宙网纤维",
    en: "COSMIC WEB",
    realm: "大尺度网",
    note: "泽米级星系超团沿暗物质纤维交汇，围合出巨型空洞。",
    glyph: "cosmic-filament",
  },
];

// 原创精密几何图符库（所有图形以 (0,0) 为严格几何中心，精准卡在网格交点）
const GLYPH_DRAWERS = {
  "hex-lattice": () => `
    <polygon points="0,-11 9.5,-5.5 9.5,5.5 0,11 -9.5,5.5 -9.5,-5.5" fill="none" stroke="currentColor" stroke-width="1.15"/>
    <line x1="-9.5" y1="-5.5" x2="9.5" y2="5.5" stroke="currentColor" stroke-width="0.65" opacity="0.5"/>
    <line x1="9.5" y1="-5.5" x2="-9.5" y2="5.5" stroke="currentColor" stroke-width="0.65" opacity="0.5"/>
    <circle cx="0" cy="-11" r="1.6" fill="currentColor"/>
    <circle cx="9.5" cy="5.5" r="1.6" fill="currentColor"/>
    <circle cx="-9.5" cy="5.5" r="1.6" fill="currentColor"/>
    <circle cx="0" cy="0" r="2.1" fill="currentColor"/>
  `,
  "double-helix": () => `
    <path d="M-11,-5 C-5,-11 5,11 11,5" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <path d="M-11,5 C-5,11 5,-11 11,-5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.72"/>
    <line x1="-6" y1="-4.5" x2="-6" y2="4.5" stroke="currentColor" stroke-width="0.75" opacity="0.55"/>
    <line x1="0" y1="-3" x2="0" y2="3" stroke="currentColor" stroke-width="0.75" opacity="0.55"/>
    <line x1="6" y1="-4.5" x2="6" y2="4.5" stroke="currentColor" stroke-width="0.75" opacity="0.55"/>
    <circle cx="0" cy="0" r="1.8" fill="currentColor"/>
  `,
  "cavity-ring": () => `
    <circle cx="0" cy="0" r="10.5" fill="none" stroke="currentColor" stroke-width="1.15"/>
    <circle cx="0" cy="0" r="6" fill="none" stroke="currentColor" stroke-width="0.85" stroke-dasharray="2.5 2"/>
    <line x1="-13.5" y1="0" x2="-8" y2="0" stroke="currentColor" stroke-width="0.9"/>
    <line x1="8" y1="0" x2="13.5" y2="0" stroke="currentColor" stroke-width="0.9"/>
    <circle cx="0" cy="0" r="2" fill="currentColor"/>
  `,
  "diatom-shell": () => `
    <ellipse cx="0" cy="0" rx="12" ry="7.5" fill="none" stroke="currentColor" stroke-width="1.15"/>
    <line x1="0" y1="-7.5" x2="0" y2="7.5" stroke="currentColor" stroke-width="0.85"/>
    <line x1="-5" y1="-6.6" x2="-5" y2="6.6" stroke="currentColor" stroke-width="0.6" opacity="0.55"/>
    <line x1="5" y1="-6.6" x2="5" y2="6.6" stroke="currentColor" stroke-width="0.6" opacity="0.55"/>
    <circle cx="-4.2" cy="0" r="1.5" fill="currentColor"/>
    <circle cx="4.2" cy="0" r="1.5" fill="currentColor"/>
    <circle cx="0" cy="0" r="1.2" fill="currentColor"/>
  `,
  "piezo-diamond": () => `
    <polygon points="0,-10 10,0 0,10 -10,0" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <polygon points="0,-5.5 5.5,0 0,5.5 -5.5,0" fill="none" stroke="currentColor" stroke-width="0.75" opacity="0.65"/>
    <path d="M-13,-3 Q-15,0 -13,3 M13,-3 Q15,0 13,3" fill="none" stroke="currentColor" stroke-width="0.9"/>
    <circle cx="0" cy="0" r="1.7" fill="currentColor"/>
  `,
  "accretion-rings": () => `
    <circle cx="0" cy="0" r="11.5" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="1.5 2"/>
    <circle cx="-0.8" cy="0.6" r="8" fill="none" stroke="currentColor" stroke-width="1.05"/>
    <circle cx="0.6" cy="-0.4" r="4.6" fill="none" stroke="currentColor" stroke-width="0.95"/>
    <circle cx="0" cy="0" r="1.8" fill="currentColor"/>
  `,
  "chladni-square": () => `
    <rect x="-9.5" y="-9.5" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.05"/>
    <path d="M-9.5,-9.5 Q0,0 9.5,-9.5 M-9.5,9.5 Q0,0 9.5,9.5" fill="none" stroke="currentColor" stroke-width="0.9"/>
    <path d="M-9.5,-9.5 Q0,0 -9.5,9.5 M9.5,-9.5 Q0,0 9.5,9.5" fill="none" stroke="currentColor" stroke-width="0.75" opacity="0.55"/>
    <circle cx="0" cy="0" r="1.8" fill="currentColor"/>
  `,
  "foucault-rosette": () => `
    <circle cx="0" cy="0" r="11" fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.6"/>
    <ellipse cx="0" cy="0" rx="11" ry="3.4" fill="none" stroke="currentColor" stroke-width="1" transform="rotate(0)"/>
    <ellipse cx="0" cy="0" rx="11" ry="3.4" fill="none" stroke="currentColor" stroke-width="1" transform="rotate(60)"/>
    <ellipse cx="0" cy="0" rx="11" ry="3.4" fill="none" stroke="currentColor" stroke-width="1" transform="rotate(120)"/>
    <circle cx="0" cy="0" r="1.8" fill="currentColor"/>
  `,
  "aurora-dipole": () => `
    <path d="M-12,4 C-10,-11 10,-11 12,4" fill="none" stroke="currentColor" stroke-width="1.15"/>
    <path d="M-8,6 C-6,-6 6,-6 8,6" fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.72"/>
    <line x1="-5" y1="-9" x2="-5" y2="-4" stroke="currentColor" stroke-width="0.8"/>
    <line x1="0" y1="-11" x2="0" y2="-5" stroke="currentColor" stroke-width="0.8"/>
    <line x1="5" y1="-9" x2="5" y2="-4" stroke="currentColor" stroke-width="0.8"/>
    <circle cx="0" cy="0" r="1.8" fill="currentColor"/>
  `,
  "crater-basin": () => `
    <circle cx="0" cy="0" r="12.5" fill="none" stroke="currentColor" stroke-width="0.85" stroke-dasharray="3 2.5"/>
    <circle cx="0" cy="0" r="8.2" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <polygon points="0,-3.2 2.8,2.2 -2.8,2.2" fill="none" stroke="currentColor" stroke-width="0.95"/>
    <circle cx="0" cy="0" r="1.2" fill="currentColor"/>
  `,
  "pulsar-beam": () => `
    <ellipse cx="-6.5" cy="0" rx="5.5" ry="7.5" fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.65"/>
    <ellipse cx="6.5" cy="0" rx="5.5" ry="7.5" fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.65"/>
    <line x1="-9" y1="-12" x2="9" y2="12" stroke="currentColor" stroke-width="1.35"/>
    <line x1="-6" y1="-13" x2="6" y2="13" stroke="currentColor" stroke-width="0.7" opacity="0.55"/>
    <circle cx="0" cy="0" r="2.6" fill="currentColor"/>
  `,
  "ringed-planet": () => `
    <circle cx="0" cy="0" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <ellipse cx="0" cy="0" rx="14" ry="4.4" fill="none" stroke="currentColor" stroke-width="1.15" transform="rotate(-22)"/>
    <ellipse cx="0" cy="0" rx="11.2" ry="3.2" fill="none" stroke="currentColor" stroke-width="0.7" stroke-dasharray="8 2.5" transform="rotate(-22)"/>
    <circle cx="11.5" cy="-6" r="1.5" fill="currentColor"/>
    <circle cx="0" cy="0" r="1.6" fill="currentColor"/>
  `,
  "solar-corona": () => `
    <circle cx="0" cy="0" r="6.8" fill="none" stroke="currentColor" stroke-width="1.25"/>
    <circle cx="0" cy="0" r="3.4" fill="none" stroke="currentColor" stroke-width="0.75" opacity="0.65"/>
    <line x1="0" y1="-12.5" x2="0" y2="-8.8" stroke="currentColor" stroke-width="1.05"/>
    <line x1="0" y1="8.8" x2="0" y2="12.5" stroke="currentColor" stroke-width="1.05"/>
    <line x1="-12.5" y1="0" x2="-8.8" y2="0" stroke="currentColor" stroke-width="1.05"/>
    <line x1="8.8" y1="0" x2="12.5" y2="0" stroke="currentColor" stroke-width="1.05"/>
    <line x1="-8.8" y1="-8.8" x2="-6.4" y2="-6.4" stroke="currentColor" stroke-width="0.9"/>
    <line x1="8.8" y1="-8.8" x2="6.4" y2="-6.4" stroke="currentColor" stroke-width="0.9"/>
    <line x1="-8.8" y1="8.8" x2="-6.4" y2="6.4" stroke="currentColor" stroke-width="0.9"/>
    <line x1="8.8" y1="8.8" x2="6.4" y2="6.4" stroke="currentColor" stroke-width="0.9"/>
    <circle cx="0" cy="0" r="1.5" fill="currentColor"/>
  `,
  "dwarf-halo": () => `
    <circle cx="0" cy="0" r="12" fill="none" stroke="currentColor" stroke-width="0.65" opacity="0.4"/>
    <circle cx="0" cy="0" r="8.2" fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.7"/>
    <polygon points="0,-4.5 4.5,0 0,4.5 -4.5,0" fill="currentColor"/>
  `,
  "ecliptic-orbits": () => `
    <ellipse cx="0" cy="0" rx="13.5" ry="6.2" fill="none" stroke="currentColor" stroke-width="0.85" transform="rotate(-14)"/>
    <ellipse cx="0" cy="0" rx="9.2" ry="4.4" fill="none" stroke="currentColor" stroke-width="1.05" transform="rotate(-14)"/>
    <circle cx="11.2" cy="-5.2" r="1.7" fill="currentColor"/>
    <circle cx="-7.5" cy="4.2" r="1.4" fill="currentColor"/>
    <circle cx="0" cy="0" r="2.2" fill="currentColor"/>
  `,
  "bipolar-nebula": () => `
    <line x1="0" y1="-13" x2="0" y2="13" stroke="currentColor" stroke-width="0.95" stroke-dasharray="2.5 1.8"/>
    <path d="M-9,-7 Q0,-12 9,-7 M-9,7 Q0,12 9,7" fill="none" stroke="currentColor" stroke-width="1.1"/>
    <ellipse cx="0" cy="0" rx="11.5" ry="3" fill="none" stroke="currentColor" stroke-width="1.15"/>
    <circle cx="0" cy="0" r="2" fill="currentColor"/>
  `,
  "spiral-arms": () => `
    <path d="M0,0 C4,-3 9,-2 11,4 C12,8 8,12 3,12" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <path d="M0,0 C-4,3 -9,2 -11,-4 C-12,-8 -8,-12 -3,-12" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <path d="M0,0 C2,-6 7,-9 12,-7" fill="none" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2 2"/>
    <path d="M0,0 C-2,6 -7,9 -12,7" fill="none" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2 2"/>
    <circle cx="7.5" cy="9.2" r="1.3" fill="currentColor"/>
    <circle cx="-7.5" cy="-9.2" r="1.3" fill="currentColor"/>
    <circle cx="0" cy="0" r="2.3" fill="currentColor"/>
  `,
  "cosmic-filament": () => `
    <line x1="-11" y1="-6" x2="0" y2="0" stroke="currentColor" stroke-width="1"/>
    <line x1="10" y1="-8" x2="0" y2="0" stroke="currentColor" stroke-width="1"/>
    <line x1="11" y1="6" x2="0" y2="0" stroke="currentColor" stroke-width="1"/>
    <line x1="-7" y1="10" x2="0" y2="0" stroke="currentColor" stroke-width="1"/>
    <line x1="-11" y1="-6" x2="10" y2="-8" stroke="currentColor" stroke-width="0.65" opacity="0.5"/>
    <line x1="10" y1="-8" x2="11" y2="6" stroke="currentColor" stroke-width="0.65" opacity="0.5"/>
    <line x1="-7" y1="10" x2="11" y2="6" stroke="currentColor" stroke-width="0.65" opacity="0.5"/>
    <circle cx="-11" cy="-6" r="1.8" fill="currentColor"/>
    <circle cx="10" cy="-8" r="1.8" fill="currentColor"/>
    <circle cx="11" cy="6" r="1.8" fill="currentColor"/>
    <circle cx="-7" cy="10" r="1.6" fill="currentColor"/>
    <circle cx="0" cy="0" r="2.5" fill="currentColor"/>
  `,
};

const PLATE_MODES = { cosmos: "cosmos", proof: "proof" };

// 坐标系几何参数（SVG viewBox 800 × 456）
const VB_W = 800;
const VB_H = 456;
const PLOT_L = 90;
const PLOT_R = 768;
const PLOT_T = 70;
const PLOT_B = 414;
const COL_STEP = (PLOT_R - PLOT_L) / (X_SCALES.length - 1); // 67.8
const ROW_STEP = (PLOT_B - PLOT_T) / (Y_SCALES.length - 1); // 57.333

const colX = (c) => +(PLOT_L + c * COL_STEP).toFixed(2);
const rowY = (r) => +(PLOT_T + r * ROW_STEP).toFixed(2);

const SUP_MAP = {
  "-": "⁻",
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

function formatExp(exp, unit) {
  const s = String(exp)
    .split("")
    .map((ch) => (Object.hasOwn(SUP_MAP, ch) ? SUP_MAP[ch] : ch))
    .join("");
  return `10${s} ${unit}`;
}

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 860px;
    box-sizing: border-box;
    font-family: var(--dp-font, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f3f1ec);
    --_ink: var(--dp-ink, #171614);
    --_muted: var(--dp-muted, #68645d);
    --_accent: var(--dp-accent, #d84b26);
    --_line: var(--dp-line, rgba(23, 22, 20, 0.12));
    --_radius: var(--dp-radius, 14px);
    --_mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
    --_ease: cubic-bezier(0.22, 1, 0.36, 1);
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #151619);
    --_surface-subtle: var(--dp-surface-subtle, #1f2126);
    --_ink: var(--dp-ink, #f2f0ea);
    --_muted: var(--dp-muted, #9a9891);
    --_accent: var(--dp-accent, #ef653e);
    --_line: var(--dp-line, rgba(242, 240, 234, 0.12));
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    width: 100%;
    background-color: var(--_surface);
    color: var(--_ink);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: background-color 220ms var(--_ease), border-color 220ms var(--_ease), color 220ms var(--_ease);
  }

  /* 顶部编辑栏 */
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
  }

  .folio-tag {
    font-family: var(--_mono);
    font-size: 11px;
    letter-spacing: 0.08em;
    color: var(--_accent);
    font-weight: 600;
    white-space: nowrap;
  }

  .title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.01em;
    color: var(--_ink);
    white-space: nowrap;
  }

  .subtitle {
    font-family: var(--_mono);
    font-size: 11px;
    color: var(--_muted);
    letter-spacing: 0.02em;
    white-space: nowrap;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .seg-group {
    display: inline-flex;
    align-items: center;
    background-color: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) * 0.6);
    padding: 2px;
    gap: 2px;
  }

  .seg-btn,
  .grid-btn {
    appearance: none;
    border: 1px solid transparent;
    background-color: transparent;
    color: var(--_muted);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    padding: 6px 10px;
    border-radius: calc(var(--_radius) * 0.45);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    transition: background-color 180ms var(--_ease), color 180ms var(--_ease), border-color 180ms var(--_ease), transform 140ms var(--_ease);
  }

  .seg-btn[aria-pressed="true"] {
    background-color: var(--_surface);
    color: var(--_ink);
    border-color: var(--_line);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
  }

  .grid-btn {
    background-color: var(--_surface-subtle);
    border-color: var(--_line);
    color: var(--_ink);
  }

  .grid-btn[aria-pressed="true"] {
    border-color: var(--_accent);
    color: var(--_accent);
  }

  .dot-ind {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background-color: currentColor;
    opacity: 0.45;
    transition: opacity 180ms var(--_ease), background-color 180ms var(--_ease);
  }

  .grid-btn[aria-pressed="true"] .dot-ind {
    opacity: 1;
  }

  .seg-btn:active,
  .grid-btn:active {
    transform: scale(0.97);
  }

  .seg-btn:focus-visible,
  .grid-btn:focus-visible,
  .plate-wrap:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  /* 跨页矩阵画板（杉浦黑底 / 校样白底） */
  .plate-wrap {
    position: relative;
    width: 100%;
    border-radius: calc(var(--_radius) * 0.72);
    border: 1px solid var(--_line);
    overflow: hidden;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
    --p-bg: #0a0b0e;
    --p-ink: #f3f1eb;
    --p-ink-soft: rgba(243, 241, 235, 0.62);
    --p-grid-major: rgba(243, 241, 235, 0.16);
    --p-grid-minor: rgba(243, 241, 235, 0.065);
    --p-spine: rgba(0, 0, 0, 0.52);
    --p-spine-hi: rgba(255, 255, 255, 0.06);
    --p-card-bg: rgba(14, 15, 19, 0.94);
    --p-card-border: rgba(243, 241, 235, 0.22);
    --p-card-sub: rgba(243, 241, 235, 0.66);
    --p-card-cell: rgba(243, 241, 235, 0.055);
    background-color: var(--p-bg);
    color: var(--p-ink);
    transition: background-color 240ms var(--_ease), color 240ms var(--_ease), border-color 240ms var(--_ease);
  }

  .plate-wrap[data-plate="proof"] {
    --p-bg: var(--dp-surface, #faf7f0);
    --p-ink: var(--dp-ink, #171614);
    --p-ink-soft: var(--dp-muted, #68635a);
    --p-grid-major: var(--dp-line, rgba(23, 22, 20, 0.17));
    --p-grid-minor: rgba(23, 22, 20, 0.06);
    --p-spine: rgba(23, 22, 20, 0.08);
    --p-spine-hi: rgba(255, 255, 255, 0.6);
    --p-card-bg: var(--dp-surface, #fbf9f4);
    --p-card-border: rgba(23, 22, 20, 0.22);
    --p-card-sub: var(--dp-muted, #645f57);
    --p-card-cell: var(--dp-surface-subtle, #f1ede4);
  }

  :host([theme="dark"]) .plate-wrap[data-plate="proof"] {
    --p-bg: #f3efe6;
    --p-ink: #171614;
    --p-ink-soft: #5c574f;
    --p-grid-major: rgba(23, 22, 20, 0.17);
    --p-grid-minor: rgba(23, 22, 20, 0.06);
    --p-card-bg: #f9f6ef;
    --p-card-border: rgba(23, 22, 20, 0.22);
    --p-card-sub: #5c574f;
    --p-card-cell: #eae4d8;
  }

  .canvas-box {
    position: relative;
    width: 100%;
    aspect-ratio: 800 / 456;
  }

  /* 跨页中缝微阴影 */
  .spine-seam {
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc((90 + 5 * 67.8) / 800 * 100%);
    width: 24px;
    transform: translateX(-50%);
    pointer-events: none;
    background: linear-gradient(
      90deg,
      transparent 0%,
      var(--p-spine) 48%,
      var(--p-spine-hi) 51%,
      transparent 100%
    );
    opacity: 0.72;
  }

  svg.matrix-svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* 隐形骨骼矩阵层显隐 */
  .skeleton-layer {
    opacity: 1;
    transition: opacity 260ms var(--_ease);
  }

  .plate-wrap[data-grid="hide"] .skeleton-layer {
    opacity: 0;
  }

  .axis-label {
    font-family: var(--_mono);
    font-size: 9.5px;
    fill: var(--p-ink-soft);
    transition: fill 160ms var(--_ease);
  }

  .axis-title {
    font-family: var(--_mono);
    font-size: 9px;
    letter-spacing: 0.08em;
    fill: var(--p-ink-soft);
  }

  .axis-tick-active {
    fill: var(--_accent);
    font-weight: 700;
  }

  .horizon-label {
    font-family: var(--_mono);
    font-size: 8.5px;
    fill: var(--p-ink-soft);
    letter-spacing: 0.06em;
    paint-order: stroke;
    stroke: var(--p-bg);
    stroke-width: 4px;
    stroke-linejoin: round;
  }

  /* 十字准星贯穿双轴 */
  .crosshair-line {
    stroke: var(--_accent);
    stroke-width: 0.9;
    stroke-dasharray: 3.5 3;
    opacity: 0.82;
    pointer-events: none;
    transition: opacity 160ms var(--_ease);
  }

  .axis-pill-bg {
    fill: var(--_accent);
  }

  .axis-pill-text {
    font-family: var(--_mono);
    font-size: 9.5px;
    font-weight: 600;
    fill: #ffffff;
  }

  /* 18 枚图符节点 */
  .node-g {
    cursor: pointer;
    color: var(--p-ink);
    outline: none;
  }

  .node-glyph {
    opacity: 0.84;
    transition: opacity 180ms var(--_ease), color 180ms var(--_ease), transform 200ms var(--_ease);
    transform-box: fill-box;
    transform-origin: center;
  }

  .node-g[data-active="1"] .node-glyph {
    opacity: 1;
    color: var(--_accent);
    transform: scale(1.1);
  }

  .node-reticle {
    fill: none;
    stroke: var(--_accent);
    stroke-width: 0.95;
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
    transform: scale(0.92);
    transition: opacity 180ms var(--_ease), transform 220ms var(--_ease);
    pointer-events: none;
  }

  .node-g[data-active="1"] .node-reticle {
    opacity: 0.95;
    transform: scale(1);
  }

  .node-pin-tick {
    stroke: var(--p-ink);
    stroke-width: 0.8;
    opacity: 0.55;
    pointer-events: none;
  }

  .node-code {
    font-family: var(--_mono);
    font-size: 7.5px;
    fill: var(--p-ink-soft);
    opacity: 0.72;
    pointer-events: none;
    transition: opacity 160ms var(--_ease), fill 160ms var(--_ease);
  }

  .node-g[data-active="1"] .node-code {
    opacity: 1;
    fill: var(--_accent);
    font-weight: 600;
  }

  .node-hit {
    fill: transparent;
  }

  /* 右下角固定坐标锚点读数卡（稳如磐石零位移） */
  .anchor-card {
    position: absolute;
    right: 14px;
    bottom: 14px;
    width: 248px;
    height: 122px;
    padding: 10px 11px;
    background-color: var(--p-card-bg);
    color: var(--p-ink);
    border: 1px solid var(--p-card-border);
    border-radius: calc(var(--_radius) * 0.5);
    display: grid;
    grid-template-rows: 16px 32px 18px 30px;
    gap: 4px;
    font-variant-numeric: tabular-nums;
    pointer-events: auto;
    transition: background-color 220ms var(--_ease), border-color 220ms var(--_ease), color 220ms var(--_ease);
  }

  .anchor-card::before,
  .anchor-card::after {
    content: "";
    position: absolute;
    width: 7px;
    height: 7px;
    pointer-events: none;
    border-color: var(--_accent);
    border-style: solid;
    border-width: 0;
  }

  .anchor-card::before {
    top: -1px;
    left: -1px;
    border-top-width: 1.5px;
    border-left-width: 1.5px;
  }

  .anchor-card::after {
    bottom: -1px;
    right: -1px;
    border-bottom-width: 1.5px;
    border-right-width: 1.5px;
  }

  .anchor-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    height: 16px;
    font-family: var(--_mono);
    font-size: 10px;
    line-height: 16px;
  }

  .anchor-idx {
    color: var(--_accent);
    font-weight: 700;
    letter-spacing: 0.04em;
    min-width: 58px;
  }

  .anchor-grid-addr {
    color: var(--p-card-sub);
    letter-spacing: 0.04em;
  }

  .anchor-lock {
    font-size: 9.5px;
    padding: 0 5px;
    height: 15px;
    line-height: 15px;
    border-radius: 3px;
    background-color: var(--p-card-cell);
    color: var(--p-card-sub);
    min-width: 34px;
    text-align: center;
    transition: background-color 160ms var(--_ease), color 160ms var(--_ease);
  }

  .anchor-lock[data-locked="1"] {
    background-color: var(--_accent);
    color: #ffffff;
  }

  .anchor-coords {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    height: 32px;
  }

  .coord-cell {
    background-color: var(--p-card-cell);
    border-radius: 4px;
    padding: 3px 6px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
  }

  .coord-k {
    font-family: var(--_mono);
    font-size: 8.5px;
    line-height: 10px;
    color: var(--p-card-sub);
    letter-spacing: 0.05em;
  }

  .coord-v {
    font-family: var(--_mono);
    font-size: 11.5px;
    line-height: 15px;
    font-weight: 600;
    color: var(--p-ink);
    white-space: nowrap;
  }

  .anchor-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
    height: 18px;
    line-height: 18px;
    min-width: 0;
  }

  .anchor-name {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--p-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .anchor-realm {
    font-family: var(--_mono);
    font-size: 9.5px;
    color: var(--p-card-sub);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .anchor-note {
    margin: 0;
    font-size: 10.5px;
    line-height: 15px;
    height: 30px;
    color: var(--p-card-sub);
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  /* 底部轻提示带 */
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 11.5px;
    color: var(--_muted);
  }

  .foot-keys {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .kbd {
    font-family: var(--_mono);
    font-size: 10.5px;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid var(--_line);
    background-color: var(--_surface-subtle);
    color: var(--_ink);
  }

  .foot-stat {
    font-family: var(--_mono);
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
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

  @media (hover: hover) and (pointer: fine) {
    .seg-btn:hover {
      color: var(--_ink);
    }
    .grid-btn:hover {
      border-color: var(--_accent);
    }
    .node-g:hover .node-glyph {
      opacity: 1;
      color: var(--_accent);
    }
  }

  /* 窄屏响应（含 366px 手机视口零溢出、不遮图符） */
  @media (max-width: 620px) {
    .shell {
      padding: 10px;
      gap: 10px;
    }
    .subtitle {
      display: none;
    }
    .axis-label-odd {
      display: none;
    }
    .anchor-card {
      position: static;
      width: 100%;
      height: 114px;
      border-radius: 0;
      border: 0;
      border-top: 1px solid var(--p-card-border);
      padding: 9px 11px;
    }
    .anchor-card::before,
    .anchor-card::after {
      display: none;
    }
    .foot-keys {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .shell,
    .seg-btn,
    .grid-btn,
    .dot-ind,
    .plate-wrap,
    .skeleton-layer,
    .axis-label,
    .crosshair-line,
    .node-glyph,
    .node-reticle,
    .node-code,
    .anchor-card,
    .anchor-lock {
      transition: none;
    }
  }

  :host([reduced-motion]) .shell,
  :host([reduced-motion]) .seg-btn,
  :host([reduced-motion]) .grid-btn,
  :host([reduced-motion]) .dot-ind,
  :host([reduced-motion]) .plate-wrap,
  :host([reduced-motion]) .skeleton-layer,
  :host([reduced-motion]) .axis-label,
  :host([reduced-motion]) .crosshair-line,
  :host([reduced-motion]) .node-glyph,
  :host([reduced-motion]) .node-reticle,
  :host([reduced-motion]) .node-code,
  :host([reduced-motion]) .anchor-card,
  :host([reduced-motion]) .anchor-lock {
    transition: none;
  }
`;

export class DpCosmosDarkMatrix extends HTMLElement {
  static get observedAttributes() {
    return ["plate", "grid", "active", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._abort = null;
    this._plate = "cosmos";
    this._gridVisible = true;
    this._activeIndex = 12; // 默认停驻 №13 恒星光球冕 (c=6, r=3)，十字准星居中展开
    this._locked = false;
    this._replayTimer = 0;
    this._raf = 0;
    this._replayRun = 0;
    this._els = {};
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._readAttributes();
    this._bindEvents();
    this._syncAll(false);
  }

  disconnectedCallback() {
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    if (this._replayTimer) {
      clearTimeout(this._replayTimer);
      this._replayTimer = 0;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._replayRun++;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "plate") {
      this._plate = Object.hasOwn(PLATE_MODES, newVal) ? PLATE_MODES[newVal] : "cosmos";
    } else if (name === "grid") {
      this._gridVisible = newVal !== "hide" && newVal !== "false";
    } else if (name === "active") {
      const idx = Number.parseInt(newVal ?? "", 10);
      if (Number.isFinite(idx) && idx >= 0 && idx < SPECIMENS.length) {
        this._activeIndex = idx;
      }
    }
    if (this._built) this._syncAll(false);
  }

  get plate() {
    return this._plate;
  }

  set plate(val) {
    const next = Object.hasOwn(PLATE_MODES, val) ? PLATE_MODES[val] : "cosmos";
    this.setAttribute("plate", next);
  }

  get grid() {
    return this._gridVisible ? "show" : "hide";
  }

  set grid(val) {
    const show = val !== "hide" && val !== false && val !== "false";
    this.setAttribute("grid", show ? "show" : "hide");
  }

  setPlate(plate) {
    this._cancelReplay();
    const next = Object.hasOwn(PLATE_MODES, plate) ? PLATE_MODES[plate] : "cosmos";
    if (this._plate === next) return;
    this._plate = next;
    this.setAttribute("plate", next);
    this._syncPlate();
    this.dispatchEvent(new CustomEvent("dp-plate-change", { detail: { plate: next }, bubbles: true, composed: true }));
  }

  setGrid(visible) {
    this._cancelReplay();
    const show = Boolean(visible);
    if (this._gridVisible === show) return;
    this._gridVisible = show;
    this.setAttribute("grid", show ? "show" : "hide");
    this._syncGrid();
    this.dispatchEvent(new CustomEvent("dp-grid-change", { detail: { grid: show ? "show" : "hide" }, bubbles: true, composed: true }));
  }

  select(index, { lock = null, emit = true } = {}) {
    const clamped = Math.max(0, Math.min(SPECIMENS.length - 1, Number(index) || 0));
    this._activeIndex = clamped;
    if (lock !== null) this._locked = Boolean(lock);
    this._syncActive(emit);
  }

  replay() {
    this._cancelReplay();
    const runId = ++this._replayRun;
    const reduced = this._isReducedMotion();
    const stepMs = reduced ? 420 : 880;
    const seq = [
      () => {
        this._plate = "cosmos";
        this._gridVisible = false;
        this._locked = false;
        this._activeIndex = 0;
        this._syncAll(false);
      },
      () => {
        this._activeIndex = 7;
        this._syncActive(false);
      },
      () => {
        this._activeIndex = 16;
        this._syncActive(false);
      },
      () => {
        this._gridVisible = true;
        this._syncGrid();
      },
      () => {
        this._activeIndex = 17;
        this._locked = true;
        this._syncActive(false);
      },
      () => {
        this._plate = "proof";
        this._syncPlate();
      },
      () => {
        this._plate = "cosmos";
        this._locked = false;
        this._activeIndex = 12;
        this._syncAll(false);
      },
    ];
    let i = 0;
    const tick = () => {
      if (runId !== this._replayRun) return;
      seq[i]();
      i++;
      if (i < seq.length) {
        this._replayTimer = setTimeout(tick, stepMs);
      } else {
        this._replayTimer = 0;
      }
    };
    tick();
  }

  _cancelReplay() {
    this._replayRun++;
    if (this._replayTimer) {
      clearTimeout(this._replayTimer);
      this._replayTimer = 0;
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _readAttributes() {
    const p = this.getAttribute("plate");
    if (p && Object.hasOwn(PLATE_MODES, p)) this._plate = PLATE_MODES[p];
    const g = this.getAttribute("grid");
    if (g !== null) this._gridVisible = g !== "hide" && g !== "false";
    const a = this.getAttribute("active");
    if (a !== null) {
      const idx = Number.parseInt(a, 10);
      if (Number.isFinite(idx) && idx >= 0 && idx < SPECIMENS.length) this._activeIndex = idx;
    }
  }

  _buildSvgMarkup() {
    // 1. 隐形骨骼矩阵层（主网格 + 对数副刻度线 + 交点十字标 + 光锥视界斜线）
    const minorV = [];
    for (let c = 0; c < X_SCALES.length - 1; c++) {
      const x0 = colX(c);
      // log10(3) / 3 ≈ 0.159, log10(10)/3 = 0.333, log10(100)/3 = 0.667
      for (const frac of [0.333, 0.667]) {
        const xm = +(x0 + frac * COL_STEP).toFixed(2);
        minorV.push(`<line x1="${xm}" y1="${PLOT_T}" x2="${xm}" y2="${PLOT_B}" stroke="var(--p-grid-minor)" stroke-width="0.6"/>`);
      }
    }
    const minorH = [];
    for (let r = 0; r < Y_SCALES.length - 1; r++) {
      const y0 = rowY(r);
      const ym = +(y0 + 0.5 * ROW_STEP).toFixed(2);
      minorH.push(`<line x1="${PLOT_L}" y1="${ym}" x2="${PLOT_R}" y2="${ym}" stroke="var(--p-grid-minor)" stroke-width="0.6"/>`);
    }

    const majorV = X_SCALES.map((s) => {
      const x = colX(s.col);
      return `<line x1="${x}" y1="${PLOT_T}" x2="${x}" y2="${PLOT_B}" stroke="var(--p-grid-major)" stroke-width="0.75"/>`;
    }).join("");

    const majorH = Y_SCALES.map((s) => {
      const y = rowY(s.row);
      return `<line x1="${PLOT_L}" y1="${y}" x2="${PLOT_R}" y2="${y}" stroke="var(--p-grid-major)" stroke-width="0.75"/>`;
    }).join("");

    // 所有 18 枚图符所在交点的精密校准十字
    const regMarks = SPECIMENS.map((sp) => {
      const x = colX(sp.col);
      const y = rowY(sp.row);
      return `<path class="node-pin-tick" d="M${x - 4.5},${y} L${x + 4.5},${y} M${x},${y - 4.5} L${x},${y + 4.5}"/>`;
    }).join("");

    // 光锥视界线 R = c · t (log10 t = log10 R - 8.48)
    // t = 10^-6s => R = 10^2.48m (col = (2.48+9)/3 = 3.83, row = 6)
    // R = 10^21m => t = 10^12.52s (col = 10, row = (18-12.52)/4 = 1.37)
    const hzX1 = colX(3.83);
    const hzY1 = rowY(6);
    const hzX2 = colX(10);
    const hzY2 = rowY(1.37);
    const hzMidX = colX(7.35);
    const hzMidY = rowY(3.36);

    // 2. 外框刻度线与轴标（骨骼隐藏时依然保留，作为尺度参照框架）
    const topTicks = X_SCALES.map((s) => {
      const x = colX(s.col);
      const oddCls = s.col % 2 === 1 ? " axis-label-odd" : "";
      return `
        <line x1="${x}" y1="${PLOT_T - 12}" x2="${x}" y2="${PLOT_T - 5}" stroke="var(--p-ink-soft)" stroke-width="0.8"/>
        <line x1="${x}" y1="${PLOT_B + 5}" x2="${x}" y2="${PLOT_B + 10}" stroke="var(--p-ink-soft)" stroke-width="0.65" opacity="0.5"/>
        <text class="axis-label${oddCls}" data-x-col="${s.col}" x="${x}" y="${PLOT_T - 18}" text-anchor="middle">${s.short}</text>
      `;
    }).join("");

    const leftTicks = Y_SCALES.map((s) => {
      const y = rowY(s.row);
      return `
        <line x1="${PLOT_L - 18}" y1="${y}" x2="${PLOT_L - 11}" y2="${y}" stroke="var(--p-ink-soft)" stroke-width="0.8"/>
        <line x1="${PLOT_R + 5}" y1="${y}" x2="${PLOT_R + 10}" y2="${y}" stroke="var(--p-ink-soft)" stroke-width="0.65" opacity="0.5"/>
        <text class="axis-label" data-y-row="${s.row}" x="${PLOT_L - 22}" y="${y + 3}" text-anchor="end">${s.short}</text>
      `;
    }).join("");

    // 3. 18 枚原创天体与微观图符
    const nodes = SPECIMENS.map((sp, idx) => {
      const x = colX(sp.col);
      const y = rowY(sp.row);
      const draw = Object.hasOwn(GLYPH_DRAWERS, sp.glyph) ? GLYPH_DRAWERS[sp.glyph]() : `<circle r="4" fill="currentColor"/>`;
      const codeX = sp.col === 10 ? -19 : 13;
      const codeY = sp.row === 0 ? 16 : -11;
      return `
        <g class="node-g" data-index="${idx}" data-active="0" transform="translate(${x}, ${y})" role="button" aria-label="编号 ${sp.num} ${sp.name}，空间 ${formatExp(X_SCALES[sp.col].exp, "m")}，时间 ${formatExp(Y_SCALES[sp.row].exp, "s")}">
          <circle class="node-hit" cx="0" cy="0" r="24"/>
          <g class="node-reticle">
            <circle cx="0" cy="0" r="17.5" stroke-dasharray="3 2.5"/>
            <path d="M-21,0 L-16,0 M16,0 L21,0 M0,-21 L0,-16 M0,16 L0,21"/>
          </g>
          <g class="node-glyph">${draw}</g>
          <text class="node-code" x="${codeX}" y="${codeY}">${sp.num}</text>
        </g>
      `;
    }).join("");

    return `
      <svg class="matrix-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="空间尺度 10⁻⁹m 至 10²¹m 与时间演化 10⁻⁶s 至 10¹⁸s 对数尺度矩阵图谱">
        <!-- 外围裁切角标 -->
        <g stroke="var(--p-ink-soft)" stroke-width="0.7" opacity="0.45" fill="none">
          <path d="M16,24 L16,16 L24,16"/>
          <path d="M776,16 L784,16 L784,24"/>
          <path d="M16,432 L16,440 L24,440"/>
          <path d="M${PLOT_L},${PLOT_T} L${PLOT_R},${PLOT_T} M${PLOT_L},${PLOT_T} L${PLOT_L},${PLOT_B}"/>
        </g>

        <!-- 坐标轴名称 -->
        <text class="axis-title" x="${PLOT_L}" y="26">SPATIAL SCALE · 空间尺度 (m) →</text>
        <text class="axis-title" x="${PLOT_R}" y="26" text-anchor="end">LOG₁₀ MATRIX · 10⁻⁹m — 10²¹m</text>
        <text class="axis-title" x="18" y="${(PLOT_T + PLOT_B) / 2}" text-anchor="middle" transform="rotate(-90 18 ${(PLOT_T + PLOT_B) / 2})">TIME EVOLUTION · 时间演化 (s) →</text>

        <!-- 隐形骨骼矩阵层 -->
        <g class="skeleton-layer" aria-hidden="true">
          ${minorV.join("")}
          ${minorH.join("")}
          ${majorV}
          ${majorH}
          <rect x="${PLOT_L}" y="${PLOT_T}" width="${PLOT_R - PLOT_L}" height="${PLOT_B - PLOT_T}" fill="none" stroke="var(--p-grid-major)" stroke-width="0.8"/>
          <line x1="${hzX1}" y1="${hzY1}" x2="${hzX2}" y2="${hzY2}" stroke="var(--p-grid-major)" stroke-width="0.85" stroke-dasharray="4 4"/>
          <text class="horizon-label" x="${hzMidX}" y="${hzMidY - 8}" text-anchor="middle" transform="rotate(-32.5 ${hzMidX} ${hzMidY - 8})">R = c·t 光锥视界</text>
          ${regMarks}
        </g>

        <!-- 双轴刻度 -->
        <g aria-hidden="true">
          ${topTicks}
          ${leftTicks}
        </g>

        <!-- 贯穿双轴十字准星 -->
        <g class="crosshair-layer" aria-hidden="true">
          <line id="ch-v" class="crosshair-line" x1="${colX(6)}" y1="${PLOT_T - 12}" x2="${colX(6)}" y2="${PLOT_B + 5}"/>
          <line id="ch-h" class="crosshair-line" x1="${PLOT_L - 18}" y1="${rowY(3)}" x2="${PLOT_R + 5}" y2="${rowY(3)}"/>
          <g id="pill-x" transform="translate(${colX(6)}, ${PLOT_T - 29})">
            <rect class="axis-pill-bg" x="-21" y="-1" width="42" height="15" rx="3"/>
            <text id="pill-x-txt" class="axis-pill-text" x="0" y="10" text-anchor="middle">10⁹</text>
          </g>
          <g id="pill-y" transform="translate(${PLOT_L - 58}, ${rowY(3) - 7.5})">
            <rect class="axis-pill-bg" x="0" y="0" width="38" height="15" rx="3"/>
            <text id="pill-y-txt" class="axis-pill-text" x="19" y="10.5" text-anchor="middle">10⁶</text>
          </g>
        </g>

        <!-- 18 枚星散图符节点 -->
        <g id="nodes-layer">
          ${nodes}
        </g>
      </svg>
    `;
  }

  _buildDom() {
    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <section class="shell" aria-label="杉浦黑底尺度矩阵图谱面板">
        <header class="bar">
          <div class="brand">
            <span class="folio-tag">PLATE 07</span>
            <h2 class="title">全宇宙尺度矩阵</h2>
            <span class="subtitle">10⁻⁹m — 10²¹m × 10⁻⁶s — 10¹⁸s</span>
          </div>
          <div class="controls">
            <div class="seg-group" role="group" aria-label="印版显色模式">
              <button type="button" class="seg-btn" id="btn-cosmos" aria-pressed="true">杉浦黑底</button>
              <button type="button" class="seg-btn" id="btn-proof" aria-pressed="false">校样白底</button>
            </div>
            <button type="button" class="grid-btn" id="btn-grid" aria-pressed="true">
              <span class="dot-ind" aria-hidden="true"></span>
              <span id="grid-btn-label">骨骼线：显</span>
            </button>
          </div>
        </header>

        <div class="plate-wrap" id="plate-wrap" data-plate="cosmos" data-grid="show" data-dp-clip-ok="1" tabindex="0" role="application" aria-label="对数尺度矩阵画板，可用方向键在 18 枚图符间游走，回车锁定当前读数，G 键显隐骨骼线，M 键切换黑白印版">
          <div class="canvas-box" id="canvas-box">
            <div class="spine-seam" aria-hidden="true"></div>
            ${this._buildSvgMarkup()}
          </div>

          <aside class="anchor-card" id="anchor-card" data-dp-clip-ok="1" aria-label="固定锚点坐标读数卡">
            <div class="anchor-top">
              <span class="anchor-idx" id="a-idx">№ 13 / 18</span>
              <span class="anchor-grid-addr" id="a-addr">C06 · R03</span>
              <span class="anchor-lock" id="a-lock" data-locked="0">游走</span>
            </div>
            <div class="anchor-coords">
              <div class="coord-cell">
                <span class="coord-k">X 空间尺度</span>
                <span class="coord-v" id="a-x">10⁹ m</span>
              </div>
              <div class="coord-cell">
                <span class="coord-k">Y 时间演化</span>
                <span class="coord-v" id="a-y">10⁶ s</span>
              </div>
            </div>
            <div class="anchor-head">
              <span class="anchor-name" id="a-name">恒星光球冕</span>
              <span class="anchor-realm" id="a-realm">恒星活动</span>
            </div>
            <p class="anchor-note" id="a-note" data-dp-clip-ok="1">十亿米光球在数十日自转周期里翻涌磁环与日冕羽流。</p>
          </aside>
        </div>

        <footer class="foot">
          <div class="foot-keys">
            <span><kbd class="kbd">↑↓←→</kbd> 网格游走</span>
            <span><kbd class="kbd">Enter</kbd> 锁定坐标</span>
            <span><kbd class="kbd">G</kbd> 显隐骨骼</span>
            <span><kbd class="kbd">M</kbd> 黑白印版</span>
          </div>
          <span class="foot-stat" id="foot-stat">18 枚图符 · 0px 锚点位移</span>
        </footer>

        <div class="sr-only" id="live-region" aria-live="polite" aria-atomic="true"></div>
      </section>
    `;

    const q = (id) => this.shadowRoot.getElementById(id);
    this._els = {
      btnCosmos: q("btn-cosmos"),
      btnProof: q("btn-proof"),
      btnGrid: q("btn-grid"),
      gridBtnLabel: q("grid-btn-label"),
      plateWrap: q("plate-wrap"),
      canvasBox: q("canvas-box"),
      chV: q("ch-v"),
      chH: q("ch-h"),
      pillX: q("pill-x"),
      pillXTxt: q("pill-x-txt"),
      pillY: q("pill-y"),
      pillYTxt: q("pill-y-txt"),
      aIdx: q("a-idx"),
      aAddr: q("a-addr"),
      aLock: q("a-lock"),
      aX: q("a-x"),
      aY: q("a-y"),
      aName: q("a-name"),
      aRealm: q("a-realm"),
      aNote: q("a-note"),
      footStat: q("foot-stat"),
      live: q("live-region"),
      nodeEls: [...this.shadowRoot.querySelectorAll(".node-g")],
      xTickEls: [...this.shadowRoot.querySelectorAll("[data-x-col]")],
      yTickEls: [...this.shadowRoot.querySelectorAll("[data-y-row]")],
    };
  }

  _bindEvents() {
    if (this._abort) this._abort.abort();
    this._abort = new AbortController();
    const sig = this._abort.signal;

    this._els.btnCosmos.addEventListener("click", () => this.setPlate("cosmos"), { signal: sig });
    this._els.btnProof.addEventListener("click", () => this.setPlate("proof"), { signal: sig });
    this._els.btnGrid.addEventListener("click", () => this.setGrid(!this._gridVisible), { signal: sig });

    // 图符指针悬停与点击锁定
    for (const nodeEl of this._els.nodeEls) {
      const idx = Number(nodeEl.getAttribute("data-index"));
      nodeEl.addEventListener(
        "pointerenter",
        (e) => {
          if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
          if (this._locked) return;
          this._cancelReplay();
          if (this._activeIndex !== idx) {
            this._activeIndex = idx;
            this._syncActive(true);
          }
        },
        { signal: sig }
      );
      nodeEl.addEventListener(
        "click",
        (e) => {
          e.stopPropagation();
          this._cancelReplay();
          if (this._activeIndex === idx && this._locked) {
            this._locked = false;
          } else {
            this._activeIndex = idx;
            this._locked = true;
          }
          this._syncActive(true);
        },
        { signal: sig }
      );
    }

    // 点击画布空白区域解除锁定
    this._els.canvasBox.addEventListener(
      "click",
      () => {
        if (!this._locked) return;
        this._cancelReplay();
        this._locked = false;
        this._syncActive(true);
      },
      { signal: sig }
    );

    // 键盘方向键在二维网格上就近游走
    this._els.plateWrap.addEventListener(
      "keydown",
      (e) => {
        const key = e.key;
        if (key === "ArrowRight" || key === "ArrowLeft" || key === "ArrowUp" || key === "ArrowDown") {
          e.preventDefault();
          this._cancelReplay();
          const next = this._findNeighbor(key);
          if (next !== this._activeIndex) {
            this._activeIndex = next;
            this._syncActive(true);
          }
        } else if (key === "Home") {
          e.preventDefault();
          this._cancelReplay();
          this._activeIndex = 0;
          this._syncActive(true);
        } else if (key === "End") {
          e.preventDefault();
          this._cancelReplay();
          this._activeIndex = SPECIMENS.length - 1;
          this._syncActive(true);
        } else if (key === "Enter" || key === " ") {
          e.preventDefault();
          this._cancelReplay();
          this._locked = !this._locked;
          this._syncActive(true);
        } else if (key === "Escape") {
          if (this._locked) {
            e.preventDefault();
            this._locked = false;
            this._syncActive(true);
          }
        } else if (key === "g" || key === "G") {
          e.preventDefault();
          this.setGrid(!this._gridVisible);
        } else if (key === "m" || key === "M") {
          e.preventDefault();
          this.setPlate(this._plate === "cosmos" ? "proof" : "cosmos");
        }
      },
      { signal: sig }
    );
  }

  _findNeighbor(dir) {
    const cur = SPECIMENS[this._activeIndex];
    let bestIdx = -1;
    let bestScore = Infinity;

    for (let i = 0; i < SPECIMENS.length; i++) {
      if (i === this._activeIndex) continue;
      const sp = SPECIMENS[i];
      const dx = sp.col - cur.col;
      const dy = sp.row - cur.row;

      let valid = false;
      let primary = 0;
      let secondary = 0;
      if (dir === "ArrowRight" && dx > 0) {
        valid = true;
        primary = dx;
        secondary = Math.abs(dy);
      } else if (dir === "ArrowLeft" && dx < 0) {
        valid = true;
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (dir === "ArrowUp" && dy < 0) {
        valid = true;
        primary = -dy;
        secondary = Math.abs(dx);
      } else if (dir === "ArrowDown" && dy > 0) {
        valid = true;
        primary = dy;
        secondary = Math.abs(dx);
      }
      if (!valid) continue;
      const score = primary * 1.0 + secondary * 1.65;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1) return bestIdx;
    // 若已到边缘，按编号循环步进，保证键盘永不死角
    if (dir === "ArrowRight" || dir === "ArrowUp") {
      return (this._activeIndex + 1) % SPECIMENS.length;
    }
    return (this._activeIndex - 1 + SPECIMENS.length) % SPECIMENS.length;
  }

  _syncPlate() {
    const isCosmos = this._plate === "cosmos";
    this._els.plateWrap.setAttribute("data-plate", this._plate);
    this._els.btnCosmos.setAttribute("aria-pressed", String(isCosmos));
    this._els.btnProof.setAttribute("aria-pressed", String(!isCosmos));
  }

  _syncGrid() {
    this._els.plateWrap.setAttribute("data-grid", this._gridVisible ? "show" : "hide");
    this._els.btnGrid.setAttribute("aria-pressed", String(this._gridVisible));
    this._els.gridBtnLabel.textContent = this._gridVisible ? "骨骼线：显" : "骨骼线：隐";
  }

  _syncActive(emit) {
    const sp = SPECIMENS[this._activeIndex];
    const xMeta = X_SCALES[sp.col];
    const yMeta = Y_SCALES[sp.row];
    const x = colX(sp.col);
    const y = rowY(sp.row);

    // 十字准星与双轴高亮刻度胶囊
    this._els.chV.setAttribute("x1", String(x));
    this._els.chV.setAttribute("x2", String(x));
    this._els.chH.setAttribute("y1", String(y));
    this._els.chH.setAttribute("y2", String(y));
    this._els.pillX.setAttribute("transform", `translate(${x}, ${PLOT_T - 29})`);
    this._els.pillXTxt.textContent = xMeta.short;
    this._els.pillY.setAttribute("transform", `translate(${PLOT_L - 58}, ${y - 7.5})`);
    this._els.pillYTxt.textContent = yMeta.short;

    // 轴标高亮
    for (const el of this._els.xTickEls) {
      el.classList.toggle("axis-tick-active", Number(el.getAttribute("data-x-col")) === sp.col);
    }
    for (const el of this._els.yTickEls) {
      el.classList.toggle("axis-tick-active", Number(el.getAttribute("data-y-row")) === sp.row);
    }

    // 节点高亮
    for (let i = 0; i < this._els.nodeEls.length; i++) {
      this._els.nodeEls[i].setAttribute("data-active", i === this._activeIndex ? "1" : "0");
    }

    // 右下角固定锚点读数卡（全部 textContent 更新，尺寸纹丝不动）
    const xText = formatExp(xMeta.exp, "m");
    const yText = formatExp(yMeta.exp, "s");
    const cCode = String(sp.col).padStart(2, "0");
    const rCode = String(sp.row).padStart(2, "0");

    this._els.aIdx.textContent = `№ ${sp.num} / ${SPECIMENS.length}`;
    this._els.aAddr.textContent = `C${cCode} · R${rCode}`;
    this._els.aLock.textContent = this._locked ? "锁定" : "游走";
    this._els.aLock.setAttribute("data-locked", this._locked ? "1" : "0");
    this._els.aX.textContent = xText;
    this._els.aY.textContent = yText;
    this._els.aName.textContent = sp.name;
    this._els.aRealm.textContent = sp.realm;
    this._els.aNote.textContent = sp.note;

    this._els.footStat.textContent = `交点 (${cCode},${rCode}) · ${xMeta.tag} × ${yMeta.tag}`;
    this._els.live.textContent = `第 ${sp.num} 项 ${sp.name}，空间尺度 ${xText}，时间演化 ${yText}${this._locked ? "，已锁定" : ""}`;

    if (emit) {
      this.dispatchEvent(
        new CustomEvent("dp-select", {
          detail: {
            index: this._activeIndex,
            id: sp.id,
            num: sp.num,
            name: sp.name,
            xExp: xMeta.exp,
            yExp: yMeta.exp,
            col: sp.col,
            row: sp.row,
            locked: this._locked,
          },
          bubbles: true,
          composed: true,
        })
      );
    }
  }

  _syncAll(emit) {
    this._syncPlate();
    this._syncGrid();
    this._syncActive(emit);
  }
}

if (!customElements.get("dp-cosmos-dark-matrix")) {
  customElements.define("dp-cosmos-dark-matrix", DpCosmosDarkMatrix);
}
