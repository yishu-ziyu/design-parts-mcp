/**
 * <dp-isometric-sticker> — 等距动画贴纸（空状态 / 奖励）
 *
 * 绘制引擎、动效预设与图标路径改自 kelvinkn17/skills 的 fun-isometric
 * （skills/fun-isometric/kit/{fun,motions,icons}.ts，https://github.com/kelvinkn17/skills）。
 * 改动：去掉 TypeScript 类型与用不到的部分，重写播放器并封装为零依赖原生 Web Component。
 *
 * MIT License
 *
 * Copyright (c) 2026 kelvinkn17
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

// fun-isometric runtime: slab stickers drawn on canvas, keyed exactly like lottie-web plays After Effects keys.
// out x, out y of the left key, in x, in y of the right key: AE's influence handles, the same numbers a Lottie stores
// 0 as the ease holds the value until the next key; arc bends a position segment along a curve, AE's spatial out and in tangents
// Additive keys laid over a layer's rest pose, so one preset drives any drawing
// Palette slots are roles (main bodies, gold coins and stars, a pale tint, ok for success, hot for hearts and alerts, a deep second colour), so any theme keeps each part's meaning
const RISO = { main: '#ff58a8', gold: '#ffe14a', tint: '#ffd4e8', ok: '#15b9a6', hot: '#ff7a1a', deep: '#2b50e0', white: '#ffffff', grey: '#cccccc', paper: '#f7f7f7', ink: '#000000' }
// named sets, each a whole palette so a sticker keeps its contrast in any of them
const PALETTES = {
  riso: RISO,
  candy: { ...RISO, main: '#b49bff', gold: '#ffd9a8', tint: '#ece5ff', ok: '#7fdcc0', hot: '#ff8fb1', deep: '#6a5cff' },
  matcha: { ...RISO, main: '#6cc46f', gold: '#f2d16b', tint: '#e2f4d6', ok: '#2bb39a', hot: '#ff8a5b', deep: '#1f6b55' },
  sunset: { ...RISO, main: '#ff7a3d', gold: '#ffc94a', tint: '#ffe2d1', ok: '#2ec4b6', hot: '#ff4d6d', deep: '#6b2d91' },
  clay: { ...RISO, main: '#f0845f', gold: '#f4c463', tint: '#fde3d6', ok: '#7fb894', hot: '#e0533d', deep: '#3d5a80' },
  aqua: { ...RISO, main: '#22c3d3', gold: '#ffd75e', tint: '#d3f4f7', ok: '#3fc46a', hot: '#ff6f61', deep: '#0f5f73' },
}
// a slot, so the colour follows the palette it is drawn with, or a fixed hex
/** Which way flat faces turn, as the layer tilt and icon extrude that draw it. right is the house view. */
const VIEWS = {
  right: { tilt: [-18, 36], extrude: [-4, 18] },
  left: { tilt: [18, 36], extrude: [4, 18] },
  front: { tilt: [0, 30], extrude: [0, 18] },
  flat: { tilt: [-45, 55], extrude: [0, 20] },
}
// Easing, solved like bezier-easing in lottie-web: Newton steps, bisection when the slope flattens
const curves = new Map ()
function bezier(x1, y1, x2, y2) {
  const key = `${x1},${y1},${x2},${y2}`
  const hit = curves.get(key)
  if (hit) return hit
  const [ax, bx, cx] = [1 + 3 * x1 - 3 * x2, 3 * x2 - 6 * x1, 3 * x1]
  const [ay, by, cy] = [1 + 3 * y1 - 3 * y2, 3 * y2 - 6 * y1, 3 * y1]
  const sx = (s) => ((ax * s + bx) * s + cx) * s
  const sy = (s) => ((ay * s + by) * s + cy) * s
  const dx = (s) => (3 * ax * s + 2 * bx) * s + cx
  const fn = (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    if (x1 === y1 && x2 === y2) return x
    let s = x
    for (let i = 0; i < 8; i++) {
      const [e, d] = [sx(s) - x, dx(s)]
      if (Math.abs(e) < 1e-7) return sy(s)
      if (Math.abs(d) < 1e-6) break
      s -= e / d
    }
    let [lo, hi] = [0, 1]
    s = x
    for (let i = 0; i < 40 && Math.abs(sx(s) - x) > 1e-7; i++) {
      if (sx(s) < x) lo = s
      else hi = s
      s = (lo + hi) / 2
    }
    return sy(s)
  }
  curves.set(key, fn)
  return fn
}
// Path data morphs number by number; the command letters come from the left key
const parsed = new Map ()
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi
function parse(d) {
  let hit = parsed.get(d)
  if (!hit) {
    const nums = (d.match(NUM) ?? []).map(Number)
    hit = [d.split(NUM), nums]
    if (parsed.size > 4000) parsed.clear()
    parsed.set(d, hit)
  }
  return hit
}
function mix (a, b, y) {
  if (typeof a === 'number') return (a + ((b) - a) * y)
  if (typeof a === 'string') {
    if (y === 0 || a === b) return a
    const [bits, na] = parse(a)
    const nb = parse(b)[1]
    let out = bits[0]
    for (let i = 0; i < na.length; i++) out += +(na[i] + ((nb[i] ?? na[i]) - na[i]) * y).toFixed(3) + bits[i + 1]
    return out
  }
  const [va, vb] = [a, b]
  return [va[0] + (vb[0] - va[0]) * y, va[1] + (vb[1] - va[1]) * y]
}
const isTrack = (v) => Array.isArray(v) && Array.isArray(v[0])
// A curved segment walked by distance, as lottie-web does: 150 samples, eased progress is a share of the length
const arcs = new WeakMap ()
function along(key, a, b, y) {
  let hit = arcs.get(key)
  if (!hit) {
    const [to, ti] = key[3]
    const [c1, c2] = [[a[0] + to[0], a[1] + to[1]], [b[0] + ti[0], b[1] + ti[1]]]
    const pts = []
    const lens = [0]
    for (let i = 0; i <= 150; i++) {
      const s = i / 150
      const u = 1 - s
      const [w0, w1, w2, w3] = [u * u * u, 3 * u * u * s, 3 * u * s * s, s * s * s]
      pts.push([w0 * a[0] + w1 * c1[0] + w2 * c2[0] + w3 * b[0], w0 * a[1] + w1 * c1[1] + w2 * c2[1] + w3 * b[1]])
      if (i) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    }
    hit = { pts, lens }
    arcs.set(key, hit)
  }
  const { pts, lens } = hit
  const goal = lens[150] * y
  if (goal <= 0) return pts[0]
  if (goal >= lens[150]) return pts[150]
  let i = 1
  while (lens[i] < goal) i++
  const k = (goal - lens[i - 1]) / (lens[i] - lens[i - 1] || 1)
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]
}
// A track's value at frame f: held before the first key and after the last, eased per segment in between
function at (v, f) {
  if (!isTrack(v)) return v
  if (f <= v[0][0]) return v[0][1]
  for (let i = 0; i < v.length - 1; i++) {
    const [t0, a, e, bend] = v[i]
    const [t1, b] = v[i + 1]
    if (f >= t1) continue
    if (e === 0) return a
    const x = (f - t0) / (t1 - t0)
    const y = e ? bezier(e[0], e[1], e[2], e[3])(x) : x
    return bend ? (along(v[i], a, b, y)) : mix(a, b, y)
  }
  return v[v.length - 1][1]
}
// Shifts a track along the timeline, handy for staggering one preset across parts
const shift = (track, by) => track.map(([t, v, e, bend]) => [t + by, v, e, bend])
// Transforms, 2d affine [a b c d e f] like canvas
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]
const mod = (a, n) => ((a % n) + n) % n
const r2 = (v) => +v.toFixed(2)
const pt = (p) => `${r2(p[0])} ${r2(p[1])}`
// k is how much the tilts in the chain squash area, so outlines stay one width when a face leans
// a tilt's 2x2: spin in plane, then squash by the lean
const lean = ([spin, by]) => {
  const [a, k] = [(spin * Math.PI) / 180, Math.cos((by * Math.PI) / 180)]
  return [Math.cos(a), Math.sin(a) * k, -Math.sin(a), Math.cos(a) * k, 0, 0]
}
/** Where a point drawn on a face with this tilt lands in the layer's parent, for pivots and sparkles kept off the face. */
const onFace = (tilt, [x, y]) => {
  const t = lean(tilt)
  return [r2(t[0] * x + t[2] * y), r2(t[1] * x + t[3] * y)]
}
function poseOf(L, f, frames) {
  let [p, r, s, o, x] = [at(L.p ?? [0, 0], f), at(L.r ?? 0, f), at(L.s ?? [100, 100], f), at(L.o ?? 100, f), 0]
  const list = L.m ? (Array.isArray(L.m) ? L.m : [L.m]) : []
  for (const m of list) {
    const g = mod(f - (m.at ?? 0), m.loop ?? frames)
    const k = m.k ?? 1
    if (m.r) r += at(m.r, g) * k
    if (m.p) {
      const d = at(m.p, g)
      p = [p[0] + d[0] * k, p[1] + d[1] * k]
    }
    if (m.s) {
      const d = at(m.s, g)
      s = [(s[0] * (100 + (d[0] - 100) * k)) / 100, (s[1] * (100 + (d[1] - 100) * k)) / 100]
    }
    if (m.o) o *= at(m.o, g) / 100
    if (m.x) x += at(m.x, g) * k
  }
  const [a, rad] = [L.a ?? [0, 0], (r * Math.PI) / 180]
  const [cos, sin, sx, sy] = [Math.cos(rad), Math.sin(rad), s[0] / 100, s[1] / 100]
  // translate(p) rotate(r) scale(s) tilt translate(-a), the order After Effects composes a layer in, tilt added
  let m = [cos * sx, sin * sx, -sin * sy, cos * sy, 0, 0]
  const k = L.tilt ? Math.cos((L.tilt[1] * Math.PI) / 180) : 1
  if (L.tilt) m = mul(m, lean(L.tilt))
  m[4] = p[0] - (m[0] * a[0] + m[2] * a[1])
  m[5] = p[1] - (m[1] * a[0] + m[3] * a[1])
  return { m, o, x, k }
}
// Drawing
const paths = new Map ()
const pathOf = (d) => {
  let hit = paths.get(d)
  if (!hit) {
    if (paths.size > 4000) paths.clear()
    hit = new Path2D(d)
    paths.set(d, hit)
  }
  return hit
}
// an open path's length once on screen, for trims: sampled once, then measured through the layer's matrix
const samples = new Map ()
function lengthOf(d, m) {
  let pts = samples.get(d)
  if (!pts) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    el.setAttribute('d', d)
    const l = el.getTotalLength()
    pts = Array.from({ length: 65 }, (_, i) => {
      const q = el.getPointAtLength((l * i) / 64)
      return [q.x, q.y]
    })
    if (samples.size > 4000) samples.clear()
    samples.set(d, pts)
  }
  let sum = 0
  for (let i = 1; i < pts.length; i++) {
    const [dx, dy] = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]
    sum += Math.hypot(m[0] * dx + m[2] * dy, m[1] * dx + m[3] * dy)
  }
  return sum
}
// One frame resolved: each live layer's world pose and each shape's path and trim, ready to paint or to compare
function scene(icon, frame) {
  const f = mod(frame, icon.frames)
  const byId = new Map(icon.layers.filter((l) => l.id).map((l) => [l.id, l]))
  const memo = new Map ()
  const world = (L) => {
    let hit = memo.get(L)
    if (!hit) {
      hit = poseOf(L, f, icon.frames)
      const up = L.parent ? byId.get(L.parent) : undefined
      if (up) hit = { ...hit, m: mul(world(up).m, hit.m), k: world(up).k * hit.k }
      memo.set(L, hit)
    }
    return hit
  }
  const parts = []
  for (const L of icon.layers) {
    if ((L.ip !== undefined && f < L.ip) || (L.op !== undefined && f >= L.op) || !L.shapes.length) continue
    const p = world(L)
    if (p.o > 0) parts.push({ L, pose: p, ds: L.shapes.map((S) => at(S.d, f)), trims: L.shapes.map((S) => (S.trim === undefined ? 1 : at(S.trim, f))) })
  }
  return { f, ext: at(icon.extrude ?? [-4, 14], f), parts, world, byId }
}
// what a scene would paint, as text, so a player skips the frames of a still hold
function fingerprint({ ext, parts }) {
  let out = `${ext[0].toFixed(2)},${ext[1].toFixed(2)}`
  for (const { L, pose, ds, trims } of parts) {
    out += `|${pose.m.map((v) => v.toFixed(2)).join()},${pose.o.toFixed(1)},${pose.x.toFixed(2)}`
    L.shapes.forEach((S, i) => typeof S.d !== 'string' && (out += `;${ds[i]}`))
    L.shapes.forEach((S, i) => S.trim !== undefined && (out += `;${trims[i].toFixed(3)}`))
  }
  return out
}
function render(ctx, icon, sc, palette) {
  const base = ctx.getTransform()
  const colour = (c) => (c[0] === '#' ? c : palette[c])
  const [W, ink, { ext, world, byId, f }] = [icon.line ?? 4, colour(icon.ink ?? 'ink'), sc]
  const len = Math.hypot(ext[0], ext[1]) || 1
  // sweep copies land under a device pixel apart, solid at any size without overdrawing a small sticker
  const dev = Math.sqrt(Math.abs(base.a * base.d - base.b * base.c)) || 1
  const step = new DOMMatrix()
  ctx.save()
  ctx.miterLimit = 4
  for (const { L, pose, ds, trims } of sc.parts) {
    const { m, o, x, k } = pose
    // paths go to canvas space before stroking, so a leaning face keeps even outlines that still scale with the layer
    const [det, dm] = [m[0] * m[3] - m[1] * m[2], new DOMMatrix(m)]
    const grow = Math.sqrt(Math.abs(det) / Math.abs(k || 1))
    ctx.globalAlpha = Math.min(1, o / 100)
    const mask = L.clip ? byId.get(L.clip) : undefined
    if (mask) {
      ctx.save()
      const region = new Path2D()
      const mm = new DOMMatrix(world(mask).m)
      for (const s of mask.shapes) region.addPath(pathOf(at(s.d, f)), mm)
      ctx.setTransform(base)
      ctx.clip(region)
    }
    L.shapes.forEach((S, i) => {
      const d = ds[i]
      const path = new Path2D()
      path.addPath(pathOf(d), dm)
      const w = (S.line === false ? 0 : typeof S.line === 'number' ? S.line : W) * grow
      ctx.setTransform(base)
      ctx.lineCap = S.round ? 'round' : 'butt'
      ctx.lineJoin = S.round ? 'round' : 'miter'
      // the slab: the face swept along the extrusion, stroked at 2w then filled, which leaves one w outline round the union
      const depth = S.depth ?? 0
      if (depth && S.fill) {
        const kk = depth + x / len
        const [vx, vy] = [ext[0] * kk, ext[1] * kk]
        const n = Math.min(64, Math.max(2, Math.ceil((Math.hypot(vx, vy) * dev) / 0.8)))
        const sweep = new Path2D()
        for (let j = n; j >= 0; j--) (step.e = (vx * j) / n), (step.f = (vy * j) / n), sweep.addPath(path, step)
        if (w) {
          ctx.strokeStyle = ink
          ctx.lineWidth = w * 2
          ctx.stroke(sweep)
        }
        ctx.fillStyle = colour(S.side ?? S.fill)
        ctx.fill(sweep)
        // a slab creases down the corner where two visible side faces meet, which is what makes it read solid
        const auto = S.crease === false ? undefined : corners.get(d)
        if (w && (S.edges || auto)) {
          const vl = Math.hypot(vx, vy) || 1
          const lines = [...(S.edges ?? [])]
          // edge normals go through the inverse transpose, so they stay true on a sheared face
          const faces = (nx, ny) => {
            const [wx, wy] = [(m[3] * nx - m[1] * ny) * Math.sign(det), (m[0] * ny - m[2] * nx) * Math.sign(det)]
            return (wx * vx + wy * vy) / (Math.hypot(wx, wy) * vl) > 0.05
          }
          for (const [cx, cy, ax, ay, bx, by] of auto ?? []) if (faces(ax, ay) && faces(bx, by)) lines.push([cx, cy])
          ctx.strokeStyle = ink
          ctx.lineWidth = w
          ctx.beginPath()
          for (const [ex, ey] of lines) {
            const [px, py] = [m[0] * ex + m[2] * ey + m[4], m[1] * ex + m[3] * ey + m[5]]
            ctx.moveTo(px, py)
            ctx.lineTo(px + vx, py + vy)
          }
          ctx.stroke()
        }
      }
      if (S.fill) {
        if (w) {
          ctx.strokeStyle = ink
          ctx.lineWidth = w * 2
          ctx.stroke(path)
        }
        ctx.fillStyle = colour(S.fill)
        ctx.fill(path)
      } else if (w && trims[i] > 0) {
        ctx.strokeStyle = ink
        ctx.lineWidth = w
        if (trims[i] < 1) {
          const l = lengthOf(d, m)
          ctx.setLineDash([l * trims[i], l])
        }
        ctx.stroke(path)
        ctx.setLineDash([])
      }
    })
    if (mask) ctx.restore()
  }
  ctx.restore()
}
// Shape kit: everything returns svg path data, so a part is one string that can also be a morph key
const rect = (x, y, w, h, r = 0) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r)
const pill = (x, y, w, h) => rect(x, y, w, h, Math.min(w, h) / 2)
const ellipse = (cx, cy, rx, ry = rx) =>
  `M${pt([cx - rx, cy])}A${r2(rx)} ${r2(ry)} 0 1 1 ${pt([cx + rx, cy])}A${r2(rx)} ${r2(ry)} 0 1 1 ${pt([cx - rx, cy])}Z`
