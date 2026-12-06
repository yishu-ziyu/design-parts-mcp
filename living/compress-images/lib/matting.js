// Worker bridge for compression & white/black-to-alpha matting, with main-thread fallback for file://.

let workerInstance = null;
let jobSeq = 0;
const pendingJobs = new Map();

function ensureWorker() {
  if (workerInstance) return workerInstance;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || location.protocol === 'file:') {
    return null;
  }
  try {
    workerInstance = new Worker(new URL('./compress-worker.js', import.meta.url));
    workerInstance.onmessage = (e) => {
      const job = pendingJobs.get(e.data.id);
      if (!job) return;
      pendingJobs.delete(e.data.id);
      if (e.data.ok) job.resolve(e.data);
      else job.reject(new Error(e.data.error));
    };
    workerInstance.onerror = () => {
      workerInstance = null;
    };
    return workerInstance;
  } catch {
    return null;
  }
}

export async function runWorkerCompress({ file, img, mime, ext, quality, maxDim, quantizePng }) {
  const w = ensureWorker();
  if (w) {
    const id = ++jobSeq;
    try {
      return await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        w.postMessage({ id, task: 'compress', file, mime, ext, quality, maxDim, quantizePng });
      });
    } catch {
      // Fallback below
    }
  }
  let tw = img.naturalWidth, th = img.naturalHeight;
  if (maxDim > 0 && Math.max(tw, th) > maxDim) {
    const sc = maxDim / Math.max(tw, th);
    tw = Math.max(1, Math.round(tw * sc));
    th = Math.max(1, Math.round(th * sc));
  }
  const cv = document.createElement('canvas');
  cv.width = tw; cv.height = th;
  const ctx = cv.getContext('2d');
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, tw, th);
  }
  ctx.drawImage(img, 0, 0, tw, th);
  let finalMime = mime, finalExt = ext;
  let blob = await new Promise((res) => cv.toBlob(res, finalMime, quality));
  if (!blob || (finalMime === 'image/avif' && blob.type !== 'image/avif')) {
    finalMime = 'image/webp';
    finalExt = 'webp';
    blob = await new Promise((res) => cv.toBlob(res, finalMime, quality));
  }
  return { blob, mime: finalMime, ext: finalExt, w: tw, h: th };
}

export async function runWorkerMatting(file, img, opts) {
  const w = ensureWorker();
  if (w) {
    const id = ++jobSeq;
    try {
      return await new Promise((resolve, reject) => {
        pendingJobs.set(id, { resolve, reject });
        w.postMessage({ id, task: 'matting', file, opts });
      });
    } catch {
      // Fallback below
    }
  }
  // Main-thread fallback (identical algorithm)
  const { mode, threshold, gamma, unifyInk, inkHex, autoTrim, pad, maxPreview } = opts;
  let tw = img.naturalWidth, th = img.naturalHeight;
  if (maxPreview > 0 && Math.max(tw, th) > maxPreview) {
    const sc = maxPreview / Math.max(tw, th);
    tw = Math.max(1, Math.round(tw * sc));
    th = Math.max(1, Math.round(th * sc));
  }
  const cv = document.createElement('canvas');
  cv.width = tw; cv.height = th;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, tw, th);
  const imgData = ctx.getImageData(0, 0, tw, th);
  const d = imgData.data;
  const inkR = parseInt(inkHex.slice(1, 3), 16) || 92;
  const inkG = parseInt(inkHex.slice(3, 5), 16) || 92;
  const inkB = parseInt(inkHex.slice(5, 7), 16) || 98;

  if (mode === 'white-to-alpha' || mode === 'black-to-alpha') {
    const isWhite = mode === 'white-to-alpha';
    const span = Math.max(24, isWhite ? threshold - 60 : 255 - threshold - 20);
    for (let i = 0; i < d.length; i += 4) {
      const a0 = d[i + 3];
      if (a0 === 0) continue;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const strength = isWhite
        ? (lum >= threshold ? 0 : Math.min(1, (threshold - lum) / span))
        : (lum <= 255 - threshold ? 0 : Math.min(1, (lum - (255 - threshold)) / span));
      const alpha = Math.round(Math.pow(strength, gamma) * a0);
      d[i + 3] = alpha < 6 ? 0 : alpha;
      if (unifyInk && d[i + 3] > 0) {
        d[i] = inkR; d[i + 1] = inkG; d[i + 2] = inkB;
      } else if (isWhite && d[i + 3] > 0 && d[i + 3] < 240) {
        const aNorm = d[i + 3] / 255;
        d[i] = Math.max(0, Math.min(255, Math.round((d[i] - 255 * (1 - aNorm)) / aNorm)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round((d[i + 1] - 255 * (1 - aNorm)) / aNorm)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round((d[i + 2] - 255 * (1 - aNorm)) / aNorm)));
      }
    }
  }
  let x0 = 0, y0 = 0, x1 = tw - 1, y1 = th - 1;
  if (autoTrim) {
    let minX = tw, minY = th, maxX = -1, maxY = -1;
    for (let y = 0; y < th; y++) {
      const row = y * tw * 4;
      for (let x = 0; x < tw; x++) {
        const o = row + x * 4;
        const solid = mode === 'trim-only'
          ? (d[o + 3] > 12 && (0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]) < threshold)
          : d[o + 3] > 10;
        if (solid) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) { x0 = minX; y0 = minY; x1 = maxX; y1 = maxY; }
  }
  ctx.putImageData(imgData, 0, 0);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, sp = Math.max(0, pad | 0);
  const outCv = document.createElement('canvas');
  outCv.width = cw + sp * 2; outCv.height = ch + sp * 2;
  const outCtx = outCv.getContext('2d');
  if (mode === 'trim-only' && sp > 0) {
    outCtx.fillStyle = '#FFFFFF';
    outCtx.fillRect(0, 0, outCv.width, outCv.height);
  }
  outCtx.drawImage(cv, x0, y0, cw, ch, sp, sp, cw, ch);
  const blob = await new Promise((res) => outCv.toBlob(res, 'image/png'));
  return { blob, mime: 'image/png', ext: 'png', w: outCv.width, h: outCv.height };
}
