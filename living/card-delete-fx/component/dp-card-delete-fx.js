// <dp-card-delete-fx> — 卡片删除的四种消失效果（Burn / Plume / Blocks / Peel）
// 零外部依赖原生 Web Component，内置 WebGL2 渲染管线与 Canvas 2D / 淡出降级，
// 支持同步 2x 快照、邻卡物理反应、纯 transform 弹簧补位、撤销队列、键盘删除与减弱动效。

const EFFECTS = ["burn", "plume", "blocks", "peel"];

const GAP_DELAY_MS = {
  burn: 900,
  plume: 720,
  blocks: 240,
  peel: 640,
};

const EFFECT_DURATION = {
  burn: 2.0,
  plume: 1.4,
  blocks: 1.5,
  peel: 1.2,
};

const MAX_CONCURRENT_FX = 3;

const DEFAULT_ITEMS = {
  zh: [
    {
      id: "optics-note",
      title: "光栅透镜的景深采样笔记",
      desc: "微棱镜排布与视角串扰实测记录，附 3 组对比参数",
      tag: "光学",
      meta: "今日 09:40",
      color: "#c85a32",
    },
    {
      id: "darkroom-cal",
      title: "冬日胶片冲扫色偏校准",
      desc: "整理室内暖灯下的绿偏修正曲线与扫描仪灰阶配置",
      tag: "暗房",
      meta: "昨日 21:15",
      color: "#2b7a78",
    },
    {
      id: "kiln-glaze",
      title: "陶瓷釉面烧成温度对照表",
      desc: "1240°C 与 1280°C 氧化气氛下的亚光质地差异",
      tag: "手作",
      meta: "周二",
      color: "#b07d2b",
    },
    {
      id: "cycling-route",
      title: "城市骑行补给站路线清单",
      desc: "沿河绿道 32 公里沿途饮水点、修车铺与坡度标记",
      tag: "骑行",
      meta: "周一",
      color: "#3d68b8",
    },
    {
      id: "vinyl-pad",
      title: "黑胶唱机防震脚垫测试",
      desc: "硅胶与软木复合垫在木桌面上的低频共振衰减对比",
      tag: "声学",
      meta: "上周",
      color: "#7a4eb0",
    },
  ],
  en: [
    {
      id: "optics-note",
      title: "Lenticular depth sampling notes",
      desc: "Micro-prism pitch measurements and crosstalk benchmarks across 3 lenses",
      tag: "Optics",
      meta: "09:40",
      color: "#c85a32",
    },
    {
      id: "darkroom-cal",
      title: "Winter film scan color calibration",
      desc: "Warm tungsten green-cast curve and scanner neutral gray LUT table",
      tag: "Darkroom",
      meta: "Yesterday",
      color: "#2b7a78",
    },
    {
      id: "kiln-glaze",
      title: "Stoneware matte glaze firing log",
      desc: "Surface texture shift between 1240°C and 1280°C oxidation cycles",
      tag: "Craft",
      meta: "Tue",
      color: "#b07d2b",
    },
    {
      id: "cycling-route",
      title: "Riverside 32km cycling waypoints",
      desc: "Water fountains, bike pumps, and climb grades along the east greenway",
      tag: "Cycling",
      meta: "Mon",
      color: "#3d68b8",
    },
    {
      id: "vinyl-pad",
      title: "Turntable isolation pad bench test",
      desc: "Silicone and cork composite damping for low-frequency desk resonance",
      tag: "Acoustics",
      meta: "Last wk",
      color: "#7a4eb0",
    },
  ],
};

const COPY = {
  zh: {
    effects: {
      burn: "灼烧",
      plume: "羽焰",
      blocks: "碎块",
      peel: "揭贴",
    },
    tablistLabel: "选择卡片删除消失效果",
    listLabel: "可删除卡片列表",
    deleteBtn: (title) => `删除「${title}」`,
    hintIdle: "点卡片右上角或选中按 Delete 删除",
    deletedMsg: (title) => `已移除「${title}」`,
    undo: "撤销",
    restoreAll: "全部恢复",
    emptyTitle: "卡片已清空",
    emptyBtn: "恢复全部卡片",
    liveDeleted: (title, left) => `已删除「${title}」，剩余 ${left} 张卡片`,
    liveUndone: (title, left) => `已撤销删除，恢复「${title}」，当前共 ${left} 张卡片`,
    liveRestored: (count) => `已恢复全部 ${count} 张卡片`,
  },
  en: {
    effects: {
      burn: "Burn",
      plume: "Plume",
      blocks: "Blocks",
      peel: "Peel",
    },
    tablistLabel: "Choose card delete effect",
    listLabel: "Deletable cards",
    deleteBtn: (title) => `Delete "${title}"`,
    hintIdle: "Click × or press Delete on a focused card",
    deletedMsg: (title) => `Removed "${title}"`,
    undo: "Undo",
    restoreAll: "Restore all",
    emptyTitle: "All cards cleared",
    emptyBtn: "Restore all cards",
    liveDeleted: (title, left) => `Deleted "${title}". ${left} cards remaining.`,
    liveUndone: (title, left) => `Restored "${title}". ${left} cards total.`,
    liveRestored: (count) => `Restored all ${count} cards.`,
  },
};

const EFFECT_ICONS = {
  burn: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.4 2.1c.2 2.2-1.9 3.1-1.9 5 0 1 .7 1.7 1.6 1.7 1 0 1.7-.7 1.9-1.9 1.3 1.1 2.2 2.5 2.2 4.1 0 2.3-1.9 3.9-4.2 3.9S3.8 13.3 3.8 11c0-2.7 2-4.8 4.6-8.9Z"/></svg>`,
  plume: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 14V9.5M8 9.5C5.2 9.5 3.6 7.5 4.2 4.8c2.2.3 3.4 1.7 3.8 4.7Zm0 0c2.8 0 4.4-2 3.8-4.7-2.2.3-3.4 1.7-3.8 4.7Z"/><path d="M8 2.2v2.4"/></svg>`,
  blocks: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.3" y="2.3" width="4.4" height="4.4" rx="1"/><rect x="9.3" y="3.1" width="4.4" height="4.4" rx="1"/><rect x="3.1" y="9.3" width="4.4" height="4.4" rx="1"/><rect x="10.2" y="10.2" width="3.5" height="3.5" rx="0.9"/></svg>`,
  peel: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 4.5A1.7 1.7 0 0 1 4.9 2.8h4.5l3.8 3.8v4.9a1.7 1.7 0 0 1-1.7 1.7H4.9a1.7 1.7 0 0 1-1.7-1.7v-7Z"/><path d="M9.4 2.8v2.6c0 .7.5 1.2 1.2 1.2h2.6"/></svg>`,
};

const CLOSE_ICON = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5"/></svg>`;
const UNDO_ICON = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 6.2H10a3.1 3.1 0 1 1 0 6.2H7.6"/><path d="M6.4 4 4 6.2l2.4 2.2"/></svg>`;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function parseHexColor(hex) {
  if (typeof hex !== "string") return [0.35, 0.48, 0.85];
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return [0.35, 0.48, 0.85];
  let s = m[1];
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  return [
    parseInt(s.slice(0, 2), 16) / 255,
    parseInt(s.slice(2, 4), 16) / 255,
    parseInt(s.slice(4, 6), 16) / 255,
  ];
}

function livelyStickerBack(rgb) {
  // Saturation x 1.5, 12% toward white, brightness x 1.06
  const [r, g, b] = rgb;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const sr = clamp(lum + (r - lum) * 1.5, 0, 1);
  const sg = clamp(lum + (g - lum) * 1.5, 0, 1);
  const sb = clamp(lum + (b - lum) * 1.5, 0, 1);
  return [
    clamp((sr + (1 - sr) * 0.12) * 1.06, 0, 1),
    clamp((sg + (1 - sg) * 0.12) * 1.06, 0, 1),
    clamp((sb + (1 - sb) * 0.12) * 1.06, 0, 1),
  ];
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------- Synchronous 2x Card Snapshot (Canvas 2D) ----------

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawWrappedText(ctx, text, x, y, maxW, lineH) {
  if (!text) return;
  let line = "";
  let cy = y;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const test = line + ch;
    if (line && ctx.measureText(test).width > maxW + 0.5) {
      ctx.fillText(line, x, cy);
      line = ch;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function snapshotCardElement(cardEl, dpr) {
  const rect = cardEl.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const scale = clamp(Math.max(dpr, 2), 1.5, 2.5);

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(w * scale));
  canvas.height = Math.max(2, Math.round(h * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return { canvas, w, h, radius: 14 };

  ctx.scale(scale, scale);

  const cs = getComputedStyle(cardEl);
  const radius = parseFloat(cs.borderTopLeftRadius) || 14;
  const bg = cs.backgroundColor || "#ffffff";
  const borderColor = cs.borderTopColor || "rgba(23,24,26,0.1)";
  const borderWidth = parseFloat(cs.borderTopWidth) || 1;

  // Card surface
  roundRectPath(ctx, 0.5, 0.5, w - 1, h - 1, radius);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, radius);
  ctx.clip();

  // Tag pill
  const tagEl = cardEl.querySelector(".card-tag");
  if (tagEl) {
    const tr = tagEl.getBoundingClientRect();
    const tcs = getComputedStyle(tagEl);
    const tx = tr.left - rect.left;
    const ty = tr.top - rect.top;
    const tRad = parseFloat(tcs.borderTopLeftRadius) || 6;
    roundRectPath(ctx, tx, ty, tr.width, tr.height, tRad);
    ctx.fillStyle = tcs.backgroundColor;
    ctx.fill();

    const dotEl = tagEl.querySelector(".tag-dot");
    if (dotEl) {
      const dr = dotEl.getBoundingClientRect();
      const dcs = getComputedStyle(dotEl);
      ctx.beginPath();
      ctx.arc(
        dr.left - rect.left + dr.width * 0.5,
        dr.top - rect.top + dr.height * 0.5,
        dr.width * 0.5,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = dcs.backgroundColor;
      ctx.fill();
    }

    const labelEl = tagEl.querySelector(".tag-text");
    if (labelEl) {
      const lr = labelEl.getBoundingClientRect();
      const lcs = getComputedStyle(labelEl);
      ctx.font = `${lcs.fontWeight} ${lcs.fontSize} ${lcs.fontFamily}`;
      ctx.fillStyle = lcs.color;
      ctx.textBaseline = "middle";
      ctx.fillText(labelEl.textContent || "", lr.left - rect.left, lr.top - rect.top + lr.height * 0.52);
    }
  }

  // Meta timestamp
  const metaEl = cardEl.querySelector(".card-meta");
  if (metaEl) {
    const mr = metaEl.getBoundingClientRect();
    const mcs = getComputedStyle(metaEl);
    ctx.font = `${mcs.fontWeight} ${mcs.fontSize} ${mcs.fontFamily}`;
    ctx.fillStyle = mcs.color;
    ctx.textBaseline = "middle";
    ctx.fillText(metaEl.textContent || "", mr.left - rect.left, mr.top - rect.top + mr.height * 0.52);
  }

  // Title
  const titleEl = cardEl.querySelector(".card-title");
  if (titleEl) {
    const tr = titleEl.getBoundingClientRect();
    const tcs = getComputedStyle(titleEl);
    const lh = parseFloat(tcs.lineHeight) || parseFloat(tcs.fontSize) * 1.35;
    ctx.font = `${tcs.fontWeight} ${tcs.fontSize} ${tcs.fontFamily}`;
    ctx.fillStyle = tcs.color;
    ctx.textBaseline = "top";
    drawWrappedText(ctx, titleEl.textContent || "", tr.left - rect.left, tr.top - rect.top + 1, tr.width, lh);
  }

  // Description
  const descEl = cardEl.querySelector(".card-desc");
  if (descEl) {
    const dr = descEl.getBoundingClientRect();
    const dcs = getComputedStyle(descEl);
    const lh = parseFloat(dcs.lineHeight) || parseFloat(dcs.fontSize) * 1.45;
    ctx.font = `${dcs.fontWeight} ${dcs.fontSize} ${dcs.fontFamily}`;
    ctx.fillStyle = dcs.color;
    ctx.textBaseline = "top";
    drawWrappedText(ctx, descEl.textContent || "", dr.left - rect.left, dr.top - rect.top + 1, dr.width, lh);
  }

  // Delete button
  const btnEl = cardEl.querySelector(".del-btn");
  if (btnEl) {
    const br = btnEl.getBoundingClientRect();
    const bcs = getComputedStyle(btnEl);
    const bx = br.left - rect.left;
    const by = br.top - rect.top;
    const cx = bx + br.width * 0.5;
    const cy = by + br.height * 0.5;
    ctx.strokeStyle = bcs.color;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 3.6, cy - 3.6);
    ctx.lineTo(cx + 3.6, cy + 3.6);
    ctx.moveTo(cx + 3.6, cy - 3.6);
    ctx.lineTo(cx - 3.6, cy + 3.6);
    ctx.stroke();
  }

  ctx.restore();

  // Crisp hairline border
  if (borderWidth > 0) {
    roundRectPath(ctx, 0.5, 0.5, w - 1, h - 1, radius);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();
  }

  return { canvas, w, h, radius };
}

// ---------- WebGL2 Shader Sources ----------

const GLSL_NOISE = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm3(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 17.1);
    a *= 0.5;
  }
  return s / 0.875;
}
float fbm5(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 17.1);
    a *= 0.5;
  }
  return s / 0.96875;
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

