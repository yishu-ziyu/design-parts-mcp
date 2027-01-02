/**
 * <dp-vinyl-turntable> — 物理黑胶唱片机
 *
 * 机制灵感参考公开物理黑胶唱盘演示（https://x.com/i/status/2119536313712230802 / https://vinyl-gl.vercel.app），
 * 全部源码、Canvas 沟槽与频闪转盘绘制、SVG 金属唱臂与封套图形、角速度惯性物理引擎与
 * Web Audio 温暖黑胶底噪及和弦合成均为本库原创实现，零外部音视频与第三方依赖。
 *
 * 属性：
 *   record="amber|cobalt|moss"   当前唱片封套（默认 amber）
 *   rpm="33|45"                  目标转速档位（默认 33）
 *   playing                      布尔属性，开启/暂停播放
 *   sound="on|off"               是否开启合成黑胶暖音（默认 off，需用户点击激活）
 *   theme="light|dark"           深浅外观主题
 *   reduced-motion               布尔属性，减弱动效模式
 *
 * 事件：
 *   dp-play   { detail: { playing, rpm, record } }
 *   dp-rpm    { detail: { rpm } }
 *   dp-record { detail: { record, title, artist } }
 *   dp-sound  { detail: { sound } }
 *
 * 方法：play(), pause(), togglePlay(), setRpm(rpm), setRecord(id), setSound(on), replay()
 */

const OMEGA_33 = (33 + 1 / 3) * ((Math.PI * 2) / 60); // 3.49066 rad/s
const OMEGA_45 = 45 * ((Math.PI * 2) / 60);           // 4.71239 rad/s

const RPM_MAP = {
  "33": { id: "33", label: "33⅓", numeric: 33.3, omega: OMEGA_33 },
  "45": { id: "45", label: "45",  numeric: 45.0, omega: OMEGA_45 },
};

const RECORDS_LIST = [
  {
    id: "amber",
    title: "午夜灯塔",
    enTitle: "Midnight Beacon",
    artist: "Tide & Brass",
    catalog: "DP-01",
    colorName: "暖琥珀",
    labelBgA: "#d96b38",
    labelBgB: "#8f3218",
    labelRing: "#f8d8a8",
    labelText: "#fff7eb",
    vinylTint: "rgba(217, 118, 56, 0.13)",
    sheenA: "rgba(255, 224, 188, 0.20)",
    sheenB: "rgba(255, 196, 140, 0.08)",
    sleeveBg: "#2b1912",
    sleeveAccent: "#e07a42",
    sleeveSub: "#f3c78d",
    // Fmaj7 -> Em7 -> Dm7 -> Cmaj7 (Hz)
    chords: [
      [174.61, 220.00, 261.63, 329.63],
      [164.81, 196.00, 246.94, 293.66],
      [146.83, 174.61, 220.00, 261.63],
      [130.81, 164.81, 196.00, 246.94],
    ],
    chordTempo: 2.35,
  },
  {
    id: "cobalt",
    title: "静海频谱",
    enTitle: "Still Spectrum",
    artist: "North Arcade",
    catalog: "DP-02",
    colorName: "钴蓝夜",
    labelBgA: "#315fd0",
    labelBgB: "#182b6e",
    labelRing: "#b8d0ff",
    labelText: "#f2f6ff",
    vinylTint: "rgba(72, 128, 255, 0.12)",
    sheenA: "rgba(205, 225, 255, 0.20)",
    sheenB: "rgba(148, 188, 255, 0.08)",
    sleeveBg: "#121b33",
    sleeveAccent: "#4d7ef0",
    sleeveSub: "#a9c5ff",
    // Am9 -> Fmaj7 -> Cmaj9 -> G6
    chords: [
      [110.00, 164.81, 196.00, 246.94],
      [174.61, 220.00, 261.63, 329.63],
      [130.81, 196.00, 246.94, 293.66],
      [196.00, 246.94, 293.66, 329.63],
    ],
    chordTempo: 2.65,
  },
  {
    id: "moss",
    title: "雨后磁带",
    enTitle: "Tape After Rain",
    artist: "Cedar Mono",
    catalog: "DP-03",
    colorName: "苔青雾",
    labelBgA: "#4d7c63",
    labelBgB: "#264436",
    labelRing: "#d7e8d4",
    labelText: "#f4faf3",
    vinylTint: "rgba(96, 170, 132, 0.12)",
    sheenA: "rgba(216, 242, 224, 0.19)",
    sheenB: "rgba(164, 214, 186, 0.08)",
    sleeveBg: "#18241d",
    sleeveAccent: "#6da184",
    sleeveSub: "#d3e5cf",
    // Dmaj7 -> Bm7 -> Gmaj7 -> A6
    chords: [
      [146.83, 185.00, 220.00, 277.18],
      [123.47, 146.83, 185.00, 220.00],
      [196.00, 246.94, 293.66, 369.99],
      [220.00, 277.18, 329.63, 369.99],
    ],
    chordTempo: 2.45,
  },
];

const RECORDS_MAP = Object.fromEntries(RECORDS_LIST.map((r) => [r.id, r]));

