import { createClient, RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

export type GameId =
  | "d10-crush"
  | "d10-royale"
  | "d10-studio"
  | "d10-craft"
  | "squad-ops"
  | "d10-arena";

export type CosmeticSlot = "skin" | "gunSkin" | "pet" | "frame" | "unlock";

export interface CosmeticItem {
  id: string;
  name: string;
  slot: CosmeticSlot;
  icon: string;
  color: string;
  accent: string;
  priceCoins: number;
  priceGems?: number;
  passTierRequired?: number;
  description: string;
}

export interface SeasonQuest {
  id: string;
  title: string;
  category: "game" | "study"; // 80% game, 20% study streak
  target: number;
  progress: number;
  rewardXp: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface SeasonPassTier {
  tier: number;
  xpRequired: number;
  title: string;
  rewardType: "coins" | "gems" | "cosmetic";
  rewardAmount?: number;
  cosmeticId?: string;
  icon: string;
}

export interface ArenaRankInfo {
  tierName: string;
  badge: string;
  color: string;
  minPoints: number;
  nextPoints: number | null;
}

export type StudyRewardSource =
  | "practice"
  | "ichat_quiz"
  | "knowledge_quiz"
  | "daily_streak";

export interface StudyRewardEntry {
  id: string;
  rewardKey: string;
  source: StudyRewardSource;
  label: string;
  coins: number;
  passXp: number;
  gems: number;
  createdAt: string;
}

export interface StudyRewardGrantResult {
  granted: boolean;
  coins: number;
  passXp: number;
  gems: number;
  totalCoins: number;
  totalPassXp: number;
  streakDays: number;
  heartRefilled: boolean;
}

export interface D10GameProfile {
  playerName: string;
  coins: number;
  gems: number;
  passXp: number;
  claimedPassTiers: number[];
  streakDays: number;
  hearts: number;
  maxHearts: number;
  lastHeartLostAt: number | null; // epoch ms
  ownedCosmetics: string[];
  equipped: {
    skin: string;
    gunSkin: string;
    pet: string;
    frame: string;
  };
  stats: {
    crushLevel: number;
    crushBestScore: number;
    royaleWins: number;
    royaleBestRank: number;
    royaleKills: number;
    studioMapsPlayed: number;
    studioPublishedPlays: number;
    craftNightsSurvived: number;
    squadWinStreak: number;
    squadBestStreak: number;
    arenaPoints: number;
    arenaWins: number;
  };
  quests: SeasonQuest[];
  claimedStudyKeys: string[];
  studyLedger: StudyRewardEntry[];
}

export interface RoomMember {
  id: string;
  name: string;
  ready: boolean;
  isBot: boolean;
  skinColor: string;
}

export interface RoomMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
}

export const HEART_REGEN_MS = 3 * 60 * 1000; // Hồi 1 tim mỗi 3 phút

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Skin nhân vật (trang trí thuần túy, không tăng chỉ số)
  {
    id: "skin-cyan",
    name: "Chiến Binh Cyan",
    slot: "skin",
    icon: "🧑‍🚀",
    color: "#38bdf8",
    accent: "#0ea5e9",
    priceCoins: 0,
    description: "Trang phục mặc định năng động cho mọi tựa game D10.",
  },
  {
    id: "skin-sakura",
    name: "Ninja Hoa Anh Đào",
    slot: "skin",
    icon: "🥷",
    color: "#f472b6",
    accent: "#ec4899",
    priceCoins: 220,
    description: "Hiệu ứng vệt di chuyển sắc hồng nổi bật trên chiến trường.",
  },
  {
    id: "skin-cyber",
    name: "Cyber Hoàng Kim",
    slot: "skin",
    icon: "🤖",
    color: "#facc15",
    accent: "#f59e0b",
    priceCoins: 450,
    description: "Áo giáp ánh kim theo phong cách tương lai.",
  },
  {
    id: "skin-phoenix",
    name: "Phượng Hoàng Lửa",
    slot: "skin",
    icon: "🔥",
    color: "#fb7185",
    accent: "#ef4444",
    priceCoins: 0,
    passTierRequired: 6,
    description: "Phần thưởng độc quyền Mốc 6 của D10 Season Pass.",
  },
  // Skin súng (D10 Royale & Squad Ops)
  {
    id: "gun-steel",
    name: "Thép Nguyên Bản",
    slot: "gunSkin",
    icon: "🔫",
    color: "#cbd5e1",
    accent: "#64748b",
    priceCoins: 0,
    description: "Màu súng tiêu chuẩn gọn nhẹ.",
  },
  {
    id: "gun-plasma",
    name: "Tia Plasma Tím",
    slot: "gunSkin",
    icon: "⚡",
    color: "#a855f7",
    accent: "#7c3aed",
    priceCoins: 260,
    description: "Tia đạn ánh tím neon trong D10 Royale & Squad Ops.",
  },
  {
    id: "gun-dragon",
    name: "Hỏa Long Vàng",
    slot: "gunSkin",
    icon: "🐉",
    color: "#f59e0b",
    accent: "#dc2626",
    priceCoins: 0,
    passTierRequired: 4,
    description: "Mở khóa tại Mốc 4 Season Pass — đạn ánh vàng rực rỡ.",
  },
  // Pet trang trí (D10 Craft & Lobby)
  {
    id: "pet-none",
    name: "Không mang Pet",
    slot: "pet",
    icon: "—",
    color: "#64748b",
    accent: "#475569",
    priceCoins: 0,
    description: "Chế độ tối giản không thú cưng đi kèm.",
  },
  {
    id: "pet-cat",
    name: "Mèo Học Bá",
    slot: "pet",
    icon: "🐱",
    color: "#fb923c",
    accent: "#ea580c",
    priceCoins: 180,
    description: "Chạy lon ton theo bạn trong D10 Craft và sảnh chờ.",
  },
  {
    id: "pet-dragon",
    name: "Rồng Mini Neon",
    slot: "pet",
    icon: "🐲",
    color: "#34d399",
    accent: "#10b981",
    priceCoins: 380,
    description: "Thú cưng hiếm đổi bằng Xu hoặc điểm streak.",
  },
  // Khung Avatar tổ đội & Rank
  {
    id: "frame-classic",
    name: "Khung Cơ Bản",
    slot: "frame",
    icon: "🟦",
    color: "#38bdf8",
    accent: "#2563eb",
    priceCoins: 0,
    description: "Khung tên tiêu chuẩn.",
  },
  {
    id: "frame-squad",
    name: "Khung Tổ Đội Bất Bại",
    slot: "frame",
    icon: "🛡️",
    color: "#fbbf24",
    accent: "#f97316",
    priceCoins: 300,
    description: "Tặng miễn phí khi đạt chuỗi thắng Squad Ops 4v4 hoặc đổi Xu.",
  },
  // Mở khóa chạm nhẹ hệ sinh thái d10hub
  {
    id: "unlock-blueprint",
    name: "Bản vẽ Biệt Thự D10 Craft",
    slot: "unlock",
    icon: "🏰",
    color: "#22c55e",
    accent: "#16a34a",
    priceCoins: 150,
    description: "Cho phép dựng nhà trú ẩn tức thì bằng 1 chạm trong D10 Craft.",
  },
  {
    id: "unlock-huy990-theme",
    name: "Theme Huy-990 PRO Gold",
    slot: "unlock",
    icon: "🧮",
    color: "#eab308",
    accent: "#ca8a04",
    priceCoins: 350,
    description: "Huy hiệu & theme Hoàng Kim cho hệ sinh thái Schooli OS.",
  },
];