// the convex corners each poly() leaves behind, as arc midpoint and both edges' outward normals, for the renderer's creases
const corners = new Map ()
/** Closed polygon with circular fillets, r per corner or one for all; the workhorse for sharp but friendly slabs. */
function poly(points, r = 0) {
  const n = points.length
  let d = ''
  let area = 0
  for (let i = 0; i < n; i++) area += points[i][0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * points[i][1]
  const marks = []
  for (let i = 0; i < n; i++) {
    const [P, A, B] = [points[i], points[(i + n - 1) % n], points[(i + 1) % n]]
    const rad = typeof r === 'number' ? r : (r[i] ?? 0)
    const [ua, ub] = [[A[0] - P[0], A[1] - P[1]], [B[0] - P[0], B[1] - P[1]]]
    const [la, lb] = [Math.hypot(ua[0], ua[1]), Math.hypot(ub[0], ub[1])]
    const cos = (ua[0] * ub[0] + ua[1] * ub[1]) / (la * lb)
    const half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2
    let t = rad && half > 1e-3 ? rad / Math.tan(half) : 0
    t = Math.min(t, la / 2, lb / 2)
    const rr = t * Math.tan(half)
    const T1 = [P[0] + (ua[0] / la) * t, P[1] + (ua[1] / la) * t]
    const T2 = [P[0] + (ub[0] / lb) * t, P[1] + (ub[1] / lb) * t]
    const cross = ua[0] * ub[1] - ua[1] * ub[0]
    const sweep = cross < 0 ? 1 : 0
    d += `${i ? 'L' : 'M'}${pt(T1)}A${r2(rr)} ${r2(rr)} 0 0 ${sweep} ${pt(T2)}`
    // a corner rounded into its neighbour (a pill end) has no crease, it turns smoothly
    const round = rad > 0 && t >= Math.min(la, lb) / 2 - 1e-6
    if (Math.sign(cross) === -Math.sign(area) && !round) {
      let [bx, by] = [ua[0] / la + ub[0] / lb, ua[1] / la + ub[1] / lb]
      const bl = Math.hypot(bx, by) || 1
      ;[bx, by] = [bx / bl, by / bl]
      const k = half > 1e-3 ? rr / Math.sin(half) - rr : 0
      // each edge's normal, turned away from the bisector, which points inside
      const out = (u, l) => {
        const [nx, ny] = [-u[1] / l, u[0] / l]
        return nx * bx + ny * by > 0 ? [-nx, -ny] : [nx, ny]
      }
      const [na, nb] = [out(ua, la), out(ub, lb)]
      marks.push([P[0] + bx * k, P[1] + by * k, na[0], na[1], nb[0], nb[1]])
    }
  }
  d += 'Z'
  if (corners.size > 4000) corners.clear()
  corners.set(d, marks)
  return d
}
/** Four point sparkle with concave sides; pinch 0 is a bare cross, about .3 a fat star. Same commands at any pinch, so it morphs. */
function spark(cx, cy, r, pinch = 0.28) {
  const q = r * pinch
  return `M${pt([cx, cy - r])}Q${pt([cx + q, cy - q])} ${pt([cx + r, cy])}Q${pt([cx + q, cy + q])} ${pt([cx, cy + r])}Q${pt([cx - q, cy + q])} ${pt([cx - r, cy])}Q${pt([cx - q, cy - q])} ${pt([cx, cy - r])}Z`
}
/** Ring: outer edge clockwise, hole counter clockwise, so the hole stays open and its far wall shows when extruded. */
const ring = (cx, cy, r, hole) =>
  ellipse(cx, cy, r) + `M${pt([cx - hole, cy])}A${r2(hole)} ${r2(hole)} 0 1 0 ${pt([cx + hole, cy])}A${r2(hole)} ${r2(hole)} 0 1 0 ${pt([cx - hole, cy])}Z`
/** n point star with lightly rounded tips. */
const star = (cx, cy, r, inner = 0.48, n = 5, round = 3) =>
  poly(
    Array.from({ length: n * 2 }, (_, i) => {
      const [a, k] = [(i / (n * 2)) * Math.PI * 2 - Math.PI / 2, i % 2 ? inner : 1]
      return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]
    }),
    round,
  )
