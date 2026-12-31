/**
 * <dp-type-landscape-stamp> — 文字构景邮票
 *
 * 近看是一行行词语，远看是山脊、河谷与森林。Canvas 程序生成，零依赖、零图片。
 * 代码为本库自行编写。齿孔邮票的做法参考 xianxie6/stamp-edge-skill（未复制其源码）：
 * Copyright (c) 2026 xianzhang, MIT License（全文见同目录上一级 README.md）
 *
 * 属性：scene (ridge|ascent|valley|meadow|dunes|horizon|forest|ripple)、heading、value、
 *       issue、series（用 | 换行）、words（逗号分隔）、mark（高亮词）、seed、
 *       paper (night|day)、zoom（放大镜倍数，0 关闭）、theme、reduced-motion
 */

const W = 410, H = 690;                 // 版面坐标系，所有尺寸以此为准
const ART_TOP = 130, ART_BOTTOM = 560;

const PAPERS = {
  night: { paper: "#242320", ink: "#eadfc8", trail: "#dc6530", ghost: 0.2, deep: "#2a3222", mid: "#54623d", leaf: "#8d9c64", lit: "#efe4c6", sand: "#b39366", sandDark: "#4d3f2c", water: "#c9cbc4", sun: "#d8692c" },
  day:   { paper: "#efe6d2", ink: "#2b2820", trail: "#c2511d", ghost: 0.26, deep: "#2f3b25", mid: "#566540", leaf: "#7f8f55", lit: "#b99f6a", sand: "#b0854e", sandDark: "#6d5233", water: "#57727a", sun: "#cf5c22" },
};

const SCENES = {
  ridge:   { words: "PEAK,RIDGE,SUMMIT,ROCK", title: "HIGH RIDGE" },
  ascent:  { words: "MOUNTAIN,CLIMB,SUMMIT,PEAK", title: "LAST CLIMB" },
  valley:  { words: "RIVER,VALLEY,STREAM,PLAIN", title: "LOW VALLEY" },
  meadow:  { words: "MEADOW,GRASS,HILL,FIELD", title: "OPEN FIELD" },
  dunes:   { words: "SAND,DUNE,DESERT,WIND", title: "SLOW DUNE" },
  horizon: { words: "SKY,SUN,HORIZON,PLAIN", title: "FAR LIGHT" },
  forest:  { words: "FOREST,PINE,CONIFER,WOOD", title: "PINE WOOD" },
  ripple:  { words: "WATER,RIPPLE,CURRENT,LAKE", title: "STILL LAKE" },
};

function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 中点位移：把几个控制点打碎成山脊线 */
function jag(r, pts, rough, depth = 5) {
  let out = pts;
  for (let d = 0; d < depth; d++) {
    const next = [out[0]];
    for (let i = 1; i < out.length; i++) {
      const [x0, y0] = out[i - 1], [x1, y1] = out[i];
      next.push([(x0 + x1) / 2, (y0 + y1) / 2 + (r() - 0.5) * Math.abs(x1 - x0) * rough], out[i]);
    }
    out = next;
  }
  return out;
}

function poly(g, pts, fill) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

function line(g, pts, color, width, dash = []) {
  g.save();
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.setLineDash(dash);
  g.stroke();
  g.restore();
}

function fade(g, y0, y1, from, to) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, from);
  gr.addColorStop(1, to);
  return gr;
}

