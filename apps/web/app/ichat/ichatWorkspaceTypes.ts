import type { GenerativeBlock } from "../../lib/quantumMesh";

export type IChatToolMode =
  | "none"
  | "web_search"
  | "image"
  | "video"
  | "music"
  | "canvas"
  | "deep_research"
  | "guided_learning";

export interface MusicNoteEvent {
  note: string; // VD: "C4", "E4", "G4", "A4", "REST"
  beats: number; // 0.5, 1, 1.5, 2
  chord?: string[]; // Hợp âm đệm nhẹ: ["C3", "E3", "G3"]
}

export interface MusicSpec {
  title: string;
  style: "piano" | "lofi" | "chiptune" | "ambient" | "acoustic";
  bpm: number;
  mood: string;
  notes: MusicNoteEvent[];
}

export interface VideoSceneItem {
  id: string;
  caption: string;
  voiceover: string;
  imagePrompt: string;
  imageUrl?: string;
  durationSec: number;
}

export interface VideoStoryboard {
  title: string;
  aspectRatio: "16:9" | "9:16" | "1:1";
  scenes: VideoSceneItem[];
}

export interface CanvasDocument {
  id: string;
  title: string;
  kind: "markdown" | "html" | "code" | "latex";
  language?: string;
  content: string;
  updatedAt: number;
}

export interface MessageAttachmentSummary {
  id: string;
  kind: "image" | "pdf" | "text";
  name: string;
  sizeBytes: number;
  previewUrl?: string;
}

export interface ChatMessageMeta {
  sender: "user" | "ai";
  text: string;
  nodeInfo?: string;
  latencyMs?: number;
  generativeBlocks?: GenerativeBlock[];
  imageUrl?: string;
  imagePrompt?: string;
  attachments?: MessageAttachmentSummary[];
  musicSpec?: MusicSpec;
  videoStoryboard?: VideoStoryboard;
  canvasDoc?: CanvasDocument;
  toolBadge?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  subject: string;
  grade: string;
  updatedAt: number;
  pinned?: boolean;
  messages: ChatMessageMeta[];
}

export interface NotebookItem {
  id: string;
  title: string;
  subject: string;
  content: string;
  updatedAt: number;
}

export interface LibraryItem {
  id: string;
  kind: "image" | "sketch" | "canvas" | "document";
  title: string;
  createdAt: number;
  previewUrl?: string;
  content?: string;
  docKind?: CanvasDocument["kind"];
}

export interface PersonalMemory {
  enabled: boolean;
  profile: string;
  style: string;
}

const KEY_SESSIONS = "d10_ichat_sessions_v2";
const KEY_NOTEBOOKS = "d10_ichat_notebooks_v2";
const KEY_LIBRARY = "d10_ichat_library_v2";
const KEY_MEMORY = "d10_ichat_memory_v2";

export const DEFAULT_NOTEBOOKS: NotebookItem[] = [
  {
    id: "nb-math-kntt",
    title: "Ôn tập trọng tâm Toán KNTT",
    subject: "Toán học",
    content:
      "Mục tiêu: Nắm chắc 7 hằng đẳng thức, hệ thức Viète, hàm số bậc nhất & bậc hai, hình học đường tròn và không gian Oxyz. Luôn trình bày điều kiện xác định trước khi biến đổi.",
    updatedAt: 1797400000000,
  },
  {
    id: "nb-exam-checklist",
    title: "Chiến thuật làm đề thi 9–10 điểm",
    subject: "Tự động",
    content:
      "1. Đọc kỹ đề và gạch chân dữ kiện.\n2. Làm chắc phần nhận biết & thông hiểu trước.\n3. Kiểm tra lại đơn vị, dấu, điều kiện nghiệm.\n4. Dành 10 phút cuối rà soát câu vận dụng cao.",
    updatedAt: 1797400001000,
  },
];

export const DEFAULT_MEMORY: PersonalMemory = {
  enabled: true,
  profile: "Học sinh / Giáo viên sử dụng Hệ thống Điểm 10⁺ chuẩn SGK Kết nối tri thức.",
  style: "Trình bày rõ từng bước, dễ hiểu, có ví dụ minh họa và tóm tắt trọng tâm cuối bài.",
};

