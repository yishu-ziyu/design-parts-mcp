// Social framing & exhibition backdrop renderer.
// Directly reuses Studio's archived WebGL2 liquid light-field shader & Apple iPhone 16 Pro PNG mold on HTTP.

export const FRAME_RATIOS = {
  auto: { label: '原比例留白', w: 0, h: 0 },
  xhs:  { label: '小红书 3:4', w: 1200, h: 1600 },
  dy:   { label: '竖屏 9:16', w: 1080, h: 1920 },
  x:    { label: 'X 横卡 16:9', w: 1600, h: 900 },
};

export const SHADER_PALETTES = {
  coffee: {
    label: '深烘咖棕',
    dark: [0.118, 0.090, 0.075],
    mid: [0.620, 0.376, 0.212],
    light: [0.898, 0.816, 0.690],
    accentA: [0.278, 0.443, 0.396],
    accentB: [0.718, 0.345, 0.212],
  },
  mist: {
    label: '山雾青绿',
    dark: [0.098, 0.145, 0.141],
    mid: [0.255, 0.467, 0.427],
    light: [0.847, 0.902, 0.875],
    accentA: [0.188, 0.345, 0.471],
    accentB: [0.467, 0.651, 0.569],
  },
  paper: {
    label: '暖纸微光',
    dark: [0.835, 0.808, 0.761],
    mid: [0.925, 0.902, 0.859],
    light: [0.976, 0.965, 0.941],
    accentA: [0.863, 0.894, 0.871],
    accentB: [0.941, 0.878, 0.824],
  },
};

export const RECIPES = [
  {
    id: 'xhs-pack',
    name: '发小红书',
    desc: '3:4 规格 · 1200×1600 · 清 EXIF · JPEG 82%',
    action: 'frame',
    frameOpts: { ratio: 'xhs', bgType: 'paper', shaderPalette: 'coffee', radius: 28, shadow: 0.24, padPct: 0.11 },
    exportMime: 'image/jpeg',
    exportQuality: 0.82,
    exportExt: 'jpg',
  },
  {
    id: 'web-slim',
    name: '网页瘦身',
    desc: '最长边 1600px · WebP 78% · 清 EXIF',
    action: 'compress',
    compressOpts: { mode: 'smaller', format: 'webp', quality: 78, maxDim: 1600 },
  },
  {
    id: 'alpha-art',
    name: '透明素材',
    desc: '白底转透明 · 自动裁白边 · 留白 12px · PNG',
    action: 'matting',
    mattingOpts: { mode: 'white-to-alpha', threshold: 242, gamma: 0.85, unifyInk: false, inkHex: '#5C5C62', autoTrim: true, pad: 12, maxPreview: 0 },
  },
];

let studioFrameMod = null;
let bezelImgPromise = null;

async function loadStudioModule() {
  if (studioFrameMod) return studioFrameMod;
  if (location.protocol === 'file:') return null;
  try {
    studioFrameMod = await import('/studio-assets/motion/iphone-shader-frame/iphone-shader-frame.js');
    return studioFrameMod;
  } catch {
    return null;
  }
}

export function canUseBezel() {
  return location.protocol !== 'file:';
}

async function loadBezelImage() {
  if (!canUseBezel()) return null;
  if (bezelImgPromise) return bezelImgPromise;
  bezelImgPromise = new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = '/studio-assets/motion/iphone-shader-frame/iphone16pro-natural-titanium.png';
  });
  return bezelImgPromise;
}

const backdropCache = new Map();

async function getBackdropCanvas(w, h, paletteKey) {
  const mod = await loadStudioModule();
  if (!mod) return null;
  const key = `${w}x${h}:${paletteKey}`;
  if (backdropCache.has(key)) return backdropCache.get(key);
  const bw = Math.min(540, Math.max(240, Math.round(w / 2)));
  const bh = Math.round(bw * (h / w));
  const engine = mod.createLiquidBackdrop(bw, bh, SHADER_PALETTES[paletteKey] || SHADER_PALETTES.coffee);
  if (!engine) return null;
  const cv = engine.render(6.2, 0.35);
  backdropCache.set(key, cv);
  return cv;
}