// 物理几何常量（对应 440×286 舞台坐标系）
const STAGE_W = 440;
const STAGE_H = 286;
const PLATTER_CX = 150;
const PLATTER_CY = 144;
const PLATTER_R = 124;
const ARM_PIVOT_X = 342;
const ARM_PIVOT_Y = 66;
const ARM_REST_DEG = 0;
const ARM_OUTER_DEG = 35.5;
const ARM_INNER_DEG = 51.5;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapDeltaAngle(delta) {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function buildSleeveArtwork(rec) {
  if (rec.id === "amber") {
    return `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="${rec.sleeveBg}"/>
        <circle cx="32" cy="40" r="24" fill="${rec.sleeveAccent}" opacity="0.22"/>
        <circle cx="32" cy="40" r="16" fill="${rec.sleeveAccent}" opacity="0.52"/>
        <circle cx="32" cy="40" r="8.5" fill="${rec.sleeveSub}"/>
        <path d="M0 44 H64 V64 H0 Z" fill="#1b100b" opacity="0.82"/>
        <line x1="12" y1="49" x2="52" y2="49" stroke="${rec.sleeveSub}" stroke-width="1.2" opacity="0.65"/>
        <line x1="20" y1="54" x2="44" y2="54" stroke="${rec.sleeveAccent}" stroke-width="1.2" opacity="0.7"/>
        <line x1="32" y1="12" x2="32" y2="26" stroke="${rec.sleeveSub}" stroke-width="1.4" stroke-linecap="round"/>
      </svg>`;
  }
  if (rec.id === "cobalt") {
    return `
      <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
        <rect width="64" height="64" fill="${rec.sleeveBg}"/>
        <circle cx="32" cy="32" r="22" fill="none" stroke="${rec.sleeveAccent}" stroke-width="1.2" opacity="0.5"/>
        <circle cx="32" cy="32" r="14" fill="none" stroke="${rec.sleeveSub}" stroke-width="1.2" opacity="0.75"/>
        <circle cx="32" cy="32" r="5" fill="${rec.sleeveSub}"/>
        <path d="M6 38 Q19 26 32 38 T58 38" fill="none" stroke="${rec.sleeveSub}" stroke-width="1.6" opacity="0.88"/>
        <path d="M6 45 Q19 33 32 45 T58 45" fill="none" stroke="${rec.sleeveAccent}" stroke-width="1.3" opacity="0.68"/>
        <line x1="32" y1="8" x2="32" y2="16" stroke="${rec.sleeveSub}" stroke-width="1.2" opacity="0.7"/>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <rect width="64" height="64" fill="${rec.sleeveBg}"/>
      <rect x="8" y="14" width="48" height="36" rx="5" fill="none" stroke="${rec.sleeveAccent}" stroke-width="1.4" opacity="0.75"/>
      <circle cx="23" cy="32" r="8.5" fill="none" stroke="${rec.sleeveSub}" stroke-width="1.5"/>
      <circle cx="41" cy="32" r="8.5" fill="none" stroke="${rec.sleeveSub}" stroke-width="1.5"/>
      <circle cx="23" cy="32" r="2.6" fill="${rec.sleeveAccent}"/>
      <circle cx="41" cy="32" r="2.6" fill="${rec.sleeveAccent}"/>
      <line x1="23" y1="40.5" x2="41" y2="40.5" stroke="${rec.sleeveSub}" stroke-width="1.2" opacity="0.85"/>
    </svg>`;
}

const CSS = `
  :host {
    display: block;
    width: 100%;
    max-width: 520px;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #17181a);
    --_surface: var(--dp-surface, #ffffff);
    --_surface-subtle: var(--dp-surface-subtle, #f2f1ee);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6f7279);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.12));
    --_radius: var(--dp-radius, 20px);
    --_plinth-bg: color-mix(in srgb, var(--_surface-subtle) 86%, var(--_ink) 4%);
    --_plinth-inset: rgba(18, 20, 26, 0.08);
    --_metal-hi: #f4f5f7;
    --_metal-mid: #b8bec8;
    --_metal-lo: #6f7682;
    --_shadow: 0 12px 32px -18px rgba(15, 18, 28, 0.18), 0 1px 2px rgba(15, 18, 28, 0.06);
  }

  :host([theme="dark"]) {
    color: var(--dp-ink, #f2f2f0);
    --_surface: var(--dp-surface, #1a1b20);
    --_surface-subtle: var(--dp-surface-subtle, #24262d);
    --_ink: var(--dp-ink, #f2f2f0);
    --_muted: var(--dp-muted, #9498a3);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
    --_plinth-bg: color-mix(in srgb, var(--_surface-subtle) 92%, #000000 8%);
    --_plinth-inset: rgba(0, 0, 0, 0.42);
    --_metal-hi: #d4d9e2;
    --_metal-mid: #8c93a0;
    --_metal-lo: #4a505c;
    --_shadow: 0 18px 42px -18px rgba(0, 0, 0, 0.62), 0 1px 2px rgba(0, 0, 0, 0.42);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    position: relative;
    width: 100%;
    background: var(--_surface);
    border: 1px solid var(--_line);
    border-radius: var(--_radius);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    box-shadow: var(--_shadow);
    color: var(--_ink);
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  }

  /* 顶栏状态与唱片信息 */
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-width: 0;
  }

  .track-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }

  .status-led {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--_muted);
    opacity: 0.45;
    transition: background-color 220ms ease-out, opacity 220ms ease-out, box-shadow 220ms ease-out;
  }

  .status-led[data-active="true"] {
    background: var(--_accent);
    opacity: 1;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--_accent) 22%, transparent);
  }

  .track-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .track-title {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track-sub {
    font-size: 12px;
    line-height: 1.3;
    color: var(--_muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .rpm-readout {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    padding: 4px 9px;
    border-radius: 999px;
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }

  .rpm-num {
    font-size: 12px;
    font-weight: 600;
    color: var(--_ink);
    min-width: 3.1ch;
    text-align: right;
  }

  .rpm-unit {
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.04em;
    color: var(--_muted);
  }

  /* 唱机底座与精密机械舞台 */
  .plinth {
    position: relative;
    width: 100%;
    border-radius: max(6px, calc(var(--_radius) - 6px));
    background: var(--_plinth-bg);
    border: 1px solid var(--_line);
    padding: 10px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), inset 0 -2px 8px var(--_plinth-inset);
  }

  :host([theme="dark"]) .plinth {
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), inset 0 -4px 14px var(--_plinth-inset);
  }

  .deck-stage {
    position: relative;
    width: 100%;
    aspect-ratio: 440 / 286;
    user-select: none;
    -webkit-user-select: none;
  }

  /* 转盘交互区（与 440×286 SVG 坐标系严格 1:1 对齐） */
  .platter-slot {
    position: absolute;
    left: 5.909%;
    top: 6.993%;
    width: 56.364%;
    height: 86.713%;
    border-radius: 50%;
    cursor: grab;
    touch-action: none;
    outline: none;
    transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1), opacity 200ms ease-out;
  }

  .platter-slot:focus-visible {
    box-shadow: 0 0 0 2px var(--_surface), 0 0 0 4px var(--_accent);
  }

  .platter-slot[data-scratching="true"] {
    cursor: grabbing;
  }

  .platter-slot[data-swapping="true"] {
    transform: scale(0.95);
    opacity: 0.72;
  }

  .platter-canvas {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    pointer-events: none;
  }

  .scratch-badge {
    position: absolute;
    left: 10px;
    top: 8px;
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--_surface);
    border: 1px solid var(--_line);
    color: var(--_ink);
    font-size: 11px;
    font-weight: 500;
    pointer-events: none;
    opacity: 0;
    transform: translateY(-3px) scale(0.96);
    transition: opacity 160ms ease-out, transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .scratch-badge[data-visible="true"] {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  /* 唱臂与机械细部 SVG 覆层 */
  .deck-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
  }

  .arm-hit {
    pointer-events: auto;
    cursor: pointer;
    touch-action: none;
  }

  .arm-hit:focus-visible {
    outline: none;
  }

  .arm-hit:focus-visible .arm-focus-ring {
    opacity: 1;
  }

  .arm-focus-ring {
    opacity: 0;
    stroke: var(--_accent);
    stroke-width: 2;
    fill: none;
    transition: opacity 140ms ease-out;
  }

  .strobe-glow {
    opacity: 0.25;
    transition: opacity 260ms ease-out;
  }

  .strobe-glow[data-on="true"] {
    opacity: 1;
  }

  /* 机械控制栏 */
  .controls-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .ctrl-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .ctrl-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 13px;
    border-radius: max(6px, calc(var(--_radius) - 10px));
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, transform 120ms ease-out;
  }

  .ctrl-btn:active {
    transform: scale(0.97);
  }

  .ctrl-btn:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .ctrl-btn.primary[aria-pressed="true"] {
    background: var(--_accent);
    border-color: var(--_accent);
    color: #ffffff;
  }

  .ctrl-btn.sound-btn[aria-pressed="true"] {
    border-color: var(--_accent);
    color: var(--_accent);
    background: color-mix(in srgb, var(--_accent) 10%, var(--_surface));
  }

  /* 33 / 45 分段机械开关 */
  .rpm-switch {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    height: 36px;
    border-radius: max(6px, calc(var(--_radius) - 10px));
    background: var(--_surface-subtle);
    border: 1px solid var(--_line);
    gap: 2px;
  }

  .rpm-opt {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 28px;
    min-width: 44px;
    padding: 0 10px;
    border: none;
    border-radius: max(4px, calc(var(--_radius) - 13px));
    background: transparent;
    color: var(--_muted);
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background-color 160ms ease-out, color 160ms ease-out, box-shadow 160ms ease-out, transform 120ms ease-out;
  }

  .rpm-opt:active {
    transform: scale(0.97);
  }

  .rpm-opt:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 1px;
  }

  .rpm-opt[aria-checked="true"] {
    background: var(--_surface);
    color: var(--_ink);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 0 0 0.5px var(--_line);
  }

  /* 声波微指示条 */
  .eq-bars {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 11px;
    width: 12px;
  }

  .eq-bar {
    width: 2.5px;
    border-radius: 1px;
    background: currentColor;
    height: 4px;
    transition: height 180ms ease-out, opacity 180ms ease-out;
  }

  .sound-btn[aria-pressed="true"][data-audible="true"] .eq-bar:nth-child(1) {
    animation: dpVinylEq 0.72s cubic-bezier(0.36, 0, 0.64, 1) infinite alternate;
  }

  .sound-btn[aria-pressed="true"][data-audible="true"] .eq-bar:nth-child(2) {
    animation: dpVinylEq 0.54s cubic-bezier(0.36, 0, 0.64, 1) 0.18s infinite alternate;
  }

  .sound-btn[aria-pressed="true"][data-audible="true"] .eq-bar:nth-child(3) {
    animation: dpVinylEq 0.84s cubic-bezier(0.36, 0, 0.64, 1) 0.09s infinite alternate;
  }

  @keyframes dpVinylEq {
    from { height: 3px; }
    to   { height: 11px; }
  }

  /* 三张原创配色唱片封套切换架 */
  .sleeve-rack {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .sleeve-btn {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px;
    border-radius: max(6px, calc(var(--_radius) - 8px));
    border: 1px solid var(--_line);
    background: var(--_surface-subtle);
    color: var(--_ink);
    text-align: left;
    font: inherit;
    cursor: pointer;
    min-width: 0;
    -webkit-tap-highlight-color: transparent;
    transition: border-color 180ms ease-out, background-color 180ms ease-out, transform 130ms ease-out, box-shadow 180ms ease-out;
  }

  .sleeve-btn:active {
    transform: scale(0.98);
  }

  .sleeve-btn:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .sleeve-btn[aria-checked="true"] {
    background: var(--_surface);
    border-color: var(--_accent);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--_accent) 26%, transparent);
  }

  .sleeve-art-wrap {
    position: relative;
    width: 38px;
    height: 38px;
    flex-shrink: 0;
    margin-right: 4px;
  }

  .sleeve-disc {
    position: absolute;
    top: 3px;
    left: 10px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: radial-gradient(circle at 50% 50%, var(--_rec-dot, #e07a42) 0 24%, #17181b 25% 100%);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14), 0 2px 5px rgba(0, 0, 0, 0.28);
    transform: translateX(0);
    transition: transform 240ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .sleeve-btn[aria-checked="true"] .sleeve-disc {
    transform: translateX(5px);
  }

  .sleeve-cover {
    position: relative;
    z-index: 1;
    width: 38px;
    height: 38px;
    border-radius: 5px;
    overflow: hidden;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
  }

  .sleeve-meta {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1;
  }

  .sleeve-title {
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--_ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sleeve-artist {
    font-size: 11px;
    line-height: 1.3;
    color: var(--_muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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

  /* 悬停态严格包裹在精细指针媒体查询内 */
  @media (hover: hover) and (pointer: fine) {
    .ctrl-btn:hover {
      border-color: color-mix(in srgb, var(--_ink) 28%, transparent);
    }

    .ctrl-btn.primary[aria-pressed="true"]:hover {
      border-color: var(--_accent);
      filter: brightness(1.06);
    }

    .rpm-opt:hover {
      color: var(--_ink);
    }

    .sleeve-btn:hover {
      border-color: color-mix(in srgb, var(--_ink) 28%, transparent);
    }

    .sleeve-btn[aria-checked="true"]:hover {
      border-color: var(--_accent);
    }

    .sleeve-btn:hover .sleeve-disc {
      transform: translateX(5px);
    }
  }

  /* 366px 窄屏自适应布局，保证零横向溢出 */
  @media (max-width: 440px) {
    .shell {
      padding: 12px;
      gap: 11px;
    }

    .plinth {
      padding: 6px;
    }

    .ctrl-btn {
      padding: 0 10px;
      font-size: 12px;
      height: 34px;
    }

    .rpm-switch {
      height: 34px;
    }

    .rpm-opt {
      min-width: 38px;
      padding: 0 8px;
      height: 26px;
    }

    .sleeve-rack {
      gap: 6px;
    }

    .sleeve-btn {
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      padding: 7px;
    }

    .sleeve-art-wrap {
      width: 34px;
      height: 34px;
      margin-right: 0;
    }

    .sleeve-cover {
      width: 34px;
      height: 34px;
    }

    .sleeve-disc {
      width: 28px;
      height: 28px;
      top: 3px;
      left: 9px;
    }

    .sleeve-meta {
      width: 100%;
    }
  }

  /* 减弱动效适配 */
  @media (prefers-reduced-motion: reduce) {
    .platter-slot,
    .status-led,
    .scratch-badge,
    .strobe-glow,
    .ctrl-btn,
    .rpm-opt,
    .sleeve-btn,
    .sleeve-disc {
      transition: none;
    }

    .sound-btn[aria-pressed="true"][data-audible="true"] .eq-bar {
      animation: none;
      height: 7px;
    }
  }

  :host([reduced-motion]) .platter-slot,
  :host([reduced-motion]) .status-led,
  :host([reduced-motion]) .scratch-badge,
  :host([reduced-motion]) .strobe-glow,
  :host([reduced-motion]) .ctrl-btn,
  :host([reduced-motion]) .rpm-opt,
  :host([reduced-motion]) .sleeve-btn,
  :host([reduced-motion]) .sleeve-disc {
    transition: none;
  }

  :host([reduced-motion]) .sound-btn[aria-pressed="true"][data-audible="true"] .eq-bar {
    animation: none;
    height: 7px;
  }
`;

class VinylAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.crackleSrc = null;
    this.crackleFilter = null;
    this.crackleGain = null;
    this.chordBus = null;
    this.chordFilter = null;
    this.chordTimer = 0;
    this.chordStep = 0;
    this.activeVoices = [];
    this.active = false;
    this.recordId = "amber";
    this.speedRatio = 1;
    this.audibleGate = 0;
  }

  start(recordId) {
    this.recordId = Object.hasOwn(RECORDS_MAP, recordId) ? recordId : "amber";
    if (this.active && this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.16);
      master.connect(ctx.destination);
      this.master = master;

      // 1. 温暖黑胶底噪与稀疏噼啪爆豆循环缓冲（3 秒）
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 3);
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      let seed = 419283;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < len; i++) {
        const white = rand() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        let sample = (b0 + b1 + b2) * 0.22;
        // 稀疏细腻的黑胶爆豆微脉冲
        const p = rand();
        if (p > 0.99935) {
          sample += (rand() > 0.5 ? 1 : -1) * (0.28 + rand() * 0.36);
        } else if (p < 0.0012) {
          sample += (rand() * 2 - 1) * 0.09;
        }
        data[i] = clamp(sample, -0.85, 0.85);
      }

      const crackleSrc = ctx.createBufferSource();
      crackleSrc.buffer = buf;
      crackleSrc.loop = true;

      const crackleFilter = ctx.createBiquadFilter();
      crackleFilter.type = "bandpass";
      crackleFilter.frequency.value = 1650;
      crackleFilter.Q.value = 0.7;

      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0.0001;

      crackleSrc.connect(crackleFilter);
      crackleFilter.connect(crackleGain);
      crackleGain.connect(master);
      crackleSrc.start();

      this.crackleSrc = crackleSrc;
      this.crackleFilter = crackleFilter;
      this.crackleGain = crackleGain;

      // 2. 温暖低通模拟和弦总线
      const chordFilter = ctx.createBiquadFilter();
      chordFilter.type = "lowpass";
      chordFilter.frequency.value = 880;
      chordFilter.Q.value = 0.8;

      const chordBus = ctx.createGain();
      chordBus.gain.value = 0.0001;

      chordFilter.connect(chordBus);
      chordBus.connect(master);

      this.chordFilter = chordFilter;
      this.chordBus = chordBus;
      this.active = true;
      this.chordStep = 0;
      this._triggerChord();
    } catch {
      this.stop();
    }
  }

  setRecord(recordId) {
    if (!Object.hasOwn(RECORDS_MAP, recordId)) return;
    if (this.recordId === recordId) return;
    this.recordId = recordId;
    this.chordStep = 0;
    if (this.active && this.audibleGate > 0.2) {
      this._triggerChord();
    }
  }

  triggerNeedleDrop() {
    if (!this.active || !this.ctx || !this.master) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(102, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.065);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // 忽略瞬时音频调度异常
    }
  }

  update(omega, armLift, baseOmega, scratching) {
    if (!this.active || !this.ctx || !this.crackleGain || !this.chordBus) return;
    const now = this.ctx.currentTime;
    const absOmega = Math.abs(omega);
    const ratio = absOmega / OMEGA_33;
    const pitchRatio = clamp(absOmega / Math.max(0.1, baseOmega), 0.25, 1.85);
    this.speedRatio = pitchRatio;

    const motionGate = clamp(absOmega / 0.85, 0, 1);
    const gate = armLift * motionGate;
    this.audibleGate = gate;

    // 调整底噪速率与音量（搓盘时增加轻微摩擦亮度）
    const targetRate = clamp(ratio, 0.18, 2.4);
    this.crackleSrc.playbackRate.setTargetAtTime(targetRate, now, 0.04);
    const crackleLevel = gate * (scratching ? 0.34 : 0.18);
    this.crackleGain.gain.setTargetAtTime(Math.max(0.0001, crackleLevel), now, 0.04);
    this.crackleFilter.frequency.setTargetAtTime(
      scratching ? 1200 + clamp(absOmega * 180, 0, 1400) : 1650 * clamp(ratio, 0.5, 1.4),
      now,
      0.05
    );

    // 调整和弦总线门限、温暖低通与实时变速弯音
    const chordLevel = gate * (scratching ? 0.24 : 0.42);
    this.chordBus.gain.setTargetAtTime(Math.max(0.0001, chordLevel), now, 0.05);
    this.chordFilter.frequency.setTargetAtTime(
      clamp(420 + pitchRatio * 560, 260, 1600),
      now,
      0.06
    );

    for (const v of this.activeVoices) {
      const targetFreq = clamp(v.baseFreq * pitchRatio, 45, 2200);
      v.osc.frequency.setTargetAtTime(targetFreq, now, 0.035);
    }
  }

  _triggerChord() {
    if (!this.active || !this.ctx || !this.chordFilter) return;
    if (this.chordTimer) {
      clearTimeout(this.chordTimer);
      this.chordTimer = 0;
    }

    const rec = Object.hasOwn(RECORDS_MAP, this.recordId) ? RECORDS_MAP[this.recordId] : RECORDS_LIST[0];
    const notes = rec.chords[this.chordStep % rec.chords.length];
    this.chordStep = (this.chordStep + 1) % rec.chords.length;

    const now = this.ctx.currentTime;
    const dur = rec.chordTempo;

    // 温和释放上一组未结束声部
    this._pruneVoices();

    if (this.audibleGate > 0.08) {
      for (let i = 0; i < notes.length; i++) {
        const freq = notes[i];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.detune.value = (i - 1.5) * 4.5;
        osc.frequency.setValueAtTime(clamp(freq * this.speedRatio, 45, 2200), now);

        const onset = now + i * 0.045;
        const peak = i === 0 ? 0.24 : 0.14;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, onset + 0.22);
        g.gain.exponentialRampToValueAtTime(peak * 0.45, onset + dur * 0.72);
        g.gain.exponentialRampToValueAtTime(0.0001, onset + dur + 0.45);

        osc.connect(g);
        g.connect(this.chordFilter);
        osc.start(onset);
        osc.stop(onset + dur + 0.5);

        const voice = { osc, g, baseFreq: freq, endAt: onset + dur + 0.5 };
        this.activeVoices.push(voice);
      }
    }

    const stepMs = clamp((dur * 1000) / Math.max(0.5, this.speedRatio), 950, 4200);
    this.chordTimer = setTimeout(() => {
      this.chordTimer = 0;
      if (this.active) this._triggerChord();
    }, stepMs);
  }

  _pruneVoices() {
    if (!this.ctx) {
      this.activeVoices = [];
      return;
    }
    const now = this.ctx.currentTime;
    this.activeVoices = this.activeVoices.filter((v) => v.endAt > now + 0.02);
  }

  stop() {
    this.active = false;
    if (this.chordTimer) {
      clearTimeout(this.chordTimer);
      this.chordTimer = 0;
    }
    for (const v of this.activeVoices) {
      try {
        v.osc.stop();
        v.osc.disconnect();
        v.g.disconnect();
      } catch {}
    }
    this.activeVoices = [];

    if (this.crackleSrc) {
      try {
        this.crackleSrc.stop();
        this.crackleSrc.disconnect();
      } catch {}
      this.crackleSrc = null;
    }
    if (this.crackleFilter) {
      try { this.crackleFilter.disconnect(); } catch {}
      this.crackleFilter = null;
    }
    if (this.crackleGain) {
      try { this.crackleGain.disconnect(); } catch {}
      this.crackleGain = null;
    }
    if (this.chordFilter) {
      try { this.chordFilter.disconnect(); } catch {}
      this.chordFilter = null;
    }
    if (this.chordBus) {
      try { this.chordBus.disconnect(); } catch {}
      this.chordBus = null;
    }
    if (this.master) {
      try { this.master.disconnect(); } catch {}
      this.master = null;
    }
    if (this.ctx) {
      const c = this.ctx;
      this.ctx = null;
      try { c.close().catch(() => {}); } catch {}
    }
  }
}

