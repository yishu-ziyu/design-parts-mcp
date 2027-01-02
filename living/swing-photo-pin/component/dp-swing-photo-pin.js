/**
 * <dp-swing-photo-pin> — 地图图钉摇摆照片挂牌
 *
 * 交互形态灵感参考：X 收藏 Stoppy 地图贴照片拉扯摇摆演示
 *   https://x.com/i/status/2121160663016124701
 * 本组件为从零原创编写的零依赖原生 Web Component，包含二阶阻尼摆锤与弹簧系绳
 * 物理求解器、纯矢量浅纹地图/暖感软木双底板，以及 4 幅原创 SVG 风景与建筑插画。
 *
 * 属性：
 *   feel="soft" | "bouncy"    回弹手感预设（默认 soft：柔和阻尼）
 *   board="map" | "cork"      底板材质预设（默认 map：浅纹地图）
 *   items='[...]'             自定义 JSON 卡片数据：[{ id, title, location, coords, date, note, art }]
 *   theme="dark"              深色主题
 *   reduced-motion            减弱动效（关闭摇摆与弹簧位移，保留静态高亮与详情查看）
 *
 * 事件：
 *   dp-feel-change   detail: { feel }
 *   dp-board-change  detail: { board }
 *   dp-release       detail: { id, peakPull, angleDeg, feel }
 *   dp-open          detail: { id }
 *   dp-close         detail: { id }
 *
 * 方法：
 *   replay()         自动演示微风齐晃与单卡拉扯回弹
 *   nudge(id, dir)   向指定方向（-1 左 / 1 右 / 0 向下拉扯）轻拨指定挂牌
 */

const FEELS = {
  soft: {
    label: "柔和阻尼",
    kAng: 145,
    cAng: 5.4,
    kPos: 220,
    cPos: 20.0,
    coupling: 0.0052,
    hoverGain: 0.0056,
    flickVel: 4.4,
    tugVy: 220,
  },
  bouncy: {
    label: "轻快弹性",
    kAng: 235,
    cAng: 3.6,
    kPos: 340,
    cPos: 15.5,
    coupling: 0.0085,
    hoverGain: 0.0092,
    flickVel: 6.4,
    tugVy: 310,
  },
};

const DEFAULT_ITEMS = [
  {
    id: "lighthouse",
    title: "灯塔防波堤",
    location: "北湾栈桥",
    coords: "36.12°N 120.38°E",
    date: "2026.09",
    note: "薄雾将散时沿着花岗岩防波堤走到尽头，红白相间的灯塔刚熄掉航标灯。",
    art: "lighthouse",
    pinTone: "accent",
  },
  {
    id: "clocktower",
    title: "红砖钟楼",
    location: "拱廊旧城",
    coords: "47.37°N 8.54°E",
    date: "2026.10",
    note: "下午四点整铜钟响起，斜射阳光把拱廊柱影拉过红砖立面。",
    art: "clocktower",
    pinTone: "amber",
  },
  {
    id: "alps",
    title: "雪峰索道",
    location: "垭口北坡",
    coords: "46.55°N 7.98°E",
    date: "2026.11",
    note: "红色缆车厢沿着钢索越过松林脊线，远处双峰覆着薄雪与淡蓝阴影。",
    art: "alps",
    pinTone: "teal",
  },
  {
    id: "canal",
    title: "石桥运河",
    location: "东岸石阶",
    coords: "31.30°N 120.62°E",
    date: "2026.12",
    note: "阵雨停歇后的运河像一块青玉，双孔石拱把白墙黛瓦折成完整倒影。",
    art: "canal",
    pinTone: "slate",
  },
];

// 桌面与窄屏两套坐标百分比（保证 1440px 与 366px 双视口零重叠、零越界）
const PIN_POSITIONS_WIDE = [
  { x: 22, y: 12 },
  { x: 74, y: 10 },
  { x: 27, y: 54 },
  { x: 76, y: 52 },
];

const PIN_POSITIONS_NARROW = [
  { x: 26, y: 9 },
  { x: 74, y: 12 },
  { x: 26, y: 53 },
  { x: 74, y: 56 },
];