export const SEASON_PASS_TIERS: SeasonPassTier[] = [
  { tier: 1, xpRequired: 100, title: "Khởi động mùa lễ", rewardType: "coins", rewardAmount: 120, icon: "🪙" },
  { tier: 2, xpRequired: 220, title: "Tinh thể năng lượng", rewardType: "gems", rewardAmount: 15, icon: "💎" },
  { tier: 3, xpRequired: 360, title: "Quỹ Xu Cao Thủ", rewardType: "coins", rewardAmount: 200, icon: "🪙" },
  { tier: 4, xpRequired: 520, title: "Skin Súng Hỏa Long", rewardType: "cosmetic", cosmeticId: "gun-dragon", icon: "🐉" },
  { tier: 5, xpRequired: 700, title: "Rương Kim Cương", rewardType: "gems", rewardAmount: 30, icon: "💎" },
  { tier: 6, xpRequired: 920, title: "Skin Phượng Hoàng", rewardType: "cosmetic", cosmeticId: "skin-phoenix", icon: "🔥" },
  { tier: 7, xpRequired: 1180, title: "Kho báu Cuối Mùa", rewardType: "coins", rewardAmount: 400, icon: "🏆" },
  { tier: 8, xpRequired: 1500, title: "Danh hiệu Thách Đấu", rewardType: "gems", rewardAmount: 60, icon: "👑" },
];

