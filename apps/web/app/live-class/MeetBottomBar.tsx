"use client";

import React, { useEffect, useState } from "react";
import {
  Captions,
  Circle,
  Columns2,
  Hand,
  LayoutGrid,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  MoreVertical,
  Phone,
  PhoneOff,
  PictureInPicture2,
  Presentation,
  ShieldCheck,
  Smile,
  Sparkles,
  Timer,
  Video,
  VideoOff,
  Wand2,
} from "lucide-react";

export type MeetSideDrawer =
  | "chat"
  | "tools"
  | "host"
  | "gemini"
  | "effects"
  | null;

export const MEET_REACTIONS = [
  "💖",
  "👍",
  "🎉",
  "👏",
  "😂",
  "😮",
  "😢",
  "🤔",
] as const;

interface MeetBottomBarProps {
  roomCode: string;
  mode: "peerjs" | "jitsi";
  inCall: boolean;
  micEnabled: boolean;
  camEnabled: boolean;
  screenSharing: boolean;
  captionsOn: boolean;
  handRaised: boolean;
  isRecording: boolean;
  recordingText: string;
  boardLayout: "split" | "board" | "video";
  activeDrawer: MeetSideDrawer;
  unreadChatCount?: number;
  allowReactions: boolean;
  allowScreenShare: boolean;
  allowMic: boolean;
  onStartCall: () => void;
  onHangUp: () => void;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  onSendReaction: (emoji: string) => void;
  onToggleCaptions: () => void;
  onToggleHand: () => void;
  onToggleRecording: () => void;
  onChangeLayout: (layout: "split" | "board" | "video") => void;
  onToggleFullscreen: () => void;
  onOpenPiP: () => void;
  onStartQuickTimer: (minutes: number) => void;
  onSelectDrawer: (drawer: MeetSideDrawer) => void;
}

/**
 * Thanh điều khiển đáy chuẩn Google Meet quen thuộc:
 * - Trái: Đồng hồ + Mã lớp + nút Hỏi Gemini
 * - Giữa: Micro · Camera · Trình bày · Phản ứng (8 Emoji) · Phụ đề · Giơ tay · Tùy chọn khác (⋮) · Kết thúc/Vào gọi
 * - Phải: Tin nhắn · Công cụ cuộc họp · Bộ điều khiển người tổ chức
 */