/* 一座带明暗两面的山：左侧受光、右侧背光 */
function mountain(g, r, c, x, top, half, base) {
  const left = jag(r, [[x - half, base - (base - top) * 0.18], [x - half * 0.45, top + (base - top) * 0.42], [x, top]], 0.34);
  const right = jag(r, [[x, top], [x + half * 0.5, top + (base - top) * 0.4], [x + half, base - (base - top) * 0.12]], 0.3);
  poly(g, [...left, ...right, [x + half, base], [x - half, base]], fade(g, top, base, c.mid, c.deep));
  const spine = jag(r, [[x, top], [x - half * 0.06, top + (base - top) * 0.3], [x + half * 0.12, base]], 0.5);
  poly(g, [...left, ...spine, [x - half, base]], fade(g, top, base, c.leaf, c.deep));
  const h = base - top;
  const snow = jag(r, [[x, top + 2], [x + half * 0.1, top + h * 0.24], [x - half * 0.1, top + h * 0.38], [x - half * 0.08, top + h * 0.66], [x - half * 0.34, top + h * 0.52], [x - half * 0.5, top + h * 0.78], [x - half * 0.86, top + h * 0.82]], 0.6, 4);
  poly(g, [...left.filter(([px]) => px >= x - half * 0.86), ...snow], fade(g, top + h * 0.4, base, c.lit, c.sand));
  for (let i = 0; i < 9; i++) {
    const sx = x + (r() - 0.35) * half * 0.9, sy = top + 24 + r() * (base - top) * 0.55;
    line(g, jag(r, [[sx, sy], [sx + 18 + r() * 26, sy + 36 + r() * 46]], 0.5, 3), i % 3 ? c.leaf : c.mid, 3 + r() * 3);
  }
  line(g, right.slice(0, right.length * 0.7), c.lit, 4);
}

function hill(g, r, c, y, amp, top, bottom, crest) {
  const ph = r() * 6, k = 0.011 + r() * 0.008, pts = [];
  for (let x = 0; x <= W; x += 8) pts.push([x, y + Math.sin(x * k + ph) * amp + Math.sin(x * k * 2.7 + ph) * amp * 0.28 + (r() - 0.5) * 3]);
  poly(g, [...pts, [W, ART_BOTTOM], [0, ART_BOTTOM]], fade(g, y - amp, y + 90, top, bottom));
  if (crest) line(g, pts, crest, 4.5);
  return pts;
}