export const ARENA_RANKS: ArenaRankInfo[] = [
  { tierName: "Đồng", badge: "🥉", color: "#cd7f32", minPoints: 0, nextPoints: 100 },
  { tierName: "Bạc", badge: "🥈", color: "#cbd5e1", minPoints: 100, nextPoints: 220 },
  { tierName: "Vàng", badge: "🥇", color: "#facc15", minPoints: 220, nextPoints: 360 },
  { tierName: "Bạch Kim", badge: "💠", color: "#38bdf8", minPoints: 360, nextPoints: 520 },
  { tierName: "Kim Cương", badge: "💎", color: "#818cf8", minPoints: 520, nextPoints: 720 },
  { tierName: "Cao Thủ", badge: "⚔️", color: "#c084fc", minPoints: 720, nextPoints: 950 },
  { tierName: "Thách Đấu", badge: "👑", color: "#f43f5e", minPoints: 950, nextPoints: null },
];

export function getArenaRankInfo(points: number): ArenaRankInfo {
  let matched = ARENA_RANKS[0]!;
  for (const r of ARENA_RANKS) {
    if (points >= r.minPoints) matched = r;
  }
  return matched;
}

const DEFAULT_QUESTS: SeasonQuest[] = [
  // 80% nhiệm vụ chơi game (4/5 nhiệm vụ)
  {
    id: "q-crush-match",
    title: "Ghép nổ 15 viên kẹo trong D10 Crush",
    category: "game",
    target: 15,
    progress: 0,
    rewardXp: 80,
    rewardCoins: 60,
    claimed: false,
  },
  {
    id: "q-royale-elim",
    title: "Hạ gục 3 đối thủ trong D10 Royale / Squad Ops",
    category: "game",
    target: 3,
    progress: 0,
    rewardXp: 110,
    rewardCoins: 90,
    claimed: false,
  },
  {
    id: "q-studio-craft",
    title: "Hoàn thành 1 map Obby hoặc đào 10 khối D10 Craft",
    category: "game",
    target: 1,
    progress: 0,
    rewardXp: 90,
    rewardCoins: 75,
    claimed: false,
  },
  {
    id: "q-arena-play",
    title: "Chơi 1 trận D10 Arena 3v3",
    category: "game",
    target: 1,
    progress: 0,
    rewardXp: 100,
    rewardCoins: 80,
    claimed: false,
  },
  // 20% nhiệm vụ học tập tự nguyện (1/5 nhiệm vụ — XP cao khuyến khích)
  {
    id: "q-study-streak",
    title: "Giữ chuỗi học tập /daily-streak hôm nay (Tự nguyện)",
    category: "study",
    target: 1,
    progress: 0,
    rewardXp: 180,
    rewardCoins: 120,
    claimed: false,
  },
];

const INITIAL_PROFILE: D10GameProfile = {
  playerName: "Học sinh D10",
  coins: 280,
  gems: 25,
  passXp: 90,
  claimedPassTiers: [],
  streakDays: 3,
  hearts: 5,
  maxHearts: 5,
  lastHeartLostAt: null,
  ownedCosmetics: ["skin-cyan", "gun-steel", "pet-none", "frame-classic"],
  equipped: {
    skin: "skin-cyan",
    gunSkin: "gun-steel",
    pet: "pet-none",
    frame: "frame-classic",
  },
  stats: {
    crushLevel: 1,
    crushBestScore: 0,
    royaleWins: 0,
    royaleBestRank: 16,
    royaleKills: 0,
    studioMapsPlayed: 0,
    studioPublishedPlays: 4,
    craftNightsSurvived: 0,
    squadWinStreak: 0,
    squadBestStreak: 0,
    arenaPoints: 140,
    arenaWins: 1,
  },
  quests: DEFAULT_QUESTS,
  claimedStudyKeys: [],
  studyLedger: [],
};

const STORAGE_KEY = "d10_game_ecosystem_v1";

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

type Listener = () => void;

