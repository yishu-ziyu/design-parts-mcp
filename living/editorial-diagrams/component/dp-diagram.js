/**
 * <dp-diagram> — 编辑风图示零件（架构图 / 流程图 / 时间线 / 象限图）
 *
 * 版式、尺寸与配色移植自 cathrynlavery/diagram-design（skills/diagram-design/assets 里的
 * example-architecture / flowchart / timeline / quadrant 与 references/style-guide.md）
 * https://github.com/cathrynlavery/diagram-design
 *
 * 上游是手写坐标的静态 HTML+SVG；这里改写为零依赖原生 Web Component：数据进、SVG 出。
 *
 * Copyright (c) 2025 Cathryn Lavery, MIT License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const NS = "http://www.w3.org/2000/svg";

const STYLES = `
:host {
  display: block;
  min-width: 0;
  --d-paper: var(--dp-surface, #f5f5f5);
  --d-card: var(--dp-surface-subtle, #ffffff);
  --d-ink: var(--dp-ink, #2d3142);
  --d-muted: var(--dp-muted, #4f5d75);
  --d-accent: var(--dp-accent, #bf4520);
  --d-link: var(--dp-link, #2e5aa8);
  --d-line: var(--dp-line, color-mix(in srgb, var(--d-ink) 12%, transparent));
  --d-radius: var(--dp-radius, 6px);
  --d-sans: var(--dp-font, "Geist", "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  --d-serif: var(--dp-font-serif, "Instrument Serif", "Iowan Old Style", "Palatino Linotype", Georgia, "Songti SC", serif);
  --d-mono: var(--dp-font-mono, "Geist Mono", ui-monospace, "SF Mono", Menlo, "PingFang SC", monospace);
  --d-ease: cubic-bezier(0.23, 1, 0.32, 1);
  color: var(--d-ink);
  font-family: var(--d-sans);
}
:host([theme="dark"]) {
  --d-paper: var(--dp-surface, #2d3142);
  --d-card: var(--dp-surface-subtle, #393e53);
  --d-ink: var(--dp-ink, #f5f5f5);
  --d-muted: var(--dp-muted, #bfc0c0);
  --d-accent: var(--dp-accent, #f08a59);
  --d-link: var(--dp-link, #739fdf);
}
* { box-sizing: border-box; }
figure {
  margin: 0;
  padding: clamp(16px, 3.2%, 32px);
  background: var(--d-paper);
  border: 1px solid var(--d-line);
  border-radius: calc(var(--d-radius) * 2);
  -webkit-font-smoothing: antialiased;
}
.eyebrow {
  margin: 0 0 8px;
  font: 500 12px/1.4 var(--d-mono);
  letter-spacing: .18em;
  text-transform: uppercase;
  color: var(--d-muted);
}
h3 {
  margin: 0 0 16px;
  font: 400 clamp(22px, 2.4vw + 10px, 32px)/1.15 var(--d-serif);
  letter-spacing: -.02em;
  text-wrap: balance;
}
.plot {
  background: radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--d-ink) 6%, transparent) .9px, transparent 1.4px) 0 0 / 22px 22px;
}
:host([plain]) .plot { background: none; }
.scroll { overflow-x: auto; overscroll-behavior-x: contain; }
svg { display: block; height: auto; margin: 0 auto; }
.scroll svg { min-width: var(--dp-diagram-min, 0); }
text { fill: var(--d-ink); font-family: var(--d-sans); }
.mono { font-family: var(--d-mono); }
.dim { fill: var(--d-muted); }
.hot { fill: var(--d-accent); }
.name { font-size: 14px; font-weight: 600; }
.sub { font-size: 12px; fill: var(--d-muted); }
.eye { font-size: 12px; letter-spacing: .06em; fill: var(--d-muted); }
.legend { font-size: 12px; fill: var(--d-muted); }

.paper { fill: var(--d-paper); }
.box { stroke-width: 1; }
rect.rounded { rx: var(--d-radius); }
.r-backend { fill: var(--d-card); stroke: var(--d-ink); }
.r-step { fill: var(--d-card); stroke: var(--d-ink); }
.r-store { fill: color-mix(in srgb, var(--d-ink) 5%, transparent); stroke: var(--d-muted); }
.r-cloud, .r-oval { fill: color-mix(in srgb, var(--d-ink) 3%, transparent); stroke: color-mix(in srgb, var(--d-ink) 34%, transparent); }
.r-external { fill: color-mix(in srgb, var(--d-muted) 10%, transparent); stroke: var(--d-muted); }
.r-focal { fill: color-mix(in srgb, var(--d-accent) 8%, transparent); stroke: var(--d-accent); }

.edge { fill: none; stroke: var(--d-muted); stroke-width: 1.2; }
.edge.primary { stroke: var(--d-accent); stroke-width: 1.4; }
.edge.link { stroke: var(--d-link); }
.edge.dashed { stroke-width: 1; stroke-dasharray: 4 3; }
.head { fill: var(--d-muted); }
.head.primary { fill: var(--d-accent); }
.head.link { fill: var(--d-link); }
.tone-primary { fill: var(--d-accent); }
.tone-link { fill: var(--d-link); }
.tone-flow { fill: var(--d-muted); }

.item { transition: opacity 180ms var(--d-ease); outline: none; }
.node { cursor: pointer; }
.node .halo { fill: none; stroke: var(--d-ink); stroke-width: 2; opacity: 0; }
.node:focus-visible .halo { opacity: 1; }
svg[data-focus] .item:not(.lit) { opacity: .26; }

:host([data-play]) .in { animation: d-in 460ms var(--d-ease) both; animation-delay: var(--delay, 0ms); }
:host([data-play]) .draw { animation: d-draw 520ms var(--d-ease) both; animation-delay: var(--delay, 0ms); }
@keyframes d-in { from { opacity: 0; translate: 0 6px; } }
@keyframes d-draw { from { opacity: 0; stroke-dasharray: 1 1; stroke-dashoffset: 1; } 1% { opacity: 1; } to { stroke-dasharray: 1 1; stroke-dashoffset: 0; } }

@media (hover: hover) and (pointer: fine) {
  .node:hover .halo { opacity: .28; }
}
@media (prefers-reduced-motion: reduce) {
  :host([data-play]) .in, :host([data-play]) .draw { animation: none; }
  .item { transition: none; }
}
:host([reduced-motion]) .in, :host([reduced-motion]) .draw { animation: none; }
:host([reduced-motion]) .item { transition: none; }
`;

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  parent?.appendChild(n);
  return n;
};
const text = (parent, str, x, y, attrs = {}) => {
  const t = el("text", { x, y, ...attrs }, parent);
  t.textContent = str ?? "";
  return t;
};
/** 估算文字宽度（中日韩按 1em，其余按 0.62em），用于标签底板与防溢出 */
const measure = (str, size, tracking = 0) =>
  [...String(str ?? "")].reduce((w, c) => w + size * ((c.codePointAt(0) > 0x2e7f ? 1 : 0.62) + tracking), 0);