/* 明暗底稿：字的颜色从这里取样 */
function paintScene(g, scene, r, c) {
  g.save();
  g.beginPath();
  g.rect(24, ART_TOP, W - 48, ART_BOTTOM - ART_TOP);
  g.clip();
  if (scene === "ridge") {
    mountain(g, r, c, 278, 190, 150, 540);
    mountain(g, r, c, 138, 224, 142, 548);
    hill(g, r, c, 494, 12, c.mid, c.deep, c.leaf);
  } else if (scene === "ascent") {
    mountain(g, r, c, 214, 176, 218, 556);
  } else if (scene === "valley") {
    hill(g, r, c, 230, 24, c.leaf, c.deep, c.lit);
    hill(g, r, c, 292, 24, c.mid, c.deep, c.lit);
    hill(g, r, c, 420, 16, c.mid, c.deep, null);
    const L = [], R = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, y = 292 + t * 268;
      const x = 218 + Math.sin(t * 8 + 0.5) * (16 + t * 44) - t * 26;
      const w = 4 + t * 34;
      L.push([x - w, y]);
      R.push([x + w, y]);
    }
    poly(g, [...L, ...R.reverse()], fade(g, 292, 560, c.water, c.lit));
    line(g, L, c.lit, 3);
  } else if (scene === "meadow") {
    hill(g, r, c, 290, 30, c.leaf, c.mid, c.lit);
    hill(g, r, c, 338, 26, c.mid, c.deep, c.leaf);
    hill(g, r, c, 396, 30, c.leaf, c.deep, c.lit);
    hill(g, r, c, 462, 18, c.mid, c.deep, c.leaf);
  } else if (scene === "dunes") {
    [[262, 22], [318, 26], [384, 20], [450, 24], [518, 14]].forEach(([y, amp], i) => hill(g, r, c, y, amp, i % 2 ? c.lit : c.sand, i % 2 ? c.sandDark : c.paper, c.lit));
  } else if (scene === "horizon") {
    g.beginPath();
    g.arc(205, 306, 64, Math.PI, 0);
    g.fillStyle = c.sun;
    g.fill();
    hill(g, r, c, 300, 8, c.leaf, c.mid, c.lit);
    hill(g, r, c, 356, 6, c.mid, c.deep, c.lit);
    for (let i = 0; i < 8; i++) {
      const y = 380 + i * 22 + r() * 8;
      line(g, [[r() * 160, y], [200 + r() * 220, y - 8 + r() * 14]], i % 2 ? c.leaf : c.mid, 6);
    }
  } else if (scene === "forest") {
    hill(g, r, c, 420, 24, c.mid, c.deep, c.leaf);
    const trees = [[70, 290], [350, 274], [132, 312], [292, 318], [206, 198], [100, 374], [248, 338], [168, 392], [326, 384], [52, 396], [380, 366]];
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, top], i) => {
      const bottom = Math.min(ART_BOTTOM - 16, top + 210), tiers = 9;
      for (let t = 0; t < tiers; t++) {
        const y = top + (t / tiers) * (bottom - top - 20), hw = 12 + t * 6.4 + r() * 6;
        poly(g, [[x, y], [x + hw, y + 36], [x + 3, y + 28], [x, y + 34]], i % 2 ? c.leaf : c.mid);
        poly(g, [[x, y], [x - hw, y + 36], [x - 3, y + 28], [x, y + 34]], i % 3 ? c.leaf : c.mid);
        line(g, [[x, y + 3], [x - hw, y + 35]], c.leaf, 2.5);
      }
      line(g, [[x, top - 6], [x, top + 30]], c.lit, 2.5);
    });
  } else {
    for (let i = 0; i < 110; i++) {
      const y = 236 + r() * 292, depth = (y - 236) / 292;
      const x = 24 + r() * 362, len = 16 + r() * 52 + depth * 40, th = 2 + r() * 4 + depth * 4;
      g.beginPath();
      g.ellipse(x, y, len, th, 0, 0, Math.PI * 2);
      g.fillStyle = [c.lit, c.leaf, c.mid, c.mid, c.deep][(r() * 5) | 0];
      g.fill();
    }
  }
  g.restore();
}

const TEMPLATE = `
<style>
:host { display: block; width: 100%; max-width: 280px; min-width: 0; color: var(--dp-ink, #2b2820); }
:host([theme="dark"]) { color: var(--dp-ink, #eadfc8); }
.stamp {
  position: relative; aspect-ratio: ${W} / ${H}; touch-action: pan-y; outline: none; cursor: crosshair;
  border-radius: var(--dp-radius, 6px);
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), filter 260ms cubic-bezier(0.22, 1, 0.36, 1);
  filter: drop-shadow(0 6px 10px rgba(30, 22, 10, 0.3));
}
:host([theme="dark"]) .stamp { filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.6)); }
@media (hover: hover) and (pointer: fine) { .stamp:hover { transform: translateY(-4px); filter: drop-shadow(0 14px 20px rgba(0, 0, 0, 0.45)); } }
.stamp:focus-visible { outline: 2px solid var(--dp-accent, #dc6530); outline-offset: 4px; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
canvas.over { pointer-events: none; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
:host([reduced-motion]) .stamp { transition: none; transform: none; }
@media (prefers-reduced-motion: reduce) { .stamp, .stamp:focus { transition: none; transform: none; } }
</style>
<div class="stamp" tabindex="0" role="img" aria-describedby="hint"><canvas class="base"></canvas><canvas class="over"></canvas></div>
<span class="sr" id="hint">用方向键移动放大镜看清组成画面的词，按 Esc 收起。</span>`;

