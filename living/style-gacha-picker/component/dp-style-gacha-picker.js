// <dp-style-gacha-picker> — 风格卡片抽卡选择器（零依赖原生 Web Component）
// 8 套自带色板与微缩构图预览的视觉风格卡片，支持点选、筛选、「惊喜一下」减速停格抽卡、键盘导航与 dp-select 事件。

const STYLES_DATA = [
  {
    id: "editorial-warm",
    name: "暖纸编辑",
    enName: "Warm Editorial",
    tagline: "暖米纸底 · 衬线阅读感",
    enTagline: "Warm paper · Serif rhythm",
    summary: "以温和纸面与赤陶点缀营造刊物级长文阅读秩序。",
    enSummary: "Magazine-grade reading hierarchy on warm paper with terracotta ink.",
    tags: ["paper"],
    palette: ["#F6EFE2", "#27211A", "#B84A27"],
    recipe: "衬线标题 · 10px 圆角",
    enRecipe: "Serif display · 10px radius",
  },
  {
    id: "darkroom-neon",
    name: "暗房霓虹",
    enName: "Darkroom Neon",
    tagline: "深炭黑底 · 青紫辉光",
    enTagline: "Deep carbon · Cyan-violet glow",
    summary: "高对比深炭表面叠加克制青紫光晕，突出数据与焦点。",
    enSummary: "High-contrast darkroom canvas lit by restrained cyan and violet highlights.",
    tags: ["light"],
    palette: ["#10131C", "#22D3EE", "#A855F7"],
    recipe: "冷光描边 · 14px 圆角",
    enRecipe: "Luminous edge · 14px radius",
  },
  {
    id: "blueprint-arch",
    name: "建筑蓝图",
    enName: "Arch Blueprint",
    tagline: "普鲁士蓝 · 工程坐标网",
    enTagline: "Prussian blue · Drafting grid",
    summary: "致敬工程晒图与标尺网格，线条利落、结构一目了然。",
    enSummary: "Crisp architectural drafting lines and precision markers on deep blue.",
    tags: ["grid", "light"],
    palette: ["#0F2952", "#E8F1FF", "#56B4FF"],
    recipe: "细线网格 · 4px 圆角",
    enRecipe: "Hairline grid · 4px radius",
  },
  {
    id: "terracotta-craft",
    name: "陶土手作",
    enName: "Terracotta Craft",
    tagline: "沙陶温润 · 有机色块",
    enTagline: "Clay & sage · Organic forms",
    summary: "自然沙陶与鼠尾草绿碰撞柔和圆弧，亲切且有手作温度。",
    enSummary: "Sun-baked clay tones paired with sage green and generous arches.",
    tags: ["paper"],
    palette: ["#EFE3D3", "#C75D38", "#6A8266"],
    recipe: "大圆角 · 柔和阴影",
    enRecipe: "Soft arches · Warm depth",
  },
  {
    id: "terminal-mono",
    name: "终端等宽",
    enName: "Terminal Mono",
    tagline: "墨黑屏底 · 等宽绿标",
    enTagline: "CRT dark · Phosphor mono",
    summary: "等宽字符节奏配苔绿提示符，适合技术控制台与开发工具。",
    enSummary: "Monospace cadence with phosphor green prompts for developer consoles.",
    tags: ["grid"],
    palette: ["#0D1411", "#4ADE80", "#F59E0B"],
    recipe: "等宽字体 · 6px 圆角",
    enRecipe: "Monospace · 6px radius",
  },
  {
    id: "swiss-grid",
    name: "瑞士网格",
    enName: "Swiss Grid",
    tagline: "纯白高反差 · 红黑模块",
    enTagline: "Pure white · Red-black grid",
    summary: "严格模数栅格配合瑞士红视觉锚点，理性、现代、直给。",
    enSummary: "Strict modular grid anchored by bold Swiss red and high-contrast ink.",
    tags: ["grid"],
    palette: ["#FAFAFA", "#141414", "#DF2029"],
    recipe: "无衬线 · 2px 锐角",
    enRecipe: "Neo-grotesk · 2px sharp",
  },
  {
    id: "frosted-glass",
    name: "雾面玻璃",
    enName: "Frosted Glass",
    tagline: "柔彩弥散 · 透白浮层",
    enTagline: "Soft aura · Frosted layers",
    summary: "轻盈弥散色场承托半透磨砂卡片，层次通透而不抢戏。",
    enSummary: "Translucent frosted surfaces floating gently over a diffused pastel field.",
    tags: ["light"],
    palette: ["#E6EFFB", "#FFFFFF", "#7C6AEF"],
    recipe: "高光描边 · 16px 圆角",
    enRecipe: "Specular rim · 16px radius",
  },
  {
    id: "ink-woodcut",
    name: "墨印版画",
    enName: "Ink Woodcut",
    tagline: "宣纸粗墨 · 朱砂印记",
    enTagline: "Woodcut ink · Vermilion seal",
    summary: "高反差木刻阴影线与朱砂印章形成鲜明手工印刷辨识度。",
    enSummary: "Bold woodblock hatching and vermilion seal accents on textured stock.",
    tags: ["paper"],
    palette: ["#F1EDE4", "#181818", "#C83228"],
    recipe: "粗黑描边 · 3px 圆角",
    enRecipe: "Bold stroke · 3px radius",
  },
];

const FILTERS = [
  { id: "all", zh: "全部", en: "All" },
  { id: "paper", zh: "纸墨", en: "Paper" },
  { id: "grid", zh: "栅格", en: "Grid" },
  { id: "light", zh: "光影", en: "Light" },
];

const FILTER_MAP = Object.create(null);
for (const f of FILTERS) FILTER_MAP[f.id] = f;

