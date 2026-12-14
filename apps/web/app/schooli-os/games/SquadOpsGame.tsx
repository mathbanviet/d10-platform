"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";

interface SquadUnit {
  id: string;
  name: string;
  team: "blue" | "red";
  isPlayer: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: "alive" | "knocked" | "dead";
  bleedTimer: number;
  angle: number;
  lastShotAt: number;
  scopeBonus: boolean;
}

interface OpsBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  team: "blue" | "red";
  ownerIsPlayer: boolean;
  damage: number;
}

interface CoverBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const COVERS: CoverBox[] = [
  { x: 90, y: 70, w: 32, h: 65 },
  { x: 215, y: 70, w: 32, h: 65 },
  { x: 150, y: 145, w: 42, h: 32 },
  { x: 80, y: 205, w: 48, h: 24 },
  { x: 215, y: 205, w: 48, h: 24 },
];

export default function SquadOpsGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "ended">("ready");
  const [hud, setHud] = useState({
    blueAlive: 4,
    redAlive: 4,
    hp: 100,
    kills: 0,
    revives: 0,
    canRevive: false,
    feed: "Lập tổ đội 4v4 — Ping vị trí địch & Cứu đồng đội bị gục!",
  });
  const [summary, setSummary] = useState<{
    won: boolean;
    kills: number;
    revives: number;
    coins: number;
    xp: number;
    unlockedFrame: boolean;
  } | null>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const padRef = useRef({ dx: 0, dy: 0, shoot: false });
  const stateRef = useRef<{
    units: SquadUnit[];
    bullets: OpsBullet[];
    ping: { x: number; y: number; ttl: number } | null;
    kills: number;
    revives: number;
    feed: string;
    ended: boolean;
  } | null>(null);

  const startMatch = useCallback(() => {
    const profile = d10GameStore.getProfile();
    const units: SquadUnit[] = [
      { id: "p1", name: profile.playerName, team: "blue", isPlayer: true, x: 56, y: 255, hp: 100, maxHp: 100, state: "alive", bleedTimer: 12, angle: -Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "b2", name: "Đồng đội Minh", team: "blue", isPlayer: false, x: 120, y: 262, hp: 95, maxHp: 95, state: "alive", bleedTimer: 12, angle: -Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "b3", name: "Đồng đội Lan", team: "blue", isPlayer: false, x: 210, y: 262, hp: 95, maxHp: 95, state: "alive", bleedTimer: 12, angle: -Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "b4", name: "Đồng đội Khoa", team: "blue", isPlayer: false, x: 280, y: 255, hp: 95, maxHp: 95, state: "alive", bleedTimer: 12, angle: -Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "r1", name: "Địch Alpha", team: "red", isPlayer: false, x: 60, y: 36, hp: 90, maxHp: 90, state: "alive", bleedTimer: 8, angle: Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "r2", name: "Địch Bravo", team: "red", isPlayer: false, x: 135, y: 32, hp: 90, maxHp: 90, state: "alive", bleedTimer: 8, angle: Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "r3", name: "Địch Delta", team: "red", isPlayer: false, x: 210, y: 32, hp: 90, maxHp: 90, state: "alive", bleedTimer: 8, angle: Math.PI / 2, lastShotAt: 0, scopeBonus: false },
      { id: "r4", name: "Địch Sniper", team: "red", isPlayer: false, x: 280, y: 36, hp: 90, maxHp: 90, state: "alive", bleedTimer: 8, angle: Math.PI / 2, lastShotAt: 0, scopeBonus: false },
    ];
    stateRef.current = {
      units,
      bullets: [],
      ping: null,
      kills: 0,
      revives: 0,
      feed: "⚔️ Trận 4v4 bắt đầu! Nhấn 📍 Ping để chỉ huy đồng đội tập trung hỏa lực.",
      ended: false,
    };
    setSummary(null);
    setPhase("playing");
    gameSfx.playSkill();
  }, []);

  const pingNearestEnemy = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const player = st.units[0];
    if (!player) return;
    let nearest: SquadUnit | null = null;
    let best = 9999;
    for (const u of st.units) {
      if (u.team !== "red" || u.state === "dead") continue;
      const d = Math.hypot(u.x - player.x, u.y - player.y);
      if (d < best) {
        best = d;
        nearest = u;
      }
    }
    if (nearest) {
      st.ping = { x: nearest.x, y: nearest.y, ttl: 4 };
      st.feed = `📍 Đã Ping vị trí ${nearest.name} — đồng đội đang áp sát hỗ trợ!`;
      gameSfx.playSkill();
    }
  }, []);

  const reviveAlly = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const player = st.units[0];
    if (!player || player.state !== "alive") return;
    const knocked = st.units.find(
      (u) =>
        u.team === "blue" &&
        !u.isPlayer &&
        u.state === "knocked" &&
        Math.hypot(u.x - player.x, u.y - player.y) < 42
    );
    if (!knocked) return;
    knocked.state = "alive";
    knocked.hp = 65;
    knocked.bleedTimer = 12;
    st.revives += 1;
    st.feed = `🩹 Bạn đã cứu sống ${knocked.name}! (+20 Xu thưởng tổ đội)`;
    gameSfx.playVictory();
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === "f") reviveAlly();
      if (k === "q") pingNearestEnemy();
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
  }, [reviveAlly, pingNearestEnemy]);

  useEffect(() => {
    if (phase !== "playing") return;
    let rafId = 0;
    let last = performance.now();
    let hudAt = 0;

    const hitsCover = (x: number, y: number, pad = 0) =>
      COVERS.some(
        (b) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad
      );

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (!st || !canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const player = st.units[0]!;
      if (st.ping) {
        st.ping.ttl -= dt;
        if (st.ping.ttl <= 0) st.ping = null;
      }

      if (!st.ended) {
        // Di chuyển người chơi
        if (player.state === "alive") {
          let mx = padRef.current.dx;
          let my = padRef.current.dy;
          if (keysRef.current["w"] || keysRef.current["arrowup"]) my -= 1;
          if (keysRef.current["s"] || keysRef.current["arrowdown"]) my += 1;
          if (keysRef.current["a"] || keysRef.current["arrowleft"]) mx -= 1;
          if (keysRef.current["d"] || keysRef.current["arrowright"]) mx += 1;
          const len = Math.hypot(mx, my);
          if (len > 0.05) {
            const nx = Math.min(328, Math.max(12, player.x + (mx / len) * 118 * dt));
            const ny = Math.min(286, Math.max(12, player.y + (my / len) * 118 * dt));
            if (!hitsCover(nx, ny, 9)) {
              player.x = nx;
              player.y = ny;
            }
          }
        }

        // Cập nhật toàn bộ 8 lính (4v4)
        for (const u of st.units) {
          if (u.state === "dead") continue;
          if (u.state === "knocked") {
            u.bleedTimer -= dt;
            if (u.bleedTimer <= 0) {
              u.state = "dead";
              st.feed = `☠️ ${u.name} đã bị loại hoàn toàn!`;
            }
            continue;
          }

          // Tìm mục tiêu đối phương gần nhất
          let target: SquadUnit | null = null;
          let bestDist = 9999;
          for (const o of st.units) {
            if (o.team === u.team || o.state === "dead") continue;
            const d = Math.hypot(o.x - u.x, o.y - u.y);
            if (d < bestDist) {
              bestDist = d;
              target = o;
            }
          }

          if (target) {
            u.angle = Math.atan2(target.y - u.y, target.x - u.x);
          }

          if (u.isPlayer) {
            if ((padRef.current.shoot || keysRef.current[" "]) && now - u.lastShotAt > 240 && target) {
              u.lastShotAt = now;
              gameSfx.playShoot(false);
              st.bullets.push({
                x: u.x + Math.cos(u.angle) * 12,
                y: u.y + Math.sin(u.angle) * 12,
                vx: Math.cos(u.angle) * 7.2,
                vy: Math.sin(u.angle) * 7.2,
                team: "blue",
                ownerIsPlayer: true,
                damage: 20,
              });
            }
          } else {
            // AI di chuyển theo ping (nếu phe xanh) hoặc tiến tới mục tiêu
            const goalX = u.team === "blue" && st.ping ? st.ping.x : target?.x ?? 170;
            const goalY = u.team === "blue" && st.ping ? st.ping.y : target?.y ?? 150;
            const dGoal = Math.hypot(goalX - u.x, goalY - u.y);
            if (dGoal > 75) {
              const ang = Math.atan2(goalY - u.y, goalX - u.x);
              const nx = Math.min(328, Math.max(12, u.x + Math.cos(ang) * 58 * dt));
              const ny = Math.min(286, Math.max(12, u.y + Math.sin(ang) * 58 * dt));
              if (!hitsCover(nx, ny, 9)) {
                u.x = nx;
                u.y = ny;
              }
            }
            if (target && bestDist < 220 && now - u.lastShotAt > 560) {
              u.lastShotAt = now;
              const spread = (Math.random() - 0.5) * 0.22;
              st.bullets.push({
                x: u.x + Math.cos(u.angle) * 12,
                y: u.y + Math.sin(u.angle) * 12,
                vx: Math.cos(u.angle + spread) * 5.8,
                vy: Math.sin(u.angle + spread) * 5.8,
                team: u.team,
                ownerIsPlayer: false,
                damage: 11,
              });
            }
          }
        }

        // Đạn bay
        st.bullets = st.bullets.filter((b) => {
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < 0 || b.x > 340 || b.y < 0 || b.y > 300 || hitsCover(b.x, b.y)) {
            return false;
          }
          for (const u of st.units) {
            if (u.team === b.team || u.state === "dead") continue;
            if (Math.hypot(b.x - u.x, b.y - u.y) < 12) {
              u.hp -= b.damage;
              if (u.hp <= 0) {
                if (u.state === "alive" && u.team === "blue" && !u.isPlayer) {
                  u.state = "knocked";
                  u.hp = 30;
                  u.bleedTimer = 12;
                  st.feed = `🆘 ${u.name} bị gục! Lại gần bấm 🩹 Cứu ngay!`;
                  gameSfx.playHit();
                } else {
                  u.state = "dead";
                  if (b.ownerIsPlayer) {
                    st.kills += 1;
                    st.feed = `🎯 Bạn hạ gục ${u.name}!`;
                    gameSfx.playCoin();
                  }
                }
              }
              return false;
            }
          }
          return true;
        });

        const blueRemain = st.units.filter((u) => u.team === "blue" && u.state !== "dead").length;
        const redRemain = st.units.filter((u) => u.team === "red" && u.state !== "dead").length;
        if (blueRemain === 0 || redRemain === 0) {
          st.ended = true;
          const won = redRemain === 0;
          if (won) gameSfx.playVictory();
          const rew = d10GameStore.recordSquadOpsResult(won, st.kills, st.revives);
          setSummary({
            won,
            kills: st.kills,
            revives: st.revives,
            coins: rew.coins,
            xp: rew.xp,
            unlockedFrame: rew.unlockedFrame,
          });
          setPhase("ended");
        }
      }

      // Render Canvas
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, 0, 340, 300);

        // Vật cản chiến thuật
        for (const box of COVERS) {
          ctx.fillStyle = "#475569";
          ctx.fillRect(box.x, box.y, box.w, box.h);
          ctx.strokeStyle = "#94a3b8";
          ctx.strokeRect(box.x, box.y, box.w, box.h);
        }

        // Ping chiến thuật
        if (st.ping) {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(st.ping.x, st.ping.y, 18 + Math.sin(now / 120) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Đơn vị 4v4
        for (const u of st.units) {
          if (u.state === "dead") continue;
          ctx.fillStyle =
            u.state === "knocked"
              ? "#f59e0b"
              : u.isPlayer
                ? "#38bdf8"
                : u.team === "blue"
                  ? "#22c55e"
                  : "#ef4444";
          ctx.beginPath();
          ctx.arc(u.x, u.y, u.state === "knocked" ? 9 : 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = u.isPlayer ? 2.5 : 1;
          ctx.stroke();

          ctx.fillStyle = "rgba(0,0,0,0.6)";
          ctx.fillRect(u.x - 13, u.y - 18, 26, 3.5);
          ctx.fillStyle = u.team === "blue" ? "#4ade80" : "#f87171";
          ctx.fillRect(u.x - 13, u.y - 18, 26 * Math.max(0, u.hp / u.maxHp), 3.5);
        }

        for (const b of st.bullets) {
          ctx.fillStyle = b.team === "blue" ? "#38bdf8" : "#fb7185";
          ctx.beginPath();
          ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (now - hudAt > 150) {
        hudAt = now;
        const canRevive = st.units.some(
          (u) =>
            u.team === "blue" &&
            !u.isPlayer &&
            u.state === "knocked" &&
            Math.hypot(u.x - player.x, u.y - player.y) < 42
        );
        setHud({
          blueAlive: st.units.filter((u) => u.team === "blue" && u.state !== "dead").length,
          redAlive: st.units.filter((u) => u.team === "red" && u.state !== "dead").length,
          hp: Math.max(0, Math.round(player.hp)),
          kills: st.kills,
          revives: st.revives,
          canRevive,
          feed: st.feed,
        });
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          background: "rgba(15,23,42,0.85)",
          borderRadius: 11,
          padding: "7px 10px",
          fontSize: 11.5,
          fontWeight: 800,
        }}
      >
        <span style={{ color: "#4ade80" }}>Đội Xanh: {hud.blueAlive}/4</span>
        <span>❤️ {hud.hp} · 🎯 {hud.kills}</span>
        <span style={{ color: "#f87171" }}>Đội Đỏ: {hud.redAlive}/4</span>
      </div>

      <div style={{ fontSize: 11, color: "#fde047", fontWeight: 700 }}>{hud.feed}</div>

      <div style={{ position: "relative", width: "100%", maxWidth: 360, margin: "0 auto" }}>
        <canvas
          ref={canvasRef}
          width={340}
          height={300}
          style={{
            width: "100%",
            height: "auto",
            borderRadius: 12,
            border: "2px solid rgba(56,189,248,0.45)",
            display: "block",
          }}
        />
        {phase !== "playing" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 12,
              background: "rgba(2,6,23,0.86)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              padding: 16,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 32 }}>{summary?.won ? "🏆" : "🪖"}</div>
            <div style={{ fontSize: 16, fontWeight: 900 }}>
              {phase === "ready"
                ? "SQUAD OPS 4v4 · CHIẾN THUẬT TỔ ĐỘI"
                : summary?.won
                  ? "CHIẾN THẮNG TỔ ĐỘI!"
                  : "TỔ ĐỘI BỊ HẠ GỤC"}
            </div>
            {summary && (
              <div style={{ fontSize: 11.5, color: "#fde047", fontWeight: 700 }}>
                Hạ gục: {summary.kills} · Cứu đồng đội: {summary.revives} · +{summary.coins} Xu
                {summary.unlockedFrame && " · 🛡️ Mở Khung Tổ Đội Bất Bại!"}
              </div>
            )}
            <button
              onClick={startMatch}
              style={{
                border: "none",
                borderRadius: 11,
                padding: "10px 18px",
                background: "linear-gradient(135deg, #2563eb, #22c55e)",
                color: "#fff",
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              {phase === "ready" ? "▶ BẮT ĐẦU 4v4" : "🔄 Đấu lại trận mới"}
            </button>
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "rgba(15,23,42,0.7)",
          borderRadius: 12,
          padding: "7px 10px",
          gap: 8,
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "32px 32px 32px", gap: 3 }}>
          <div />
          <button
            onPointerDown={() => (padRef.current.dy = -1)}
            onPointerUp={() => (padRef.current.dy = 0)}
            onPointerLeave={() => (padRef.current.dy = 0)}
            style={btnSmall}
          >
            ▲
          </button>
          <div />
          <button
            onPointerDown={() => (padRef.current.dx = -1)}
            onPointerUp={() => (padRef.current.dx = 0)}
            onPointerLeave={() => (padRef.current.dx = 0)}
            style={btnSmall}
          >
            ◀
          </button>
          <button
            onPointerDown={() => (padRef.current.dy = 1)}
            onPointerUp={() => (padRef.current.dy = 0)}
            onPointerLeave={() => (padRef.current.dy = 0)}
            style={btnSmall}
          >
            ▼
          </button>
          <button
            onPointerDown={() => (padRef.current.dx = 1)}
            onPointerUp={() => (padRef.current.dx = 0)}
            onPointerLeave={() => (padRef.current.dx = 0)}
            style={btnSmall}
          >
            ▶
          </button>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button onClick={pingNearestEnemy} style={actBtn("#eab308")}>
            📍 Ping (Q)
          </button>
          <button
            onClick={reviveAlly}
            disabled={!hud.canRevive}
            style={actBtn(hud.canRevive ? "#22c55e" : "#475569")}
          >
            🩹 Cứu (F)
          </button>
          <button
            onPointerDown={() => (padRef.current.shoot = true)}
            onPointerUp={() => (padRef.current.shoot = false)}
            onPointerLeave={() => (padRef.current.shoot = false)}
            style={actBtn("#ef4444")}
          >
            🔥 Bắn
          </button>
        </div>
      </div>
    </div>
  );
}

const btnSmall: React.CSSProperties = {
  border: "1px solid rgba(148,163,184,0.3)",
  background: "rgba(30,41,59,0.9)",
  color: "#fff",
  borderRadius: 7,
  height: 28,
  fontWeight: 800,
  cursor: "pointer",
  userSelect: "none",
};

const actBtn = (bg: string): React.CSSProperties => ({
  border: "none",
  background: bg,
  color: "#fff",
  borderRadius: 9,
  padding: "8px 10px",
  fontSize: 11,
  fontWeight: 800,
  cursor: "pointer",
  userSelect: "none",
});