const fit = (node, str, size, max) => {
  if (measure(str, size) > max) {
    node.setAttribute("textLength", max);
    node.setAttribute("lengthAdjust", "spacingAndGlyphs");
  }
};
const delay = (i, base = 0) => `--delay:${base + i * 50}ms`;

/* ───────── 节点 + 连线（架构图与流程图共用） ───────── */

const SIZE = { start: [160, 48], end: [160, 48], step: [160, 48], decision: [200, 96], node: [132, 80] };

function sideOf(a, b, via) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const h = dx > 0 ? ["r", "l"] : ["l", "r"];
  const v = dy > 0 ? ["b", "t"] : ["t", "b"];
  if (Math.abs(dy) < 1) return h;
  if (Math.abs(dx) < 1) return v;
  /* 横着出线的那一段短到放不下标签（或拐角落进自己的框里）：改成上下边出、上下边进 */
  if (via !== "v" && Math.abs(dx) < a.w / 2 + 40) return v;
  return via === "v" ? [v[0], h[1]] : [h[0], v[1]];
}

const canNarrow = (data) => Boolean(data.nodes?.length) && data.nodes.every((n) => n.narrow);

function graph(svg, data, ctx) {
  const flow = ctx.type === "flowchart";
  const nodes = new Map();
  for (const raw of data.nodes ?? []) {
    const n = ctx.narrow ? { ...raw, ...raw.narrow } : raw;
    const kind = flow ? n.kind || "step" : "node";
    const [w, h] = Object.hasOwn(SIZE, kind) ? SIZE[kind] : SIZE.step;
    nodes.set(n.id, { ...n, kind, w: n.w || w, h: n.h || h });
  }

  const edges = (data.edges ?? [])
    .filter((e) => nodes.has(e.from) && nodes.has(e.to))
    .map((e, i) => {
      const a = nodes.get(e.from), b = nodes.get(e.to);
      const [sa, sb] = sideOf(a, b, e.via);
      return { ...e, i, a, b, sa, sb, pa: 0, pb: 0, tone: e.tone || "flow" };
    });

  /* 同一条边上有多根线时错开端口；按对端位置排序，避免交叉 */
  const ports = new Map();
  const port = (node, side, edge, end, other) => {
    const key = node.id + side;
    if (!ports.has(key)) ports.set(key, []);
    ports.get(key).push({ edge, end, rank: side === "l" || side === "r" ? other.y : other.x });
  };
  for (const e of edges) {
    port(e.a, e.sa, e, "pa", e.b);
    port(e.b, e.sb, e, "pb", e.a);
  }
  for (const list of ports.values()) {
    list.sort((p, q) => p.rank - q.rank || p.edge.i - q.edge.i);
    list.forEach((p, i) => (p.edge[p.end] = (i - (list.length - 1) / 2) * 18));
  }

  const anchor = (n, side, offset) => {
    if (side === "l") return [n.x - n.w / 2, n.y + offset];
    if (side === "r") return [n.x + n.w / 2, n.y + offset];
    if (side === "t") return [n.x + offset, n.y - n.h / 2];
    return [n.x + offset, n.y + n.h / 2];
  };

  const box = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
  const cover = (l, t, r, b) => {
    box.l = Math.min(box.l, l); box.r = Math.max(box.r, r);
    box.t = Math.min(box.t, t); box.b = Math.max(box.b, b);
  };
  for (const n of nodes.values()) cover(n.x - n.w / 2 - 8, n.y - n.h / 2 - 6, n.x + n.w / 2 + 8, n.y + n.h / 2 + 6);

  const edgeLayer = el("g", {}, svg);
  const labelLayer = el("g", {}, svg);

  for (const e of edges) {
    const [x1, y1] = anchor(e.a, e.sa, e.pa);
    const [x2, y2] = anchor(e.b, e.sb, e.pb);
    const startH = e.sa === "l" || e.sa === "r";
    const endH = e.sb === "l" || e.sb === "r";
    let d, label;
    const R = 8;
    if (startH !== endH) {
      const cx = startH ? x2 : x1, cy = startH ? y1 : y2;
      const toward = (px, py) => [cx + Math.sign(px - cx) * R, cy + Math.sign(py - cy) * R];
      const [ix, iy] = toward(x1, y1), [ox, oy] = toward(x2, y2);
      d = `M ${x1},${y1} L ${ix},${iy} Q ${cx},${cy} ${ox},${oy} L ${x2},${y2}`;
      label = startH ? [(x1 + x2) / 2, y1, "h"] : [(x1 + x2) / 2, y2, "h"];
    } else if (startH ? Math.abs(y1 - y2) > 1 : Math.abs(x1 - x2) > 1) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const sx = Math.sign(x2 - x1), sy = Math.sign(y2 - y1), r = Math.min(R, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2);
      d = startH
        ? `M ${x1},${y1} H ${mx - sx * r} Q ${mx},${y1} ${mx},${y1 + sy * r} V ${y2 - sy * r} Q ${mx},${y2} ${mx + sx * r},${y2} H ${x2}`
        : `M ${x1},${y1} V ${my - sy * r} Q ${x1},${my} ${x1 + sx * r},${my} H ${x2 - sx * r} Q ${x2},${my} ${x2},${my + sy * r} V ${y2}`;
      label = [mx, my, startH ? "v" : "h"];
    } else {
      d = `M ${x1},${y1} L ${x2},${y2}`;
      label = [(x1 + x2) / 2, (y1 + y2) / 2, startH ? "h" : "v"];
    }

    const g = el("g", { class: "item", "data-ends": JSON.stringify([e.from, e.to]) }, edgeLayer);
    el("path", {
      d,
      class: `edge ${e.tone}${e.dashed ? " dashed" : " draw"}${e.dashed ? " in" : ""}`,
      pathLength: e.dashed ? undefined : 1,
      "marker-end": `url(#${ctx.uid}-${e.tone})`,
      style: delay(e.i, 220),
    }, g);

    if (e.label) {
      const w = Math.ceil(measure(e.label, 12, 0.04) + 8);
      const lg = el("g", { class: "item", "data-ends": JSON.stringify([e.from, e.to]) }, labelLayer);
      const inner = el("g", { class: "in", style: delay(e.i, 360) }, lg);
      let [lx, ly, dir] = label;
      const below = e.dashed || (startH && e.pa > 0);
      if (dir === "h") ly += below ? 15 : -13;
      else lx += (e.pa < 0 ? -1 : 1) * (w / 2 + 6);
      cover(lx - w / 2, ly - 9, lx + w / 2, ly + 9);
      el("rect", { class: "paper", x: lx - w / 2, y: ly - 9, width: w, height: 18, rx: 2 }, inner);
      text(inner, e.label, lx, ly + 4, {
        class: `mono tone-${e.tone}`, "font-size": 12, "letter-spacing": ".04em", "text-anchor": "middle",
      }).style.fill = e.tone === "primary" ? "var(--d-accent)" : e.tone === "link" ? "var(--d-link)" : "var(--d-muted)";
    }
  }

  let index = 0;
  for (const n of nodes.values()) {
    const g = el("g", {
      class: "item node", tabindex: 0, role: "button", "data-id": n.id,
      "aria-label": [n.title, n.sub,
        ...edges.filter((e) => e.from === n.id).map((e) => `${e.label ? e.label + " " : ""}连到 ${e.b.title}`),
      ].filter(Boolean).join("，"),
    }, svg);
    const inner = el("g", { class: "in", style: delay(index++) }, g);
    const x = n.x - n.w / 2, y = n.y - n.h / 2;
    const role = n.focal ? "focal" : flow ? (n.kind === "start" || n.kind === "end" ? "oval" : "step") : n.role || "backend";
    const pill = n.kind === "start" || n.kind === "end";
    const rx = pill ? Math.min(20, n.h / 2) : 6;

    const shape = (cls, grow = 0) =>
      n.kind === "decision"
        ? el("polygon", {
            class: cls,
            points: `${n.x},${y - grow} ${x + n.w + grow * 2},${n.y} ${n.x},${y + n.h + grow} ${x - grow * 2},${n.y}`,
          }, inner)
        : el("rect", { class: pill ? cls : `${cls} rounded`, x: x - grow, y: y - grow, width: n.w + grow * 2, height: n.h + grow * 2, rx: rx + grow }, inner);
    shape("paper");
    shape(`box r-${role}`);
    shape("halo", 3);

    if (!flow && n.tag) {
      const tw = Math.ceil(measure(n.tag, 12, 0.02) + 10);
      const c = role === "focal" ? "var(--d-accent)" : role === "external" || role === "store" ? "var(--d-muted)" : "var(--d-ink)";
      el("rect", { x: x + 8, y: y + 7, width: tw, height: 17, rx: 3, fill: "none", "stroke-width": 0.8 }, inner)
        .style.stroke = `color-mix(in srgb, ${c} 45%, transparent)`;
      text(inner, n.tag, x + 8 + tw / 2, y + 19.5, {
        class: "mono", "font-size": 12, "letter-spacing": ".02em", "text-anchor": "middle",
      }).style.fill = c;
    }
    if (!flow && n.no) {
      text(inner, n.no, x + n.w - 8, y + 31, { class: "mono", "font-size": 28, "font-weight": 600, "text-anchor": "end" })
        .style.fill = `color-mix(in srgb, var(${n.focal ? "--d-accent" : "--d-ink"}) ${n.focal ? 11 : 6}%, transparent)`;
    }

    const max = n.kind === "decision" ? n.w * 0.68 : n.w - 16;
    const lines = String(n.title ?? "").split("\n");
    const shift = !flow ? 46 : n.h / 2 + 5 - (lines.length - 1) * 9 - (n.sub ? 8 : 0);
    lines.forEach((line, i) =>
      fit(text(inner, line, n.x, y + shift + i * 18, { class: "name", "text-anchor": "middle" }), line, 14, max));
    if (n.sub) {
      const sy = y + shift + (lines.length - 1) * 18 + (flow ? 17 : 18);
      fit(text(inner, n.sub, n.x, sy, { class: "mono sub", "text-anchor": "middle" }), n.sub, 12, max);
    }
  }

  const names = flow
    ? { oval: "起点 / 终点", step: "步骤", decision: "判断", focal: "重点结果" }
    : { focal: "重点", backend: "服务", store: "存储", cloud: "云端", external: "外部" };
  Object.assign(names, { primary: "主路径", link: "请求", flow: flow ? "分支" : "读写", dashed: "返回 / 异步" }, data.legendNames);
  const used = new Set();
  for (const n of nodes.values()) {
    if (!flow) used.add(n.focal ? "focal" : n.role || "backend");
    else {
      used.add(n.kind === "start" || n.kind === "end" ? "oval" : n.kind === "decision" ? "decision" : "step");
      if (n.focal) used.add("focal");
    }
  }
  for (const e of edges) used.add(e.dashed ? "dashed" : e.tone);

  const keys = Object.keys(names).filter((k) => used.has(k));
  const items = keys.map((k) => ({
    label: names[k],
    draw(g, x, y) {
      if (["primary", "link", "flow", "dashed"].includes(k)) {
        const tone = k === "dashed" ? "flow" : k;
        el("line", { class: `edge ${tone}${k === "dashed" ? " dashed" : ""}`, x1: x, y1: y, x2: x + 24, y2: y, "marker-end": `url(#${ctx.uid}-${tone})` }, g);
        return 24;
      }
      if (k === "decision") {
        el("polygon", { class: "box r-step", points: `${x},${y} ${x + 12},${y - 6} ${x + 24},${y} ${x + 12},${y + 6}` }, g);
        return 24;
      }
      const w = flow && k !== "focal" ? 24 : 14;
      el("rect", { class: `box r-${k}`, x, y: y - 5, width: w, height: 10, rx: k === "oval" ? 5 : 2 }, g);
      return w;
    },
  }));
  return { box: nodes.size ? box : { l: 0, r: 0, t: 0, b: 0 }, items };
}