const STYLE_MAP = Object.create(null);
for (const s of STYLES_DATA) STYLE_MAP[s.id] = s;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMiniArtwork(id) {
  switch (id) {
    case "editorial-warm":
      return `
        <div class="art art-editorial" aria-hidden="true">
          <div class="ed-top">
            <span class="ed-dot"></span>
            <span class="ed-kicker"></span>
          </div>
          <div class="ed-title">Aa</div>
          <div class="ed-rule"></div>
          <div class="ed-cols">
            <div class="ed-col"><span></span><span></span></div>
            <div class="ed-col"><span></span><span class="short"></span></div>
          </div>
        </div>`;
    case "darkroom-neon":
      return `
        <div class="art art-neon" aria-hidden="true">
          <div class="ne-glow"></div>
          <div class="ne-card">
            <div class="ne-head">
              <span class="ne-pip cyan"></span>
              <span class="ne-pip violet"></span>
            </div>
            <div class="ne-bars">
              <span class="b1"></span>
              <span class="b2"></span>
              <span class="b3"></span>
            </div>
          </div>
        </div>`;
    case "blueprint-arch":
      return `
        <div class="art art-blueprint" aria-hidden="true">
          <svg viewBox="0 0 160 96" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <g stroke="rgba(232,241,255,0.22)" stroke-width="0.75">
              <line x1="0" y1="24" x2="160" y2="24"/><line x1="0" y1="48" x2="160" y2="48"/><line x1="0" y1="72" x2="160" y2="72"/>
              <line x1="32" y1="0" x2="32" y2="96"/><line x1="64" y1="0" x2="64" y2="96"/><line x1="96" y1="0" x2="96" y2="96"/><line x1="128" y1="0" x2="128" y2="96"/>
            </g>
            <rect x="34" y="20" width="92" height="54" fill="rgba(86,180,255,0.10)" stroke="#E8F1FF" stroke-width="1.2"/>
            <line x1="34" y1="74" x2="126" y2="20" stroke="#56B4FF" stroke-width="1" stroke-dasharray="3 3"/>
            <circle cx="80" cy="47" r="14" fill="none" stroke="#E8F1FF" stroke-width="1.2"/>
            <line x1="22" y1="47" x2="30" y2="47" stroke="#56B4FF" stroke-width="1.2"/>
            <line x1="130" y1="47" x2="138" y2="47" stroke="#56B4FF" stroke-width="1.2"/>
          </svg>
        </div>`;
    case "terracotta-craft":
      return `
        <div class="art art-terra" aria-hidden="true">
          <div class="tr-arch"></div>
          <div class="tr-pebble"></div>
          <div class="tr-pill"></div>
        </div>`;
    case "terminal-mono":
      return `
        <div class="art art-term" aria-hidden="true">
          <div class="tm-bar"><span></span><span></span><span></span></div>
          <div class="tm-lines">
            <div class="tm-row"><i class="p">$</i><b class="w1"></b></div>
            <div class="tm-row"><i class="g">&gt;</i><b class="w2"></b></div>
            <div class="tm-row"><i class="p">$</i><b class="w3"></b><em class="tm-cursor"></em></div>
          </div>
        </div>`;
    case "swiss-grid":
      return `
        <div class="art art-swiss" aria-hidden="true">
          <div class="sw-red"></div>
          <div class="sw-type"><span></span><span class="s2"></span></div>
          <div class="sw-bar"></div>
          <div class="sw-blk"></div>
        </div>`;
    case "frosted-glass":
      return `
        <div class="art art-glass" aria-hidden="true">
          <div class="gl-orb o1"></div>
          <div class="gl-orb o2"></div>
          <div class="gl-pane">
            <div class="gl-line l1"></div>
            <div class="gl-line l2"></div>
            <div class="gl-chip"></div>
          </div>
        </div>`;
    case "ink-woodcut":
      return `
        <div class="art art-woodcut" aria-hidden="true">
          <div class="wc-frame">
            <div class="wc-hatch"></div>
            <div class="wc-lines"><span></span><span class="short"></span></div>
            <div class="wc-seal"></div>
          </div>
        </div>`;
    default:
      return `<div class="art" aria-hidden="true"></div>`;
  }
}

