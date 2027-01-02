// <dp-nordic-grid-editorial> — 北欧建筑编辑风产品规格陈列板（零依赖原生 Web Component）
// 以 0px 阴影、1px 极细发丝贯穿线、等宽两位序号（01–04）与精密网格比例组织规格参数，
// 支持键盘与点击平稳推开技术剖面图与材质参数表，并一键对比「常见圆角阴影堆叠卡 vs 北欧无影发丝网格」。

const ITEMS = [
  {
    id: "lju-01",
    index: "01",
    code: "LJU-01",
    zh: {
      name: "桦木折光壁灯",
      category: "照明 · 墙面",
      dims: "420 × 96 × 64 mm",
      material: "蒸汽弯桦木 / 阳极铝",
      scale: "比例 1:8 · 侧剖面",
      note: "3.2 mm 蒸汽弯桦木薄板借重力与铝轨咬合，光源藏于背面折缝，让漫射光沿墙面匀速滑落。",
      specs: [
        { k: "色温与显色", v: "2700 K · Ra 97" },
        { k: "额定光通量", v: "680 lm (5–100%)" },
        { k: "表面处理", v: "冷压亚麻油哑光" },
        { k: "单体净重", v: "1.42 kg" },
      ],
      swatches: [
        { label: "原色桦木", hex: "#DDD3C2" },
        { label: "阳极本铝", hex: "#B9B5AC" },
        { label: "暖白漫射", hex: "#F5ECD8" },
      ],
      callout: "118° 墙面漫射角 · 离墙 18 mm",
    },
    en: {
      name: "Birch Fold Wall Sconce",
      category: "LIGHTING · WALL",
      dims: "420 × 96 × 64 mm",
      material: "Steam-bent Birch / Aluminum",
      scale: "SCALE 1:8 · SECTION",
      note: "A 3.2 mm steam-bent birch ply locks onto an anodized track, concealing the diode so light washes evenly down the wall.",
      specs: [
        { k: "Color Temp / CRI", v: "2700 K · Ra 97" },
        { k: "Luminous Flux", v: "680 lm (5–100%)" },
        { k: "Surface Finish", v: "Cold-pressed Linseed Oil" },
        { k: "Net Mass", v: "1.42 kg" },
      ],
      swatches: [
        { label: "Raw Birch", hex: "#DDD3C2" },
        { label: "Anodized Alu", hex: "#B9B5AC" },
        { label: "Warm Diffuser", hex: "#F5ECD8" },
      ],
      callout: "118° WASH ANGLE · 18 mm OFFSET",
    },
  },
  {
    id: "aku-02",
    index: "02",
    code: "AKU-02",
    zh: {
      name: "岩灰吸音格栅",
      category: "声学 · 吊顶",
      dims: "1200 × 240 × 28 mm",
      material: "再生羊毛毡 / 哑光钢索",
      scale: "比例 1:12 · 正立面",
      note: "垂直悬挂的压制羊毛肋片以 48 mm 等距排布，无需厚重背板即可吸收中高频混响，守住空间净高。",
      specs: [
        { k: "降噪系数", v: "NRC 0.85 (500–2k Hz)" },
        { k: "纤维密度", v: "2400 g/m² 压制毡" },
        { k: "悬挂系统", v: "Ø1.2 mm 锁扣钢索" },
        { k: "防火等级", v: "EN 13501-1 B-s1,d0" },
      ],
      swatches: [
        { label: "北岩灰毡", hex: "#8B8880" },
        { label: "暖灰混纺", hex: "#B5B1A7" },
        { label: "哑黑钢件", hex: "#383733" },
      ],
      callout: "48 mm 等距肋片 · 声波衰减区",
    },
    en: {
      name: "Slate Acoustic Baffle",
      category: "ACOUSTIC · CEILING",
      dims: "1200 × 240 × 28 mm",
      material: "Recycled Wool Felt / Steel",
      scale: "SCALE 1:12 · ELEVATION",
      note: "Vertically suspended felt fins spaced at 48 mm pitch attenuate mid-to-high reverberation while preserving ceiling height.",
      specs: [
        { k: "Absorption", v: "NRC 0.85 (500–2k Hz)" },
        { k: "Felt Density", v: "2400 g/m² Pressed" },
        { k: "Suspension", v: "Ø1.2 mm Lock Cable" },
        { k: "Fire Rating", v: "EN 13501-1 B-s1,d0" },
      ],
      swatches: [
        { label: "Slate Felt", hex: "#8B8880" },
        { label: "Ash Weave", hex: "#B5B1A7" },
        { label: "Matte Steel", hex: "#383733" },
      ],
      callout: "48 mm FIN PITCH · ATTENUATION ZONE",
    },
  },
  {
    id: "ben-03",
    index: "03",
    code: "BEN-03",
    zh: {
      name: "原橡折叠长凳",
      category: "家具 · 廊道",
      dims: "1480 × 360 × 440 mm",
      material: "FSC 白橡 / 实心黄铜轴",
      scale: "比例 1:16 · 展开剖面",
      note: "两枚实心黄铜限位轴精准锁定 12° 外撇腿架，展开无需紧固件，收折后 62 mm 平贴墙面。",
      specs: [
        { k: "静态承重", v: "260 kg 均布荷载" },
        { k: "折叠厚度", v: "62 mm 贴墙收纳" },
        { k: "铰链结构", v: "CNC 实心黄铜插销" },
        { k: "木材含水率", v: "8.5% ± 0.5%" },
      ],
      swatches: [
        { label: "白橡直纹", hex: "#C8B69B" },
        { label: "拉丝黄铜", hex: "#B3935B" },
        { label: "软木脚垫", hex: "#9E8466" },
      ],
      callout: "12° 外撇腿架 · 座高 440 mm",
    },
    en: {
      name: "Raw Oak Folding Bench",
      category: "FURNITURE · CORRIDOR",
      dims: "1480 × 360 × 440 mm",
      material: "FSC White Oak / Solid Brass",
      scale: "SCALE 1:16 · SECTION",
      note: "Two milled brass pivot pins lock the 12° splayed legs without exposed screws, folding flat to 62 mm along corridor walls.",
      specs: [
        { k: "Static Load", v: "260 kg Distributed" },
        { k: "Folded Depth", v: "62 mm Wall Profile" },
        { k: "Pivot Hardware", v: "CNC Solid Brass Pin" },
        { k: "Moisture Rate", v: "8.5% ± 0.5%" },
      ],
      swatches: [
        { label: "White Oak", hex: "#C8B69B" },
        { label: "Brushed Brass", hex: "#B3935B" },
        { label: "Cork Pad", hex: "#9E8466" },
      ],
      callout: "12° LEG SPLAY · 440 mm SEAT HEIGHT",
    },
  },
  {
    id: "tid-04",
    index: "04",
    code: "TID-04",
    zh: {
      name: "铸铝桌面时钟",
      category: "器物 · 桌面",
      dims: "112 × 112 × 38 mm",
      material: "喷砂再生铝 / 矿物玻璃",
      scale: "比例 1:3 · 双视图",
      note: "一体压铸铝块自带 8° 视线仰角，盘面省去全部数字，仅保留 12 枚蚀刻刻度与 0.8 mm 等宽指针。",
      specs: [
        { k: "机芯精度", v: "±15 s / 月 静音扫秒" },
        { k: "视线仰角", v: "8.0° 一体铸造斜底" },
        { k: "喷砂粒度", v: "180# 玻璃微珠雾面" },
        { k: "连续续航", v: "24 个月 (AA × 1)" },
      ],
      swatches: [
        { label: "雾面再生铝", hex: "#C8C6C0" },
        { label: "蚀刻石墨针", hex: "#2C2B28" },
        { label: "暖铜秒针", hex: "#A4643E" },
      ],
      callout: "8.0° 视线仰角 · Ø96 mm 盘面",
    },
    en: {
      name: "Cast Aluminum Desk Clock",
      category: "OBJECT · DESK",
      dims: "112 × 112 × 38 mm",
      material: "Bead-blasted Alu / Mineral Glass",
      scale: "SCALE 1:3 · ORTHOGRAPHIC",
      note: "A single recycled-aluminum casting sets an 8° reading tilt, stripping numerals down to 12 etched ticks and 0.8 mm hands.",
      specs: [
        { k: "Movement", v: "±15 s/mo Silent Sweep" },
        { k: "Viewing Tilt", v: "8.0° Integral Wedge" },
        { k: "Blast Grit", v: "180# Glass Bead Matte" },
        { k: "Battery Life", v: "24 Months (1 × AA)" },
      ],
      swatches: [
        { label: "Recycled Alu", hex: "#C8C6C0" },
        { label: "Etched Ink", hex: "#2C2B28" },
        { label: "Copper Hand", hex: "#A4643E" },
      ],
      callout: "8.0° VIEWING TILT · Ø96 mm DIAL",
    },
  },
];