export class DpVinylTurntable extends HTMLElement {
  static observedAttributes = ["record", "rpm", "playing", "sound", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    // 核心物理与播放状态
    this._recordId = "amber";
    this._rpmId = "33";
    this._playing = false;
    this._soundOn = false;
    this._reducedMotion = false;

    this._angle = 0.42;
    this._omega = 0;
    this._armAngle = ARM_REST_DEG;
    this._armLift = 0; // 0=抬起, 1=落针
    this._progress = 0.08;
    this._wasDropped = false;

    // 交互状态
    this._scratching = false;
    this._scratchPtrId = null;
    this._lastPtrAngle = 0;
    this._scratchOmega = 0;
    this._armDragging = false;
    this._armPtrId = null;
    this._armDragMoved = false;

    // 生命周期与资源句柄
    this._built = false;
    this._ac = null;
    this._rafId = 0;
    this._lastTime = 0;
    this._swapTimer = 0;
    this._replayTimers = [];
    this._discCache = null;
    this._discCacheKey = "";
    this._audio = new VinylAudioEngine();
    this._mqReduced = null;
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }

    // 防止重挂重复绑定事件
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    this._ac = new AbortController();
    const { signal } = this._ac;

    this._mqReduced = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    if (this._mqReduced) {
      const onMq = () => {
        this._syncReducedState();
        this._renderFrame();
      };
      this._mqReduced.addEventListener("change", onMq, { signal });
    }

