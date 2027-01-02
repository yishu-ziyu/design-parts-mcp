// dp-depth-scroll-story.js — 原创零依赖原生 Web Component：深潜滚动叙事窗
// 参考 dive.artefakkita.com 下潜式视觉叙事构思，代码、光谱算法、几何文物 SVG 与深渊发光彩蛋均为原创。

const VALID_RULERS = { dual: true, depth: true, era: true };
const VALID_PARTICLES = { normal: 48, dense: 84, off: 0 };

// 四层深度里程碑（0m → 200m → 1000m → 4000m）
const MILESTONES = [
  {
    id: "sunlight",
    depth: 0,
    depthLabel: "0 m",
    eraShort: "前600年",
    eraFull: "约公元前 600 年",
    zone: "表层透光带",
    zoneShort: "透光",
    code: "AST-01",
    title: "潮汐星盘",
    material: "铸青铜 · 刻纹环",
    summary: "三枚同心刻度环咬合潮汐盈亏与星位倾角，曾悬于浅海航标桅杆之上。",
    coords: "北纬 36.4° · 透光率 92% · 盐度 35.1‰",
    note: "表层洋流冲刷留下的细密蚀孔，仍可辨识十二等分方位线。",
    scrollAnchor: 0.08,
  },
  {
    id: "twilight",
    depth: 200,
    depthLabel: "200 m",
    eraShort: "前1800年",
    eraFull: "约公元前 1800 年",
    zone: "暮光过渡带",
    zoneShort: "暮光",
    code: "VSL-02",
    title: "双耳陶纹壶",
    material: "灰釉硬陶 · 弦纹",
    summary: "宽肩收腹的远航储水器，器身环绕七道等距波纹，沉落于大陆坡台缘。",
    coords: "水深 200m · 透光率 1.4% · 水温 11.2°C",
    note: "内壁封存微米级碳酸钙结晶层，记录了沉没瞬间的静水沉积。",
    scrollAnchor: 0.34,
  },
  {
    id: "midnight",
    depth: 1000,
    depthLabel: "1000 m",
    eraShort: "前3400年",
    eraFull: "约公元前 3400 年",
    zone: "午夜深蓝带",
    zoneShort: "午夜",
    code: "OBA-03",
    title: "黑曜方碑",
    material: "火山玻璃 · 棱柱",
    summary: "八面切割的玄黑棱柱体，切面蚀刻极简几何星轨，静立于无光海山脊线。",
    coords: "水深 1000m · 压强 101 atm · 水温 4.1°C",
    note: "在高压恒温的深蓝海水中几乎未风化，棱线反射声呐回波极锐利。",
    scrollAnchor: 0.62,
  },
  {
    id: "abyssal",
    depth: 4000,
    depthLabel: "4000 m",
    eraShort: "前6200年",
    eraFull: "约公元前 6200 年",
    zone: "深渊幽墨带",
    zoneShort: "深渊",
    code: "NTL-04",
    title: "螺旋鹦鹉核",
    material: "矿化方解石 · 腔室",
    summary: "按黄金对数螺线逐室闭合的深海矿化标本，中心封存微弱荧光矿物晶簇。",
    coords: "水深 4000m · 压强 401 atm · 水温 1.6°C",
    note: "每隔三十七度递增一间气室，见证海沟基底数千年的寂静沉淀。",
    scrollAnchor: 0.85,
  },
];

// 四段水域光谱色标（表层天青 → 暮光钴青 → 午夜靛蓝 → 深渊幽墨）
const SPECTRUM_STOPS = [
  { p: 0.0, top: [34, 154, 198], mid: [20, 114, 162], bot: [15, 82, 128], glow: [125, 232, 255] },
  { p: 0.34, top: [20, 92, 146], mid: [15, 62, 114], bot: [11, 42, 86], glow: [96, 196, 250] },
  { p: 0.66, top: [12, 40, 88], mid: [9, 27, 66], bot: [7, 18, 48], glow: [110, 168, 255] },
  { p: 1.0, top: [7, 18, 42], mid: [5, 12, 28], bot: [3, 7, 18], glow: [74, 240, 212] },
];

// 4 幅原创几何文物 SVG 图形（固定白名单，无外部输入）
const ARTIFACT_SVGS = {
  sunlight: `<svg viewBox="0 0 96 96" aria-hidden="true" class="art-svg">
    <circle cx="48" cy="48" r="36" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.38"/>
    <circle cx="48" cy="48" r="27" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 3"/>
    <circle cx="48" cy="48" r="15" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <path d="M48 8v12M48 76v12M8 48h12M76 48h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M22 54c8-6 18 6 26 0s18 6 26 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <polygon points="48,26 53,48 48,70 43,48" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="1.2"/>
    <circle cx="48" cy="48" r="3.5" fill="currentColor"/>
  </svg>`,
  twilight: `<svg viewBox="0 0 96 96" aria-hidden="true" class="art-svg">
    <path d="M36 18h24l-3 10c11 6 17 18 15 33-2 11-9 19-24 19s-22-8-24-19c-2-15 4-27 15-33z" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M35 28c-10 1-14 9-10 17 2 4 6 6 9 6M61 28c10 1 14 9 10 17-2 4-6 6-9 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M29 44h38M27 54h42M31 64h34" stroke="currentColor" stroke-width="1.3" stroke-dasharray="3 2" opacity="0.82"/>
    <path d="M38 14h20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <circle cx="48" cy="49" r="3" fill="currentColor"/>
  </svg>`,
  midnight: `<svg viewBox="0 0 96 96" aria-hidden="true" class="art-svg">
    <polygon points="48,12 68,26 64,78 48,86 32,78 28,26" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M48 12v74M28 26l20 12 20-12M32 78l16-10 16 10" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.65"/>
    <circle cx="48" cy="46" r="10" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2.5 2.5"/>
    <circle cx="48" cy="46" r="2.8" fill="currentColor"/>
    <circle cx="39" cy="36" r="1.8" fill="currentColor" opacity="0.8"/>
    <circle cx="57" cy="56" r="1.8" fill="currentColor" opacity="0.8"/>
  </svg>`,
  abyssal: `<svg viewBox="0 0 96 96" aria-hidden="true" class="art-svg">
    <path d="M50 50c0-5 5-8 10-6 7 2 10 11 7 18-4 10-16 14-26 10-13-5-19-21-13-34 7-16 26-23 42-16 12 5 18 18 16 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M50 50l14-14M50 50l18 8M50 50l-6 20M50 50l-22-4M50 50l-10-24" stroke="currentColor" stroke-width="1.15" opacity="0.48"/>
    <circle cx="50" cy="50" r="5" fill="currentColor" opacity="0.32" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="50" cy="50" r="2" fill="currentColor"/>
  </svg>`,
};

