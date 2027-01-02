/**
 * <dp-cascade-menu> — 级联菜单（安全三角区 + 三段延时防抖 + 贴边翻转 + 完整键盘导航）
 *
 * 设计机制参考：Vibe Design Tips #002 (@Kubai087, https://vibedesign.tips/002-cascade-menu/)
 * 实现：完全原创零依赖原生 Web Component（ES Module + Shadow DOM + Popover Top Layer + CSS Anchor Positioning 回退）。
 */

export const CASCADE_TIMINGS = Object.freeze({
  OPEN_DELAY_MS: 220,
  SAFE_ZONE_RECHECK_MS: 80,
  SAFE_ZONE_MAX_WAIT_MS: 1200,
  CLOSE_DELAY_MS: 360,
  DRAG_OPEN_DELAY_MS: 420,
  SUBMENU_OPACITY_MS: 170,
  SUBMENU_TRANSFORM_MS: 360,
  FOLDER_MORPH_MS: 460,
  THEME_FADE_MS: 500,
});

/**
 * 计算二维向量叉积符号，用于判断点 p 位于有向边 (p2 -> p3) 的哪一侧。
 * @param {{x:number, y:number}} p1
 * @param {{x:number, y:number}} p2
 * @param {{x:number, y:number}} p3
 */
