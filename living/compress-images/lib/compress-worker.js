// Dedicated Web Worker for off-main-thread image compression, PNG-8 alpha quantization, and white/black matting.
// Zero external dependencies; uses native OffscreenCanvas + CompressionStream('deflate').

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
  return out;
}

async function zlibDeflate(raw) {
  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  writer.write(raw);
  writer.close();
  const chunks = [];
  let total = 0;
  const reader = cs.readable.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  const merged = new Uint8Array(total);
  let off = 0;
  for (const ch of chunks) { merged.set(ch, off); off += ch.length; }
  return merged;
}

// Fast 4D (RGBA) Median-Cut Palette Quantizer -> 256-entry indexed PNG-8 (with full tRNS alpha!)
async function encodeQuantizedPNG8(rgba, width, height, maxColors = 256) {
  const nPix = width * height;
  // Subsample large images so palette building stays < 120ms even on 4K images
  const stride = nPix > 500_000 ? 4 : nPix > 180_000 ? 2 : 1;
  const samples = [];
  let hasTransparent = false;
  for (let i = 0; i < nPix; i += stride) {
    const o = i * 4;
    const a = rgba[o + 3];
    if (a < 8) { hasTransparent = true; continue; }
    samples.push((rgba[o] << 24) | (rgba[o + 1] << 16) | (rgba[o + 2] << 8) | a);
  }
  const targetColors = Math.max(2, Math.min(256, maxColors) - (hasTransparent ? 1 : 0));

  function makeBox(arr) {
    let r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0, a0 = 255, a1 = 0;
    for (let i = 0; i < arr.length; i++) {
      const c = arr[i];
      const r = (c >>> 24) & 255, g = (c >>> 16) & 255, b = (c >>> 8) & 255, a = c & 255;
      if (r < r0) r0 = r; if (r > r1) r1 = r;
      if (g < g0) g0 = g; if (g > g1) g1 = g;
      if (b < b0) b0 = b; if (b > b1) b1 = b;
      if (a < a0) a0 = a; if (a > a1) a1 = a;
    }
    const dr = r1 - r0, dg = g1 - g0, db = b1 - b0, da = (a1 - a0) * 1.4;
    const maxSpan = Math.max(dr, dg, db, da);
    const axis = maxSpan === da ? 3 : maxSpan === dg ? 1 : maxSpan === dr ? 0 : 2;
    return { arr, maxSpan, axis, score: maxSpan * Math.log2(arr.length + 1) };
  }

  const boxes = samples.length ? [makeBox(samples)] : [];
  while (boxes.length < targetColors && boxes.length > 0) {
    let bestIdx = -1, bestScore = 0;
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].arr.length >= 2 && boxes[i].maxSpan > 0 && boxes[i].score > bestScore) {
        bestScore = boxes[i].score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    const box = boxes[bestIdx];
    const shift = (3 - box.axis) * 8;
    box.arr.sort((x, y) => ((x >>> shift) & 255) - ((y >>> shift) & 255));
    const mid = box.arr.length >> 1;
    boxes.splice(bestIdx, 1, makeBox(box.arr.slice(0, mid)), makeBox(box.arr.slice(mid)));
  }

  const pal = [];
  if (hasTransparent) pal.push([0, 0, 0, 0]);
  for (const box of boxes) {
    let sr = 0, sg = 0, sb = 0, sa = 0;
    const arr = box.arr;
    for (let i = 0; i < arr.length; i++) {
      const c = arr[i];
      sr += (c >>> 24) & 255;
      sg += (c >>> 16) & 255;
      sb += (c >>> 8) & 255;
      sa += c & 255;
    }
    const len = arr.length || 1;
    pal.push([Math.round(sr / len), Math.round(sg / len), Math.round(sb / len), Math.round(sa / len)]);
  }
  if (pal.length === 0) pal.push([0, 0, 0, 0]);

  // 4-bit quantized lookup cache (4096-ish key space) for ultra-fast nearest-color mapping
  const cache = new Map();
  const palLen = pal.length;
  const palR = new Int32Array(palLen);
  const palG = new Int32Array(palLen);
  const palB = new Int32Array(palLen);
  const palA = new Int32Array(palLen);
  for (let i = 0; i < palLen; i++) {
    palR[i] = pal[i][0]; palG[i] = pal[i][1]; palB[i] = pal[i][2]; palA[i] = pal[i][3];
  }

  function nearest(r, g, b, a) {
    if (hasTransparent && a < 8) return 0;
    const key = ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3);
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const start = (hasTransparent && palLen > 1) ? 1 : 0;
    let best = start;
    let bestD = 1e12;
    for (let i = start; i < palLen; i++) {
      const dr = r - palR[i], dg = g - palG[i], db = b - palB[i], da = a - palA[i];
      const d = dr * dr + dg * dg + db * db + da * da * 2;
      if (d < bestD) { bestD = d; best = i; if (d === 0) break; }
    }
    cache.set(key, best);
    return best;
  }

  // Build scanlines with Sub filter (1) or None (0); None compresses super fast & clean on flat/UI art
  const rowBytes = width + 1;
  const raw = new Uint8Array(rowBytes * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * rowBytes;
    raw[rowOff] = 0; // filter None
    const pRow = y * width * 4;
    for (let x = 0; x < width; x++) {
      const o = pRow + x * 4;
      raw[rowOff + 1 + x] = nearest(rgba[o], rgba[o + 1], rgba[o + 2], rgba[o + 3]);
    }
  }

  const ihdr = new Uint8Array(13);
  const idv = new DataView(ihdr.buffer);
  idv.setUint32(0, width, false);
  idv.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth 8
  ihdr[9] = 3; // indexed color (PLTE)
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const plte = new Uint8Array(palLen * 3);
  const trns = new Uint8Array(palLen);
  let lastAlphaIdx = -1;
  for (let i = 0; i < palLen; i++) {
    plte[i * 3] = palR[i];
    plte[i * 3 + 1] = palG[i];
    plte[i * 3 + 2] = palB[i];
    trns[i] = palA[i];
    if (palA[i] < 255) lastAlphaIdx = i;
  }

  const compressed = await zlibDeflate(raw);
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, makeChunk('IHDR', ihdr), makeChunk('PLTE', plte)];
  if (lastAlphaIdx >= 0) parts.push(makeChunk('tRNS', trns.subarray(0, lastAlphaIdx + 1)));
  parts.push(makeChunk('IDAT', compressed), makeChunk('IEND', new Uint8Array(0)));
  return new Blob(parts, { type: 'image/png' });
}