    this._bindEvents(signal);
    this._syncFromAttributes();
    this._syncReducedState();
    this._ensureDiscCache(true);
    this._syncUi();
    this._renderFrame();

    // 若重挂时仍处于播放或惯性滑行态，自动恢复 rAF 循环
    if (this._needsLoop()) {
      this._startLoop();
    }
  }

  disconnectedCallback() {
    if (this._ac) {
      this._ac.abort();
      this._ac = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._swapTimer) {
      clearTimeout(this._swapTimer);
      this._swapTimer = 0;
    }
    this._clearReplayTimers();

    // 取消进行中的拖拽与按键态
    this._scratching = false;
    this._scratchPtrId = null;
    this._armDragging = false;
    this._armPtrId = null;
    this._armDragMoved = false;
    this._lastTime = 0;

    // 彻底释放音频上下文与合成节点，并复位音频开关态防止重挂后按钮亮着却无声
    this._audio.stop();
    this._soundOn = false;
    const soundAttr = this.getAttribute("sound");
    if (soundAttr === "on" || soundAttr === "true") {
      this.setAttribute("sound", "off");
    }
    this._syncUi();
    this._mqReduced = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    if (name === "record") {
      this._applyRecord(newVal, false);
    } else if (name === "rpm") {
      this._applyRpm(newVal, false);
    } else if (name === "playing") {
      const next = newVal !== null && newVal !== "false";
      this._applyPlaying(next, false);
    } else if (name === "sound") {
      if (!this.isConnected) return;
      const next = newVal === "on" || newVal === "true";
      this._applySound(next, false);
    } else if (name === "reduced-motion") {
      this._syncReducedState();
      this._renderFrame();
    } else if (name === "theme") {
      this._ensureDiscCache(true);
      this._renderFrame();
    }
  }

  // ---- 公开方法 ----
  play() {
    this._applyPlaying(true, true);
  }

  pause() {
    this._applyPlaying(false, true);
  }

  togglePlay() {
    this._applyPlaying(!this._playing, true);
  }

  setRpm(val) {
    this._applyRpm(String(val), true);
  }

  setRecord(id) {
    this._applyRecord(String(id), true);
  }

  setSound(on) {
    this._applySound(Boolean(on), true);
  }

  replay() {
    this._clearReplayTimers();
    this._applyPlaying(false, false);
    this._omega = 0;
    this._armAngle = ARM_REST_DEG;
    this._armLift = 0;
    this._progress = 0.06;
    this._renderFrame();

    const schedule = (ms, fn) => {
      const tid = setTimeout(() => {
        this._replayTimers = this._replayTimers.filter((id) => id !== tid);
        fn();
      }, ms);
      this._replayTimers.push(tid);
    };

    schedule(260, () => this._applyPlaying(true, false));
    schedule(1400, () => this._applyRpm("45", false));
    schedule(2500, () => this._applyRecord("cobalt", false));
    schedule(3600, () => this._applyRpm("33", false));
  }

  // ---- DOM 构建 ----
  _build() {
    const sleevesHtml = RECORDS_LIST.map((rec) => `
      <button
        type="button"
        class="sleeve-btn"
        role="radio"
        aria-checked="false"
        data-record="${rec.id}"
        style="--_rec-dot: ${rec.labelBgA}"
      >
        <span class="sleeve-art-wrap" data-dp-clip-ok="1">
          <span class="sleeve-disc" aria-hidden="true"></span>
          <span class="sleeve-cover">${buildSleeveArtwork(rec)}</span>
        </span>
        <span class="sleeve-meta">
          <span class="sleeve-title">${rec.title}</span>
          <span class="sleeve-artist">${rec.colorName} · ${rec.catalog}</span>
        </span>
      </button>
    `).join("");

    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <section class="shell" aria-label="物理黑胶唱片机">
        <header class="head">
          <div class="track-meta">
            <span class="status-led" data-el="led" data-active="false" aria-hidden="true"></span>
            <div class="track-text">
              <div class="track-title" data-el="title">午夜灯塔 · Midnight Beacon</div>
              <div class="track-sub" data-el="sub">Tide &amp; Brass · 暖琥珀</div>
            </div>
          </div>
          <div class="rpm-readout" aria-label="实时转速">
            <span class="rpm-num" data-el="rpmNum">0.0</span>
            <span class="rpm-unit">RPM</span>
          </div>
        </header>

        <div class="plinth">
          <div class="deck-stage" data-el="stage">
            <div
              class="platter-slot"
              data-el="platter"
              tabindex="0"
              role="slider"
              aria-label="黑胶唱片转盘，按住可减速搓盘，左右方向键微调角度"
              aria-valuemin="0"
              aria-valuemax="360"
              aria-valuenow="24"
            >
              <canvas class="platter-canvas" data-el="canvas" width="496" height="496"></canvas>
            </div>
            <div class="scratch-badge" data-el="scratchBadge" data-visible="false">搓盘制动中</div>

            <svg class="deck-overlay" viewBox="0 0 ${STAGE_W} ${STAGE_H}" aria-hidden="false">
              <defs>
                <linearGradient id="dpMetalTube" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#8b929e"/>
                  <stop offset="35%" stop-color="#eef1f6"/>
                  <stop offset="72%" stop-color="#a6adb8"/>
                  <stop offset="100%" stop-color="#5d636e"/>
                </linearGradient>
                <radialGradient id="dpGimbalGrad" cx="38%" cy="32%" r="65%">
                  <stop offset="0%" stop-color="#eef1f6"/>
                  <stop offset="55%" stop-color="#9fa6b2"/>
                  <stop offset="100%" stop-color="#4e545f"/>
                </radialGradient>
                <radialGradient id="dpStrobeGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#ff9b42" stop-opacity="0.95"/>
                  <stop offset="45%" stop-color="#ff6b2b" stop-opacity="0.45"/>
                  <stop offset="100%" stop-color="#ff6b2b" stop-opacity="0"/>
                </radialGradient>
              </defs>

              <!-- 底座四角微螺丝 -->
              <g opacity="0.34" fill="currentColor">
                <circle cx="14" cy="14" r="2.2"/>
                <circle cx="426" cy="14" r="2.2"/>
                <circle cx="14" cy="272" r="2.2"/>
                <circle cx="426" cy="272" r="2.2"/>
              </g>

              <!-- 左下频闪测速灯座 -->
              <g transform="translate(34, 246)">
                <rect x="-10" y="-6" width="20" height="12" rx="4" fill="#2a2d34" stroke="rgba(255,255,255,0.16)" stroke-width="0.8"/>
                <circle class="strobe-glow" data-el="strobeGlow" data-on="false" cx="8" cy="-4" r="14" fill="url(#dpStrobeGlow)"/>
                <circle cx="5" cy="-1.5" r="2.3" fill="#ff943b"/>
              </g>

              <!-- 唱臂停靠支架（位于 alpha=0° 处） -->
              <g transform="translate(342, 186)">
                <circle cx="0" cy="0" r="6.5" fill="#2d3038" stroke="rgba(255,255,255,0.18)" stroke-width="0.9"/>
                <path d="M-5.5 -2 C-5.5 4.5, 5.5 4.5, 5.5 -2" fill="none" stroke="#9ea5b0" stroke-width="1.8" stroke-linecap="round"/>
              </g>

              <!-- 唱臂主轴底座（Gimbal） -->
              <g transform="translate(${ARM_PIVOT_X}, ${ARM_PIVOT_Y})">
                <circle cx="0" cy="0" r="32" fill="#22252b" opacity="0.22" transform="translate(2, 5)"/>
                <circle cx="0" cy="0" r="31" fill="#2a2d35" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
                <circle cx="0" cy="0" r="25" fill="url(#dpGimbalGrad)" stroke="rgba(0,0,0,0.28)" stroke-width="0.8"/>
                <circle cx="0" cy="0" r="16" fill="#252830" stroke="rgba(255,255,255,0.18)" stroke-width="0.9"/>
                <!-- 抗滑旋钮点缀 -->
                <circle cx="20" cy="14" r="5" fill="#3a3f4a" stroke="rgba(255,255,255,0.2)" stroke-width="0.8"/>
                <line x1="20" y1="10" x2="20" y2="14" stroke="#e5e8ef" stroke-width="1.2" stroke-linecap="round"/>
              </g>

              <!-- 唱臂动态旋转投影层 -->
              <g data-el="armShadow" transform="translate(${ARM_PIVOT_X}, ${ARM_PIVOT_Y}) rotate(0)" opacity="0.26">
                <g data-el="armShadowShift" transform="translate(6, 10)">
                  <rect x="-8" y="-32" width="16" height="20" rx="3" fill="#000"/>
                  <path d="M0 -12 L0 112 C0 132, -8 144, -14 156" fill="none" stroke="#000" stroke-width="6.5" stroke-linecap="round"/>
                  <rect x="-21" y="150" width="15" height="29" rx="3" transform="rotate(14 -14 162)" fill="#000"/>
                </g>
              </g>

              <!-- 唱臂主体（可点击/拖动落针选轨） -->
              <g
                class="arm-hit"
                data-el="armGroup"
                tabindex="0"
                role="button"
                aria-label="金属唱臂，点击落针播放或抬针停止，左右拖动可定位沟槽"
                transform="translate(${ARM_PIVOT_X}, ${ARM_PIVOT_Y}) rotate(0)"
              >
                <circle class="arm-focus-ring" cx="0" cy="0" r="35"/>
                <!-- 配重陀 -->
                <rect x="-8.5" y="-32" width="17" height="19" rx="3" fill="url(#dpMetalTube)" stroke="rgba(0,0,0,0.38)" stroke-width="0.8"/>
                <line x1="-8" y1="-25" x2="8" y2="-25" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>
                <line x1="-8" y1="-19" x2="8" y2="-19" stroke="rgba(0,0,0,0.32)" stroke-width="0.9"/>
                <!-- 金属管体（微 S 形） -->
                <path d="M0 -13 L0 112 C0 132, -8 144, -14 156" fill="none" stroke="#3c414b" stroke-width="6.4" stroke-linecap="round"/>
                <path d="M0 -13 L0 112 C0 132, -8 144, -14 156" fill="none" stroke="url(#dpMetalTube)" stroke-width="4.6" stroke-linecap="round"/>
                <!-- 枢轴锁帽 -->
                <circle cx="0" cy="0" r="8.5" fill="url(#dpGimbalGrad)" stroke="rgba(0,0,0,0.35)" stroke-width="0.8"/>
                <circle cx="0" cy="0" r="3" fill="#2c3038"/>
                <!-- 唱头壳与唱针 -->
                <g transform="translate(-14, 155) rotate(16)">
                  <!-- 抬臂手指拨杆 -->
                  <path d="M6 8 L15 11" stroke="#c8ced9" stroke-width="2" stroke-linecap="round"/>
                  <rect x="-6.5" y="0" width="13" height="25" rx="2.6" fill="#252830" stroke="rgba(255,255,255,0.2)" stroke-width="0.8"/>
                  <rect x="-4" y="4" width="8" height="10" rx="1.4" fill="#3a3f4b"/>
                  <!-- 唱头红壳与针尖微光 -->
                  <rect x="-3.5" y="16" width="7" height="9" rx="1.2" fill="#d94e34"/>
                  <circle data-el="stylusDot" cx="0" cy="24.5" r="1.6" fill="#ffe1c4"/>
                </g>
              </g>
            </svg>
          </div>
        </div>

        <div class="controls-bar">
          <div class="ctrl-left">
            <button
              type="button"
              class="ctrl-btn primary"
              data-el="playBtn"
              aria-pressed="false"
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true" data-el="playIcon">
                <path d="M3.2 2.2 L11.6 7 L3.2 11.8 Z"/>
              </svg>
              <span data-el="playText">落针播放</span>
            </button>

            <div class="rpm-switch" role="radiogroup" aria-label="转速档位">
              <button type="button" class="rpm-opt" role="radio" aria-checked="true" data-rpm="33">33⅓</button>
              <button type="button" class="rpm-opt" role="radio" aria-checked="false" data-rpm="45">45</button>
            </div>
          </div>

          <button
            type="button"
            class="ctrl-btn sound-btn"
            data-el="soundBtn"
            aria-pressed="false"
            data-audible="false"
            aria-label="切换合成黑胶暖音，默认静音"
          >
            <span class="eq-bars" aria-hidden="true">
              <span class="eq-bar"></span>
              <span class="eq-bar"></span>
              <span class="eq-bar"></span>
            </span>
            <span data-el="soundText">静音</span>
          </button>
        </div>

        <div class="sleeve-rack" role="radiogroup" aria-label="切换唱片封套" data-el="sleeveRack">
          ${sleevesHtml}
        </div>

        <div class="sr-only" aria-live="polite" data-el="live"></div>
      </section>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      led: q('[data-el="led"]'),
      title: q('[data-el="title"]'),
      sub: q('[data-el="sub"]'),
      rpmNum: q('[data-el="rpmNum"]'),
      stage: q('[data-el="stage"]'),
      platter: q('[data-el="platter"]'),
      canvas: q('[data-el="canvas"]'),
      scratchBadge: q('[data-el="scratchBadge"]'),
      strobeGlow: q('[data-el="strobeGlow"]'),
      armGroup: q('[data-el="armGroup"]'),
      armShadow: q('[data-el="armShadow"]'),
      armShadowShift: q('[data-el="armShadowShift"]'),
      playBtn: q('[data-el="playBtn"]'),
      playIcon: q('[data-el="playIcon"]'),
      playText: q('[data-el="playText"]'),
      soundBtn: q('[data-el="soundBtn"]'),
      soundText: q('[data-el="soundText"]'),
      sleeveRack: q('[data-el="sleeveRack"]'),
      live: q('[data-el="live"]'),
      rpmBtns: [...this.shadowRoot.querySelectorAll("[data-rpm]")],
      sleeveBtns: [...this.shadowRoot.querySelectorAll("[data-record]")],
    };
  }

  _bindEvents(signal) {
    const { playBtn, soundBtn, rpmBtns, sleeveBtns, platter, armGroup } = this._els;

    // 若音频上下文因自动播放策略被挂起，任一用户手势立即恢复
    const resumeIfSuspended = () => {
      if (this._soundOn && this._audio.ctx && this._audio.ctx.state === "suspended") {
        this._audio.ctx.resume().catch(() => {});
      }
    };
    this.shadowRoot.addEventListener("pointerdown", resumeIfSuspended, { signal, capture: true });
    this.shadowRoot.addEventListener("keydown", resumeIfSuspended, { signal, capture: true });

    playBtn.addEventListener("click", () => {
      this._applyPlaying(!this._playing, true);
    }, { signal });

    soundBtn.addEventListener("click", () => {
      const next = !this._soundOn;
      this._applySound(next, true);
      // 用户显式点开暖音时，若唱机处于待机状态，顺手落针播放以立即听到黑胶声音
      if (next && !this._playing) {
        this._applyPlaying(true, true);
      }
    }, { signal });

    for (const btn of rpmBtns) {
      btn.addEventListener("click", () => {
        this._applyRpm(btn.dataset.rpm, true);
      }, { signal });
    }

    for (const btn of sleeveBtns) {
      btn.addEventListener("click", () => {
        this._applyRecord(btn.dataset.record, true);
      }, { signal });

      btn.addEventListener("keydown", (e) => {
        const idx = RECORDS_LIST.findIndex((r) => r.id === this._recordId);
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = RECORDS_LIST[(idx + 1) % RECORDS_LIST.length];
          this._applyRecord(next.id, true);
          this._els.sleeveBtns[(idx + 1) % RECORDS_LIST.length]?.focus();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prev = RECORDS_LIST[(idx - 1 + RECORDS_LIST.length) % RECORDS_LIST.length];
          this._applyRecord(prev.id, true);
          this._els.sleeveBtns[(idx - 1 + RECORDS_LIST.length) % RECORDS_LIST.length]?.focus();
        }
      }, { signal });
    }

    // ---- 转盘按住减速与搓盘交互 ----
    const getPointerAngle = (clientX, clientY) => {
      const rect = platter.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      return Math.atan2(clientY - cy, clientX - cx);
    };

    platter.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      this._scratching = true;
      this._scratchPtrId = e.pointerId;
      this._lastPtrAngle = getPointerAngle(e.clientX, e.clientY);
      this._scratchOmega = 0;
      this._lastPtrTime = performance.now();
      platter.setAttribute("data-scratching", "true");
      this._els.scratchBadge.setAttribute("data-visible", "true");
      try { platter.setPointerCapture(e.pointerId); } catch {}
      this._startLoop();
    }, { signal });

    platter.addEventListener("pointermove", (e) => {
      if (!this._scratching || e.pointerId !== this._scratchPtrId) return;
      const now = performance.now();
      const dt = Math.max(0.004, (now - (this._lastPtrTime || now)) / 1000);
      const curAngle = getPointerAngle(e.clientX, e.clientY);
      const delta = wrapDeltaAngle(curAngle - this._lastPtrAngle);
      this._lastPtrAngle = curAngle;
      this._lastPtrTime = now;

      this._angle += delta;
      this._scratchOmega = clamp(delta / dt, -14, 14);
      this._omega = this._scratchOmega;
      this._renderFrame();
    }, { signal });

    const endScratch = (e) => {
      if (!this._scratching) return;
      if (e && this._scratchPtrId !== null && e.pointerId !== this._scratchPtrId) return;
      this._scratching = false;
      if (this._scratchPtrId !== null) {
        try { platter.releasePointerCapture(this._scratchPtrId); } catch {}
      }
      this._scratchPtrId = null;
      platter.setAttribute("data-scratching", "false");
      this._els.scratchBadge.setAttribute("data-visible", "false");
      // 松手后若在播放中，给一点自然皮带回弹初速感并交由马达扭矩拉回目标 RPM
      this._startLoop();
    };

    platter.addEventListener("pointerup", endScratch, { signal });
    platter.addEventListener("pointercancel", endScratch, { signal });

    platter.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        this._applyPlaying(!this._playing, true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this._angle += 0.28;
        this._omega = 4.2;
        this._renderFrame();
        this._startLoop();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this._angle -= 0.28;
        this._omega = -3.8;
        this._renderFrame();
        this._startLoop();
      }
    }, { signal });

    // ---- 唱臂点击落针/抬针与拖拽选轨 ----
    const getArmAngleFromPointer = (clientX, clientY) => {
      const rect = this._els.stage.getBoundingClientRect();
      const px = rect.left + (ARM_PIVOT_X / STAGE_W) * rect.width;
      const py = rect.top + (ARM_PIVOT_Y / STAGE_H) * rect.height;
      const dx = clientX - px;
      const dy = clientY - py;
      // 0° 指向正下方 (+y)，顺时针向转盘为正角
      const rad = Math.atan2(-dx, dy);
      return clamp((rad * 180) / Math.PI, -2, ARM_INNER_DEG + 1);
    };

    armGroup.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      this._armDragging = true;
      this._armPtrId = e.pointerId;
      this._armDragMoved = false;
      this._armDownX = e.clientX;
      this._armDownY = e.clientY;
      try { armGroup.setPointerCapture(e.pointerId); } catch {}
      this._startLoop();
    }, { signal });

    armGroup.addEventListener("pointermove", (e) => {
      if (!this._armDragging || e.pointerId !== this._armPtrId) return;
      if (Math.hypot(e.clientX - this._armDownX, e.clientY - this._armDownY) > 5) {
        this._armDragMoved = true;
      }
      if (!this._armDragMoved) return;
      const deg = getArmAngleFromPointer(e.clientX, e.clientY);
      this._armAngle = deg;
      this._armLift = 0.2;
      if (deg >= ARM_OUTER_DEG - 4) {
        this._progress = clamp((deg - ARM_OUTER_DEG) / (ARM_INNER_DEG - ARM_OUTER_DEG), 0, 1);
      }
      this._renderFrame();
    }, { signal });

    const endArmDrag = (e) => {
      if (!this._armDragging) return;
      if (e && this._armPtrId !== null && e.pointerId !== this._armPtrId) return;
      const wasDrag = this._armDragMoved;
      this._armDragging = false;
      if (this._armPtrId !== null) {
        try { armGroup.releasePointerCapture(this._armPtrId); } catch {}
      }
      this._armPtrId = null;
      this._armDragMoved = false;

      if (!wasDrag) {
        this._applyPlaying(!this._playing, true);
      } else if (this._armAngle >= 24) {
        this._progress = clamp((this._armAngle - ARM_OUTER_DEG) / (ARM_INNER_DEG - ARM_OUTER_DEG), 0, 1);
        this._applyPlaying(true, true);
      } else {
        this._applyPlaying(false, true);
      }
    };

    armGroup.addEventListener("pointerup", endArmDrag, { signal });
    armGroup.addEventListener("pointercancel", endArmDrag, { signal });

    armGroup.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        this._applyPlaying(!this._playing, true);
      }
    }, { signal });
  }

  _syncFromAttributes() {
    const rec = this.getAttribute("record");
    this._recordId = rec && Object.hasOwn(RECORDS_MAP, rec) ? rec : "amber";

    const rpm = this.getAttribute("rpm");
    this._rpmId = rpm && Object.hasOwn(RPM_MAP, rpm) ? rpm : "33";

    const playingAttr = this.getAttribute("playing");
    this._playing = playingAttr !== null && playingAttr !== "false";

    if (this._playing) {
      const cfg = RPM_MAP[this._rpmId];
      this._omega = cfg.omega;
      this._armAngle = ARM_OUTER_DEG + this._progress * (ARM_INNER_DEG - ARM_OUTER_DEG);
      this._armLift = 1;
      this._wasDropped = true;
    } else {
      this._omega = 0;
      this._armAngle = ARM_REST_DEG;
      this._armLift = 0;
      this._wasDropped = false;
    }

    const soundAttr = this.getAttribute("sound");
    if ((soundAttr === "on" || soundAttr === "true") && !this._audio.active) {
      // 首次挂载或断链重挂时不自动发声，复位为静音避免按钮高亮却无声
      this._soundOn = false;
      this.setAttribute("sound", "off");
    } else {
      this._soundOn = (soundAttr === "on" || soundAttr === "true") && this._audio.active;
    }
  }

  _syncReducedState() {
    this._reducedMotion = this.hasAttribute("reduced-motion") || Boolean(this._mqReduced?.matches);
  }

  _applyPlaying(next, emit) {
    const playing = Boolean(next);
    this._playing = playing;
    if (playing) {
      if (!this.hasAttribute("playing")) this.setAttribute("playing", "");
    } else {
      if (this.hasAttribute("playing")) this.removeAttribute("playing");
    }

    if (this._reducedMotion) {
      const cfg = RPM_MAP[this._rpmId];
      this._omega = playing ? cfg.omega : 0;
      this._armAngle = playing
        ? ARM_OUTER_DEG + this._progress * (ARM_INNER_DEG - ARM_OUTER_DEG)
        : ARM_REST_DEG;
      this._armLift = playing ? 1 : 0;
      this._wasDropped = playing;
      if (this._soundOn) {
        this._audio.update(this._omega, this._armLift, cfg.omega, false);
      }
    }

    this._syncUi();
    this._renderFrame();
    if (this._needsLoop()) this._startLoop();

    if (emit) {
      const rec = RECORDS_MAP[this._recordId];
      this._announce(playing ? `开始播放《${rec.title}》，${RPM_MAP[this._rpmId].label} 转` : "唱臂抬起归位，转盘已暂停");
      this.dispatchEvent(new CustomEvent("dp-play", {
        bubbles: true,
        composed: true,
        detail: { playing: this._playing, rpm: this._rpmId, record: this._recordId },
      }));
    }
  }

  _applyRpm(raw, emit) {
    const id = Object.hasOwn(RPM_MAP, raw) ? raw : "33";
    if (this._rpmId === id && !emit) return;
    this._rpmId = id;
    if (this.getAttribute("rpm") !== id) this.setAttribute("rpm", id);

    if (this._reducedMotion && this._playing) {
      this._omega = RPM_MAP[id].omega;
    }

    this._syncUi();
    this._ensureDiscCache(true);
    this._renderFrame();
    if (this._needsLoop()) this._startLoop();

    if (emit) {
      this._announce(`已切换至 ${RPM_MAP[id].label} RPM`);
      this.dispatchEvent(new CustomEvent("dp-rpm", {
        bubbles: true,
        composed: true,
        detail: { rpm: id },
      }));
    }
  }

  _applyRecord(raw, emit) {
    const id = Object.hasOwn(RECORDS_MAP, raw) ? raw : "amber";
    if (this._recordId === id && !emit) return;
    this._recordId = id;
    this._progress = 0.06;
    if (this.getAttribute("record") !== id) this.setAttribute("record", id);

    if (this._swapTimer) {
      clearTimeout(this._swapTimer);
      this._swapTimer = 0;
    }

    if (!this._reducedMotion && this._els?.platter) {
      this._els.platter.setAttribute("data-swapping", "true");
      this._swapTimer = setTimeout(() => {
        this._swapTimer = 0;
        this._els?.platter?.setAttribute("data-swapping", "false");
      }, 170);
    }

    this._ensureDiscCache(true);
    this._syncUi();
    this._renderFrame();
    this._audio.setRecord(id);
    if (this._needsLoop()) this._startLoop();

    if (emit) {
      const rec = RECORDS_MAP[id];
      this._announce(`已换片：《${rec.title}》${rec.colorName}`);
      this.dispatchEvent(new CustomEvent("dp-record", {
        bubbles: true,
        composed: true,
        detail: { record: id, title: rec.title, artist: rec.artist },
      }));
    }
  }

  _applySound(on, emit) {
    let next = Boolean(on);
    if (next) {
      this._audio.start(this._recordId);
      if (this._audio.active) {
        const cfg = RPM_MAP[this._rpmId];
        this._audio.update(this._omega, this._armLift, cfg.omega, this._scratching);
      } else {
        next = false;
      }
    } else {
      this._audio.stop();
    }

    this._soundOn = next;
    const expectedAttr = next ? "on" : "off";
    if (this.getAttribute("sound") !== expectedAttr) {
      this.setAttribute("sound", expectedAttr);
    }

    this._syncUi();
    if (emit) {
      this._announce(next ? "已开启合成黑胶暖音" : "已静音");
      this.dispatchEvent(new CustomEvent("dp-sound", {
        bubbles: true,
        composed: true,
        detail: { sound: next },
      }));
    }
  }

  _syncUi() {
    if (!this._els) return;
    const rec = RECORDS_MAP[this._recordId];
    const rpmCfg = RPM_MAP[this._rpmId];

    this._els.title.textContent = `${rec.title} · ${rec.enTitle}`;
    this._els.sub.textContent = `${rec.artist} · ${rec.colorName} · ${rec.catalog}`;
    this._els.led.setAttribute("data-active", String(this._playing));
    this._els.strobeGlow.setAttribute("data-on", String(this._playing || Math.abs(this._omega) > 0.3));

    this._els.playBtn.setAttribute("aria-pressed", String(this._playing));
    this._els.playText.textContent = this._playing ? "抬针暂停" : "落针播放";
    this._els.playIcon.innerHTML = this._playing
      ? '<rect x="2.6" y="2.2" width="3.2" height="9.6" rx="0.9"/><rect x="8.2" y="2.2" width="3.2" height="9.6" rx="0.9"/>'
      : '<path d="M3.2 2.2 L11.6 7 L3.2 11.8 Z"/>';

    this._els.soundBtn.setAttribute("aria-pressed", String(this._soundOn));
    this._els.soundBtn.setAttribute("data-audible", String(this._soundOn && this._playing));
    this._els.soundText.textContent = this._soundOn ? "暖音" : "静音";

    for (const btn of this._els.rpmBtns) {
      btn.setAttribute("aria-checked", String(btn.dataset.rpm === rpmCfg.id));
    }

    for (const btn of this._els.sleeveBtns) {
      btn.setAttribute("aria-checked", String(btn.dataset.record === rec.id));
    }

    const displayRpm = Math.abs(this._omega) * (60 / (Math.PI * 2));
    this._els.rpmNum.textContent = displayRpm.toFixed(1);
  }

  _announce(text) {
    if (this._els?.live) {
      this._els.live.textContent = "";
      this._els.live.textContent = text;
    }
  }

  _clearReplayTimers() {
    for (const id of this._replayTimers) clearTimeout(id);
    this._replayTimers = [];
  }

  _needsLoop() {
    if (this._reducedMotion) return false;
    if (this._playing || this._scratching || this._armDragging) return true;
    if (Math.abs(this._omega) > 0.006) return true;
    if (Math.abs(this._armAngle - ARM_REST_DEG) > 0.08) return true;
    if (this._armLift > 0.01) return true;
    return false;
  }

  _startLoop() {
    if (this._rafId || this._reducedMotion) return;
    this._lastTime = performance.now();
    const tick = (now) => {
      this._rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;
      this._stepPhysics(dt);
      this._renderFrame();
      if (this._needsLoop()) {
        this._rafId = requestAnimationFrame(tick);
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _stepPhysics(dt) {
    const rpmCfg = RPM_MAP[this._rpmId];
    const targetOmega = this._playing ? rpmCfg.omega : 0;

    // 1. 转盘角速度惯性物理（启停加速 / 断电滑行 / 搓盘制动）
    if (this._scratching) {
      // 手指静止按住转盘时，迅速施加摩擦衰减至 0（刹停感）
      this._scratchOmega *= Math.exp(-16 * dt);
      this._omega = this._scratchOmega;
      if (Math.abs(this._omega) < 0.02) this._omega = 0;
    } else if (this._playing) {
      // 马达驱动力矩，从任意初速平滑拉向目标 RPM
      const accel = 1 - Math.exp(-3.1 * dt);
      this._omega += (targetOmega - this._omega) * accel;
    } else {
      // 断电自由滑行摩擦阻尼
      this._omega *= Math.exp(-1.9 * dt);
      if (Math.abs(this._omega) < 0.012) this._omega = 0;
    }

    if (!this._scratching) {
      this._angle += this._omega * dt;
    }

    // 2. 唱臂旋转与落针阻尼
    if (!this._armDragging) {
      const armTarget = this._playing
        ? ARM_OUTER_DEG + this._progress * (ARM_INNER_DEG - ARM_OUTER_DEG)
        : ARM_REST_DEG;

      // 暂停时先抬针再归位，播放时先旋入沟槽上方再轻柔落针
      if (!this._playing) {
        this._armLift += (0 - this._armLift) * (1 - Math.exp(-15 * dt));
        if (this._armLift < 0.35) {
          this._armAngle += (armTarget - this._armAngle) * (1 - Math.exp(-6.8 * dt));
        }
        this._wasDropped = false;
      } else {
        this._armAngle += (armTarget - this._armAngle) * (1 - Math.exp(-7.2 * dt));
        const inGroove = Math.abs(this._armAngle - armTarget) < 2.2;
        const liftTarget = inGroove ? 1 : 0;
        this._armLift += (liftTarget - this._armLift) * (1 - Math.exp(-12 * dt));

        if (!this._wasDropped && this._armLift > 0.85) {
          this._wasDropped = true;
          if (this._soundOn) this._audio.triggerNeedleDrop();
        }

        // 随实际角速度缓慢向内圈走针
        if (this._armLift > 0.7 && this._omega > 0.2) {
          this._progress += (this._omega / OMEGA_33) * 0.0045 * dt;
          if (this._progress >= 1) this._progress = 0.05;
        }
      }
    }

    // 3. 同步实时转速读数与音频调制
    const displayRpm = Math.abs(this._omega) * (60 / (Math.PI * 2));
    this._els.rpmNum.textContent = displayRpm.toFixed(1);
    this._els.strobeGlow.setAttribute("data-on", String(this._playing || Math.abs(this._omega) > 0.3));
    this._els.soundBtn.setAttribute("data-audible", String(this._soundOn && this._armLift > 0.4 && Math.abs(this._omega) > 0.2));

    if (this._soundOn) {
      this._audio.update(this._omega, this._armLift, rpmCfg.omega, this._scratching);
    }
  }

  // ---- 高清离屏黑胶盘纹理缓存 ----
  _ensureDiscCache(force = false) {
    const key = `${this._recordId}|${this._rpmId}|${this.getAttribute("theme") || "light"}`;
    if (!force && this._discCache && this._discCacheKey === key) return;
    if (typeof document === "undefined") return;

    const size = 496;
    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 4;
    const rec = RECORDS_MAP[this._recordId];
    const rpmCfg = RPM_MAP[this._rpmId];

    const off = this._discCache || document.createElement("canvas");
    off.width = size;
    off.height = size;
    const ctx = off.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);

    // 1. 金属切边外盘（含频闪测速点阵带）
    const rimGrad = ctx.createRadialGradient(cx, cy, R * 0.90, cx, cy, R);
    rimGrad.addColorStop(0, "#1d2026");
    rimGrad.addColorStop(0.55, "#424854");
    rimGrad.addColorStop(0.86, "#8c93a0");
    rimGrad.addColorStop(1, "#333842");
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // 72 颗双排精密频闪测速点（Strobe Dots）
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.fillStyle = i % 2 === 0 ? "rgba(235, 240, 248, 0.86)" : "rgba(210, 216, 226, 0.62)";
      ctx.beginPath();
      ctx.arc(cos * (R - 4.5), sin * (R - 4.5), i % 2 === 0 ? 1.85 : 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. 黑胶盘本体（深黑带轻微唱片染色微光）
    const vinylR = R * 0.935;
    const vinylGrad = ctx.createRadialGradient(cx, cy, vinylR * 0.28, cx, cy, vinylR);
    vinylGrad.addColorStop(0, "#101114");
    vinylGrad.addColorStop(0.65, "#14161a");
    vinylGrad.addColorStop(1, "#0b0c0e");
    ctx.beginPath();
    ctx.arc(cx, cy, vinylR, 0, Math.PI * 2);
    ctx.fillStyle = vinylGrad;
    ctx.fill();

    // 极细微唱片配色折射染色
    ctx.beginPath();
    ctx.arc(cx, cy, vinylR, 0, Math.PI * 2);
    ctx.fillStyle = rec.vinylTint;
    ctx.fill();

    // 3. 108 道精密同心微沟槽 + 3 段曲目间隔宽环
    const innerR = vinylR * 0.405;
    const outerR = vinylR * 0.965;
    const trackGapA = innerR + (outerR - innerR) * 0.34;
    const trackGapB = innerR + (outerR - innerR) * 0.68;

    for (let r = innerR; r <= outerR; r += 1.28) {
      const nearGapA = Math.abs(r - trackGapA) < 2.2;
      const nearGapB = Math.abs(r - trackGapB) < 2.2;
      if (nearGapA || nearGapB) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.095)";
        ctx.lineWidth = 0.7;
      } else {
        const wave = 0.032 + 0.028 * Math.sin(r * 0.85) + 0.016 * Math.cos(r * 2.1);
        ctx.strokeStyle = `rgba(255, 255, 255, ${wave.toFixed(3)})`;
        ctx.lineWidth = 0.65;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 沟槽外缘倒角亮线
    ctx.beginPath();
    ctx.arc(cx, cy, vinylR - 1, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 内圈走针收尾反光区（Dead Wax）
    ctx.beginPath();
    ctx.arc(cx, cy, innerR - 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // 4. 中心印刷唱片标签（原创配色与图形）
    const labelR = vinylR * 0.365;
    const lblGrad = ctx.createLinearGradient(cx - labelR, cy - labelR, cx + labelR, cy + labelR);
    lblGrad.addColorStop(0, rec.labelBgA);
    lblGrad.addColorStop(1, rec.labelBgB);

    ctx.beginPath();
    ctx.arc(cx, cy, labelR, 0, Math.PI * 2);
    ctx.fillStyle = lblGrad;
    ctx.fill();

    // 标签纸质压痕同心环
    ctx.beginPath();
    ctx.arc(cx, cy, labelR - 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = rec.labelRing;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, labelR * 0.44, 0, Math.PI * 2);
    ctx.strokeStyle = rec.labelRing;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 唱片专属几何微标（用于一眼观察旋转角速度）
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = rec.labelRing;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, -labelR * 0.62, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.fillRect(-labelR * 0.52, -1.2, labelR * 1.04, 2.4);
    ctx.restore();

    // 标签印刷文字
    ctx.save();
    ctx.fillStyle = rec.labelText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 13px Inter, -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(rec.title, cx, cy - 22);

    ctx.globalAlpha = 0.82;
    ctx.font = '600 9.5px Inter, -apple-system, sans-serif';
    ctx.fillText(`SIDE A · ${rec.catalog}`, cx, cy + 25);

    ctx.globalAlpha = 0.72;
    ctx.font = '600 8.5px Inter, -apple-system, sans-serif';
    ctx.fillText(`${rpmCfg.label} RPM · STEREO`, cx, cy + 39);
    ctx.restore();

    this._discCache = off;
    this._discCacheKey = key;
  }

  // ---- 单帧绘制（离屏高速旋转 + 静止各向异性高光 + 唱臂同步） ----
  _renderFrame() {
    if (!this._els) return;
    this._ensureDiscCache(false);

    const canvas = this._els.canvas;
    const ctx = canvas.getContext("2d");
    if (ctx && this._discCache) {
      const size = canvas.width;
      const cx = size / 2;
      const cy = size / 2;
      const R = size / 2 - 4;
      const rec = RECORDS_MAP[this._recordId];

      ctx.clearRect(0, 0, size, size);

      // 1. 旋转绘入预渲染唱片盘面
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this._angle);
      ctx.drawImage(this._discCache, -cx, -cy, size, size);
      ctx.restore();

      // 2. 静止空间各向异性蝴蝶高光（随搓盘有极微妙的 3° 晃动反馈）
      const wobble = clamp(this._omega * 0.008, -0.06, 0.06);
      const vinylR = R * 0.935;
      const labelR = vinylR * 0.368;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.68 + wobble);
      ctx.beginPath();
      ctx.arc(0, 0, vinylR, 0, Math.PI * 2);
      ctx.arc(0, 0, labelR, 0, Math.PI * 2, true);
      ctx.clip("evenodd");

      // 双对称高光扇区（左上与右下，模拟黑胶沟槽的物理各向异性反射）
      for (const dir of [0, Math.PI]) {
        ctx.save();
        ctx.rotate(dir);
        const coneGrad = ctx.createLinearGradient(0, -vinylR * 0.55, 0, vinylR * 0.55);
        coneGrad.addColorStop(0, "rgba(255,255,255,0)");
        coneGrad.addColorStop(0.36, rec.sheenB);
        coneGrad.addColorStop(0.5, rec.sheenA);
        coneGrad.addColorStop(0.64, rec.sheenB);
        coneGrad.addColorStop(1, "rgba(255,255,255,0)");

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, vinylR, -0.34, 0.34);
        ctx.closePath();
        ctx.fillStyle = coneGrad;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 3. 中心精车铬合金转轴（Spindle）
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
      ctx.fillStyle = "#191b20";
      ctx.fill();

      const spGrad = ctx.createRadialGradient(cx - 2.5, cy - 2.5, 1, cx, cy, 7.5);
      spGrad.addColorStop(0, "#ffffff");
      spGrad.addColorStop(0.45, "#b7bec9");
      spGrad.addColorStop(1, "#4e5460");
      ctx.beginPath();
      ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
      ctx.fillStyle = spGrad;
      ctx.fill();
      ctx.restore();
    }

    // 同步 SVG 唱臂旋转角度与落针阴影深浅
    const deg = this._armAngle.toFixed(2);
    const armTransform = `translate(${ARM_PIVOT_X}, ${ARM_PIVOT_Y}) rotate(${deg})`;
    this._els.armGroup.setAttribute("transform", armTransform);
    this._els.armShadow.setAttribute("transform", armTransform);

    const sx = (7.2 - this._armLift * 4.8).toFixed(1);
    const sy = (11.5 - this._armLift * 7.2).toFixed(1);
    this._els.armShadowShift.setAttribute("transform", `translate(${sx}, ${sy})`);
    this._els.armShadow.setAttribute("opacity", (0.20 + this._armLift * 0.14).toFixed(2));

    // 更新无障碍滑块读数（角度 0..360）
    const normDeg = Math.round(((this._angle * 180) / Math.PI) % 360 + 360) % 360;
    this._els.platter.setAttribute("aria-valuenow", String(normDeg));
  }
}

if (!customElements.get("dp-vinyl-turntable")) {
  customElements.define("dp-vinyl-turntable", DpVinylTurntable);
}