// 1. BURN PAPER MESH SHADER
const VS_BURN_PAPER = `#version 300 es
precision highp float;
in vec2 aUv;
uniform vec2 uCanvas;
uniform vec4 uRect;
uniform vec2 uClick;
uniform float uMaxD;
uniform float uLevel;
uniform float uScaleK;
uniform float uSeed;
out vec2 vUv;
out vec2 vLocal;
out float vLift;
${GLSL_NOISE}
float coarseField(vec2 p) {
  return length((p - uClick) * vec2(1.0, 1.15)) / max(uMaxD, 1.0)
       + (fbm3(p * 0.018 + vec2(uSeed)) - 0.5) * 0.42;
}
void main() {
  vec2 local = aUv * uRect.zw;
  float f = coarseField(local);
  float lift = clamp(1.0 - (f - uLevel) / 0.10, 0.0, 1.0);
  lift = lift * lift;
  vec2 away = local - uClick;
  float alen = length(away);
  vec2 awayDir = alen > 0.001 ? away / alen : vec2(-1.0, 0.0);
  vec2 disp = awayDir * (9.0 * uScaleK * lift) + vec2(0.0, -12.0 * uScaleK * lift * lift);
  vec2 world = uRect.xy + local + disp;
  vec2 ndc = vec2((world.x / uCanvas.x) * 2.0 - 1.0, 1.0 - (world.y / uCanvas.y) * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aUv;
  vLocal = local;
  vLift = lift;
}
`;

const FS_BURN_PAPER = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;
in float vLift;
uniform sampler2D uTex;
uniform vec4 uRect;
uniform vec2 uClick;
uniform float uMaxD;
uniform float uLevel;
uniform float uTime;
uniform float uRadius;
uniform float uDark;
uniform float uSeed;
out vec4 fragColor;
${GLSL_NOISE}
float burnField(vec2 p) {
  float pocket = smoothstep(0.60, 0.78, fbm3(p * 0.03 + vec2(40.0 + uSeed))) * 0.12;
  return length((p - uClick) * vec2(1.0, 1.15)) / max(uMaxD, 1.0)
       + (fbm5(p * 0.018 + vec2(uSeed)) - 0.5) * 0.42
       + (fbm3(p * 0.085 + vec2(uSeed * 1.7)) - 0.5) * 0.05
       - pocket;
}
void main() {
  vec4 tex = texture(uTex, vUv);
  if (tex.a < 0.002) discard;
  vec3 col = tex.rgb / max(tex.a, 0.001);
  float f = burnField(vLocal);
  float d = f - uLevel;
  float charD = d + (vnoise(vLocal * 0.05 + vec2(uSeed)) - 0.5) * 0.014;
  if (charD < -0.0535) discard;

  // Curl lift shading
  col = mix(col, vec3(0.820, 0.761, 0.678), vLift * 0.36);

  // Scorch ramp
  float s1 = 1.0 - smoothstep(0.05, 0.17, d);
  col = mix(col, vec3(0.969, 0.761, 0.400), s1 * 0.55);
  float s2 = 1.0 - smoothstep(0.008, 0.06, d);
  col = mix(col, vec3(0.420, 0.200, 0.071), s2);
  float s3 = 1.0 - smoothstep(-0.006, 0.012, d);
  vec3 darkChar = mix(vec3(0.051, 0.035, 0.031), vec3(0.227, 0.196, 0.180), uDark);
  vec3 warmChar = mix(vec3(0.169, 0.122, 0.102), vec3(0.275, 0.235, 0.212), uDark);
  col = mix(col, mix(darkChar, warmChar, smoothstep(-0.006, -0.048, charD)), s3);

  // Pale ash line at crisp char edge
  float ashLine = 1.0 - smoothstep(0.0015, 0.0038, abs(charD + 0.05));
  col = mix(col, vec3(0.741, 0.702, 0.659), ashLine * 0.85);

  // Glowing ember heat bands on the unburnt side
  float flick = 0.72 + 0.28 * vnoise(vLocal * 0.02 + vec2(0.0, uTime * 1.5 + uSeed));
  float wOrg = d >= 0.0 ? 0.050 : 0.012;
  float wGld = d >= 0.0 ? 0.024 : 0.006;
  float wLin = 0.008;
  float eOrg = exp(-pow(d / wOrg, 2.0)) * 0.92 * flick;
  float eGld = exp(-pow(d / wGld, 2.0)) * 0.95 * flick;
  float eLin = exp(-pow(d / wLin, 2.0)) * flick;

  col = mix(col, vec3(1.0, 0.439, 0.051), clamp(eOrg, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.800, 0.259), clamp(eGld, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.980, 0.839), clamp(eLin, 0.0, 1.0));

  // Stray embers catching ahead of front
  float aheadMask = smoothstep(0.02, 0.04, d) * (1.0 - smoothstep(0.11, 0.15, d));
  float stray = smoothstep(0.78, 0.84, vnoise(vLocal * 0.17 + vec2(uSeed)));
  float strayFlick = 0.6 + 0.4 * sin(18.0 * uTime + vnoise(vLocal * 0.05) * 30.0);
  col += vec3(1.0, 0.722, 0.251) * stray * aheadMask * strayFlick * 0.9;

  float edgeAlpha = smoothstep(-0.0535, -0.050, charD) * tex.a;
  fragColor = vec4(col * edgeAlpha, edgeAlpha);
}
`;

// 2. BURN OVERLAY (LIGHT BEHIND + RISING FLAMES)
const VS_QUAD = `#version 300 es
precision highp float;
in vec2 aUv;
uniform vec2 uCanvas;
uniform vec4 uQuad;
out vec2 vUv;
out vec2 vWorld;
void main() {
  vec2 world = uQuad.xy + aUv * uQuad.zw;
  vec2 ndc = vec2((world.x / uCanvas.x) * 2.0 - 1.0, 1.0 - (world.y / uCanvas.y) * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aUv;
  vWorld = world;
}
`;

const FS_BURN_FX = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vWorld;
uniform vec4 uRect;
uniform vec2 uClick;
uniform float uMaxD;
uniform float uLevel;
uniform float uTime;
uniform float uRadius;
uniform float uScaleK;
uniform float uDark;
uniform float uPass; // 0.0 = light behind, 1.0 = rising flames
uniform float uSeed;
out vec4 fragColor;
${GLSL_NOISE}
float coarseField(vec2 p) {
  return length((p - uClick) * vec2(1.0, 1.15)) / max(uMaxD, 1.0)
       + (fbm3(p * 0.018 + vec2(uSeed)) - 0.5) * 0.42;
}
void main() {
  vec2 local = vWorld - uRect.xy;
  vec2 halfSz = uRect.zw * 0.5;
  float fadeEnd = 1.0 - smoothstep(1.10, 1.32, uLevel);
  if (fadeEnd <= 0.001) discard;

  if (uPass < 0.5) {
    float sdf = sdRoundBox(local - halfSz, halfSz, uRadius);
    float nearItem = sdf <= 0.0 ? 1.0 : exp(-sdf / (26.0 * uScaleK));
    float d = coarseField(local) - uLevel;
    float glow = exp(-abs(d) / 0.07) * nearItem * mix(0.30, 0.16, uDark) * fadeEnd;
    if (glow < 0.002) discard;
    vec3 rgb = vec3(1.0, 0.620, 0.220);
    fragColor = vec4(rgb * glow, glow * 0.45);
    return;
  }

  // Rising flame tongues sampled down the page
  float n1 = vnoise(vec2(local.x * 0.045 + 0.6 * uTime + uSeed, local.y * 0.02 + 6.0 * uTime));
  float n2 = vnoise(vec2(local.x * 0.11 + 5.0 + uSeed, local.y * 0.05 + 9.0 * uTime));
  float tall = (16.0 + 72.0 * smoothstep(0.32, 0.80, n1)) * uScaleK;

  float acc = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i) / 4.0;
    float s = fi * tall;
    vec2 sp = local + vec2(0.0, s);
    float sdf = sdRoundBox(sp - halfSz, halfSz, uRadius);
    float onItem = smoothstep(2.0, -6.0, sdf);
    float df = coarseField(sp) - uLevel;
    acc += exp(-pow(df / 0.042, 2.0)) * (1.0 - smoothstep(0.0, tall, s)) * 0.52 * onItem;
  }
  float flame = min(acc, 1.0) * smoothstep(0.20, 0.62, n1 * 0.7 + n2 * 0.3) * fadeEnd;
  float alpha = smoothstep(0.03, 0.62, flame) * 0.95;
  if (alpha < 0.005) discard;

  vec3 fCol = vec3(1.0, 0.420, 0.071);
  fCol = mix(fCol, vec3(1.0, 0.761, 0.200), smoothstep(0.20, 0.55, flame));
  fCol = mix(fCol, vec3(1.0, 0.980, 0.839), smoothstep(0.55, 0.90, flame));
  fragColor = vec4(fCol * alpha, alpha * 0.82);
}
`;

// 3. PLUME PAPER CONSUMPTION SHADER
const FS_PLUME_PAPER = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vWorld;
uniform sampler2D uTex;
uniform vec4 uRect;
uniform float uTime;
uniform float uScaleK;
uniform float uSeed;
out vec4 fragColor;
${GLSL_NOISE}
void main() {
  vec2 local = vWorld - uRect.xy;
  float rw = uRect.z;
  float rh = uRect.w;
  float p = smoothstep(0.04, 0.84, uTime);
  float nx = (local.x / max(rw, 1.0)) * 2.0 - 1.0; // -1..1
  float arch = (1.0 - nx * nx) * 80.0 * uScaleK * sin(p * 3.14159265);
  float wander = (vnoise(vec2(local.x * 0.035 + uSeed, uTime * 2.8)) - 0.5) * 17.0 * uScaleK;
  float lineY = mix(rh + 12.0, -20.0, p) - arch + wander;
  float distAbove = lineY - local.y; // > 0 is unconsumed paper above the front
  if (distAbove <= 0.0) discard;

  float heat = 1.0 - smoothstep(0.0, 90.0 * uScaleK, distAbove);
  float wobble = sin(local.y * 0.11 - uTime * 10.0 + uSeed) * 3.5 * heat * heat * uScaleK;
  vec2 sampleLocal = local;
  sampleLocal.x = mix(sampleLocal.x, rw * 0.5, 0.20 * heat * heat) + wobble;
  sampleLocal.y += 20.0 * uScaleK * heat * heat;

  vec2 uv = sampleLocal / vec2(rw, rh);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  vec4 tex = texture(uTex, uv);
  if (tex.a < 0.002) discard;
  vec3 col = tex.rgb / max(tex.a, 0.001);
  col = mix(col, vec3(1.0, 0.831, 0.678), heat * 0.72);
  float alpha = smoothstep(0.0, 10.0 * uScaleK, distAbove) * tex.a;
  fragColor = vec4(col * alpha, alpha);
}
`;

// 4. PLUME VORONOI FLAME SHADER
const FS_PLUME_FLAME = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vWorld;
uniform vec4 uRect;
uniform float uTime;
uniform float uScaleK;
uniform float uDark;
uniform float uSeed;
out vec4 fragColor;
${GLSL_NOISE}
vec2 voronoi(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float md1 = 8.0;
  float md2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 cell = n + g;
      float h1 = hash21(cell + vec2(uSeed, 1.3));
      float h2 = hash21(cell + vec2(7.7, uSeed + 3.1));
      float ang = h1 * 6.28318 + t * 3.2 * (0.7 + 0.6 * h2);
      vec2 o = vec2(0.5) + 0.34 * vec2(cos(ang), sin(ang));
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md1) {
        md2 = md1;
        md1 = d;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  return vec2(sqrt(md1), sqrt(md2));
}
void main() {
  float t = uTime;
  if (t > 1.38) discard;
  float grow = smoothstep(0.0, 0.16, t);
  float gone = smoothstep(0.72, 1.18, t);
  float endFade = 1.0 - smoothstep(1.12, 1.38, t);
  if (endFade <= 0.001) discard;

  vec2 local = vWorld - uRect.xy;
  float rootX = uRect.z * 0.5;
  float rootY = uRect.w - 150.0 * uScaleK * gone * gone;
  float up = rootY - local.y;
  if (up < -28.0 * uScaleK) discard;

  float pulse = 1.0 + 0.10 * sin(t * 9.5 + uSeed);
  float height = mix(90.0, 265.0, grow) * uScaleK * pulse * (1.0 + 1.3 * gone * gone);
  float halfW = mix(36.0, 62.0, grow) * uScaleK * (1.0 - 0.60 * gone);
  float spread = mix(0.75, 0.32, gone);

  float upPos = max(up, 0.0);
  float swayMul = 1.0 + 1.2 * gone;
  float sway = (sin(3.6 * t + upPos * 0.012) * upPos * 0.08
              + sin(6.1 * t + upPos * 0.03) * upPos * 0.03) * swayMul;
  float fan = (local.x - rootX - sway) / max(halfW + upPos * spread, 1.0);

  float c1 = 1.0 - abs(sin(fan * 3.4 + 2.6 * t + sin(1.7 * t)));
  float c2 = 1.0 - abs(sin(fan * 7.1 - 4.0 * t + 1.3));
  float crown = 0.86 + 0.50 * c1 * c1 + 0.18 * c2 * c2;
  float rel = (up / max(height, 1.0)) / crown;

  vec2 q = vec2(fan * 2.4, pow(max(up + 20.0, 1.0), 0.8) * 0.02 - 2.6 * t);
  q += (vec2(vnoise(q * 1.4 + vec2(uSeed)), vnoise(q * 1.4 + vec2(11.3, uSeed))) - 0.5) * 0.58;
  vec2 v = voronoi(q, t);

  float nBurn = vnoise(vec2(fan * 3.2 + uSeed, up * 0.025 - t * 2.0));
  float m = 1.0 - length(vec2(fan, rel)) - (v.x - 0.35) * 0.30;
  m -= gone * (1.25 - 0.55 * clamp(rel, 0.0, 1.2)) * (0.55 + 0.45 * nBurn);

  float baseScallop = smoothstep(0.0, 1.0, (up + 14.0 * uScaleK - v.x * 46.0 * uScaleK) / (12.0 * uScaleK));

  // Soft outer halo
  float halo = smoothstep(-0.34, 0.06, m) * (1.0 - smoothstep(0.0, 0.25, m)) * baseScallop;
  float haloStrength = mix(0.30, 0.20, uDark) * grow * endFade;
  vec3 haloRgb = vec3(1.0, 0.722, 0.561);

  float bodyMask = smoothstep(0.0, 0.08, m) * baseScallop * grow * endFade;
  if (bodyMask < 0.002 && halo * haloStrength < 0.002) discard;

  float patchN = vnoise(vec2(fan * 1.8 + 4.0, rel * 2.4 - t * 2.5));
  vec3 pink = vec3(0.980, 0.600, 0.659);
  vec3 orange = vec3(1.0, 0.659, 0.341);
  vec3 col = mix(pink, orange, smoothstep(0.25, 0.75, patchN));

  // Lighter lobe interiors
  float lobeInner = 1.0 - smoothstep(0.05, 0.55, v.x);
  col = mix(col, vec3(1.0, 0.800, 0.639), lobeInner * 0.48);

  // Glowing Voronoi veins
  float vein = 1.0 - smoothstep(0.03, 0.075, v.y - v.x);
  col = mix(col, vec3(1.0, 0.941, 0.620), vein * 0.72);

  // Near-white heart over lower half
  float heart = (1.0 - smoothstep(0.0, 0.56, length(vec2(fan * 1.25, (rel - 0.14) * 1.65)))) * (1.0 - gone * 0.8);
  col = mix(col, vec3(1.0, 0.969, 0.839), clamp(heart * 0.92, 0.0, 1.0));

  vec3 outRgb = col * bodyMask + haloRgb * (halo * haloStrength);
  float outA = clamp(bodyMask * 0.92 + halo * haloStrength * 0.5, 0.0, 1.0);
  fragColor = vec4(outRgb, outA);
}
`;

// 5. BLOCKS SHADER (HIT FLASH + SOLID BEVELED CHUNKS)
const VS_BLOCK_QUAD = `#version 300 es
precision highp float;
in vec2 aCorner;      // -0.5..0.5
in vec4 aPosScaleRot; // x, y, size, angle
in vec4 aUvRect;      // u0, v0, u1, v1
in vec2 aShadeAlpha;  // shade, alpha
uniform vec2 uCanvas;
out vec2 vLocalUv;
out vec2 vTexUv;
out float vShade;
out float vAlpha;
out float vSize;
void main() {
  float c = cos(aPosScaleRot.w);
  float s = sin(aPosScaleRot.w);
  vec2 p = aCorner * aPosScaleRot.z;
  vec2 rot = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  vec2 world = aPosScaleRot.xy + rot;
  vec2 ndc = vec2((world.x / uCanvas.x) * 2.0 - 1.0, 1.0 - (world.y / uCanvas.y) * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  vLocalUv = aCorner + 0.5;
  vTexUv = mix(aUvRect.xy, aUvRect.zw, vLocalUv);
  vShade = aShadeAlpha.x;
  vAlpha = aShadeAlpha.y;
  vSize = aPosScaleRot.z;
}
`;

const FS_BLOCK_QUAD = `#version 300 es
precision highp float;
in vec2 vLocalUv;
in vec2 vTexUv;
in float vShade;
in float vAlpha;
in float vSize;
uniform sampler2D uTex;
out vec4 fragColor;
void main() {
  vec4 tex = texture(uTex, vTexUv);
  if (tex.a < 0.02) discard;
  vec3 col = (tex.rgb / max(tex.a, 0.001)) * vShade;

  // Bottom & right 5px bevel darkening up to 36%
  float pxRight = (1.0 - vLocalUv.x) * vSize;
  float pxBottom = (1.0 - vLocalUv.y) * vSize;
  float bevel = max(1.0 - clamp(pxRight / 5.0, 0.0, 1.0), 1.0 - clamp(pxBottom / 5.0, 0.0, 1.0));
  col *= (1.0 - bevel * 0.36);

  // Subtle 1px outline at 20%
  float pxEdge = min(min(vLocalUv.x, 1.0 - vLocalUv.x), min(vLocalUv.y, 1.0 - vLocalUv.y)) * vSize;
  float outline = 1.0 - smoothstep(0.6, 1.2, pxEdge);
  col = mix(col, col * 0.65, outline * 0.28);

  float a = tex.a * vAlpha;
  fragColor = vec4(col * a, a);
}
`;

const FS_BLOCK_HIT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uFlash;
out vec4 fragColor;
void main() {
  vec4 tex = texture(uTex, vUv);
  if (tex.a < 0.002) discard;
  vec3 col = tex.rgb / max(tex.a, 0.001);
  col = mix(col, vec3(1.0), uFlash);
  fragColor = vec4(col * tex.a, tex.a);
}
`;

// 6. PEEL ADHESIVE + MESH SHADERS
const FS_PEEL_ADHESIVE = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vWorld;
uniform vec4 uRect;
uniform vec2 uDir;
uniform float uLine;
uniform float uRadius;
uniform float uAlpha;
uniform float uDark;
out vec4 fragColor;
${GLSL_NOISE}
void main() {
  vec2 local = vWorld - uRect.xy;
  float sdf = sdRoundBox(local - uRect.zw * 0.5, uRect.zw * 0.5, uRadius);
  if (sdf > 0.0) discard;
  float proj = dot(local - vec2(uRect.z, 0.0), uDir);
  if (proj > uLine) discard;

  vec2 grid = floor(local / 2.0);
  float speck = step(0.42, hash21(grid));
  float a = speck * mix(0.34, 0.12, uDark) * uAlpha * smoothstep(0.0, -3.0, sdf);
  if (a < 0.003) discard;
  vec3 col = mix(vec3(1.0), vec3(0.86, 0.88, 0.92), uDark);
  fragColor = vec4(col * a, a);
}
`;

const VS_PEEL_MESH = `#version 300 es
precision highp float;
in vec2 aScreen;
in vec2 aUv;
in vec3 aNormal;
in float aCrease;
uniform vec2 uCanvas;
out vec2 vUv;
out vec3 vNormal;
out float vCrease;
void main() {
  vec2 ndc = vec2((aScreen.x / uCanvas.x) * 2.0 - 1.0, 1.0 - (aScreen.y / uCanvas.y) * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aUv;
  vNormal = aNormal;
  vCrease = aCrease;
}
`;

const FS_PEEL_MESH = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vNormal;
in float vCrease;
uniform sampler2D uTex;
uniform vec2 uCardSize;
uniform float uRadius;
uniform vec3 uBackColor;
uniform float uAlpha;
uniform float uShadowPass;
uniform float uDark;
out vec4 fragColor;
${GLSL_NOISE}
void main() {
  vec2 local = vUv * uCardSize;
  float sdf = sdRoundBox(local - uCardSize * 0.5, uCardSize * 0.5, uRadius);
  if (sdf > 0.5) discard;
  float aa = smoothstep(0.5, -0.7, sdf);

  if (uShadowPass > 0.5) {
    // vCrease carries per-vertex shadow alpha in shadow pass
    float sa = clamp(vCrease, 0.0, 0.65) * aa * uAlpha;
    if (sa < 0.002) discard;
    fragColor = vec4(0.0, 0.0, 0.0, sa);
    return;
  }

  vec3 n = normalize(vNormal);
  bool isBack = n.z < 0.0;
  vec3 N = isBack ? -n : n;

  vec3 baseCol;
  float baseAlpha = aa;
  if (!isBack) {
    vec4 tex = texture(uTex, vUv);
    baseCol = tex.a > 0.001 ? tex.rgb / tex.a : vec3(1.0);
    baseAlpha *= tex.a;
    // Crease darkening up to 16% on stuck side near bend
    baseCol *= (1.0 - vCrease * 0.16);
  } else {
    // Crisp 6px white die-cut edge following card's rounded corner curve
    float dieCut = smoothstep(-6.4, -5.4, sdf);
    vec3 sticker = uBackColor;
    // Subtle satin sheen diagonal stripe on printed back
    float band = 0.5 + 0.5 * sin((vUv.x * 2.5 + vUv.y * 1.2) * 3.14159);
    sticker = mix(sticker, sticker * 1.05 + vec3(0.02), band * 0.35);
    baseCol = mix(sticker, vec3(0.985, 0.985, 0.978), dieCut);
  }

  // Lighting from (-0.35, -0.55, 0.76)
  vec3 L = normalize(vec3(-0.35, -0.55, 0.76));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float diff = 0.74 + 0.26 * max(dot(N, L), 0.0) / L.z;
  float bendAmount = acos(clamp(abs(N.z), 0.0, 1.0));
  float specFade = smoothstep(0.0, 0.5, bendAmount);
  float spec = pow(max(dot(N, H), 0.0), 24.0) * 0.14 * specFade;
  float rim = pow(1.0 - abs(N.z), 5.0) * 0.50;

  vec3 lit = baseCol * diff + vec3(spec) + vec3(rim * 0.85);
  float a = baseAlpha * uAlpha;
  fragColor = vec4(lit * a, a);
}
`;

// 7. PARTICLE SHADER (Sparks, Ash Flakes, Plume Ovals & Pale Dots)
const VS_PARTICLE = `#version 300 es
precision highp float;
in vec2 aCorner;      // -0.5..0.5
in vec4 aPosSizeRot;  // x, y, w, h (packed: w = size, h = aspect*size)
in vec4 aColor;       // r, g, b, a
in vec2 aKindRot;     // kind (0=spark, 1=flake, 2=oval, 3=dot), rot
uniform vec2 uCanvas;
out vec2 vUv;
out vec4 vColor;
out float vKind;
void main() {
  float c = cos(aKindRot.y);
  float s = sin(aKindRot.y);
  vec2 p = aCorner * aPosSizeRot.zw;
  vec2 rot = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  vec2 world = aPosSizeRot.xy + rot;
  vec2 ndc = vec2((world.x / uCanvas.x) * 2.0 - 1.0, 1.0 - (world.y / uCanvas.y) * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aCorner * 2.0; // -1..1
  vColor = aColor;
  vKind = aKindRot.x;
}
`;

const FS_PARTICLE = `#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vColor;
in float vKind;
out vec4 fragColor;
void main() {
  float d = length(vUv);
  if (vKind < 0.5) {
    // Glowing spark: warm orange edge to pale core
    if (d > 1.0) discard;
    float core = 1.0 - smoothstep(0.0, 0.52, d);
    float edge = 1.0 - smoothstep(0.35, 1.0, d);
    vec3 rgb = mix(vColor.rgb, vec3(1.0, 0.97, 0.85), core);
    float a = edge * vColor.a;
    fragColor = vec4(rgb * a, a * 0.72);
  } else if (vKind < 1.5) {
    // Irregular pale ash flake
    float ang = atan(vUv.y, vUv.x);
    float r = 0.78 + 0.18 * sin(ang * 3.0 + 0.7) + 0.10 * cos(ang * 5.0);
    float mask = 1.0 - smoothstep(r - 0.14, r, d);
    if (mask < 0.01) discard;
    float a = mask * vColor.a;
    fragColor = vec4(vColor.rgb * a, a);
  } else if (vKind < 2.5) {
    // Plume breaking flame oval
    if (d > 1.0) discard;
    float mask = 1.0 - smoothstep(0.2, 1.0, d);
    vec3 rgb = mix(vColor.rgb, vec3(1.0, 0.95, 0.78), 1.0 - smoothstep(0.0, 0.6, d));
    float a = mask * vColor.a;
    fragColor = vec4(rgb * a, a * 0.82);
  } else {
    // Plume rising pale dot
    if (d > 1.0) discard;
    float mask = 1.0 - smoothstep(0.35, 1.0, d);
    float a = mask * vColor.a;
    fragColor = vec4(vColor.rgb * a, a * 0.78);
  }
}
`;

// ---------- WebGL2 Helper ----------

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile error: ${log}`);
  }
  return sh;
}

function linkProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`Program link error: ${log}`);
  }
  return prog;
}

function createGridMesh(cols, rows) {
  const verts = [];
  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;
      verts.push(u0, v0, u1, v0, u0, v1, u1, v0, u1, v1, u0, v1);
    }
  }
  return new Float32Array(verts);
}

// ---------- Component Styles ----------

const STYLE = `
  :host {
    display: block;
    width: 100%;
    max-width: 460px;
    box-sizing: border-box;
    font-family: var(--dp-font, Inter, -apple-system, "PingFang SC", system-ui, sans-serif);
    color: var(--dp-ink, #17181a);
    --_surface: var(--dp-surface, #ffffff);
    --_subtle: var(--dp-surface-subtle, #f3f2ee);
    --_ink: var(--dp-ink, #17181a);
    --_muted: var(--dp-muted, #6f6f6b);
    --_accent: var(--dp-accent, #2558e8);
    --_line: var(--dp-line, rgba(23, 24, 26, 0.10));
    --_radius: var(--dp-radius, 14px);
    --_shadow-card: 0 1px 2px rgba(23, 24, 26, 0.05), 0 6px 16px -8px rgba(23, 24, 26, 0.08);
    --_shadow-shell: 0 0 0 0.5px var(--_line), 0 12px 32px -16px rgba(23, 24, 26, 0.12);
    --_btn-hover: rgba(23, 24, 26, 0.06);
    --_del-hover-bg: rgba(220, 38, 38, 0.10);
    --_del-hover-fg: #c92a2a;
    --_tag-bg: var(--_subtle);
    -webkit-font-smoothing: antialiased;
  }

  :host([theme="dark"]) {
    --_surface: var(--dp-surface, #1d1e22);
    --_subtle: var(--dp-surface-subtle, #27282e);
    --_ink: var(--dp-ink, #f2f2f0);
    --_muted: var(--dp-muted, #949490);
    --_accent: var(--dp-accent, #5b8cff);
    --_line: var(--dp-line, rgba(255, 255, 255, 0.11));
    --_shadow-card: 0 1px 2px rgba(0, 0, 0, 0.32), 0 8px 18px -10px rgba(0, 0, 0, 0.45);
    --_shadow-shell: 0 0 0 0.5px var(--_line), 0 16px 36px -16px rgba(0, 0, 0, 0.55);
    --_btn-hover: rgba(255, 255, 255, 0.08);
    --_del-hover-bg: rgba(248, 113, 113, 0.16);
    --_del-hover-fg: #f87171;
    --_tag-bg: var(--_subtle);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .shell {
    position: relative;
    width: 100%;
    border-radius: calc(var(--_radius) + 6px);
    background: var(--_subtle);
    border: 1px solid var(--_line);
    box-shadow: var(--_shadow-shell);
    padding: 12px;
    isolation: isolate;
  }

  /* 顶栏始终高于特效画布，火焰与碎块从顶栏背后穿过 */
  .head-bar {
    position: relative;
    z-index: 30;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
    background: var(--_subtle);
    border-radius: var(--_radius);
  }

  .tabs {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 3px;
    flex: 1 1 auto;
    min-width: 0;
    padding: 3px;
    border-radius: var(--_radius);
    background: var(--_surface);
    border: 1px solid var(--_line);
  }

  .tab {
    appearance: none;
    border: 0;
    margin: 0;
    padding: 6px 6px;
    border-radius: calc(var(--_radius) - 3px);
    background: transparent;
    color: var(--_muted);
    font: 500 12.5px/1.2 inherit;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 160ms ease-out, color 160ms ease-out, transform 120ms ease-out;
  }

  .tab[aria-selected="true"] {
    background: var(--_accent);
    color: #ffffff;
  }

  .tab:active {
    transform: scale(0.97);
  }

  .tab:focus-visible,
  .del-btn:focus-visible,
  .foot-btn:focus-visible,
  .empty-btn:focus-visible,
  .card:focus-visible {
    outline: 2px solid var(--_accent);
    outline-offset: 2px;
  }

  .count-pill {
    flex: 0 0 auto;
    padding: 5px 8px;
    border-radius: calc(var(--_radius) - 2px);
    background: var(--_surface);
    border: 1px solid var(--_line);
    color: var(--_muted);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
    white-space: nowrap;
  }

  .stage-body {
    position: relative;
    min-height: 220px;
  }

  .list {
    position: relative;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: 9px;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .card {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 10px;
    padding: 13px 13px 13px 15px;
    border-radius: var(--_radius);
    background-color: var(--_surface);
    background-image: radial-gradient(
      230px circle at var(--_gx, 50%) var(--_gy, 50%),
      rgba(var(--_grgb, 255, 176, 96), var(--_ga, 0)) 0%,
      rgba(var(--_grgb, 255, 176, 96), 0) 72%
    );
    border: 1px solid var(--_line);
    box-shadow: var(--_shadow-card);
    will-change: transform;
    transform-origin: center center;
    transition: border-color 160ms ease-out;
  }

  .card[data-entering="1"] {
    animation: dp-card-enter 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .card[data-fading="1"] {
    pointer-events: none;
    transition: opacity 220ms ease-out, transform 220ms ease-out;
    opacity: 0;
    transform: scale(0.96);
  }

  @keyframes dp-card-enter {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.96);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .card-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .card-top {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .card-tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--_tag-bg);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--_ink);
  }

  .tag-dot {
    width: 6px;
    height: 6px;
    border-radius: 99px;
    flex: 0 0 auto;
  }

  .card-meta {
    font-size: 11.5px;
    color: var(--_muted);
    font-variant-numeric: tabular-nums;
    line-height: 1.4;
  }

  .card-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--_ink);
    word-break: break-word;
  }

  .card-desc {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--_muted);
    word-break: break-word;
  }

  .del-btn {
    appearance: none;
    border: 0;
    margin: -2px -2px 0 0;
    width: 30px;
    height: 30px;
    border-radius: calc(var(--_radius) - 4px);
    background: transparent;
    color: var(--_muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex: 0 0 auto;
    transition: background-color 140ms ease-out, color 140ms ease-out, transform 120ms ease-out;
  }

  .del-btn:active {
    transform: scale(0.94);
  }

  .spacer {
    display: block;
    width: 100%;
    pointer-events: none;
    visibility: hidden;
    flex: 0 0 auto;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 40px 18px;
    border-radius: var(--_radius);
    border: 1px dashed var(--_line);
    background: var(--_surface);
    text-align: center;
    animation: dp-card-enter 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .empty-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--_ink);
  }

  .empty-btn {
    appearance: none;
    border: 0;
    padding: 8px 14px;
    border-radius: calc(var(--_radius) - 2px);
    background: var(--_accent);
    color: #ffffff;
    font: 500 13px/1.2 inherit;
    cursor: pointer;
    transition: opacity 150ms ease-out, transform 120ms ease-out;
  }

  .empty-btn:active {
    transform: scale(0.97);
  }

  /* 覆层特效画布：不挡输入、位于卡片上方、顶栏下方 */
  .fx-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 20;
    border-radius: calc(var(--_radius) + 6px);
  }

  .foot-bar {
    position: relative;
    z-index: 30;
    margin-top: 10px;
    min-height: 36px;
    padding: 6px 10px;
    border-radius: var(--_radius);
    background: var(--_surface);
    border: 1px solid var(--_line);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: var(--_muted);
  }

  .foot-msg {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .foot-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: 0 0 auto;
  }

  .foot-btn {
    appearance: none;
    border: 1px solid var(--_line);
    background: var(--_subtle);
    color: var(--_ink);
    padding: 4px 9px;
    border-radius: calc(var(--_radius) - 4px);
    font: 500 12px/1.25 inherit;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 140ms ease-out, border-color 140ms ease-out, transform 120ms ease-out;
  }

  .foot-btn.primary {
    border-color: transparent;
    background: var(--_accent);
    color: #ffffff;
  }

  .foot-btn:active {
    transform: scale(0.96);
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

  @media (hover: hover) and (pointer: fine) {
    .tab:hover:not([aria-selected="true"]) {
      color: var(--_ink);
      background: var(--_btn-hover);
    }
    .card:hover {
      border-color: color-mix(in srgb, var(--_ink) 20%, transparent);
    }
    .del-btn:hover {
      background: var(--_del-hover-bg);
      color: var(--_del-hover-fg);
    }
    .foot-btn:hover:not(.primary) {
      background: var(--_btn-hover);
    }
    .foot-btn.primary:hover,
    .empty-btn:hover {
      opacity: 0.9;
    }
  }

  @media (max-width: 390px) {
    .shell {
      padding: 9px;
    }
    .tab {
      font-size: 11.5px;
      padding: 6px 3px;
      gap: 3px;
    }
    .count-pill {
      padding: 5px 6px;
      font-size: 11px;
    }
    .card {
      padding: 11px 10px 11px 12px;
    }
  }

  :host([reduced-motion]) .card[data-entering="1"],
  :host([reduced-motion]) .empty-state {
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .card[data-entering="1"],
    .empty-state {
      animation: none;
    }
  }
`;