// 4 幅零外部依赖的原创矢量风景与建筑插画（使用占位符 __ID__ 避免 Shadow DOM 内 gradient id 冲突）
const ARTWORKS = {
  lighthouse: `
    <svg viewBox="0 0 240 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="__ID__sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#87b3d4"/>
          <stop offset="56%" stop-color="#d8e3e8"/>
          <stop offset="100%" stop-color="#f2d7b6"/>
        </linearGradient>
        <linearGradient id="__ID__sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#366285"/>
          <stop offset="100%" stop-color="#1e3c57"/>
        </linearGradient>
      </defs>
      <rect width="240" height="170" fill="url(#__ID__sky)"/>
      <circle cx="182" cy="48" r="18" fill="#fff3d6" opacity="0.88"/>
      <path d="M12 66 Q48 54 88 64 Q122 52 154 65 L154 74 L12 74 Z" fill="#ffffff" opacity="0.45"/>
      <rect x="0" y="106" width="240" height="64" fill="url(#__ID__sea)"/>
      <path d="M0 120 Q60 116 120 120 T240 119" fill="none" stroke="#9ec3dd" stroke-width="1.4" opacity="0.45"/>
      <path d="M18 138 Q88 134 162 139 T240 137" fill="none" stroke="#7aa6c7" stroke-width="1.2" opacity="0.35"/>
      <path d="M158 106 L166 86 L173 106 Z" fill="#fdf8ef" opacity="0.92"/>
      <path d="M154 106 L177 106 L173 111 L158 111 Z" fill="#223548"/>
      <path d="M0 136 L112 126 L124 134 L118 144 L0 156 Z" fill="#6b727d"/>
      <path d="M0 144 L120 134 L118 144 L0 156 Z" fill="#4f5660"/>
      <polygon points="62,129 69,48 89,48 96,129" fill="#f7f4ee"/>
      <polygon points="66.5,78 91.5,78 93,94 65,94" fill="#c95b3c"/>
      <polygon points="68,58 90,58 91,68 67,68" fill="#c95b3c"/>
      <rect x="67" y="42" width="24" height="7" rx="1.5" fill="#2d3b4c"/>
      <rect x="71" y="31" width="16" height="11" fill="#ffe7a8"/>
      <polygon points="68,31 79,21 90,31" fill="#c95b3c"/>
      <line x1="79" y1="16" x2="79" y2="21" stroke="#2d3b4c" stroke-width="2"/>
      <polygon points="87,36 164,22 164,46 87,40" fill="#fff3c4" opacity="0.28"/>
      <rect x="76" y="108" width="6" height="12" rx="3" fill="#2d3b4c"/>
    </svg>
  `,
  clocktower: `
    <svg viewBox="0 0 240 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="__ID__sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#6b8fb3"/>
          <stop offset="68%" stop-color="#d7c7b2"/>
          <stop offset="100%" stop-color="#ebd2ad"/>
        </linearGradient>
      </defs>
      <rect width="240" height="170" fill="url(#__ID__sky)"/>
      <path d="M0 128 L240 128 L240 170 L0 170 Z" fill="#c9b69c"/>
      <polygon points="104,128 240,128 240,170 156,170" fill="#a8947a" opacity="0.58"/>
      <rect x="16" y="96" width="76" height="36" fill="#d9c6ab"/>
      <path d="M26 132 V110 A7 7 0 0 1 40 110 V132 Z M48 132 V110 A7 7 0 0 1 62 110 V132 Z M70 132 V110 A7 7 0 0 1 84 110 V132 Z" fill="#7c6352"/>
      <rect x="150" y="102" width="74" height="30" fill="#cfb99c"/>
      <path d="M162 132 V114 A6 6 0 0 1 174 114 V132 Z M184 132 V114 A6 6 0 0 1 196 114 V132 Z M206 132 V114 A6 6 0 0 1 218 114 V132 Z" fill="#755f50"/>
      <rect x="92" y="42" width="56" height="90" fill="#b9583e"/>
      <rect x="128" y="42" width="20" height="90" fill="#92402d"/>
      <polygon points="88,42 120,16 152,42" fill="#4f7b72"/>
      <polygon points="120,16 152,42 128,42" fill="#3a5e57"/>
      <line x1="120" y1="8" x2="120" y2="16" stroke="#3a5e57" stroke-width="2"/>
      <circle cx="114" cy="68" r="14" fill="#f7f1e3" stroke="#7d3726" stroke-width="2.5"/>
      <line x1="114" y1="68" x2="114" y2="59" stroke="#2c241d" stroke-width="2" stroke-linecap="round"/>
      <line x1="114" y1="68" x2="122" y2="72" stroke="#2c241d" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M104 132 V102 A10 10 0 0 1 124 102 V132 Z" fill="#4b3228"/>
      <ellipse cx="42" cy="96" rx="7" ry="20" fill="#415b47"/>
      <ellipse cx="198" cy="100" rx="6" ry="18" fill="#364d3c"/>
      <line x1="0" y1="132" x2="240" y2="132" stroke="#8f7c66" stroke-width="1.5"/>
    </svg>
  `,
  alps: `
    <svg viewBox="0 0 240 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="__ID__sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4e79a7"/>
          <stop offset="65%" stop-color="#a8c7e0"/>
          <stop offset="100%" stop-color="#e8eff4"/>
        </linearGradient>
      </defs>
      <rect width="240" height="170" fill="url(#__ID__sky)"/>
      <polygon points="10,132 82,42 152,132" fill="#6d86a3"/>
      <polygon points="82,42 114,82 95,88 86,74 71,86 60,72" fill="#f5f8fb"/>
      <polygon points="94,136 168,32 238,136" fill="#526c8a"/>
      <polygon points="168,32 199,76 182,81 171,67 156,82 144,68" fill="#ffffff"/>
      <polygon points="168,32 238,136 186,136" fill="#3e5570" opacity="0.45"/>
      <path d="M0 118 Q58 98 118 114 T240 110 L240 170 L0 170 Z" fill="#2e4a52"/>
      <path d="M0 134 Q78 122 150 136 T240 132 L240 170 L0 170 Z" fill="#20373f"/>
      <line x1="0" y1="42" x2="240" y2="108" stroke="#1e2a36" stroke-width="1.6"/>
      <line x1="0" y1="47" x2="240" y2="113" stroke="#1e2a36" stroke-width="0.9" opacity="0.65"/>
      <g transform="translate(116 74)">
        <line x1="0" y1="0" x2="0" y2="14" stroke="#1e2a36" stroke-width="1.8"/>
        <rect x="-12" y="14" width="24" height="16" rx="3" fill="#c94632"/>
        <rect x="-9" y="17" width="8" height="7" rx="1" fill="#e6f2fa"/>
        <rect x="1" y="17" width="8" height="7" rx="1" fill="#e6f2fa"/>
      </g>
    </svg>
  `,
  canal: `
    <svg viewBox="0 0 240 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="__ID__sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#9cb5bd"/>
          <stop offset="100%" stop-color="#e3e7e2"/>
        </linearGradient>
        <linearGradient id="__ID__water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4e7a78"/>
          <stop offset="100%" stop-color="#2b4f52"/>
        </linearGradient>
      </defs>
      <rect width="240" height="170" fill="url(#__ID__sky)"/>
      <rect x="0" y="106" width="240" height="64" fill="url(#__ID__water)"/>
      <polygon points="8,106 8,66 36,48 64,66 64,106" fill="#f3f1ea"/>
      <polygon points="4,68 36,45 68,68 62,68 36,50 10,68" fill="#3a454d"/>
      <rect x="24" y="76" width="11" height="14" rx="1" fill="#4f5f66"/>
      <rect x="42" y="76" width="10" height="14" rx="1" fill="#e8b86b"/>
      <polygon points="174,106 174,62 204,44 234,62 234,106" fill="#edeae0"/>
      <polygon points="170,64 204,41 238,64 232,64 204,46 176,64" fill="#364148"/>
      <rect x="192" y="74" width="11" height="15" rx="1" fill="#e8b86b"/>
      <rect x="209" y="74" width="10" height="15" rx="1" fill="#4f5f66"/>
      <path d="M52 108 Q120 72 188 108 L188 116 L160 116 A22 22 0 0 0 120 116 A22 22 0 0 0 80 116 L52 116 Z" fill="#c9c2b2"/>
      <path d="M52 108 Q120 72 188 108" fill="none" stroke="#857d6e" stroke-width="2.5"/>
      <ellipse cx="120" cy="128" rx="34" ry="8" fill="#234144" opacity="0.5"/>
      <line x1="42" y1="120" x2="54" y2="120" stroke="#e8b86b" stroke-width="2" opacity="0.6"/>
      <line x1="191" y1="122" x2="205" y2="122" stroke="#e8b86b" stroke-width="2" opacity="0.6"/>
      <path d="M74 146 Q104 142 134 146" fill="none" stroke="#a7cbc7" stroke-width="1.4" opacity="0.48"/>
      <path d="M138 134 L172 134 L166 141 L144 141 Z" fill="#5e4332"/>
      <path d="M150 134 Q156 125 164 134 Z" fill="#d9cbb3"/>
    </svg>
  `,
};

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f2ec);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #6f6d66);
  --_accent: var(--dp-accent, #c2572a);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --_shadow-card: 0 3px 10px -2px rgba(24, 24, 27, 0.14), 0 1px 2px rgba(24, 24, 27, 0.08);
  --_shadow-modal: 0 18px 42px -12px rgba(24, 24, 27, 0.28), 0 4px 12px -2px rgba(24, 24, 27, 0.12);
  --_map-stroke: color-mix(in srgb, var(--_ink) 13%, transparent);
  --_map-grid: color-mix(in srgb, var(--_ink) 6%, transparent);
  --_map-water: color-mix(in srgb, var(--_accent) 7%, transparent);
  --_cork-dot: color-mix(in srgb, var(--_ink) 10%, transparent);
  --_cork-warm: color-mix(in srgb, var(--_accent) 9%, var(--_subtle));
  display: block;
  width: 100%;
  max-width: 640px;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1e2024);
  --_subtle: var(--dp-surface-subtle, #14161a);
  --_ink: var(--dp-ink, #f2f2ef);
  --_muted: var(--dp-muted, #98989f);
  --_accent: var(--dp-accent, #e07b4f);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
  --_shadow-card: 0 6px 16px -4px rgba(0, 0, 0, 0.56), 0 1px 3px rgba(0, 0, 0, 0.36);
  --_shadow-modal: 0 22px 48px -12px rgba(0, 0, 0, 0.72), 0 6px 16px -2px rgba(0, 0, 0, 0.45);
  --_map-stroke: color-mix(in srgb, var(--_ink) 16%, transparent);
  --_map-grid: color-mix(in srgb, var(--_ink) 7%, transparent);
  --_map-water: color-mix(in srgb, var(--_accent) 10%, transparent);
  --_cork-dot: color-mix(in srgb, var(--_ink) 12%, transparent);
  --_cork-warm: color-mix(in srgb, var(--_accent) 12%, var(--_subtle));
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  padding: 14px;
  border-radius: calc(var(--_radius) + 6px);
  background: var(--_surface);
  border: 1px solid var(--_line);
  container-type: inline-size;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--_accent);
  flex: none;
}

.brand-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
  white-space: nowrap;
}

.readout {
  font-size: 11px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.readout[data-active="1"] {
  color: var(--_accent);
  border-color: color-mix(in srgb, var(--_accent) 42%, var(--_line));
}

.controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 5px 9px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 150ms var(--_ease-out), color 150ms var(--_ease-out), transform 110ms var(--_ease-out);
}

.seg-btn[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_accent);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.seg-btn:active {
  transform: scale(0.96);
}

.action-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 150ms var(--_ease-out), color 150ms var(--_ease-out), transform 110ms var(--_ease-out);
}

