// Bộ nạp & tách nền trong suốt dùng chung cho toàn bộ Sprite game của D10 Game Center

const processedCache = new Map<string, HTMLCanvasElement | null>();
const pendingCache = new Map<string, Promise<HTMLCanvasElement | null>>();

function loadHtmlImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Tách nền xanh lá chroma-key (#00FF00) thành trong suốt, khử viền xanh (green despill)
 * và cắt sát khung hình nhân vật để đứng chuẩn trên mặt đất.
 */
export function processChromaKeySprite(
  img: HTMLImageElement,
  size = 256,
  tintMode: "none" | "blueToRed" | "blueToGold" = "none"
): HTMLCanvasElement {
  const work = document.createElement("canvas");
  work.width = size;
  work.height = size;
  const ctx = work.getContext("2d");
  if (!ctx) return work;

  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;

  // Lấy mẫu màu nền xanh ở 4 góc
  const sampleCorners = [0, (size - 1) * 4, (size - 1) * size * 4, (size * size - 1) * 4];
  let bgR = 20;
  let bgG = 240;
  let bgB = 20;
  let validSamples = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const idx of sampleCorners) {
    const r = d[idx] ?? 0;
    const g = d[idx + 1] ?? 0;
    const b = d[idx + 2] ?? 0;
    if (g > r + 40 && g > b + 40) {
      sumR += r;
      sumG += g;
      sumB += b;
      validSamples++;
    }
  }
  if (validSamples > 0) {
    bgR = sumR / validSamples;
    bgG = sumG / validSamples;
    bgB = sumB / validSamples;
  }

  let minX = size;
  let minY = size;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let r = d[i] ?? 0;
      let g = d[i + 1] ?? 0;
      let b = d[i + 2] ?? 0;

      const maxRB = Math.max(r, b);
      const greenExcess = g - maxRB;
      const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);

      if (distBg < 82 || (g > 95 && greenExcess > 36)) {
        d[i + 3] = 0;
        continue;
      }

      if (greenExcess > 10 && g > 70) {
        const alphaScale = Math.max(0, Math.min(1, 1 - (greenExcess - 10) / 30));
        d[i + 3] = Math.round(255 * alphaScale);
        g = Math.min(g, maxRB);
        d[i + 1] = g;
      }

      if (tintMode === "blueToRed" && b > r + 18) {
        const tmpR = r;
        r = Math.min(255, Math.round(b * 1.05));
        g = Math.round(g * 0.45);
        b = Math.round(tmpR * 0.65);
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
      } else if (tintMode === "blueToGold" && b > r + 20) {
        r = Math.min(255, Math.round(b * 1.08));
        g = Math.min(255, Math.round(b * 0.82));
        b = Math.round(b * 0.25);
        d[i] = r;
        d[i + 1] = g;
        d[i + 2] = b;
      }

      if ((d[i + 3] ?? 0) > 25) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (maxX <= minX || maxY <= minY) return work;

  const pad = 4;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(size - sx, maxX - minX + pad * 2);
  const sh = Math.min(size - sy, maxY - minY + pad * 2);

  const cropped = document.createElement("canvas");
  cropped.width = sw;
  cropped.height = sh;
  const cctx = cropped.getContext("2d");
  if (cctx) {
    cctx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return cropped;
}

export function loadChromaSprite(
  url: string,
  size = 256,
  tintMode: "none" | "blueToRed" | "blueToGold" = "none"
): Promise<HTMLCanvasElement | null> {
  const key = `${url}|${size}|${tintMode}`;
  if (processedCache.has(key)) {
    return Promise.resolve(processedCache.get(key) ?? null);
  }
  const existing = pendingCache.get(key);
  if (existing) return existing;

  const p = loadHtmlImage(url).then((img) => {
    const res = img ? processChromaKeySprite(img, size, tintMode) : null;
    processedCache.set(key, res);
    pendingCache.delete(key);
    return res;
  });
  pendingCache.set(key, p);
  return p;
}
