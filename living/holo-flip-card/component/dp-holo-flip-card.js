/**
 * <dp-holo-flip-card> — 镭射翻转收藏卡
 *
 * 机制灵感参考 @Kubai087 Vibe Design Tips #018（https://vibedesign.tips/018-holo-card/），
 * 源码、光学图层、星盘视差图形与示例文案均为原创实现（零外部依赖原生 Web Component）。
 *
 * 属性：
 *   finish="prism|rainbow|pearl|sparkle|chrome|etched"
 *   feel="quiet|standard|lively"
 *   depth="none|subtle|standard"
 *   sway="on|off"
 *   controls="bar|none"
 *   flipped（布尔属性）
 *   title / subtitle / serial / holder
 *   theme="light|dark"
 *   reduced-motion（布尔属性）
 *
 * 事件：
 *   dp-flip   { detail: { flipped } }
 *   dp-finish { detail: { finish } }
 *
 * 方法：flip(), setFinish(name), replay()
 */

const FINISH_LIST = [
  { id: "prism",   label: "棱镜蓝", code: "PRM-01", edge: "rgb(26 42 138)",   dot: "#3b62e6", hue: 228 },
  { id: "rainbow", label: "虹彩",   code: "RNB-02", edge: "rgb(42 44 53)",    dot: "#e066c4", hue: 285 },
  { id: "pearl",   label: "珠光白", code: "PRL-03", edge: "rgb(220 216 234)", dot: "#dcd2f2", hue: 300 },
  { id: "sparkle", label: "星尘",   code: "SPK-04", edge: "rgb(26 32 72)",    dot: "#4b63c9", hue: 235 },
  { id: "chrome",  label: "银镜",   code: "CHR-05", edge: "rgb(174 179 190)", dot: "#b8bec9", hue: 200 },
  { id: "etched",  label: "蚀刻",   code: "ETC-06", edge: "rgb(27 27 30)",    dot: "#383b44", hue: 190 },
];

const FINISH_MAP = Object.fromEntries(FINISH_LIST.map((f) => [f.id, f]));

const FEEL_PRESETS = {
  quiet:    { maxTilt: 6,  stiff: 120, damp: 18, swayMul: 0.5,  onCap: 0.7 },
  standard: { maxTilt: 12, stiff: 140, damp: 15, swayMul: 1.0,  onCap: 1.0 },
  lively:   { maxTilt: 16, stiff: 180, damp: 12, swayMul: 1.35, onCap: 1.0 },
};

const DEPTH_SCALE = { none: 0, subtle: 0.5, standard: 1 };

