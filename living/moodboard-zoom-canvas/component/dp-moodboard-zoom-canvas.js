/**
 * <dp-moodboard-zoom-canvas> — 逐项放大情绪板画布
 *
 * 交互形态灵感参考 X 收藏展示（https://x.com/i/status/2129690934862610540），
 * 全部代码、弹簧相机算法、6 张纯 SVG/Canvas 视觉样本卡与文案均为零依赖原创实现。
 *
 * 属性：
 *   layout="scattered|editorial|arc"（默认 scattered，情绪板排布方式）
 *   zoom="balanced|close|wide"（默认 balanced，放大检视时的镜头倍率）
 *   active="-1|0..5"（-1 为全景，0..5 为聚焦对应卡片）
 *   theme="light|dark"
 *   reduced-motion（布尔属性）
 *
 * 事件：
 *   dp-focus   { detail: { index, item, mode } }  // mode: "overview" | "focus"
 *   dp-tour    { detail: { playing, index } }
 *   dp-layout  { detail: { layout } }
 *
 * 方法：
 *   focusItem(index), resetOverview(), step(delta), startTour(), stopTour(), toggleTour(), replay()
 */

const ITEMS = [
  {
    id: "palette",
    code: "01",
    category: "色板",
    en: "PALETTE",
    title: "暖陶五色阶",
    spec: "60 / 25 / 15 比例",
    note: "以暖宣纸托底，赭陶与松烟灰拉开主次，苔青只点亮局部状态。",
    swatch: "#c45a32",
    w: 238,
    h: 176,
  },
  {
    id: "poster",
    code: "02",
    category: "海报",
    en: "POSTER",
    title: "秋日展演海报",
    spec: "双色套印 · 网格",
    note: "大弧面色块压住上部重心，左下留出等宽日期与编号建立呼吸感。",
    swatch: "#31538a",
    w: 218,
    h: 268,
  },
  {
    id: "material",
    code: "03",
    category: "材质",
    en: "MATERIAL",
    title: "粗纹亚麻纸",
    spec: "320 GSM · Canvas",
    note: "程序化织纹与细颗粒模拟纸面漫反射，低对比微肌理避免视觉噪杂。",
    swatch: "#9e7b56",
    w: 234,
    h: 186,
  },
  {
    id: "type",
    code: "04",
    category: "字样",
    en: "SPECIMEN",
    title: "衬线比例字样",
    spec: "x-height 0.52",
    note: "标题用高对比衬线建立气质，注释回退清晰无衬线与等宽数字。",
    swatch: "#3d352e",
    w: 252,
    h: 180,
  },
  {
    id: "composition",
    code: "05",
    category: "构图",
    en: "GRID",
    title: "黄金分割构图",
    spec: "1 : 1.618 视线轴",
    note: "将主视觉锚在右侧黄金交点，左上留白承接文字流并保持对角平衡。",
    swatch: "#5a7a64",
    w: 230,
    h: 178,
  },
  {
    id: "symbol",
    code: "06",
    category: "符号",
    en: "MARK",
    title: "光圈几何徽记",
    spec: "8×8 基线 · 3 尺码",
    note: "同心圆与四向切线构形，在 32px 到 8px 缩略尺寸仍保持清晰开口。",
    swatch: "#b36b2c",
    w: 214,
    h: 204,
  },
];

// 三种画布排布方案（逻辑坐标系中心约 512 × 322）
const LAYOUTS = {
  scattered: {
    label: "散落桌台",
    bounds: { cx: 512, cy: 320, w: 880, h: 556 },
    slots: [
      { x: 206, y: 192, rot: -3.4 },
      { x: 504, y: 196, rot: 1.9 },
      { x: 812, y: 180, rot: -2.5 },
      { x: 236, y: 448, rot: 2.6 },
      { x: 548, y: 484, rot: -1.8 },
      { x: 826, y: 442, rot: 3.1 },
    ],
  },
  editorial: {
    label: "错落画墙",
    bounds: { cx: 512, cy: 316, w: 874, h: 546 },
    slots: [
      { x: 216, y: 184, rot: -0.6 },
      { x: 512, y: 194, rot: 0.4 },
      { x: 808, y: 186, rot: -0.5 },
      { x: 218, y: 442, rot: 0.5 },
      { x: 512, y: 468, rot: -0.4 },
      { x: 808, y: 440, rot: 0.6 },
    ],
  },
  arc: {
    label: "弧形陈列",
    bounds: { cx: 512, cy: 324, w: 916, h: 564 },
    slots: [
      { x: 188, y: 244, rot: -7.2 },
      { x: 510, y: 178, rot: -0.8 },
      { x: 834, y: 240, rot: 6.8 },
      { x: 248, y: 472, rot: 4.8 },
      { x: 518, y: 496, rot: -1.4 },
      { x: 786, y: 468, rot: -5.2 },
    ],
  },
};

