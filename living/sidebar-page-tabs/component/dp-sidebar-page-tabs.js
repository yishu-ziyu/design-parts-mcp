// <dp-sidebar-page-tabs> — 原生零依赖多页独立可定制侧边栏标签页
// 参考现代工作区侧边栏多页切换交互（BoardUI 风格），独立原创实现。
// 支持：三页独立导航树/折叠态/选中态记忆、跟手滑移胶囊指示器、按方向淡滑内容切换、
// 原地重命名与固定默认页、完整 WAI-ARIA 键盘导航、深浅双主题、陌生 --dp-* 主题换肤与减弱动效。

const ICONS = Object.freeze({
  workspace: '<rect x="3" y="3" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="12" y="3" width="5" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="12" width="14" height="5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  projects: '<rect x="2.5" y="3.5" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="11.5" y="3.5" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="2.5" y="12" width="6" height="5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="11.5" y="12" width="6" height="5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  favorites: '<path d="M10 2.6l2.2 4.5 5 .7-3.6 3.5.85 5L10 13.9 5.55 16.3l.85-5-3.6-3.5 5-.7L10 2.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  history: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 6.2v4.1l2.8 1.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  board: '<rect x="2.5" y="3" width="15" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7.5 3v14M12.5 3v9" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  layers: '<path d="M10 3l7 3.8-7 3.8-7-3.8L10 3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 10.6l7 3.8 7-3.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 14.1l7 3.8 7-3.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  phone: '<rect x="5.5" y="2.5" width="9" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.8 14.8h2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  compass: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><polygon points="12.8,7.2 11.1,11.1 7.2,12.8 8.9,8.9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  cube: '<path d="M10 2.8l6.5 3.6v7.2L10 17.2l-6.5-3.6V6.4L10 2.8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 10v7.2M10 10l6.5-3.6M10 10L3.5 6.4" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  check: '<rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6.8 10.2l2.1 2.2 4.3-4.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  bookmark: '<path d="M5.5 3.2h9a1.2 1.2 0 0 1 1.2 1.2v12.4L10 13.5l-5.7 3.3V4.4a1.2 1.2 0 0 1 1.2-1.2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  grid: '<rect x="3" y="3" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  palette: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="7.5" cy="8.2" r="1" fill="currentColor"/><circle cx="11.6" cy="7.4" r="1" fill="currentColor"/><circle cx="12.7" cy="11.1" r="1" fill="currentColor"/><circle cx="8.4" cy="12.4" r="1" fill="currentColor"/>',
  spark: '<path d="M10 2.5l1.6 4.7 4.9 1.6-4.9 1.6L10 15.1l-1.6-4.7-4.9-1.6 4.9-1.6L10 2.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  sidebar: '<rect x="2.8" y="3.5" width="14.4" height="13" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7.6 3.5v13" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  pulse: '<path d="M2.8 10h3.3l1.8-4.2 3.4 8.4 2-4.2h3.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  pin: '<path d="M11.8 3.2l5 5-1.4 1.4-1.5-.5-3.1 3.1.4 2.3-1.2 1.2-2.7-2.7-3.4 3.4-.9-.9 3.4-3.4-2.7-2.7 1.2-1.2 2.3.4 3.1-3.1-.5-1.5 1.4-1.4z" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',
  pinSolid: '<path d="M11.8 3.2l5 5-1.4 1.4-1.5-.5-3.1 3.1.4 2.3-1.2 1.2-2.7-2.7-3.4 3.4-.9-.9 3.4-3.4-2.7-2.7 1.2-1.2 2.3.4 3.1-3.1-.5-1.5 1.4-1.4z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>',
  sliders: '<path d="M3.5 6h13M3.5 10h13M3.5 14h13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="7.5" cy="6" r="1.6" fill="var(--dp-surface, var(--_surface-fallback))" stroke="currentColor" stroke-width="1.5"/><circle cx="13" cy="10" r="1.6" fill="var(--dp-surface, var(--_surface-fallback))" stroke="currentColor" stroke-width="1.5"/><circle cx="8.5" cy="14" r="1.6" fill="var(--dp-surface, var(--_surface-fallback))" stroke="currentColor" stroke-width="1.5"/>',
  chevron: '<path d="M7.5 5.2L12.5 10l-5 4.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  reset: '<path d="M4.6 7.5A5.8 5.8 0 1 1 5 13.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M4.4 4.2v3.5h3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  dot: '<circle cx="10" cy="10" r="3" fill="currentColor"/>',
});

