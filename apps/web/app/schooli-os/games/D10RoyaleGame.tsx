"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";

const WORLD_SIZE = 1500;
const BOT_COUNT = 15;

type WeaponId = "pistol" | "smg" | "shotgun" | "sniper";

interface WeaponSpec {
  id: WeaponId;
  name: string;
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
    damage: 18,
    cooldownMs: 300,
    speed: 10,
    pellets: 1,
    spread: 0.05,
    range: 360,
    color: "#fde047",
  },
  smg: {
    id: "smg",
    name: "Tiểu liên SMG",
    damage: 13,
    cooldownMs: 115,
    speed: 11.5,
    pellets: 1,
    spread: 0.11,
    range: 340,
    color: "#38bdf8",
  },
  shotgun: {
    id: "shotgun",
    name: "Shotgun 5 tia",
    damage: 14,
    cooldownMs: 650,
    speed: 9.5,
    pellets: 5,
    spread: 0.34,
    range: 220,
    color: "#fb923c",
  },
  sniper: {
    id: "sniper",
    name: "Súng ngắm AWM",
    damage: 58,
    cooldownMs: 900,
    speed: 17,
    pellets: 1,
    spread: 0.01,
    range: 560,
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
  alive: boolean;
  color: string;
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
  kind: "tree" | "rock";
}

interface LootDrop {
  id: string;
  x: number;
  y: number;
  kind: "weapon" | "armor" | "medkit";
  weapon?: WeaponId;
}

const BOT_NAMES = [
  "Kiệt Pro", "Linh 9A", "Nam FF", "Tú Bắn Tỉa", "Huy Gánh Team",
  "Vy Xạ Thủ", "Đạt Bo Cuối", "Khánh Pro", "My Sniper", "Bình 10A1",
  "Phát Solo", "Quân Rush", "Thảo 8B", "Long Clutch", "An Top 1",
];