class D10GameStore {
  private profile: D10GameProfile = { ...INITIAL_PROFILE };
  private hydrated = false;
  private listeners = new Set<Listener>();

  private storageListenerAttached = false;

  private loadFromStorage() {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<D10GameProfile>;
        this.profile = {
          ...INITIAL_PROFILE,
          ...parsed,
          equipped: {
            ...INITIAL_PROFILE.equipped,
            ...(parsed.equipped ?? {}),
          },
          stats: {
            ...INITIAL_PROFILE.stats,
            ...(parsed.stats ?? {}),
          },
          quests:
            Array.isArray(parsed.quests) && parsed.quests.length > 0
              ? parsed.quests
              : DEFAULT_QUESTS,
          claimedStudyKeys: Array.isArray(parsed.claimedStudyKeys)
            ? parsed.claimedStudyKeys
            : [],
          studyLedger: Array.isArray(parsed.studyLedger)
            ? parsed.studyLedger
            : [],
        };
      }
      this.refreshHeartsInternal();
    } catch {
      // Dùng mặc định nếu localStorage không khả dụng
    }
  }

  private ensureHydrated() {
    if (this.hydrated || typeof window === "undefined") return;
    this.hydrated = true;
    this.loadFromStorage();
    if (!this.storageListenerAttached) {
      this.storageListenerAttached = true;
      window.addEventListener("storage", (event) => {
        if (event.key === STORAGE_KEY) {
          this.loadFromStorage();
          this.listeners.forEach((fn) => fn());
        }
      });
    }
  }

  private persist() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
      window.localStorage.setItem("d10_streak", String(this.profile.streakDays));
      window.localStorage.setItem("d10_exp", String(this.profile.passXp));
    } catch {
      // Bỏ qua lỗi quota
    }
  }

  private emit() {
    this.persist();
    this.listeners.forEach((fn) => fn());
  }

  subscribe(listener: Listener): () => void {
    this.ensureHydrated();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private refreshHeartsInternal(): boolean {
    if (
      this.profile.hearts >= this.profile.maxHearts ||
      !this.profile.lastHeartLostAt
    ) {
      return false;
    }
    const elapsed = Date.now() - this.profile.lastHeartLostAt;
    const recovered = Math.floor(elapsed / HEART_REGEN_MS);
    if (recovered <= 0) return false;
    const nextHearts = Math.min(
      this.profile.maxHearts,
      this.profile.hearts + recovered
    );
    this.profile = {
      ...this.profile,
      hearts: nextHearts,
      lastHeartLostAt:
        nextHearts >= this.profile.maxHearts
          ? null
          : this.profile.lastHeartLostAt + recovered * HEART_REGEN_MS,
    };
    return true;
  }

  getProfile(): D10GameProfile {
    this.ensureHydrated();
    if (this.refreshHeartsInternal()) {
      this.persist();
    }
    return this.profile;
  }

  getCosmeticById(id: string): CosmeticItem | undefined {
    return COSMETIC_CATALOG.find((c) => c.id === id);
  }

  setPlayerName(name: string) {
    this.ensureHydrated();
    const trimmed = name.trim().slice(0, 20);
    if (!trimmed) return;
    this.profile = { ...this.profile, playerName: trimmed };
    this.emit();
  }

  addRewards(coins: number, passXp: number, gems = 0) {
    this.ensureHydrated();
    this.profile = {
      ...this.profile,
      coins: Math.max(0, this.profile.coins + Math.round(coins)),
      gems: Math.max(0, this.profile.gems + Math.round(gems)),
      passXp: Math.max(0, this.profile.passXp + Math.round(passXp)),
    };
    this.emit();
  }

  // Cầu nối Học để cày Game (Idempotent theo rewardKey chống bấm lặp farm xu)
  grantStudyReward(params: {
    rewardKey: string;
    source: StudyRewardSource;
    label: string;
    coins: number;
    passXp: number;
    gems?: number;
    incrementStreak?: boolean;
    refillHeart?: boolean;
  }): StudyRewardGrantResult {
    this.ensureHydrated();
    const safeCoins = Math.max(0, Math.round(params.coins));
    const safeXp = Math.max(0, Math.round(params.passXp));
    const safeGems = Math.max(0, Math.round(params.gems ?? 0));

    if (this.profile.claimedStudyKeys.includes(params.rewardKey)) {
      return {
        granted: false,
        coins: 0,
        passXp: 0,
        gems: 0,
        totalCoins: this.profile.coins,
        totalPassXp: this.profile.passXp,
        streakDays: this.profile.streakDays,
        heartRefilled: false,
      };
    }

    const canRefillHeart =
      Boolean(params.refillHeart) && this.profile.hearts < this.profile.maxHearts;
    const nextHearts = canRefillHeart
      ? Math.min(this.profile.maxHearts, this.profile.hearts + 1)
      : this.profile.hearts;

    const entry: StudyRewardEntry = {
      id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rewardKey: params.rewardKey,
      source: params.source,
      label: params.label,
      coins: safeCoins,
      passXp: safeXp,
      gems: safeGems,
      createdAt: new Date().toISOString(),
    };

    const nextQuests = this.profile.quests.map((q) => {
      if (q.id !== "q-study-streak" || q.claimed) return q;
      return { ...q, progress: Math.min(q.target, q.progress + 1) };
    });

    this.profile = {
      ...this.profile,
      coins: this.profile.coins + safeCoins,
      gems: this.profile.gems + safeGems,
      passXp: this.profile.passXp + safeXp,
      streakDays: params.incrementStreak
        ? this.profile.streakDays + 1
        : this.profile.streakDays,
      hearts: nextHearts,
      lastHeartLostAt:
        nextHearts >= this.profile.maxHearts ? null : this.profile.lastHeartLostAt,
      quests: nextQuests,
      claimedStudyKeys: [...this.profile.claimedStudyKeys.slice(-199), params.rewardKey],
      studyLedger: [entry, ...this.profile.studyLedger].slice(0, 40),
    };
    this.emit();
    void this.syncStudyRewardToSupabase(entry);

    return {
      granted: true,
      coins: safeCoins,
      passXp: safeXp,
      gems: safeGems,
      totalCoins: this.profile.coins,
      totalPassXp: this.profile.passXp,
      streakDays: this.profile.streakDays,
      heartRefilled: canRefillHeart,
    };
  }

  private async syncStudyRewardToSupabase(entry: StudyRewardEntry) {
    try {
      const client = getOptionalSupabaseClient();
      if (!client) return;
      const playerKey = this.profile.playerName.trim() || "Học sinh D10";
      await client.from("d10_study_reward_ledger").insert({
        player_key: playerKey,
        reward_key: entry.rewardKey,
        source: entry.source,
        label: entry.label,
        coins: entry.coins,
        pass_xp: entry.passXp,
        gems: entry.gems,
      });
    } catch {
      // Đồng bộ nền tự nguyện: không làm gián đoạn trải nghiệm offline/localStorage
    }
  }

  advanceQuest(questId: string, delta = 1) {
    this.ensureHydrated();
    let changed = false;
    const nextQuests = this.profile.quests.map((q) => {
      if (q.id !== questId || q.claimed) return q;
      const nextProgress = Math.min(q.target, q.progress + delta);
      if (nextProgress !== q.progress) changed = true;
      return { ...q, progress: nextProgress };
    });
    if (changed) {
      this.profile = { ...this.profile, quests: nextQuests };
      this.emit();
    }
  }

  claimQuest(questId: string): boolean {
    this.ensureHydrated();
    const target = this.profile.quests.find((q) => q.id === questId);
    if (!target || target.claimed || target.progress < target.target) {
      return false;
    }
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + target.rewardCoins,
      passXp: this.profile.passXp + target.rewardXp,
      quests: this.profile.quests.map((q) =>
        q.id === questId ? { ...q, claimed: true } : q
      ),
    };
    this.emit();
    return true;
  }

  claimPassTier(tier: number): boolean {
    this.ensureHydrated();
    const info = SEASON_PASS_TIERS.find((t) => t.tier === tier);
    if (!info) return false;
    if (this.profile.passXp < info.xpRequired) return false;
    if (this.profile.claimedPassTiers.includes(tier)) return false;

    const nextOwned = [...this.profile.ownedCosmetics];
    let nextCoins = this.profile.coins;
    let nextGems = this.profile.gems;

    if (info.rewardType === "coins" && info.rewardAmount) {
      nextCoins += info.rewardAmount;
    } else if (info.rewardType === "gems" && info.rewardAmount) {
      nextGems += info.rewardAmount;
    } else if (
      info.rewardType === "cosmetic" &&
      info.cosmeticId &&
      !nextOwned.includes(info.cosmeticId)
    ) {
      nextOwned.push(info.cosmeticId);
    }

    this.profile = {
      ...this.profile,
      coins: nextCoins,
      gems: nextGems,
      ownedCosmetics: nextOwned,
      claimedPassTiers: [...this.profile.claimedPassTiers, tier],
    };
    this.emit();
    return true;
  }

  buyCosmetic(id: string): { ok: boolean; message: string } {
    this.ensureHydrated();
    const item = this.getCosmeticById(id);
    if (!item) return { ok: false, message: "Không tìm thấy vật phẩm." };
    if (this.profile.ownedCosmetics.includes(id)) {
      return { ok: false, message: "Bạn đã sở hữu vật phẩm này." };
    }
    if (item.passTierRequired) {
      return {
        ok: false,
        message: `Mở khóa tại Mốc ${item.passTierRequired} của D10 Season Pass.`,
      };
    }
    if (this.profile.coins < item.priceCoins) {
      return { ok: false, message: "Chưa đủ Xu chung để mở khóa." };
    }
    this.profile = {
      ...this.profile,
      coins: this.profile.coins - item.priceCoins,
      ownedCosmetics: [...this.profile.ownedCosmetics, id],
    };
    this.emit();
    return { ok: true, message: `Đã mở khóa ${item.name}!` };
  }

  equipCosmetic(id: string): boolean {
    this.ensureHydrated();
    const item = this.getCosmeticById(id);
    if (!item || !this.profile.ownedCosmetics.includes(id)) return false;
    if (item.slot === "unlock") return false;
    this.profile = {
      ...this.profile,
      equipped: {
        ...this.profile.equipped,
        [item.slot]: id,
      },
    };
    this.emit();
    return true;
  }

  consumeHeart(): boolean {
    this.ensureHydrated();
    this.refreshHeartsInternal();
    if (this.profile.hearts <= 0) return false;
    const nextHearts = this.profile.hearts - 1;
    this.profile = {
      ...this.profile,
      hearts: nextHearts,
      lastHeartLostAt: this.profile.lastHeartLostAt ?? Date.now(),
    };
    this.emit();
    return true;
  }

  refillHeartsByStudyChallenge() {
    this.ensureHydrated();
    this.profile = {
      ...this.profile,
      hearts: this.profile.maxHearts,
      lastHeartLostAt: null,
    };
    this.advanceQuest("q-study-streak", 1);
    this.emit();
  }

  recordCrushResult(score: number, clearedLevel: boolean, matchedGems: number) {
    this.ensureHydrated();
    const coins = Math.max(15, Math.round(score / 60)) + (clearedLevel ? 35 : 0);
    const xp = clearedLevel ? 65 : 25;
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + coins,
      passXp: this.profile.passXp + xp,
      stats: {
        ...this.profile.stats,
        crushBestScore: Math.max(this.profile.stats.crushBestScore, score),
        crushLevel: clearedLevel
          ? this.profile.stats.crushLevel + 1
          : this.profile.stats.crushLevel,
      },
    };
    this.advanceQuest("q-crush-match", matchedGems);
    this.emit();
    return { coins, xp };
  }

  recordRoyaleResult(rank: number, kills: number) {
    this.ensureHydrated();
    const rankBonus =
      rank === 1 ? 120 : rank <= 3 ? 75 : rank <= 10 ? 40 : 15;
    const coins = rankBonus + kills * 18;
    const xp = rank === 1 ? 110 : rank <= 5 ? 70 : 35;
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + coins,
      passXp: this.profile.passXp + xp,
      stats: {
        ...this.profile.stats,
        royaleWins: this.profile.stats.royaleWins + (rank === 1 ? 1 : 0),
        royaleBestRank: Math.min(this.profile.stats.royaleBestRank, rank),
        royaleKills: this.profile.stats.royaleKills + kills,
      },
    };
    if (kills > 0) this.advanceQuest("q-royale-elim", kills);
    this.emit();
    return { coins, xp };
  }

  recordStudioClear(collectedCoins: number) {
    this.ensureHydrated();
    const coins = 35 + collectedCoins * 5;
    const xp = 60;
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + coins,
      passXp: this.profile.passXp + xp,
      stats: {
        ...this.profile.stats,
        studioMapsPlayed: this.profile.stats.studioMapsPlayed + 1,
      },
    };
    this.advanceQuest("q-studio-craft", 1);
    this.emit();
    return { coins, xp };
  }

  recordCraftProgress(blocksMined: number, nightsSurvived: number) {
    this.ensureHydrated();
    const coins = Math.max(10, blocksMined * 2 + nightsSurvived * 45);
    const xp = Math.max(20, nightsSurvived * 50 + Math.floor(blocksMined / 3) * 5);
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + coins,
      passXp: this.profile.passXp + xp,
      stats: {
        ...this.profile.stats,
        craftNightsSurvived: Math.max(
          this.profile.stats.craftNightsSurvived,
          nightsSurvived
        ),
      },
    };
    if (blocksMined >= 10) this.advanceQuest("q-studio-craft", 1);
    this.emit();
    return { coins, xp };
  }

  recordSquadOpsResult(won: boolean, kills: number, revives: number) {
    this.ensureHydrated();
    const nextStreak = won ? this.profile.stats.squadWinStreak + 1 : 0;
    const coins = (won ? 95 : 25) + kills * 15 + revives * 20;
    const xp = won ? 95 : 40;
    const nextOwned = [...this.profile.ownedCosmetics];
    let unlockedFrame = false;
    if (nextStreak >= 2 && !nextOwned.includes("frame-squad")) {
      nextOwned.push("frame-squad");
      unlockedFrame = true;
    }
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + coins,
      passXp: this.profile.passXp + xp,
      ownedCosmetics: nextOwned,
      stats: {
        ...this.profile.stats,
        squadWinStreak: nextStreak,
        squadBestStreak: Math.max(
          this.profile.stats.squadBestStreak,
          nextStreak
        ),
      },
    };
    if (kills > 0) this.advanceQuest("q-royale-elim", kills);
    this.emit();
    return { coins, xp, unlockedFrame };
  }

  recordArenaResult(won: boolean, kills: number) {
    this.ensureHydrated();
    const pointDelta = won ? 38 + kills * 4 : -14;
    const nextPoints = Math.max(0, this.profile.stats.arenaPoints + pointDelta);
    const coins = (won ? 100 : 30) + kills * 12;
    const xp = won ? 105 : 45;
    this.profile = {
      ...this.profile,
      coins: this.profile.coins + coins,
      passXp: this.profile.passXp + xp,
      stats: {
        ...this.profile.stats,
        arenaPoints: nextPoints,
        arenaWins: this.profile.stats.arenaWins + (won ? 1 : 0),
      },
    };
    this.advanceQuest("q-arena-play", 1);
    this.emit();
    return { coins, xp, pointDelta, nextPoints };
  }
}