const STYLES = `
  :host {
    display: block;
    width: 100%;
    box-sizing: border-box;
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f1f5f9);
    --_ink: var(--dp-ink, #111827);
    --_muted: var(--dp-muted, #64748b);
    --_accent: var(--dp-accent, #0284c7);
    --_line: var(--dp-line, rgba(15, 23, 42, 0.12));
    --_radius: var(--dp-radius, 16px);
    --_font: var(--dp-font, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    --_water-top: rgb(34, 154, 198);
    --_water-mid: rgb(20, 114, 162);
    --_water-bot: rgb(15, 82, 128);
    --_glow-rgb: 125, 232, 255;
    --_caustic-op: 0.42;
    font-family: var(--_font);
    color: var(--_ink);
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #111827);
    --_surface-subtle: var(--dp-surface-subtle, #1b2434);
    --_ink: var(--dp-ink, #f1f5f9);
    --_muted: var(--dp-muted, #94a3b8);
    --_accent: var(--dp-accent, #38bdf8);
    --_line: var(--dp-line, rgba(226, 232, 240, 0.14));
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    width: 100%;
    background: var(--_surface);
    color: var(--_ink);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    box-shadow: 0 12px 34px rgba(15, 23, 42, 0.08);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  :host([theme="dark"]) .shell {
    box-shadow: 0 14px 38px rgba(0, 0, 0, 0.42);
  }

  /* 顶栏遥测条 */
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
    background: var(--_surface-subtle);
    border-bottom: 1px solid var(--_line);
    flex-wrap: wrap;
  }

  .telemetry {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex-wrap: wrap;
  }

  .zone-dot {
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: var(--_accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 22%, transparent);
    flex-shrink: 0;
  }

  .zone-name {
    font-size: 13px;
    font-weight: 650;
    letter-spacing: 0.01em;
    color: var(--_ink);
  }

  .depth-chip {
    font-size: 12px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--_surface);
    border: 1px solid var(--_line);
    color: var(--_ink);
  }

  .pressure-readout {
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: var(--_muted);
  }

  .top-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .action-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    font-weight: 550;
    line-height: 1.2;
    padding: 6px 10px;
    border-radius: 999px;
    cursor: pointer;
    transition: background-color 180ms ease-out, border-color 180ms ease-out, color 180ms ease-out, transform 140ms ease-out;
  }

  .action-btn.primary {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  .action-btn:active {
    transform: scale(0.96);
  }

  .action-btn:focus-visible,
  .milestone-pill:focus-visible,
  .card-note-btn:focus-visible,
  .ruler-track:focus-visible,
  .ruler-stop:focus-visible,
  .abyss-egg:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  /* 主深潜视窗 */
  .dive-viewport {
    position: relative;
    height: 430px;
    overflow: hidden;
    background: linear-gradient(180deg, var(--_water-top) 0%, var(--_water-mid) 52%, var(--_water-bot) 100%);
    color: #f0f9ff;
    isolation: isolate;
  }

  /* 表层阳光焦散光束 */
  .caustics {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: var(--_caustic-op);
    z-index: 1;
    transition: opacity 160ms ease-out;
  }

  .caustics svg {
    width: 100%;
    height: 220px;
    display: block;
  }

  .caustic-ray {
    transform-origin: top center;
    animation: ray-sway 7.5s ease-out infinite alternate;
  }

  .caustic-ray:nth-child(2) {
    animation-duration: 9.2s;
    animation-delay: -2.4s;
  }

  .caustic-ray:nth-child(3) {
    animation-duration: 8.1s;
    animation-delay: -4.1s;
  }

  @keyframes ray-sway {
    0% { transform: skewX(-6deg) translateX(-8px); opacity: 0.34; }
    100% { transform: skewX(5deg) translateX(10px); opacity: 0.62; }
  }

  /* 反向微光浮游粒子画布 */
  .particle-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 2;
    display: block;
  }

  /* 内部可滚动叙事轨道 */
  .dive-scroll {
    position: relative;
    z-index: 3;
    height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    padding: 20px 104px 36px 22px;
    scrollbar-width: thin;
    scrollbar-color: rgba(240, 249, 255, 0.28) transparent;
  }

  .dive-scroll::-webkit-scrollbar {
    width: 5px;
  }

  .dive-scroll::-webkit-scrollbar-thumb {
    background: rgba(240, 249, 255, 0.26);
    border-radius: 999px;
  }

  /* 入水引导头 */
  .surface-intro {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 14px 16px;
    margin-bottom: 18px;
    border-bottom: 1px dashed rgba(240, 249, 255, 0.24);
  }

  .intro-kicker {
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(224, 242, 254, 0.85);
  }

  .intro-title {
    margin: 0;
    font-size: 19px;
    font-weight: 700;
    line-height: 1.3;
    color: #ffffff;
  }

  .intro-desc {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.55;
    color: rgba(224, 242, 254, 0.86);
  }

  /* 里程碑节点与层叠文物图鉴卡 */
  .strata-list {
    display: flex;
    flex-direction: column;
    gap: 88px;
    padding-bottom: 72px;
  }

  .milestone-section {
    position: relative;
  }

  .depth-divider {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: rgba(224, 242, 254, 0.84);
  }

  .depth-divider-line {
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, rgba(224, 242, 254, 0.42), rgba(224, 242, 254, 0.06));
  }

  .artifact-stack {
    position: relative;
    transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out;
    transform: translateY(14px) scale(0.96);
    opacity: 0.72;
  }

  .milestone-section[data-active="true"] .artifact-stack,
  .milestone-section[data-visited="true"] .artifact-stack {
    transform: translateY(0) scale(1);
    opacity: 1;
  }

  /* 层叠背衬卡（揭开动效） */
  .artifact-back {
    position: absolute;
    inset: 6px -4px -6px 6px;
    border-radius: 14px;
    background: rgba(7, 16, 34, 0.34);
    border: 1px solid rgba(var(--_glow-rgb), 0.18);
    transform: translate(0, 0) rotate(0deg);
    transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease-out;
    opacity: 0.4;
    pointer-events: none;
  }

  .milestone-section[data-active="true"] .artifact-back {
    transform: translate(4px, 4px) rotate(1.1deg);
    opacity: 0.88;
  }

  .artifact-card {
    position: relative;
    display: grid;
    grid-template-columns: 98px minmax(0, 1fr);
    gap: 14px;
    padding: 14px;
    border-radius: 14px;
    background: rgba(7, 19, 40, 0.62);
    border: 1px solid rgba(240, 249, 255, 0.22);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    box-shadow: 0 10px 26px rgba(2, 8, 22, 0.28);
    transition: border-color 240ms ease-out, background-color 240ms ease-out, box-shadow 240ms ease-out;
  }

  .milestone-section[data-active="true"] .artifact-card {
    background: rgba(6, 17, 37, 0.78);
    border-color: rgba(var(--_glow-rgb), 0.56);
    box-shadow: 0 12px 30px rgba(2, 8, 22, 0.4), 0 0 0 1px rgba(var(--_glow-rgb), 0.18);
  }

  .artifact-visual {
    position: relative;
    width: 98px;
    height: 98px;
    border-radius: 11px;
    background: radial-gradient(circle at 50% 42%, rgba(var(--_glow-rgb), 0.22), rgba(4, 12, 28, 0.72));
    border: 1px solid rgba(var(--_glow-rgb), 0.28);
    display: grid;
    place-items: center;
    color: rgb(var(--_glow-rgb));
    flex-shrink: 0;
  }

  .art-svg {
    width: 78px;
    height: 78px;
    display: block;
    transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .milestone-section[data-active="true"] .art-svg {
    transform: scale(1.04);
  }

  .art-code {
    position: absolute;
    left: 6px;
    top: 5px;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    font-variant-numeric: tabular-nums;
    color: rgba(240, 249, 255, 0.75);
  }

  .artifact-body {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .artifact-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 11px;
    color: rgba(186, 230, 253, 0.86);
  }

  .artifact-title {
    margin: 0;
    font-size: 15.5px;
    font-weight: 700;
    line-height: 1.3;
    color: #ffffff;
  }

  .artifact-material {
    font-size: 11.5px;
    color: rgba(186, 230, 253, 0.76);
  }

  .artifact-summary {
    margin: 2px 0 0;
    font-size: 12.5px;
    line-height: 1.55;
    color: rgba(240, 249, 255, 0.9);
  }

  .artifact-foot {
    margin-top: 4px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .artifact-coords {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: rgba(186, 230, 253, 0.74);
  }

  .card-note-btn {
    appearance: none;
    border: 1px solid rgba(var(--_glow-rgb), 0.36);
    background: rgba(var(--_glow-rgb), 0.12);
    color: #e0f2fe;
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 9px;
    border-radius: 999px;
    cursor: pointer;
    transition: background-color 180ms ease-out, border-color 180ms ease-out, transform 140ms ease-out;
  }

  .card-note-btn:active {
    transform: scale(0.95);
  }

  .artifact-note {
    margin-top: 6px;
    padding: 8px 10px;
    border-radius: 8px;
    background: rgba(2, 8, 22, 0.56);
    border-left: 2px solid var(--_accent);
    font-size: 11.5px;
    line-height: 1.5;
    color: rgba(224, 242, 254, 0.92);
  }

  .artifact-note[hidden] {
    display: none;
  }

  /* 4000m 深渊底部发光生物彩蛋 */
  .abyss-sanctuary {
    position: relative;
    margin-top: 12px;
    padding: 24px 16px 26px;
    border-radius: 16px;
    background: radial-gradient(circle at 50% 35%, rgba(16, 48, 72, 0.42), rgba(2, 6, 16, 0.82));
    border: 1px solid rgba(74, 240, 212, 0.22);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    transition: border-color 360ms ease-out, box-shadow 360ms ease-out;
  }

  .abyss-sanctuary[data-lit="true"] {
    border-color: rgba(74, 240, 212, 0.72);
    box-shadow: 0 0 38px rgba(45, 212, 191, 0.26), inset 0 0 28px rgba(56, 189, 248, 0.16);
  }

  .abyss-kicker {
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.1em;
    font-variant-numeric: tabular-nums;
    color: rgba(153, 246, 228, 0.78);
  }

  .abyss-egg {
    position: relative;
    appearance: none;
    border: 1px solid rgba(74, 240, 212, 0.34);
    background: radial-gradient(circle at 50% 44%, rgba(20, 74, 96, 0.48), rgba(3, 10, 24, 0.88));
    width: 118px;
    height: 118px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    cursor: pointer;
    color: #5eead4;
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 280ms ease-out, box-shadow 340ms ease-out;
  }

  .abyss-egg:active {
    transform: scale(0.94);
  }

  .abyss-egg::before {
    content: "";
    position: absolute;
    inset: -10px;
    border-radius: 999px;
    border: 1px dashed rgba(74, 240, 212, 0.26);
    opacity: 0.45;
    transform: scale(0.96);
    transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease-out;
    pointer-events: none;
  }

  .abyss-sanctuary[data-lit="true"] .abyss-egg {
    border-color: rgba(153, 246, 228, 0.92);
    background: radial-gradient(circle at 50% 42%, rgba(45, 212, 191, 0.42), rgba(14, 116, 144, 0.28) 54%, rgba(4, 14, 30, 0.9) 100%);
    box-shadow: 0 0 28px rgba(74, 240, 212, 0.52), 0 0 56px rgba(56, 189, 248, 0.28);
  }

  .abyss-sanctuary[data-lit="true"] .abyss-egg::before {
    opacity: 1;
    transform: scale(1.08);
    animation: egg-halo 3.6s ease-out infinite alternate;
  }

  @keyframes egg-halo {
    0% { transform: scale(1.04); opacity: 0.6; }
    100% { transform: scale(1.14); opacity: 1; }
  }

  .egg-svg {
    width: 74px;
    height: 74px;
    display: block;
    filter: drop-shadow(0 0 4px rgba(74, 240, 212, 0.25));
    transition: filter 320ms ease-out, transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .abyss-sanctuary[data-lit="true"] .egg-svg {
    filter: drop-shadow(0 0 12px rgba(94, 234, 212, 0.92));
    transform: translateY(-2px) scale(1.05);
  }

  .egg-core {
    fill: rgba(94, 234, 212, 0.24);
    transition: fill 280ms ease-out;
  }

  .abyss-sanctuary[data-lit="true"] .egg-core {
    fill: #99f6e4;
  }

  .egg-label {
    margin: 0;
    font-size: 13.5px;
    font-weight: 650;
    color: #ffffff;
  }

  .egg-sub {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    max-width: 340px;
    color: rgba(204, 251, 241, 0.8);
  }

  /* 右侧精密水深/年代标尺 */
  .depth-ruler {
    position: absolute;
    top: 14px;
    right: 10px;
    bottom: 14px;
    width: 82px;
    z-index: 4;
    border-radius: 12px;
    background: rgba(5, 14, 30, 0.46);
    border: 1px solid rgba(240, 249, 255, 0.2);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    display: flex;
    flex-direction: column;
    padding: 8px 6px;
    user-select: none;
    touch-action: none;
  }

  .ruler-head {
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-align: center;
    color: rgba(224, 242, 254, 0.78);
    padding-bottom: 6px;
    border-bottom: 1px solid rgba(240, 249, 255, 0.14);
  }

  .ruler-track {
    position: relative;
    flex: 1;
    margin-top: 8px;
    cursor: ns-resize;
    border-radius: 6px;
  }

  .ruler-axis {
    position: absolute;
    top: 6px;
    bottom: 6px;
    right: 10px;
    width: 2px;
    border-radius: 999px;
    background: rgba(240, 249, 255, 0.2);
    pointer-events: none;
  }

  .ruler-fill {
    position: absolute;
    top: 6px;
    right: 10px;
    width: 2px;
    height: 0%;
    border-radius: 999px;
    background: var(--_accent);
    pointer-events: none;
  }

  .ruler-ticks {
    position: absolute;
    inset: 6px 13px 6px 0;
    pointer-events: none;
  }

  .ruler-tick {
    position: absolute;
    right: 0;
    height: 1px;
    width: 5px;
    background: rgba(240, 249, 255, 0.28);
  }

  .ruler-tick.major {
    width: 10px;
    background: rgba(240, 249, 255, 0.68);
  }

  .ruler-stops {
    position: absolute;
    inset: 6px 0 6px 0;
    pointer-events: none;
  }

  .ruler-stop {
    position: absolute;
    left: 0;
    right: 4px;
    transform: translateY(-50%);
    appearance: none;
    border: none;
    background: transparent;
    padding: 3px 16px 3px 2px;
    text-align: right;
    color: rgba(224, 242, 254, 0.72);
    font-family: inherit;
    font-size: 10px;
    line-height: 1.15;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    transition: color 160ms ease-out;
  }

  .ruler-stop[data-active="true"] {
    color: #ffffff;
    font-weight: 700;
  }

  .ruler-stop-era {
    font-size: 8.5px;
    opacity: 0.74;
  }

  .ruler-needle {
    position: absolute;
    right: 4px;
    top: 6px;
    width: 14px;
    height: 14px;
    transform: translateY(-50%);
    pointer-events: none;
    display: grid;
    place-items: center;
  }

  .ruler-needle-dot {
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: var(--_accent);
    border: 2px solid #ffffff;
    box-shadow: 0 0 10px color-mix(in srgb, var(--_accent) 75%, #ffffff);
  }

  /* 底栏里程碑进度与发现回执 */
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    background: var(--_surface-subtle);
    border-top: 1px solid var(--_line);
    flex-wrap: wrap;
  }

  .milestone-pills {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .milestone-pill {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface);
    color: var(--_muted);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    padding: 4px 9px;
    border-radius: 999px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background-color 180ms ease-out, border-color 180ms ease-out, color 180ms ease-out, transform 140ms ease-out;
  }

  .milestone-pill:active {
    transform: scale(0.96);
  }

  .milestone-pill[aria-current="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  .pill-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: currentColor;
    opacity: 0.4;
  }

  .milestone-pill[data-visited="true"] .pill-dot,
  .milestone-pill[aria-current="true"] .pill-dot {
    opacity: 1;
  }

  .discovery-status {
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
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

  /* 仅指针设备启用悬停反馈 */
  @media (hover: hover) and (pointer: fine) {
    .action-btn:hover {
      border-color: var(--_accent);
    }
    .action-btn.primary:hover {
      filter: brightness(1.07);
    }
    .milestone-pill:hover {
      color: var(--_ink);
      border-color: var(--_accent);
    }
    .milestone-pill[aria-current="true"]:hover {
      color: #ffffff;
    }
    .card-note-btn:hover {
      background: rgba(var(--_glow-rgb), 0.24);
      border-color: rgba(var(--_glow-rgb), 0.68);
    }
    .ruler-stop:hover {
      color: #ffffff;
    }
    .abyss-egg:hover {
      transform: scale(1.04);
      border-color: rgba(153, 246, 228, 0.85);
    }
  }

  /* 窄屏适配（366px 零溢出） */
  @media (max-width: 520px) {
    .topbar {
      padding: 10px 11px;
    }
    .pressure-readout {
      display: none;
    }
    .dive-viewport {
      height: 396px;
    }
    .dive-scroll {
      padding: 16px 72px 28px 12px;
    }
    .depth-ruler {
      width: 56px;
      right: 6px;
      padding: 6px 4px;
    }
    .ruler-stop {
      font-size: 9px;
      padding-right: 12px;
    }
    .ruler-stop-era {
      display: none;
    }
    .ruler-axis,
    .ruler-fill {
      right: 7px;
    }
    .ruler-ticks {
      right: 10px;
    }
    .ruler-needle {
      right: 1px;
    }
    .artifact-card {
      grid-template-columns: minmax(0, 1fr);
      gap: 10px;
      padding: 12px;
    }
    .artifact-visual {
      width: 72px;
      height: 72px;
    }
    .art-svg {
      width: 58px;
      height: 58px;
    }
    .strata-list {
      gap: 64px;
      padding-bottom: 52px;
    }
    .footer {
      padding: 9px 11px;
    }
  }

  /* 减弱动效适配 */
  @media (prefers-reduced-motion: reduce) {
    .caustic-ray,
    .abyss-sanctuary[data-lit="true"] .abyss-egg::before {
      animation: none;
    }
    .artifact-stack,
    .artifact-back,
    .art-svg,
    .abyss-egg,
    .egg-svg,
    .action-btn,
    .milestone-pill,
    .card-note-btn {
      transition: none;
    }
    .artifact-stack {
      transform: none;
      opacity: 1;
    }
  }

  :host([reduced-motion]) .caustic-ray,
  :host([reduced-motion]) .abyss-sanctuary[data-lit="true"] .abyss-egg::before {
    animation: none;
  }

  :host([reduced-motion]) .artifact-stack,
  :host([reduced-motion]) .artifact-back,
  :host([reduced-motion]) .art-svg,
  :host([reduced-motion]) .abyss-egg,
  :host([reduced-motion]) .egg-svg,
  :host([reduced-motion]) .action-btn,
  :host([reduced-motion]) .milestone-pill,
  :host([reduced-motion]) .card-note-btn {
    transition: none;
  }

  :host([reduced-motion]) .artifact-stack {
    transform: none;
    opacity: 1;
  }
`;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function interpolateDepth(progress) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.34) return Math.round(lerp(0, 200, p / 0.34));
  if (p <= 0.66) return Math.round(lerp(200, 1000, (p - 0.34) / 0.32));
  return Math.round(lerp(1000, 4000, (p - 0.66) / 0.34));
}

