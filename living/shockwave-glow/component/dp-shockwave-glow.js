/**
 * <dp-shockwave-glow> — 点击或按空格触发的冲击波光环、棱镜色散与边界折射余辉
 *
 * 光学公式、四环高斯色带、统一透镜形变、1px 描边亮缘与 60px 边界倒角折射思路
 * 参考 Vibe Design Tips #013 (https://vibedesign.tips/013-shockwave-glow/, @Kubai087)；
 * 全部 WebGL2 着色器、离屏双层捕获、2D 回退渲染、交互画布与控制条由本库原创编写，零外部依赖。
 */

const PALETTES = {
  aurora: {
    label: "极光",
    swatch: "linear-gradient(135deg, #508cff 0%, #a06eff 40%, #ff6eb4 75%, #ffbe8c 100%)",
    dark: [
      [80, 140, 255],
      [160, 110, 255],
      [255, 110, 180],
      [255, 190, 140],
    ],
    light: [
      [110, 150, 255],
      [180, 130, 255],
      [255, 130, 190],
      [255, 180, 120],
    ],
  },
  halo: {
    label: "日晕",
    swatch: "linear-gradient(135deg, #ff8c32 0%, #ffb43c 45%, #f5c850 78%, #ffe8a8 100%)",
    dark: [
      [255, 150, 60],
      [255, 190, 70],
      [255, 225, 120],
      [255, 245, 210],
    ],
    light: [
      [255, 140, 50],
      [255, 175, 60],
      [245, 200, 80],
      [255, 225, 150],
    ],
  },
  frost: {
    label: "霜青",
    swatch: "linear-gradient(135deg, #28be96 0%, #32aad2 45%, #8cd25a 78%, #c6f4e4 100%)",
    dark: [
      [80, 220, 175],
      [70, 195, 225],
      [180, 240, 150],
      [235, 255, 245],
    ],
    light: [
      [40, 190, 150],
      [50, 170, 210],
      [140, 210, 90],
      [180, 235, 215],
    ],
  },
  spark: {
    label: "紫金",
    swatch: "linear-gradient(135deg, #825ff0 0%, #b97df5 45%, #f5b950 78%, #fae08c 100%)",
    dark: [
      [140, 100, 255],
      [200, 130, 255],
      [255, 200, 110],
      [255, 235, 170],
    ],
    light: [
      [130, 95, 240],
      [185, 125, 245],
      [245, 185, 80],
      [250, 215, 120],
    ],
  },
};
const PALETTE_KEYS = Object.keys(PALETTES);

