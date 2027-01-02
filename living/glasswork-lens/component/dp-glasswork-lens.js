/**
 * <dp-glasswork-lens> · 厚边缘折射液态玻璃透镜（Ported from kubai087/glasswork, MIT License）
 *
 * 原项目：https://github.com/kubai087/glasswork (Copyright (c) 2026 Kubai087, MIT License)
 * 完整移植核心材质与算法：
 *   1. glass.css  — 浅/深双态液态玻璃材质、9 层边缘高光/斜面/投影与墨色混合模式
 *   2. lens.js    — 圆角超椭圆轮廓二分求深度的九宫格 SVG feDisplacementMap 棱边折射与三通道色散
 *   3. refract.js — WebGL2 实时折射着色器（Safari / Firefox 及全平台兜底，与 lens.js 同公式）
 *   4. adapt.js   — 5×3 网格亮度采样、滞回区间自动切换深浅墨色、纹理密度与 WCAG 4.5:1 对比度兜底
 *
 * 版权声明：本组件严格遵守上游 NOTICE，不包含任何 Apple macOS 壁纸图片或视频，
 * 内置 4 种纯 Canvas 程序化原创底图（暖纸网格 / 深海流光 / 几何海报 / 高对比排版）。
 *
 * 属性：theme(light|dark) scene(paper|ocean|poster|type) preset(lumno|clear|frosted|thick|vivid)
 *       ink(auto|theme|light|dark) rim(8-80) edge(0-2.2) blur(0-30) dispersion(0-0.35)
 *       refraction(on|off) reduced-motion
 * 方法：reset() exportCss() copyCss() replay()
 * 事件：dp-glass-change、dp-css-copy
 */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (v) => {
  const a = clamp(v, 0, 1);
  return a * a * (3 - 2 * a);
};
const luma = ([r, g, b]) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;
const chroma = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const fmtNum = (v, d = 2) => String(+Number(v).toFixed(d));

// ============================================================================
// 1. 自适应背景采样与 WCAG 4.5:1 可读性保底（ported from adapt.js）
// ============================================================================

const SAMPLE_SCALE = 0.25;
const SAMPLE_XS = [0.18, 0.34, 0.5, 0.66, 0.82];
const SAMPLE_YS = [0.24, 0.5, 0.76];
const TEXT_CONTRAST = 4.5;
const INK_RGB = { light: [245, 245, 247], dark: [29, 29, 31] };
const MAX_FLOOR = 0.44;

function srgbChannel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance([r, g, b]) {
  return 0.2126 * srgbChannel(r) + 0.7152 * srgbChannel(g) + 0.0722 * srgbChannel(b);
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function grayRgb(level) {
  const v = Math.round(clamp(level, 0, 1) * 255);
  return [v, v, v];
}

function createSampler() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let pixels = null;
  let width = 1;
  let height = 1;

  const at = (x, y) => {
    const px = clamp(Math.round(x * SAMPLE_SCALE), 0, width - 1);
    const py = clamp(Math.round(y * SAMPLE_SCALE), 0, height - 1);
    const i = (py * width + px) * 4;
    return [pixels[i], pixels[i + 1], pixels[i + 2]];
  };

  return {
    capture(source, stageW, stageH) {
      if (!ctx || !source || !source.width || !source.height || stageW < 2 || stageH < 2) return false;
      width = Math.max(1, Math.round(stageW * SAMPLE_SCALE));
      height = Math.max(1, Math.round(stageH * SAMPLE_SCALE));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      try {
        ctx.drawImage(source, 0, 0, width, height);
        pixels = ctx.getImageData(0, 0, width, height).data;
        return true;
      } catch {
        pixels = null;
        return false;
      }
    },
    sample(box) {
      if (!pixels || box.w < 4 || box.h < 4) return null;
      const grid = [];
      for (const fy of SAMPLE_YS) {
        for (const fx of SAMPLE_XS) {
          const color = at(box.x + box.w * fx, box.y + box.h * fy);
          grid.push({ color, luminance: luma(color) });
        }
      }
      grid.sort((a, b) => a.luminance - b.luminance);
      const texture = grid[grid.length - 1].luminance - grid[0].luminance;
      const kept = grid.slice(2, -2);
      const len = kept.length || 1;
      let lum = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      for (const item of kept) {
        lum += item.luminance;
        r += item.color[0];
        g += item.color[1];
        b += item.color[2];
      }
      return {
        luminance: lum / len,
        texture,
        color: [r / len, g / len, b / len],
      };
    },
  };
}

function pickInk(luminance, previous, threshold = 0.5, band = 0.05) {
  const shift = previous === "light" ? band : previous === "dark" ? -band : 0;
  return luminance < threshold + shift ? "light" : "dark";
}

function adaptTone({ luminance, texture, color }, ink) {
  const near = ink === "dark"
    ? smoothstep((0.8 - luminance) / 0.35)
    : smoothstep((luminance - 0.12) / 0.4);
  const c = chroma(color);
  return {
    density: clamp(near * 0.55 + texture * 0.7 + c * 0.3, 0, 1),
    keep: clamp(1 - c * 0.75, 0.45, 1),
  };
}

