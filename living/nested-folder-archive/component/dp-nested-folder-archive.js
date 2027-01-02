/**
 * <dp-nested-folder-archive> — 四层嵌套文件夹悬停钻入归档工作台
 *
 * 交互形态参考 David Oti（@iamdavidoti）公开演示（https://x.com/i/status/2132438490533233081），
 * 全部代码、矢量图标、四层目录结构与文案均为原创零依赖原生 Web Component。
 *
 * 属性：
 *   mode="cascade" | "deck"   级联透视（默认）或单层下钻
 *   dwell="340"               悬停停驻自动钻入延时（ms，默认 340，范围 160–800）
 *   theme="dark"              深色外观
 *   reduced-motion            减弱动效
 *
 * 属性/数据接口：
 *   el.data = { items, tree } 可替换待归档条目与四层目录树
 *
 * 事件：
 *   dp-drill    detail: { depth, path, pathIds }
 *   dp-archive  detail: { item, targetId, path, pathIds }
 *   dp-undo     detail: { item, targetId, path }
 *   dp-cancel   detail: { item, reason }
 *
 * 方法：
 *   replay()    自动演示一次跨四层停驻钻入与吸入归档
 *   undo()      撤销最近一次归档
 *   reset()     恢复初始条目与目录计数
 */

const DEPTH_LABELS = ["顶层", "分类", "子目录", "归档槽"];

const FILE_ICONS = {
  layout:
    '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><line x1="9" y1="4" x2="9" y2="20"/><line x1="9" y1="11" x2="20.5" y2="11"/>',
  image:
    '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="9.5" r="1.5" fill="currentColor" stroke="none"/><path d="M4.5 17.5 9.8 12.2a1.2 1.2 0 0 1 1.7 0l2.2 2.2 1.7-1.7a1.2 1.2 0 0 1 1.7 0l2.4 2.4"/>',
  audio:
    '<line x1="5" y1="10" x2="5" y2="14"/><line x1="8.5" y1="7" x2="8.5" y2="17"/><line x1="12" y1="4.5" x2="12" y2="19.5"/><line x1="15.5" y1="8" x2="15.5" y2="16"/><line x1="19" y1="10.5" x2="19" y2="13.5"/>',
  token:
    '<circle cx="9" cy="9" r="3.5"/><circle cx="15.5" cy="9.5" r="3.5" opacity=".55"/><circle cx="12" cy="15" r="3.5" opacity=".32"/>',
  vector:
    '<path d="M5 17.5 11.5 5.5l7.5 12"/><circle cx="11.5" cy="5.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="5" cy="17.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="19" cy="17.5" r="1.8" fill="currentColor" stroke="none"/>',
  doc:
    '<path d="M6.5 3.5h7.2l3.8 3.8v13.2a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 20.5V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M13.5 3.5v4h4"/><line x1="8.5" y1="12" x2="15.5" y2="12"/><line x1="8.5" y1="15.5" x2="13" y2="15.5"/>',
};

const DEFAULT_ITEMS = [
  { id: "it-grid", name: "版式网格_v4.fig", meta: "2.4 MB", badge: "版式", icon: "layout" },
  { id: "it-proof", name: "主视觉样张_09.webp", meta: "4.8 MB", badge: "样张", icon: "image" },
  { id: "it-sfx", name: "按钮触感频谱.wav", meta: "840 KB", badge: "音频", icon: "audio" },
  { id: "it-tok", name: "深浅令牌色卡.json", meta: "36 KB", badge: "令牌", icon: "token" },
  { id: "it-vec", name: "图标描边规范.svg", meta: "128 KB", badge: "矢量", icon: "vector" },
];

