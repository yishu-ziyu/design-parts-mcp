// <dp-sticky-todo-widget> — 桌面便签待办小组件（零依赖原生 Web Component）
// 灵感来自桌面便签与裁切贴纸交互：4 种纸色（暖黄/雾蓝/淡绿/暖纸）、小/中双尺寸、
// 右上角可点击微翘纯 SVG 裁切白边贴纸、原地勾选划线、回车新增、单条删除与深浅双主题。

const PAPERS = Object.freeze({
  yellow: { id: "yellow", label: "暖黄", swatch: "#f7df7c", swatchDark: "#8f7529" },
  blue: { id: "blue", label: "雾蓝", swatch: "#b8daf8", swatchDark: "#3f698f" },
  green: { id: "green", label: "淡绿", swatch: "#b9e4c2", swatchDark: "#3d744d" },
  paper: { id: "paper", label: "暖纸", swatch: "#efe8da", swatchDark: "#5e5a52" },
});
const PAPER_ORDER = ["yellow", "blue", "green", "paper"];

const SIZES = Object.freeze({
  small: { id: "small", label: "小" },
  medium: { id: "medium", label: "中" },
});

const STICKER_ORDER = ["sun", "coffee", "camera", "plane"];

// 纯 SVG 裁切白边小贴纸（含右下微翘折角），仅从白名单查表
const STICKERS = Object.freeze({
  sun: {
    id: "sun",
    label: "晴日徽章贴纸",
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="st-sun-clip"><circle cx="32" cy="32" r="24"/></clipPath>
      </defs>
      <circle cx="32" cy="32" r="27" fill="var(--_sticker-border)"/>
      <g clip-path="url(#st-sun-clip)">
        <circle cx="32" cy="32" r="24" fill="#fff6d6"/>
        <g stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round">
          <line x1="32" y1="10" x2="32" y2="15"/>
          <line x1="32" y1="49" x2="32" y2="54"/>
          <line x1="10" y1="32" x2="15" y2="32"/>
          <line x1="49" y1="32" x2="54" y2="32"/>
          <line x1="16.5" y1="16.5" x2="20" y2="20"/>
          <line x1="44" y1="44" x2="47.5" y2="47.5"/>
          <line x1="47.5" y1="16.5" x2="44" y2="20"/>
          <line x1="20" y1="44" x2="16.5" y2="47.5"/>
        </g>
        <circle cx="32" cy="32" r="12.5" fill="#fbbf24"/>
        <circle cx="28" cy="30.5" r="1.5" fill="#5c3605"/>
        <circle cx="36" cy="30.5" r="1.5" fill="#5c3605"/>
        <path d="M28.5 34.8 Q32 37.8 35.5 34.8" fill="none" stroke="#5c3605" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="25.2" cy="33.2" r="2.1" fill="#f97316" opacity="0.38"/>
        <circle cx="38.8" cy="33.2" r="2.1" fill="#f97316" opacity="0.38"/>
      </g>
      <path class="peel-shadow" d="M39 54.5 C46 53 53 46 54.5 39 L47.5 47.5 Z" fill="rgba(24,20,14,0.18)"/>
      <path class="peel-flap" d="M39 54.5 C43.5 48.5 48.5 43.5 54.5 39 C51.5 45.5 45.5 51.5 39 54.5 Z" fill="var(--_sticker-curl)" stroke="rgba(24,20,14,0.12)" stroke-width="0.8"/>
    </svg>`,
  },
  coffee: {
    id: "coffee",
    label: "手冲杯贴纸",
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect x="6" y="6" width="52" height="52" rx="16" fill="var(--_sticker-border)"/>
      <rect x="9.5" y="9.5" width="45" height="45" rx="13" fill="#f7ede2"/>
      <path d="M24 19 C24 16 26.5 16 26.5 13.5" fill="none" stroke="#b08968" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M32 18.5 C32 15.5 34.5 15.5 34.5 13" fill="none" stroke="#b08968" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M40 19.5 C40 17 42 17 42 15" fill="none" stroke="#b08968" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M42 29 H46 C48.8 29 50.5 31 50.5 34 C50.5 37 48.8 39 46 39 H42" fill="none" stroke="#7f5539" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M18 25 H43 V39 C43 44.2 38.8 48 33.5 48 H27.5 C22.2 48 18 44.2 18 39 Z" fill="#ffffff" stroke="#7f5539" stroke-width="2.2" stroke-linejoin="round"/>
      <ellipse cx="30.5" cy="25.2" rx="11.5" ry="2.6" fill="#9c6644"/>
      <path d="M27.8 36.2 C27.8 34.4 30.5 34.4 30.5 36.5 C30.5 34.4 33.2 34.4 33.2 36.2 C33.2 38.6 30.5 40.5 30.5 40.5 C30.5 40.5 27.8 38.6 27.8 36.2 Z" fill="#d97742"/>
      <path class="peel-shadow" d="M43 56.5 C50 55.5 55.5 50 56.5 43 L49.5 49.5 Z" fill="rgba(24,20,14,0.18)"/>
      <path class="peel-flap" d="M43 56.5 C46.5 50 50 46.5 56.5 43 C53 49 49 53 43 56.5 Z" fill="var(--_sticker-curl)" stroke="rgba(24,20,14,0.12)" stroke-width="0.8"/>
    </svg>`,
  },
  camera: {
    id: "camera",
    label: "胶片机贴纸",
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect x="5" y="10" width="54" height="44" rx="14" fill="var(--_sticker-border)"/>
      <rect x="8.5" y="13.5" width="47" height="37" rx="11" fill="#e9f2f7"/>
      <rect x="14" y="21" width="36" height="24" rx="6" fill="#334155"/>
      <path d="M14 27 H50 V24 C50 22.3 48.7 21 47 21 H17 C15.3 21 14 22.3 14 24 Z" fill="#cbd5e1"/>
      <rect x="19" y="18" width="9" height="4" rx="1.5" fill="#94a3b8"/>
      <circle cx="43.5" cy="24" r="2" fill="#e15b48"/>
      <circle cx="32" cy="34.5" r="8.5" fill="#1e293b" stroke="#e2e8f0" stroke-width="2"/>
      <circle cx="32" cy="34.5" r="4.6" fill="#38bdf8" opacity="0.72"/>
      <circle cx="30" cy="32.5" r="1.6" fill="#ffffff" opacity="0.9"/>
      <path class="peel-shadow" d="M44 52.8 C51 51.8 56.8 46 57.8 39 L50.8 45.8 Z" fill="rgba(24,20,14,0.18)"/>
      <path class="peel-flap" d="M44 52.8 C47.5 46.2 51.2 42.5 57.8 39 C54.2 45 50 49.2 44 52.8 Z" fill="var(--_sticker-curl)" stroke="rgba(24,20,14,0.12)" stroke-width="0.8"/>
    </svg>`,
  },
  plane: {
    id: "plane",
    label: "纸飞机贴纸",
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect x="6" y="6" width="52" height="52" rx="18" fill="var(--_sticker-border)"/>
      <rect x="9.5" y="9.5" width="45" height="45" rx="15" fill="#e7f3ec"/>
      <path d="M16 45 C22 41 25 38 29 35" fill="none" stroke="#4f8a6e" stroke-width="1.8" stroke-dasharray="3 3" stroke-linecap="round"/>
      <polygon points="48,18 17,29 29,34 48,18" fill="#ffffff" stroke="#2f664d" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="48,18 29,34 34,46 48,18" fill="#cde8d7" stroke="#2f664d" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="29,34 34,46 37.5,37.5" fill="#89bfa0" stroke="#2f664d" stroke-width="1.5" stroke-linejoin="round"/>
      <path class="peel-shadow" d="M43 56.5 C50 55.5 55.5 50 56.5 43 L49.5 49.5 Z" fill="rgba(24,20,14,0.18)"/>
      <path class="peel-flap" d="M43 56.5 C46.5 50 50 46.5 56.5 43 C53 49 49 53 43 56.5 Z" fill="var(--_sticker-curl)" stroke="rgba(24,20,14,0.12)" stroke-width="0.8"/>
    </svg>`,
  },
});