/** Orthographic view of a model, x forward, y to the right, z up, turned yaw degrees and seen from pitch degrees above: poly() its faces. */
function view(yaw, pitch) {
  const [a, e] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180]
  return ([x, y, z]) => [
    r2(x * Math.cos(a) - y * Math.sin(a)),
    r2(-((x * Math.sin(a) + y * Math.cos(a)) * Math.sin(e) + z * Math.cos(e))),
  ]
}
const line = (...points) => points.map((p, i) => `${i ? 'L' : 'M'}${pt(p)}`).join('')
/** Open circular arc, degrees clockwise from 3 o'clock. */
function arc(cx, cy, r, from, to) {
  const [a, b] = [(from * Math.PI) / 180, (to * Math.PI) / 180]
  const large = Math.abs(to - from) > 180 ? 1 : 0
  return `M${pt([cx + Math.cos(a) * r, cy + Math.sin(a) * r])}A${r2(r)} ${r2(r)} 0 ${large} ${to > from ? 1 : 0} ${pt([cx + Math.cos(b) * r, cy + Math.sin(b) * r])}`
}
// The sticker entrance: scale .2 and -90 degrees to rest over 1s on a bounce that overshoots to 1.1424
const BOUNCE = [
  [0, 0], [0.076, 0.5737], [0.1187, 0.8382], [0.1419, 0.9463], [0.1654, 1.0292], [0.1897, 1.0886], [0.2153, 1.1258], [0.2297, 1.137],
  [0.2448, 1.1424], [0.261, 1.1423], [0.2786, 1.1366], [0.3101, 1.1165], [0.3862, 1.0507], [0.4257, 1.0219], [0.4699, 0.9995],
  [0.5163, 0.9872], [0.5877, 0.9842], [0.8126, 1.0011], [1, 1],
]
function popBounce(t) {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const i = BOUNCE.findIndex(([x]) => x >= t)
  const [[x0, y0], [x1, y1]] = [BOUNCE[i - 1], BOUNCE[i]]
  return y0 + ((y1 - y0) * (t - x0)) / (x1 - x0)
}
// The sticker motion presets, as After Effects keys. Deltas over a rest pose, px on a 500 canvas, 60fps.
// The eases every preset is built from
const EASY = [0.333, 0, 0.667, 1] // AE easy ease: sways, floats, wiggles, every half swing of a spring
const POP = [0.75, 0, 0.25, 1] // stars popping, slow returns
const SNAP = [0.8, 0, 0.2, 1] // a part travelling from one slot to another
const SOFT = [0.2, 0, 0, 1] // a latch springing open
const IN = [1, 0, 0.8, 1] // a latch slamming shut
const SPRING = [
  [0.17, 0.17, 0.55, 1],
  [0.35, 0, 0.62, 1],
  [0.31, 0, 0.67, 1],
  [0.31, 0, 0.64, 1],
  [0.3, 0, 0.64, 1],
  [0.24, 0, 0.57, 1],
]
const REACH = [1.448, 0.778, 1.11, 0.95, 1.012, 1]
const GAPS = [13, 16, 16, 15, 15, 16]
/** The baked spring behind jolt, impact and the settles: overshoot to 1.448 of the travel, swings halving, 91 frames to rest. */
function spring(to, start = 0, pace = 1, from = [0, 0]) {
  let t = start
  const keys = [[t, from, SPRING[0]]]
  REACH.forEach((k, i) => {
    t += Math.round(GAPS[i] * pace)
    keys.push([t, [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], SPRING[i + 1] ?? 0])
  })
  return keys
}
function springTurn(to, start = 0, pace = 1, from = 0) {
  return spring([to, 0], start, pace, [from, 0]).map(([t, v, e]) => [t, v[0], e])
}
/** Badges and hearts: rises tilting 9 degrees, slams through rest, rebounds twice. */
const hop = {
  r: [[0, 0, [0.44, 0, 0.42, 1]], [36, 9, [0.42, 0, 0.44, 1]], [54, -4, [0.59, 0, 0.66, 1]], [72, 2, [0.37, 0, 0.51, 1]], [94, 0]],
  p: [[0, [0, 0], [0.64, 0, 0.47, 1]], [36, [7, -24.25], [0.59, 0, 0.52, 1]], [54, [-7.25, 23.25], [0.24, 0, 0.16, 1]], [88, [0, 0]]],
}
/** Coins and tokens: springs up and right to a raised spot, holds, then drops back through rest and springs home. */
const bounce = {
  p: [
    [0, [0, 0], EASY], [11, [11.24, -14.24], EASY], [24, [6.02, -7.63], EASY], [37, [8.6, -10.9], EASY], [49, [7.35, -9.32], EASY],
    [62, [7.87, -9.97], EASY], [79, [7.19, -8.98], EASY], [93, [-3.48, 4.4], EASY], [110, [1.74, -2.21], EASY], [126, [-0.84, 1.06], EASY],
    [142, [0.41, -0.52], EASY], [158, [-0.11, 0.13], EASY], [175, [0, 0]],
  ],
  s: [[0, [100, 100], [0.47, 0, 0.33, 1]], [11, [103, 103], [0.45, 0, 0.69, 1]], [31, [100, 100]]],
}
/** Bells and hands: rocks back 20 degrees, taps twice and settles, sliding 12px on the second beat. */
const wiggle = {
  r: [[0, 0, EASY], [46, 20, EASY], [71, 11, EASY], [100, 19, EASY], [124, -3, EASY], [148, 5, EASY], [177, 0]],
  p: [[46, [0, 0], [0.2, 0, 0, 1]], [71, [11.8, 0], [0.2, 0, 0.67, 1]], [100, [0, 0]]],
}
/** Cards and warnings: kicked along v with the spring, holds, eases home. */
const jolt = (v = [-7.86, 13.25]) => ({ p: [...spring(v, 2), [98, v, [0.65, 0, 0.35, 1]], [141, [0, 0]]] })
/** A body under a lid: takes the hit on frame 24, springs, holds, eases back as the lid lifts. */
const impact = (v = [8.7, 15.3]) => ({ p: [...spring(v, 24, 0.92), [119, v, POP], [176, [0, 0]]] })
/** A lid or cap: slams along v on an ease in, sits, pops back sharp at the end. */
const latch = (v = [11.5, 21.3]) => ({ p: [[0, [0, 0], IN], [30, v, 0], [146, v, SOFT], [176, [0, 0]]] })
/** Faces and mascots: dips and rocks a few degrees, never quite still. */
const wobble = {
  r: [[0, 0, [0.73, 0, 0.46, 1]], [28, -3.04, [0.59, 0, 0.66, 0.86]], [54, 2.03, [0.36, -0.33, 0.67, 1.01]], [77, 0, [0.52, -0.02, 0.66, 1]], [95, 2.02, [0.47, 0, 0.11, 1]], [128, -1.1, [0.58, 0, 0.56, 1]], [168, 0]],
  p: [[0, [0, 0], [0.62, 0, 0.31, 1]], [35, [0, 17.5], [0.33, 0, 0.85, 0.63]], [84, [0, -0.15], [0.57, 0.91, 0.57, 1]], [108, [0, -13.9], [0.33, 0, 0.4, 1]], [168, [0, 0]]],
}
/** Things that fly: a lazy figure of eight with a slow bank, x and y on their own beats. */
const drift = [
  { r: [[0, 0, [0.6, 0, 0.58, 1]], [48, 3.12, [0.68, 0, 0.44, 0.37]], [110, 6.97, [0.34, 0, 0.3, 1]], [156, 0]] },
  { p: [[0, [0, 0], EASY], [44, [28.5, 0], [0.33, 0, 0.68, 0.75]], [76, [-28.09, 0], [0.33, 2.85, 0.72, 2.83]], [106, [-33, 0], [0.34, 0.26, 0.64, 0.71]], [135, [7.64, 0], [0.27, -1.41, 0.48, 1]], [170, [0, 0]]] },
  { p: [[0, [0, 0], EASY], [34, [0, -20.07], EASY], [82, [0, -7.42], EASY], [122, [0, -25.55], [0.33, 0, 0.43, 1]], [167, [0, 0]]] },
]
/** Keys and tools: turns home sharp, then a slow 17 degree twist out and back, floating 13px. */
const twist = {
  r: [[0, -7, [0.17, 0, 0, 1]], [30, 0, SNAP], [90, -17.27, [0.8, 0, 0, 1]], [150, 0, SNAP], [180, -7]],
  p: [[0, [0, 0], EASY], [90, [8, -10], EASY], [180, [0, 0]]],
}
/** Pupils: a glance up left, a dart down right, home. */
const look = {
  p: [[0, [0, 0], [0.46, 0, 0, 1], [[0, 0], [3.5, 2.62]]], [42, [-4.5, -9], [0.49, 0, 0, 1], [[2.69, 1.44], [0, 0]]], [82, [3, 3], [0.58, 0, 0.18, 1]], [123, [0, 0]]],
}
/** Idle: 10px down and up over 3 seconds; neighbours sit 20 frames apart. */
const float = { p: [[0, [0, 0], EASY], [90, [0, 10], EASY], [180, [0, 0]]], loop: 180 }
/** Toggles and tiles: one part to another slot over 60 frames on SNAP, holds, comes home. */
const slide = (to, start, hold = 60, len = 60) => ({
  p: [[start, [0, 0], SNAP], [start + len, to, 0], [start + len + hold, to, SNAP], [start + len * 2 + hold, [0, 0]]],
})
/** Glare: swells out of nothing on a slow start, eases to 80%, shrinks away, drifting up and right. 71 frames. */
const glint = (start, size = 100) => ({
  s: shift ([[0, [0, 0], [1, 0, 0.76, 1]], [30, [size, size], [0.31, 0, 0.23, 1]], [54, [size * 0.8, size * 0.8], [0.17, 0, 0.83, 1]], [71, [0, 0]]], start),
  p: shift ([[0, [0, 0], [0.9, 0, 0.83, 0.83]], [30, [7.5, -4.8]]], start),
})
/** Star: pops to 110 and settles in 30 frames; out reverses it. */
const twinkle = (start, out = false) => ({
  s: shift (out ? [[0, [100, 100], POP], [10, [110, 110], POP], [30, [0, 0]]] : [[0, [0, 0], POP], [10, [110, 110], POP], [30, [100, 100]]], start),
})
/** Sparkle: grows and turns 46 degrees fast, then shrinks back on an ease in, 84 frames. */
const sparkle = (start) => ({
  s: shift ([[0, [0, 0], [0.13, 0, 0, 1]], [42, [100, 100], [1, 0, 0.81, 1]], [84, [0, 0]]], start),
  r: shift([[0, 0, [0.13, 0, 0, 1]], [42, 45.89, [1, 0, 0.81, 1]], [84, 0]], start),
})
// The fun-isometric set: everyday product icons drawn as slabs, each moving on one preset.
// colours are palette slots, so draw(..., palette) or play(..., { palette }) recolours the whole set
const LINE = 5
// the house view: faces turned 18 degrees in their plane and leaned back 36, sides falling down left
const { tilt: FACE, extrude: EXT } = VIEWS.right
// a white sparkle riding a parent, popped by whatever motion it is given
const glow = (parent, p, r, m, extra = {}) => ({
  parent,
  a: p,
  p,
  m,
  ...extra,
  shapes: [{ d: spark(p[0], p[1], r), fill: 'white' }],
})
// grows or shrinks a path of plain x y pairs about a point, for rims and insets
const inset = (d, k, [cx, cy]) =>
  d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => `${+(cx + (+x - cx) * k).toFixed(2)} ${+(cy + (+y - cy) * k).toFixed(2)}`)
