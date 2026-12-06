// dp-liquid-glass.js — 零依赖原生自定义折射玻璃组件
// 保留原标本 glass.js 的离屏圆角矩形 SDF 位移图、SVG feDisplacementMap 真光学折射、
// 双通道红青色散与 Aave 逐帧刷新 filter id 方案（防 Safari 冻结第一帧）。
// 真实场景留在默认插槽可交互，组件自动维护一份轻 DOM 克隆投射进滤镜层，确保宿主样式完整同步。
//
// 属性：
//   shape:          "lens" | "pill" | "card"   （默认 lens：圆形镜片；pill：药丸镜条；card：圆角镜片）
//   theme:          "light" | "dark"           （默认 light）
//   depth:          折射强度 0-120             （默认 60）
//   size:           玻璃基准尺寸 56-150（px）  （默认 100）
//   curve:          斜面曲率 0.3-3             （默认 2）
//   chroma:         红青色散 0-0.25            （默认 0）
//   blur:           附加模糊 0-5               （默认 0）
//   splay:          边缘过渡宽 2-40            （默认 2）
//   feather:        内侧羽化宽 0-40            （默认 24）
//   glint:          高光强度 0-150             （默认 25）
//   reduced-motion: 减弱动效（布尔属性）
//
// 插槽：默认插槽放入待折射的真实场景内容
// 方法：moveTo(x, y, animate)、syncScene()、replay()
// 事件：dp-lens-move（detail: { x, y, width, height, shape }）

const BOOST = 0.8;
const PAD = 20;
const SS = 1;
const SPRING_K = 280;
const SPRING_C = 28;
const mapCache = new Map();
let glassUid = 0;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function rubberOver(value) {
  return (value * 26 * 0.55) / (26 + 0.55 * Math.abs(value));
}