// ---------- WebGL2 + Fallback Renderer ----------

class DeleteFxRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.ctx2d = null;
    this.mode = "none"; // "webgl2" | "2d" | "none"
    this.programs = {};
    this.buffers = {};
    this.vaos = {};
    this._inited = false;
  }

  ensureInit() {
    if (this._inited) return this.mode;
    this._inited = true;

    try {
      const gl = this.canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      });
      if (gl) {
        this._initWebGL2(gl);
        this.gl = gl;
        this.mode = "webgl2";
        return this.mode;
      }
    } catch {
      // Fallback below
    }

    const ctx2d = this.canvas.getContext("2d");
    if (ctx2d) {
      this.ctx2d = ctx2d;
      this.mode = "2d";
    }
    return this.mode;
  }

  _initWebGL2(gl) {
    this.programs = {
      burnPaper: linkProgram(gl, VS_BURN_PAPER, FS_BURN_PAPER),
      burnFx: linkProgram(gl, VS_QUAD, FS_BURN_FX),
      plumePaper: linkProgram(gl, VS_QUAD, FS_PLUME_PAPER),
      plumeFlame: linkProgram(gl, VS_QUAD, FS_PLUME_FLAME),
      blockHit: linkProgram(gl, VS_QUAD, FS_BLOCK_HIT),
      blockQuad: linkProgram(gl, VS_BLOCK_QUAD, FS_BLOCK_QUAD),
      peelAdhesive: linkProgram(gl, VS_QUAD, FS_PEEL_ADHESIVE),
      peelMesh: linkProgram(gl, VS_PEEL_MESH, FS_PEEL_MESH),
      particle: linkProgram(gl, VS_PARTICLE, FS_PARTICLE),
    };

    // Unit quad 0..1
    const unitQuad = new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]);
    this.buffers.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.quad);
    gl.bufferData(gl.ARRAY_BUFFER, unitQuad, gl.STATIC_DRAW);

    // Centered quad -0.5..0.5 for instanced quads
    const centerQuad = new Float32Array([
      -0.5, -0.5, 0.5, -0.5, -0.5, 0.5,
      0.5, -0.5, 0.5, 0.5, -0.5, 0.5,
    ]);
    this.buffers.centerQuad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.centerQuad);
    gl.bufferData(gl.ARRAY_BUFFER, centerQuad, gl.STATIC_DRAW);

    // Burn 6px mesh (~72 x 22)
    const burnVerts = createGridMesh(68, 22);
    this.burnVertCount = burnVerts.length / 2;
    this.buffers.burnMesh = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.burnMesh);
    gl.bufferData(gl.ARRAY_BUFFER, burnVerts, gl.STATIC_DRAW);

    // Dynamic buffers
    this.buffers.blockInst = gl.createBuffer();
    this.buffers.partInst = gl.createBuffer();
    this.buffers.peelMesh = gl.createBuffer();

    // VAOs
    const makeUvVao = (prog, buf) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      const loc = gl.getAttribLocation(prog, "aUv");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return vao;
    };

    this.vaos.burnPaper = makeUvVao(this.programs.burnPaper, this.buffers.burnMesh);
    this.vaos.quad = makeUvVao(this.programs.burnFx, this.buffers.quad);

    // Block instanced VAO: stride 10 floats (posScaleRot:4, uvRect:4, shadeAlpha:2)
    {
      const prog = this.programs.blockQuad;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.centerQuad);
      const locC = gl.getAttribLocation(prog, "aCorner");
      gl.enableVertexAttribArray(locC);
      gl.vertexAttribPointer(locC, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.blockInst);
      const stride = 10 * 4;
      const locP = gl.getAttribLocation(prog, "aPosScaleRot");
      const locU = gl.getAttribLocation(prog, "aUvRect");
      const locS = gl.getAttribLocation(prog, "aShadeAlpha");
      gl.enableVertexAttribArray(locP);
      gl.vertexAttribPointer(locP, 4, gl.FLOAT, false, stride, 0);
      gl.vertexAttribDivisor(locP, 1);
      gl.enableVertexAttribArray(locU);
      gl.vertexAttribPointer(locU, 4, gl.FLOAT, false, stride, 16);
      gl.vertexAttribDivisor(locU, 1);
      gl.enableVertexAttribArray(locS);
      gl.vertexAttribPointer(locS, 2, gl.FLOAT, false, stride, 32);
      gl.vertexAttribDivisor(locS, 1);
      gl.bindVertexArray(null);
      this.vaos.blocks = vao;
    }

    // Particle instanced VAO: stride 10 floats (posSizeRot:4, color:4, kindRot:2)
    {
      const prog = this.programs.particle;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.centerQuad);
      const locC = gl.getAttribLocation(prog, "aCorner");
      gl.enableVertexAttribArray(locC);
      gl.vertexAttribPointer(locC, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.partInst);
      const stride = 10 * 4;
      const locP = gl.getAttribLocation(prog, "aPosSizeRot");
      const locCol = gl.getAttribLocation(prog, "aColor");
      const locK = gl.getAttribLocation(prog, "aKindRot");
      gl.enableVertexAttribArray(locP);
      gl.vertexAttribPointer(locP, 4, gl.FLOAT, false, stride, 0);
      gl.vertexAttribDivisor(locP, 1);
      gl.enableVertexAttribArray(locCol);
      gl.vertexAttribPointer(locCol, 4, gl.FLOAT, false, stride, 16);
      gl.vertexAttribDivisor(locCol, 1);
      gl.enableVertexAttribArray(locK);
      gl.vertexAttribPointer(locK, 2, gl.FLOAT, false, stride, 32);
      gl.vertexAttribDivisor(locK, 1);
      gl.bindVertexArray(null);
      this.vaos.particles = vao;
    }

    // Peel dynamic mesh VAO: stride 8 floats (screen:2, uv:2, normal:3, crease:1)
    {
      const prog = this.programs.peelMesh;
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.peelMesh);
      const stride = 8 * 4;
      const locS = gl.getAttribLocation(prog, "aScreen");
      const locU = gl.getAttribLocation(prog, "aUv");
      const locN = gl.getAttribLocation(prog, "aNormal");
      const locCr = gl.getAttribLocation(prog, "aCrease");
      gl.enableVertexAttribArray(locS);
      gl.vertexAttribPointer(locS, 2, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(locU);
      gl.vertexAttribPointer(locU, 2, gl.FLOAT, false, stride, 8);
      gl.enableVertexAttribArray(locN);
      gl.vertexAttribPointer(locN, 3, gl.FLOAT, false, stride, 16);
      gl.enableVertexAttribArray(locCr);
      gl.vertexAttribPointer(locCr, 1, gl.FLOAT, false, stride, 28);
      gl.bindVertexArray(null);
      this.vaos.peel = vao;
    }
  }

  uploadTexture(sourceCanvas) {
    if (this.mode !== "webgl2" || !this.gl) return null;
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return tex;
  }

  deleteTexture(tex) {
    if (this.gl && tex) this.gl.deleteTexture(tex);
  }

  resize(cssW, cssH, dpr) {
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
  }

  clear() {
    if (this.mode === "webgl2" && this.gl) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else if (this.mode === "2d" && this.ctx2d) {
      this.ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  renderEffects(effects) {
    if (this.mode === "webgl2" && this.gl) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      for (const fx of effects) {
        if (fx.type === "burn") this._drawBurnGL(fx);
        else if (fx.type === "plume") this._drawPlumeGL(fx);
        else if (fx.type === "blocks") this._drawBlocksGL(fx);
        else if (fx.type === "peel") this._drawPeelGL(fx);
      }
    } else if (this.mode === "2d" && this.ctx2d) {
      const ctx = this.ctx2d;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.cssW, this.cssH);
      for (const fx of effects) {
        if (fx.type === "blocks") this._drawBlocks2D(ctx, fx);
        else this._drawFade2D(ctx, fx);
      }
    }
  }

  _drawParticlesGL(particleFloats, count) {
    if (!count) return;
    const gl = this.gl;
    const prog = this.programs.particle;
    gl.useProgram(prog);
    gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
    gl.bindVertexArray(this.vaos.particles);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.partInst);
    gl.bufferData(gl.ARRAY_BUFFER, particleFloats.subarray(0, count * 10), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
    gl.bindVertexArray(null);
  }

  _drawBurnGL(fx) {
    const gl = this.gl;
    const t = fx.elapsed;
    const level = (t / 1.15) * 1.4 - 0.1;
    const k = fx.scaleK;
    const padX = 36 * k;
    const padTop = 108 * k;
    const padBot = 36 * k;

    // Pass 1: Light behind
    {
      const prog = this.programs.burnFx;
      gl.useProgram(prog);
      gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
      gl.uniform4f(
        gl.getUniformLocation(prog, "uQuad"),
        fx.x - padX,
        fx.y - padTop,
        fx.w + padX * 2,
        fx.h + padTop + padBot
      );
      gl.uniform4f(gl.getUniformLocation(prog, "uRect"), fx.x, fx.y, fx.w, fx.h);
      gl.uniform2f(gl.getUniformLocation(prog, "uClick"), fx.clickX, fx.clickY);
      gl.uniform1f(gl.getUniformLocation(prog, "uMaxD"), fx.maxD);
      gl.uniform1f(gl.getUniformLocation(prog, "uLevel"), level);
      gl.uniform1f(gl.getUniformLocation(prog, "uTime"), t);
      gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), fx.radius);
      gl.uniform1f(gl.getUniformLocation(prog, "uScaleK"), k);
      gl.uniform1f(gl.getUniformLocation(prog, "uDark"), fx.isDark ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(prog, "uPass"), 0.0);
      gl.uniform1f(gl.getUniformLocation(prog, "uSeed"), fx.seed);
      gl.bindVertexArray(this.vaos.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Pass 2: Burning paper mesh (6px cells)
    if (level < 1.38) {
      const prog = this.programs.burnPaper;
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fx.tex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
      gl.uniform4f(gl.getUniformLocation(prog, "uRect"), fx.x, fx.y, fx.w, fx.h);
      gl.uniform2f(gl.getUniformLocation(prog, "uClick"), fx.clickX, fx.clickY);
      gl.uniform1f(gl.getUniformLocation(prog, "uMaxD"), fx.maxD);
      gl.uniform1f(gl.getUniformLocation(prog, "uLevel"), level);
      gl.uniform1f(gl.getUniformLocation(prog, "uTime"), t);
      gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), fx.radius);
      gl.uniform1f(gl.getUniformLocation(prog, "uScaleK"), k);
      gl.uniform1f(gl.getUniformLocation(prog, "uDark"), fx.isDark ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(prog, "uSeed"), fx.seed);
      gl.bindVertexArray(this.vaos.burnPaper);
      gl.drawArrays(gl.TRIANGLES, 0, this.burnVertCount);
    }

    // Pass 3: Rising flames
    {
      const prog = this.programs.burnFx;
      gl.useProgram(prog);
      gl.uniform1f(gl.getUniformLocation(prog, "uPass"), 1.0);
      gl.bindVertexArray(this.vaos.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
    }

    // Pass 4: 64 sparks & ash flakes
    const buf = fx.partBuf;
    let count = 0;
    for (const p of fx.particles) {
      const age = t - p.spawnT;
      if (age < 0 || age > p.life) continue;
      const u = age / p.life;
      const fade = 1 - smoothstep(0.45, 1.0, u);
      const rise = p.rise * u * k;
      const driftX = Math.sin(6 * age + p.phase) * 12 * age * k + p.drift * u * k;
      const px = fx.x + p.ox + driftX;
      const py = fx.y + p.oy - rise;
      const sz = p.size * k * (p.isSpark ? 1 - u * 0.35 : 1 - u * 0.2);
      const o = count * 10;
      buf[o] = px;
      buf[o + 1] = py;
      buf[o + 2] = sz;
      buf[o + 3] = p.isSpark ? sz : sz * 0.72;
      if (p.isSpark) {
        buf[o + 4] = 1.0;
        buf[o + 5] = 0.62;
        buf[o + 6] = 0.16;
        buf[o + 7] = fade;
        buf[o + 8] = 0.0;
        buf[o + 9] = 0.0;
      } else {
        buf[o + 4] = 0.76;
        buf[o + 5] = 0.74;
        buf[o + 6] = 0.71;
        buf[o + 7] = 0.60 * fade;
        buf[o + 8] = 1.0;
        buf[o + 9] = p.rot + p.spin * age;
      }
      count++;
    }
    this._drawParticlesGL(buf, count);
  }

  _drawPlumeGL(fx) {
    const gl = this.gl;
    const t = fx.elapsed;
    const k = fx.scaleK;

    // Pass 1: Consuming paper from bottom up
    if (t < 0.90) {
      const prog = this.programs.plumePaper;
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fx.tex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
      gl.uniform4f(gl.getUniformLocation(prog, "uQuad"), fx.x, fx.y - 24 * k, fx.w, fx.h + 24 * k);
      gl.uniform4f(gl.getUniformLocation(prog, "uRect"), fx.x, fx.y, fx.w, fx.h);
      gl.uniform1f(gl.getUniformLocation(prog, "uTime"), t);
      gl.uniform1f(gl.getUniformLocation(prog, "uScaleK"), k);
      gl.uniform1f(gl.getUniformLocation(prog, "uSeed"), fx.seed);
      gl.bindVertexArray(this.vaos.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Pass 2: Voronoi plume
    {
      const prog = this.programs.plumeFlame;
      const padX = 115 * k;
      const padTop = 300 * k;
      const padBot = 36 * k;
      gl.useProgram(prog);
      gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
      gl.uniform4f(
        gl.getUniformLocation(prog, "uQuad"),
        fx.x - padX,
        fx.y - padTop,
        fx.w + padX * 2,
        fx.h + padTop + padBot
      );
      gl.uniform4f(gl.getUniformLocation(prog, "uRect"), fx.x, fx.y, fx.w, fx.h);
      gl.uniform1f(gl.getUniformLocation(prog, "uTime"), t);
      gl.uniform1f(gl.getUniformLocation(prog, "uScaleK"), k);
      gl.uniform1f(gl.getUniformLocation(prog, "uDark"), fx.isDark ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(prog, "uSeed"), fx.seed);
      gl.bindVertexArray(this.vaos.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
    }

    // Pass 3: 6 breaking ovals + 44 pale rising dots
    const buf = fx.partBuf;
    let count = 0;
    for (const p of fx.particles) {
      const age = t - p.spawnT;
      if (age < 0 || age > p.life) continue;
      const u = age / p.life;
      const fade = (1 - smoothstep(0.55, 1.0, u)) * smoothstep(0.0, 0.12, u);
      const px = fx.x + fx.w * 0.5 + p.ox * k + Math.sin(age * 4.5 + p.phase) * p.sway * k;
      const py = fx.y + fx.h - p.startUp * k - p.rise * u * k;
      const o = count * 10;
      if (p.isOval) {
        const sz = (p.size0 + (p.size1 - p.size0) * u) * k;
        buf[o] = px;
        buf[o + 1] = py;
        buf[o + 2] = sz * 0.72;
        buf[o + 3] = sz * 1.18;
        buf[o + 4] = 1.0;
        buf[o + 5] = 0.67;
        buf[o + 6] = 0.44;
        buf[o + 7] = fade * 0.92;
        buf[o + 8] = 2.0;
        buf[o + 9] = Math.sin(age * 3.5 + p.phase) * 0.25;
      } else {
        const sz = p.size0 * k * (1 - u * 0.45);
        buf[o] = px;
        buf[o + 1] = py;
        buf[o + 2] = sz;
        buf[o + 3] = sz;
        buf[o + 4] = 1.0;
        buf[o + 5] = 0.929;
        buf[o + 6] = 0.741;
        buf[o + 7] = fade * 0.88;
        buf[o + 8] = 3.0;
        buf[o + 9] = 0.0;
      }
      count++;
    }
    this._drawParticlesGL(buf, count);
  }

  _drawBlocksGL(fx) {
    const gl = this.gl;
    const t = fx.elapsed;

    // 70ms impact swell (4%) + 55% white flash
    if (t < 0.07) {
      const flash = Math.sin((Math.PI * t) / 0.07);
      const scale = 1 + 0.04 * flash;
      const dw = fx.w * scale;
      const dh = fx.h * scale;
      const dx = fx.x - (dw - fx.w) * 0.5;
      const dy = fx.y - (dh - fx.h) * 0.5;

      const prog = this.programs.blockHit;
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fx.tex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
      gl.uniform4f(gl.getUniformLocation(prog, "uQuad"), dx, dy, dw, dh);
      gl.uniform1f(gl.getUniformLocation(prog, "uFlash"), flash * 0.55);
      gl.bindVertexArray(this.vaos.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
      return;
    }

    const buf = fx.blockBuf;
    let count = 0;
    const floorY = fx.floorY;

    for (const c of fx.chunks) {
      const age = t - 0.07 - c.stagger;
      if (age < 0) {
        const o = count * 10;
        buf[o] = fx.x + c.ox;
        buf[o + 1] = fx.y + c.oy;
        buf[o + 2] = c.size;
        buf[o + 3] = 0;
        buf[o + 4] = c.u0;
        buf[o + 5] = c.v0;
        buf[o + 6] = c.u1;
        buf[o + 7] = c.v1;
        buf[o + 8] = c.shade;
        buf[o + 9] = 1.0;
        count++;
        continue;
      }
      const pos = this._evalChunk(c, age, floorY, fx);
      if (pos.alpha <= 0.005) continue;
      const o = count * 10;
      buf[o] = pos.x;
      buf[o + 1] = pos.y;
      buf[o + 2] = c.size * pos.scale;
      buf[o + 3] = pos.rot;
      buf[o + 4] = c.u0;
      buf[o + 5] = c.v0;
      buf[o + 6] = c.u1;
      buf[o + 7] = c.v1;
      buf[o + 8] = c.shade;
      buf[o + 9] = pos.alpha;
      count++;
    }

    if (!count) return;
    const prog = this.programs.blockQuad;
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fx.tex);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
    gl.bindVertexArray(this.vaos.blocks);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.blockInst);
    gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, count * 10), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
    gl.bindVertexArray(null);
  }

  _evalChunk(c, age, floorY, fx) {
    const g = 2300 * fx.scaleK;
    const yFloor = floorY - c.floorJitter - c.size * 0.5;
    let x = fx.x + c.ox + c.vx * age;
    let y = fx.y + c.oy + c.vy * age + 0.5 * g * age * age;
    let rot = c.spin * age;

    // Analytical single bounce on floor
    const dy0 = yFloor - (fx.y + c.oy);
    const disc = c.vy * c.vy + 2 * g * dy0;
    if (disc > 0) {
      const tHit = (-c.vy + Math.sqrt(disc)) / g;
      if (tHit > 0 && age > tHit) {
        const dt = age - tHit;
        const vyHit = c.vy + g * tHit;
        const xHit = fx.x + c.ox + c.vx * tHit;
        const rotHit = c.spin * tHit;
        const vy1 = -vyHit * 0.42;
        const vx1 = c.vx * 0.60;
        const spin1 = c.spin * 0.40;
        x = xHit + vx1 * dt;
        y = yFloor + vy1 * dt + 0.5 * g * dt * dt;
        if (y > yFloor) y = yFloor;
        rot = rotHit + spin1 * dt;
      }
    }

    const fadeStart = c.fadeStart;
    const fadeU = smoothstep(fadeStart, fadeStart + 0.24, age + 0.07);
    const scale = 1 - 0.8 * fadeU;
    const alpha = 1 - fadeU;
    return { x, y, rot, scale, alpha };
  }

  _drawBlocks2D(ctx, fx) {
    const t = fx.elapsed;
    if (t < 0.07) {
      const flash = Math.sin((Math.PI * t) / 0.07);
      const scale = 1 + 0.04 * flash;
      ctx.save();
      ctx.translate(fx.x + fx.w * 0.5, fx.y + fx.h * 0.5);
      ctx.scale(scale, scale);
      ctx.drawImage(fx.snapCanvas, -fx.w * 0.5, -fx.h * 0.5, fx.w, fx.h);
      ctx.restore();
      return;
    }
    const sw = fx.snapCanvas.width;
    const sh = fx.snapCanvas.height;
    for (const c of fx.chunks) {
      const age = Math.max(0, t - 0.07 - c.stagger);
      const pos = this._evalChunk(c, age, fx.floorY, fx);
      if (pos.alpha <= 0.01) continue;
      const sz = c.size * pos.scale;
      ctx.save();
      ctx.globalAlpha = pos.alpha;
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.rot);
      ctx.drawImage(
        fx.snapCanvas,
        c.u0 * sw,
        c.v0 * sh,
        (c.u1 - c.u0) * sw,
        (c.v1 - c.v0) * sh,
        -sz * 0.5,
        -sz * 0.5,
        sz,
        sz
      );
      ctx.restore();
    }
  }

  _drawFade2D(ctx, fx) {
    const u = clamp(fx.elapsed / 0.24, 0, 1);
    const sc = 1 - 0.04 * u;
    ctx.save();
    ctx.globalAlpha = 1 - u;
    ctx.translate(fx.x + fx.w * 0.5, fx.y + fx.h * 0.5);
    ctx.scale(sc, sc);
    ctx.drawImage(fx.snapCanvas, -fx.w * 0.5, -fx.h * 0.5, fx.w, fx.h);
    ctx.restore();
  }

  _evalPeelVertex(lx, ly, fx, line, beta) {
    const r = 20 * fx.scaleK;
    const R = 420 * fx.scaleK;
    const dx = fx.peelDirX;
    const dy = fx.peelDirY;
    const proj = (lx - fx.w) * dx + ly * dy;

    if (proj >= line) {
      const crease = clamp(1 - (proj - line) / 16, 0, 1);
      return {
        wx: fx.x + lx,
        wy: fx.y + ly,
        z: 0,
        nx: 0,
        ny: 0,
        nz: 1,
        crease,
        e: 0,
      };
    }

    const e = line - proj;
    const sMax = r * beta;
    let along;
    let z;
    let ang;
    if (e <= sMax) {
      ang = e / r;
      along = line - r * Math.sin(ang);
      z = r * (1 - Math.cos(ang));
    } else {
      const ds = e - sMax;
      const along0 = line - r * Math.sin(beta);
      const z0 = r * (1 - Math.cos(beta));
      ang = beta + ds / R;
      along = along0 - R * (Math.sin(ang) - Math.sin(beta));
      z = z0 + R * (Math.cos(beta) - Math.cos(ang));
    }

    const delta = along - proj;
    const wx = fx.x + lx + dx * delta;
    const wy = fx.y + ly + dy * delta;
    const nx = dx * Math.sin(ang);
    const ny = dy * Math.sin(ang);
    const nz = Math.cos(ang);
    return { wx, wy, z, nx, ny, nz, crease: 0, e };
  }

  _drawPeelGL(fx) {
    const gl = this.gl;
    const t = fx.elapsed;
    const pullDur = 0.62;
    const p = clamp(t / pullDur, 0, 1);
    const line = fx.peelReach * p * p * (1.6 - 0.6 * p);
    const beta = 1.35 + 0.65 * p;

    // 1. Adhesive residue left behind
    const adhAlpha = t <= pullDur ? 1.0 : 1.0 - smoothstep(0.0, 0.30, t - pullDur);
    if (adhAlpha > 0.005) {
      const prog = this.programs.peelAdhesive;
      gl.useProgram(prog);
      gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
      gl.uniform4f(gl.getUniformLocation(prog, "uQuad"), fx.x, fx.y, fx.w, fx.h);
      gl.uniform4f(gl.getUniformLocation(prog, "uRect"), fx.x, fx.y, fx.w, fx.h);
      gl.uniform2f(gl.getUniformLocation(prog, "uDir"), fx.peelDirX, fx.peelDirY);
      gl.uniform1f(gl.getUniformLocation(prog, "uLine"), t <= pullDur ? line : fx.peelReach + 20);
      gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), fx.radius);
      gl.uniform1f(gl.getUniformLocation(prog, "uAlpha"), adhAlpha);
      gl.uniform1f(gl.getUniformLocation(prog, "uDark"), fx.isDark ? 1.0 : 0.0);
      gl.bindVertexArray(this.vaos.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Released flight alpha
    const dtRel = Math.max(0, t - pullDur);
    const stickerAlpha = dtRel === 0 ? 1.0 : 1.0 - smoothstep(0.30, 0.55, dtRel);
    if (stickerAlpha <= 0.004) {
      gl.bindVertexArray(null);
      return;
    }

    const cols = fx.peelCols;
    const rows = fx.peelRows;
    const grid = fx.peelGrid;

    // Release rigid motion transform (center of mass velocity + air drag + fall + spin)
    let relDx = 0;
    let relDy = 0;
    let relDz = 0;
    let relCos = 1;
    let relSin = 0;
    if (dtRel > 0) {
      const g = (1 - Math.exp(-5 * dtRel)) / 5;
      relDx = fx.relVx * g;
      relDy = fx.relVy * g + (1500 / 5) * (dtRel - g);
      relDz = fx.relVz * g;
      const rot = 2.4 * g;
      relCos = Math.cos(rot);
      relSin = Math.sin(rot);
    }

    const evalLine = dtRel > 0 ? fx.peelReach : line;
    const evalBeta = dtRel > 0 ? 2.0 : beta;
    const cxView = this.cssW * 0.5;
    const cyView = this.cssH * 0.5;
    const focal = 1400;

    // Populate vertices
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const ly = v * fx.h;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const lx = u * fx.w;
        const pt = this._evalPeelVertex(lx, ly, fx, evalLine, evalBeta);
        let wx = pt.wx;
        let wy = pt.wy;
        let z = pt.z;
        let nx = pt.nx;
        let ny = pt.ny;

        if (dtRel > 0) {
          const rx = wx - fx.relCmX;
          const ry = wy - fx.relCmY;
          wx = fx.relCmX + rx * relCos - ry * relSin + relDx;
          wy = fx.relCmY + rx * relSin + ry * relCos + relDy;
          z = Math.max(0, z + relDz);
          const rnx = nx * relCos - ny * relSin;
          const rny = nx * relSin + ny * relCos;
          nx = rnx;
          ny = rny;
        }

        const sc = focal / Math.max(240, focal - z);
        const sx = cxView + (wx - cxView) * sc;
        const sy = cyView + (wy - cyView) * sc;

        const idx = r * (cols + 1) + c;
        const slot = grid[idx];
        slot.sx = sx;
        slot.sy = sy;
        slot.wx = wx;
        slot.wy = wy;
        slot.z = z;
        slot.u = u;
        slot.v = v;
        slot.nx = nx;
        slot.ny = ny;
        slot.nz = pt.nz;
        slot.crease = pt.crease;
        slot.e = pt.e;
      }
    }

    // Separate stuck quads and lifted flap quads, sort flap quads from stuck end -> free end
    const stuckList = [];
    const flapList = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i00 = r * (cols + 1) + c;
        const i10 = i00 + 1;
        const i01 = i00 + (cols + 1);
        const i11 = i01 + 1;
        const q00 = grid[i00];
        const q10 = grid[i10];
        const q01 = grid[i01];
        const q11 = grid[i11];
        const avgE = (q00.e + q10.e + q01.e + q11.e) * 0.25;
        if (avgE <= 0.001 && dtRel === 0) {
          stuckList.push([q00, q10, q01, q11]);
        } else {
          flapList.push({ q: [q00, q10, q01, q11], avgE });
        }
      }
    }
    flapList.sort((a, b) => a.avgE - b.avgE);

    const prog = this.programs.peelMesh;
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fx.tex);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(prog, "uCanvas"), this.cssW, this.cssH);
    gl.uniform2f(gl.getUniformLocation(prog, "uCardSize"), fx.w, fx.h);
    gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), fx.radius);
    gl.uniform3f(gl.getUniformLocation(prog, "uBackColor"), fx.backRgb[0], fx.backRgb[1], fx.backRgb[2]);
    gl.uniform1f(gl.getUniformLocation(prog, "uAlpha"), stickerAlpha);
    gl.uniform1f(gl.getUniformLocation(prog, "uDark"), fx.isDark ? 1.0 : 0.0);

    const vbuf = fx.peelVertBuf;
    const pushVert = (arr, ptr, sx, sy, u, v, nx, ny, nz, cr) => {
      arr[ptr] = sx;
      arr[ptr + 1] = sy;
      arr[ptr + 2] = u;
      arr[ptr + 3] = v;
      arr[ptr + 4] = nx;
      arr[ptr + 5] = ny;
      arr[ptr + 6] = nz;
      arr[ptr + 7] = cr;
      return ptr + 8;
    };

    const drawQuadList = (list, isShadow) => {
      if (!list.length) return;
      let ptr = 0;
      const baseShAlpha = fx.isDark ? 0.48 : 0.32;
      for (const item of list) {
        const [a, b, c, d] = isShadow ? item.q : Array.isArray(item) ? item : item.q;
        if (isShadow) {
          const avgZ = (a.z + b.z + c.z + d.z) * 0.25;
          if (avgZ < 1.5) continue;
          const verts = [a, b, c, b, d, c];
          for (const vt of verts) {
            const liftIn = smoothstep(0, 14, vt.z);
            const sa = (baseShAlpha / (1 + vt.z / 170)) * liftIn * 0.42;
            const shX = vt.wx + 0.14 * vt.z;
            const shY = vt.wy + 0.22 * vt.z;
            ptr = pushVert(vbuf, ptr, shX, shY, vt.u, vt.v, 0, 0, 1, sa);
          }
        } else {
          const verts = [a, b, c, b, d, c];
          for (const vt of verts) {
            ptr = pushVert(vbuf, ptr, vt.sx, vt.sy, vt.u, vt.v, vt.nx, vt.ny, vt.nz, vt.crease);
          }
        }
      }
      if (!ptr) return;
      gl.uniform1f(gl.getUniformLocation(prog, "uShadowPass"), isShadow ? 1.0 : 0.0);
      gl.bindVertexArray(this.vaos.peel);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.peelMesh);
      gl.bufferData(gl.ARRAY_BUFFER, vbuf.subarray(0, ptr), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, ptr / 8);
    };

    // Draw order: stuck sheet -> cast shadow -> flap (stuck end -> free end)
    drawQuadList(stuckList, false);
    drawQuadList(flapList, true);
    drawQuadList(flapList, false);
    gl.bindVertexArray(null);
  }

  destroy() {
    if (this.gl) {
      const gl = this.gl;
      for (const p of Object.values(this.programs)) gl.deleteProgram(p);
      for (const b of Object.values(this.buffers)) gl.deleteBuffer(b);
      for (const v of Object.values(this.vaos)) gl.deleteVertexArray(v);
    }
    this.programs = {};
    this.buffers = {};
    this.vaos = {};
    this.gl = null;
    this.ctx2d = null;
    this._inited = false;
  }
}