const HEART = 'M0 92C-24 74 -132 8 -132 -48C-132 -94 -98 -122 -62 -122C-34 -122 -12 -106 0 -84C12 -106 34 -122 62 -122C98 -122 132 -94 132 -48C132 8 24 74 0 92Z'
const heart = {
  name: 'heart',
  frames: 123,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'heart', p: [250, 262], m: hop, shapes: [] },
    { parent: 'heart', tilt: [-14, 30], shapes: [{ d: HEART, fill: 'hot', depth: 1, edges: [[0, 92]] }, { d: inset(HEART, 0.7, [0, -22]) }] },
    glow('heart', [128, -112], 30, twinkle(0, true), { op: 30 }),
    glow('heart', [128, -112], 30, twinkle(48), { ip: 48 }),
    glow('heart', [-150, 10], 18, twinkle(4, true), { op: 34 }),
    glow('heart', [-150, 10], 18, twinkle(54), { ip: 54 }),
  ],
}
const COIN = (cx, cy) => ellipse(cx, cy, 112, 80)
const coins = {
  name: 'coins',
  frames: 180,
  line: LINE,
  extrude: [-2, 18],
  layers: [
    { p: [252, 352], r: -10, shapes: [{ d: COIN(0, 0), fill: 'gold', depth: 1 }] },
    { p: [246, 318], r: -10, shapes: [{ d: COIN(0, 0), fill: 'gold', depth: 1 }] },
    {
      id: 'coin',
      p: [240, 278],
      r: -10,
      m: bounce,
      shapes: [{ d: COIN(0, 0), fill: 'gold', depth: 1 }, { d: ellipse(0, 0, 86, 58) }, { d: star(0, 2, 40, 0.46, 5, 4), fill: 'ink', line: false }],
    },
    glow('coin', [96, -66], 26, glint(2, 98)),
    glow('coin', [-104, -48], 26, glint(6, 122)),
    glow('coin', [-26, 70], 22, glint(12, 107)),
    glow('coin', [92, -70], 28, glint(65, 125)),
  ],
}
// a bell seen from a little above: dome, flared skirt, and a lip whose front curves down
const BELL = 'M-96 40C-94 -20 -80 -96 0 -98C80 -96 94 -20 96 40C108 46 120 54 122 66Q0 96 -122 66C-120 54 -108 46 -96 40Z'
const LIP = 'M-122 66Q0 96 122 66A9 9 0 0 1 124 84Q0 116 -124 84A9 9 0 0 1 -122 66Z'
const bell = {
  name: 'bell',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { parent: 'bell', a: [0, 80], p: [0, 80], m: { ...wiggle, at: 6, k: 0.8 }, shapes: [{ d: ellipse(0, 112, 24), fill: 'hot', depth: 0.8 }] },
    {
      id: 'bell',
      a: [0, -112],
      p: [250, 136],
      r: -8,
      m: wiggle,
      shapes: [
        { d: ring(0, -116, 22, 9), fill: 'gold', depth: 0.6 },
        { d: BELL, fill: 'gold', depth: 1 },
        { d: LIP, fill: 'gold', depth: 1 },
      ],
    },
  ],
}
const BOW = 'M0 -80C-18 -126 -86 -136 -76 -98C-70 -80 -30 -80 0 -80ZM0 -80C18 -126 86 -136 76 -98C70 -80 30 -80 0 -80Z'
const gift = {
  name: 'gift',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'box', p: [250, 306], m: impact([3, 12]), shapes: [] },
    {
      id: 'crate',
      parent: 'box',
      tilt: FACE,
      // the ribbon carries its own depth, so it wraps down the side
      shapes: [{ d: rect(-112, -40, 224, 136, 16), fill: 'tint', depth: 1 }, { d: rect(-22, -40, 44, 136), fill: 'gold', depth: 1 }],
    },
    {
      parent: 'crate',
      p: [0, -44],
      m: latch([0, 44]),
      shapes: [
        { d: BOW, fill: 'gold', depth: 0.5 },
        { d: rect(-130, -80, 260, 52, 16), fill: 'tint', depth: 0.8 },
        { d: rect(-24, -80, 48, 52), fill: 'gold', depth: 0.8 },
        { d: pill(-20, -96, 40, 30), fill: 'gold', depth: 0.5 },
      ],
    },
    // they swell as the lid lifts and finish after the seam, so at wraps them round the loop
    glow('box', [-128, -128], 24, { ...glint(0, 110), at: 140 }),
    glow('box', [122, -146], 30, { ...glint(0, 120), at: 146 }),
  ],
}
// modelled in 3d, x forward, y to starboard, z up, so the folds keep true proportions; the near wing droops to show its face
const fly = view(50, 30)
const [NOSE, TAIL, KEEL, FAR, NEAR] = [fly([172, 0, 0]), fly([-128, 0, 0]), fly([-104, 0, -112]), fly([-144, 116, 20]), fly([-144, -116, -44])]
// pivot on the middle of its bounds so drift turns it in place
const MID = [(Math.min(FAR[0], KEEL[0], NEAR[0]) + NOSE[0]) / 2, (NOSE[1] + Math.max(NEAR[1], KEEL[1])) / 2]
const plane = {
  name: 'plane',
  frames: 180,
  line: LINE,
  extrude: [-4, 13],
  layers: [
    {
      a: MID,
      p: [256, 250],
      m: drift,
      shapes: [
        { d: poly([NOSE, FAR, TAIL], 3), fill: 'paper', side: 'white', depth: 1 },
        { d: poly([NOSE, TAIL, KEEL], 3), fill: 'grey', side: 'white', depth: 1 },
        { d: poly([NOSE, TAIL, NEAR], 3), fill: 'paper', side: 'white', depth: 1 },
      ],
    },
  ],
}
const search = {
  name: 'search',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'lens', p: [222, 226], m: twist, shapes: [] },
    {
      parent: 'lens',
      tilt: [-20, 28],
      shapes: [
        { d: poly([[54, 90], [90, 54], [178, 142], [142, 178]], [0, 0, 24, 24]), fill: 'hot', depth: 1 },
        { d: poly([[48, 93], [93, 48], [113, 68], [68, 113]], 6), fill: 'grey', depth: 1 },
        { d: ellipse(0, 0, 80), fill: 'white' },
        { d: ring(0, 0, 104, 78), fill: 'main', depth: 1 },
        { d: arc(0, 0, 56, 200, 255) },
      ],
    },
    glow('lens', [30, -26], 22, sparkle(20)),
    glow('lens', [-32, 30], 14, sparkle(96)),
  ],
}
const BUBBLE = poly([[-132, -96], [132, -96], [132, 74], [-36, 74], [-96, 120], [-80, 74], [-132, 74]], [30, 30, 30, 4, 6, 4, 30])
const BOT = [-16, 30]
// it rocks on the bubble's bottom edge, placed so the face sits where it always did
const ROCK = onFace(BOT, [0, 74])
const chat = {
  name: 'chat',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'bot', a: ROCK, p: [252 + ROCK[0], 216 + ROCK[1]], m: wobble, shapes: [] },
    {
      id: 'face',
      parent: 'bot',
      tilt: BOT,
      shapes: [
        { d: pill(-8, -150, 16, 60), fill: 'grey', depth: 0.5 },
        { d: ellipse(0, -152, 20), fill: 'gold', depth: 0.6 },
        { d: BUBBLE, fill: 'main', depth: 1 },
        { d: rect(-104, -70, 208, 118, 26), fill: 'tint' },
        { d: arc(0, 4, 30, 25, 155) },
      ],
    },
    { id: 'eyeL', parent: 'face', shapes: [{ d: ellipse(-46, -20, 26, 30), fill: 'white' }] },
    { id: 'eyeR', parent: 'face', shapes: [{ d: ellipse(46, -20, 26, 30), fill: 'white' }] },
    { parent: 'face', clip: 'eyeL', m: { ...look, k: 1.6 }, shapes: [{ d: ellipse(-40, -14, 15), fill: 'ink', line: false }] },
    { parent: 'face', clip: 'eyeR', m: { ...look, k: 1.6 }, shapes: [{ d: ellipse(52, -14, 15), fill: 'ink', line: false }] },
    glow('bot', [150, -118], 26, sparkle(16)),
    glow('bot', [-156, -60], 16, sparkle(92)),
  ],
}
// the flag springs up when the post comes, the letter slides out of the door, both home before the loop
const BOX = FACE
const mailbox = {
  name: 'mailbox',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'mail', a: [0, 150], p: [250, 392], m: jolt([-4, 10]), shapes: [] },
    { parent: 'mail', tilt: BOX, shapes: [{ d: rect(-18, 40, 36, 150, 6), fill: 'grey', depth: 0.8 }] },
    {
      parent: 'box',
      a: [70, 0],
      p: [70, 0],
      m: slide([56, 0], 24, 72, 40),
      shapes: [{ d: rect(30, -40, 96, 62, 6), fill: 'white', depth: 0.25 }, { d: line([44, -24], [78, -6], [112, -24]) }],
    },
    {
      id: 'box',
      parent: 'mail',
      tilt: BOX,
      shapes: [
        { d: poly([[-136, -96], [136, -96], [136, 56], [-136, 56]], [72, 72, 10, 10]), fill: 'deep', depth: 1 },
        { d: poly([[96, -96], [136, -96], [136, 56], [96, 56]], [0, 72, 10, 0]), fill: 'main', depth: 1 },
      ],
    },
    {
      parent: 'box',
      a: [-60, -10],
      p: [-60, -10],
      r: 84,
      m: { r: [...springTurn(-84, 18), [128, -84, SNAP], [168, 0]] },
      shapes: [{ d: rect(-68, -130, 16, 124, 4), fill: 'grey', depth: 0.5 }, { d: rect(-68, -130, 70, 44, 6), fill: 'hot', depth: 0.5 }],
    },
  ],
}
// one plane leaned back like the calendar, rim in the silhouette, so the side reads as thickness and not a shadow
const CUP = 'M-100 -134L100 -134L100 -108L84 -108C84 -10 48 30 0 34C-48 30 -84 -10 -84 -108L-100 -108Z'
const trophy = {
  name: 'trophy',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'cup', p: [250, 266], m: hop, shapes: [] },
    {
      parent: 'cup',
      tilt: FACE,
      shapes: [
        ...[-1, 1].map((side) => ({ d: ring(side * 88, -60, 44, 24), fill: 'gold', depth: 0.6 })),
        { d: CUP, fill: 'gold', depth: 1 },
        { d: line([-84, -108], [84, -108]) },
        { d: star(0, -46, 32, 0.46, 5, 4), fill: 'white' },
        { d: rect(-16, 30, 32, 38), fill: 'gold', depth: 1 },
        { d: rect(-76, 64, 152, 56, 12), fill: 'deep', depth: 1 },
        { d: rect(-42, 81, 84, 22, 6), fill: 'white' },
      ],
    },
    glow('cup', [138, -132], 30, twinkle(0, true), { op: 30 }),
    glow('cup', [138, -132], 30, twinkle(54), { ip: 54 }),
    glow('cup', [-150, 20], 18, twinkle(6, true), { op: 36 }),
    glow('cup', [-150, 20], 18, twinkle(62), { ip: 62 }),
  ],
}
const CLOUD = 'M-112 64A54 54 0 0 1 -116 -38A72 72 0 0 1 20 -76A64 64 0 0 1 124 -18A44 44 0 0 1 112 64Z'
const cloud = {
  name: 'cloud',
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: 'sky', p: [250, 270], m: float, shapes: [] },
    { parent: 'sky', tilt: FACE, shapes: [{ d: CLOUD, fill: 'white', depth: 1 }] },
    {
      parent: 'sky',
      tilt: FACE,
      m: slide([0, -40], 30, 50, 50),
      shapes: [{ d: poly([[0, -66], [52, -10], [22, -10], [22, 50], [-22, 50], [-22, -10], [-52, -10]], 6), fill: 'ok', depth: 0.8 }],
    },
  ],
}