export async function renderFramedCanvas(sourceImg, opts) {
  const {
    ratio = 'xhs',
    bgType = 'shader',      // 'paper' | 'shader' | 'iphone'
    shaderPalette = 'coffee',
    radius = 28,
    shadow = 0.28,
    padPct = 0.11,
    previewScale = 1,
  } = opts;

  const spec = FRAME_RATIOS[ratio] || FRAME_RATIOS.xhs;
  let outW, outH;
  if (bgType === 'iphone') {
    outW = Math.round(1080 * previewScale);
    outH = Math.round(1920 * previewScale);
  } else if (spec.w > 0) {
    outW = Math.round(spec.w * previewScale);
    outH = Math.round(spec.h * previewScale);
  } else {
    const padX = Math.round(sourceImg.naturalWidth * padPct * 2);
    const padY = Math.round(sourceImg.naturalHeight * padPct * 2);
    outW = Math.round((sourceImg.naturalWidth + padX) * previewScale);
    outH = Math.round((sourceImg.naturalHeight + padY) * previewScale);
  }

  const outCv = document.createElement('canvas');
  outCv.width = Math.max(1, outW);
  outCv.height = Math.max(1, outH);
  const ctx = outCv.getContext('2d');

  // Official Apple iPhone 16 Pro hardware shell mode
  if (bgType === 'iphone') {
    const [mod, bezelImg, bgCv] = await Promise.all([
      loadStudioModule(),
      loadBezelImage(),
      getBackdropCanvas(outW, outH, shaderPalette),
    ]);
    if (mod && bezelImg) {
      // Fit source image cleanly into 1206x2622 inner screen buffer (cover or contain on warm paper)
      const appCv = document.createElement('canvas');
      appCv.width = 603;
      appCv.height = 1311;
      const aCtx = appCv.getContext('2d');
      aCtx.fillStyle = '#F6F2EA';
      aCtx.fillRect(0, 0, appCv.width, appCv.height);
      const ir = sourceImg.naturalWidth / sourceImg.naturalHeight;
      const tr = appCv.width / appCv.height;
      let dw, dh, dx, dy;
      if (ir > tr * 1.18) {
        // Landscape screenshot: centered cleanly with rounded card on cotton paper
        dw = appCv.width - 56;
        dh = dw / ir;
        dx = 28;
        dy = (appCv.height - dh) / 2;
        aCtx.save();
        aCtx.shadowColor = 'rgba(29,26,22,0.12)';
        aCtx.shadowBlur = 24;
        aCtx.shadowOffsetY = 8;
        aCtx.fillStyle = '#FFFFFF';
        aCtx.beginPath(); aCtx.roundRect(dx, dy, dw, dh, 20); aCtx.fill();
        aCtx.restore();
        aCtx.save();
        aCtx.beginPath(); aCtx.roundRect(dx, dy, dw, dh, 20); aCtx.clip();
        aCtx.drawImage(sourceImg, dx, dy, dw, dh);
        aCtx.restore();
      } else {
        // Portrait screenshot: cover full iPhone screen cleanly
        if (ir > tr) { dh = appCv.height; dw = dh * ir; dx = (appCv.width - dw) / 2; dy = 0; }
        else { dw = appCv.width; dh = dw / ir; dx = 0; dy = (appCv.height - dh) / 2; }
        aCtx.drawImage(sourceImg, dx, dy, dw, dh);
      }
      ctx.save();
      ctx.scale(previewScale, previewScale);
      mod.compositePhoneFrame(ctx, {
        outW: 1080,
        outH: 1920,
        bezelImage: bezelImg,
        appCanvas: appCv,
        backdropCanvas: bgCv,
        scale: 0.642,
      });
      ctx.restore();
      return outCv;
    }
  }

  // Background fill: warm cotton paper or WebGL2 liquid light-field shader
  if (bgType === 'shader' || bgType === 'iphone') {
    const bgCv = await getBackdropCanvas(outW, outH, shaderPalette);
    if (bgCv) {
      ctx.drawImage(bgCv, 0, 0, bgCv.width, bgCv.height, 0, 0, outW, outH);
    } else {
      const g = ctx.createLinearGradient(0, 0, outW, outH);
      g.addColorStop(0, '#2B201A'); g.addColorStop(0.55, '#7A4B2B'); g.addColorStop(1, '#1E1713');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, outW, outH);
    }
  } else {
    ctx.fillStyle = '#F6F2EA';
    ctx.fillRect(0, 0, outW, outH);
    const rg = ctx.createRadialGradient(outW * 0.5, outH * 0.42, outW * 0.08, outW * 0.5, outH * 0.5, outH * 0.72);
    rg.addColorStop(0, 'rgba(255,253,248,0.55)');
    rg.addColorStop(1, 'rgba(218,205,184,0.22)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, outW, outH);
  }

  // Fit centered screenshot card cleanly with rounded corners & studio elevation shadow
  const padX = outW * padPct;
  const padY = outH * padPct;
  const availW = outW - padX * 2;
  const availH = outH - padY * 2;
  const sc = Math.min(availW / sourceImg.naturalWidth, availH / sourceImg.naturalHeight);
  const dw = Math.round(sourceImg.naturalWidth * sc);
  const dh = Math.round(sourceImg.naturalHeight * sc);
  const dx = Math.round((outW - dw) / 2);
  const dy = Math.round((outH - dh) / 2);
  const r = Math.min(radius * previewScale, Math.min(dw, dh) * 0.25);

  ctx.save();
  if (shadow > 0.01) {
    ctx.shadowColor = `rgba(12, 10, 8, ${shadow})`;
    ctx.shadowBlur = 44 * previewScale;
    ctx.shadowOffsetY = 16 * previewScale;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, r);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, r);
  ctx.clip();
  ctx.drawImage(sourceImg, dx, dy, dw, dh);
  ctx.restore();

  // Subtle 1px edge hairline
  ctx.strokeStyle = bgType === 'paper' ? 'rgba(0, 0, 0, 0.07)' : 'rgba(255, 255, 255, 0.20)';
  ctx.lineWidth = Math.max(1, 1.5 * previewScale);
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, r);
  ctx.stroke();

  return outCv;
}