const CSS = `
  :host {
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f4f3ef);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6d6d68);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.11));
    --_radius: var(--dp-radius, 12px);
    --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    --_shadow-shell: 0 1px 2px rgba(23, 24, 26, 0.04), 0 12px 32px -14px rgba(23, 24, 26, 0.12);
    --_shadow-card: 0 1px 2px rgba(23, 24, 26, 0.05);
    --_shadow-spin: 0 0 0 2px var(--_accent), 0 10px 24px -10px color-mix(in srgb, var(--_accent) 45%, transparent);
    --_accent-ink: #ffffff;
    --_accent-soft: color-mix(in srgb, var(--_accent) 12%, transparent);
    --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --_ease-spring: cubic-bezier(0.34, 1.36, 0.64, 1);

    display: block;
    width: 100%;
    max-width: 740px;
    box-sizing: border-box;
    font-family: var(--_font);
    color: var(--_ink);
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #1a1b20);
    --_surface-subtle: var(--dp-surface-subtle, #23252c);
    --_ink: var(--dp-ink, #f2f2ef);
    --_muted: var(--dp-muted, #9a9a94);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
    --_shadow-shell: 0 1px 2px rgba(0, 0, 0, 0.34), 0 18px 40px -16px rgba(0, 0, 0, 0.56);
    --_shadow-card: 0 1px 3px rgba(0, 0, 0, 0.32);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  button {
    font-family: inherit;
    color: inherit;
    -webkit-tap-highlight-color: transparent;
  }

  .shell {
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: calc(var(--_radius) + 6px);
    box-shadow: var(--_shadow-shell);
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: 100%;
    transition: background-color 220ms var(--_ease-out), border-color 220ms var(--_ease-out);
  }

  /* 顶部栏 */
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .heading {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .title-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .title {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--_ink);
  }

  .count-pill {
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    background: var(--_surface-subtle);
    color: var(--_muted);
    border: 1px solid var(--_line);
  }

  .subtitle {
    margin: 0;
    font-size: 12px;
    line-height: 1.4;
    color: var(--_muted);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .surprise-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border: 1px solid transparent;
    border-radius: var(--_radius);
    background: var(--_accent);
    color: var(--_accent-ink);
    font-size: 13px;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12), 0 6px 16px -6px color-mix(in srgb, var(--_accent) 52%, transparent);
    transition: transform 140ms var(--_ease-out), background-color 180ms var(--_ease-out), box-shadow 180ms var(--_ease-out), opacity 160ms var(--_ease-out);
  }

  .surprise-btn:active {
    transform: scale(0.97);
  }

  .surprise-btn:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .surprise-btn[data-spinning="true"] {
    background: color-mix(in srgb, var(--_accent) 88%, var(--_ink));
  }

  .spark-icon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    transition: transform 320ms var(--_ease-spring);
  }

  .surprise-btn[data-spinning="true"] .spark-icon {
    animation: dp-gacha-spin 640ms linear infinite;
  }

  @keyframes dp-gacha-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* 筛选胶囊行 */
  .filter-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .filters {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px;
    border-radius: var(--_radius);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    max-width: 100%;
  }

  .filter-btn {
    border: none;
    background: transparent;
    color: var(--_muted);
    font-size: 12px;
    font-weight: 550;
    line-height: 1;
    padding: 6px 11px;
    border-radius: calc(var(--_radius) - 3px);
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 160ms var(--_ease-out), color 160ms var(--_ease-out), box-shadow 160ms var(--_ease-out), transform 120ms var(--_ease-out);
  }

  .filter-btn:active {
    transform: scale(0.97);
  }

  .filter-btn:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 1px;
  }

  .filter-btn[aria-pressed="true"] {
    background: var(--_surface);
    color: var(--_ink);
    font-weight: 620;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .kbd-hint {
    font-size: 11.5px;
    color: var(--_muted);
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .kbd-hint kbd {
    font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 1px 5px;
    border-radius: 5px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    color: var(--_ink);
  }

  /* 卡片网格 */
  .grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    width: 100%;
  }

  :host([columns="compact"]) .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    text-align: left;
    padding: 7px;
    gap: 8px;
    width: 100%;
    min-width: 0;
    border-radius: var(--_radius);
    border: 1.5px solid var(--_line);
    background: var(--_surface);
    box-shadow: var(--_shadow-card);
    cursor: pointer;
    transition:
      transform 200ms var(--_ease-out),
      border-color 180ms var(--_ease-out),
      box-shadow 200ms var(--_ease-out),
      opacity 180ms var(--_ease-out),
      background-color 180ms var(--_ease-out);
  }

  .card:active {
    transform: scale(0.97);
  }

  .card:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .card[aria-checked="true"] {
    border-color: var(--_accent);
    box-shadow: 0 0 0 1px var(--_accent), 0 8px 20px -10px color-mix(in srgb, var(--_accent) 42%, transparent);
  }

  .grid[data-spinning="true"] .card {
    opacity: 0.62;
  }

  .grid[data-spinning="true"] .card[data-spin-focus="true"] {
    opacity: 1;
    border-color: var(--_accent);
    transform: translateY(-3px) scale(1.02);
    box-shadow: var(--_shadow-spin);
    z-index: 2;
  }

  .card[data-landed="true"] {
    animation: dp-gacha-land 360ms var(--_ease-spring);
  }

  @keyframes dp-gacha-land {
    0% { transform: scale(0.95); }
    55% { transform: translateY(-3px) scale(1.025); }
    100% { transform: translateY(0) scale(1); }
  }

  /* 预览图窗 */
  .preview-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    border-radius: calc(var(--_radius) - 4px);
    overflow: hidden;
    border: 1px solid rgba(128, 128, 128, 0.14);
  }

  .check-badge {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    background: var(--_accent);
    color: var(--_accent-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
    opacity: 0;
    transform: scale(0.92);
    pointer-events: none;
    transition: opacity 180ms var(--_ease-out), transform 220ms var(--_ease-spring);
  }

  .card[aria-checked="true"] .check-badge {
    opacity: 1;
    transform: scale(1);
  }

  .meta {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 0 2px 2px;
    min-width: 0;
  }

  .meta-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-width: 0;
  }

  .card-name {
    font-size: 13px;
    font-weight: 620;
    line-height: 1.25;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .swatches {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  .swatch-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    border: 1px solid rgba(128, 128, 128, 0.28);
    margin-left: -3px;
    box-shadow: 0 0 0 1px var(--_surface);
  }

  .swatch-dot:first-child {
    margin-left: 0;
  }

  .card-tag {
    font-size: 11px;
    line-height: 1.3;
    color: var(--_muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* 选中回执条 */
  .receipt {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 13px;
    border-radius: var(--_radius);
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    transition: border-color 200ms var(--_ease-out), background-color 200ms var(--_ease-out);
  }

  .receipt[data-highlight="gacha"] {
    border-color: color-mix(in srgb, var(--_accent) 55%, var(--_line));
    animation: dp-receipt-pop 340ms var(--_ease-spring);
  }

  @keyframes dp-receipt-pop {
    0% { opacity: 0.72; transform: translateY(4px) scale(0.985); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }

  .receipt-main {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }

  .receipt-chip-bar {
    width: 10px;
    align-self: stretch;
    min-height: 36px;
    border-radius: 999px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid rgba(128, 128, 128, 0.2);
  }

  .receipt-chip-bar span {
    flex: 1;
    display: block;
  }

  .receipt-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .receipt-head {
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }

  .receipt-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 650;
    line-height: 1.2;
    background: var(--_accent-soft);
    color: var(--_accent);
  }

  .receipt-name {
    font-size: 13.5px;
    font-weight: 650;
    color: var(--_ink);
  }

  .receipt-recipe {
    font-size: 11.5px;
    color: var(--_muted);
  }

  .receipt-desc {
    margin: 0;
    font-size: 12px;
    line-height: 1.4;
    color: var(--_muted);
  }

  .receipt-palette {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    flex-wrap: wrap;
  }

  .hex-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 8px;
    border-radius: calc(var(--_radius) - 4px);
    background: var(--_surface);
    border: 1px solid var(--_line);
    font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--_ink);
    cursor: pointer;
    transition: border-color 160ms var(--_ease-out), transform 120ms var(--_ease-out);
  }

  .hex-pill:active {
    transform: scale(0.96);
  }

  .hex-pill:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 1px;
  }

  .hex-dot {
    width: 9px;
    height: 9px;
    border-radius: 999px;
    border: 1px solid rgba(128, 128, 128, 0.25);
    flex-shrink: 0;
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

  /* ===== 8 套微缩构图预览样式 ===== */
  .art {
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
  }

  /* 1. 暖纸编辑 */
  .art-editorial {
    background: #f6efe2;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .ed-top { display: flex; align-items: center; gap: 5px; }
  .ed-dot { width: 6px; height: 6px; border-radius: 999px; background: #b84a27; }
  .ed-kicker { width: 32px; height: 3px; border-radius: 2px; background: rgba(39, 33, 26, 0.28); }
  .ed-title {
    font-family: Georgia, "Noto Serif SC", serif;
    font-size: 20px;
    font-weight: 700;
    line-height: 1;
    color: #27211a;
    letter-spacing: -0.02em;
  }
  .ed-rule { height: 1px; width: 100%; background: rgba(39, 33, 26, 0.22); }
  .ed-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .ed-col { display: flex; flex-direction: column; gap: 3px; }
  .ed-col span { height: 3px; border-radius: 2px; background: rgba(39, 33, 26, 0.22); }
  .ed-col span.short { width: 68%; }

  /* 2. 暗房霓虹 */
  .art-neon {
    background: #10131c;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px;
  }
  .ne-glow {
    position: absolute;
    inset: -14px;
    background:
      radial-gradient(circle at 24% 30%, rgba(34, 211, 238, 0.34), transparent 52%),
      radial-gradient(circle at 78% 72%, rgba(168, 85, 247, 0.36), transparent 54%);
  }
  .ne-card {
    position: relative;
    width: 78%;
    padding: 8px;
    border-radius: 8px;
    background: rgba(18, 22, 34, 0.82);
    border: 1px solid rgba(34, 211, 238, 0.45);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .ne-head { display: flex; gap: 4px; }
  .ne-pip { width: 6px; height: 6px; border-radius: 999px; }
  .ne-pip.cyan { background: #22d3ee; box-shadow: 0 0 8px #22d3ee; }
  .ne-pip.violet { background: #a855f7; box-shadow: 0 0 8px #a855f7; }
  .ne-bars { display: flex; flex-direction: column; gap: 4px; }
  .ne-bars span { height: 4px; border-radius: 999px; display: block; }
  .ne-bars .b1 { width: 84%; background: linear-gradient(90deg, #22d3ee, #a855f7); }
  .ne-bars .b2 { width: 58%; background: rgba(255, 255, 255, 0.28); }
  .ne-bars .b3 { width: 70%; background: rgba(34, 211, 238, 0.45); }

  /* 3. 建筑蓝图 */
  .art-blueprint {
    background: #0f2952;
  }

  /* 4. 陶土手作 */
  .art-terra {
    background: #efe3d3;
  }
  .tr-arch {
    position: absolute;
    left: 14%;
    bottom: -4px;
    width: 44%;
    height: 76%;
    border-radius: 40px 40px 0 0;
    background: #c75d38;
  }
  .tr-pebble {
    position: absolute;
    right: 12%;
    top: 16%;
    width: 32%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #6a8266;
  }
  .tr-pill {
    position: absolute;
    right: 12%;
    bottom: 14%;
    width: 36%;
    height: 12px;
    border-radius: 999px;
    background: #faf3ea;
    border: 1px solid rgba(199, 93, 56, 0.28);
  }

  /* 5. 终端等宽 */
  .art-term {
    background: #0d1411;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .tm-bar { display: flex; gap: 4px; }
  .tm-bar span { width: 5px; height: 5px; border-radius: 999px; background: rgba(74, 222, 128, 0.32); }
  .tm-lines { display: flex; flex-direction: column; gap: 5px; }
  .tm-row { display: flex; align-items: center; gap: 5px; }
  .tm-row i {
    font-style: normal;
    font-family: "Geist Mono", ui-monospace, monospace;
    font-size: 9px;
    line-height: 1;
    font-weight: 700;
  }
  .tm-row i.p { color: #4ade80; }
  .tm-row i.g { color: #f59e0b; }
  .tm-row b { height: 4px; border-radius: 2px; display: block; background: rgba(232, 255, 240, 0.36); }
  .tm-row .w1 { width: 52%; background: rgba(74, 222, 128, 0.65); }
  .tm-row .w2 { width: 68%; }
  .tm-row .w3 { width: 34%; background: rgba(245, 158, 11, 0.72); }
  .tm-cursor { width: 5px; height: 8px; background: #4ade80; display: inline-block; }

  /* 6. 瑞士网格 */
  .art-swiss {
    background: #fafafa;
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    grid-template-rows: 1.15fr 1fr;
    gap: 1px;
    padding: 8px;
    background-image:
      linear-gradient(to right, rgba(20, 20, 20, 0.08) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(20, 20, 20, 0.08) 1px, transparent 1px);
    background-size: 20px 20px;
  }
  .sw-red { background: #df2029; border-radius: 1px; }
  .sw-type { padding: 4px 0 0 7px; display: flex; flex-direction: column; gap: 4px; }
  .sw-type span { height: 4px; background: #141414; width: 78%; }
  .sw-type .s2 { width: 48%; background: rgba(20, 20, 20, 0.34); }
  .sw-bar { align-self: end; height: 8px; width: 68%; background: rgba(20, 20, 20, 0.14); }
  .sw-blk { background: #141414; margin: 4px 0 0 7px; border-radius: 1px; }

  /* 7. 雾面玻璃 */
  .art-glass {
    background: linear-gradient(135deg, #dceafc 0%, #ede4fb 55%, #f8e7f0 100%);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .gl-orb { position: absolute; border-radius: 999px; }
  .gl-orb.o1 { width: 52px; height: 52px; top: -8px; left: 10px; background: rgba(124, 106, 239, 0.42); }
  .gl-orb.o2 { width: 46px; height: 46px; bottom: -10px; right: 12px; background: rgba(56, 189, 248, 0.42); }
  .gl-pane {
    position: relative;
    width: 72%;
    padding: 9px 10px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.58);
    border: 1px solid rgba(255, 255, 255, 0.85);
    box-shadow: 0 6px 16px -6px rgba(31, 41, 55, 0.16);
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .gl-line { height: 4px; border-radius: 999px; background: rgba(31, 41, 55, 0.24); }
  .gl-line.l1 { width: 72%; }
  .gl-line.l2 { width: 46%; background: rgba(31, 41, 55, 0.14); }
  .gl-chip { width: 26px; height: 8px; border-radius: 999px; background: #7c6aef; margin-top: 2px; }

  /* 8. 墨印版画 */
  .art-woodcut {
    background: #f1ede4;
    padding: 8px;
  }
  .wc-frame {
    width: 100%;
    height: 100%;
    border: 2px solid #181818;
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 6px;
    gap: 6px;
  }
  .wc-hatch {
    background: repeating-linear-gradient(
      -45deg,
      #181818 0,
      #181818 2px,
      transparent 2px,
      transparent 5px
    );
    border: 1.5px solid #181818;
  }
  .wc-lines {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 2px;
  }
  .wc-lines span { height: 3.5px; background: #181818; width: 88%; }
  .wc-lines span.short { width: 54%; }
  .wc-seal {
    position: absolute;
    right: 6px;
    bottom: 6px;
    width: 14px;
    height: 14px;
    background: #c83228;
    border-radius: 2px;
  }

  /* 仅在精细指针设备启用 hover */
  @media (hover: hover) and (pointer: fine) {
    .surprise-btn:hover {
      filter: brightness(1.06);
      transform: translateY(-1px);
    }
    .surprise-btn:active:hover {
      transform: scale(0.97);
    }
    .filter-btn:hover {
      color: var(--_ink);
    }
    .card:hover {
      border-color: color-mix(in srgb, var(--_accent) 52%, var(--_line));
      transform: translateY(-2px);
    }
    .card:active:hover {
      transform: scale(0.97);
    }
    .hex-pill:hover {
      border-color: var(--_accent);
    }
  }

  /* 响应式窄屏（含 366px 移动端） */
  @media (max-width: 640px) {
    .shell {
      padding: 13px;
      gap: 11px;
    }
    .grid,
    :host([columns="compact"]) .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .kbd-hint {
      display: none;
    }
    .receipt {
      flex-direction: column;
      align-items: stretch;
      gap: 9px;
      padding: 10px 11px;
    }
    .receipt-palette {
      justify-content: flex-start;
    }
    .surprise-btn {
      height: 34px;
      padding: 0 12px;
      font-size: 12.5px;
    }
  }

  @media (max-width: 380px) {
    .shell {
      padding: 11px;
    }
    .filter-btn {
      padding: 6px 9px;
      font-size: 11.5px;
    }
    .hex-pill {
      padding: 3px 6px;
      font-size: 10.5px;
    }
  }

  /* 减弱动效 */
  :host([reduced-motion]) *,
  :host([reduced-motion]) *::before,
  :host([reduced-motion]) *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

class DpStyleGachaPicker extends HTMLElement {
  static get observedAttributes() {
    return ["value", "filter", "columns", "theme", "reduced-motion", "lang"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._controller = null;

    this._value = STYLES_DATA[0].id;
    this._filter = "all";
    this._lang = "zh";
    this._lastSource = "init";
    this._spinning = false;
    this._spinFocusId = null;
    this._landedId = null;

    this._spinTimer = 0;
    this._landTimer = 0;
    this._copyTimer = 0;
    this._copiedHex = null;
    this._focusRafId = 0;
    this._announceRafId = 0;
  }

  get value() {
    return this._value;
  }

  set value(v) {
    const next = String(v || "").trim();
    if (Object.hasOwn(STYLE_MAP, next)) {
      this.select(next, "api");
    }
  }

  get filter() {
    return this._filter;
  }

  set filter(v) {
    this.setFilter(v);
  }

  connectedCallback() {
    if (!this._built) {
      this._buildSkeleton();
      this._built = true;
    }
    this._syncAttributes();
    this._bindEvents();
    this._renderAll();
  }

  disconnectedCallback() {
    if (this._controller) {
      this._controller.abort();
      this._controller = null;
    }
    this._clearAllTimers();
    this._spinning = false;
    this._spinFocusId = null;
    this._landedId = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "value") {
      const candidate = String(newVal || "").trim();
      if (Object.hasOwn(STYLE_MAP, candidate) && candidate !== this._value) {
        this._value = candidate;
        this._lastSource = "api";
        if (this._built) this._renderAll();
      }
    } else if (name === "filter") {
      const next = Object.hasOwn(FILTER_MAP, newVal) ? newVal : "all";
      if (next !== this._filter) {
        this._cancelSpin();
        this._filter = next;
        if (this._built) this._renderAll();
      }
    } else if (name === "lang") {
      this._lang = newVal === "en" ? "en" : "zh";
      if (this._built) this._renderAll();
    }
  }

  _syncAttributes() {
    const attrVal = this.getAttribute("value");
    if (attrVal && Object.hasOwn(STYLE_MAP, attrVal)) {
      this._value = attrVal;
    }
    const attrFilter = this.getAttribute("filter");
    if (attrFilter && Object.hasOwn(FILTER_MAP, attrFilter)) {
      this._filter = attrFilter;
    }
    this._lang = this.getAttribute("lang") === "en" ? "en" : "zh";
  }

  _clearAllTimers() {
    if (this._spinTimer) {
      clearTimeout(this._spinTimer);
      this._spinTimer = 0;
    }
    if (this._landTimer) {
      clearTimeout(this._landTimer);
      this._landTimer = 0;
    }
    if (this._copyTimer) {
      clearTimeout(this._copyTimer);
      this._copyTimer = 0;
    }
    if (this._focusRafId) {
      cancelAnimationFrame(this._focusRafId);
      this._focusRafId = 0;
    }
    if (this._announceRafId) {
      cancelAnimationFrame(this._announceRafId);
      this._announceRafId = 0;
    }
  }

  _isReducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _visibleStyles() {
    if (this._filter === "all") return STYLES_DATA;
    return STYLES_DATA.filter((item) => item.tags.includes(this._filter));
  }

  _t(zh, en) {
    return this._lang === "en" ? en : zh;
  }

  _buildSkeleton() {
    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <section class="shell" part="shell">
        <header class="topbar">
          <div class="heading">
            <div class="title-row">
              <h2 class="title" id="heading-title"></h2>
              <span class="count-pill" id="count-pill"></span>
            </div>
            <p class="subtitle" id="heading-sub"></p>
          </div>
          <div class="actions">
            <button type="button" class="surprise-btn" id="surprise-btn" part="surprise-button">
              <svg class="spark-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 1.5L9.65 6.35L14.5 8L9.65 9.65L8 14.5L6.35 9.65L1.5 8L6.35 6.35L8 1.5Z" fill="currentColor"/>
              </svg>
              <span id="surprise-label"></span>
            </button>
          </div>
        </header>

        <div class="filter-row">
          <div class="filters" role="group" id="filter-group"></div>
          <span class="kbd-hint" id="kbd-hint"></span>
        </div>

        <div class="grid" role="radiogroup" id="card-grid" aria-labelledby="heading-title"></div>

        <div class="receipt" id="receipt" part="receipt">
          <div class="receipt-main">
            <div class="receipt-chip-bar" id="receipt-bar" aria-hidden="true"></div>
            <div class="receipt-copy">
              <div class="receipt-head">
                <span class="receipt-badge" id="receipt-badge"></span>
                <span class="receipt-name" id="receipt-name"></span>
                <span class="receipt-recipe" id="receipt-recipe"></span>
              </div>
              <p class="receipt-desc" id="receipt-desc"></p>
            </div>
          </div>
          <div class="receipt-palette" id="receipt-palette"></div>
        </div>

        <div class="sr-only" role="status" aria-live="polite" id="live-region"></div>
      </section>
    `;

    this.$title = this.shadowRoot.getElementById("heading-title");
    this.$count = this.shadowRoot.getElementById("count-pill");
    this.$sub = this.shadowRoot.getElementById("heading-sub");
    this.$surpriseBtn = this.shadowRoot.getElementById("surprise-btn");
    this.$surpriseLabel = this.shadowRoot.getElementById("surprise-label");
    this.$filterGroup = this.shadowRoot.getElementById("filter-group");
    this.$kbdHint = this.shadowRoot.getElementById("kbd-hint");
    this.$grid = this.shadowRoot.getElementById("card-grid");
    this.$receipt = this.shadowRoot.getElementById("receipt");
    this.$receiptBar = this.shadowRoot.getElementById("receipt-bar");
    this.$receiptBadge = this.shadowRoot.getElementById("receipt-badge");
    this.$receiptName = this.shadowRoot.getElementById("receipt-name");
    this.$receiptRecipe = this.shadowRoot.getElementById("receipt-recipe");
    this.$receiptDesc = this.shadowRoot.getElementById("receipt-desc");
    this.$receiptPalette = this.shadowRoot.getElementById("receipt-palette");
    this.$live = this.shadowRoot.getElementById("live-region");
  }

  _bindEvents() {
    if (this._controller) {
      this._controller.abort();
    }
    this._controller = new AbortController();
    const { signal } = this._controller;

    this.$surpriseBtn.addEventListener("click", () => {
      if (this._spinning) {
        this._finishSpinNow();
      } else {
        this.roll();
      }
    }, { signal });

    this.$filterGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      this.setFilter(btn.getAttribute("data-filter"));
    }, { signal });

    this.$grid.addEventListener("click", (e) => {
      const card = e.target.closest("button[data-style-id]");
      if (!card) return;
      const id = card.getAttribute("data-style-id");
      if (Object.hasOwn(STYLE_MAP, id)) {
        this._cancelSpin();
        this.select(id, "click");
      }
    }, { signal });

    this.$grid.addEventListener("keydown", (e) => {
      this._handleGridKeydown(e);
    }, { signal });

    this.$receiptPalette.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-hex]");
      if (!btn) return;
      const hex = btn.getAttribute("data-hex");
      if (hex) this._copyHex(hex);
    }, { signal });

    this.shadowRoot.addEventListener("keydown", (e) => {
      if ((e.key === "r" || e.key === "R") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (this._spinning) this._finishSpinNow();
        else this.roll();
      }
    }, { signal });
  }

  _handleGridKeydown(e) {
    const cards = [...this.$grid.querySelectorAll("button[data-style-id]")];
    if (!cards.length) return;
    const currentIndex = cards.indexOf(this.shadowRoot.activeElement);
    if (currentIndex === -1) return;

    const cols = this._computeGridCols(cards);
    let nextIndex = -1;

    switch (e.key) {
      case "ArrowRight":
        nextIndex = (currentIndex + 1) % cards.length;
        break;
      case "ArrowLeft":
        nextIndex = (currentIndex - 1 + cards.length) % cards.length;
        break;
      case "ArrowDown":
        nextIndex = Math.min(cards.length - 1, currentIndex + cols);
        break;
      case "ArrowUp":
        nextIndex = Math.max(0, currentIndex - cols);
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = cards.length - 1;
        break;
      case " ":
      case "Enter": {
        e.preventDefault();
        const id = cards[currentIndex].getAttribute("data-style-id");
        if (Object.hasOwn(STYLE_MAP, id)) {
          this._cancelSpin();
          this.select(id, "keyboard");
        }
        return;
      }
      default:
        return;
    }

    if (nextIndex !== -1 && nextIndex !== currentIndex) {
      e.preventDefault();
      this._cancelSpin();
      const targetCard = cards[nextIndex];
      const id = targetCard.getAttribute("data-style-id");
      if (Object.hasOwn(STYLE_MAP, id)) {
        this.select(id, "keyboard");
        if (this._focusRafId) {
          cancelAnimationFrame(this._focusRafId);
          this._focusRafId = 0;
        }
        this._focusRafId = requestAnimationFrame(() => {
          this._focusRafId = 0;
          if (!this.isConnected) return;
          const el = this.$grid.querySelector(`button[data-style-id="${id}"]`);
          if (el) el.focus();
        });
      }
    }
  }

  _computeGridCols(cards) {
    if (cards.length < 2) return 1;
    const top0 = Math.round(cards[0].getBoundingClientRect().top);
    let count = 1;
    for (let i = 1; i < cards.length; i++) {
      if (Math.round(cards[i].getBoundingClientRect().top) === top0) count++;
      else break;
    }
    return Math.max(1, count);
  }

  setFilter(category) {
    const next = Object.hasOwn(FILTER_MAP, category) ? category : "all";
    if (next === this._filter) return;
    this._cancelSpin();
    this._filter = next;
    if (this.getAttribute("filter") !== next) {
      this.setAttribute("filter", next);
    }
    this._renderAll();
    const visible = this._visibleStyles();
    this.dispatchEvent(new CustomEvent("dp-filter", {
      bubbles: true,
      composed: true,
      detail: { filter: next, count: visible.length },
    }));
    const label = this._lang === "en" ? FILTER_MAP[next].en : FILTER_MAP[next].zh;
    this._announce(this._t(
      `已筛选「${label}」，共 ${visible.length} 套风格`,
      `Filtered ${label}, ${visible.length} styles`
    ));
  }

  select(id, source = "api") {
    if (!Object.hasOwn(STYLE_MAP, id)) return;
    this._value = id;
    this._lastSource = source;
    if (this.getAttribute("value") !== id) {
      this.setAttribute("value", id);
    }

    if (source === "gacha") {
      this._landedId = id;
      if (this._landTimer) clearTimeout(this._landTimer);
      this._landTimer = setTimeout(() => {
        this._landTimer = 0;
        this._landedId = null;
        this._syncCardStates();
      }, 420);
    }

    this._renderAll();
    const item = STYLE_MAP[id];
    const displayName = this._lang === "en" ? item.enName : item.name;
    if (source === "gacha") {
      this._announce(this._t(`惊喜抽中：${displayName}`, `Surprise picked: ${displayName}`));
    } else if (source === "click" || source === "keyboard") {
      this._announce(this._t(`已选择风格：${displayName}`, `Selected style: ${displayName}`));
    }

    this.dispatchEvent(new CustomEvent("dp-select", {
      bubbles: true,
      composed: true,
      detail: {
        id: item.id,
        name: item.name,
        enName: item.enName,
        tags: [...item.tags],
        palette: [...item.palette],
        recipe: item.recipe,
        source,
      },
    }));
  }

  roll() {
    this._cancelSpin();
    const pool = this._visibleStyles();
    if (!pool.length) return;

    // 优先避开当前已选，让每次「惊喜一下」都有新鲜感
    const candidates = pool.length > 1
      ? pool.filter((s) => s.id !== this._value)
      : pool;
    const target = candidates[Math.floor(Math.random() * candidates.length)];

    if (this._isReducedMotion() || pool.length === 1) {
      this.select(target.id, "gacha");
      return;
    }

    // 构建 14~17 步轮跳路径，相邻两步绝不重复，最后一步精准落到 target
    const totalSteps = 14 + Math.floor(Math.random() * 4);
    const path = [];
    let cursorIdx = Math.max(0, pool.findIndex((s) => s.id === this._value));
    for (let i = 0; i < totalSteps - 1; i++) {
      // 混合顺序扫过与轻随机跨步，节奏更有抽卡感
      const stride = pool.length > 3 ? (1 + (i % 3 === 0 ? 1 : 0)) : 1;
      cursorIdx = (cursorIdx + stride) % pool.length;
      if (i === totalSteps - 2 && pool[cursorIdx].id === target.id && pool.length > 1) {
        cursorIdx = (cursorIdx + 1) % pool.length;
      }
      path.push(pool[cursorIdx].id);
    }
    path.push(target.id);

    this._spinning = true;
    this._pendingTargetId = target.id;
    this._spinPath = path;
    this._spinIndex = 0;
    this._syncTopAndSpinState();
    this._stepSpin();
  }

  surprise() {
    this.roll();
  }

  _stepSpin() {
    if (!this._spinning || !this._spinPath) return;
    const idx = this._spinIndex;
    const total = this._spinPath.length;
    const currentId = this._spinPath[idx];
    this._spinFocusId = currentId;
    this._syncCardStates();

    if (idx >= total - 1) {
      this._spinning = false;
      this._spinFocusId = null;
      this._pendingTargetId = null;
      this._spinPath = null;
      this._spinTimer = 0;
      this.select(currentId, "gacha");
      return;
    }

    // 非线性缓出间隔：46ms 快速起跳 -> 310ms 减速停格
    const progress = idx / Math.max(1, total - 1);
    const delay = Math.round(46 + Math.pow(progress, 2.35) * 265);
    this._spinIndex = idx + 1;
    this._spinTimer = setTimeout(() => {
      this._spinTimer = 0;
      this._stepSpin();
    }, delay);
  }

  _finishSpinNow() {
    if (!this._spinning) return;
    const targetId = this._pendingTargetId || this._spinFocusId || this._value;
    this._cancelSpin();
    if (Object.hasOwn(STYLE_MAP, targetId)) {
      this.select(targetId, "gacha");
    }
  }

  _cancelSpin() {
    if (this._spinTimer) {
      clearTimeout(this._spinTimer);
      this._spinTimer = 0;
    }
    this._spinning = false;
    this._spinFocusId = null;
    this._pendingTargetId = null;
    this._spinPath = null;
    if (this._built) {
      this._syncTopAndSpinState();
      this._syncCardStates();
    }
  }

  _copyHex(hex) {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    this._copiedHex = hex;
    this._renderReceipt();
    this._announce(this._t(`已复制色值 ${hex}`, `Copied ${hex}`));
    if (this._copyTimer) clearTimeout(this._copyTimer);
    this._copyTimer = setTimeout(() => {
      this._copyTimer = 0;
      this._copiedHex = null;
      if (this._built) this._renderReceipt();
    }, 1200);
  }

  _announce(text) {
    if (!this.$live) return;
    if (this._announceRafId) {
      cancelAnimationFrame(this._announceRafId);
      this._announceRafId = 0;
    }
    this.$live.textContent = "";
    this._announceRafId = requestAnimationFrame(() => {
      this._announceRafId = 0;
      if (!this.isConnected || !this.$live) return;
      this.$live.textContent = text;
    });
  }

  _renderAll() {
    const visible = this._visibleStyles();
    this.$title.textContent = this._t("视觉风格抽卡", "Visual Style Gacha");
    this.$count.textContent = `${visible.length}/${STYLES_DATA.length}`;
    this.$sub.textContent = this._t(
      "点选预设风格，或让随机游标帮你挑一套灵感配色",
      "Pick a visual direction directly or roll for a surprise palette"
    );
    this.$kbdHint.innerHTML = this._lang === "en"
      ? `<kbd>←</kbd><kbd>→</kbd> navigate · <kbd>R</kbd> roll`
      : `<kbd>←</kbd><kbd>→</kbd> 选卡 · <kbd>R</kbd> 抽一张`;

    this._renderFilters();
    this._renderGrid(visible);
    this._syncTopAndSpinState();
    this._renderReceipt();
  }

  _syncTopAndSpinState() {
    if (!this.$surpriseBtn) return;
    this.$surpriseBtn.setAttribute("data-spinning", String(this._spinning));
    this.$surpriseBtn.setAttribute("aria-busy", String(this._spinning));
    this.$surpriseLabel.textContent = this._spinning
      ? this._t("抽选中…", "Rolling…")
      : this._t("惊喜一下", "Surprise me");
    if (this.$grid) {
      this.$grid.setAttribute("data-spinning", String(this._spinning));
    }
  }

  _renderFilters() {
    this.$filterGroup.setAttribute("aria-label", this._t("按视觉气质筛选", "Filter by mood"));
    const html = FILTERS.map((f) => {
      const pressed = f.id === this._filter;
      const label = this._lang === "en" ? f.en : f.zh;
      return `<button type="button" class="filter-btn" data-filter="${f.id}" aria-pressed="${pressed}">${escapeHtml(label)}</button>`;
    }).join("");
    this.$filterGroup.innerHTML = html;
  }

  _renderGrid(visible) {
    const hasSelectedInVisible = visible.some((s) => s.id === this._value);
    const html = visible.map((item, idx) => {
      const selected = item.id === this._value;
      const tabIndex = selected || (!hasSelectedInVisible && idx === 0) ? 0 : -1;
      const name = this._lang === "en" ? item.enName : item.name;
      const tag = this._lang === "en" ? item.enTagline : item.tagline;
      const dots = item.palette
        .map((c) => `<span class="swatch-dot" style="background:${c}"></span>`)
        .join("");

      return `
        <button
          type="button"
          class="card"
          role="radio"
          data-style-id="${item.id}"
          aria-checked="${selected}"
          tabindex="${tabIndex}"
          data-spin-focus="${this._spinFocusId === item.id}"
          data-landed="${this._landedId === item.id}"
        >
          <div class="preview-wrap" data-dp-clip-ok="1">
            ${renderMiniArtwork(item.id)}
            <span class="check-badge" aria-hidden="true">
              <svg viewBox="0 0 12 12" width="11" height="11" fill="none">
                <path d="M2.4 6.2L4.9 8.7L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
          </div>
          <div class="meta">
            <div class="meta-top">
              <span class="card-name">${escapeHtml(name)}</span>
              <span class="swatches" aria-hidden="true">${dots}</span>
            </div>
            <span class="card-tag">${escapeHtml(tag)}</span>
          </div>
        </button>
      `;
    }).join("");

    this.$grid.innerHTML = html;
  }

  _syncCardStates() {
    if (!this.$grid) return;
    this.$grid.setAttribute("data-spinning", String(this._spinning));
    const cards = this.$grid.querySelectorAll("button[data-style-id]");
    for (const card of cards) {
      const id = card.getAttribute("data-style-id");
      card.setAttribute("data-spin-focus", String(this._spinFocusId === id));
      card.setAttribute("data-landed", String(this._landedId === id));
    }
  }

  _renderReceipt() {
    const item = Object.hasOwn(STYLE_MAP, this._value) ? STYLE_MAP[this._value] : STYLES_DATA[0];
    const isGacha = this._lastSource === "gacha";
    this.$receipt.setAttribute("data-highlight", isGacha ? "gacha" : "steady");

    this.$receiptBar.innerHTML = item.palette
      .map((c) => `<span style="background:${c}"></span>`)
      .join("");

    this.$receiptBadge.textContent = isGacha
      ? this._t("惊喜抽中", "Rolled")
      : this._t("已选风格", "Selected");
    this.$receiptName.textContent = this._lang === "en" ? item.enName : item.name;
    this.$receiptRecipe.textContent = this._lang === "en" ? item.enRecipe : item.recipe;
    this.$receiptDesc.textContent = this._lang === "en" ? item.enSummary : item.summary;

    this.$receiptPalette.innerHTML = item.palette.map((hex) => {
      const copied = this._copiedHex === hex;
      const text = copied ? this._t("已复制", "Copied") : hex;
      return `
        <button type="button" class="hex-pill" data-hex="${hex}" title="${escapeHtml(this._t("点击复制色值", "Click to copy hex"))}">
          <span class="hex-dot" style="background:${hex}"></span>
          <span>${escapeHtml(text)}</span>
        </button>`;
    }).join("");
  }
}

if (!customElements.get("dp-style-gacha-picker")) {
  customElements.define("dp-style-gacha-picker", DpStyleGachaPicker);
}

export { DpStyleGachaPicker, STYLES_DATA };