class DpTypeLandscapeStamp extends HTMLElement {
  static observedAttributes = ["scene", "heading", "value", "issue", "series", "words", "mark", "seed", "paper", "zoom"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = TEMPLATE;
    this._box = this.shadowRoot.querySelector(".stamp");
    this._base = this.shadowRoot.querySelector(".base");
    this._over = this.shadowRoot.querySelector(".over");
    this._lens = null;
    const at = (e) => {
      const b = this._base.getBoundingClientRect();
      this._setLens(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H);
    };
    this._box.addEventListener("pointermove", at);
    this._box.addEventListener("pointerdown", at);
    this._box.addEventListener("pointerleave", () => this._setLens(null));
    this._box.addEventListener("pointercancel", () => this._setLens(null));
    this._box.addEventListener("blur", () => this._setLens(null));
    this._box.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === "Escape") return this._setLens(null);
      if (!d) return;
      e.preventDefault();
      const p = this._lens || { x: W / 2, y: H / 2 };
      this._setLens(Math.max(20, Math.min(W - 20, p.x + d[0] * 24)), Math.max(20, Math.min(H - 20, p.y + d[1] * 24)));
    });
  }

  connectedCallback() {
    this._ro = new ResizeObserver(() => { if (this._box.clientWidth !== this._width) this._render(false); });
    this._ro.observe(this);
    this._render(true);
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    cancelAnimationFrame(this._raf);
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render(false);
  }

  /** 重新「印刷」一次：自上而下显影 */
  replay() { this._render(true); }

  get _still() {
    return this.hasAttribute("reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _theme() {
    const base = Object.hasOwn(PAPERS, this.getAttribute("paper")) ? PAPERS[this.getAttribute("paper")] : PAPERS.night;
    const cs = getComputedStyle(this);
    const v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
    return {
      ...base,
      paper: v("--dp-stamp-paper", base.paper),
      ink: v("--dp-stamp-ink", base.ink),
      trail: v("--dp-stamp-trail", base.trail),
      serif: v("--dp-stamp-serif", '"Iowan Old Style", Baskerville, "Palatino Linotype", Georgia, serif'),
      mono: v("--dp-stamp-mono", '"SF Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace'),
    };
  }

  /* 备好与分辨率无关的素材：词语格子的位置、颜色 */
  _prepare() {
    const scene = Object.hasOwn(SCENES, this.getAttribute("scene")) ? this.getAttribute("scene") : "ridge";
    const c = this._theme();
    const seed = Number(this.getAttribute("seed")) || [...scene].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7);
    const words = (this.getAttribute("words") || SCENES[scene].words).split(/[,，]/).map((s) => s.trim().toUpperCase()).filter(Boolean);
    const mark = (this.getAttribute("mark") ?? "TRAIL").toUpperCase();

    const tone = document.createElement("canvas");
    tone.width = W;
    tone.height = H;
    const g = tone.getContext("2d", { willReadFrequently: true });
    paintScene(g, scene, rng(seed), c);
    const data = g.getImageData(0, 0, W, H).data;

    const r = rng(seed + 11);
    const stream = [];
    const glyphs = [];
    const next = () => {
      if (!stream.length) stream.push(...(words[(r() * words.length) | 0] || "LAND"), " ");
      return stream.shift();
    };
    for (let y = ART_TOP + 4; y < ART_BOTTOM; y += 8.6) {
      for (let x = 27; x < W - 27; x += 5.9) {
        let ch = next();
        if (ch === " ") ch = next();
        const i = (Math.round(y) * W + Math.round(x)) * 4;
        if (data[i + 3] < 90) continue;
        const k = 1.22 + r() * 0.5;
        // 按明暗分两种排法（夜版亮面、昼版与纸色反差最大的暗面都用实底）
        const luma = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
        const lit = luma > 150 && this.getAttribute("paper") !== "day";
        const gain = lit ? 1 : k; // 亮面保持奶油色，不提亮成白
        glyphs.push([x, y, ch, `rgb(${Math.min(255, data[i] * gain) | 0},${Math.min(255, data[i + 1] * gain) | 0},${Math.min(255, data[i + 2] * gain) | 0})`, lit]);
      }
    }

    // 可直接读出的词：按场景疏密排布，给画面留白；每处 [中心x, 基线y, 词数, 第几个是高亮词]
    const spots = {
      ridge: [[205, 420, 2, 1], [206, 446, 3], [198, 472, 3, 0], [212, 498, 3], [204, 524, 3]],
      ascent: [[208, 390, 1], [212, 415, 2], [206, 440, 3, 1], [210, 465, 3], [200, 490, 2, 0], [206, 515, 3]],
      valley: [[88, 372, 1], [92, 398, 1], [330, 392, 2], [80, 426, 1], [334, 420, 1, 0], [328, 448, 2], [92, 472, 2], [322, 508, 2]],
      meadow: [[232, 440, 3, 1], [190, 464, 3], [218, 488, 3], [200, 514, 3]],
      dunes: [[214, 470, 3, 1], [196, 494, 3, 1], [212, 520, 3]],
      horizon: [[190, 420, 3], [216, 446, 3, 2], [160, 472, 3], [218, 532, 4]],
      forest: [[240, 424, 3], [208, 449, 3, 1], [182, 474, 3, 0], [214, 499, 3], [196, 524, 3]],
      ripple: [[292, 456, 1, 0]],
    }[scene];
    const rows = spots.map(([x, y, n, hot]) => {
      const row = Array.from({ length: n }, () => words[(r() * words.length) | 0]);
      if (mark && hot !== undefined) row[hot] = mark;
      return { x, y, row, max: scene === "valley" ? 120 : 320 };
    });
    this._art = { scene, c, tone, glyphs, rows, mark, words, seed };

    const heading = this.getAttribute("heading") || SCENES[scene].title;
    this._box.setAttribute("aria-label", `邮票：${heading}。用词语 ${words.join("、")} 排成的风景。`);
  }

  _draw(g) {
    const { c, tone, glyphs, rows, mark, words, scene, seed } = this._art;
    const attr = (n, fb) => this.getAttribute(n) ?? fb;
    const text = (s, x, y, font, color, spacing = 0, align = "left") => {
      g.font = font;
      g.fillStyle = color;
      g.letterSpacing = spacing + "px";
      g.textAlign = align;
      g.fillText(s, x + (align === "center" ? spacing / 2 : 0), y);
      g.letterSpacing = "0px";
    };
    g.textBaseline = "alphabetic";

    // 纸与纸纹
    g.fillStyle = c.paper;
    g.fillRect(3, 3, W - 6, H - 6);
    const r = rng(seed + 3);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,246,220,0.055)" : "rgba(0,0,0,0.11)";
      g.fillRect(3 + r() * (W - 7), 3 + r() * (H - 7), 0.6 + r() * 1.4, 0.6 + r() * 1.1);
    }

    // 天空里的淡字行
    g.globalAlpha = c.ghost;
    const ghostRows = scene === "forest" || scene === "ascent" ? 5 : 6;
    for (let row = 0; row < ghostRows; row++) {
      const list = words.slice(0, 4);
      g.font = `500 16px ${c.mono}`;
      g.letterSpacing = "2px";
      const widths = list.map((w) => g.measureText(w).width);
      const fit = Math.min(1, (W - 80) / (widths.reduce((a, b) => a + b, 0) + 12 * (list.length - 1)));
      const gap = list.length > 1 ? (W - 80 - widths.reduce((a, b) => a + b, 0) * fit) / (list.length - 1) : 0;
      let x = 40;
      list.forEach((w, i) => {
        g.fillStyle = c.ink;
        g.textAlign = "left";
        g.fillText(w, x, 122 + row * 26.5, widths[i] * fit);
        x += widths[i] * fit + gap;
      });
      g.letterSpacing = "0px";
    }
    g.globalAlpha = 1;

    // 明暗底：远看成形；字阵：近看成词
    g.globalAlpha = 0.6;
    g.drawImage(tone, 0, 0);
    g.globalAlpha = 1;
    g.font = `700 8.8px ${c.mono}`;
    g.textAlign = "left";
    const m = g.getTransform();
    const vw = g.canvas.width, vh = g.canvas.height;
    for (const [x, y, ch, color, lit] of glyphs) {
      const px = m.a * x + m.e, py = m.d * y + m.f;
      if (px < -20 || py < -20 || px > vw + 20 || py > vh + 20) continue;
      if (lit) {
        // 受光面反过来排：亮底暗字，远看成一整片高光
        g.fillStyle = color;
        g.fillRect(x - 2.9, y - 4.2, 5.5, 8.3);
        g.fillStyle = c.paper;
      } else g.fillStyle = color;
      g.fillText(ch, x - 2.6, y + 3.4);
    }

    // 橙色小径
    if (scene === "ascent" || scene === "ridge") {
      const sx = scene === "ascent" ? 214 : 138, sy = scene === "ascent" ? 176 : 224;
      const path = [[sx, sy + 6], [sx + 20, sy + 40], [sx - 2, sy + 66], [sx + 44, sy + 96], [sx + 8, sy + 130], [sx + 30, sy + 168], [sx - 18, sy + 214]];
      line(g, path, c.trail, 4.2, [7, 6]);
      g.beginPath();
      g.arc(sx, sy - 9, 8, 0, Math.PI * 2);
      g.fillStyle = c.trail;
      g.fill();
    }

    // 可读词行
    g.font = `700 15.5px ${c.mono}`;
    g.lineJoin = "round";
    for (const { x: cx, y, row, max } of rows) {
      g.letterSpacing = "1px";
      const sp = 10;
      const widths = row.map((w) => g.measureText(w).width);
      const total = widths.reduce((a, b) => a + b, 0) + sp * (row.length - 1);
      const fit = Math.min(1, max / total);
      let x = Math.max(30, Math.min(cx - (total * fit) / 2, W - 40 - total * fit));
      row.forEach((w, i) => {
        g.textAlign = "left";
        g.strokeStyle = c.paper;
        g.lineWidth = 4;
        g.strokeText(w, x, y, widths[i] * fit);
        g.fillStyle = w === mark ? c.trail : c.ink;
        g.fillText(w, x, y, widths[i] * fit);
        x += (widths[i] + sp) * fit;
      });
      g.letterSpacing = "0px";
    }

    // 题头、面值、票名
    const [s1, s2 = ""] = attr("series", "FIELD|ATLAS").split("|");
    text(s1, 40, 58, `700 24px ${c.serif}`, c.ink, 3.5);
    text(s2, 40, 85, `700 24px ${c.serif}`, c.ink, 3.5);
    text(attr("value", "70"), W - 38, 80, `400 56px ${c.serif}`, c.ink, 0, "right");
    const heading = attr("heading", SCENES[scene].title);
    g.font = `italic 500 48px ${c.serif}`;
    const size = Math.min(48, (48 * (W - 70)) / Math.max(1, g.measureText(heading).width + heading.length));
    text(heading, W / 2, 606, `italic 500 ${size}px ${c.serif}`, c.ink, 1, "center");
    text(attr("issue", "2026 / No. 01"), W / 2, 644, `600 15px ${c.mono}`, c.ink, 3, "center");

    // 边缘受光
    const rim = g.createLinearGradient(0, 0, W, H);
    rim.addColorStop(0, "rgba(255,244,214,0.11)");
    rim.addColorStop(0.45, "rgba(255,244,214,0)");
    rim.addColorStop(1, "rgba(0,0,0,0.24)");
    g.fillStyle = rim;
    g.fillRect(3, 3, W - 6, H - 6);

    this._perforate(g);
  }

  /* 四边半圆打孔，孔沿留一道细高光 */
  _perforate(g) {
    const holes = [];
    const along = (len, fn) => {
      const n = Math.round(len / 24);
      for (let i = 0; i <= n; i++) holes.push(fn(3 + ((len - 6) * i) / n));
    };
    along(W, (x) => [x, 3]);
    along(W, (x) => [x, H - 3]);
    along(H, (y) => [3, y]);
    along(H, (y) => [W - 3, y]);
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.strokeStyle = "rgba(255,246,222,0.11)";
    g.lineWidth = 2;
    for (const [x, y] of holes) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.stroke(); }
    g.strokeRect(4, 4, W - 8, H - 8);
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    for (const [x, y] of holes) { g.beginPath(); g.arc(x, y, 7.8, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  _render(animate) {
    const width = this._box.clientWidth;
    if (!width) return;
    this._width = width;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const pw = Math.round(width * dpr), ph = Math.round((width * dpr * H) / W);
    this._prepare();
    const full = document.createElement("canvas");
    full.width = pw;
    full.height = ph;
    const fg = full.getContext("2d");
    fg.scale(pw / W, ph / H);
    this._draw(fg);
    for (const cv of [this._base, this._over]) { cv.width = pw; cv.height = ph; }
    cancelAnimationFrame(this._raf);
    const g = this._base.getContext("2d");
    if (!animate || this._still) {
      g.drawImage(full, 0, 0);
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - t0) / 1100));
      const e = 1 - Math.pow(1 - t, 3);
      g.clearRect(0, 0, pw, ph);
      g.globalAlpha = 0.14;
      g.drawImage(full, 0, 0);
      g.globalAlpha = 1;
      const h = Math.max(1, Math.round(ph * e));
      g.drawImage(full, 0, 0, pw, h, 0, 0, pw, h);
      if (t < 1) this._raf = requestAnimationFrame(step);
    };
    step(t0);
  }

  _setLens(x, y) {
    this._lens = x === null ? null : { x, y };
    cancelAnimationFrame(this._lensRaf);
    this._lensRaf = requestAnimationFrame(() => this._drawLens());
  }

  _drawLens() {
    const cv = this._over, g = cv.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    const zoom = Number(this.getAttribute("zoom") ?? 2.6);
    if (!this._lens || !this._art || !(zoom > 1)) return;
    const k = cv.width / W, { x, y } = this._lens, R = 92;

    // 随指针移动的一层柔光，只落在票面上
    const light = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, 320 * k);
    light.addColorStop(0, "rgba(255,238,200,0.13)");
    light.addColorStop(1, "rgba(255,238,200,0)");
    g.fillStyle = light;
    g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(this._base, 0, 0);
    g.globalCompositeOperation = "source-over";

    // 放大镜：按倍数重画矢量字，放大后依旧锐利
    const lens = document.createElement("canvas");
    const d = Math.ceil(R * 2 * k);
    lens.width = lens.height = d;
    const lg = lens.getContext("2d");
    lg.beginPath();
    lg.arc(d / 2, d / 2, d / 2, 0, Math.PI * 2);
    lg.clip();
    lg.fillStyle = this._art.c.paper;
    lg.fillRect(0, 0, d, d);
    lg.translate(d / 2, d / 2);
    lg.scale(k * zoom, k * zoom);
    lg.translate(-x, -y);
    this._draw(lg);
    g.save();
    g.shadowColor = "rgba(0,0,0,0.55)";
    g.shadowBlur = 16 * k;
    g.shadowOffsetY = 6 * k;
    g.drawImage(lens, x * k - d / 2, y * k - d / 2);
    g.restore();
    g.beginPath();
    g.arc(x * k, y * k, d / 2, 0, Math.PI * 2);
    g.strokeStyle = getComputedStyle(this).getPropertyValue("--dp-line").trim() || "rgba(234,223,200,0.55)";
    g.lineWidth = 2.5 * k;
    g.stroke();
  }
}

if (!customElements.get("dp-type-landscape-stamp")) customElements.define("dp-type-landscape-stamp", DpTypeLandscapeStamp);
export { DpTypeLandscapeStamp };
