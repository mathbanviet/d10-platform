"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BarChart2,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Hand,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  UserCheck,
} from "lucide-react";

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
  votes: Record<string, string>; // participantName -> optionKey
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

interface TranscriptLine {
  time: string;
  text: string;
}

interface LiveClassroomToolsProps {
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
}

type ToolTab = "chat" | "poll" | "attendance" | "ai";

function nowTimeStr(): string {
  return new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function LiveClassroomTools({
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
}: LiveClassroomToolsProps) {
  const [tab, setTab] = useState<ToolTab>("chat");
  const [chatInput, setChatInput] = useState("");

  // Poll form
  const [pollQuestion, setPollQuestion] = useState(
    "Chọn đáp án đúng cho câu đang chiếu trên bảng:"
  );
  const [pollPreset, setPollPreset] = useState<"abcd" | "tf" | "understand">(
    "abcd"
  );

  // Điểm danh thủ công (hữu ích khi dạy qua Jitsi)
  const [manualName, setManualName] = useState("");

  // AI Biên bản & Chép lời giảng tiếng Việt (Web Speech API + Gemini /api/chat)
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [manualNote, setManualNote] = useState("");
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string>("");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = chatInput.trim();
    if (!t) return;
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

  // Bật/tắt ghi lời giảng tiếng Việt (Web Speech API)
  const toggleSpeechCapture = () => {
    setSpeechError(null);
    if (listening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setListening(false);
      return;
    }

    type SpeechRecCtor = new () => {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: (ev: {
        resultIndex: number;
        results: ArrayLike<{
          isFinal: boolean;
          0: { transcript: string };
        }>;
      }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechError(
        "Trình duyệt này chưa hỗ trợ nhận giọng nói trực tiếp (hãy dùng Chrome/Edge hoặc gõ nhanh ý chính bên dưới)."
      );
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = "vi-VN";
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const added: TranscriptLine[] = [];
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r && r.isFinal) {
            const text = r[0]?.transcript?.trim();
            if (text) added.push({ time: nowTimeStr(), text });
          }
        }
        if (added.length > 0) {
          setTranscript((prev) => [...prev, ...added]);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setSpeechError("Không thu được micro cho nhận giọng nói.");
      };
      rec.onend = () => {
        setListening(false);
      };
      rec.start();
      recognitionRef.current = rec;
      setListening(true);
    } catch {
      setSpeechError("Không thể khởi động nhận giọng nói.");
    }
  };

  // Gọi AI Gemini (/api/chat sẵn có) để tóm tắt buổi học
  const handleGenerateAiMinutes = async () => {
    setGeneratingAi(true);
    try {
      const speechBlock = transcript
        .map((l) => `[${l.time}] ${l.text}`)
        .join("\n");
      const chatBlock = chatMessages
        .slice(-15)
        .map((m) => `${m.sender} (${m.time}): ${m.text}`)
        .join("\n");

      const prompt = `Bạn là trợ lý giáo vụ của hệ thống Điểm 10+ Online. Hãy lập BIÊN BẢN TÓM TẮT BUỔI HỌC ngắn gọn, súc tích bằng Tiếng Việt để gửi cho học sinh và phụ huynh.

Thông tin lớp: ${roomTitle} (Mã: ${roomCode})
Sĩ số điểm danh: ${attendance.length} học sinh (${attendance.map((a) => a.name).join(", ")})

Lời giảng / Ghi chú giáo viên:
${speechBlock || "(Chưa ghi lời giảng bằng micro)"}

Trao đổi trong lớp:
${chatBlock || "(Không có)"}

Hãy trình bày gọn 3 mục:
1. Kiến thức trọng tâm đã học hôm nay
2. Lưu ý & lỗi học sinh hay mắc
3. Nhiệm vụ / Bài tập về nhà đề xuất`;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          reply?: string;
          text?: string;
          message?: string;
        };
        const out = data.reply ?? data.text ?? data.message ?? "";
        setAiSummary(
          out ||
            `Biên bản lớp ${roomTitle}: Sĩ số ${attendance.length} HS. Đã hoàn thành buổi học.`
        );
      } else {
        // Fallback cục bộ khi chưa cấu hình API key
        setAiSummary(
          `BIÊN BẢN BUỔI HỌC — ${roomTitle} (${roomCode})\n` +
            `• Sĩ số: ${attendance.length} học sinh\n` +
            `• Nội dung đã ghi nhận (${transcript.length} ý):\n` +
            (speechBlock || "  (Chưa có ghi chú lời giảng)") +
            `\n• Trao đổi nổi bật: ${chatMessages.length} tin nhắn.`
        );
      }
    } catch {
      setAiSummary(
        `BIÊN BẢN BUỔI HỌC — ${roomTitle}\n• Sĩ số: ${attendance.length} HS\n• Ghi chú:\n${transcript
          .map((l) => `- [${l.time}] ${l.text}`)
          .join("\n")}`
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleCopySummary = () => {
    if (!aiSummary) return;
    navigator.clipboard.writeText(aiSummary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2200);
  };

  const handleDownloadSummary = () => {
    if (!aiSummary) return;
    const blob = new Blob([aiSummary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bien-ban-${roomCode}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalVotes = activePoll ? Object.keys(activePoll.votes).length : 0;
  const myVote = activePoll ? activePoll.votes[userName] : undefined;
  const raisedCount = attendance.filter((a) => a.raisedHand).length;

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl flex flex-col flex-1 min-h-[300px] overflow-hidden">
      {/* 4 Tab tiện ích tinh hoa (Chat · Poll · Điểm danh · AI Biên bản) */}
      <div className="grid grid-cols-4 border-b border-gray-700 bg-gray-900/80 text-[11px] font-bold">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={
            "py-2 px-1 flex flex-col items-center gap-0.5 border-b-2 transition cursor-pointer " +
            (tab === "chat"
              ? "border-sky-400 text-sky-300 bg-gray-800"
              : "border-transparent text-gray-400 hover:text-white")
          }
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Chat ({participantCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("poll")}
          className={
            "py-2 px-1 flex flex-col items-center gap-0.5 border-b-2 transition cursor-pointer relative " +
            (tab === "poll"
              ? "border-amber-400 text-amber-300 bg-gray-800"
              : "border-transparent text-gray-400 hover:text-white")
          }
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Poll</span>
          {activePoll && !activePoll.closed && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse absolute top-1.5 right-2" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("attendance")}
          className={
            "py-2 px-1 flex flex-col items-center gap-0.5 border-b-2 transition cursor-pointer relative " +
            (tab === "attendance"
              ? "border-emerald-400 text-emerald-300 bg-gray-800"
              : "border-transparent text-gray-400 hover:text-white")
          }
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Điểm danh</span>
          {raisedCount > 0 && (
            <span className="rounded-full bg-rose-500 text-white text-[9px] px-1 absolute top-1 right-1">
              {raisedCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("ai")}
          className={
            "py-2 px-1 flex flex-col items-center gap-0.5 border-b-2 transition cursor-pointer " +
            (tab === "ai"
              ? "border-violet-400 text-violet-300 bg-gray-800"
              : "border-transparent text-gray-400 hover:text-white")
          }
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Tóm tắt</span>
        </button>
      </div>

      {/* ==================== TAB 1: CHAT & GIƠ TAY ==================== */}
      {tab === "chat" && (
        <>
          <div className="px-2.5 py-1.5 border-b border-gray-700/70 flex items-center justify-between gap-2 bg-gray-850">
            <span className="text-[11px] text-gray-400">
              Trao đổi trực tiếp trong lớp
            </span>
            <button
              type="button"
              onClick={onToggleRaiseHand}
              className={
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer " +
                (myHandRaised
                  ? "bg-amber-400 text-slate-950"
                  : "bg-gray-700 hover:bg-gray-600 text-amber-300")
              }
            >
              <Hand className="w-3 h-3" />
              <span>{myHandRaised ? "Hạ tay" : "Giơ tay"}</span>
            </button>
          </div>

          <div className="flex-1 p-2.5 overflow-y-auto space-y-2 text-xs max-h-[290px]">
            {chatMessages.map((m, i) => (
              <div
                key={i}
                className="bg-gray-900/90 border border-gray-700/70 rounded-lg p-2"
              >
                <div className="flex justify-between text-[10px] text-yellow-300 font-bold mb-0.5">
                  <span>{m.sender}</span>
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
            className="p-2 border-t border-gray-700 flex gap-1.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Nhập câu hỏi / đáp án..."
              className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              className="bg-[#0072bc] hover:bg-[#0284c7] text-white font-bold px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3 h-3" />
            </button>
          </form>
        </>
      )}

      {/* ==================== TAB 2: POLL CÂU HỎI NHANH 1 CHẠM ==================== */}
      {tab === "poll" && (
        <div className="flex-1 p-3 overflow-y-auto space-y-3 text-xs">
          {activePoll ? (
            <div className="rounded-xl bg-gray-900 border border-amber-500/40 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase text-amber-300">
                  {activePoll.closed ? "Poll đã chốt" : "● Poll đang mở"} ({totalVotes} phiếu)
                </span>
                {!activePoll.closed && (
                  <button
                    type="button"
                    onClick={onClosePoll}
                    className="text-[10px] font-bold text-rose-400 hover:underline cursor-pointer"
                  >
                    Đóng Poll
                  </button>
                )}
              </div>
              <div className="font-bold text-white leading-snug">
                {activePoll.question}
              </div>

              <div className="space-y-1.5">
                {activePoll.options.map((opt) => {
                  const count = Object.values(activePoll.votes).filter(
                    (v) => v === opt.key
                  ).length;
                  const pct =
                    totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  const picked = myVote === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={activePoll.closed}
                      onClick={() => onVotePoll(opt.key)}
                      className={
                        "w-full text-left rounded-lg border p-2 relative overflow-hidden transition cursor-pointer disabled:cursor-default " +
                        (picked
                          ? "border-amber-400 bg-amber-500/15"
                          : "border-gray-700 bg-gray-800/80 hover:border-sky-500")
                      }
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-500/20 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-100">
                          <strong className="text-amber-300 mr-1">
                            {opt.key}.
                          </strong>
                          {opt.label}
                        </span>
                        <span className="font-extrabold text-sky-300 text-[11px]">
                          {count} ({pct}%)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-gray-900/70 border border-dashed border-gray-700 p-3 text-center text-gray-400 text-[11px]">
              Chưa có câu hỏi nhanh nào đang mở.
            </div>
          )}

          {/* Tạo Poll nhanh mới */}
          <div className="rounded-xl bg-gray-900/80 border border-gray-700 p-3 space-y-2">
            <div className="text-[11px] font-bold text-sky-300">
              Phát câu hỏi nhanh (đồng bộ cả lớp):
            </div>
            <input
              type="text"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              className="w-full rounded-lg bg-gray-950 border border-gray-700 px-2.5 py-1.5 text-xs text-white"
              placeholder="Nhập câu hỏi nhanh..."
            />
            <div className="grid grid-cols-3 gap-1 text-[10px]">
              {(
                [
                  { id: "abcd", label: "A · B · C · D" },
                  { id: "tf", label: "Đúng / Sai" },
                  { id: "understand", label: "Mức hiểu bài" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPollPreset(p.id)}
                  className={
                    "py-1.5 rounded-lg font-bold border cursor-pointer " +
                    (pollPreset === p.id
                      ? "bg-[#0072bc] text-white border-sky-400"
                      : "bg-gray-800 text-gray-300 border-gray-700")
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleCreatePoll}
              className="w-full rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2 text-xs cursor-pointer"
            >
              Phát Poll 1 chạm ngay
            </button>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: ĐIỂM DANH & ANALYTICS LỚP HỌC ==================== */}
      {tab === "attendance" && (
        <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-emerald-300">
              Sĩ số ghi nhận: {attendance.length}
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

          <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
            {attendance.map((a) => (
              <div
                key={a.id}
                className="rounded-lg bg-gray-900 border border-gray-700/80 px-2.5 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate flex items-center gap-1.5">
                    <span
                      className={
                        "w-2 h-2 rounded-full shrink-0 " +
                        (a.online ? "bg-emerald-400" : "bg-gray-500")
                      }
                    />
                    <span className="truncate">{a.name}</span>
                    {a.raisedHand && (
                      <span className="text-amber-400 text-[11px]" title="Đang giơ tay">
                        ✋
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    Vào {a.joinedAt} • Chat {a.chatCount} • Poll {a.pollAnswered}
                  </div>
                </div>
                <span
                  className={
                    "text-[10px] font-bold px-1.5 py-0.5 rounded " +
                    (a.online
                      ? "bg-emerald-900/60 text-emerald-300"
                      : "bg-gray-800 text-gray-400")
                  }
                >
                  {a.online ? "Có mặt" : "Đã ra"}
                </span>
              </div>
            ))}
          </div>

          {/* Điểm danh bổ sung thủ công (khi dạy qua Jitsi) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualName.trim()) return;
              onAddManualAttendee(manualName.trim());
              setManualName("");
            }}
            className="flex gap-1.5 pt-1 border-t border-gray-700"
          >
            <input
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Thêm tên HS điểm danh..."
              className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="bg-gray-700 hover:bg-gray-600 text-white px-2.5 py-1.5 rounded-lg cursor-pointer"
              title="Ghi danh thêm học sinh"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 4: AI GHI CHÚ & TÓM TẮT BUỔI HỌC (GEMINI) ==================== */}
      {tab === "ai" && (
        <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={toggleSpeechCapture}
              className={
                "flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-2.5 font-bold transition cursor-pointer " +
                (listening
                  ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse"
                  : "bg-gray-700 hover:bg-gray-600 text-sky-300")
              }
            >
              {listening ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              <span>{listening ? "Dừng chép lời" : "Chép lời giảng"}</span>
            </button>

            <button
              type="button"
              disabled={generatingAi}
              onClick={() => void handleGenerateAiMinutes()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold py-2 px-2.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{generatingAi ? "Đang tóm tắt..." : "AI Tóm tắt"}</span>
            </button>
          </div>

          {speechError && (
            <div className="rounded-lg bg-amber-950/70 border border-amber-700/60 p-2 text-[11px] text-amber-200">
              {speechError}
            </div>
          )}

          {/* Ghi nhanh 1 ý chính bằng tay */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualNote.trim()) return;
              setTranscript((prev) => [
                ...prev,
                { time: nowTimeStr(), text: manualNote.trim() },
              ]);
              setManualNote("");
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Ghi nhanh ý chính / BTVN..."
              className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="bg-gray-700 hover:bg-gray-600 text-white px-2.5 py-1.5 rounded-lg font-bold cursor-pointer"
            >
              +
            </button>
          </form>

          {/* Danh sách mốc lời giảng (giống Lark Minutes) */}
          {transcript.length > 0 && (
            <div className="rounded-lg bg-gray-900 border border-gray-700 p-2 max-h-28 overflow-y-auto space-y-1 text-[11px]">
              <div className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1">
                <ClipboardList className="w-3 h-3" />
                <span>Lời giảng đã ghi ({transcript.length} ý)</span>
              </div>
              {transcript.map((l, i) => (
                <div key={i} className="text-gray-200 leading-snug">
                  <span className="text-sky-400 font-mono mr-1">
                    [{l.time}]
                  </span>
                  {l.text}
                </div>
              ))}
            </div>
          )}

          {/* Kết quả AI Biên bản */}
          {aiSummary && (
            <div className="rounded-xl bg-violet-950/50 border border-violet-500/40 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-violet-300">
                  Biên bản AI Gemini:
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1 rounded bg-gray-800 hover:bg-gray-700 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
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
                    onClick={handleDownloadSummary}
                    className="inline-flex items-center gap-1 rounded bg-violet-600 hover:bg-violet-500 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Tải</span>
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-gray-100 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                {aiSummary}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