const SPECIMENS = [
  { tag: "01", title: "波前曲率", metric: "1 − 2⁻⁹ᵗ", desc: "起势凌厉、远端舒缓收束" },
  { tag: "02", title: "棱镜色散", metric: "R / G / B", desc: "红蓝按偏移微距分束，正文保持锐利" },
  { tag: "03", title: "描边余辉", metric: "1px 线框", desc: "波峰掠过仅点亮边框与细分隔线" },
  { tag: "04", title: "边界倒角", metric: "60px 折射", desc: "贴近左右底边时向内拉伸并泛起亮缘" },
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_page;
uniform sampler2D u_lines;
uniform vec2 u_res;
uniform vec2 u_center;
uniform float u_radius;
uniform float u_width;
uniform float u_strength;
uniform float u_dispersion;
uniform float u_dark;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

vec4 evalRing(float dist) {
  float x = (dist - u_radius) / max(12.0, u_width);
  float w0 = exp(-pow((x + 1.5) / 0.8, 2.0));
  float w1 = exp(-pow((x + 0.5) / 0.8, 2.0));
  float w2 = exp(-pow((x - 0.5) / 0.8, 2.0));
  float w3 = exp(-pow((x - 1.5) / 0.8, 2.0));
  float wsum = max(0.0001, w0 + w1 + w2 + w3);
  vec3 col = (u_c0 * w0 + u_c1 * w1 + u_c2 * w2 + u_c3 * w3) / wsum;
  float alpha = u_strength * exp(-1.1 * pow(x * 0.5, 2.0));
  return vec4(col, alpha);
}

void main() {
  // 屏幕坐标（原点在左上角，与 DOM 一致）
  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
  vec2 delta = px - u_center;
  float dist = length(delta);
  vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0, -1.0);

  float x = (dist - u_radius) / max(12.0, u_width);
  vec4 ring = evalRing(dist);

  // 1. 统一透镜弯曲（单透镜而非水波多圈），靠边 56px 平滑归零
  float dLeft = px.x;
  float dRight = u_res.x - px.x;
  float dTop = px.y;
  float dBottom = u_res.y - px.y;
  float dAny = min(min(dLeft, dRight), min(dTop, dBottom));
  float edgeDamp = smoothstep(0.0, 56.0, dAny);

  float z = x * 0.75;
  float bendPx = (6.5 + 3.5 * u_dispersion) * u_strength * edgeDamp;
  float push = bendPx * 2.33 * z * exp(-z * z);

  // 2. 边界玻璃倒角折射（仅作用于左右与底边，不触及顶栏下沿）
  vec2 bevelPush = vec2(0.0);
  float rimGlow = 0.0;
  float edgeAlpha = ring.a;

  if (dLeft < 60.0) {
    float f = 1.0 - dLeft / 60.0;
    bevelPush.x += 22.0 * f * f * edgeAlpha;
    rimGlow = max(rimGlow, exp(-dLeft / 7.0) * edgeAlpha);
  }
  if (dRight < 60.0) {
    float f = 1.0 - dRight / 60.0;
    bevelPush.x -= 22.0 * f * f * edgeAlpha;
    rimGlow = max(rimGlow, exp(-dRight / 7.0) * edgeAlpha);
  }
  if (dBottom < 60.0) {
    float f = 1.0 - dBottom / 60.0;
    bevelPush.y -= 22.0 * f * f * edgeAlpha;
    rimGlow = max(rimGlow, exp(-dBottom / 7.0) * edgeAlpha);
  }

  vec2 totalOffset = -dir * push + bevelPush;
  float split = 0.16 * u_dispersion;

  vec2 uvG = clamp((px + totalOffset) / u_res, vec2(0.001), vec2(0.999));
  vec2 uvR = clamp((px + totalOffset * (1.0 + split)) / u_res, vec2(0.001), vec2(0.999));
  vec2 uvB = clamp((px + totalOffset * (1.0 - split)) / u_res, vec2(0.001), vec2(0.999));

  // WebGL 纹理 Y 轴翻转
  vec2 tR = vec2(uvR.x, 1.0 - uvR.y);
  vec2 tG = vec2(uvG.x, 1.0 - uvG.y);
  vec2 tB = vec2(uvB.x, 1.0 - uvB.y);

  vec3 pageCol = vec3(
    texture(u_page, tR).r,
    texture(u_page, tG).g,
    texture(u_page, tB).b
  );

  // 3. 光环混合（浅色着色 / 深色滤色加光）
  vec3 color;
  if (u_dark > 0.5) {
    vec3 glowAdd = ring.rgb * ring.a * 0.46;
    color = 1.0 - (1.0 - pageCol) * (1.0 - clamp(glowAdd, 0.0, 0.95));
  } else {
    float a = ring.a * 0.28;
    color = mix(pageCol, ring.rgb, a) + ring.rgb * a * 0.22;
  }

  // 4. 1px 描边与分隔线点亮（在弯曲后的坐标采样线框图）
  float lineMask = texture(u_lines, tG).r;
  float glintWeight = u_strength * exp(-1.4 * pow(x * 0.5, 2.0)) * (u_dark > 0.5 ? 0.28 : 0.44);
  vec3 glintCol = mix(ring.rgb, vec3(1.0), 0.22);
  color = mix(color, glintCol, clamp(lineMask * glintWeight, 0.0, 0.92));

  // 5. 边界玻璃亮缘余辉
  vec3 rimCol = mix(ring.rgb, vec3(1.0), 0.45);
  float rimK = clamp(rimGlow * (u_dark > 0.5 ? 0.72 : 0.58), 0.0, 0.92);
  color = mix(color, rimCol, rimK);

  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

const STYLES = `
:host {
  display: block;
  width: 100%;
  max-width: 720px;
  min-width: 0;
  --sw-surface: var(--dp-surface, #ffffff);
  --sw-subtle: var(--dp-surface-subtle, #f4f4f2);
  --sw-ink: var(--dp-ink, #17181a);
  --sw-muted: var(--dp-muted, #6f7074);
  --sw-accent: var(--dp-accent, #2558e8);
  --sw-line: var(--dp-line, rgba(23, 24, 26, 0.12));
  --sw-radius: var(--dp-radius, 18px);
  --sw-font: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  --sw-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--sw-font);
  color: var(--sw-ink);
}
:host([theme="dark"]) {
  --sw-surface: var(--dp-surface, #1a1b20);
  --sw-subtle: var(--dp-surface-subtle, #24262d);
  --sw-ink: var(--dp-ink, #f2f2f0);
  --sw-muted: var(--dp-muted, #92959f);
  --sw-accent: var(--dp-accent, #6c99ff);
  --sw-line: var(--dp-line, rgba(255, 255, 255, 0.12));
}
*, *::before, *::after { box-sizing: border-box; }

.shell {
  width: 100%;
  background: var(--sw-surface);
  border: 1px solid var(--sw-line);
  border-radius: var(--sw-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.toolbar {
  position: relative;
  z-index: 3;
  min-height: 46px;
  padding: 8px 14px;
  background: var(--sw-surface);
  border-bottom: 1px solid var(--sw-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.tb-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--sw-accent);
  flex: none;
}
.tb-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--sw-ink);
  white-space: nowrap;
}
.tb-origin {
  font-size: 11px;
  color: var(--sw-muted);
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--sw-subtle);
  border: 1px solid var(--sw-line);
  white-space: nowrap;
}
.tb-btn {
  appearance: none;
  border: 1px solid var(--sw-accent);
  background: var(--sw-accent);
  color: #ffffff;
  font: 500 12px/1 var(--sw-font);
  padding: 7px 11px;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  transition: opacity 140ms var(--sw-ease), transform 110ms var(--sw-ease);
}
.tb-btn:active { transform: scale(0.96); }
.tb-btn:focus-visible { outline: 2px solid var(--sw-accent); outline-offset: 2px; }
.kbd {
  font-family: ui-monospace, "Geist Mono", monospace;
  font-size: 10px;
  padding: 2px 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.22);
  color: inherit;
}

.viewport {
  position: relative;
  isolation: isolate;
  width: 100%;
  min-height: 316px;
  padding: 18px 16px 20px;
  background: var(--sw-surface);
  overflow: hidden;
  cursor: crosshair;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  user-select: none;
}
.viewport:focus-visible {
  outline: 2px solid var(--sw-accent);
  outline-offset: -3px;
}

.grid-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.45;
  background-image: radial-gradient(var(--sw-line) 1px, transparent 1px);
  background-size: 20px 20px;
}

.spec-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 520px) {
  .spec-grid { grid-template-columns: minmax(0, 1fr); }
}
.shell.compact .spec-grid {
  grid-template-columns: minmax(0, 1fr);
}

.tile {
  background: var(--sw-surface);
  border: 1px solid var(--sw-line);
  border-radius: 12px;
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color 180ms var(--sw-ease);
}
.tile-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.tile-tag {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--sw-accent);
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--sw-subtle);
  border: 1px solid var(--sw-line);
}
.tile-metric {
  font-family: ui-monospace, "Geist Mono", monospace;
  font-size: 11px;
  color: var(--sw-muted);
  font-variant-numeric: tabular-nums;
}
.tile-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--sw-ink);
}
.tile-desc {
  font-size: 12px;
  line-height: 1.45;
  color: var(--sw-muted);
}

.divider {
  position: relative;
  z-index: 1;
  height: 1px;
  width: 100%;
  background: var(--sw-line);
}

.pill-wrap {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: center;
}
.pill {
  position: relative;
  appearance: none;
  border: 1px solid var(--sw-line);
  background: var(--sw-surface);
  color: var(--sw-ink);
  min-height: 40px;
  padding: 8px 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font: 500 13px/1.2 var(--sw-font);
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 140ms var(--sw-ease), border-color 160ms var(--sw-ease);
}
.pill.dip { transform: scale(0.97); }
.pill:active { transform: scale(0.96); }
.pill:focus-visible { outline: 2px solid var(--sw-accent); outline-offset: 3px; }
.pill-icon {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--sw-accent);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}
.pill-key {
  font-family: ui-monospace, "Geist Mono", monospace;
  font-size: 11px;
  color: var(--sw-muted);
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--sw-subtle);
  border: 1px solid var(--sw-line);
}

.fx-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
  opacity: 0;
}
.fx-canvas.active { opacity: 1; }

.controls {
  background: var(--sw-subtle);
  border-top: 1px solid var(--sw-line);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pal-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.ctrl-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--sw-muted);
  white-space: nowrap;
}
.pal-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.pal-btn {
  appearance: none;
  border: 1px solid var(--sw-line);
  background: var(--sw-surface);
  color: var(--sw-ink);
  font: 500 12px/1 var(--sw-font);
  padding: 5px 9px 5px 6px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 140ms var(--sw-ease), box-shadow 140ms var(--sw-ease), transform 110ms var(--sw-ease);
}
.pal-btn[aria-pressed="true"] {
  border-color: var(--sw-accent);
  box-shadow: 0 0 0 1px var(--sw-accent);
}
.pal-btn:active { transform: scale(0.95); }
.pal-btn:focus-visible { outline: 2px solid var(--sw-accent); outline-offset: 2px; }
.pal-dot {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  flex: none;
}

.sliders {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 580px) {
  .sliders { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}
.shell.compact .sliders {
  grid-template-columns: minmax(0, 1fr);
}

.slider-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.slider-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.val-box {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--sw-ink);
  background: var(--sw-surface);
  border: 1px solid var(--sw-line);
  border-radius: 6px;
  padding: 2px 6px;
}
.track-box {
  position: relative;
  height: 22px;
  display: flex;
  align-items: center;
}
.track-bg {
  position: relative;
  width: 100%;
  height: 14px;
  border-radius: 7px;
  background: var(--sw-surface);
  border: 1px solid var(--sw-line);
  overflow: hidden;
  pointer-events: none;
}
.track-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--pct, 50%);
  background: color-mix(in srgb, var(--sw-accent) 26%, transparent);
  border-right: 2px solid var(--sw-accent);
}
.range-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
}
.thumb {
  position: absolute;
  left: calc(var(--pct, 50%) - 4px);
  top: 50%;
  width: 8px;
  height: 20px;
  transform: translateY(-50%);
  border-radius: 3px;
  background: var(--sw-ink);
  border: 1.5px solid var(--sw-surface);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
  pointer-events: none;
}
.range-input:focus-visible + .thumb {
  outline: 2px solid var(--sw-accent);
  outline-offset: 2px;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .tb-btn:hover { opacity: 0.9; }
  .pill:hover { border-color: var(--sw-accent); }
  .pal-btn:not([aria-pressed="true"]):hover { border-color: var(--sw-muted); }
}

:host([reduced-motion]) .tb-btn,
:host([reduced-motion]) .pill,
:host([reduced-motion]) .pal-btn,
:host([reduced-motion]) .tile {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .tb-btn, .pill, .pal-btn, .tile {
    transition: none;
  }
}
`;

export class DpShockwaveGlow extends HTMLElement {
  static observedAttributes = ["palette", "speed", "width", "dispersion", "theme", "reduced-motion"];

  constructor() {
    super();
    this._palette = "aurora";
    this._speed = 1.0; // 0.5 - 2.0
    this._waveWidth = 110; // 60 - 180 px
    this._dispersion = 45; // 0 - 100 %
    this._raf = 0;
    this._dipTimer = 0;
    this._running = false;
    this._gl = null;
    this._prog = null;
    this._vbo = null;
    this._texPage = null;
    this._texLines = null;
    this._u = null;
    this._glFailed = false;
    this._onContextLost = (e) => {
      e.preventDefault();
      this._stopAnim();
      this._destroyWebGL();
    };
    this._currentColors = PALETTES.aurora.light.map((c) => c.map((v) => v / 255));
    this._lastOrigin = { xRatio: 0.5, yRatio: 0.92, mode: "bottom" };

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${STYLES}</style>
      <div class="shell" part="surface">
        <div class="toolbar" part="toolbar">
          <div class="tb-left">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="tb-title">冲击波光环画布</span>
            <span class="tb-origin" data-origin>点击画布或按空格</span>
          </div>
          <button type="button" class="tb-btn" data-act="trigger">
            <span>释放脉冲</span>
            <span class="kbd" aria-hidden="true">Space</span>
          </button>
        </div>

        <div class="viewport" tabindex="0" role="region" aria-label="点击任意位置或按空格触发冲击波光环" data-dp-clip-ok="1">
          <div class="grid-bg" aria-hidden="true"></div>
          <div class="spec-grid">
            ${SPECIMENS.map(
              (s) => `<div class="tile">
                <div class="tile-head">
                  <span class="tile-tag">${s.tag}</span>
                  <span class="tile-metric">${s.metric}</span>
                </div>
                <div class="tile-title">${s.title}</div>
                <div class="tile-desc">${s.desc}</div>
              </div>`
            ).join("")}
          </div>
          <div class="divider" aria-hidden="true"></div>
          <div class="pill-wrap">
            <button type="button" class="pill" data-act="pill">
              <svg class="pill-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l2.2 6.2L20.5 11l-6.3 1.8L12 19l-2.2-6.2L3.5 11l6.3-1.8L12 3z"/>
              </svg>
              <span>点击画布落点，或点此释放底部弧波</span>
              <span class="pill-key" aria-hidden="true">Space</span>
            </button>
          </div>
          <canvas class="fx-canvas" aria-hidden="true"></canvas>
        </div>

        <div class="controls" part="panel" aria-label="冲击波参数控制">
          <div class="pal-row">
            <span class="ctrl-label">配色模式</span>
            <div class="pal-group" role="group" aria-label="配色模式">
              ${PALETTE_KEYS.map((k) => {
                const p = PALETTES[k];
                return `<button type="button" class="pal-btn" data-palette="${k}" aria-pressed="${k === "aurora" ? "true" : "false"}">
                  <span class="pal-dot" style="background:${p.swatch}" aria-hidden="true"></span>
                  <span>${p.label}</span>
                </button>`;
              }).join("")}
            </div>
          </div>

          <div class="sliders">
            ${this._sliderItem("speed", "波速", 50, 200, 100)}
            ${this._sliderItem("width", "波宽", 60, 180, 110)}
            ${this._sliderItem("dispersion", "色散强度", 0, 100, 45)}
          </div>
        </div>
        <span class="sr" aria-live="polite"></span>
      </div>`;

    this._shell = root.querySelector(".shell");
    this._viewport = root.querySelector(".viewport");
    this._canvas = root.querySelector(".fx-canvas");
    this._pill = root.querySelector('[data-act="pill"]');
    this._originBadge = root.querySelector("[data-origin]");
    this._live = root.querySelector(".sr");

    this._bindEvents();
  }

  _sliderItem(key, label, min, max, val) {
    return `<div class="slider-item">
      <div class="slider-top">
        <label class="ctrl-label" for="sw-${key}">${label}</label>
        <span class="val-box" data-val="${key}"></span>
      </div>
      <div class="track-box" data-box="${key}">
        <div class="track-bg"><div class="track-fill"></div></div>
        <input class="range-input" id="sw-${key}" type="range" min="${min}" max="${max}" step="1" value="${val}" data-slider="${key}" aria-label="${label}">
        <div class="thumb" aria-hidden="true"></div>
      </div>
    </div>`;
  }

  _isDark() {
    return this.getAttribute("theme") === "dark";
  }

  _reducedMotion() {
    return (
      this.hasAttribute("reduced-motion") ||
      (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  _targetPaletteColors() {
    const p = PALETTES[this._palette] ?? PALETTES.aurora;
    const set = this._isDark() ? p.dark : p.light;
    return set.map((c) => c.map((v) => v / 255));
  }

  _bindEvents() {
    const root = this.shadowRoot;

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn) {
        if (btn.dataset.palette) {
          this._palette = btn.dataset.palette;
          this._syncUI();
          this._announce(`已切换配色：${PALETTES[this._palette].label}`);
          this.trigger(this._lastOrigin.xRatio, this._lastOrigin.yRatio, this._lastOrigin.mode);
          return;
        }
        if (btn.dataset.act === "trigger" || btn.dataset.act === "pill") {
          this._dipPill();
          this.trigger(0.5, 1.0, "bottom");
          return;
        }
      }
    });

    this._viewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (e.target.closest("button")) return;
      const rect = this._viewport.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xr = clamp((e.clientX - rect.left) / rect.width, 0.02, 0.98);
      const yr = clamp((e.clientY - rect.top) / rect.height, 0.02, 0.98);
      this.trigger(xr, yr, "point");
    });

    this._viewport.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.key === " ") {
        if (e.target.closest("input")) return;
        e.preventDefault();
        this._dipPill();
        this.trigger(0.5, 1.0, "bottom");
      }
    });

    this._onWindowKey = (e) => {
      if (e.code !== "Space" && e.key !== " ") return;
      const active = document.activeElement;
      if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) {
        return;
      }
      if (active === this || active === document.body) {
        e.preventDefault();
        this._dipPill();
        this.trigger(0.5, 1.0, "bottom");
      }
    };

    root.querySelectorAll(".range-input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.slider;
        const v = Number(inp.value);
        if (key === "speed") this._speed = clamp(v / 100, 0.5, 2.0);
        else if (key === "width") this._waveWidth = clamp(v, 60, 180);
        else if (key === "dispersion") this._dispersion = clamp(v, 0, 100);
        this._syncUI();
      });
      inp.addEventListener("change", () => {
        this.trigger(this._lastOrigin.xRatio, this._lastOrigin.yRatio, this._lastOrigin.mode);
      });
    });
  }

  _dipPill() {
    if (this._reducedMotion() || !this._pill) return;
    clearTimeout(this._dipTimer);
    this._pill.classList.add("dip");
    this._dipTimer = setTimeout(() => {
      this._dipTimer = 0;
      this._pill?.classList.remove("dip");
    }, 90);
  }

  connectedCallback() {
    this._currentColors = this._targetPaletteColors();
    this._syncUI();
    window.addEventListener("keydown", this._onWindowKey);
    this._ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width ?? this.clientWidth;
      this._shell.classList.toggle("compact", w > 0 && w < 520);
    });
    this._ro.observe(this);
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this._onWindowKey);
    this._ro?.disconnect();
    this._ro = null;
    clearTimeout(this._dipTimer);
    this._dipTimer = 0;
    this._stopAnim();
    this._destroyWebGL();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "palette" && PALETTE_KEYS.includes(newVal)) {
      this._palette = newVal;
    } else if (name === "speed") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._speed = clamp(n, 0.5, 2.0);
    } else if (name === "width") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._waveWidth = clamp(n, 60, 180);
    } else if (name === "dispersion") {
      const n = Number(newVal);
      if (Number.isFinite(n)) this._dispersion = clamp(n, 0, 100);
    }
    if (this.isConnected) {
      this._syncUI();
    }
  }

  _syncUI() {
    const root = this.shadowRoot;
    root.querySelectorAll("[data-palette]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.palette === this._palette));
    });

    const setSlider = (key, raw, min, max, text) => {
      const pct = clamp(((raw - min) / (max - min)) * 100, 0, 100);
      const box = root.querySelector(`[data-box="${key}"]`);
      const inp = root.querySelector(`[data-slider="${key}"]`);
      const out = root.querySelector(`[data-val="${key}"]`);
      if (box) box.style.setProperty("--pct", `${pct}%`);
      if (inp && Number(inp.value) !== Math.round(raw)) inp.value = String(Math.round(raw));
      if (out) out.textContent = text;
    };

    setSlider("speed", Math.round(this._speed * 100), 50, 200, `${this._speed.toFixed(1)}×`);
    setSlider("width", this._waveWidth, 60, 180, `${Math.round(this._waveWidth)}px`);
    setSlider("dispersion", this._dispersion, 0, 100, `${Math.round(this._dispersion)}%`);
  }

  _announce(msg) {
    if (this._live) this._live.textContent = msg;
  }

  replay() {
    this._dipPill();
    this.trigger(0.5, 1.0, "bottom");
  }

  /**
   * 触发冲击波光环。
   * @param {number} xRatio 落点横坐标比例 (0..1)
   * @param {number} yRatio 落点纵坐标比例 (0..1)
   * @param {"point"|"bottom"} mode 落点圆波或底部宽弧波
   */
  trigger(xRatio = 0.5, yRatio = 1.0, mode = "bottom") {
    const rect = this._viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    this._lastOrigin = { xRatio, yRatio, mode };
    const reduced = this._reducedMotion();

    if (this._originBadge) {
      if (reduced) {
        this._originBadge.textContent = "柔和闪光降级";
      } else if (mode === "bottom") {
        this._originBadge.textContent = "底部弧波 · Space";
      } else {
        this._originBadge.textContent = `落点 ${Math.round(xRatio * 100)}%, ${Math.round(yRatio * 100)}%`;
      }
    }

    this.dispatchEvent(
      new CustomEvent("dp-shockwave-trigger", {
        detail: {
          originX: xRatio,
          originY: yRatio,
          mode,
          palette: this._palette,
          speed: this._speed,
          width: this._waveWidth,
          dispersion: this._dispersion,
          reduced,
        },
        bubbles: true,
        composed: true,
      })
    );

    this._announce(reduced ? "已触发柔和光环提示" : `已释放${PALETTES[this._palette].label}冲击波光环`);

    this._stopAnim();

    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (reduced) {
      this._runReducedFlash(w, h, dpr, xRatio * w, yRatio * h);
      return;
    }

    // 捕获当前真实 DOM 几何与 --dp-* 颜色快照（底图 + 1px 线框图）
    const { pageCanvas, linesCanvas } = this._captureViewport(w, h, dpr);

    // 计算波心与起始/跨度半径（参考 Tip 013 第 2 节）
    let cx, cy, r0, rSpan;
    if (mode === "bottom") {
      const offsetBelow = Math.max(280, w * 0.66);
      cx = w * xRatio;
      cy = h + offsetBelow;
      r0 = offsetBelow;
      const farCorner = Math.hypot(Math.max(cx, w - cx), cy);
      rSpan = farCorner - r0 + this._waveWidth * 1.4;
    } else {
      cx = w * xRatio;
      cy = h * yRatio;
      r0 = 14;
      const far = Math.max(
        Math.hypot(cx, cy),
        Math.hypot(w - cx, cy),
        Math.hypot(cx, h - cy),
        Math.hypot(w - cx, h - cy)
      );
      rSpan = far - r0 + this._waveWidth * 1.3;
    }

    const duration = 1000 / this._speed;
    const useGl = this._ensureWebGL(w * dpr, h * dpr, pageCanvas, linesCanvas);

    if (useGl) {
      this._runWebGLWave(w, h, dpr, cx, cy, r0, rSpan, duration);
    } else {
      this._runCanvas2DWave(w, h, dpr, cx, cy, r0, rSpan, duration);
    }
  }

  _stopAnim() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._running = false;
    this._canvas.classList.remove("active");
  }

  /** 根据实时 DOM 布局与计算样式绘制页面层与 1px 线框层 */
  _captureViewport(w, h, dpr) {
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = pw;
    pageCanvas.height = ph;
    const pctx = pageCanvas.getContext("2d");
    pctx.scale(dpr, dpr);

    const linesCanvas = document.createElement("canvas");
    linesCanvas.width = pw;
    linesCanvas.height = ph;
    const lctx = linesCanvas.getContext("2d");
    lctx.scale(dpr, dpr);
    lctx.fillStyle = "#000000";
    lctx.fillRect(0, 0, w, h);

    const vpRect = this._viewport.getBoundingClientRect();
    const vpCs = getComputedStyle(this._viewport);
    const surfaceCol = vpCs.backgroundColor || (this._isDark() ? "#1a1b20" : "#ffffff");
    const fontFamily = vpCs.fontFamily || "sans-serif";

    // 背景
    pctx.fillStyle = surfaceCol;
    pctx.fillRect(0, 0, w, h);

    // 细微点阵底纹
    const lineCol = getComputedStyle(this._shell).borderTopColor || "rgba(128,128,128,0.16)";
    pctx.fillStyle = lineCol;
    pctx.globalAlpha = 0.45;
    for (let gy = 10; gy < h; gy += 20) {
      for (let gx = 10; gx < w; gx += 20) {
        pctx.fillRect(gx, gy, 1.2, 1.2);
      }
    }
    pctx.globalAlpha = 1;

    const roundRect = (ctx, x, y, rw, rh, rad) => {
      const r = Math.min(rad, rw / 2, rh / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, r);
      ctx.arcTo(x + rw, y + rh, x, y + rh, r);
      ctx.arcTo(x, y + rh, x, y, r);
      ctx.arcTo(x, y, x + rw, y, r);
      ctx.closePath();
    };

    // 绘制 4 张光学样本卡与 1px 描边
    this._viewport.querySelectorAll(".tile").forEach((tile) => {
      const r = tile.getBoundingClientRect();
      const x = r.left - vpRect.left;
      const y = r.top - vpRect.top;
      const cs = getComputedStyle(tile);
      const rad = parseFloat(cs.borderTopLeftRadius) || 12;

      roundRect(pctx, x, y, r.width, r.height, rad);
      pctx.fillStyle = cs.backgroundColor;
      pctx.fill();
      pctx.strokeStyle = cs.borderTopColor;
      pctx.lineWidth = 1;
      pctx.stroke();

      // 线框掩码层：仅画 1px 白框
      roundRect(lctx, x + 0.5, y + 0.5, r.width - 1, r.height - 1, rad);
      lctx.strokeStyle = "#ffffff";
      lctx.lineWidth = 1.2;
      lctx.stroke();

      const tagEl = tile.querySelector(".tile-tag");
      const metEl = tile.querySelector(".tile-metric");
      const ttlEl = tile.querySelector(".tile-title");
      const dscEl = tile.querySelector(".tile-desc");

      if (tagEl) {
        const tr = tagEl.getBoundingClientRect();
        const tcs = getComputedStyle(tagEl);
        const tx = tr.left - vpRect.left;
        const ty = tr.top - vpRect.top;
        roundRect(pctx, tx, ty, tr.width, tr.height, 6);
        pctx.fillStyle = tcs.backgroundColor;
        pctx.fill();
        pctx.strokeStyle = tcs.borderTopColor;
        pctx.stroke();

        roundRect(lctx, tx + 0.5, ty + 0.5, tr.width - 1, tr.height - 1, 6);
        lctx.strokeStyle = "#ffffff";
        lctx.lineWidth = 1;
        lctx.stroke();

        pctx.fillStyle = tcs.color;
        pctx.font = `600 ${tcs.fontSize} ${fontFamily}`;
        pctx.textBaseline = "middle";
        pctx.textAlign = "left";
        pctx.fillText(tagEl.textContent.trim(), tx + 6, ty + tr.height / 2 + 0.5);
      }

      if (metEl) {
        const mr = metEl.getBoundingClientRect();
        const mcs = getComputedStyle(metEl);
        pctx.fillStyle = mcs.color;
        pctx.font = `500 ${mcs.fontSize} ui-monospace, monospace`;
        pctx.textBaseline = "middle";
        pctx.textAlign = "right";
        pctx.fillText(metEl.textContent.trim(), mr.right - vpRect.left, mr.top - vpRect.top + mr.height / 2);
      }

      if (ttlEl) {
        const lr = ttlEl.getBoundingClientRect();
        const lcs = getComputedStyle(ttlEl);
        pctx.fillStyle = lcs.color;
        pctx.font = `600 ${lcs.fontSize} ${fontFamily}`;
        pctx.textBaseline = "top";
        pctx.textAlign = "left";
        pctx.fillText(ttlEl.textContent.trim(), lr.left - vpRect.left, lr.top - vpRect.top + 1);
      }

      if (dscEl) {
        const dr = dscEl.getBoundingClientRect();
        const dcs = getComputedStyle(dscEl);
        pctx.fillStyle = dcs.color;
        pctx.font = `400 ${dcs.fontSize} ${fontFamily}`;
        pctx.textBaseline = "top";
        pctx.textAlign = "left";
        pctx.fillText(dscEl.textContent.trim(), dr.left - vpRect.left, dr.top - vpRect.top + 1, dr.width);
      }
    });

    // 分隔线
    const divEl = this._viewport.querySelector(".divider");
    if (divEl) {
      const dr = divEl.getBoundingClientRect();
      const dcs = getComputedStyle(divEl);
      const y = dr.top - vpRect.top;
      pctx.fillStyle = dcs.backgroundColor;
      pctx.fillRect(dr.left - vpRect.left, y, dr.width, 1);

      lctx.fillStyle = "#ffffff";
      lctx.fillRect(dr.left - vpRect.left, y, dr.width, 1.2);
    }

    // 底部胶囊按钮
    if (this._pill) {
      const pr = this._pill.getBoundingClientRect();
      const pcs = getComputedStyle(this._pill);
      const px = pr.left - vpRect.left;
      const py = pr.top - vpRect.top;
      const rad = pr.height / 2;

      roundRect(pctx, px, py, pr.width, pr.height, rad);
      pctx.fillStyle = pcs.backgroundColor;
      pctx.fill();
      pctx.strokeStyle = pcs.borderTopColor;
      pctx.lineWidth = 1;
      pctx.stroke();

      roundRect(lctx, px + 0.5, py + 0.5, pr.width - 1, pr.height - 1, rad);
      lctx.strokeStyle = "#ffffff";
      lctx.lineWidth = 1.2;
      lctx.stroke();

      pctx.fillStyle = pcs.color;
      pctx.font = `500 ${pcs.fontSize} ${fontFamily}`;
      pctx.textAlign = "center";
      pctx.textBaseline = "middle";
      pctx.fillText("点击画布落点，或点此释放底部弧波", px + pr.width / 2 - 12, py + pr.height / 2 + 0.5, pr.width - 54);
    }

    return { pageCanvas, linesCanvas };
  }

  _destroyWebGL() {
    if (this._canvas) {
      this._canvas.removeEventListener("webglcontextlost", this._onContextLost, false);
    }
    const gl = this._gl;
    if (gl && !gl.isContextLost()) {
      if (this._texPage) gl.deleteTexture(this._texPage);
      if (this._texLines) gl.deleteTexture(this._texLines);
      if (this._vbo) gl.deleteBuffer(this._vbo);
      if (this._prog) gl.deleteProgram(this._prog);
    }
    this._gl = null;
    this._prog = null;
    this._vbo = null;
    this._texPage = null;
    this._texLines = null;
    this._u = null;
    this._glFailed = false;
  }

  _ensureWebGL(pw, ph, pageCanvas, linesCanvas) {
    if (this._glFailed) return false;
    if (this._gl && this._gl.isContextLost()) {
      this._destroyWebGL();
    }
    if (this._canvas.width !== pw || this._canvas.height !== ph) {
      this._canvas.width = pw;
      this._canvas.height = ph;
    }

    if (!this._gl) {
      let gl = null;
      try {
        gl = this._canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: false });
      } catch {
        gl = null;
      }
      if (!gl || gl.isContextLost()) {
        this._glFailed = true;
        return false;
      }

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        this._glFailed = true;
        return false;
      }
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        this._glFailed = true;
        return false;
      }

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const makeTex = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return tex;
      };

      this._canvas.removeEventListener("webglcontextlost", this._onContextLost, false);
      this._canvas.addEventListener("webglcontextlost", this._onContextLost, false);

      this._gl = gl;
      this._prog = prog;
      this._vbo = buf;
      this._texPage = makeTex();
      this._texLines = makeTex();
      this._u = {
        page: gl.getUniformLocation(prog, "u_page"),
        lines: gl.getUniformLocation(prog, "u_lines"),
        res: gl.getUniformLocation(prog, "u_res"),
        center: gl.getUniformLocation(prog, "u_center"),
        radius: gl.getUniformLocation(prog, "u_radius"),
        width: gl.getUniformLocation(prog, "u_width"),
        strength: gl.getUniformLocation(prog, "u_strength"),
        dispersion: gl.getUniformLocation(prog, "u_dispersion"),
        dark: gl.getUniformLocation(prog, "u_dark"),
        c0: gl.getUniformLocation(prog, "u_c0"),
        c1: gl.getUniformLocation(prog, "u_c1"),
        c2: gl.getUniformLocation(prog, "u_c2"),
        c3: gl.getUniformLocation(prog, "u_c3"),
      };
    }

    const gl = this._gl;
    gl.viewport(0, 0, pw, ph);
    gl.useProgram(this._prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this._vbo);
    const loc = gl.getAttribLocation(this._prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._texPage);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pageCanvas);
    gl.uniform1i(this._u.page, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this._texLines);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, linesCanvas);
    gl.uniform1i(this._u.lines, 1);

    return true;
  }

  _runWebGLWave(w, h, dpr, cx, cy, r0, rSpan, duration) {
    const gl = this._gl;
    const u = this._u;
    const start = performance.now();
    const denom = 1 - Math.pow(2, -9);

    this._running = true;
    this._canvas.classList.add("active");

    const tick = (now) => {
      if (!this._running || !this._gl || this._gl.isContextLost()) {
        this._stopAnim();
        return;
      }
      const t = clamp((now - start) / duration, 0, 1);

      // 平滑跟进深浅色切换（不硬切）
      const target = this._targetPaletteColors();
      for (let i = 0; i < 4; i++) {
        for (let ch = 0; ch < 3; ch++) {
          this._currentColors[i][ch] += (target[i][ch] - this._currentColors[i][ch]) * 0.18;
        }
      }

      const ease = (1 - Math.pow(2, -9 * t)) / denom;
      const radius = r0 + rSpan * ease;
      const strength = Math.min(1, t / 0.03) * (1 - Math.pow(t, 2.2));

      gl.uniform2f(u.res, w, h);
      gl.uniform2f(u.center, cx, cy);
      gl.uniform1f(u.radius, radius);
      gl.uniform1f(u.width, this._waveWidth);
      gl.uniform1f(u.strength, strength);
      gl.uniform1f(u.dispersion, this._dispersion / 100);
      gl.uniform1f(u.dark, this._isDark() ? 1 : 0);
      gl.uniform3fv(u.c0, this._currentColors[0]);
      gl.uniform3fv(u.c1, this._currentColors[1]);
      gl.uniform3fv(u.c2, this._currentColors[2]);
      gl.uniform3fv(u.c3, this._currentColors[3]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (t < 1) {
        this._raf = requestAnimationFrame(tick);
      } else {
        this._stopAnim();
      }
    };

    this._raf = requestAnimationFrame(tick);
  }

  /** 无 WebGL2 时的透明 2D 光环叠加回退 */
  _runCanvas2DWave(w, h, dpr, cx, cy, r0, rSpan, duration) {
    this._canvas.width = Math.round(w * dpr);
    this._canvas.height = Math.round(h * dpr);
    const ctx = this._canvas.getContext("2d");
    if (!ctx) return;

    const start = performance.now();
    const denom = 1 - Math.pow(2, -9);
    this._running = true;
    this._canvas.classList.add("active");

    const tick = (now) => {
      if (!this._running) return;
      const t = clamp((now - start) / duration, 0, 1);
      const ease = (1 - Math.pow(2, -9 * t)) / denom;
      const radius = r0 + rSpan * ease;
      const strength = Math.min(1, t / 0.03) * (1 - Math.pow(t, 2.2));
      const p = PALETTES[this._palette] ?? PALETTES.aurora;
      const cols = this._isDark() ? p.dark : p.light;
      const bw = this._waveWidth * 1.8;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const inner = Math.max(0, radius - bw);
      const outer = Math.max(inner + 1, radius + bw);
      const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
      const aBase = strength * (this._isDark() ? 0.34 : 0.24);
      grad.addColorStop(0, `rgba(${cols[0].join(",")}, 0)`);
      grad.addColorStop(0.25, `rgba(${cols[0].join(",")}, ${(aBase * 0.7).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${cols[1].join(",")}, ${aBase.toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(${cols[2].join(",")}, ${aBase.toFixed(3)})`);
      grad.addColorStop(0.85, `rgba(${cols[3].join(",")}, ${(aBase * 0.65).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${cols[3].join(",")}, 0)`);

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (t < 1) {
        this._raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        this._stopAnim();
      }
    };
    this._raf = requestAnimationFrame(tick);
  }

  /** reduced-motion 降级：无弯曲、无色散，原地柔和闪光 600ms */
  _runReducedFlash(w, h, dpr, cx, cy) {
    // 若先前拿到过 webgl2 上下文，需用独立透明 overlay 或 CSS 动画；这里用 2D 上下文（仅在未建 GL 时）或临时覆盖层
    const host = this._viewport;
    let flash = host.querySelector(".rm-flash");
    if (!flash) {
      flash = document.createElement("div");
      flash.className = "rm-flash";
      flash.setAttribute("aria-hidden", "true");
      Object.assign(flash.style, {
        position: "absolute",
        inset: "0",
        pointerEvents: "none",
        zIndex: "2",
        opacity: "0",
      });
      host.appendChild(flash);
    }

    const p = PALETTES[this._palette] ?? PALETTES.aurora;
    const cols = this._isDark() ? p.dark : p.light;
    const px = `${Math.round((cx / w) * 100)}%`;
    const py = `${Math.round((cy / h) * 100)}%`;
    flash.style.background = `radial-gradient(circle at ${px} ${py}, rgba(${cols[0].join(",")}, 0.24) 0%, rgba(${cols[1].join(",")}, 0.16) 36%, rgba(${cols[2].join(",")}, 0.08) 65%, transparent 88%)`;

    const start = performance.now();
    const dur = 600;
    this._running = true;

    const tick = (now) => {
      if (!this._running) {
        flash.style.opacity = "0";
        return;
      }
      const t = clamp((now - start) / dur, 0, 1);
      flash.style.opacity = String((Math.sin(Math.PI * t) * 0.6).toFixed(3));
      if (t < 1) {
        this._raf = requestAnimationFrame(tick);
      } else {
        flash.style.opacity = "0";
        this._running = false;
        this._raf = 0;
      }
    };
    this._raf = requestAnimationFrame(tick);
  }
}

if (!customElements.get("dp-shockwave-glow")) {
  customElements.define("dp-shockwave-glow", DpShockwaveGlow);
}
