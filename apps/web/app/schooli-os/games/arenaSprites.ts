import {
  BUFF_GOLEM_POS,
  DRAGON_POS,
  LANE_CENTER_Y,
  LANE_Y_BOT,
  LANE_Y_TOP,
  RIVER_X_LEFT,
  RIVER_X_RIGHT,
  STEALTH_BUSHES,
  WORLD_H,
  WORLD_W,
} from "./arenaData";

export interface ArenaSpriteBank {
  fighter: HTMLCanvasElement | null;
  mage: HTMLCanvasElement | null;
  marksman: HTMLCanvasElement | null;
  turretBlue: HTMLCanvasElement | null;
  turretRed: HTMLCanvasElement | null;
  dragon: HTMLCanvasElement | null;
  minionBlue: HTMLCanvasElement | null;
  minionRed: HTMLCanvasElement | null;
  loadedCount: number;
}

const SPRITE_URLS = {
  fighter: "/games/arena/sprites/fighter.jpg",
  mage: "/games/arena/sprites/mage.jpg",
  marksman: "/games/arena/sprites/marksman.jpg",
  turret: "/games/arena/sprites/turret.jpg",
  dragon: "/games/arena/sprites/dragon.jpg",
  minion: "/games/arena/sprites/minion.jpg",
} as const;

let cachedBank: ArenaSpriteBank | null = null;
let loadingPromise: Promise<ArenaSpriteBank> | null = null;

/**
 * Tách nền xanh lá (#00FF00) thành trong suốt, khử viền xanh (despill)
 * và cắt sát khung nhân vật để chân đứng chuẩn trên mặt đất.
 */
function processChromaSprite(
  img: HTMLImageElement,
  size = 256,
  swapBlueToRed = false
): HTMLCanvasElement {
  const work = document.createElement("canvas");
  work.width = size;
  work.height = size;
  const ctx = work.getContext("2d");
  if (!ctx) return work;

  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;

  // Lấy mẫu màu nền ở 4 góc để thích ứng với sắc xanh thực tế của ảnh
  const sampleCorners = [0, (size - 1) * 4, (size - 1) * size * 4, (size * size - 1) * 4];
  let bgG = 240;
  let bgR = 20;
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
        // Viền chuyển mềm + khử ám xanh lá (green despill)
        const alphaScale = Math.max(0, Math.min(1, 1 - (greenExcess - 10) / 30));
        d[i + 3] = Math.round(255 * alphaScale);
        g = Math.min(g, maxRB);
        d[i + 1] = g;
      }

      // Tạo bản phe Đỏ cho Trụ & Lính (chuyển sắc xanh dương sang đỏ thẫm rực)
      if (swapBlueToRed && b > r + 18) {
        const tmpR = r;
        r = Math.min(255, Math.round(b * 1.05));
        g = Math.round(g * 0.45);
        b = Math.round(tmpR * 0.65);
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

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function loadArenaSprites(): Promise<ArenaSpriteBank> {
  if (cachedBank) return Promise.resolve(cachedBank);
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const [fighterImg, mageImg, marksmanImg, turretImg, dragonImg, minionImg] =
      await Promise.all([
        loadImage(SPRITE_URLS.fighter),
        loadImage(SPRITE_URLS.mage),
        loadImage(SPRITE_URLS.marksman),
        loadImage(SPRITE_URLS.turret),
        loadImage(SPRITE_URLS.dragon),
        loadImage(SPRITE_URLS.minion),
      ]);

    let loadedCount = 0;
    const bank: ArenaSpriteBank = {
      fighter: fighterImg ? (loadedCount++, processChromaSprite(fighterImg, 256)) : null,
      mage: mageImg ? (loadedCount++, processChromaSprite(mageImg, 256)) : null,
      marksman: marksmanImg ? (loadedCount++, processChromaSprite(marksmanImg, 256)) : null,
      turretBlue: turretImg ? (loadedCount++, processChromaSprite(turretImg, 256, false)) : null,
      turretRed: turretImg ? processChromaSprite(turretImg, 256, true) : null,
      dragon: dragonImg ? (loadedCount++, processChromaSprite(dragonImg, 280)) : null,
      minionBlue: minionImg ? (loadedCount++, processChromaSprite(minionImg, 160, false)) : null,
      minionRed: minionImg ? processChromaSprite(minionImg, 160, true) : null,
      loadedCount,
    };
    cachedBank = bank;
    return bank;
  })();

  return loadingPromise;
}