const UI_COPY = {
  zh: {
    eyebrow: "SPEC. ARCHIVE · 2027",
    title: "北欧建筑规格陈列板",
    subtitle: "零阴影 · 1px 贯穿发丝线 · 等宽两位序号",
    modeNordic: "北欧发丝网格",
    modeShadowed: "阴影堆叠卡",
    gridLabel: "网格标尺",
    colIndex: "序号",
    colObject: "物件与代号",
    colDims: "外廓尺寸",
    colMaterial: "核心材质",
    sectionLabel: "技术剖面",
    specsLabel: "材质与规格参数",
    swatchesLabel: "表面色票",
    hintKeys: "点击或按 ↑ ↓ / 1–4 键切换规格条目",
    metricsNordic: [
      { k: "卡片阴影", v: "0 层（纯平面秩序）" },
      { k: "结构分隔", v: "1px 贯穿发丝线" },
      { k: "圆角约束", v: "克制硬朗 · 零框套框" },
      { k: "扫描效率", v: "等宽序号对齐视线" },
    ],
    metricsShadowed: [
      { k: "卡片阴影", v: "3 层柔影堆叠" },
      { k: "结构分隔", v: "12px 断层间距" },
      { k: "圆角约束", v: "16px 嵌套白卡框" },
      { k: "扫描效率", v: "边界割裂 · 视觉噪点高" },
    ],
    announceExpanded: (idx, name) => `已展开第 ${idx} 项：${name}`,
    announceMode: (m) =>
      m === "nordic"
        ? "已切换为北欧无影发丝网格规范"
        : "已切换为常见圆角阴影堆叠卡对照",
    announceGrid: (on) => (on ? "已显示 12 列建筑网格参考线" : "已隐藏网格参考线"),
  },
  en: {
    eyebrow: "SPEC. ARCHIVE · 2027",
    title: "Nordic Editorial Spec Ledger",
    subtitle: "Zero shadow · 1px continuous hairlines · Tabular index",
    modeNordic: "Nordic Hairline",
    modeShadowed: "Shadowed Cards",
    gridLabel: "Grid",
    colIndex: "NO.",
    colObject: "OBJECT / CODE",
    colDims: "DIMENSIONS",
    colMaterial: "PRIMARY MATERIAL",
    sectionLabel: "ORTHOGRAPHIC SECTION",
    specsLabel: "MATERIAL & SPECIFICATIONS",
    swatchesLabel: "FINISH SWATCHES",
    hintKeys: "Click or use ↑ ↓ / 1–4 keys to inspect entries",
    metricsNordic: [
      { k: "Elevation", v: "0 shadows (flat plane)" },
      { k: "Division", v: "1px continuous rules" },
      { k: "Geometry", v: "Crisp · No nested boxes" },
      { k: "Scanning", v: "Tabular index alignment" },
    ],
    metricsShadowed: [
      { k: "Elevation", v: "3-layer drop shadows" },
      { k: "Division", v: "12px floating card gaps" },
      { k: "Geometry", v: "16px boxed-in-box cards" },
      { k: "Scanning", v: "Fragmented visual noise" },
    ],
    announceExpanded: (idx, name) => `Expanded item ${idx}: ${name}`,
    announceMode: (m) =>
      m === "nordic"
        ? "Switched to Nordic shadow-free hairline grid"
        : "Switched to conventional rounded shadow cards comparison",
    announceGrid: (on) => (on ? "12-column architectural grid visible" : "Grid guide hidden"),
  },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderDiagramSvg(id) {
  switch (id) {
    case "lju-01":
      return `<svg class="blueprint-svg" viewBox="0 0 280 144" role="img" aria-hidden="true">
        <line x1="20" y1="22" x2="260" y2="22" class="bp-axis"/>
        <line x1="20" y1="118" x2="260" y2="118" class="bp-axis"/>
        <!-- Wall datum -->
        <line x1="56" y1="16" x2="56" y2="128" class="bp-wall"/>
        <path d="M48 24 L56 16 M48 38 L56 30 M48 52 L56 44 M48 66 L56 58 M48 80 L56 72 M48 94 L56 86 M48 108 L56 100 M48 122 L56 114" class="bp-hatch"/>
        <!-- Anodized aluminum rail -->
        <rect x="56" y="48" width="16" height="44" class="bp-fill-subtle"/>
        <rect x="56" y="48" width="16" height="44" class="bp-solid"/>
        <!-- LED source -->
        <rect x="72" y="61" width="6" height="18" class="bp-accent-fill"/>
        <!-- Steam-bent birch fold -->
        <path d="M64 42 L104 42 C116 42 122 48 122 60 L122 86 C122 96 114 102 102 102 L68 102" class="bp-thick"/>
        <!-- Beam wash cone -->
        <path d="M78 64 L224 26 M78 76 L224 114" class="bp-accent-dash"/>
        <path d="M188 36 A 118 118 0 0 1 188 104" class="bp-accent-arc"/>
        <!-- Dimension lines -->
        <line x1="56" y1="132" x2="122" y2="132" class="bp-dim"/>
        <line x1="56" y1="128" x2="56" y2="136" class="bp-dim"/>
        <line x1="122" y1="106" x2="122" y2="136" class="bp-dim"/>
        <text x="89" y="141" text-anchor="middle" class="bp-text">64 mm</text>
        <text x="210" y="74" text-anchor="middle" class="bp-text-accent">118°</text>
        <text x="95" y="34" text-anchor="middle" class="bp-text">3.2 mm BIRCH</text>
      </svg>`;
    case "aku-02":
      return `<svg class="blueprint-svg" viewBox="0 0 280 144" role="img" aria-hidden="true">
        <!-- Ceiling datum -->
        <line x1="24" y1="22" x2="256" y2="22" class="bp-wall"/>
        <path d="M32 22 L38 14 M52 22 L58 14 M72 22 L78 14 M92 22 L98 14 M112 22 L118 14 M132 22 L138 14 M152 22 L158 14 M172 22 L178 14 M192 22 L198 14 M212 22 L218 14 M232 22 L238 14" class="bp-hatch"/>
        <!-- Suspension cables -->
        <line x1="60" y1="22" x2="60" y2="48" class="bp-dim"/>
        <line x1="100" y1="22" x2="100" y2="48" class="bp-dim"/>
        <line x1="140" y1="22" x2="140" y2="48" class="bp-dim"/>
        <line x1="180" y1="22" x2="180" y2="48" class="bp-dim"/>
        <line x1="220" y1="22" x2="220" y2="48" class="bp-dim"/>
        <!-- Acoustic felt fins -->
        <rect x="52" y="48" width="16" height="62" class="bp-fill-subtle"/>
        <rect x="52" y="48" width="16" height="62" class="bp-solid"/>
        <rect x="92" y="48" width="16" height="62" class="bp-fill-subtle"/>
        <rect x="92" y="48" width="16" height="62" class="bp-solid"/>
        <rect x="132" y="48" width="16" height="62" class="bp-fill-subtle"/>
        <rect x="132" y="48" width="16" height="62" class="bp-solid"/>
        <rect x="172" y="48" width="16" height="62" class="bp-fill-subtle"/>
        <rect x="172" y="48" width="16" height="62" class="bp-solid"/>
        <rect x="212" y="48" width="16" height="62" class="bp-fill-subtle"/>
        <rect x="212" y="48" width="16" height="62" class="bp-solid"/>
        <!-- Acoustic wave attenuation -->
        <path d="M26 84 Q 44 64, 60 80 T 100 78 T 140 79 T 180 79 T 220 79 T 254 79" class="bp-accent-arc"/>
        <!-- Pitch dimension -->
        <line x1="100" y1="124" x2="140" y2="124" class="bp-dim"/>
        <line x1="100" y1="114" x2="100" y2="128" class="bp-dim"/>
        <line x1="140" y1="114" x2="140" y2="128" class="bp-dim"/>
        <text x="120" y="138" text-anchor="middle" class="bp-text">48 mm PITCH</text>
        <text x="234" y="96" class="bp-text-accent">0.85</text>
      </svg>`;
    case "ben-03":
      return `<svg class="blueprint-svg" viewBox="0 0 280 144" role="img" aria-hidden="true">
        <!-- Floor datum -->
        <line x1="20" y1="118" x2="260" y2="118" class="bp-wall"/>
        <!-- Seat top plank -->
        <rect x="44" y="46" width="146" height="10" class="bp-fill-subtle"/>
        <rect x="44" y="46" width="146" height="10" class="bp-thick"/>
        <!-- Splayed legs (12 deg) -->
        <line x1="66" y1="56" x2="52" y2="118" class="bp-thick"/>
        <line x1="168" y1="56" x2="182" y2="118" class="bp-thick"/>
        <!-- Cross stretcher -->
        <line x1="61" y1="84" x2="173" y2="84" class="bp-solid"/>
        <!-- Brass pivot pins -->
        <circle cx="66" cy="56" r="4.5" class="bp-accent-fill"/>
        <circle cx="168" cy="56" r="4.5" class="bp-accent-fill"/>
        <!-- Folded profile ghost on right -->
        <rect x="228" y="34" width="14" height="84" class="bp-accent-dash"/>
        <line x1="228" y1="126" x2="242" y2="126" class="bp-dim"/>
        <text x="235" y="138" text-anchor="middle" class="bp-text">62 mm</text>
        <!-- Seat height dimension -->
        <line x1="28" y1="46" x2="28" y2="118" class="bp-dim"/>
        <line x1="24" y1="46" x2="36" y2="46" class="bp-dim"/>
        <line x1="24" y1="118" x2="36" y2="118" class="bp-dim"/>
        <text x="116" y="36" text-anchor="middle" class="bp-text">1480 mm OAK PLANK</text>
        <text x="116" y="106" text-anchor="middle" class="bp-text-accent">12° SPLAY · BRASS AXIS</text>
      </svg>`;
    case "tid-04":
    default:
      return `<svg class="blueprint-svg" viewBox="0 0 280 144" role="img" aria-hidden="true">
        <!-- Front elevation (left) -->
        <rect x="34" y="24" width="90" height="90" rx="4" class="bp-fill-subtle"/>
        <rect x="34" y="24" width="90" height="90" rx="4" class="bp-solid"/>
        <circle cx="79" cy="69" r="34" class="bp-solid"/>
        <!-- 12 ticks -->
        <line x1="79" y1="38" x2="79" y2="44" class="bp-solid"/>
        <line x1="79" y1="94" x2="79" y2="100" class="bp-solid"/>
        <line x1="48" y1="69" x2="54" y2="69" class="bp-solid"/>
        <line x1="104" y1="69" x2="110" y2="69" class="bp-solid"/>
        <!-- Hands -->
        <line x1="79" y1="69" x2="79" y2="49" class="bp-thick"/>
        <line x1="79" y1="69" x2="96" y2="69" class="bp-solid"/>
        <line x1="79" y1="69" x2="64" y2="85" class="bp-accent-arc"/>
        <circle cx="79" cy="69" r="2.5" class="bp-accent-fill"/>
        <!-- Projection guide -->
        <line x1="128" y1="24" x2="178" y2="24" class="bp-axis"/>
        <line x1="128" y1="114" x2="178" y2="114" class="bp-axis"/>
        <!-- Side wedge section (right, 8 deg tilt) -->
        <line x1="162" y1="114" x2="254" y2="114" class="bp-wall"/>
        <polygon points="184,114 218,114 230,26 196,26" class="bp-fill-subtle"/>
        <polygon points="184,114 218,114 230,26 196,26" class="bp-thick"/>
        <line x1="184" y1="114" x2="184" y2="26" class="bp-accent-dash"/>
        <text x="79" y="132" text-anchor="middle" class="bp-text">112 × 112 mm</text>
        <text x="208" y="132" text-anchor="middle" class="bp-text-accent">8.0° TILT</text>
      </svg>`;
  }
}

const STYLE_CSS = `
:host {
  display: block;
  width: 100%;
  max-width: 840px;
  min-width: 0;
  box-sizing: border-box;
  container-type: inline-size;

  --_bg: var(--dp-surface, #f7f5f0);
  --_bg-subtle: var(--dp-surface-subtle, #eeebe3);
  --_ink: var(--dp-ink, #1f1e1b);
  --_muted: var(--dp-muted, #6f6c64);
  --_accent: var(--dp-accent, #8b5a3c);
  --_line: var(--dp-line, rgba(31, 30, 27, 0.14));
  --_radius: var(--dp-radius, 2px);
  --_font: var(--dp-font, "Inter", -apple-system, "PingFang SC", system-ui, sans-serif);
  --_mono: "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, monospace;
  --_ease: cubic-bezier(0.22, 1, 0.36, 1);

  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_bg: var(--dp-surface, #171715);
  --_bg-subtle: var(--dp-surface-subtle, #22211e);
  --_ink: var(--dp-ink, #f0ede6);
  --_muted: var(--dp-muted, #9a968c);
  --_accent: var(--dp-accent, #c78b62);
  --_line: var(--dp-line, rgba(240, 237, 230, 0.14));
}

*, *::before, *::after {
  box-sizing: border-box;
}

.ledger {
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: var(--_bg);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: none;
  transition: background-color 280ms var(--_ease),
              border-color 280ms var(--_ease),
              border-radius 280ms var(--_ease),
              padding 280ms var(--_ease);
}

/* 12-column architectural grid guide overlay */
.grid-guide {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  pointer-events: none;
  opacity: 0;
  z-index: 3;
  transition: opacity 220ms var(--_ease);
}

.ledger[data-grid="true"] .grid-guide {
  opacity: 1;
}

.grid-col {
  border-right: 1px dashed var(--_accent);
  opacity: 0.22;
  position: relative;
}

.grid-col:last-child {
  border-right: 0;
}

.grid-col::before {
  content: attr(data-col);
  position: absolute;
  top: 2px;
  right: 3px;
  font: 500 9px/1 var(--_mono);
  color: var(--_accent);
  font-variant-numeric: tabular-nums;
}

/* Masthead */
.masthead {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  justify-content: space-between;
  border-bottom: 1px solid var(--_line);
  min-width: 0;
}

.masthead-brand {
  flex: 1 1 260px;
  min-width: 0;
  padding: 18px 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.eyebrow {
  font: 500 10px/1.3 var(--_mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.title-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.title {
  margin: 0;
  font-size: 17px;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.subtitle {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--_muted);
}

.masthead-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 14px 20px;
  border-left: 1px solid var(--_line);
  min-width: 0;
}

.mode-switch {
  display: inline-flex;
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  background-color: var(--_bg-subtle);
  padding: 2px;
  gap: 2px;
  max-width: 100%;
}

.ctrl-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font-family: var(--_font);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  padding: 6px 10px;
  border-radius: calc(var(--_radius) * 0.75);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 180ms var(--_ease),
              color 180ms var(--_ease),
              border-color 180ms var(--_ease),
              transform 120ms var(--_ease);
}

.ctrl-btn:active {
  transform: scale(0.97);
}

.ctrl-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

.ctrl-btn[aria-pressed="true"] {
  background-color: var(--_bg);
  color: var(--_ink);
  box-shadow: inset 0 0 0 1px var(--_line);
}

.grid-btn {
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  padding: 6px 10px;
  font-family: var(--_mono);
  font-size: 11px;
  letter-spacing: 0.03em;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.grid-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--_muted);
  opacity: 0.45;
  transition: background-color 180ms var(--_ease), opacity 180ms var(--_ease);
}

.grid-btn[aria-pressed="true"] {
  border-color: var(--_accent);
  color: var(--_accent);
  background-color: var(--_bg-subtle);
  box-shadow: none;
}

.grid-btn[aria-pressed="true"] .grid-dot {
  background-color: var(--_accent);
  opacity: 1;
}

/* Column header bar */
.col-head {
  display: grid;
  grid-template-columns: 56px minmax(0, 1.35fr) minmax(0, 0.95fr) minmax(0, 1fr) 36px;
  align-items: center;
  border-bottom: 1px solid var(--_line);
  background-color: var(--_bg-subtle);
  padding: 8px 20px;
  font: 500 10px/1.3 var(--_mono);
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--_muted);
  transition: opacity 220ms var(--_ease),
              margin 260ms var(--_ease),
              padding 260ms var(--_ease),
              border-color 220ms var(--_ease);
}

/* Entry list */
.rows {
  display: flex;
  flex-direction: column;
  min-width: 0;
  transition: gap 280ms var(--_ease), padding 280ms var(--_ease);
}

.entry {
  border-bottom: 1px solid var(--_line);
  background-color: var(--_bg);
  min-width: 0;
  transition: background-color 240ms var(--_ease),
              border-color 240ms var(--_ease),
              border-radius 280ms var(--_ease),
              box-shadow 280ms var(--_ease),
              margin 280ms var(--_ease);
}

.entry:last-child {
  border-bottom: 0;
}

.entry-trigger {
  appearance: none;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  font-family: inherit;
  display: grid;
  grid-template-columns: 56px minmax(0, 1.35fr) minmax(0, 0.95fr) minmax(0, 1fr) 36px;
  align-items: center;
  gap: 0 8px;
  padding: 13px 20px;
  cursor: pointer;
  min-width: 0;
  transition: background-color 180ms var(--_ease), padding 240ms var(--_ease);
}

.ledger[data-mode="shadowed"] .entry-trigger {
  border-radius: 16px;
}

.entry-trigger:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: -2px;
}

.entry[data-active="true"] .entry-trigger {
  background-color: var(--_bg-subtle);
}

.cell-idx {
  font: 500 13px/1 var(--_mono);
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  transition: color 200ms var(--_ease);
}

.idx-rule {
  width: 0;
  height: 1px;
  background-color: var(--_accent);
  transition: width 240ms var(--_ease);
}

.entry[data-active="true"] .cell-idx {
  color: var(--_accent);
}

.entry[data-active="true"] .idx-rule {
  width: 14px;
}

.cell-obj {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.obj-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.obj-name {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--_ink);
}

.obj-code {
  font: 500 11px/1.2 var(--_mono);
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.obj-cat {
  font-size: 11px;
  line-height: 1.3;
  color: var(--_muted);
}

.cell-dims {
  font: 400 12px/1.35 var(--_mono);
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  min-width: 0;
}

.cell-mat {
  font-size: 12px;
  line-height: 1.35;
  color: var(--_muted);
  min-width: 0;
}

.cell-icon {
  justify-self: end;
  width: 22px;
  height: 22px;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.plus-h, .plus-v {
  position: absolute;
  background-color: var(--_ink);
  transition: transform 260ms var(--_ease),
              opacity 220ms var(--_ease),
              background-color 200ms var(--_ease);
}

.plus-h {
  width: 11px;
  height: 1px;
}

.plus-v {
  width: 1px;
  height: 11px;
}

.entry[data-active="true"] .plus-v {
  transform: rotate(90deg) scaleY(0.15);
  opacity: 0;
}

.entry[data-active="true"] .plus-h {
  background-color: var(--_accent);
}

/* Smooth accordion panel using grid-template-rows */
.row-panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 340ms var(--_ease);
}

.entry[data-active="true"] .row-panel {
  grid-template-rows: 1fr;
}

.row-panel-clip {
  overflow: hidden;
  min-height: 0;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
  border-top: 1px solid var(--_line);
  opacity: 0;
  transform: translateY(-6px);
  transition: opacity 280ms var(--_ease), transform 300ms var(--_ease);
}

.entry[data-active="true"] .detail-grid {
  opacity: 1;
  transform: translateY(0);
}

.pane-diagram {
  padding: 15px 20px;
  border-right: 1px solid var(--_line);
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  background-color: var(--_bg);
}

.pane-specs {
  padding: 15px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  background-color: var(--_bg);
}

.pane-kicker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font: 500 10px/1.3 var(--_mono);
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--_muted);
}

.pane-scale {
  color: var(--_accent);
  font-variant-numeric: tabular-nums;
}

.diagram-frame {
  border: 1px solid var(--_line);
  background-color: var(--_bg-subtle);
  padding: 10px 8px 6px;
  border-radius: var(--_radius);
  min-width: 0;
}

.blueprint-svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 148px;
}

.bp-axis {
  stroke: var(--_line);
  stroke-width: 0.8;
  stroke-dasharray: 3 3;
}

.bp-wall {
  stroke: var(--_muted);
  stroke-width: 1;
}

.bp-hatch {
  stroke: var(--_line);
  stroke-width: 0.9;
}

.bp-solid {
  fill: none;
  stroke: var(--_ink);
  stroke-width: 1;
}

.bp-thick {
  fill: none;
  stroke: var(--_ink);
  stroke-width: 1.6;
}

.bp-fill-subtle {
  fill: var(--_bg);
  stroke: none;
}

.bp-dim {
  stroke: var(--_muted);
  stroke-width: 0.85;
}

.bp-accent-fill {
  fill: var(--_accent);
  stroke: none;
}

.bp-accent-dash {
  fill: none;
  stroke: var(--_accent);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.bp-accent-arc {
  fill: none;
  stroke: var(--_accent);
  stroke-width: 1.2;
}

.bp-text {
  fill: var(--_muted);
  font: 500 8.5px/1 var(--_mono);
  font-variant-numeric: tabular-nums;
}

.bp-text-accent {
  fill: var(--_accent);
  font: 600 9px/1 var(--_mono);
  font-variant-numeric: tabular-nums;
}

.diagram-callout {
  font: 500 11px/1.35 var(--_mono);
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
}

.editorial-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--_muted);
}

/* Hairline key-value spec table */
.spec-table {
  width: 100%;
  border-top: 1px solid var(--_line);
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.spec-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid var(--_line);
  min-width: 0;
}

.spec-k {
  font-size: 12px;
  color: var(--_muted);
  flex-shrink: 0;
}

.spec-v {
  font: 500 12px/1.35 var(--_mono);
  font-variant-numeric: tabular-nums;
  color: var(--_ink);
  text-align: right;
  min-width: 0;
  overflow-wrap: anywhere;
}

/* Swatches */
.swatches-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.swatch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 5px;
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  background-color: var(--_bg);
  font-size: 11px;
  color: var(--_ink);
}

.swatch-chip {
  width: 12px;
  height: 12px;
  border: 1px solid var(--_line);
  border-radius: 1px;
  flex-shrink: 0;
}

/* Architectural diagnostic footer bar */
.diag-bar {
  border-top: 1px solid var(--_line);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background-color: var(--_bg-subtle);
  transition: background-color 240ms var(--_ease), border-color 240ms var(--_ease);
}

.diag-cell {
  padding: 11px 16px;
  border-right: 1px solid var(--_line);
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.diag-cell:last-child {
  border-right: 0;
}

.diag-k {
  font: 500 10px/1.2 var(--_mono);
  letter-spacing: 0.06em;
  color: var(--_muted);
}

.diag-v {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--_ink);
}

.ledger[data-mode="nordic"] .diag-cell:first-child .diag-v {
  color: var(--_accent);
}

.ledger-foot {
  border-top: 1px solid var(--_line);
  padding: 9px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--_muted);
}

.foot-code {
  font: 500 10.5px/1.2 var(--_mono);
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
}

/* =========================================================
   CONTRAST MODE: Conventional Rounded Shadowed Card Stack
   One-click Before/After demonstration on the same 4 items
   ========================================================= */
.ledger[data-mode="shadowed"] {
  background-color: var(--_bg-subtle);
  border-color: transparent;
  border-radius: 20px;
  padding: 14px;
}

.ledger[data-mode="shadowed"] .masthead {
  background-color: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05), 0 12px 24px -10px rgba(0, 0, 0, 0.12);
}

.ledger[data-mode="shadowed"] .masthead-controls {
  border-left: 0;
}

.ledger[data-mode="shadowed"] .col-head {
  display: none;
}

.ledger[data-mode="shadowed"] .rows {
  gap: 12px;
}

.ledger[data-mode="shadowed"] .entry {
  border: 1px solid var(--_line);
  border-radius: 16px;
  background-color: var(--_bg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04),
              0 6px 14px -4px rgba(0, 0, 0, 0.09),
              0 16px 32px -12px rgba(0, 0, 0, 0.12);
}

.ledger[data-mode="shadowed"] .entry[data-active="true"] .entry-trigger {
  background-color: transparent;
}

.ledger[data-mode="shadowed"] .cell-idx {
  background-color: var(--_bg-subtle);
  border-radius: 999px;
  padding: 5px 9px;
  justify-content: center;
}

.ledger[data-mode="shadowed"] .idx-rule {
  display: none;
}

.ledger[data-mode="shadowed"] .obj-cat {
  display: inline-block;
  align-self: flex-start;
  margin-top: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: var(--_bg-subtle);
}

.ledger[data-mode="shadowed"] .detail-grid {
  border-top: 0;
  padding: 0 16px 16px;
  gap: 12px;
}

.ledger[data-mode="shadowed"] .pane-diagram,
.ledger[data-mode="shadowed"] .pane-specs {
  border: 1px solid var(--_line);
  border-radius: 12px;
  background-color: var(--_bg-subtle);
  box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.08);
  padding: 14px;
}

.ledger[data-mode="shadowed"] .diagram-frame {
  border-radius: 10px;
  background-color: var(--_bg);
}

.ledger[data-mode="shadowed"] .spec-table {
  border-top: 0;
  gap: 6px;
}

.ledger[data-mode="shadowed"] .spec-row {
  background-color: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: 10px;
  padding: 8px 10px;
}

.ledger[data-mode="shadowed"] .diag-bar {
  margin-top: 12px;
  border: 1px solid var(--_line);
  border-radius: 14px;
  background-color: var(--_bg);
  box-shadow: 0 4px 14px -6px rgba(0, 0, 0, 0.10);
}

.ledger[data-mode="shadowed"] .ledger-foot {
  border-top: 0;
  padding: 10px 6px 2px;
}

/* Hover strictly gated behind fine pointer */
@media (hover: hover) and (pointer: fine) {
  .ctrl-btn:hover {
    color: var(--_ink);
  }
  .entry-trigger:hover {
    background-color: var(--_bg-subtle);
  }
  .ledger[data-mode="shadowed"] .entry:hover {
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05),
                0 10px 22px -6px rgba(0, 0, 0, 0.13),
                0 20px 38px -14px rgba(0, 0, 0, 0.16);
  }
}

/* Responsive layout for narrow viewports (<= 640px / 366px mobile) */
@container (max-width: 640px) {
  .masthead-brand {
    padding: 14px 14px 12px;
  }
  .masthead-controls {
    width: 100%;
    border-left: 0;
    border-top: 1px solid var(--_line);
    padding: 10px 14px;
    justify-content: space-between;
  }
  .col-head {
    grid-template-columns: 44px minmax(0, 1fr) 28px;
    padding: 7px 14px;
  }
  .col-head .ch-dims,
  .col-head .ch-mat {
    display: none;
  }
  .entry-trigger {
    grid-template-columns: 44px minmax(0, 1fr) 28px;
    padding: 13px 14px;
    row-gap: 4px;
  }
  .cell-dims,
  .cell-mat {
    grid-column: 2 / 3;
    font-size: 11.5px;
  }
  .cell-icon {
    grid-column: 3 / 4;
    grid-row: 1 / 2;
  }
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .pane-diagram {
    border-right: 0;
    border-bottom: 1px solid var(--_line);
    padding: 14px;
  }
  .pane-specs {
    padding: 14px;
  }
  .diag-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .diag-cell:nth-child(2n) {
    border-right: 0;
  }
  .diag-cell:nth-child(1),
  .diag-cell:nth-child(2) {
    border-bottom: 1px solid var(--_line);
  }
  .ledger-foot {
    padding: 9px 14px;
  }
  .ledger[data-mode="shadowed"] {
    padding: 10px;
  }
  .ledger[data-mode="shadowed"] .detail-grid {
    padding: 0 12px 12px;
  }
}

@media (max-width: 640px) {
  .masthead-controls {
    width: 100%;
    border-left: 0;
    border-top: 1px solid var(--_line);
  }
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .pane-diagram {
    border-right: 0;
    border-bottom: 1px solid var(--_line);
  }
  .diag-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .ledger,
  .grid-guide,
  .ctrl-btn,
  .grid-dot,
  .col-head,
  .rows,
  .entry,
  .entry-trigger,
  .cell-idx,
  .idx-rule,
  .plus-h,
  .plus-v,
  .row-panel,
  .detail-grid,
  .diag-bar {
    transition: none !important;
  }
}

:host([reduced-motion]) .ledger,
:host([reduced-motion]) .grid-guide,
:host([reduced-motion]) .ctrl-btn,
:host([reduced-motion]) .grid-dot,
:host([reduced-motion]) .col-head,
:host([reduced-motion]) .rows,
:host([reduced-motion]) .entry,
:host([reduced-motion]) .entry-trigger,
:host([reduced-motion]) .cell-idx,
:host([reduced-motion]) .idx-rule,
:host([reduced-motion]) .plus-h,
:host([reduced-motion]) .plus-v,
:host([reduced-motion]) .row-panel,
:host([reduced-motion]) .detail-grid,
:host([reduced-motion]) .diag-bar {
  transition: none !important;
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
`;

export class DpNordicGridEditorial extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "active", "grid", "lang", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._mode = "nordic";
    this._activeIndex = 0;
    this._grid = false;
    this._lang = "zh";
    this._ac = null;
    this._replayTimers = [];
    this._built = false;
  }

  get mode() {
    return this._mode;
  }
  set mode(val) {
    const next = val === "shadowed" ? "shadowed" : "nordic";
    if (this._mode === next && this.getAttribute("mode") === next) return;
    this._mode = next;
    this.setAttribute("mode", next);
    this._syncState(true);
  }

  get active() {
    return this._activeIndex;
  }
  set active(val) {
    const n = Number(val);
    const clamped = Number.isFinite(n) ? Math.max(0, Math.min(ITEMS.length - 1, Math.trunc(n))) : 0;
    this._activeIndex = clamped;
    this.setAttribute("active", String(clamped));
    this._syncState(true);
  }

  get grid() {
    return this._grid;
  }
  set grid(val) {
    const next = Boolean(val);
    this._grid = next;
    this.setAttribute("grid", next ? "true" : "false");
    this._syncState(false);
  }

  connectedCallback() {
    this._readAttributes();
    if (!this._built) {
      this._renderFull();
      this._built = true;
    } else {
      this._syncState(false);
    }
    this._bindEvents();
  }

  disconnectedCallback() {
    this._clearReplayTimers();
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "mode") {
      this._mode = newVal === "shadowed" ? "shadowed" : "nordic";
      if (this._built) this._syncState(false);
    } else if (name === "active") {
      const n = Number(newVal);
      if (Number.isFinite(n)) {
        this._activeIndex = Math.max(0, Math.min(ITEMS.length - 1, Math.trunc(n)));
      }
      if (this._built) this._syncState(false);
    } else if (name === "grid") {
      this._grid = newVal === "true" || newVal === "";
      if (this._built) this._syncState(false);
    } else if (name === "lang") {
      this._lang = newVal === "en" ? "en" : "zh";
      if (this._built) {
        this._renderFull();
        this._bindEvents();
      }
    }
  }

  select(index) {
    const clamped = Math.max(0, Math.min(ITEMS.length - 1, Math.trunc(Number(index) || 0)));
    if (this._activeIndex === clamped) return;
    this._activeIndex = clamped;
    this.setAttribute("active", String(clamped));
    this._syncState(true);
    const copy = this._copy();
    const item = ITEMS[clamped];
    const loc = Object.hasOwn(item, this._lang) ? item[this._lang] : item.zh;
    this._announce(copy.announceExpanded(item.index, loc.name));
    this.dispatchEvent(
      new CustomEvent("dp-select", {
        bubbles: true,
        composed: true,
        detail: { index: clamped, id: item.id, code: item.code },
      })
    );
  }

  setMode(mode) {
    const next = mode === "shadowed" ? "shadowed" : "nordic";
    if (this._mode === next) return;
    this._mode = next;
    this.setAttribute("mode", next);
    this._syncState(true);
    this._announce(this._copy().announceMode(next));
    this.dispatchEvent(
      new CustomEvent("dp-mode", {
        bubbles: true,
        composed: true,
        detail: { mode: next },
      })
    );
  }

  toggleGrid(force) {
    const next = typeof force === "boolean" ? force : !this._grid;
    if (this._grid === next) return;
    this._grid = next;
    this.setAttribute("grid", next ? "true" : "false");
    this._syncState(false);
    this._announce(this._copy().announceGrid(next));
  }

  replay() {
    this._clearReplayTimers();
    const reduced =
      this.hasAttribute("reduced-motion") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    const stepMs = reduced ? 420 : 880;
    const sequence = [
      () => {
        this.setMode("shadowed");
        this.toggleGrid(false);
        this.select(0);
      },
      () => {
        this.setMode("nordic");
        this.toggleGrid(true);
      },
      () => this.select(1),
      () => this.select(2),
      () => {
        this.select(0);
        this.toggleGrid(false);
      },
    ];
    sequence.forEach((fn, i) => {
      const tid = setTimeout(() => {
        if (!this.isConnected) return;
        fn();
      }, i * stepMs);
      this._replayTimers.push(tid);
    });
  }

  _clearReplayTimers() {
    for (const tid of this._replayTimers) clearTimeout(tid);
    this._replayTimers = [];
  }

  _readAttributes() {
    const m = this.getAttribute("mode");
    this._mode = m === "shadowed" ? "shadowed" : "nordic";
    const a = this.getAttribute("active");
    if (a !== null && Number.isFinite(Number(a))) {
      this._activeIndex = Math.max(0, Math.min(ITEMS.length - 1, Math.trunc(Number(a))));
    }
    const g = this.getAttribute("grid");
    this._grid = g === "true" || g === "";
    this._lang = this.getAttribute("lang") === "en" ? "en" : "zh";
  }

  _copy() {
    return Object.hasOwn(UI_COPY, this._lang) ? UI_COPY[this._lang] : UI_COPY.zh;
  }

  _announce(text) {
    const live = this.shadowRoot?.querySelector(".live-region");
    if (live) live.textContent = text;
  }

  _renderFull() {
    const copy = this._copy();
    const gridCols = Array.from({ length: 12 }, (_, i) => {
      const num = String(i + 1).padStart(2, "0");
      return `<div class="grid-col" data-col="${num}"></div>`;
    }).join("");

    const rowsHtml = ITEMS.map((item, idx) => {
      const loc = Object.hasOwn(item, this._lang) ? item[this._lang] : item.zh;
      const active = idx === this._activeIndex;
      const panelId = `panel-${item.id}`;
      const triggerId = `trigger-${item.id}`;
      const specsHtml = loc.specs
        .map(
          (sp) =>
            `<div class="spec-row"><span class="spec-k">${escapeHtml(sp.k)}</span><span class="spec-v">${escapeHtml(sp.v)}</span></div>`
        )
        .join("");
      const swatchesHtml = loc.swatches
        .map(
          (sw) =>
            `<span class="swatch"><span class="swatch-chip" style="background-color:${escapeHtml(sw.hex)}"></span>${escapeHtml(sw.label)}</span>`
        )
        .join("");

      return `
        <article class="entry" data-index="${idx}" data-active="${active ? "true" : "false"}">
          <button
            type="button"
            class="entry-trigger"
            id="${triggerId}"
            aria-expanded="${active ? "true" : "false"}"
            aria-controls="${panelId}"
            data-index="${idx}"
          >
            <span class="cell-idx">${escapeHtml(item.index)}<span class="idx-rule" aria-hidden="true"></span></span>
            <span class="cell-obj">
              <span class="obj-head">
                <span class="obj-name">${escapeHtml(loc.name)}</span>
                <span class="obj-code">${escapeHtml(item.code)}</span>
              </span>
              <span class="obj-cat">${escapeHtml(loc.category)}</span>
            </span>
            <span class="cell-dims">${escapeHtml(loc.dims)}</span>
            <span class="cell-mat">${escapeHtml(loc.material)}</span>
            <span class="cell-icon" aria-hidden="true">
              <span class="plus-h"></span>
              <span class="plus-v"></span>
            </span>
          </button>
          <div class="row-panel" id="${panelId}" role="region" aria-labelledby="${triggerId}" aria-hidden="${active ? "false" : "true"}">
            <div class="row-panel-clip" data-dp-clip-ok="1">
              <div class="detail-grid">
                <div class="pane-diagram">
                  <div class="pane-kicker">
                    <span>${escapeHtml(copy.sectionLabel)}</span>
                    <span class="pane-scale">${escapeHtml(loc.scale)}</span>
                  </div>
                  <div class="diagram-frame">
                    ${renderDiagramSvg(item.id)}
                  </div>
                  <div class="diagram-callout">${escapeHtml(loc.callout)}</div>
                  <p class="editorial-note">${escapeHtml(loc.note)}</p>
                </div>
                <div class="pane-specs">
                  <div class="pane-kicker">
                    <span>${escapeHtml(copy.specsLabel)}</span>
                    <span class="pane-scale">${escapeHtml(item.code)}</span>
                  </div>
                  <div class="spec-table">${specsHtml}</div>
                  <div class="swatches-wrap">
                    <div class="pane-kicker"><span>${escapeHtml(copy.swatchesLabel)}</span></div>
                    <div class="swatches">${swatchesHtml}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>${STYLE_CSS}</style>
      <section class="ledger" data-mode="${escapeHtml(this._mode)}" data-grid="${this._grid ? "true" : "false"}" aria-label="${escapeHtml(copy.title)}">
        <div class="grid-guide" aria-hidden="true">${gridCols}</div>

        <header class="masthead">
          <div class="masthead-brand">
            <span class="eyebrow">${escapeHtml(copy.eyebrow)}</span>
            <div class="title-row">
              <h2 class="title">${escapeHtml(copy.title)}</h2>
            </div>
            <p class="subtitle">${escapeHtml(copy.subtitle)}</p>
          </div>
          <div class="masthead-controls">
            <div class="mode-switch" role="group" aria-label="Layout comparison">
              <button type="button" class="ctrl-btn mode-btn" data-mode-val="nordic" aria-pressed="${this._mode === "nordic" ? "true" : "false"}">${escapeHtml(copy.modeNordic)}</button>
              <button type="button" class="ctrl-btn mode-btn" data-mode-val="shadowed" aria-pressed="${this._mode === "shadowed" ? "true" : "false"}">${escapeHtml(copy.modeShadowed)}</button>
            </div>
            <button type="button" class="ctrl-btn grid-btn" aria-pressed="${this._grid ? "true" : "false"}">
              <span class="grid-dot" aria-hidden="true"></span>
              <span>${escapeHtml(copy.gridLabel)}</span>
            </button>
          </div>
        </header>

        <div class="col-head" aria-hidden="true">
          <span>${escapeHtml(copy.colIndex)}</span>
          <span>${escapeHtml(copy.colObject)}</span>
          <span class="ch-dims">${escapeHtml(copy.colDims)}</span>
          <span class="ch-mat">${escapeHtml(copy.colMaterial)}</span>
          <span></span>
        </div>

        <div class="rows">${rowsHtml}</div>

        <div class="diag-bar" aria-live="off"></div>

        <footer class="ledger-foot">
          <span>${escapeHtml(copy.hintKeys)}</span>
          <span class="foot-code">GRID 12 · RULE 1PX · INDEX 01–04</span>
        </footer>

        <div class="sr-only live-region" aria-live="polite" aria-atomic="true"></div>
      </section>
    `;

    this._syncState(false);
  }

  _syncState(updateDiagOnlyIfNeeded) {
    const root = this.shadowRoot;
    if (!root) return;
    const ledger = root.querySelector(".ledger");
    if (!ledger) return;

    ledger.dataset.mode = this._mode;
    ledger.dataset.grid = this._grid ? "true" : "false";

    root.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.modeVal === this._mode ? "true" : "false");
    });
    const gridBtn = root.querySelector(".grid-btn");
    if (gridBtn) gridBtn.setAttribute("aria-pressed", this._grid ? "true" : "false");

    root.querySelectorAll(".entry").forEach((entry) => {
      const idx = Number(entry.dataset.index);
      const isActive = idx === this._activeIndex;
      entry.dataset.active = isActive ? "true" : "false";
      const btn = entry.querySelector(".entry-trigger");
      const panel = entry.querySelector(".row-panel");
      if (btn) btn.setAttribute("aria-expanded", isActive ? "true" : "false");
      if (panel) panel.setAttribute("aria-hidden", isActive ? "false" : "true");
    });

    const diagBar = root.querySelector(".diag-bar");
    if (diagBar) {
      const copy = this._copy();
      const metrics = this._mode === "nordic" ? copy.metricsNordic : copy.metricsShadowed;
      diagBar.innerHTML = metrics
        .map(
          (m) =>
            `<div class="diag-cell"><span class="diag-k">${escapeHtml(m.k)}</span><span class="diag-v">${escapeHtml(m.v)}</span></div>`
        )
        .join("");
    }
    void updateDiagOnlyIfNeeded;
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;
    const root = this.shadowRoot;
    if (!root) return;

    root.addEventListener(
      "click",
      (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;

        const modeBtn = target.closest(".mode-btn");
        if (modeBtn) {
          this.setMode(modeBtn.dataset.modeVal);
          return;
        }

        const gridBtn = target.closest(".grid-btn");
        if (gridBtn) {
          this.toggleGrid();
          return;
        }

        const trigger = target.closest(".entry-trigger");
        if (trigger) {
          this.select(Number(trigger.dataset.index));
        }
      },
      { signal }
    );

    root.addEventListener(
      "keydown",
      (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;
        const trigger = target.closest(".entry-trigger");
        if (!trigger) return;

        const cur = Number(trigger.dataset.index);
        let next = null;
        if (e.key === "ArrowDown" || e.key === "j") {
          next = (cur + 1) % ITEMS.length;
        } else if (e.key === "ArrowUp" || e.key === "k") {
          next = (cur - 1 + ITEMS.length) % ITEMS.length;
        } else if (e.key === "Home") {
          next = 0;
        } else if (e.key === "End") {
          next = ITEMS.length - 1;
        } else if (e.key >= "1" && e.key <= String(ITEMS.length)) {
          next = Number(e.key) - 1;
        }

        if (next !== null) {
          e.preventDefault();
          this.select(next);
          const nextBtn = root.querySelector(`.entry-trigger[data-index="${next}"]`);
          if (nextBtn instanceof HTMLElement) nextBtn.focus();
        }
      },
      { signal }
    );
  }
}

if (!customElements.get("dp-nordic-grid-editorial")) {
  customElements.define("dp-nordic-grid-editorial", DpNordicGridEditorial);
}