.action-btn:active {
  transform: scale(0.96);
}

.board-stage {
  position: relative;
  width: 100%;
  height: 416px;
  border-radius: var(--_radius);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  overflow: hidden;
  touch-action: none;
}

.board-stage[data-board="cork"] {
  background-color: var(--_cork-warm);
  background-image:
    radial-gradient(var(--_cork-dot) 0.9px, transparent 0.9px),
    radial-gradient(color-mix(in srgb, var(--_accent) 11%, transparent) 1.1px, transparent 1.1px);
  background-size: 16px 16px, 23px 23px;
  background-position: 0 0, 7px 9px;
}

.board-stage[data-board="cork"]::after {
  content: "";
  position: absolute;
  inset: 10px;
  border-radius: calc(var(--_radius) - 4px);
  border: 1px dashed color-mix(in srgb, var(--_ink) 14%, transparent);
  pointer-events: none;
}

.board-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.board-stage[data-board="cork"] .map-only {
  opacity: 0;
}

.map-only {
  transition: opacity 220ms var(--_ease-out);
}

.route-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.route-path {
  fill: none;
  stroke: var(--_accent);
  stroke-width: 1.6;
  stroke-dasharray: 5 6;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
  opacity: 0.48;
}

.pins-layer {
  position: absolute;
  inset: 0;
}

.pin-anchor {
  position: absolute;
  width: 0;
  height: 0;
  z-index: 2;
}

.pin-anchor[data-dragging="1"] {
  z-index: 12;
}

.pin-anchor[data-active="1"] {
  z-index: 8;
}

.tether-svg {
  position: absolute;
  left: -90px;
  top: -40px;
  width: 180px;
  height: 180px;
  overflow: visible;
  pointer-events: none;
  z-index: 1;
}

.tether-line {
  stroke: var(--_accent);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-dasharray: 2.5 2.5;
  opacity: 0;
}

.tether-dot {
  fill: var(--_accent);
  opacity: 0;
}

.pin-card {
  position: absolute;
  left: -68px;
  top: -6px;
  width: 136px;
  padding: 13px 7px 8px;
  border-radius: calc(var(--_radius) - 4px);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-card);
  transform-origin: 50% 8px;
  will-change: transform;
  cursor: grab;
  text-align: left;
  outline: none;
  z-index: 2;
  touch-action: none;
}

.pin-anchor[data-dragging="1"] .pin-card {
  cursor: grabbing;
  border-color: color-mix(in srgb, var(--_accent) 48%, var(--_line));
}

.pin-card:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 3px;
}

.card-eyelet {
  position: absolute;
  top: 5px;
  left: 50%;
  width: 7px;
  height: 7px;
  margin-left: -3.5px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  pointer-events: none;
}

.card-photo {
  width: 100%;
  aspect-ratio: 240 / 170;
  border-radius: 6px;
  overflow: hidden;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  margin-bottom: 6px;
}

.card-photo svg {
  display: block;
  width: 100%;
  height: 100%;
}

.card-title {
  display: block;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  margin-top: 2px;
  font-size: 10px;
  line-height: 1.2;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.card-loc {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-date {
  flex: none;
  opacity: 0.85;
}

.pin-head {
  position: absolute;
  left: -7px;
  top: -7px;
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: var(--_accent);
  border: 1.5px solid color-mix(in srgb, var(--_surface) 82%, transparent);
  box-shadow:
    0 2px 5px rgba(0, 0, 0, 0.28),
    inset 0 2px 2px rgba(255, 255, 255, 0.42);
  pointer-events: none;
  z-index: 6;
}

.pin-head[data-tone="amber"] {
  background: color-mix(in srgb, #d4832b 76%, var(--_accent));
}

.pin-head[data-tone="teal"] {
  background: color-mix(in srgb, #2c8a7e 74%, var(--_accent));
}

.pin-head[data-tone="slate"] {
  background: color-mix(in srgb, #4b6c94 74%, var(--_accent));
}

.pin-head::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 3px;
  width: 4px;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.62);
}

.detail-backdrop {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
  background: color-mix(in srgb, var(--_ink) 26%, transparent);
  opacity: 0;
  pointer-events: none;
  transition: opacity 180ms var(--_ease-out);
}

.detail-backdrop[data-open="1"] {
  opacity: 1;
  pointer-events: auto;
}

.detail-dialog {
  width: 100%;
  max-width: 340px;
  padding: 12px;
  border-radius: calc(var(--_radius) + 2px);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-modal);
  transform: translateY(10px) scale(0.94);
  transition: transform 220ms var(--_ease-out);
}

.detail-backdrop[data-open="1"] .detail-dialog {
  transform: translateY(0) scale(1);
}

.detail-art {
  width: 100%;
  aspect-ratio: 240 / 170;
  border-radius: calc(var(--_radius) - 5px);
  overflow: hidden;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  margin-bottom: 10px;
}

.detail-art svg {
  display: block;
  width: 100%;
  height: 100%;
}

.detail-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.detail-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--_ink);
}

.detail-coords {
  font-size: 11px;
  color: var(--_accent);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.detail-meta {
  margin: 2px 0 6px;
  font-size: 11px;
  color: var(--_muted);
}

.detail-note {
  margin: 0 0 12px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--_ink);
}

.detail-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.detail-nav {
  display: inline-flex;
  gap: 6px;
}

.detail-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 140ms var(--_ease-out), border-color 140ms var(--_ease-out), transform 110ms var(--_ease-out);
}