function interpolateSpectrum(progress) {
  const p = clamp(progress, 0, 1);
  let i = 0;
  while (i < SPECTRUM_STOPS.length - 2 && p > SPECTRUM_STOPS[i + 1].p) i++;
  const a = SPECTRUM_STOPS[i];
  const b = SPECTRUM_STOPS[i + 1];
  const span = Math.max(0.0001, b.p - a.p);
  const t = clamp((p - a.p) / span, 0, 1);
  return {
    top: lerpRgb(a.top, b.top, t),
    mid: lerpRgb(a.mid, b.mid, t),
    bot: lerpRgb(a.bot, b.bot, t),
    glow: lerpRgb(a.glow, b.glow, t),
  };
}

class DpDepthScrollStory extends HTMLElement {
  static get observedAttributes() {
    return ["ruler", "particles", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._ro = null;
    this._particleRaf = 0;
    this._diveRaf = 0;
    this._lastFrameTime = 0;
    this._ctx = null;
    this._canvasW = 0;
    this._canvasH = 0;
    this._dpr = 1;

    this._progress = 0;
    this._activeIndex = 0;
    this._visited = new Set([0]);
    this._eggLit = false;
    this._autoDiving = false;
    if (this._autoBtn) {
      this._autoBtn.textContent = "自动下潜";
      this._autoBtn.setAttribute("aria-pressed", "false");
    }
    this._draggingRuler = false;

    this._lastScrollTop = 0;
    this._scrollVelocity = 0;
    this._particles = [];
    this._burstParticles = [];
    this._glowRgb = [125, 232, 255];
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }

    // 防止重挂重复绑定监听
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    this._ac = new AbortController();
    this._bindEvents(this._ac.signal);

    // 重建画布上下文与尺寸监听，确保卸载再重挂恢复渲染
    this._ctx = this._canvas ? this._canvas.getContext("2d") : null;
    this._resizeCanvas();
    this._seedParticles();

    if (typeof ResizeObserver !== "undefined" && this._viewport) {
      if (this._ro) this._ro.disconnect();
      this._ro = new ResizeObserver(() => this._resizeCanvas());
      this._ro.observe(this._viewport);
    }

    this._applyRulerMode();
    this._syncFromScroll(true);
    this._startParticleLoopIfNeeded();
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
    if (this._particleRaf) {
      cancelAnimationFrame(this._particleRaf);
      this._particleRaf = 0;
    }
    if (this._diveRaf) {
      cancelAnimationFrame(this._diveRaf);
      this._diveRaf = 0;
    }
    this._autoDiving = false;
    if (this._autoBtn) {
      this._autoBtn.textContent = "自动下潜";
      this._autoBtn.setAttribute("aria-pressed", "false");
    }
    this._draggingRuler = false;
    this._scrollVelocity = 0;
    this._lastFrameTime = 0;
    this._ctx = null;
  }