function tintFloor(luminance, texture, ink, tintLevel) {
  const spread = clamp(Number(texture) || 0, 0, 1) * 0.28;
  const mean = clamp(Number(luminance) || 0, 0, 1);
  const backdrop = ink === "light" ? Math.min(1, mean + spread) : Math.max(0, mean - spread);
  const reads = (alpha) => contrastRatio(INK_RGB[ink], grayRgb(backdrop + (tintLevel - backdrop) * alpha)) >= TEXT_CONTRAST;
  if (reads(0)) return 0;
  if (!reads(MAX_FLOOR)) return MAX_FLOOR;
  let lo = 0;
  let hi = MAX_FLOOR;
  for (let step = 0; step < 16; step += 1) {
    const mid = (lo + hi) / 2;
    if (reads(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

// ============================================================================
// 2. 九宫格 SVG feDisplacementMap 棱边透镜（ported from lens.js）
// ============================================================================

const SVG_NS = "http://www.w3.org/2000/svg";
const ROUND_CORNER = 2;
const tileCache = new Map();
const TILE_CACHE_MAX = 36;
let svgFilterSeq = 0;

function isChromiumSvgBackdropSupported() {
  if (typeof CSS === "undefined" || !CSS.supports?.("backdrop-filter", "url(#a)")) return false;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  return /Chrome\//.test(ua) && !/Firefox\//.test(ua);
}

function rimStrength(depth, power) {
  return depth >= 1 ? 0 : (1 - Math.max(0, depth)) ** power;
}

function contourRadius(depth, radius, bezel) {
  if (radius >= bezel) return radius - depth * bezel;
  return (1 - depth) * (radius + (bezel - radius) * depth * (2 - depth));
}

function isWithinContour(x, y, depth, radius, bezel, corner) {
  const inset = depth * bezel;
  if (x < inset || y < inset) return false;
  const curve = contourRadius(depth, radius, bezel);
  const center = inset + curve;
  if (x >= center || y >= center) return true;
  return ((center - x) / curve) ** corner + ((center - y) / curve) ** corner <= 1;
}

function bendNearCorner(x, y, radius, bezel, corner, power) {
  if (isWithinContour(x, y, 1, radius, bezel, corner)) return [0, 0];
  let depth = 0;
  if (isWithinContour(x, y, 0, radius, bezel, corner)) {
    let low = 0;
    let high = 1;
    for (let step = 0; step < 14; step += 1) {
      const mid = (low + high) / 2;
      if (isWithinContour(x, y, mid, radius, bezel, corner)) low = mid;
      else high = mid;
    }
    depth = low;
  }
  const strength = rimStrength(depth, power);
  const curve = contourRadius(depth, radius, bezel);
  const center = depth * bezel + curve;
  if (x < center && y < center && curve > 0) {
    const nx = Math.max(0, (center - x) / curve) ** (corner - 1);
    const ny = Math.max(0, (center - y) / curve) ** (corner - 1);
    const len = Math.hypot(nx, ny) || 1;
    return [(nx / len) * strength, (ny / len) * strength];
  }
  return x < y ? [strength, 0] : [0, strength];
}

function rimDisplacement(x, y, width, height, { bezel, radius, corner = ROUND_CORNER, power = 2.6 }) {
  const rim = Math.min(bezel, height / 2, width / 2);
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const [ix, iy] = bendNearCorner(Math.min(x, width - x), Math.min(y, height - y), r, rim, corner, power);
  if (ix === 0 && iy === 0) return [0, 0];
  return [x < width / 2 ? ix : -ix, y < height / 2 ? iy : -iy];
}

function lensLayout(width, height, size) {
  const across = Math.max(1, width - size * 2);
  const down = Math.max(1, height - size * 2);
  return [
    [0, 0, size, size],
    [width - size, 0, size, size],
    [0, height - size, size, size],
    [width - size, height - size, size, size],
    [size, 0, across, size],
    [size, height - size, across, size],
    [0, size, size, down],
    [width - size, size, size, down],
  ];
}

function buildLensTiles(radius, bezel, corner, power) {
  const key = `${radius}:${bezel}:${corner.toFixed(2)}:${power.toFixed(2)}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const size = Math.max(1, Math.ceil(Math.max(radius, bezel)));
  const probe = size * 2 + 1;
  const geom = { bezel, radius, corner, power };
  const urls = lensLayout(probe, probe, size).map(([left, top, w, h]) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const [dx, dy] = rimDisplacement(left + x + 0.5, top + y + 0.5, probe, probe, geom);
        const i = (y * w + x) * 4;
        data[i] = Math.round(128 + dx * 127);
        data[i + 1] = Math.round(128 + dy * 127);
        data[i + 2] = 128;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL("image/png");
  });

  const entry = { size, urls };
  tileCache.set(key, entry);
  while (tileCache.size > TILE_CACHE_MAX) tileCache.delete(tileCache.keys().next().value);
  return entry;
}

function svgEl(tag, attrs, parent) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (parent) parent.append(el);
  return el;
}

function createSvgLensFilter(container, width, height, tiles, split) {
  const id = `gw-lens-${++svgFilterSeq}`;
  const svg = svgEl("svg", {
    "aria-hidden": "true",
    width: 0,
    height: 0,
    style: "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none",
  });
  const filter = svgEl("filter", {
    id,
    filterUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
    x: 0,
    y: 0,
    width,
    height,
  }, svg);
  svgEl("feFlood", { "flood-color": "rgb(128,128,128)", result: "flat" }, filter);
  const rects = lensLayout(width, height, tiles.size);
  const pieces = rects.map(([x, y, w, h], idx) => svgEl("feImage", {
    href: tiles.urls[idx],
    preserveAspectRatio: "none",
    x,
    y,
    width: w,
    height: h,
    result: `t${idx}`,
  }, filter));
  const merge = svgEl("feMerge", { result: "map" }, filter);
  svgEl("feMergeNode", { in: "flat" }, merge);
  rects.forEach((_, idx) => svgEl("feMergeNode", { in: `t${idx}` }, merge));

  const passes = [];
  const addPass = () => {
    passes.push(svgEl("feDisplacementMap", {
      in: "SourceGraphic",
      in2: "map",
      xChannelSelector: "R",
      yChannelSelector: "G",
      scale: 0,
    }, filter));
  };
  if (split) {
    ["r", "g", "b"].forEach((name, channel) => {
      addPass();
      const mat = Array.from({ length: 20 }, (_, cell) => Number(cell === channel * 6 || cell === 18)).join(" ");
      svgEl("feColorMatrix", { type: "matrix", values: mat, result: name }, filter);
    });
    svgEl("feBlend", { in: "r", in2: "g", mode: "screen" }, filter);
    svgEl("feBlend", { in2: "b", mode: "screen" }, filter);
  } else {
    addPass();
  }
  container.append(svg);
  return { id, svg, filter, pieces, passes, tiles };
}

function updateSvgLensFilter(lens, width, height, edge, bezel, dispersion) {
  lens.filter.setAttribute("width", String(width));
  lens.filter.setAttribute("height", String(height));
  lensLayout(width, height, lens.tiles.size).forEach(([x, y, w, h], idx) => {
    const p = lens.pieces[idx];
    p.setAttribute("x", String(x));
    p.setAttribute("y", String(y));
    p.setAttribute("width", String(w));
    p.setAttribute("height", String(h));
  });
  const baseScale = 2 * edge * bezel;
  const split = lens.passes.length > 1;
  lens.passes.forEach((p, channel) => {
    const share = split ? 1 + (1 - channel) * dispersion : 1;
    p.setAttribute("scale", (baseScale * share).toFixed(1));
  });
}

// ============================================================================
// 3. WebGL2 棱边折射着色器（ported from refract.js，跨 Chrome/Safari/Firefox）
// ============================================================================

const MAX_SURFACES = 4;

const GL_VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const GL_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uScale;
uniform vec2 uStage;
uniform int uCount;
uniform vec4 uRect[${MAX_SURFACES}];
uniform vec4 uShape[${MAX_SURFACES}];
uniform vec4 uTone[${MAX_SURFACES}];
uniform vec2 uMore[${MAX_SURFACES}];
out vec4 outColor;

float sdBox(vec2 p, vec2 hb, float r) {
  vec2 q = abs(p) - hb + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec3 sampleScene(vec2 p) {
  vec2 uv = clamp(p / max(uStage, vec2(1.0)), 0.0, 1.0);
  return texture(uTex, uv).rgb;
}

vec3 blurred(vec2 p, float radius) {
  if (radius < 0.6) return sampleScene(p);
  vec3 sum = sampleScene(p);
  float total = 1.0;
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float d = radius * 2.1 * sqrt((fi + 0.5) / 12.0);
    float a = fi * 2.39996;
    float w = exp(-(d * d) / (2.0 * radius * radius));
    sum += sampleScene(p + vec2(cos(a), sin(a)) * d) * w;
    total += w;
  }
  return sum / total;
}

vec3 saturateBy(vec3 c, float s) {
  return vec3(
    (0.213 + 0.787 * s) * c.r + (0.715 - 0.715 * s) * c.g + (0.072 - 0.072 * s) * c.b,
    (0.213 - 0.213 * s) * c.r + (0.715 + 0.285 * s) * c.g + (0.072 - 0.072 * s) * c.b,
    (0.213 - 0.213 * s) * c.r + (0.715 - 0.715 * s) * c.g + (0.072 + 0.928 * s) * c.b
  );
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  for (int i = 0; i < ${MAX_SURFACES}; i++) {
    if (i >= uCount) break;
    vec4 rect = uRect[i];
    vec2 hb = rect.zw * 0.5;
    vec2 local = p - rect.xy - hb;
    float radius = min(uShape[i].x, min(hb.x, hb.y));
    float d = sdBox(local, hb, radius);
    if (d > 0.75) continue;
    float e = 0.5;
    vec2 grad = vec2(
      sdBox(local + vec2(e, 0.0), hb, radius) - sdBox(local - vec2(e, 0.0), hb, radius),
      sdBox(local + vec2(0.0, e), hb, radius) - sdBox(local - vec2(0.0, e), hb, radius)
    );
    vec2 inward = -grad / max(length(grad), 1e-5);
    float rim = max(1.0, uShape[i].y);
    float depth = clamp(-d / rim, 0.0, 1.0);
    float amount = uShape[i].z * rim * pow(1.0 - depth, uShape[i].w);
    float split = uMore[i].y;
    vec4 tone = uTone[i];
    vec3 c;
    if (split > 0.001 && amount > 0.01) {
      c.r = blurred(p + inward * amount * (1.0 + split), tone.x).r;
      c.g = blurred(p + inward * amount, tone.x).g;
      c.b = blurred(p + inward * amount * (1.0 - split), tone.x).b;
    } else {
      c = blurred(p + inward * amount, tone.x);
    }
    c = saturateBy(c, tone.y);
    c = (c - 0.5) * tone.z + 0.5;
    c *= tone.w;
    c = saturateBy(c, uMore[i].x);
    float a = clamp(0.5 - d * uScale, 0.0, 1.0);
    outColor = vec4(clamp(c, 0.0, 1.0) * a, a);
    return;
  }
  outColor = vec4(0.0);
}`;

function createWebGLRefraction(canvas) {
  let gl = null;
  try {
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  } catch {
    return null;
  }
  if (!gl) return null;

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
  const vs = compile(gl.VERTEX_SHADER, GL_VERT);
  const fs = compile(gl.FRAGMENT_SHADER, GL_FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const at = (n) => gl.getUniformLocation(prog, n);
  const u = {
    res: at("uRes"),
    scale: at("uScale"),
    stage: at("uStage"),
    count: at("uCount"),
    rect: at("uRect"),
    shape: at("uShape"),
    tone: at("uTone"),
    more: at("uMore"),
  };

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const rectArr = new Float32Array(MAX_SURFACES * 4);
  const shapeArr = new Float32Array(MAX_SURFACES * 4);
  const toneArr = new Float32Array(MAX_SURFACES * 4);
  const moreArr = new Float32Array(MAX_SURFACES * 2);

  return {
    draw(bgCanvas, cssW, cssH, surfaces) {
      if (!bgCanvas || !bgCanvas.width || !bgCanvas.height || cssW < 2 || cssH < 2) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(cssW * dpr));
      const h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      try {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bgCanvas);
      } catch {
        return false;
      }
      const list = surfaces.slice(0, MAX_SURFACES);
      list.forEach((s, i) => {
        rectArr.set([s.x, s.y, s.w, s.h], i * 4);
        shapeArr.set([s.radius, s.rim, s.edge, s.power], i * 4);
        toneArr.set([s.blur, s.saturate, s.contrast, s.brightness], i * 4);
        moreArr.set([s.keep, s.dispersion], i * 2);
      });
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.scale, dpr);
      gl.uniform2f(u.stage, cssW, cssH);
      gl.uniform1i(u.count, list.length);
      gl.uniform4fv(u.rect, rectArr);
      gl.uniform4fv(u.shape, shapeArr);
      gl.uniform4fv(u.tone, toneArr);
      gl.uniform2fv(u.more, moreArr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    destroy() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

// ============================================================================
// 4. 四种纯 Canvas 自绘原创底图（零 Apple 壁纸）
// ============================================================================

const SCENES = [
  { id: "paper", label: "暖纸网格" },
  { id: "ocean", label: "深海流光" },
  { id: "poster", label: "几何海报" },
  { id: "type", label: "高对比排版" },
];

function drawScene(ctx, w, h, sceneId, isDark, timeSec) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (sceneId === "paper") {
    // 暖纸网格：左浅暖纸建筑制图网格 + 右深墨色几何体块，便于拖动观察网格弯折与深浅墨色切换
    const bg = ctx.createLinearGradient(0, 0, w, h);
    if (isDark) {
      bg.addColorStop(0, "#23211e");
      bg.addColorStop(0.55, "#191815");
      bg.addColorStop(1, "#121318");
    } else {
      bg.addColorStop(0, "#f7f2e7");
      bg.addColorStop(0.55, "#eee6d6");
      bg.addColorStop(1, "#e5dac5");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 右侧深色对比块（让浅色主题下也能在同一画布上观察暗区切换浅墨）
    ctx.fillStyle = isDark ? "#eae3d2" : "#18202c";
    ctx.beginPath();
    ctx.moveTo(w * 0.58, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.48, h);
    ctx.closePath();
    ctx.fill();

    // 暖陶土与钴蓝双斜带（穿过主玻璃边缘，静止即见棱边折射与色散）
    ctx.fillStyle = "#c9582e";
    ctx.beginPath();
    ctx.moveTo(w * 0.48, 0);
    ctx.lineTo(w * 0.56, 0);
    ctx.lineTo(w * 0.45, h);
    ctx.lineTo(w * 0.37, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2558e8";
    ctx.beginPath();
    ctx.moveTo(w * 0.38, 0);
    ctx.lineTo(w * 0.425, 0);
    ctx.lineTo(w * 0.315, h);
    ctx.lineTo(w * 0.27, h);
    ctx.closePath();
    ctx.fill();

    // 精细毫米制图网格（加深线条让折射弯折一目了然）
    const step = 20;
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += step) {
      const major = x % 100 === 0;
      ctx.strokeStyle = major
        ? (isDark ? "rgba(255,248,235,0.26)" : "rgba(24,32,44,0.26)")
        : (isDark ? "rgba(255,248,235,0.11)" : "rgba(24,32,44,0.12)");
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      const major = y % 100 === 0;
      ctx.strokeStyle = major
        ? (isDark ? "rgba(255,248,235,0.26)" : "rgba(24,32,44,0.26)")
        : (isDark ? "rgba(255,248,235,0.11)" : "rgba(24,32,44,0.12)");
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    // 几何规尺同心圆与色块标尺
    ctx.strokeStyle = isDark ? "rgba(24,32,44,0.34)" : "rgba(255,248,235,0.28)";
    ctx.lineWidth = 1.75;
    for (const r of [42, 76, 110]) {
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.52, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 左下色标条（避开底栏提示胶囊）
    const swatches = ["#2050d8", "#4f86f7", "#e6aa38", "#c9582e", "#2d6a4f"];
    const swW = Math.min(26, w * 0.055);
    swatches.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.fillRect(20 + idx * (swW + 4), h - 68, swW, 16);
    });

    // 等宽标注文字
    ctx.font = '600 11px "Geist Mono", ui-monospace, monospace';
    ctx.fillStyle = isDark ? "rgba(247,242,231,0.72)" : "rgba(24,32,44,0.70)";
    ctx.fillText("OPTICAL GRID · n = 1.52", 20, 26);
    ctx.fillStyle = isDark ? "rgba(24,32,44,0.80)" : "rgba(247,242,231,0.80)";
    const rightTag = isDark ? "LIGHT PATCH · AA 4.5:1" : "DARK PATCH · AA 4.5:1";
    ctx.fillText(rightTag, Math.max(w * 0.58, w - 168), 26);
  } else if (sceneId === "ocean") {
    // 深海流光：深蓝海渊与流动极光光带 + 右上亮光晕
    const t = timeSec * 0.45;
    const base = ctx.createLinearGradient(0, h, w, 0);
    base.addColorStop(0, "#071422");
    base.addColorStop(0.48, "#0c2d48");
    base.addColorStop(0.82, "#1c6788");
    base.addColorStop(1, "#d9eff7");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // 亮月光晕（右上浅区）
    const orbX = w * (0.78 + Math.sin(t * 0.6) * 0.03);
    const orbY = h * (0.24 + Math.cos(t * 0.5) * 0.04);
    const orb = ctx.createRadialGradient(orbX, orbY, 12, orbX, orbY, Math.max(w, h) * 0.48);
    orb.addColorStop(0, "rgba(255, 250, 240, 0.96)");
    orb.addColorStop(0.32, "rgba(186, 234, 246, 0.72)");
    orb.addColorStop(0.68, "rgba(56, 152, 204, 0.18)");
    orb.addColorStop(1, "rgba(12, 45, 72, 0)");
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    // 流动流光色带
    const bands = [
      { y: 0.34, amp: 24, freq: 1.6, col: "rgba(92, 225, 230, 0.55)", lw: 26 },
      { y: 0.54, amp: 30, freq: 1.2, col: "rgba(244, 188, 114, 0.62)", lw: 22 },
      { y: 0.72, amp: 20, freq: 2.1, col: "rgba(96, 148, 255, 0.52)", lw: 30 },
    ];
    for (const b of bands) {
      ctx.beginPath();
      for (let x = -10; x <= w + 10; x += 12) {
        const y = h * b.y + Math.sin((x / w) * Math.PI * b.freq + t) * b.amp + Math.cos((x / w) * Math.PI * 2.4 - t * 0.7) * 10;
        if (x === -10) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = b.col;
      ctx.lineWidth = b.lw;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // 细折射参考线
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i += 1) {
      const y = (h / 6) * i;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const dy = Math.sin(x * 0.02 + t + i) * 6;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
    }
  } else if (sceneId === "poster") {
    // 几何海报：瑞士现代主义高饱和几何块 + 斜纹与同心环，色散与折射最明显
    ctx.fillStyle = "#f5f1e6";
    ctx.fillRect(0, 0, w, h);

    // 左侧钴蓝大块
    ctx.fillStyle = "#1f4ed8";
    ctx.fillRect(0, 0, w * 0.34, h);

    // 底部深碳黑块
    ctx.fillStyle = "#14161c";
    ctx.fillRect(w * 0.34, h * 0.56, w * 0.66, h * 0.44);

    // 朱红半圆
    ctx.fillStyle = "#df4826";
    ctx.beginPath();
    ctx.arc(w * 0.34, h * 0.56, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // 暖金圆环与斜线带
    ctx.fillStyle = "#eba82a";
    ctx.fillRect(w * 0.62, 0, w * 0.16, h * 0.56);

    // 光学斜条纹（凸显边缘折射）
    ctx.save();
    ctx.beginPath();
    ctx.rect(w * 0.34, 0, w * 0.28, h * 0.56);
    ctx.clip();
    ctx.strokeStyle = "#14161c";
    ctx.lineWidth = 7;
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(w * 0.34 + x, 0);
      ctx.lineTo(w * 0.34 + x - h * 0.6, h * 0.6);
      ctx.stroke();
    }
    ctx.restore();

    // 右下亮色同心圆
    ctx.strokeStyle = "#f5f1e6";
    ctx.lineWidth = 5;
    for (const r of [24, 48, 72, 96]) {
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.78, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 左侧白色细竖标尺
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    for (let y = 24; y < h - 24; y += 16) {
      ctx.fillRect(18, y, y % 48 === 0 ? 28 : 14, 2);
    }
  } else {
    // 高对比排版：50/50 昼夜排版标本，跨中线拖动即刻检验自适应深浅墨色与文字折射
    const half = Math.round(w * 0.5);
    ctx.fillStyle = "#faf7f0";
    ctx.fillRect(0, 0, half, h);
    ctx.fillStyle = "#14161b";
    ctx.fillRect(half, 0, w - half, h);

    // 中线彩色高对比条
    ctx.fillStyle = "#2558e8";
    ctx.fillRect(half - 3, 0, 3, h);
    ctx.fillStyle = "#e06d2b";
    ctx.fillRect(half, 0, 3, h);

    // 基线辅助线
    for (let y = 28; y < h; y += 28) {
      ctx.fillStyle = "rgba(20,22,27,0.08)";
      ctx.fillRect(16, y, half - 32, 1);
      ctx.fillStyle = "rgba(250,247,240,0.10)";
      ctx.fillRect(half + 16, y, w - half - 32, 1);
    }

    // 左半：白底深字大号衬线与等宽标本
    ctx.fillStyle = "#14161b";
    ctx.font = `700 ${Math.round(Math.min(72, w * 0.13))}px Georgia, "Noto Serif SC", serif`;
    ctx.fillText("Aa", 22, 92);
    ctx.font = '600 13px "Geist Mono", ui-monospace, monospace';
    ctx.fillText("LIGHT SURFACE", 24, 128);
    ctx.font = '500 15px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText("折射边缘沿法线向内弯折", 24, 168);
    ctx.fillText("中心视野保持平直通透", 24, 196);
    ctx.fillStyle = "#c9582e";
    ctx.font = '600 12px "Geist Mono", ui-monospace, monospace';
    ctx.fillText("LUMA 0.94 → DARK INK", 24, h - 52);

    // 右半：黑底亮字大号衬线与等宽标本
    ctx.fillStyle = "#faf7f0";
    ctx.font = `700 ${Math.round(Math.min(72, w * 0.13))}px Georgia, "Noto Serif SC", serif`;
    ctx.fillText("Gg", half + 22, 92);
    ctx.font = '600 13px "Geist Mono", ui-monospace, monospace';
    ctx.fillText("DARK SURFACE", half + 24, 128);
    ctx.font = '500 15px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText("暗区自动切换烟熏深玻", half + 24, 168);
    ctx.fillText("浅墨叠加保底 4.5:1 对比", half + 24, 196);
    ctx.fillStyle = "#6ea0ff";
    ctx.font = '600 12px "Geist Mono", ui-monospace, monospace';
    ctx.fillText("LUMA 0.09 → LIGHT INK", half + 24, h - 52);
  }

  ctx.restore();
}

// ============================================================================
// 5. 材质与预设定义（faithful to kubai087/glasswork）
// ============================================================================

const BASE_MATERIALS = {
  light: {
    tint: "#ffffff",
    opacity: 1,
    thin: 0.06,
    dense: 0.22,
    blur: 2,
    saturation: 1.8,
    brightness: 1.06,
    contrast: 1,
    rimLight: 1,
    bevel: 1,
    shadow: 1,
  },
  dark: {
    tint: "#1e1e22",
    opacity: 1,
    thin: 0.16,
    dense: 0.38,
    blur: 2,
    saturation: 1.6,
    brightness: 0.8,
    contrast: 1,
    rimLight: 1,
    bevel: 1,
    shadow: 1,
  },
};

const PRESETS = {
  lumno: {
    label: "经典",
    lens: true,
    rim: 40,
    edge: 1.1,
    power: 2.6,
    dispersion: 0.15,
    blur: 2,
    light: {},
    dark: {},
  },
  clear: {
    label: "净玻",
    lens: true,
    rim: 44,
    edge: 1.15,
    power: 2.5,
    dispersion: 0.16,
    blur: 1.5,
    light: { thin: 0, dense: 0.06, bevel: 1.15 },
    dark: { thin: 0.04, dense: 0.14, bevel: 1.15 },
  },
  frosted: {
    label: "磨砂",
    lens: false,
    rim: 28,
    edge: 0.4,
    power: 2.6,
    dispersion: 0,
    blur: 22,
    light: { thin: 0.42, dense: 0.68, saturation: 1.7, contrast: 0.72, brightness: 1.14, bevel: 0.45 },
    dark: { thin: 0.26, dense: 0.5, saturation: 1.5, contrast: 0.84, brightness: 0.74, bevel: 0.45 },
  },
  thick: {
    label: "厚切",
    lens: true,
    rim: 64,
    edge: 1.6,
    power: 2.0,
    dispersion: 0.24,
    blur: 2,
    light: { rimLight: 1.4, bevel: 1.8 },
    dark: { rimLight: 1.4, bevel: 1.8 },
  },
  vivid: {
    label: "流彩",
    lens: true,
    rim: 46,
    edge: 1.25,
    power: 2.4,
    dispersion: 0.22,
    blur: 2,
    light: { thin: 0.03, dense: 0.14, saturation: 2.35 },
    dark: { thin: 0.12, dense: 0.28, saturation: 2.15 },
  },
};

const EDGES = {
  light: {
    rim: [
      ["inset 1.5px 1.5px 1px -1px", [255, 255, 255], 1],
      ["inset -1.5px -1.5px 1px -1px", [255, 255, 255], 0.6],
      ["inset 0 0 0 0.5px", [255, 255, 255], 0.3],
    ],
    shadow: [
      ["0 0 0 0.5px", [0, 0, 0], 0.12],
      ["0 4px 16px", [0, 0, 0], 0.1],
    ],
    bevel: [
      ["inset 0 6px 8px -6px", [255, 255, 255], 0.5],
      ["inset 4px 0 8px -6px", [255, 255, 255], 0.22],
      ["inset -4px 0 8px -6px", [255, 255, 255], 0.12],
      ["inset 0 -6px 8px -6px", [0, 0, 0], 0.06],
    ],
  },
  dark: {
    rim: [
      ["inset 1px 1px 0.5px -0.5px", [255, 255, 255], 0.46],
      ["inset -1px -1px 0.5px -0.5px", [255, 255, 255], 0.18],
      ["inset 0 0 0 0.5px", [255, 255, 255], 0.06],
    ],
    shadow: [
      ["0 0 0 0.5px", [0, 0, 0], 0.28],
      ["0 4px 14px", [0, 0, 0], 0.22],
    ],
    bevel: [
      ["inset 0 6px 8px -6px", [255, 255, 255], 0.18],
      ["inset 4px 0 8px -6px", [255, 255, 255], 0.07],
      ["inset -4px 0 8px -6px", [255, 255, 255], 0.04],
      ["inset 0 -6px 8px -6px", [0, 0, 0], 0.08],
    ],
  },
};

function rgbaStr([r, g, b], a) {
  return `rgb(${r} ${g} ${b} / ${fmtNum(clamp(a, 0, 1), 3)})`;
}

// ============================================================================
// 6. Shadow DOM 样式（严格消费 --dp-* 令牌，遵守全部红线）
// ============================================================================

const STYLE = `
:host {
  display: block;
  width: min(680px, 100%);
  max-width: 100%;
  box-sizing: border-box;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
  color: var(--dp-ink, #17181a);
  --_surface: var(--dp-surface, #ffffff);
  --_subtle: var(--dp-surface-subtle, #f3f3f1);
  --_ink: var(--dp-ink, #17181a);
  --_muted: var(--dp-muted, #6b6b70);
  --_accent: var(--dp-accent, #2558e8);
  --_line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_radius: var(--dp-radius, 16px);
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --_shadow-shell:
    0 1px 2px rgba(23, 24, 26, 0.04),
    0 10px 28px -12px rgba(23, 24, 26, 0.12);
}

:host([theme="dark"]) {
  color: var(--dp-ink, #f2f2f0);
  --_surface: var(--dp-surface, #1c1d21);
  --_subtle: var(--dp-surface-subtle, #26282e);
  --_ink: var(--dp-ink, #f2f2f0);
  --_muted: var(--dp-muted, #9a9aa0);
  --_accent: var(--dp-accent, #5b8cff);
  --_line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_shadow-shell:
    0 1px 2px rgba(0, 0, 0, 0.35),
    0 14px 36px -14px rgba(0, 0, 0, 0.52);
}

*, *::before, *::after {
  box-sizing: border-box;
}

.shell {
  width: 100%;
  background: var(--_surface);
  color: var(--_ink);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
  box-shadow: var(--_shadow-shell);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
}

/* 顶部切换条：底图 + 预设 */
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.seg {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: calc(var(--_radius) * 0.65);
  background: var(--_subtle);
  border: 1px solid var(--_line);
  max-width: 100%;
}

.seg-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--_muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  padding: 6px 10px;
  border-radius: calc(var(--_radius) * 0.45);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms var(--_ease-out), color 160ms var(--_ease-out), box-shadow 160ms var(--_ease-out);
}

.seg-btn[aria-pressed="true"] {
  background: var(--_surface);
  color: var(--_ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 0 0 0.5px var(--_line);
}

.seg-btn:active {
  transform: scale(0.97);
}

.seg-btn:focus-visible,
.btn:focus-visible,
.glass:focus-visible,
.slider-input:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 2px;
}

/* 光学演示舞台 */
.viewport {
  position: relative;
  width: 100%;
  height: 320px;
  border-radius: calc(var(--_radius) * 0.78);
  border: 1px solid var(--_line);
  overflow: hidden;
  user-select: none;
  touch-action: none;
  background: var(--_subtle);
}

.bg-canvas,
.refract-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

.refract-canvas[hidden] {
  display: none;
}

.svg-bin {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

/* 核心液态玻璃材质（ported from glass.css） */
.glass {
  --m-tint: #ffffff;
  --m-k: 1;
  --m-thin: 0.06;
  --m-dense: 0.22;
  --m-blur: 2;
  --m-sat: 1.8;
  --m-bri: 1.06;
  --m-con: 1;
  --m-catch: 1;
  --m-bevel: 1;
  --m-shadow: 1;
  --density: 0.3;
  --keep: 1;
  --floor: 0;
  --ink: rgba(0, 0, 0, 0.88);
  --ink-2: rgba(48, 48, 54, 0.72);
  --well: rgba(0, 0, 0, 0.14);
  --blend: multiply;
  --veil-k: min(1, var(--m-k));
  --tint-a: min(0.95, max(var(--floor), calc((var(--m-thin) + (var(--m-dense) - var(--m-thin)) * var(--density)) * var(--m-k))));
  --filter:
    blur(calc(var(--m-blur) * 1px))
    saturate(var(--m-sat))
    contrast(calc(1 + (var(--m-con) - 1) * var(--veil-k)))
    brightness(calc(1 + (var(--m-bri) - 1) * var(--veil-k)))
    saturate(var(--keep));

  position: absolute;
  left: 0;
  top: 0;
  transform: translate3d(var(--tx, 0px), var(--ty, 0px), 0);
  color: var(--ink);
  background: color-mix(in srgb, var(--m-tint) calc(var(--tint-a) * 100%), transparent);
  -webkit-backdrop-filter: var(--filter);
  backdrop-filter: var(--filter) var(--glass-lens, );
  isolation: isolate;
  cursor: grab;
  box-shadow:
    inset 1.5px 1.5px 1px -1px rgb(255 255 255 / calc(1 * var(--m-catch))),
    inset -1.5px -1.5px 1px -1px rgb(255 255 255 / calc(0.6 * var(--m-catch))),
    inset 0 0 0 0.5px rgb(255 255 255 / calc(0.32 * var(--m-catch))),
    0 0 0 0.5px rgb(0 0 0 / calc(0.12 * var(--m-shadow))),
    0 6px 20px rgb(0 0 0 / calc(0.14 * var(--m-shadow))),
    inset 0 6px 8px -6px rgb(255 255 255 / calc(0.5 * var(--veil-k) * var(--m-bevel))),
    inset 4px 0 8px -6px rgb(255 255 255 / calc(0.22 * var(--veil-k) * var(--m-bevel))),
    inset -4px 0 8px -6px rgb(255 255 255 / calc(0.12 * var(--veil-k) * var(--m-bevel))),
    inset 0 -6px 8px -6px rgb(0 0 0 / calc(0.06 * var(--veil-k) * var(--m-bevel)));
  transition:
    background-color 360ms var(--_ease-out),
    color 360ms var(--_ease-out),
    box-shadow 360ms var(--_ease-out);
}

.glass[data-kind="dark"] {
  --m-tint: #1e1e22;
  --m-thin: 0.16;
  --m-dense: 0.38;
  --m-sat: 1.6;
  --m-bri: 0.8;
  --ink: rgba(255, 255, 255, 0.94);
  --ink-2: rgba(235, 235, 245, 0.68);
  --well: rgba(255, 255, 255, 0.22);
  --blend: plus-lighter;
  box-shadow:
    inset 1px 1px 0.5px -0.5px rgb(255 255 255 / calc(0.48 * var(--m-catch))),
    inset -1px -1px 0.5px -0.5px rgb(255 255 255 / calc(0.2 * var(--m-catch))),
    inset 0 0 0 0.5px rgb(255 255 255 / calc(0.08 * var(--m-catch))),
    0 0 0 0.5px rgb(0 0 0 / calc(0.32 * var(--m-shadow))),
    0 6px 18px rgb(0 0 0 / calc(0.26 * var(--m-shadow))),
    inset 0 6px 8px -6px rgb(255 255 255 / calc(0.18 * var(--veil-k) * var(--m-bevel))),
    inset 4px 0 8px -6px rgb(255 255 255 / calc(0.07 * var(--veil-k) * var(--m-bevel))),
    inset -4px 0 8px -6px rgb(255 255 255 / calc(0.04 * var(--veil-k) * var(--m-bevel))),
    inset 0 -6px 8px -6px rgb(0 0 0 / calc(0.08 * var(--veil-k) * var(--m-bevel)));
}

/* WebGL2 折射模式：玻璃自身关闭 backdrop-filter，由底层 refract-canvas 统一绘制折射 */
.viewport[data-refract="webgl"] .glass {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}

.viewport[data-tuning="1"] .glass {
  transition: none;
}

.glass[data-dragging="1"] {
  cursor: grabbing;
}

.glass::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    circle 120px at var(--gx, 50%) var(--gy, 25%),
    rgba(255, 255, 255, 0.34),
    transparent 70%
  );
  transition: opacity 220ms var(--_ease-out);
}

.glass-slab {
  width: min(252px, calc(100% - 28px));
  padding: 16px 18px;
  border-radius: 26px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.glass-pill {
  padding: 10px 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 24px);
}

.ink {
  mix-blend-mode: var(--blend);
}

.ink-2 {
  color: var(--ink-2);
  mix-blend-mode: var(--blend);
}

.slab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
}

.badge-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.badge-dot i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  display: inline-block;
}

.slab-title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.25;
}

.slab-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
}

.slab-meter {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.meter-track {
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: var(--well);
  overflow: hidden;
}

.meter-fill {
  height: 100%;
  width: 35%;
  border-radius: inherit;
  background: currentColor;
  transition: width 240ms var(--_ease-out);
}

.pill-text {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.stage-hint {
  position: absolute;
  left: 10px;
  bottom: 10px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.3;
  color: rgba(255, 255, 255, 0.92);
  background: rgba(20, 22, 27, 0.56);
  pointer-events: none;
  font-variant-numeric: tabular-nums;
}

/* 实时参数滑块区 */
.controls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.control-card {
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.slider-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.slider-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--_muted);
}

.slider-val {
  font-size: 12px;
  font-weight: 600;
  color: var(--_ink);
  font-variant-numeric: tabular-nums;
  font-family: "Geist Mono", ui-monospace, monospace;
}

.slider-input {
  width: 100%;
  margin: 0;
  accent-color: var(--_accent);
  cursor: pointer;
}

/* 底部动作栏 */
.footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.btn {
  appearance: none;
  border: 1px solid var(--_line);
  background: var(--_subtle);
  color: var(--_ink);
  font: inherit;
  font-size: 12px;
  font-weight: 550;
  line-height: 1.2;
  padding: 7px 12px;
  border-radius: calc(var(--_radius) * 0.55);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 160ms var(--_ease-out), border-color 160ms var(--_ease-out), opacity 160ms var(--_ease-out);
}

.btn:active {
  transform: scale(0.97);
}

.btn-primary {
  background: var(--_accent);
  border-color: transparent;
  color: #ffffff;
}

.code-drawer {
  background: var(--_subtle);
  border: 1px solid var(--_line);
  border-radius: calc(var(--_radius) * 0.65);
  padding: 10px 12px;
  max-height: 180px;
  overflow: auto;
}

.code-drawer[hidden] {
  display: none;
}

.code-drawer pre {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, monospace;
  font-size: 11px;
  line-height: 1.5;
  color: var(--_ink);
  white-space: pre-wrap;
  word-break: break-word;
}

@media (hover: hover) and (pointer: fine) {
  .seg-btn:hover {
    color: var(--_ink);
  }
  .btn:hover {
    border-color: var(--_accent);
  }
  .btn-primary:hover {
    opacity: 0.92;
  }
  .glass:hover::after {
    opacity: 1;
  }
}

@media (max-width: 520px) {
  .shell {
    padding: 10px;
    gap: 10px;
  }
  .viewport {
    height: 272px;
  }
  .controls {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .seg-btn {
    padding: 5px 8px;
    font-size: 11.5px;
  }
  .glass-slab {
    width: min(216px, calc(100% - 20px));
    padding: 12px 14px;
    border-radius: 22px;
  }
  .slab-title {
    font-size: 14.5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .glass,
  .glass::after,
  .meter-fill,
  .seg-btn,
  .btn {
    transition: none;
  }
}

:host([reduced-motion]) .glass,
:host([reduced-motion]) .glass::after,
:host([reduced-motion]) .meter-fill,
:host([reduced-motion]) .seg-btn,
:host([reduced-motion]) .btn {
  transition: none;
}

@media (prefers-reduced-transparency: reduce) {
  .glass {
    background: color-mix(in srgb, var(--m-tint) 95%, transparent);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
`;

// ============================================================================
// 7. Web Component 定义：<dp-glasswork-lens>
// ============================================================================

const INK_MODES = [
  { id: "auto", label: "自动墨色" },
  { id: "theme", label: "随主题" },
  { id: "light", label: "浅玻" },
  { id: "dark", label: "深玻" },
];

class DpGlassworkLens extends HTMLElement {
  static get observedAttributes() {
    return ["theme", "scene", "preset", "ink", "rim", "edge", "blur", "dispersion", "refraction", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._state = {
      scene: "paper",
      preset: "lumno",
      ink: "auto",
      rim: 40,
      edge: 1.1,
      power: 2.6,
      dispersion: 0.15,
      blur: 2,
      refraction: true,
    };

    // 两块可拖动玻璃块的相对位置（归一化 0-1，resize 时自适应不越界）
    this._panes = [
      { id: "slab", nx: 0.06, ny: 0.16, radius: 26, kind: "light", density: 0.25, keep: 1, floor: 0, lum: 0.85, ratio: 9.2, svgLens: null, svgKey: "" },
      { id: "pill", nx: 0.54, ny: 0.70, radius: 999, kind: "dark", density: 0.35, keep: 1, floor: 0, lum: 0.15, ratio: 10.4, svgLens: null, svgKey: "" },
    ];

    this._sampler = createSampler();
    this._webgl = null;
    this._engine = "css"; // "webgl" | "svg" | "css"
    this._raf = 0;
    this._animStart = performance.now();
    this._ro = null;
    this._tuningTimer = 0;
    this._copyTimer = 0;
    this._glideRaf = 0;
    this._built = false;
  }

  get _isDark() {
    return this.getAttribute("theme") === "dark";
  }

  get _reducedMotion() {
    if (this.hasAttribute("reduced-motion")) return true;
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  }

  connectedCallback() {
    if (!this._built) {
      this._build();
      this._built = true;
    }
    this._syncFromAttributes();
    this._initEngine();
    this._observeResize();
    this._renderAll(true);
    this._startLoopIfNeeded();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    cancelAnimationFrame(this._glideRaf);
    clearTimeout(this._tuningTimer);
    clearTimeout(this._copyTimer);
    this._ro?.disconnect();
    this._webgl?.destroy();
    this._webgl = null;
    this._clearSvgLenses();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._built) return;
    this._syncFromAttributes();
    this._renderAll(true);
    this._startLoopIfNeeded();
  }

  _syncFromAttributes() {
    const s = this._state;
    const attrScene = this.getAttribute("scene");
    if (attrScene && SCENES.some((item) => item.id === attrScene)) s.scene = attrScene;

    const attrPreset = this.getAttribute("preset");
    if (attrPreset && PRESETS[attrPreset] && attrPreset !== s.preset) {
      this._applyPresetState(attrPreset);
    }

    const attrInk = this.getAttribute("ink");
    if (attrInk && INK_MODES.some((m) => m.id === attrInk)) s.ink = attrInk;

    const numAttr = (k, lo, hi) => {
      if (!this.hasAttribute(k)) return;
      const v = Number(this.getAttribute(k));
      if (Number.isFinite(v)) s[k] = clamp(v, lo, hi);
    };
    numAttr("rim", 8, 80);
    numAttr("edge", 0, 2.2);
    numAttr("blur", 0, 30);
    numAttr("dispersion", 0, 0.35);

    const attrRef = this.getAttribute("refraction");
    if (attrRef === "off" || attrRef === "false") s.refraction = false;
    else if (attrRef === "on" || attrRef === "true") s.refraction = true;

    this._syncControlsUi();
  }

  _applyPresetState(presetId) {
    const p = PRESETS[presetId];
    if (!p) return;
    this._state.preset = presetId;
    this._state.refraction = p.lens;
    this._state.rim = p.rim;
    this._state.edge = p.edge;
    this._state.power = p.power;
    this._state.dispersion = p.dispersion;
    this._state.blur = p.blur;
  }

  _materialFor(kind) {
    const p = PRESETS[this._state.preset] || PRESETS.lumno;
    return {
      ...BASE_MATERIALS[kind],
      ...(p[kind] || {}),
      blur: this._state.blur,
    };
  }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="shell">
        <div class="topbar">
          <div class="seg" role="group" aria-label="演示底图" data-group="scene">
            ${SCENES.map((sc) => `<button type="button" class="seg-btn" data-scene="${sc.id}" aria-pressed="${sc.id === "paper"}">${sc.label}</button>`).join("")}
          </div>
          <div class="seg" role="group" aria-label="材质预设" data-group="preset">
            ${Object.entries(PRESETS).map(([id, p]) => `<button type="button" class="seg-btn" data-preset="${id}" aria-pressed="${id === "lumno"}">${p.label}</button>`).join("")}
          </div>
        </div>

        <div class="viewport" data-dp-clip-ok="1">
          <canvas class="bg-canvas" aria-hidden="true"></canvas>
          <canvas class="refract-canvas" aria-hidden="true" hidden></canvas>
          <div class="svg-bin" aria-hidden="true"></div>

          <div class="glass glass-slab" data-pane="slab" data-kind="light" tabindex="0" role="group" aria-label="主液态玻璃块，可拖动或用方向键移动，双击复位">
            <div class="slab-head">
              <span class="badge-dot ink"><i></i><span data-field="slab-kind">浅玻 · 深墨</span></span>
              <span class="ink-2" data-field="slab-metric">L 0.85 · AA 9.2:1</span>
            </div>
            <p class="slab-title ink">厚边缘液态玻璃</p>
            <p class="slab-desc ink-2">拖过明暗交界：棱边向内弯折背景并随亮度自动切换深浅墨色。</p>
            <div class="slab-meter ink-2">
              <span data-field="slab-density">密度 24%</span>
              <div class="meter-track"><div class="meter-fill" data-field="slab-bar"></div></div>
              <span data-field="slab-rim">40px</span>
            </div>
          </div>

          <div class="glass glass-pill" data-pane="pill" data-pill="1" data-kind="dark" tabindex="0" role="group" aria-label="胶囊液态玻璃块，可拖动或用方向键移动，双击复位">
            <span class="badge-dot ink"><i></i><span class="pill-text" data-field="pill-label">40px · 色散 15%</span></span>
          </div>

          <div class="stage-hint" data-field="engine-hint">拖动玻璃块 · 双击复位</div>
        </div>

        <div class="controls">
          <label class="control-card">
            <span class="slider-head">
              <span class="slider-label">棱边厚度 (rim)</span>
              <span class="slider-val" data-val="rim">40 px</span>
            </span>
            <input class="slider-input" type="range" data-param="rim" min="8" max="80" step="1" value="40" aria-label="棱边厚度">
          </label>
          <label class="control-card">
            <span class="slider-head">
              <span class="slider-label">折射强度 (edge)</span>
              <span class="slider-val" data-val="edge">1.10×</span>
            </span>
            <input class="slider-input" type="range" data-param="edge" min="0" max="2.2" step="0.05" value="1.1" aria-label="折射强度">
          </label>
          <label class="control-card">
            <span class="slider-head">
              <span class="slider-label">背景模糊 (blur)</span>
              <span class="slider-val" data-val="blur">2.0 px</span>
            </span>
            <input class="slider-input" type="range" data-param="blur" min="0" max="30" step="0.5" value="2" aria-label="背景模糊">
          </label>
          <label class="control-card">
            <span class="slider-head">
              <span class="slider-label">边缘色散 (dispersion)</span>
              <span class="slider-val" data-val="dispersion">15%</span>
            </span>
            <input class="slider-input" type="range" data-param="dispersion" min="0" max="0.35" step="0.01" value="0.15" aria-label="边缘色散">
          </label>
        </div>

        <div class="footer">
          <div class="seg" role="group" aria-label="墨色自适应模式" data-group="ink">
            ${INK_MODES.map((m) => `<button type="button" class="seg-btn" data-ink="${m.id}" aria-pressed="${m.id === "auto"}">${m.label}</button>`).join("")}
          </div>
          <div class="actions">
            <button type="button" class="btn" data-action="refraction" aria-pressed="true">折射：开</button>
            <button type="button" class="btn" data-action="reset">复位</button>
            <button type="button" class="btn" data-action="toggle-code" aria-expanded="false">查看 CSS</button>
            <button type="button" class="btn btn-primary" data-action="copy">复制 CSS</button>
          </div>
        </div>

        <div class="code-drawer" hidden>
          <pre><code data-field="css-code"></code></pre>
        </div>
      </div>
    `;

    this._els = {
      viewport: root.querySelector(".viewport"),
      bgCanvas: root.querySelector(".bg-canvas"),
      refractCanvas: root.querySelector(".refract-canvas"),
      svgBin: root.querySelector(".svg-bin"),
      slab: root.querySelector('[data-pane="slab"]'),
      pill: root.querySelector('[data-pane="pill"]'),
      slabKind: root.querySelector('[data-field="slab-kind"]'),
      slabMetric: root.querySelector('[data-field="slab-metric"]'),
      slabDensity: root.querySelector('[data-field="slab-density"]'),
      slabBar: root.querySelector('[data-field="slab-bar"]'),
      slabRim: root.querySelector('[data-field="slab-rim"]'),
      pillLabel: root.querySelector('[data-field="pill-label"]'),
      engineHint: root.querySelector('[data-field="engine-hint"]'),
      refBtn: root.querySelector('[data-action="refraction"]'),
      codeBtn: root.querySelector('[data-action="toggle-code"]'),
      copyBtn: root.querySelector('[data-action="copy"]'),
      codeDrawer: root.querySelector(".code-drawer"),
      cssCode: root.querySelector('[data-field="css-code"]'),
    };
    this._bgCtx = this._els.bgCanvas.getContext("2d");

    this._bindEvents();
  }

  _bindEvents() {
    const root = this.shadowRoot;

    // 底图切换
    root.querySelectorAll("[data-scene]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._state.scene = btn.dataset.scene;
        this._syncControlsUi();
        this._renderAll(true);
        this._startLoopIfNeeded();
        this._emitChange();
      });
    });

    // 预设切换
    root.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._applyPresetState(btn.dataset.preset);
        this._syncControlsUi();
        this._renderAll(true);
        this._emitChange();
      });
    });

    // 墨色模式切换
    root.querySelectorAll("[data-ink]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._state.ink = btn.dataset.ink;
        this._syncControlsUi();
        this._renderAll(false);
        this._emitChange();
      });
    });

    // 滑块调节
    root.querySelectorAll("[data-param]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.dataset.param;
        this._state[key] = Number(input.value);
        this._markTuning();
        this._syncControlsUi();
        this._renderAll(false);
        this._emitChange();
      });
    });

    // 折射开关
    this._els.refBtn.addEventListener("click", () => {
      this._state.refraction = !this._state.refraction;
      this._syncControlsUi();
      this._renderAll(false);
      this._emitChange();
    });

    // 复位位置
    root.querySelector('[data-action="reset"]').addEventListener("click", () => this.reset());

    // 展开/收起 CSS 代码预览
    this._els.codeBtn.addEventListener("click", () => {
      const open = this._els.codeDrawer.hidden;
      this._els.codeDrawer.hidden = !open;
      this._els.codeBtn.setAttribute("aria-expanded", String(open));
      if (open) this._els.cssCode.textContent = this.exportCss();
    });

    // 复制 CSS
    this._els.copyBtn.addEventListener("click", () => this.copyCss());

    // 为两块玻璃绑定指针拖动、双击复位、悬停高光与键盘微调
    this._bindPane(this._els.slab, this._panes[0]);
    this._bindPane(this._els.pill, this._panes[1]);
  }

  _bindPane(el, pane) {
    let drag = null;

    el.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      cancelAnimationFrame(this._glideRaf);
      const vp = this._els.viewport.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      drag = {
        id: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        baseX: box.left - vp.left,
        baseY: box.top - vp.top,
        w: box.width,
        h: box.height,
        vpW: vp.width,
        vpH: vp.height,
      };
      el.setPointerCapture(ev.pointerId);
      el.dataset.dragging = "1";
      ev.preventDefault();
    });

    el.addEventListener("pointermove", (ev) => {
      const box = el.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        const gx = clamp(((ev.clientX - box.left) / box.width) * 100, 0, 100);
        const gy = clamp(((ev.clientY - box.top) / box.height) * 100, 0, 100);
        el.style.setProperty("--gx", `${gx.toFixed(1)}%`);
        el.style.setProperty("--gy", `${gy.toFixed(1)}%`);
      }
      if (!drag) return;
      const pad = 10;
      const maxX = Math.max(pad, drag.vpW - drag.w - pad);
      const maxY = Math.max(pad, drag.vpH - drag.h - pad);
      const nextX = clamp(drag.baseX + (ev.clientX - drag.startX), pad, maxX);
      const nextY = clamp(drag.baseY + (ev.clientY - drag.startY), pad, maxY);
      pane.nx = drag.vpW > 0 ? nextX / drag.vpW : pane.nx;
      pane.ny = drag.vpH > 0 ? nextY / drag.vpH : pane.ny;
      this._layoutAndRefract(false);
    });

    const endDrag = () => {
      if (!drag) return;
      drag = null;
      delete el.dataset.dragging;
    };
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);

    el.addEventListener("dblclick", () => this.reset());

    el.addEventListener("keydown", (ev) => {
      const step = ev.shiftKey ? 28 : 12;
      const vpW = Math.max(1, this._els.viewport.clientWidth);
      const vpH = Math.max(1, this._els.viewport.clientHeight);
      let dx = 0;
      let dy = 0;
      if (ev.key === "ArrowLeft") dx = -step;
      else if (ev.key === "ArrowRight") dx = step;
      else if (ev.key === "ArrowUp") dy = -step;
      else if (ev.key === "ArrowDown") dy = step;
      else if (ev.key === "Home") {
        ev.preventDefault();
        this.reset();
        return;
      } else {
        return;
      }
      ev.preventDefault();
      pane.nx = clamp(pane.nx + dx / vpW, -0.05, 0.85);
      pane.ny = clamp(pane.ny + dy / vpH, -0.05, 0.85);
      this._layoutAndRefract(false);
    });
  }

  _initEngine() {
    // 优先使用 WebGL2 实时折射（跨 Chrome / Safari / Firefox 且在 Shadow DOM 下像素级一致），
    // 若设备不支持 WebGL2 则在 Chromium 走九宫格 SVG feDisplacementMap 透镜，否则优雅回退纯 CSS 玻璃。
    if (!this._webgl) {
      this._webgl = createWebGLRefraction(this._els.refractCanvas);
    }
    if (this._webgl) {
      this._engine = "webgl";
    } else if (isChromiumSvgBackdropSupported()) {
      this._engine = "svg";
    } else {
      this._engine = "css";
    }
  }

  _observeResize() {
    this._ro?.disconnect();
    this._ro = new ResizeObserver(() => {
      this._renderAll(true);
    });
    this._ro.observe(this._els.viewport);
  }

  _markTuning() {
    this._els.viewport.dataset.tuning = "1";
    clearTimeout(this._tuningTimer);
    this._tuningTimer = setTimeout(() => {
      delete this._els.viewport.dataset.tuning;
    }, 160);
  }

  _syncControlsUi() {
    const root = this.shadowRoot;
    const s = this._state;
    root.querySelectorAll("[data-scene]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.scene === s.scene));
    });
    root.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.preset === s.preset));
    });
    root.querySelectorAll("[data-ink]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.ink === s.ink));
    });

    const syncSlider = (k, text) => {
      const inp = root.querySelector(`[data-param="${k}"]`);
      const val = root.querySelector(`[data-val="${k}"]`);
      if (inp && Number(inp.value) !== s[k]) inp.value = String(s[k]);
      if (val) val.textContent = text;
    };
    syncSlider("rim", `${Math.round(s.rim)} px`);
    syncSlider("edge", `${s.edge.toFixed(2)}×`);
    syncSlider("blur", `${s.blur.toFixed(1)} px`);
    syncSlider("dispersion", `${Math.round(s.dispersion * 100)}%`);

    this._els.refBtn.setAttribute("aria-pressed", String(s.refraction));
    this._els.refBtn.textContent = s.refraction ? "折射：开" : "折射：关";

    if (!this._els.codeDrawer.hidden) {
      this._els.cssCode.textContent = this.exportCss();
    }
  }

  _startLoopIfNeeded() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this._state.scene === "ocean" && !this._reducedMotion) {
      const step = (now) => {
        if (!this.isConnected || this._state.scene !== "ocean" || this._reducedMotion) {
          this._raf = 0;
          return;
        }
        this._drawBackground((now - this._animStart) / 1000);
        this._layoutAndRefract(false);
        this._raf = requestAnimationFrame(step);
      };
      this._raf = requestAnimationFrame(step);
    }
  }

  _drawBackground(timeSec = 0) {
    const vp = this._els.viewport;
    const cssW = Math.max(1, Math.round(vp.clientWidth));
    const cssH = Math.max(1, Math.round(vp.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    const cv = this._els.bgCanvas;
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    this._bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(this._bgCtx, cssW, cssH, this._state.scene, this._isDark, timeSec);
    this._sampler.capture(cv, cssW, cssH);
  }

  _clearSvgLenses() {
    for (const pane of this._panes) {
      if (pane.svgLens) {
        pane.svgLens.svg.remove();
        pane.svgLens = null;
        pane.svgKey = "";
      }
    }
  }

  _renderAll(redrawBg) {
    if (redrawBg) {
      const t = this._state.scene === "ocean" && !this._reducedMotion
        ? (performance.now() - this._animStart) / 1000
        : 0;
      this._drawBackground(t);
    }
    this._layoutAndRefract(true);
  }

  _layoutAndRefract(updateCode) {
    const vp = this._els.viewport;
    const vpW = Math.max(1, vp.clientWidth);
    const vpH = Math.max(1, vp.clientHeight);
    const s = this._state;

    const useWebgl = this._engine === "webgl" && this._webgl;
    const useSvg = !useWebgl && this._engine === "svg" && s.refraction;

    if (useWebgl) {
      vp.dataset.refract = "webgl";
      this._els.refractCanvas.hidden = false;
    } else {
      delete vp.dataset.refract;
      this._els.refractCanvas.hidden = true;
    }

    const glSurfaces = [];

    for (const pane of this._panes) {
      const el = pane.id === "slab" ? this._els.slab : this._els.pill;
      const w = Math.max(1, el.offsetWidth);
      const h = Math.max(1, el.offsetHeight);

      // 将相对坐标夹在视口安全边界内（窄屏也不裁切文字）
      const pad = 10;
      const maxX = Math.max(pad, vpW - w - pad);
      const maxY = Math.max(pad, vpH - h - pad);
      const x = clamp(pane.nx * vpW, pad, maxX);
      const y = clamp(pane.ny * vpH, pad, maxY);
      el.style.setProperty("--tx", `${x.toFixed(1)}px`);
      el.style.setProperty("--ty", `${y.toFixed(1)}px`);

      // 采样背景亮度与纹理复杂度
      const patch = this._sampler.sample({ x: clamp(x, 0, vpW - 4), y: clamp(y, 0, vpH - 4), w: Math.min(w, vpW), h: Math.min(h, vpH) });
      const prevInk = pane.kind === "dark" ? "light" : "dark";
      let inkMode = "dark";
      if (s.ink === "auto" && patch) {
        inkMode = pickInk(patch.luminance, prevInk, 0.5, 0.05);
      } else if (s.ink === "theme") {
        inkMode = this._isDark ? "light" : "dark";
      } else if (s.ink === "light") {
        inkMode = "dark";
      } else {
        inkMode = "light";
      }
      const kind = inkMode === "light" ? "dark" : "light";
      pane.kind = kind;
      el.dataset.kind = kind;

      const mat = this._materialFor(kind);
      const tintLum = luma(hexRgb(mat.tint));
      if (patch) {
        const adapted = adaptTone(patch, inkMode);
        pane.density = adapted.density;
        pane.keep = adapted.keep;
        pane.floor = tintFloor(patch.luminance, patch.texture, inkMode, tintLum);
        pane.lum = patch.luminance;
        const effectiveAlpha = Math.min(0.95, Math.max(pane.floor, (mat.thin + (mat.dense - mat.thin) * pane.density) * mat.opacity));
        const blendedBg = patch.luminance + (tintLum - patch.luminance) * effectiveAlpha;
        pane.ratio = contrastRatio(INK_RGB[inkMode], grayRgb(blendedBg));
      }

      // 写入玻璃材质 CSS 变量
      el.style.setProperty("--m-tint", mat.tint);
      el.style.setProperty("--m-k", String(mat.opacity));
      el.style.setProperty("--m-thin", String(mat.thin));
      el.style.setProperty("--m-dense", String(mat.dense));
      el.style.setProperty("--m-blur", String(mat.blur));
      el.style.setProperty("--m-sat", String(mat.saturation));
      el.style.setProperty("--m-bri", String(mat.brightness));
      el.style.setProperty("--m-con", String(mat.contrast));
      el.style.setProperty("--m-catch", String(mat.rimLight));
      el.style.setProperty("--m-bevel", String(mat.bevel));
      el.style.setProperty("--m-shadow", String(mat.shadow));
      el.style.setProperty("--density", pane.density.toFixed(3));
      el.style.setProperty("--keep", pane.keep.toFixed(3));
      el.style.setProperty("--floor", pane.floor.toFixed(3));

      const radius = pane.id === "pill" ? Math.min(w, h) / 2 : Math.min(pane.radius, w / 2, h / 2);
      const bezel = Math.round(clamp(s.rim, 4, Math.min(w, h) / 2.2));

      if (useWebgl) {
        const veil = Math.min(1, mat.opacity);
        glSurfaces.push({
          x,
          y,
          w,
          h,
          radius,
          rim: bezel,
          edge: s.refraction ? s.edge : 0,
          power: s.power,
          blur: mat.blur,
          saturate: mat.saturation,
          contrast: 1 + (mat.contrast - 1) * veil,
          brightness: 1 + (mat.brightness - 1) * veil,
          keep: pane.keep,
          dispersion: s.refraction ? s.dispersion : 0,
        });
      } else if (useSvg) {
        const split = s.dispersion > 0.005;
        const key = `${Math.round(radius)}:${bezel}:${s.power.toFixed(2)}:${split}`;
        if (pane.svgKey !== key || !pane.svgLens) {
          pane.svgLens?.svg.remove();
          const tiles = buildLensTiles(Math.round(radius), bezel, ROUND_CORNER, s.power);
          pane.svgLens = createSvgLensFilter(this._els.svgBin, Math.round(w), Math.round(h), tiles, split);
          pane.svgKey = key;
          el.style.setProperty("--glass-lens", `url(#${pane.svgLens.id})`);
        }
        updateSvgLensFilter(pane.svgLens, Math.round(w), Math.round(h), s.edge, bezel, s.dispersion);
      } else {
        el.style.removeProperty("--glass-lens");
      }
    }

    if (useWebgl) {
      const ok = this._webgl.draw(this._els.bgCanvas, vpW, vpH, glSurfaces);
      if (!ok) {
        this._engine = isChromiumSvgBackdropSupported() ? "svg" : "css";
        delete vp.dataset.refract;
        this._els.refractCanvas.hidden = true;
      }
    } else {
      if (!useSvg) this._clearSvgLenses();
    }

    // 更新玻璃内部实时光学读数
    const slab = this._panes[0];
    this._els.slabKind.textContent = slab.kind === "dark" ? "深玻 · 浅墨" : "浅玻 · 深墨";
    this._els.slabMetric.textContent = `L ${slab.lum.toFixed(2)} · AA ${slab.ratio.toFixed(1)}:1`;
    const pct = Math.round(slab.density * 100);
    this._els.slabDensity.textContent = `密度 ${pct}%`;
    this._els.slabBar.style.width = `${clamp(pct, 6, 100)}%`;
    this._els.slabRim.textContent = s.refraction ? `${Math.round(s.rim)}px` : "平面";

    const pill = this._panes[1];
    const pillTone = pill.kind === "dark" ? "深玻" : "浅玻";
    this._els.pillLabel.textContent = s.refraction
      ? `${pillTone} · ${Math.round(s.rim)}px · 色散 ${Math.round(s.dispersion * 100)}%`
      : `${pillTone} · 磨砂 ${s.blur.toFixed(0)}px`;

    const engineLabel = useWebgl ? "WebGL2 折射" : useSvg ? "SVG 折射" : "CSS 玻璃";
    this._els.engineHint.textContent = `拖动玻璃块 · 双击复位 · ${engineLabel}`;

    if (updateCode && !this._els.codeDrawer.hidden) {
      this._els.cssCode.textContent = this.exportCss();
    }
  }

  _emitChange() {
    this.dispatchEvent(new CustomEvent("dp-glass-change", {
      bubbles: true,
      composed: true,
      detail: { ...this._state },
    }));
  }

  reset() {
    cancelAnimationFrame(this._glideRaf);
    this._panes[0].nx = 0.06;
    this._panes[0].ny = 0.16;
    this._panes[1].nx = 0.54;
    this._panes[1].ny = 0.70;
    this._layoutAndRefract(false);
  }

  replay() {
    cancelAnimationFrame(this._glideRaf);
    if (this._reducedMotion) {
      this.reset();
      return;
    }
    const startTime = performance.now();
    const duration = 1200;
    const fromX = 0.08;
    const toX = 0.44;
    const step = (now) => {
      const t = clamp((now - startTime) / duration, 0, 1);
      // 先滑向明暗交界，再平滑滑回起始位置
      const wave = Math.sin(t * Math.PI);
      const eased = 1 - Math.pow(1 - wave, 2.2);
      this._panes[0].nx = fromX + (toX - fromX) * eased;
      this._panes[0].ny = 0.16 + 0.12 * eased;
      this._layoutAndRefract(false);
      if (t < 1) this._glideRaf = requestAnimationFrame(step);
    };
    this._glideRaf = requestAnimationFrame(step);
  }

  exportCss() {
    const s = this._state;
    const density = this._panes[0]?.density ?? 0.3;
    const buildBlock = (kind, selector) => {
      const m = this._materialFor(kind);
      const veil = Math.min(1, m.opacity);
      const alpha = Math.min(0.95, (m.thin + (m.dense - m.thin) * density) * m.opacity);
      const filter = [
        `blur(${fmtNum(m.blur, 1)}px)`,
        `saturate(${Math.round(m.saturation * 100)}%)`,
        m.contrast !== 1 ? `contrast(${fmtNum(1 + (m.contrast - 1) * veil, 2)})` : "",
        m.brightness !== 1 ? `brightness(${fmtNum(1 + (m.brightness - 1) * veil, 2)})` : "",
      ].filter(Boolean).join(" ");
      const edge = EDGES[kind];
      const shadows = [
        ...edge.rim.map(([g, col, a]) => `${g} ${rgbaStr(col, a * m.rimLight)}`),
        ...edge.shadow.map(([g, col, a]) => `${g} ${rgbaStr(col, a * m.shadow)}`),
        ...edge.bevel.map(([g, col, a]) => `${g} ${rgbaStr(col, a * veil * m.bevel)}`),
      ];
      const ink = kind === "dark" ? "rgb(255 255 255 / 0.94)" : "rgb(0 0 0 / 0.86)";
      const blend = kind === "dark" ? "plus-lighter" : "multiply";
      const lensTail = s.refraction ? " var(--glass-lens,)" : "";
      return [
        `${selector} {`,
        `  border-radius: 26px;`,
        `  background: ${rgbaStr(hexRgb(m.tint), alpha)};`,
        `  -webkit-backdrop-filter: ${filter};`,
        `  backdrop-filter: ${filter}${lensTail};`,
        `  box-shadow:\n${shadows.map((line) => `    ${line}`).join(",\n")};`,
        `  color: ${ink};`,
        `}`,
        `${selector} .ink { mix-blend-mode: ${blend}; }`,
      ].join("\n");
    };

    const header = "/* Liquid glass material — ported from kubai087/glasswork (MIT License) */";
    const css = [header, buildBlock("light", ".glass"), buildBlock("dark", ".glass.is-dark")].join("\n\n");
    if (!s.refraction) return css;
    const opts = `{ rim: ${Math.round(s.rim)}, edge: ${fmtNum(s.edge, 2)}, power: ${fmtNum(s.power, 2)}, dispersion: ${fmtNum(s.dispersion, 2)} }`;
    return `${css}\n\n/* Rim lens options: liquidGlass(el, ${opts}) */`;
  }

  async copyCss() {
    const text = this.exportCss();
    if (!this._els.codeDrawer.hidden) {
      this._els.cssCode.textContent = text;
    }
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.append(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        copied = true;
      } catch {
        copied = false;
      }
    }
    this._els.copyBtn.textContent = copied ? "已复制 CSS" : "已生成 CSS";
    if (!copied) {
      this._els.codeDrawer.hidden = false;
      this._els.codeBtn.setAttribute("aria-expanded", "true");
      this._els.cssCode.textContent = text;
    }
    clearTimeout(this._copyTimer);
    this._copyTimer = setTimeout(() => {
      this._els.copyBtn.textContent = "复制 CSS";
    }, 1500);
    this.dispatchEvent(new CustomEvent("dp-css-copy", {
      bubbles: true,
      composed: true,
      detail: { css: text, copied },
    }));
    return text;
  }
}

if (!customElements.get("dp-glasswork-lens")) {
  customElements.define("dp-glasswork-lens", DpGlassworkLens);
}