function buildLensMap(mw, mh, winW, winH, radius, rim, curve, feather) {
  const key = `${mw}:${mh}:${winW}:${winH}:${radius}:${rim}:${curve}:${feather}`;
  const hit = mapCache.get(key);
  if (hit) return hit;

  const cv = document.createElement("canvas");
  cv.width = mw;
  cv.height = mh;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(mw, mh);
  const px = img.data;

  const hx = winW / 2;
  const hy = winH / 2;
  const r = Math.min(radius, hx, hy);
  const sdf = (x, y) => {
    const qx = Math.abs(x - mw / 2) - (hx - r);
    const qy = Math.abs(y - mh / 2) - (hy - r);
    const ox = Math.max(qx, 0);
    const oy = Math.max(qy, 0);
    return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
  };

  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      const s = sdf(cx, cy);
      const gx = sdf(cx + 1, cy) - sdf(cx - 1, cy);
      const gy = sdf(cx, cy + 1) - sdf(cx, cy - 1);
      const len = Math.hypot(gx, gy) || 1;
      const nx = gx / len;
      const ny = gy / len;
      const span = s < 0 ? rim + feather : rim;
      let amt = Math.max(0, 1 - Math.abs(s) / Math.max(0.001, span));
      amt = amt * amt * amt * (amt * (amt * 6 - 15) + 10);
      amt = Math.pow(amt, curve);
      const i = (y * mw + x) * 4;
      px[i] = clamp255(Math.round(127.5 - nx * amt * 127 * BOOST));
      px[i + 1] = clamp255(Math.round(127.5 - ny * amt * 127 * BOOST));
      px[i + 2] = 128;
      px[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL("image/png");
  if (mapCache.size > 240) mapCache.delete(mapCache.keys().next().value);
  mapCache.set(key, url);
  return url;
}

const STYLE = `
:host {
  display: block;
  width: min(380px, calc(100vw - 40px));
  height: 320px;
  --_radius-card: var(--lg-radius, var(--dp-radius, 20px));
  --_ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  /* 浅色主题 */
  --_card-bg: var(--dp-surface, #ffffff);
  --_card-line: var(--dp-line, rgba(23, 24, 26, 0.10));
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(23, 24, 26, 0.12)),
    0 1px 1px rgba(23, 24, 26, 0.04),
    0 6px 16px -6px rgba(23, 24, 26, 0.10),
    0 20px 44px -18px rgba(23, 24, 26, 0.14);
  --_lens-shadow:
    0 0 0 0.5px rgba(23, 24, 26, 0.11),
    0 2px 5px rgba(23, 24, 26, 0.07),
    0 14px 28px -8px rgba(23, 24, 26, 0.28);
  --_lens-hover-shadow:
    0 0 0 0.5px rgba(23, 24, 26, 0.14),
    0 3px 7px rgba(23, 24, 26, 0.09),
    0 18px 34px -8px rgba(23, 24, 26, 0.32);
  --_lens-grab-shadow:
    0 0 0 0.5px rgba(23, 24, 26, 0.16),
    0 4px 10px rgba(23, 24, 26, 0.10),
    0 24px 42px -10px rgba(23, 24, 26, 0.38);
  --_glint-shadow:
    inset 1.5px 1.5px 4px rgba(255, 255, 255, 0.72),
    inset -2px -2px 5px rgba(0, 0, 0, 0.22);
  --_glint-sheen: linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, transparent 48%, rgba(255, 255, 255, 0.06) 100%);
  --_focus: var(--dp-accent, #2558e8);
}

:host([theme="dark"]) {
  --_card-bg: var(--dp-surface, #1c1d21);
  --_card-line: var(--dp-line, rgba(255, 255, 255, 0.12));
  --_card-shadow:
    0 0 0 0.5px var(--dp-line, rgba(255, 255, 255, 0.12)),
    0 1px 2px rgba(0, 0, 0, 0.34),
    0 10px 24px -8px rgba(0, 0, 0, 0.48),
    0 24px 48px -18px rgba(0, 0, 0, 0.58);
  --_lens-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.28),
    0 4px 10px rgba(0, 0, 0, 0.36),
    0 18px 34px -8px rgba(0, 0, 0, 0.58);
  --_lens-hover-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.36),
    0 6px 14px rgba(0, 0, 0, 0.42),
    0 22px 40px -8px rgba(0, 0, 0, 0.64);
  --_lens-grab-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.42),
    0 8px 18px rgba(0, 0, 0, 0.48),
    0 28px 48px -10px rgba(0, 0, 0, 0.72);
  --_glint-shadow:
    inset 1.5px 1.5px 5px rgba(255, 255, 255, 0.54),
    inset -1.5px -1.5px 5px rgba(130, 170, 255, 0.18);
  --_glint-sheen: linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 50%, rgba(140, 180, 255, 0.08) 100%);
  --_focus: var(--dp-accent, #5b8cff);
}

* { box-sizing: border-box; }

.canvas {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: var(--_radius-card);
  border: 0.5px solid var(--_card-line);
  background: var(--_card-bg);
  box-shadow: var(--_card-shadow);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
}

.scene {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.lens {
  position: absolute;
  top: 0;
  left: 0;
  overflow: hidden;
  isolation: isolate;
  cursor: grab;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
  box-shadow: var(--_lens-shadow);
  transition: box-shadow 180ms var(--_ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .lens:hover {
    box-shadow: var(--_lens-hover-shadow);
  }
}

.lens.grabbing {
  cursor: grabbing;
  box-shadow: var(--_lens-grab-shadow);
}

.lens:focus-visible {
  outline: 2px solid var(--_focus);
  outline-offset: 3px;
}

.lens-clip {
  position: absolute;
  inset: 0;
}

.lens-blur {
  position: absolute;
  inset: 0;
  will-change: filter;
}

.lens-refraction {
  position: absolute;
  transform: none;
  pointer-events: none;
  will-change: filter;
}

.refraction-scene {
  position: absolute;
  top: 0;
  left: 0;
  transform: none;
  pointer-events: none;
}

.lens-tint {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  mix-blend-mode: multiply;
}

.lens-glint {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: var(--_glint-sheen);
  box-shadow: var(--_glint-shadow);
}

.filter-housing {
  position: absolute;
  width: 0;
  height: 0;
  pointer-events: none;
}

:host([reduced-motion]) .lens {
  transition: none !important;
}
@media (prefers-reduced-motion: reduce) {
  .lens {
    transition: none !important;
  }
}
`;

export class DpLiquidGlass extends HTMLElement {
  static observedAttributes = [
    "shape",
    "theme",
    "depth",
    "size",
    "curve",
    "chroma",
    "blur",
    "splay",
    "feather",
    "glint",
    "reduced-motion",
  ];

  constructor() {
    super();
    this._uid = ++glassUid;
    this._version = 0;
    this._curLeft = 140;
    this._curTop = 90;
    this._vx = 0;
    this._vy = 0;
    this._lensW = 100;
    this._lensH = 100;
    this._radius = 50;
    this._mapW = (100 + 2 * PAD) * SS;
    this._mapH = (100 + 2 * PAD) * SS;
    this._needsPaint = true;
    this._paintRaf = 0;
    this._springRaf = 0;
    this._glideRaf = 0;
    this._springTarget = null;
    this._lastSpringT = 0;
    this._drag = null;
    this._cloneHost = null;
    this._syncQueued = false;
    this._reducedMQ = matchMedia("(prefers-reduced-motion: reduce)");

    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="canvas" part="canvas">
        <div class="scene" part="scene"><slot></slot></div>
        <div
          class="lens"
          part="lens"
          tabindex="0"
          role="group"
          aria-roledescription="可拖动的折射透镜"
          aria-label="折射玻璃透镜。拖动移动，或用方向键微调位置"
        >
          <div class="lens-clip" part="clip">
            <div class="lens-blur">
              <div class="lens-refraction">
                <div class="refraction-scene"><slot name="refraction"></slot></div>
              </div>
            </div>
            <div class="lens-tint" part="tint"></div>
            <div class="lens-glint" part="glint"></div>
          </div>
        </div>
        <svg class="filter-housing" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="0" height="0" aria-hidden="true"></svg>
      </div>
    `;

    this._canvasEl = root.querySelector(".canvas");
    this._defaultSlot = root.querySelector(".scene slot");
    this._lensEl = root.querySelector(".lens");
    this._lensClipEl = root.querySelector(".lens-clip");
    this._blurWrapEl = root.querySelector(".lens-blur");
    this._refractionEl = root.querySelector(".lens-refraction");
    this._cloneWrapEl = root.querySelector(".refraction-scene");
    this._tintEl = root.querySelector(".lens-tint");
    this._glintEl = root.querySelector(".lens-glint");
    this._housingEl = root.querySelector(".filter-housing");

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onKeydown = this._onKeydown.bind(this);
    this._onSlotChange = this._onSlotChange.bind(this);
    this._onResize = this._onResize.bind(this);
    this._flushPaint = this._flushPaint.bind(this);
    this._stepSpring = this._stepSpring.bind(this);
  }

  get _isReduced() {
    return this._reducedMQ.matches || this.hasAttribute("reduced-motion");
  }

  _num(attr, fallback, min, max) {
    const raw = parseFloat(this.getAttribute(attr));
    const v = Number.isFinite(raw) ? raw : fallback;
    return clamp(v, min, max);
  }

  _params() {
    return {
      shape: this.getAttribute("shape") || "lens",
      depth: this._num("depth", 60, 0, 120),
      size: this._num("size", 100, 56, 150),
      curve: this._num("curve", 2, 0.3, 3),
      chroma: this._num("chroma", 0, 0, 0.25),
      blur: this._num("blur", 0, 0, 5),
      splay: this._num("splay", 2, 2, 40),
      feather: this._num("feather", 24, 0, 40),
      glint: this._num("glint", 25, 0, 150),
    };
  }

  connectedCallback() {
    this._defaultSlot.addEventListener("slotchange", this._onSlotChange);
    this._lensEl.addEventListener("pointerdown", this._onPointerDown);
    this._lensEl.addEventListener("pointermove", this._onPointerMove);
    this._lensEl.addEventListener("pointerup", this._onPointerUp);
    this._lensEl.addEventListener("pointercancel", this._onPointerUp);
    this._lensEl.addEventListener("lostpointercapture", this._onPointerUp);
    this._lensEl.addEventListener("keydown", this._onKeydown);

    this._ro = new ResizeObserver(this._onResize);
    this._ro.observe(this._canvasEl);

    this._mo = new MutationObserver((records) => {
      const relevant = records.some((r) => {
        if (r.target === this) {
          if (r.type !== "childList") return false;
          const changed = [...r.addedNodes, ...r.removedNodes];
          return changed.some((n) => n !== this._cloneHost);
        }
        return !(r.target instanceof Element && r.target.closest?.("[data-dp-refraction-clone]"));
      });
      if (relevant) this._queueSyncScene();
    });
    this._mo.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });

    this._updateGeometry(false);
    this.syncScene();
    this._fitClone();
    this._schedulePaint();
  }

  disconnectedCallback() {
    this._stopMotion();
    cancelAnimationFrame(this._paintRaf);
    this._paintRaf = 0;
    this._defaultSlot.removeEventListener("slotchange", this._onSlotChange);
    this._lensEl.removeEventListener("pointerdown", this._onPointerDown);
    this._lensEl.removeEventListener("pointermove", this._onPointerMove);
    this._lensEl.removeEventListener("pointerup", this._onPointerUp);
    this._lensEl.removeEventListener("pointercancel", this._onPointerUp);
    this._lensEl.removeEventListener("lostpointercapture", this._onPointerUp);
    this._lensEl.removeEventListener("keydown", this._onKeydown);
    this._ro?.disconnect();
    this._mo?.disconnect();
    this._cloneHost?.remove();
    this._cloneHost = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this.isConnected) return;
    if (name === "shape" || name === "size") {
      this._updateGeometry(true);
    } else {
      this._place();
    }
    this._schedulePaint();
  }

  _bounds() {
    const w = this._canvasEl.clientWidth || 380;
    const h = this._canvasEl.clientHeight || 320;
    return { w, h, maxX: Math.max(0, w - this._lensW), maxY: Math.max(0, h - this._lensH) };
  }

  _updateGeometry(preserveCenter) {
    const cx = this._curLeft + this._lensW / 2;
    const cy = this._curTop + this._lensH / 2;
    const { shape, size } = this._params();
    const cw = this._canvasEl.clientWidth || 380;

    if (shape === "pill") {
      this._lensW = Math.min(Math.round(size * 1.68), Math.max(96, cw - 24));
      this._lensH = Math.max(44, Math.round(size * 0.56));
      this._radius = Math.floor(this._lensH / 2);
    } else if (shape === "card") {
      this._lensW = Math.round(size);
      this._lensH = Math.round(size);
      this._radius = Math.round(this._lensW * 0.16);
    } else {
      this._lensW = Math.round(size);
      this._lensH = Math.round(size);
      this._radius = Math.floor(this._lensW / 2);
    }

    this._mapW = (this._lensW + 2 * PAD) * SS;
    this._mapH = (this._lensH + 2 * PAD) * SS;

    const { maxX, maxY } = this._bounds();
    if (preserveCenter) {
      this._curLeft = clamp(cx - this._lensW / 2, 0, maxX);
      this._curTop = clamp(cy - this._lensH / 2, 0, maxY);
    } else {
      this._curLeft = clamp(this._curLeft, 0, maxX);
      this._curTop = clamp(this._curTop, 0, maxY);
    }
    this._place();
  }

  _queueSyncScene() {
    if (this._syncQueued) return;
    this._syncQueued = true;
    requestAnimationFrame(() => {
      this._syncQueued = false;
      if (this.isConnected) this.syncScene();
    });
  }

  _onSlotChange() {
    this._queueSyncScene();
  }

  syncScene() {
    const assigned = this._defaultSlot.assignedNodes({ flatten: true }).filter((n) => {
      return !(n instanceof Element && n.hasAttribute("data-dp-refraction-clone"));
    });
    if (!this._cloneHost) {
      this._cloneHost = document.createElement("div");
      this._cloneHost.setAttribute("slot", "refraction");
      this._cloneHost.setAttribute("data-dp-refraction-clone", "");
      this._cloneHost.setAttribute("aria-hidden", "true");
      this._cloneHost.inert = true;
      this._cloneHost.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;user-select:none;";
      this.appendChild(this._cloneHost);
    }
    const frag = document.createDocumentFragment();
    for (const node of assigned) {
      const copy = node.cloneNode(true);
      if (copy instanceof Element) {
        copy.removeAttribute("id");
        copy.querySelectorAll?.("[id]").forEach((el) => el.removeAttribute("id"));
      }
      frag.appendChild(copy);
    }
    this._cloneHost.replaceChildren(frag);
    this._fitClone();
    this._schedulePaint();
  }

  _fitClone() {
    const w = this._canvasEl.clientWidth;
    const h = this._canvasEl.clientHeight;
    if (!w || !h) return;
    this._cloneWrapEl.style.width = `${w}px`;
    this._cloneWrapEl.style.height = `${h}px`;
    this._place();
  }

  _onResize() {
    this._updateGeometry(true);
    this._fitClone();
    this._schedulePaint();
  }

  _place() {
    const { blur, glint } = this._params();
    this._lensEl.style.left = `${this._curLeft}px`;
    this._lensEl.style.top = `${this._curTop}px`;
    this._lensEl.style.width = `${this._lensW}px`;
    this._lensEl.style.height = `${this._lensH}px`;
    this._lensEl.style.borderRadius = `${this._radius}px`;
    this._lensClipEl.style.clipPath = `inset(0 round ${this._radius}px)`;

    this._refractionEl.style.width = `${this._mapW}px`;
    this._refractionEl.style.height = `${this._mapH}px`;
    this._refractionEl.style.left = `${-PAD}px`;
    this._refractionEl.style.top = `${-PAD}px`;
    this._refractionEl.style.clipPath = `inset(${PAD * SS}px round ${this._radius * SS}px)`;

    this._cloneWrapEl.style.left = `${-(this._curLeft - PAD)}px`;
    this._cloneWrapEl.style.top = `${-(this._curTop - PAD)}px`;

    this._blurWrapEl.style.filter = blur > 0 ? `blur(${blur}px)` : "none";
    this._glintEl.style.opacity = String(Math.min(1, glint / 100));
    this._tintEl.style.opacity = "0";
    this._needsPaint = true;
  }

  _schedulePaint() {
    this._needsPaint = true;
    if (this._paintRaf) return;
    this._paintRaf = requestAnimationFrame(this._flushPaint);
  }

  _flushPaint() {
    this._paintRaf = 0;
    if (!this._needsPaint) return;
    this._needsPaint = false;
    const p = this._params();
    const mapUrl = buildLensMap(
      this._mapW,
      this._mapH,
      this._lensW * SS,
      this._lensH * SS,
      this._radius * SS,
      p.splay * SS,
      p.curve,
      p.feather * SS
    );
    this._applyFilter(mapUrl, p.depth, p.chroma);
  }

  _applyFilter(mapUrl, depth, chroma) {
    const id = `dp-lg-${this._uid}-v${++this._version}`;
    const sc = depth * SS;
    let disp;
    if (chroma > 0) {
      const sR = sc * (1 + chroma);
      const sB = sc * (1 - chroma);
      disp =
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${sR}" xChannelSelector="R" yChannelSelector="G" result="dR"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${sB}" xChannelSelector="R" yChannelSelector="G" result="dGB"/>` +
        `<feColorMatrix in="dR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cR"/>` +
        `<feColorMatrix in="dGB" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cGB"/>` +
        `<feComposite in="cR" in2="cGB" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="disp"/>`;
    } else {
      disp = `<feDisplacementMap in="SourceGraphic" in2="map" scale="${sc}" xChannelSelector="R" yChannelSelector="G" result="disp"/>`;
    }
    this._housingEl.innerHTML =
      `<defs><filter id="${id}" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">` +
      `<feImage href="${mapUrl}" xlink:href="${mapUrl}" x="0" y="0" width="${this._mapW}" height="${this._mapH}" preserveAspectRatio="none" result="map"/>` +
      `${disp}</filter></defs>`;
    this._refractionEl.style.filter = `url(#${id})`;
  }

  _emitMove() {
    this.dispatchEvent(
      new CustomEvent("dp-lens-move", {
        bubbles: true,
        composed: true,
        detail: {
          x: Math.round(this._curLeft),
          y: Math.round(this._curTop),
          width: this._lensW,
          height: this._lensH,
          shape: this.getAttribute("shape") || "lens",
        },
      })
    );
  }

  _stopMotion() {
    cancelAnimationFrame(this._springRaf);
    cancelAnimationFrame(this._glideRaf);
    this._springRaf = 0;
    this._glideRaf = 0;
    this._springTarget = null;
  }

  _setPos(x, y, rawAllowed = false) {
    const { maxX, maxY } = this._bounds();
    if (rawAllowed) {
      this._curLeft = x < 0 ? rubberOver(x) : x > maxX ? maxX + rubberOver(x - maxX) : x;
      this._curTop = y < 0 ? rubberOver(y) : y > maxY ? maxY + rubberOver(y - maxY) : y;
    } else {
      this._curLeft = clamp(x, 0, maxX);
      this._curTop = clamp(y, 0, maxY);
    }
    this._place();
    this._schedulePaint();
  }

  moveTo(x, y, animate = false) {
    this._stopMotion();
    const { maxX, maxY } = this._bounds();
    const tx = clamp(x, 0, maxX);
    const ty = clamp(y, 0, maxY);
    if (!animate || this._isReduced) {
      this._vx = 0;
      this._vy = 0;
      this._setPos(tx, ty, false);
      this._emitMove();
      return;
    }
    this._springTarget = { x: tx, y: ty };
    this._lastSpringT = performance.now();
    this._springRaf = requestAnimationFrame(this._stepSpring);
  }

  _stepSpring(now) {
    if (!this._springTarget) return;
    const dt = Math.min((now - this._lastSpringT) / 1000, 0.025);
    this._lastSpringT = now;
    const { x: tx, y: ty } = this._springTarget;
    this._vx += (-SPRING_K * (this._curLeft - tx) - SPRING_C * this._vx) * dt;
    this._vy += (-SPRING_K * (this._curTop - ty) - SPRING_C * this._vy) * dt;
    this._curLeft += this._vx * dt;
    this._curTop += this._vy * dt;

    const doneX = Math.abs(this._curLeft - tx) < 0.25 && Math.abs(this._vx) < 1.2;
    const doneY = Math.abs(this._curTop - ty) < 0.25 && Math.abs(this._vy) < 1.2;
    if (doneX && doneY) {
      this._curLeft = tx;
      this._curTop = ty;
      this._vx = 0;
      this._vy = 0;
      this._springRaf = 0;
      this._springTarget = null;
      this._place();
      this._schedulePaint();
      this._emitMove();
      return;
    }
    this._place();
    this._schedulePaint();
    this._springRaf = requestAnimationFrame(this._stepSpring);
  }

  replay() {
    this._stopMotion();
    const { w, h, maxX, maxY } = this._bounds();
    const endX = clamp((w - this._lensW) / 2, 0, maxX);
    const endY = clamp(Math.round((h - this._lensH) * 0.44), 0, maxY);
    if (this._isReduced) {
      this.moveTo(endX, endY, false);
      return;
    }
    const pts = [
      [clamp(28, 0, maxX), clamp(Math.round((h - this._lensH) * 0.44), 0, maxY)],
      [clamp(w - this._lensW - 28, 0, maxX), clamp(Math.round((h - this._lensH) * 0.44), 0, maxY)],
      [endX, endY],
    ];
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const t0 = performance.now();
    const dur = 2000;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const seg = t < 0.55 ? 0 : 1;
      const u = seg === 0 ? ease(t / 0.55) : ease((t - 0.55) / 0.45);
      const [a, b] = [pts[seg], pts[seg + 1]];
      this._setPos(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, false);
      if (t < 1) {
        this._glideRaf = requestAnimationFrame(step);
      } else {
        this._glideRaf = 0;
        this._emitMove();
      }
    };
    this._glideRaf = requestAnimationFrame(step);
  }

  _onPointerDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    this._stopMotion();
    this._vx = 0;
    this._vy = 0;
    this._drag = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: this._curLeft,
      oy: this._curTop,
      lastX: e.clientX,
      lastY: e.clientY,
      time: e.timeStamp,
    };
    this._lensEl.classList.add("grabbing");
    try {
      this._lensEl.setPointerCapture(e.pointerId);
    } catch {}
  }

  _onPointerMove(e) {
    if (!this._drag || e.pointerId !== this._drag.id) return;
    const dt = e.timeStamp - this._drag.time;
    if (dt > 0) {
      const ivx = ((e.clientX - this._drag.lastX) / dt) * 1000;
      const ivy = ((e.clientY - this._drag.lastY) / dt) * 1000;
      this._vx = this._vx * 0.45 + ivx * 0.55;
      this._vy = this._vy * 0.45 + ivy * 0.55;
    }
    this._drag.lastX = e.clientX;
    this._drag.lastY = e.clientY;
    this._drag.time = e.timeStamp;
    this._setPos(this._drag.ox + (e.clientX - this._drag.sx), this._drag.oy + (e.clientY - this._drag.sy), true);
  }

  _onPointerUp(e) {
    if (!this._drag || (e.pointerId !== undefined && e.pointerId !== this._drag.id)) return;
    const id = this._drag.id;
    const stale = e.timeStamp - this._drag.time > 100;
    this._drag = null;
    this._lensEl.classList.remove("grabbing");
    try {
      if (this._lensEl.hasPointerCapture(id)) this._lensEl.releasePointerCapture(id);
    } catch {}

    if (stale) {
      this._vx = 0;
      this._vy = 0;
    } else {
      this._vx = clamp(this._vx, -1400, 1400);
      this._vy = clamp(this._vy, -1400, 1400);
    }
    const { maxX, maxY } = this._bounds();
    const tx = clamp(this._curLeft + this._vx * 0.14, 0, maxX);
    const ty = clamp(this._curTop + this._vy * 0.14, 0, maxY);
    this.moveTo(tx, ty, true);
  }

  _onKeydown(e) {
    const dir = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (e.key === "Home") {
      e.preventDefault();
      const { w, h } = this._bounds();
      this.moveTo((w - this._lensW) / 2, (h - this._lensH) / 2, !this._isReduced);
      return;
    }
    if (!dir) return;
    e.preventDefault();
    const step = e.shiftKey ? 24 : 8;
    const base = this._springTarget || { x: this._curLeft, y: this._curTop };
    this.moveTo(base.x + dir[0] * step, base.y + dir[1] * step, !this._isReduced);
  }
}

if (!customElements.get("dp-liquid-glass")) {
  customElements.define("dp-liquid-glass", DpLiquidGlass);
}
