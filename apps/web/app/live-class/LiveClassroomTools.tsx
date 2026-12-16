"use client";

import React, { useState } from "react";
import {
  BarChart2,
  Captions,
  CheckCircle2,
  Circle,
  ClipboardList,
  Copy,
  Download,
  Hand,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Timer,
  UserCheck,
  X,
} from "lucide-react";
import type { MeetSideDrawer } from "./MeetBottomBar";

export interface LiveChatItem {
  sender: string;
  text: string;
  time: string;
}

export interface LivePollOption {
  key: string;
  label: string;
}

export interface LivePollState {
  id: string;
  question: string;
  options: LivePollOption[];
  votes: Record<string, string>;
  closed: boolean;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  name: string;
  joinedAt: string;
  lastSeenAt: string;
  online: boolean;
  raisedHand: boolean;
  chatCount: number;
  pollAnswered: number;
}

export interface TranscriptLine {
  time: string;
  text: string;
}

export interface HostControlState {
  hostManagement: boolean;
  allowScreenShare: boolean;
  allowReactions: boolean;
  allowMic: boolean;
  allowChat: boolean;
}

interface LiveClassroomToolsProps {
  activeDrawer: Exclude<MeetSideDrawer, null>;
  onClose: () => void;
  roomTitle: string;
  roomCode: string;
  userName: string;
  participantCount: number;
  chatMessages: LiveChatItem[];
  onSendChat: (text: string) => void;
  // Poll 1 chạm
  activePoll: LivePollState | null;
  onStartPoll: (question: string, options: LivePollOption[]) => void;
  onVotePoll: (optionKey: string) => void;
  onClosePoll: () => void;
  // Điểm danh & Giơ tay
  attendance: AttendanceRecord[];
  myHandRaised: boolean;
  onToggleRaiseHand: () => void;
  onAddManualAttendee: (name: string) => void;
  // Ghi hình · Phụ đề / Chép lời · Hẹn giờ
  isRecording: boolean;
  recordingText: string;
  onToggleRecording: () => void;
  captionsOn: boolean;
  onToggleCaptions: () => void;
  transcript: TranscriptLine[];
  onAddManualTranscript: (text: string) => void;
  timerSecondsLeft: number;
  onStartTimer: (minutes: number) => void;
  onStopTimer: () => void;
  // Bộ điều khiển người tổ chức (Host Controls — Google Meet)
  hostControls: HostControlState;
  onUpdateHostControls: (patch: Partial<HostControlState>) => void;
}

type ToolsSubTab = "overview" | "poll" | "attendance";

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={
        "w-10 h-5 rounded-full transition relative shrink-0 cursor-pointer " +
        (checked ? "bg-[#8ab4f8]" : "bg-gray-600")
      }
    >
      <span
        className={
          "block w-4 h-4 rounded-full bg-white shadow transform transition " +
          (checked ? "translate-x-5" : "translate-x-0.5")
        }
      />
    </button>
  );
}

