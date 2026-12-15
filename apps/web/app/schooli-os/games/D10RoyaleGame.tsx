"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";
import { loadChromaSprite } from "./spriteUtils";

const WORLD_SIZE = 1800;
const BOT_COUNT = 15;

type WeaponId = "pistol" | "smg" | "shotgun" | "sniper";

interface WeaponSpec {
  id: WeaponId;
  name: string;
  badge: string;
  damage: number;
  cooldownMs: number;
  speed: number;
  pellets: number;
  spread: number;
  range: number;
  color: string;
}

const WEAPONS: Record<WeaponId, WeaponSpec> = {
  pistol: {
    id: "pistol",
    name: "Lục 9mm",
    badge: "PISTOL",
    damage: 20,
    cooldownMs: 280,
    speed: 680,
    pellets: 1,
    spread: 0.04,
    range: 420,
    color: "#fde047",
  },
  smg: {
    id: "smg",
    name: "MP40 Siêu Thanh",
    badge: "SMG",
    damage: 15,
    cooldownMs: 110,
    speed: 780,
    pellets: 1,
    spread: 0.1,
    range: 400,
    color: "#38bdf8",
  },
  shotgun: {
    id: "shotgun",
    name: "M1887 Shotgun",
    badge: "SHOTGUN",
    damage: 17,
    cooldownMs: 620,
    speed: 660,
    pellets: 5,
    spread: 0.34,
    range: 270,
    color: "#fb923c",
  },
  sniper: {
    id: "sniper",
    name: "AWM Hoàng Kim",
    badge: "SNIPER",
    damage: 72,
    cooldownMs: 850,
    speed: 1120,
    pellets: 1,
    spread: 0.01,
    range: 680,
    color: "#f43f5e",
  },
};

interface Fighter {
  id: string;
  name: string;
  isPlayer: boolean;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  armor: number;
  medkits: number;
  weapon: WeaponId;
  lastShotAt: number;
  recoilTimer: number;
  alive: boolean;
  aiDirAngle: number;
  aiChangeAt: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerId: string;
  damage: number;
  distLeft: number;
  color: string;
}

interface Obstacle {
  x: number;
  y: number;
  r: number;
  kind: "tree" | "rock" | "bunker";
}

interface LootDrop {
  id: string;
  x: number;
  y: number;
  kind: "weapon" | "armor" | "medkit" | "airdrop";
  weapon?: WeaponId;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface FloatPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const BOT_NAMES = [
  "Kiệt Pro", "Linh 9A", "Nam FF", "Tú Bắn Tỉa", "Huy Gánh Team",
  "Vy Xạ Thủ", "Đạt Bo Cuối", "Khánh Pro", "My Sniper", "Bình 10A1",
  "Phát Solo", "Quân Rush", "Thảo 8B", "Long Clutch", "An Top 1",
];

function createIslandMapCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = WORLD_SIZE;
  c.height = WORLD_SIZE;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  // Biển xanh quanh đảo
  ctx.fillStyle = "#0b3b54";
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  // Bãi cát vàng bao quanh đảo
  ctx.fillStyle = "#c2a878";
  ctx.beginPath();
  ctx.roundRect(44, 44, WORLD_SIZE - 88, WORLD_SIZE - 88, 120);
  ctx.fill();

  // Đất cỏ trung tâm đảo sinh tồn
  const grass = ctx.createRadialGradient(
    WORLD_SIZE / 2,
    WORLD_SIZE / 2,
    120,
    WORLD_SIZE / 2,
    WORLD_SIZE / 2,
    WORLD_SIZE * 0.56
  );
  grass.addColorStop(0, "#2f5a36");
  grass.addColorStop(0.65, "#23442a");
  grass.addColorStop(1, "#1e3724");
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.roundRect(90, 90, WORLD_SIZE - 180, WORLD_SIZE - 180, 95);
  ctx.fill();