function svgIcon(name, size = 15, extraClass = "") {
  const pathMarkup = Object.hasOwn(ICONS, name) ? ICONS[name] : ICONS.dot;
  const cls = extraClass ? ` class="${extraClass}"` : "";
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${pathMarkup}</svg>`;
}

const DEFAULT_PRESETS = {
  zh: {
    workspace: "北极星工作区",
    subtitle: "三页独立导航",
    customize: "定制标签页",
    renameLabel: "当前页名称",
    renamePlaceholder: "输入 1–8 字名称",
    applyRename: "应用",
    pinPage: "固定为首页",
    pinnedPage: "已固定首页",
    resetAll: "恢复默认",
    pinnedBadge: "默认",
    hint: "← → 切页 · F2 重命名",
    tabListLabel: "侧边栏多页切换",
    navLabel: "当前页导航列表",
    pages: [
      {
        id: "projects",
        label: "项目",
        icon: "projects",
        defaultSelected: "board-engine",
        groups: [
          {
            id: "active-work",
            label: "进行中",
            collapsed: false,
            items: [
              { id: "board-engine", label: "看板引擎 v2", icon: "board", badge: "12" },
              { id: "ui-spec", label: "交互组件规范", icon: "layers", badge: "4" },
              { id: "mobile-layout", label: "窄屏断点适配", icon: "phone", badge: "7" },
            ],
          },
          {
            id: "planning",
            label: "规划与资产",
            collapsed: false,
            items: [
              { id: "roadmap", label: "季度路线图", icon: "compass" },
              { id: "asset-vault", label: "视觉令牌库", icon: "cube", badge: "18" },
              { id: "release-check", label: "发布自检表", icon: "check" },
            ],
          },
        ],
      },
      {
        id: "favorites",
        label: "收藏",
        icon: "favorites",
        defaultSelected: "visual-guide",
        groups: [
          {
            id: "pinned-boards",
            label: "常驻置顶",
            collapsed: false,
            items: [
              { id: "visual-guide", label: "视觉语言手册", icon: "bookmark", badge: "置顶" },
              { id: "grid-templates", label: "排版网格模板", icon: "grid" },
              { id: "color-contrast", label: "色彩对比基线", icon: "palette" },
            ],
          },
          {
            id: "clips",
            label: "灵感合集",
            collapsed: false,
            items: [
              { id: "motion-clips", label: "微交互动效集", icon: "spark", badge: "9" },
              { id: "sidebar-refs", label: "侧栏导航参考", icon: "sidebar", badge: "6" },
            ],
          },
        ],
      },
      {
        id: "history",
        label: "记录",
        icon: "history",
        defaultSelected: "export-tokens",
        groups: [
          {
            id: "today",
            label: "今天",
            collapsed: false,
            items: [
              { id: "export-tokens", label: "导出令牌配置", icon: "pulse", badge: "10:42" },
              { id: "review-grid", label: "复核断点布局", icon: "grid", badge: "09:15" },
              { id: "icon-strokes", label: "校准图标描边", icon: "spark", badge: "08:30" },
            ],
          },
          {
            id: "earlier",
            label: "本周早些时候",
            collapsed: true,
            items: [
              { id: "a11y-audit", label: "键盘可达性清单", icon: "check", badge: "周二" },
              { id: "fold-motion", label: "重构折叠过渡", icon: "layers", badge: "周一" },
            ],
          },
        ],
      },
    ],
  },
  en: {
    workspace: "Polaris Space",
    subtitle: "3 independent pages",
    customize: "Customize tabs",
    renameLabel: "Active page name",
    renamePlaceholder: "1–12 characters",
    applyRename: "Save",
    pinPage: "Pin as home",
    pinnedPage: "Pinned home",
    resetAll: "Reset",
    pinnedBadge: "Pin",
    hint: "← → tabs · F2 rename",
    tabListLabel: "Sidebar page tabs",
    navLabel: "Active page navigation",
    pages: [
      {
        id: "projects",
        label: "Projects",
        icon: "projects",
        defaultSelected: "board-engine",
        groups: [
          {
            id: "active-work",
            label: "In Progress",
            collapsed: false,
            items: [
              { id: "board-engine", label: "Board Engine v2", icon: "board", badge: "12" },
              { id: "ui-spec", label: "Interaction Spec", icon: "layers", badge: "4" },
              { id: "mobile-layout", label: "Compact Breakpoints", icon: "phone", badge: "7" },
            ],
          },
          {
            id: "planning",
            label: "Planning",
            collapsed: false,
            items: [
              { id: "roadmap", label: "Quarter Roadmap", icon: "compass" },
              { id: "asset-vault", label: "Design Tokens", icon: "cube", badge: "18" },
              { id: "release-check", label: "Release Checklist", icon: "check" },
            ],
          },
        ],
      },
      {
        id: "favorites",
        label: "Starred",
        icon: "favorites",
        defaultSelected: "visual-guide",
        groups: [
          {
            id: "pinned-boards",
            label: "Pinned Boards",
            collapsed: false,
            items: [
              { id: "visual-guide", label: "Visual Language", icon: "bookmark", badge: "Pin" },
              { id: "grid-templates", label: "Layout Grid Kit", icon: "grid" },
              { id: "color-contrast", label: "Contrast Baseline", icon: "palette" },
            ],
          },
          {
            id: "clips",
            label: "Collections",
            collapsed: false,
            items: [
              { id: "motion-clips", label: "Micro-motion Set", icon: "spark", badge: "9" },
              { id: "sidebar-refs", label: "Sidebar Patterns", icon: "sidebar", badge: "6" },
            ],
          },
        ],
      },
      {
        id: "history",
        label: "Recent",
        icon: "history",
        defaultSelected: "export-tokens",
        groups: [
          {
            id: "today",
            label: "Today",
            collapsed: false,
            items: [
              { id: "export-tokens", label: "Export Token Map", icon: "pulse", badge: "10:42" },
              { id: "review-grid", label: "Audit Narrow Grid", icon: "grid", badge: "09:15" },
              { id: "icon-strokes", label: "Refine Icon Weight", icon: "spark", badge: "08:30" },
            ],
          },
          {
            id: "earlier",
            label: "Earlier This Week",
            collapsed: true,
            items: [
              { id: "a11y-audit", label: "Keyboard A11y Pass", icon: "check", badge: "Tue" },
              { id: "fold-motion", label: "Collapse Easing", icon: "layers", badge: "Mon" },
            ],
          },
        ],
      },
    ],
  },
};

function clonePages(pages) {
  return pages.map((p) => ({
    id: String(p.id),
    label: String(p.label),
    icon: String(p.icon || "dot"),
    defaultSelected: p.defaultSelected ? String(p.defaultSelected) : "",
    groups: (p.groups || []).map((g) => ({
      id: String(g.id),
      label: String(g.label),
      collapsed: Boolean(g.collapsed),
      items: (g.items || []).map((it) => ({
        id: String(it.id),
        label: String(it.label),
        icon: String(it.icon || "dot"),
        badge: it.badge !== undefined && it.badge !== null ? String(it.badge) : "",
      })),
    })),
  }));
}

const STYLE_CSS = `
:host {
  --_surface-fallback: #ffffff;
  --_subtle-fallback: #f3f3f0;
  --_ink-fallback: #17181a;
  --_muted-fallback: #6f706b;
  --_accent-fallback: #2558e8;
  --_line-fallback: rgba(23, 24, 26, 0.10);
  --_radius-fallback: 16px;
  --_font-fallback: Inter, -apple-system, "PingFang SC", system-ui, sans-serif;
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, var(--_line-fallback)),
    0 2px 4px rgba(23, 24, 26, 0.04),
    0 12px 28px -12px rgba(23, 24, 26, 0.12);
  --_shadow-thumb:
    0 0 0 0.5px var(--dp-line, var(--_line-fallback)),
    0 1px 2px rgba(23, 24, 26, 0.06),
    0 3px 8px -2px rgba(23, 24, 26, 0.08);
  --_row-py: 7px;
  --_row-px: 9px;
  --_pad: 12px;
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --_ease-thumb: cubic-bezier(0.3, 1.12, 0.36, 1);

  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--dp-font, var(--_font-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

:host([theme="dark"]) {
  --_surface-fallback: #1a1b1f;
  --_subtle-fallback: #24262c;
  --_ink-fallback: #f2f2f0;
  --_muted-fallback: #95968f;
  --_accent-fallback: #5b8cff;
  --_line-fallback: rgba(255, 255, 255, 0.10);
  --_shadow-card:
    0 0 0 0.5px var(--dp-line, var(--_line-fallback)),
    0 2px 6px rgba(0, 0, 0, 0.34),
    0 16px 34px -14px rgba(0, 0, 0, 0.52);
  --_shadow-thumb:
    0 0 0 0.5px rgba(255, 255, 255, 0.10),
    0 1px 3px rgba(0, 0, 0, 0.36);
}

:host([density="compact"]) {
  --_row-py: 5px;
  --_row-px: 8px;
  --_pad: 10px;
}

*, *::before, *::after {
  box-sizing: border-box;
}

button, input {
  font-family: inherit;
  color: inherit;
  -webkit-tap-highlight-color: transparent;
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

.sidebar {
  width: 100%;
  background: var(--dp-surface, var(--_surface-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  border-radius: var(--dp-radius, var(--_radius-fallback));
  box-shadow: var(--_shadow-card);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: var(--dp-font, var(--_font-fallback));
  transition: background-color 200ms ease-out, border-color 200ms ease-out, color 200ms ease-out;
}

/* 顶部工作区头 */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: var(--_pad) var(--_pad) 8px;
  min-width: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.brand-mark {
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.5);
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  color: var(--dp-accent, var(--_accent-fallback));
  display: grid;
  place-items: center;
}

.brand-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.brand-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.brand-sub {
  font-size: 11px;
  line-height: 1.2;
  color: var(--dp-muted, var(--_muted-fallback));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}

.icon-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--dp-muted, var(--_muted-fallback));
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.5);
  display: inline-grid;
  place-items: center;
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
}

.icon-btn[aria-pressed="true"] {
  background: color-mix(in srgb, var(--dp-accent, var(--_accent-fallback)) 12%, transparent);
  border-color: color-mix(in srgb, var(--dp-accent, var(--_accent-fallback)) 30%, transparent);
  color: var(--dp-accent, var(--_accent-fallback));
}

.icon-btn:active {
  transform: scale(0.95);
}

.icon-btn:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: 1px;
}

/* 顶部三页标签轨 */
.rail-wrap {
  padding: 0 var(--_pad) 10px;
}

.tab-rail {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--_tab-count, 3), minmax(0, 1fr));
  gap: 2px;
  padding: 3px;
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.72);
  user-select: none;
  touch-action: pan-y;
}

.tab-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  width: 0;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.56);
  background: var(--dp-surface, var(--_surface-fallback));
  box-shadow: var(--_shadow-thumb);
  pointer-events: none;
  z-index: 0;
  transform: translate3d(0, 0, 0);
  transition:
    transform 260ms var(--_ease-thumb),
    width 260ms var(--_ease-thumb),
    opacity 160ms ease-out;
  will-change: transform, width;
}