/* ───────── 时间线 ───────── */

const toTime = (s) => {
  const [y, m = 1, d = 1] = String(s).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

function timeline(svg, data, ctx) {
  const events = (data.events ?? [])
    .map((e) => ({ ...e, t: toTime(e.date) }))
    .filter((e) => Number.isFinite(e.t))
    .sort((a, b) => a.t - b.t);
  if (!events.length) return { box: { l: 0, r: ctx.width, t: 0, b: 0 }, items: [] };
  if (ctx.narrow) return timelineNarrow(svg, events, data, ctx.width);
  const W = ctx.width;
  const t0 = events[0].t, span = events.at(-1).t - t0 || 1;
  for (const e of events) e.half = Math.max(measure(e.title, e.major ? 16 : 14), measure(e.sub, 12), 56) / 2;
  const inL = Math.max(48, events[0].half + 4), inR = W - Math.max(48, events.at(-1).half + 4);
  const X = (t) => (events.length === 1 ? W / 2 : inL + ((t - t0) / span) * (inR - inL));

  /* 上下交替；同侧靠得太近时换到远一层，避免标签相撞 */
  const last = [{ x: -1e9, half: 0, level: 0 }, { x: -1e9, half: 0, level: 0 }];
  events.forEach((e, i) => {
    e.x = X(e.t);
    e.below = i % 2 === 0;
    const prev = last[e.below ? 1 : 0];
    e.level = e.x - prev.x < e.half + prev.half + 16 ? 1 - prev.level : 0;
    last[e.below ? 1 : 0] = { x: e.x, half: e.half, level: e.level };
  });
  const lead = (e) => 48 + e.level * 76 + (e.major && !e.below ? 24 : 0);
  const up = Math.max(72, ...events.filter((e) => !e.below).map(lead));
  const down = Math.max(92, ...events.filter((e) => e.below).map(lead));
  const Y = up + 68;

  const y0 = new Date(t0).getUTCFullYear(), y1 = new Date(events.at(-1).t).getUTCFullYear();
  let ghostRight = -1e9;
  for (let year = y0; year <= y1; year++) {
    const start = Date.UTC(year, 0, 1);
    const gx = Math.min(W - 190, Math.max(20, X(start)));
    if (gx > ghostRight) {
      text(svg, String(year), gx, Y + down + 44, { class: "mono", "font-size": 72, "font-weight": 600 })
        .style.fill = "color-mix(in srgb, var(--d-ink) 6%, transparent)";
      ghostRight = gx + 180;
    }
    if (year > y0) {
      const x = X(start);
      el("line", { x1: x, x2: x, y1: Y - 8, y2: Y + 8 }, svg).style.stroke = "color-mix(in srgb, var(--d-ink) 22%, transparent)";
      text(svg, `${year}`, x, Y + 24, { class: "mono eye", "text-anchor": "middle" });
    }
  }
  el("path", { d: `M 8,${Y} H ${W - 8}`, class: "draw", pathLength: 1, fill: "none" }, svg)
    .style.stroke = "color-mix(in srgb, var(--d-muted) 55%, transparent)";
  for (const x of [8, W - 8])
    el("line", { x1: x, x2: x, y1: Y - 8, y2: Y + 8 }, svg).style.stroke = "color-mix(in srgb, var(--d-ink) 22%, transparent)";

  events.forEach((e, i) => {
    const g = el("g", {
      class: "item node", tabindex: 0, role: "button", "data-id": e.id ?? i,
      "aria-label": [e.date, e.title, e.sub, e.major && "重要节点"].filter(Boolean).join("，"),
    }, svg);
    const inner = el("g", { class: "in", style: delay(i, 200) }, g);
    const dir = e.below ? 1 : -1;
    const end = Y + dir * lead(e);
    el("line", { x1: e.x, x2: e.x, y1: Y, y2: end }, inner).style.stroke = e.major
      ? "var(--d-accent)" : "color-mix(in srgb, var(--d-ink) 30%, transparent)";
    const r = e.major ? 6 : 4;
    el("circle", { cx: e.x, cy: Y, r: r + 3, class: "paper" }, inner);
    el("circle", { cx: e.x, cy: Y, r }, inner).style.fill = e.major ? "var(--d-accent)" : "var(--d-ink)";
    el("circle", { cx: e.x, cy: Y, r: r + 5, class: "halo" }, inner);

    const top = e.below ? end + 18 : end - (e.sub ? 46 : 28);
    const [yy, mm] = String(e.date).split("-");
    text(inner, e.when ?? (mm ? `${yy}.${mm}` : yy), e.x, top, { class: `mono eye${e.major ? " hot" : ""}`, "text-anchor": "middle" });
    text(inner, e.title, e.x, top + 20, { class: "name", "text-anchor": "middle" })
      .style.fontSize = e.major ? "16px" : "14px";
    if (e.sub) text(inner, e.sub, e.x, top + 38, { class: "mono sub", "text-anchor": "middle" });
  });

  return { box: { l: 0, r: W, t: 0, b: Y + down + 52 }, items: timelineLegend(data) };
}

const dot = (r, color) => (g, x, y) => {
  el("circle", { cx: x + 6, cy: y, r }, g).style.fill = color;
  return 12;
};
const timelineLegend = (data) => {
  const names = { event: "事件", major: "关键节点", ...data.legendNames };
  return [{ label: names.event, draw: dot(4, "var(--d-ink)") }, { label: names.major, draw: dot(6, "var(--d-accent)") }];
};

/* 窄屏时间线：轴竖起来，间距仍随时间拉开，但至少留出三行字 */
function timelineNarrow(svg, events, data, W) {
  const X = 16, span = events.at(-1).t - events[0].t || 1;
  let y = 24;
  const ys = events.map((e, i) => (y += i ? Math.max(72, ((e.t - events[i - 1].t) / span) * 380) : 0));
  el("path", { d: `M ${X},8 V ${y + 40}`, class: "draw", pathLength: 1, fill: "none" }, svg)
    .style.stroke = "color-mix(in srgb, var(--d-muted) 55%, transparent)";
  events.forEach((e, i) => {
    const g = el("g", {
      class: "item node", tabindex: 0, role: "button", "data-id": e.id ?? i,
      "aria-label": [e.date, e.title, e.sub, e.major && "重要节点"].filter(Boolean).join("，"),
    }, svg);
    const inner = el("g", { class: "in", style: delay(i, 200) }, g);
    const r = e.major ? 6 : 4;
    el("circle", { cx: X, cy: ys[i], r: r + 3, class: "paper" }, inner);
    el("circle", { cx: X, cy: ys[i], r }, inner).style.fill = e.major ? "var(--d-accent)" : "var(--d-ink)";
    el("circle", { cx: X, cy: ys[i], r: r + 5, class: "halo" }, inner);
    const [yy, mm] = String(e.date).split("-");
    text(inner, e.when ?? (mm ? `${yy}.${mm}` : yy), 40, ys[i] - 5, { class: `mono eye${e.major ? " hot" : ""}` });
    fit(text(inner, e.title, 40, ys[i] + 15, { class: "name" }), e.title, 14, W - 44);
    if (e.sub) fit(text(inner, e.sub, 40, ys[i] + 33, { class: "mono sub" }), e.sub, 12, W - 44);
  });
  return { box: { l: 0, r: W, t: 0, b: y + 44 }, items: timelineLegend(data) };
}

/* ───────── 象限图 ───────── */

function quadrant(svg, data, ctx) {
  const [L, R, T, B] = ctx.narrow ? [0, ctx.width, 24, 420] : [24, ctx.width - 24, 28, 408];
  const CX = (L + R) / 2, CY = (T + B) / 2;
  const [xLo = "低", xHi = "高"] = data.x ?? [];
  const [yLo = "低", yHi = "高"] = data.y ?? [];
  const boxes = { tl: [L, T], tr: [CX, T], bl: [L, CY], br: [CX, CY] };
  const focus = Object.hasOwn(boxes, data.focus) ? data.focus : "tl";
  el("rect", { x: boxes[focus][0], y: boxes[focus][1], width: CX - L, height: CY - T }, svg)
    .style.fill = "color-mix(in srgb, var(--d-accent) 5%, transparent)";

  for (const d of [`M ${L},${CY} H ${R}`, `M ${CX},${T} V ${B}`]) {
    el("path", { d, class: "draw", pathLength: 1, fill: "none" }, svg).style.stroke =
      "color-mix(in srgb, var(--d-ink) 45%, transparent)";
  }
  text(svg, `${xHi} →`, R, CY + 18, { class: "mono eye", "text-anchor": "end" });
  text(svg, `← ${xLo}`, L, CY + 18, { class: "mono eye" });
  text(svg, `↑ ${yHi}`, CX + 10, T + 2, { class: "mono eye" });
  text(svg, `↓ ${yLo}`, CX + 10, B + 14, { class: "mono eye" });

  ["tl", "tr", "bl", "br"].forEach((key, i) => {
    const left = key[1] === "l", top = key[0] === "t";
    text(svg, data.quadrants?.[i] ?? "", left ? L + 12 : R - 12, top ? T + 24 : B - 12, {
      class: `mono${key === focus ? " hot" : " dim"}`, "font-size": 12, "letter-spacing": ".12em",
      "font-weight": key === focus ? 600 : 400, "text-anchor": left ? "start" : "end",
    });
  });

  const clamp = (v) => Math.min(1, Math.max(0, Number(v) || 0));
  const LH = 18;
  const pts = (data.points ?? []).map((p) => ({ p, cx: L + 24 + clamp(p.x) * (R - L - 48), cy: B - 36 - clamp(p.y) * (B - T - 72) }));
  const span = (str, x, y, size, end) => {
    const w = measure(str, size, 0.12);
    return { x0: end ? x - w : x, x1: end ? x : x + w, y0: y - size, y1: y + 4 };
  };
  /* 字不能压到的地方：两根轴、轴名、象限名、所有圆点，以及已经放好的点名 */
  const taken = [
    { x0: CX - 4, x1: CX + 4, y0: T, y1: B }, { x0: L, x1: R, y0: CY - 2, y1: CY + 2 },
    span(`${xHi} →`, R, CY + 18, 12, true), span(`← ${xLo}`, L, CY + 18, 12),
    span(`↑ ${yHi}`, CX + 10, T + 2, 12), span(`↓ ${yLo}`, CX + 10, B + 14, 12),
    ...["tl", "tr", "bl", "br"].map((k, i) =>
      span(data.quadrants?.[i] ?? "", k[1] === "l" ? L + 12 : R - 12, k[0] === "t" ? T + 24 : B - 12, 12, k[1] === "r")),
    ...pts.map(({ cx, cy }) => ({ x0: cx - 7, x1: cx + 7, y0: cy - 7, y1: cy + 7 })),
  ];
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const place = (label, cx, cy) => {
    const w = measure(label, 14) + 2;
    const [lo, hi] = cx < CX ? [L, CX - 6] : [CX + 6, R];
    const inside = Math.max(lo, Math.min(cx - w / 2, hi - w));
    const spots = [[cx + 12, cy], [cx - 12 - w, cy], [inside, cy + 19], [inside, cy - 19], [cx + 12, cy + LH], [cx - 12 - w, cy + LH]];
    let best;
    for (const [x, y] of spots) {
      const r = { x0: x, x1: x + w, y0: y - LH / 2, y1: y + LH / 2, y };
      const cost = taken.reduce((sum, t) => sum + overlap(r, t), 0) + (Math.max(0, L - r.x0) + Math.max(0, r.x1 - R)) * LH * 4;
      if (!best || cost < best.cost) best = { ...r, cost };
      if (!cost) break;
    }
    taken.push(best);
    return best;
  };
  pts.forEach(({ p, cx, cy }, i) => {
    const at = place(p.label, cx, cy);
    const g = el("g", {
      class: "item node", tabindex: 0, role: "button", "data-id": p.id ?? i,
      "aria-label": `${p.label}，${xHi} ${Math.round(clamp(p.x) * 100)}%，${yHi} ${Math.round(clamp(p.y) * 100)}%${p.focal ? "，重点" : ""}`,
    }, svg);
    const inner = el("g", { class: "in", style: delay(i, 240) }, g);
    el("circle", { cx, cy, r: p.focal ? 6 : 4 }, inner).style.fill = p.focal ? "var(--d-accent)" : "var(--d-ink)";
    el("circle", { cx, cy, r: 10, class: "halo" }, inner);
    text(inner, p.label, at.x0 + 1, at.y + 5, {
      class: p.focal ? "" : "dim", "font-size": 14, "font-weight": p.focal ? 600 : 400,
    });
  });

  const names = { focal: "现在就做", event: "候选项", ...data.legendNames };
  return {
    box: { l: 0, r: ctx.width, t: 0, b: B + 22 },
    items: [{ label: names.focal, draw: dot(6, "var(--d-accent)") }, { label: names.event, draw: dot(4, "var(--d-ink)") }],
  };
}

const TYPES = { architecture: graph, flowchart: graph, timeline, quadrant };
const MIN_SCALE = 0.94;
let uidSeq = 0;

export class DpDiagram extends HTMLElement {
  static observedAttributes = ["type", "no-legend"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <figure part="surface">
        <p class="eyebrow"></p>
        <h3></h3>
        <div class="plot"><div class="scroll"></div><div class="key"></div></div>
      </figure>`;
    this._uid = `dpd${++uidSeq}`;
    this._data = null;

    const root = this.shadowRoot;
    const nodeOf = (e) => e.target.closest?.(".node");
    root.addEventListener("pointerover", (e) => e.pointerType === "mouse" && this._focusNode(nodeOf(e)));
    root.addEventListener("pointerout", (e) => {
      if (e.pointerType === "mouse" && !e.relatedTarget?.closest?.(".node")) this._focusNode(null);
    });
    root.addEventListener("focusin", (e) => this._focusNode(nodeOf(e)));
    root.addEventListener("focusout", () => this._focusNode(null));
    const select = (node) => node && this.dispatchEvent(new CustomEvent("dp-select", {
      bubbles: true, composed: true, detail: { id: node.dataset.id, label: node.getAttribute("aria-label") },
    }));
    root.addEventListener("click", (e) => select(nodeOf(e)));
    root.addEventListener("keydown", (e) => {
      if (e.key === "Escape") e.target.blur?.();
      if ((e.key === "Enter" || e.key === " ") && nodeOf(e)) {
        e.preventDefault();
        select(nodeOf(e));
      }
    });
  }

  get data() {
    return this._data;
  }
  set data(value) {
    this._data = value;
    if (this.isConnected) this.replay();
  }

  connectedCallback() {
    const scroll = this.shadowRoot.querySelector(".scroll");
    this._width = 0;
    this._resize = new ResizeObserver(() => scroll.clientWidth !== this._width && this._render());
    this._resize.observe(scroll);
    if (Object.prototype.hasOwnProperty.call(this, "data")) {
      const value = this.data;
      delete this.data;
      this._data = value;
    }
    if (!this._data) {
      const json = this.querySelector('script[type="application/json"]');
      if (json) {
        try { this._data = JSON.parse(json.textContent); } catch { console.warn("dp-diagram: JSON 解析失败"); }
      }
    }
    this.replay();
  }

  disconnectedCallback() {
    clearTimeout(this._timer);
    this._resize?.disconnect();
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render();
  }

  /** 重新绘制并播放一次进场 */
  replay() {
    clearTimeout(this._timer);
    this.removeAttribute("data-play");
    this._render();
    void this.offsetWidth;
    this.setAttribute("data-play", "");
    this._timer = setTimeout(() => this.removeAttribute("data-play"), 1600);
  }

  _focusNode(node) {
    const svg = this.shadowRoot.querySelector("svg");
    if (!svg) return;
    const items = svg.querySelectorAll(".item");
    items.forEach((i) => i.classList.remove("lit"));
    svg.toggleAttribute("data-focus", Boolean(node));
    if (!node) return;
    node.classList.add("lit");
    const lit = new Set([node.dataset.id]);
    items.forEach((i) => {
      if (!i.dataset.ends) return;
      const ends = JSON.parse(i.dataset.ends).map(String);
      if (ends.includes(node.dataset.id)) {
        i.classList.add("lit");
        ends.forEach((id) => lit.add(id));
      }
    });
    items.forEach((i) => i.dataset.id !== undefined && lit.has(i.dataset.id) && i.classList.add("lit"));
  }

  _render() {
    const data = this._data ?? {};
    const type = Object.hasOwn(TYPES, this.getAttribute("type")) ? this.getAttribute("type") : "flowchart";
    const root = this.shadowRoot;
    const eyebrow = root.querySelector(".eyebrow");
    const title = root.querySelector("h3");
    eyebrow.textContent = data.eyebrow ?? "";
    title.textContent = data.title ?? "";
    eyebrow.hidden = !data.eyebrow;
    title.hidden = !data.title;

    /* 画布 1 单位 = 屏幕 1px，字号才不会跟着容器缩小 */
    const scroll = root.querySelector(".scroll");
    this._width = scroll.clientWidth;
    const width = this._width || 800;
    const paint = (narrow) => {
      scroll.textContent = "";
      const svg = el("svg", { role: "group", "aria-label": data.description || data.title || "图示" }, scroll);
      const defs = el("defs", {}, svg);
      for (const tone of ["flow", "primary", "link"]) {
        const m = el("marker", { id: `${this._uid}-${tone}`, markerWidth: 8, markerHeight: 6, refX: 7, refY: 3, orient: "auto" }, defs);
        el("polygon", { points: "0 0, 8 3, 0 6", class: `head ${tone}` }, m);
      }
      const { box, items } = TYPES[type](svg, data, { type, uid: this._uid, narrow, width });
      const w = Math.ceil(box.r - box.l), h = Math.ceil(box.b - box.t);
      svg.setAttribute("viewBox", `${Math.floor(box.l)} ${Math.floor(box.t)} ${w} ${h}`);
      const shown = Math.max(w * MIN_SCALE, Math.min(w, width));
      svg.style.width = `${shown}px`;
      return { items, fits: shown <= width };
    };
    const isGraph = TYPES[type] === graph;
    let { items, fits } = paint(!isGraph && width < 520);
    if (isGraph && !fits && canNarrow(data)) ({ items } = paint(true));
    scroll.scrollLeft = (scroll.scrollWidth - scroll.clientWidth) / 2;
    this._drawKey(items, data.note, width);
  }

  _drawKey(items, note, width) {
    const key = this.shadowRoot.querySelector(".key");
    key.textContent = "";
    if (this.hasAttribute("no-legend") || !items.length) return;
    const svg = el("svg", { role: "group", "aria-label": "图例" }, key);
    const pad = width < 520 ? 0 : 24;
    el("line", { x1: pad, x2: width - pad, y1: 16, y2: 16 }, svg).style.stroke = "var(--d-line)";
    let x = pad, row = 40;
    for (const item of items) {
      const w = measure(item.label, 12);
      if (x > pad && x + 32 + w > width - pad) { x = pad; row += 24; }
      const used = item.draw(svg, x, row);
      text(svg, item.label, x + used + 8, row + 4, { class: "legend" });
      x += used + 8 + w + 24;
    }
    if (note) {
      if (x + measure(note, 12) > width - pad) { x = pad; row += 26; }
      text(svg, note, x, row + 4, { class: "legend", "font-style": "italic" });
    }
    svg.setAttribute("viewBox", `0 0 ${width} ${row + 14}`);
    svg.style.width = "100%";
  }
}

if (!customElements.get("dp-diagram")) customElements.define("dp-diagram", DpDiagram);