export default function MeetBottomBar({
  roomCode,
  mode,
  inCall,
  micEnabled,
  camEnabled,
  screenSharing,
  captionsOn,
  handRaised,
  isRecording,
  recordingText,
  boardLayout,
  activeDrawer,
  allowReactions,
  allowScreenShare,
  allowMic,
  onStartCall,
  onHangUp,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
  onSendReaction,
  onToggleCaptions,
  onToggleHand,
  onToggleRecording,
  onChangeLayout,
  onToggleFullscreen,
  onOpenPiP,
  onStartQuickTimer,
  onSelectDrawer,
}: MeetBottomBarProps) {
  const [clock, setClock] = useState("");
  const [showReactions, setShowReactions] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  useEffect(() => {
    const update = () =>
      setClock(
        new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    update();
    const id = setInterval(update, 15000);
    return () => clearInterval(id);
  }, []);

  const toggleDrawer = (target: Exclude<MeetSideDrawer, null>) => {
    onSelectDrawer(activeDrawer === target ? null : target);
  };

  return (
    <div className="relative bg-[#18191b] border-t border-white/10 px-3 md:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 z-30">
      {/* ==================== TRÁI: GIỜ | MÃ PHÒNG + HỎI GEMINI ==================== */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-gray-300">
          <span className="font-mono text-white">{clock || "--:--"}</span>
          <span className="text-gray-600">|</span>
          <span className="truncate max-w-[150px] text-gray-300">
            {roomCode}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleDrawer("gemini")}
          className={
            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition cursor-pointer " +
            (activeDrawer === "gemini"
              ? "bg-violet-600/30 border-violet-400 text-violet-200"
              : "bg-[#242629] hover:bg-[#2f3237] border-white/10 text-gray-200")
          }
          title="Hỏi Gemini & Tự động tóm tắt buổi học"
        >
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          <span>Hỏi Gemini</span>
          <span className="hidden sm:inline rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-gray-300 font-medium">
            AI
          </span>
        </button>
      </div>

      {/* ==================== GIỮA: CỤM NÚT TRÒN CHUẨN GOOGLE MEET ==================== */}
      <div className="relative flex items-center gap-1.5 sm:gap-2 bg-[#232528] border border-white/10 rounded-full px-2.5 py-1.5 shadow-lg">
        {/* Thanh nổi 8 Emoji cảm xúc (y hệt Google Meet) */}
        {showReactions && (
          <div className="absolute -top-14 left-1/2 -translate-x-1/2 bg-[#25272b] border border-white/15 rounded-full px-3 py-1.5 shadow-2xl flex items-center gap-1.5 z-40">
            {MEET_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onSendReaction(emoji);
                  setShowReactions(false);
                }}
                className="w-8 h-8 rounded-full hover:bg-white/10 hover:scale-125 transition text-lg flex items-center justify-center cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Menu 3 chấm nổi (Ghi hình · Hẹn giờ · Bố cục · Toàn màn hình · PiP) */}
        {showMoreMenu && (
          <div className="absolute bottom-14 right-0 w-64 rounded-2xl bg-[#202226] border border-white/15 shadow-2xl py-2 text-xs text-gray-100 z-40">
            <button
              type="button"
              onClick={() => {
                onToggleRecording();
                setShowMoreMenu(false);
              }}
              className="w-full px-3.5 py-2.5 hover:bg-white/10 flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5 font-semibold">
                <Circle
                  className={
                    "w-4 h-4 " +
                    (isRecording
                      ? "fill-rose-500 text-rose-500 animate-pulse"
                      : "text-rose-400")
                  }
                />
                <span>
                  {isRecording
                    ? `Dừng ghi hình (${recordingText})`
                    : "Ghi hình buổi học 60fps"}
                </span>
              </span>
            </button>

            <div className="px-3.5 py-2 border-y border-white/10 space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold text-gray-400">
                <Timer className="w-3.5 h-3.5 text-amber-400" />
                <span>Hẹn giờ đếm ngược cho lớp:</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[5, 10, 15, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      onStartQuickTimer(m);
                      setShowMoreMenu(false);
                    }}
                    className="rounded-lg bg-white/10 hover:bg-sky-500/30 py-1 font-bold text-[11px] cursor-pointer"
                  >
                    {m}p
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onChangeLayout(
                  boardLayout === "split"
                    ? "board"
                    : boardLayout === "board"
                      ? "video"
                      : "split"
                );
                setShowMoreMenu(false);
              }}
              className="w-full px-3.5 py-2.5 hover:bg-white/10 flex items-center gap-2.5 font-semibold cursor-pointer"
            >
              <Columns2 className="w-4 h-4 text-sky-400" />
              <span>
                Đổi bố cục (
                {boardLayout === "split"
                  ? "Bảng + Video"
                  : boardLayout === "board"
                    ? "Chỉ Bảng"
                    : "Chỉ Video"}
                )
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleDrawer("effects");
                setShowMoreMenu(false);
              }}
              className="w-full px-3.5 py-2.5 hover:bg-white/10 flex items-center gap-2.5 font-semibold cursor-pointer"
            >
              <Wand2 className="w-4 h-4 text-sky-400" />
              <span>Nền và hiệu ứng</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleFullscreen();
                setShowMoreMenu(false);
              }}
              className="w-full px-3.5 py-2.5 hover:bg-white/10 flex items-center gap-2.5 font-semibold cursor-pointer"
            >
              <Maximize2 className="w-4 h-4 text-emerald-400" />
              <span>Chiếu bảng toàn màn hình (F5)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenPiP();
                setShowMoreMenu(false);
              }}
              className="w-full px-3.5 py-2.5 hover:bg-white/10 flex items-center gap-2.5 font-semibold cursor-pointer"
            >
              <PictureInPicture2 className="w-4 h-4 text-amber-300" />
              <span>Mở hình trong hình (PiP)</span>
            </button>
          </div>
        )}

        {/* 1. Micro */}
        <button
          type="button"
          disabled={!allowMic && !inCall}
          onClick={() => {
            if (!inCall && mode === "peerjs") {
              onStartCall();
            } else {
              onToggleMic();
            }
          }}
          title={micEnabled ? "Tắt micrô" : "Bật micrô"}
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer " +
            (micEnabled
              ? "bg-[#33363b] hover:bg-[#41454c] text-white"
              : "bg-[#f2b8b5] hover:bg-[#f6c9c7] text-[#601410]")
          }
        >
          {micEnabled ? (
            <Mic className="w-4 h-4" />
          ) : (
            <MicOff className="w-4 h-4" />
          )}
        </button>

        {/* 2. Camera */}
        <button
          type="button"
          onClick={() => {
            if (!inCall && mode === "peerjs") {
              onStartCall();
            } else {
              onToggleCam();
            }
          }}
          title={camEnabled ? "Tắt máy ảnh" : "Bật máy ảnh"}
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer " +
            (camEnabled
              ? "bg-[#33363b] hover:bg-[#41454c] text-white"
              : "bg-[#f2b8b5] hover:bg-[#f6c9c7] text-[#601410]")
          }
        >
          {camEnabled ? (
            <Video className="w-4 h-4" />
          ) : (
            <VideoOff className="w-4 h-4" />
          )}
        </button>

        {/* 3. Trình bày màn hình / Bảng */}
        <button
          type="button"
          disabled={!allowScreenShare}
          onClick={() => {
            if (inCall && mode === "peerjs") {
              onToggleScreenShare();
            } else {
              onChangeLayout(boardLayout === "video" ? "split" : "board");
            }
          }}
          title={
            inCall && mode === "peerjs"
              ? screenSharing
                ? "Dừng chia sẻ màn hình"
                : "Trình bày ngay (Chia sẻ màn hình)"
              : "Mở Bảng giảng D10π"
          }
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer disabled:opacity-40 " +
            (screenSharing
              ? "bg-[#a8c7fa] text-[#062e6f]"
              : "bg-[#33363b] hover:bg-[#41454c] text-white")
          }
        >
          {inCall && mode === "peerjs" ? (
            <MonitorUp className="w-4 h-4" />
          ) : (
            <Presentation className="w-4 h-4" />
          )}
        </button>

        {/* 4. Phản ứng cảm xúc (8 Emoji) */}
        <button
          type="button"
          disabled={!allowReactions}
          onClick={() => {
            setShowReactions((v) => !v);
            setShowMoreMenu(false);
          }}
          title="Gửi phản ứng cảm xúc"
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer disabled:opacity-40 " +
            (showReactions
              ? "bg-[#a8c7fa] text-[#062e6f]"
              : "bg-[#33363b] hover:bg-[#41454c] text-white")
          }
        >
          <Smile className="w-4 h-4" />
        </button>

        {/* 5. Phụ đề trực tiếp (CC) */}
        <button
          type="button"
          onClick={onToggleCaptions}
          title={captionsOn ? "Tắt phụ đề trực tiếp" : "Bật phụ đề trực tiếp (Tiếng Việt)"}
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer " +
            (captionsOn
              ? "bg-[#a8c7fa] text-[#062e6f]"
              : "bg-[#33363b] hover:bg-[#41454c] text-white")
          }
        >
          <Captions className="w-4 h-4" />
        </button>

        {/* 6. Giơ tay */}
        <button
          type="button"
          onClick={onToggleHand}
          title={handRaised ? "Hạ tay xuống" : "Giơ tay phát biểu"}
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer " +
            (handRaised
              ? "bg-[#a8c7fa] text-[#062e6f]"
              : "bg-[#33363b] hover:bg-[#41454c] text-white")
          }
        >
          <Hand className="w-4 h-4" />
        </button>

        {/* 7. Tùy chọn khác (⋮) */}
        <button
          type="button"
          onClick={() => {
            setShowMoreMenu((v) => !v);
            setShowReactions(false);
          }}
          title="Tùy chọn khác (Ghi hình · Hẹn giờ · Toàn màn hình · PiP)"
          className={
            "w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer " +
            (showMoreMenu
              ? "bg-[#a8c7fa] text-[#062e6f]"
              : "bg-[#33363b] hover:bg-[#41454c] text-white")
          }
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {/* 8. Rời khỏi cuộc gọi / Bắt đầu gọi video */}
        {mode === "peerjs" && (
          <button
            type="button"
            onClick={inCall ? onHangUp : onStartCall}
            title={inCall ? "Rời khỏi cuộc gọi" : "Bắt đầu gọi video ngay"}
            className={
              "h-10 px-4 rounded-full flex items-center justify-center gap-1.5 font-bold text-xs transition cursor-pointer ml-0.5 " +
              (inCall
                ? "bg-[#ea4335] hover:bg-[#d93025] text-white"
                : "bg-emerald-600 hover:bg-emerald-500 text-white")
            }
          >
            {inCall ? (
              <PhoneOff className="w-4 h-4" />
            ) : (
              <>
                <Phone className="w-4 h-4" />
                <span className="hidden sm:inline">Vào gọi</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* ==================== PHẢI: CÁC NÚT NGĂN MEET (NỀN & HIỆU ỨNG · TIN NHẮN · CÔNG CỤ · NGƯỜI TỔ CHỨC) ==================== */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => toggleDrawer("effects")}
          title="Nền và hiệu ứng (Nền ảo · Làm mờ · Bộ lọc · Trang điểm)"
          className={
            "p-2.5 rounded-full transition cursor-pointer " +
            (activeDrawer === "effects"
              ? "bg-[#a8c7fa]/20 text-[#a8c7fa]"
              : "text-gray-300 hover:bg-white/10 hover:text-white")
          }
        >
          <Wand2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => toggleDrawer("chat")}
          title="Tin nhắn trong cuộc gọi"
          className={
            "p-2.5 rounded-full transition cursor-pointer " +
            (activeDrawer === "chat"
              ? "bg-[#a8c7fa]/20 text-[#a8c7fa]"
              : "text-gray-300 hover:bg-white/10 hover:text-white")
          }
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => toggleDrawer("tools")}
          title="Công cụ cuộc họp (Ghi · Chép lời · Hẹn giờ · Polls · Điểm danh)"
          className={
            "p-2.5 rounded-full transition cursor-pointer " +
            (activeDrawer === "tools"
              ? "bg-[#a8c7fa]/20 text-[#a8c7fa]"
              : "text-gray-300 hover:bg-white/10 hover:text-white")
          }
        >
          <LayoutGrid className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => toggleDrawer("host")}
          title="Bộ điều khiển của người tổ chức"
          className={
            "p-2.5 rounded-full transition cursor-pointer " +
            (activeDrawer === "host"
              ? "bg-[#a8c7fa]/20 text-[#a8c7fa]"
              : "text-gray-300 hover:bg-white/10 hover:text-white")
          }
        >
          <ShieldCheck className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