  attributeChangedCallback(name) {
    if (!this._built) return;
    if (name === "ruler") {
      this._applyRulerMode();
    } else if (name === "particles") {
      this._seedParticles();
      this._startParticleLoopIfNeeded();
    } else if (name === "reduced-motion") {
      this._startParticleLoopIfNeeded();
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _getRulerMode() {
    const raw = (this.getAttribute("ruler") || "dual").trim().toLowerCase();
    return Object.hasOwn(VALID_RULERS, raw) ? raw : "dual";
  }

  _getParticleCount() {
    const raw = (this.getAttribute("particles") || "normal").trim().toLowerCase();
    return Object.hasOwn(VALID_PARTICLES, raw) ? VALID_PARTICLES[raw] : VALID_PARTICLES.normal;
  }

  _buildDom() {
    const milestonesHtml = MILESTONES.map((m, idx) => {
      const svg = Object.hasOwn(ARTIFACT_SVGS, m.id) ? ARTIFACT_SVGS[m.id] : "";
      return `
        <section class="milestone-section" data-index="${idx}" data-active="${idx === 0 ? "true" : "false"}" data-visited="${idx === 0 ? "true" : "false"}">
          <div class="depth-divider">
            <span>${m.depthLabel}</span>
            <span>·</span>
            <span>${m.zone}</span>
            <span class="depth-divider-line" aria-hidden="true"></span>
            <span>${m.eraFull}</span>
          </div>
          <div class="artifact-stack">
            <div class="artifact-back" aria-hidden="true"></div>
            <article class="artifact-card">
              <div class="artifact-visual" data-dp-clip-ok="1">
                <span class="art-code">${m.code}</span>
                ${svg}
              </div>
              <div class="artifact-body">
                <div class="artifact-meta">
                  <span>第 ${idx + 1} 层图鉴</span>
                  <span class="artifact-material">${m.material}</span>
                </div>
                <h3 class="artifact-title">${m.title}</h3>
                <p class="artifact-summary">${m.summary}</p>
                <div class="artifact-foot">
                  <span class="artifact-coords">${m.coords}</span>
                  <button type="button" class="card-note-btn" data-note-toggle="${idx}" aria-expanded="false">声呐批注</button>
                </div>
                <div class="artifact-note" data-note-panel="${idx}" hidden>${m.note}</div>
              </div>
            </article>
          </div>
        </section>
      `;
    }).join("");

    const ticksHtml = Array.from({ length: 41 }, (_, i) => {
      const pct = (i / 40) * 100;
      const major = i === 0 || i === 14 || i === 26 || i === 40;
      return `<span class="ruler-tick${major ? " major" : ""}" style="top:${pct}%"></span>`;
    }).join("");

    const stopsHtml = MILESTONES.map((m, idx) => {
      const topPct = idx === 0 ? 0 : idx === 1 ? 34 : idx === 2 ? 66 : 100;
      return `
        <button type="button" class="ruler-stop" data-stop-index="${idx}" data-active="${idx === 0 ? "true" : "false"}" style="top:${topPct}%" aria-label="跳至 ${m.depthLabel} ${m.zone} ${m.eraFull}">
          <span class="ruler-stop-depth">${m.depthLabel}</span>
          <span class="ruler-stop-era">${m.eraShort}</span>
        </button>
      `;
    }).join("");

    const pillsHtml = MILESTONES.map((m, idx) => `
      <button type="button" class="milestone-pill" data-pill-index="${idx}" aria-current="${idx === 0 ? "true" : "false"}" data-visited="${idx === 0 ? "true" : "false"}">
        <span class="pill-dot" aria-hidden="true"></span>
        <span>${m.depthLabel} ${m.zoneShort}</span>
      </button>
    `).join("");

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="shell">
        <header class="topbar">
          <div class="telemetry">
            <span class="zone-dot" aria-hidden="true"></span>
            <span class="zone-name" data-el="zoneName">表层透光带</span>
            <span class="depth-chip" data-el="depthReadout">0 m</span>
            <span class="pressure-readout" data-el="pressureReadout">1.0 atm · 约公元前 600 年</span>
          </div>
          <div class="top-actions">
            <button type="button" class="action-btn primary" data-el="autoBtn">自动下潜</button>
            <button type="button" class="action-btn" data-el="surfaceBtn">浮回表层</button>
          </div>
        </header>

        <div class="dive-viewport" data-el="viewport" data-dp-clip-ok="1">
          <div class="caustics" aria-hidden="true">
            <svg viewBox="0 0 600 220" preserveAspectRatio="none">
              <defs>
                <linearGradient id="dp-dive-ray" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#e0f7ff" stop-opacity="0.46"/>
                  <stop offset="100%" stop-color="#e0f7ff" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <polygon class="caustic-ray" points="80,0 150,0 210,220 95,220" fill="url(#dp-dive-ray)"/>
              <polygon class="caustic-ray" points="235,0 325,0 370,220 240,220" fill="url(#dp-dive-ray)"/>
              <polygon class="caustic-ray" points="395,0 475,0 515,220 405,220" fill="url(#dp-dive-ray)"/>
            </svg>
          </div>

          <canvas class="particle-canvas" data-el="canvas" aria-hidden="true"></canvas>

          <div class="dive-scroll" data-el="scroll" tabindex="0" aria-label="深潜视觉叙事视窗，可上下滚动浏览 0 米至 4000 米文物图鉴">
            <div class="surface-intro">
              <span class="intro-kicker">BATHYMETRIC ARCHIVE · 0M → 4000M</span>
              <h2 class="intro-title">深海文物下潜图鉴</h2>
              <p class="intro-desc">向下滚动穿过四重海洋光谱，观察微光浮游随滚速反向飘升，在 4000 米深渊底部唤醒沉睡的生物微光。</p>
            </div>

            <div class="strata-list">
              ${milestonesHtml}
            </div>

            <section class="abyss-sanctuary" data-el="sanctuary" data-lit="false" aria-label="4000 米深渊发光彩蛋">
              <span class="abyss-kicker">ABYSSAL FLOOR · 4000 m · 401 atm</span>
              <button type="button" class="abyss-egg" data-el="eggBtn" aria-pressed="false" aria-label="点亮深渊发光生物彩蛋">
                <svg viewBox="0 0 80 80" class="egg-svg" aria-hidden="true">
                  <path d="M18 39c0-14 10-24 22-24s22 10 22 24c-6-4-14-4-22-4s-16 0-22 4z" class="egg-core" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
                  <circle cx="40" cy="30" r="5" fill="none" stroke="currentColor" stroke-width="1.4"/>
                  <circle cx="40" cy="30" r="2" fill="currentColor"/>
                  <path d="M26 42c-2 8 2 14-1 22M35 41c-1 10 2 16 0 26M45 41c1 10-2 16 0 26M54 42c2 8-2 14 1 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
              </button>
              <p class="egg-label" data-el="eggLabel">沉睡的深渊发光体</p>
              <p class="egg-sub" data-el="eggSub">已抵达 4000 米幽墨海底。点击上方发光水母，在无光深渊点亮一枚自发光生物彩蛋。</p>
            </section>
          </div>

          <aside class="depth-ruler" aria-label="水深与年代精密标尺">
            <div class="ruler-head" data-el="rulerHead">水深 · 年代</div>
            <div class="ruler-track" data-el="rulerTrack" role="slider" tabindex="0" aria-label="下潜深度调节标尺" aria-valuemin="0" aria-valuemax="4000" aria-valuenow="0" aria-valuetext="0 米，表层透光带，约公元前 600 年">
              <div class="ruler-axis" aria-hidden="true"></div>
              <div class="ruler-fill" data-el="rulerFill" aria-hidden="true"></div>
              <div class="ruler-ticks" aria-hidden="true">${ticksHtml}</div>
              <div class="ruler-stops">${stopsHtml}</div>
              <div class="ruler-needle" data-el="rulerNeedle" aria-hidden="true"><span class="ruler-needle-dot"></span></div>
            </div>
          </aside>
        </div>

        <footer class="footer">
          <div class="milestone-pills" role="group" aria-label="快速跳转深度里程碑">
            ${pillsHtml}
          </div>
          <div class="discovery-status" data-el="discoveryStatus">图鉴 1/4 · 深渊微光未点亮</div>
        </footer>

        <div class="sr-only" aria-live="polite" data-el="live"></div>
      </div>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._viewport = q('[data-el="viewport"]');
    this._canvas = q('[data-el="canvas"]');
    this._scrollEl = q('[data-el="scroll"]');
    this._zoneNameEl = q('[data-el="zoneName"]');
    this._depthReadoutEl = q('[data-el="depthReadout"]');
    this._pressureReadoutEl = q('[data-el="pressureReadout"]');
    this._autoBtn = q('[data-el="autoBtn"]');
    this._surfaceBtn = q('[data-el="surfaceBtn"]');
    this._rulerHeadEl = q('[data-el="rulerHead"]');
    this._rulerTrackEl = q('[data-el="rulerTrack"]');
    this._rulerFillEl = q('[data-el="rulerFill"]');
    this._rulerNeedleEl = q('[data-el="rulerNeedle"]');
    this._sanctuaryEl = q('[data-el="sanctuary"]');
    this._eggBtn = q('[data-el="eggBtn"]');
    this._eggLabelEl = q('[data-el="eggLabel"]');
    this._eggSubEl = q('[data-el="eggSub"]');
    this._discoveryEl = q('[data-el="discoveryStatus"]');
    this._liveEl = q('[data-el="live"]');

    this._sections = [...this.shadowRoot.querySelectorAll(".milestone-section")];
    this._stopBtns = [...this.shadowRoot.querySelectorAll(".ruler-stop")];
    this._pillBtns = [...this.shadowRoot.querySelectorAll(".milestone-pill")];
    this._noteBtns = [...this.shadowRoot.querySelectorAll("[data-note-toggle]")];
  }

  _bindEvents(signal) {
    this._scrollEl.addEventListener("scroll", () => {
      const top = this._scrollEl.scrollTop;
      const delta = top - this._lastScrollTop;
      this._lastScrollTop = top;
      // 限制瞬时滚速避免跳跃过大
      this._scrollVelocity = clamp(this._scrollVelocity * 0.45 + delta * 0.55, -75, 75);
      this._syncFromScroll(false);
    }, { passive: true, signal });

    this._autoBtn.addEventListener("click", () => this.toggleAutoDive(), { signal });
    this._surfaceBtn.addEventListener("click", () => {
      this._stopAutoDive();
      this._scrollToProgress(0);
    }, { signal });

    this._pillBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-pill-index"));
        this.diveTo(idx);
      }, { signal });
    });

    this._stopBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute("data-stop-index"));
        this.diveTo(idx);
      }, { signal });
    });

    this._noteBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = btn.getAttribute("data-note-toggle");
        const panel = this.shadowRoot.querySelector(`[data-note-panel="${idx}"]`);
        if (!panel) return;
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", expanded ? "false" : "true");
        panel.hidden = expanded;
        btn.textContent = expanded ? "声呐批注" : "收起批注";
      }, { signal });
    });

    this._eggBtn.addEventListener("click", () => this._toggleEgg(), { signal });

    // 右侧标尺指针拖动快扫
    const updateFromClientY = (clientY) => {
      const rect = this._rulerTrackEl.getBoundingClientRect();
      if (rect.height <= 0) return;
      const p = clamp((clientY - rect.top - 6) / Math.max(1, rect.height - 12), 0, 1);
      this._stopAutoDive();
      const maxScroll = Math.max(0, this._scrollEl.scrollHeight - this._scrollEl.clientHeight);
      this._scrollEl.scrollTop = p * maxScroll;
    };

    this._rulerTrackEl.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest && e.target.closest(".ruler-stop")) return;
      this._draggingRuler = true;
      this._rulerTrackEl.setPointerCapture?.(e.pointerId);
      updateFromClientY(e.clientY);
    }, { signal });

    this._rulerTrackEl.addEventListener("pointermove", (e) => {
      if (!this._draggingRuler) return;
      updateFromClientY(e.clientY);
    }, { signal });

    const endDrag = () => {
      this._draggingRuler = false;
    };
    this._rulerTrackEl.addEventListener("pointerup", endDrag, { signal });
    this._rulerTrackEl.addEventListener("pointercancel", endDrag, { signal });

    // 右侧标尺键盘导航
    this._rulerTrackEl.addEventListener("keydown", (e) => {
      let nextP = null;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") nextP = clamp(this._progress + 0.08, 0, 1);
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") nextP = clamp(this._progress - 0.08, 0, 1);
      else if (e.key === "PageDown") nextP = clamp(this._progress + 0.25, 0, 1);
      else if (e.key === "PageUp") nextP = clamp(this._progress - 0.25, 0, 1);
      else if (e.key === "Home") nextP = 0;
      else if (e.key === "End") nextP = 1;
      if (nextP === null) return;
      e.preventDefault();
      this._stopAutoDive();
      this._scrollToProgress(nextP);
    }, { signal });

    // 用户手动滚轮或触控滚动时打断自动下潜
    const interruptAuto = () => {
      if (this._autoDiving) this._stopAutoDive();
    };
    this._scrollEl.addEventListener("wheel", interruptAuto, { passive: true, signal });
    this._scrollEl.addEventListener("touchstart", interruptAuto, { passive: true, signal });
  }

  _applyRulerMode() {
    const mode = this._getRulerMode();
    if (this._rulerHeadEl) {
      this._rulerHeadEl.textContent = mode === "depth" ? "水深 (m)" : mode === "era" ? "年代标尺" : "水深 · 年代";
    }
    this._stopBtns.forEach((btn, idx) => {
      const m = MILESTONES[idx];
      const depthSpan = btn.querySelector(".ruler-stop-depth");
      const eraSpan = btn.querySelector(".ruler-stop-era");
      if (!depthSpan || !eraSpan) return;
      if (mode === "depth") {
        depthSpan.textContent = m.depthLabel;
        depthSpan.style.display = "";
        eraSpan.style.display = "none";
      } else if (mode === "era") {
        depthSpan.textContent = m.eraShort;
        depthSpan.style.display = "";
        eraSpan.style.display = "none";
      } else {
        depthSpan.textContent = m.depthLabel;
        depthSpan.style.display = "";
        eraSpan.textContent = m.eraShort;
        eraSpan.style.display = "";
      }
    });
  }

  _syncFromScroll(silent) {
    const maxScroll = Math.max(1, this._scrollEl.scrollHeight - this._scrollEl.clientHeight);
    const p = clamp(this._scrollEl.scrollTop / maxScroll, 0, 1);
    this._progress = p;

    const depth = interpolateDepth(p);
    const atm = (1 + depth / 10).toFixed(1);
    const spec = interpolateSpectrum(p);
    this._glowRgb = spec.glow;

    const causticOp = clamp(1 - p * 3.1, 0, 1) * 0.48;
    this.style.setProperty("--_water-top", `rgb(${spec.top[0]}, ${spec.top[1]}, ${spec.top[2]})`);
    this.style.setProperty("--_water-mid", `rgb(${spec.mid[0]}, ${spec.mid[1]}, ${spec.mid[2]})`);
    this.style.setProperty("--_water-bot", `rgb(${spec.bot[0]}, ${spec.bot[1]}, ${spec.bot[2]})`);
    this.style.setProperty("--_glow-rgb", `${spec.glow[0]}, ${spec.glow[1]}, ${spec.glow[2]}`);
    this.style.setProperty("--_caustic-op", causticOp.toFixed(3));

    // 判断当前所在深度里程碑
    let activeIdx = 0;
    if (p >= 0.76) activeIdx = 3;
    else if (p >= 0.48) activeIdx = 2;
    else if (p >= 0.2) activeIdx = 1;
    else activeIdx = 0;

    const currentMilestone = MILESTONES[activeIdx];
    this._zoneNameEl.textContent = currentMilestone.zone;
    this._depthReadoutEl.textContent = `${depth.toLocaleString("en-US")} m`;
    this._pressureReadoutEl.textContent = `${atm} atm · ${currentMilestone.eraFull}`;

    // 更新右侧标尺指针与进度条
    const pct = p * 100;
    this._rulerFillEl.style.height = `calc((100% - 12px) * ${p.toFixed(4)})`;
    this._rulerNeedleEl.style.top = `calc(6px + (100% - 12px) * ${p.toFixed(4)})`;
    this._rulerTrackEl.setAttribute("aria-valuenow", String(depth));
    this._rulerTrackEl.setAttribute("aria-valuetext", `${depth} 米，${currentMilestone.zone}，${currentMilestone.eraFull}`);

    const changed = activeIdx !== this._activeIndex;
    this._activeIndex = activeIdx;
    this._visited.add(activeIdx);

    this._sections.forEach((sec, idx) => {
      sec.setAttribute("data-active", idx === activeIdx ? "true" : "false");
      if (this._visited.has(idx)) sec.setAttribute("data-visited", "true");
    });
    this._stopBtns.forEach((btn, idx) => {
      btn.setAttribute("data-active", idx === activeIdx ? "true" : "false");
    });
    this._pillBtns.forEach((btn, idx) => {
      btn.setAttribute("aria-current", idx === activeIdx ? "true" : "false");
      if (this._visited.has(idx)) btn.setAttribute("data-visited", "true");
    });

    this._updateDiscoveryStatus();

    if (changed && !silent) {
      this._announce(`已潜至 ${currentMilestone.depthLabel} ${currentMilestone.zone}，揭开图鉴「${currentMilestone.title}」`);
      this.dispatchEvent(new CustomEvent("dp-milestone", {
        bubbles: true,
        composed: true,
        detail: {
          index: activeIdx,
          depth: currentMilestone.depth,
          zone: currentMilestone.zone,
          title: currentMilestone.title,
        },
      }));
    }

    if (this._isReducedMotion()) {
      this._drawParticlesStatic();
    }
  }

  _updateDiscoveryStatus() {
    const eggText = this._eggLit ? "深渊微光已点亮" : "深渊微光未点亮";
    this._discoveryEl.textContent = `图鉴 ${this._visited.size}/${MILESTONES.length} · ${eggText}`;
  }

  _toggleEgg() {
    this._eggLit = !this._eggLit;
    this._sanctuaryEl.setAttribute("data-lit", this._eggLit ? "true" : "false");
    this._eggBtn.setAttribute("aria-pressed", this._eggLit ? "true" : "false");
    if (this._eggLit) {
      this._eggLabelEl.textContent = "深渊微光已唤醒 · 4000m";
      this._eggSubEl.textContent = "压强 401 atm，无光海底自有生物微光回响。再次点击可令其重归沉睡。";
      this._spawnEggBurst();
      this._announce("已点亮 4000 米深渊发光生物彩蛋");
    } else {
      this._eggLabelEl.textContent = "沉睡的深渊发光体";
      this._eggSubEl.textContent = "已抵达 4000 米幽墨海底。点击上方发光水母，在无光深渊点亮一枚自发光生物彩蛋。";
      this._announce("深渊发光生物已重归沉睡");
    }
    this._updateDiscoveryStatus();
    this.dispatchEvent(new CustomEvent("dp-egg", {
      bubbles: true,
      composed: true,
      detail: { lit: this._eggLit },
    }));
  }

  _spawnEggBurst() {
    if (this._isReducedMotion() || this._getParticleCount() === 0) return;
    const cx = this._canvasW * 0.44;
    const cy = this._canvasH * 0.72;
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
      const speed = 28 + Math.random() * 56;
      this._burstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22,
        r: 1.5 + Math.random() * 2.4,
        life: 1,
      });
    }
  }

  _announce(text) {
    if (this._liveEl) this._liveEl.textContent = text;
  }

  diveTo(index) {
    const idx = clamp(Math.round(index), 0, MILESTONES.length - 1);
    this._stopAutoDive();
    const targetSec = this._sections[idx];
    if (!targetSec) return;
    const top = Math.max(0, targetSec.offsetTop - 16);
    if (this._isReducedMotion()) {
      this._scrollEl.scrollTop = top;
    } else {
      this._animateScrollTo(top, 520);
    }
  }

  _scrollToProgress(p) {
    const maxScroll = Math.max(0, this._scrollEl.scrollHeight - this._scrollEl.clientHeight);
    const targetTop = clamp(p, 0, 1) * maxScroll;
    if (this._isReducedMotion()) {
      this._scrollEl.scrollTop = targetTop;
    } else {
      this._animateScrollTo(targetTop, 420);
    }
  }

  _animateScrollTo(targetTop, duration) {
    if (this._diveRaf) {
      cancelAnimationFrame(this._diveRaf);
      this._diveRaf = 0;
    }
    const startTop = this._scrollEl.scrollTop;
    const diff = targetTop - startTop;
    if (Math.abs(diff) < 1) {
      this._scrollEl.scrollTop = targetTop;
      return;
    }
    const startTime = performance.now();
    const step = (now) => {
      const t = clamp((now - startTime) / duration, 0, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      this._scrollEl.scrollTop = startTop + diff * eased;
      if (t < 1 && this.isConnected) {
        this._diveRaf = requestAnimationFrame(step);
      } else {
        this._diveRaf = 0;
      }
    };
    this._diveRaf = requestAnimationFrame(step);
  }

  toggleAutoDive() {
    if (this._autoDiving) {
      this._stopAutoDive();
      return;
    }
    const maxScroll = Math.max(0, this._scrollEl.scrollHeight - this._scrollEl.clientHeight);
    if (this._scrollEl.scrollTop >= maxScroll - 4) {
      this._scrollEl.scrollTop = 0;
    }
    if (this._isReducedMotion()) {
      this._scrollEl.scrollTop = maxScroll;
      return;
    }
    this._autoDiving = true;
    this._autoBtn.textContent = "暂停下潜";
    const startTop = this._scrollEl.scrollTop;
    const remaining = maxScroll - startTop;
    const duration = Math.max(2200, (remaining / Math.max(1, maxScroll)) * 7800);
    const startTime = performance.now();

    if (this._diveRaf) {
      cancelAnimationFrame(this._diveRaf);
      this._diveRaf = 0;
    }
    const step = (now) => {
      if (!this._autoDiving || !this.isConnected) {
        this._diveRaf = 0;
        return;
      }
      const t = clamp((now - startTime) / duration, 0, 1);
      // 平滑起停曲线
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this._scrollEl.scrollTop = startTop + remaining * eased;
      if (t < 1) {
        this._diveRaf = requestAnimationFrame(step);
      } else {
        this._stopAutoDive();
      }
    };
    this._diveRaf = requestAnimationFrame(step);
  }

  _stopAutoDive() {
    this._autoDiving = false;
    if (this._diveRaf) {
      cancelAnimationFrame(this._diveRaf);
      this._diveRaf = 0;
    }
    if (this._autoBtn) this._autoBtn.textContent = "自动下潜";
  }

  replay() {
    this._stopAutoDive();
    if (this._eggLit) this._toggleEgg();
    this._scrollEl.scrollTop = 0;
    this._syncFromScroll(true);
    if (!this._isReducedMotion()) {
      this.toggleAutoDive();
    }
  }

  // ---------- Canvas 2D 反向浮游微光粒子 ----------

  _resizeCanvas() {
    if (!this._canvas || !this._viewport) return;
    const rect = this._viewport.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._canvasW = w;
    this._canvasH = h;
    this._dpr = dpr;
    this._canvas.width = Math.round(w * dpr);
    this._canvas.height = Math.round(h * dpr);
    if (this._ctx) {
      this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this._isReducedMotion()) {
      this._drawParticlesStatic();
    }
  }

  _seedParticles() {
    const count = this._getParticleCount();
    this._particles = [];
    const w = this._canvasW || 600;
    const h = this._canvasH || 430;
    for (let i = 0; i < count; i++) {
      const layer = (i % 3) + 1; // 1=远 2=中 3=近
      this._particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: layer === 1 ? 1.0 + Math.random() * 0.7 : layer === 2 ? 1.5 + Math.random() * 1.1 : 2.1 + Math.random() * 1.4,
        parallax: layer === 1 ? 0.42 : layer === 2 ? 0.85 : 1.45,
        driftY: 6 + layer * 4.5 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.22 + layer * 0.16,
      });
    }
    if (this._ctx && count === 0) {
      this._ctx.clearRect(0, 0, this._canvasW, this._canvasH);
    } else if (this._isReducedMotion()) {
      this._drawParticlesStatic();
    }
  }

  _startParticleLoopIfNeeded() {
    if (this._particleRaf) {
      cancelAnimationFrame(this._particleRaf);
      this._particleRaf = 0;
    }
    if (!this.isConnected || !this._ctx) return;
    const count = this._getParticleCount();
    if (count === 0) {
      this._ctx.clearRect(0, 0, this._canvasW, this._canvasH);
      return;
    }
    if (this._isReducedMotion()) {
      this._drawParticlesStatic();
      return;
    }
    this._lastFrameTime = performance.now();
    const loop = (now) => {
      if (!this.isConnected || !this._ctx || this._isReducedMotion() || this._getParticleCount() === 0) {
        this._particleRaf = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - this._lastFrameTime) / 1000));
      this._lastFrameTime = now;
      this._stepAndDrawParticles(dt, now * 0.001);
      this._particleRaf = requestAnimationFrame(loop);
    };
    this._particleRaf = requestAnimationFrame(loop);
  }

  _drawParticlesStatic() {
    if (!this._ctx) return;
    this._ctx.clearRect(0, 0, this._canvasW, this._canvasH);
    if (this._getParticleCount() === 0) return;
    const [gr, gg, gb] = this._glowRgb;
    for (const pt of this._particles) {
      this._ctx.beginPath();
      this._ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      this._ctx.fillStyle = `rgba(${gr}, ${gg}, ${gb}, ${(pt.alpha * 0.72).toFixed(3)})`;
      this._ctx.fill();
    }
  }

  _stepAndDrawParticles(dt, tSec) {
    const ctx = this._ctx;
    const w = this._canvasW;
    const h = this._canvasH;
    if (!ctx || w <= 0 || h <= 0) return;

    ctx.clearRect(0, 0, w, h);

    // 滚动速度阻尼衰减（向下滚动 -> 粒子反向快速上浮）
    const vel = this._scrollVelocity;
    this._scrollVelocity *= Math.pow(0.08, dt);
    if (Math.abs(this._scrollVelocity) < 0.05) this._scrollVelocity = 0;

    const [gr, gg, gb] = this._glowRgb;
    const speedStretch = clamp(Math.abs(vel) * 0.14, 0, 9);

    for (const pt of this._particles) {
      const upwardSpeed = pt.driftY + vel * 9.5 * pt.parallax;
      pt.y -= upwardSpeed * dt;
      pt.x += Math.sin(tSec * 0.9 + pt.phase) * 7 * pt.parallax * dt;

      if (pt.y < -12) {
        pt.y = h + 10;
        pt.x = Math.random() * w;
      } else if (pt.y > h + 12) {
        pt.y = -10;
        pt.x = Math.random() * w;
      }
      if (pt.x < -8) pt.x = w + 6;
      else if (pt.x > w + 8) pt.x = -6;

      const twinkle = 0.75 + 0.25 * Math.sin(tSec * 2.1 + pt.phase);
      const alpha = clamp(pt.alpha * twinkle, 0.1, 0.92);

      if (speedStretch > 1.2) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${gr}, ${gg}, ${gb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = pt.r * 1.1;
        ctx.lineCap = "round";
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y + (vel >= 0 ? speedStretch * pt.parallax : -speedStretch * pt.parallax));
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${gr}, ${gg}, ${gb}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    // 彩蛋点亮光粒绽放
    if (this._burstParticles.length) {
      for (let i = this._burstParticles.length - 1; i >= 0; i--) {
        const bp = this._burstParticles[i];
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.vy -= 18 * dt;
        bp.life -= dt * 0.95;
        if (bp.life <= 0) {
          this._burstParticles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, bp.r * bp.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(153, 246, 228, ${(bp.life * 0.9).toFixed(3)})`;
        ctx.fill();
      }
    }
  }
}

if (!customElements.get("dp-depth-scroll-story")) {
  customElements.define("dp-depth-scroll-story", DpDepthScrollStory);
}

export { DpDepthScrollStory };