// ---------- 以下为本库编写的组件层 ----------

const STICKERS = {
  trophy: { icon: trophy, label: "奖杯", heading: "第一个里程碑", desc: "完成了首个项目，这枚奖杯归你。", action: "查看成就" },
  coins: { icon: coins, label: "金币", heading: "积分到账", desc: "本次任务的奖励已经存进钱包。", action: "查看明细" },
  gift: { icon: gift, label: "礼物盒", heading: "有一份礼物", desc: "连续使用满一周，拆开看看。", action: "拆开礼物" },
  heart: { icon: heart, label: "爱心", heading: "还没有收藏", desc: "点亮爱心的内容会收在这里。", action: "去逛逛" },
  bell: { icon: bell, label: "铃铛", heading: "暂时没有通知", desc: "有新动态时我们会轻轻提醒你。", action: "提醒设置" },
  mailbox: { icon: mailbox, label: "信箱", heading: "收件箱清空了", desc: "新消息到达时会出现在这里。", action: "写一封信" },
  search: { icon: search, label: "放大镜", heading: "没有找到结果", desc: "换个关键词，或放宽筛选条件。", action: "清除筛选" },
  cloud: { icon: cloud, label: "云朵", heading: "还没有文件", desc: "把文件拖进来，或点按钮上传。", action: "上传文件" },
  plane: { icon: plane, label: "纸飞机", heading: "已经发出去了", desc: "对方收到后会在这里回复你。", action: "再发一条" },
  chat: { icon: chat, label: "聊天机器人", heading: "开始第一段对话", desc: "问点什么，它在这儿等着。", action: "新建对话" },
};