export const d10GameStore = new D10GameStore();

// Kết nối Supabase Realtime an toàn (chỉ khởi tạo khi đã cấu hình biến môi trường)
let cachedClient: SupabaseClient | null = null;

export function getOptionalSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  if (!cachedClient) {
    cachedClient = createClient(url, anon);
  }
  return cachedClient;
}

export function generateRoomCode6(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function subscribeRealtimeRoom(
  roomCode: string,
  playerName: string,
  onMessage: (msg: RoomMessage) => void,
  onStatusChange: (status: "realtime" | "local") => void
): { sendChat: (text: string) => void; leave: () => void } {
  const client = getOptionalSupabaseClient();
  if (!client) {
    onStatusChange("local");
    return {
      sendChat: (text: string) => {
        onMessage({
          id: `loc-${Date.now()}`,
          sender: playerName,
          text,
          time: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      },
      leave: () => undefined,
    };
  }

  let channel: RealtimeChannel | null = client.channel(`d10-room-${roomCode}`, {
    config: { broadcast: { self: true } },
  });

  channel
    .on("broadcast", { event: "room-chat" }, (payload) => {
      const data = payload.payload as RoomMessage | undefined;
      if (data && typeof data.text === "string") {
        onMessage(data);
      }
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        onStatusChange("realtime");
      }
    });

  return {
    sendChat: (text: string) => {
      const msg: RoomMessage = {
        id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: playerName,
        text,
        time: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      if (channel) {
        void channel.send({
          type: "broadcast",
          event: "room-chat",
          payload: msg,
        });
      }
    },
    leave: () => {
      if (channel) {
        void client.removeChannel(channel);
        channel = null;
      }
    },
  };
}
