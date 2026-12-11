export const SHAPE_ASSETS = [
  {
    key: 'laptop',
    url: '/assets/laptop.jpg',
    targetSize: 7.2,
    axis: 'width',
  },
  {
    key: 'document-code',
    url: '/assets/document-code.jpg',
    targetSize: 9.2,
    axis: 'height',
  },
  {
    key: 'at-symbol',
    url: '/assets/at-symbol.jpg',
    targetSize: 9.2,
    axis: 'height',
  },
];

export function loadCorsImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (img.decode) await img.decode();
      } catch {
        // decode may reject on some browsers even when image is ready
      }
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function generateFallbackPositions(key, count) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = (Math.random() - 0.5) * 0.4;
    if (key === 'laptop') {
      if (Math.random() < 0.5) {
        x = (Math.random() - 0.5) * 7.2;
        y = 0.8 + (Math.random() - 0.5) * 3.8;
      } else {
        x = (Math.random() - 0.5) * 7.6;
        y = -1.6 + (Math.random() - 0.5) * 1.6;
      }
    } else if (key === 'document-code') {
      x = (Math.random() - 0.5) * 5.2;
      y = (Math.random() - 0.5) * 7.2;
    } else {
      x = (Math.random() - 0.5) * 5.6;
      y = (Math.random() - 0.5) * 6.0;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }
  return positions;
}

/**
 * Sample an object image into 3D particle coordinates using weighted importance sampling.
 * Uses separable box blur on luminance + edge/rim boosts and typed-array CDF binary search.
 */
export function imagePositions(img, { targetSize, axis, key }, count) {
  const W = img.naturalWidth || img.width;
  const H = img.naturalHeight || img.height;
  if (!W || !H) {
    return generateFallbackPositions(key, count);
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);

  const total = W * H;
  const lum = new Float32Array(total);
  const isObj = new Uint8Array(total);

  let minX = W;
  let maxX = 0;
  let minY = H;
  let maxY = 0;
  let objCount = 0;

  for (let y = 0; y < H; y++) {
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const idx = rowOff + x;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      lum[idx] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      if (r - b > 20 && r > 80) {
        isObj[idx] = 1;
        objCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (objCount < 50 || maxX <= minX || maxY <= minY) {
    return generateFallbackPositions(key, count);
  }

  // Separable box blur on luminance with radius R = max(2, round(W/400))
  const R = Math.max(2, Math.round(W / 400));
  const blurH = new Float32Array(total);
  const bl = new Float32Array(total);

  // Horizontal pass using sliding window
  for (let y = 0; y < H; y++) {
    const row = y * W;
    let sum = 0;
    let win = 0;
    for (let kx = 0; kx <= R && kx < W; kx++) {
      sum += lum[row + kx];
      win++;
    }
    for (let x = 0; x < W; x++) {
      blurH[row + x] = sum / win;
      const addIdx = x + R + 1;
      const remIdx = x - R;
      if (addIdx < W) {
        sum += lum[row + addIdx];
        win++;
      }
      if (remIdx >= 0) {
        sum -= lum[row + remIdx];
        win--;
      }
    }
  }

  // Vertical pass using sliding window
  for (let x = 0; x < W; x++) {
    let sum = 0;
    let win = 0;
    for (let ky = 0; ky <= R && ky < H; ky++) {
      sum += blurH[ky * W + x];
      win++;
    }
    for (let y = 0; y < H; y++) {
      bl[y * W + x] = sum / win;
      const addY = y + R + 1;
      const remY = y - R;
      if (addY < H) {
        sum += blurH[addY * W + x];
        win++;
      }
      if (remY >= 0) {
        sum -= blurH[remY * W + x];
        win--;
      }
    }
  }

  const pixelIndices = new Int32Array(objCount);
  const cdf = new Float64Array(objCount);
  let validCount = 0;
  let running = 0;
  const rStride = R * W;

  for (let y = R; y < H - R; y++) {
    const row = y * W;
    for (let x = R; x < W - R; x++) {
      const i = row + x;
      if (!isObj[i]) continue;

      const l = lum[i];
      const edge =
        Math.abs(bl[i - R] - bl[i + R]) +
        Math.abs(bl[i - rStride] - bl[i + rStride]);

      const rim =
        !isObj[i - 1] || !isObj[i + 1] || !isObj[i - W] || !isObj[i + W]
          ? 1
          : 0;

      const w =
        0.06 +
        l * l * l * 0.5 +
        Math.min(edge * 30, 4) +
        rim * 3.5;

      running += w;
      pixelIndices[validCount] = i;
      cdf[validCount] = running;
      validCount++;
    }
  }

  if (validCount === 0 || running <= 0) {
    return generateFallbackPositions(key, count);
  }

  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const s = axis === 'height' ? targetSize / boxH : targetSize / boxW;

  const positions = new Float32Array(count * 3);

  for (let p = 0; p < count; p++) {
    const target = Math.random() * running;
    let lo = 0;
    let hi = validCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }

    const pix = pixelIndices[lo];
    const py = Math.floor(pix / W) + (Math.random() - 0.5);
    const px = (pix % W) + (Math.random() - 0.5);

    const out = p * 3;
    positions[out] = (px - cx) * s;
    positions[out + 1] = -(py - cy) * s;
    positions[out + 2] =
      (lum[pix] - 0.55) * 0.5 + (Math.random() - 0.5) * 0.18;
  }

  return positions;
}

export function shufflePositionTriplets(arr, count) {
  for (let n = count - 1; n >= 1; n--) {
    const i = Math.floor(Math.random() * (n - 1));
    const n3 = n * 3;
    const i3 = i * 3;
    const tx = arr[n3];
    const ty = arr[n3 + 1];
    const tz = arr[n3 + 2];
    arr[n3] = arr[i3];
    arr[n3 + 1] = arr[i3 + 1];
    arr[n3 + 2] = arr[i3 + 2];
    arr[i3] = tx;
    arr[i3 + 1] = ty;
    arr[i3 + 2] = tz;
  }
}
