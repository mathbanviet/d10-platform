"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  COSMETIC_CATALOG,
  D10GameProfile,
  GameId,
  RoomMessage,
  SEASON_PASS_TIERS,
  d10GameStore,
  generateRoomCode6,
  getArenaRankInfo,
  subscribeRealtimeRoom,
} from "./gameStore";
import { gameSfx } from "./soundFx";

function GameChunkLoader({ name }: { name: string }) {
  return (
    <div
      style={{
        minHeight: 240,
        borderRadius: 14,
        background: "rgba(15, 23, 42, 0.78)",
        border: "1px solid rgba(148, 163, 184, 0.25)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        color: "#e2e8f0",
        fontSize: 12.5,
        fontWeight: 800,
      }}
    >
      <div style={{ fontSize: 28 }}>🎮</div>
      <div>Đang nạp {name}...</div>
    </div>
  );
}

const D10CrushGame = dynamic(() => import("./D10CrushGame"), {
  ssr: false,
  loading: () => <GameChunkLoader name="D10 Crush" />,
});
const D10RoyaleGame = dynamic(() => import("./D10RoyaleGame"), {
  ssr: false,
  loading: () => <GameChunkLoader name="D10 Royale" />,
});
const D10StudioGame = dynamic(() => import("./D10StudioGame"), {
  ssr: false,
  loading: () => <GameChunkLoader name="D10 Studio" />,
});
const D10CraftGame = dynamic(() => import("./D10CraftGame"), {
  ssr: false,
  loading: () => <GameChunkLoader name="D10 Craft" />,
});
const SquadOpsGame = dynamic(() => import("./SquadOpsGame"), {
  ssr: false,
  loading: () => <GameChunkLoader name="Squad Ops 4v4" />,
});
const D10ArenaGame = dynamic(() => import("./D10ArenaGame"), {
  ssr: false,
  loading: () => <GameChunkLoader name="D10 Arena" />,
});

type HubTab = "games" | "pass" | "shop" | "lobby";

interface D10GameHubAppProps {
  onOpenAppById?: (id: string) => void;
}

const GAME_CARDS: {
  id: GameId;
  title: string;
  tag: string;
  inspiredBy: string;
  icon: string;
  gradient: string;
  desc: string;
}[] = [
  {
    id: "d10-crush",
    title: "D10 Crush",
    tag: "MVP #1 · OFFLINE",
    inspiredBy: "Ghép 3 kẹo/đá quý",
    icon: "🍬",
    gradient: "linear-gradient(135deg, #ec4899, #8b5cf6)",
    desc: "Nổ combo sọc & bom 3×3, 5 tim tự hồi hoặc làm 1 thử thách LMS hồi tim ngay.",
  },
  {
    id: "d10-royale",
    title: "D10 Royale",
    tag: "MVP #2 · 60FPS",
    inspiredBy: "Sinh tồn chạy bo 2D",
    icon: "🪂",
    gradient: "linear-gradient(135deg, #f97316, #ef4444)",
    desc: "Nhảy dù, nhặt 4 loại súng & giáp, chạy bo thu hẹp, hạ 15 Bot tranh Top 1.",
  },
  {
    id: "d10-studio",
    title: "D10 Studio",
    tag: "SÁNG TẠO MAP",
    inspiredBy: "Nhảy Obby & Tạo map",
    icon: "🧱",
    gradient: "linear-gradient(135deg, #6366f1, #3b82f6)",
    desc: "Kéo-thả tạo map Obby, chia sẻ mã map cho bạn bè, vượt dung nham về đích.",
  },
  {
    id: "d10-craft",
    title: "D10 Craft",
    tag: "SANDBOX 2D",
    inspiredBy: "Đào quặng · Xây nhà",
    icon: "⛏️",
    gradient: "linear-gradient(135deg, #10b981, #059669)",
    desc: "Chặt cây, đào sắt/kim cương, chu kỳ Ngày-Đêm chống quái & dựng nhà Blueprint.",
  },
  {
    id: "squad-ops",
    title: "Squad Ops 4v4",
    tag: "TỔ ĐỘI 4 NGƯỜI",
    inspiredBy: "Chiến thuật tổ đội",
    icon: "🪖",
    gradient: "linear-gradient(135deg, #0ea5e9, #1d4ed8)",
    desc: "Đấu 4v4, cứu đồng đội bị gục (F), Ping vị trí địch (Q), chuỗi thắng mở Khung.",
  },
  {
    id: "d10-arena",
    title: "D10 Arena",
    tag: "MOBA 3v3 · RANK",
    inspiredBy: "Đẩy trụ · Leo Rank",
    icon: "⚔️",
    gradient: "linear-gradient(135deg, #9333ea, #ec4899)",
    desc: "Chọn Đấu sĩ/Pháp sư/Xạ thủ, 3 chiêu Q-W-E, đẩy trụ leo Đồng → Thách Đấu.",
  },
];