export const WELCOME_MESSAGE: ChatMessageMeta = {
  sender: "ai",
  text:
    "Xin chào! Em là **iChat — Gia sư & Trợ lý AI Đa phương thức Điểm 10⁺** (chuẩn SGK Kết nối tri thức Lớp 6–12 & cấp độ Giáo sư).\n\nBấm nút **`+`** ở ô nhập để mở đầy đủ bộ công cụ: **Tải tệp / Kho Tri Thức / Vẽ phác thảo (Sketch) / Nhập mã**, **Tìm kiếm Google**, **Tạo ảnh AI**, **Tạo video**, **Tạo nhạc**, **Canvas chia đôi**, **Deep Research** và **Học có hướng dẫn**!",
  nodeInfo: "Hệ thống Lưới Lượng Tử Đa Vũ Trụ • Sẵn sàng",
};

export function createSessionId(): string {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY_SESSIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatSession[]) : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    // Giới hạn 24 hội thoại gần nhất và lược bỏ chuỗi ảnh quá nặng trong lịch sử lưu trữ để không tràn quota localStorage
    const trimmed = sessions.slice(0, 24).map((s) => ({
      ...s,
      messages: s.messages.slice(-40).map((m) => ({
        ...m,
        imageUrl:
          m.imageUrl && m.imageUrl.length > 180_000 ? undefined : m.imageUrl,
        attachments: m.attachments?.map((a) => ({
          ...a,
          previewUrl:
            a.previewUrl && a.previewUrl.length > 80_000 ? undefined : a.previewUrl,
        })),
        videoStoryboard: m.videoStoryboard
          ? {
              ...m.videoStoryboard,
              scenes: m.videoStoryboard.scenes.map((sc) => ({
                ...sc,
                imageUrl:
                  sc.imageUrl && sc.imageUrl.length > 100_000
                    ? undefined
                    : sc.imageUrl,
              })),
            }
          : undefined,
      })),
    }));
    localStorage.setItem(KEY_SESSIONS, JSON.stringify(trimmed));
  } catch {
    // Nếu vẫn chạm giới hạn quota, chỉ lưu text thuần
    try {
      const ultraLight = sessions.slice(0, 12).map((s) => ({
        ...s,
        messages: s.messages.slice(-20).map((m) => ({
          sender: m.sender,
          text: m.text.slice(0, 8000),
          nodeInfo: m.nodeInfo,
        })),
      }));
      localStorage.setItem(KEY_SESSIONS, JSON.stringify(ultraLight));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }
}

export function loadNotebooks(): NotebookItem[] {
  if (typeof window === "undefined") return DEFAULT_NOTEBOOKS;
  try {
    const raw = localStorage.getItem(KEY_NOTEBOOKS);
    if (!raw) return DEFAULT_NOTEBOOKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as NotebookItem[])
      : DEFAULT_NOTEBOOKS;
  } catch {
    return DEFAULT_NOTEBOOKS;
  }
}

export function saveNotebooks(items: NotebookItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY_NOTEBOOKS, JSON.stringify(items.slice(0, 30)));
  } catch {
    // Bỏ qua nếu đầy bộ nhớ
  }
}

export function loadLibrary(): LibraryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY_LIBRARY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LibraryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveLibrary(items: LibraryItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const safe = items.slice(0, 24).map((item) => ({
      ...item,
      previewUrl:
        item.previewUrl && item.previewUrl.length > 180_000
          ? undefined
          : item.previewUrl,
    }));
    localStorage.setItem(KEY_LIBRARY, JSON.stringify(safe));
  } catch {
    // Bỏ qua nếu đầy bộ nhớ
  }
}

export function loadPersonalMemory(): PersonalMemory {
  if (typeof window === "undefined") return DEFAULT_MEMORY;
  try {
    const raw = localStorage.getItem(KEY_MEMORY);
    if (!raw) return DEFAULT_MEMORY;
    const parsed = JSON.parse(raw) as Partial<PersonalMemory>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
      profile:
        typeof parsed.profile === "string"
          ? parsed.profile
          : DEFAULT_MEMORY.profile,
      style:
        typeof parsed.style === "string" ? parsed.style : DEFAULT_MEMORY.style,
    };
  } catch {
    return DEFAULT_MEMORY;
  }
}

export function savePersonalMemory(mem: PersonalMemory): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY_MEMORY, JSON.stringify(mem));
  } catch {
    // Bỏ qua
  }
}