const STYLES = `
:host {
  display: block;
  min-width: 0;
  --is-surface: var(--dp-surface, #fffdf9);
  --is-tile: var(--dp-surface-subtle, #f6f1ea);
  --is-ink: var(--dp-ink, #1d1a17);
  --is-muted: var(--dp-muted, #756c63);
  --is-accent: var(--dp-accent, #2b50e0);
  --is-line: var(--dp-line, rgba(60, 40, 20, 0.12));
  --is-radius: var(--dp-radius, 20px);
  --is-ease: cubic-bezier(0.22, 1, 0.36, 1);
  font-family: var(--dp-font, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif);
  color: var(--is-ink);
}
/* 深色下卡片变暗，画框仍保持纸色：黑色描边要落在浅底上才读得出 */
:host([theme="dark"]) {
  --is-surface: var(--dp-surface, #1e1b19);
  --is-tile: #efe8de;
  --is-ink: var(--dp-ink, #f5f0ea);
  --is-muted: var(--dp-muted, #aea398);
  --is-accent: var(--dp-accent, #8ea2ff);
  --is-line: var(--dp-line, rgba(255, 240, 225, 0.13));
}
*, *::before, *::after { box-sizing: border-box; }
.card {
  display: flex; flex-direction: column; align-items: center; text-align: center;
  padding: 14px 14px 22px;
  background: var(--is-surface);
  border: 1px solid var(--is-line);
  border-radius: var(--is-radius);
}
.art {
  display: block; width: 100%; aspect-ratio: 1; max-width: 260px;
  padding: 4%; margin: 0;
  border: 0; border-radius: calc(var(--is-radius) * 0.75);
  background: var(--is-tile);
  cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: transform 180ms var(--is-ease);
}
canvas { display: block; width: 100%; height: 100%; }
.art:active { transform: scale(0.96); }
button:focus-visible { outline: 2px solid var(--is-accent); outline-offset: 3px; }
h3 { margin: 16px 0 0; font-size: 17px; font-weight: 650; letter-spacing: -0.01em; }
p { margin: 6px 0 0; font-size: 13px; line-height: 1.6; color: var(--is-muted); max-width: 26em; }
.cta {
  margin-top: 16px; min-height: 36px; padding: 0 18px;
  font: inherit; font-size: 13px; font-weight: 600;
  color: var(--is-surface); background: var(--is-ink);
  border: 0; border-radius: 999px; cursor: pointer;
  transition: transform 180ms var(--is-ease), opacity 180ms var(--is-ease);
}
.cta:active { transform: scale(0.97); }
:host([variant="bare"]) .card { padding: 0; background: none; border: 0; }
:host([variant="bare"]) :is(h3, p, .cta) { display: none; }
:host([variant="bare"]) .art { border: 1px solid var(--is-line); padding: 2%; }
:host([locked]) canvas { filter: grayscale(1); opacity: 0.32; }
@media (hover: hover) and (pointer: fine) {
  .art:hover { transform: translateY(-3px); }
  .art:active:hover { transform: scale(0.96); }
  .cta:hover { opacity: 0.86; }
}
@media (prefers-reduced-motion: reduce) {
  .art, .cta { transition: none; }
  .art { transform: none !important; }
}
:host([reduced-motion]) :is(.art, .cta) { transition: none; transform: none; }
`;