.tab-thumb::after {
  content: "";
  position: absolute;
  left: 22%;
  right: 22%;
  bottom: 2px;
  height: 2.5px;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent-fallback));
  opacity: 0.92;
  transition: transform 200ms var(--_ease-out), opacity 160ms ease-out;
}

.tab-rail[data-dragging="true"] .tab-thumb {
  transition: none;
}

.tab-rail[data-dragging="true"] .tab-thumb::after {
  transform: scaleX(1.14);
}

.tab-rail[data-no-anim="true"] .tab-thumb {
  transition: none;
}

.tab-btn {
  position: relative;
  z-index: 1;
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dp-muted, var(--_muted-fallback));
  height: 32px;
  padding: 0 6px 2px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.52);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: color 160ms ease-out, transform 120ms ease-out;
}

:host([density="compact"]) .tab-btn {
  height: 29px;
  font-size: 12px;
}

.tab-btn[aria-selected="true"] {
  color: var(--dp-ink, var(--_ink-fallback));
  font-weight: 600;
}

.tab-btn[data-preview="true"] {
  color: var(--dp-ink, var(--_ink-fallback));
}

.tab-btn:active {
  transform: scale(0.97);
}

.tab-btn:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: -1px;
}

.tab-ico {
  flex: 0 0 auto;
  display: inline-grid;
  place-items: center;
  opacity: 0.78;
  transition: opacity 160ms ease-out, color 160ms ease-out;
}

.tab-btn[aria-selected="true"] .tab-ico {
  opacity: 1;
  color: var(--dp-accent, var(--_accent-fallback));
}

.tab-label {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tab-pin-dot {
  flex: 0 0 auto;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent-fallback));
  display: inline-block;
  margin-left: -1px;
}

/* 可展开的标签定制条（重命名 + 固定默认页） */
.customizer-collapse {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 220ms var(--_ease-out), opacity 180ms ease-out;
}

.customizer-collapse[data-open="true"] {
  grid-template-rows: 1fr;
  opacity: 1;
}

.customizer-inner {
  overflow: hidden;
}

.customizer-box {
  margin: 0 var(--_pad) 10px;
  padding: 9px 10px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.65);
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border: 1px solid var(--dp-line, var(--_line-fallback));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.customizer-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.customizer-field {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.45);
  border: 1px solid var(--dp-line, var(--_line-fallback));
  background: var(--dp-surface, var(--_surface-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  font-size: 12px;
  outline: none;
  transition: border-color 140ms ease-out;
}

.customizer-field:focus {
  border-color: var(--dp-accent, var(--_accent-fallback));
}

.mini-btn {
  appearance: none;
  height: 28px;
  padding: 0 9px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.45);
  border: 1px solid var(--dp-line, var(--_line-fallback));
  background: var(--dp-surface, var(--_surface-fallback));
  color: var(--dp-ink, var(--_ink-fallback));
  font-size: 11.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  cursor: pointer;
  flex: 0 0 auto;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
}

.mini-btn-ico {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
}

.mini-btn.primary {
  background: var(--dp-accent, var(--_accent-fallback));
  border-color: var(--dp-accent, var(--_accent-fallback));
  color: #ffffff;
}

.mini-btn[aria-pressed="true"] {
  border-color: var(--dp-accent, var(--_accent-fallback));
  color: var(--dp-accent, var(--_accent-fallback));
  background: color-mix(in srgb, var(--dp-accent, var(--_accent-fallback)) 10%, var(--dp-surface, var(--_surface-fallback)));
}

.mini-btn:active {
  transform: scale(0.96);
}

.mini-btn:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: 1px;
}

.customizer-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

/* 导航内容视口（按方向淡滑） */
.panels-viewport {
  position: relative;
  border-top: 1px solid var(--dp-line, var(--_line-fallback));
  overflow: hidden;
  min-height: 248px;
}

.page-panel {
  padding: 10px var(--_pad) 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.page-panel[data-state="hidden"] {
  display: none;
}

.page-panel[data-state="leaving"] {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

.page-panel[data-state="active"] {
  position: relative;
  z-index: 1;
}

/* 折叠分组 */
.nav-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.group-toggle {
  appearance: none;
  border: 0;
  background: transparent;
  width: 100%;
  padding: 4px 6px;
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.45);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  color: var(--dp-muted, var(--_muted-fallback));
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: color 140ms ease-out, background-color 140ms ease-out;
}

.group-toggle:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: -1px;
}

.group-head-left {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.group-chevron {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  transform: rotate(90deg);
  transition: transform 190ms var(--_ease-out);
}

.group-toggle[aria-expanded="false"] .group-chevron {
  transform: rotate(0deg);
}

.group-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.group-count {
  font-variant-numeric: tabular-nums;
  font-size: 10.5px;
  font-weight: 500;
  opacity: 0.85;
  flex: 0 0 auto;
}

.group-collapse {
  display: grid;
  grid-template-rows: 1fr;
  opacity: 1;
  transition: grid-template-rows 220ms var(--_ease-out), opacity 180ms ease-out;
}

.group-collapse[data-collapsed="true"] {
  grid-template-rows: 0fr;
  opacity: 0;
}

.group-collapse-inner {
  overflow: hidden;
  min-height: 0;
}

.nav-list {
  list-style: none;
  margin: 0;
  padding: 2px 0 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item-btn {
  position: relative;
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  width: 100%;
  padding: var(--_row-py) var(--_row-px) var(--_row-py) calc(var(--_row-px) + 3px);
  border-radius: calc(var(--dp-radius, var(--_radius-fallback)) * 0.52);
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  text-align: left;
  font-size: 13px;
  font-weight: 450;
  line-height: 1.3;
  color: var(--dp-ink, var(--_ink-fallback));
  cursor: pointer;
  transition: background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out, transform 110ms ease-out;
}

.nav-item-btn::before {
  content: "";
  position: absolute;
  left: 2px;
  top: 22%;
  bottom: 22%;
  width: 3px;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent-fallback));
  opacity: 0;
  transform: scaleY(0.45);
  transition: opacity 180ms ease-out, transform 200ms var(--_ease-out);
}

.nav-item-btn[aria-current="page"] {
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border-color: var(--dp-line, var(--_line-fallback));
  font-weight: 600;
}

.nav-item-btn[aria-current="page"]::before {
  opacity: 1;
  transform: scaleY(1);
}

.nav-item-btn:active {
  transform: scale(0.985);
}

.nav-item-btn:focus-visible {
  outline: 2px solid var(--dp-accent, var(--_accent-fallback));
  outline-offset: -1px;
}

.nav-ico {
  flex: 0 0 auto;
  display: inline-grid;
  place-items: center;
  color: var(--dp-muted, var(--_muted-fallback));
  transition: color 150ms ease-out;
}

.nav-item-btn[aria-current="page"] .nav-ico {
  color: var(--dp-accent, var(--_accent-fallback));
}

.nav-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-badge {
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 999px;
  color: var(--dp-muted, var(--_muted-fallback));
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
}

.nav-item-btn[aria-current="page"] .nav-badge {
  background: color-mix(in srgb, var(--dp-accent, var(--_accent-fallback)) 14%, var(--dp-surface, var(--_surface-fallback)));
  color: var(--dp-accent, var(--_accent-fallback));
}

/* 底部独立态回显条 */
.footer {
  padding: 8px var(--_pad);
  background: var(--dp-surface-subtle, var(--_subtle-fallback));
  border-top: 1px solid var(--dp-line, var(--_line-fallback));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  font-size: 11.5px;
  color: var(--dp-muted, var(--_muted-fallback));
}

.footer-crumb {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
}