let _glitterUrl = null;
function getGlitterMaskUrl() {
  if (_glitterUrl !== null) return _glitterUrl;
  if (typeof document === "undefined") return "";
  try {
    const cv = document.createElement("canvas");
    cv.width = 240;
    cv.height = 240;
    const ctx = cv.getContext("2d");
    if (!ctx) return "";
    // 确定性伪随机，保证每次渲染一致
    let seed = 180421;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 860; i++) {
      const x = rand() * 240;
      const y = rand() * 240;
      const u = rand();
      const r = 0.45 + u * u * 1.4;
      const a = 0.35 + rand() * 0.65;
      ctx.fillStyle = `rgba(0,0,0,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    _glitterUrl = cv.toDataURL("image/png");
  } catch {
    _glitterUrl = "";
  }
  return _glitterUrl;
}

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 380px;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #17181a);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f3f3f1);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6f727a);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
    --_radius: var(--dp-radius, 20px);
    --_edge: rgb(26 42 138);
    --_glow-hue: 228;
    --_on: 0;
  }

  :host([theme="dark"]) {
    color: var(--dp-ink, #f2f2f0);
    --_surface: var(--dp-surface, #1a1b20);
    --_surface-subtle: var(--dp-surface-subtle, #24262d);
    --_ink: var(--dp-ink, #f2f2f0);
    --_muted: var(--dp-muted, #969aa4);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  }

  *, *::before, *::after { box-sizing: border-box; }

  .shell {
    position: relative;
    width: 100%;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    padding: 18px 16px 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    box-shadow: 0 12px 32px -18px rgba(15, 18, 28, 0.18);
  }

  :host([theme="dark"]) .shell {
    box-shadow: 0 16px 40px -16px rgba(0, 0, 0, 0.55);
  }

  :host([controls="none"]) .shell {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
    padding: 8px 0;
  }

  :host([controls="none"]) .head,
  :host([controls="none"]) .toolbar {
    display: none;
  }

  .head {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 0 2px;
  }

  .head-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .head-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--_ink);
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .head-sub {
    font-size: 11px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
  }

  .flip-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    padding: 7px 11px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
  }

  .flip-btn .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--_accent);
    flex-shrink: 0;
  }

  .flip-btn:active { transform: scale(0.96); }
  .flip-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }

  @media (hover: hover) and (pointer: fine) {
    .flip-btn:hover {
      border-color: var(--_accent);
    }
  }

  /* 3D 舞台区 */
  .stage {
    position: relative;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 8px 0 22px;
    perspective: 1600px;
    isolation: isolate;
  }

  .ambient-glow {
    position: absolute;
    inset: -12px;
    border-radius: 50%;
    pointer-events: none;
    background: radial-gradient(closest-side, hsl(var(--_glow-hue) 85% 62% / 0.24), transparent 72%);
    opacity: calc(0.2 + var(--_on) * 0.6);
    transform: translateZ(0);
    transition: opacity 280ms ease-out;
  }

  :host([theme="dark"]) .ambient-glow {
    background: radial-gradient(closest-side, hsl(var(--_glow-hue) 85% 62% / 0.34), transparent 74%);
  }

  .ground-shadow {
    position: absolute;
    bottom: 6px;
    width: min(76%, 220px);
    height: 36px;
    border-radius: 50%;
    background: rgba(10, 12, 22, 0.45);
    filter: blur(18px);
    pointer-events: none;
    will-change: transform, opacity;
  }

  :host([theme="dark"]) .ground-shadow {
    background: rgba(0, 0, 0, 0.72);
  }

  /* 可交互 3D 卡体 */
  .card-wrap {
    position: relative;
    width: min(100%, 272px);
    aspect-ratio: 440 / 616;
    transform-style: preserve-3d;
    cursor: pointer;
    touch-action: pan-y;
    outline: none;
    user-select: none;
    -webkit-user-select: none;
    will-change: transform;
  }

  .card-wrap:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 8px;
    border-radius: 26px;
  }

  /* 翻转时的实体厚度切片 */
  .edge-stack {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    pointer-events: none;
    opacity: 0;
  }

  .edge-stack.visible {
    opacity: 1;
  }

  .edge-slice {
    position: absolute;
    inset: 0;
    border-radius: 22px;
    background: var(--_edge);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  }

  /* 卡面共用结构 */
  .face {
    --lx: 34%;
    --ly: 22%;
    --inv-lx: 66%;
    --inv-ly: 78%;
    --foil-on: 0;
    position: absolute;
    inset: 0;
    border-radius: 22px;
    overflow: hidden;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 18px;
    color: rgb(244 244 246);
    isolation: isolate;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
    transition: opacity 220ms ease-out;
  }

  .face-front {
    transform: translateZ(5px);
  }

  .face-back {
    transform: rotateY(180deg) translateZ(5px);
  }

  /* 质感基础层 */
  .layer {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }

  .base-layer { z-index: 0; }
  .foil-layer { z-index: 1; will-change: background-position, opacity; }
  .foil-layer-2 { z-index: 1; opacity: 0; will-change: background-position, opacity; }

  .print-layer {
    position: relative;
    z-index: 2;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    min-height: 0;
  }

  /* 反光层（overlay 叠加） */
  .glare-layer {
    z-index: 3;
    background: radial-gradient(
      circle at var(--lx) var(--ly),
      rgba(255, 255, 255, 0.58) 0%,
      rgba(255, 255, 255, 0.14) 28%,
      rgba(0, 0, 0, 0.28) 95%
    );
    mix-blend-mode: overlay;
    opacity: calc(0.32 + var(--foil-on) * 0.62);
  }

  /* 边缘流光细圈（content-box 镂空，永不显死框） */
  .rim-layer {
    z-index: 4;
    padding: 1.5px;
    background:
      radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.62) 0%, transparent 44%),
      linear-gradient(rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.06));
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
    opacity: calc(0.58 + var(--foil-on) * 0.42);
  }

  /* ========= 六种质感定义 ========= */

  /* 1. Prism 棱镜蓝 */
  .card-wrap[data-finish="prism"] .face { color: rgb(244 246 252); }
  .card-wrap[data-finish="prism"] .base-layer {
    background:
      radial-gradient(65% 42% at 50% 0%, rgba(90, 150, 255, 0.55), transparent),
      linear-gradient(170deg, rgb(13 35 168), rgb(8 18 102) 55%, rgb(22 15 92));
  }
  .card-wrap[data-finish="prism"] .foil-layer {
    padding: 2px;
    background: radial-gradient(circle at var(--lx) var(--ly), rgba(170, 220, 255, 0.92), transparent 60%);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
    opacity: calc(0.18 + var(--foil-on) * 0.52);
  }
  .card-wrap[data-finish="prism"] .glare-layer {
    opacity: calc(0.24 + var(--foil-on) * 0.46);
  }
  .card-wrap[data-finish="prism"] .art-window {
    background:
      radial-gradient(48% 52% at var(--lx) var(--ly), rgba(255, 175, 235, 0.54) 0%, rgba(255, 175, 235, 0.36) 20%, rgba(255, 175, 235, 0.16) 44%, rgba(255, 175, 235, 0.04) 72%, transparent 100%),
      radial-gradient(54% 56% at var(--inv-lx) 74%, rgba(125, 225, 255, 0.44) 0%, rgba(125, 225, 255, 0.24) 26%, rgba(125, 225, 255, 0.08) 58%, transparent 100%),
      radial-gradient(70% 55% at 30% 100%, rgba(150, 255, 210, 0.28), transparent 75%),
      linear-gradient(170deg, rgb(59 98 230), rgb(42 63 191) 55%, rgb(58 47 168));
    border-color: rgba(170, 200, 255, 0.3);
  }

  /* 2. Rainbow 虹彩镭射 */
  .card-wrap[data-finish="rainbow"] .face { color: rgb(245 245 247); }
  .card-wrap[data-finish="rainbow"] .base-layer {
    background: radial-gradient(130% 80% at 25% 0%, rgb(62 66 82), rgb(25 26 33) 64%);
  }
  .card-wrap[data-finish="rainbow"] .foil-layer {
    background-image:
      repeating-linear-gradient(125deg, transparent 0 2px, rgba(0, 0, 0, 0.28) 2px 3px),
      repeating-linear-gradient(
        115deg,
        rgb(255 95 126) 0%,
        rgb(255 184 107) 2.6%,
        rgb(244 255 107) 5.2%,
        rgb(107 255 181) 7.8%,
        rgb(95 210 255) 10.4%,
        rgb(139 123 255) 13%,
        rgb(255 107 214) 15.6%,
        rgb(255 95 126) 18%
      );
    background-size: 100% 100%, 220% 220%;
    background-position: 0 0, var(--lx) var(--ly);
    mix-blend-mode: color-dodge;
    filter: brightness(0.76) saturate(1.28);
    -webkit-mask-image: radial-gradient(farthest-corner at var(--lx) var(--ly), #000 6%, rgba(0, 0, 0, 0.16) 72%);
    mask-image: radial-gradient(farthest-corner at var(--lx) var(--ly), #000 6%, rgba(0, 0, 0, 0.16) 72%);
    opacity: calc(0.32 + var(--foil-on) * 0.58);
  }
  .card-wrap[data-finish="rainbow"] .art-window {
    background: radial-gradient(80% 70% at 50% 30%, rgba(255, 255, 255, 0.08), rgba(14, 15, 20, 0.65));
    border-color: rgba(255, 255, 255, 0.16);
  }

  /* 3. Pearl 珠光白 */
  .card-wrap[data-finish="pearl"] .face { color: rgb(23 21 46); }
  .card-wrap[data-finish="pearl"] .base-layer {
    background: linear-gradient(160deg, rgb(253 252 255), rgb(240 237 248));
  }
  .card-wrap[data-finish="pearl"] .foil-layer {
    background-image: linear-gradient(
      115deg,
      rgb(255 196 225) 0%,
      rgb(201 184 255) 12%,
      rgb(180 233 255) 24%,
      rgb(194 255 216) 36%,
      rgb(255 243 184) 48%,
      rgb(255 196 225) 60%,
      rgb(201 184 255) 72%,
      rgb(180 233 255) 84%,
      rgb(194 255 216) 100%
    );
    background-size: 260% 260%;
    background-position: var(--lx) var(--ly);
    mix-blend-mode: multiply;
    -webkit-mask-image: radial-gradient(70% 60% at 50% 45%, rgba(0, 0, 0, 0.32) 28%, #000 100%);
    mask-image: radial-gradient(70% 60% at 50% 45%, rgba(0, 0, 0, 0.32) 28%, #000 100%);
    opacity: calc(0.68 + var(--foil-on) * 0.32);
  }
  .card-wrap[data-finish="pearl"] .glare-layer {
    background: radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.92) 0%, transparent 56%);
    mix-blend-mode: soft-light;
    opacity: calc(0.5 + var(--foil-on) * 0.5);
  }
  .card-wrap[data-finish="pearl"] .rim-layer {
    background:
      radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.95) 0%, transparent 44%),
      linear-gradient(rgba(60, 50, 120, 0.08), rgba(60, 50, 120, 0.08));
  }
  .card-wrap[data-finish="pearl"] .art-window {
    background: radial-gradient(75% 65% at 50% 35%, rgba(255, 255, 255, 0.85), rgba(226, 222, 240, 0.72));
    border-color: rgba(60, 50, 120, 0.14);
  }
  .card-wrap[data-finish="pearl"] .badge,
  .card-wrap[data-finish="pearl"] .spec-box {
    background: rgba(60, 50, 120, 0.06);
    border-color: rgba(60, 50, 120, 0.14);
  }

  /* 4. Sparkle 星尘闪粉 */
  .card-wrap[data-finish="sparkle"] .face { color: rgb(238 240 255); }
  .card-wrap[data-finish="sparkle"] .base-layer {
    background: radial-gradient(120% 80% at 75% 5%, rgb(40 51 106), rgb(16 20 43) 65%);
  }
  .card-wrap[data-finish="sparkle"] .foil-layer {
    background-image: repeating-linear-gradient(
      60deg,
      rgb(255 139 210) 0 3%, transparent 5% 8%,
      rgb(139 243 255) 10% 13%, transparent 15% 18%,
      rgb(255 243 139) 20% 23%, transparent 25% 28%
    );
    background-size: 260% 260%;
    background-position: var(--lx) var(--ly);
    mix-blend-mode: screen;
    -webkit-mask-image: var(--glitter-mask), radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.34) 45%, rgba(0, 0, 0, 0.12) 100%);
    -webkit-mask-size: 240px 240px, 100% 100%;
    -webkit-mask-composite: source-in;
    mask-image: var(--glitter-mask), radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.34) 45%, rgba(0, 0, 0, 0.12) 100%);
    mask-size: 240px 240px, 100% 100%;
    mask-composite: intersect;
    opacity: calc(0.55 + var(--foil-on) * 0.45);
  }
  .card-wrap[data-finish="sparkle"] .foil-layer-2 {
    background-image: repeating-linear-gradient(
      -35deg,
      rgb(169 139 255) 0 3%, transparent 5% 9%,
      rgb(139 255 196) 11% 14%, transparent 16% 20%,
      rgb(255 255 255) 22% 24%, transparent 26% 30%
    );
    background-size: 260% 260%;
    background-position: var(--inv-lx) var(--ly);
    mix-blend-mode: screen;
    -webkit-mask-image: var(--glitter-mask), radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.3) 48%, rgba(0, 0, 0, 0.1) 100%);
    -webkit-mask-size: 240px 240px, 100% 100%;
    -webkit-mask-position: 117px 71px, 0 0;
    -webkit-mask-composite: source-in;
    mask-image: var(--glitter-mask), radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.3) 48%, rgba(0, 0, 0, 0.1) 100%);
    mask-size: 240px 240px, 100% 100%;
    mask-position: 117px 71px, 0 0;
    mask-composite: intersect;
    opacity: calc(0.5 + var(--foil-on) * 0.5);
  }
  .card-wrap[data-finish="sparkle"] .art-window {
    background: radial-gradient(70% 65% at 50% 45%, rgba(64, 84, 168, 0.45), rgba(14, 18, 42, 0.72));
    border-color: rgba(186, 204, 255, 0.24);
  }

  /* 5. Chrome 银镜 */
  .card-wrap[data-finish="chrome"] .face {
    color: rgb(27 29 36);
    text-shadow: 0 -1px 0 rgba(60, 64, 76, 0.4), 0 1px 0 rgba(255, 255, 255, 0.85);
  }
  .card-wrap[data-finish="chrome"] .base-layer {
    background-image: linear-gradient(
      125deg,
      rgb(228 230 234) 0%,
      rgb(141 147 158) 16%,
      rgb(246 247 249) 30%,
      rgb(124 130 141) 46%,
      rgb(217 220 225) 60%,
      rgb(148 154 165) 76%,
      rgb(241 242 244) 100%
    );
    background-size: 220% 220%;
    background-position: var(--inv-lx) var(--inv-ly);
  }
  .card-wrap[data-finish="chrome"] .foil-layer {
    background-image: linear-gradient(
      115deg,
      rgb(255 143 199) 0%,
      rgb(255 226 143) 14%,
      rgb(149 255 208) 28%,
      rgb(143 214 255) 42%,
      rgb(192 155 255) 56%,
      rgb(255 143 199) 70%,
      rgb(255 226 143) 84%,
      rgb(149 255 208) 100%
    );
    background-size: 240% 240%;
    background-position: var(--lx) var(--ly);
    mix-blend-mode: overlay;
    opacity: calc(0.32 + var(--foil-on) * 0.36);
  }
  .card-wrap[data-finish="chrome"] .glare-layer {
    background: radial-gradient(
      circle at var(--lx) var(--ly),
      rgba(255, 255, 255, 0.85) 0%,
      rgba(255, 255, 255, 0.1) 30%,
      rgba(0, 0, 0, 0.18) 95%
    );
    mix-blend-mode: soft-light;
  }
  .card-wrap[data-finish="chrome"] .rim-layer {
    background:
      radial-gradient(circle at var(--lx) var(--ly), rgba(255, 255, 255, 0.95) 0%, transparent 45%),
      linear-gradient(rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.22));
  }
  .card-wrap[data-finish="chrome"] .art-window {
    background: linear-gradient(155deg, rgba(255, 255, 255, 0.38), rgba(110, 118, 132, 0.28));
    border-color: rgba(255, 255, 255, 0.55);
  }
  .card-wrap[data-finish="chrome"] .badge,
  .card-wrap[data-finish="chrome"] .spec-box {
    background: rgba(255, 255, 255, 0.32);
    border-color: rgba(60, 64, 76, 0.22);
  }

  /* 6. Etched 蚀刻暗纹 */
  .card-wrap[data-finish="etched"] .face { color: rgb(237 237 238); }
  .card-wrap[data-finish="etched"] .base-layer {
    background:
      repeating-radial-gradient(circle at 50% 47%, rgba(255, 255, 255, 0.055) 0 1.2px, transparent 1.6px 7px),
      rgb(18 18 20);
  }
  .card-wrap[data-finish="etched"] .foil-layer {
    background-image: linear-gradient(
      115deg,
      rgb(255 95 126) 0%,
      rgb(255 184 107) 10%,
      rgb(244 255 107) 20%,
      rgb(107 255 181) 30%,
      rgb(95 210 255) 40%,
      rgb(139 123 255) 50%,
      rgb(255 95 126) 60%,
      rgb(255 184 107) 70%,
      rgb(244 255 107) 80%,
      rgb(107 255 181) 90%,
      rgb(95 210 255) 100%
    );
    background-size: 300% 300%;
    background-position: var(--lx) var(--ly);
    -webkit-mask-image:
      repeating-radial-gradient(circle at 50% 47%, #000 0 1.3px, transparent 1.7px 7px),
      radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.5) 20%, transparent 46%);
    -webkit-mask-composite: source-in;
    mask-image:
      repeating-radial-gradient(circle at 50% 47%, #000 0 1.3px, transparent 1.7px 7px),
      radial-gradient(circle at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.5) 20%, transparent 46%);
    mask-composite: intersect;
    opacity: calc(0.28 + var(--foil-on) * 0.72);
  }
  .card-wrap[data-finish="etched"] .glare-layer {
    opacity: calc(0.2 + var(--foil-on) * 0.4);
  }
  .card-wrap[data-finish="etched"] .art-window {
    background: radial-gradient(70% 60% at 50% 35%, rgb(29 29 33), rgb(14 14 16));
    border-color: rgba(255, 255, 255, 0.14);
  }

  /* ========= 正面印刷排版与视差星盘窗口 ========= */
  .top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .badge {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 4px 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.22);
    font-variant-numeric: tabular-nums;
  }

  .serial {
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.08em;
    opacity: 0.78;
    font-variant-numeric: tabular-nums;
  }

  .art-window {
    position: relative;
    flex: 1;
    min-height: 150px;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    overflow: hidden;
    display: grid;
    place-items: center;
  }

  .art-depth-layer {
    position: absolute;
    inset: -32px;
    display: grid;
    place-items: center;
    will-change: transform;
    pointer-events: none;
  }

  .art-backdrop {
    inset: -48px;
    background:
      radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.18), transparent 52%),
      radial-gradient(circle at 75% 80%, rgba(120, 210, 255, 0.16), transparent 55%);
  }

  .art-svg {
    width: 176px;
    height: 176px;
    overflow: visible;
  }

  .card-footer {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .card-title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.03em;
    line-height: 1.2;
  }

  .card-sub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    opacity: 0.8;
    letter-spacing: 0.04em;
  }

  /* ========= 背面详情与全息防伪印章 ========= */
  .back-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .back-kicker {
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    opacity: 0.72;
    margin-bottom: 4px;
  }

  .back-heading {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.25;
  }

  /* 44px 全息防伪圆章 */
  .holo-seal {
    position: relative;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    flex-shrink: 0;
    background: conic-gradient(
      from var(--seal-angle, 0deg),
      rgb(255 154 200),
      rgb(255 224 138),
      rgb(164 255 207),
      rgb(143 220 255),
      rgb(183 155 255),
      rgb(255 154 200),
      rgb(255 224 138),
      rgb(164 255 207),
      rgb(143 220 255),
      rgb(183 155 255),
      rgb(255 154 200)
    );
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.65), 0 4px 12px rgba(0, 0, 0, 0.2);
  }

  .holo-seal::after {
    content: "";
    position: absolute;
    inset: 2px;
    border-radius: 50%;
    background: repeating-radial-gradient(
      circle at 50% 50%,
      rgba(255, 255, 255, 0.35) 0 1px,
      transparent 1px 3.5px
    );
  }

  .spec-box {
    border-radius: 12px;
    padding: 12px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.16);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .spec-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    line-height: 1.4;
  }

  .spec-key { opacity: 0.68; }
  .spec-val { font-weight: 600; font-variant-numeric: tabular-nums; text-align: right; }

  .barcode {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 22px;
    opacity: 0.72;
  }

  .barcode span {
    display: block;
    background: currentColor;
    border-radius: 1px;
    height: 100%;
  }

  .back-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 10px;
    opacity: 0.76;
    letter-spacing: 0.06em;
  }

  /* ========= 底部质感切换栏 ========= */
  .toolbar {
    width: 100%;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    border-radius: 12px;
    padding: 4px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }

  .swatch-btn {
    appearance: none;
    border: 1px solid transparent;
    background: transparent;
    color: var(--_muted);
    font-family: inherit;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.2;
    padding: 7px 6px;
    border-radius: 9px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 160ms ease-out, color 160ms ease-out, border-color 160ms ease-out, transform 120ms ease-out;
  }

  .swatch-btn .swatch-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.16);
  }

  .swatch-btn[aria-selected="true"] {
    background: var(--_surface);
    color: var(--_ink);
    border-color: var(--_accent);
    font-weight: 600;
    box-shadow: 0 2px 6px -2px rgba(0, 0, 0, 0.12);
  }

  .swatch-btn:active { transform: scale(0.96); }
  .swatch-btn:focus-visible { outline: 2px solid var(--_accent); outline-offset: 1px; }

  @media (hover: hover) and (pointer: fine) {
    .swatch-btn:hover {
      color: var(--_ink);
    }
  }

  .sr-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* 减弱动效 */
  :host([reduced-motion]) .ambient-glow,
  :host([reduced-motion]) .flip-btn,
  :host([reduced-motion]) .swatch-btn {
    transition: none;
  }

  :host([reduced-motion]) .edge-stack {
    display: none;
  }

  :host([reduced-motion]) .face-back {
    transform: none;
  }

  :host([reduced-motion]) .card-wrap[data-flipped="false"] .face-back {
    opacity: 0;
    pointer-events: none;
  }

  :host([reduced-motion]) .card-wrap[data-flipped="true"] .face-front {
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .ambient-glow,
    .flip-btn,
    .swatch-btn {
      transition: none;
    }
    .edge-stack {
      display: none;
    }
    .face-back {
      transform: none;
    }
    .card-wrap[data-flipped="false"] .face-back {
      opacity: 0;
      pointer-events: none;
    }
    .card-wrap[data-flipped="true"] .face-front {
      opacity: 0;
      pointer-events: none;
    }
  }
`;

const BARCODE_WEIGHTS = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2];

export class DpHoloFlipCard extends HTMLElement {
  static get observedAttributes() {
    return [
      "finish", "feel", "depth", "sway", "controls", "flipped",
      "title", "subtitle", "serial", "holder", "theme", "reduced-motion",
    ];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    // 物理状态
    this._rx = 0; this._vx = 0; this._tx = 0;
    this._ry = 0; this._vy = 0; this._ty = 0;
    this._lx = 34; this._vlx = 0; this._tlx = 34;
    this._ly = 22; this._vly = 0; this._tly = 22;
    this._turn = 0; this._vturn = 0; this._tturn = 0;
    this._needle = 0; this._vneedle = 0; this._tneedle = 0;
    this._dialAngle = 0;
    this._dashedAngle = 0;
    this._on = 0;
    this._hovering = false;
    this._pointerDown = false;
    this._dragMoved = false;
    this._downX = 0;
    this._downY = 0;
    this._raf = 0;
    this._lastTime = 0;
    this._inView = true;
    this._replayTimer = 0;
    this._pendingFinish = null;
    this._mql = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

    this._render();
  }

  get finish() {
    const v = this.getAttribute("finish");
    return FINISH_MAP[v] ? v : "prism";
  }

  set finish(v) {
    if (FINISH_MAP[v]) this.setAttribute("finish", v);
  }

  get flipped() {
    return this.hasAttribute("flipped");
  }

  set flipped(v) {
    this.toggleAttribute("flipped", Boolean(v));
  }

  get _reduced() {
    return this.hasAttribute("reduced-motion") || Boolean(this._mql?.matches);
  }

  get _feel() {
    return FEEL_PRESETS[this.getAttribute("feel")] || FEEL_PRESETS.standard;
  }

  get _depthScale() {
    const d = this.getAttribute("depth");
    return d in DEPTH_SCALE ? DEPTH_SCALE[d] : 1;
  }

  get _swayEnabled() {
    return this.getAttribute("sway") !== "off";
  }

  connectedCallback() {
    this._applyAttributes();
    this._observeVisibility();
    this._startLoop();
    if (this._mql) {
      this._onMql = () => this._syncReduced();
      this._mql.addEventListener?.("change", this._onMql);
    }
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    clearTimeout(this._replayTimer);
    this._io?.disconnect();
    if (this._mql && this._onMql) {
      this._mql.removeEventListener?.("change", this._onMql);
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (!this._card) return;
    if (name === "flipped") {
      this._tturn = this.flipped ? 180 : 0;
      if (this._reduced) this._turn = this._tturn;
      this._syncFlipUI();
      this._startLoop();
      return;
    }
    this._applyAttributes();
  }

  flip() {
    this.flipped = !this.flipped;
    this.dispatchEvent(new CustomEvent("dp-flip", {
      bubbles: true,
      composed: true,
      detail: { flipped: this.flipped },
    }));
    this._announce(this.flipped ? "已翻至背面查看典藏规格" : "已翻回正面");
  }

  setFinish(name) {
    if (!FINISH_MAP[name] || name === this.finish) return;
    this.setAttribute("finish", name);
    this.dispatchEvent(new CustomEvent("dp-finish", {
      bubbles: true,
      composed: true,
      detail: { finish: name },
    }));
    this._announce(`已切换为${FINISH_MAP[name].label}质感`);
  }

  replay() {
    clearTimeout(this._replayTimer);
    if (this._reduced) {
      this.flip();
      this._replayTimer = setTimeout(() => this.flip(), 650);
      return;
    }
    const seq = [
      () => { this._hovering = true; this._setPointerRatio(0.84, 0.22); },
      () => { this._setPointerRatio(0.18, 0.78); },
      () => { this.flip(); },
      () => { this._setPointerRatio(0.76, 0.3); },
      () => { this.flip(); },
      () => { this._hovering = false; this._tx = 0; this._ty = 0; },
    ];
    let step = 0;
    const run = () => {
      if (step >= seq.length) return;
      seq[step++]();
      this._replayTimer = setTimeout(run, step === 3 || step === 5 ? 950 : 620);
    };
    run();
  }

  _announce(text) {
    if (this._live) this._live.textContent = text;
  }

  _observeVisibility() {
    if (typeof IntersectionObserver !== "function") return;
    this._io?.disconnect();
    this._io = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      this._inView = visible;
      if (visible) this._startLoop();
      else {
        cancelAnimationFrame(this._raf);
        this._raf = 0;
      }
    }, { threshold: 0.01 });
    this._io.observe(this);
  }

  _render() {
    const glitter = getGlitterMaskUrl();
    const edgeSlices = Array.from({ length: 8 }, (_, idx) => {
      const z = -3.8 + (idx / 7) * 7.6;
      return `<span class="edge-slice" style="transform:translateZ(${z.toFixed(2)}px)"></span>`;
    }).join("");

    const bars = BARCODE_WEIGHTS.map((w) => `<span style="width:${w}px"></span>`).join("");
    const swatches = FINISH_LIST.map((f) => `
      <button type="button" class="swatch-btn" role="tab" data-finish="${f.id}" aria-selected="${f.id === "prism"}">
        <span class="swatch-dot" style="background:${f.dot}" aria-hidden="true"></span>
        <span>${f.label}</span>
      </button>
    `).join("");

    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <div class="shell">
        <div class="head">
          <div class="head-info">
            <span class="head-title" data-ref="headTitle">天轨典藏卡</span>
            <span class="head-sub" data-ref="headSub">棱镜蓝 · 正面视图</span>
          </div>
          <button type="button" class="flip-btn" data-ref="flipBtn" aria-pressed="false">
            <span class="dot" aria-hidden="true"></span>
            <span data-ref="flipBtnText">翻转背面</span>
          </button>
        </div>

        <div class="stage" data-dp-clip-ok="stage">
          <div class="ambient-glow" aria-hidden="true"></div>
          <div class="ground-shadow" data-ref="shadow" aria-hidden="true"></div>

          <div
            class="card-wrap"
            data-ref="card"
            data-finish="prism"
            data-flipped="false"
            role="button"
            tabindex="0"
            aria-pressed="false"
            aria-label="镭射收藏卡，按回车或点击可翻转查看背面"
          >
            <div class="edge-stack" data-ref="edges" aria-hidden="true">${edgeSlices}</div>

            <!-- 正面 -->
            <div class="face face-front" data-ref="front" data-dp-clip-ok="mask">
              <div class="layer base-layer" aria-hidden="true"></div>
              <div class="layer foil-layer" aria-hidden="true"></div>
              <div class="layer foil-layer-2" aria-hidden="true"></div>

              <div class="print-layer">
                <div class="top-row">
                  <span class="badge" data-ref="frontCode">PRM-01</span>
                  <span class="serial" data-ref="frontSerial">NO. 0428 / 1000</span>
                </div>

                <div class="art-window" data-dp-clip-ok="mask" aria-hidden="true">
                  <div class="art-depth-layer art-backdrop" data-ref="layerBg"></div>

                  <div class="art-depth-layer" data-ref="layerDial">
                    <svg class="art-svg" viewBox="0 0 180 180" fill="none">
                      <circle cx="90" cy="90" r="72" stroke="currentColor" stroke-opacity="0.34" stroke-width="1"/>
                      <circle cx="90" cy="90" r="64" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="2 6"/>
                      <g stroke="currentColor" stroke-opacity="0.52" stroke-width="1.2">
                        <line x1="90" y1="12" x2="90" y2="24"/>
                        <line x1="90" y1="156" x2="90" y2="168"/>
                        <line x1="12" y1="90" x2="24" y2="90"/>
                        <line x1="156" y1="90" x2="168" y2="90"/>
                      </g>
                      <g stroke="currentColor" stroke-opacity="0.28" stroke-width="1">
                        <line x1="35" y1="35" x2="43" y2="43"/>
                        <line x1="137" y1="137" x2="145" y2="145"/>
                        <line x1="145" y1="35" x2="137" y2="43"/>
                        <line x1="43" y1="137" x2="35" y2="145"/>
                      </g>
                    </svg>
                  </div>

                  <div class="art-depth-layer" data-ref="layerOrbit">
                    <svg class="art-svg" viewBox="0 0 180 180" fill="none">
                      <ellipse cx="90" cy="90" rx="52" ry="26" transform="rotate(-28 90 90)" stroke="currentColor" stroke-opacity="0.46" stroke-width="1.1"/>
                      <ellipse cx="90" cy="90" rx="52" ry="26" transform="rotate(32 90 90)" stroke="currentColor" stroke-opacity="0.3" stroke-width="1"/>
                      <circle cx="90" cy="90" r="42" stroke="currentColor" stroke-opacity="0.26" stroke-width="1"/>
                    </svg>
                  </div>

                  <div class="art-depth-layer" data-ref="layerDash">
                    <svg class="art-svg" viewBox="0 0 180 180" fill="none">
                      <circle cx="90" cy="90" r="30" stroke="currentColor" stroke-opacity="0.58" stroke-width="1.4" stroke-dasharray="4 5"/>
                    </svg>
                  </div>

                  <div class="art-depth-layer" data-ref="layerNeedle">
                    <svg class="art-svg" viewBox="0 0 180 180" fill="none">
                      <polygon points="90,34 97,90 90,104 83,90" fill="currentColor" fill-opacity="0.92"/>
                      <polygon points="90,146 95,90 90,104 85,90" fill="currentColor" fill-opacity="0.34"/>
                      <circle cx="90" cy="90" r="5" fill="currentColor"/>
                    </svg>
                  </div>
                </div>

                <div class="card-footer">
                  <slot name="front">
                    <h3 class="card-title" data-ref="frontTitle">天轨典藏卡</h3>
                    <div class="card-sub">
                      <span data-ref="frontSub">EDITION 018 · ASTROLABE</span>
                      <span data-ref="frontFinishTag">棱镜蓝</span>
                    </div>
                  </slot>
                </div>
              </div>

              <div class="layer glare-layer" aria-hidden="true"></div>
              <div class="layer rim-layer" aria-hidden="true"></div>
            </div>

            <!-- 背面 -->
            <div class="face face-back" data-ref="back" data-dp-clip-ok="mask" aria-hidden="true">
              <div class="layer base-layer" aria-hidden="true"></div>
              <div class="layer foil-layer" aria-hidden="true"></div>
              <div class="layer foil-layer-2" aria-hidden="true"></div>

              <div class="print-layer">
                <div class="back-header">
                  <div>
                    <div class="back-kicker">AUTHENTICITY SPEC</div>
                    <div class="back-heading" data-ref="backTitle">天轨典藏卡</div>
                  </div>
                  <div class="holo-seal" data-ref="seal" aria-hidden="true"></div>
                </div>

                <slot name="back">
                  <div class="spec-box">
                    <div class="spec-row">
                      <span class="spec-key">光学质感</span>
                      <span class="spec-val" data-ref="backFinish">棱镜蓝 · PRM-01</span>
                    </div>
                    <div class="spec-row">
                      <span class="spec-key">发行编号</span>
                      <span class="spec-val" data-ref="backSerial">NO. 0428 / 1000</span>
                    </div>
                    <div class="spec-row">
                      <span class="spec-key">层深架构</span>
                      <span class="spec-val">5 层视差 · 10mm 实厚边</span>
                    </div>
                    <div class="spec-row">
                      <span class="spec-key">签发归属</span>
                      <span class="spec-val" data-ref="backHolder">DESIGN STUDIO ARCHIVE</span>
                    </div>
                  </div>
                </slot>

                <div class="back-foot">
                  <div class="barcode" aria-hidden="true">${bars}</div>
                  <span>点击或回车翻回正面</span>
                </div>
              </div>

              <div class="layer glare-layer" aria-hidden="true"></div>
              <div class="layer rim-layer" aria-hidden="true"></div>
            </div>
          </div>
        </div>

        <div class="toolbar" role="tablist" aria-label="切换全息质感" data-ref="toolbar">
          ${swatches}
        </div>

        <span class="sr-live" aria-live="polite" data-ref="live"></span>
      </div>
    `;

    const q = (ref) => this.shadowRoot.querySelector(`[data-ref="${ref}"]`);
    this._card = q("card");
    this._front = q("front");
    this._back = q("back");
    this._edges = q("edges");
    this._shadow = q("shadow");
    this._seal = q("seal");
    this._layerBg = q("layerBg");
    this._layerDial = q("layerDial");
    this._layerOrbit = q("layerOrbit");
    this._layerDash = q("layerDash");
    this._layerNeedle = q("layerNeedle");
    this._headTitle = q("headTitle");
    this._headSub = q("headSub");
    this._flipBtn = q("flipBtn");
    this._flipBtnText = q("flipBtnText");
    this._frontCode = q("frontCode");
    this._frontSerial = q("frontSerial");
    this._frontTitle = q("frontTitle");
    this._frontSub = q("frontSub");
    this._frontFinishTag = q("frontFinishTag");
    this._backTitle = q("backTitle");
    this._backFinish = q("backFinish");
    this._backSerial = q("backSerial");
    this._backHolder = q("backHolder");
    this._toolbar = q("toolbar");
    this._live = q("live");

    if (glitter) {
      this._card.style.setProperty("--glitter-mask", `url(${glitter})`);
    }

    this._bindEvents();
  }

  _bindEvents() {
    this._flipBtn.addEventListener("click", () => this.flip());

    this._toolbar.addEventListener("click", (e) => {
      const btn = e.target.closest(".swatch-btn");
      if (!btn) return;
      this.setFinish(btn.dataset.finish);
    });

    this._card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      this._hovering = true;
      this._updateFromPointer(e);
      this._startLoop();
    });

    this._card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" && !this._pointerDown) return;
      if (this._pointerDown) {
        const dist = Math.hypot(e.clientX - this._downX, e.clientY - this._downY);
        if (dist > 8) this._dragMoved = true;
      }
      this._hovering = true;
      this._updateFromPointer(e);
      this._startLoop();
    });

    this._card.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      this._hovering = false;
      this._tx = 0;
      this._ty = 0;
      this._tlx = 34;
      this._tly = 22;
    });

    this._card.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType !== "touch") return;
      this._pointerDown = true;
      this._dragMoved = false;
      this._downX = e.clientX;
      this._downY = e.clientY;
      if (e.pointerType === "touch") {
        this._hovering = true;
        this._updateFromPointer(e);
        this._startLoop();
      }
    });

    this._card.addEventListener("pointerup", (e) => {
      const wasDrag = this._dragMoved;
      this._pointerDown = false;
      this._dragMoved = false;
      if (e.pointerType === "touch") {
        this._hovering = false;
        this._tx = 0;
        this._ty = 0;
      }
      if (!wasDrag) this.flip();
    });

    this._card.addEventListener("pointercancel", () => {
      this._pointerDown = false;
      this._dragMoved = false;
      this._hovering = false;
      this._tx = 0;
      this._ty = 0;
    });

    this._card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.flip();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
        if (this._reduced) return;
        e.preventDefault();
        const max = this._feel.maxTilt;
        this._hovering = true;
        if (e.key === "ArrowLeft") this._ty = Math.max(-max, this._ty - 4);
        if (e.key === "ArrowRight") this._ty = Math.min(max, this._ty + 4);
        if (e.key === "ArrowUp") this._tx = Math.min(max, this._tx + 4);
        if (e.key === "ArrowDown") this._tx = Math.max(-max, this._tx - 4);
        this._tlx = 50 + (this._ty / max) * 35;
        this._tly = 50 - (this._tx / max) * 35;
        this._startLoop();
      }
    });

    this._card.addEventListener("blur", () => {
      this._hovering = false;
      this._tx = 0;
      this._ty = 0;
    });
  }

  _updateFromPointer(e) {
    const rect = this._card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const fx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const fy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    this._setPointerRatio(fx, fy);
  }

  _setPointerRatio(fx, fy) {
    const feel = this._feel;
    const nx = fx * 2 - 1;
    const ny = fy * 2 - 1;
    this._ty = nx * feel.maxTilt;
    this._tx = -ny * feel.maxTilt;
    this._tlx = fx * 100;
    this._tly = fy * 100;
    this._tneedle = Math.atan2(fy - 0.5, fx - 0.5) * (180 / Math.PI) + 90;
  }

  _applyAttributes() {
    const fin = FINISH_MAP[this.finish];
    const title = this.getAttribute("title") || "天轨典藏卡";
    const sub = this.getAttribute("subtitle") || "EDITION 018 · ASTROLABE";
    const serial = this.getAttribute("serial") || "NO. 0428 / 1000";
    const holder = this.getAttribute("holder") || "DESIGN STUDIO ARCHIVE";

    this._card.dataset.finish = fin.id;
    this.style.setProperty("--_edge", fin.edge);
    this.style.setProperty("--_glow-hue", String(fin.hue));

    this._headTitle.textContent = title;
    this._frontTitle.textContent = title;
    this._backTitle.textContent = title;
    this._frontSub.textContent = sub;
    this._frontCode.textContent = fin.code;
    this._frontSerial.textContent = serial;
    this._frontFinishTag.textContent = fin.label;
    this._backFinish.textContent = `${fin.label} · ${fin.code}`;
    this._backSerial.textContent = serial;
    this._backHolder.textContent = holder;

    for (const btn of this._toolbar.querySelectorAll(".swatch-btn")) {
      btn.setAttribute("aria-selected", String(btn.dataset.finish === fin.id));
    }

    this._tturn = this.flipped ? 180 : 0;
    this._syncFlipUI();
    this._syncReduced();
  }

  _syncFlipUI() {
    const fin = FINISH_MAP[this.finish];
    const flipped = this.flipped;
    this._card.dataset.flipped = String(flipped);
    this._card.setAttribute("aria-pressed", String(flipped));
    this._flipBtn.setAttribute("aria-pressed", String(flipped));
    this._flipBtnText.textContent = flipped ? "翻回正面" : "翻转背面";
    this._headSub.textContent = `${fin.label} · ${flipped ? "背面规格" : "正面视图"}`;
    this._front.setAttribute("aria-hidden", String(flipped));
    this._back.setAttribute("aria-hidden", String(!flipped));
  }

  _syncReduced() {
    if (this._reduced) {
      this._rx = 0; this._ry = 0; this._vx = 0; this._vy = 0;
      this._turn = this.flipped ? 180 : 0;
      this._vturn = 0;
      this._card.style.transform = "";
      this._shadow.style.transform = "";
      this._edges.classList.remove("visible");
      this._applyFaceLight(34, 22, 0.25);
    } else {
      this._startLoop();
    }
  }

  _applyFaceLight(lx, ly, on) {
    const invX = 100 - lx;
    const invY = 100 - ly;
    this._front.style.setProperty("--lx", `${lx.toFixed(1)}%`);
    this._front.style.setProperty("--ly", `${ly.toFixed(1)}%`);
    this._front.style.setProperty("--inv-lx", `${invX.toFixed(1)}%`);
    this._front.style.setProperty("--inv-ly", `${invY.toFixed(1)}%`);
    this._front.style.setProperty("--foil-on", on.toFixed(3));

    // 背面镜像水平光源
    this._back.style.setProperty("--lx", `${invX.toFixed(1)}%`);
    this._back.style.setProperty("--ly", `${ly.toFixed(1)}%`);
    this._back.style.setProperty("--inv-lx", `${lx.toFixed(1)}%`);
    this._back.style.setProperty("--inv-ly", `${invY.toFixed(1)}%`);
    this._back.style.setProperty("--foil-on", on.toFixed(3));

    const sealAngle = Math.atan2(ly - 50, invX - 50) * (180 / Math.PI) * 1.5 + this._ry * 6;
    this._seal.style.setProperty("--seal-angle", `${sealAngle.toFixed(1)}deg`);
    this.style.setProperty("--_on", on.toFixed(3));
  }

  _startLoop() {
    if (this._raf || !this._inView) return;
    this._lastTime = performance.now();
    const tick = (now) => {
      this._raf = 0;
      if (!this.isConnected || !this._inView) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

      if (this._reduced) {
        this._applyFaceLight(this._hovering ? this._tlx : 34, this._hovering ? this._tly : 22, this._hovering ? 0.6 : 0.25);
        return;
      }

      const t = now * 0.001;
      const feel = this._feel;

      // 空闲手持轻摆
      let targetX = this._tx;
      let targetY = this._ty;
      let targetLx = this._tlx;
      let targetLy = this._tly;
      let targetNeedle = this._tneedle;

      if (!this._hovering) {
        if (this._swayEnabled) {
          const sm = feel.swayMul;
          const sx = (2.2 * Math.sin(0.9 * t + 0.6) + 0.8 * Math.sin(2.3 * t)) * sm;
          const sy = (3.2 * Math.sin(0.7 * t) + 0.9 * Math.sin(1.9 * t + 1.2)) * sm;
          targetX = sx;
          targetY = sy;
          targetLx = 34 + sy * 3;
          targetLy = 22 - sx * 3;
        } else {
          targetX = 0;
          targetY = 0;
          targetLx = 34;
          targetLy = 22;
        }
        targetNeedle = 12 * Math.sin(0.77 * t) + 6 * Math.sin(2.16 * t);
      }

      // 倾斜弹簧（带轻微过冲）
      this._vx += (feel.stiff * (targetX - this._rx) - feel.damp * this._vx) * dt;
      this._rx += this._vx * dt;
      this._vy += (feel.stiff * (targetY - this._ry) - feel.damp * this._vy) * dt;
      this._ry += this._vy * dt;

      // 光源临界阻尼弹簧（无过冲）
      this._vlx += (160 * (targetLx - this._lx) - 25.3 * this._vlx) * dt;
      this._lx += this._vlx * dt;
      this._vly += (160 * (targetLy - this._ly) - 25.3 * this._vly) * dt;
      this._ly += this._vly * dt;

      // 180° 翻转弹簧（stiffness 70, damping 11）
      this._vturn += (70 * (this._tturn - this._turn) - 11 * this._vturn) * dt;
      this._turn += this._vturn * dt;

      // 指针短弧弹簧
      let diff = ((targetNeedle - this._needle + 540) % 360) - 180;
      this._vneedle += (60 * diff - 5.5 * this._vneedle) * dt;
      this._needle += this._vneedle * dt;

      // 慢速刻度环自转
      this._dialAngle = (this._dialAngle + 9 * dt) % 360;
      this._dashedAngle = (this._dashedAngle - 18 * dt) % 360;

      // 悬停光强指数缓入缓出
      const onGoal = this._hovering ? feel.onCap : 0;
      this._on += (onGoal - this._on) * (1 - Math.exp(-7 * dt));

      // 翻转抬升与厚度显隐
      const turnRad = (this._turn * Math.PI) / 180;
      const edgeFactor = Math.abs(Math.sin(turnRad));
      const liftZ = edgeFactor * 40;

      this._card.style.transform =
        `translateZ(${liftZ.toFixed(2)}px) rotateX(${this._rx.toFixed(2)}deg) rotateY(${(this._ry + this._turn).toFixed(2)}deg)`;

      this._edges.classList.toggle("visible", edgeFactor > 0.04);

      // 底部投影随抬起反向平移，翻至侧边时收窄 45%
      const sx = -this._ry * 1.8;
      const sy = this._rx * 1.2 + edgeFactor * 14;
      const scaleX = 1 - edgeFactor * 0.45;
      this._shadow.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scaleX(${scaleX.toFixed(3)})`;
      this._shadow.style.opacity = String((0.55 - edgeFactor * 0.2).toFixed(2));

      // 更新卡面高光与全息印章
      this._applyFaceLight(this._lx, this._ly, this._on);

      // 更新星盘多层视差（仅在正面可见区间计算）
      const frontVisible = Math.cos(turnRad) > -0.1;
      if (frontVisible) {
        const ds = this._depthScale;
        const sinY = Math.sin(((this._ry + this._turn) * Math.PI) / 180);
        const sinX = Math.sin((this._rx * Math.PI) / 180);
        const setLayer = (el, d, rot = 0) => {
          const px = (-d * ds * sinY).toFixed(2);
          const py = (d * ds * sinX).toFixed(2);
          el.style.transform = rot
            ? `translate3d(${px}px, ${py}px, 0) rotate(${rot.toFixed(2)}deg)`
            : `translate3d(${px}px, ${py}px, 0)`;
        };
        setLayer(this._layerBg, 60);
        setLayer(this._layerDial, 38, this._dialAngle);
        setLayer(this._layerOrbit, 24);
        setLayer(this._layerDash, 14, this._dashedAngle);
        setLayer(this._layerNeedle, -10, this._needle);
      }

      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }
}

if (!customElements.get("dp-holo-flip-card")) {
  customElements.define("dp-holo-flip-card", DpHoloFlipCard);
}
