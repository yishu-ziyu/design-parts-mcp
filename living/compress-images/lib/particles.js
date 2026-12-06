// Flat TypedArray SoA particle dissolve -> thin -> reassemble engine.
// Renders into a single reusable ImageData / Uint32Array with 1 putImageData() call per frame (< 0.5ms/frame).

export function buildParticleSystem(pCanvas, pCtx, imgEl, sourceImg) {
  const cvR = pCanvas.getBoundingClientRect();
  const imgR = imgEl.getBoundingClientRect();
  const W = Math.max(1, Math.round(cvR.width));
  const H = Math.max(1, Math.round(cvR.height));
  pCanvas.width = W;
  pCanvas.height = H;

  const ox = imgR.left - cvR.left;
  const oy = imgR.top - cvR.top;
  const iw = Math.max(1, imgR.width);
  const ih = Math.max(1, imgR.height);

  const sampleCv = document.createElement('canvas');
  const sw = Math.max(40, Math.round(iw / 3.6));
  const sh = Math.max(40, Math.round(ih / 3.6));
  sampleCv.width = sw;
  sampleCv.height = sh;
  const sCtx = sampleCv.getContext('2d');
  sCtx.drawImage(sourceImg, 0, 0, sw, sh);
  const px = sCtx.getImageData(0, 0, sw, sh).data;

  let count = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] >= 40) count++;

  const tx = new Float32Array(count);
  const ty = new Float32Array(count);
  const mx = new Float32Array(count);
  const my = new Float32Array(count);
  const delay = new Float32Array(count);
  const seed = new Float32Array(count);
  const randVal = new Float32Array(count);
  const rgb = new Uint32Array(count);
  const sizeArr = new Uint8Array(count);

  const cx = ox + iw * 0.5;
  const cy = oy + ih * 0.5;
  const invHalfW = 2 / iw;
  const invHalfH = 2 / ih;
  const stepX = iw / sw;
  const stepY = ih / sh;

  let k = 0;
  for (let y = 0; y < sh; y++) {
    const py = oy + (y + 0.5) * stepY;
    const dy = py - cy;
    for (let x = 0; x < sw; x++) {
      const idx = (y * sw + x) * 4;
      if (px[idx + 3] < 40) continue;
      const pxPos = ox + (x + 0.5) * stepX;
      const dx = pxPos - cx;
      const normR = Math.hypot(dx * invHalfW, dy * invHalfH);
      const pull = 0.72 + Math.random() * 0.24;
      const vortex = (0.35 + (1 - Math.min(1, normR)) * 0.65) * (Math.random() - 0.5) * 1.4;
      const cosV = Math.cos(vortex);
      const sinV = Math.sin(vortex);
      const rx = dx * cosV - dy * sinV;
      const ry = dx * sinV + dy * cosV;

      tx[k] = pxPos;
      ty[k] = py;
      mx[k] = cx + rx * pull + (Math.random() - 0.5) * 50;
      my[k] = cy + ry * pull + (Math.random() - 0.5) * 46 - 4;
      delay[k] = Math.random() * 0.18;
      seed[k] = Math.random() * 6.28318;
      randVal[k] = Math.random();
      rgb[k] = px[idx] | (px[idx + 1] << 8) | (px[idx + 2] << 16);
      sizeArr[k] = Math.random() < 0.65 ? 2 : 3;
      k++;
    }
  }

  const imgData = pCtx.createImageData(W, H);
  const buf32 = new Uint32Array(imgData.data.buffer);
  return { count, W, H, tx, ty, mx, my, delay, seed, randVal, rgb, sizeArr, imgData, buf32 };
}

export function renderParticleFrame(pCtx, ps, p, keepRatio) {
  const { count, W, H, tx, ty, mx, my, delay, seed, randVal, rgb, sizeArr, imgData, buf32 } = ps;
  buf32.fill(0);

  for (let i = 0; i < count; i++) {
    let x, y, alpha;
    const survive = randVal[i] < keepRatio;

    if (p < 0.38) {
      let u = (p - delay[i] * 0.45) / 0.31;
      if (u < 0) u = 0; else if (u > 1) u = 1;
      const inv = 1 - u;
      const e = 1 - inv * inv * inv;
      x = tx[i] + (mx[i] - tx[i]) * e;
      y = ty[i] + (my[i] - ty[i]) * e;
      alpha = 235;
    } else if (p < 0.64) {
      const u = (p - 0.38) / 0.26;
      x = mx[i] + Math.sin(u * 4.4 + seed[i]) * 5;
      y = my[i] + Math.cos(u * 3.14 + seed[i]) * 3.5;
      if (!survive) {
        const fade = 1 - u * u * (3 - 2 * u);
        alpha = (fade * 215) | 0;
        if (alpha <= 6) continue;
      } else {
        alpha = 228;
      }
    } else {
      if (!survive) continue;
      let u = (p - 0.64 - delay[i] * 0.22) / 0.31;
      if (u < 0) u = 0; else if (u > 1) u = 1;
      const inv = 1 - u;
      const e = 1 - inv * inv * inv;
      x = mx[i] + (tx[i] - mx[i]) * e;
      y = my[i] + (ty[i] - my[i]) * e;
      const tail = p > 0.86 ? 1 - (p - 0.86) / 0.14 : 1;
      alpha = (tail * 235) | 0;
      if (alpha <= 6) continue;
    }

    const xi = x | 0;
    const yi = y | 0;
    const sz = sizeArr[i];
    if (xi < 0 || yi < 0 || xi + sz >= W || yi + sz >= H) continue;
    const color32 = rgb[i] | (alpha << 24);
    const row0 = yi * W + xi;
    buf32[row0] = color32;
    buf32[row0 + 1] = color32;
    buf32[row0 + W] = color32;
    buf32[row0 + W + 1] = color32;
    if (sz === 3) {
      buf32[row0 + 2] = color32;
      buf32[row0 + W + 2] = color32;
      buf32[row0 + W * 2] = color32;
      buf32[row0 + W * 2 + 1] = color32;
    }
  }

  pCtx.putImageData(imgData, 0, 0);
}