export default function D10GameHubApp({ onOpenAppById }: D10GameHubAppProps) {
  const [profile, setProfile] = useState<D10GameProfile>(() =>
    d10GameStore.getProfile()
  );
  const [tab, setTab] = useState<HubTab>("games");
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [muted, setMuted] = useState<boolean>(() => gameSfx.isMuted());
  const [toast, setToast] = useState<string>("");

  // Phòng riêng mã 6 số (Supabase Realtime / Bot fallback)
  const [roomCode, setRoomCode] = useState<string>("");
  const [joinInput, setJoinInput] = useState<string>("");
  const [roomStatus, setRoomStatus] = useState<"idle" | "realtime" | "local">("idle");
  const [roomGame, setRoomGame] = useState<GameId>("d10-royale");
  const [roomChatInput, setRoomChatInput] = useState<string>("");
  const [roomMessages, setRoomMessages] = useState<RoomMessage[]>([]);
  const roomChannelRef = useRef<{ sendChat: (t: string) => void; leave: () => void } | null>(null);

  useEffect(() => {
    return d10GameStore.subscribe(() => {
      setProfile({ ...d10GameStore.getProfile() });
    });
  }, []);

  useEffect(() => {
    return () => {
      roomChannelRef.current?.leave();
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const connectToRoom = (code: string) => {
    const clean = code.replace(/[^0-9]/g, "").slice(0, 6);
    if (clean.length !== 6) {
      showToast("Mã phòng cần đúng 6 chữ số.");
      return;
    }
    roomChannelRef.current?.leave();
    setRoomCode(clean);
    setRoomMessages([
      {
        id: "sys-join",
        sender: "Hệ thống",
        text: `Đã vào phòng #${clean}. Gửi mã này cho bạn bè cùng lớp để vào chung!`,
        time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    roomChannelRef.current = subscribeRealtimeRoom(
      clean,
      profile.playerName,
      (msg) => setRoomMessages((prev) => [...prev, msg]),
      (st) => setRoomStatus(st)
    );
    gameSfx.playCoin();
  };

  const rankInfo = getArenaRankInfo(profile.stats.arenaPoints);
  const activeGameMeta = GAME_CARDS.find((g) => g.id === activeGame) ?? null;

  return (
    <div
      style={{
        height: "100%",
        overflowY: "auto",
        padding: 10,
        background:
          "radial-gradient(circle at 80% 0%, rgba(139, 92, 246, 0.28) 0%, transparent 45%), linear-gradient(180deg, #090d1f 0%, #0f172a 100%)",
        color: "#f8fafc",
        fontFamily: "system-ui, -apple-system, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      {/* Thanh Ví chung & Bậc Rank */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 6,
          background: "rgba(30, 41, 59, 0.78)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          borderRadius: 14,
          padding: "8px 10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {activeGame && (
            <button
              onClick={() => setActiveGame(null)}
              style={{
                border: "1px solid rgba(148,163,184,0.35)",
                background: "rgba(15,23,42,0.85)",
                color: "#fff",
                borderRadius: 8,
                padding: "4px 8px",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ← Sảnh
            </button>
          )}
          <span style={pillStyle("#f59e0b")}>🪙 {profile.coins}</span>
          <span style={pillStyle("#38bdf8")}>💎 {profile.gems}</span>
          <span style={pillStyle(rankInfo.color)}>
            {rankInfo.badge} {rankInfo.tierName}
          </span>
        </div>

        <button
          onClick={() => {
            const next = gameSfx.toggleMute();
            setMuted(next);
          }}
          title="Bật / Tắt âm thanh game"
          style={{
            border: "1px solid rgba(148,163,184,0.3)",
            background: "rgba(15,23,42,0.75)",
            color: "#fff",
            borderRadius: 9,
            padding: "4px 8px",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {toast && (
        <div
          style={{
            background: "linear-gradient(135deg, #2563eb, #7c3aed)",
            color: "#fff",
            borderRadius: 10,
            padding: "7px 10px",
            fontSize: 11.5,
            fontWeight: 800,
            textAlign: "center",
          }}
        >
          {toast}
        </div>
      )}

      {/* ==================== ĐANG CHƠI 1 GAME CỤ THỂ ==================== */}
      {activeGame && activeGameMeta ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 900 }}>
              {activeGameMeta.icon} {activeGameMeta.title}
            </div>
            <span style={{ fontSize: 10.5, color: "#94a3b8" }}>
              1 Ví chung · Không Pay-to-Win
            </span>
          </div>
          {activeGame === "d10-crush" && <D10CrushGame />}
          {activeGame === "d10-royale" && <D10RoyaleGame />}
          {activeGame === "d10-studio" && <D10StudioGame />}
          {activeGame === "d10-craft" && <D10CraftGame />}
          {activeGame === "squad-ops" && <SquadOpsGame />}
          {activeGame === "d10-arena" && <D10ArenaGame />}
        </div>
      ) : (
        <>
          {/* 4 Tab chính của D10 Game Center */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 4,
              background: "rgba(15, 23, 42, 0.85)",
              border: "1px solid rgba(148,163,184,0.22)",
              borderRadius: 12,
              padding: 4,
            }}
          >
            {(
              [
                { id: "games", label: "🎮 6 Game" },
                { id: "pass", label: "🏆 Pass" },
                { id: "shop", label: "🎒 Kho đồ" },
                { id: "lobby", label: "📡 Phòng" },
              ] as { id: HubTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  border: "none",
                  borderRadius: 9,
                  padding: "7px 4px",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                  background:
                    tab === t.id
                      ? "linear-gradient(135deg, #3b82f6, #8b5cf6)"
                      : "transparent",
                  color: tab === t.id ? "#fff" : "#94a3b8",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ==================== TAB 1: KHO 6 GAME ==================== */}
          {tab === "games" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(37,99,235,0.25), rgba(147,51,234,0.25))",
                  border: "1px solid rgba(147,197,253,0.3)",
                  borderRadius: 14,
                  padding: 10,
                  fontSize: 11.5,
                  lineHeight: 1.45,
                }}
              >
                <div style={{ fontWeight: 900, fontSize: 13 }}>
                  ✨ D10 Game Center · Thuần Gameplay
                </div>
                <div style={{ color: "#cbd5e1", marginTop: 2 }}>
                  6 tựa game HTML5 Canvas siêu nhẹ + 1 Ví chung Xu/Kim cương + Season Pass theo mùa. Không quảng cáo rác, không Pay-to-Win!
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                {GAME_CARDS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      gameSfx.playPop(2);
                      setActiveGame(g.id);
                    }}
                    style={{
                      textAlign: "left",
                      border: "1px solid rgba(148,163,184,0.24)",
                      background: "rgba(30, 41, 59, 0.72)",
                      color: "#fff",
                      borderRadius: 14,
                      padding: 10,
                      display: "flex",
                      flexDirection: "column",
                      gap: 5,
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 11,
                          background: g.gradient,
                          display: "grid",
                          placeItems: "center",
                          fontSize: 19,
                        }}
                      >
                        {g.icon}
                      </span>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: 999,
                          background: "rgba(56,189,248,0.18)",
                          color: "#7dd3fc",
                        }}
                      >
                        {g.tag}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 900 }}>{g.title}</div>
                    <div style={{ fontSize: 10.5, color: "#94a3b8", lineHeight: 1.35 }}>
                      {g.desc}
                    </div>
                    <div
                      style={{
                        marginTop: "auto",
                        paddingTop: 4,
                        fontSize: 11,
                        fontWeight: 800,
                        color: "#38bdf8",
                      }}
                    >
                      ▶ Chơi ngay →
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: D10 SEASON PASS (MỤC 7) ==================== */}
          {tab === "pass" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(236,72,153,0.22), rgba(245,158,11,0.2))",
                  border: "1px solid rgba(251,191,36,0.4)",
                  borderRadius: 14,
                  padding: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 13.5 }}>🏆 D10 Season Pass · Mùa Lễ Hội</strong>
                  <span style={{ fontSize: 11.5, color: "#fde047", fontWeight: 800 }}>
                    {profile.passXp} / 1.500 XP
                  </span>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: "#1e293b", overflow: "hidden", marginTop: 6 }}>
                  <div
                    style={{
                      width: `${Math.min(100, Math.round((profile.passXp / 1500) * 100))}%`,
                      height: "100%",
                      background: "linear-gradient(90deg, #f59e0b, #ec4899, #8b5cf6)",
                    }}
                  />
                </div>
                <div style={{ fontSize: 10.5, color: "#cbd5e1", marginTop: 5 }}>
                  Chạy xuyên suốt cả 6 game · 80% nhiệm vụ chơi game &amp; 20% nhiệm vụ giữ streak học tập.
                </div>
              </div>

              {/* Nhiệm vụ cày Pass */}
              <div style={sectionBox}>
                <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
                  📋 Nhiệm vụ cày XP Season Pass
                </div>
                {profile.quests.map((q) => {
                  const done = q.progress >= q.target;
                  return (
                    <div
                      key={q.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        padding: "7px 0",
                        borderBottom: "1px solid rgba(148,163,184,0.14)",
                        fontSize: 11,
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: 9.5,
                            fontWeight: 800,
                            padding: "1px 6px",
                            borderRadius: 999,
                            background: q.category === "study" ? "rgba(34,197,94,0.22)" : "rgba(59,130,246,0.22)",
                            color: q.category === "study" ? "#86efac" : "#93c5fd",
                            marginRight: 5,
                          }}
                        >
                          {q.category === "study" ? "20% HỌC TẬP" : "80% GAME"}
                        </span>
                        <strong>{q.title}</strong>
                        <div style={{ color: "#94a3b8", marginTop: 2 }}>
                          Tiến độ: {q.progress}/{q.target} · Thưởng +{q.rewardXp} XP, +{q.rewardCoins} Xu
                        </div>
                      </div>
                      {q.claimed ? (
                        <span style={{ color: "#4ade80", fontWeight: 800 }}>✓ Đã nhận</span>
                      ) : done ? (
                        <button
                          onClick={() => {
                            if (d10GameStore.claimQuest(q.id)) {
                              gameSfx.playVictory();
                              showToast(`🎉 Đã nhận +${q.rewardXp} XP & +${q.rewardCoins} Xu!`);
                            }
                          }}
                          style={claimBtn}
                        >
                          Nhận
                        </button>
                      ) : q.category === "study" ? (
                        <button
                          onClick={() => {
                            d10GameStore.advanceQuest(q.id, 1);
                            showToast("🔥 Đã đồng bộ chuỗi /daily-streak hôm nay!");
                            if (onOpenAppById) {
                              // Không ép buộc thoát game, chỉ cộng thưởng streak
                            }
                          }}
                          style={{
                            ...claimBtn,
                            background: "linear-gradient(135deg, #10b981, #0ea5e9)",
                          }}
                        >
                          Điểm danh
                        </button>
                      ) : (
                        <span style={{ color: "#94a3b8", fontWeight: 700 }}>Đang cày</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 8 Mốc thưởng Season Pass */}
              <div style={sectionBox}>
                <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
                  🎁 Phần thưởng 8 Mốc Pass
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {SEASON_PASS_TIERS.map((tier) => {
                    const unlocked = profile.passXp >= tier.xpRequired;
                    const claimed = profile.claimedPassTiers.includes(tier.tier);
                    return (
                      <div
                        key={tier.tier}
                        style={{
                          background: unlocked ? "rgba(59,130,246,0.16)" : "rgba(15,23,42,0.6)",
                          border: unlocked ? "1px solid rgba(96,165,250,0.45)" : "1px solid rgba(148,163,184,0.18)",
                          borderRadius: 11,
                          padding: 8,
                          fontSize: 11,
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <strong>Mốc {tier.tier}</strong>
                          <span style={{ color: "#94a3b8" }}>{tier.xpRequired} XP</span>
                        </div>
                        <div style={{ fontWeight: 700 }}>
                          {tier.icon} {tier.title}
                        </div>
                        {claimed ? (
                          <span style={{ color: "#4ade80", fontWeight: 800 }}>✓ Đã nhận</span>
                        ) : unlocked ? (
                          <button
                            onClick={() => {
                              if (d10GameStore.claimPassTier(tier.tier)) {
                                gameSfx.playVictory();
                                showToast(`🎁 Đã mở thưởng Mốc ${tier.tier}: ${tier.title}!`);
                              }
                            }}
                            style={claimBtn}
                          >
                            Nhận thưởng
                          </button>
                        ) : (
                          <span style={{ color: "#64748b" }}>🔒 Chưa đủ XP</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Nhật ký Học để cày Game (Study-to-Play Ledger) */}
              <div style={sectionBox}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 900 }}>
                    📚 Nhật ký Học để cày Game (Ví chung)
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <a
                      href="/tri-thuc"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: "#38bdf8",
                        textDecoration: "underline",
                      }}
                    >
                      Làm Quiz kiếm Xu
                    </a>
                    <a
                      href="/practice"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: "#fbbf24",
                        textDecoration: "underline",
                      }}
                    >
                      Phòng luyện
                    </a>
                  </div>
                </div>
                {profile.studyLedger.length === 0 ? (
                  <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.45 }}>
                    Chưa có lượt nhận thưởng học tập hôm nay. Hãy làm bài ở{" "}
                    <strong>Phòng luyện</strong>, <strong>Daily Streak</strong> hoặc trả lời đúng{" "}
                    <strong>Quiz trong iChat / Kho Tri Thức</strong> để nhận Xu, XP &amp; hồi Tim ngay!
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {profile.studyLedger.slice(0, 6).map((entry) => (
                      <div
                        key={entry.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          background: "rgba(15,23,42,0.7)",
                          border: "1px solid rgba(56,189,248,0.22)",
                          borderRadius: 10,
                          padding: "6px 9px",
                          fontSize: 11,
                        }}
                      >
                        <div style={{ fontWeight: 700, color: "#e2e8f0" }}>
                          {entry.label}
                        </div>
                        <div style={{ color: "#fde047", fontWeight: 800, whiteSpace: "nowrap" }}>
                          +{entry.coins}🪙 · +{entry.passXp}XP
                          {entry.gems > 0 ? ` · +${entry.gems}💎` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: KHO ĐỒ & SHOP DÙNG CHUNG ==================== */}
          {tab === "shop" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 11.5, color: "#cbd5e1" }}>
                Toàn bộ Skin, Súng, Pet, Khung tên đều là <strong>đồ trang trí (Không Pay-to-Win)</strong> và dùng chung cho cả 6 game.
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {COSMETIC_CATALOG.map((item) => {
                  const owned = profile.ownedCosmetics.includes(item.id);
                  const isEquipped =
                    item.slot !== "unlock" &&
                    profile.equipped[item.slot] === item.id;
                  return (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        background: "rgba(30,41,59,0.72)",
                        border: isEquipped
                          ? `1.5px solid ${item.color}`
                          : "1px solid rgba(148,163,184,0.2)",
                        borderRadius: 12,
                        padding: "8px 10px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 10,
                            background: `${item.color}33`,
                            border: `1px solid ${item.color}`,
                            display: "grid",
                            placeItems: "center",
                            fontSize: 17,
                            flexShrink: 0,
                          }}
                        >
                          {item.icon}
                        </span>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 800 }}>{item.name}</div>
                          <div style={{ fontSize: 10.5, color: "#94a3b8" }}>{item.description}</div>
                        </div>
                      </div>

                      {owned ? (
                        item.slot === "unlock" ? (
                          <span style={{ fontSize: 11, color: "#4ade80", fontWeight: 800 }}>
                            ✓ Đã mở
                          </span>
                        ) : isEquipped ? (
                          <span style={{ fontSize: 11, color: "#38bdf8", fontWeight: 800 }}>
                            Đang dùng
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              d10GameStore.equipCosmetic(item.id);
                              gameSfx.playPop(3);
                              showToast(`Đã trang bị ${item.name}!`);
                            }}
                            style={claimBtn}
                          >
                            Trang bị
                          </button>
                        )
                      ) : item.passTierRequired ? (
                        <span style={{ fontSize: 10.5, color: "#fde047", fontWeight: 700, textAlign: "right" }}>
                          Pass Mốc {item.passTierRequired}
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            const res = d10GameStore.buyCosmetic(item.id);
                            if (res.ok) gameSfx.playVictory();
                            else gameSfx.playHit();
                            showToast(res.message);
                          }}
                          style={{
                            ...claimBtn,
                            background: "linear-gradient(135deg, #f59e0b, #ea580c)",
                          }}
                        >
                          🪙 {item.priceCoins}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: SẢNH CHỜ & PHÒNG RIÊNG MÃ 6 SỐ ==================== */}
          {tab === "lobby" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div style={sectionBox}>
                <div style={{ fontSize: 12.5, fontWeight: 900, marginBottom: 6 }}>
                  📡 Sảnh chờ &amp; Phòng riêng (Mã 6 số · Supabase Realtime)
                </div>
                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  <button
                    onClick={() => connectToRoom(generateRoomCode6())}
                    style={{
                      ...claimBtn,
                      flex: 1,
                      padding: "8px 10px",
                      background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
                    }}
                  >
                    ➕ Tạo phòng 6 số mới
                  </button>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                    placeholder="Nhập mã phòng 6 số từ bạn bè..."
                    style={{
                      flex: 1,
                      borderRadius: 9,
                      border: "1px solid rgba(148,163,184,0.3)",
                      background: "rgba(15,23,42,0.85)",
                      color: "#fff",
                      padding: "7px 9px",
                      fontSize: 12,
                    }}
                  />
                  <button onClick={() => connectToRoom(joinInput)} style={claimBtn}>
                    Vào phòng
                  </button>
                </div>
              </div>

              {roomCode && (
                <div style={sectionBox}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 900, color: "#fde047" }}>
                        Phòng #{roomCode}
                      </div>
                      <div style={{ fontSize: 10.5, color: "#94a3b8" }}>
                        {roomStatus === "realtime"
                          ? "🟢 Đã nối Supabase Realtime (Chơi chung trực tuyến)"
                          : "🟡 Chế độ Phòng nội bộ + Bot sẵn sàng (chưa cấu hình Supabase Realtime)"}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (navigator.clipboard) void navigator.clipboard.writeText(roomCode);
                        showToast(`Đã sao chép mã phòng ${roomCode}!`);
                      }}
                      style={claimBtn}
                    >
                      📋 Chép mã
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 8 }}>
                    {GAME_CARDS.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => setRoomGame(g.id)}
                        style={{
                          border: roomGame === g.id ? "1.5px solid #38bdf8" : "1px solid rgba(148,163,184,0.25)",
                          background: roomGame === g.id ? "rgba(56,189,248,0.22)" : "rgba(15,23,42,0.7)",
                          color: "#fff",
                          borderRadius: 999,
                          padding: "3px 8px",
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {g.icon} {g.title}
                      </button>
                    ))}
                  </div>

                  {/* Chat phòng */}
                  <div
                    style={{
                      maxHeight: 110,
                      overflowY: "auto",
                      background: "rgba(15,23,42,0.75)",
                      borderRadius: 10,
                      padding: 8,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      fontSize: 11,
                      marginBottom: 7,
                    }}
                  >
                    {roomMessages.map((m) => (
                      <div key={m.id}>
                        <strong style={{ color: "#38bdf8" }}>{m.sender}</strong>{" "}
                        <span style={{ color: "#64748b", fontSize: 10 }}>({m.time})</span>: {m.text}
                      </div>
                    ))}
                  </div>

                  <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                    <input
                      value={roomChatInput}
                      onChange={(e) => setRoomChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && roomChatInput.trim()) {
                          roomChannelRef.current?.sendChat(roomChatInput.trim());
                          setRoomChatInput("");
                        }
                      }}
                      placeholder="Nhắn với bạn trong phòng..."
                      style={{
                        flex: 1,
                        borderRadius: 8,
                        border: "1px solid rgba(148,163,184,0.3)",
                        background: "rgba(15,23,42,0.85)",
                        color: "#fff",
                        padding: "6px 8px",
                        fontSize: 11.5,
                      }}
                    />
                    <button
                      onClick={() => {
                        if (!roomChatInput.trim()) return;
                        roomChannelRef.current?.sendChat(roomChatInput.trim());
                        setRoomChatInput("");
                      }}
                      style={claimBtn}
                    >
                      Gửi
                    </button>
                  </div>

                  <button
                    onClick={() => setActiveGame(roomGame)}
                    style={{
                      width: "100%",
                      border: "none",
                      borderRadius: 11,
                      padding: "9px 12px",
                      background: "linear-gradient(135deg, #22c55e, #0ea5e9)",
                      color: "#fff",
                      fontWeight: 900,
                      fontSize: 12.5,
                      cursor: "pointer",
                    }}
                  >
                    🚀 BẮT ĐẦU TRẬN NGAY VỚI PHÒNG #{roomCode}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const pillStyle = (color: string): React.CSSProperties => ({
  background: `${color}22`,
  border: `1px solid ${color}66`,
  color: "#fff",
  borderRadius: 999,
  padding: "3px 8px",
  fontSize: 11,
  fontWeight: 800,
});

const sectionBox: React.CSSProperties = {
  background: "rgba(30, 41, 59, 0.72)",
  border: "1px solid rgba(148, 163, 184, 0.22)",
  borderRadius: 14,
  padding: 10,
};

const claimBtn: React.CSSProperties = {
  border: "none",
  borderRadius: 8,
  padding: "5px 10px",
  background: "linear-gradient(135deg, #2563eb, #7c3aed)",
  color: "#fff",
  fontSize: 11,
  fontWeight: 800,
  cursor: "pointer",
  whiteSpace: "nowrap",
};