.footer-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dp-accent, var(--_accent-fallback));
  flex: 0 0 auto;
}

.footer-path {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--dp-ink, var(--_ink-fallback));
  font-weight: 500;
}

.footer-pin {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--dp-muted, var(--_muted-fallback));
  white-space: nowrap;
}

.footer-pin-ico {
  color: var(--dp-accent, var(--_accent-fallback));
  display: inline-grid;
  place-items: center;
}

@media (hover: hover) and (pointer: fine) {
  .icon-btn:hover {
    background: var(--dp-surface-subtle, var(--_subtle-fallback));
    color: var(--dp-ink, var(--_ink-fallback));
  }
  .icon-btn[aria-pressed="true"]:hover {
    background: color-mix(in srgb, var(--dp-accent, var(--_accent-fallback)) 18%, transparent);
    color: var(--dp-accent, var(--_accent-fallback));
  }
  .tab-btn:hover {
    color: var(--dp-ink, var(--_ink-fallback));
  }
  .mini-btn:hover {
    border-color: var(--dp-muted, var(--_muted-fallback));
  }
  .mini-btn.primary:hover {
    filter: brightness(1.06);
  }
  .group-toggle:hover {
    color: var(--dp-ink, var(--_ink-fallback));
    background: var(--dp-surface-subtle, var(--_subtle-fallback));
  }
  .nav-item-btn:hover {
    background: color-mix(in srgb, var(--dp-surface-subtle, var(--_subtle-fallback)) 75%, transparent);
  }
  .nav-item-btn[aria-current="page"]:hover {
    background: var(--dp-surface-subtle, var(--_subtle-fallback));
  }
}

@media (prefers-reduced-motion: reduce) {
  .sidebar,
  .tab-thumb,
  .tab-thumb::after,
  .tab-btn,
  .tab-ico,
  .icon-btn,
  .mini-btn,
  .customizer-collapse,
  .group-toggle,
  .group-chevron,
  .group-collapse,
  .nav-item-btn,
  .nav-item-btn::before,
  .nav-ico {
    transition: none !important;
  }
}

