/**
 * <dp-skeuo-buttons> — 拟物按压按钮体系
 *
 * 材质层级、按压光影反转与字号比例缩放思路参考 Vibe Design Tips #001（@Kubai087，https://vibedesign.tips/001-skeuomorphic-buttons/）。
 * 组件源码、SVG 图标、示例文案与交互对照面板均为本库独立编写，零外部依赖。
 *
 * 属性：mode("skeuo"|"flat") / size("md"|"lg") / lang("zh"|"en") / theme("dark") / reduced-motion
 * 事件：dp-press、dp-mode-change、dp-size-change
 * 方法：setMode(mode)、setSize(size)、pulseVariant(variant)
 */

const COPY = {
  zh: {
    title: "拟物按钮材质",
    subSkeuo: "五层顶光阴影 · 按下下沉 1px 并反转高光",
    subFlat: "普通扁平对照 · 无渐变顶光与分层阴影",
    modeSkeuo: "拟物 5 层",
    modeFlat: "扁平对照",
    modeGroup: "材质模式",
    sizeGroup: "按钮尺寸",
    primary: "发布变更",
    secondary: "保存草稿",
    ghost: "稍后处理",
    danger: "移除节点",
    locked: "已锁定",
    iconRefresh: "刷新状态",
    iconSliders: "调节参数",
    iconCopy: "复制令牌",
    groupSemantic: "语义按钮",
    groupIcons: "图标键帽与辅助态",
    idleSkeuo: "按住任意按钮，观察顶光反转、内压影激活与 1px 下沉",
    idleFlat: "当前为扁平基线对照：按压缺少光影景深与物理回弹感",
    pressedSkeuo: (v) => `按压中 · ${v} · 渐变反转 · 内压影激活 · ↓1u`,
    pressedFlat: (v) => `按压中 · ${v} · 仅平面变暗（无景深塌缩）`,
    clicked: (label, mode) => `已触发「${label}」（${mode === "skeuo" ? "拟物 140ms 阴影回弹" : "扁平态"}）`,
    layersRest: ["1 顶光渐变", "2 1px 深边", "3 顶内高光", "4 底内暗边", "5 双层外影"],
    layersPressed: ["1 渐变反转", "2 1px 深边", "3 内压阴影", "4 底边托线", "5 外影塌缩"],
    layersFlat: ["1 纯色平底", "2 普通边框", "3 无内高光", "4 无内暗边", "5 无分层影"],
  },
  en: {
    title: "Tactile Button Material",
    subSkeuo: "Five lit layers · 1px press depth & flipped sheen",
    subFlat: "Flat baseline · no top light or layered elevation",
    modeSkeuo: "Skeuo 5-layer",
    modeFlat: "Flat baseline",
    modeGroup: "Material mode",
    sizeGroup: "Button size",
    primary: "Publish",
    secondary: "Save draft",
    ghost: "Dismiss",
    danger: "Delete node",
    locked: "Locked",
    iconRefresh: "Refresh",
    iconSliders: "Tune parameters",
    iconCopy: "Copy tokens",
    groupSemantic: "Semantic variants",
    groupIcons: "Icon keycaps & disabled",
    idleSkeuo: "Press and hold any keycap to inspect flipped lighting and 1px travel",
    idleFlat: "Flat comparison active: press lacks depth collapse and specular shift",
    pressedSkeuo: (v) => `Pressed · ${v} · gradient flipped · inner shadow active · ↓1u`,
    pressedFlat: (v) => `Pressed · ${v} · flat tint only (no depth collapse)`,
    clicked: (label, mode) => `Triggered "${label}" (${mode === "skeuo" ? "140ms shadow release" : "flat mode"})`,
    layersRest: ["1 Top gradient", "2 1px edge", "3 Top highlight", "4 Bottom shade", "5 Dual drop"],
    layersPressed: ["1 Flipped face", "2 1px edge", "3 Pressed inset", "4 Bottom rim", "5 Shadow collapse"],
    layersFlat: ["1 Solid fill", "2 Plain border", "3 No highlight", "4 No shade", "5 No elevation"],
  },
};

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 620px;
  min-width: 0;
  container-type: inline-size;

  --bg: var(--dp-surface, #ffffff);
  --bg-subtle: var(--dp-surface-subtle, #f3f4f6);
  --ink: var(--dp-ink, #171923);
  --muted: var(--dp-muted, #646b7a);
  --accent: var(--dp-accent, #2558e8);
  --line: var(--dp-line, rgba(15, 23, 42, 0.11));
  --radius: var(--dp-radius, 18px);
  --u: 1px;

  --panel-shadow:
    0 1px 2px rgba(15, 23, 42, 0.04),
    0 12px 28px -12px rgba(15, 23, 42, 0.10);

  /* 1. Primary (neutral slate face) */
  --p-top: #444d60;
  --p-bot: #273042;
  --p-hover-top: #4f596f;
  --p-hover-bot: #313b50;
  --p-press-top: #232b3b;
  --p-press-bot: #374052;
  --p-edge: #12161f;
  --p-fg: #ffffff;
  --p-hi: rgba(255, 255, 255, 0.18);
  --p-shade: rgba(0, 0, 0, 0.24);
  --p-press-in: rgba(0, 0, 0, 0.42);
  --p-drop-1: rgba(15, 23, 42, 0.20);
  --p-drop-2: rgba(15, 23, 42, 0.30);
  --p-drop-hover: rgba(15, 23, 42, 0.34);

  /* 2. Secondary (raised white key) */
  --s-top: #ffffff;
  --s-bot: #f3f4f6;
  --s-hover-top: #ffffff;
  --s-hover-bot: #f8f9fb;
  --s-press-top: #e9ecf0;
  --s-press-bot: #f6f7f9;
  --s-edge: rgba(15, 23, 42, 0.15);
  --s-fg: #1f2937;
  --s-hi: rgba(255, 255, 255, 0.96);
  --s-shade: rgba(15, 23, 42, 0.065);
  --s-press-in: rgba(15, 23, 42, 0.14);
  --s-press-rim: rgba(255, 255, 255, 0.92);
  --s-drop-1: rgba(15, 23, 42, 0.07);
  --s-drop-2: rgba(15, 23, 42, 0.10);
  --s-drop-hover: rgba(15, 23, 42, 0.13);

  /* 3. Ghost */
  --g-hover-bg: rgba(15, 23, 42, 0.055);
  --g-press-bg: rgba(15, 23, 42, 0.085);
  --g-press-in: rgba(15, 23, 42, 0.14);

  /* 4. Danger (tactile crimson) */
  --d-top: #dc4c4c;
  --d-bot: #b92d2d;
  --d-hover-top: #e55858;
  --d-hover-bot: #c63737;
  --d-press-top: #a62626;
  --d-press-bot: #ca3d3d;
  --d-edge: #7f1d1d;
  --d-fg: #ffffff;
  --d-hi: rgba(255, 255, 255, 0.22);
  --d-shade: rgba(69, 10, 10, 0.28);
  --d-press-in: rgba(69, 10, 10, 0.44);
  --d-drop-1: rgba(127, 29, 29, 0.22);
  --d-drop-2: rgba(127, 29, 29, 0.30);
  --d-drop-hover: rgba(127, 29, 29, 0.36);

  font-family: var(--dp-font, Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}

:host([size="lg"]) {
  --u: 1.142857px;
}

:host([theme="dark"]) {
  --bg: var(--dp-surface, #1a1c22);
  --bg-subtle: var(--dp-surface-subtle, #242730);
  --ink: var(--dp-ink, #f2f3f5);
  --muted: var(--dp-muted, #989fad);
  --accent: var(--dp-accent, #5b8cff);
  --line: var(--dp-line, rgba(255, 255, 255, 0.10));

  --panel-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 16px 36px -14px rgba(0, 0, 0, 0.62);

  --p-top: #505b72;
  --p-bot: #353e52;
  --p-hover-top: #5b6781;
  --p-hover-bot: #3e4960;
  --p-press-top: #2c3445;
  --p-press-bot: #424c61;
  --p-edge: #0c0e14;
  --p-hi: rgba(255, 255, 255, 0.22);
  --p-shade: rgba(0, 0, 0, 0.38);
  --p-press-in: rgba(0, 0, 0, 0.56);
  --p-drop-1: rgba(0, 0, 0, 0.42);
  --p-drop-2: rgba(0, 0, 0, 0.55);
  --p-drop-hover: rgba(0, 0, 0, 0.65);

  --s-top: #313642;
  --s-bot: #252933;
  --s-hover-top: #393f4d;
  --s-hover-bot: #2b303c;
  --s-press-top: #1f232c;
  --s-press-bot: #2b303b;
  --s-edge: rgba(0, 0, 0, 0.52);
  --s-fg: #eceef2;
  --s-hi: rgba(255, 255, 255, 0.12);
  --s-shade: rgba(0, 0, 0, 0.32);
  --s-press-in: rgba(0, 0, 0, 0.46);
  --s-press-rim: rgba(255, 255, 255, 0.08);
  --s-drop-1: rgba(0, 0, 0, 0.30);
  --s-drop-2: rgba(0, 0, 0, 0.42);
  --s-drop-hover: rgba(0, 0, 0, 0.50);

  --g-hover-bg: rgba(255, 255, 255, 0.07);
  --g-press-bg: rgba(255, 255, 255, 0.05);
  --g-press-in: rgba(0, 0, 0, 0.48);

  --d-top: #d14343;
  --d-bot: #a62828;
  --d-hover-top: #dc4f4f;
  --d-hover-bot: #b53131;
  --d-press-top: #8f2020;
  --d-press-bot: #b83333;
  --d-edge: #4c0d0d;
  --d-drop-1: rgba(0, 0, 0, 0.38);
  --d-drop-2: rgba(0, 0, 0, 0.52);
  --d-drop-hover: rgba(0, 0, 0, 0.62);
}

*, *::before, *::after { box-sizing: border-box; }

.panel {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--panel-shadow);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.title-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.accent-dot {
  width: 8px;
  height: 8px;
  border-radius: 99px;
  background: var(--accent);
  flex: none;
}

.title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.012em;
  color: var(--ink);
}

.sub {
  margin: 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.seg {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: calc(var(--radius) * 0.55);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  gap: 2px;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: calc(var(--radius) * 0.4);
  cursor: pointer;
  transition: background-color 150ms ease-out, color 150ms ease-out, box-shadow 150ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.seg-btn[aria-pressed="true"] {
  background: var(--bg);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.seg-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sec-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

/* ====== Core Tactile Skeuomorphic Button System ====== */
.btn {
  --btn-h: calc(40 * var(--u));
  --btn-px: calc(18 * var(--u));
  --btn-rad: calc(10 * var(--u));
  --btn-fs: calc(14 * var(--u));
  --btn-gap: calc(7 * var(--u));
  --btn-ico: calc(16 * var(--u));

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--btn-gap);
  height: var(--btn-h);
  padding: 0 var(--btn-px);
  border-radius: var(--btn-rad);
  border: 1px solid transparent;
  font: inherit;
  font-size: var(--btn-fs);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transform: translateY(0);
  transition:
    transform 120ms cubic-bezier(0.23, 1, 0.32, 1),
    box-shadow 140ms cubic-bezier(0.23, 1, 0.32, 1),
    background-color 160ms ease-out,
    border-color 160ms ease-out,
    color 160ms ease-out;
}

.btn svg {
  width: var(--btn-ico);
  height: var(--btn-ico);
  flex: none;
  display: block;
}

.btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.btn:disabled {
  opacity: 0.46;
  cursor: not-allowed;
  pointer-events: none;
}

.btn--icon {
  width: var(--btn-h);
  padding: 0;
}

/* Primary: 5-layer neutral slate */
.btn--primary {
  color: var(--p-fg);
  border-color: var(--p-edge);
  background: linear-gradient(180deg, var(--p-top) 0%, var(--p-bot) 100%);
  text-shadow: 0 calc(-1 * var(--u)) 0 rgba(0, 0, 0, 0.28);
  box-shadow:
    inset 0 calc(1 * var(--u)) 0 var(--p-hi),
    inset 0 calc(-1 * var(--u)) 0 var(--p-shade),
    0 calc(1 * var(--u)) calc(2 * var(--u)) var(--p-drop-1),
    0 calc(4 * var(--u)) calc(10 * var(--u)) calc(-3 * var(--u)) var(--p-drop-2);
}

.btn--primary:active,
.btn--primary.is-pressed {
  transform: translateY(calc(1 * var(--u)));
  background: linear-gradient(180deg, var(--p-press-top) 0%, var(--p-press-bot) 100%);
  box-shadow:
    inset 0 calc(1 * var(--u)) calc(2 * var(--u)) var(--p-press-in),
    inset 0 0 0 transparent,
    0 calc(1 * var(--u)) calc(1 * var(--u)) var(--p-drop-1),
    0 0 0 0 transparent;
}

/* Secondary: 5-layer raised key */
.btn--secondary {
  color: var(--s-fg);
  border-color: var(--s-edge);
  background: linear-gradient(180deg, var(--s-top) 0%, var(--s-bot) 100%);
  box-shadow:
    inset 0 calc(1 * var(--u)) 0 var(--s-hi),
    inset 0 calc(-1 * var(--u)) 0 var(--s-shade),
    0 calc(1 * var(--u)) calc(2 * var(--u)) var(--s-drop-1),
    0 calc(4 * var(--u)) calc(10 * var(--u)) calc(-3 * var(--u)) var(--s-drop-2);
}

.btn--secondary:active,
.btn--secondary.is-pressed {
  transform: translateY(calc(1 * var(--u)));
  background: linear-gradient(180deg, var(--s-press-top) 0%, var(--s-press-bot) 100%);
  box-shadow:
    inset 0 calc(1 * var(--u)) calc(2 * var(--u)) var(--s-press-in),
    inset 0 0 0 transparent,
    0 calc(1 * var(--u)) 0 var(--s-press-rim),
    0 0 0 0 transparent;
}

/* Ghost: calm at rest, recessed well on press */
.btn--ghost {
  color: var(--ink);
  border-color: transparent;
  background: transparent;
  box-shadow:
    inset 0 0 0 transparent,
    inset 0 0 0 transparent,
    0 0 0 transparent,
    0 0 0 0 transparent;
}

.btn--ghost:active,
.btn--ghost.is-pressed {
  transform: translateY(calc(1 * var(--u)));
  background: var(--g-press-bg);
  border-color: var(--line);
  box-shadow:
    inset 0 calc(1 * var(--u)) calc(2.5 * var(--u)) var(--g-press-in),
    inset 0 0 0 transparent,
    0 0 0 transparent,
    0 0 0 0 transparent;
}

/* Danger: 5-layer tactile crimson */
.btn--danger {
  color: var(--d-fg);
  border-color: var(--d-edge);
  background: linear-gradient(180deg, var(--d-top) 0%, var(--d-bot) 100%);
  text-shadow: 0 calc(-1 * var(--u)) 0 rgba(69, 10, 10, 0.34);
  box-shadow:
    inset 0 calc(1 * var(--u)) 0 var(--d-hi),
    inset 0 calc(-1 * var(--u)) 0 var(--d-shade),
    0 calc(1 * var(--u)) calc(2 * var(--u)) var(--d-drop-1),
    0 calc(4 * var(--u)) calc(10 * var(--u)) calc(-3 * var(--u)) var(--d-drop-2);
}

.btn--danger:active,
.btn--danger.is-pressed {
  transform: translateY(calc(1 * var(--u)));
  background: linear-gradient(180deg, var(--d-press-top) 0%, var(--d-press-bot) 100%);
  box-shadow:
    inset 0 calc(1 * var(--u)) calc(2 * var(--u)) var(--d-press-in),
    inset 0 0 0 transparent,
    0 calc(1 * var(--u)) calc(1 * var(--u)) var(--d-drop-1),
    0 0 0 0 transparent;
}

/* ====== Flat Comparison Baseline Mode ====== */
.panel[data-mode="flat"] .btn--primary {
  background: #333c4e;
  border-color: transparent;
  text-shadow: none;
  box-shadow: none;
}
.panel[data-mode="flat"] .btn--primary:active,
.panel[data-mode="flat"] .btn--primary.is-pressed {
  transform: none;
  background: #252c3a;
  box-shadow: none;
}

.panel[data-mode="flat"] .btn--secondary {
  background: var(--bg-subtle);
  border-color: var(--line);
  box-shadow: none;
}
.panel[data-mode="flat"] .btn--secondary:active,
.panel[data-mode="flat"] .btn--secondary.is-pressed {
  transform: none;
  background: var(--line);
  box-shadow: none;
}

.panel[data-mode="flat"] .btn--ghost {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
}
.panel[data-mode="flat"] .btn--ghost:active,
.panel[data-mode="flat"] .btn--ghost.is-pressed {
  transform: none;
  background: var(--g-press-bg);
  border-color: transparent;
  box-shadow: none;
}

.panel[data-mode="flat"] .btn--danger {
  background: #c53636;
  border-color: transparent;
  text-shadow: none;
  box-shadow: none;
}
.panel[data-mode="flat"] .btn--danger:active,
.panel[data-mode="flat"] .btn--danger.is-pressed {
  transform: none;
  background: #a52828;
  box-shadow: none;
}

/* ====== Pointer-fine hover rules strictly gated ====== */
@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--ink);
  }
  .btn--primary:hover {
    background: linear-gradient(180deg, var(--p-hover-top) 0%, var(--p-hover-bot) 100%);
    box-shadow:
      inset 0 calc(1 * var(--u)) 0 var(--p-hi),
      inset 0 calc(-1 * var(--u)) 0 var(--p-shade),
      0 calc(1 * var(--u)) calc(2 * var(--u)) var(--p-drop-1),
      0 calc(8 * var(--u)) calc(16 * var(--u)) calc(-5 * var(--u)) var(--p-drop-hover);
  }
  .btn--secondary:hover {
    background: linear-gradient(180deg, var(--s-hover-top) 0%, var(--s-hover-bot) 100%);
    box-shadow:
      inset 0 calc(1 * var(--u)) 0 var(--s-hi),
      inset 0 calc(-1 * var(--u)) 0 var(--s-shade),
      0 calc(1 * var(--u)) calc(2 * var(--u)) var(--s-drop-1),
      0 calc(8 * var(--u)) calc(16 * var(--u)) calc(-5 * var(--u)) var(--s-drop-hover);
  }
  .btn--ghost:hover {
    background: var(--g-hover-bg);
  }
  .btn--danger:hover {
    background: linear-gradient(180deg, var(--d-hover-top) 0%, var(--d-hover-bot) 100%);
    box-shadow:
      inset 0 calc(1 * var(--u)) 0 var(--d-hi),
      inset 0 calc(-1 * var(--u)) 0 var(--d-shade),
      0 calc(1 * var(--u)) calc(2 * var(--u)) var(--d-drop-1),
      0 calc(8 * var(--u)) calc(16 * var(--u)) calc(-5 * var(--u)) var(--d-drop-hover);
  }
  .panel[data-mode="flat"] .btn--primary:hover {
    background: #3d475c;
    box-shadow: none;
  }
  .panel[data-mode="flat"] .btn--secondary:hover {
    background: var(--bg-subtle);
    box-shadow: none;
  }
  .panel[data-mode="flat"] .btn--danger:hover {
    background: #d34141;
    box-shadow: none;
  }
}

/* ====== Layer Telemetry Footer ====== */
.telemetry {
  background: var(--bg-subtle);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 0.65);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.layers {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 5px 8px;
  border-radius: 99px;
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  transition: background-color 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out, opacity 150ms ease-out;
}

.chip.is-dim {
  opacity: 0.45;
  color: var(--muted);
}

.chip.is-hot {
  border-color: var(--accent);
  color: var(--accent);
}

.readout {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

@container (max-width: 420px) {
  .panel {
    padding: 14px;
    gap: 14px;
  }
  .row {
    gap: 8px;
  }
  .btn:not(.btn--icon) {
    --btn-px: calc(14 * var(--u));
  }
}

:host([reduced-motion]) .btn,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .chip {
  transition: none;
}

:host([reduced-motion]) .btn:active,
:host([reduced-motion]) .btn.is-pressed {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .btn,
  .seg-btn,
  .chip {
    transition: none;
  }
  .btn:active,
  .btn.is-pressed {
    transform: none;
  }
}
`;

const ICONS = {
  upload: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 11.5V3.5"/><path d="M4.75 6.5 8 3.25 11.25 6.5"/><path d="M3 13h10"/></svg>`,
  save: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.75h8a1 1 0 0 1 1 1v9.5l-5-2.75-5 2.75v-9.5a1 1 0 0 1 1-1Z"/></svg>`,
  trash: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h10"/><path d="M6 4.5V3.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75V4.5"/><path d="M4.75 4.5 5.4 13a1 1 0 0 0 1 .9h3.2a1 1 0 0 0 1-.9l.65-8.5"/></svg>`,
  refresh: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.35-3.42"/><path d="M13 3.25v2.75h-2.75"/></svg>`,
  sliders: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5h11M2.5 11h11"/><circle cx="6" cy="5" r="1.5" fill="currentColor"/><circle cx="10.5" cy="11" r="1.5" fill="currentColor"/></svg>`,
  copy: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>`,
  lock: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>`,
};

class DpSkeuoButtons extends HTMLElement {
  static observedAttributes = ["mode", "size", "lang", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._activeVariant = null;
    this._lastMessage = "";
    this._pulseTimer = null;
  }

  connectedCallback() {
    if (!this._initialized) {
      this._render();
      this._bindEvents();
      this._initialized = true;
    }
    this._syncUI();
  }

  disconnectedCallback() {
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = null;
    }
    this._activeVariant = null;
    this.shadowRoot?.querySelectorAll(".btn.is-pressed").forEach((b) => b.classList.remove("is-pressed"));
  }

  attributeChangedCallback() {
    if (this.shadowRoot?.firstChild) this._syncUI();
  }

  get mode() {
    return this.getAttribute("mode") === "flat" ? "flat" : "skeuo";
  }

  set mode(val) {
    this.setAttribute("mode", val === "flat" ? "flat" : "skeuo");
  }

  get size() {
    return this.getAttribute("size") === "lg" ? "lg" : "md";
  }

  set size(val) {
    this.setAttribute("size", val === "lg" ? "lg" : "md");
  }

  get lang() {
    return this.getAttribute("lang") === "en" ? "en" : "zh";
  }

  setMode(mode) {
    const next = mode === "flat" ? "flat" : "skeuo";
    if (this.mode !== next) {
      this.mode = next;
      this._lastMessage = "";
      this.dispatchEvent(new CustomEvent("dp-mode-change", { detail: { mode: next }, bubbles: true, composed: true }));
    }
  }

  setSize(size) {
    const next = size === "lg" ? "lg" : "md";
    if (this.size !== next) {
      this.size = next;
      this.dispatchEvent(new CustomEvent("dp-size-change", { detail: { size: next }, bubbles: true, composed: true }));
    }
  }

  pulseVariant(variant = "primary") {
    const btn = this.shadowRoot?.querySelector(`.btn[data-variant="${variant}"]`);
    if (!btn) return;
    if (this._pulseTimer) clearTimeout(this._pulseTimer);
    this.shadowRoot.querySelectorAll(".btn.is-pressed").forEach((b) => b.classList.remove("is-pressed"));
    btn.classList.add("is-pressed");
    this._activeVariant = variant;
    this._syncTelemetry();
    this._pulseTimer = setTimeout(() => {
      this._pulseTimer = null;
      btn.classList.remove("is-pressed");
      this._activeVariant = null;
      const t = COPY[this.lang];
      this._lastMessage = t.clicked(btn.getAttribute("aria-label") || btn.textContent.trim(), this.mode);
      this._syncTelemetry();
    }, 360);
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="panel" data-mode="skeuo">
        <header class="head">
          <div class="title-wrap">
            <div class="title-row">
              <span class="accent-dot" aria-hidden="true"></span>
              <h2 class="title" data-t="title"></h2>
            </div>
            <p class="sub" data-t="sub"></p>
          </div>
          <div class="toolbar">
            <div class="seg" role="group" data-t-aria="modeGroup">
              <button type="button" class="seg-btn" data-set-mode="skeuo" aria-pressed="true" data-t="modeSkeuo"></button>
              <button type="button" class="seg-btn" data-set-mode="flat" aria-pressed="false" data-t="modeFlat"></button>
            </div>
            <div class="seg" role="group" data-t-aria="sizeGroup">
              <button type="button" class="seg-btn" data-set-size="md" aria-pressed="true">md</button>
              <button type="button" class="seg-btn" data-set-size="lg" aria-pressed="false">lg</button>
            </div>
          </div>
        </header>

        <div class="section">
          <div class="sec-label" data-t="groupSemantic"></div>
          <div class="row">
            <button type="button" class="btn btn--primary" data-variant="primary">${ICONS.upload}<span data-t="primary"></span></button>
            <button type="button" class="btn btn--secondary" data-variant="secondary">${ICONS.save}<span data-t="secondary"></span></button>
            <button type="button" class="btn btn--ghost" data-variant="ghost"><span data-t="ghost"></span></button>
            <button type="button" class="btn btn--danger" data-variant="danger">${ICONS.trash}<span data-t="danger"></span></button>
          </div>
        </div>

        <div class="section">
          <div class="sec-label" data-t="groupIcons"></div>
          <div class="row">
            <button type="button" class="btn btn--primary btn--icon" data-variant="icon-primary" data-t-aria="iconRefresh" title="刷新状态">${ICONS.refresh}</button>
            <button type="button" class="btn btn--secondary btn--icon" data-variant="icon-secondary" data-t-aria="iconSliders" title="调节参数">${ICONS.sliders}</button>
            <button type="button" class="btn btn--ghost btn--icon" data-variant="icon-ghost" data-t-aria="iconCopy" title="复制令牌">${ICONS.copy}</button>
            <button type="button" class="btn btn--secondary" data-variant="disabled" disabled>${ICONS.lock}<span data-t="locked"></span></button>
          </div>
        </div>

        <footer class="telemetry">
          <div class="layers" aria-hidden="true">
            <span class="chip" data-layer="0"></span>
            <span class="chip" data-layer="1"></span>
            <span class="chip" data-layer="2"></span>
            <span class="chip" data-layer="3"></span>
            <span class="chip" data-layer="4"></span>
          </div>
          <p class="readout" role="status" aria-live="polite"></p>
        </footer>
      </section>
    `;
  }

  _bindEvents() {
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => {
      const modeBtn = e.target.closest("[data-set-mode]");
      if (modeBtn) {
        this.setMode(modeBtn.dataset.setMode);
        return;
      }
      const sizeBtn = e.target.closest("[data-set-size]");
      if (sizeBtn) {
        this.setSize(sizeBtn.dataset.setSize);
        return;
      }
      const btn = e.target.closest(".btn");
      if (btn && !btn.disabled) {
        const label = btn.getAttribute("aria-label") || btn.textContent.trim();
        const variant = btn.dataset.variant;
        this._lastMessage = COPY[this.lang].clicked(label, this.mode);
        this._syncTelemetry();
        this.dispatchEvent(
          new CustomEvent("dp-press", {
            detail: { variant, label, mode: this.mode, size: this.size },
            bubbles: true,
            composed: true,
          })
        );
      }
    });

    const pressStart = (btn) => {
      if (!btn || btn.disabled) return;
      btn.classList.add("is-pressed");
      this._activeVariant = btn.dataset.variant;
      this._syncTelemetry();
    };

    const pressEnd = (btn) => {
      if (!btn) return;
      btn.classList.remove("is-pressed");
      if (this._activeVariant === btn.dataset.variant) {
        this._activeVariant = null;
        this._syncTelemetry();
      }
    };

    root.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener("pointerdown", () => pressStart(btn));
      btn.addEventListener("pointerup", () => pressEnd(btn));
      btn.addEventListener("pointerleave", () => pressEnd(btn));
      btn.addEventListener("pointercancel", () => pressEnd(btn));
      btn.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") pressStart(btn);
      });
      btn.addEventListener("keyup", (e) => {
        if (e.key === " " || e.key === "Enter") pressEnd(btn);
      });
      btn.addEventListener("blur", () => pressEnd(btn));
    });
  }

  _syncUI() {
    const root = this.shadowRoot;
    const t = COPY[this.lang];
    const mode = this.mode;
    const size = this.size;

    const panel = root.querySelector(".panel");
    panel.dataset.mode = mode;

    root.querySelectorAll("[data-t]").forEach((el) => {
      const key = el.dataset.t;
      if (key === "sub") el.textContent = mode === "skeuo" ? t.subSkeuo : t.subFlat;
      else if (t[key]) el.textContent = t[key];
    });

    root.querySelectorAll("[data-t-aria]").forEach((el) => {
      const key = el.dataset.tAria;
      if (t[key]) {
        el.setAttribute("aria-label", t[key]);
        if (el.classList.contains("btn--icon")) el.setAttribute("title", t[key]);
      }
    });

    root.querySelectorAll("[data-set-mode]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.setMode === mode));
    });
    root.querySelectorAll("[data-set-size]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.setSize === size));
    });

    this._syncTelemetry();
  }

  _syncTelemetry() {
    const root = this.shadowRoot;
    const t = COPY[this.lang];
    const mode = this.mode;
    const pressing = Boolean(this._activeVariant);

    const labels = mode === "flat" ? t.layersFlat : pressing ? t.layersPressed : t.layersRest;
    root.querySelectorAll(".chip").forEach((chip, i) => {
      chip.textContent = labels[i] || "";
      chip.classList.toggle("is-dim", mode === "flat" && i !== 1);
      chip.classList.toggle("is-hot", mode === "skeuo" && pressing && (i === 0 || i === 2 || i === 4));
    });

    const readout = root.querySelector(".readout");
    if (pressing) {
      readout.textContent = mode === "skeuo" ? t.pressedSkeuo(this._activeVariant) : t.pressedFlat(this._activeVariant);
    } else if (this._lastMessage) {
      readout.textContent = this._lastMessage;
    } else {
      readout.textContent = mode === "skeuo" ? t.idleSkeuo : t.idleFlat;
    }
  }
}

if (!customElements.get("dp-skeuo-buttons")) {
  customElements.define("dp-skeuo-buttons", DpSkeuoButtons);
}

export { DpSkeuoButtons };