  // Mảng cỏ sáng / đất tự nhiên
  let seed = 4049;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(74,125,68,0.16)" : "rgba(18,32,20,0.18)";
    ctx.beginPath();
    ctx.ellipse(
      140 + rand() * (WORLD_SIZE - 280),
      140 + rand() * (WORLD_SIZE - 280),
      35 + rand() * 75,
      25 + rand() * 55,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 2 trục đường nhựa / đất quân sự cắt nhau ở sân trực thăng trung tâm
  ctx.fillStyle = "#4b525c";
  ctx.fillRect(110, WORLD_SIZE / 2 - 42, WORLD_SIZE - 220, 84);
  ctx.fillRect(WORLD_SIZE / 2 - 42, 110, 84, WORLD_SIZE - 220);

  ctx.strokeStyle = "rgba(250,204,21,0.45)";
  ctx.lineWidth = 3;
  ctx.setLineDash([20, 18]);
  ctx.beginPath();
  ctx.moveTo(130, WORLD_SIZE / 2);
  ctx.lineTo(WORLD_SIZE - 130, WORLD_SIZE / 2);
  ctx.moveTo(WORLD_SIZE / 2, 130);
  ctx.lineTo(WORLD_SIZE / 2, WORLD_SIZE - 130);
  ctx.stroke();
  ctx.setLineDash([]);

  // Sân trực thăng trung tâm (Helipad H)
  ctx.fillStyle = "#374151";
  ctx.beginPath();
  ctx.arc(WORLD_SIZE / 2, WORLD_SIZE / 2, 105, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "rgba(250,204,21,0.75)";
  ctx.font = "900 72px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("H", WORLD_SIZE / 2, WORLD_SIZE / 2 + 25);

  return c;
}

export default function D10RoyaleGame() {
  const [phase, setPhase] = useState<"ready" | "playing" | "ended">("ready");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [hud, setHud] = useState({
    hp: 100,
    armor: 0,
    medkits: 1,
    weapon: "Lục 9mm",
    weaponBadge: "PISTOL",
    alive: BOT_COUNT + 1,
    kills: 0,
    zoneRadius: 840,
    dashCd: 0,
    killFeed: "",
    outsideZone: false,
  });
  const [result, setResult] = useState<{
    rank: number;
    kills: number;
    coins: number;
    xp: number;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<{
    hero: HTMLCanvasElement | null;
    enemy: HTMLCanvasElement | null;
    crate: HTMLCanvasElement | null;
  }>({ hero: null, enemy: null, crate: null });

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: 320, y: 240, down: false, active: false });
  const joyRef = useRef({ active: false, dx: 0, dy: 0, ox: 0, oy: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const touchShootRef = useRef(false);

  const stateRef = useRef<{
    fighters: Fighter[];
    bullets: Bullet[];
    obstacles: Obstacle[];
    loots: LootDrop[];
    sparks: Spark[];
    popups: FloatPopup[];
    zoneX: number;
    zoneY: number;
    zoneRadius: number;
    kills: number;
    dropTimer: number;
    dashCd: number;
    shake: number;
    camX: number;
    camY: number;
    killFeed: string;
    ended: boolean;
    gunColor: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      loadChromaSprite("/games/royale/hero.jpg", 256),
      loadChromaSprite("/games/royale/enemy.jpg", 256),
      loadChromaSprite("/games/royale/crate.jpg", 200),
    ]).then(([hero, enemy, crate]) => {
      if (mounted) spritesRef.current = { hero, enemy, crate };
    });
    if (typeof document !== "undefined" && !mapCanvasRef.current) {
      mapCanvasRef.current = createIslandMapCanvas();
    }
    return () => {
      mounted = false;
    };
  }, []);

  const startMatch = useCallback(() => {
    const profile = d10GameStore.getProfile();
    const gun = d10GameStore.getCosmeticById(profile.equipped.gunSkin);

    const obstacles: Obstacle[] = [];
    for (let i = 0; i < 48; i++) {
      const ox = 150 + Math.random() * (WORLD_SIZE - 300);
      const oy = 150 + Math.random() * (WORLD_SIZE - 300);
      if (Math.hypot(ox - WORLD_SIZE / 2, oy - WORLD_SIZE / 2) < 150) continue;
      obstacles.push({
        x: ox,
        y: oy,
        r: i % 3 === 0 ? 34 : i % 3 === 1 ? 26 : 38,
        kind: i % 3 === 0 ? "tree" : i % 3 === 1 ? "rock" : "bunker",
      });
    }

    const loots: LootDrop[] = [];
    const weaponPool: WeaponId[] = ["smg", "shotgun", "sniper", "smg", "shotgun"];
    for (let i = 0; i < 36; i++) {
      const roll = Math.random();
      loots.push({
        id: `loot-${i}`,
        x: 170 + Math.random() * (WORLD_SIZE - 340),
        y: 170 + Math.random() * (WORLD_SIZE - 340),
        kind: i < 4 ? "airdrop" : roll < 0.5 ? "weapon" : roll < 0.78 ? "medkit" : "armor",
        weapon: i < 4 ? "sniper" : roll < 0.5 ? weaponPool[i % weaponPool.length] : undefined,
      });
    }

    const player: Fighter = {
      id: "player",
      name: profile.playerName,
      isPlayer: true,
      x: WORLD_SIZE / 2 + (Math.random() - 0.5) * 380,
      y: WORLD_SIZE / 2 + (Math.random() - 0.5) * 380,
      angle: 0,
      hp: 100,
      maxHp: 100,
      armor: 20,
      medkits: 1,
      weapon: "pistol",
      lastShotAt: 0,
      recoilTimer: 0,
      alive: true,
      aiDirAngle: 0,
      aiChangeAt: 0,
    };

    const fighters: Fighter[] = [player];
    for (let i = 0; i < BOT_COUNT; i++) {
      const ang = (Math.PI * 2 * i) / BOT_COUNT;
      const dist = 420 + Math.random() * 340;
      fighters.push({
        id: `bot-${i}`,
        name: BOT_NAMES[i % BOT_NAMES.length] ?? `Bot ${i + 1}`,
        isPlayer: false,
        x: Math.min(WORLD_SIZE - 130, Math.max(130, WORLD_SIZE / 2 + Math.cos(ang) * dist)),
        y: Math.min(WORLD_SIZE - 130, Math.max(130, WORLD_SIZE / 2 + Math.sin(ang) * dist)),
        angle: Math.random() * Math.PI * 2,
        hp: 90,
        maxHp: 90,
        armor: Math.random() < 0.35 ? 35 : 0,
        medkits: 0,
        weapon: i % 4 === 0 ? "smg" : i % 6 === 0 ? "shotgun" : "pistol",
        lastShotAt: 0,
        recoilTimer: 0,
        alive: true,
        aiDirAngle: Math.random() * Math.PI * 2,
        aiChangeAt: 0,
      });
    }

    stateRef.current = {
      fighters,
      bullets: [],
      obstacles,
      loots,
      sparks: [],
      popups: [],
      zoneX: WORLD_SIZE / 2 + (Math.random() - 0.5) * 240,
      zoneY: WORLD_SIZE / 2 + (Math.random() - 0.5) * 240,
      zoneRadius: 860,
      kills: 0,
      dropTimer: 1.4,
      dashCd: 0,
      shake: 0,
      camX: player.x - 320,
      camY: player.y - 240,
      killFeed: "🪂 Đang nhảy dù xuống Đảo D10 · Nhặt Thính vàng lấy AWM!",
      ended: false,
      gunColor: gun?.color ?? "#fde047",
    };

    setResult(null);
    setIsFullscreen(true);
    setPhase("playing");
    gameSfx.playJump();
  }, []);