:host([reduced-motion]) .sidebar,
:host([reduced-motion]) .tab-thumb,
:host([reduced-motion]) .tab-thumb::after,
:host([reduced-motion]) .tab-btn,
:host([reduced-motion]) .tab-ico,
:host([reduced-motion]) .icon-btn,
:host([reduced-motion]) .mini-btn,
:host([reduced-motion]) .customizer-collapse,
:host([reduced-motion]) .group-toggle,
:host([reduced-motion]) .group-chevron,
:host([reduced-motion]) .group-collapse,
:host([reduced-motion]) .nav-item-btn,
:host([reduced-motion]) .nav-item-btn::before,
:host([reduced-motion]) .nav-ico {
  transition: none !important;
}
`;

export class DpSidebarPageTabs extends HTMLElement {
  static get observedAttributes() {
    return ["active", "pinned", "lang", "density", "theme", "reduced-motion", "customizing", "workspace"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._built = false;
    this._ac = null;
    this._ro = null;
    this._rafId = 0;
    this._focusRafId = 0;
    this._exitTimer = 0;
    this._announceTimer = 0;
    this._dragResetTimer = 0;
    this._dragState = null;
    this._leavingPanelEl = null;

    this._lang = "zh";
    this._customPages = null;
    this._pages = clonePages(DEFAULT_PRESETS.zh.pages);
    this._activeId = this._pages[0].id;
    this._pinnedId = this._pages[0].id;
    this._selectedByPage = new Map();
    this._collapsedByPage = new Map();
    this._customizing = false;

    this._seedStateFromPages();
  }

  _seedStateFromPages() {
    this._selectedByPage.clear();
    this._collapsedByPage.clear();
    for (const page of this._pages) {
      const firstItem = page.groups[0]?.items[0]?.id ?? "";
      this._selectedByPage.set(page.id, page.defaultSelected || firstItem);
      const colSet = new Set();
      for (const g of page.groups) {
        if (g.collapsed) colSet.add(g.id);
      }
      this._collapsedByPage.set(page.id, colSet);
    }
    if (!this._pages.some((p) => p.id === this._activeId)) {
      this._activeId = this._pages[0]?.id ?? "";
    }
    if (!this._pages.some((p) => p.id === this._pinnedId)) {
      this._pinnedId = this._pages[0]?.id ?? "";
    }
  }

  _dict() {
    return this._lang === "en" ? DEFAULT_PRESETS.en : DEFAULT_PRESETS.zh;
  }

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  get pages() {
    return clonePages(this._pages);
  }

  set pages(list) {
    if (!Array.isArray(list) || list.length === 0) return;
    this._customPages = clonePages(list);
    this._pages = clonePages(list);
    this._seedStateFromPages();
    if (this._built) this._renderAll();
  }

  get active() {
    return this._activeId;
  }

  set active(id) {
    this.selectPage(String(id));
  }

  get pinned() {
    return this._pinnedId;
  }

  set pinned(id) {
    this.pinPage(String(id));
  }

  connectedCallback() {
    this._syncInitialAttributes();
    if (!this._built) {
      this._buildShell();
      this._built = true;
    }
    this._renderAll();
    this._bindEvents();
    this._setupResizeObserver();
    this._scheduleThumbSync(true);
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
    if (this._focusRafId) {
      cancelAnimationFrame(this._focusRafId);
      this._focusRafId = 0;
    }
    if (this._exitTimer) {
      clearTimeout(this._exitTimer);
      this._exitTimer = 0;
    }
    if (this._announceTimer) {
      clearTimeout(this._announceTimer);
      this._announceTimer = 0;
    }
    if (this._dragResetTimer) {
      clearTimeout(this._dragResetTimer);
      this._dragResetTimer = 0;
    }
    this._cancelPanelAnimations();
    this._dragState = null;
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "lang") {
      const nextLang = newValue === "en" ? "en" : "zh";
      if (nextLang !== this._lang) {
        this._lang = nextLang;
        if (!this._customPages) {
          this._pages = clonePages(this._dict().pages);
          this._seedStateFromPages();
        }
        if (this._built) this._renderAll();
      }
      return;
    }
    if (name === "active" && newValue && this._built) {
      this.selectPage(newValue, { silent: true });
      return;
    }
    if (name === "pinned" && newValue && this._built) {
      if (this._pages.some((p) => p.id === newValue)) {
        this._pinnedId = newValue;
        this._updateTabsDOM();
        this._updateCustomizerDOM();
        this._updateFooterDOM();
      }
      return;
    }
    if (name === "customizing") {
      this._customizing = newValue !== null && newValue !== "false";
      if (this._built) this._updateCustomizerDOM();
      return;
    }
    if (name === "workspace" && this._built) {
      this._updateHeaderDOM();
      return;
    }
    if (name === "density" && this._built) {
      this._scheduleThumbSync(true);
    }
  }

  _syncInitialAttributes() {
    const langAttr = this.getAttribute("lang");
    if (langAttr === "en" || langAttr === "zh") {
      if (langAttr !== this._lang) {
        this._lang = langAttr;
        if (!this._customPages) {
          this._pages = clonePages(this._dict().pages);
          this._seedStateFromPages();
        }
      }
    }
    const act = this.getAttribute("active");
    if (act && this._pages.some((p) => p.id === act)) this._activeId = act;
    const pin = this.getAttribute("pinned");
    if (pin && this._pages.some((p) => p.id === pin)) this._pinnedId = pin;
    const cust = this.getAttribute("customizing");
    this._customizing = cust !== null && cust !== "false";
  }

  _buildShell() {
    const root = this.shadowRoot;
    root.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = STYLE_CSS;

    const sidebar = document.createElement("aside");
    sidebar.className = "sidebar";
    sidebar.setAttribute("part", "sidebar");

    sidebar.innerHTML = `
      <header class="header">
        <div class="brand">
          <span class="brand-mark">${svgIcon("workspace", 15)}</span>
          <div class="brand-text">
            <span class="brand-title" data-el="brand-title"></span>
            <span class="brand-sub" data-el="brand-sub"></span>
          </div>
        </div>
        <div class="header-actions">
          <button type="button" class="icon-btn" data-el="customize-btn" aria-pressed="false">${svgIcon("sliders", 15)}</button>
        </div>
      </header>
      <div class="rail-wrap">
        <div class="tab-rail" role="tablist" data-el="tab-rail">
          <div class="tab-thumb" data-el="tab-thumb" aria-hidden="true"></div>
        </div>
      </div>
      <div class="customizer-collapse" data-el="customizer" data-open="false" data-dp-clip-ok="1">
        <div class="customizer-inner" data-el="customizer-inner" data-dp-clip-ok="1">
          <div class="customizer-box">
            <div class="customizer-row">
              <input type="text" class="customizer-field" data-el="rename-input" maxlength="12" autocomplete="off" spellcheck="false" />
              <button type="button" class="mini-btn primary" data-el="rename-save"></button>
            </div>
            <div class="customizer-meta">
              <button type="button" class="mini-btn" data-el="pin-btn" aria-pressed="false"></button>
              <button type="button" class="mini-btn" data-el="reset-btn"></button>
            </div>
          </div>
        </div>
      </div>
      <div class="panels-viewport" data-el="viewport" data-dp-clip-ok="1"></div>
      <footer class="footer">
        <div class="footer-crumb">
          <span class="footer-dot" aria-hidden="true"></span>
          <span class="footer-path" data-el="footer-path"></span>
        </div>
        <div class="footer-pin" data-el="footer-pin"></div>
      </footer>
      <div class="sr-only" aria-live="polite" aria-atomic="true" data-el="live"></div>
    `;

    root.append(style, sidebar);

    this._els = {
      sidebar,
      brandTitle: sidebar.querySelector('[data-el="brand-title"]'),
      brandSub: sidebar.querySelector('[data-el="brand-sub"]'),
      customizeBtn: sidebar.querySelector('[data-el="customize-btn"]'),
      tabRail: sidebar.querySelector('[data-el="tab-rail"]'),
      tabThumb: sidebar.querySelector('[data-el="tab-thumb"]'),
      customizer: sidebar.querySelector('[data-el="customizer"]'),
      customizerInner: sidebar.querySelector('[data-el="customizer-inner"]'),
      renameInput: sidebar.querySelector('[data-el="rename-input"]'),
      renameSave: sidebar.querySelector('[data-el="rename-save"]'),
      pinBtn: sidebar.querySelector('[data-el="pin-btn"]'),
      resetBtn: sidebar.querySelector('[data-el="reset-btn"]'),
      viewport: sidebar.querySelector('[data-el="viewport"]'),
      footerPath: sidebar.querySelector('[data-el="footer-path"]'),
      footerPin: sidebar.querySelector('[data-el="footer-pin"]'),
      live: sidebar.querySelector('[data-el="live"]'),
    };
  }

  _renderAll() {
    this._updateHeaderDOM();
    this._renderTabsDOM();
    this._renderPanelsDOM();
    this._updateCustomizerDOM();
    this._updateFooterDOM();
    this._scheduleThumbSync(true);
  }

  _updateHeaderDOM() {
    const d = this._dict();
    this._els.brandTitle.textContent = this.getAttribute("workspace") || d.workspace;
    this._els.brandSub.textContent = d.subtitle;
    this._els.customizeBtn.title = d.customize;
    this._els.customizeBtn.setAttribute("aria-label", d.customize);
    this._els.tabRail.setAttribute("aria-label", d.tabListLabel);
  }

  _renderTabsDOM() {
    const rail = this._els.tabRail;
    rail.style.setProperty("--_tab-count", String(this._pages.length));
    for (const old of rail.querySelectorAll(".tab-btn")) old.remove();

    this._pages.forEach((page, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.setAttribute("role", "tab");
      btn.id = `tab-${page.id}`;
      btn.setAttribute("aria-controls", `panel-${page.id}`);
      btn.dataset.pageId = page.id;
      btn.dataset.index = String(index);

      const ico = document.createElement("span");
      ico.className = "tab-ico";
      ico.innerHTML = svgIcon(page.icon, 14);

      const lbl = document.createElement("span");
      lbl.className = "tab-label";
      lbl.textContent = page.label;

      btn.append(ico, lbl);

      if (page.id === this._pinnedId) {
        const pinDot = document.createElement("span");
        pinDot.className = "tab-pin-dot";
        pinDot.setAttribute("aria-hidden", "true");
        btn.append(pinDot);
      }

      const selected = page.id === this._activeId;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;

      rail.append(btn);
    });
  }

  _updateTabsDOM() {
    const btns = this._els.tabRail.querySelectorAll(".tab-btn");
    btns.forEach((btn) => {
      const id = btn.dataset.pageId;
      const page = this._pages.find((p) => p.id === id);
      if (!page) return;
      const selected = id === this._activeId;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
      const lbl = btn.querySelector(".tab-label");
      if (lbl) lbl.textContent = page.label;

      const existingDot = btn.querySelector(".tab-pin-dot");
      const isPinned = id === this._pinnedId;
      if (isPinned && !existingDot) {
        const pinDot = document.createElement("span");
        pinDot.className = "tab-pin-dot";
        pinDot.setAttribute("aria-hidden", "true");
        btn.append(pinDot);
      } else if (!isPinned && existingDot) {
        existingDot.remove();
      }
    });
  }

  _renderPanelsDOM() {
    const viewport = this._els.viewport;
    viewport.innerHTML = "";
    const d = this._dict();

    for (const page of this._pages) {
      const panel = document.createElement("section");
      panel.className = "page-panel";
      panel.setAttribute("role", "tabpanel");
      panel.id = `panel-${page.id}`;
      panel.setAttribute("aria-labelledby", `tab-${page.id}`);
      panel.dataset.pageId = page.id;

      const isActive = page.id === this._activeId;
      panel.dataset.state = isActive ? "active" : "hidden";
      panel.setAttribute("aria-hidden", isActive ? "false" : "true");
      panel.inert = !isActive;

      const collapsedSet = this._collapsedByPage.get(page.id) ?? new Set();
      const selectedItemId = this._selectedByPage.get(page.id) ?? "";

      for (const group of page.groups) {
        const isCollapsed = collapsedSet.has(group.id);
        const groupEl = document.createElement("div");
        groupEl.className = "nav-group";
        groupEl.dataset.groupId = group.id;

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "group-toggle";
        toggleBtn.dataset.action = "toggle-group";
        toggleBtn.dataset.pageId = page.id;
        toggleBtn.dataset.groupId = group.id;
        toggleBtn.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
        toggleBtn.setAttribute("aria-controls", `grp-${page.id}-${group.id}`);

        const headLeft = document.createElement("span");
        headLeft.className = "group-head-left";
        const chev = document.createElement("span");
        chev.className = "group-chevron";
        chev.innerHTML = svgIcon("chevron", 12);
        const gName = document.createElement("span");
        gName.className = "group-name";
        gName.textContent = group.label;
        headLeft.append(chev, gName);

        const gCount = document.createElement("span");
        gCount.className = "group-count";
        gCount.textContent = String(group.items.length);

        toggleBtn.append(headLeft, gCount);

        const collapseWrap = document.createElement("div");
        collapseWrap.className = "group-collapse";
        collapseWrap.id = `grp-${page.id}-${group.id}`;
        collapseWrap.dataset.collapsed = isCollapsed ? "true" : "false";
        collapseWrap.setAttribute("data-dp-clip-ok", "1");

        const collapseInner = document.createElement("div");
        collapseInner.className = "group-collapse-inner";
        collapseInner.setAttribute("data-dp-clip-ok", "1");
        collapseInner.inert = isCollapsed;
        collapseInner.setAttribute("aria-hidden", isCollapsed ? "true" : "false");

        const ul = document.createElement("ul");
        ul.className = "nav-list";
        ul.setAttribute("aria-label", `${group.label} · ${d.navLabel}`);

        for (const item of group.items) {
          const li = document.createElement("li");
          const itemBtn = document.createElement("button");
          itemBtn.type = "button";
          itemBtn.className = "nav-item-btn";
          itemBtn.dataset.action = "select-item";
          itemBtn.dataset.pageId = page.id;
          itemBtn.dataset.itemId = item.id;
          if (item.id === selectedItemId) {
            itemBtn.setAttribute("aria-current", "page");
          }

          const ico = document.createElement("span");
          ico.className = "nav-ico";
          ico.innerHTML = svgIcon(item.icon, 15);

          const lbl = document.createElement("span");
          lbl.className = "nav-label";
          lbl.textContent = item.label;

          itemBtn.append(ico, lbl);

          if (item.badge) {
            const badge = document.createElement("span");
            badge.className = "nav-badge";
            badge.textContent = item.badge;
            itemBtn.append(badge);
          }

          li.append(itemBtn);
          ul.append(li);
        }

        collapseInner.append(ul);
        collapseWrap.append(collapseInner);
        groupEl.append(toggleBtn, collapseWrap);
        panel.append(groupEl);
      }

      viewport.append(panel);
    }
  }

  _updateCustomizerDOM() {
    const d = this._dict();
    const activePage = this._pages.find((p) => p.id === this._activeId);
    const isPinned = this._activeId === this._pinnedId;

    this._els.customizeBtn.setAttribute("aria-pressed", this._customizing ? "true" : "false");
    this._els.customizer.dataset.open = this._customizing ? "true" : "false";
    this._els.customizerInner.inert = !this._customizing;
    this._els.customizerInner.setAttribute("aria-hidden", this._customizing ? "false" : "true");

    this._els.renameInput.setAttribute("aria-label", d.renameLabel);
    this._els.renameInput.placeholder = d.renamePlaceholder;
    if (this.shadowRoot.activeElement !== this._els.renameInput && activePage) {
      this._els.renameInput.value = activePage.label;
    }

    this._els.renameSave.textContent = d.applyRename;

    this._els.pinBtn.setAttribute("aria-pressed", isPinned ? "true" : "false");
    this._els.pinBtn.innerHTML = "";
    const pinIcoWrap = document.createElement("span");
    pinIcoWrap.className = "mini-btn-ico";
    pinIcoWrap.innerHTML = svgIcon(isPinned ? "pinSolid" : "pin", 13);
    const pinText = document.createElement("span");
    pinText.textContent = isPinned ? d.pinnedPage : d.pinPage;
    this._els.pinBtn.append(pinIcoWrap, pinText);

    this._els.resetBtn.innerHTML = "";
    const rstIcoWrap = document.createElement("span");
    rstIcoWrap.className = "mini-btn-ico";
    rstIcoWrap.innerHTML = svgIcon("reset", 13);
    const rstText = document.createElement("span");
    rstText.textContent = d.resetAll;
    this._els.resetBtn.append(rstIcoWrap, rstText);
  }

  _updateFooterDOM() {
    const activePage = this._pages.find((p) => p.id === this._activeId);
    const pinnedPage = this._pages.find((p) => p.id === this._pinnedId);
    const selectedId = this._selectedByPage.get(this._activeId) ?? "";
    let selectedLabel = "";
    if (activePage) {
      for (const g of activePage.groups) {
        const hit = g.items.find((it) => it.id === selectedId);
        if (hit) {
          selectedLabel = hit.label;
          break;
        }
      }
    }
    const pathText = activePage
      ? selectedLabel
        ? `${activePage.label} / ${selectedLabel}`
        : activePage.label
      : "";
    this._els.footerPath.textContent = pathText;

    this._els.footerPin.innerHTML = "";
    if (pinnedPage) {
      const ico = document.createElement("span");
      ico.className = "footer-pin-ico";
      ico.innerHTML = svgIcon("pinSolid", 12);
      const txt = document.createElement("span");
      txt.textContent = pinnedPage.label;
      this._els.footerPin.append(ico, txt);
    }
  }

  _announce(msg) {
    if (!this._els?.live) return;
    if (this._announceTimer) {
      clearTimeout(this._announceTimer);
      this._announceTimer = 0;
    }
    this._els.live.textContent = "";
    this._announceTimer = setTimeout(() => {
      this._announceTimer = 0;
      if (this._els?.live) this._els.live.textContent = msg;
    }, 20);
  }

  _scheduleThumbSync(noAnim = false) {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._rafId = requestAnimationFrame(() => {
      this._rafId = 0;
      this._syncThumbPosition(noAnim);
    });
  }

  _syncThumbPosition(noAnim = false) {
    const rail = this._els?.tabRail;
    const thumb = this._els?.tabThumb;
    if (!rail || !thumb) return;

    const activeBtn = rail.querySelector(`.tab-btn[data-page-id="${CSS.escape(this._activeId)}"]`);
    if (!activeBtn) return;

    if (noAnim) rail.dataset.noAnim = "true";
    const x = activeBtn.offsetLeft;
    const w = activeBtn.offsetWidth;
    if (w > 0) {
      thumb.style.width = `${w}px`;
      thumb.style.transform = `translate3d(${x}px, 0, 0)`;
    }
    if (noAnim) {
      void thumb.offsetWidth;
      delete rail.dataset.noAnim;
    }
  }

  _setupResizeObserver() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (typeof ResizeObserver === "undefined" || !this._els?.tabRail) return;
    this._ro = new ResizeObserver(() => {
      if (!this._dragState?.moved) {
        this._syncThumbPosition(true);
      }
    });
    this._ro.observe(this._els.tabRail);
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;
    const root = this.shadowRoot;

    // 点击委托
    root.addEventListener(
      "click",
      (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        const customizeBtn = target.closest('[data-el="customize-btn"]');
        if (customizeBtn) {
          this._setCustomizing(!this._customizing, true);
          return;
        }

        const saveBtn = target.closest('[data-el="rename-save"]');
        if (saveBtn) {
          this._commitRenameFromInput();
          return;
        }

        const pinBtn = target.closest('[data-el="pin-btn"]');
        if (pinBtn) {
          this.pinPage(this._activeId);
          return;
        }

        const resetBtn = target.closest('[data-el="reset-btn"]');
        if (resetBtn) {
          this.reset();
          return;
        }

        const tabBtn = target.closest(".tab-btn");
        if (tabBtn && tabBtn.dataset.pageId) {
          if (this._dragState?.justCommitted) return;
          this.selectPage(tabBtn.dataset.pageId);
          return;
        }

        const groupBtn = target.closest('[data-action="toggle-group"]');
        if (groupBtn && groupBtn.dataset.pageId && groupBtn.dataset.groupId) {
          this.toggleGroup(groupBtn.dataset.pageId, groupBtn.dataset.groupId);
          return;
        }

        const itemBtn = target.closest('[data-action="select-item"]');
        if (itemBtn && itemBtn.dataset.pageId && itemBtn.dataset.itemId) {
          this.selectItem(itemBtn.dataset.pageId, itemBtn.dataset.itemId);
        }
      },
      { signal }
    );

    // 双击标签直接进入重命名
    this._els.tabRail.addEventListener(
      "dblclick",
      (e) => {
        const tabBtn = e.target instanceof Element ? e.target.closest(".tab-btn") : null;
        if (!tabBtn || !tabBtn.dataset.pageId) return;
        this.selectPage(tabBtn.dataset.pageId);
        this._setCustomizing(true, true);
      },
      { signal }
    );

    // 胶囊滑块跟手拖拽切换
    this._els.tabRail.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        const tabBtn = e.target instanceof Element ? e.target.closest(".tab-btn") : null;
        if (!tabBtn) return;

        const rail = this._els.tabRail;
        const railRect = rail.getBoundingClientRect();
        const tabs = [...rail.querySelectorAll(".tab-btn")];
        const activeBtn = tabs.find((b) => b.dataset.pageId === this._activeId) || tabBtn;
        const thumbWidth = activeBtn.offsetWidth;
        const minX = 3;
        const maxX = Math.max(minX, railRect.width - thumbWidth - 3);

        this._dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startThumbX: activeBtn.offsetLeft,
          thumbWidth,
          railRect,
          minX,
          maxX,
          moved: false,
          previewId: this._activeId,
          justCommitted: false,
        };
      },
      { signal }
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        const ds = this._dragState;
        if (!ds || e.pointerId !== ds.pointerId) return;
        const dx = e.clientX - ds.startX;
        if (!ds.moved && Math.abs(dx) < 6) return;

        if (!ds.moved) {
          ds.moved = true;
          this._els.tabRail.dataset.dragging = "true";
        }

        // 跟手位置，边缘带轻微橡皮筋阻尼（最多越界 2.5px）
        const rawX = e.clientX - ds.railRect.left - ds.thumbWidth / 2;
        let clampedX = rawX;
        if (rawX < ds.minX) clampedX = ds.minX - Math.min(2.5, (ds.minX - rawX) * 0.16);
        else if (rawX > ds.maxX) clampedX = ds.maxX + Math.min(2.5, (rawX - ds.maxX) * 0.16);

        this._els.tabThumb.style.width = `${ds.thumbWidth}px`;
        this._els.tabThumb.style.transform = `translate3d(${clampedX}px, 0, 0)`;

        // 计算滑块中心当前命中的标签
        const centerX = clampedX + ds.thumbWidth / 2;
        const tabs = [...this._els.tabRail.querySelectorAll(".tab-btn")];
        let nearest = tabs[0];
        let bestDist = Infinity;
        for (const t of tabs) {
          const mid = t.offsetLeft + t.offsetWidth / 2;
          const dist = Math.abs(centerX - mid);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = t;
          }
        }
        const hitId = nearest?.dataset.pageId ?? this._activeId;
        if (hitId !== ds.previewId) {
          ds.previewId = hitId;
          tabs.forEach((t) => {
            if (t.dataset.pageId === hitId) t.dataset.preview = "true";
            else delete t.dataset.preview;
          });
        }
      },
      { signal }
    );

    const finishDrag = (e, cancelled = false) => {
      const ds = this._dragState;
      if (!ds || (e && e.pointerId !== ds.pointerId)) return;
      const wasMoved = ds.moved;
      const targetId = ds.previewId;
      delete this._els.tabRail.dataset.dragging;
      this._els.tabRail.querySelectorAll(".tab-btn").forEach((t) => delete t.dataset.preview);

      if (wasMoved) {
        this._dragState = { justCommitted: true };
        if (this._dragResetTimer) clearTimeout(this._dragResetTimer);
        this._dragResetTimer = setTimeout(() => {
          this._dragResetTimer = 0;
          if (this._dragState?.justCommitted) this._dragState = null;
        }, 0);
        if (!cancelled && targetId && targetId !== this._activeId) {
          this.selectPage(targetId);
        } else {
          this._syncThumbPosition(false);
        }
      } else {
        this._dragState = null;
      }
    };

    window.addEventListener("pointerup", (e) => finishDrag(e, false), { signal });
    window.addEventListener("pointercancel", (e) => finishDrag(e, true), { signal });

    // 标签轨键盘导航
    this._els.tabRail.addEventListener(
      "keydown",
      (e) => {
        const tabs = [...this._els.tabRail.querySelectorAll(".tab-btn")];
        if (!tabs.length) return;
        const currentIndex = tabs.findIndex((b) => b.dataset.pageId === this._activeId);
        let nextIndex = -1;

        if (e.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIndex = 0;
        else if (e.key === "End") nextIndex = tabs.length - 1;
        else if (e.key === "F2") {
          e.preventDefault();
          this._setCustomizing(true, true);
          return;
        } else if ((e.key === "p" || e.key === "P") && e.altKey) {
          e.preventDefault();
          this.pinPage(this._activeId);
          return;
        }

        if (nextIndex >= 0) {
          e.preventDefault();
          const nextId = tabs[nextIndex].dataset.pageId;
          this.selectPage(nextId, { focus: true });
        }
      },
      { signal }
    );

    // 导航面板内上下方向键导航
    this._els.viewport.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
        const activePanel = this._els.viewport.querySelector('.page-panel[data-state="active"]');
        if (!activePanel) return;
        const focusables = [...activePanel.querySelectorAll(".group-toggle, .nav-item-btn")].filter((el) => {
          const inner = el.closest(".group-collapse-inner");
          return !inner || !inner.inert;
        });
        if (!focusables.length) return;
        const idx = focusables.indexOf(this.shadowRoot.activeElement);
        if (idx === -1) return;

        e.preventDefault();
        let nextIdx = idx;
        if (e.key === "ArrowDown") nextIdx = (idx + 1) % focusables.length;
        else if (e.key === "ArrowUp") nextIdx = (idx - 1 + focusables.length) % focusables.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = focusables.length - 1;
        focusables[nextIdx].focus();
      },
      { signal }
    );

    // 重命名输入框回车提交 / Esc 取消
    this._els.renameInput.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this._commitRenameFromInput();
        } else if (e.key === "Escape") {
          e.preventDefault();
          this._setCustomizing(false);
          const activeTab = this._els.tabRail.querySelector(`.tab-btn[data-page-id="${CSS.escape(this._activeId)}"]`);
          activeTab?.focus();
        }
      },
      { signal }
    );
  }

  _setCustomizing(open, focusInput = false) {
    this._customizing = Boolean(open);
    this._updateCustomizerDOM();
    if (this._focusRafId) {
      cancelAnimationFrame(this._focusRafId);
      this._focusRafId = 0;
    }
    if (this._customizing && focusInput) {
      this._focusRafId = requestAnimationFrame(() => {
        this._focusRafId = 0;
        this._els.renameInput?.focus();
        this._els.renameInput?.select();
      });
    }
  }

  _commitRenameFromInput() {
    const val = this._els.renameInput?.value?.trim() ?? "";
    if (!val) return;
    this.renamePage(this._activeId, val);
  }

  _cancelPanelAnimations() {
    if (this._exitTimer) {
      clearTimeout(this._exitTimer);
      this._exitTimer = 0;
    }
    if (this._leavingPanelEl) {
      for (const a of this._leavingPanelEl.getAnimations?.() || []) a.cancel();
      this._leavingPanelEl.dataset.state = "hidden";
      this._leavingPanelEl.setAttribute("aria-hidden", "true");
      this._leavingPanelEl.inert = true;
      this._leavingPanelEl = null;
    }
    const activePanel = this._els?.viewport?.querySelector('.page-panel[data-state="active"]');
    if (activePanel) {
      for (const a of activePanel.getAnimations?.() || []) a.cancel();
    }
  }

  selectPage(pageId, { focus = false, silent = false } = {}) {
    const nextIdx = this._pages.findIndex((p) => p.id === pageId);
    if (nextIdx === -1) return;
    const prevId = this._activeId;
    if (prevId === pageId) {
      this._syncThumbPosition(false);
      if (focus) {
        this._els?.tabRail?.querySelector(`.tab-btn[data-page-id="${CSS.escape(pageId)}"]`)?.focus();
      }
      return;
    }

    const prevIdx = this._pages.findIndex((p) => p.id === prevId);
    const direction = nextIdx >= prevIdx ? 1 : -1;
    this._activeId = pageId;

    if (!this._built) return;

    this._updateTabsDOM();
    this._syncThumbPosition(false);
    this._animatePanelSwitch(prevId, pageId, direction);
    this._updateCustomizerDOM();
    this._updateFooterDOM();

    if (focus) {
      this._els.tabRail.querySelector(`.tab-btn[data-page-id="${CSS.escape(pageId)}"]`)?.focus();
    }

    const nextPage = this._pages[nextIdx];
    const selectedItemId = this._selectedByPage.get(pageId) ?? "";
    if (!silent) {
      this._announce(
        this._lang === "en" ? `Switched to ${nextPage.label} page` : `已切换到「${nextPage.label}」页`
      );
      this.dispatchEvent(
        new CustomEvent("dp-page-change", {
          bubbles: true,
          composed: true,
          detail: { pageId, prevPageId: prevId, index: nextIdx, direction, selectedItemId },
        })
      );
    }
  }

  _animatePanelSwitch(prevId, nextId, direction) {
    this._cancelPanelAnimations();
    const viewport = this._els.viewport;
    const prevPanel = viewport.querySelector(`.page-panel[data-page-id="${CSS.escape(prevId)}"]`);
    const nextPanel = viewport.querySelector(`.page-panel[data-page-id="${CSS.escape(nextId)}"]`);
    if (!nextPanel) return;

    const reduced = this._isReducedMotion() || typeof nextPanel.animate !== "function";

    if (prevPanel && !reduced) {
      prevPanel.dataset.state = "leaving";
      prevPanel.setAttribute("aria-hidden", "true");
      prevPanel.inert = true;
      this._leavingPanelEl = prevPanel;

      prevPanel.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
          { opacity: 0, transform: `translate3d(${-direction * 12}px, 0, 0)` },
        ],
        { duration: 140, easing: "ease-out", fill: "forwards" }
      );

      this._exitTimer = setTimeout(() => {
        this._exitTimer = 0;
        if (this._leavingPanelEl === prevPanel) {
          for (const a of prevPanel.getAnimations?.() || []) a.cancel();
          prevPanel.dataset.state = "hidden";
          this._leavingPanelEl = null;
        }
      }, 150);
    } else if (prevPanel) {
      prevPanel.dataset.state = "hidden";
      prevPanel.setAttribute("aria-hidden", "true");
      prevPanel.inert = true;
    }

    nextPanel.dataset.state = "active";
    nextPanel.setAttribute("aria-hidden", "false");
    nextPanel.inert = false;

    if (!reduced) {
      nextPanel.animate(
        [
          { opacity: 0, transform: `translate3d(${direction * 14}px, 0, 0)` },
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );
    }
  }

  toggleGroup(pageId, groupId) {
    const colSet = this._collapsedByPage.get(pageId);
    if (!colSet) return;
    const willCollapse = !colSet.has(groupId);
    if (willCollapse) colSet.add(groupId);
    else colSet.delete(groupId);

    if (this._built) {
      const panel = this._els.viewport.querySelector(`.page-panel[data-page-id="${CSS.escape(pageId)}"]`);
      const groupEl = panel?.querySelector(`.nav-group[data-group-id="${CSS.escape(groupId)}"]`);
      if (groupEl) {
        const toggleBtn = groupEl.querySelector(".group-toggle");
        const wrap = groupEl.querySelector(".group-collapse");
        const inner = groupEl.querySelector(".group-collapse-inner");
        toggleBtn?.setAttribute("aria-expanded", willCollapse ? "false" : "true");
        if (wrap) wrap.dataset.collapsed = willCollapse ? "true" : "false";
        if (inner) {
          inner.inert = willCollapse;
          inner.setAttribute("aria-hidden", willCollapse ? "true" : "false");
        }
      }
    }

    const page = this._pages.find((p) => p.id === pageId);
    const grp = page?.groups.find((g) => g.id === groupId);
    if (grp) {
      this._announce(
        this._lang === "en"
          ? `${grp.label} ${willCollapse ? "collapsed" : "expanded"}`
          : `分组「${grp.label}」已${willCollapse ? "收起" : "展开"}`
      );
    }

    this.dispatchEvent(
      new CustomEvent("dp-group-toggle", {
        bubbles: true,
        composed: true,
        detail: { pageId, groupId, collapsed: willCollapse },
      })
    );
  }

  selectItem(pageId, itemId) {
    const page = this._pages.find((p) => p.id === pageId);
    if (!page) return;
    let foundItem = null;
    for (const g of page.groups) {
      const hit = g.items.find((it) => it.id === itemId);
      if (hit) {
        foundItem = hit;
        break;
      }
    }
    if (!foundItem) return;

    this._selectedByPage.set(pageId, itemId);
    if (this._built) {
      const panel = this._els.viewport.querySelector(`.page-panel[data-page-id="${CSS.escape(pageId)}"]`);
      if (panel) {
        panel.querySelectorAll(".nav-item-btn").forEach((btn) => {
          if (btn.dataset.itemId === itemId) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
      }
      if (pageId === this._activeId) this._updateFooterDOM();
    }

    this._announce(
      this._lang === "en"
        ? `Selected ${foundItem.label} in ${page.label}`
        : `在「${page.label}」页选中「${foundItem.label}」`
    );

    this.dispatchEvent(
      new CustomEvent("dp-item-select", {
        bubbles: true,
        composed: true,
        detail: { pageId, itemId, label: foundItem.label },
      })
    );
  }

  renamePage(pageId, newLabel) {
    const trimmed = String(newLabel ?? "").trim().slice(0, 12);
    if (!trimmed) return;
    const page = this._pages.find((p) => p.id === pageId);
    if (!page) return;
    const prevLabel = page.label;
    if (prevLabel === trimmed) return;

    page.label = trimmed;
    if (this._built) {
      this._updateTabsDOM();
      this._updateCustomizerDOM();
      this._updateFooterDOM();
      this._scheduleThumbSync(false);
    }

    this._announce(
      this._lang === "en" ? `Renamed tab to ${trimmed}` : `标签页已重命名为「${trimmed}」`
    );

    this.dispatchEvent(
      new CustomEvent("dp-page-rename", {
        bubbles: true,
        composed: true,
        detail: { pageId, label: trimmed, prevLabel },
      })
    );
  }

  pinPage(pageId) {
    const page = this._pages.find((p) => p.id === pageId);
    if (!page) return;
    this._pinnedId = pageId;
    if (this._built) {
      this._updateTabsDOM();
      this._updateCustomizerDOM();
      this._updateFooterDOM();
      this._scheduleThumbSync(false);
    }

    this._announce(
      this._lang === "en" ? `Pinned ${page.label} as home page` : `已固定「${page.label}」为默认首页`
    );

    this.dispatchEvent(
      new CustomEvent("dp-page-pin", {
        bubbles: true,
        composed: true,
        detail: { pageId, pinned: true },
      })
    );
  }

  reset() {
    this._pages = clonePages(this._customPages || this._dict().pages);
    this._activeId = this._pages[0]?.id ?? "";
    this._pinnedId = this._pages[0]?.id ?? "";
    this._seedStateFromPages();
    if (this._built) {
      this._cancelPanelAnimations();
      this._renderAll();
    }
    this._announce(this._lang === "en" ? "Restored default sidebar tabs" : "已恢复默认侧边栏标签页");
  }
}

if (!customElements.get("dp-sidebar-page-tabs")) {
  customElements.define("dp-sidebar-page-tabs", DpSidebarPageTabs);
}