.detail-btn[data-primary="1"] {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.detail-btn:active {
  transform: scale(0.96);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  font-size: 11px;
  line-height: 1.4;
  color: var(--_muted);
}

.kbd-row {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
}

.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 5px;
  border-radius: 5px;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font-size: 10px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--_ink);
  }
  .action-btn:hover {
    border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line));
    color: var(--_accent);
  }
  .detail-btn:hover {
    border-color: color-mix(in srgb, var(--_accent) 45%, var(--_line));
  }
  .detail-btn[data-primary="1"]:hover {
    filter: brightness(1.06);
  }
  .pin-card:hover {
    border-color: color-mix(in srgb, var(--_accent) 36%, var(--_line));
  }
}

@container (max-width: 440px) {
  .shell {
    padding: 10px;
  }
  .board-stage {
    height: 372px;
  }
  .pin-card {
    left: -58px;
    width: 116px;
    padding: 12px 6px 7px;
  }
  .card-title {
    font-size: 11px;
  }
  .card-meta {
    font-size: 9.5px;
  }
  .detail-dialog {
    padding: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .seg-btn,
  .action-btn,
  .detail-backdrop,
  .detail-dialog,
  .detail-btn,
  .map-only {
    transition: none;
  }
  .detail-dialog {
    transform: none;
  }
}

:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .action-btn,
:host([reduced-motion]) .detail-backdrop,
:host([reduced-motion]) .detail-dialog,
:host([reduced-motion]) .detail-btn,
:host([reduced-motion]) .map-only {
  transition: none;
}

:host([reduced-motion]) .detail-dialog {
  transform: none;
}
`;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function rubberBand(d, limit) {
  const abs = Math.abs(d);
  if (abs === 0) return 0;
  return Math.sign(d) * limit * (1 - Math.exp(-abs / (limit * 1.35)));
}

function renderArtworkSvg(artKey, uidPrefix) {
  const key = Object.hasOwn(ARTWORKS, artKey) ? artKey : "lighthouse";
  return ARTWORKS[key].replaceAll("__ID__", uidPrefix);
}

let instanceCounter = 0;

class DpSwingPhotoPin extends HTMLElement {
  static get observedAttributes() {
    return ["feel", "board", "items", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._uid = `sp${++instanceCounter}_`;
    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._lastFrame = 0;
    this._timers = new Set();
    this._feel = "soft";
    this._board = "map";
    this._items = DEFAULT_ITEMS.map((item) => ({ ...item }));
    this._states = [];
    this._drag = null;
    this._openIndex = -1;
    this._lastFocusedIndex = -1;
    this._isNarrow = false;
    this._boardPointer = { x: 0, y: 0, t: 0, vx: 0, valid: false };
    this._resizeObserver = null;
    this._reducedMedia = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  }

  get feel() {
    return this._feel;
  }

  set feel(v) {
    const next = v === "bouncy" ? "bouncy" : "soft";
    if (this.getAttribute("feel") !== next) this.setAttribute("feel", next);
    else this._applyFeel(next, false);
  }

  get board() {
    return this._board;
  }

  set board(v) {
    const next = v === "cork" ? "cork" : "map";
    if (this.getAttribute("board") !== next) this.setAttribute("board", next);
    else this._applyBoard(next, false);
  }

  _isReduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._reducedMedia?.matches);
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._syncFromAttributes();
    this._bindEvents();
    this._updatePositions();
    this._renderAllTransforms();
  }

  disconnectedCallback() {
    this._cancelReplay();
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._lastFrame = 0;
    if (this._drag) {
      const s = this._states[this._drag.index];
      if (s) {
        s.dragging = false;
        s.anchorEl?.removeAttribute("data-dragging");
      }
      this._drag = null;
    }
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "feel") {
      this._applyFeel(newVal === "bouncy" ? "bouncy" : "soft", false);
    } else if (name === "board") {
      this._applyBoard(newVal === "cork" ? "cork" : "map", false);
    } else if (name === "items") {
      this._parseItemsAttr(newVal);
      this._rebuildPins();
    } else if (name === "reduced-motion") {
      if (this._isReduced()) this._settleImmediately();
    }
  }

  _parseItemsAttr(raw) {
    if (!raw) {
      this._items = DEFAULT_ITEMS.map((item) => ({ ...item }));
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const tones = ["accent", "amber", "teal", "slate"];
        const fallbackArts = ["lighthouse", "clocktower", "alps", "canal"];
        this._items = parsed.slice(0, 4).map((entry, idx) => ({
          id: String(entry?.id || `pin-${idx + 1}`),
          title: String(entry?.title || DEFAULT_ITEMS[idx % 4].title),
          location: String(entry?.location || DEFAULT_ITEMS[idx % 4].location),
          coords: String(entry?.coords || DEFAULT_ITEMS[idx % 4].coords),
          date: String(entry?.date || DEFAULT_ITEMS[idx % 4].date),
          note: String(entry?.note || DEFAULT_ITEMS[idx % 4].note),
          art: Object.hasOwn(ARTWORKS, entry?.art) ? entry.art : fallbackArts[idx % 4],
          pinTone: tones[idx % 4],
        }));
      }
    } catch {
      this._items = DEFAULT_ITEMS.map((item) => ({ ...item }));
    }
  }

  _syncFromAttributes() {
    this._feel = this.getAttribute("feel") === "bouncy" ? "bouncy" : "soft";
    this._board = this.getAttribute("board") === "cork" ? "cork" : "map";
    if (this.hasAttribute("items")) {
      this._parseItemsAttr(this.getAttribute("items"));
      this._rebuildPins();
    }
    this._applyFeel(this._feel, false);
    this._applyBoard(this._board, false);
  }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = `
      <style>${STYLES}</style>
      <section class="shell" aria-label="地图图钉摇摆照片板">
        <header class="toolbar">
          <div class="brand">
            <span class="brand-dot" aria-hidden="true"></span>
            <span class="brand-title">航迹图钉板</span>
            <span class="readout" part="readout">静置</span>
          </div>
          <div class="controls">
            <div class="seg" role="group" aria-label="回弹手感">
              <button type="button" class="seg-btn" data-feel="soft" aria-pressed="true">柔和阻尼</button>
              <button type="button" class="seg-btn" data-feel="bouncy" aria-pressed="false">轻快弹性</button>
            </div>
            <div class="seg" role="group" aria-label="底板材质">
              <button type="button" class="seg-btn" data-board="map" aria-pressed="true">地图</button>
              <button type="button" class="seg-btn" data-board="cork" aria-pressed="false">软木</button>
            </div>
            <button type="button" class="action-btn" data-action="replay">吹风演示</button>
          </div>
        </header>

        <div class="board-stage" data-board="map" data-dp-clip-ok="1">
          <svg class="board-bg" viewBox="0 0 600 416" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <g class="map-only">
              <g stroke="var(--_map-grid)" stroke-width="1">
                <line x1="0" y1="84" x2="600" y2="84"/>
                <line x1="0" y1="168" x2="600" y2="168"/>
                <line x1="0" y1="252" x2="600" y2="252"/>
                <line x1="0" y1="336" x2="600" y2="336"/>
                <line x1="120" y1="0" x2="120" y2="416"/>
                <line x1="240" y1="0" x2="240" y2="416"/>
                <line x1="360" y1="0" x2="360" y2="416"/>
                <line x1="480" y1="0" x2="480" y2="416"/>
              </g>
              <path d="M-20 124 C76 92 146 154 242 126 C334 98 410 34 510 66 C560 82 590 70 620 56" fill="none" stroke="var(--_map-stroke)" stroke-width="1.2"/>
              <path d="M-20 156 C86 122 162 184 260 152 C352 122 426 62 522 96 C570 112 596 102 620 92" fill="none" stroke="var(--_map-stroke)" stroke-width="0.9" opacity="0.72"/>
              <path d="M-14 294 C88 260 174 334 282 292 C376 254 456 320 620 278" fill="none" stroke="var(--_map-stroke)" stroke-width="1.2"/>
              <path d="M-14 328 C96 296 184 362 294 322 C388 286 468 350 620 310" fill="none" stroke="var(--_map-stroke)" stroke-width="0.9" opacity="0.65"/>
              <path d="M366 -10 C340 72 374 134 324 202 C276 268 318 338 284 426 L342 426 C366 346 332 276 374 214 C418 148 386 78 416 -10 Z" fill="var(--_map-water)"/>
              <g transform="translate(556 374)" stroke="var(--_map-stroke)" fill="none" stroke-width="1">
                <circle cx="0" cy="0" r="14"/>
                <line x1="0" y1="-19" x2="0" y2="19"/>
                <line x1="-19" y1="0" x2="19" y2="0"/>
                <polygon points="0,-13 3,-3 0,-5 -3,-3" fill="var(--_accent)" stroke="none" opacity="0.75"/>
              </g>
            </g>
          </svg>

          <svg class="route-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="route-path" d=""/>
          </svg>

          <div class="pins-layer"></div>

          <div class="detail-backdrop" data-open="0" aria-hidden="true">
            <div class="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-heading">
              <div class="detail-art"></div>
              <div class="detail-top">
                <h3 class="detail-title" id="detail-heading"></h3>
                <span class="detail-coords"></span>
              </div>
              <p class="detail-meta"></p>
              <p class="detail-note"></p>
              <div class="detail-actions">
                <div class="detail-nav">
                  <button type="button" class="detail-btn" data-detail-nav="-1" aria-label="上一张">上一张</button>
                  <button type="button" class="detail-btn" data-detail-nav="1" aria-label="下一张">下一张</button>
                  <button type="button" class="detail-btn" data-detail-nudge="1">轻拨</button>
                </div>
                <button type="button" class="detail-btn" data-detail-close="1" data-primary="1">关闭</button>
              </div>
            </div>
          </div>
        </div>

        <footer class="foot">
          <span>划过轻晃 · 按住拉扯松手回弹 · 点击展开详情</span>
          <span class="kbd-row" aria-hidden="true">
            <kbd class="kbd">←</kbd><kbd class="kbd">→</kbd><kbd class="kbd">↓</kbd>
            <kbd class="kbd">Enter</kbd>
          </span>
        </footer>
        <div class="sr-only" aria-live="polite"></div>
      </section>
    `;

    this._shellEl = root.querySelector(".shell");
    this._boardEl = root.querySelector(".board-stage");
    this._pinsLayerEl = root.querySelector(".pins-layer");
    this._routePathEl = root.querySelector(".route-path");
    this._readoutEl = root.querySelector(".readout");
    this._liveEl = root.querySelector(".sr-only");
    this._backdropEl = root.querySelector(".detail-backdrop");
    this._detailArtEl = root.querySelector(".detail-art");
    this._detailTitleEl = root.querySelector(".detail-title");
    this._detailCoordsEl = root.querySelector(".detail-coords");
    this._detailMetaEl = root.querySelector(".detail-meta");
    this._detailNoteEl = root.querySelector(".detail-note");
    this._detailCloseEl = root.querySelector('[data-detail-close="1"]');
    this._feelBtns = [...root.querySelectorAll("[data-feel]")];
    this._boardBtns = [...root.querySelectorAll("[data-board]")];
    this._replayBtn = root.querySelector('[data-action="replay"]');

    this._rebuildPins();
  }

  _rebuildPins() {
    this._pinsLayerEl.textContent = "";
    this._states = this._items.map((item, idx) => {
      const anchor = document.createElement("div");
      anchor.className = "pin-anchor";
      anchor.dataset.index = String(idx);

      const tetherSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      tetherSvg.setAttribute("class", "tether-svg");
      tetherSvg.setAttribute("viewBox", "-90 -40 180 180");
      tetherSvg.setAttribute("aria-hidden", "true");

      const tetherLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      tetherLine.setAttribute("class", "tether-line");
      tetherLine.setAttribute("x1", "0");
      tetherLine.setAttribute("y1", "0");
      tetherLine.setAttribute("x2", "0");
      tetherLine.setAttribute("y2", "0");

      const tetherDot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      tetherDot.setAttribute("class", "tether-dot");
      tetherDot.setAttribute("cx", "0");
      tetherDot.setAttribute("cy", "0");
      tetherDot.setAttribute("r", "2.4");

      tetherSvg.append(tetherLine, tetherDot);

      const card = document.createElement("button");
      card.type = "button";
      card.className = "pin-card";
      card.dataset.index = String(idx);
      card.setAttribute(
        "aria-label",
        `${item.title}，${item.location}，${item.coords}。方向键轻拨摇摆，回车查看详情`
      );

      const eyelet = document.createElement("span");
      eyelet.className = "card-eyelet";
      eyelet.setAttribute("aria-hidden", "true");

      const photo = document.createElement("div");
      photo.className = "card-photo";
      photo.setAttribute("data-dp-clip-ok", "1");
      photo.innerHTML = renderArtworkSvg(item.art, `${this._uid}p${idx}_`);

      const title = document.createElement("span");
      title.className = "card-title";
      title.textContent = item.title;

      const meta = document.createElement("span");
      meta.className = "card-meta";

      const loc = document.createElement("span");
      loc.className = "card-loc";
      loc.textContent = item.location;

      const date = document.createElement("span");
      date.className = "card-date";
      date.textContent = item.date;

      meta.append(loc, date);
      card.append(eyelet, photo, title, meta);

      const pinHead = document.createElement("span");
      pinHead.className = "pin-head";
      pinHead.dataset.tone = item.pinTone || "accent";
      pinHead.setAttribute("aria-hidden", "true");

      anchor.append(tetherSvg, card, pinHead);
      this._pinsLayerEl.append(anchor);

      return {
        index: idx,
        id: item.id,
        anchorEl: anchor,
        cardEl: card,
        tetherLineEl: tetherLine,
        tetherDotEl: tetherDot,
        angle: (idx % 2 === 0 ? -1 : 1) * 0.022,
        angVel: 0,
        tx: 0,
        ty: 0,
        vx: 0,
        vy: 0,
        lift: 0,
        dragging: false,
        lastHoverX: 0,
        lastHoverT: 0,
        hoverArmed: false,
      };
    });

    this._updatePositions();
    this._renderAllTransforms();
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    for (const btn of this._feelBtns) {
      btn.addEventListener("click", () => {
        const next = btn.dataset.feel === "bouncy" ? "bouncy" : "soft";
        this._cancelReplay();
        this.setAttribute("feel", next);
        this._applyFeel(next, true);
        this._announce(`已切换为${FEELS[next].label}手感`);
        if (!this._isReduced()) {
          const kick = next === "bouncy" ? 3.2 : 2.1;
          this._states.forEach((s, i) => {
            s.angVel += (i % 2 === 0 ? -1 : 1) * kick;
          });
          this._wakeLoop();
        }
      }, { signal });
    }

    for (const btn of this._boardBtns) {
      btn.addEventListener("click", () => {
        const next = btn.dataset.board === "cork" ? "cork" : "map";
        this.setAttribute("board", next);
        this._applyBoard(next, true);
        this._announce(`已切换为${next === "cork" ? "暖感软木" : "浅纹地图"}底板`);
      }, { signal });
    }

    this._replayBtn.addEventListener("click", () => {
      this.replay();
    }, { signal });

    // 底板级指针速度追踪：让鼠标第一次扫入挂牌就有顺风轻晃
    this._boardEl.addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (this._boardPointer.valid) {
        const dt = Math.max(8, now - this._boardPointer.t);
        const vx = ((e.clientX - this._boardPointer.x) / dt) * 1000;
        this._boardPointer.vx = this._boardPointer.vx * 0.45 + vx * 0.55;
      }
      this._boardPointer.x = e.clientX;
      this._boardPointer.y = e.clientY;
      this._boardPointer.t = now;
      this._boardPointer.valid = true;
    }, { signal });

    this._boardEl.addEventListener("pointerleave", () => {
      this._boardPointer.valid = false;
      this._boardPointer.vx = 0;
    }, { signal });

    // 事件委托处理所有卡片的划过、按住拉扯、点击与键盘轻拨
    this._pinsLayerEl.addEventListener("pointerover", (e) => {
      const card = e.target.closest?.(".pin-card");
      if (!card || this._drag || this._isReduced()) return;
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const idx = Number(card.dataset.index);
      const s = this._states[idx];
      if (!s || s.hoverArmed) return;
      s.hoverArmed = true;
      s.lastHoverX = e.clientX;
      s.lastHoverT = performance.now();
      if (Math.abs(this._boardPointer.vx) > 40) {
        this._applyHoverImpulse(s, this._boardPointer.vx, e.clientY, card);
      }
    }, { signal });

    this._pinsLayerEl.addEventListener("pointerout", (e) => {
      const card = e.target.closest?.(".pin-card");
      if (!card) return;
      if (card.contains(e.relatedTarget)) return;
      const idx = Number(card.dataset.index);
      const s = this._states[idx];
      if (s) s.hoverArmed = false;
    }, { signal });

    this._pinsLayerEl.addEventListener("pointermove", (e) => {
      if (this._drag) {
        this._onDragMove(e);
        return;
      }
      if (this._isReduced() || (e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
      const card = e.target.closest?.(".pin-card");
      if (!card) return;
      const idx = Number(card.dataset.index);
      const s = this._states[idx];
      if (!s) return;
      const now = performance.now();
      if (!s.hoverArmed) {
        s.hoverArmed = true;
        s.lastHoverX = e.clientX;
        s.lastHoverT = now;
        return;
      }
      const dt = Math.max(8, now - s.lastHoverT);
      const dx = e.clientX - s.lastHoverX;
      s.lastHoverX = e.clientX;
      s.lastHoverT = now;
      if (Math.abs(dx) < 1.2) return;
      const vx = (dx / dt) * 1000;
      this._applyHoverImpulse(s, vx, e.clientY, card);
    }, { signal });

    this._pinsLayerEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const card = e.target.closest?.(".pin-card");
      if (!card) return;
      const idx = Number(card.dataset.index);
      const s = this._states[idx];
      if (!s) return;
      this._cancelReplay();
      try {
        card.setPointerCapture(e.pointerId);
      } catch {
        // 忽略合成事件无 pointerId 情形
      }
      this._drag = {
        index: idx,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        lastT: performance.now(),
        velX: 0,
        velY: 0,
        maxDist: 0,
        peakPull: 0,
        active: false,
      };
      s.anchorEl.setAttribute("data-active", "1");
    }, { signal });

    const finishDrag = (e, cancelled) => {
      if (!this._drag || e.pointerId !== this._drag.pointerId) return;
      const drag = this._drag;
      this._drag = null;
      const s = this._states[drag.index];
      if (!s) return;
      try {
        if (s.cardEl.hasPointerCapture?.(drag.pointerId)) {
          s.cardEl.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // 安全忽略
      }
      s.dragging = false;
      s.anchorEl.removeAttribute("data-dragging");
      s.anchorEl.removeAttribute("data-active");

      if (cancelled) {
        this._wakeLoop();
        return;
      }

      if (drag.maxDist <= 8) {
        // 轻点打开大图详情
        if (!this._isReduced()) {
          s.angVel += (drag.index % 2 === 0 ? -1.4 : 1.4);
          this._wakeLoop();
        }
        this._openDetail(drag.index);
        return;
      }

      if (this._isReduced()) {
        s.tx = 0;
        s.ty = 0;
        s.angle = 0;
        s.lift = 0;
        this._renderCard(s);
        this._setReadout("静置", false);
      } else {
        // 松手注入惯性速度，由二阶阻尼摆锤与弹簧系绳回弹
        s.vx = clamp(drag.velX * 0.42, -560, 560);
        s.vy = clamp(drag.velY * 0.36, -560, 560);
        s.angVel += clamp(-drag.velX * 0.0045, -4.5, 4.5);
        this._wakeLoop();
      }

      this.dispatchEvent(new CustomEvent("dp-release", {
        bubbles: true,
        composed: true,
        detail: {
          id: s.id,
          peakPull: Math.round(drag.peakPull),
          angleDeg: Math.round((s.angle * 180) / Math.PI),
          feel: this._feel,
        },
      }));
    };

    this._pinsLayerEl.addEventListener("pointerup", (e) => finishDrag(e, false), { signal });
    this._pinsLayerEl.addEventListener("pointercancel", (e) => finishDrag(e, true), { signal });

    // 键盘轻拨与打开详情
    this._pinsLayerEl.addEventListener("keydown", (e) => {
      const card = e.target.closest?.(".pin-card");
      if (!card) return;
      const idx = Number(card.dataset.index);
      const item = this._items[idx];
      if (!item) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this._cancelReplay();
        this.nudge(item.id, -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this._cancelReplay();
        this.nudge(item.id, 1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this._cancelReplay();
        this.nudge(item.id, 0);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this._cancelReplay();
        this._openDetail(idx);
      }
    }, { signal });

    // 详情弹层交互
    this._backdropEl.addEventListener("click", (e) => {
      if (e.target === this._backdropEl) {
        this._closeDetail();
        return;
      }
      const closeBtn = e.target.closest?.("[data-detail-close]");
      if (closeBtn) {
        this._closeDetail();
        return;
      }
      const navBtn = e.target.closest?.("[data-detail-nav]");
      if (navBtn && this._openIndex >= 0) {
        const step = Number(navBtn.dataset.detailNav) || 1;
        const nextIdx = (this._openIndex + step + this._items.length) % this._items.length;
        this._openDetail(nextIdx);
        return;
      }
      const nudgeBtn = e.target.closest?.("[data-detail-nudge]");
      if (nudgeBtn && this._openIndex >= 0) {
        const item = this._items[this._openIndex];
        this._closeDetail();
        if (item) this.nudge(item.id, 1);
      }
    }, { signal });

    this.shadowRoot.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this._openIndex >= 0) {
        e.preventDefault();
        this._closeDetail();
      }
    }, { signal });

    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (typeof ResizeObserver !== "undefined") {
      this._resizeObserver = new ResizeObserver(() => {
        this._updatePositions();
      });
      this._resizeObserver.observe(this._shellEl);
    }
  }

  _applyHoverImpulse(state, vx, clientY, cardEl) {
    const preset = FEELS[this._feel];
    const rect = cardEl.getBoundingClientRect();
    const normY = rect.height > 0 ? clamp((clientY - rect.top) / rect.height, 0, 1) : 0.6;
    // 触点越靠挂牌下方，力臂越长，摆幅越明显
    const lever = 0.45 + 0.55 * normY;
    const impulse = clamp(-vx * preset.hoverGain * lever, -4.8, 4.8);
    state.angVel = clamp(state.angVel + impulse * 0.42, -7.2, 7.2);
    this._wakeLoop();
  }

  _onDragMove(e) {
    const drag = this._drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const s = this._states[drag.index];
    if (!s) return;

    const rawDx = e.clientX - drag.startX;
    const rawDy = e.clientY - drag.startY;
    const dist = Math.hypot(rawDx, rawDy);
    if (dist > drag.maxDist) drag.maxDist = dist;

    if (!drag.active && dist > 4) {
      drag.active = true;
      s.dragging = true;
      s.anchorEl.setAttribute("data-dragging", "1");
    }
    if (!drag.active) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastT);
    const instVx = ((e.clientX - drag.lastX) / dt) * 1000;
    const instVy = ((e.clientY - drag.lastY) / dt) * 1000;
    drag.velX = drag.velX * 0.5 + instVx * 0.5;
    drag.velY = drag.velY * 0.5 + instVy * 0.5;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastT = now;

    if (this._isReduced()) {
      s.tx = clamp(rawDx * 0.16, -8, 8);
      s.ty = clamp(rawDy * 0.16, -4, 10);
      s.angle = 0;
      s.lift = 0.35;
      drag.peakPull = Math.max(drag.peakPull, Math.hypot(s.tx, s.ty));
      this._renderCard(s);
      this._setReadout(`拉扯 ${Math.round(Math.hypot(s.tx, s.ty))}px`, true);
      return;
    }

    const tx = rubberBand(rawDx, 44);
    const ty = rawDy >= 0 ? rubberBand(rawDy, 52) : rubberBand(rawDy, 14);
    s.tx = tx;
    s.ty = ty;
    s.vx = 0;
    s.vy = 0;

    // 顺着拉扯方向自然偏摆（CSS rotate 正值为顺时针，底边向左；右拉取负角）
    const pullAngle = clamp(-Math.atan2(tx, 96 + Math.max(0, ty)) * 0.94, -0.66, 0.66);
    s.angle += (pullAngle - s.angle) * 0.38;
    s.angVel = 0;

    const pullLen = Math.hypot(tx, ty);
    drag.peakPull = Math.max(drag.peakPull, pullLen);
    s.lift = clamp(pullLen / 42, 0.18, 1);

    this._renderCard(s);
    this._setReadout(`拉扯 ${Math.round(pullLen)}px`, true);
  }

  _applyFeel(next, emit) {
    this._feel = next === "bouncy" ? "bouncy" : "soft";
    for (const btn of this._feelBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.feel === this._feel));
    }
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-feel-change", {
        bubbles: true,
        composed: true,
        detail: { feel: this._feel },
      }));
    }
  }

  _applyBoard(next, emit) {
    this._board = next === "cork" ? "cork" : "map";
    this._boardEl?.setAttribute("data-board", this._board);
    for (const btn of this._boardBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.board === this._board));
    }
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-board-change", {
        bubbles: true,
        composed: true,
        detail: { board: this._board },
      }));
    }
  }

  _updatePositions() {
    if (!this._shellEl || !this._states.length) return;
    const width = this._shellEl.getBoundingClientRect().width || 600;
    const narrow = width <= 440;
    this._isNarrow = narrow;
    const coords = narrow ? PIN_POSITIONS_NARROW : PIN_POSITIONS_WIDE;

    const pts = [];
    this._states.forEach((s, idx) => {
      const pos = coords[idx % coords.length];
      s.anchorEl.style.left = `${pos.x}%`;
      s.anchorEl.style.top = `${pos.y}%`;
      pts.push(pos);
    });

    if (pts.length >= 2 && this._routePathEl) {
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5 + (i % 2 === 1 ? -5 : 5);
        d += ` Q ${mx} ${my} ${p1.x} ${p1.y}`;
      }
      this._routePathEl.setAttribute("d", d);
    }
  }

  _wakeLoop() {
    if (this._isReduced()) return;
    if (!this._rafId) {
      this._lastFrame = performance.now();
      this._rafId = requestAnimationFrame((t) => this._tick(t));
    }
  }

  _tick(now) {
    this._rafId = 0;
    const rawDt = Math.min(0.032, Math.max(0.004, (now - this._lastFrame) / 1000));
    this._lastFrame = now;
    const preset = FEELS[this._feel];
    const substeps = 2;
    const dt = rawDt / substeps;

    let anyMoving = false;
    let maxDeg = 0;
    let maxPull = 0;

    for (const s of this._states) {
      if (s.dragging) {
        anyMoving = true;
        maxPull = Math.max(maxPull, Math.hypot(s.tx, s.ty));
        continue;
      }

      for (let step = 0; step < substeps; step++) {
        // 1. 系绳二阶阻尼弹簧
        const ax = -preset.kPos * s.tx - preset.cPos * s.vx;
        const ay = -preset.kPos * s.ty - preset.cPos * s.vy;
        s.vx += ax * dt;
        s.vy += ay * dt;
        s.tx += s.vx * dt;
        s.ty += s.vy * dt;

        // 2. 摆锤二阶阻尼方程（带横向回弹加速度惯性耦合）
        const aAng = -preset.kAng * s.angle - preset.cAng * s.angVel + preset.coupling * ax;
        s.angVel += aAng * dt;
        s.angle = clamp(s.angle + s.angVel * dt, -0.72, 0.72);
      }

      const targetLift = clamp(Math.hypot(s.tx, s.ty) / 42 + Math.abs(s.angle) * 0.35, 0, 1);
      s.lift += (targetLift - s.lift) * 0.25;

      const settled =
        Math.abs(s.angle) < 0.0008 &&
        Math.abs(s.angVel) < 0.004 &&
        Math.abs(s.tx) < 0.08 &&
        Math.abs(s.ty) < 0.08 &&
        Math.abs(s.vx) < 0.4 &&
        Math.abs(s.vy) < 0.4;

      if (settled) {
        s.angle = 0;
        s.angVel = 0;
        s.tx = 0;
        s.ty = 0;
        s.vx = 0;
        s.vy = 0;
        s.lift = 0;
      } else {
        anyMoving = true;
        maxDeg = Math.max(maxDeg, Math.abs((s.angle * 180) / Math.PI));
        maxPull = Math.max(maxPull, Math.hypot(s.tx, s.ty));
      }

      this._renderCard(s);
    }

    if (!this._drag) {
      if (!anyMoving) {
        this._setReadout("静置", false);
      } else if (maxPull >= 4) {
        this._setReadout(`回弹 ${Math.round(maxPull)}px`, true);
      } else {
        this._setReadout(`摆动 ${maxDeg.toFixed(1)}°`, true);
      }
    }

    if (anyMoving) {
      this._rafId = requestAnimationFrame((t) => this._tick(t));
    }
  }

  _renderAllTransforms() {
    for (const s of this._states) this._renderCard(s);
  }

  _renderCard(s) {
    const deg = (s.angle * 180) / Math.PI;
    const stretchY = this._isReduced() ? 1 : 1 + clamp(s.ty, 0, 52) * 0.0012;
    const stretchX = this._isReduced() ? 1 : 1 - clamp(s.ty, 0, 52) * 0.0006;
    s.cardEl.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) rotate(${deg.toFixed(2)}deg) scale(${stretchX.toFixed(4)}, ${stretchY.toFixed(4)})`;

    // 动态悬浮投影（无 filter/blur 动画，只改偏移与透明层次）
    const lift = s.lift;
    if (lift > 0.02) {
      const sx = (-Math.sin(s.angle) * 10 * lift).toFixed(1);
      const sy = (4 + lift * 14).toFixed(1);
      const blur = (10 + lift * 16).toFixed(1);
      const alpha = (0.14 + lift * 0.14).toFixed(3);
      s.cardEl.style.boxShadow = `${sx}px ${sy}px ${blur}px -3px rgba(0, 0, 0, ${alpha}), 0 1px 3px rgba(0, 0, 0, 0.10)`;
    } else {
      s.cardEl.style.boxShadow = "";
    }

    const pullLen = Math.hypot(s.tx, s.ty);
    if (pullLen > 1.5) {
      const op = clamp((pullLen - 1.5) / 14, 0, 0.85).toFixed(2);
      s.tetherLineEl.setAttribute("x2", s.tx.toFixed(1));
      s.tetherLineEl.setAttribute("y2", s.ty.toFixed(1));
      s.tetherLineEl.style.opacity = op;
      s.tetherDotEl.setAttribute("cx", s.tx.toFixed(1));
      s.tetherDotEl.setAttribute("cy", s.ty.toFixed(1));
      s.tetherDotEl.style.opacity = op;
    } else {
      s.tetherLineEl.style.opacity = "0";
      s.tetherDotEl.style.opacity = "0";
    }
  }

  _settleImmediately() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    for (const s of this._states) {
      s.angle = 0;
      s.angVel = 0;
      s.tx = 0;
      s.ty = 0;
      s.vx = 0;
      s.vy = 0;
      s.lift = 0;
      this._renderCard(s);
    }
    this._setReadout("静置", false);
  }

  _setReadout(text, active) {
    if (!this._readoutEl) return;
    if (this._readoutEl.textContent !== text) this._readoutEl.textContent = text;
    this._readoutEl.dataset.active = active ? "1" : "0";
  }

  _announce(text) {
    if (!this._liveEl) return;
    this._liveEl.textContent = "";
    this._schedule(() => {
      if (this._liveEl) this._liveEl.textContent = text;
    }, 20);
  }

  _openDetail(idx) {
    const item = this._items[idx];
    if (!item) return;
    this._lastFocusedIndex = idx;
    this._openIndex = idx;
    this._detailArtEl.innerHTML = renderArtworkSvg(item.art, `${this._uid}d${idx}_`);
    this._detailTitleEl.textContent = item.title;
    this._detailCoordsEl.textContent = item.coords;
    this._detailMetaEl.textContent = `${item.location} · ${item.date}`;
    this._detailNoteEl.textContent = item.note;
    this._backdropEl.setAttribute("data-open", "1");
    this._backdropEl.setAttribute("aria-hidden", "false");
    this._detailCloseEl?.focus();
    this._announce(`已展开${item.title}详情`);
    this.dispatchEvent(new CustomEvent("dp-open", {
      bubbles: true,
      composed: true,
      detail: { id: item.id },
    }));
  }

  _closeDetail() {
    if (this._openIndex < 0) return;
    const closedItem = this._items[this._openIndex];
    const restoreIdx = this._lastFocusedIndex;
    this._openIndex = -1;
    this._backdropEl.setAttribute("data-open", "0");
    this._backdropEl.setAttribute("aria-hidden", "true");
    if (restoreIdx >= 0 && this._states[restoreIdx]) {
      this._states[restoreIdx].cardEl.focus();
    }
    if (closedItem) {
      this._announce(`已收起${closedItem.title}详情`);
      this.dispatchEvent(new CustomEvent("dp-close", {
        bubbles: true,
        composed: true,
        detail: { id: closedItem.id },
      }));
    }
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _cancelReplay() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
  }

  nudge(id, dir = 1) {
    const idx = this._states.findIndex((s) => s.id === id);
    const s = idx >= 0 ? this._states[idx] : this._states[0];
    if (!s) return;
    const item = this._items[s.index];
    if (this._isReduced()) {
      this._announce(`已轻拨${item?.title || "挂牌"}`);
      return;
    }
    const preset = FEELS[this._feel];
    if (dir === 0) {
      s.ty = Math.min(s.ty + 28, 42);
      s.vy = preset.tugVy;
      s.angVel += (s.index % 2 === 0 ? -1.4 : 1.4);
      this._announce(`已向下拉扯并释放${item?.title || "挂牌"}`);
    } else {
      const sign = dir < 0 ? 1 : -1;
      s.angVel = clamp(s.angVel + sign * preset.flickVel, -7.5, 7.5);
      s.tx = clamp(s.tx + (dir < 0 ? -10 : 10), -26, 26);
      this._announce(`已向${dir < 0 ? "左" : "右"}轻拨${item?.title || "挂牌"}`);
    }
    this._wakeLoop();
  }

  replay() {
    this._cancelReplay();
    if (this._openIndex >= 0) this._closeDetail();
    if (this._isReduced()) {
      this._announce("当前为减弱动效模式，已保持静置");
      return;
    }
    const preset = FEELS[this._feel];
    // 第一段：微风自左向右拂过四张挂牌
    this._states.forEach((s, i) => {
      this._schedule(() => {
        s.angVel += -preset.flickVel * 0.72;
        this._wakeLoop();
      }, i * 110);
    });
    // 第二段：模拟拉扯第一枚卡片后松手回弹
    const lead = this._states[0];
    if (lead) {
      this._schedule(() => {
        lead.tx = 26;
        lead.ty = 38;
        lead.angle = -0.32;
        lead.lift = 0.85;
        this._renderCard(lead);
        this._setReadout("拉扯 46px", true);
      }, 640);
      this._schedule(() => {
        lead.vx = -60;
        lead.vy = -80;
        lead.angVel = 1.6;
        this._wakeLoop();
      }, 880);
    }
  }
}

if (!customElements.get("dp-swing-photo-pin")) {
  customElements.define("dp-swing-photo-pin", DpSwingPhotoPin);
}