  const useMedkit = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const p = st.fighters[0];
    if (!p || !p.alive || p.medkits <= 0 || p.hp >= p.maxHp) return;
    p.medkits -= 1;
    p.hp = Math.min(p.maxHp, p.hp + 50);
    st.popups.push({ x: p.x, y: p.y - 46, text: "+50 HP", color: "#4ade80", life: 1.1 });
    st.killFeed = "🩹 Đã hồi 50 HP từ Túi Cứu Thương!";
    gameSfx.playCoin();
  }, []);

  const triggerDash = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended || st.dashCd > 0) return;
    const p = st.fighters[0];
    if (!p || !p.alive) return;
    st.dashCd = 4.5;
    p.x = Math.min(WORLD_SIZE - 90, Math.max(90, p.x + Math.cos(p.angle) * 125));
    p.y = Math.min(WORLD_SIZE - 90, Math.max(90, p.y + Math.sin(p.angle) * 125));
    for (let i = 0; i < 8; i++) {
      st.sparks.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 140,
        vy: (Math.random() - 0.5) * 140,
        color: "#38bdf8",
        size: 3,
        life: 0.9,
      });
    }
    gameSfx.playJump();
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === "e") useMedkit();
      if (k === "shift") triggerDash();
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [phase, useMedkit, triggerDash]);

  useEffect(() => {
    if (phase !== "playing") return;
    let rafId = 0;
    let last = performance.now();
    let hudAt = 0;

    const fire = (shooter: Fighter, now: number, st: NonNullable<typeof stateRef.current>) => {
      const spec = WEAPONS[shooter.weapon];
      if (now - shooter.lastShotAt < spec.cooldownMs) return;
      shooter.lastShotAt = now;
      shooter.recoilTimer = 0.14;
      if (shooter.isPlayer) {
        gameSfx.playShoot(shooter.weapon === "shotgun" || shooter.weapon === "sniper");
        if (shooter.weapon === "sniper" || shooter.weapon === "shotgun") st.shake = 5;
      }
      for (let i = 0; i < spec.pellets; i++) {
        const a = shooter.angle + (Math.random() - 0.5) * spec.spread;
        st.bullets.push({
          x: shooter.x + Math.cos(a) * 22,
          y: shooter.y - 22 + Math.sin(a) * 16,
          vx: Math.cos(a) * spec.speed,
          vy: Math.sin(a) * spec.speed,
          ownerId: shooter.id,
          damage: spec.damage,
          distLeft: spec.range,
          color: shooter.isPlayer ? st.gunColor : spec.color,
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (!st || !canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(320, Math.round(rect.width));
      const ch = Math.max(240, Math.round(rect.height));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const player = st.fighters[0]!;

      if (st.dropTimer > 0) {
        st.dropTimer = Math.max(0, st.dropTimer - dt);
      } else if (!st.ended) {
        st.zoneRadius = Math.max(85, st.zoneRadius - dt * 13);
        st.dashCd = Math.max(0, st.dashCd - dt);
        st.shake = Math.max(0, st.shake - dt * 24);

        // Di chuyển người chơi
        let mx = joyRef.current.dx;
        let my = joyRef.current.dy;
        if (keysRef.current["w"] || keysRef.current["arrowup"]) my -= 1;
        if (keysRef.current["s"] || keysRef.current["arrowdown"]) my += 1;
        if (keysRef.current["a"] || keysRef.current["arrowleft"]) mx -= 1;
        if (keysRef.current["d"] || keysRef.current["arrowright"]) mx += 1;
        const mLen = Math.hypot(mx, my);
        if (mLen > 0.06) {
          player.x = Math.min(WORLD_SIZE - 80, Math.max(80, player.x + (mx / mLen) * 215 * dt));
          player.y = Math.min(WORLD_SIZE - 80, Math.max(80, player.y + (my / mLen) * 215 * dt));
        }

        // Ngắm bắn (Auto-aim trên Mobile hoặc Chuột trên PC)
        if (touchShootRef.current || keysRef.current[" "]) {
          let nearest: Fighter | null = null;
          let bestD = 520;
          for (const f of st.fighters) {
            if (!f.alive || f.isPlayer) continue;
            const d = Math.hypot(f.x - player.x, f.y - player.y);
            if (d < bestD) {
              bestD = d;
              nearest = f;
            }
          }
          if (nearest) {
            player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
          } else if (mLen > 0.1) {
            player.angle = Math.atan2(my, mx);
          }
          fire(player, now, st);
        } else if (mouseRef.current.active) {
          player.angle = Math.atan2(mouseRef.current.y - (player.y - st.camY), mouseRef.current.x - (player.x - st.camX));
          if (mouseRef.current.down) fire(player, now, st);
        } else if (mLen > 0.1) {
          player.angle = Math.atan2(my, mx);
        }

        // Nhặt vật phẩm & Rương thính Airdrop
        st.loots = st.loots.filter((loot) => {
          for (const f of st.fighters) {
            if (!f.alive) continue;
            if (Math.hypot(f.x - loot.x, f.y - loot.y) < 34) {
              if (loot.kind === "airdrop") {
                f.weapon = "sniper";
                f.armor = 90;
                f.medkits += 2;
                if (f.isPlayer) {
                  st.killFeed = "📦 Mở THÍNH AIRDROP! Nhận AWM Hoàng Kim + Giáp Lv3!";
                  st.popups.push({ x: f.x, y: f.y - 52, text: "📦 AWM + GIÁP LV3!", color: "#fde047", life: 1.4 });
                  gameSfx.playVictory();
                }
              } else if (loot.kind === "weapon" && loot.weapon) {
                f.weapon = loot.weapon;
                if (f.isPlayer) {
                  st.killFeed = `🔫 Trang bị ${WEAPONS[loot.weapon].name}!`;
                  st.popups.push({ x: f.x, y: f.y - 46, text: WEAPONS[loot.weapon].name, color: "#38bdf8", life: 1.1 });
                  gameSfx.playCoin();
                }
              } else if (loot.kind === "armor") {
                f.armor = Math.min(90, f.armor + 45);
                if (f.isPlayer) {
                  st.popups.push({ x: f.x, y: f.y - 46, text: "+45 GIÁP", color: "#38bdf8", life: 1 });
                  gameSfx.playCoin();
                }
              } else if (loot.kind === "medkit") {
                f.medkits += 1;
                if (f.isPlayer) {
                  st.popups.push({ x: f.x, y: f.y - 46, text: "+1 TÚI MÁU", color: "#4ade80", life: 1 });
                  gameSfx.playCoin();
                }
              }
              return false;
            }
          }
          return true;
        });

        // AI Bot chạy bo & đấu súng
        for (const f of st.fighters) {
          f.recoilTimer = Math.max(0, f.recoilTimer - dt);
          if (!f.alive) continue;

          if (!f.isPlayer) {
            const dZone = Math.hypot(f.x - st.zoneX, f.y - st.zoneY);
            let moveA = f.aiDirAngle;
            if (dZone > st.zoneRadius - 55) {
              moveA = Math.atan2(st.zoneY - f.y, st.zoneX - f.x);
            } else if (now > f.aiChangeAt) {
              f.aiDirAngle = Math.random() * Math.PI * 2;
              f.aiChangeAt = now + 1100 + Math.random() * 1600;
              moveA = f.aiDirAngle;
            }
            f.x = Math.min(WORLD_SIZE - 80, Math.max(80, f.x + Math.cos(moveA) * 126 * dt));
            f.y = Math.min(WORLD_SIZE - 80, Math.max(80, f.y + Math.sin(moveA) * 126 * dt));

            let target: Fighter | null = null;
            let bestD = 360;
            for (const o of st.fighters) {
              if (!o.alive || o.id === f.id) continue;
              const d = Math.hypot(o.x - f.x, o.y - f.y);
              if (d < bestD) {
                bestD = d;
                target = o;
              }
            }
            if (target) {
              f.angle = Math.atan2(target.y - f.y, target.x - f.x) + (Math.random() - 0.5) * 0.24;
              if (Math.random() < 0.35) fire(f, now, st);
            } else {
              f.angle = moveA;
            }
          }

          // Đẩy khỏi vật cản cứng (đá / boong-ke)
          for (const ob of st.obstacles) {
            if (ob.kind === "tree") continue;
            const dx = f.x - ob.x;
            const dy = f.y - ob.y;
            const d = Math.hypot(dx, dy);
            const minD = ob.r + 18;
            if (d > 0 && d < minD) {
              f.x = ob.x + (dx / d) * minD;
              f.y = ob.y + (dy / d) * minD;
            }
          }

          // Sát thương ngoài vòng bo
          if (Math.hypot(f.x - st.zoneX, f.y - st.zoneY) > st.zoneRadius) {
            f.hp -= dt * 9.5;
            if (f.hp <= 0) {
              f.alive = false;
              if (!f.isPlayer) st.killFeed = `☠️ ${f.name} gục ngoài vòng bo`;
            }
          }
        }

        // Đạn bay & va chạm
        const nextBullets: Bullet[] = [];
        for (const b of st.bullets) {
          const sx = b.vx * dt;
          const sy = b.vy * dt;
          b.x += sx;
          b.y += sy;
          b.distLeft -= Math.hypot(sx, sy);
          if (b.distLeft <= 0 || b.x < 40 || b.y < 40 || b.x > WORLD_SIZE - 40 || b.y > WORLD_SIZE - 40) {
            continue;
          }
          let blocked = false;
          for (const ob of st.obstacles) {
            if (ob.kind !== "tree" && Math.hypot(b.x - ob.x, b.y - ob.y) < ob.r) {
              blocked = true;
              break;
            }
          }
          if (blocked) continue;

          let hit = false;
          for (const f of st.fighters) {
            if (!f.alive || f.id === b.ownerId) continue;
            if (Math.hypot(b.x - f.x, b.y - (f.y - 22)) < 24) {
              hit = true;
              const abs = f.armor > 0 ? b.damage * 0.45 : 0;
              f.armor = Math.max(0, f.armor - abs);
              const dealt = Math.round(b.damage - abs);
              f.hp -= dealt;
              if (f.isPlayer || b.ownerId === "player") {
                st.popups.push({
                  x: f.x,
                  y: f.y - 54,
                  text: `-${dealt}`,
                  color: f.isPlayer ? "#f87171" : "#fde047",
                  life: 0.9,
                });
              }
              for (let k = 0; k < 5; k++) {
                st.sparks.push({
                  x: b.x,
                  y: b.y,
                  vx: (Math.random() - 0.5) * 160,
                  vy: (Math.random() - 0.5) * 160,
                  color: b.color,
                  size: 3,
                  life: 0.8,
                });
              }
              if (f.isPlayer) gameSfx.playHit();
              if (f.hp <= 0) {
                f.alive = false;
                if (b.ownerId === "player") {
                  st.kills += 1;
                  st.shake = 8;
                  st.killFeed = `🎯 BOOYAH KILL! Bạn hạ gục ${f.name}!`;
                  gameSfx.playVictory();
                } else if (f.isPlayer) {
                  st.killFeed = "💥 Bạn đã bị hạ gục!";
                } else {
                  st.killFeed = `🔫 ${f.name} bị loại`;
                }
              }
              break;
            }
          }
          if (!hit) nextBullets.push(b);
        }
        st.bullets = nextBullets;

        // Kết thúc trận
        const aliveList = st.fighters.filter((f) => f.alive);
        if (!player.alive || aliveList.length <= 1) {
          st.ended = true;
          const rank = player.alive ? 1 : aliveList.length + 1;
          if (rank === 1) gameSfx.playVictory();
          const rew = d10GameStore.recordRoyaleResult(rank, st.kills);
          setResult({ rank, kills: st.kills, coins: rew.coins, xp: rew.xp });
          setPhase("ended");
        }
      }

      // Camera mượt theo nhân vật
      const targetCamX = Math.min(WORLD_SIZE - cw, Math.max(0, player.x - cw / 2));
      const targetCamY = Math.min(WORLD_SIZE - ch, Math.max(0, player.y - ch / 2));
      st.camX += (targetCamX - st.camX) * Math.min(1, dt * 8);
      st.camY += (targetCamY - st.camY) * Math.min(1, dt * 8);
      const shakeX = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
      const shakeY = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;

      // ==================== RENDER 2.5D BATTLE ROYALE ====================
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#0b3b54";
        ctx.fillRect(0, 0, cw, ch);

        ctx.save();
        ctx.translate(-st.camX + shakeX, -st.camY + shakeY);

        if (mapCanvasRef.current) {
          ctx.drawImage(mapCanvasRef.current, 0, 0);
        }

        // Vật cản đá & boong-ke quân sự 2.5D
        for (const ob of st.obstacles) {
          if (ob.kind === "tree") continue;
          ctx.fillStyle = "rgba(0,0,0,0.38)";
          ctx.beginPath();
          ctx.ellipse(ob.x + 6, ob.y + 8, ob.r + 4, ob.r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          if (ob.kind === "bunker") {
            ctx.fillStyle = "#52525b";
            ctx.beginPath();
            ctx.roundRect(ob.x - ob.r, ob.y - ob.r * 0.72, ob.r * 2, ob.r * 1.44, 8);
            ctx.fill();
            ctx.fillStyle = "#71717a";
            ctx.beginPath();
            ctx.roundRect(ob.x - ob.r + 5, ob.y - ob.r * 0.72 + 4, ob.r * 2 - 10, ob.r * 1.1, 6);
            ctx.fill();
            ctx.strokeStyle = "#a1a1aa";
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            ctx.fillStyle = "#64748b";
            ctx.beginPath();
            ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#94a3b8";
            ctx.beginPath();
            ctx.arc(ob.x - 5, ob.y - 6, ob.r * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Vật phẩm Loot & Rương Thính Airdrop Sprite
        const sprites = spritesRef.current;
        for (const loot of st.loots) {
          if (loot.kind === "airdrop") {
            // Cột sáng vàng phát tín hiệu Thính
            ctx.save();
            ctx.strokeStyle = "rgba(250,204,21,0.7)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(loot.x, loot.y + 4, 26 + Math.sin(now / 180) * 5, 0, Math.PI * 2);
            ctx.stroke();
            if (sprites.crate) {
              const aspect = sprites.crate.width / sprites.crate.height;
              const h = 48;
              ctx.drawImage(sprites.crate, loot.x - (h * aspect) / 2, loot.y - h + 10, h * aspect, h);
            }
            ctx.restore();
          } else {
            ctx.fillStyle =
              loot.kind === "weapon" ? "#f59e0b" : loot.kind === "armor" ? "#38bdf8" : "#22c55e";
            ctx.beginPath();
            ctx.roundRect(loot.x - 12, loot.y - 12, 24, 24, 7);
            ctx.fill();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = "#020617";
            ctx.font = "900 12px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(loot.kind === "weapon" ? "🔫" : loot.kind === "armor" ? "🛡️" : "✚", loot.x, loot.y + 4);
          }
        }

        // Chiến binh (Y-sort để đứng đúng chiều sâu 2.5D)
        const sortedFighters = [...st.fighters]
          .filter((f) => f.alive)
          .sort((a, b) => a.y - b.y);

        for (const f of sortedFighters) {
          const sprite = f.isPlayer ? sprites.hero : sprites.enemy;
          const dropScale = f.isPlayer && st.dropTimer > 0 ? 1 + st.dropTimer * 0.75 : 1;

          // Bóng đổ + vòng chân
          ctx.fillStyle = "rgba(2, 6, 23, 0.5)";
          ctx.beginPath();
          ctx.ellipse(f.x, f.y + 8, 22, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          if (f.isPlayer) {
            ctx.save();
            ctx.translate(f.x, f.y + 8);
            ctx.scale(1, 0.5);
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, 0, 26, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          if (sprite && sprite.width > 0) {
            const h = (f.isPlayer ? 82 : 74) * dropScale;
            const w = h * (sprite.width / sprite.height);
            const flip = Math.cos(f.angle) < -0.05;
            const bob = -Math.abs(Math.sin(now / 110 + f.x * 0.04)) * 3.5;
            ctx.save();
            ctx.translate(f.x, f.y + 10 + bob);
            if (flip) ctx.scale(-1, 1);
            ctx.drawImage(sprite, -w / 2, -h, w, h);
            ctx.restore();

            // Vẽ dù khi đang rơi từ máy bay
            if (f.isPlayer && st.dropTimer > 0) {
              ctx.fillStyle = "#f97316";
              ctx.beginPath();
              ctx.arc(f.x, f.y - h - 18, 36, Math.PI, 0);
              ctx.fill();
              ctx.strokeStyle = "#e2e8f0";
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(f.x - 32, f.y - h - 18);
              ctx.lineTo(f.x - 6, f.y - h + 10);
              ctx.moveTo(f.x + 32, f.y - h - 18);
              ctx.lineTo(f.x + 6, f.y - h + 10);
              ctx.stroke();
            }
          }

          // Thanh máu & tên trên đầu
          const barW = f.isPlayer ? 64 : 46;
          const barY = f.y - (f.isPlayer ? 82 : 74);
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.strokeStyle = "#020617";
          ctx.lineWidth = 3;
          ctx.strokeText(f.name, f.x, barY - 4);
          ctx.fillStyle = f.isPlayer ? "#fef08a" : "#fca5a5";
          ctx.fillText(f.name, f.x, barY - 4);

          ctx.fillStyle = "rgba(2,6,23,0.85)";
          ctx.fillRect(f.x - barW / 2 - 1, barY - 1, barW + 2, 7);
          ctx.fillStyle = f.isPlayer ? "#22c55e" : "#ef4444";
          ctx.fillRect(f.x - barW / 2, barY, barW * Math.max(0, f.hp / f.maxHp), 5);
        }

        // Đạn tracer rực sáng
        for (const b of st.bullets) {
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 3.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028);
          ctx.stroke();
        }

        // Tán cây 3 tầng lá (mờ nhẹ khi đứng dưới)
        for (const ob of st.obstacles) {
          if (ob.kind !== "tree") continue;
          const under = Math.hypot(player.x - ob.x, player.y - ob.y) < ob.r + 20;
          ctx.save();
          ctx.globalAlpha = under ? 0.42 : 0.9;
          ctx.fillStyle = "#123b24";
          ctx.beginPath();
          ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1f633a";
          ctx.beginPath();
          ctx.arc(ob.x - 6, ob.y - 8, ob.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3ba35c";
          ctx.beginPath();
          ctx.arc(ob.x - 10, ob.y - 13, ob.r * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Tia lửa & Số sát thương
        st.sparks = st.sparks.filter((s) => s.life > 0);
        for (const s of st.sparks) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt * 2.8;
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        st.popups = st.popups.filter((p) => p.life > 0);
        for (const p of st.popups) {
          p.y -= dt * 40;
          p.life -= dt * 1.2;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.font = "900 13px sans-serif";
          ctx.textAlign = "center";
          ctx.strokeStyle = "#020617";
          ctx.lineWidth = 3;
          ctx.strokeText(p.text, p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
        }
        ctx.globalAlpha = 1;

        // Vòng bo thu hẹp đỏ rực
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(st.zoneX, st.zoneY, st.zoneRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();

        // Minimap góc trái trên
        const mm = 96;
        const mmX = 12;
        const mmY = 48;
        ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
        ctx.fillRect(mmX, mmY, mm, mm);
        ctx.strokeStyle = "rgba(148,163,184,0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mmX, mmY, mm, mm);

        const scale = mm / WORLD_SIZE;
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mmX + st.zoneX * scale, mmY + st.zoneY * scale, st.zoneRadius * scale, 0, Math.PI * 2);
        ctx.stroke();

        // Chấm thính vàng trên minimap
        for (const l of st.loots) {
          if (l.kind !== "airdrop") continue;
          ctx.fillStyle = "#facc15";
          ctx.fillRect(mmX + l.x * scale - 2, mmY + l.y * scale - 2, 4, 4);
        }
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(mmX + player.x * scale, mmY + player.y * scale, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (now - hudAt > 120) {
        hudAt = now;
        const spec = WEAPONS[player.weapon];
        setHud({
          hp: Math.max(0, Math.round(player.hp)),
          armor: Math.round(player.armor),
          medkits: player.medkits,
          weapon: spec.name,
          weaponBadge: spec.badge,
          alive: st.fighters.filter((f) => f.alive).length,
          kills: st.kills,
          zoneRadius: Math.round(st.zoneRadius),
          dashCd: Number(st.dashCd.toFixed(1)),
          killFeed: st.killFeed,
          outsideZone: Math.hypot(player.x - st.zoneX, player.y - st.zoneY) > st.zoneRadius,
        });
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyRef.current = {
      active: true,
      dx: 0,
      dy: 0,
      ox: rect.left + rect.width / 2,
      oy: rect.top + rect.height / 2,
    };
    updateJoy(e.clientX, e.clientY);
  };

  const updateJoy = (cx: number, cy: number) => {
    const dx = cx - joyRef.current.ox;
    const dy = cy - joyRef.current.oy;
    const dist = Math.hypot(dx, dy);
    const maxR = 36;
    const cl = Math.min(maxR, dist);
    const nx = dist > 0 ? (dx / dist) * (cl / maxR) : 0;
    const ny = dist > 0 ? (dy / dist) * (cl / maxR) : 0;
    joyRef.current.dx = nx;
    joyRef.current.dy = ny;
    setJoyKnob({ x: nx * maxR, y: ny * maxR });
  };

  const endJoy = () => {
    joyRef.current.active = false;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
    setJoyKnob({ x: 0, y: 0 });
  };

  const profile = d10GameStore.getProfile();

  if (phase === "ready") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            position: "relative",
            borderRadius: 16,
            overflow: "hidden",
            border: "2px solid #f97316",
            boxShadow: "0 12px 28px rgba(249,115,22,0.3)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/games/royale/splash.jpg"
            alt="D10 Royale"
            style={{ width: "100%", height: 175, objectFit: "cover", display: "block" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(2,6,23,0.2) 0%, rgba(2,6,23,0.92) 100%)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ background: "#ef4444", color: "#fff", fontSize: 10, fontWeight: 900, padding: "3px 8px", borderRadius: 999 }}>
                🪂 BATTLE ROYALE · 16 NGƯỜI
              </span>
              <span style={{ background: "rgba(2,6,23,0.75)", color: "#fde047", fontSize: 10.5, fontWeight: 800, padding: "3px 8px", borderRadius: 999 }}>
                👑 Top 1: {profile.stats.royaleWins} · 🎯 {profile.stats.royaleKills} Kills
              </span>
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>D10 ROYALE · ĐẢO SINH TỒN</div>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>
                Nhảy dù · Săn Thính AWM Hoàng Kim · Chạy vòng bo · Booyah Top 1!
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={startMatch}
          style={{
            border: "none",
            borderRadius: 13,
            padding: "12px 16px",
            background: "linear-gradient(135deg, #f97316, #ef4444)",
            color: "#fff",
            fontWeight: 900,
            fontSize: 14,
            cursor: "pointer",
            boxShadow: "0 10px 24px rgba(239,68,68,0.4)",
          }}
        >
          🚀 NHẢY DÙ CHIẾN ĐẤU (TOÀN MÀN HÌNH)
        </button>
      </div>
    );
  }

  const battleView = (
    <div
      style={
        isFullscreen
          ? {
              position: "fixed",
              inset: 0,
              zIndex: 999999,
              background: "#020617",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              userSelect: "none",
            }
          : {
              position: "relative",
              height: 450,
              borderRadius: 14,
              overflow: "hidden",
              background: "#020617",
              userSelect: "none",
            }
      }
    >
      <canvas
        ref={canvasRef}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mouseRef.current.x = e.clientX - r.left;
          mouseRef.current.y = e.clientY - r.top;
          mouseRef.current.active = true;
        }}
        onMouseDown={() => {
          mouseRef.current.down = true;
        }}
        onMouseUp={() => {
          mouseRef.current.down = false;
        }}
        onMouseLeave={() => {
          mouseRef.current.down = false;
        }}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", cursor: "crosshair", touchAction: "none" }}
      />

      {/* Viền đỏ cảnh báo ngoài bo */}
      {hud.outsideZone && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            border: "6px solid rgba(244,63,94,0.65)",
            pointerEvents: "none",
            zIndex: 12,
          }}
        />
      )}

      {/* Top HUD */}
      <div
        style={{
          position: "relative",
          zIndex: 15,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "7px 12px",
          background: "linear-gradient(180deg, rgba(2,6,23,0.9), rgba(2,6,23,0.2))",
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ background: "rgba(239,68,68,0.25)", border: "1px solid #f87171", padding: "2px 8px", borderRadius: 999 }}>
            👤 Còn sống: {hud.alive}
          </span>
          <span style={{ color: "#fde047" }}>🎯 Kills: {hud.kills}</span>
          <span style={{ color: "#93c5fd", fontSize: 11 }}>Bo: {hud.zoneRadius}m</span>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setIsFullscreen((f) => !f)} style={miniTopBtn("#0ea5e9")}>
            {isFullscreen ? "⤡ Thu nhỏ" : "⤢ Toàn MH"}
          </button>
          <button
            onClick={() => {
              setIsFullscreen(false);
              setPhase("ready");
            }}
            style={miniTopBtn("#ef4444")}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Kill Feed giữa trên */}
      {hud.killFeed && (
        <div
          style={{
            position: "absolute",
            top: 48,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 16,
            background: "rgba(2,6,23,0.82)",
            border: "1px solid rgba(250,204,21,0.45)",
            color: "#fde047",
            borderRadius: 999,
            padding: "4px 14px",
            fontSize: 11.5,
            fontWeight: 800,
            pointerEvents: "none",
          }}
        >
          {hud.killFeed}
        </div>
      )}

      {/* Joystick 360° Trái */}
      <div style={{ position: "absolute", left: 18, bottom: 18, zIndex: 15 }}>
        <div
          onPointerDown={handleJoyStart}
          onPointerMove={(e) => {
            if (joyRef.current.active) updateJoy(e.clientX, e.clientY);
          }}
          onPointerUp={endJoy}
          onPointerCancel={endJoy}
          style={{
            width: 102,
            height: 102,
            borderRadius: 999,
            background: "rgba(15,23,42,0.55)",
            border: "2px solid rgba(148,163,184,0.45)",
            display: "grid",
            placeItems: "center",
            touchAction: "none",
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              background: "radial-gradient(circle, #fb923c, #dc2626)",
              border: "2px solid #fef08a",
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              pointerEvents: "none",
            }}
          />
        </div>
      </div>

      {/* Thanh máu, giáp & vũ khí giữa dưới */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 16,
          transform: "translateX(-50%)",
          zIndex: 15,
          width: 210,
          background: "rgba(2,6,23,0.85)",
          border: "1px solid rgba(148,163,184,0.3)",
          borderRadius: 12,
          padding: "6px 10px",
          fontSize: 11,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}>
          <span>🔫 {hud.weapon}</span>
          <span style={{ color: "#38bdf8" }}>🛡️ {hud.armor}</span>
        </div>
        <div style={{ height: 7, borderRadius: 999, background: "#1e293b", overflow: "hidden", marginTop: 4 }}>
          <div style={{ width: `${hud.hp}%`, height: "100%", background: hud.hp > 35 ? "#22c55e" : "#ef4444" }} />
        </div>
      </div>

      {/* Cụm nút Bắn / Lướt / Hồi máu góc phải */}
      <div style={{ position: "absolute", right: 16, bottom: 16, zIndex: 15, display: "flex", alignItems: "flex-end", gap: 10 }}>
        <button
          onClick={useMedkit}
          disabled={hud.medkits <= 0}
          style={{
            width: 48,
            height: 48,
            borderRadius: 999,
            border: "2px solid #fff",
            background: hud.medkits > 0 ? "#16a34a" : "#334155",
            color: "#fff",
            fontWeight: 900,
            fontSize: 11,
            cursor: hud.medkits > 0 ? "pointer" : "not-allowed",
          }}
        >
          🩹{hud.medkits}
        </button>
        <button
          onClick={triggerDash}
          disabled={hud.dashCd > 0}
          style={{
            width: 50,
            height: 50,
            borderRadius: 999,
            border: "2px solid #fff",
            background: hud.dashCd > 0 ? "#334155" : "#0ea5e9",
            color: "#fff",
            fontWeight: 900,
            fontSize: 12,
            cursor: hud.dashCd > 0 ? "not-allowed" : "pointer",
          }}
        >
          {hud.dashCd > 0 ? hud.dashCd : "💨"}
        </button>
        <button
          onPointerDown={() => (touchShootRef.current = true)}
          onPointerUp={() => (touchShootRef.current = false)}
          onPointerLeave={() => (touchShootRef.current = false)}
          style={{
            width: 74,
            height: 74,
            borderRadius: 999,
            border: "2.5px solid #fef08a",
            background: "radial-gradient(circle, #f97316, #b91c1c)",
            color: "#fff",
            fontWeight: 900,
            fontSize: 14,
            cursor: "pointer",
            boxShadow: "0 0 22px rgba(239,68,68,0.65)",
            touchAction: "none",
          }}
        >
          🔥 BẮN
        </button>
      </div>

      {/* Tổng kết Booyah */}
      {phase === "ended" && result && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 40,
            background: "rgba(2,6,23,0.9)",
            backdropFilter: "blur(8px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            textAlign: "center",
            padding: 20,
          }}
        >
          <div style={{ fontSize: 48 }}>{result.rank === 1 ? "👑" : "🪂"}</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: result.rank === 1 ? "#fde047" : "#f8fafc" }}>
            {result.rank === 1 ? "BOOYAH! TOP 1!" : `HẠNG #${result.rank} / 16`}
          </div>
          <div style={{ fontSize: 13.5, color: "#93c5fd", fontWeight: 700 }}>
            Hạ gục: {result.kills} · +{result.coins} Xu chung · +{result.xp} XP Season Pass
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button onClick={startMatch} style={endBtn("linear-gradient(135deg, #f97316, #ef4444)")}>
              🔄 Nhảy dù trận mới
            </button>
            <button
              onClick={() => {
                setIsFullscreen(false);
                setPhase("ready");
              }}
              style={endBtn("#334155")}
            >
              Về Sảnh
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(battleView, document.body);
  }
  return battleView;
}

const miniTopBtn = (bg: string): React.CSSProperties => ({
  border: "none",
  borderRadius: 8,
  background: bg,
  color: "#fff",
  padding: "4px 9px",
  fontSize: 11,
  fontWeight: 800,
  cursor: "pointer",
});

const endBtn = (bg: string): React.CSSProperties => ({
  border: "none",
  borderRadius: 12,
  padding: "11px 20px",
  background: bg,
  color: "#fff",
  fontWeight: 900,
  cursor: "pointer",
});
