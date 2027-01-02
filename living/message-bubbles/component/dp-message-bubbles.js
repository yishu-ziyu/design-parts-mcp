/**
 * <dp-message-bubbles> — 消息气泡材质与分组动效
 *
 * 分组圆角合并、尾巴过渡、材质差异与弹簧落位思路参考 Vibe Design Tips #012（@Kubai087，https://vibedesign.tips/012-message-bubbles/）。
 * 组件源码、程序化天光背景、物理点阵、示例文案与交互控制均为本库原创编写，零外部依赖。
 *
 * 属性：material("light"|"dark"|"glass") / lang("zh"|"en") / theme("dark") / reduced-motion
 * 事件：dp-send、dp-reply、dp-delete、dp-material-change
 * 方法：setMaterial(m)、sendUserMessage(text)、triggerAiReply(text)、deleteBubbleByIndex(idx)、resetThread()
 */

const COPY = {
  zh: {
    title: "消息气泡材质",
    mats: { light: "浅色", dark: "深色", glass: "玻璃" },
    matGroup: "材质风格",
    placeholder: "输入一条消息体验入场与分组…",
    send: "发送",
    quickMe: "+ 连发一条",
    quickAi: "+ AI 回复",
    reset: "重置",
    delLabel: "删除此消息",
    hint: "点击气泡上的 × 可从中间删除，观察上方气泡弹性落位与重新分组",
    typing: "正在生成回复",
    initial: [
      { role: "me", text: "连续发两条消息时，组内间距收窄到 4px。" },
      { role: "me", text: "相邻圆角合并，只有组尾气泡保留过渡尾巴。" },
      { role: "them", text: "已按发送者自动分组：新气泡入场时，旧尾巴在 160ms 内淡出，上方气泡沿弹簧整体上移。" },
    ],
    sampleMe: [
      "再连发一条，看上一条尾巴淡出并收紧圆角。",
      "把这一条插进同一组，观察弹簧上推不重叠。",
      "长句换行时外框先按最终宽度排版，避免动画途中跳行。",
    ],
    sampleAi: [
      "收到。长回复先以 5×5 物理点阵过渡，再原地展开并按片段错峰显现。",
      "点任意一条中间消息的删除键，上方气泡会错峰 55ms 落回空位并轻微回弹。",
      "切换到「深色」可以看到渐变随高度实时变色；切换到「玻璃」则为纯霜雾合并圆角。",
    ],
  },
  en: {
    title: "Message Bubble Materials",
    mats: { light: "Light", dark: "Dark", glass: "Glass" },
    matGroup: "Material style",
    placeholder: "Type a message to test motion…",
    send: "Send",
    quickMe: "+ Send mine",
    quickAi: "+ AI reply",
    reset: "Reset",
    delLabel: "Delete message",
    hint: "Remove any middle bubble to watch upper messages settle with spring bounce and regroup",
    typing: "Generating reply",
    initial: [
      { role: "me", text: "Consecutive messages from one sender tighten to a 4px gap." },
      { role: "me", text: "Joining corners merge smoothly while only the last bubble keeps the tail." },
      { role: "them", text: "Grouped automatically: when a new message lands, the previous tail fades out over 160ms and the thread springs up as one." },
    ],
    sampleMe: [
      "Sending another bubble to merge this group and hand off the tail.",
      "Watch the whole thread rise on a spring without overlapping.",
      "Lines wrap at final width up front so text never reflows mid-flight.",
    ],
    sampleAi: [
      "Replies start with a 5×5 physics dot matrix before unfolding smoothly into place.",
      "Try removing a middle bubble: messages above drop in with a 55ms stagger and soft bounce.",
      "Dark mode maps a live vertical gradient across the thread; Glass uses frosted panes with merged corners.",
    ],
  },
};

const SPRINGS = {
  light: { response: 0.36, damping: 0.82, bounce: 0.30 },
  dark: { response: 0.44, damping: 0.88, bounce: 0.22 },
  glass: { response: 0.42, damping: 0.84, bounce: 0.26 },
};

const GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.08 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\")";

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 540px;
  min-width: 0;
  container-type: inline-size;

  --bg: var(--dp-surface, #ffffff);
  --bg-subtle: var(--dp-surface-subtle, #eef0f4);
  --ink: var(--dp-ink, #17181a);
  --muted: var(--dp-muted, #6b717c);
  --accent: var(--dp-accent, #0a84ff);
  --line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --radius: var(--dp-radius, 20px);

  --frame-shadow:
    0 1px 2px rgba(15, 23, 42, 0.05),
    0 14px 32px -14px rgba(15, 23, 42, 0.14);

  font-family: var(--dp-font, Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}

:host([theme="dark"]) {
  --bg: var(--dp-surface, #171920);
  --bg-subtle: var(--dp-surface-subtle, #252833);
  --ink: var(--dp-ink, #f2f3f5);
  --muted: var(--dp-muted, #949aa6);
  --accent: var(--dp-accent, #3b82f6);
  --line: var(--dp-line, rgba(255, 255, 255, 0.11));

  --frame-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 18px 40px -16px rgba(0, 0, 0, 0.65);
}

*, *::before, *::after { box-sizing: border-box; }

.frame {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--frame-shadow);
  overflow: hidden;
}

/* Header */
.head {
  position: relative;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 16px;
  background: var(--bg);
  border-bottom: 1px solid var(--line);
}

.title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dot-badge {
  width: 8px;
  height: 8px;
  border-radius: 99px;
  background: var(--accent);
  flex: none;
}

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ink);
}

.tabs {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  gap: 2px;
  border-radius: calc(var(--radius) * 0.55);
  background: var(--bg-subtle);
  border: 1px solid var(--line);
}

.tab {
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
  transition: background-color 160ms ease-out, color 160ms ease-out, box-shadow 160ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.tab[aria-pressed="true"] {
  background: var(--bg);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.10);
}

.tab:focus-visible,
.action-pill:focus-visible,
.send-btn:focus-visible,
.del-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* Stage Viewport */
.viewport {
  position: relative;
  height: 318px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 18px 20px 16px;
  display: flex;
  flex-direction: column;
  scroll-behavior: smooth;
  --stage-bg: var(--bg);
  background: var(--stage-bg);
  transition: background-color 240ms ease-out;
}

/* Material: Dark (deep obsidian backdrop + vertical height-mapped gradient) */
.frame[data-material="dark"] .viewport {
  --stage-bg: #0b0d12;
  background: #0b0d12;
}

/* Material: Glass (Cirrus frosted sky backdrop, pure CSS clouds + gentle drift) */
.frame[data-material="glass"] .viewport {
  --stage-bg: #2c68b8;
  background:
    radial-gradient(120% 72% at 22% 96%, rgba(255, 255, 255, 0.86) 0%, rgba(236, 245, 255, 0.52) 38%, rgba(214, 232, 252, 0) 70%),
    radial-gradient(95% 65% at 78% 92%, rgba(255, 255, 255, 0.82) 0%, rgba(226, 239, 255, 0.45) 42%, rgba(200, 224, 250, 0) 72%),
    radial-gradient(70% 52% at 52% 84%, rgba(247, 251, 255, 0.70) 0%, rgba(210, 230, 252, 0) 68%),
    linear-gradient(180deg, #1b56b3 0%, #3d7fd0 46%, #88bce9 82%, #c8e1f7 100%);
}

.sky-drift {
  pointer-events: none;
  position: absolute;
  inset: 0 -48px;
  opacity: 0;
  background:
    radial-gradient(46% 34% at 32% 76%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 72%),
    radial-gradient(50% 36% at 74% 82%, rgba(255, 255, 255, 0.40) 0%, rgba(255, 255, 255, 0) 74%);
  transition: opacity 280ms ease-out;
}

.frame[data-material="glass"] .sky-drift {
  opacity: 1;
  animation: skySway 18s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
}

@keyframes skySway {
  from { transform: translate3d(-24px, 0, 0); }
  to { transform: translate3d(24px, 0, 0); }
}

.thread {
  position: relative;
  z-index: 1;
  margin-top: auto;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}

.msg-row {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  width: 100%;
  margin-top: 14px;
  will-change: transform, opacity;
}

.msg-row:first-child {
  margin-top: 0;
}

.msg-row[data-grouped="true"] {
  margin-top: 4px;
}

.msg-row.is-me {
  justify-content: flex-end;
}

.msg-row.is-them {
  justify-content: flex-start;
}

/* Delete button (subtle, reachable on hover or focus/selection) */
.del-btn {
  appearance: none;
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: 99px;
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--muted);
  font: inherit;
  font-size: 13px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.34;
  transition: opacity 150ms ease-out, transform 150ms ease-out, color 150ms ease-out, border-color 150ms ease-out, background-color 150ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.msg-row.is-me .del-btn {
  order: -1;
}

.frame[data-material="dark"] .del-btn {
  background: #1c2029;
  border-color: rgba(255, 255, 255, 0.14);
  color: #9ba3b0;
}

.frame[data-material="glass"] .del-btn {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.34);
  color: #ffffff;
  backdrop-filter: blur(10px);
}

.del-btn:focus-visible,
.msg-row.is-selected .del-btn {
  opacity: 1;
}

/* Bubble Core Box */
.bubble {
  position: relative;
  max-width: min(78%, 340px);
  padding: 10px 14px;
  font-size: 14px;
  line-height: 1.48;
  letter-spacing: -0.008em;
  border: 1px solid transparent;
  border-radius: 20px;
  word-break: break-word;
  overflow-wrap: anywhere;
  transform-origin: bottom right;
  transition:
    border-radius 200ms cubic-bezier(0.23, 1, 0.32, 1),
    background-color 200ms ease-out,
    color 200ms ease-out,
    border-color 200ms ease-out,
    box-shadow 200ms ease-out;
}

.msg-row.is-them .bubble {
  transform-origin: bottom left;
}

.bubble-text {
  position: relative;
  z-index: 2;
  display: block;
}

/* Group Corner Merging (single / first / middle / last) */
.msg-row.is-me[data-pos="first"] .bubble { border-radius: 20px 20px 6px 20px; }
.msg-row.is-me[data-pos="middle"] .bubble { border-radius: 20px 6px 6px 20px; }
.msg-row.is-me[data-pos="last"] .bubble { border-radius: 20px 6px 20px 20px; }
.msg-row.is-me[data-pos="single"] .bubble { border-radius: 20px; }

.msg-row.is-them[data-pos="first"] .bubble { border-radius: 20px 20px 20px 6px; }
.msg-row.is-them[data-pos="middle"] .bubble { border-radius: 6px 20px 20px 6px; }
.msg-row.is-them[data-pos="last"] .bubble { border-radius: 6px 20px 20px 20px; }
.msg-row.is-them[data-pos="single"] .bubble { border-radius: 20px; }

/* ====== Material 1: Light (Solid + Curl Tail) ====== */
.frame[data-material="light"] .msg-row.is-me .bubble {
  background: var(--accent);
  color: #ffffff;
  --tail-fill: var(--accent);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.frame[data-material="light"] .msg-row.is-them .bubble {
  background: var(--bg-subtle);
  color: var(--ink);
  --tail-fill: var(--bg-subtle);
}

/* ====== Material 2: Dark (Height-mapped Vertical Gradient + Curl Tail) ====== */
.frame[data-material="dark"] .msg-row.is-me .bubble {
  --grad: linear-gradient(180deg, #0b7f86 0%, #0d9488 28%, #10a37f 62%, #1fbf8f 100%);
  background: var(--grad) 0 calc(-1 * var(--top, 0px)) / 100% var(--thread-h, 300px) no-repeat;
  color: #ffffff;
  font-weight: 500;
  --tail-fill: var(--tail-slice, #14a682);
}

.frame[data-material="dark"] .msg-row.is-them .bubble {
  background: #232630;
  color: #f1f3f7;
  border-color: rgba(255, 255, 255, 0.06);
  --tail-fill: #232630;
}

/* ====== Material 3: Glass (Cirrus Frosted Panes + Grain, Pure Corner Merge) ====== */
.frame[data-material="glass"] .bubble {
  background: none;
  border-color: rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(22px) saturate(135%);
  -webkit-backdrop-filter: blur(22px) saturate(135%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(10, 28, 56, 0.24);
}

.frame[data-material="glass"] .bubble::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  z-index: 0;
  background-image: ${GRAIN_URI}, linear-gradient(180deg, var(--glass-tint), var(--glass-tint));
  pointer-events: none;
}

.frame[data-material="glass"] .msg-row.is-me .bubble {
  --glass-tint: rgba(26, 100, 210, 0.56);
}

.frame[data-material="glass"] .msg-row.is-them .bubble {
  --glass-tint: rgba(42, 72, 110, 0.56);
}

/* ====== Two-Part Curl Tail (Light & Dark only; 160ms fade on group tail handoff) ====== */
.frame:not([data-material="glass"]) .bubble::before,
.frame:not([data-material="glass"]) .bubble::after {
  content: "";
  position: absolute;
  bottom: -1px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 160ms ease-out;
}

/* Mine tail (bottom right) */
.frame:not([data-material="glass"]) .msg-row.is-me .bubble::before {
  right: -6px;
  width: 18px;
  height: 16px;
  z-index: 0;
  background: var(--tail-fill);
  border-bottom-left-radius: 12px 10px;
}

.frame:not([data-material="glass"]) .msg-row.is-me .bubble::after {
  right: -12px;
  width: 12px;
  height: 18px;
  z-index: 1;
  background: var(--stage-bg);
  border-bottom-left-radius: 10px 14px;
}

/* Theirs tail (bottom left) */
.frame:not([data-material="glass"]) .msg-row.is-them .bubble::before {
  left: -6px;
  width: 18px;
  height: 16px;
  z-index: 0;
  background: var(--tail-fill);
  border-bottom-right-radius: 12px 10px;
}

.frame:not([data-material="glass"]) .msg-row.is-them .bubble::after {
  left: -12px;
  width: 12px;
  height: 18px;
  z-index: 1;
  background: var(--stage-bg);
  border-bottom-right-radius: 10px 14px;
}

.frame:not([data-material="glass"]) .msg-row[data-pos="single"] .bubble::before,
.frame:not([data-material="glass"]) .msg-row[data-pos="single"] .bubble::after,
.frame:not([data-material="glass"]) .msg-row[data-pos="last"] .bubble::before,
.frame:not([data-material="glass"]) .msg-row[data-pos="last"] .bubble::after {
  opacity: 1;
}

/* ====== Material-Specific Entrance Animations ====== */
.msg-row.enter-light .bubble {
  animation: enterLight 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.msg-row.enter-dark .bubble {
  animation: enterDark 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.msg-row.enter-glass .bubble {
  animation: enterGlass 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes enterLight {
  from { opacity: 0; transform: translate3d(0, 22px, 0) scale(0.90); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

@keyframes enterDark {
  from { opacity: 0; filter: blur(10px); transform: translate3d(0, 20px, 0) scale(0.95); }
  to { opacity: 1; filter: blur(0); transform: translate3d(0, 0, 0) scale(1); }
}

@keyframes enterGlass {
  from { opacity: 0; transform: translate3d(0, 24px, 0) scale(0.94); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

/* Staggered word reveal for incoming AI replies */
.word-seg {
  display: inline-block;
  white-space: pre-wrap;
  animation: segIn 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--d, 0ms);
}

@keyframes segIn {
  from { opacity: 0; transform: translate3d(0, 5px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}

/* Material-Specific Exit Animations */
.msg-row.is-leaving {
  pointer-events: none;
}

.frame[data-material="light"] .msg-row.is-leaving .bubble {
  animation: leaveLight 220ms cubic-bezier(0.32, 0, 0.67, 0) forwards;
}

.frame[data-material="dark"] .msg-row.is-leaving .bubble {
  animation: leaveDark 280ms cubic-bezier(0.32, 0, 0.67, 0) forwards;
}

.frame[data-material="glass"] .msg-row.is-leaving .bubble {
  animation: leaveGlass 300ms ease-out forwards;
}

@keyframes leaveLight {
  to { opacity: 0; filter: blur(6px); transform: scale(0.86); }
}

@keyframes leaveDark {
  to { opacity: 0; filter: blur(14px); transform: scale(1.06); }
}

@keyframes leaveGlass {
  to { opacity: 0; transform: translate3d(0, -6px, 0) scale(0.94); }
}

/* 5x5 Physics Dot Matrix Typing Indicator */
.typing-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  opacity: 0;
  transform: translate3d(0, 8px, 0) scale(0.92);
  transition: opacity 200ms ease-out, transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.typing-row.is-open {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
}

.matrix {
  width: 34px;
  height: 34px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-template-rows: repeat(5, 1fr);
  place-items: center;
  padding: 2px;
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 99px;
  background: var(--muted);
  opacity: 0.2;
}

.frame[data-material="dark"] .dot {
  background: #22c997;
}

.frame[data-material="glass"] .dot {
  background: #ffffff;
}

.typing-label {
  font-size: 11px;
  color: var(--muted);
}

.frame[data-material="dark"] .typing-label {
  color: #8f99aa;
}

.frame[data-material="glass"] .typing-label {
  color: rgba(255, 255, 255, 0.88);
}

/* Composer & Quick Controls */
.dock {
  position: relative;
  z-index: 3;
  background: var(--bg);
  border-top: 1px solid var(--line);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.quick-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.action-pill {
  appearance: none;
  border: 1px solid var(--line);
  background: var(--bg-subtle);
  color: var(--ink);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  padding: 6px 10px;
  border-radius: 99px;
  cursor: pointer;
  transition: background-color 150ms ease-out, border-color 150ms ease-out, transform 120ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.action-pill:active {
  transform: scale(0.96);
}

.action-pill--ghost {
  margin-left: auto;
  background: transparent;
  color: var(--muted);
}

.composer {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input {
  flex: 1;
  min-width: 0;
  height: 36px;
  padding: 0 13px;
  border-radius: 99px;
  border: 1px solid var(--line);
  background: var(--bg-subtle);
  color: var(--ink);
  font: inherit;
  font-size: 13px;
  outline: none;
  transition: border-color 150ms ease-out, background-color 150ms ease-out;
}

.input::placeholder {
  color: var(--muted);
}

.input:focus {
  border-color: var(--accent);
  background: var(--bg);
}

.send-btn {
  appearance: none;
  flex: none;
  height: 36px;
  padding: 0 14px;
  border-radius: 99px;
  border: 0;
  background: var(--accent);
  color: #ffffff;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: opacity 150ms ease-out, transform 120ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.frame[data-material="dark"] .send-btn {
  background: linear-gradient(155deg, #1fbf8f 0%, #0d9488 60%, #0b7f86 100%);
}

.send-btn:active {
  transform: scale(0.96);
}

.hint {
  margin: 0;
  font-size: 11px;
  line-height: 1.4;
  color: var(--muted);
}

/* Pointer-fine hover rules strictly gated */
@media (hover: hover) and (pointer: fine) {
  .tab:hover {
    color: var(--ink);
  }
  .msg-row:hover .del-btn {
    opacity: 0.92;
  }
  .del-btn:hover {
    color: #dc2626;
    border-color: rgba(220, 38, 38, 0.35);
    transform: scale(1.06);
  }
  .action-pill:hover {
    border-color: var(--accent);
  }
  .action-pill--ghost:hover {
    color: var(--ink);
  }
  .send-btn:hover {
    opacity: 0.92;
  }
}

@container (max-width: 400px) {
  .head {
    padding: 11px 12px;
  }
  .viewport {
    height: 296px;
    padding: 14px 14px 12px;
  }
  .bubble {
    max-width: 84%;
    font-size: 13px;
    padding: 9px 12px;
  }
  .dock {
    padding: 10px 12px;
  }
}

:host([reduced-motion]) .sky-drift,
:host([reduced-motion]) .msg-row .bubble,
:host([reduced-motion]) .word-seg {
  animation: none !important;
}

:host([reduced-motion]) .bubble,
:host([reduced-motion]) .bubble::before,
:host([reduced-motion]) .bubble::after,
:host([reduced-motion]) .typing-row {
  transition: opacity 120ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .sky-drift,
  .msg-row .bubble,
  .word-seg {
    animation: none !important;
  }
  .bubble,
  .bubble::before,
  .bubble::after,
  .typing-row {
    transition: opacity 120ms ease-out;
  }
}
`;

function splitSegments(text) {
  if (globalThis.Intl && Intl.Segmenter) {
    const segs = [...new Intl.Segmenter("zh", { granularity: "word" }).segment(text)].map((s) => s.segment);
    if (segs.length <= 24) return segs;
    const merged = [];
    for (let i = 0; i < segs.length; i += 2) merged.push(segs[i] + (segs[i + 1] || ""));
    return merged;
  }
  return text.split(/(\s+)/).filter(Boolean);
}

class DpMessageBubbles extends HTMLElement {
  static observedAttributes = ["material", "lang", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._initialized = false;
    this._messages = [];
    this._nextId = 1;
    this._meIdx = 0;
    this._aiIdx = 0;
    this._springs = new Map();
    this._springRaf = 0;
    this._matrixRaf = 0;
    this._replyTimer = null;
    this._leaveTimers = new Map();
    this._typing = false;
  }

  connectedCallback() {
    if (!this._initialized) {
      this._renderShell();
      this._bindEvents();
      this._initialized = true;
      this.resetThread();
    }
    this._syncUI();
  }

  disconnectedCallback() {
    if (this._springRaf) {
      cancelAnimationFrame(this._springRaf);
      this._springRaf = 0;
    }
    for (const [row] of this._springs) row.style.transform = "";
    this._springs.clear();
    if (this._replyTimer) {
      clearTimeout(this._replyTimer);
      this._replyTimer = null;
    }
    this._stopTyping();
    this._clearLeaveTimers(true);
  }

  _clearLeaveTimers(finalize = false) {
    for (const [timer, { id, row }] of this._leaveTimers) {
      clearTimeout(timer);
      if (finalize) {
        const curIdx = this._messages.findIndex((m) => m.id === id);
        if (curIdx !== -1) this._messages.splice(curIdx, 1);
        if (row?.isConnected) row.remove();
      }
    }
    this._leaveTimers.clear();
    if (finalize && this.shadowRoot?.querySelector(".thread")) {
      this._recomputeGroups();
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (!this.shadowRoot?.firstChild || oldVal === newVal) return;
    if (name === "lang") {
      this.resetThread();
    }
    this._syncUI();
  }

  get material() {
    const m = this.getAttribute("material");
    return m === "dark" || m === "glass" ? m : "light";
  }

  set material(v) {
    this.setAttribute("material", v === "dark" || v === "glass" ? v : "light");
  }

  get lang() {
    return this.getAttribute("lang") === "en" ? "en" : "zh";
  }

  get reduced() {
    return this.hasAttribute("reduced-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  setMaterial(m) {
    const next = m === "dark" || m === "glass" ? m : "light";
    if (this.material !== next) {
      this.material = next;
      this.dispatchEvent(new CustomEvent("dp-material-change", { detail: { material: next }, bubbles: true, composed: true }));
    }
  }

  resetThread() {
    if (this._replyTimer) {
      clearTimeout(this._replyTimer);
      this._replyTimer = null;
    }
    this._clearLeaveTimers(false);
    this._stopTyping();
    if (this._springRaf) {
      cancelAnimationFrame(this._springRaf);
      this._springRaf = 0;
    }
    this._springs.clear();
    const t = COPY[this.lang];
    this._meIdx = 0;
    this._aiIdx = 0;
    this._messages = t.initial.map((m) => ({ id: this._nextId++, role: m.role, text: m.text }));
    this._rebuildThread(false);
  }

  sendUserMessage(customText) {
    const t = COPY[this.lang];
    const text = (customText && customText.trim()) || t.sampleMe[this._meIdx++ % t.sampleMe.length];
    const beforeRects = this._measureRows();
    const msg = { id: this._nextId++, role: "me", text };
    this._messages.push(msg);

    const row = this._createRowEl(msg, true, false);
    const thread = this.shadowRoot.querySelector(".thread");
    const typingEl = this.shadowRoot.querySelector(".typing-row");
    if (typingEl) thread.insertBefore(row, typingEl);
    else thread.appendChild(row);

    this._recomputeGroups();
    this._animateFlip(beforeRects);
    this._scrollBottom();
    this._updateGradientSlices();

    this.dispatchEvent(new CustomEvent("dp-send", { detail: { id: msg.id, text }, bubbles: true, composed: true }));
  }

  triggerAiReply(customText) {
    if (this._replyTimer) clearTimeout(this._replyTimer);
    const t = COPY[this.lang];
    const text = (customText && customText.trim()) || t.sampleAi[this._aiIdx++ % t.sampleAi.length];

    if (this.reduced) {
      this._appendAiBubble(text, false);
      return;
    }

    this._startTyping();
    this._replyTimer = setTimeout(() => {
      this._replyTimer = null;
      this._stopTyping();
      this._appendAiBubble(text, true);
    }, 760);
  }

  deleteBubbleByIndex(idx) {
    const msg = this._messages[idx];
    if (msg) this._deleteMessage(msg.id);
  }

  _appendAiBubble(text, staggerWords) {
    const beforeRects = this._measureRows();
    const msg = { id: this._nextId++, role: "them", text };
    this._messages.push(msg);

    const row = this._createRowEl(msg, true, staggerWords);
    const thread = this.shadowRoot.querySelector(".thread");
    thread.appendChild(row);

    this._recomputeGroups();
    this._animateFlip(beforeRects);
    this._scrollBottom();
    this._updateGradientSlices();

    this.dispatchEvent(new CustomEvent("dp-reply", { detail: { id: msg.id, text }, bubbles: true, composed: true }));
  }

  _deleteMessage(id) {
    const idx = this._messages.findIndex((m) => m.id === id);
    if (idx === -1) return;
    const thread = this.shadowRoot.querySelector(".thread");
    const row = thread.querySelector(`.msg-row[data-id="${id}"]`);
    if (!row || row.classList.contains("is-leaving")) return;

    if (this.reduced) {
      this._messages.splice(idx, 1);
      row.remove();
      this._recomputeGroups();
      this._updateGradientSlices();
      this.dispatchEvent(new CustomEvent("dp-delete", { detail: { id }, bubbles: true, composed: true }));
      return;
    }

    // Play material exit, then remove from flow and spring-settle messages above with stagger + bounce
    row.classList.add("is-leaving");
    const leaveMs = this.material === "light" ? 200 : 260;
    const timer = setTimeout(() => {
      this._leaveTimers.delete(timer);
      const curIdx = this._messages.findIndex((m) => m.id === id);
      if (curIdx === -1) return;
      const beforeRects = this._measureRows();
      const deletedTop = beforeRects.get(String(id))?.top ?? 0;

      this._messages.splice(curIdx, 1);
      row.remove();
      this._recomputeGroups();
      this._animateFlip(beforeRects, { deletedTop, staggerAbove: true });
      this._updateGradientSlices();
      this.dispatchEvent(new CustomEvent("dp-delete", { detail: { id }, bubbles: true, composed: true }));
    }, leaveMs);
    this._leaveTimers.set(timer, { id, row });
  }

  _renderShell() {
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <section class="frame" data-material="light">
        <header class="head">
          <div class="title-group">
            <span class="dot-badge" aria-hidden="true"></span>
            <h2 class="title" data-t="title"></h2>
          </div>
          <div class="tabs" role="group" data-t-aria="matGroup">
            <button type="button" class="tab" data-mat="light" aria-pressed="true"></button>
            <button type="button" class="tab" data-mat="dark" aria-pressed="false"></button>
            <button type="button" class="tab" data-mat="glass" aria-pressed="false"></button>
          </div>
        </header>

        <div class="viewport" data-dp-clip-ok="1">
          <div class="sky-drift" aria-hidden="true"></div>
          <div class="thread" role="log" aria-live="polite" aria-relevant="additions"></div>
        </div>

        <footer class="dock">
          <div class="quick-bar">
            <button type="button" class="action-pill" data-act="quick-me" data-t="quickMe"></button>
            <button type="button" class="action-pill" data-act="quick-ai" data-t="quickAi"></button>
            <button type="button" class="action-pill action-pill--ghost" data-act="reset" data-t="reset"></button>
          </div>
          <form class="composer">
            <input type="text" class="input" autocomplete="off" />
            <button type="submit" class="send-btn" data-t="send"></button>
          </form>
          <p class="hint" data-t="hint"></p>
        </footer>
      </section>
    `;
  }

  _bindEvents() {
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-mat]");
      if (tab) {
        this.setMaterial(tab.dataset.mat);
        return;
      }
      const act = e.target.closest("[data-act]");
      if (act) {
        if (act.dataset.act === "quick-me") this.sendUserMessage();
        else if (act.dataset.act === "quick-ai") this.triggerAiReply();
        else if (act.dataset.act === "reset") this.resetThread();
        return;
      }
      const del = e.target.closest(".del-btn");
      if (del) {
        const row = del.closest(".msg-row");
        if (row) this._deleteMessage(Number(row.dataset.id));
        return;
      }
      const bubble = e.target.closest(".bubble");
      if (bubble) {
        const row = bubble.closest(".msg-row");
        root.querySelectorAll(".msg-row.is-selected").forEach((r) => {
          if (r !== row) r.classList.remove("is-selected");
        });
        row?.classList.toggle("is-selected");
      }
    });

    const form = root.querySelector(".composer");
    const input = root.querySelector(".input");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      input.value = "";
      this.sendUserMessage(val);
    });

    const viewport = root.querySelector(".viewport");
    viewport.addEventListener("scroll", () => this._updateGradientSlices(), { passive: true });
  }

  _syncUI() {
    const root = this.shadowRoot;
    const t = COPY[this.lang];
    const mat = this.material;

    const frame = root.querySelector(".frame");
    frame.dataset.material = mat;

    root.querySelectorAll("[data-t]").forEach((el) => {
      const k = el.dataset.t;
      if (t[k]) el.textContent = t[k];
    });
    root.querySelectorAll("[data-t-aria]").forEach((el) => {
      const k = el.dataset.tAria;
      if (t[k]) el.setAttribute("aria-label", t[k]);
    });
    root.querySelectorAll(".tab").forEach((tab) => {
      const m = tab.dataset.mat;
      tab.textContent = t.mats[m];
      tab.setAttribute("aria-pressed", String(m === mat));
    });
    const input = root.querySelector(".input");
    if (input) input.placeholder = t.placeholder;

    root.querySelectorAll(".del-btn").forEach((b) => {
      b.setAttribute("aria-label", t.delLabel);
      b.setAttribute("title", t.delLabel);
    });

    this._updateGradientSlices();
  }

  _rebuildThread(animate) {
    const thread = this.shadowRoot.querySelector(".thread");
    thread.innerHTML = "";
    for (const msg of this._messages) {
      thread.appendChild(this._createRowEl(msg, animate, false));
    }
    this._recomputeGroups();
    this._scrollBottom();
    requestAnimationFrame(() => this._updateGradientSlices());
  }

  _createRowEl(msg, animateEnter, staggerWords) {
    const t = COPY[this.lang];
    const row = document.createElement("div");
    row.className = `msg-row ${msg.role === "me" ? "is-me" : "is-them"}`;
    if (animateEnter && !this.reduced) {
      row.classList.add(`enter-${this.material}`);
    }
    row.dataset.id = String(msg.id);
    row.dataset.role = msg.role;

    const bubble = document.createElement("div");
    bubble.className = "bubble";

    const textEl = document.createElement("span");
    textEl.className = "bubble-text";

    if (staggerWords && !this.reduced) {
      const parts = splitSegments(msg.text);
      parts.forEach((seg, i) => {
        const span = document.createElement("span");
        span.className = "word-seg";
        span.style.setProperty("--d", `${Math.min(i * 18, 260)}ms`);
        span.textContent = seg;
        textEl.appendChild(span);
      });
    } else {
      textEl.textContent = msg.text;
    }

    bubble.appendChild(textEl);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "del-btn";
    del.textContent = "×";
    del.setAttribute("aria-label", t.delLabel);
    del.setAttribute("title", t.delLabel);

    row.append(bubble, del);
    return row;
  }

  _recomputeGroups() {
    const thread = this.shadowRoot.querySelector(".thread");
    const rows = [...thread.querySelectorAll(".msg-row:not(.is-leaving)")];
    rows.forEach((row, i) => {
      const role = row.dataset.role;
      const prevSame = i > 0 && rows[i - 1].dataset.role === role;
      const nextSame = i < rows.length - 1 && rows[i + 1].dataset.role === role;
      let pos = "single";
      if (!prevSame && nextSame) pos = "first";
      else if (prevSame && nextSame) pos = "middle";
      else if (prevSame && !nextSame) pos = "last";
      row.dataset.pos = pos;
      row.dataset.grouped = prevSame ? "true" : "false";
    });
  }

  _measureRows() {
    const map = new Map();
    const rows = this.shadowRoot.querySelectorAll(".msg-row:not(.is-leaving)");
    rows.forEach((r) => {
      map.set(r.dataset.id, r.getBoundingClientRect());
    });
    return map;
  }

  _animateFlip(beforeRects, opts = {}) {
    if (this.reduced) return;
    const thread = this.shadowRoot.querySelector(".thread");
    const rows = [...thread.querySelectorAll(".msg-row:not(.is-leaving)")];
    const aboveRows = opts.staggerAbove
      ? rows.filter((r) => (beforeRects.get(r.dataset.id)?.top ?? Infinity) < opts.deletedTop).reverse()
      : [];

    const now = performance.now();
    rows.forEach((row) => {
      const prev = beforeRects.get(row.dataset.id);
      if (!prev) return;
      const cur = row.getBoundingClientRect();
      const dy = prev.top - cur.top;
      if (Math.abs(dy) < 0.5) return;

      const existing = this._springs.get(row);
      const startY = (existing ? existing.y : 0) + dy;
      const aboveIdx = aboveRows.indexOf(row);
      const delay = aboveIdx >= 0 ? 40 + aboveIdx * 55 : 0;

      this._springs.set(row, {
        y: startY,
        v: existing ? existing.v : 0,
        startAt: now + delay,
        bounceFloor: aboveIdx >= 0,
      });
      row.style.transform = `translate3d(0, ${startY.toFixed(2)}px, 0)`;
    });

    this._runSpringLoop();
  }

  _runSpringLoop() {
    if (this._springRaf) return;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      const cfg = SPRINGS[this.material] || SPRINGS.light;
      const w = (2 * Math.PI) / cfg.response;
      const k = w * w;
      const c = 2 * cfg.damping * w;

      let active = 0;
      for (const [row, st] of this._springs) {
        if (!row.isConnected) {
          this._springs.delete(row);
          continue;
        }
        if (now < st.startAt) {
          active++;
          continue;
        }
        const a = -k * st.y - c * st.v;
        st.v += a * dt;
        const nextY = st.y + st.v * dt;

        // Elastic settle on the message below without sinking past resting floor
        if (st.bounceFloor && st.y < 0 && nextY >= 0 && st.v > 12) {
          st.y = 0;
          st.v = -st.v * cfg.bounce;
          st.bounceFloor = false;
        } else {
          st.y = nextY;
        }

        if (Math.abs(st.y) < 0.2 && Math.abs(st.v) < 2) {
          row.style.transform = "";
          this._springs.delete(row);
        } else {
          row.style.transform = `translate3d(0, ${st.y.toFixed(2)}px, 0)`;
          active++;
        }
      }

      this._updateGradientSlices();
      if (active > 0) {
        this._springRaf = requestAnimationFrame(tick);
      } else {
        this._springRaf = 0;
      }
    };

    this._springRaf = requestAnimationFrame(tick);
  }

  _updateGradientSlices() {
    const viewport = this.shadowRoot.querySelector(".viewport");
    if (!viewport) return;
    const vRect = viewport.getBoundingClientRect();
    const h = Math.max(vRect.height, 260);
    const stops = [
      [11, 127, 134],
      [13, 148, 136],
      [16, 163, 127],
      [31, 191, 143],
    ];
    const sampleColor = (t) => {
      const clamped = Math.max(0, Math.min(1, t));
      const scaled = clamped * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(scaled));
      const f = scaled - i;
      const r = Math.round(stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f);
      const g = Math.round(stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f);
      const b = Math.round(stops[i][2] + (stops[i + 1][2] - stops[i][2]) * f);
      return `rgb(${r} ${g} ${b})`;
    };

    viewport.querySelectorAll(".msg-row.is-me .bubble").forEach((b) => {
      const r = b.getBoundingClientRect();
      const relTop = Math.max(0, r.top - vRect.top);
      const relBottom = Math.max(0, Math.min(h, r.bottom - vRect.top));
      b.style.setProperty("--top", `${relTop.toFixed(1)}px`);
      b.style.setProperty("--thread-h", `${h.toFixed(1)}px`);
      b.style.setProperty("--tail-slice", sampleColor(relBottom / h));
    });
  }

  _startTyping() {
    if (this._typing) return;
    this._typing = true;
    const thread = this.shadowRoot.querySelector(".thread");
    const t = COPY[this.lang];

    const row = document.createElement("div");
    row.className = "typing-row";
    row.setAttribute("aria-label", t.typing);

    const matrix = document.createElement("div");
    matrix.className = "matrix";
    matrix.setAttribute("aria-hidden", "true");
    const dots = [];
    for (let i = 0; i < 25; i++) {
      const d = document.createElement("span");
      d.className = "dot";
      matrix.appendChild(d);
      dots.push(d);
    }

    const label = document.createElement("span");
    label.className = "typing-label";
    label.textContent = t.typing;

    row.append(matrix, label);
    thread.appendChild(row);
    requestAnimationFrame(() => row.classList.add("is-open"));
    this._scrollBottom();

    const start = performance.now();
    const renderDots = (now) => {
      if (!this._typing) return;
      const sec = (now - start) / 1000;
      const mat = this.material;
      for (let i = 0; i < 25; i++) {
        const gx = (i % 5) / 4;
        const gy = Math.floor(i / 5) / 4;
        let energy = 0.2;
        if (mat === "glass") {
          const ang = (sec * Math.PI * 2) / 2.0;
          const cx = 0.5 + 0.32 * Math.cos(ang);
          const cy = 0.5 + 0.32 * Math.sin(ang);
          const dist2 = (gx - cx) ** 2 + (gy - cy) ** 2;
          energy = 0.16 + 0.84 * Math.exp(-dist2 * 8.5);
        } else if (mat === "dark") {
          const ang = (sec * Math.PI * 2) / 1.3;
          const d1 = (gx - (0.5 + 0.3 * Math.cos(ang))) ** 2 + (gy - (0.5 + 0.3 * Math.sin(ang))) ** 2;
          const d2 = (gx - (0.5 - 0.3 * Math.cos(ang))) ** 2 + (gy - (0.5 - 0.3 * Math.sin(ang))) ** 2;
          energy = 0.14 + 0.86 * Math.max(Math.exp(-d1 * 10), Math.exp(-d2 * 10));
        } else {
          const wave = 0.5 + 0.28 * Math.sin(gx * Math.PI) * Math.cos(sec * 5.2) + 0.12 * Math.sin(gx * Math.PI * 2) * Math.cos(sec * 10.4);
          energy = 0.15 + 0.85 * Math.exp(-((gy - wave) ** 2) * 18);
        }
        dots[i].style.opacity = energy.toFixed(2);
      }
      this._matrixRaf = requestAnimationFrame(renderDots);
    };
    this._matrixRaf = requestAnimationFrame(renderDots);
  }

  _stopTyping() {
    this._typing = false;
    if (this._matrixRaf) {
      cancelAnimationFrame(this._matrixRaf);
      this._matrixRaf = 0;
    }
    const existing = this.shadowRoot?.querySelector(".typing-row");
    if (existing) existing.remove();
  }

  _scrollBottom() {
    const vp = this.shadowRoot.querySelector(".viewport");
    if (!vp) return;
    requestAnimationFrame(() => {
      vp.scrollTop = vp.scrollHeight;
      this._updateGradientSlices();
    });
  }
}

if (!customElements.get("dp-message-bubbles")) {
  customElements.define("dp-message-bubbles", DpMessageBubbles);
}

export { DpMessageBubbles };
