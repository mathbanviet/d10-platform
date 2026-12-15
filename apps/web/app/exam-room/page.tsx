"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  FileEdit,
  Gamepad2,
  GraduationCap,
  Play,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import PageBanner from "../../components/PageBanner";
import {
  buildExamCsvReport,
  computeExamAnalytics,
  decodeRoomSharePayload,
  encodeRoomSharePayload,
  findExamRoomByCode,
  generateExamCode6,
  getPresetExamPacks,
  gradeExamSubmission,
  loadAllRoomSubmissions,
  loadLocalExamRooms,
  parseAzotaText,
  saveExamRoom,
  saveExamSubmission,
  type ExamQuestion,
  type ExamRoom,
  type ExamSubmission,
} from "../../lib/examEngine";
import {
  d10GameStore,
  getTodayDateKey,
  type StudyRewardGrantResult,
} from "../schooli-os/games/gameStore";

type MainTab = "student" | "teacher" | "report";

const SAMPLE_AZOTA_TEXT = `Câu 1: Nghiệm của phương trình 2x - 6 = 0 là:
*A. x = 3
B. x = -3
C. x = 6
D. x = 2
Giải thích: 2x = 6 ⇒ x = 3.

Câu 2: Phân tích đa thức x² - 9 thành nhân tử ta được:
A. (x - 9)(x + 9)
*B. (x - 3)(x + 3)
C. (x - 3)²
D. (x + 3)²
Giải thích: Áp dụng hằng đẳng thức a² - b² = (a - b)(a + b).`;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export default function ExamRoomPage() {
  const [activeTab, setActiveTab] = useState<MainTab>("student");
  const [savedRooms, setSavedRooms] = useState<ExamRoom[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // ==================== TEACHER CREATE STATE ====================
  const presetPacks = useMemo(() => getPresetExamPacks(), []);
  const [title, setTitle] = useState(
    presetPacks[1]?.title ?? "Đề kiểm tra 15 phút Toán 9 KNTT"
  );
  const [teacherName, setTeacherName] = useState("Thầy/Cô Điểm 10+");
  const [subject, setSubject] = useState("Toán học");
  const [grade, setGrade] = useState("Lớp 9");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [antiCheatTabAlert, setAntiCheatTabAlert] = useState(true);
  const [questions, setQuestions] = useState<ExamQuestion[]>(
    () => presetPacks[1]?.questions ?? []
  );
  const [azotaInput, setAzotaInput] = useState("");
  const [publishedRoom, setPublishedRoom] = useState<ExamRoom | null>(null);

  // ==================== STUDENT EXAM STATE ====================
  const [joinCode, setJoinCode] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [activeRoom, setActiveRoom] = useState<ExamRoom | null>(null);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [isTakingExam, setIsTakingExam] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [submissionResult, setSubmissionResult] = useState<ExamSubmission | null>(
    null
  );
  const [studyReward, setStudyReward] = useState<StudyRewardGrantResult | null>(
    null
  );
  const startTimeRef = useRef<number>(0);

  // ==================== REPORT STATE ====================
  const [reportRoomCode, setReportRoomCode] = useState("");
  const [reportSubmissions, setReportSubmissions] = useState<ExamSubmission[]>([]);
  const [loadingReport, setLoadingReport] = useState(false);

  // Nạp danh sách phòng cục bộ + tự mở phòng nếu có ?code=...&pack=... từ link chia sẻ
  useEffect(() => {
    const rooms = loadLocalExamRooms();
    setSavedRooms(rooms);
    if (rooms[0]) {
      setReportRoomCode(rooms[0].code);
    }

    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "teacher" || tabParam === "report" || tabParam === "student") {
        setActiveTab(tabParam);
      }
      const codeParam = params.get("code")?.replace(/\D+/g, "").slice(0, 6);
      const packParam = params.get("pack");
      if (packParam) {
        const decoded = decodeRoomSharePayload(packParam);
        if (decoded) {
          void saveExamRoom(decoded);
          setSavedRooms((prev) => [
            decoded,
            ...prev.filter((r) => r.code !== decoded.code),
          ]);
          setActiveRoom(decoded);
          setJoinCode(decoded.code);
          setActiveTab("student");
          showToast(`Đã nạp phòng thi ${decoded.code}: ${decoded.title}`);
          return;
        }
      }
      if (codeParam && codeParam.length === 6) {
        setJoinCode(codeParam);
        void findExamRoomByCode(codeParam).then((found) => {
          if (found) {
            setActiveRoom(found);
            setActiveTab("student");
          }
        });
      }
    } catch {
      // ignore
    }
  }, []);

  // Nạp bài nộp cho tab Báo cáo giáo viên
  useEffect(() => {
    if (activeTab !== "report" || !reportRoomCode) return;
    setLoadingReport(true);
    void loadAllRoomSubmissions(reportRoomCode).then((subs) => {
      setReportSubmissions(subs);
      setLoadingReport(false);
    });
  }, [activeTab, reportRoomCode]);

  // Đồng hồ đếm ngược khi học sinh đang làm bài
  useEffect(() => {
    if (!isTakingExam || submissionResult) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTakingExam, submissionResult]);

  // Theo dõi chuyển tab chống gian lận
  useEffect(() => {
    if (!isTakingExam || !activeRoom?.antiCheatTabAlert || submissionResult) return;
    const onVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches((prev) => prev + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [isTakingExam, activeRoom, submissionResult]);

  const handleSubmitExam = async (autoSubmit = false) => {
    if (!activeRoom) return;
    if (!autoSubmit) {
      const unanswered = activeRoom.questions.length - Object.keys(answers).length;
      if (
        unanswered > 0 &&
        !window.confirm(
          `Còn ${unanswered} câu chưa chọn đáp án. Bạn vẫn muốn nộp bài ngay?`
        )
      ) {
        return;
      }
    }
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    const graded = gradeExamSubmission({
      room: activeRoom,
      studentName,
      studentClass,
      answers,
      elapsedSeconds,
      tabSwitches,
    });
    await saveExamSubmission(graded);
    setSubmissionResult(graded);
    setIsTakingExam(false);

    if (graded.correctCount > 0) {
      const reward = d10GameStore.grantStudyReward({
        rewardKey: `exam_room:${activeRoom.code}:${getTodayDateKey()}`,
        source: "practice",
        label: `Phòng thi ${activeRoom.code} (${graded.score10}/10 điểm)`,
        coins: graded.correctCount * 15,
        passXp: graded.correctCount * 20,
        gems: graded.score10 >= 8 ? 10 : 0,
        refillHeart: graded.score10 >= 5,
      });
      setStudyReward(reward);
    }
  };

  // Tự động nộp khi hết giờ
  useEffect(() => {
    if (isTakingExam && secondsLeft === 0 && !submissionResult && activeRoom) {
      void handleSubmitExam(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, isTakingExam]);

  const handleParseAzota = () => {
    const parsed = parseAzotaText(azotaInput);
    if (parsed.length === 0) {
      showToast(
        "Chưa nhận diện được câu hỏi. Dùng dạng: Câu 1: ... *A. ... B. ... C. ... D. ..."
      );
      return;
    }
    setQuestions((prev) => [...prev, ...parsed]);
    setAzotaInput("");
    showToast(`✓ Đã tách tự động ${parsed.length} câu hỏi chuẩn Azota!`);
  };

  const handlePublishRoom = async () => {
    if (questions.length === 0) {
      showToast("Vui lòng thêm ít nhất 1 câu hỏi trước khi tạo phòng thi.");
      return;
    }
    const room: ExamRoom = {
      code: generateExamCode6(),
      title: title.trim() || "Bài kiểm tra nhanh Điểm 10+",
      teacherName: teacherName.trim() || "Giáo viên Điểm 10+",
      subject,
      grade,
      durationMinutes: Math.max(1, Math.min(180, durationMinutes)),
      shuffleQuestions,
      antiCheatTabAlert,
      questions,
      createdAt: new Date().toISOString(),
    };
    await saveExamRoom(room);
    setPublishedRoom(room);
    setSavedRooms((prev) => [room, ...prev.filter((r) => r.code !== room.code)]);
    setReportRoomCode(room.code);
    showToast(`🎉 Đã mở phòng thi mã ${room.code}!`);
  };

  const buildShareLink = (room: ExamRoom): string => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://lms.d10hub.io.vn";
    const pack = encodeRoomSharePayload(room);
    return `${origin}/exam-room?code=${room.code}&pack=${pack}`;
  };

  const handleCopyShareLink = async (room: ExamRoom) => {
    const url = buildShareLink(room);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`✓ Đã sao chép link phòng thi ${room.code} để gửi nhóm lớp!`);
    } catch {
      showToast("Không thể truy cập bộ nhớ tạm — hãy copy thủ công mã phòng.");
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.replace(/\D+/g, "").slice(0, 6);
    if (clean.length !== 6) {
      showToast("Vui lòng nhập đủ 6 chữ số mã phòng thi.");
      return;
    }
    const found = await findExamRoomByCode(clean);
    if (!found) {
      showToast(
        `Không tìm thấy phòng ${clean}. Hãy mở trực tiếp link thầy/cô gửi hoặc tự tạo phòng ở tab Giáo viên.`
      );
      return;
    }
    setActiveRoom(found);
    setSubmissionResult(null);
    setStudyReward(null);
    showToast(`✓ Đã tìm thấy phòng ${found.code}: ${found.title}`);
  };

  const handleStartExam = () => {
    if (!activeRoom) return;
    if (!studentName.trim()) {
      showToast("Vui lòng nhập Họ và tên trước khi vào thi.");
      return;
    }
    const qs = activeRoom.shuffleQuestions
      ? shuffleArray(activeRoom.questions)
      : [...activeRoom.questions];
    setExamQuestions(qs);
    setAnswers({});
    setTabSwitches(0);
    setSubmissionResult(null);
    setStudyReward(null);
    setSecondsLeft(activeRoom.durationMinutes * 60);
    startTimeRef.current = Date.now();
    setIsTakingExam(true);
  };

  const reportRoom = useMemo(
    () => savedRooms.find((r) => r.code === reportRoomCode) ?? null,
    [savedRooms, reportRoomCode]
  );

  const analytics = useMemo(
    () =>
      reportRoom ? computeExamAnalytics(reportRoom, reportSubmissions) : null,
    [reportRoom, reportSubmissions]
  );

  const handleDownloadCsv = () => {
    if (!reportRoom) return;
    const csv = buildExamCsvReport(reportRoom, reportSubmissions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bang-diem-phong-${reportRoom.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`📥 Đã tải xuống bảng điểm CSV phòng ${reportRoom.code}!`);
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const optionLabels = ["A", "B", "C", "D"] as const;

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-white px-4 py-3 text-xs md:text-sm font-semibold shadow-xl border border-slate-700 max-w-sm">
          {toast}
        </div>
      )}

      <PageBanner
        eyebrow="Khảo thí trực tuyến • Chấm tự động ACID"
        title="Phòng Thi Mã 6 Số (Giáo Viên & Học Sinh)"
        description="Giáo viên tạo đề trong 10 giây từ ngân hàng SGK KNTT hoặc dán văn bản kiểu Azota, phát mã 6 số & link gửi lớp, tự chấm điểm, thống kê câu sai và xuất Excel CSV."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Phòng luyện", href: "/practice" },
          { label: "Phòng thi 6 số" },
        ]}
        actions={
          <>
            <Link
              href="/practice"
              className="rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 px-3.5 py-2 text-xs font-semibold transition"
            >
              Phòng tự luyện
            </Link>
            <Link
              href="/schooli-os?app=d10-games"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 text-xs font-bold transition"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Ví Games D10hub</span>
            </Link>
          </>
        }
      />

      <div className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* 3 Main Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("student")}
            className={
              "py-2.5 px-4 rounded-lg text-xs md:text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-2 " +
              (activeTab === "student"
                ? "bg-[#0072bc] text-white shadow-2xs"
                : "text-slate-600 hover:bg-slate-100")
            }
          >
            <GraduationCap className="w-4 h-4" />
            <span>Học sinh vào thi (Mã 6 số)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("teacher")}
            className={
              "py-2.5 px-4 rounded-lg text-xs md:text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-2 " +
              (activeTab === "teacher"
                ? "bg-[#0072bc] text-white shadow-2xs"
                : "text-slate-600 hover:bg-slate-100")
            }
          >
            <FileEdit className="w-4 h-4" />
            <span>Giáo viên tạo đề &amp; mở phòng</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("report")}
            className={
              "py-2.5 px-4 rounded-lg text-xs md:text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-2 " +
              (activeTab === "report"
                ? "bg-emerald-600 text-white shadow-2xs"
                : "text-slate-600 hover:bg-slate-100")
            }
          >
            <BarChart3 className="w-4 h-4" />
            <span>Báo cáo lớp &amp; Xuất Excel</span>
          </button>
        </div>

        {/* ==================== TAB 1: HỌC SINH VÀO THI ==================== */}
        {activeTab === "student" && (
          <div className="space-y-5">
            {!isTakingExam && !submissionResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Cột trái: Nhập mã 6 số */}
                <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    1. Nhập mã phòng thi 6 số
                  </h2>
                  <form onSubmit={handleJoinByCode} className="flex gap-2">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(e.target.value.replace(/\D+/g, "").slice(0, 6))
                      }
                      placeholder="Nhập mã 6 số (VD: 482915)"
                      className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-base font-mono font-bold tracking-widest text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs md:text-sm px-4 py-2.5 transition cursor-pointer"
                    >
                      Tìm phòng
                    </button>
                  </form>

                  {savedRooms.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-bold text-slate-500 uppercase">
                        Phòng gần đây trên máy này:
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {savedRooms.slice(0, 5).map((r) => (
                          <button
                            key={r.code}
                            type="button"
                            onClick={() => {
                              setActiveRoom(r);
                              setJoinCode(r.code);
                            }}
                            className={
                              "w-full text-left rounded-xl border p-3 text-xs transition cursor-pointer flex items-center justify-between gap-2 " +
                              (activeRoom?.code === r.code
                                ? "border-blue-500 bg-blue-50"
                                : "border-slate-200 hover:border-blue-300 bg-slate-50")
                            }
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">
                                {r.title}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {r.subject} • {r.grade} • {r.questions.length} câu •{" "}
                                {r.durationMinutes} phút
                              </div>
                            </div>
                            <span className="rounded-lg bg-blue-600 text-white font-mono font-extrabold px-2.5 py-1 text-xs shrink-0">
                              {r.code}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {savedRooms.length === 0 && !activeRoom && (
                    <div className="rounded-xl bg-blue-50 border border-blue-100 p-4 text-xs text-blue-900 space-y-2">
                      <p className="font-bold">Chưa có phòng thi nào?</p>
                      <p>
                        Bạn có thể bấm sang tab{" "}
                        <strong>&quot;Giáo viên tạo đề &amp; mở phòng&quot;</strong> để tạo thử ngay 1
                        phòng thi mẫu chỉ trong 5 giây!
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("teacher")}
                        className="rounded-lg bg-indigo-600 text-white font-bold px-3 py-1.5 text-xs cursor-pointer"
                      >
                        Mở trình tạo đề ngay →
                      </button>
                    </div>
                  )}
                </div>

                {/* Cột phải: Xác nhận thông tin & Bắt đầu làm bài */}
                <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    2. Thông tin thí sinh &amp; Vào thi
                  </h2>
                  {activeRoom ? (
                    <>
                      <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-indigo-700">
                            MÃ PHÒNG: {activeRoom.code}
                          </span>
                          <span className="text-xs font-bold text-indigo-900">
                            ⏱ {activeRoom.durationMinutes} phút • {activeRoom.questions.length} câu
                          </span>
                        </div>
                        <div className="text-sm md:text-base font-extrabold text-slate-900">
                          {activeRoom.title}
                        </div>
                        <div className="text-xs text-slate-600">
                          Giáo viên: {activeRoom.teacherName} • {activeRoom.subject} ({activeRoom.grade})
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Họ và tên học sinh *
                          </label>
                          <input
                            type="text"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            placeholder="VD: Nguyễn Minh An"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Lớp
                          </label>
                          <input
                            type="text"
                            value={studentClass}
                            onChange={(e) => setStudentClass(e.target.value)}
                            placeholder="VD: 9A1"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {activeRoom.antiCheatTabAlert && (
                        <p className="flex items-center gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Phòng thi đang bật chế độ ghi nhận số lần chuyển tab trình duyệt.</span>
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={handleStartExam}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white font-bold py-3 text-sm shadow-2xs transition cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        <span>Bắt đầu làm bài ngay</span>
                      </button>
                    </>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                      Hãy nhập mã phòng 6 số ở cột bên trái hoặc mở trực tiếp link phòng thi thầy/cô gửi.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Màn hình đang làm bài thi */}
            {isTakingExam && activeRoom && (
              <div className="space-y-4">
                <div className="sticky top-16 z-20 rounded-2xl bg-white border border-slate-200 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {activeRoom.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      Thí sinh: <strong>{studentName}</strong>
                      {studentClass ? ` (${studentClass})` : ""} • Đã làm{" "}
                      <strong>
                        {Object.keys(answers).length}/{examQuestions.length}
                      </strong>{" "}
                      câu
                      {tabSwitches > 0 && (
                        <span className="ml-2 text-rose-600 font-bold">
                          • ⚠️ Rời tab: {tabSwitches} lần
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={
                        "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-lg font-black " +
                        (secondsLeft < 60
                          ? "bg-rose-100 text-rose-700 animate-pulse"
                          : "bg-sky-50 text-[#0072bc]")
                      }
                    >
                      <Clock className="w-4 h-4" />
                      <span>{formatTimer(secondsLeft)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSubmitExam(false)}
                      className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs md:text-sm px-4 py-2 transition cursor-pointer"
                    >
                      Nộp bài
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {examQuestions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs space-y-3"
                    >
                      <div className="text-sm md:text-base font-bold text-slate-900">
                        <span className="text-blue-700 mr-1.5">Câu {qIdx + 1}:</span>
                        {q.prompt}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const picked = answers[q.id] === optIdx;
                          return (
                            <button
                              key={`${q.id}-o-${optIdx}`}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={
                                "flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs md:text-sm transition cursor-pointer " +
                                (picked
                                  ? "border-blue-600 bg-blue-50 text-blue-950 font-bold"
                                  : "border-slate-200 hover:border-blue-300 bg-white text-slate-700")
                              }
                            >
                              <span
                                className={
                                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold " +
                                  (picked
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-100 text-slate-700")
                                }
                              >
                                {optionLabels[optIdx]}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Kết quả sau khi nộp bài */}
            {submissionResult && activeRoom && (
              <div className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                      ✓ ĐÃ CHẤM TỰ ĐỘNG (ACID)
                    </span>
                    <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
                      {submissionResult.studentName}{" "}
                      {submissionResult.studentClass
                        ? `(${submissionResult.studentClass})`
                        : ""}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Phòng {activeRoom.code} • Thời gian:{" "}
                      {formatTimer(submissionResult.elapsedSeconds)} • Rời tab:{" "}
                      {submissionResult.tabSwitches} lần
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-center rounded-2xl bg-blue-50 border border-blue-200 px-5 py-3">
                      <div className="text-3xl font-black text-blue-700">
                        {submissionResult.score10.toFixed(1)}
                      </div>
                      <div className="text-[11px] font-bold text-blue-900">
                        ĐIỂM THANG 10
                      </div>
                    </div>
                    <div className="text-center rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3">
                      <div className="text-3xl font-black text-emerald-700">
                        {submissionResult.correctCount}/
                        {submissionResult.totalQuestions}
                      </div>
                      <div className="text-[11px] font-bold text-emerald-900">
                        CÂU ĐÚNG
                      </div>
                    </div>
                  </div>
                </div>

                {studyReward && (
                  <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs md:text-sm font-bold text-amber-950">
                      {studyReward.granted ? (
                        <>
                          🎮 Thưởng Học để cày Game: 🪙 +{studyReward.coins} Xu • ✨ +
                          {studyReward.passXp} Season Pass XP
                          {studyReward.gems > 0
                            ? ` • 💎 +${studyReward.gems} Kim Cương`
                            : ""}
                        </>
                      ) : (
                        <>
                          ✓ Đã ghi nhận thưởng phòng này hôm nay (Ví hiện có 🪙{" "}
                          {studyReward.totalCoins} Xu).
                        </>
                      )}
                    </div>
                    <Link
                      href="/schooli-os?app=d10-games"
                      className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs px-3.5 py-2 transition"
                    >
                      Mở Games D10hub →
                    </Link>
                  </div>
                )}

                {/* Xem lại đáp án chi tiết */}
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Chi tiết từng câu hỏi:
                  </h3>
                  {activeRoom.questions.map((q, idx) => {
                    const picked = submissionResult.answers[q.id];
                    const isRight = picked === q.correctIndex;
                    return (
                      <div
                        key={q.id}
                        className={
                          "rounded-xl border p-4 text-xs md:text-sm space-y-1 " +
                          (isRight
                            ? "border-emerald-200 bg-emerald-50/50"
                            : "border-rose-200 bg-rose-50/50")
                        }
                      >
                        <div className="font-bold text-slate-900">
                          {isRight ? "✅" : "❌"} Câu {idx + 1}: {q.prompt}
                        </div>
                        <div className="text-slate-700">
                          Bạn chọn:{" "}
                          <strong>
                            {picked !== undefined
                              ? `${optionLabels[picked]}. ${q.options[picked]}`
                              : "Chưa chọn"}
                          </strong>{" "}
                          • Đáp án đúng:{" "}
                          <strong className="text-emerald-800">
                            {optionLabels[q.correctIndex]}.{" "}
                            {q.options[q.correctIndex]}
                          </strong>
                        </div>
                        {q.explanation && (
                          <div className="text-xs text-slate-600">
                            💡 {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmissionResult(null);
                      setStudyReward(null);
                    }}
                    className="rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-4 py-2.5 cursor-pointer"
                  >
                    Làm lại / Đổi phòng khác
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportRoomCode(activeRoom.code);
                      setActiveTab("report");
                    }}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 cursor-pointer"
                  >
                    📊 Xem báo cáo lớp học
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: GIÁO VIÊN TẠO ĐỀ ==================== */}
        {activeTab === "teacher" && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            {/* Cột trái (3/5): Thông tin đề + Nạp nhanh + Dán văn bản Azota */}
            <div className="lg:col-span-3 space-y-5">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
                <h2 className="text-base font-extrabold text-slate-900">
                  1. Cấu hình phòng thi
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Tên bài kiểm tra
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Giáo viên phụ trách
                    </label>
                    <input
                      type="text"
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Môn
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Khối
                      </label>
                      <input
                        type="text"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Phút
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                    />
                    <span>Trộn thứ tự câu hỏi mỗi học sinh</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={antiCheatTabAlert}
                      onChange={(e) => setAntiCheatTabAlert(e.target.checked)}
                    />
                    <span>Ghi nhận số lần chuyển tab</span>
                  </label>
                </div>
              </div>

              {/* Nạp nhanh gói đề KNTT */}
              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  2. Nạp nhanh từ Ngân hàng câu hỏi SGK KNTT (1 cú bấm)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {presetPacks.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        setTitle(pack.title);
                        setSubject(pack.subject);
                        setGrade(pack.grade);
                        setDurationMinutes(pack.durationMinutes);
                        setQuestions(pack.questions);
                        showToast(`✓ Đã nạp ${pack.questions.length} câu từ gói mẫu!`);
                      }}
                      className="rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 p-3 text-left transition cursor-pointer"
                    >
                      <div className="text-xs font-extrabold text-indigo-950 line-clamp-2">
                        {pack.title}
                      </div>
                      <div className="text-[11px] text-indigo-700 mt-1">
                        {pack.questions.length} câu • {pack.durationMinutes} phút
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dán nhanh văn bản kiểu Azota */}
              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-slate-900">
                    3. Dán nhanh đề thi từ Word / Zalo (kiểu Azota)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAzotaInput(SAMPLE_AZOTA_TEXT)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Chèn mẫu cú pháp
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  Đánh dấu dấu sao <code>*</code> trước đáp án đúng (VD: <code>*A. ...</code>), hệ thống tự tách thành câu hỏi trắc nghiệm.
                </p>
                <textarea
                  rows={5}
                  value={azotaInput}
                  onChange={(e) => setAzotaInput(e.target.value)}
                  placeholder={SAMPLE_AZOTA_TEXT}
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleParseAzota}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs px-4 py-2 transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tách &amp; thêm câu hỏi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestions([])}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa toàn bộ câu hiện tại</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Cột phải (2/5): Danh sách câu hỏi + Phát hành phòng 6 số */}
            <div className="lg:col-span-2 space-y-5">
              {publishedRoom && (
                <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-md space-y-3">
                  <div className="text-xs font-bold text-emerald-100 uppercase">
                    ✓ PHÒNG THI ĐÃ SẴN SÀNG
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-3xl font-mono font-black tracking-widest">
                      {publishedRoom.code}
                    </span>
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold">
                      {publishedRoom.questions.length} câu • {publishedRoom.durationMinutes}p
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(publishedRoom)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-3 py-2 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy link gửi Zalo/Lớp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRoom(publishedRoom);
                        setJoinCode(publishedRoom.code);
                        setActiveTab("student");
                      }}
                      className="rounded-lg bg-white/20 hover:bg-white/30 text-white font-bold text-xs px-3 py-2 transition cursor-pointer"
                    >
                      Thi thử &rarr;
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    Đề hiện tại ({questions.length} câu)
                  </h2>
                  <button
                    type="button"
                    onClick={() => void handlePublishRoom()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs px-4 py-2 shadow-2xs transition cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Phát hành mã 6 số</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {questions.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">
                      Chưa có câu hỏi nào. Hãy chọn 1 gói KNTT hoặc dán văn bản ở cột bên trái.
                    </p>
                  ) : (
                    questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-slate-900">
                            Câu {idx + 1}: {q.prompt}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuestions((prev) => prev.filter((item) => item.id !== q.id))
                            }
                            className="text-rose-500 hover:text-rose-700 font-bold shrink-0 cursor-pointer"
                            title="Xóa câu này"
                          >
                            ✕
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-[11px]">
                          {q.options.map((opt, optIdx) => (
                            <div
                              key={`${q.id}-p-${optIdx}`}
                              className={
                                optIdx === q.correctIndex
                                  ? "font-bold text-emerald-700"
                                  : "text-slate-600"
                              }
                            >
                              {optionLabels[optIdx]}. {opt}
                              {optIdx === q.correctIndex ? " ✓" : ""}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: BÁO CÁO GIÁO VIÊN & XUẤT EXCEL ==================== */}
        {activeTab === "report" && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold text-slate-600">Chọn phòng thi:</span>
                <select
                  value={reportRoomCode}
                  onChange={(e) => setReportRoomCode(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs md:text-sm font-bold text-slate-900"
                >
                  {savedRooms.length === 0 && (
                    <option value="">Chưa có phòng thi nào</option>
                  )}
                  {savedRooms.map((r) => (
                    <option key={r.code} value={r.code}>
                      [{r.code}] {r.title}
                    </option>
                  ))}
                </select>
              </div>

              {reportRoom && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink(reportRoom)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-200 text-[#005896] hover:bg-sky-100 font-bold text-xs px-3.5 py-2 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy link phòng</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    disabled={reportSubmissions.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs px-4 py-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất bảng điểm Excel (CSV)</span>
                  </button>
                </div>
              )}
            </div>

            {loadingReport ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                Đang tổng hợp bài nộp...
              </div>
            ) : !reportRoom || !analytics || analytics.totalSubmissions === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700">
                  Chưa có học sinh nào nộp bài ở phòng này.
                </p>
                <p className="text-xs text-slate-500">
                  Hãy sao chép link phòng thi gửi cho học sinh hoặc sang tab Học sinh làm thử 1 lượt để xem báo cáo trực quan!
                </p>
              </div>
            ) : (
              <>
                {/* 4 thẻ tổng quan */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">Tổng bài nộp</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {analytics.totalSubmissions}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">Điểm trung bình</div>
                    <div className="text-2xl font-black text-blue-700 mt-1">
                      {analytics.avgScore10.toFixed(2)} / 10
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">Cao nhất / Thấp nhất</div>
                    <div className="text-2xl font-black text-emerald-700 mt-1">
                      {analytics.maxScore10.toFixed(1)} / {analytics.minScore10.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">Phổ điểm (Giỏi · Khá · TB · Yếu)</div>
                    <div className="text-sm font-extrabold text-slate-800 mt-2">
                      🟢 {analytics.distribution.excellent} • 🔵 {analytics.distribution.good} • 🟡{" "}
                      {analytics.distribution.average} • 🔴 {analytics.distribution.needsHelp}
                    </div>
                  </div>
                </div>

                {/* Top câu học sinh sai nhiều nhất (Chẩn đoán lỗ hổng) */}
                <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-2xs space-y-3">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-5 h-5 text-[#0072bc]" />
                    <span>Chẩn đoán lỗ hổng — Câu hỏi học sinh sai nhiều nhất</span>
                  </h2>
                  <div className="space-y-2.5">
                    {analytics.hardestQuestions.slice(0, 5).map((stat) => (
                      <div key={stat.questionId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-800 truncate">
                            Câu {stat.questionIndex}: {stat.prompt}
                          </span>
                          <span
                            className={
                              "font-extrabold shrink-0 " +
                              (stat.wrongRate >= 50
                                ? "text-rose-600"
                                : stat.wrongRate > 0
                                  ? "text-amber-600"
                                  : "text-emerald-600")
                            }
                          >
                            Sai {stat.wrongCount}/{stat.totalAttempts} ({stat.wrongRate}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={
                              "h-full rounded-full " +
                              (stat.wrongRate >= 50
                                ? "bg-rose-500"
                                : stat.wrongRate > 0
                                  ? "bg-amber-400"
                                  : "bg-emerald-500")
                            }
                            style={{ width: `${Math.max(4, stat.wrongRate)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bảng danh sách học sinh đã nộp */}
                <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-2xs overflow-x-auto">
                  <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Bảng điểm chi tiết ({reportSubmissions.length} học sinh)</span>
                  </h2>
                  <table className="w-full text-left text-xs md:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Họ và tên</th>
                        <th className="py-2 pr-3">Lớp</th>
                        <th className="py-2 pr-3">Đúng</th>
                        <th className="py-2 pr-3">Điểm</th>
                        <th className="py-2 pr-3">Thời gian</th>
                        <th className="py-2">Chuyển tab</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportSubmissions.map((s, idx) => (
                        <tr key={s.id} className="border-b border-slate-100">
                          <td className="py-2.5 pr-3 font-semibold text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-slate-900">
                            {s.studentName}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600">{s.studentClass}</td>
                          <td className="py-2.5 pr-3">
                            {s.correctCount}/{s.totalQuestions}
                          </td>
                          <td className="py-2.5 pr-3 font-black text-blue-700">
                            {s.score10.toFixed(2)}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600">
                            {formatTimer(s.elapsedSeconds)}
                          </td>
                          <td
                            className={
                              "py-2.5 font-bold " +
                              (s.tabSwitches > 0 ? "text-rose-600" : "text-emerald-600")
                            }
                          >
                            {s.tabSwitches}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