// 全页共用一个时钟：同屏多枚贴纸节拍一致，离屏与静帧不重画
const live = new Set();
let raf = 0;
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
function tick(now) {
  for (const el of live) el._draw(now);
  raf = live.size ? requestAnimationFrame(tick) : 0;
}

export class DpIsometricSticker extends HTMLElement {
  static observedAttributes = ["name", "variant", "palette", "heading", "desc", "action", "size", "play", "locked", "theme", "reduced-motion"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>
      <div class="card" part="surface">
        <button class="art" type="button" part="art"><canvas aria-hidden="true"></canvas></button>
        <h3></h3><p></p>
        <button class="cta" type="button" part="action"></button>
      </div>`;
    const $ = (s) => this.shadowRoot.querySelector(s);
    this._art = $(".art");
    this._canvas = $("canvas");
    this._head = $("h3");
    this._desc = $("p");
    this._cta = $(".cta");
    this._shown = true;
    this._start = null;
    this._key = "";
    this._art.addEventListener("click", () => {
      this.replay();
      this.dispatchEvent(new CustomEvent("dp-replay", { bubbles: true, composed: true, detail: { name: this.name } }));
    });
    this._cta.addEventListener("click", () =>
      this.dispatchEvent(new CustomEvent("dp-action", { bubbles: true, composed: true, detail: { name: this.name } })));
    this._onMotion = () => { this._key = ""; };
  }

  get name() {
    const n = this.getAttribute("name");
    return Object.hasOwn(STICKERS, n) ? n : "trophy";
  }

  connectedCallback() {
    this._sync();
    this._io = new IntersectionObserver((list) => { this._shown = list.at(-1).isIntersecting; });
    this._io.observe(this);
    motionQuery.addEventListener("change", this._onMotion);
    this.replay();
    live.add(this);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  disconnectedCallback() {
    live.delete(this);
    this._io?.disconnect();
    motionQuery.removeEventListener("change", this._onMotion);
  }

  attributeChangedCallback(attr, before, after) {
    if (before === after) return;
    this._sync();
    if (attr === "name" || (attr === "locked" && after === null)) this.replay();
  }

  /** 重播入场弹跳，并让循环从第 0 帧开始。 */
  replay() {
    this._start = null;
    this._key = "";
  }

  _sync() {
    const item = STICKERS[this.name];
    const locked = this.hasAttribute("locked");
    this._head.textContent = this.getAttribute("heading") ?? item.heading;
    this._desc.textContent = this.getAttribute("desc") ?? item.desc;
    this._cta.textContent = this.getAttribute("action") ?? item.action;
    this._cta.hidden = !this._cta.textContent;
    this._art.setAttribute("aria-label", `${item.label}贴纸${locked ? "（未解锁）" : ""}，点按重播`);
    const size = Number(this.getAttribute("size"));
    this._art.style.maxWidth = size > 0 ? `${size}px` : "";
    this._key = "";
    this._palette = null;
  }

  _resolvePalette() {
    const name = this.getAttribute("palette") || "riso";
    if (name !== "accent") return Object.hasOwn(PALETTES, name) ? PALETTES[name] : RISO;
    // accent：主体色跟随宿主的 --dp-accent，浅色部位取它与白的混合
    const accent = getComputedStyle(this).getPropertyValue("--is-accent").trim();
    return { ...RISO, main: accent, tint: `color-mix(in oklab, ${accent} 20%, white)`, deep: `color-mix(in oklab, ${accent} 72%, black)` };
  }

  _draw(now) {
    if (!this._shown) return;
    const icon = STICKERS[this.name].icon;
    const still = motionQuery.matches || this.hasAttribute("reduced-motion") || this.hasAttribute("locked");
    this._start ??= now;
    const t = (now - this._start) / 1000;
    const rest = icon.still ?? 0;
    const once = this.getAttribute("play") === "once" && t * 60 >= icon.frames;
    const frame = still || once ? rest : t * 60;
    const enter = still ? 1 : Math.min(1, t);
    const css = this._canvas.clientWidth;
    if (!css) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    const sc = scene(icon, frame);
    const key = enter < 1 ? "" : `${css}|${dpr}|${fingerprint(sc)}`;
    if (key && key === this._key) return;
    this._key = key;
    const px = Math.round(css * dpr);
    const cv = this._canvas;
    if (cv.width !== px || cv.height !== px) cv.width = cv.height = px;
    const ctx = cv.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    // 入场：从 0.2 倍、逆时针 90° 弹到位，过冲约 14%
    const b = popBounce(enter);
    if (b <= 0) return;
    ctx.globalAlpha = Math.min(1, b);
    ctx.translate(px / 2, px / 2);
    ctx.rotate((-90 * (1 - b) * Math.PI) / 180);
    ctx.scale(0.2 + 0.8 * b, 0.2 + 0.8 * b);
    ctx.translate(-px / 2, -px / 2);
    ctx.scale(px / (icon.size ?? 500), px / (icon.size ?? 500));
    this._palette ??= this._resolvePalette();
    render(ctx, icon, sc, this._palette);
  }
}

if (!customElements.get("dp-isometric-sticker")) {
  customElements.define("dp-isometric-sticker", DpIsometricSticker);
}