const DEFAULT_ITEMS = [
  { id: "t1", text: "整理下周版本发布清单", done: true },
  { id: "t2", text: "核对图标描边与圆角规范", done: false },
  { id: "t3", text: "补齐暗黑模式卡片对比度", done: false },
  { id: "t4", text: "周五前同步设计评审结论", done: false },
];

const STYLES = `
:host {
  --_surface: var(--dp-surface, #ffffff);
  --_surface-subtle: var(--dp-surface-subtle, #f2efe9);
  --_ink: var(--dp-ink, #1f1d1a);
  --_muted: var(--dp-muted, #6f6a60);
  --_accent: var(--dp-accent, #c2651a);
  --_line: var(--dp-line, rgba(24, 24, 27, 0.11));
  --_radius: var(--dp-radius, 14px);
  --_font: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);

  --_paper-bg: #fef6cc;
  --_paper-top: rgba(255, 255, 255, 0.56);
  --_paper-dot: rgba(138, 108, 28, 0.11);
  --_paper-rule: rgba(120, 92, 24, 0.12);
  --_paper-shadow:
    0 1px 2px rgba(28, 22, 12, 0.06),
    0 8px 20px -8px rgba(28, 22, 12, 0.14),
    0 20px 38px -18px rgba(28, 22, 12, 0.16);
  --_sticker-border: #ffffff;
  --_sticker-curl: #f3f1ec;
  --_input-bg: rgba(255, 255, 255, 0.52);

  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--_font);
  color: var(--_ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --_surface: var(--dp-surface, #1d1f24);
  --_surface-subtle: var(--dp-surface-subtle, #282b32);
  --_ink: var(--dp-ink, #f2f0ea);
  --_muted: var(--dp-muted, #9b978f);
  --_accent: var(--dp-accent, #e59348);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));

  --_paper-bg: #2c2719;
  --_paper-top: rgba(255, 240, 196, 0.06);
  --_paper-dot: rgba(255, 229, 153, 0.08);
  --_paper-rule: rgba(255, 232, 173, 0.10);
  --_paper-shadow:
    0 1px 2px rgba(0, 0, 0, 0.36),
    0 12px 26px -10px rgba(0, 0, 0, 0.56),
    0 24px 44px -18px rgba(0, 0, 0, 0.62);
  --_sticker-border: #f5f3ee;
  --_sticker-curl: #dcd8cf;
  --_input-bg: rgba(0, 0, 0, 0.22);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  max-width: 376px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: max-width 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

.shell[data-size="small"] {
  max-width: 268px;
}

/* 左右对称留出 10px 安全区，使微翘贴纸跨出便签右上角的同时与底栏左右完全齐平且零视口溢出 */
.note-stage {
  position: relative;
  padding: 12px 10px 0 10px;
}

.note {
  position: relative;
  width: 100%;
  border-radius: calc(var(--_radius) + 6px);
  background-color: var(--_paper-bg);
  background-image:
    linear-gradient(180deg, var(--_paper-top) 0%, transparent 48%),
    radial-gradient(var(--_paper-dot) 1px, transparent 1px);
  background-size: 100% 100%, 16px 16px;
  background-position: 0 0, 8px 8px;
  border: 1px solid var(--_line);
  box-shadow: var(--_paper-shadow);
  padding: 18px 18px 14px;
  color: var(--_ink);
  transition:
    background-color 240ms cubic-bezier(0.22, 1, 0.36, 1),
    padding 240ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 240ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 200ms ease-out;
}

.shell[data-size="small"] .note {
  padding: 14px 14px 12px;
}

/* 4 种纸色（浅色） */
.note[data-paper="yellow"] {
  --_paper-bg: #fef6cc;
  --_paper-dot: rgba(145, 114, 24, 0.11);
  --_paper-rule: rgba(120, 92, 24, 0.12);
}
.note[data-paper="blue"] {
  --_paper-bg: #e4f1fc;
  --_paper-dot: rgba(48, 102, 158, 0.11);
  --_paper-rule: rgba(48, 102, 158, 0.12);
}
.note[data-paper="green"] {
  --_paper-bg: #e4f4e7;
  --_paper-dot: rgba(42, 118, 66, 0.11);
  --_paper-rule: rgba(42, 118, 66, 0.12);
}
.note[data-paper="paper"] {
  --_paper-bg: var(--_surface);
  --_paper-dot: rgba(105, 92, 74, 0.09);
  --_paper-rule: var(--_line);
}

/* 4 种纸色（深色） */
:host([theme="dark"]) .note[data-paper="yellow"] {
  --_paper-bg: #2c2719;
  --_paper-dot: rgba(255, 226, 148, 0.08);
  --_paper-rule: rgba(255, 226, 148, 0.10);
}
:host([theme="dark"]) .note[data-paper="blue"] {
  --_paper-bg: #192430;
  --_paper-dot: rgba(162, 206, 250, 0.08);
  --_paper-rule: rgba(162, 206, 250, 0.11);
}
:host([theme="dark"]) .note[data-paper="green"] {
  --_paper-bg: #19271f;
  --_paper-dot: rgba(164, 224, 182, 0.08);
  --_paper-rule: rgba(164, 224, 182, 0.10);
}
:host([theme="dark"]) .note[data-paper="paper"] {
  --_paper-bg: var(--_surface);
  --_paper-dot: rgba(255, 255, 255, 0.06);
  --_paper-rule: var(--_line);
}

/* 右上角纯 SVG 裁切白边微翘贴纸 */
.sticker-btn {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 3;
  width: 60px;
  height: 60px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  transform: rotate(7deg);
  transform-origin: 50% 50%;
  filter: drop-shadow(0 4px 8px rgba(24, 20, 14, 0.18));
  transition:
    transform 240ms cubic-bezier(0.34, 1.4, 0.64, 1),
    filter 220ms ease-out,
    width 240ms cubic-bezier(0.22, 1, 0.36, 1),
    height 240ms cubic-bezier(0.22, 1, 0.36, 1);
  -webkit-tap-highlight-color: transparent;
}

.shell[data-size="small"] .sticker-btn {
  width: 50px;
  height: 50px;
}

.sticker-btn[hidden] {
  display: none;
}

.sticker-btn:active {
  transform: rotate(4deg) scale(0.94);
}

.sticker-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
  border-radius: 14px;
}

.sticker-btn.is-popping {
  animation: dp-sticker-pop 320ms cubic-bezier(0.22, 1.24, 0.36, 1);
}

.sticker-btn .peel-flap {
  transform-origin: 48px 48px;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes dp-sticker-pop {
  0% {
    opacity: 0.72;
    transform: rotate(2deg) scale(0.92) translateY(-3px);
  }
  58% {
    opacity: 1;
    transform: rotate(10deg) scale(1.06) translateY(-2px);
  }
  100% {
    opacity: 1;
    transform: rotate(7deg) scale(1) translateY(0);
  }
}

/* 顶部标题区（为右上角贴纸留出净空） */
.header {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 52px;
  margin-bottom: 10px;
}

.shell[data-size="small"] .header {
  padding-right: 42px;
  margin-bottom: 8px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: var(--_ink);
}

.shell[data-size="small"] .title {
  font-size: 15px;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.subtitle {
  font-size: 12px;
  line-height: 1.35;
  color: var(--_muted);
}

.count-pill {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  background-color: var(--_surface-subtle);
  border: 1px solid var(--_line);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--_muted);
  transition: background-color 180ms ease-out, color 180ms ease-out;
}

.count-pill.is-complete {
  color: var(--_accent);
}

/* 进度细条 */
.progress-track {
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--_paper-rule);
  margin-bottom: 10px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background-color: var(--_accent);
  transition: width 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* 待办列表 */
.todo-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.todo-item {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) 24px;
  align-items: start;
  gap: 8px;
  padding: 8px 2px;
  border-bottom: 1px dashed var(--_paper-rule);
  transition:
    opacity 180ms ease-out,
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.shell[data-size="small"] .todo-item {
  padding: 6px 0;
  gap: 7px;
}

.todo-item:last-child {
  border-bottom: 0;
}

.todo-item.is-entering {
  animation: dp-row-in 210ms cubic-bezier(0.22, 1, 0.36, 1);
}

.todo-item.is-leaving {
  opacity: 0;
  transform: translateX(10px);
  pointer-events: none;
}

@keyframes dp-row-in {
  0% {
    opacity: 0;
    transform: translateY(6px) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* 自定义勾选框 */
.check-btn {
  width: 20px;
  height: 20px;
  margin-top: 1px;
  padding: 0;
  border-radius: 6px;
  border: 1.5px solid var(--_muted);
  background-color: var(--_input-bg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #ffffff;
  transition:
    background-color 180ms ease-out,
    border-color 180ms ease-out,
    transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  -webkit-tap-highlight-color: transparent;
}

.check-btn:active {
  transform: scale(0.92);
}

.check-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

.check-btn[aria-checked="true"] {
  background-color: var(--_accent);
  border-color: var(--_accent);
}

.check-svg {
  width: 12px;
  height: 12px;
  display: block;
}

.check-path {
  fill: none;
  stroke: #ffffff;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 18;
  stroke-dashoffset: 18;
  transition: stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.check-btn[aria-checked="true"] .check-path {
  stroke-dashoffset: 0;
}

/* 文本与完成划线 */
.todo-label-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  margin: 0;
  text-align: left;
  font: inherit;
  cursor: pointer;
  min-width: 0;
  color: inherit;
}

.todo-label-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.todo-text {
  position: relative;
  display: inline;
  font-size: 14px;
  line-height: 1.48;
  color: var(--_ink);
  word-break: break-word;
  background-image: linear-gradient(currentColor, currentColor);
  background-repeat: no-repeat;
  background-position: 0 54%;
  background-size: 0% 1.4px;
  transition:
    color 200ms ease-out,
    background-size 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.shell[data-size="small"] .todo-text {
  font-size: 13px;
  line-height: 1.44;
}

.todo-item.is-done .todo-text {
  color: var(--_muted);
  background-size: 100% 1.4px;
}

/* 单条删除按钮 */
.del-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--_muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.56;
  transition:
    opacity 150ms ease-out,
    background-color 150ms ease-out,
    color 150ms ease-out,
    transform 140ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.del-btn:active {
  transform: scale(0.92);
}

.del-btn:focus-visible {
  opacity: 1;
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

/* 空状态 */
.empty-state {
  padding: 16px 6px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.empty-state[hidden] {
  display: none;
}

.empty-text {
  margin: 0;
  font-size: 13px;
  color: var(--_muted);
}

.restore-btn {
  border: 1px solid var(--_line);
  background-color: var(--_surface);
  color: var(--_ink);
  font: 500 12px/1 var(--_font);
  padding: 7px 11px;
  border-radius: 999px;
  cursor: pointer;
  transition: transform 140ms ease-out, border-color 150ms ease-out;
}

.restore-btn:active {
  transform: scale(0.95);
}

.restore-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 底部回车新增输入条 */
.add-form {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 5px 5px 10px;
  border-radius: var(--_radius);
  background-color: var(--_input-bg);
  border: 1px solid var(--_line);
  transition: border-color 160ms ease-out, box-shadow 160ms ease-out;
}

.add-form:focus-within {
  border-color: var(--_accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--_accent) 18%, transparent);
}

.add-input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--_ink);
  font: 400 13px/1.4 var(--_font);
  padding: 4px 0;
  outline: none;
}

.add-input::placeholder {
  color: var(--_muted);
}

.add-submit {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background-color: var(--_accent);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: opacity 150ms ease-out, transform 140ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.add-submit:active {
  transform: scale(0.93);
}

.add-submit:focus-visible {
  outline: 2px solid var(--_ink);
  outline-offset: 2px;
}

/* 底部纸色与尺寸切换托盘 */
.dock {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin: 0 10px;
  padding: 7px 10px;
  border-radius: var(--_radius);
  background-color: var(--_surface);
  border: 1px solid var(--_line);
  box-shadow:
    0 1px 2px rgba(24, 24, 27, 0.04),
    0 6px 14px -8px rgba(24, 24, 27, 0.12);
}

.dock[hidden] {
  display: none;
}

.swatches {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.swatch {
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--_line);
  cursor: pointer;
  position: relative;
  transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 150ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.swatch[data-paper="yellow"] { background-color: #f7df7c; }
.swatch[data-paper="blue"] { background-color: #b8daf8; }
.swatch[data-paper="green"] { background-color: #b9e4c2; }
.swatch[data-paper="paper"] { background-color: #efe8da; }

:host([theme="dark"]) .swatch[data-paper="yellow"] { background-color: #9e8234; }
:host([theme="dark"]) .swatch[data-paper="blue"] { background-color: #46739c; }
:host([theme="dark"]) .swatch[data-paper="green"] { background-color: #447d55; }
:host([theme="dark"]) .swatch[data-paper="paper"] { background-color: #6b665d; }

.swatch[aria-checked="true"] {
  box-shadow: 0 0 0 2px var(--_surface), 0 0 0 3.5px var(--_accent);
}

.swatch:active {
  transform: scale(0.92);
}

.swatch:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 3px;
}

.size-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 10px;
  background-color: var(--_surface-subtle);
  border: 1px solid var(--_line);
}

.size-btn {
  border: 0;
  background: transparent;
  color: var(--_muted);
  font: 500 12px/1 var(--_font);
  padding: 5px 10px;
  border-radius: 7px;
  cursor: pointer;
  transition: background-color 160ms ease-out, color 160ms ease-out, transform 130ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.size-btn[aria-pressed="true"] {
  background-color: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
}

.size-btn:active {
  transform: scale(0.95);
}

.size-btn:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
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
  border: 0;
}

@media (hover: hover) and (pointer: fine) {
  .sticker-btn:hover {
    transform: rotate(11deg) translateY(-2px);
    filter: drop-shadow(0 7px 12px rgba(24, 20, 14, 0.24));
  }
  .sticker-btn:hover .peel-flap {
    transform: translate(-1.5px, -1.5px) scale(1.08);
  }
  .todo-item .del-btn {
    opacity: 0;
  }
  .todo-item:hover .del-btn,
  .todo-item:focus-within .del-btn {
    opacity: 0.72;
  }
  .del-btn:hover {
    opacity: 1;
    background-color: color-mix(in srgb, var(--_ink) 8%, transparent);
    color: var(--_ink);
  }
  .check-btn:hover {
    border-color: var(--_accent);
  }
  .swatch:hover {
    transform: translateY(-1px);
  }
  .add-submit:hover {
    opacity: 0.9;
  }
  .restore-btn:hover {
    border-color: var(--_accent);
  }
}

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

export class DpStickyTodoWidget extends HTMLElement {
  static get observedAttributes() {
    return ["paper", "size", "sticker", "title", "subtitle", "theme", "reduced-motion", "hide-controls"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._ac = null;
    this._timers = new Set();
    this._rafId = 0;
    this._seq = 100;
    this._items = DEFAULT_ITEMS.map((item) => ({ ...item }));
    this._leavingIds = new Set();
    this._enteringId = null;
  }

  get paper() {
    const raw = this.getAttribute("paper");
    return raw && Object.hasOwn(PAPERS, raw) ? raw : "yellow";
  }

  set paper(val) {
    if (Object.hasOwn(PAPERS, String(val))) {
      this.setAttribute("paper", String(val));
    }
  }

  get size() {
    const raw = this.getAttribute("size");
    return raw && Object.hasOwn(SIZES, raw) ? raw : "medium";
  }

  set size(val) {
    if (Object.hasOwn(SIZES, String(val))) {
      this.setAttribute("size", String(val));
    }
  }

  get sticker() {
    const raw = this.getAttribute("sticker");
    if (raw === "none") return "none";
    return raw && Object.hasOwn(STICKERS, raw) ? raw : "sun";
  }

  set sticker(val) {
    const key = String(val);
    if (key === "none" || Object.hasOwn(STICKERS, key)) {
      this.setAttribute("sticker", key);
    }
  }

  get items() {
    return this._items.map((item) => ({ ...item }));
  }

  set items(list) {
    if (!Array.isArray(list)) return;
    this._leavingIds.clear();
    this._enteringId = null;
    this._items = list
      .filter((entry) => entry && typeof entry.text === "string" && entry.text.trim())
      .map((entry) => ({
        id: typeof entry.id === "string" && entry.id ? entry.id : `t${++this._seq}`,
        text: entry.text.trim().slice(0, 80),
        done: Boolean(entry.done),
      }));
    if (this._built) this._renderList();
  }

  connectedCallback() {
    if (!this._built) {
      this._buildDom();
      this._built = true;
    }
    this._bindEvents();
    this._syncAll();
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    for (const id of this._timers) {
      clearTimeout(id);
    }
    this._timers.clear();
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    this._leavingIds.clear();
    this._enteringId = null;
  }

  attributeChangedCallback() {
    if (this._built) {
      this._syncMeta();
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

  _isReducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _buildDom() {
    const style = document.createElement("style");
    style.textContent = STYLES;

    const shell = document.createElement("div");
    shell.className = "shell";

    shell.innerHTML = `
      <div class="note-stage">
        <button class="sticker-btn" type="button" aria-label="切换贴纸"></button>
        <section class="note" aria-label="桌面便签待办">
          <header class="header">
            <div class="title-row">
              <h2 class="title"></h2>
              <span class="count-pill" aria-label="完成进度"></span>
            </div>
            <div class="meta-row">
              <span class="subtitle"></span>
            </div>
          </header>
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill"></div>
          </div>
          <ul class="todo-list" role="list"></ul>
          <div class="empty-state" hidden>
            <p class="empty-text">便签已清空，回车记下一条新待办</p>
            <button class="restore-btn" type="button">恢复示例待办</button>
          </div>
          <form class="add-form" novalidate>
            <input class="add-input" type="text" maxlength="80" placeholder="写一条新待办，回车添加…" aria-label="新增待办内容">
            <button class="add-submit" type="submit" aria-label="添加待办">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                <path d="M7 2.5V11.5M2.5 7H11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              </svg>
            </button>
          </form>
        </section>
      </div>
      <div class="dock" aria-label="便签纸色与尺寸控制">
        <div class="swatches" role="radiogroup" aria-label="便签纸色"></div>
        <div class="size-seg" role="group" aria-label="小组件尺寸">
          <button class="size-btn" type="button" data-size="small" aria-pressed="false">小号</button>
          <button class="size-btn" type="button" data-size="medium" aria-pressed="true">中号</button>
        </div>
      </div>
      <div class="sr-only" aria-live="polite" aria-atomic="true"></div>
    `;

    const swatchesEl = shell.querySelector(".swatches");
    for (const key of PAPER_ORDER) {
      const p = PAPERS[key];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch";
      btn.dataset.paper = p.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", "false");
      btn.setAttribute("aria-label", `纸色：${p.label}`);
      btn.title = p.label;
      swatchesEl.appendChild(btn);
    }

    this.shadowRoot.append(style, shell);

    this._els = {
      shell,
      note: shell.querySelector(".note"),
      stickerBtn: shell.querySelector(".sticker-btn"),
      title: shell.querySelector(".title"),
      subtitle: shell.querySelector(".subtitle"),
      countPill: shell.querySelector(".count-pill"),
      progressFill: shell.querySelector(".progress-fill"),
      list: shell.querySelector(".todo-list"),
      empty: shell.querySelector(".empty-state"),
      restoreBtn: shell.querySelector(".restore-btn"),
      form: shell.querySelector(".add-form"),
      input: shell.querySelector(".add-input"),
      dock: shell.querySelector(".dock"),
      swatches: swatchesEl,
      sizeBtns: [...shell.querySelectorAll(".size-btn")],
      live: shell.querySelector(".sr-only"),
    };
  }

  _bindEvents() {
    if (this._ac) this._ac.abort();
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._els.stickerBtn.addEventListener("click", () => this.cycleSticker(), { signal });

    this._els.list.addEventListener("click", (e) => {
      const delBtn = e.target.closest(".del-btn");
      if (delBtn) {
        const id = delBtn.dataset.id;
        if (id) this.removeItem(id);
        return;
      }
      const toggleTarget = e.target.closest(".check-btn, .todo-label-btn");
      if (toggleTarget) {
        const id = toggleTarget.dataset.id;
        if (id) this.toggleItem(id);
      }
    }, { signal });

    this._els.form.addEventListener("submit", (e) => {
      e.preventDefault();
      this._submitInput();
    }, { signal });

    this._els.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        this._submitInput();
      }
    }, { signal });

    this._els.restoreBtn.addEventListener("click", () => {
      this.resetDemo();
    }, { signal });

    this._els.swatches.addEventListener("click", (e) => {
      const btn = e.target.closest(".swatch");
      if (!btn) return;
      const next = btn.dataset.paper;
      if (next && Object.hasOwn(PAPERS, next)) {
        this.setPaper(next);
      }
    }, { signal });

    this._els.swatches.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const idx = PAPER_ORDER.indexOf(this.paper);
      const delta = e.key === "ArrowRight" ? 1 : -1;
      const next = PAPER_ORDER[(idx + delta + PAPER_ORDER.length) % PAPER_ORDER.length];
      this.setPaper(next);
      const nextBtn = this._els.swatches.querySelector(`.swatch[data-paper="${next}"]`);
      if (nextBtn) nextBtn.focus();
    }, { signal });

    for (const btn of this._els.sizeBtns) {
      btn.addEventListener("click", () => {
        const next = btn.dataset.size;
        if (next && Object.hasOwn(SIZES, next)) {
          this.setSize(next);
        }
      }, { signal });
    }
  }

  _syncAll() {
    this._syncMeta();
    this._renderList();
  }

  _syncMeta() {
    const paper = this.paper;
    const size = this.size;
    const stickerKey = this.sticker;

    this._els.shell.dataset.size = size;
    this._els.note.dataset.paper = paper;
    this._els.dock.hidden = this.hasAttribute("hide-controls");

    this._els.title.textContent = this.getAttribute("title") || "今日便签";
    this._els.subtitle.textContent = this.getAttribute("subtitle") || "桌面待办";

    // 同步贴纸
    if (stickerKey === "none") {
      this._els.stickerBtn.hidden = true;
    } else {
      const stickerData = STICKERS[stickerKey];
      this._els.stickerBtn.hidden = false;
      this._els.stickerBtn.setAttribute("aria-label", `${stickerData.label}，点击换一枚贴纸`);
      this._els.stickerBtn.title = `${stickerData.label}（点击切换）`;
      if (this._els.stickerBtn.dataset.sticker !== stickerKey) {
        this._els.stickerBtn.dataset.sticker = stickerKey;
        this._els.stickerBtn.innerHTML = stickerData.svg;
      }
    }

    // 同步色板单选
    const swatchBtns = this._els.swatches.querySelectorAll(".swatch");
    for (const btn of swatchBtns) {
      const active = btn.dataset.paper === paper;
      btn.setAttribute("aria-checked", String(active));
      btn.tabIndex = active ? 0 : -1;
    }

    // 同步尺寸切换
    for (const btn of this._els.sizeBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.size === size));
    }
  }

  _renderList() {
    const listEl = this._els.list;
    listEl.textContent = "";

    const total = this._items.length;
    let doneCount = 0;

    for (const item of this._items) {
      if (item.done) doneCount++;
      const li = document.createElement("li");
      li.className = "todo-item";
      li.dataset.id = item.id;
      if (item.done) li.classList.add("is-done");
      if (item.id === this._enteringId) li.classList.add("is-entering");
      if (this._leavingIds.has(item.id)) li.classList.add("is-leaving");

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "check-btn";
      checkBtn.dataset.id = item.id;
      checkBtn.setAttribute("role", "checkbox");
      checkBtn.setAttribute("aria-checked", String(item.done));
      checkBtn.setAttribute("aria-label", `${item.done ? "取消完成" : "标记完成"}：${item.text}`);
      checkBtn.innerHTML = `<svg class="check-svg" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path class="check-path" d="M2.2 6.3 L4.8 8.9 L9.8 3.2"/></svg>`;

      const labelBtn = document.createElement("button");
      labelBtn.type = "button";
      labelBtn.className = "todo-label-btn";
      labelBtn.dataset.id = item.id;
      const textSpan = document.createElement("span");
      textSpan.className = "todo-text";
      textSpan.textContent = item.text;
      labelBtn.appendChild(textSpan);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "del-btn";
      delBtn.dataset.id = item.id;
      delBtn.setAttribute("aria-label", `删除待办：${item.text}`);
      delBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3 3L9 9M9 3L3 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;

      li.append(checkBtn, labelBtn, delBtn);
      listEl.appendChild(li);
    }

    this._els.empty.hidden = total > 0;
    this._els.countPill.textContent = `${doneCount}/${total}`;
    this._els.countPill.classList.toggle("is-complete", total > 0 && doneCount === total);
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    this._els.progressFill.style.width = `${pct}%`;
  }

  _announce(msg) {
    if (!this._els?.live) return;
    this._els.live.textContent = "";
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = requestAnimationFrame(() => {
      this._rafId = 0;
      if (this._els?.live) this._els.live.textContent = msg;
    });
  }

  _emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  _submitInput() {
    const val = this._els.input.value.trim();
    if (!val) return;
    this.addItem(val);
    this._els.input.value = "";
    this._els.input.focus();
  }

  addItem(text) {
    const clean = String(text ?? "").trim().slice(0, 80);
    if (!clean) return null;
    const item = { id: `t${++this._seq}`, text: clean, done: false };
    this._items.push(item);
    this._enteringId = item.id;
    this._renderList();
    this._schedule(() => {
      if (this._enteringId === item.id) this._enteringId = null;
    }, 260);
    this._announce(`已添加待办：${clean}`);
    this._emit("dp-add", { item: { ...item }, items: this.items });
    this._emit("dp-change", { items: this.items, paper: this.paper, size: this.size });
    return item;
  }

  toggleItem(id) {
    const item = this._items.find((entry) => entry.id === id);
    if (!item || this._leavingIds.has(id)) return;
    item.done = !item.done;
    this._enteringId = null;
    this._renderList();
    this._announce(`${item.done ? "已完成" : "已恢复未完成"}：${item.text}`);
    this._emit("dp-toggle", { item: { ...item }, items: this.items });
    this._emit("dp-change", { items: this.items, paper: this.paper, size: this.size });
  }

  removeItem(id) {
    const idx = this._items.findIndex((entry) => entry.id === id);
    if (idx === -1 || this._leavingIds.has(id)) return;
    const removed = this._items[idx];
    const finish = () => {
      this._leavingIds.delete(id);
      const curIdx = this._items.findIndex((entry) => entry.id === id);
      if (curIdx !== -1) this._items.splice(curIdx, 1);
      this._renderList();
      this._announce(`已删除待办：${removed.text}`);
      this._emit("dp-delete", { item: { ...removed }, items: this.items });
      this._emit("dp-change", { items: this.items, paper: this.paper, size: this.size });
    };

    if (this._isReducedMotion()) {
      finish();
      return;
    }

    this._leavingIds.add(id);
    const row = this._els.list.querySelector(`.todo-item[data-id="${CSS.escape(id)}"]`);
    if (row) row.classList.add("is-leaving");
    this._schedule(finish, 180);
  }

  setPaper(paper) {
    if (!Object.hasOwn(PAPERS, paper)) return;
    this.setAttribute("paper", paper);
    this._announce(`已切换纸色为${PAPERS[paper].label}`);
    this._emit("dp-paper", { paper });
    this._emit("dp-change", { items: this.items, paper, size: this.size });
  }

  setSize(size) {
    if (!Object.hasOwn(SIZES, size)) return;
    this.setAttribute("size", size);
    this._announce(`已切换尺寸为${SIZES[size].label}号`);
    this._emit("dp-size", { size });
    this._emit("dp-change", { items: this.items, paper: this.paper, size });
  }

  cycleSticker() {
    const cur = this.sticker;
    const idx = STICKER_ORDER.indexOf(cur);
    const next = STICKER_ORDER[(idx + 1) % STICKER_ORDER.length];
    this.setAttribute("sticker", next);
    if (!this._isReducedMotion() && this._els?.stickerBtn) {
      this._els.stickerBtn.classList.remove("is-popping");
      void this._els.stickerBtn.offsetWidth;
      this._els.stickerBtn.classList.add("is-popping");
      this._schedule(() => {
        if (this._els?.stickerBtn) this._els.stickerBtn.classList.remove("is-popping");
      }, 340);
    }
    this._announce(`已切换为${STICKERS[next].label}`);
    this._emit("dp-sticker", { sticker: next });
  }

  resetDemo() {
    this._leavingIds.clear();
    this._enteringId = null;
    this._items = DEFAULT_ITEMS.map((item) => ({ ...item }));
    this._renderList();
    this._announce("已恢复示例待办");
    this._emit("dp-change", { items: this.items, paper: this.paper, size: this.size });
  }
}

if (!customElements.get("dp-sticky-todo-widget")) {
  customElements.define("dp-sticky-todo-widget", DpStickyTodoWidget);
}