const DEFAULT_TREE = [
  {
    id: "brand",
    name: "品牌资产",
    hint: "识别与版式",
    count: 26,
    children: [
      {
        id: "brand-vi",
        name: "视觉识别",
        hint: "标志与色彩",
        count: 14,
        children: [
          {
            id: "brand-vi-logo",
            name: "标志与栅格",
            hint: "核心规范",
            count: 9,
            children: [
              { id: "slot-final", name: "定稿归档", hint: "可交付版本", count: 6, isSlot: true, recent: ["主标识横版.svg"] },
              { id: "slot-press", name: "印前校样", hint: "CMYK 审校", count: 3, isSlot: true, recent: ["名片打样.pdf"] },
            ],
          },
          {
            id: "brand-vi-color",
            name: "色彩与令牌",
            hint: "语义变量",
            count: 5,
            children: [
              { id: "slot-light", name: "浅色基线", hint: "亮面色阶", count: 2, isSlot: true, recent: ["纸面暖灰.json"] },
              { id: "slot-dark", name: "深色适配", hint: "低眩光层", count: 3, isSlot: true, recent: ["暗面描边.json"] },
            ],
          },
        ],
      },
      {
        id: "brand-tpl",
        name: "版式模板",
        hint: "海报与画布",
        count: 12,
        children: [
          {
            id: "brand-tpl-poster",
            name: "海报与封面",
            hint: "对外画幅",
            count: 7,
            children: [
              { id: "slot-portrait", name: "竖版封面", hint: "3:4 画幅", count: 4, isSlot: true, recent: ["发布海报.webp"] },
              { id: "slot-banner", name: "横幅头图", hint: "16:9 画幅", count: 3, isSlot: true, recent: ["官网头图.png"] },
            ],
          },
          {
            id: "brand-tpl-grid",
            name: "栅格基线",
            hint: "间距与断点",
            count: 5,
            children: [
              { id: "slot-desktop", name: "宽屏栅格", hint: "12 列规范", count: 3, isSlot: true, recent: ["主栅格_v3.fig"] },
              { id: "slot-mobile", name: "窄屏断点", hint: "366px 基准", count: 2, isSlot: true, recent: ["移动边距.fig"] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "media",
    name: "声画素材",
    hint: "音频与样片",
    count: 19,
    children: [
      {
        id: "media-audio",
        name: "交互音效",
        hint: "触感反馈",
        count: 10,
        children: [
          {
            id: "media-audio-tap",
            name: "轻触与确认",
            hint: "超短包络",
            count: 6,
            children: [
              { id: "slot-click", name: "点击短音", hint: "18ms 衰减", count: 4, isSlot: true, recent: ["轻按_02.wav"] },
              { id: "slot-ack", name: "归档回执", hint: "双音上扬", count: 2, isSlot: true, recent: ["入槽提示.wav"] },
            ],
          },
          {
            id: "media-audio-alert",
            name: "提示与回退",
            hint: "轻量提醒",
            count: 4,
            children: [
              { id: "slot-soft", name: "温和提醒", hint: "非打断提示", count: 2, isSlot: true, recent: ["完成轻响.wav"] },
              { id: "slot-undo-sfx", name: "撤销回退", hint: "下行尾音", count: 2, isSlot: true, recent: ["回弹_01.wav"] },
            ],
          },
        ],
      },
      {
        id: "media-still",
        name: "影像样张",
        hint: "画册与质感",
        count: 9,
        children: [
          {
            id: "media-still-set",
            name: "静帧画册",
            hint: "高分辨率",
            count: 9,
            children: [
              { id: "slot-contrast", name: "高对比样片", hint: "展陈主图", count: 5, isSlot: true, recent: ["光影_04.webp"] },
              { id: "slot-paper", name: "柔和纸感", hint: "低饱和底图", count: 4, isSlot: true, recent: ["纸纹_08.webp"] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "release",
    name: "季度交付",
    hint: "合集与封存",
    count: 23,
    children: [
      {
        id: "release-icons",
        name: "图标合集",
        hint: "统一描边",
        count: 15,
        children: [
          {
            id: "release-icons-stroke",
            name: "线性与双色",
            hint: "1.5px 圆角",
            count: 15,
            children: [
              { id: "slot-16px", name: "16px 小图", hint: "紧凑控件", count: 9, isSlot: true, recent: ["文件夹_16.svg"] },
              { id: "slot-24px", name: "24px 主图", hint: "导航图标", count: 6, isSlot: true, recent: ["归档槽_24.svg"] },
            ],
          },
        ],
      },
      {
        id: "release-q1",
        name: "封存归档",
        hint: "只读留底",
        count: 8,
        children: [
          {
            id: "release-q1-pack",
            name: "发布物料",
            hint: "季度汇总",
            count: 8,
            children: [
              { id: "slot-public", name: "对外精选", hint: "展示用图", count: 5, isSlot: true, recent: ["精选合集.zip"] },
              { id: "slot-cold", name: "历史封存", hint: "版本备查", count: 3, isSlot: true, recent: ["旧版留底.zip"] },
            ],
          },
        ],
      },
    ],
  },
];

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const s1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const s2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const s3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = s1 < 0 || s2 < 0 || s3 < 0;
  const hasPos = s1 > 0 || s2 > 0 || s3 > 0;
  return !(hasNeg && hasPos);
}

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f4f4f2);
  --_ink: var(--dp-ink, #18181b);
  --_muted: var(--dp-muted, #71717a);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
  --_radius: var(--dp-radius, 12px);
  --_accent-soft: color-mix(in srgb, var(--_accent) 11%, transparent);
  --_accent-ring: color-mix(in srgb, var(--_accent) 44%, transparent);
  --_success: #16803c;
  --_success-soft: color-mix(in srgb, #16803c 11%, transparent);
  --_shadow-card: 0 1px 2px rgba(24, 24, 27, 0.05), 0 4px 12px -4px rgba(24, 24, 27, 0.08);
  --_shadow-ghost: 0 18px 36px -10px rgba(24, 24, 27, 0.24), 0 4px 12px -2px rgba(24, 24, 27, 0.12);
  --_ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --_ease-pop: cubic-bezier(0.26, 1.26, 0.42, 1);
  display: block;
  width: 100%;
  max-width: 740px;
  font-family: var(--dp-font, "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

:host([mode="deck"]) {
  max-width: 620px;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1e2025);
  --_subtle: var(--dp-surface-subtle, #141519);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9aa2);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_accent-soft: color-mix(in srgb, var(--_accent) 18%, transparent);
  --_accent-ring: color-mix(in srgb, var(--_accent) 52%, transparent);
  --_success: #34d399;
  --_success-soft: color-mix(in srgb, #34d399 16%, transparent);
  --_shadow-card: 0 1px 2px rgba(0, 0, 0, 0.32), 0 6px 16px -6px rgba(0, 0, 0, 0.44);
  --_shadow-ghost: 0 20px 42px -10px rgba(0, 0, 0, 0.64), 0 4px 14px -2px rgba(0, 0, 0, 0.42);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  position: relative;
  width: 100%;
  padding: 14px;
  border-radius: calc(var(--_radius) + 6px);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 顶部栏 */
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.head-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--_accent);
  flex: none;
}

.head-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--_ink);
}

.depth-meter {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  font-size: 11px;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.depth-dots {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.depth-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--_line);
  transition: background-color 180ms var(--_ease-out), transform 180ms var(--_ease-pop);
}

.depth-dot[data-reached="1"] {
  background: var(--_accent);
}

.depth-dot[data-current="1"] {
  transform: scale(1.28);
}

.head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.pill-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_muted);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 140ms var(--_ease-out), border-color 140ms var(--_ease-out), background-color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.pill-btn:active {
  transform: scale(0.96);
}

.pill-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.pill-btn[data-active="1"] {
  color: var(--_accent);
  border-color: var(--_accent-ring);
  background: var(--_accent-soft);
}

/* 主工作区：左待归档队列 + 右四层文件夹舞台 */
.workspace {
  display: grid;
  grid-template-columns: 204px minmax(0, 1fr);
  gap: 12px;
  align-items: stretch;
}

.tray {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 2px;
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
}

.pane-count {
  font-variant-numeric: tabular-nums;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  color: var(--_muted);
  font-size: 11px;
}

.card-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-height: 288px;
}

.file-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 9px 10px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-card);
  color: var(--_ink);
  text-align: left;
  font: inherit;
  cursor: grab;
  touch-action: none;
  transition:
    transform 180ms var(--_ease-out),
    border-color 160ms var(--_ease-out),
    box-shadow 180ms var(--_ease-out),
    opacity 160ms var(--_ease-out),
    background-color 160ms var(--_ease-out);
}

.file-card:active {
  transform: scale(0.98);
}

.file-card:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.file-card[data-dragging="1"] {
  opacity: 0.32;
  border-style: dashed;
  box-shadow: none;
  cursor: grabbing;
}

.file-card[data-armed="1"] {
  border-color: var(--_accent);
  background: var(--_accent-soft);
  box-shadow: 0 0 0 2px var(--_accent-ring);
}

.file-icon {
  width: 30px;
  height: 30px;
  border-radius: calc(var(--_radius) - 4px);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_ink);
  display: grid;
  place-items: center;
  flex: none;
}

.file-icon svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.file-body {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file-name {
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1.3;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  line-height: 1.2;
  color: var(--_muted);
  font-variant-numeric: tabular-nums;
}

.file-badge {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  font-size: 10px;
  color: var(--_muted);
}

.file-card[data-armed="1"] .file-badge {
  background: var(--_accent);
  border-color: var(--_accent);
  color: #ffffff;
}

.tray-empty {
  flex: 1;
  min-height: 180px;
  border-radius: var(--_radius);
  border: 1px dashed var(--_line);
  background: var(--_surface);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  text-align: center;
}

.tray-empty-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--_ink);
}

.tray-empty-sub {
  font-size: 11.5px;
  color: var(--_muted);
}

/* 右侧：四层文件夹归档舞台 */
.vault {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow: var(--_shadow-card);
  transition: border-color 180ms var(--_ease-out), box-shadow 180ms var(--_ease-out);
}

.vault[data-drag-active="1"] {
  border-color: var(--_accent-ring);
  box-shadow: 0 0 0 2px var(--_accent-soft), var(--_shadow-card);
}

.vault[data-drag-outside="1"] {
  border-style: dashed;
  border-color: var(--_line);
  box-shadow: none;
}

/* 顶部面包屑路径栏 */
.crumb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 11px;
  border-bottom: 1px solid var(--_line);
  min-height: 40px;
}

.crumbs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px;
  min-width: 0;
  flex: 1;
}

.crumb-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.25;
  padding: 3px 7px;
  border-radius: 7px;
  cursor: pointer;
  max-width: 120px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 140ms var(--_ease-out), color 140ms var(--_ease-out), border-color 140ms var(--_ease-out);
}

.crumb-btn[data-current="1"] {
  color: var(--_ink);
  font-weight: 600;
  background: var(--_subtle);
  border-color: var(--_line);
}

.crumb-btn[data-dwell="1"] {
  color: var(--_accent);
  background: var(--_accent-soft);
  border-color: var(--_accent-ring);
}

.crumb-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

.crumb-sep {
  font-size: 11px;
  color: var(--_muted);
  opacity: 0.6;
  user-select: none;
}

.back-btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 5px 8px;
  border-radius: 7px;
  cursor: pointer;
  flex: none;
  transition: background-color 140ms var(--_ease-out), border-color 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.back-btn:active {
  transform: scale(0.96);
}

.back-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.back-btn[hidden] {
  display: none;
}

/* 级联与单层内容区 */
.columns {
  display: flex;
  flex: 1;
  min-height: 264px;
  min-width: 0;
}

.col-parent {
  width: 152px;
  flex: none;
  border-right: 1px solid var(--_line);
  border-bottom-left-radius: calc(var(--_radius) - 1px);
  background: color-mix(in srgb, var(--_subtle) 56%, var(--_surface));
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.col-parent[hidden] {
  display: none;
}

.col-active {
  flex: 1;
  min-width: 0;
  padding: 11px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.col-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--_muted);
  padding: 0 2px;
}

.level-tag {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--_accent);
  background: var(--_accent-soft);
  padding: 2px 7px;
  border-radius: 999px;
}

.parent-row {
  appearance: none;
  width: 100%;
  border: 1px solid transparent;
  background: transparent;
  color: var(--_muted);
  font: inherit;
  font-size: 12px;
  padding: 7px 8px;
  border-radius: calc(var(--_radius) - 3px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  text-align: left;
  cursor: pointer;
  transition: background-color 150ms var(--_ease-out), color 150ms var(--_ease-out), border-color 150ms var(--_ease-out);
}

.parent-row[data-selected="1"] {
  background: var(--_accent-soft);
  border-color: var(--_accent-ring);
  color: var(--_ink);
  font-weight: 600;
}

.parent-row[data-dwell="1"] {
  border-color: var(--_accent);
  color: var(--_accent);
}

.parent-row:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

.parent-row-name {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.parent-row-chev {
  font-size: 11px;
  opacity: 0.65;
  flex: none;
}

/* 文件夹网格/列表 */
.folder-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  animation: dp-layer-in 210ms var(--_ease-out) both;
}

@keyframes dp-layer-in {
  from {
    opacity: 0.01;
    transform: translateX(14px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

.folder-list[data-dir="up"] {
  animation-name: dp-layer-back;
}

@keyframes dp-layer-back {
  from {
    opacity: 0.01;
    transform: translateX(-14px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

.folder-row {
  position: relative;
  appearance: none;
  width: 100%;
  border: 1px solid var(--_line);
  background: var(--_surface);
  color: var(--_ink);
  font: inherit;
  padding: 10px 11px;
  border-radius: var(--_radius);
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform 180ms var(--_ease-pop),
    border-color 150ms var(--_ease-out),
    background-color 150ms var(--_ease-out),
    box-shadow 180ms var(--_ease-out);
}

.folder-row[data-slot="1"] {
  border-style: dashed;
  background: color-mix(in srgb, var(--_subtle) 45%, var(--_surface));
}

.folder-row:active {
  transform: scale(0.98);
}

.folder-row:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.folder-row[data-targeted="1"] {
  border-color: var(--_accent);
  border-style: solid;
  background: var(--_accent-soft);
  box-shadow: 0 0 0 2px var(--_accent-ring);
  transform: translateY(-1px);
}

.folder-row[data-absorbed="1"] {
  border-color: var(--_success);
  background: var(--_success-soft);
  animation: dp-absorb-pop 380ms var(--_ease-pop);
}

@keyframes dp-absorb-pop {
  0% { transform: scale(1); }
  40% { transform: scale(1.03); }
  100% { transform: scale(1); }
}

/* 停驻进度底条 */
.dwell-bar {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  width: 100%;
  transform-origin: left center;
  transform: scaleX(0.001);
  opacity: 0;
  background: var(--_accent);
  pointer-events: none;
}

.folder-row[data-dwelling="1"] .dwell-bar {
  opacity: 1;
  transition: transform var(--_dwell-ms, 340ms) linear, opacity 80ms var(--_ease-out);
  transform: scaleX(1);
}

/* 分层立体文件夹图标 */
.folder-glyph {
  position: relative;
  width: 34px;
  height: 28px;
  flex: none;
  display: grid;
  place-items: center;
  perspective: 140px;
}

.folder-back {
  position: absolute;
  inset: 2px 1px 1px 1px;
  border-radius: 5px 6px 5px 5px;
  background: color-mix(in srgb, var(--_accent) 26%, var(--_subtle));
  border: 1px solid color-mix(in srgb, var(--_accent) 32%, var(--_line));
}

.folder-back::before {
  content: "";
  position: absolute;
  top: -4px;
  left: -1px;
  width: 14px;
  height: 5px;
  border-radius: 4px 4px 0 0;
  background: inherit;
  border: inherit;
  border-bottom: none;
}

.folder-sheet {
  position: absolute;
  left: 5px;
  right: 5px;
  top: 5px;
  height: 12px;
  border-radius: 2px;
  background: var(--_surface);
  border: 1px solid var(--_line);
  transform: translateY(2px);
  transition: transform 200ms var(--_ease-pop);
}

.folder-front {
  position: absolute;
  left: 1px;
  right: 1px;
  bottom: 1px;
  height: 18px;
  border-radius: 4px 4px 5px 5px;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--_accent) 18%, var(--_surface)),
    color-mix(in srgb, var(--_accent) 30%, var(--_subtle))
  );
  border: 1px solid color-mix(in srgb, var(--_accent) 38%, var(--_line));
  transform-origin: bottom center;
  transition: transform 200ms var(--_ease-pop), border-color 160ms var(--_ease-out);
}

.folder-row[data-targeted="1"] .folder-front,
.folder-row[data-dwelling="1"] .folder-front {
  transform: rotateX(-26deg) translateY(1px);
  border-color: var(--_accent);
}

.folder-row[data-targeted="1"] .folder-sheet,
.folder-row[data-dwelling="1"] .folder-sheet {
  transform: translateY(-3px);
}

/* 第 4 层归档槽专属图标 */
.slot-glyph {
  width: 34px;
  height: 28px;
  border-radius: 7px;
  border: 1.5px dashed color-mix(in srgb, var(--_accent) 45%, var(--_line));
  background: var(--_surface);
  color: var(--_accent);
  display: grid;
  place-items: center;
  flex: none;
  transition: transform 180ms var(--_ease-pop), background-color 150ms var(--_ease-out), border-color 150ms var(--_ease-out);
}

.slot-glyph svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.folder-row[data-targeted="1"] .slot-glyph {
  background: var(--_accent);
  border-style: solid;
  border-color: var(--_accent);
  color: #ffffff;
  transform: scale(1.06);
}

.folder-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.folder-title-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.folder-name {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--_ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-hint {
  font-size: 11px;
  line-height: 1.25;
  color: var(--_muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-right {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: none;
}

.folder-action-chip {
  font-size: 10.5px;
  font-weight: 550;
  color: var(--_accent);
  background: var(--_surface);
  border: 1px solid var(--_accent-ring);
  padding: 2px 7px;
  border-radius: 999px;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(4px);
  transition: opacity 140ms var(--_ease-out), transform 160ms var(--_ease-out);
}

.folder-row[data-targeted="1"] .folder-action-chip,
.folder-row[data-dwelling="1"] .folder-action-chip {
  opacity: 1;
  transform: translateX(0);
}

.folder-count {
  min-width: 24px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
}

.folder-chev {
  font-size: 12px;
  color: var(--_muted);
  opacity: 0.7;
}

.slot-recent {
  margin-top: 2px;
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.recent-chip {
  font-size: 10.5px;
  line-height: 1.2;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--_subtle);
  border: 1px solid var(--_line);
  color: var(--_muted);
  max-width: 150px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recent-chip[data-fresh="1"] {
  color: var(--_success);
  border-color: color-mix(in srgb, var(--_success) 38%, var(--_line));
  background: var(--_success-soft);
}

/* 底栏提示与确认回执 */
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 11px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1px solid var(--_line);
  min-height: 40px;
}

.foot[data-kind="receipt"] {
  border-color: color-mix(in srgb, var(--_success) 36%, var(--_line));
  background: color-mix(in srgb, var(--_success-soft) 65%, var(--_surface));
}

.foot[data-kind="cancel"] {
  border-color: var(--_line);
}

.foot-msg {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
  font-size: 12px;
  line-height: 1.35;
  color: var(--_muted);
}

.foot[data-kind="receipt"] .foot-msg {
  color: var(--_ink);
}

.foot-icon {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  flex: none;
  background: var(--_subtle);
  color: var(--_muted);
  font-size: 11px;
  font-weight: 700;
}

.foot[data-kind="receipt"] .foot-icon {
  background: var(--_success);
  color: #ffffff;
}

.foot-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.undo-btn {
  appearance: none;
  border: 1px solid var(--_accent-ring);
  background: var(--_accent);
  color: #ffffff;
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  padding: 6px 11px;
  border-radius: 8px;
  cursor: pointer;
  flex: none;
  transition: opacity 140ms var(--_ease-out), transform 120ms var(--_ease-out);
}

.undo-btn:active {
  transform: scale(0.95);
}

.undo-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.undo-btn[hidden] {
  display: none;
}

/* 悬浮跟手拖拽卡与吸入飞卡 */
.ghost-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
}

.ghost-card {
  position: fixed;
  left: 0;
  top: 0;
  width: 196px;
  padding: 8px 10px;
  border-radius: var(--_radius);
  background: var(--_surface);
  border: 1.5px solid var(--_accent);
  box-shadow: var(--_shadow-ghost);
  color: var(--_ink);
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
  will-change: transform, opacity;
  transition: opacity 160ms var(--_ease-out), border-color 140ms var(--_ease-out);
}

.ghost-card[data-outside="1"] {
  border-color: var(--_line);
  border-style: dashed;
  opacity: 0.78;
}

.ghost-cancel-tag {
  margin-left: auto;
  font-size: 10px;
  padding: 2px 5px;
  border-radius: 5px;
  background: var(--_subtle);
  color: var(--_muted);
  white-space: nowrap;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

@media (hover: hover) and (pointer: fine) {
  .pill-btn:hover {
    color: var(--_ink);
    border-color: color-mix(in srgb, var(--_ink) 24%, var(--_line));
  }
  .file-card:hover {
    border-color: color-mix(in srgb, var(--_accent) 42%, var(--_line));
    transform: translateY(-1px);
  }
  .crumb-btn:hover {
    background: var(--_subtle);
    color: var(--_ink);
  }
  .back-btn:hover {
    border-color: color-mix(in srgb, var(--_ink) 24%, var(--_line));
  }
  .parent-row:hover {
    background: var(--_subtle);
    color: var(--_ink);
  }
  .folder-row:hover {
    border-color: color-mix(in srgb, var(--_accent) 44%, var(--_line));
  }
  .folder-row:hover .folder-front {
    transform: rotateX(-16deg);
  }
  .folder-row:hover .folder-sheet {
    transform: translateY(-1px);
  }
  .undo-btn:hover {
    opacity: 0.9;
  }
}

/* 窄屏与单层下钻适配（确保 366px 视口零横向溢出） */
:host([mode="deck"]) .col-parent {
  display: none;
}

@media (max-width: 620px) {
  .shell {
    padding: 11px;
    gap: 10px;
  }
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .card-list {
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
  }
  .col-parent {
    display: none;
  }
  .columns {
    min-height: 220px;
  }
  .folder-action-chip {
    display: none;
  }
  .foot {
    flex-wrap: wrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .folder-list,
  .folder-row,
  .folder-front,
  .folder-sheet,
  .file-card,
  .depth-dot,
  .pill-btn,
  .slot-glyph,
  .ghost-card {
    animation: none !important;
    transition-duration: 0.01ms !important;
  }
}

:host([reduced-motion]) .folder-list,
:host([reduced-motion]) .folder-row,
:host([reduced-motion]) .folder-front,
:host([reduced-motion]) .folder-sheet,
:host([reduced-motion]) .file-card,
:host([reduced-motion]) .depth-dot,
:host([reduced-motion]) .pill-btn,
:host([reduced-motion]) .slot-glyph,
:host([reduced-motion]) .ghost-card {
  animation: none !important;
  transition-duration: 0.01ms !important;
}
`;

export class DpNestedFolderArchive extends HTMLElement {
  static observedAttributes = ["mode", "dwell", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._ac = null;
    this._rafId = 0;
    this._timers = new Set();
    this._dwellTimer = null;
    this._demoActive = false;

    this._baseItems = deepClone(DEFAULT_ITEMS);
    this._baseTree = deepClone(DEFAULT_TREE);
    this._items = deepClone(DEFAULT_ITEMS);
    this._tree = deepClone(DEFAULT_TREE);

    // 导航路径（保存已进入的文件夹节点 ID，长度 0..3，对应显示第 1..4 层）
    this._pathIds = [];
    this._layerDir = "down";
    this._armedItemId = null;
    this._history = []; // [{ item, index, targetId, pathNames, pathIds }]
    this._lastNotice = null; // { kind: "receipt"|"cancel"|"idle", text, canUndo }
    this._absorbedFolderId = null;
    this._freshItemName = null;

    // 拖拽状态
    this._drag = null;
    this._dwellTargetId = null;
    this._dwellKind = null; // "folder" | "parent" | "crumb"
    this._lastPointer = { x: 0, y: 0, t: 0 };
    this._safeAnchor = null;
  }

  get data() {
    return { items: deepClone(this._items), tree: deepClone(this._tree) };
  }

  set data(val) {
    if (!val || typeof val !== "object") return;
    if (Array.isArray(val.items)) {
      this._baseItems = deepClone(val.items);
      this._items = deepClone(val.items);
    }
    if (Array.isArray(val.tree)) {
      this._baseTree = deepClone(val.tree);
      this._tree = deepClone(val.tree);
    }
    this._pathIds = [];
    this._armedItemId = null;
    this._history = [];
    this._lastNotice = null;
    if (this._initialized) this._render();
  }

  get _dwellMs() {
    const raw = Number(this.getAttribute("dwell"));
    return Number.isFinite(raw) ? clamp(raw, 160, 800) : 340;
  }

  get _reduced() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  connectedCallback() {
    if (!this._initialized) {
      this._buildSkeleton();
      this._initialized = true;
    }
    this._bindEvents();
    this._render();
  }

  disconnectedCallback() {
    this._stopDemo();
    this._cancelDragState();
    this._clearDwell();
    this._clearAllTimers();
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._els?.ghostLayer) {
      this._els.ghostLayer.replaceChildren();
    }
  }

  attributeChangedCallback(name) {
    if (!this._initialized) return;
    if (name === "dwell") {
      this._syncDwellCss();
    } else if (name === "mode" || name === "theme" || name === "reduced-motion") {
      this._render();
    }
  }

  _setTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  _clearTimer(id) {
    if (id != null) {
      clearTimeout(id);
      this._timers.delete(id);
    }
  }

  _clearAllTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    this._dwellTimer = null;
  }

  _buildSkeleton() {
    const root = this.shadowRoot;
    const style = document.createElement("style");
    style.textContent = STYLES;

    const shell = document.createElement("section");
    shell.className = "shell";
    shell.setAttribute("aria-label", "四层嵌套文件夹归档");

    // 顶部栏
    const head = document.createElement("div");
    head.className = "head";

    const headLeft = document.createElement("div");
    headLeft.className = "head-left";
    const headDot = document.createElement("span");
    headDot.className = "head-dot";
    headDot.setAttribute("aria-hidden", "true");
    const headTitle = document.createElement("span");
    headTitle.className = "head-title";
    headTitle.textContent = "四层文件夹归档";

    const depthMeter = document.createElement("span");
    depthMeter.className = "depth-meter";
    const depthDots = document.createElement("span");
    depthDots.className = "depth-dots";
    depthDots.setAttribute("aria-hidden", "true");
    const dotEls = [];
    for (let i = 0; i < 4; i++) {
      const d = document.createElement("span");
      d.className = "depth-dot";
      depthDots.appendChild(d);
      dotEls.push(d);
    }
    const depthText = document.createElement("span");
    depthMeter.append(depthDots, depthText);
    headLeft.append(headDot, headTitle, depthMeter);

    const headActions = document.createElement("div");
    headActions.className = "head-actions";
    const demoBtn = document.createElement("button");
    demoBtn.type = "button";
    demoBtn.className = "pill-btn";
    demoBtn.textContent = "自动演示";
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "pill-btn";
    resetBtn.textContent = "重置";
    headActions.append(demoBtn, resetBtn);
    head.append(headLeft, headActions);

    // 主工作区
    const workspace = document.createElement("div");
    workspace.className = "workspace";

    // 左列：待归档卡片队列
    const tray = document.createElement("div");
    tray.className = "tray";
    const trayHead = document.createElement("div");
    trayHead.className = "pane-head";
    const trayLabel = document.createElement("span");
    trayLabel.textContent = "待归档条目";
    const trayCount = document.createElement("span");
    trayCount.className = "pane-count";
    trayHead.append(trayLabel, trayCount);
    const cardList = document.createElement("div");
    cardList.className = "card-list";
    cardList.setAttribute("role", "listbox");
    cardList.setAttribute("aria-label", "待归档条目列表");
    tray.append(trayHead, cardList);

    // 右列：四层文件夹舞台
    const vault = document.createElement("div");
    vault.className = "vault";

    const crumbBar = document.createElement("div");
    crumbBar.className = "crumb-bar";
    const crumbs = document.createElement("nav");
    crumbs.className = "crumbs";
    crumbs.setAttribute("aria-label", "目录面包屑路径");
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "back-btn";
    backBtn.textContent = "返回上级";
    crumbBar.append(crumbs, backBtn);

    const columns = document.createElement("div");
    columns.className = "columns";
    const colParent = document.createElement("div");
    colParent.className = "col-parent";
    colParent.setAttribute("aria-label", "上一层级目录");
    const colActive = document.createElement("div");
    colActive.className = "col-active";
    columns.append(colParent, colActive);
    vault.append(crumbBar, columns);

    workspace.append(tray, vault);

    // 底部回执与撤销条
    const foot = document.createElement("div");
    foot.className = "foot";
    const footMsg = document.createElement("div");
    footMsg.className = "foot-msg";
    const footIcon = document.createElement("span");
    footIcon.className = "foot-icon";
    footIcon.setAttribute("aria-hidden", "true");
    const footText = document.createElement("span");
    footText.className = "foot-text";
    footMsg.append(footIcon, footText);
    const undoBtn = document.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "undo-btn";
    undoBtn.textContent = "撤销归档";
    foot.append(footMsg, undoBtn);

    // 悬浮幽灵层 + 读屏播报
    const ghostLayer = document.createElement("div");
    ghostLayer.className = "ghost-layer";
    const live = document.createElement("div");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");

    shell.append(head, workspace, foot, ghostLayer, live);
    root.append(style, shell);

    this._els = {
      shell,
      dotEls,
      depthText,
      demoBtn,
      resetBtn,
      trayCount,
      cardList,
      vault,
      crumbs,
      backBtn,
      colParent,
      colActive,
      foot,
      footIcon,
      footText,
      undoBtn,
      ghostLayer,
      live,
    };
    this._syncDwellCss();
  }

  _syncDwellCss() {
    if (this._els?.shell) {
      this._els.shell.style.setProperty("--_dwell-ms", `${this._dwellMs}ms`);
    }
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;
    const els = this._els;

    els.demoBtn.addEventListener(
      "click",
      () => {
        if (this._demoActive) this._stopDemo();
        else this.replay();
      },
      { signal }
    );

    els.resetBtn.addEventListener(
      "click",
      () => {
        this._stopDemo();
        this.reset();
      },
      { signal }
    );

    els.backBtn.addEventListener(
      "click",
      () => {
        this._stopDemo();
        this._stepUp(true);
      },
      { signal }
    );

    els.undoBtn.addEventListener(
      "click",
      () => {
        this._stopDemo();
        this.undo();
      },
      { signal }
    );

    // 全局键盘：Esc 取消、⌘Z/Ctrl+Z 撤销
    els.shell.addEventListener("keydown", (e) => this._onKeyDown(e), { signal });
    window.addEventListener("pointermove", (e) => this._onPointerMove(e), { signal });
    window.addEventListener("pointerup", (e) => this._onPointerUp(e), { signal });
    window.addEventListener("pointercancel", () => this._cancelDragWithNotice("drag-cancel"), { signal });
  }

  // ---------- 树查询工具 ----------

  _getPathNodes(pathIds = this._pathIds) {
    const nodes = [];
    let list = this._tree;
    for (const id of pathIds) {
      const found = list.find((n) => n.id === id);
      if (!found) break;
      nodes.push(found);
      list = found.children || [];
    }
    return nodes;
  }

  _getLevelList(depth, pathIds = this._pathIds) {
    if (depth <= 0) return this._tree;
    let list = this._tree;
    for (let i = 0; i < depth; i++) {
      const found = list.find((n) => n.id === pathIds[i]);
      if (!found || !Array.isArray(found.children)) return [];
      list = found.children;
    }
    return list;
  }

  _findNodeAndAncestors(targetId, list = this._tree, trail = []) {
    for (const node of list) {
      const nextTrail = [...trail, node];
      if (node.id === targetId) return { node, trail: nextTrail };
      if (Array.isArray(node.children)) {
        const hit = this._findNodeAndAncestors(targetId, node.children, nextTrail);
        if (hit) return hit;
      }
    }
    return null;
  }

  _adjustBranchCount(targetId, delta) {
    const hit = this._findNodeAndAncestors(targetId);
    if (!hit) return;
    for (const node of hit.trail) {
      node.count = Math.max(0, (node.count || 0) + delta);
    }
  }

  _announce(text) {
    if (!this._els?.live) return;
    this._els.live.textContent = "";
    this._setTimer(() => {
      if (this._els?.live) this._els.live.textContent = text;
    }, 20);
  }

  // ---------- 渲染 ----------

  _render(focusTarget = null) {
    const els = this._els;
    if (!els) return;

    const depth = this._pathIds.length; // 0..3
    const pathNodes = this._getPathNodes();

    // 1. 深度指示点
    els.dotEls.forEach((dot, idx) => {
      dot.dataset.reached = idx <= depth ? "1" : "0";
      dot.dataset.current = idx === depth ? "1" : "0";
    });
    els.depthText.textContent = `${depth + 1}/4 · ${DEPTH_LABELS[depth] || "归档槽"}`;
    els.demoBtn.dataset.active = this._demoActive ? "1" : "0";
    els.demoBtn.textContent = this._demoActive ? "停止演示" : "自动演示";

    // 2. 左侧待归档队列
    els.trayCount.textContent = String(this._items.length);
    els.cardList.replaceChildren();

    if (this._items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "tray-empty";
      const t1 = document.createElement("div");
      t1.className = "tray-empty-title";
      t1.textContent = "队列已全部归档";
      const t2 = document.createElement("div");
      t2.className = "tray-empty-sub";
      t2.textContent = "可撤销上一步或重新装入示例条目";
      const reloadBtn = document.createElement("button");
      reloadBtn.type = "button";
      reloadBtn.className = "pill-btn";
      reloadBtn.textContent = "重新装入条目";
      reloadBtn.addEventListener("click", () => this.reset());
      empty.append(t1, t2, reloadBtn);
      els.cardList.appendChild(empty);
    } else {
      for (const item of this._items) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "file-card";
        card.dataset.itemId = item.id;
        card.setAttribute("role", "option");
        const isArmed = this._armedItemId === item.id;
        const isDragging = this._drag?.item?.id === item.id && this._drag?.started;
        card.setAttribute("aria-selected", isArmed ? "true" : "false");
        card.dataset.armed = isArmed ? "1" : "0";
        card.dataset.dragging = isDragging ? "1" : "0";

        const iconBox = document.createElement("span");
        iconBox.className = "file-icon";
        iconBox.setAttribute("aria-hidden", "true");
        iconBox.innerHTML = `<svg viewBox="0 0 24 24">${this._safeIcon(item.icon)}</svg>`;

        const body = document.createElement("span");
        body.className = "file-body";
        const nameEl = document.createElement("span");
        nameEl.className = "file-name";
        nameEl.textContent = item.name;
        const subEl = document.createElement("span");
        subEl.className = "file-sub";
        const badgeEl = document.createElement("span");
        badgeEl.className = "file-badge";
        badgeEl.textContent = isArmed ? "待归档" : item.badge || "条目";
        const metaEl = document.createElement("span");
        metaEl.textContent = item.meta || "";
        subEl.append(badgeEl, metaEl);
        body.append(nameEl, subEl);

        card.append(iconBox, body);

        card.addEventListener("pointerdown", (e) => this._onCardPointerDown(e, item, card));
        card.addEventListener("click", () => {
          if (this._drag?.suppressClick) {
            this._drag.suppressClick = false;
            return;
          }
          this._stopDemo();
          this._toggleArmItem(item.id, true);
        });

        els.cardList.appendChild(card);
      }
    }

    // 3. 顶部面包屑路径
    els.crumbs.replaceChildren();
    const rootCrumb = document.createElement("button");
    rootCrumb.type = "button";
    rootCrumb.className = "crumb-btn";
    rootCrumb.dataset.crumbDepth = "0";
    rootCrumb.dataset.current = depth === 0 ? "1" : "0";
    rootCrumb.dataset.dwell = this._dwellKind === "crumb" && this._dwellTargetId === "crumb:0" ? "1" : "0";
    rootCrumb.textContent = "根目录";
    rootCrumb.addEventListener("click", () => {
      this._stopDemo();
      this._navigateToDepth(0, true);
    });
    els.crumbs.appendChild(rootCrumb);

    pathNodes.forEach((node, idx) => {
      const sep = document.createElement("span");
      sep.className = "crumb-sep";
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = "/";
      els.crumbs.appendChild(sep);

      const targetDepth = idx + 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "crumb-btn";
      btn.dataset.crumbDepth = String(targetDepth);
      btn.dataset.current = targetDepth === depth ? "1" : "0";
      btn.dataset.dwell =
        this._dwellKind === "crumb" && this._dwellTargetId === `crumb:${targetDepth}` ? "1" : "0";
      btn.textContent = node.name;
      btn.addEventListener("click", () => {
        this._stopDemo();
        this._navigateToDepth(targetDepth, true);
      });
      els.crumbs.appendChild(btn);
    });

    els.backBtn.hidden = depth === 0;

    // 4. 级联上一层栏（仅 depth >= 1 且非 deck 模式展示）
    els.colParent.replaceChildren();
    if (depth >= 1 && this.getAttribute("mode") !== "deck") {
      els.colParent.hidden = false;
      const parentCaption = document.createElement("div");
      parentCaption.className = "col-caption";
      parentCaption.textContent = `L${depth} ${DEPTH_LABELS[depth - 1]}`;
      els.colParent.appendChild(parentCaption);

      const parentList = this._getLevelList(depth - 1);
      const selectedParentId = this._pathIds[depth - 1];
      for (const pNode of parentList) {
        const pBtn = document.createElement("button");
        pBtn.type = "button";
        pBtn.className = "parent-row";
        pBtn.dataset.parentId = pNode.id;
        pBtn.dataset.selected = pNode.id === selectedParentId ? "1" : "0";
        pBtn.dataset.dwell =
          this._dwellKind === "parent" && this._dwellTargetId === pNode.id ? "1" : "0";

        const pName = document.createElement("span");
        pName.className = "parent-row-name";
        pName.textContent = pNode.name;
        const pChev = document.createElement("span");
        pChev.className = "parent-row-chev";
        pChev.setAttribute("aria-hidden", "true");
        pChev.textContent = "›";
        pBtn.append(pName, pChev);

        pBtn.addEventListener("click", () => {
          this._stopDemo();
          this._switchParentBranch(pNode.id);
        });
        els.colParent.appendChild(pBtn);
      }
    } else {
      els.colParent.hidden = true;
    }

    // 5. 当前活动层目录 / 归档槽
    els.colActive.replaceChildren();
    const activeCaption = document.createElement("div");
    activeCaption.className = "col-caption";
    const capLeft = document.createElement("span");
    const activeParent = pathNodes[pathNodes.length - 1];
    capLeft.textContent = activeParent ? `${activeParent.name} · 下级` : "顶层文件夹";
    const levelTag = document.createElement("span");
    levelTag.className = "level-tag";
    levelTag.textContent = `第 ${depth + 1} 层 · ${DEPTH_LABELS[depth] || "归档槽"}`;
    activeCaption.append(capLeft, levelTag);
    els.colActive.appendChild(activeCaption);

    const listEl = document.createElement("div");
    listEl.className = "folder-list";
    listEl.dataset.dir = this._layerDir;
    listEl.setAttribute("role", "list");

    const currentNodes = this._getLevelList(depth);
    const activeAction = Boolean(this._armedItemId || this._drag?.started);

    for (const node of currentNodes) {
      const hasChildren = Array.isArray(node.children) && node.children.length > 0;
      const isSlot = Boolean(node.isSlot || !hasChildren);
      const row = document.createElement("button");
      row.type = "button";
      row.className = "folder-row";
      row.dataset.folderId = node.id;
      row.dataset.slot = isSlot ? "1" : "0";
      row.dataset.hasChildren = hasChildren ? "1" : "0";
      row.dataset.targeted =
        this._dwellKind === "folder" && this._dwellTargetId === node.id ? "1" : "0";
      row.dataset.dwelling =
        this._dwellKind === "folder" && this._dwellTargetId === node.id && hasChildren && this._drag?.started
          ? "1"
          : "0";
      row.dataset.absorbed = this._absorbedFolderId === node.id ? "1" : "0";

      // 图标
      if (isSlot) {
        const slotGlyph = document.createElement("span");
        slotGlyph.className = "slot-glyph";
        slotGlyph.setAttribute("aria-hidden", "true");
        slotGlyph.innerHTML =
          '<svg viewBox="0 0 24 24"><path d="M12 5v10"/><path d="m8 11 4 4 4-4"/><path d="M5 17.5h14"/></svg>';
        row.appendChild(slotGlyph);
      } else {
        const glyph = document.createElement("span");
        glyph.className = "folder-glyph";
        glyph.setAttribute("aria-hidden", "true");
        const back = document.createElement("span");
        back.className = "folder-back";
        const sheet = document.createElement("span");
        sheet.className = "folder-sheet";
        const front = document.createElement("span");
        front.className = "folder-front";
        glyph.append(back, sheet, front);
        row.appendChild(glyph);
      }

      // 文案区
      const meta = document.createElement("span");
      meta.className = "folder-meta";
      const titleLine = document.createElement("span");
      titleLine.className = "folder-title-line";
      const fName = document.createElement("span");
      fName.className = "folder-name";
      fName.textContent = node.name;
      titleLine.appendChild(fName);

      const fHint = document.createElement("span");
      fHint.className = "folder-hint";
      fHint.textContent = node.hint || (isSlot ? "归档槽" : "文件夹");
      meta.append(titleLine, fHint);

      if (isSlot && Array.isArray(node.recent) && node.recent.length > 0) {
        const recentWrap = document.createElement("span");
        recentWrap.className = "slot-recent";
        for (const rName of node.recent.slice(0, 2)) {
          const chip = document.createElement("span");
          chip.className = "recent-chip";
          chip.dataset.fresh = rName === this._freshItemName ? "1" : "0";
          chip.textContent = rName;
          recentWrap.appendChild(chip);
        }
        meta.appendChild(recentWrap);
      }

      row.appendChild(meta);

      // 右侧计数与动作提示
      const right = document.createElement("span");
      right.className = "folder-right";

      const chip = document.createElement("span");
      chip.className = "folder-action-chip";
      chip.textContent = isSlot ? "松手吸入" : "停驻钻入";
      right.appendChild(chip);

      const countEl = document.createElement("span");
      countEl.className = "folder-count";
      countEl.textContent = String(node.count ?? 0);
      right.appendChild(countEl);

      if (hasChildren) {
        const chev = document.createElement("span");
        chev.className = "folder-chev";
        chev.setAttribute("aria-hidden", "true");
        chev.textContent = "›";
        right.appendChild(chev);
      }

      row.appendChild(right);

      const dwellBar = document.createElement("span");
      dwellBar.className = "dwell-bar";
      dwellBar.setAttribute("aria-hidden", "true");
      row.appendChild(dwellBar);

      row.addEventListener("click", (e) => {
        this._stopDemo();
        if (this._armedItemId) {
          if (isSlot || e.shiftKey) {
            this._archiveItemToFolder(this._armedItemId, node.id, null);
          } else {
            this._drillInto(node.id, true);
          }
        } else if (hasChildren) {
          this._drillInto(node.id, false);
        }
      });

      listEl.appendChild(row);
    }

    els.colActive.appendChild(listEl);

    // 6. 舞台拖拽视觉状态
    els.vault.dataset.dragActive = activeAction ? "1" : "0";
    els.vault.dataset.dragOutside = this._drag?.started && this._drag?.outside ? "1" : "0";

    // 7. 底部回执与操作提示
    this._renderFooter();

    // 8. 恢复焦点（键盘无障碍连续流）
    if (focusTarget) {
      let el = null;
      if (focusTarget.type === "first-folder") {
        el = els.colActive.querySelector(".folder-row");
      } else if (focusTarget.type === "folder" && focusTarget.id) {
        el = els.colActive.querySelector(`.folder-row[data-folder-id="${CSS.escape(focusTarget.id)}"]`);
      } else if (focusTarget.type === "card" && focusTarget.id) {
        el = els.cardList.querySelector(`.file-card[data-item-id="${CSS.escape(focusTarget.id)}"]`);
      } else if (focusTarget.type === "first-card") {
        el = els.cardList.querySelector(".file-card") || els.undoBtn;
      }
      if (el && typeof el.focus === "function") {
        el.focus({ preventScroll: true });
      }
    }
  }

  _renderFooter() {
    const els = this._els;
    if (!els) return;
    if (this._armedItemId) {
      const armed = this._items.find((x) => x.id === this._armedItemId);
      els.foot.dataset.kind = "idle";
      els.footIcon.textContent = "↵";
      els.footText.textContent = `已选「${armed ? armed.name : ""}」：方向键切换，回车逐层钻入或吸入归档槽，Shift+回车直存当前层，Esc 取消`;
      els.undoBtn.hidden = this._history.length === 0;
      return;
    }
    if (this._drag?.started) {
      els.foot.dataset.kind = this._drag.outside ? "cancel" : "idle";
      els.footIcon.textContent = this._drag.outside ? "×" : "↓";
      els.footText.textContent = this._drag.outside
        ? "已移出归档区，松手将取消并弹回原位"
        : "停驻在文件夹上自动钻入下级，松手吸入当前目标，拖出框外取消";
      els.undoBtn.hidden = true;
      return;
    }
    if (this._lastNotice) {
      els.foot.dataset.kind = this._lastNotice.kind;
      els.footIcon.textContent = this._lastNotice.kind === "receipt" ? "✓" : "↺";
      els.footText.textContent = this._lastNotice.text;
      els.undoBtn.hidden = !this._lastNotice.canUndo || this._history.length === 0;
      return;
    }
    els.foot.dataset.kind = "idle";
    els.footIcon.textContent = "i";
    els.footText.textContent = "拖动待归档卡片悬停钻入四层文件夹，或点选卡片后用键盘回车逐层归档";
    els.undoBtn.hidden = this._history.length === 0;
  }

  _safeIcon(key) {
    if (typeof key === "string" && Object.hasOwn(FILE_ICONS, key)) {
      return FILE_ICONS[key];
    }
    return FILE_ICONS.doc;
  }

  // ---------- 导航与钻入 ----------

  _drillInto(folderId, focusChild = false) {
    const depth = this._pathIds.length;
    if (depth >= 3) return;
    const list = this._getLevelList(depth);
    const node = list.find((n) => n.id === folderId);
    if (!node || !Array.isArray(node.children) || node.children.length === 0) return;

    this._layerDir = "down";
    this._pathIds = [...this._pathIds, folderId];
    this._clearDwell();

    const pathNames = this._getPathNodes().map((n) => n.name);
    this.dispatchEvent(
      new CustomEvent("dp-drill", {
        bubbles: true,
        composed: true,
        detail: { depth: this._pathIds.length, path: pathNames, pathIds: [...this._pathIds] },
      })
    );
    this._announce(`进入第 ${this._pathIds.length + 1} 层：${pathNames.join(" / ")}`);
    this._render(focusChild ? { type: "first-folder" } : null);
  }

  _stepUp(focusParent = false) {
    if (this._pathIds.length === 0) return;
    const prevId = this._pathIds[this._pathIds.length - 1];
    this._layerDir = "up";
    this._pathIds = this._pathIds.slice(0, -1);
    this._clearDwell();

    const pathNames = this._getPathNodes().map((n) => n.name);
    this.dispatchEvent(
      new CustomEvent("dp-drill", {
        bubbles: true,
        composed: true,
        detail: { depth: this._pathIds.length, path: pathNames, pathIds: [...this._pathIds] },
      })
    );
    this._announce(pathNames.length ? `返回：${pathNames.join(" / ")}` : "返回根目录");
    this._render(focusParent ? { type: "folder", id: prevId } : null);
  }

  _navigateToDepth(targetDepth, focusFirst = false) {
    const nextDepth = clamp(targetDepth, 0, this._pathIds.length);
    if (nextDepth === this._pathIds.length) return;
    this._layerDir = "up";
    this._pathIds = this._pathIds.slice(0, nextDepth);
    this._clearDwell();
    const pathNames = this._getPathNodes().map((n) => n.name);
    this.dispatchEvent(
      new CustomEvent("dp-drill", {
        bubbles: true,
        composed: true,
        detail: { depth: this._pathIds.length, path: pathNames, pathIds: [...this._pathIds] },
      })
    );
    this._render(focusFirst ? { type: "first-folder" } : null);
  }

  _switchParentBranch(parentId) {
    const depth = this._pathIds.length;
    if (depth === 0) return;
    if (this._pathIds[depth - 1] === parentId) return;
    this._layerDir = "down";
    this._pathIds = [...this._pathIds.slice(0, depth - 1), parentId];
    this._clearDwell();
    const pathNames = this._getPathNodes().map((n) => n.name);
    this.dispatchEvent(
      new CustomEvent("dp-drill", {
        bubbles: true,
        composed: true,
        detail: { depth: this._pathIds.length, path: pathNames, pathIds: [...this._pathIds] },
      })
    );
    this._render();
  }

  // ---------- 指针拖拽与停驻钻入 ----------

  _onCardPointerDown(e, item, cardEl) {
    if (e.button !== 0) return;
    this._stopDemo();
    const rect = cardEl.getBoundingClientRect();
    this._drag = {
      item,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      curX: e.clientX,
      curY: e.clientY,
      tx: e.clientX,
      ty: e.clientY,
      tilt: 0,
      offsetX: clamp(e.clientX - rect.left, 18, rect.width - 18),
      offsetY: clamp(e.clientY - rect.top, 12, rect.height - 12),
      sourceRect: rect,
      started: false,
      outside: false,
      suppressClick: false,
      ghostEl: null,
    };
    this._lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() };
  }

  _startGhostDrag() {
    const d = this._drag;
    if (!d || d.started) return;
    d.started = true;
    d.suppressClick = true;
    this._armedItemId = null;

    const ghost = document.createElement("div");
    ghost.className = "ghost-card";

    const iconBox = document.createElement("span");
    iconBox.className = "file-icon";
    iconBox.setAttribute("aria-hidden", "true");
    iconBox.innerHTML = `<svg viewBox="0 0 24 24">${this._safeIcon(d.item.icon)}</svg>`;

    const body = document.createElement("span");
    body.className = "file-body";
    const nameEl = document.createElement("span");
    nameEl.className = "file-name";
    nameEl.textContent = d.item.name;
    const subEl = document.createElement("span");
    subEl.className = "file-sub";
    subEl.textContent = d.item.meta || "";
    body.append(nameEl, subEl);

    const cancelTag = document.createElement("span");
    cancelTag.className = "ghost-cancel-tag";
    cancelTag.textContent = "松手取消";
    cancelTag.hidden = true;

    ghost.append(iconBox, body, cancelTag);
    this._els.ghostLayer.replaceChildren(ghost);
    d.ghostEl = ghost;
    d.cancelTag = cancelTag;
    d.tx = d.curX - d.offsetX;
    d.ty = d.curY - d.offsetY;
    ghost.style.transform = `translate3d(${d.tx}px, ${d.ty}px, 0) scale(0.95)`;

    this._render();
    this._startGhostLoop();
  }

  _startGhostLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    const tick = () => {
      const d = this._drag;
      if (!d || !d.started || !d.ghostEl) {
        this._rafId = 0;
        return;
      }
      const targetX = d.curX - d.offsetX;
      const targetY = d.curY - d.offsetY;
      const dx = targetX - d.tx;
      const dy = targetY - d.ty;
      const ease = this._reduced ? 1 : 0.34;
      d.tx += dx * ease;
      d.ty += dy * ease;
      const targetTilt = this._reduced ? 0 : clamp(dx * 0.28, -6.5, 6.5);
      d.tilt += (targetTilt - d.tilt) * 0.24;
      const scale = d.outside ? 0.92 : 0.95;
      d.ghostEl.style.transform = `translate3d(${d.tx.toFixed(1)}px, ${d.ty.toFixed(1)}px, 0) rotate(${d.tilt.toFixed(2)}deg) scale(${scale})`;
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _onPointerMove(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;

    const prevX = d.curX;
    const prevY = d.curY;
    d.curX = e.clientX;
    d.curY = e.clientY;

    if (!d.started) {
      if (Math.hypot(d.curX - d.startX, d.curY - d.startY) >= 5) {
        this._startGhostDrag();
      } else {
        return;
      }
    }

    const vaultRect = this._els.vault.getBoundingClientRect();
    const pad = 12;
    const insideVault =
      e.clientX >= vaultRect.left - pad &&
      e.clientX <= vaultRect.right + pad &&
      e.clientY >= vaultRect.top - pad &&
      e.clientY <= vaultRect.bottom + pad;

    const nextOutside = !insideVault;
    if (d.outside !== nextOutside) {
      d.outside = nextOutside;
      if (d.ghostEl) d.ghostEl.dataset.outside = nextOutside ? "1" : "0";
      if (d.cancelTag) d.cancelTag.hidden = !nextOutside;
      this._els.vault.dataset.dragOutside = nextOutside ? "1" : "0";
      this._renderFooter();
    }

    if (nextOutside) {
      this._clearDwell();
      this._syncTargetHighlight();
      this._lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() };
      return;
    }

    this._hitTestDuringDrag(e.clientX, e.clientY, prevX, prevY);
    this._lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() };
  }

  _hitTestDuringDrag(x, y, prevX, prevY) {
    // 1. 先检查当前层文件夹/归档槽
    const folderRows = this._els.colActive.querySelectorAll(".folder-row");
    for (const row of folderRows) {
      const r = row.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        this._safeAnchor = null;
        const folderId = row.dataset.folderId;
        const hasChildren = row.dataset.hasChildren === "1";
        if (this._dwellKind !== "folder" || this._dwellTargetId !== folderId) {
          this._clearDwell();
          this._dwellKind = "folder";
          this._dwellTargetId = folderId;
          this._syncTargetHighlight();
          if (hasChildren) {
            this._dwellTimer = this._setTimer(() => {
              this._dwellTimer = null;
              if (this._drag?.started && this._dwellTargetId === folderId) {
                this._drillInto(folderId, false);
              }
            }, this._dwellMs);
          }
        }
        return;
      }
    }

    // 2. 检查级联父层栏（带安全三角防误切）
    if (!this._els.colParent.hidden) {
      const parentRows = this._els.colParent.querySelectorAll(".parent-row");
      const activeRect = this._els.colActive.getBoundingClientRect();
      for (const pRow of parentRows) {
        const r = pRow.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          const parentId = pRow.dataset.parentId;
          const isCurrentParent = parentId === this._pathIds[this._pathIds.length - 1];
          if (isCurrentParent) {
            this._safeAnchor = { x: prevX, y: prevY, t: performance.now() };
            this._clearDwell();
            this._syncTargetHighlight();
            return;
          }
          // 若指针正向右侧子栏斜向移动且落在安全三角内，则暂缓切换
          if (
            this._safeAnchor &&
            performance.now() - this._safeAnchor.t < 380 &&
            x >= this._safeAnchor.x &&
            pointInTriangle(
              x,
              y,
              this._safeAnchor.x - 4,
              this._safeAnchor.y,
              activeRect.left + 8,
              activeRect.top,
              activeRect.left + 8,
              activeRect.bottom
            )
          ) {
            return;
          }
          if (this._dwellKind !== "parent" || this._dwellTargetId !== parentId) {
            this._clearDwell();
            this._dwellKind = "parent";
            this._dwellTargetId = parentId;
            this._syncTargetHighlight();
            this._dwellTimer = this._setTimer(() => {
              this._dwellTimer = null;
              if (this._drag?.started && this._dwellTargetId === parentId) {
                this._switchParentBranch(parentId);
              }
            }, Math.round(this._dwellMs * 0.85));
          }
          return;
        }
      }
    }

    // 3. 检查顶部面包屑（拖拽悬停可退回上级）
    const crumbBtns = this._els.crumbs.querySelectorAll(".crumb-btn");
    for (const cBtn of crumbBtns) {
      const r = cBtn.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        const targetDepth = Number(cBtn.dataset.crumbDepth);
        if (targetDepth < this._pathIds.length) {
          const cid = `crumb:${targetDepth}`;
          if (this._dwellKind !== "crumb" || this._dwellTargetId !== cid) {
            this._clearDwell();
            this._dwellKind = "crumb";
            this._dwellTargetId = cid;
            this._syncTargetHighlight();
            this._dwellTimer = this._setTimer(() => {
              this._dwellTimer = null;
              if (this._drag?.started && this._dwellTargetId === cid) {
                this._navigateToDepth(targetDepth, false);
              }
            }, Math.round(this._dwellMs * 0.9));
          }
        }
        return;
      }
    }

    // 4. 在归档区空白处
    if (this._dwellTargetId !== null) {
      this._clearDwell();
      this._syncTargetHighlight();
    }
  }

  _syncTargetHighlight() {
    if (!this._els) return;
    const isDragging = Boolean(this._drag?.started);
    this._els.colActive.querySelectorAll(".folder-row").forEach((row) => {
      const match = this._dwellKind === "folder" && this._dwellTargetId === row.dataset.folderId;
      row.dataset.targeted = match ? "1" : "0";
      row.dataset.dwelling = match && isDragging && row.dataset.hasChildren === "1" ? "1" : "0";
    });
    this._els.colParent.querySelectorAll(".parent-row").forEach((row) => {
      const match = this._dwellKind === "parent" && this._dwellTargetId === row.dataset.parentId;
      row.dataset.dwell = match ? "1" : "0";
    });
    this._els.crumbs.querySelectorAll(".crumb-btn").forEach((btn) => {
      const match =
        this._dwellKind === "crumb" && this._dwellTargetId === `crumb:${btn.dataset.crumbDepth}`;
      btn.dataset.dwell = match ? "1" : "0";
    });
  }

  _onPointerUp(e) {
    const d = this._drag;
    if (!d || e.pointerId !== d.pointerId) return;

    if (!d.started) {
      this._drag = null;
      return;
    }

    const targetFolderId = this._dwellKind === "folder" ? this._dwellTargetId : null;
    const fromRect = d.ghostEl ? d.ghostEl.getBoundingClientRect() : d.sourceRect;
    const item = d.item;
    const wasOutside = d.outside;

    this._clearDwell();

    if (!wasOutside && targetFolderId) {
      this._cancelDragState();
      this._archiveItemToFolder(item.id, targetFolderId, fromRect);
    } else {
      this._animateCancelBack(d);
    }
  }

  _animateCancelBack(d) {
    const ghost = d.ghostEl;
    const item = d.item;
    const src = d.sourceRect;
    this._drag = null;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._clearDwell();

    if (ghost && !this._reduced) {
      ghost.style.transition = "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out";
      ghost.style.transform = `translate3d(${src.left}px, ${src.top}px, 0) scale(0.96)`;
      ghost.style.opacity = "0.2";
      this._setTimer(() => {
        if (ghost.parentNode) ghost.remove();
      }, 250);
    } else if (ghost) {
      ghost.remove();
    }

    this._lastNotice = {
      kind: "cancel",
      text: `已取消归档「${item.name}」，卡片已弹回待归档列表`,
      canUndo: this._history.length > 0,
    };
    this.dispatchEvent(
      new CustomEvent("dp-cancel", {
        bubbles: true,
        composed: true,
        detail: { item: deepClone(item), reason: "drag-out" },
      })
    );
    this._announce(`已取消归档 ${item.name}`);
    this._render();
  }

  _cancelDragWithNotice(reason) {
    const d = this._drag;
    if (!d) return;
    if (!d.started) {
      this._drag = null;
      return;
    }
    this._animateCancelBack(d);
    if (reason === "escape") {
      this._lastNotice = {
        kind: "cancel",
        text: "已按 Esc 取消本次归档操作",
        canUndo: this._history.length > 0,
      };
      this._renderFooter();
    }
  }

  _cancelDragState() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._drag?.ghostEl) {
      this._drag.ghostEl.remove();
    }
    this._drag = null;
  }

  _clearDwell() {
    if (this._dwellTimer != null) {
      this._clearTimer(this._dwellTimer);
      this._dwellTimer = null;
    }
    this._dwellTargetId = null;
    this._dwellKind = null;
  }

  // ---------- 归档吸入与撤销 ----------

  _archiveItemToFolder(itemId, folderId, customFromRect = null) {
    const idx = this._items.findIndex((x) => x.id === itemId);
    if (idx === -1) return;
    const hit = this._findNodeAndAncestors(folderId);
    if (!hit) return;

    const item = this._items[idx];
    const sourceCard = this._els.cardList.querySelector(
      `.file-card[data-item-id="${CSS.escape(itemId)}"]`
    );
    const targetRow = this._els.colActive.querySelector(
      `.folder-row[data-folder-id="${CSS.escape(folderId)}"]`
    );

    const fromRect = customFromRect || (sourceCard ? sourceCard.getBoundingClientRect() : null);
    const toRect = targetRow ? targetRow.getBoundingClientRect() : null;

    // 播放缩小吸入动画
    if (fromRect && toRect && !this._reduced) {
      this._playSuctionAnimation(item, fromRect, toRect);
    }

    // 更新状态
    this._items.splice(idx, 1);
    this._armedItemId = null;
    this._adjustBranchCount(folderId, 1);
    if (Array.isArray(hit.node.recent)) {
      hit.node.recent.unshift(item.name);
    } else if (hit.node.isSlot) {
      hit.node.recent = [item.name];
    }

    const pathNames = hit.trail.map((n) => n.name);
    const pathIds = hit.trail.map((n) => n.id);
    this._history.push({
      item: deepClone(item),
      index: idx,
      targetId: folderId,
      pathNames,
      pathIds,
    });

    this._absorbedFolderId = folderId;
    this._freshItemName = item.name;
    this._lastNotice = {
      kind: "receipt",
      text: `已归档「${item.name}」→ ${pathNames.join(" / ")}`,
      canUndo: true,
    };

    this.dispatchEvent(
      new CustomEvent("dp-archive", {
        bubbles: true,
        composed: true,
        detail: {
          item: deepClone(item),
          targetId: folderId,
          path: pathNames,
          pathIds,
        },
      })
    );
    this._announce(`已将 ${item.name} 归档至 ${pathNames.join(" / ")}`);

    this._render({ type: "first-card" });

    this._setTimer(() => {
      if (this._absorbedFolderId === folderId) {
        this._absorbedFolderId = null;
        this._render();
      }
    }, 440);
  }

  _playSuctionAnimation(item, fromRect, toRect) {
    const flyer = document.createElement("div");
    flyer.className = "ghost-card";
    flyer.style.width = `${Math.max(140, Math.round(fromRect.width))}px`;

    const iconBox = document.createElement("span");
    iconBox.className = "file-icon";
    iconBox.setAttribute("aria-hidden", "true");
    iconBox.innerHTML = `<svg viewBox="0 0 24 24">${this._safeIcon(item.icon)}</svg>`;

    const body = document.createElement("span");
    body.className = "file-body";
    const nameEl = document.createElement("span");
    nameEl.className = "file-name";
    nameEl.textContent = item.name;
    body.appendChild(nameEl);
    flyer.append(iconBox, body);

    const startX = fromRect.left;
    const startY = fromRect.top;
    const targetX = toRect.left + 26 - fromRect.width * 0.5;
    const targetY = toRect.top + toRect.height * 0.5 - fromRect.height * 0.5;

    flyer.style.transform = `translate3d(${startX}px, ${startY}px, 0) scale(0.95)`;
    flyer.style.opacity = "1";
    this._els.ghostLayer.appendChild(flyer);

    requestAnimationFrame(() => {
      flyer.style.transition =
        "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out";
      flyer.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(0.18) rotate(-5deg)`;
      flyer.style.opacity = "0";
    });

    this._setTimer(() => {
      if (flyer.parentNode) flyer.remove();
    }, 330);
  }

  undo() {
    if (this._history.length === 0) return false;
    const last = this._history.pop();
    const insertIdx = clamp(last.index, 0, this._items.length);
    this._items.splice(insertIdx, 0, last.item);
    this._adjustBranchCount(last.targetId, -1);

    const hit = this._findNodeAndAncestors(last.targetId);
    if (hit && Array.isArray(hit.node.recent)) {
      const rIdx = hit.node.recent.indexOf(last.item.name);
      if (rIdx !== -1) hit.node.recent.splice(rIdx, 1);
    }

    this._freshItemName = null;
    this._absorbedFolderId = null;
    this._lastNotice = {
      kind: "cancel",
      text: `已撤销归档，「${last.item.name}」已回到待归档列表`,
      canUndo: this._history.length > 0,
    };

    this.dispatchEvent(
      new CustomEvent("dp-undo", {
        bubbles: true,
        composed: true,
        detail: {
          item: deepClone(last.item),
          targetId: last.targetId,
          path: last.pathNames,
        },
      })
    );
    this._announce(`已撤销归档，${last.item.name} 已恢复`);
    this._render({ type: "card", id: last.item.id });
    return true;
  }

  reset() {
    this._stopDemo();
    this._cancelDragState();
    this._clearDwell();
    this._items = deepClone(this._baseItems);
    this._tree = deepClone(this._baseTree);
    this._pathIds = [];
    this._layerDir = "up";
    this._armedItemId = null;
    this._history = [];
    this._lastNotice = null;
    this._absorbedFolderId = null;
    this._freshItemName = null;
    this._announce("已重置待归档条目与四层文件夹");
    this._render();
  }

  // ---------- 键盘逐层归档 ----------

  _toggleArmItem(itemId, focusFolders = false) {
    if (this._armedItemId === itemId) {
      this._armedItemId = null;
      this._render({ type: "card", id: itemId });
      return;
    }
    this._armedItemId = itemId;
    const item = this._items.find((x) => x.id === itemId);
    this._announce(
      `已选中 ${item ? item.name : ""}，用方向键选择文件夹，按回车逐层钻入或归档，按 Escape 取消`
    );
    this._render(focusFolders ? { type: "first-folder" } : null);
  }

  _onKeyDown(e) {
    // ⌘Z / Ctrl+Z 撤销
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
      if (this._history.length > 0) {
        e.preventDefault();
        this._stopDemo();
        this.undo();
      }
      return;
    }

    if (e.key === "Escape") {
      if (this._drag?.started) {
        e.preventDefault();
        this._cancelDragWithNotice("escape");
        return;
      }
      if (this._armedItemId) {
        e.preventDefault();
        const prevId = this._armedItemId;
        const item = this._items.find((x) => x.id === prevId);
        this._armedItemId = null;
        this._lastNotice = {
          kind: "cancel",
          text: `已取消「${item ? item.name : ""}」的键盘归档`,
          canUndo: this._history.length > 0,
        };
        if (item) {
          this.dispatchEvent(
            new CustomEvent("dp-cancel", {
              bubbles: true,
              composed: true,
              detail: { item: deepClone(item), reason: "escape" },
            })
          );
        }
        this._announce("已取消键盘归档");
        this._render({ type: "card", id: prevId });
        return;
      }
      if (this._pathIds.length > 0) {
        e.preventDefault();
        this._stepUp(true);
      }
      return;
    }

    const activeEl = this.shadowRoot.activeElement;
    if (!activeEl) return;

    // 卡片列表内键盘导航
    if (activeEl.classList.contains("file-card")) {
      const cards = [...this._els.cardList.querySelectorAll(".file-card")];
      const idx = cards.indexOf(activeEl);
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        const next = cards[(idx + 1) % cards.length];
        next?.focus();
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = cards[(idx - 1 + cards.length) % cards.length];
        prev?.focus();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this._stopDemo();
        this._toggleArmItem(activeEl.dataset.itemId, true);
      }
      return;
    }

    // 文件夹列表内键盘导航与回车逐层归档
    if (activeEl.classList.contains("folder-row")) {
      const rows = [...this._els.colActive.querySelectorAll(".folder-row")];
      const idx = rows.indexOf(activeEl);
      const folderId = activeEl.dataset.folderId;
      const hasChildren = activeEl.dataset.hasChildren === "1";

      if (e.key === "ArrowDown") {
        e.preventDefault();
        rows[(idx + 1) % rows.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        rows[(idx - 1 + rows.length) % rows.length]?.focus();
      } else if (e.key === "ArrowRight" && hasChildren) {
        e.preventDefault();
        this._drillInto(folderId, true);
      } else if (e.key === "Backspace" || e.key === "ArrowLeft") {
        if (this._pathIds.length > 0) {
          e.preventDefault();
          this._stepUp(true);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (this._armedItemId) {
          if (!hasChildren || e.shiftKey) {
            this._archiveItemToFolder(this._armedItemId, folderId, null);
          } else {
            this._drillInto(folderId, true);
          }
        } else if (hasChildren) {
          this._drillInto(folderId, true);
        }
      }
    }
  }

  // ---------- 自动演示 ----------

  _stopDemo() {
    if (!this._demoActive) return;
    this._demoActive = false;
    this._clearAllTimers();
    this._clearDwell();
    this._syncTargetHighlight();
    if (this._els?.demoBtn) {
      this._els.demoBtn.dataset.active = "0";
      this._els.demoBtn.textContent = "自动演示";
    }
  }

  replay() {
    this._stopDemo();
    this.reset();
    if (this._items.length === 0) return;

    this._demoActive = true;
    const item = this._items[0];
    this._armedItemId = item.id;
    this._render();

    const stepMs = this._reduced ? 180 : Math.max(420, this._dwellMs + 140);
    const route = ["brand", "brand-vi", "brand-vi-logo", "slot-final"];

    const runStep = (idx) => {
      if (!this._demoActive) return;
      const folderId = route[idx];
      this._dwellKind = "folder";
      this._dwellTargetId = folderId;
      this._syncTargetHighlight();

      if (idx < route.length - 1) {
        this._setTimer(() => {
          if (!this._demoActive) return;
          this._drillInto(folderId, false);
          this._setTimer(() => runStep(idx + 1), this._reduced ? 120 : 260);
        }, stepMs);
      } else {
        this._setTimer(() => {
          if (!this._demoActive) return;
          this._demoActive = false;
          this._clearDwell();
          this._archiveItemToFolder(item.id, folderId, null);
        }, stepMs);
      }
    };

    this._setTimer(() => runStep(0), this._reduced ? 100 : 280);
  }
}

if (!customElements.get("dp-nested-folder-archive")) {
  customElements.define("dp-nested-folder-archive", DpNestedFolderArchive);
}