// White/black background -> real alpha channel + optional unified ink color + Auto-Trim
async function runMatting(file, opts) {
  const { mode, threshold, gamma, unifyInk, inkHex, autoTrim, pad, maxPreview } = opts;
  const bmp = await createImageBitmap(file);
  let w = bmp.width, h = bmp.height;
  if (maxPreview > 0 && Math.max(w, h) > maxPreview) {
    const sc = maxPreview / Math.max(w, h);
    w = Math.max(1, Math.round(w * sc));
    h = Math.max(1, Math.round(h * sc));
  }
  const cv = new OffscreenCanvas(w, h);
  const ctx = cv.getContext('2d');
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Parse optional unified ink RGB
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
      let strength;
      if (isWhite) {
        strength = lum >= threshold ? 0 : Math.min(1, (threshold - lum) / span);
      } else {
        const bThresh = 255 - threshold;
        strength = lum <= bThresh ? 0 : Math.min(1, (lum - bThresh) / span);
      }
      const alpha = Math.round(Math.pow(strength, gamma) * a0);
      d[i + 3] = alpha < 6 ? 0 : alpha;
      if (unifyInk && d[i + 3] > 0) {
        d[i] = inkR; d[i + 1] = inkG; d[i + 2] = inkB;
      } else if (isWhite && d[i + 3] > 0 && d[i + 3] < 240) {
        // Defringe white matte halo on semi-transparent edges
        const aNorm = d[i + 3] / 255;
        d[i] = Math.max(0, Math.min(255, Math.round((d[i] - 255 * (1 - aNorm)) / aNorm)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round((d[i + 1] - 255 * (1 - aNorm)) / aNorm)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round((d[i + 2] - 255 * (1 - aNorm)) / aNorm)));
      }
    }
  }

  let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
  if (autoTrim) {
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w; x++) {
        const o = row + x * 4;
        let solid;
        if (mode === 'trim-only') {
          const lum = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
          solid = d[o + 3] > 12 && lum < threshold;
        } else {
          solid = d[o + 3] > 10;
        }
        if (solid) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      x0 = minX; y0 = minY; x1 = maxX; y1 = maxY;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const safePad = Math.max(0, pad | 0);
  const outW = cw + safePad * 2;
  const outH = ch + safePad * 2;
  const outCv = new OffscreenCanvas(outW, outH);
  const outCtx = outCv.getContext('2d');
  if (mode === 'trim-only' && safePad > 0) {
    outCtx.fillStyle = '#FFFFFF';
    outCtx.fillRect(0, 0, outW, outH);
  }
  outCtx.drawImage(cv, x0, y0, cw, ch, safePad, safePad, cw, ch);
  const blob = await outCv.convertToBlob({ type: 'image/png' });
  return { blob, mime: 'image/png', ext: 'png', w: outW, h: outH };
}

self.onmessage = async (e) => {
  const { id, task } = e.data;
  try {
    if (task === 'matting') {
      const res = await runMatting(e.data.file, e.data.opts);
      self.postMessage({ id, ok: true, ...res });
      return;
    }

    const { file, mime, ext, quality, maxDim, quantizePng } = e.data;
    const bmp = await createImageBitmap(file);
    let w = bmp.width, h = bmp.height;
    if (maxDim > 0 && Math.max(w, h) > maxDim) {
      const sc = maxDim / Math.max(w, h);
      w = Math.max(1, Math.round(w * sc));
      h = Math.max(1, Math.round(h * sc));
    }
    const cv = new OffscreenCanvas(w, h);
    const ctx = cv.getContext('2d');
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();

    let finalMime = mime, finalExt = ext, blob;
    if (finalMime === 'image/png' && quantizePng && typeof CompressionStream !== 'undefined') {
      const colors = Math.max(32, Math.min(256, Math.round(32 + quality * 224)));
      const rgba = ctx.getImageData(0, 0, w, h).data;
      const qBlob = await encodeQuantizedPNG8(rgba, w, h, colors);
      const rawBlob = await cv.convertToBlob({ type: 'image/png' });
      blob = qBlob.size < rawBlob.size ? qBlob : rawBlob;
    } else {
      blob = await cv.convertToBlob({ type: finalMime, quality });
      if (!blob || (finalMime === 'image/avif' && blob.type !== 'image/avif')) {
        finalMime = 'image/webp';
        finalExt = 'webp';
        blob = await cv.convertToBlob({ type: finalMime, quality });
      }
    }
    self.postMessage({ id, ok: true, blob, mime: finalMime, ext: finalExt, w, h });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err) });
  }
};