// ---------- Web Component ----------

export class DpCardDeleteFx extends HTMLElement {
  static get observedAttributes() {
    return ["effect", "neighbors", "lang", "theme", "reduced-motion"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._lang = "zh";
    this._effect = "burn";
    this._neighbors = true;
    this._customItems = null;
    this._sourceItems = DEFAULT_ITEMS.zh.map((it) => ({ ...it }));
    this._items = this._sourceItems.map((it) => ({ ...it }));
    this._undoStack = [];
    this._activeFx = [];
    this._springs = new Map(); // cardId -> { startMs, fromY, el }
    this._spacers = new Map(); // fxId -> { el, timerId, itemId }
    this._rafId = 0;
    this._fxSeq = 0;
    this._renderer = null;
    this._reducedMedia = typeof matchMedia === "function"
      ? matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._tick = this._tick.bind(this);
  }

  get effect() {
    return this._effect;
  }
  set effect(v) {
    if (EFFECTS.includes(v)) this.setAttribute("effect", v);
  }

  get items() {
    return this._items.map((it) => ({ ...it }));
  }
  set items(list) {
    if (!Array.isArray(list)) return;
    this._clearAllEffects();
    this._customItems = list.map((it, idx) => ({
      id: String(it.id ?? `item-${idx}`),
      title: String(it.title ?? ""),
      desc: String(it.desc ?? ""),
      tag: String(it.tag ?? ""),
      meta: String(it.meta ?? ""),
      color: String(it.color ?? "#3d68b8"),
    }));
    this._sourceItems = this._customItems.map((it) => ({ ...it }));
    this._items = this._sourceItems.map((it) => ({ ...it }));
    this._undoStack = [];
    if (this.isConnected) this._renderList();
  }

  connectedCallback() {
    this._syncAttributes();
    this._buildDom();
    this._renderTabs();
    this._renderList();
    this._renderFooter();
    this.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback() {
    this.removeEventListener("keydown", this._onKeyDown);
    this._clearAllEffects();
    if (this._renderer) {
      this._renderer.destroy();
      this._renderer = null;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === "effect" && EFFECTS.includes(newVal)) {
      this._effect = newVal;
      if (this._tabsEl) this._renderTabs();
    } else if (name === "neighbors") {
      this._neighbors = newVal !== "false";
      if (!this._neighbors) this._resetAllNeighborStyles();
    } else if (name === "lang") {
      const nextLang = newVal === "en" ? "en" : "zh";
      if (nextLang !== this._lang) {
        this._lang = nextLang;
        if (!this._customItems) {
          const deletedIds = new Set(this._undoStack.map((u) => u.item.id));
          this._sourceItems = DEFAULT_ITEMS[this._lang].map((it) => ({ ...it }));
          const byId = new Map(this._sourceItems.map((it) => [it.id, it]));
          this._items = this._sourceItems.filter((it) => !deletedIds.has(it.id)).map((it) => ({ ...it }));
          this._undoStack = this._undoStack.map((entry) => ({
            ...entry,
            item: { ...(byId.get(entry.item.id) || entry.item) },
          }));
        }
        if (this._listEl) {
          this._renderTabs();
          this._renderList();
          this._renderFooter();
        }
      }
    }
  }

  _syncAttributes() {
    const eff = this.getAttribute("effect");
    if (EFFECTS.includes(eff)) this._effect = eff;
    this._neighbors = this.getAttribute("neighbors") !== "false";
    this._lang = this.getAttribute("lang") === "en" ? "en" : "zh";
    if (!this._customItems) {
      this._sourceItems = DEFAULT_ITEMS[this._lang].map((it) => ({ ...it }));
      this._items = this._sourceItems.map((it) => ({ ...it }));
    }
  }

  _isReducedMotion() {
    return this.hasAttribute("reduced-motion") || Boolean(this._reducedMedia?.matches);
  }

  _isDark() {
    return this.getAttribute("theme") === "dark";
  }

  _copy() {
    return COPY[this._lang] || COPY.zh;
  }

  _buildDom() {
    const copy = this._copy();
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <div class="shell">
        <div class="head-bar">
          <div class="tabs" role="tablist" aria-label="${copy.tablistLabel}"></div>
          <span class="count-pill" aria-hidden="true"></span>
        </div>
        <div class="stage-body">
          <ul class="list" aria-label="${copy.listLabel}"></ul>
        </div>
        <canvas class="fx-canvas" aria-hidden="true"></canvas>
        <div class="foot-bar">
          <span class="foot-msg"></span>
          <div class="foot-actions"></div>
        </div>
        <div class="sr-only" aria-live="polite" aria-atomic="true"></div>
      </div>
    `;

    this._shellEl = this.shadowRoot.querySelector(".shell");
    this._tabsEl = this.shadowRoot.querySelector(".tabs");
    this._countEl = this.shadowRoot.querySelector(".count-pill");
    this._listEl = this.shadowRoot.querySelector(".list");
    this._canvasEl = this.shadowRoot.querySelector(".fx-canvas");
    this._footMsgEl = this.shadowRoot.querySelector(".foot-msg");
    this._footActionsEl = this.shadowRoot.querySelector(".foot-actions");
    this._liveEl = this.shadowRoot.querySelector(".sr-only");
    this._renderer = new DeleteFxRenderer(this._canvasEl);
  }

  _renderTabs() {
    if (!this._tabsEl) return;
    const copy = this._copy();
    this._tabsEl.setAttribute("aria-label", copy.tablistLabel);
    this._tabsEl.innerHTML = "";

    for (const id of EFFECTS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab";
      btn.setAttribute("role", "tab");
      btn.dataset.effect = id;
      const selected = id === this._effect;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
      btn.innerHTML = `${EFFECT_ICONS[id]}<span>${copy.effects[id]}</span>`;
      btn.addEventListener("click", () => this._selectEffect(id));
      btn.addEventListener("keydown", (e) => {
        const idx = EFFECTS.indexOf(id);
        let next = -1;
        if (e.key === "ArrowRight") next = (idx + 1) % EFFECTS.length;
        else if (e.key === "ArrowLeft") next = (idx - 1 + EFFECTS.length) % EFFECTS.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = EFFECTS.length - 1;
        if (next >= 0) {
          e.preventDefault();
          this._selectEffect(EFFECTS[next], true);
        }
      });
      this._tabsEl.appendChild(btn);
    }
  }

  _selectEffect(id, focusTab = false) {
    if (!EFFECTS.includes(id) || id === this._effect) return;
    this._effect = id;
    this.setAttribute("effect", id);
    this._renderTabs();
    if (focusTab) {
      const target = this._tabsEl?.querySelector(`[data-effect="${id}"]`);
      target?.focus();
    }
    this.dispatchEvent(new CustomEvent("dp-effect-change", { detail: { effect: id }, bubbles: true }));
  }

  _createCardNode(item, entering = false) {
    const copy = this._copy();
    const li = document.createElement("li");
    li.className = "card";
    li.dataset.id = item.id;
    li.tabIndex = 0;
    if (entering) {
      li.dataset.entering = "1";
      li.addEventListener("animationend", () => delete li.dataset.entering, { once: true });
    }

    const main = document.createElement("div");
    main.className = "card-main";

    const top = document.createElement("div");
    top.className = "card-top";

    if (item.tag) {
      const tag = document.createElement("span");
      tag.className = "card-tag";
      const dot = document.createElement("span");
      dot.className = "tag-dot";
      dot.style.backgroundColor = item.color || "#3d68b8";
      const txt = document.createElement("span");
      txt.className = "tag-text";
      txt.textContent = item.tag;
      tag.append(dot, txt);
      top.appendChild(tag);
    }

    if (item.meta) {
      const meta = document.createElement("span");
      meta.className = "card-meta";
      meta.textContent = item.meta;
      top.appendChild(meta);
    }

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = item.title;

    const desc = document.createElement("p");
    desc.className = "card-desc";
    desc.textContent = item.desc;

    main.append(top, title, desc);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "del-btn";
    btn.setAttribute("aria-label", copy.deleteBtn(item.title));
    btn.innerHTML = CLOSE_ICON;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.deleteCard(item.id, { originEl: btn });
    });

    li.addEventListener("keydown", (e) => {
      if ((e.key === "Delete" || e.key === "Backspace") && e.target === li) {
        e.preventDefault();
        this.deleteCard(item.id, { originEl: btn, moveFocus: true });
      }
    });

    li.append(main, btn);
    return li;
  }

  _renderList() {
    if (!this._listEl) return;
    const copy = this._copy();
    this._listEl.setAttribute("aria-label", copy.listLabel);
    this._listEl.innerHTML = "";

    if (this._items.length === 0) {
      this._appendEmptyState();
    } else {
      for (const item of this._items) {
        this._listEl.appendChild(this._createCardNode(item));
      }
    }
    this._updateCount();
  }

  _appendEmptyState() {
    if (!this._listEl || this._listEl.querySelector(".empty-state")) return;
    const copy = this._copy();
    const box = document.createElement("li");
    box.className = "empty-state";
    const h = document.createElement("p");
    h.className = "empty-title";
    h.textContent = copy.emptyTitle;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "empty-btn";
    btn.textContent = copy.emptyBtn;
    btn.addEventListener("click", () => this.restoreAll());
    box.append(h, btn);
    this._listEl.appendChild(box);
  }

  _updateCount() {
    if (!this._countEl) return;
    this._countEl.textContent = `${this._items.length} / ${this._sourceItems.length}`;
  }

  _renderFooter() {
    if (!this._footMsgEl || !this._footActionsEl) return;
    const copy = this._copy();
    this._footActionsEl.innerHTML = "";

    if (this._undoStack.length === 0) {
      this._footMsgEl.textContent = copy.hintIdle;
      return;
    }

    const last = this._undoStack[this._undoStack.length - 1];
    this._footMsgEl.textContent = copy.deletedMsg(last.item.title);

    const undoBtn = document.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "foot-btn primary";
    undoBtn.innerHTML = `${UNDO_ICON}<span>${copy.undo}</span>`;
    undoBtn.addEventListener("click", () => this.undo());

    const restoreBtn = document.createElement("button");
    restoreBtn.type = "button";
    restoreBtn.className = "foot-btn";
    restoreBtn.textContent = copy.restoreAll;
    restoreBtn.addEventListener("click", () => this.restoreAll());

    this._footActionsEl.append(undoBtn, restoreBtn);
  }

  _announce(text) {
    if (!this._liveEl) return;
    this._liveEl.textContent = "";
    requestAnimationFrame(() => {
      if (this._liveEl) this._liveEl.textContent = text;
    });
  }

  _onKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
      if (this._undoStack.length > 0) {
        e.preventDefault();
        this.undo();
      }
    }
  }

  // ---------- Delete / Undo / Restore / Replay ----------

  deleteCard(idOrIndex, options = {}) {
    let idx = -1;
    if (typeof idOrIndex === "number") {
      idx = idOrIndex;
    } else {
      idx = this._items.findIndex((it) => it.id === idOrIndex);
    }
    if (idx < 0 || idx >= this._items.length) return false;

    const item = this._items[idx];
    const cardEl = this._listEl?.querySelector(`.card[data-id="${CSS.escape(item.id)}"]`);
    if (!cardEl) return false;

    const effect = EFFECTS.includes(options.effect) ? options.effect : this._effect;
    const shellRect = this._shellEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const btnEl = options.originEl || cardEl.querySelector(".del-btn");
    const btnRect = btnEl ? btnEl.getBoundingClientRect() : null;

    // 1. Focus target before removing
    const allCards = [...this._listEl.querySelectorAll(".card:not([data-fading='1'])")];
    const domIdx = allCards.indexOf(cardEl);
    const nextFocusCard = allCards[domIdx + 1] || allCards[domIdx - 1] || null;

    // 2. Commit data removal immediately (non-blocking)
    this._items.splice(idx, 1);
    const fxId = ++this._fxSeq;
    this._undoStack.push({ item, index: idx, fxId });

    const useFallbackFade =
      this._isReducedMotion() ||
      this._activeFx.length >= MAX_CONCURRENT_FX ||
      this._renderer.ensureInit() === "none";

    if (useFallbackFade) {
      cardEl.dataset.fading = "1";
      const timerId = setTimeout(() => {
        this._spacers.delete(fxId);
        if (cardEl.isConnected) {
          this._closeGapWithSpring(() => cardEl.remove());
        }
        if (this._items.length === 0 && this._spacers.size === 0) {
          this._appendEmptyState();
        }
      }, 220);
      this._spacers.set(fxId, { el: cardEl, timerId, itemId: item.id, isFadeCard: true });
    } else {
      // 3. Synchronously capture 2x snapshot before hiding real card
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const snap = snapshotCardElement(cardEl, dpr);
      const fx = this._createFxInstance(fxId, item, effect, snap, cardRect, shellRect, btnRect, domIdx);

      // Replace card with inert same-height spacer until gap-close delay
      const spacer = document.createElement("li");
      spacer.className = "spacer";
      spacer.setAttribute("aria-hidden", "true");
      spacer.style.height = `${cardRect.height}px`;
      cardEl.replaceWith(spacer);

      const delayMs = GAP_DELAY_MS[effect] ?? 600;
      const timerId = setTimeout(() => {
        this._spacers.delete(fxId);
        if (spacer.isConnected) {
          this._closeGapWithSpring(() => spacer.remove());
        }
        if (this._items.length === 0 && this._spacers.size === 0) {
          this._appendEmptyState();
        }
      }, delayMs);

      this._spacers.set(fxId, { el: spacer, timerId, itemId: item.id, isFadeCard: false });
      this._activeFx.push(fx);
      this._ensureLoop();
    }

    this._updateCount();
    this._renderFooter();
    this._announce(this._copy().liveDeleted(item.title, this._items.length));

    if (options.moveFocus) {
      if (nextFocusCard && nextFocusCard.isConnected) {
        nextFocusCard.focus();
      } else {
        this._footActionsEl?.querySelector(".foot-btn")?.focus();
      }
    }

    this.dispatchEvent(
      new CustomEvent("dp-delete", {
        detail: { id: item.id, effect, remaining: this._items.length },
        bubbles: true,
      })
    );
    return true;
  }

  undo() {
    if (!this._undoStack.length) return false;
    const entry = this._undoStack.pop();
    const { item, index, fxId } = entry;

    // Cancel running effect for this item immediately
    this._cancelFxById(fxId);

    // Clear empty state if shown
    this._listEl?.querySelector(".empty-state")?.remove();

    const insertIdx = clamp(index, 0, this._items.length);
    this._items.splice(insertIdx, 0, item);

    const pendingSpacer = this._spacers.get(fxId);
    if (pendingSpacer) {
      clearTimeout(pendingSpacer.timerId);
      this._spacers.delete(fxId);
      const cardEl = this._createCardNode(item, true);
      if (pendingSpacer.el.isConnected) {
        pendingSpacer.el.replaceWith(cardEl);
      } else {
        this._insertCardAtIndex(cardEl, insertIdx);
      }
    } else {
      const cardEl = this._createCardNode(item, true);
      this._closeGapWithSpring(() => {
        this._insertCardAtIndex(cardEl, insertIdx);
      });
    }

    this._updateCount();
    this._renderFooter();
    this._announce(this._copy().liveUndone(item.title, this._items.length));

    this.dispatchEvent(
      new CustomEvent("dp-undo", {
        detail: { id: item.id, remaining: this._items.length },
        bubbles: true,
      })
    );
    return true;
  }

  restoreAll() {
    this._clearAllEffects();
    this._items = this._sourceItems.map((it) => ({ ...it }));
    this._undoStack = [];
    this._renderList();
    this._renderFooter();
    this._announce(this._copy().liveRestored(this._items.length));
    this.dispatchEvent(
      new CustomEvent("dp-restore", { detail: { count: this._items.length }, bubbles: true })
    );
  }

  replay() {
    if (this._items.length <= 1) {
      this.restoreAll();
    }
    requestAnimationFrame(() => {
      const targetIdx = this._items.length >= 3 ? 1 : 0;
      if (this._items[targetIdx]) {
        this.deleteCard(targetIdx);
      }
    });
  }

  _insertCardAtIndex(cardEl, idx) {
    const liveCards = [...this._listEl.querySelectorAll(".card:not([data-fading='1'])")];
    if (idx < liveCards.length) {
      this._listEl.insertBefore(cardEl, liveCards[idx]);
    } else {
      this._listEl.appendChild(cardEl);
    }
  }

  // ---------- FLIP Spring Gap Close (transform-only, 1 - exp(-7t)*cos(6t) over 520ms) ----------

  _closeGapWithSpring(mutateDom) {
    if (!this._listEl) {
      mutateDom();
      return;
    }

    const cardsBefore = [...this._listEl.querySelectorAll(".card")];
    const beforeTops = new Map();
    for (const el of cardsBefore) {
      beforeTops.set(el.dataset.id, el.getBoundingClientRect().top);
    }

    mutateDom();

    if (this._isReducedMotion()) return;

    const now = performance.now();
    const cardsAfter = [...this._listEl.querySelectorAll(".card")];
    let anyMoved = false;

    for (const el of cardsAfter) {
      const id = el.dataset.id;
      if (!beforeTops.has(id)) continue;
      const oldTop = beforeTops.get(id);
      const newTop = el.getBoundingClientRect().top;
      const delta = oldTop - newTop;
      if (Math.abs(delta) > 0.5) {
        const existing = this._springs.get(id);
        const carry = existing ? existing.currentY : 0;
        this._springs.set(id, {
          el,
          startMs: now,
          fromY: delta + carry,
          currentY: delta + carry,
        });
        anyMoved = true;
      }
    }

    if (anyMoved) this._ensureLoop();
  }

  // ---------- Effect Factory & Per-Frame Loop ----------

  _createFxInstance(fxId, item, type, snap, cardRect, shellRect, btnRect, originDomIdx) {
    const x = cardRect.left - shellRect.left;
    const y = cardRect.top - shellRect.top;
    const w = snap.w;
    const h = snap.h;
    const scaleK = clamp(Math.sqrt((w * h) / (432 * 130)), 0.6, 1.4);
    const clickX = btnRect ? btnRect.left - cardRect.left + btnRect.width * 0.5 : w - 24;
    const clickY = btnRect ? btnRect.top - cardRect.top + btnRect.height * 0.5 : 24;
    const maxD = Math.max(
      Math.hypot(clickX, clickY * 1.15),
      Math.hypot(w - clickX, clickY * 1.15),
      Math.hypot(clickX, (h - clickY) * 1.15),
      Math.hypot(w - clickX, (h - clickY) * 1.15)
    );
    const rand = seededRand((fxId * 2654435761) >>> 0);
    const seed = rand() * 80;
    const tex = this._renderer.uploadTexture(snap.canvas);

    const fx = {
      id: fxId,
      itemId: item.id,
      type,
      x,
      y,
      w,
      h,
      radius: snap.radius,
      scaleK,
      clickX,
      clickY,
      maxD,
      seed,
      tex,
      snapCanvas: snap.canvas,
      isDark: this._isDark(),
      startMs: performance.now(),
      elapsed: 0,
      duration: EFFECT_DURATION[type] ?? 1.4,
      originCenterY: y + h * 0.5,
      originDomIdx,
      floorY: shellRect.height - 48,
    };

    if (type === "burn") {
      const particles = [];
      for (let i = 0; i < 64; i++) {
        const ox = rand() * w;
        const oy = rand() * h;
        const d0 = Math.hypot(ox - clickX, (oy - clickY) * 1.15) / Math.max(maxD, 1);
        const approxF = d0 + (rand() - 0.5) * 0.25;
        const spawnT = clamp(((approxF + 0.1) / 1.4) * 1.15, 0.05, 1.15);
        const isSpark = i < 51; // 80% sparks, 20% flakes
        particles.push({
          ox,
          oy,
          spawnT,
          life: 0.5 + rand() * 0.7,
          isSpark,
          size: isSpark ? 2.5 + rand() * 2.0 : 3.0 + rand() * 5.0,
          rise: (60 + rand() * 180) * (isSpark ? 1.2 : 0.8),
          drift: (rand() - 0.5) * 40,
          phase: rand() * Math.PI * 2,
          rot: rand() * Math.PI * 2,
          spin: (rand() - 0.5) * 4.5,
        });
      }
      fx.particles = particles;
      fx.partBuf = new Float32Array(64 * 10);
    } else if (type === "plume") {
      const particles = [];
      // 6 breaking ovals starting at 0.25s, one every 0.13s
      for (let i = 0; i < 6; i++) {
        particles.push({
          isOval: true,
          spawnT: 0.25 + i * 0.13,
          life: 0.55 + rand() * 0.30,
          ox: (rand() - 0.5) * 58,
          startUp: 70 + rand() * 75,
          rise: 120 + rand() * 120,
          size0: 20 + rand() * 6,
          size1: 6 + rand() * 2,
          sway: 10 + rand() * 14,
          phase: rand() * Math.PI * 2,
        });
      }
      // 44 rising pale dots between 0.15 and 0.85s
      for (let i = 0; i < 44; i++) {
        particles.push({
          isOval: false,
          spawnT: 0.15 + rand() * 0.70,
          life: 0.45 + rand() * 0.45,
          ox: (rand() - 0.5) * 90,
          startUp: 16 + rand() * 110,
          rise: 90 + rand() * 145,
          size0: 4 + rand() * 8,
          size1: 2,
          sway: 6 + rand() * 14,
          phase: rand() * Math.PI * 2,
        });
      }
      fx.particles = particles;
      fx.partBuf = new Float32Array(50 * 10);
    } else if (type === "blocks") {
      const baseCell = Math.max(24, Math.round(36 * scaleK));
      const chunks = [];
      const cxCard = w * 0.5;
      const cyCard = h * 0.5;

      const pushChunk = (px, py, sz) => {
        const ox = px + sz * 0.5;
        const oy = py + sz * 0.5;
        const dx = ox - cxCard;
        const dy = (oy - cyCard - 14) * 2.2;
        const rx = dx + (rand() - 0.5) * 40;
        const ry = dy + (rand() - 0.5) * 40;
        const len = Math.max(Math.hypot(rx, ry), 1);
        const nearness = clamp(1 - Math.hypot(ox - clickX, oy - clickY) / Math.max(maxD, 1), 0, 1);
        const speed = (200 + rand() * 400 + 220 * nearness) * (1.25 - sz / 72);
        chunks.push({
          ox,
          oy,
          size: sz,
          u0: px / w,
          v0: py / h,
          u1: Math.min(1, (px + sz) / w),
          v1: Math.min(1, (py + sz) / h),
          vx: (rx / len) * speed,
          vy: (ry / len) * speed - 430 * scaleK,
          spin: (rand() - 0.5) * 12,
          stagger: rand() * 0.03,
          shade: 0.92 + rand() * 0.08,
          floorJitter: rand() * 26,
          fadeStart: 0.95 + rand() * 0.30,
        });
      };

      for (let py = 0; py < h; py += baseCell) {
        for (let px = 0; px < w; px += baseCell) {
          const r = rand();
          if (r < 0.35) {
            pushChunk(px, py, baseCell);
          } else if (r < 0.80) {
            const half = baseCell * 0.5;
            for (let sy = 0; sy < 2; sy++) {
              for (let sx = 0; sx < 2; sx++) {
                if (px + sx * half < w && py + sy * half < h) {
                  pushChunk(px + sx * half, py + sy * half, half);
                }
              }
            }
          } else {
            const q = baseCell * 0.25;
            for (let sy = 0; sy < 4; sy++) {
              for (let sx = 0; sx < 4; sx++) {
                if (px + sx * q < w && py + sy * q < h) {
                  pushChunk(px + sx * q, py + sy * q, q);
                }
              }
            }
          }
        }
      }
      fx.chunks = chunks;
      fx.blockBuf = new Float32Array(chunks.length * 10);
    } else if (type === "peel") {
      const len = Math.hypot(-0.55, 1.0);
      fx.peelDirX = -0.55 / len;
      fx.peelDirY = 1.0 / len;
      // Maximum projection from top-right (w, 0) to bottom-left (0, h)
      fx.peelReach = -w * fx.peelDirX + h * fx.peelDirY;
      fx.peelCols = Math.max(18, Math.min(84, Math.round(w / 5)));
      fx.peelRows = Math.max(10, Math.min(28, Math.round(h / 5)));
      const gridLen = (fx.peelCols + 1) * (fx.peelRows + 1);
      fx.peelGrid = Array.from({ length: gridLen }, () => ({
        sx: 0, sy: 0, wx: 0, wy: 0, z: 0, u: 0, v: 0, nx: 0, ny: 0, nz: 1, crease: 0, e: 0,
      }));
      fx.peelVertBuf = new Float32Array(fx.peelCols * fx.peelRows * 6 * 8);
      fx.backRgb = livelyStickerBack(parseHexColor(item.color));

      // Pre-measure center-of-mass velocity right before release (p = 0.96 -> 1.0)
      const measureCm = (pSample) => {
        const lineS = fx.peelReach * pSample * pSample * (1.6 - 0.6 * pSample);
        const betaS = 1.35 + 0.65 * pSample;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (let r = 0; r <= 4; r++) {
          for (let c = 0; c <= 6; c++) {
            const pt = this._renderer._evalPeelVertex((c / 6) * w, (r / 4) * h, fx, lineS, betaS);
            sx += pt.wx;
            sy += pt.wy;
            sz += pt.z;
            n++;
          }
        }
        return [sx / n, sy / n, sz / n];
      };
      const cmA = measureCm(0.95);
      const cmB = measureCm(1.0);
      const dtMeasure = 0.05 * 0.62;
      fx.relCmX = cmB[0];
      fx.relCmY = cmB[1];
      fx.relVx = (cmB[0] - cmA[0]) / dtMeasure;
      fx.relVy = (cmB[1] - cmA[1]) / dtMeasure;
      fx.relVz = (cmB[2] - cmA[2]) / dtMeasure;
    }

    return fx;
  }

  _ensureLoop() {
    if (!this._rafId) {
      this._rafId = requestAnimationFrame(this._tick);
    }
  }

  _tick(now) {
    this._rafId = 0;

    // 1. Resize overlay canvas cleanly when effects are active
    if (this._activeFx.length > 0 && this._shellEl) {
      const sr = this._shellEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this._renderer.resize(sr.width, sr.height, dpr);
    }

    // 2. Advance active effects and prune finished ones
    for (let i = this._activeFx.length - 1; i >= 0; i--) {
      const fx = this._activeFx[i];
      fx.elapsed = (now - fx.startMs) / 1000;
      if (fx.elapsed >= fx.duration) {
        this._renderer.deleteTexture(fx.tex);
        this._activeFx.splice(i, 1);
      }
    }

    // 3. Render effects or clear canvas when idle
    if (this._activeFx.length > 0) {
      this._renderer.renderEffects(this._activeFx);
    } else if (this._renderer && this._renderer.mode !== "none") {
      this._renderer.clear();
    }

    // 4. Advance FLIP springs (transform-only, 1 - exp(-7t)*cos(6t) over 520ms)
    for (const [id, sp] of this._springs) {
      const u = clamp((now - sp.startMs) / 520, 0, 1);
      const progress = u >= 1 ? 1 : 1 - Math.exp(-7 * u) * Math.cos(6 * u);
      sp.currentY = sp.fromY * (1 - progress);
      if (u >= 1 || !sp.el.isConnected) {
        sp.currentY = 0;
        this._springs.delete(id);
      }
    }

    // 5. Apply combined transforms + neighbor reactions to real DOM cards
    this._applyCardTransformsAndNeighbors();

    // Continue loop ONLY while something is animating (zero idle rAF!)
    if (this._activeFx.length > 0 || this._springs.size > 0) {
      this._rafId = requestAnimationFrame(this._tick);
    } else {
      this._resetAllNeighborStyles();
    }
  }

  _applyCardTransformsAndNeighbors() {
    if (!this._listEl || !this._shellEl) return;
    const shellRect = this._shellEl.getBoundingClientRect();
    const cards = [...this._listEl.querySelectorAll(".card:not([data-fading='1'])")];
    const allowNeighbors = this._neighbors && !this._isReducedMotion() && this._activeFx.length > 0;

    for (const card of cards) {
      const id = card.dataset.id;
      const sp = this._springs.get(id);
      let ty = sp ? sp.currentY : 0;
      let rot = 0;
      let scale = 1;
      let glowAlpha = 0;
      let glowRgb = "255, 176, 96";
      let glowX = "50%";
      let glowY = "50%";

      if (allowNeighbors) {
        const cr = card.getBoundingClientRect();
        const cardCenterY = cr.top - shellRect.top + cr.height * 0.5 - ty;

        for (const fx of this._activeFx) {
          const dy = cardCenterY - fx.originCenterY;
          const distSlots = Math.max(1, Math.round(Math.abs(dy) / Math.max(fx.h + 9, 60)));
          const falloff = 1 / distSlots;
          const sign = dy >= 0 ? 1 : -1;
          const t = fx.elapsed;

          if (fx.type === "burn" || fx.type === "plume") {
            const total = fx.type === "burn" ? 1.4 : 1.25;
            if (t < total) {
              const rampIn = smoothstep(0, 0.15, t);
              const rampOut = 1 - smoothstep(total - 0.35, total, t);
              const env = rampIn * rampOut;
              const flick = 0.8 + 0.2 * Math.sin(31 * t) * Math.sin(13 * t);
              const baseStrength = distSlots === 1 ? 0.42 : distSlots === 2 ? 0.10 : 0.0;
              const darkScale = fx.isDark ? 0.5 : 1.0;
              const ga = baseStrength * env * flick * darkScale;
              if (ga > glowAlpha) {
                glowAlpha = ga;
                glowRgb = fx.type === "burn" ? "255, 176, 96" : "255, 178, 150";
                glowY = sign > 0 ? "0%" : "100%";
                if (fx.type === "burn") {
                  const frontFrac = clamp(t / 1.15, 0, 1);
                  glowX = `${Math.round(88 - frontFrac * 78)}%`;
                } else {
                  glowX = "50%";
                }
              }
              const lean = (fx.type === "burn" ? 3 : 7) * falloff * env;
              ty += sign * lean;
              scale *= 1 - 0.006 * falloff * env;
            }
          } else if (fx.type === "blocks") {
            if (t > 0.07) {
              const bt = t - 0.07;
              const env = Math.exp(-6.5 * bt);
              ty += sign * 18 * falloff * env * Math.sin(24 * bt);
              rot += sign * 1.1 * falloff * env * Math.sin(20 * bt);
              scale *= 1 - 0.018 * falloff * Math.exp(-9 * bt);
            }
          } else if (fx.type === "peel") {
            if (t <= 0.62) {
              const p = t / 0.62;
              ty += -sign * 6 * falloff * (p * p);
            } else {
              const pt = t - 0.62;
              ty += -sign * 6 * falloff * Math.exp(-7 * pt) * Math.cos(26 * pt);
            }
          }
        }
      }

      if (Math.abs(ty) > 0.05 || Math.abs(rot) > 0.01 || Math.abs(scale - 1) > 0.0005) {
        card.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      } else {
        card.style.transform = "";
      }

      if (glowAlpha > 0.003) {
        card.style.setProperty("--_ga", glowAlpha.toFixed(3));
        card.style.setProperty("--_grgb", glowRgb);
        card.style.setProperty("--_gx", glowX);
        card.style.setProperty("--_gy", glowY);
      } else {
        card.style.removeProperty("--_ga");
      }
    }
  }

  _resetAllNeighborStyles() {
    if (!this._listEl) return;
    for (const card of this._listEl.querySelectorAll(".card")) {
      card.style.transform = "";
      card.style.removeProperty("--_ga");
    }
  }

  _cancelFxById(fxId) {
    const idx = this._activeFx.findIndex((f) => f.id === fxId);
    if (idx >= 0) {
      const [fx] = this._activeFx.splice(idx, 1);
      this._renderer?.deleteTexture(fx.tex);
      if (this._activeFx.length === 0) {
        this._renderer?.clear();
        this._resetAllNeighborStyles();
      }
    }
  }

  _clearAllEffects() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    for (const sp of this._spacers.values()) {
      clearTimeout(sp.timerId);
    }
    this._spacers.clear();
    for (const fx of this._activeFx) {
      this._renderer?.deleteTexture(fx.tex);
    }
    this._activeFx = [];
    this._springs.clear();
    this._renderer?.clear();
    this._resetAllNeighborStyles();
  }
}

if (!customElements.get("dp-card-delete-fx")) {
  customElements.define("dp-card-delete-fx", DpCardDeleteFx);
}