export default function D10RoyaleGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "ended">("ready");
  const [hud, setHud] = useState({
    hp: 100,
    armor: 0,
    medkits: 1,
    weapon: "Lục 9mm",
    alive: BOT_COUNT + 1,
    kills: 0,
    zoneRadius: 720,
    dropSeconds: 1.2,
    killFeed: "",
  });
  const [result, setResult] = useState<{
    rank: number;
    kills: number;
    coins: number;
    xp: number;
  } | null>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: 180, y: 180, down: false });
  const touchMoveRef = useRef({ dx: 0, dy: 0 });
  const touchShootRef = useRef(false);

  const stateRef = useRef<{
    fighters: Fighter[];
    bullets: Bullet[];
    obstacles: Obstacle[];
    loots: LootDrop[];
    zoneX: number;
    zoneY: number;
    zoneRadius: number;
    kills: number;
    dropTimer: number;
    killFeed: string;
    ended: boolean;
    gunColor: string;
  } | null>(null);

  const startMatch = useCallback(() => {
    const profile = d10GameStore.getProfile();
    const skin = d10GameStore.getCosmeticById(profile.equipped.skin);
    const gun = d10GameStore.getCosmeticById(profile.equipped.gunSkin);

    const obstacles: Obstacle[] = [];
    for (let i = 0; i < 42; i++) {
      obstacles.push({
        x: 120 + Math.random() * (WORLD_SIZE - 240),
        y: 120 + Math.random() * (WORLD_SIZE - 240),
        r: i % 2 === 0 ? 28 + Math.random() * 14 : 20 + Math.random() * 10,
        kind: i % 2 === 0 ? "tree" : "rock",
      });
    }

    const loots: LootDrop[] = [];
    const weaponPool: WeaponId[] = ["smg", "shotgun", "sniper", "smg", "shotgun"];
    for (let i = 0; i < 34; i++) {
      const roll = Math.random();
      loots.push({
        id: `loot-${i}`,
        x: 140 + Math.random() * (WORLD_SIZE - 280),
        y: 140 + Math.random() * (WORLD_SIZE - 280),
        kind: roll < 0.5 ? "weapon" : roll < 0.78 ? "medkit" : "armor",
        weapon:
          roll < 0.5
            ? weaponPool[i % weaponPool.length]
            : undefined,
      });
    }

    const player: Fighter = {
      id: "player",
      name: profile.playerName,
      isPlayer: true,
      x: WORLD_SIZE / 2 + (Math.random() - 0.5) * 320,
      y: WORLD_SIZE / 2 + (Math.random() - 0.5) * 320,
      angle: 0,
      hp: 100,
      maxHp: 100,
      armor: 0,
      medkits: 1,
      weapon: "pistol",
      lastShotAt: 0,
      alive: true,
      color: skin?.color ?? "#38bdf8",
      aiDirAngle: 0,
      aiChangeAt: 0,
    };

    const fighters: Fighter[] = [player];
    for (let i = 0; i < BOT_COUNT; i++) {
      const ang = (Math.PI * 2 * i) / BOT_COUNT;
      const dist = 360 + Math.random() * 320;
      fighters.push({
        id: `bot-${i}`,
        name: BOT_NAMES[i % BOT_NAMES.length] ?? `Bot ${i + 1}`,
        isPlayer: false,
        x: Math.min(WORLD_SIZE - 90, Math.max(90, WORLD_SIZE / 2 + Math.cos(ang) * dist)),
        y: Math.min(WORLD_SIZE - 90, Math.max(90, WORLD_SIZE / 2 + Math.sin(ang) * dist)),
        angle: Math.random() * Math.PI * 2,
        hp: 85,
        maxHp: 85,
        armor: Math.random() < 0.3 ? 35 : 0,
        medkits: 0,
        weapon: i % 5 === 0 ? "smg" : i % 7 === 0 ? "shotgun" : "pistol",
        lastShotAt: 0,
        alive: true,
        color: "#f87171",
        aiDirAngle: Math.random() * Math.PI * 2,
        aiChangeAt: 0,
      });
    }

    stateRef.current = {
      fighters,
      bullets: [],
      obstacles,
      loots,
      zoneX: WORLD_SIZE / 2 + (Math.random() - 0.5) * 180,
      zoneY: WORLD_SIZE / 2 + (Math.random() - 0.5) * 180,
      zoneRadius: 740,
      kills: 0,
      dropTimer: 1.2,
      killFeed: "🪂 Đang nhảy dù xuống đảo D10!",
      ended: false,
      gunColor: gun?.color ?? "#fde047",
    };

    setResult(null);
    setPhase("playing");
    gameSfx.playJump();
  }, []);

  const useMedkit = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const player = st.fighters[0];
    if (!player || !player.alive || player.medkits <= 0 || player.hp >= player.maxHp) {
      return;
    }
    player.medkits -= 1;
    player.hp = Math.min(player.maxHp, player.hp + 48);
    st.killFeed = "🩹 Đã dùng túi cứu thương (+48 HP)";
    gameSfx.playCoin();
  }, []);

  // Bàn phím PC
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === "e") useMedkit();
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
  }, [useMedkit]);

  // Vòng lặp game 60fps
  useEffect(() => {
    if (phase !== "playing") return;
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAt = 0;

    const fireWeapon = (shooter: Fighter, now: number, bullets: Bullet[], customColor?: string) => {
      const spec = WEAPONS[shooter.weapon];
      if (now - shooter.lastShotAt < spec.cooldownMs) return;
      shooter.lastShotAt = now;
      if (shooter.isPlayer) {
        gameSfx.playShoot(shooter.weapon === "shotgun" || shooter.weapon === "sniper");
      }
      for (let i = 0; i < spec.pellets; i++) {
        const offset = (Math.random() - 0.5) * spec.spread;
        const a = shooter.angle + offset;
        bullets.push({
          x: shooter.x + Math.cos(a) * 18,
          y: shooter.y + Math.sin(a) * 18,
          vx: Math.cos(a) * spec.speed,
          vy: Math.sin(a) * spec.speed,
          ownerId: shooter.id,
          damage: spec.damage,
          distLeft: spec.range,
          color: shooter.isPlayer && customColor ? customColor : spec.color,
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (!st || !canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const player = st.fighters[0]!;
      const cw = canvas.width;
      const ch = canvas.height;

      // 1. Giai đoạn nhảy dù
      if (st.dropTimer > 0) {
        st.dropTimer = Math.max(0, st.dropTimer - dt);
      } else if (!st.ended) {
        // 2. Vòng bo thu hẹp liên tục
        st.zoneRadius = Math.max(70, st.zoneRadius - dt * 11.5);

        // 3. Di chuyển người chơi
        let mx = touchMoveRef.current.dx;
        let my = touchMoveRef.current.dy;
        if (keysRef.current["w"] || keysRef.current["arrowup"]) my -= 1;
        if (keysRef.current["s"] || keysRef.current["arrowdown"]) my += 1;
        if (keysRef.current["a"] || keysRef.current["arrowleft"]) mx -= 1;
        if (keysRef.current["d"] || keysRef.current["arrowright"]) mx += 1;

        const mLen = Math.hypot(mx, my);
        if (mLen > 0.05) {
          const speed = 185;
          player.x = Math.min(WORLD_SIZE - 20, Math.max(20, player.x + (mx / mLen) * speed * dt));
          player.y = Math.min(WORLD_SIZE - 20, Math.max(20, player.y + (my / mLen) * speed * dt));
        }

        // Ngắm bắn: trên mobile tự khóa mục tiêu gần nhất khi bấm bắn; trên PC ngắm theo chuột
        if (touchShootRef.current) {
          let nearest: Fighter | null = null;
          let bestDist = 420;
          for (const f of st.fighters) {
            if (!f.alive || f.isPlayer) continue;
            const d = Math.hypot(f.x - player.x, f.y - player.y);
            if (d < bestDist) {
              bestDist = d;
              nearest = f;
            }
          }
          if (nearest) {
            player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
          } else if (mLen > 0.1) {
            player.angle = Math.atan2(my, mx);
          }
          fireWeapon(player, now, st.bullets, st.gunColor);
        } else {
          player.angle = Math.atan2(
            mouseRef.current.y - ch / 2,
            mouseRef.current.x - cw / 2
          );
          if (mouseRef.current.down) {
            fireWeapon(player, now, st.bullets, st.gunColor);
          }
        }

        // Nhặt loot tự động khi đi qua
        st.loots = st.loots.filter((loot) => {
          for (const f of st.fighters) {
            if (!f.alive) continue;
            if (Math.hypot(f.x - loot.x, f.y - loot.y) < 24) {
              if (loot.kind === "weapon" && loot.weapon) {
                f.weapon = loot.weapon;
                if (f.isPlayer) {
                  st.killFeed = `🔫 Nhặt ${WEAPONS[loot.weapon].name}!`;
                  gameSfx.playCoin();
                }
              } else if (loot.kind === "armor") {
                f.armor = Math.min(80, f.armor + 45);
                if (f.isPlayer) {
                  st.killFeed = "🛡️ Nhặt Giáp Chống Đạn!";
                  gameSfx.playCoin();
                }
              } else if (loot.kind === "medkit") {
                f.medkits += 1;
                if (f.isPlayer) {
                  st.killFeed = "🩹 Nhặt Túi Cứu Thương!";
                  gameSfx.playCoin();
                }
              }
              return false;
            }
          }
          return true;
        });

        // 4. AI Bot chạy bo + đấu súng
        for (const bot of st.fighters) {
          if (!bot.alive || bot.isPlayer) continue;
          const distZone = Math.hypot(bot.x - st.zoneX, bot.y - st.zoneY);
          let moveAngle = bot.aiDirAngle;

          if (distZone > st.zoneRadius - 45) {
            moveAngle = Math.atan2(st.zoneY - bot.y, st.zoneX - bot.x);
          } else if (now > bot.aiChangeAt) {
            bot.aiDirAngle = Math.random() * Math.PI * 2;
            bot.aiChangeAt = now + 1200 + Math.random() * 1800;
            moveAngle = bot.aiDirAngle;
          }

          let target: Fighter | null = null;
          let targetDist = 320;
          for (const other of st.fighters) {
            if (!other.alive || other.id === bot.id) continue;
            const d = Math.hypot(other.x - bot.x, other.y - bot.y);
            if (d < targetDist) {
              targetDist = d;
              target = other;
            }
          }

          const botSpeed = 118;
          bot.x = Math.min(WORLD_SIZE - 20, Math.max(20, bot.x + Math.cos(moveAngle) * botSpeed * dt));
          bot.y = Math.min(WORLD_SIZE - 20, Math.max(20, bot.y + Math.sin(moveAngle) * botSpeed * dt));

          if (target) {
            bot.angle = Math.atan2(target.y - bot.y, target.x - bot.x) + (Math.random() - 0.5) * 0.25;
            if (Math.random() < 0.4) {
              fireWeapon(bot, now, st.bullets);
            }
          } else {
            bot.angle = moveAngle;
          }
        }

        // 5. Đẩy lùi khỏi đá (cover)
        for (const f of st.fighters) {
          if (!f.alive) continue;
          for (const ob of st.obstacles) {
            if (ob.kind !== "rock") continue;
            const dx = f.x - ob.x;
            const dy = f.y - ob.y;
            const d = Math.hypot(dx, dy);
            const minD = ob.r + 14;
            if (d > 0 && d < minD) {
              f.x = ob.x + (dx / d) * minD;
              f.y = ob.y + (dy / d) * minD;
            }
          }
          // Sát thương ngoài vòng bo
          if (Math.hypot(f.x - st.zoneX, f.y - st.zoneY) > st.zoneRadius) {
            f.hp -= dt * 9;
            if (f.hp <= 0) {
              f.alive = false;
              if (!f.isPlayer) st.killFeed = `☠️ ${f.name} gục ngoài vòng bo`;
            }
          }
        }

        // 6. Cập nhật đạn & va chạm
        const nextBullets: Bullet[] = [];
        for (const b of st.bullets) {
          b.x += b.vx;
          b.y += b.vy;
          b.distLeft -= Math.hypot(b.vx, b.vy);
          if (b.distLeft <= 0 || b.x < 0 || b.y < 0 || b.x > WORLD_SIZE || b.y > WORLD_SIZE) {
            continue;
          }
          // Đụng đá chắn đạn
          let hitRock = false;
          for (const ob of st.obstacles) {
            if (ob.kind === "rock" && Math.hypot(b.x - ob.x, b.y - ob.y) < ob.r) {
              hitRock = true;
              break;
            }
          }
          if (hitRock) continue;

          // Trúng mục tiêu
          let hitFighter = false;
          for (const f of st.fighters) {
            if (!f.alive || f.id === b.ownerId) continue;
            if (Math.hypot(b.x - f.x, b.y - f.y) < 16) {
              hitFighter = true;
              const absorbed = f.armor > 0 ? b.damage * 0.45 : 0;
              f.armor = Math.max(0, f.armor - absorbed);
              f.hp -= b.damage - absorbed;
              if (f.isPlayer) gameSfx.playHit();
              if (f.hp <= 0) {
                f.alive = false;
                if (b.ownerId === "player") {
                  st.kills += 1;
                  st.killFeed = `🎯 Bạn hạ gục ${f.name}!`;
                  gameSfx.playCoin();
                } else if (f.isPlayer) {
                  st.killFeed = "💥 Bạn đã bị hạ gục!";
                } else {
                  st.killFeed = `🔫 ${f.name} bị loại`;
                }
              }
              break;
            }
          }
          if (!hitFighter) nextBullets.push(b);
        }
        st.bullets = nextBullets;

        // 7. Kiểm tra kết thúc trận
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

      // ==================== RENDER CANVAS ====================
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const camX = player.x - cw / 2;
        const camY = player.y - ch / 2;

        // Nền cỏ + lưới chiến thuật
        ctx.fillStyle = "#1c3b2a";
        ctx.fillRect(0, 0, cw, ch);

        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        const gridStep = 60;
        const startX = -((camX % gridStep) + gridStep) % gridStep;
        const startY = -((camY % gridStep) + gridStep) % gridStep;
        for (let gx = startX; gx < cw; gx += gridStep) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, ch);
          ctx.stroke();
        }
        for (let gy = startY; gy < ch; gy += gridStep) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(cw, gy);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(-camX, -camY);

        // Ranh giới đảo
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

        // Vật phẩm loot
        for (const loot of st.loots) {
          ctx.fillStyle =
            loot.kind === "weapon"
              ? "#f59e0b"
              : loot.kind === "armor"
                ? "#38bdf8"
                : "#22c55e";
          ctx.beginPath();
          ctx.roundRect(loot.x - 10, loot.y - 10, 20, 20, 5);
          ctx.fill();
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 11px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            loot.kind === "weapon" ? "G" : loot.kind === "armor" ? "A" : "+",
            loot.x,
            loot.y + 4
          );
        }

        // Đá chắn đạn
        for (const ob of st.obstacles) {
          if (ob.kind !== "rock") continue;
          ctx.fillStyle = "#64748b";
          ctx.beginPath();
          ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Chiến binh (người chơi & bot)
        for (const f of st.fighters) {
          if (!f.alive) continue;
          const scale = f.isPlayer && st.dropTimer > 0 ? 1 + st.dropTimer * 0.7 : 1;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.scale(scale, scale);

          // Nòng súng
          ctx.rotate(f.angle);
          ctx.fillStyle = f.isPlayer ? st.gunColor : "#e2e8f0";
          ctx.fillRect(6, -3, 18, 6);

          // Thân nhân vật
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = f.armor > 0 ? "#38bdf8" : "#0f172a";
          ctx.lineWidth = f.armor > 0 ? 3 : 2;
          ctx.stroke();
          ctx.restore();

          // Thanh máu trên đầu
          if (!f.isPlayer) {
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            ctx.fillRect(f.x - 16, f.y - 24, 32, 4);
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(f.x - 16, f.y - 24, 32 * Math.max(0, f.hp / f.maxHp), 4);
          }
        }

        // Đạn bay
        for (const b of st.bullets) {
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tán cây (mờ nhẹ để ẩn nấp)
        for (const ob of st.obstacles) {
          if (ob.kind !== "tree") continue;
          ctx.fillStyle = "rgba(22, 101, 52, 0.78)";
          ctx.beginPath();
          ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Vòng bo thu hẹp
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(st.zoneX, st.zoneY, st.zoneRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();

        // Minimap góc phải trên
        const mmSize = 68;
        const mmX = cw - mmSize - 8;
        const mmY = 8;
        ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
        ctx.fillRect(mmX, mmY, mmSize, mmSize);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
        ctx.lineWidth = 1;
        ctx.strokeRect(mmX, mmY, mmSize, mmSize);

        const mmScale = mmSize / WORLD_SIZE;
        ctx.strokeStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(
          mmX + st.zoneX * mmScale,
          mmY + st.zoneY * mmScale,
          st.zoneRadius * mmScale,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(mmX + player.x * mmScale, mmY + player.y * mmScale, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (now - hudSyncAt > 120) {
        hudSyncAt = now;
        setHud({
          hp: Math.max(0, Math.round(player.hp)),
          armor: Math.round(player.armor),
          medkits: player.medkits,
          weapon: WEAPONS[player.weapon].name,
          alive: st.fighters.filter((f) => f.alive).length,
          kills: st.kills,
          zoneRadius: Math.round(st.zoneRadius),
          dropSeconds: Number(st.dropTimer.toFixed(1)),
          killFeed: st.killFeed,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const setPadDir = (dx: number, dy: number) => {
    touchMoveRef.current = { dx, dy };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {/* HUD */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 6,
          background: "rgba(15, 23, 42, 0.85)",
          border: "1px solid rgba(244, 63, 94, 0.35)",
          borderRadius: 12,
          padding: "7px 9px",
          fontSize: 11,
        }}
      >
        <div>
          <span style={{ color: "#fda4af" }}>❤️ HP:</span> <strong>{hud.hp}</strong>{" "}
          {hud.armor > 0 && <span style={{ color: "#38bdf8" }}>🛡️{hud.armor}</span>}
        </div>
        <div style={{ textAlign: "center" }}>
          🔫 <strong>{hud.weapon}</strong>
        </div>
        <div style={{ textAlign: "right" }}>
          👤 <strong>{hud.alive}</strong> · 🎯 <strong>{hud.kills}</strong>
        </div>
      </div>

      {hud.killFeed && phase === "playing" && (
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#fde047",
            background: "rgba(15, 23, 42, 0.65)",
            padding: "4px 9px",
            borderRadius: 8,
            textAlign: "center",
          }}
        >
          {hud.killFeed} · Vòng bo: {hud.zoneRadius}m
        </div>
      )}

      {/* Màn hình chiến trường Canvas */}
      <div style={{ position: "relative", width: "100%", maxWidth: 360, margin: "0 auto" }}>
        <canvas
          ref={canvasRef}
          width={340}
          height={300}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 340;
            mouseRef.current.y = ((e.clientY - rect.top) / rect.height) * 300;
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
          style={{
            width: "100%",
            height: "auto",
            borderRadius: 14,
            border: "2px solid rgba(56, 189, 248, 0.45)",
            background: "#0f172a",
            display: "block",
            cursor: "crosshair",
            touchAction: "none",
          }}
        />

        {phase !== "playing" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 14,
              background: "rgba(2, 6, 23, 0.86)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              padding: 16,
              textAlign: "center",
            }}
          >
            {phase === "ready" ? (
              <>
                <div style={{ fontSize: 34 }}>🪂</div>
                <div style={{ fontSize: 17, fontWeight: 900 }}>D10 ROYALE · 16 NGƯỜI</div>
                <div style={{ fontSize: 11.5, color: "#cbd5e1", lineHeight: 1.5 }}>
                  Nhặt súng (G), giáp (A), máu (+), chạy vòng bo đỏ &amp; sống sót đến Top 1!
                  <br />
                  PC: <strong>WASD</strong> + Chuột bắn + <strong>E</strong> hồi máu · Mobile: Phím ảo bên dưới.
                </div>
                <button
                  onClick={startMatch}
                  style={{
                    border: "none",
                    borderRadius: 12,
                    padding: "10px 20px",
                    background: "linear-gradient(135deg, #f97316, #ef4444)",
                    color: "#fff",
                    fontWeight: 900,
                    fontSize: 13.5,
                    cursor: "pointer",
                  }}
                >
                  🚀 NHẢY DÙ NGAY
                </button>
              </>
            ) : (
              <>
                <div style={{ fontSize: 34 }}>{result?.rank === 1 ? "👑" : "💥"}</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: result?.rank === 1 ? "#fde047" : "#fff" }}>
                  {result?.rank === 1 ? "BOOYAH! TOP 1 CHIẾN THẮNG!" : `HẠNG #${result?.rank ?? 16} / 16`}
                </div>
                <div style={{ fontSize: 12, color: "#93c5fd", fontWeight: 700 }}>
                  Hạ gục: {result?.kills ?? 0} · +{result?.coins ?? 0} Xu · +{result?.xp ?? 0} XP Pass
                </div>
                <button
                  onClick={startMatch}
                  style={{
                    border: "none",
                    borderRadius: 12,
                    padding: "10px 20px",
                    background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  🔄 Chơi trận mới
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bộ điều khiển cảm ứng cho điện thoại PWA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          background: "rgba(15, 23, 42, 0.7)",
          border: "1px solid rgba(148, 163, 184, 0.2)",
          borderRadius: 14,
          padding: "8px 12px",
        }}
      >
        {/* D-Pad di chuyển */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "34px 34px 34px",
            gridTemplateRows: "32px 32px",
            gap: 4,
          }}
        >
          <div />
          <button
            onPointerDown={() => setPadDir(0, -1)}
            onPointerUp={() => setPadDir(0, 0)}
            onPointerLeave={() => setPadDir(0, 0)}
            style={padBtnStyle}
          >
            ▲
          </button>
          <div />
          <button
            onPointerDown={() => setPadDir(-1, 0)}
            onPointerUp={() => setPadDir(0, 0)}
            onPointerLeave={() => setPadDir(0, 0)}
            style={padBtnStyle}
          >
            ◀
          </button>
          <button
            onPointerDown={() => setPadDir(0, 1)}
            onPointerUp={() => setPadDir(0, 0)}
            onPointerLeave={() => setPadDir(0, 0)}
            style={padBtnStyle}
          >
            ▼
          </button>
          <button
            onPointerDown={() => setPadDir(1, 0)}
            onPointerUp={() => setPadDir(0, 0)}
            onPointerLeave={() => setPadDir(0, 0)}
            style={padBtnStyle}
          >
            ▶
          </button>
        </div>

        {/* Nút Bắn tự khóa mục tiêu & Hồi máu */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={useMedkit}
            disabled={hud.medkits <= 0}
            style={{
              border: "1px solid rgba(52, 211, 153, 0.5)",
              background: hud.medkits > 0 ? "rgba(16, 185, 129, 0.28)" : "rgba(51, 65, 85, 0.4)",
              color: "#fff",
              borderRadius: 12,
              padding: "10px 10px",
              fontSize: 11.5,
              fontWeight: 800,
              cursor: hud.medkits > 0 ? "pointer" : "not-allowed",
            }}
          >
            🩹 Máu ({hud.medkits})
          </button>
          <button
            onPointerDown={() => {
              touchShootRef.current = true;
            }}
            onPointerUp={() => {
              touchShootRef.current = false;
            }}
            onPointerLeave={() => {
              touchShootRef.current = false;
            }}
            style={{
              border: "none",
              borderRadius: 999,
              width: 60,
              height: 60,
              background: "linear-gradient(135deg, #ef4444, #f97316)",
              color: "#fff",
              fontWeight: 900,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: "0 6px 16px rgba(239, 68, 68, 0.45)",
              userSelect: "none",
            }}
          >
            🔥 BẮN
          </button>
        </div>
      </div>
    </div>
  );
}

const padBtnStyle: React.CSSProperties = {
  border: "1px solid rgba(148, 163, 184, 0.35)",
  background: "rgba(30, 41, 59, 0.9)",
  color: "#fff",
  borderRadius: 8,
  fontSize: 13,
  fontWeight: 800,
  cursor: "pointer",
  userSelect: "none",
  touchAction: "none",
};