export default function LiveClassroomTools({
  activeDrawer,
  onClose,
  roomTitle,
  roomCode,
  userName,
  participantCount,
  chatMessages,
  onSendChat,
  activePoll,
  onStartPoll,
  onVotePoll,
  onClosePoll,
  attendance,
  myHandRaised,
  onToggleRaiseHand,
  onAddManualAttendee,
  isRecording,
  recordingText,
  onToggleRecording,
  captionsOn,
  onToggleCaptions,
  transcript,
  onAddManualTranscript,
  timerSecondsLeft,
  onStartTimer,
  onStopTimer,
  hostControls,
  onUpdateHostControls,
}: LiveClassroomToolsProps) {
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>("overview");
  const [chatInput, setChatInput] = useState("");
  const [pollQuestion, setPollQuestion] = useState(
    "Chọn đáp án đúng cho bài đang giải trên bảng:"
  );
  const [pollPreset, setPollPreset] = useState<"abcd" | "tf" | "understand">(
    "abcd"
  );
  const [manualName, setManualName] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [geminiPrompt, setGeminiPrompt] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = chatInput.trim();
    if (!t || !hostControls.allowChat) return;
    onSendChat(t);
    setChatInput("");
  };

  const handleCreatePoll = () => {
    const q = pollQuestion.trim() || "Câu hỏi nhanh trên bảng:";
    const opts: LivePollOption[] =
      pollPreset === "abcd"
        ? [
            { key: "A", label: "Đáp án A" },
            { key: "B", label: "Đáp án B" },
            { key: "C", label: "Đáp án C" },
            { key: "D", label: "Đáp án D" },
          ]
        : pollPreset === "tf"
          ? [
              { key: "Đ", label: "Đúng" },
              { key: "S", label: "Sai" },
            ]
          : [
              { key: "1", label: "Hiểu rõ 100%" },
              { key: "2", label: "Cần giảng chậm lại" },
              { key: "3", label: "Chưa hiểu, cần ví dụ thêm" },
            ];
    onStartPoll(q, opts);
  };

  const handleExportAttendanceCsv = () => {
    const header = [
      "STT",
      "Họ và tên",
      "Trạng thái",
      "Giờ vào",
      "Cập nhật cuối",
      "Đang giơ tay",
      "Lượt chat",
      "Lượt trả lời Poll",
    ];
    const rows = attendance.map((a, idx) => [
      idx + 1,
      a.name,
      a.online ? "Đang học" : "Đã rời phòng",
      a.joinedAt,
      a.lastSeenAt,
      a.raisedHand ? "Có" : "Không",
      a.chatCount,
      a.pollAnswered,
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((r) => r.map(escapeCsvCell).join(","))
        .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `diem-danh-${roomCode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const callGeminiAssistant = async (customQuestion?: string) => {
    setGeneratingAi(true);
    try {
      const speechBlock = transcript
        .map((l) => `[${l.time}] ${l.text}`)
        .join("\n");
      const chatBlock = chatMessages
        .slice(-12)
        .map((m) => `${m.sender} (${m.time}): ${m.text}`)
        .join("\n");

      const prompt = customQuestion
        ? `Bạn là trợ lý AI Gemini trong lớp học trực tuyến Điểm 10+ Online (${roomTitle}). Trả lời ngắn gọn, rõ ràng bằng Tiếng Việt cho câu hỏi sau:\n${customQuestion}\n\nNgữ cảnh lớp học:\n${speechBlock || chatBlock || "(Chưa có)"}`
        : `Bạn là trợ lý giáo vụ Điểm 10+ Online. Hãy lập BIÊN BẢN TÓM TẮT BUỔI HỌC ngắn gọn bằng Tiếng Việt để gửi học sinh & phụ huynh.\nLớp: ${roomTitle} (${roomCode}) — Sĩ số: ${attendance.length} HS (${attendance.map((a) => a.name).join(", ")}).\nLời giảng / Phụ đề đã ghi:\n${speechBlock || "(Chưa bật chép lời)"}\nTin nhắn trong lớp:\n${chatBlock || "(Không có)"}\n\nTrình bày gọn 3 mục: (1) Kiến thức trọng tâm, (2) Lỗi hay mắc cần tránh, (3) Bài tập về nhà.`;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: prompt }] }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          reply?: string;
          text?: string;
          message?: string;
        };
        setAiSummary(
          data.reply ??
            data.text ??
            data.message ??
            "Đã hoàn tất tóm tắt buổi học."
        );
      } else {
        setAiSummary(
          `BIÊN BẢN LỚP ${roomTitle} (${roomCode})\n• Sĩ số: ${attendance.length} HS\n• Ghi chú đã thu (${transcript.length} ý):\n${speechBlock || "  (Chưa có ghi chú)"}`
        );
      }
    } catch {
      setAiSummary(
        `BIÊN BẢN LỚP ${roomTitle}\n• Sĩ số: ${attendance.length} HS\n${transcript.map((l) => `- [${l.time}] ${l.text}`).join("\n")}`
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const totalVotes = activePoll ? Object.keys(activePoll.votes).length : 0;
  const myVote = activePoll ? activePoll.votes[userName] : undefined;

  const drawerTitle =
    activeDrawer === "chat"
      ? "Tin nhắn trong cuộc gọi"
      : activeDrawer === "tools"
        ? "Công cụ cuộc họp"
        : activeDrawer === "host"
          ? "Bộ điều khiển của người tổ chức"
          : "Hỏi Gemini & Biên bản AI";

  return (
    <div className="bg-[#202124] border border-white/10 rounded-2xl flex flex-col flex-1 min-h-[340px] overflow-hidden shadow-xl text-gray-100">
      {/* Header chuẩn Google Meet */}
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-white truncate">{drawerTitle}</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          title="Đóng bảng bên"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* ==================== 1. TIN NHẮN TRONG CUỘC GỌI (GIỐNG MEET ẢNH 8) ==================== */}
      {activeDrawer === "chat" && (
        <>
          <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 bg-white/[0.03] text-xs">
            <span className="text-gray-300 font-medium">
              Cho phép người tham gia gửi tin nhắn
            </span>
            <ToggleSwitch
              checked={hostControls.allowChat}
              onChange={(v) => onUpdateHostControls({ allowChat: v })}
            />
          </div>

          <div className="px-3.5 py-2 border-b border-white/5 flex items-center justify-between text-[11px] text-gray-400">
            <span>{participantCount} người trong phòng</span>
            <button
              type="button"
              onClick={onToggleRaiseHand}
              className={
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold cursor-pointer " +
                (myHandRaised
                  ? "bg-[#a8c7fa] text-[#062e6f]"
                  : "bg-white/10 hover:bg-white/15 text-gray-200")
              }
            >
              <Hand className="w-3 h-3" />
              <span>{myHandRaised ? "Hạ tay" : "Giơ tay"}</span>
            </button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs max-h-[320px]">
            {chatMessages.map((m, i) => (
              <div
                key={i}
                className="bg-[#2b2d31] border border-white/5 rounded-xl p-2.5"
              >
                <div className="flex justify-between text-[10px] font-bold mb-0.5">
                  <span className="text-[#8ab4f8]">{m.sender}</span>
                  <span className="text-gray-500 font-normal">{m.time}</span>
                </div>
                <div className="text-gray-200 leading-relaxed break-words">
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="p-2.5 border-t border-white/10 flex gap-1.5"
          >
            <input
              type="text"
              disabled={!hostControls.allowChat}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                hostControls.allowChat
                  ? "Gửi tin nhắn cho mọi người..."
                  : "Người tổ chức đã tạm tắt tin nhắn"
              }
              className="flex-1 bg-[#2b2d31] border border-white/10 rounded-full px-3.5 py-2 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-[#8ab4f8] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!hostControls.allowChat || !chatInput.trim()}
              className="w-9 h-9 rounded-full bg-[#8ab4f8] hover:bg-[#a8c7fa] disabled:opacity-40 text-[#062e6f] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}

      {/* ==================== 2. CÔNG CỤ CUỘC HỌP (GIỐNG MEET ẢNH 7 + POLL + ĐIỂM DANH) ==================== */}
      {activeDrawer === "tools" && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="grid grid-cols-3 border-b border-white/10 text-[11px] font-bold">
            {(
              [
                { id: "overview", label: "Công cụ" },
                { id: "poll", label: "Polls" },
                { id: "attendance", label: `Điểm danh (${attendance.length})` },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setToolsSubTab(st.id)}
                className={
                  "py-2.5 border-b-2 transition cursor-pointer " +
                  (toolsSubTab === st.id
                    ? "border-[#8ab4f8] text-[#8ab4f8]"
                    : "border-transparent text-gray-400 hover:text-white")
                }
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs">
            {toolsSubTab === "overview" && (
              <>
                <button
                  type="button"
                  onClick={onToggleRecording}
                  className="w-full rounded-xl bg-[#2b2d31] hover:bg-[#35383d] border border-white/5 p-3 flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Circle
                      className={
                        "w-5 h-5 shrink-0 " +
                        (isRecording
                          ? "fill-rose-500 text-rose-500 animate-pulse"
                          : "text-rose-400")
                      }
                    />
                    <div>
                      <div className="font-bold text-white">
                        {isRecording ? `Đang ghi (${recordingText})` : "Ghi"}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        Ghi lại buổi học 60fps miễn phí về máy
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onToggleCaptions}
                  className="w-full rounded-xl bg-[#2b2d31] hover:bg-[#35383d] border border-white/5 p-3 flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Captions
                      className={
                        "w-5 h-5 shrink-0 " +
                        (captionsOn ? "text-[#8ab4f8]" : "text-pink-400")
                      }
                    />
                    <div>
                      <div className="font-bold text-white">
                        {captionsOn ? "Đang bật Chép lời & Phụ đề" : "Chép lời & Phụ đề"}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        Hiện phụ đề tiếng Việt &amp; lưu biên bản AI
                      </div>
                    </div>
                  </div>
                </button>

                {/* Hẹn giờ đếm ngược (y hệt Google Meet ảnh 7) */}
                <div className="rounded-xl bg-[#2b2d31] border border-white/5 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Timer className="w-5 h-5 text-violet-400 shrink-0" />
                      <div>
                        <div className="font-bold text-white">Hẹn giờ</div>
                        <div className="text-[11px] text-gray-400">
                          Hiện đồng hồ đếm ngược cho cả lớp
                        </div>
                      </div>
                    </div>
                    {timerSecondsLeft > 0 && (
                      <button
                        type="button"
                        onClick={onStopTimer}
                        className="text-[11px] font-bold text-rose-400 hover:underline cursor-pointer"
                      >
                        Tắt
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[5, 10, 15, 45].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onStartTimer(m)}
                        className="rounded-lg bg-white/10 hover:bg-[#8ab4f8]/25 hover:text-[#8ab4f8] py-1.5 font-bold text-[11px] cursor-pointer"
                      >
                        {m} phút
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setToolsSubTab("poll")}
                  className="w-full rounded-xl bg-[#2b2d31] hover:bg-[#35383d] border border-white/5 p-3 flex items-center gap-3 text-left cursor-pointer"
                >
                  <BarChart2 className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white">Polls (Khảo sát nhanh)</div>
                    <div className="text-[11px] text-gray-400">
                      Phát câu hỏi A/B/C/D hoặc Đúng-Sai 1 chạm
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setToolsSubTab("attendance")}
                  className="w-full rounded-xl bg-[#2b2d31] hover:bg-[#35383d] border border-white/5 p-3 flex items-center gap-3 text-left cursor-pointer"
                >
                  <UserCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white">
                      Điểm danh tự động ({attendance.length} HS)
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Xem giờ vào/ra, giơ tay &amp; xuất Excel (CSV)
                    </div>
                  </div>
                </button>
              </>
            )}

            {toolsSubTab === "poll" && (
              <div className="space-y-3">
                {activePoll ? (
                  <div className="rounded-xl bg-[#2b2d31] border border-amber-400/40 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold text-amber-300">
                      <span>
                        {activePoll.closed ? "Poll đã chốt" : "● Đang mở"} (
                        {totalVotes} phiếu)
                      </span>
                      {!activePoll.closed && (
                        <button
                          type="button"
                          onClick={onClosePoll}
                          className="text-rose-400 hover:underline cursor-pointer"
                        >
                          Đóng Poll
                        </button>
                      )}
                    </div>
                    <div className="font-bold text-white">
                      {activePoll.question}
                    </div>
                    <div className="space-y-1.5">
                      {activePoll.options.map((opt) => {
                        const count = Object.values(activePoll.votes).filter(
                          (v) => v === opt.key
                        ).length;
                        const pct =
                          totalVotes > 0
                            ? Math.round((count / totalVotes) * 100)
                            : 0;
                        const picked = myVote === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={activePoll.closed}
                            onClick={() => onVotePoll(opt.key)}
                            className={
                              "w-full text-left rounded-lg border p-2 relative overflow-hidden cursor-pointer " +
                              (picked
                                ? "border-[#8ab4f8] bg-[#8ab4f8]/15"
                                : "border-white/10 bg-black/20 hover:border-[#8ab4f8]/60")
                            }
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-[#8ab4f8]/20"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative flex justify-between gap-2">
                              <span>
                                <strong className="text-amber-300 mr-1">
                                  {opt.key}.
                                </strong>
                                {opt.label}
                              </span>
                              <span className="font-bold text-[#8ab4f8]">
                                {count} ({pct}%)
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="rounded-xl bg-[#2b2d31] p-3 space-y-2">
                  <div className="font-bold text-[#8ab4f8] text-[11px]">
                    Tạo câu hỏi Poll mới:
                  </div>
                  <input
                    type="text"
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    className="w-full rounded-lg bg-[#18191b] border border-white/10 px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="grid grid-cols-3 gap-1 text-[10px]">
                    {(
                      [
                        { id: "abcd", label: "A·B·C·D" },
                        { id: "tf", label: "Đúng / Sai" },
                        { id: "understand", label: "Hiểu bài" },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPollPreset(p.id)}
                        className={
                          "py-1.5 rounded-lg font-bold border cursor-pointer " +
                          (pollPreset === p.id
                            ? "bg-[#8ab4f8] text-[#062e6f] border-[#8ab4f8]"
                            : "bg-black/20 text-gray-300 border-white/10")
                        }
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCreatePoll}
                    className="w-full rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2 cursor-pointer"
                  >
                    Phát Poll ngay
                  </button>
                </div>
              </div>
            )}

            {toolsSubTab === "attendance" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-400">
                    Sĩ số: {attendance.length} người
                  </span>
                  <button
                    type="button"
                    onClick={handleExportAttendanceCsv}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1 text-[11px] cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Xuất CSV</span>
                  </button>
                </div>

                <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
                  {attendance.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-lg bg-[#2b2d31] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate flex items-center gap-1.5">
                          <span
                            className={
                              "w-2 h-2 rounded-full " +
                              (a.online ? "bg-emerald-400" : "bg-gray-500")
                            }
                          />
                          <span className="truncate">{a.name}</span>
                          {a.raisedHand && <span>✋</span>}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          Vào {a.joinedAt} • Chat {a.chatCount} • Poll{" "}
                          {a.pollAnswered}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!manualName.trim()) return;
                    onAddManualAttendee(manualName.trim());
                    setManualName("");
                  }}
                  className="flex gap-1.5 pt-2 border-t border-white/10"
                >
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Thêm tên HS điểm danh..."
                    className="flex-1 bg-[#18191b] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 3. BỘ ĐIỀU KHIỂN CỦA NGƯỜI TỔ CHỨC (GIỐNG MEET ẢNH 6) ==================== */}
      {activeDrawer === "host" && (
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Sử dụng các chế độ cài đặt dành cho người tổ chức để kiểm soát lớp học trực tuyến Điểm 10⁺.
          </p>

          <div className="space-y-3 border-t border-white/10 pt-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8ab4f8]" />
              <span>Điều phối lớp học</span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-white">
                  Quyền quản lý của người tổ chức
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  Giới hạn quyền chia sẻ màn hình, micro và tin nhắn của học sinh.
                </div>
              </div>
              <ToggleSwitch
                checked={hostControls.hostManagement}
                onChange={(v) => onUpdateHostControls({ hostManagement: v })}
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
              Cho phép người tham gia
            </div>

            {(
              [
                { key: "allowScreenShare", label: "Chia sẻ màn hình" },
                { key: "allowReactions", label: "Gửi phản ứng (Emoji)" },
                { key: "allowMic", label: "Bật micrô của họ" },
                { key: "allowChat", label: "Gửi tin nhắn trong cuộc gọi" },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3"
              >
                <span className="font-semibold text-gray-200">
                  {item.label}
                </span>
                <ToggleSwitch
                  checked={hostControls[item.key]}
                  onChange={(v) => onUpdateHostControls({ [item.key]: v })}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== 4. HỎI GEMINI & BIÊN BẢN BUỔI HỌC ==================== */}
      {activeDrawer === "gemini" && (
        <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onToggleCaptions}
              className={
                "flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 font-bold cursor-pointer " +
                (captionsOn
                  ? "bg-rose-600 text-white animate-pulse"
                  : "bg-[#2b2d31] hover:bg-[#35383d] text-[#8ab4f8]")
              }
            >
              <Captions className="w-3.5 h-3.5" />
              <span>{captionsOn ? "Đang chép lời" : "Bật chép lời"}</span>
            </button>
            <button
              type="button"
              disabled={generatingAi}
              onClick={() => void callGeminiAssistant()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold py-2 px-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{generatingAi ? "Đang xử lý..." : "Tóm tắt buổi học"}</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!geminiPrompt.trim()) return;
              const q = geminiPrompt.trim();
              setGeminiPrompt("");
              void callGeminiAssistant(q);
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={geminiPrompt}
              onChange={(e) => setGeminiPrompt(e.target.value)}
              placeholder="Hỏi nhanh Gemini ngay trong lớp..."
              className="flex-1 bg-[#2b2d31] border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={generatingAi || !geminiPrompt.trim()}
              className="bg-[#8ab4f8] text-[#062e6f] font-bold px-3 rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Hỏi
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualNote.trim()) return;
              onAddManualTranscript(manualNote.trim());
              setManualNote("");
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Ghi thêm ý chính / BTVN vào biên bản..."
              className="flex-1 bg-[#18191b] border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
            />
            <button
              type="submit"
              className="bg-white/10 hover:bg-white/20 text-white px-2.5 rounded-lg font-bold cursor-pointer"
            >
              +
            </button>
          </form>

          {transcript.length > 0 && (
            <div className="rounded-xl bg-[#18191b] border border-white/10 p-2.5 max-h-28 overflow-y-auto space-y-1 text-[11px]">
              <div className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <ClipboardList className="w-3 h-3" />
                <span>Lời giảng đã ghi ({transcript.length})</span>
              </div>
              {transcript.map((l, i) => (
                <div key={i} className="text-gray-200">
                  <span className="text-[#8ab4f8] font-mono mr-1">
                    [{l.time}]
                  </span>
                  {l.text}
                </div>
              ))}
            </div>
          )}

          {aiSummary && (
            <div className="rounded-xl bg-violet-950/40 border border-violet-500/40 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-violet-300 inline-flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  <span>Phản hồi Gemini:</span>
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(aiSummary);
                      setCopiedSummary(true);
                      setTimeout(() => setCopiedSummary(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                  >
                    {copiedSummary ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedSummary ? "Đã chép" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([aiSummary], {
                        type: "text/plain;charset=utf-8",
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `bien-ban-${roomCode}.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-violet-600 hover:bg-violet-500 px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Tải</span>
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-gray-100 whitespace-pre-wrap leading-relaxed max-h-44 overflow-y-auto">
                {aiSummary}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