export function crossSign(p1, p2, p3) {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

/**
 * 纯函数：通过三条边叉积同号判定点 p 是否落在三角形 (a, b, c) 内部或边上。
 * @param {{x:number, y:number}} p
 * @param {{x:number, y:number}} a
 * @param {{x:number, y:number}} b
 * @param {{x:number, y:number}} c
 */
export function pointInTriangle(p, a, b, c) {
  if (!p || !a || !b || !c) return false;
  // 退化三角形保护：若三点几乎共线或顶点重合，不误判为大面积保护区
  const area2 = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  if (area2 < 1) return false;
  const d1 = crossSign(p, a, b);
  const d2 = crossSign(p, b, c);
  const d3 = crossSign(p, c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/**
 * 计算父级菜单靠近子菜单一侧的安全带宽度：min(90, max(56, 43% * width))。
 * @param {number} parentWidth
 */
export function computeSafeBandWidth(parentWidth) {
  return Math.min(90, Math.max(56, parentWidth * 0.43));
}

/**
 * 根据前一帧指针位置、父级与子菜单矩形及展开方向，构建安全三角区几何信息。
 * @param {{
 *   apex: {x:number, y:number},
 *   parentRect: {left:number, right:number, top:number, bottom:number, width:number, height:number},
 *   submenuRect: {left:number, right:number, top:number, bottom:number, width:number, height:number},
 *   side: "right" | "left"
 * }} params
 */
export function buildSafeTriangle({ apex, parentRect, submenuRect, side }) {
  const bandWidth = computeSafeBandWidth(parentRect.width);
  const nearX = side === "left" ? submenuRect.right : submenuRect.left;
  const topCorner = { x: nearX, y: submenuRect.top };
  const bottomCorner = { x: nearX, y: submenuRect.bottom };
  const bandStart = side === "left" ? parentRect.left : parentRect.right - bandWidth;
  const bandEnd = side === "left" ? parentRect.left + bandWidth : parentRect.right;
  return {
    apex,
    topCorner,
    bottomCorner,
    side,
    bandWidth,
    bandStart,
    bandEnd,
  };
}

/**
 * 判断指针是否处于安全三角区内，且在父级菜单靠近子菜单的活跃安全带（或衔接缝隙）中。
 * @param {{x:number, y:number}} point
 * @param {ReturnType<typeof buildSafeTriangle>} zone
 * @param {{left:number, right:number, top:number, bottom:number}} parentRect
 */
export function isPointerInSafeZone(point, zone, parentRect) {
  if (!point || !zone || !parentRect) return false;
  if (!pointInTriangle(point, zone.apex, zone.topCorner, zone.bottomCorner)) {
    return false;
  }
  const inParentY = point.y >= parentRect.top - 4 && point.y <= parentRect.bottom + 4;
  if (zone.side === "right") {
    const inBand = point.x >= zone.bandStart && point.x <= zone.topCorner.x + 2;
    return inBand && (inParentY || point.x > parentRect.right - 2);
  }
  const inBand = point.x <= zone.bandEnd && point.x >= zone.topCorner.x - 2;
  return inBand && (inParentY || point.x < parentRect.left + 2);
}

/**
 * 判断点是否在矩形内（带可选外扩容差）。
 */
function pointInRect(p, rect, pad = 0) {
  if (!p || !rect) return false;
  return (
    p.x >= rect.left - pad &&
    p.x <= rect.right + pad &&
    p.y >= rect.top - pad &&
    p.y <= rect.bottom + pad
  );
}

const DEFAULT_ITEMS = [
  { id: "new-canvas", label: "新建画板", icon: "plus" },
  {
    id: "layout",
    label: "版面布局",
    icon: "folder",
    children: [
      {
        id: "grid-presets",
        label: "网格与列宽",
        icon: "folder",
        children: [
          { id: "grid-12", label: "12 列响应式", icon: "grid" },
          { id: "grid-8pt", label: "8pt 基线网格", icon: "grid" },
          { id: "grid-golden", label: "黄金比例栏", icon: "columns" },
        ],
      },
      {
        id: "auto-flow",
        label: "自动排版",
        icon: "folder",
        children: [
          { id: "flow-row", label: "横向分布", icon: "arrows-h" },
          { id: "flow-col", label: "纵向流式", icon: "arrows-v" },
          { id: "flow-scale", label: "等比缩放", icon: "maximize" },
        ],
      },
      { id: "guides", label: "参考线管理", icon: "ruler" },
      { id: "safe-margin", label: "安全边距预设", icon: "frame" },
    ],
  },
  {
    id: "visual-tokens",
    label: "色彩与字体",
    icon: "folder",
    children: [
      {
        id: "color-scales",
        label: "色彩变量组",
        icon: "folder",
        children: [
          { id: "scale-neutral", label: "中性灰阶", icon: "swatch" },
          { id: "scale-brand", label: "品牌强调色", icon: "swatch" },
          { id: "scale-status", label: "状态语义色", icon: "swatch" },
        ],
      },
      { id: "type-scale", label: "字阶规范", icon: "type" },
      { id: "contrast-audit", label: "对比度核查", icon: "eye" },
      { id: "dark-map", label: "深色映射表", icon: "moon" },
    ],
  },
  {
    id: "export-pack",
    label: "导出交付",
    icon: "folder",
    children: [
      {
        id: "raster-slice",
        label: "位图切片",
        icon: "folder",
        children: [
          { id: "exp-png2x", label: "PNG 2× 视网膜", icon: "image" },
          { id: "exp-webp", label: "WebP 轻量压缩", icon: "image" },
          { id: "exp-avif", label: "AVIF 现代格式", icon: "image" },
        ],
      },
      { id: "exp-svg", label: "矢量源码 SVG", icon: "code" },
      { id: "exp-specs", label: "切图标注包", icon: "layers" },
      { id: "exp-pdf", label: "印刷 PDF/X", icon: "download" },
    ],
  },
  { id: "snapshot", label: "版本快照", icon: "history" },
  { id: "shortcuts", label: "快捷键清单", icon: "keyboard" },
];

const ICON_PATHS = {
  plus: '<path d="M9 3.75v10.5M3.75 9h10.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  grid: '<rect x="2.75" y="2.75" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4"/><rect x="10.25" y="2.75" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4"/><rect x="2.75" y="10.25" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4"/><rect x="10.25" y="10.25" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4"/>',
  columns: '<rect x="2.75" y="3" width="12.5" height="12" rx="1.8" stroke="currentColor" stroke-width="1.4"/><path d="M7.25 3v12M11.75 3v12" stroke="currentColor" stroke-width="1.3"/>',
  "arrows-h": '<path d="M3.5 9h11M6 6.25 3.25 9 6 11.75M12 6.25 14.75 9 12 11.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  "arrows-v": '<path d="M9 3.5v11M6.25 6 9 3.25 11.75 6M6.25 12 9 14.75 11.75 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  maximize: '<path d="M6.5 3.25H3.25V6.5M11.5 3.25h3.25V6.5M6.5 14.75H3.25V11.5M11.5 14.75h3.25V11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  ruler: '<rect x="2.5" y="6" width="13" height="6" rx="1.4" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 6v2.2M8.5 6v3M11.5 6v2.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
  frame: '<path d="M5.25 2.5v13M12.75 2.5v13M2.5 5.25h13M2.5 12.75h13" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  swatch: '<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="2.1" fill="currentColor"/>',
  type: '<path d="M4 4.25h10M9 4.25v9.75M6.75 14h4.5" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>',
  eye: '<path d="M2.25 9s2.5-4.5 6.75-4.5S15.75 9 15.75 9s-2.5 4.5-6.75 4.5S2.25 9 2.25 9Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><circle cx="9" cy="9" r="2" stroke="currentColor" stroke-width="1.45"/>',
  moon: '<path d="M13.8 10.9A5.4 5.4 0 0 1 7.1 4.2a5.5 5.5 0 1 0 6.7 6.7Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',
  image: '<rect x="2.75" y="3.25" width="12.5" height="11.5" rx="1.8" stroke="currentColor" stroke-width="1.4"/><circle cx="6.5" cy="6.75" r="1.15" fill="currentColor"/><path d="m3.5 13 3.4-3.2 2.4 2.2 2.1-1.9 3.1 2.9" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>',
  code: '<path d="M6.25 5.5 2.75 9l3.5 3.5M11.75 5.5 15.25 9l-3.5 3.5M10 4l-2 10" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',
  layers: '<path d="M9 2.8 15.2 6 9 9.2 2.8 6 9 2.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="m2.8 9.2 6.2 3.2 6.2-3.2M2.8 12.2l6.2 3.2 6.2-3.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  download: '<path d="M9 3.25v7.75M6 8.25 9 11.25l3-3M3.25 13.75h11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  history: '<path d="M3.5 9a5.5 5.5 0 1 0 1.4-3.7L3 7.2M3 3.8v3.4h3.4M9 6.2v3l2.1 1.2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',
  keyboard: '<rect x="2.25" y="4.5" width="13.5" height="9" rx="1.8" stroke="currentColor" stroke-width="1.4"/><path d="M5.25 7.5h1M8.5 7.5h1M11.75 7.5h1M6 10.5h6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  dot: '<circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.5"/>',
};

function renderItemIcon(item, isFolder) {
  if (isFolder) {
    return `
      <svg class="icon icon-folder" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path class="folder-back" d="M2.4 5.1c0-.94.76-1.7 1.7-1.7h2.7c.44 0 .86.18 1.16.5l.88.92c.2.21.48.33.77.33h4.29c.94 0 1.7.76 1.7 1.7v5.75c0 .94-.76 1.7-1.7 1.7H4.1c-.94 0-1.7-.76-1.7-1.7V5.1Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
        <path class="folder-flap" d="M2.4 7.65c0-.66.54-1.2 1.2-1.2h10.8c.66 0 1.2.54 1.2 1.2v5.15c0 .83-.67 1.5-1.5 1.5H3.9c-.83 0-1.5-.67-1.5-1.5V7.65Z" fill="var(--cm-folder-fill)" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
      </svg>
    `;
  }
  const key = typeof item.icon === "string" && Object.hasOwn(ICON_PATHS, item.icon) ? item.icon : "dot";
  return `<svg class="icon" viewBox="0 0 18 18" fill="none" aria-hidden="true">${ICON_PATHS[key]}</svg>`;
}

const CHEVRON_SVG = `<svg class="chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6.25 4.25 10 8l-3.75 3.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const TRIGGER_ICON_SVG = `<svg class="trigger-icon" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M3.25 5.25h11.5M3.25 9h7.5M3.25 12.75h11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="m12.5 7.2 2.25 1.8-2.25 1.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const STYLES = `
:host {
  --cm-surface: var(--dp-surface, rgba(255, 255, 255, 0.96));
  --cm-surface-subtle: var(--dp-surface-subtle, rgba(15, 23, 42, 0.07));
  --cm-ink: var(--dp-ink, #263140);
  --cm-muted: var(--dp-muted, #7a8491);
  --cm-accent: var(--dp-accent, #2563eb);
  --cm-accent-soft: color-mix(in srgb, var(--cm-accent) 14%, transparent);
  --cm-line: var(--dp-line, rgba(0, 0, 0, 0.14));
  --cm-radius: var(--dp-radius, 12px);
  --cm-font: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --cm-chevron: #94a3b8;
  --cm-folder-fill: var(--cm-surface);
  --cm-shadow: 0 18px 34px rgba(15, 23, 42, 0.12), 0 2px 4px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.74);
  --cm-trigger-shadow: 0 1px 2px rgba(15, 23, 42, 0.06), 0 4px 12px -4px rgba(15, 23, 42, 0.1);
  --cm-ease-spring: cubic-bezier(0.2, 1.45, 0.35, 1);
  --cm-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --cm-theme-ms: 500ms;

  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--cm-font);
  color: var(--cm-ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --cm-surface: var(--dp-surface, rgba(34, 34, 34, 0.96));
  --cm-surface-subtle: var(--dp-surface-subtle, rgba(255, 255, 255, 0.08));
  --cm-ink: var(--dp-ink, #e4e4e4);
  --cm-muted: var(--dp-muted, #9a9a9a);
  --cm-accent: var(--dp-accent, #60a5fa);
  --cm-accent-soft: color-mix(in srgb, var(--cm-accent) 20%, transparent);
  --cm-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --cm-chevron: #8a8a8a;
  --cm-folder-fill: #292929;
  --cm-shadow: 0 18px 34px rgba(0, 0, 0, 0.42), 0 2px 4px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --cm-trigger-shadow: 0 1px 2px rgba(0, 0, 0, 0.28), 0 6px 16px -4px rgba(0, 0, 0, 0.45);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.anchor-wrap {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  max-width: 100%;
}

.trigger {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  max-width: 100%;
  padding: 0 12px;
  border-radius: var(--cm-radius);
  border: 1px solid var(--cm-line);
  background-color: var(--cm-surface);
  color: var(--cm-ink);
  font-family: var(--cm-font);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.005em;
  cursor: pointer;
  user-select: none;
  box-shadow: var(--cm-trigger-shadow);
  anchor-name: --cascade-anchor;
  transition:
    background-color var(--cm-theme-ms) ease-out,
    color var(--cm-theme-ms) ease-out,
    border-color var(--cm-theme-ms) ease-out,
    box-shadow var(--cm-theme-ms) ease-out,
    transform 140ms var(--cm-ease-out);
}

.trigger[aria-expanded="true"] {
  border-color: var(--cm-accent);
  box-shadow: 0 0 0 3px var(--cm-accent-soft), var(--cm-trigger-shadow);
}

.trigger:active {
  transform: scale(0.97);
}

.trigger:focus-visible {
  outline: 2px solid var(--cm-accent);
  outline-offset: 2px;
}

.trigger-icon {
  width: 16px;
  height: 16px;
  flex: none;
  color: var(--cm-accent);
}

.trigger-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.trigger-caret {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--cm-muted);
  transition: transform 220ms var(--cm-ease-out), color var(--cm-theme-ms) ease-out;
}

.trigger[aria-expanded="true"] .trigger-caret {
  transform: rotate(180deg);
  color: var(--cm-accent);
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  max-width: 100%;
  padding: 0 10px;
  border-radius: calc(var(--cm-radius) - 2px);
  border: 1px solid var(--cm-line);
  background-color: var(--cm-surface-subtle);
  color: var(--cm-muted);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition:
    background-color var(--cm-theme-ms) ease-out,
    color var(--cm-theme-ms) ease-out,
    border-color var(--cm-theme-ms) ease-out;
}

.status-chip[hidden] {
  display: none;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background-color: var(--cm-accent);
  flex: none;
}

.status-text {
  color: var(--cm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (hover: hover) and (pointer: fine) {
  .trigger:hover {
    background-color: var(--cm-surface-subtle);
  }
}

/* ---------- 菜单浮层（Top Layer Popover） ---------- */

.level {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: 6px;
  width: max-content;
  min-width: min(210px, calc(100vw - 16px));
  max-width: min(260px, calc(100vw - 16px));
  max-height: min(420px, calc(100vh - 24px));
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  border-radius: var(--cm-radius);
  border: 1px solid var(--cm-line);
  background-color: var(--cm-surface);
  color: var(--cm-ink);
  font-family: var(--cm-font);
  box-shadow: var(--cm-shadow);
  backdrop-filter: blur(18px) saturate(135%);
  -webkit-backdrop-filter: blur(18px) saturate(135%);
  outline: none;
  opacity: 0;
  transform: translateX(-8px) scale(0.88, 0.98);
  transform-origin: left center;
  transition:
    opacity 170ms var(--cm-ease-out),
    transform 360ms var(--cm-ease-spring),
    background-color var(--cm-theme-ms) ease-out,
    color var(--cm-theme-ms) ease-out,
    border-color var(--cm-theme-ms) ease-out,
    box-shadow var(--cm-theme-ms) ease-out,
    display 170ms allow-discrete,
    overlay 170ms allow-discrete;
}

.level[data-depth="0"] {
  transform-origin: top left;
  transform: translateY(-6px) scale(0.96, 0.86);
}

.level[data-side="left"] {
  transform-origin: right center;
  transform: translateX(8px) scale(0.88, 0.98);
}

.level:popover-open {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1, 1);
}

@starting-style {
  .level:popover-open {
    opacity: 0;
    transform: translateX(-8px) scale(0.88, 0.98);
  }
  .level[data-depth="0"]:popover-open {
    opacity: 0;
    transform: translateY(-6px) scale(0.96, 0.86);
  }
  .level[data-side="left"]:popover-open {
    opacity: 0;
    transform: translateX(8px) scale(0.88, 0.98);
  }
}

/* CSS Anchor Positioning（在支持浏览器下优先使用，不支持或窄屏越界时由 JS 精确钳制） */
@supports (anchor-name: --a) and (position-try-fallbacks: flip-inline) {
  .level[data-css-anchor="1"][data-depth="0"] {
    position-anchor: --cascade-anchor;
    top: calc(anchor(bottom) + 6px);
    left: anchor(left);
    position-try-fallbacks: flip-inline, flip-block;
  }

  .level[data-css-anchor="1"][data-depth="1"] {
    position-anchor: --cascade-0;
    left: calc(anchor(right) - 8px);
    top: calc(anchor(top) - 27px);
    position-try-fallbacks: flip-inline;
  }

  .level[data-css-anchor="1"][data-depth="2"] {
    position-anchor: --cascade-1;
    left: calc(anchor(right) - 8px);
    top: calc(anchor(top) - 27px);
    position-try-fallbacks: flip-inline;
  }

  .level[data-css-anchor="1"][data-depth="3"] {
    position-anchor: --cascade-2;
    left: calc(anchor(right) - 8px);
    top: calc(anchor(top) - 27px);
    position-try-fallbacks: flip-inline;
  }
}

.level-title {
  padding: 4px 8px 2px;
  font-size: 11px;
  font-weight: 600;
  line-height: 15px;
  color: var(--cm-muted);
  letter-spacing: 0.02em;
  user-select: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 2px;
}

/* 行高亮完全由组件状态属性驱动，禁用 CSS :hover 以保证安全三角区防误切 */
.row {
  appearance: none;
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: max(6px, calc(var(--cm-radius) - 4px));
  background-color: transparent;
  color: var(--cm-ink);
  font-family: var(--cm-font);
  font-size: 14px;
  font-weight: 500;
  line-height: 1;
  text-align: left;
  cursor: pointer;
  user-select: none;
  outline: none;
  transition:
    background-color 140ms var(--cm-ease-out),
    color var(--cm-theme-ms) ease-out,
    box-shadow 140ms var(--cm-ease-out);
}

.row[data-state="hovered"],
.row[data-state="active"] {
  background-color: var(--cm-surface-subtle);
}

.row[data-state="active"] {
  color: var(--cm-ink);
}

.row[data-drag-target="true"] {
  background-color: var(--cm-accent-soft);
  box-shadow: inset 0 0 0 1px var(--cm-accent);
}

.row[data-state="skipped"][data-debug="true"] {
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cm-accent) 45%, transparent);
}

.row:focus-visible {
  box-shadow: inset 0 0 0 1.5px var(--cm-accent);
}

.icon {
  width: 18px;
  height: 18px;
  flex: none;
  color: var(--cm-muted);
  transition: color 200ms var(--cm-ease-out);
}

.row[data-state="hovered"] .icon,
.row[data-state="active"] .icon,
.row[data-drag-target="true"] .icon {
  color: var(--cm-ink);
}

/* 文件夹闭合 -> 打开平滑形变（460ms cubic-bezier(0.22, 1, 0.36, 1)） */
.icon-folder {
  overflow: visible;
}

.icon-folder .folder-flap {
  transform-box: fill-box;
  transform-origin: center bottom;
  transition:
    transform 460ms var(--cm-ease-out),
    fill var(--cm-theme-ms) ease-out;
}

.icon-folder .folder-back {
  transition: transform 460ms var(--cm-ease-out);
}

.row[aria-expanded="true"] .icon-folder .folder-flap {
  transform: perspective(48px) rotateX(-34deg) translateY(0.8px) scaleX(1.06);
}

.row[aria-expanded="true"] .icon-folder .folder-back {
  transform: translateY(-0.6px);
}

.row[aria-expanded="true"] .icon-folder {
  color: var(--cm-accent);
}

.row-label {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chevron {
  width: 16px;
  height: 16px;
  flex: none;
  color: var(--cm-chevron);
  transition:
    transform 240ms var(--cm-ease-out),
    color 200ms var(--cm-ease-out);
}

.row[aria-expanded="true"] .chevron {
  color: var(--cm-accent);
  transform: translateX(1.5px);
}

/* ---------- 安全三角区调试叠层（Top Layer, 默认关闭） ---------- */

.debug-layer {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  pointer-events: none;
  overflow: visible;
}

.debug-svg {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: visible;
  pointer-events: none;
}

.debug-band {
  fill: rgba(37, 99, 235, 0.06);
  stroke: rgba(37, 99, 235, 0.34);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.debug-tri {
  fill: rgba(37, 99, 235, 0.16);
  stroke: rgba(37, 99, 235, 0.85);
  stroke-width: 1.5;
  stroke-dasharray: 5 4;
}

.debug-apex {
  fill: #2563eb;
  stroke: #ffffff;
  stroke-width: 1.5;
}

.debug-hud {
  position: fixed;
  left: 12px;
  bottom: 12px;
  max-width: calc(100vw - 24px);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 9px;
  border: 1px solid rgba(37, 99, 235, 0.35);
  background-color: var(--cm-surface);
  color: var(--cm-ink);
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.debug-hud[hidden] {
  display: none;
}

.debug-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background-color: var(--cm-accent);
  flex: none;
}

.debug-timer {
  color: var(--cm-accent);
  font-weight: 600;
}

/* ---------- 减弱动效适配 ---------- */

@media (prefers-reduced-motion: reduce) {
  .level,
  .level[data-depth="0"],
  .level[data-side="left"],
  .row,
  .trigger,
  .trigger-caret,
  .icon,
  .icon-folder .folder-flap,
  .icon-folder .folder-back,
  .chevron,
  .status-chip {
    transition-duration: 0.01ms !important;
  }
  .level,
  .level[data-depth="0"],
  .level[data-side="left"] {
    transform: none !important;
  }
}

:host([reduced-motion]) .level,
:host([reduced-motion]) .level[data-depth="0"],
:host([reduced-motion]) .level[data-side="left"],
:host([reduced-motion]) .row,
:host([reduced-motion]) .trigger,
:host([reduced-motion]) .trigger-caret,
:host([reduced-motion]) .icon,
:host([reduced-motion]) .icon-folder .folder-flap,
:host([reduced-motion]) .icon-folder .folder-back,
:host([reduced-motion]) .chevron,
:host([reduced-motion]) .status-chip {
  transition-duration: 0.01ms !important;
}

:host([reduced-motion]) .level,
:host([reduced-motion]) .level[data-depth="0"],
:host([reduced-motion]) .level[data-side="left"] {
  transform: none !important;
}
`;

const BaseHTMLElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};

export class DpCascadeMenu extends BaseHTMLElement {
  static get observedAttributes() {
    return ["label", "root-title", "theme", "debug", "reduced-motion", "hide-status"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._items = DEFAULT_ITEMS;
    this._levels = []; // [{ depth, title, items, parentIndex, el, side, hoveredIndex, activeIndex, skippedIndex, dragTargetIndex }]
    this._pointerHistory = []; // 保留最近两个有位移的 pointer 坐标，较旧点作为安全三角顶点
    this._lastPointer = null;
    this._activeSafeZone = null; // { depth, zone, parentRect }

    // 定时器与调试状态
    this._openTimer = null;
    this._openMeta = null;
    this._safeRecheckTimer = null;
    this._safePending = null; // { depth, index, startedAt, isFolder }
    this._closeTimer = null;
    this._closeStartedAt = 0;
    this._dragTimer = null;
    this._dragMeta = null;
    this._debugRaf = 0;

    this._lastSelected = "";
    this._supportsAnchor =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("anchor-name: --a") &&
      CSS.supports("position-try-fallbacks: flip-inline");

    this._onDocPointerMove = this._handleDocPointerMove.bind(this);
    this._onDocPointerDown = this._handleDocPointerDown.bind(this);
    this._onDocKeyDown = this._handleDocKeyDown.bind(this);
    this._onViewportChange = this._handleViewportChange.bind(this);

    this._renderBase();
  }

  get items() {
    return this._items;
  }

  set items(value) {
    if (Array.isArray(value) && value.length > 0) {
      this._items = value;
      if (this.isOpen) {
        this.close(false);
      }
    }
  }

  get isOpen() {
    return this._levels.length > 0;
  }

  get debug() {
    return this.hasAttribute("debug");
  }

  set debug(val) {
    this.toggleAttribute("debug", Boolean(val));
  }

  connectedCallback() {
    this._syncTrigger();
  }

  disconnectedCallback() {
    this._clearAllTimers();
    this._detachGlobalListeners();
    this._teardownLevels();
    this._hideDebugLayer();
  }

  attributeChangedCallback(name) {
    if (name === "label" || name === "hide-status") {
      this._syncTrigger();
    } else if (name === "debug") {
      this._syncDebugState();
    }
  }

  _renderBase() {
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="anchor-wrap">
        <button
          type="button"
          class="trigger"
          part="trigger"
          aria-haspopup="menu"
          aria-expanded="false"
        >
          ${TRIGGER_ICON_SVG}
          <span class="trigger-label"></span>
          <svg class="trigger-caret" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4.25 6.25 8 10l3.75-3.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <div class="status-chip" part="status" aria-live="polite">
          <span class="status-dot" aria-hidden="true"></span>
          <span class="status-text">未选择项目</span>
        </div>
      </div>
      <div class="portals" part="portals"></div>
      <div class="debug-layer" popover="manual" aria-hidden="true">
        <svg class="debug-svg" aria-hidden="true">
          <rect class="debug-band" hidden></rect>
          <polygon class="debug-tri" hidden></polygon>
          <circle class="debug-apex" r="4" hidden></circle>
        </svg>
        <div class="debug-hud" hidden>
          <span class="debug-dot"></span>
          <span class="debug-label">安全区待机</span>
          <span class="debug-timer"></span>
        </div>
      </div>
    `;

    this._triggerBtn = this.shadowRoot.querySelector(".trigger");
    this._triggerLabel = this.shadowRoot.querySelector(".trigger-label");
    this._statusChip = this.shadowRoot.querySelector(".status-chip");
    this._statusText = this.shadowRoot.querySelector(".status-text");
    this._portals = this.shadowRoot.querySelector(".portals");
    this._debugLayer = this.shadowRoot.querySelector(".debug-layer");
    this._debugBand = this.shadowRoot.querySelector(".debug-band");
    this._debugTri = this.shadowRoot.querySelector(".debug-tri");
    this._debugApex = this.shadowRoot.querySelector(".debug-apex");
    this._debugHud = this.shadowRoot.querySelector(".debug-hud");
    this._debugLabel = this.shadowRoot.querySelector(".debug-label");
    this._debugTimer = this.shadowRoot.querySelector(".debug-timer");

    this._triggerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (this.isOpen) {
        this.close(true);
      } else {
        this.open();
      }
    });

    this._triggerBtn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!this.isOpen) {
          this.open({ focusFirst: true });
        } else {
          this._focusRow(0, 0);
        }
      }
    });

    this._triggerBtn.addEventListener("pointerenter", () => {
      this._cancelCloseTimer();
    });

    this._syncTrigger();
  }

  _syncTrigger() {
    if (!this._triggerLabel) return;
    const label = this.getAttribute("label") || "工作区菜单";
    this._triggerLabel.textContent = label;
    if (this._statusChip) {
      this._statusChip.hidden = this.hasAttribute("hide-status");
    }
    if (this._statusText) {
      this._statusText.textContent = this._lastSelected || "点击展开或方向键浏览";
    }
  }

  /**
   * 打开根级菜单。
   */
  open({ focusFirst = false } = {}) {
    if (this.isOpen) return;
    this._clearAllTimers();
    this._pointerHistory = [];
    this._activeSafeZone = null;

    const rootTitle = this.getAttribute("root-title") || this.getAttribute("label") || "工作区导航";
    this._openLevel(0, rootTitle, this._items, null);
    this._triggerBtn.setAttribute("aria-expanded", "true");
    this._attachGlobalListeners();

    if (focusFirst && this._items.length > 0) {
      requestAnimationFrame(() => this._focusRow(0, 0));
    }

    if (this.debug) {
      this._showDebugLayer();
    }

    this.dispatchEvent(new CustomEvent("dp-open", { bubbles: true, composed: true }));
  }

  /**
   * 编程方式按索引路径展开到指定层级（便于测试与舞台重播）。
   * @param {number[]} indices 例如 [1, 0] 表示展开第 2 项及其第 1 个子文件夹
   */
  openPath(indices = []) {
    if (!this.isOpen) this.open();
    let currentItems = this._items;
    indices.forEach((idx, depth) => {
      const item = currentItems?.[idx];
      if (!item || !Array.isArray(item.children) || !item.children.length) return;
      this._setLevelActive(depth, idx);
      this._openLevel(depth + 1, item.label, item.children, idx);
      currentItems = item.children;
    });
  }

  /**
   * 关闭全部层级。
   * @param {boolean} restoreFocus 是否把焦点还给锚点触发按钮
   */
  close(restoreFocus = false) {
    if (!this.isOpen) return;
    this._clearAllTimers();
    this._detachGlobalListeners();
    this._teardownLevels();
    this._activeSafeZone = null;
    this._hideDebugLayer();
    this._triggerBtn.setAttribute("aria-expanded", "false");

    if (restoreFocus) {
      this._triggerBtn.focus({ preventScroll: true });
    }

    this.dispatchEvent(new CustomEvent("dp-close", { bubbles: true, composed: true }));
  }

  _attachGlobalListeners() {
    document.addEventListener("pointermove", this._onDocPointerMove, { passive: true });
    document.addEventListener("pointerdown", this._onDocPointerDown, true);
    document.addEventListener("keydown", this._onDocKeyDown, true);
    window.addEventListener("resize", this._onViewportChange, { passive: true });
    window.addEventListener("scroll", this._onViewportChange, true);
  }

  _detachGlobalListeners() {
    document.removeEventListener("pointermove", this._onDocPointerMove);
    document.removeEventListener("pointerdown", this._onDocPointerDown, true);
    document.removeEventListener("keydown", this._onDocKeyDown, true);
    window.removeEventListener("resize", this._onViewportChange);
    window.removeEventListener("scroll", this._onViewportChange, true);
  }

  _clearAllTimers() {
    this._cancelOpenTimer();
    this._cancelSafePending();
    this._cancelCloseTimer();
    this._cancelDragTimer();
  }

  _cancelOpenTimer() {
    if (this._openTimer) {
      clearTimeout(this._openTimer);
      this._openTimer = null;
    }
    this._openMeta = null;
  }

  _cancelSafePending() {
    if (this._safeRecheckTimer) {
      clearInterval(this._safeRecheckTimer);
      this._safeRecheckTimer = null;
    }
    if (this._safePending) {
      const lv = this._levels[this._safePending.depth];
      if (lv && lv.skippedIndex === this._safePending.index) {
        lv.skippedIndex = -1;
        this._syncLevelRowStates(lv);
      }
      this._safePending = null;
    }
  }

  _cancelCloseTimer() {
    if (this._closeTimer) {
      clearTimeout(this._closeTimer);
      this._closeTimer = null;
    }
    this._closeStartedAt = 0;
  }

  _cancelDragTimer() {
    if (this._dragTimer) {
      clearTimeout(this._dragTimer);
      this._dragTimer = null;
    }
    if (this._dragMeta) {
      const lv = this._levels[this._dragMeta.depth];
      if (lv) {
        lv.dragTargetIndex = -1;
        this._syncLevelRowStates(lv);
      }
      this._dragMeta = null;
    }
  }

  _openLevel(depth, title, items, parentIndex) {
    // 关闭 depth 及更深的旧层级
    this._closeFromDepth(depth);

    const el = document.createElement("div");
    el.className = "level";
    el.setAttribute("popover", "manual");
    el.setAttribute("role", "menu");
    el.setAttribute("aria-label", title);
    el.dataset.depth = String(depth);
    el.dataset.side = "right";

    const titleEl = document.createElement("div");
    titleEl.className = "level-title";
    titleEl.textContent = title;
    el.appendChild(titleEl);

    const rowsEl = document.createElement("div");
    rowsEl.className = "rows";

    const rowButtons = [];
    items.forEach((item, index) => {
      const isFolder = Array.isArray(item.children) && item.children.length > 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "row";
      btn.setAttribute("role", "menuitem");
      btn.setAttribute("tabindex", "-1");
      btn.dataset.depth = String(depth);
      btn.dataset.index = String(index);
      if (isFolder) {
        btn.setAttribute("aria-haspopup", "menu");
        btn.setAttribute("aria-expanded", "false");
      }
      btn.innerHTML = `
        ${renderItemIcon(item, isFolder)}
        <span class="row-label"></span>
        ${isFolder ? CHEVRON_SVG : ""}
      `;
      btn.querySelector(".row-label").textContent = item.label;

      btn.addEventListener("pointerenter", (e) => {
        this._handleRowPointerEnter(depth, index, item, isFolder, e);
      });
      btn.addEventListener("pointerleave", () => {
        this._handleRowPointerLeave(depth, index);
      });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this._handleRowActivate(depth, index, item, isFolder, e.pointerType === "touch");
      });

      // 拖拽悬停 420ms 自动展开文件夹
      if (isFolder) {
        btn.addEventListener("dragenter", (e) => {
          e.preventDefault();
          this._handleFolderDragEnter(depth, index, item);
        });
        btn.addEventListener("dragover", (e) => {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
          if (!this._dragMeta || this._dragMeta.depth !== depth || this._dragMeta.index !== index) {
            this._handleFolderDragEnter(depth, index, item);
          }
        });
        btn.addEventListener("dragleave", (e) => {
          if (btn.contains(e.relatedTarget)) return;
          if (this._dragMeta && this._dragMeta.depth === depth && this._dragMeta.index === index) {
            this._cancelDragTimer();
          }
        });
        btn.addEventListener("drop", (e) => {
          e.preventDefault();
          this._cancelDragTimer();
          const data = e.dataTransfer?.getData("text/plain") || "";
          const path = this._collectPath(depth, index);
          this._lastSelected = `已投放到：${path.join(" / ")}`;
          this._syncTrigger();
          this.dispatchEvent(
            new CustomEvent("dp-drop", {
              bubbles: true,
              composed: true,
              detail: { item, path, data },
            })
          );
          this.close(false);
        });
      }

      rowsEl.appendChild(btn);
      rowButtons.push(btn);
    });

    el.appendChild(rowsEl);

    // 指针进入子菜单：立即解除保护区与关闭计时器
    el.addEventListener("pointerenter", () => {
      this._cancelCloseTimer();
      if (this._activeSafeZone && depth > this._activeSafeZone.depth) {
        this._activeSafeZone = null;
        this._cancelSafePending();
      }
    });

    el.addEventListener("pointerleave", (e) => {
      this._scheduleCloseIfOutside({ x: e.clientX, y: e.clientY });
    });

    this._portals.appendChild(el);

    const levelObj = {
      depth,
      title,
      items,
      parentIndex,
      el,
      rowButtons,
      side: "right",
      hoveredIndex: -1,
      activeIndex: -1,
      skippedIndex: -1,
      dragTargetIndex: -1,
    };

    this._levels[depth] = levelObj;

    // 设定父级打开行的 CSS anchor-name
    const parentLevel = depth > 0 ? this._levels[depth - 1] : null;
    if (parentLevel) {
      this._assignAnchorName(parentLevel, parentIndex);
    }

    // 使用 CSS Anchor Positioning（支持的浏览器），若父级已向左翻转则由 JS 沿左侧继续级联避免覆盖上级
    if (this._supportsAnchor && depth <= 3 && parentLevel?.side !== "left") {
      el.dataset.cssAnchor = "1";
    }

    try {
      el.showPopover();
    } catch {
      el.style.display = "block";
    }

    this._positionLevel(levelObj);

    if (depth > 0) {
      this._refreshSafeZone(depth - 1);
    }

    // 确保调试叠层始终位于所有已开菜单的最顶层
    if (this.debug) {
      this._raiseDebugLayer();
    }
  }

  _assignAnchorName(parentLevel, activeIndex) {
    const anchorToken = `--cascade-${parentLevel.depth}`;
    parentLevel.rowButtons.forEach((btn, idx) => {
      btn.style.anchorName = idx === activeIndex ? anchorToken : "";
    });
  }

  _positionLevel(levelObj) {
    const { depth, el, parentIndex } = levelObj;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;

    // 先测自然布局或 CSS anchor 落位（用 offsetWidth/offsetHeight 避免进场 scale 缩放误算边界）
    const layoutW = el.offsetWidth || 228;
    const layoutH = el.offsetHeight || 200;

    if (el.dataset.cssAnchor === "1") {
      // 清除此前可能残留的手动坐标，让 CSS Anchor 生效
      el.style.left = "";
      el.style.top = "";
      const rect = el.getBoundingClientRect();
      const parentRect =
        depth === 0
          ? this._triggerBtn.getBoundingClientRect()
          : this._levels[depth - 1]?.el.getBoundingClientRect();

      const fullRight = rect.left + Math.max(rect.width, layoutW);
      const fullBottom = rect.top + Math.max(rect.height, layoutH);

      // 检查是否超出了视口边界（例如 366px 窄屏双层展开或视口底边裁切）
      const outX = rect.left < margin - 1 || fullRight > vw - margin + 1;
      const outY = rect.top < margin - 1 || fullBottom > vh - margin + 1;

      if (!outX && !outY) {
        if (depth > 0 && parentRect) {
          levelObj.side = rect.left + rect.width / 2 < parentRect.left + parentRect.width / 2 ? "left" : "right";
          el.dataset.side = levelObj.side;
        }
        return;
      }
      // 越界则回退到 JS 精确视口钳制定位（避免任何横向溢出）
      delete el.dataset.cssAnchor;
    }

    // JS 精确定位与贴边翻转 + 视口防溢出钳制
    const w = Math.min(layoutW, vw - margin * 2);
    const h = Math.min(layoutH, vh - margin * 2);

    if (depth === 0) {
      const anchorRect = this._triggerBtn.getBoundingClientRect();
      let left = anchorRect.left;
      if (left + w > vw - margin) {
        left = Math.max(margin, anchorRect.right - w);
      }
      left = Math.max(margin, Math.min(left, vw - w - margin));

      let top = anchorRect.bottom + 6;
      if (top + h > vh - margin && anchorRect.top - 6 - h >= margin) {
        top = anchorRect.top - 6 - h;
      }
      top = Math.max(margin, Math.min(top, vh - h - margin));

      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
      levelObj.side = "right";
      el.dataset.side = "right";
      return;
    }

    const parentLevel = this._levels[depth - 1];
    const parentRect = parentLevel.el.getBoundingClientRect();
    const rowEl = parentLevel.rowButtons[parentIndex];
    const rowRect = rowEl ? rowEl.getBoundingClientRect() : parentRect;

    const overlap = 8;
    const rightLeft = parentRect.right - overlap;
    const leftLeft = parentRect.left - w + overlap;
    const preferLeft = parentLevel.side === "left";

    let left;
    let side;
    if (preferLeft && leftLeft >= margin) {
      left = leftLeft;
      side = "left";
    } else if (!preferLeft && rightLeft + w <= vw - margin) {
      left = rightLeft;
      side = "right";
    } else if (leftLeft >= margin) {
      left = leftLeft;
      side = "left";
    } else if (rightLeft + w <= vw - margin) {
      left = rightLeft;
      side = "right";
    } else {
      // 极窄屏（如 366px 移动视口）：视口内阶梯叠加，绝不横向溢出
      const rightSpace = vw - parentRect.right;
      const leftSpace = parentRect.left;
      if (rightSpace >= leftSpace) {
        left = Math.max(margin, vw - w - margin);
        side = "right";
      } else {
        left = margin;
        side = "left";
      }
    }

    // 第一行与父级对应文件夹行齐平（扣除顶内边距 6px + 标题行 21px）
    const titleOffset = (el.querySelector(".level-title")?.offsetHeight || 21) + 8;
    let top = rowRect.top - titleOffset;
    top = Math.max(margin, Math.min(top, vh - h - margin));

    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    levelObj.side = side;
    el.dataset.side = side;
  }

  _closeFromDepth(startDepth) {
    for (let i = this._levels.length - 1; i >= startDepth; i--) {
      const lv = this._levels[i];
      if (!lv) continue;
      try {
        lv.el.hidePopover();
      } catch {}
      lv.el.remove();
    }
    this._levels.length = Math.min(this._levels.length, startDepth);

    if (startDepth > 0 && this._levels[startDepth - 1]) {
      const parent = this._levels[startDepth - 1];
      parent.activeIndex = -1;
      this._assignAnchorName(parent, -1);
      this._syncLevelRowStates(parent);
    }

    if (this._activeSafeZone && this._activeSafeZone.depth >= startDepth - 1) {
      this._activeSafeZone = null;
    }
  }

  _teardownLevels() {
    for (let i = this._levels.length - 1; i >= 0; i--) {
      const lv = this._levels[i];
      if (!lv) continue;
      try {
        lv.el.hidePopover();
      } catch {}
      lv.el.remove();
    }
    this._levels = [];
  }

  _setLevelActive(depth, activeIndex) {
    const lv = this._levels[depth];
    if (!lv) return;
    lv.activeIndex = activeIndex;
    lv.hoveredIndex = activeIndex;
    lv.skippedIndex = -1;
    this._syncLevelRowStates(lv);
  }

  _syncLevelRowStates(levelObj) {
    const debugOn = this.debug;
    levelObj.rowButtons.forEach((btn, idx) => {
      const isFolder = btn.getAttribute("aria-haspopup") === "menu";
      const isActive = levelObj.activeIndex === idx;
      const isHovered = levelObj.hoveredIndex === idx;
      const isSkipped = levelObj.skippedIndex === idx;
      const isDrag = levelObj.dragTargetIndex === idx;

      if (isActive) {
        btn.dataset.state = "active";
      } else if (isHovered) {
        btn.dataset.state = "hovered";
      } else if (isSkipped) {
        btn.dataset.state = "skipped";
      } else {
        delete btn.dataset.state;
      }

      if (debugOn) {
        btn.dataset.debug = "true";
      } else {
        delete btn.dataset.debug;
      }

      if (isDrag) {
        btn.dataset.dragTarget = "true";
      } else {
        delete btn.dataset.dragTarget;
      }

      if (isFolder) {
        btn.setAttribute("aria-expanded", isActive ? "true" : "false");
      }
    });
  }

  _refreshSafeZone(parentDepth) {
    const parentLevel = this._levels[parentDepth];
    const childLevel = this._levels[parentDepth + 1];
    if (!parentLevel || !childLevel) {
      this._activeSafeZone = null;
      return;
    }

    const parentRect = parentLevel.el.getBoundingClientRect();
    const submenuRect = childLevel.el.getBoundingClientRect();
    // 动态同步真实展开方向（CSS Anchor flip-inline 翻转后立即准确感知）
    const liveSide =
      submenuRect.left + submenuRect.width / 2 < parentRect.left + parentRect.width / 2
        ? "left"
        : "right";
    if (childLevel.side !== liveSide) {
      childLevel.side = liveSide;
      childLevel.el.dataset.side = liveSide;
    }
    const apex = this._getSafeApex(parentLevel, parentRect);
    const zone = buildSafeTriangle({
      apex,
      parentRect,
      submenuRect,
      side: liveSide,
    });
    this._activeSafeZone = { depth: parentDepth, zone, parentRect };
  }

  _getSafeApex(parentLevel, parentRect) {
    // 使用最近两次移动中的较旧点作为三角顶点，防止退化到当前点
    if (this._pointerHistory.length >= 2) {
      return this._pointerHistory[0];
    }
    if (this._pointerHistory.length === 1) {
      return this._pointerHistory[0];
    }
    const activeBtn = parentLevel.rowButtons[parentLevel.activeIndex];
    if (activeBtn) {
      const r = activeBtn.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    }
    return { x: parentRect.left + parentRect.width * 0.5, y: parentRect.top + parentRect.height * 0.5 };
  }

  _handleDocPointerMove(e) {
    const pt = { x: e.clientX, y: e.clientY };
    const prev = this._lastPointer;
    this._lastPointer = pt;

    // 仅在有实际移动（>= 1.5px）时推进历史，确保 apex 始终比当前点略旧
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
      if (this._pointerHistory.length === 0) {
        this._pointerHistory.push(pt);
      } else if (this._pointerHistory.length === 1) {
        this._pointerHistory.push(pt);
      } else {
        this._pointerHistory[0] = this._pointerHistory[1];
        this._pointerHistory[1] = pt;
      }
    }

    if (!this.isOpen) return;

    // 若存在已开子菜单，实时更新安全三角区几何
    if (this._levels.length >= 2) {
      const parentDepth = this._levels.length - 2;
      const parentLevel = this._levels[parentDepth];
      const childLevel = this._levels[parentDepth + 1];
      const parentRect = parentLevel.el.getBoundingClientRect();
      const childRect = childLevel.el.getBoundingClientRect();

      if (pointInRect(pt, childRect, 2)) {
        // 规则 6：进入子菜单后解除一切安全区保护
        this._activeSafeZone = null;
        this._cancelSafePending();
        this._cancelCloseTimer();
      } else if (pointInRect(pt, parentRect, 8)) {
        this._refreshSafeZone(parentDepth);
        this._cancelCloseTimer();
      } else if (this._activeSafeZone && isPointerInSafeZone(pt, this._activeSafeZone.zone, this._activeSafeZone.parentRect)) {
        this._cancelCloseTimer();
      } else {
        this._scheduleCloseIfOutside(pt);
      }
    } else if (this._levels.length === 1) {
      const rootRect = this._levels[0].el.getBoundingClientRect();
      const anchorRect = this._triggerBtn.getBoundingClientRect();
      if (pointInRect(pt, rootRect, 4) || pointInRect(pt, anchorRect, 4)) {
        this._cancelCloseTimer();
      } else {
        this._scheduleCloseIfOutside(pt);
      }
    }
  }

  _handleRowPointerEnter(depth, index, item, isFolder, e) {
    this._cancelCloseTimer();

    // 触控点击立即可用，不等待鼠标延时
    if (e.pointerType === "touch") {
      return;
    }

    const levelObj = this._levels[depth];
    if (!levelObj) return;

    // 悬停在当前已激活的文件夹行上：取消任何待切换计时，保持稳定
    if (isFolder && levelObj.activeIndex === index) {
      this._cancelOpenTimer();
      this._cancelSafePending();
      levelObj.hoveredIndex = index;
      levelObj.skippedIndex = -1;
      this._syncLevelRowStates(levelObj);
      return;
    }

    // 检查是否命中当前层级的安全三角区
    if (this._levels[depth + 1]) {
      this._refreshSafeZone(depth);
      const pt = { x: e.clientX, y: e.clientY };
      if (
        this._activeSafeZone &&
        this._activeSafeZone.depth === depth &&
        isPointerInSafeZone(pt, this._activeSafeZone.zone, this._activeSafeZone.parentRect)
      ) {
        this._cancelOpenTimer();
        this._beginSafeWindowWatch(depth, index, item, isFolder);
        return;
      }
    }

    // 未落入安全区：立即高亮该行并排期 220ms 后展开或关闭深层子菜单
    this._cancelSafePending();
    levelObj.hoveredIndex = index;
    levelObj.skippedIndex = -1;
    this._syncLevelRowStates(levelObj);
    this._scheduleRowAction(depth, index, item, isFolder, CASCADE_TIMINGS.OPEN_DELAY_MS);
  }

  _handleRowPointerLeave(depth, index) {
    const levelObj = this._levels[depth];
    if (!levelObj) return;

    if (this._openMeta && this._openMeta.depth === depth && this._openMeta.index === index) {
      this._cancelOpenTimer();
    }
    if (this._safePending && this._safePending.depth === depth && this._safePending.index === index) {
      this._cancelSafePending();
    }
    if (levelObj.hoveredIndex === index && levelObj.activeIndex !== index) {
      levelObj.hoveredIndex = -1;
      this._syncLevelRowStates(levelObj);
    }
  }

  _beginSafeWindowWatch(depth, index, item, isFolder) {
    this._cancelSafePending();
    const levelObj = this._levels[depth];
    if (!levelObj) return;

    // 被安全区跳过的行不得高亮，仅记录 skipped 供调试视图标示
    levelObj.skippedIndex = index;
    if (levelObj.hoveredIndex === index) levelObj.hoveredIndex = -1;
    this._syncLevelRowStates(levelObj);

    const startedAt = performance.now();
    this._safePending = { depth, index, item, isFolder, startedAt };

    this._safeRecheckTimer = setInterval(() => {
      if (!this._safePending) return;
      const elapsed = performance.now() - this._safePending.startedAt;
      const pt = this._lastPointer;
      const lv = this._levels[depth];
      if (!lv || !this._levels[depth + 1]) {
        this._cancelSafePending();
        return;
      }

      // 超过 1200ms 安全窗上限，或指针已离开安全区 -> 放行切换
      const stillInZone =
        this._activeSafeZone &&
        this._activeSafeZone.depth === depth &&
        pt &&
        isPointerInSafeZone(pt, this._activeSafeZone.zone, this._activeSafeZone.parentRect);

      if (!stillInZone || elapsed >= CASCADE_TIMINGS.SAFE_ZONE_MAX_WAIT_MS) {
        const pending = this._safePending;
        this._cancelSafePending();
        lv.hoveredIndex = pending.index;
        this._syncLevelRowStates(lv);
        this._commitRowIntent(pending.depth, pending.index, pending.item, pending.isFolder);
      }
    }, CASCADE_TIMINGS.SAFE_ZONE_RECHECK_MS);
  }

  _scheduleRowAction(depth, index, item, isFolder, delayMs) {
    this._cancelOpenTimer();
    this._openMeta = {
      depth,
      index,
      isFolder,
      startedAt: performance.now(),
      duration: delayMs,
    };
    this._openTimer = setTimeout(() => {
      this._openTimer = null;
      this._openMeta = null;
      this._commitRowIntent(depth, index, item, isFolder);
    }, delayMs);
  }

  _commitRowIntent(depth, index, item, isFolder) {
    const lv = this._levels[depth];
    if (!lv) return;
    if (isFolder) {
      this._setLevelActive(depth, index);
      this._openLevel(depth + 1, item.label, item.children, index);
    } else {
      this._closeFromDepth(depth + 1);
      lv.hoveredIndex = index;
      this._syncLevelRowStates(lv);
    }
  }

  _handleFolderDragEnter(depth, index, item) {
    this._cancelCloseTimer();
    this._cancelDragTimer();
    const lv = this._levels[depth];
    if (!lv) return;
    if (lv.activeIndex === index) return;

    lv.dragTargetIndex = index;
    this._syncLevelRowStates(lv);

    this._dragMeta = {
      depth,
      index,
      startedAt: performance.now(),
      duration: CASCADE_TIMINGS.DRAG_OPEN_DELAY_MS,
    };

    this._dragTimer = setTimeout(() => {
      this._dragTimer = null;
      this._dragMeta = null;
      if (!this._levels[depth]) return;
      lv.dragTargetIndex = -1;
      this._setLevelActive(depth, index);
      this._openLevel(depth + 1, item.label, item.children, index);
    }, CASCADE_TIMINGS.DRAG_OPEN_DELAY_MS);
  }

  _handleRowActivate(depth, index, item, isFolder, isTouch) {
    this._cancelOpenTimer();
    this._cancelSafePending();
    if (isFolder) {
      const lv = this._levels[depth];
      if (isTouch && lv && lv.activeIndex === index) {
        this._closeFromDepth(depth + 1);
        return;
      }
      this._setLevelActive(depth, index);
      this._openLevel(depth + 1, item.label, item.children, index);
      return;
    }

    const path = this._collectPath(depth, index);
    this._lastSelected = path.join(" / ");
    this._syncTrigger();

    this.dispatchEvent(
      new CustomEvent("dp-select", {
        bubbles: true,
        composed: true,
        detail: { item, path },
      })
    );

    if (item.href) {
      window.open(item.href, "_blank", "noopener,noreferrer");
    }

    this.close(true);
  }

  _collectPath(depth, index) {
    const out = [];
    for (let d = 0; d < depth; d++) {
      const lv = this._levels[d];
      if (lv && lv.activeIndex >= 0 && lv.items[lv.activeIndex]) {
        out.push(lv.items[lv.activeIndex].label);
      }
    }
    const target = this._levels[depth]?.items[index];
    if (target) out.push(target.label);
    return out;
  }

  _scheduleCloseIfOutside(pt) {
    if (!this.isOpen) return;
    if (this._isPointerInsideInteractiveArea(pt)) {
      this._cancelCloseTimer();
      return;
    }
    if (this._closeTimer) return;
    this._closeStartedAt = performance.now();
    this._closeTimer = setTimeout(() => {
      this._closeTimer = null;
      this._closeStartedAt = 0;
      if (this._lastPointer && this._isPointerInsideInteractiveArea(this._lastPointer)) {
        return;
      }
      this.close(false);
    }, CASCADE_TIMINGS.CLOSE_DELAY_MS);
  }

  _isPointerInsideInteractiveArea(pt) {
    if (!pt) return false;
    if (pointInRect(pt, this._triggerBtn.getBoundingClientRect(), 4)) {
      return true;
    }
    for (const lv of this._levels) {
      if (pointInRect(pt, lv.el.getBoundingClientRect(), 4)) {
        return true;
      }
    }
    if (
      this._activeSafeZone &&
      isPointerInSafeZone(pt, this._activeSafeZone.zone, this._activeSafeZone.parentRect)
    ) {
      return true;
    }
    return false;
  }

  _handleDocPointerDown(e) {
    if (!this.isOpen) return;
    const path = e.composedPath();
    if (path.includes(this._triggerBtn)) return;
    for (const lv of this._levels) {
      if (path.includes(lv.el)) return;
    }
    // 点击外部立即关闭
    this.close(false);
  }

  _handleDocKeyDown(e) {
    if (!this.isOpen) return;
    const key = e.key;

    if (key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.close(true);
      return;
    }

    if (key === "Tab") {
      this.close(false);
      return;
    }

    const activeDepth = this._levels.length - 1;
    const activeLevel = this._levels[activeDepth];
    if (!activeLevel) return;

    const currentIdx = this._getKeyboardIndex(activeLevel);

    if (key === "ArrowDown") {
      e.preventDefault();
      const next = currentIdx < 0 ? 0 : (currentIdx + 1) % activeLevel.items.length;
      this._focusRow(activeDepth, next);
    } else if (key === "ArrowUp") {
      e.preventDefault();
      const prev =
        currentIdx < 0
          ? activeLevel.items.length - 1
          : (currentIdx - 1 + activeLevel.items.length) % activeLevel.items.length;
      this._focusRow(activeDepth, prev);
    } else if (key === "Home") {
      e.preventDefault();
      this._focusRow(activeDepth, 0);
    } else if (key === "End") {
      e.preventDefault();
      this._focusRow(activeDepth, activeLevel.items.length - 1);
    } else if (key === "ArrowRight") {
      const idx = currentIdx < 0 ? 0 : currentIdx;
      const item = activeLevel.items[idx];
      if (item && Array.isArray(item.children) && item.children.length > 0) {
        e.preventDefault();
        this._setLevelActive(activeDepth, idx);
        this._openLevel(activeDepth + 1, item.label, item.children, idx);
        requestAnimationFrame(() => this._focusRow(activeDepth + 1, 0));
      }
    } else if (key === "ArrowLeft") {
      if (activeDepth > 0) {
        e.preventDefault();
        const returnIdx = activeLevel.parentIndex ?? 0;
        this._closeFromDepth(activeDepth);
        this._focusRow(activeDepth - 1, returnIdx);
      }
    } else if (key === "Enter" || key === " ") {
      const idx = currentIdx < 0 ? 0 : currentIdx;
      const item = activeLevel.items[idx];
      if (!item) return;
      e.preventDefault();
      const isFolder = Array.isArray(item.children) && item.children.length > 0;
      if (isFolder) {
        this._setLevelActive(activeDepth, idx);
        this._openLevel(activeDepth + 1, item.label, item.children, idx);
        requestAnimationFrame(() => this._focusRow(activeDepth + 1, 0));
      } else {
        this._handleRowActivate(activeDepth, idx, item, false, false);
      }
    }
  }

  _getKeyboardIndex(levelObj) {
    const focused = this.shadowRoot.activeElement;
    const focusedIdx = levelObj.rowButtons.indexOf(focused);
    if (focusedIdx >= 0) return focusedIdx;
    if (levelObj.hoveredIndex >= 0) return levelObj.hoveredIndex;
    if (levelObj.activeIndex >= 0) return levelObj.activeIndex;
    return -1;
  }

  _focusRow(depth, index) {
    const lv = this._levels[depth];
    if (!lv || !lv.rowButtons[index]) return;
    this._cancelOpenTimer();
    this._cancelSafePending();
    lv.hoveredIndex = index;
    lv.skippedIndex = -1;
    this._syncLevelRowStates(lv);
    lv.rowButtons[index].focus({ preventScroll: true });
  }

  _handleViewportChange() {
    if (!this.isOpen) return;
    for (const lv of this._levels) {
      this._positionLevel(lv);
    }
    if (this._levels.length >= 2) {
      this._refreshSafeZone(this._levels.length - 2);
    }
  }

  /* ---------- 安全三角区调试叠层 ---------- */

  _syncDebugState() {
    for (const lv of this._levels) {
      this._syncLevelRowStates(lv);
    }
    if (this.debug && this.isOpen) {
      this._showDebugLayer();
    } else {
      this._hideDebugLayer();
    }
  }

  _showDebugLayer() {
    if (!this._debugLayer) return;
    try {
      if (!this._debugLayer.matches(":popover-open")) {
        this._debugLayer.showPopover();
      }
    } catch {}
    if (!this._debugRaf) {
      const tick = () => {
        if (!this.debug || !this.isOpen) {
          this._debugRaf = 0;
          return;
        }
        this._paintDebugOverlay();
        this._debugRaf = requestAnimationFrame(tick);
      };
      this._debugRaf = requestAnimationFrame(tick);
    }
  }

  _raiseDebugLayer() {
    if (!this._debugLayer) return;
    try {
      if (this._debugLayer.matches(":popover-open")) {
        this._debugLayer.hidePopover();
      }
      this._debugLayer.showPopover();
    } catch {}
    this._showDebugLayer();
  }

  _hideDebugLayer() {
    if (this._debugRaf) {
      cancelAnimationFrame(this._debugRaf);
      this._debugRaf = 0;
    }
    if (this._debugBand) this._debugBand.hidden = true;
    if (this._debugTri) this._debugTri.hidden = true;
    if (this._debugApex) this._debugApex.hidden = true;
    if (this._debugHud) this._debugHud.hidden = true;
    try {
      if (this._debugLayer?.matches(":popover-open")) {
        this._debugLayer.hidePopover();
      }
    } catch {}
  }

  _paintDebugOverlay() {
    const activeZone = this._activeSafeZone;
    if (activeZone) {
      const { zone, parentRect } = activeZone;
      this._debugBand.hidden = false;
      this._debugBand.setAttribute("x", String(Math.round(zone.bandStart)));
      this._debugBand.setAttribute("y", String(Math.round(parentRect.top)));
      this._debugBand.setAttribute("width", String(Math.round(zone.bandWidth)));
      this._debugBand.setAttribute("height", String(Math.round(parentRect.height)));

      const pts = [
        `${zone.apex.x.toFixed(1)},${zone.apex.y.toFixed(1)}`,
        `${zone.topCorner.x.toFixed(1)},${zone.topCorner.y.toFixed(1)}`,
        `${zone.bottomCorner.x.toFixed(1)},${zone.bottomCorner.y.toFixed(1)}`,
      ].join(" ");
      this._debugTri.hidden = false;
      this._debugTri.setAttribute("points", pts);

      this._debugApex.hidden = false;
      this._debugApex.setAttribute("cx", zone.apex.x.toFixed(1));
      this._debugApex.setAttribute("cy", zone.apex.y.toFixed(1));
    } else {
      this._debugBand.hidden = true;
      this._debugTri.hidden = true;
      this._debugApex.hidden = true;
    }

    // 计时器 HUD
    this._debugHud.hidden = false;
    const now = performance.now();
    const deepest = this._levels[this._levels.length - 1];
    const sideNote =
      deepest && deepest.depth > 0
        ? deepest.side === "left"
          ? "贴边向左翻转"
          : "向右展开"
        : "根级已开";

    if (this._safePending) {
      const elapsed = Math.min(CASCADE_TIMINGS.SAFE_ZONE_MAX_WAIT_MS, Math.round(now - this._safePending.startedAt));
      this._debugLabel.textContent = `安全三角区保护中（${sideNote}）`;
      this._debugTimer.textContent = `80ms 复检 · ${elapsed} / ${CASCADE_TIMINGS.SAFE_ZONE_MAX_WAIT_MS}ms`;
    } else if (this._dragMeta) {
      const rem = Math.max(0, Math.round(this._dragMeta.duration - (now - this._dragMeta.startedAt)));
      this._debugLabel.textContent = "拖拽悬停展开计时";
      this._debugTimer.textContent = `剩余 ${rem}ms / ${CASCADE_TIMINGS.DRAG_OPEN_DELAY_MS}ms`;
    } else if (this._openMeta) {
      const rem = Math.max(0, Math.round(this._openMeta.duration - (now - this._openMeta.startedAt)));
      this._debugLabel.textContent = "打开延时防抖";
      this._debugTimer.textContent = `剩余 ${rem}ms / ${CASCADE_TIMINGS.OPEN_DELAY_MS}ms`;
    } else if (this._closeStartedAt > 0) {
      const rem = Math.max(0, Math.round(CASCADE_TIMINGS.CLOSE_DELAY_MS - (now - this._closeStartedAt)));
      this._debugLabel.textContent = "离场关闭宽限";
      this._debugTimer.textContent = `剩余 ${rem}ms / ${CASCADE_TIMINGS.CLOSE_DELAY_MS}ms`;
    } else if (activeZone) {
      this._debugLabel.textContent = `安全区就绪（${sideNote} · 带宽 ${Math.round(activeZone.zone.bandWidth)}px）`;
      this._debugTimer.textContent = "斜向移向子菜单不误切";
    } else {
      this._debugLabel.textContent = `调试层开启（${sideNote}）`;
      this._debugTimer.textContent = "悬停文件夹展开下级";
    }
  }
}

if (typeof customElements !== "undefined" && !customElements.get("dp-cascade-menu")) {
  customElements.define("dp-cascade-menu", DpCascadeMenu);
}