/**
 * Vẽ sẵn nền bản đồ 2.5D phong cách Liên Quân (đường đá chạm khắc, viền tường vàng,
 * bãi cỏ rêu ấm, hang Rồng cổ ngữ) lên 1 canvas tĩnh để giữ 60fps siêu mượt.
 */
export function createArenaStaticMap(): HTMLCanvasElement {
  const map = document.createElement("canvas");
  map.width = WORLD_W;
  map.height = WORLD_H;
  const ctx = map.getContext("2d");
  if (!ctx) return map;

  // 1. Nền địa hình rừng rêu ấm kiểu Liên Quân (chuyển sắc Xanh Đồng Minh → Vàng Rêu → Đỏ Địch)
  const bg = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  bg.addColorStop(0, "#1c3329");
  bg.addColorStop(0.48, "#293a27");
  bg.addColorStop(1, "#352226");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Vệt rêu / mảng địa hình tự nhiên trên nền rừng
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i++) {
    const rx = rand() * WORLD_W;
    const ry = rand() * WORLD_H;
    const rr = 30 + rand() * 85;
    ctx.fillStyle =
      rand() < 0.5 ? "rgba(74, 108, 66, 0.14)" : "rgba(18, 28, 22, 0.2)";
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.62, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Dòng sông uốn lượn tự nhiên chảy dưới cầu đá (vẽ trước mặt đường!)
  const drawWindingRiver = (extraWidth: number, fillStyle: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.moveTo(RIVER_X_LEFT - extraWidth - 18, 0);
    ctx.bezierCurveTo(
      RIVER_X_LEFT - extraWidth + 34,
      WORLD_H * 0.28,
      RIVER_X_LEFT - extraWidth - 28,
      WORLD_H * 0.72,
      RIVER_X_LEFT - extraWidth + 16,
      WORLD_H
    );
    ctx.lineTo(RIVER_X_RIGHT + extraWidth + 16, WORLD_H);
    ctx.bezierCurveTo(
      RIVER_X_RIGHT + extraWidth - 28,
      WORLD_H * 0.72,
      RIVER_X_RIGHT + extraWidth + 34,
      WORLD_H * 0.28,
      RIVER_X_RIGHT + extraWidth - 18,
      0
    );
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  };

  // Bờ đá ẩm ướt & rêu ven sông
  drawWindingRiver(22, "rgba(26, 48, 42, 0.78)");
  drawWindingRiver(10, "rgba(54, 88, 78, 0.55)");

  const riverGrad = ctx.createLinearGradient(RIVER_X_LEFT - 20, 0, RIVER_X_RIGHT + 20, 0);
  riverGrad.addColorStop(0, "rgba(12, 92, 118, 0.85)");
  riverGrad.addColorStop(0.5, "rgba(42, 165, 212, 0.78)");
  riverGrad.addColorStop(1, "rgba(12, 92, 118, 0.85)");
  drawWindingRiver(0, riverGrad);

  // Đá cuội rải tự nhiên dọc 2 bờ sông
  for (let sy = 45; sy < WORLD_H - 40; sy += 52) {
    if (sy > LANE_Y_TOP - 30 && sy < LANE_Y_BOT + 30) continue;
    const sway = Math.sin(sy * 0.008) * 16;
    for (const bx of [RIVER_X_LEFT - 12 + sway, RIVER_X_RIGHT + 12 + sway]) {
      ctx.fillStyle = "#526068";
      ctx.beginPath();
      ctx.ellipse(bx, sy, 11 + rand() * 6, 7 + rand() * 4, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Đường chính lát đá cổ chạm khắc (bắc cầu qua dòng sông!)
  const laneH = LANE_Y_BOT - LANE_Y_TOP;
  // Tường đá viền trên & dưới có chiều sâu 2.5D
  ctx.fillStyle = "#4b4335";
  ctx.fillRect(70, LANE_Y_TOP - 18, WORLD_W - 140, laneH + 36);

  const laneGrad = ctx.createLinearGradient(0, LANE_Y_TOP, 0, LANE_Y_BOT);
  laneGrad.addColorStop(0, "#4c566a");
  laneGrad.addColorStop(0.18, "#647087");
  laneGrad.addColorStop(0.5, "#748096");
  laneGrad.addColorStop(0.82, "#606c82");
  laneGrad.addColorStop(1, "#434c5e");
  ctx.fillStyle = laneGrad;
  ctx.fillRect(80, LANE_Y_TOP, WORLD_W - 160, laneH);

  // Cầu đá cổ mạ vàng bắc ngang qua sông ở giữa bản đồ
  const bridgeX = RIVER_X_LEFT - 26;
  const bridgeW = RIVER_X_RIGHT - RIVER_X_LEFT + 52;
  ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
  ctx.fillRect(bridgeX - 6, LANE_Y_BOT + 14, bridgeW + 12, 16); // Bóng cầu đổ xuống mặt sông
  const bridgeGrad = ctx.createLinearGradient(bridgeX, 0, bridgeX + bridgeW, 0);
  bridgeGrad.addColorStop(0, "#5b6476");
  bridgeGrad.addColorStop(0.5, "#838fa6");
  bridgeGrad.addColorStop(1, "#5b6476");
  ctx.fillStyle = bridgeGrad;
  ctx.fillRect(bridgeX, LANE_Y_TOP - 8, bridgeW, laneH + 16);

  // Lan can đá chạm vàng của cầu
  ctx.fillStyle = "#9c8252";
  ctx.fillRect(bridgeX, LANE_Y_TOP - 16, bridgeW, 12);
  ctx.fillRect(bridgeX, LANE_Y_BOT + 4, bridgeW, 12);
  ctx.strokeStyle = "#f2d68d";
  ctx.lineWidth = 2;
  ctx.strokeRect(bridgeX, LANE_Y_TOP - 16, bridgeW, 12);
  ctx.strokeRect(bridgeX, LANE_Y_BOT + 4, bridgeW, 12);

  // 4 trụ đèn cổ ngữ ở 4 góc cầu
  for (const bx of [bridgeX + 4, bridgeX + bridgeW - 4]) {
    for (const by of [LANE_Y_TOP - 12, LANE_Y_BOT + 12]) {
      ctx.fillStyle = "#6e5c3e";
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f5d78e";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Viền mạ vàng chạm khắc 2 bên mép đường
  ctx.strokeStyle = "#c8a96a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(80, LANE_Y_TOP + 2);
  ctx.lineTo(WORLD_W - 80, LANE_Y_TOP + 2);
  ctx.moveTo(80, LANE_Y_BOT - 2);
  ctx.lineTo(WORLD_W - 80, LANE_Y_BOT - 2);
  ctx.stroke();

  // Đường vân phiến đá lát chéo kiểu đền cổ
  ctx.strokeStyle = "rgba(30, 41, 59, 0.35)";
  ctx.lineWidth = 2;
  for (let x = 140; x < WORLD_W - 140; x += 95) {
    ctx.beginPath();
    ctx.moveTo(x, LANE_Y_TOP + 6);
    ctx.lineTo(x + 24, LANE_Y_BOT - 6);
    ctx.stroke();
  }
  // Đường chỉ giữa đường
  ctx.strokeStyle = "rgba(226, 200, 145, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(160, LANE_CENTER_Y);
  ctx.lineTo(WORLD_W - 160, LANE_CENTER_Y);
  ctx.stroke();

  // Trụ đá trang trí dọc 2 mép tường đường (như ảnh 2 Liên Quân)
  for (let x = 220; x < WORLD_W - 180; x += 240) {
    if (x > RIVER_X_LEFT - 70 && x < RIVER_X_RIGHT + 70) continue;
    for (const py of [LANE_Y_TOP - 12, LANE_Y_BOT + 12]) {
      ctx.fillStyle = "#8a7858";
      ctx.beginPath();
      ctx.roundRect(x - 16, py - 10, 32, 20, 4);
      ctx.fill();
      ctx.strokeStyle = "#e0c282";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // 4. Vòng cổ ngữ trung tâm trên mặt cầu đá (Mid Crest)
  ctx.save();
  ctx.translate(1100, LANE_CENTER_Y);
  ctx.scale(1, 0.76);
  ctx.strokeStyle = "rgba(245, 212, 130, 0.65)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 76, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 5. Bệ đá Hang Rồng & Hang Bùa Đỏ (góc nghiêng 3/4)
  const drawPit = (cx: number, cy: number, r: number, color: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.72);
    const pGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, r);
    pGrad.addColorStop(0, `${color}44`);
    pGrad.addColorStop(0.75, `${color}18`);
    pGrad.addColorStop(1, "transparent");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `${color}88`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawPit(DRAGON_POS.x, DRAGON_POS.y, 125, "#f59e0b");
  drawPit(BUFF_GOLEM_POS.x, BUFF_GOLEM_POS.y, 98, "#fb923c");

  // 6. Đế Nhà Chính & Tế Đàn 2 phe (đá vàng chạm khắc)
  const drawBase = (cx: number, cy: number, color: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.75);
    const bGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 155);
    bGrad.addColorStop(0, `${color}55`);
    bGrad.addColorStop(0.7, `${color}22`);
    bGrad.addColorStop(1, "transparent");
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 155, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d9b66c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawBase(155, LANE_CENTER_Y, "#38bdf8");
  drawBase(WORLD_W - 155, LANE_CENTER_Y, "#ef4444");

  // 7. Vẽ các cụm cây cổ thụ 3/4 dọc 2 bên rìa rừng cho chiều sâu điện ảnh
  const drawForestTree = (tx: number, ty: number, scale = 1) => {
    // Bóng đổ trên mặt cỏ
    ctx.fillStyle = "rgba(4, 14, 10, 0.45)";
    ctx.beginPath();
    ctx.ellipse(tx + 8 * scale, ty + 10 * scale, 36 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Thân cây gỗ cổ thụ
    ctx.fillStyle = "#5c3d28";
    ctx.fillRect(tx - 7 * scale, ty - 26 * scale, 14 * scale, 34 * scale);
    ctx.fillStyle = "#7c5336";
    ctx.fillRect(tx - 3 * scale, ty - 26 * scale, 5 * scale, 32 * scale);
    // 3 tầng tán lá góc 3/4 có ánh nắng đỉnh
    const puffs = [
      { ox: -18, oy: -28, r: 22, c: "#123b26" },
      { ox: 18, oy: -26, r: 21, c: "#14422a" },
      { ox: 0, oy: -36, r: 26, c: "#1d5c38" },
      { ox: -10, oy: -46, r: 19, c: "#2b7846" },
      { ox: 10, oy: -44, r: 18, c: "#2f824b" },
      { ox: 0, oy: -54, r: 16, c: "#4ba35b" },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(tx + p.ox * scale, ty + p.oy * scale, p.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const treeSpots: [number, number, number][] = [
    [160, 120, 1.15], [320, 155, 1.0], [510, 110, 1.2], [690, 170, 0.95], [840, 120, 1.05],
    [1360, 125, 1.1], [1540, 165, 0.95], [1730, 115, 1.2], [1920, 155, 1.05], [2060, 120, 1.1],
    [150, 960, 1.15], [330, 920, 1.0], [520, 965, 1.15], [700, 910, 0.95], [835, 975, 1.0],
    [1370, 965, 1.05], [1545, 915, 0.95], [1740, 965, 1.2], [1930, 925, 1.05], [2065, 960, 1.1],
  ];
  for (const [tx, ty, sc] of treeSpots) {
    drawForestTree(tx, ty, sc);
  }

  // 8. Vẽ sẵn cụm bụi cỏ tàng hình tự nhiên nhiều tầng lá
  for (const b of STEALTH_BUSHES) {
    // Bóng đổ bụi cỏ
    ctx.fillStyle = "rgba(4, 15, 10, 0.45)";
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2, b.y + b.h * 0.72, b.w * 0.56, b.h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3 lớp lá rậm tự nhiên
    const colors = ["#14432a", "#1d633b", "#398a4a"];
    colors.forEach((col, layer) => {
      ctx.fillStyle = col;
      const count = 9 - layer * 2;
      for (let k = 0; k < count; k++) {
        const lx = b.x + 14 + ((b.w - 28) * k) / Math.max(1, count - 1) + (rand() - 0.5) * 14;
        const ly = b.y + b.h * (0.6 - layer * 0.14) + (rand() - 0.5) * 12;
        const lr = 16 + rand() * 11 - layer * 2;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  return map;
}