const ZOOM_PRESETS = {
  balanced: 1.0,
  close: 1.18,
  wide: 0.84,
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function renderCardArtwork(item) {
  if (item.id === "palette") {
    return `
      <svg class="art-svg" viewBox="0 0 220 144" fill="none" aria-hidden="true">
        <rect width="220" height="144" rx="6" fill="#faf5ec"/>
        <rect x="12" y="12" width="106" height="74" rx="5" fill="#c45a32"/>
        <rect x="124" y="12" width="42" height="74" rx="5" fill="#dfa568"/>
        <rect x="172" y="12" width="36" height="74" rx="5" fill="#6b7a65"/>
        <rect x="12" y="92" width="76" height="22" rx="4" fill="#efe4d2" stroke="#2c2621" stroke-opacity="0.12"/>
        <rect x="94" y="92" width="54" height="22" rx="4" fill="#2c2621"/>
        <rect x="154" y="92" width="54" height="22" rx="4" fill="#8b6b4c"/>
        <text x="18" y="76" font-family="ui-monospace, monospace" font-size="8.5" fill="#fff7ee" opacity="0.92">#C45A32</text>
        <text x="100" y="106" font-family="ui-monospace, monospace" font-size="7.5" fill="#f5ede1">#2C2621</text>
        <text x="12" y="131" font-family="ui-monospace, monospace" font-size="8" fill="#6e6052">TERRACOTTA · OCHRE · MOSS · INK</text>
        <circle cx="204" cy="128" r="3" fill="#c45a32"/>
      </svg>`;
  }

  if (item.id === "poster") {
    return `
      <svg class="art-svg" viewBox="0 0 200 236" fill="none" aria-hidden="true">
        <rect width="200" height="236" rx="6" fill="#f4eee2"/>
        <line x1="16" y1="26" x2="184" y2="26" stroke="#25221e" stroke-opacity="0.22" stroke-width="0.9"/>
        <text x="16" y="20" font-family="ui-monospace, monospace" font-size="7.5" fill="#4f483f" letter-spacing="0.8">AUTUMN EXHIBITION · NO.04</text>
        <circle cx="122" cy="96" r="52" fill="#d35830"/>
        <path d="M22 146 A72 72 0 0 1 164 114 L164 166 L22 166 Z" fill="#27477a" fill-opacity="0.9"/>
        <circle cx="78" cy="116" r="24" fill="#f4eee2"/>
        <circle cx="78" cy="116" r="9" fill="#d35830"/>
        <line x1="16" y1="178" x2="184" y2="178" stroke="#25221e" stroke-opacity="0.25" stroke-width="0.9"/>
        <text x="16" y="199" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#1e1b18">FORM &amp; PACE</text>
        <text x="16" y="216" font-family="ui-monospace, monospace" font-size="8" fill="#5e554b">10.18 — 11.24 · GALLERY WEST</text>
        <rect x="158" y="204" width="26" height="14" rx="7" stroke="#27477a" stroke-width="1.2"/>
        <text x="165" y="214" font-family="ui-monospace, monospace" font-size="7.5" fill="#27477a">A2</text>
      </svg>`;
  }

  if (item.id === "material") {
    return `
      <div class="material-wrap">
        <canvas class="material-canvas" width="440" height="304" aria-hidden="true"></canvas>
        <div class="material-stamp" aria-hidden="true">
          <span>RAW LINEN</span>
          <span>320 GSM</span>
        </div>
      </div>`;
  }

  if (item.id === "type") {
    return `
      <svg class="art-svg" viewBox="0 0 236 148" fill="none" aria-hidden="true">
        <rect width="236" height="148" rx="6" fill="#fcfaf5"/>
        <line x1="14" y1="30" x2="222" y2="30" stroke="#c45a32" stroke-opacity="0.34" stroke-dasharray="3 3"/>
        <line x1="14" y1="58" x2="222" y2="58" stroke="#c45a32" stroke-opacity="0.25" stroke-dasharray="2 3"/>
        <line x1="14" y1="96" x2="222" y2="96" stroke="#c45a32" stroke-opacity="0.48"/>
        <text x="18" y="96" font-family="Georgia, 'Times New Roman', serif" font-size="74" font-weight="400" fill="#221d18">Aa</text>
        <text x="130" y="47" font-family="ui-monospace, monospace" font-size="7.5" fill="#b8561c">CAP 72pt</text>
        <text x="130" y="68" font-family="ui-monospace, monospace" font-size="7.5" fill="#7c6d5c">X-HT 0.52</text>
        <text x="130" y="88" font-family="ui-monospace, monospace" font-size="7.5" fill="#7c6d5c">KERN -0.02em</text>
        <text x="18" y="118" font-family="Georgia, serif" font-size="11.5" fill="#3b322a">Quiet rhythm shapes clear hierarchy.</text>
        <text x="18" y="135" font-family="ui-monospace, monospace" font-size="8" fill="#7c6d5c">300 LIGHT · 500 MEDIUM · 700 BOLD</text>
      </svg>`;
  }

  if (item.id === "composition") {
    return `
      <svg class="art-svg" viewBox="0 0 214 146" fill="none" aria-hidden="true">
        <rect width="214" height="146" rx="6" fill="#f3f4ef"/>
        <rect x="14" y="14" width="186" height="114" rx="2" stroke="#3c4c40" stroke-opacity="0.35" stroke-width="1"/>
        <line x1="129" y1="14" x2="129" y2="128" stroke="#3c4c40" stroke-opacity="0.38" stroke-width="1"/>
        <line x1="129" y1="84" x2="200" y2="84" stroke="#3c4c40" stroke-opacity="0.38" stroke-width="1"/>
        <line x1="156" y1="84" x2="156" y2="128" stroke="#3c4c40" stroke-opacity="0.28" stroke-width="0.9"/>
        <path d="M14 128 A115 114 0 0 1 129 14 A71 70 0 0 1 200 84 A44 44 0 0 1 156 128 A27 27 0 0 1 129 101" stroke="#c45a32" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="28" y="28" width="54" height="12" rx="2" fill="#3c4c40" fill-opacity="0.22"/>
        <rect x="28" y="46" width="76" height="6" rx="2" fill="#3c4c40" fill-opacity="0.14"/>
        <rect x="28" y="57" width="62" height="6" rx="2" fill="#3c4c40" fill-opacity="0.14"/>
        <circle cx="156" cy="84" r="14" fill="#5a7a64" fill-opacity="0.22" stroke="#5a7a64" stroke-width="1.4"/>
        <circle cx="156" cy="84" r="4" fill="#c45a32"/>
        <text x="14" y="139" font-family="ui-monospace, monospace" font-size="7.5" fill="#4f5f53">GOLDEN RATIO · 1 : 1.618 · FOCAL AXIS</text>
      </svg>`;
  }

  return `
    <svg class="art-svg" viewBox="0 0 198 172" fill="none" aria-hidden="true">
      <rect width="198" height="172" rx="6" fill="#faf6ee"/>
      <g stroke="#2c2621" stroke-opacity="0.12" stroke-width="0.8">
        <line x1="99" y1="14" x2="99" y2="128"/>
        <line x1="42" y1="71" x2="156" y2="71"/>
        <circle cx="99" cy="71" r="46" stroke-dasharray="3 3"/>
        <circle cx="99" cy="71" r="28"/>
      </g>
      <path d="M99 28 L113 57 L142 71 L113 85 L99 114 L85 85 L56 71 L85 57 Z" fill="#2c2621"/>
      <circle cx="99" cy="71" r="10" fill="#faf6ee"/>
      <circle cx="99" cy="71" r="4.5" fill="#c45a32"/>
      <line x1="16" y1="138" x2="182" y2="138" stroke="#2c2621" stroke-opacity="0.14"/>
      <g transform="translate(30 153)" fill="#2c2621">
        <path d="M0-10 L3.2-3.2 L10 0 L3.2 3.2 L0 10 L-3.2 3.2 L-10 0 L-3.2-3.2 Z"/>
        <circle r="2.6" fill="#faf6ee"/>
      </g>
      <g transform="translate(64 153)" fill="#2c2621">
        <path d="M0-6.5 L2.1-2.1 L6.5 0 L2.1 2.1 L0 6.5 L-2.1 2.1 L-6.5 0 L-2.1-2.1 Z"/>
        <circle r="1.8" fill="#faf6ee"/>
      </g>
      <g transform="translate(90 153)" fill="#2c2621">
        <path d="M0-4 L1.3-1.3 L4 0 L1.3 1.3 L0 4 L-1.3 1.3 L-4 0 L-1.3-1.3 Z"/>
      </g>
      <text x="114" y="156" font-family="ui-monospace, monospace" font-size="7.5" fill="#6b5e50">32 · 16 · 8px</text>
    </svg>`;
}

function renderThumbIcon(id) {
  if (id === "palette") {
    return `<svg viewBox="0 0 28 20" fill="none" aria-hidden="true"><rect x="2" y="2" width="11" height="16" rx="2" fill="#c45a32"/><rect x="14.5" y="2" width="5.5" height="16" rx="1.5" fill="#dfa568"/><rect x="21.5" y="2" width="4.5" height="16" rx="1.5" fill="#6b7a65"/></svg>`;
  }
  if (id === "poster") {
    return `<svg viewBox="0 0 28 20" fill="none" aria-hidden="true"><rect x="5" y="1.5" width="18" height="17" rx="2" fill="#f0e7d6" stroke="currentColor" stroke-opacity="0.25"/><circle cx="15.5" cy="8.5" r="4.5" fill="#d35830"/><path d="M7.5 14.5 A6 6 0 0 1 20.5 11.5 L20.5 16 L7.5 16 Z" fill="#27477a"/></svg>`;
  }
  if (id === "material") {
    return `<svg viewBox="0 0 28 20" fill="none" aria-hidden="true"><rect x="2" y="2" width="24" height="16" rx="2.5" fill="#dfd2be"/><path d="M4 6H24M4 10H24M4 14H24M8 3V17M14 3V17M20 3V17" stroke="#8b7355" stroke-opacity="0.45" stroke-width="0.9"/></svg>`;
  }
  if (id === "type") {
    return `<svg viewBox="0 0 28 20" fill="none" aria-hidden="true"><rect x="2" y="2" width="24" height="16" rx="2.5" fill="#f8f4ec" stroke="currentColor" stroke-opacity="0.2"/><line x1="4" y1="14.5" x2="24" y2="14.5" stroke="#c45a32" stroke-opacity="0.5"/><text x="6.5" y="14.5" font-family="Georgia, serif" font-size="11.5" fill="#2a2118">Aa</text></svg>`;
  }
  if (id === "composition") {
    return `<svg viewBox="0 0 28 20" fill="none" aria-hidden="true"><rect x="2.5" y="2.5" width="23" height="15" rx="2" fill="#edf0e8" stroke="#5a7a64" stroke-opacity="0.5"/><line x1="16.5" y1="2.5" x2="16.5" y2="17.5" stroke="#5a7a64" stroke-opacity="0.5"/><path d="M4 16 A12 12 0 0 1 16.5 4 A8 8 0 0 1 24 12" stroke="#c45a32" stroke-width="1.3"/></svg>`;
  }
  return `<svg viewBox="0 0 28 20" fill="none" aria-hidden="true"><rect x="2" y="2" width="24" height="16" rx="2.5" fill="#f7f1e6" stroke="currentColor" stroke-opacity="0.2"/><path d="M14 4 L15.8 8.2 L20 10 L15.8 11.8 L14 16 L12.2 11.8 L8 10 L12.2 8.2 Z" fill="#2c2621"/><circle cx="14" cy="10" r="1.6" fill="#c45a32"/></svg>`;
}

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 760px;
    min-width: 0;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #1f1b17);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f4efe6);
    --_ink: var(--dp-ink, #1f1b17);
    --_muted: var(--dp-muted, #73685c);
    --_accent: var(--dp-accent, #c45a32);
    --_line: var(--dp-line, rgba(31, 27, 23, 0.12));
    --_radius: var(--dp-radius, 18px);
    --_card-paper: #fffdf9;
    --_card-border: rgba(31, 27, 23, 0.12);
    --_card-shadow: 0 10px 26px -12px rgba(32, 24, 16, 0.24), 0 2px 6px rgba(32, 24, 16, 0.08);
    --_card-shadow-focus: 0 22px 44px -16px rgba(32, 24, 16, 0.34), 0 4px 12px rgba(32, 24, 16, 0.12);
    --_dot: rgba(31, 27, 23, 0.11);
    --_tape: rgba(235, 223, 198, 0.82);
  }

  :host([theme="dark"]) {
    color: var(--dp-ink, #f2ede5);
    --_surface: var(--dp-surface, #1a1816);
    --_surface-subtle: var(--dp-surface-subtle, #23201d);
    --_ink: var(--dp-ink, #f2ede5);
    --_muted: var(--dp-muted, #a1978b);
    --_accent: var(--dp-accent, #e07b4f);
    --_line: var(--dp-line, rgba(242, 237, 229, 0.13));
    --_card-paper: #282420;
    --_card-border: rgba(242, 237, 229, 0.14);
    --_card-shadow: 0 14px 32px -12px rgba(0, 0, 0, 0.56), 0 2px 8px rgba(0, 0, 0, 0.32);
    --_card-shadow-focus: 0 26px 52px -14px rgba(0, 0, 0, 0.72), 0 4px 14px rgba(0, 0, 0, 0.42);
    --_dot: rgba(242, 237, 229, 0.11);
    --_tape: rgba(176, 158, 128, 0.36);
  }

  *, *::before, *::after { box-sizing: border-box; }

  .shell {
    width: 100%;
    min-width: 0;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    display: flex;
    flex-direction: column;
    box-shadow: 0 16px 40px -22px rgba(24, 18, 12, 0.22);
  }

  :host([theme="dark"]) .shell {
    box-shadow: 0 20px 46px -20px rgba(0, 0, 0, 0.64);
  }

  /* 顶部信息栏 */
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    padding: 11px 14px;
    background: var(--_surface);
    border-bottom: 1px solid var(--_line);
    border-radius: calc(var(--_radius) - 1px) calc(var(--_radius) - 1px) 0 0;
    min-width: 0;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }

  .dot-badge {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--_accent);
    flex-shrink: 0;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 18%, transparent);
    transition: background-color 240ms ease-out;
  }

  .brand-copy {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    flex-wrap: wrap;
  }

  .board-title {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--_ink);
    line-height: 1.25;
    white-space: nowrap;
  }

  .board-meta {
    font-size: 11.5px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
    white-space: nowrap;
  }

  .top-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .zoom-pill {
    font-family: ui-monospace, "Geist Mono", monospace;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--_muted);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: 999px;
    padding: 3px 8px;
    line-height: 1.3;
  }

  .step-btn {
    appearance: none;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    display: grid;
    place-items: center;
    cursor: pointer;
    padding: 0;
    transition: background-color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
  }

  .step-btn svg {
    width: 14px;
    height: 14px;
  }

  .step-btn:active { transform: scale(0.95); }
  .step-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .step-btn:hover {
      background: var(--_surface-subtle);
      border-color: var(--_accent);
    }
  }

  /* 情绪板主视口 */
  .board-viewport {
    position: relative;
    width: 100%;
    height: 386px;
    overflow: hidden;
    background-color: var(--_surface-subtle);
    background-image:
      radial-gradient(circle at 1px 1px, var(--_dot) 1px, transparent 0);
    background-size: 22px 22px;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    outline: none;
    isolation: isolate;
  }

  .board-viewport.dragging {
    cursor: grabbing;
  }

  .board-viewport:focus-visible {
    box-shadow: inset 0 0 0 2px var(--_accent);
  }

  /* 世界坐标图层 */
  .world-stage {
    position: absolute;
    left: 0;
    top: 0;
    width: 0;
    height: 0;
    transform-origin: 0 0;
    will-change: transform;
  }

  /* 桌台微弱参考标尺 */
  .board-frame-mark {
    position: absolute;
    left: 72px;
    top: 44px;
    width: 880px;
    height: 552px;
    border: 1px dashed var(--_line);
    border-radius: 14px;
    pointer-events: none;
  }

  .board-frame-tag {
    position: absolute;
    left: 14px;
    top: 10px;
    font-family: ui-monospace, "Geist Mono", monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    color: var(--_muted);
    opacity: 0.72;
  }

  /* 单张情绪板卡片 */
  .mb-card {
    position: absolute;
    left: 0;
    top: 0;
    padding: 8px 8px 10px;
    background: var(--_card-paper);
    border: 1px solid var(--_card-border);
    border-radius: 11px;
    box-shadow: var(--_card-shadow);
    cursor: pointer;
    transform-origin: center center;
    will-change: transform, opacity;
    transition:
      opacity 320ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1),
      border-color 240ms ease-out;
  }

  .mb-card::before {
    content: "";
    position: absolute;
    top: -6px;
    left: 50%;
    width: 44px;
    height: 12px;
    transform: translateX(-50%) rotate(-1.2deg);
    background: var(--_tape);
    border-radius: 2px;
    pointer-events: none;
  }

  .mb-card.is-dimmed {
    opacity: 0.34;
  }

  .mb-card.is-focused {
    z-index: 5;
    border-color: var(--_accent);
    box-shadow: var(--_card-shadow-focus);
  }

  .mb-card:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 4px;
  }

  @media (hover: hover) and (pointer: fine) {
    .mb-card:hover {
      border-color: var(--_accent);
    }
    .mb-card.is-dimmed:hover {
      opacity: 0.76;
    }
  }

  .card-art {
    width: 100%;
    border-radius: 6px;
    overflow: hidden;
    display: block;
    line-height: 0;
  }

  .art-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .material-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 220 / 152;
    border-radius: 6px;
    overflow: hidden;
    background: #e7dccb;
  }

  .material-canvas {
    width: 100%;
    height: 100%;
    display: block;
  }

  .material-stamp {
    position: absolute;
    left: 8px;
    right: 8px;
    bottom: 8px;
    display: flex;
    justify-content: space-between;
    font-family: ui-monospace, "Geist Mono", monospace;
    font-size: 8px;
    letter-spacing: 0.06em;
    color: #3a3127;
    background: rgba(250, 246, 239, 0.76);
    padding: 3px 6px;
    border-radius: 4px;
  }

  .card-foot {
    margin-top: 7px;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
    padding: 0 2px;
  }

  .card-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--_ink);
    line-height: 1.2;
    white-space: nowrap;
  }

  .card-code {
    font-family: ui-monospace, "Geist Mono", monospace;
    font-size: 9.5px;
    color: var(--_muted);
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  /* 画布内聚焦注释浮条 */
  .focus-hud {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--_surface) 92%, transparent);
    border: 1px solid var(--_line);
    box-shadow: 0 8px 24px -10px rgba(20, 16, 12, 0.22);
    pointer-events: none;
    opacity: 0;
    transform: translateY(8px) scale(0.97);
    transition:
      opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .focus-hud.is-visible {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  .hud-main {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .hud-head {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .hud-tag {
    font-family: ui-monospace, "Geist Mono", monospace;
    font-size: 10px;
    font-weight: 600;
    color: var(--_accent);
    flex-shrink: 0;
  }

  .hud-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .hud-note {
    font-size: 11.5px;
    color: var(--_muted);
    line-height: 1.35;
  }

  .hud-key {
    font-family: ui-monospace, "Geist Mono", monospace;
    font-size: 10px;
    color: var(--_muted);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: 6px;
    padding: 3px 6px;
    white-space: nowrap;
    flex-shrink: 0;
  }

  /* 全景拖拽提示 */
  .pan-hint {
    position: absolute;
    top: 10px;
    right: 12px;
    font-size: 11px;
    color: var(--_muted);
    background: color-mix(in srgb, var(--_surface) 88%, transparent);
    border: 1px solid var(--_line);
    border-radius: 999px;
    padding: 3px 9px;
    pointer-events: none;
    transition: opacity 200ms ease-out;
  }

  .pan-hint.is-hidden {
    opacity: 0;
  }

  /* 底部控制与缩略导航条 */
  .dock {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px 13px;
    background: var(--_surface);
    border-top: 1px solid var(--_line);
    border-radius: 0 0 calc(var(--_radius) - 1px) calc(var(--_radius) - 1px);
    min-width: 0;
  }

  .thumb-strip {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
    width: 100%;
    min-width: 0;
  }

  .thumb-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_muted);
    border-radius: 10px;
    padding: 5px 4px 5px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    cursor: pointer;
    min-width: 0;
    transition:
      background-color 180ms ease-out,
      border-color 180ms ease-out,
      color 180ms ease-out,
      transform 120ms ease-out;
  }

  .thumb-btn svg {
    width: 28px;
    height: 20px;
    display: block;
    flex-shrink: 0;
  }

  .thumb-name {
    font-size: 11px;
    font-weight: 500;
    line-height: 1.15;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .thumb-btn[aria-pressed="true"] {
    background: var(--_surface);
    border-color: var(--_accent);
    color: var(--_ink);
    box-shadow: 0 0 0 1px var(--_accent);
  }

  .thumb-btn:active { transform: scale(0.96); }
  .thumb-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .thumb-btn:hover {
      border-color: var(--_accent);
      color: var(--_ink);
    }
  }

  .dock-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }

  .dock-status {
    font-size: 12px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .btn-group {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .action-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    padding: 8px 12px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color 180ms ease-out,
      border-color 180ms ease-out,
      color 180ms ease-out,
      transform 120ms ease-out;
  }

  .action-btn svg {
    width: 13px;
    height: 13px;
    flex-shrink: 0;
  }

  .action-btn.is-primary {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  .action-btn.is-active {
    border-color: var(--_accent);
    color: var(--_accent);
    background: color-mix(in srgb, var(--_accent) 10%, var(--_surface));
  }

  .action-btn:disabled {
    opacity: 0.45;
    cursor: default;
  }

  .action-btn:active:not(:disabled) { transform: scale(0.96); }
  .action-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .action-btn:hover:not(:disabled) {
      border-color: var(--_accent);
      background: var(--_surface-subtle);
    }
    .action-btn.is-primary:hover:not(:disabled) {
      background: var(--_accent);
      opacity: 0.92;
    }
  }

  .sr-live {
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

  @media (max-width: 480px) {
    .topbar {
      padding: 10px 11px;
    }
    .board-meta {
      display: none;
    }
    .board-viewport {
      height: 320px;
    }
    .dock {
      padding: 10px 10px 11px;
      gap: 8px;
    }
    .thumb-strip {
      gap: 4px;
    }
    .thumb-btn {
      padding: 4px 2px;
      border-radius: 8px;
    }
    .thumb-btn svg {
      width: 24px;
      height: 17px;
    }
    .thumb-name {
      font-size: 10px;
    }
    .hud-key {
      display: none;
    }
    .pan-hint {
      font-size: 10px;
      padding: 2px 7px;
    }
    .action-btn {
      padding: 7px 10px;
      font-size: 11.5px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mb-card,
    .focus-hud,
    .dot-badge,
    .thumb-btn,
    .action-btn,
    .step-btn {
      transition-duration: 0.01ms !important;
    }
  }

  :host([reduced-motion]) .mb-card,
  :host([reduced-motion]) .focus-hud,
  :host([reduced-motion]) .dot-badge,
  :host([reduced-motion]) .thumb-btn,
  :host([reduced-motion]) .action-btn,
  :host([reduced-motion]) .step-btn {
    transition-duration: 0.01ms !important;
  }
`;

export class DpMoodboardZoomCanvas extends HTMLElement {
  static get observedAttributes() {
    return ["layout", "zoom", "active", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._ro = null;
    this._rafId = 0;
    this._initRafId = 0;
    this._tourTimer = null;
    this._dragResetTimer = null;

    this._layoutKey = "scattered";
    this._zoomKey = "balanced";
    this._activeIndex = -1; // -1 = overview
    this._tourPlaying = false;
    this._prefersReduced = false;

    this._vw = 720;
    this._vh = 386;

    // 相机状态（当前与目标）
    this._cam = { x: 512, y: 320, scale: 0.7, rot: 0 };
    this._vel = { x: 0, y: 0, scale: 0, rot: 0 };
    this._target = { x: 512, y: 320, scale: 0.7, rot: 0 };
    this._panOffset = { x: 0, y: 0 };

    // 卡片位置当前状态（切换 layout 时平滑过渡）
    const initSlots = LAYOUTS.scattered.slots;
    this._cardPose = initSlots.map((s) => ({ x: s.x, y: s.y, rot: s.rot }));
    this._cardTarget = initSlots.map((s) => ({ x: s.x, y: s.y, rot: s.rot }));

    // 拖拽状态
    this._dragging = false;
    this._dragMoved = false;
    this._pointerId = null;
    this._downPt = { x: 0, y: 0 };
    this._lastPt = { x: 0, y: 0 };
    this._lastDragTime = 0;
    this._dragVel = { x: 0, y: 0 };
    this._lastTs = 0;
  }

  get active() {
    return this._activeIndex;
  }

  set active(val) {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) {
      this.resetOverview();
    } else {
      this.focusItem(clamp(Math.round(n), 0, ITEMS.length - 1));
    }
  }

  get layout() {
    return this._layoutKey;
  }

  set layout(val) {
    const key = Object.hasOwn(LAYOUTS, String(val)) ? String(val) : "scattered";
    if (this.getAttribute("layout") !== key) {
      this.setAttribute("layout", key);
    } else {
      this._applyLayout(key, true);
    }
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }

    // 读取当前属性
    const attrLayout = this.getAttribute("layout");
    if (attrLayout && Object.hasOwn(LAYOUTS, attrLayout)) {
      this._layoutKey = attrLayout;
    }
    const attrZoom = this.getAttribute("zoom");
    if (attrZoom && Object.hasOwn(ZOOM_PRESETS, attrZoom)) {
      this._zoomKey = attrZoom;
    }
    const attrActive = this.getAttribute("active");
    if (attrActive !== null && attrActive !== "") {
      const idx = Number(attrActive);
      this._activeIndex = Number.isInteger(idx) && idx >= 0 && idx < ITEMS.length ? idx : -1;
    }

    // 防止重复 connectedCallback 导致旧监听、Observer 或首帧 rAF 泄漏
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._initRafId) {
      cancelAnimationFrame(this._initRafId);
      this._initRafId = 0;
    }

    this._ac = new AbortController();
    const { signal } = this._ac;

    // 响应系统减弱动效偏好
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      this._prefersReduced = mq.matches;
      mq.addEventListener("change", (ev) => {
        this._prefersReduced = ev.matches;
      }, { signal });
    }

    this._bindEvents(signal);

    // 监听视口尺寸，窄屏自动重新适配缩放比例
    this._ro = new ResizeObserver(() => {
      this._measureViewport(false);
    });
    this._ro.observe(this._els.viewport);

    // 绘制材质卡 Canvas（重挂时保证恢复绘制）
    this._drawMaterialCanvas();

    // 初始化卡片排布与首帧相机
    this._setLayoutTargets(this._layoutKey, true);
    this._measureViewport(true);
    this._syncUI();

    this._initRafId = requestAnimationFrame(() => {
      this._initRafId = 0;
      if (!this.isConnected) return;
      this._measureViewport(true);
      this._drawMaterialCanvas();
      this._renderTransforms();
    });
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
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._initRafId) {
      cancelAnimationFrame(this._initRafId);
      this._initRafId = 0;
    }
    if (this._tourTimer) {
      clearTimeout(this._tourTimer);
      this._tourTimer = null;
    }
    if (this._dragResetTimer) {
      clearTimeout(this._dragResetTimer);
      this._dragResetTimer = null;
    }
    this._tourPlaying = false;
    this._dragging = false;
    this._dragMoved = false;
    this._pointerId = null;
    this._lastTs = 0;
    if (this._els?.viewport) {
      this._els.viewport.classList.remove("dragging");
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "layout") {
      const key = Object.hasOwn(LAYOUTS, String(newVal)) ? String(newVal) : "scattered";
      this._applyLayout(key, false);
    } else if (name === "zoom") {
      this._zoomKey = Object.hasOwn(ZOOM_PRESETS, String(newVal)) ? String(newVal) : "balanced";
      this._recomputeCameraTarget();
      this._startAnim();
    } else if (name === "active") {
      const idx = Number(newVal);
      if (newVal === null || newVal === "" || !Number.isFinite(idx) || idx < 0) {
        if (this._activeIndex !== -1) this.resetOverview();
      } else {
        const clamped = clamp(Math.round(idx), 0, ITEMS.length - 1);
        if (this._activeIndex !== clamped) this.focusItem(clamped);
      }
    } else if (name === "theme") {
      this._drawMaterialCanvas();
    } else if (name === "reduced-motion") {
      if (this._isReduced()) {
        this._snapToTarget();
      }
    }
  }

  _isReduced() {
    return this._prefersReduced || this.hasAttribute("reduced-motion");
  }

  _buildDom() {
    const cardsMarkup = ITEMS.map((item, idx) => `
      <article
        class="mb-card"
        data-index="${idx}"
        role="button"
        tabindex="0"
        aria-label="${item.code} ${item.category}：${item.title}"
        aria-pressed="false"
        style="width:${item.w}px"
      >
        <div class="card-art" data-dp-clip-ok="1">${renderCardArtwork(item)}</div>
        <div class="card-foot">
          <span class="card-label">${item.category} · ${item.title}</span>
          <span class="card-code">${item.code}</span>
        </div>
      </article>
    `).join("");

    const thumbsMarkup = ITEMS.map((item, idx) => `
      <button
        type="button"
        class="thumb-btn"
        data-thumb="${idx}"
        aria-pressed="false"
        aria-label="放大查看 ${item.category}：${item.title}"
      >
        ${renderThumbIcon(item.id)}
        <span class="thumb-name">${item.category}</span>
      </button>
    `).join("");

    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <section class="shell" role="region" aria-roledescription="moodboard canvas" aria-label="逐项放大情绪板画布">
        <header class="topbar">
          <div class="brand">
            <span class="dot-badge" aria-hidden="true"></span>
            <div class="brand-copy">
              <span class="board-title">设计情绪板</span>
              <span class="board-meta">点卡片放大 · 方向键切换 · Esc 全景</span>
            </div>
          </div>
          <div class="top-right">
            <span class="zoom-pill" data-role="zoom-pill">100%</span>
            <button type="button" class="step-btn" data-action="prev" aria-label="上一张参考卡">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3.5L5 8l4.5 4.5"/></svg>
            </button>
            <button type="button" class="step-btn" data-action="next" aria-label="下一张参考卡">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5L11 8l-4.5 4.5"/></svg>
            </button>
          </div>
        </header>

        <div
          class="board-viewport"
          data-dp-clip-ok="1"
          tabindex="0"
          role="application"
          aria-label="可平移缩放的情绪板画布，使用左右方向键逐项浏览，Escape 返回全景"
        >
          <div class="world-stage">
            <div class="board-frame-mark" aria-hidden="true">
              <span class="board-frame-tag">STUDIO BOARD · 06 ARTIFACTS</span>
            </div>
            ${cardsMarkup}
          </div>

          <div class="pan-hint" data-role="pan-hint">拖动平移 · 点选放大</div>

          <div class="focus-hud" data-role="focus-hud" aria-hidden="true">
            <div class="hud-main">
              <div class="hud-head">
                <span class="hud-tag" data-role="hud-tag">01 · 色板</span>
                <span class="hud-title" data-role="hud-title">暖陶五色阶</span>
              </div>
              <div class="hud-note" data-role="hud-note"></div>
            </div>
            <span class="hud-key">ESC 全景</span>
          </div>
        </div>

        <footer class="dock">
          <div class="thumb-strip" role="group" aria-label="情绪板缩略导航条">
            ${thumbsMarkup}
          </div>

          <div class="dock-actions">
            <span class="dock-status" data-role="status">全景视图 · 6 张参考</span>
            <div class="btn-group">
              <button type="button" class="action-btn" data-action="overview">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="4.5" height="4.5" rx="1"/><rect x="9.5" y="2" width="4.5" height="4.5" rx="1"/><rect x="2" y="9.5" width="4.5" height="4.5" rx="1"/><rect x="9.5" y="9.5" width="4.5" height="4.5" rx="1"/></svg>
                <span>返回全景</span>
              </button>
              <button type="button" class="action-btn is-primary" data-action="tour" aria-pressed="false">
                <svg data-role="tour-icon" viewBox="0 0 16 16" fill="currentColor"><path d="M4.2 3.2L12.6 8l-8.4 4.8V3.2z"/></svg>
                <span data-role="tour-label">巡览播放</span>
              </button>
            </div>
          </div>
        </footer>

        <div class="sr-live" aria-live="polite" data-role="live"></div>
      </section>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      viewport: q(".board-viewport"),
      world: q(".world-stage"),
      cards: [...this.shadowRoot.querySelectorAll(".mb-card")],
      thumbs: [...this.shadowRoot.querySelectorAll(".thumb-btn")],
      materialCanvas: q(".material-canvas"),
      zoomPill: q('[data-role="zoom-pill"]'),
      panHint: q('[data-role="pan-hint"]'),
      hud: q('[data-role="focus-hud"]'),
      hudTag: q('[data-role="hud-tag"]'),
      hudTitle: q('[data-role="hud-title"]'),
      hudNote: q('[data-role="hud-note"]'),
      status: q('[data-role="status"]'),
      live: q('[data-role="live"]'),
      dot: q(".dot-badge"),
      btnPrev: q('[data-action="prev"]'),
      btnNext: q('[data-action="next"]'),
      btnOverview: q('[data-action="overview"]'),
      btnTour: q('[data-action="tour"]'),
      tourLabel: q('[data-role="tour-label"]'),
      tourIcon: q('[data-role="tour-icon"]'),
    };
  }

  _bindEvents(signal) {
    const { viewport, cards, thumbs, btnPrev, btnNext, btnOverview, btnTour } = this._els;

    // 卡片点击与键盘激活
    cards.forEach((card, idx) => {
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this._dragMoved) return;
        this.stopTour();
        if (this._activeIndex === idx) {
          this.resetOverview();
        } else {
          this.focusItem(idx);
        }
      }, { signal });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          this.stopTour();
          if (this._activeIndex === idx) {
            this.resetOverview();
          } else {
            this.focusItem(idx);
          }
        }
      }, { signal });
    });

    // 缩略导航点击
    thumbs.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        this.stopTour();
        this.focusItem(idx);
      }, { signal });
    });

    btnPrev.addEventListener("click", () => {
      this.stopTour();
      this.step(-1);
    }, { signal });

    btnNext.addEventListener("click", () => {
      this.stopTour();
      this.step(1);
    }, { signal });

    btnOverview.addEventListener("click", () => {
      this.stopTour();
      this.resetOverview();
    }, { signal });

    btnTour.addEventListener("click", () => {
      this.toggleTour();
    }, { signal });

    // 画布拖拽平移与空白点击回全景
    viewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this._dragging = true;
      this._dragMoved = false;
      this._pointerId = e.pointerId;
      this._downPt = { x: e.clientX, y: e.clientY };
      this._lastPt = { x: e.clientX, y: e.clientY };
      this._lastDragTime = performance.now();
      this._dragVel = { x: 0, y: 0 };
      this.stopTour();
    }, { signal });

    viewport.addEventListener("pointermove", (e) => {
      if (!this._dragging || e.pointerId !== this._pointerId) return;
      const dx = e.clientX - this._lastPt.x;
      const dy = e.clientY - this._lastPt.y;
      const totalDist = Math.hypot(e.clientX - this._downPt.x, e.clientY - this._downPt.y);

      if (!this._dragMoved && totalDist > 5) {
        this._dragMoved = true;
        viewport.classList.add("dragging");
        try {
          viewport.setPointerCapture(e.pointerId);
        } catch {}
      }

      if (this._dragMoved) {
        const now = performance.now();
        const dt = Math.max(8, now - this._lastDragTime) / 1000;
        // 将屏幕位移反变换到世界坐标（考虑当前缩放与相机旋角）
        const rad = (-this._cam.rot * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const s = Math.max(0.25, this._cam.scale);
        const wx = (dx * cos - dy * sin) / s;
        const wy = (dx * sin + dy * cos) / s;

        this._cam.x -= wx;
        this._cam.y -= wy;
        this._target.x = this._cam.x;
        this._target.y = this._cam.y;

        if (this._activeIndex === -1) {
          this._panOffset.x -= wx;
          this._panOffset.y -= wy;
        }

        this._dragVel.x = -wx / dt;
        this._dragVel.y = -wy / dt;
        this._lastDragTime = now;
        this._renderTransforms();
      }

      this._lastPt = { x: e.clientX, y: e.clientY };
    }, { signal });

    const finishDrag = (e) => {
      if (!this._dragging || e.pointerId !== this._pointerId) return;
      const wasDragged = this._dragMoved;
      this._dragging = false;
      this._pointerId = null;
      viewport.classList.remove("dragging");
      try {
        if (viewport.hasPointerCapture(e.pointerId)) {
          viewport.releasePointerCapture(e.pointerId);
        }
      } catch {}

      if (wasDragged) {
        if (this._activeIndex === -1) {
          // 全景下保留适度平移并柔和钳制在桌台范围内
          const b = LAYOUTS[this._layoutKey].bounds;
          const maxPanX = 240;
          const maxPanY = 170;
          const inertiaX = clamp(this._dragVel.x * 0.12, -90, 90);
          const inertiaY = clamp(this._dragVel.y * 0.12, -70, 70);
          this._panOffset.x = clamp(this._panOffset.x + inertiaX, -maxPanX, maxPanX);
          this._panOffset.y = clamp(this._panOffset.y + inertiaY, -maxPanY, maxPanY);
          this._target.x = b.cx + this._panOffset.x;
          this._target.y = b.cy + this._panOffset.y;
          this._syncUI();
          this._startAnim();
        } else {
          // 放大检视时拖拽松手：若拖远了自动回弹归位，轻拖亦可回弹保持卡片居中
          this._recomputeCameraTarget();
          this._startAnim();
        }
        // 延迟复位 _dragMoved 避免紧随其后的 click 误触
        if (this._dragResetTimer) clearTimeout(this._dragResetTimer);
        this._dragResetTimer = setTimeout(() => {
          this._dragResetTimer = null;
          this._dragMoved = false;
        }, 40);
      } else {
        this._dragMoved = false;
      }
    };

    viewport.addEventListener("pointerup", finishDrag, { signal });
    viewport.addEventListener("pointercancel", finishDrag, { signal });

    // 点击空白画布区回到全景
    viewport.addEventListener("click", (e) => {
      if (this._dragMoved) return;
      const card = e.target instanceof Element ? e.target.closest(".mb-card") : null;
      if (!card && this._activeIndex !== -1) {
        this.stopTour();
        this.resetOverview();
      }
    }, { signal });

    // 键盘交互（左右切换、Escape 回全景、数字 1-6 直达、Home/End）
    const onKeyDown = (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        this.stopTour();
        this.step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.stopTour();
        this.step(-1);
      } else if (e.key === "Escape") {
        if (this._activeIndex !== -1 || this._tourPlaying || Math.hypot(this._panOffset.x, this._panOffset.y) > 4) {
          e.preventDefault();
          this.stopTour();
          this.resetOverview();
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        this.stopTour();
        this.focusItem(0);
      } else if (e.key === "End") {
        e.preventDefault();
        this.stopTour();
        this.focusItem(ITEMS.length - 1);
      } else if (e.key >= "1" && e.key <= String(ITEMS.length)) {
        e.preventDefault();
        this.stopTour();
        this.focusItem(Number(e.key) - 1);
      }
    };

    this.shadowRoot.addEventListener("keydown", onKeyDown, { signal });

    // 当页面焦点不在表单输入框时，允许 Escape / 左右键操作（仅当组件在独立舞台或已聚焦时）
    window.addEventListener("keydown", (e) => {
      const active = document.activeElement;
      if (active === this) return;
      if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
      if (e.key === "Escape" && (this._activeIndex !== -1 || this._tourPlaying)) {
        this.stopTour();
        this.resetOverview();
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        // 仅当本页主体即本组件（如独立舞台）时支持全局方向键
        if (document.querySelectorAll("dp-moodboard-zoom-canvas").length === 1 && active === document.body) {
          e.preventDefault();
          this.stopTour();
          this.step(e.key === "ArrowRight" ? 1 : -1);
        }
      }
    }, { signal });
  }

  _drawMaterialCanvas() {
    const canvas = this._els?.materialCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const dark = this.getAttribute("theme") === "dark";

    // 暖亚麻底色渐变
    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (dark) {
      grad.addColorStop(0, "#d7c9b4");
      grad.addColorStop(0.55, "#c5b398");
      grad.addColorStop(1, "#b29c7e");
    } else {
      grad.addColorStop(0, "#efe6d7");
      grad.addColorStop(0.55, "#e2d4be");
      grad.addColorStop(1, "#d2bfa3");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 确定性伪随机（无闪烁，重挂一致）
    let seed = 41209;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 经纬亚麻丝线
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 4) {
      const a = 0.05 + rnd() * 0.06;
      ctx.strokeStyle = rnd() > 0.5 ? `rgba(116, 92, 64, ${a.toFixed(3)})` : `rgba(255, 250, 240, ${(a * 1.1).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, y + (rnd() - 0.5) * 1.2);
      ctx.lineTo(w, y + (rnd() - 0.5) * 1.2);
      ctx.stroke();
    }
    for (let x = 0; x < w; x += 5) {
      const a = 0.04 + rnd() * 0.05;
      ctx.strokeStyle = rnd() > 0.45 ? `rgba(98, 78, 55, ${a.toFixed(3)})` : `rgba(255, 248, 236, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(x + (rnd() - 0.5) * 1.2, 0);
      ctx.lineTo(x + (rnd() - 0.5) * 1.2, h);
      ctx.stroke();
    }

    // 细微天然纸浆纤维斑点
    for (let i = 0; i < 420; i++) {
      const px = rnd() * w;
      const py = rnd() * h;
      const len = 2 + rnd() * 7;
      const ang = rnd() * Math.PI;
      ctx.strokeStyle = rnd() > 0.3 ? "rgba(88, 66, 44, 0.14)" : "rgba(255, 252, 246, 0.28)";
      ctx.lineWidth = 0.8 + rnd() * 0.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      ctx.stroke();
    }

    // 柔光斜角高光与纸张折痕光晕
    const sheen = ctx.createRadialGradient(w * 0.26, h * 0.24, 16, w * 0.42, h * 0.42, w * 0.72);
    sheen.addColorStop(0, "rgba(255, 253, 247, 0.42)");
    sheen.addColorStop(0.55, "rgba(255, 250, 240, 0.06)");
    sheen.addColorStop(1, "rgba(74, 54, 34, 0.14)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // 右上角压印盲凹圆徽
    ctx.save();
    ctx.translate(w - 64, 56);
    ctx.strokeStyle = "rgba(84, 62, 40, 0.26)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 252, 245, 0.55)";
    ctx.beginPath();
    ctx.arc(1, 1, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _measureViewport(snap) {
    const rect = this._els.viewport.getBoundingClientRect();
    if (rect.width > 20 && rect.height > 20) {
      this._vw = rect.width;
      this._vh = rect.height;
    }
    this._recomputeCameraTarget();
    if (snap || this._isReduced()) {
      this._snapToTarget();
    } else {
      this._startAnim();
    }
  }

  _setLayoutTargets(key, snap) {
    const cfg = LAYOUTS[key] ?? LAYOUTS.scattered;
    this._cardTarget = cfg.slots.map((s) => ({ x: s.x, y: s.y, rot: s.rot }));
    if (snap || this._isReduced()) {
      this._cardPose = cfg.slots.map((s) => ({ x: s.x, y: s.y, rot: s.rot }));
    }
  }

  _applyLayout(key, emit) {
    this._layoutKey = Object.hasOwn(LAYOUTS, key) ? key : "scattered";
    this._panOffset = { x: 0, y: 0 };
    this._setLayoutTargets(this._layoutKey, this._isReduced());
    this._recomputeCameraTarget();
    if (this._isReduced()) {
      this._snapToTarget();
    } else {
      this._startAnim();
    }
    this._syncUI();
    if (emit) {
      this.dispatchEvent(new CustomEvent("dp-layout", {
        bubbles: true,
        composed: true,
        detail: { layout: this._layoutKey },
      }));
    }
  }

  _recomputeCameraTarget() {
    const cfg = LAYOUTS[this._layoutKey] ?? LAYOUTS.scattered;
    const vw = Math.max(200, this._vw);
    const vh = Math.max(180, this._vh);

    if (this._activeIndex < 0) {
      const padX = vw < 420 ? 18 : 34;
      const padY = vh < 340 ? 22 : 34;
      const fit = Math.min((vw - padX) / cfg.bounds.w, (vh - padY) / cfg.bounds.h);
      this._target = {
        x: cfg.bounds.cx + this._panOffset.x,
        y: cfg.bounds.cy + this._panOffset.y,
        scale: clamp(fit, 0.28, 1.15),
        rot: 0,
      };
    } else {
      const item = ITEMS[this._activeIndex];
      const slot = cfg.slots[this._activeIndex];
      const zoomMul = ZOOM_PRESETS[this._zoomKey] ?? 1.0;
      // 留出底部注释 HUD 与四周柔和邻卡边距
      const hudReserve = vw < 420 ? 64 : 74;
      const availW = Math.max(140, vw - (vw < 420 ? 44 : 96));
      const availH = Math.max(120, vh - hudReserve - 26);
      const baseScale = Math.min(availW / item.w, availH / item.h);
      const targetScale = clamp(baseScale * zoomMul, 0.72, 2.25);

      // 略微把焦点卡片向上提一点，避开底部注释浮条
      const yShiftWorld = (hudReserve * 0.42) / targetScale;

      this._target = {
        x: slot.x,
        y: slot.y + yShiftWorld,
        scale: targetScale,
        rot: -slot.rot,
      };
    }
  }

  _snapToTarget() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._cam = { ...this._target };
    this._vel = { x: 0, y: 0, scale: 0, rot: 0 };
    this._cardPose = this._cardTarget.map((p) => ({ ...p }));
    this._renderTransforms();
  }

  _startAnim() {
    if (this._isReduced()) {
      this._snapToTarget();
      return;
    }
    if (this._rafId) return;
    this._lastTs = performance.now();
    const tick = (now) => {
      if (!this.isConnected) {
        this._rafId = 0;
        return;
      }
      const dt = Math.min(0.04, Math.max(0.004, (now - this._lastTs) / 1000));
      this._lastTs = now;

      // 柔和临界阻尼弹簧参数
      const stiffness = 135;
      const damping = 22.5;
      let settled = true;

      for (const k of ["x", "y", "scale", "rot"]) {
        const diff = this._target[k] - this._cam[k];
        const acc = diff * stiffness - this._vel[k] * damping;
        this._vel[k] += acc * dt;
        this._cam[k] += this._vel[k] * dt;
        const eps = k === "scale" ? 0.0008 : 0.06;
        if (Math.abs(diff) > eps || Math.abs(this._vel[k]) > eps * 4) {
          settled = false;
        }
      }

      // 卡片自身排布平滑插值
      const cardEase = 1 - Math.exp(-10.5 * dt);
      for (let i = 0; i < ITEMS.length; i++) {
        const cur = this._cardPose[i];
        const tgt = this._cardTarget[i];
        cur.x += (tgt.x - cur.x) * cardEase;
        cur.y += (tgt.y - cur.y) * cardEase;
        cur.rot += (tgt.rot - cur.rot) * cardEase;
        if (
          Math.abs(tgt.x - cur.x) > 0.1 ||
          Math.abs(tgt.y - cur.y) > 0.1 ||
          Math.abs(tgt.rot - cur.rot) > 0.04
        ) {
          settled = false;
        }
      }

      this._renderTransforms();

      if (settled) {
        this._cam = { ...this._target };
        this._vel = { x: 0, y: 0, scale: 0, rot: 0 };
        this._cardPose = this._cardTarget.map((p) => ({ ...p }));
        this._renderTransforms();
        this._rafId = 0;
      } else {
        this._rafId = requestAnimationFrame(tick);
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _renderTransforms() {
    const { world, cards, zoomPill } = this._els;
    const cx = this._vw * 0.5;
    const cy = this._vh * 0.5;

    world.style.transform =
      `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) ` +
      `scale(${this._cam.scale.toFixed(4)}) ` +
      `rotate(${this._cam.rot.toFixed(3)}deg) ` +
      `translate3d(${(-this._cam.x).toFixed(2)}px, ${(-this._cam.y).toFixed(2)}px, 0)`;

    for (let i = 0; i < ITEMS.length; i++) {
      const p = this._cardPose[i];
      const item = ITEMS[i];
      const el = cards[i];
      const tx = p.x - item.w * 0.5;
      const ty = p.y - item.h * 0.5;
      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${p.rot.toFixed(2)}deg)`;
    }

    // 相对全景缩放的倍率显示
    const cfg = LAYOUTS[this._layoutKey] ?? LAYOUTS.scattered;
    const padX = this._vw < 420 ? 18 : 34;
    const padY = this._vh < 340 ? 22 : 34;
    const baseFit = Math.max(0.28, Math.min((this._vw - padX) / cfg.bounds.w, (this._vh - padY) / cfg.bounds.h));
    const pct = Math.round((this._cam.scale / baseFit) * 100);
    zoomPill.textContent = `${pct}%`;
  }

  _syncUI() {
    const {
      cards,
      thumbs,
      hud,
      hudTag,
      hudTitle,
      hudNote,
      panHint,
      status,
      dot,
      btnOverview,
      btnTour,
      tourLabel,
      tourIcon,
    } = this._els;

    const focused = this._activeIndex >= 0;
    const current = focused ? ITEMS[this._activeIndex] : null;

    cards.forEach((el, idx) => {
      const isMe = focused && idx === this._activeIndex;
      el.classList.toggle("is-focused", isMe);
      el.classList.toggle("is-dimmed", focused && !isMe);
      el.setAttribute("aria-pressed", String(isMe));
    });

    thumbs.forEach((btn, idx) => {
      btn.setAttribute("aria-pressed", String(focused && idx === this._activeIndex));
    });

    if (current) {
      hudTag.textContent = `${current.code} · ${current.category} · ${current.spec}`;
      hudTitle.textContent = current.title;
      hudNote.textContent = current.note;
      hud.classList.add("is-visible");
      hud.setAttribute("aria-hidden", "false");
      panHint.classList.add("is-hidden");
      status.textContent = `${current.code} / 0${ITEMS.length} · ${current.category} · ${current.title}`;
      dot.style.backgroundColor = current.swatch;
    } else {
      hud.classList.remove("is-visible");
      hud.setAttribute("aria-hidden", "true");
      panHint.classList.remove("is-hidden");
      const layoutName = LAYOUTS[this._layoutKey]?.label ?? "散落桌台";
      status.textContent = `全景视图 · ${layoutName} · ${ITEMS.length} 张参考`;
      dot.style.backgroundColor = "";
    }

    const canReset = focused || Math.hypot(this._panOffset.x, this._panOffset.y) > 4;
    btnOverview.classList.toggle("is-active", focused);
    btnOverview.disabled = !canReset;

    btnTour.setAttribute("aria-pressed", String(this._tourPlaying));
    btnTour.classList.toggle("is-primary", !this._tourPlaying);
    btnTour.classList.toggle("is-active", this._tourPlaying);
    tourLabel.textContent = this._tourPlaying ? "停止巡览" : "巡览播放";
    tourIcon.innerHTML = this._tourPlaying
      ? '<rect x="3.5" y="3.5" width="9" height="9" rx="1.5"/>'
      : '<path d="M4.2 3.2L12.6 8l-8.4 4.8V3.2z"/>';
  }

  _announce(msg) {
    if (this._els?.live) {
      this._els.live.textContent = msg;
    }
  }

  focusItem(index) {
    const idx = clamp(Math.round(Number(index) || 0), 0, ITEMS.length - 1);
    this._activeIndex = idx;
    this._panOffset = { x: 0, y: 0 };
    this._recomputeCameraTarget();
    this._startAnim();
    this._syncUI();
    const item = ITEMS[idx];
    this._announce(`已放大查看第 ${idx + 1} 项：${item.category}，${item.title}`);
    this.dispatchEvent(new CustomEvent("dp-focus", {
      bubbles: true,
      composed: true,
      detail: { index: idx, item: { ...item }, mode: "focus" },
    }));
  }

  resetOverview() {
    this._activeIndex = -1;
    this._panOffset = { x: 0, y: 0 };
    this._recomputeCameraTarget();
    this._startAnim();
    this._syncUI();
    this._announce("已返回情绪板全景");
    this.dispatchEvent(new CustomEvent("dp-focus", {
      bubbles: true,
      composed: true,
      detail: { index: -1, item: null, mode: "overview" },
    }));
  }

  step(delta) {
    const d = delta >= 0 ? 1 : -1;
    if (this._activeIndex < 0) {
      this.focusItem(d > 0 ? 0 : ITEMS.length - 1);
    } else {
      const next = (this._activeIndex + d + ITEMS.length) % ITEMS.length;
      this.focusItem(next);
    }
  }

  startTour() {
    if (this._tourPlaying) return;
    this._tourPlaying = true;
    const startIdx = this._activeIndex < 0 ? 0 : (this._activeIndex + 1) % ITEMS.length;
    this.focusItem(startIdx);
    this._syncUI();
    this.dispatchEvent(new CustomEvent("dp-tour", {
      bubbles: true,
      composed: true,
      detail: { playing: true, index: this._activeIndex },
    }));
    this._scheduleTourNext();
  }

  stopTour() {
    if (this._tourTimer) {
      clearTimeout(this._tourTimer);
      this._tourTimer = null;
    }
    if (this._dragResetTimer) {
      clearTimeout(this._dragResetTimer);
      this._dragResetTimer = null;
    }
    if (!this._tourPlaying) return;
    this._tourPlaying = false;
    this._syncUI();
    this.dispatchEvent(new CustomEvent("dp-tour", {
      bubbles: true,
      composed: true,
      detail: { playing: false, index: this._activeIndex },
    }));
  }

  toggleTour() {
    if (this._tourPlaying) {
      this.stopTour();
    } else {
      this.startTour();
    }
  }

  _scheduleTourNext() {
    if (this._tourTimer) {
      clearTimeout(this._tourTimer);
      this._tourTimer = null;
    }
    if (this._dragResetTimer) {
      clearTimeout(this._dragResetTimer);
      this._dragResetTimer = null;
    }
    if (!this._tourPlaying || !this.isConnected) return;
    const dwell = this._isReduced() ? 1400 : 2100;
    this._tourTimer = setTimeout(() => {
      this._tourTimer = null;
      if (!this._tourPlaying || !this.isConnected) return;
      if (this._activeIndex >= ITEMS.length - 1) {
        // 巡览完最后一张后回到全景结束
        this._tourPlaying = false;
        this.resetOverview();
        this.dispatchEvent(new CustomEvent("dp-tour", {
          bubbles: true,
          composed: true,
          detail: { playing: false, index: -1 },
        }));
      } else {
        this.focusItem(this._activeIndex + 1);
        this._scheduleTourNext();
      }
    }, dwell);
  }

  replay() {
    this.stopTour();
    this.resetOverview();
    this._tourTimer = setTimeout(() => {
      this._tourTimer = null;
      if (!this.isConnected) return;
      this.startTour();
    }, this._isReduced() ? 220 : 520);
  }
}

if (!customElements.get("dp-moodboard-zoom-canvas")) {
  customElements.define("dp-moodboard-zoom-canvas", DpMoodboardZoomCanvas);
}
