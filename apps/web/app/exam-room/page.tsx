"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Copy,
  Database,
  Download,
  FileCode2,
  FileEdit,
  FileText,
  FileUp,
  Gamepad2,
  GraduationCap,
  Lock,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import MathContent from "../../components/MathContent";
import Math9BankPanel from "./Math9BankPanel";
import {
  buildExamCsvReport,
  cauHoiToExamQuestion,
  computeExamAnalytics,
  decodeRoomSharePayload,
  examQuestionToCauHoi,
  findExamRoomByCode,
  generateExamCode6,
  getPresetExamPacks,
  getQuestionType,
  getQuestionTypeLabel,
  gradeExamSubmission,
  loadAllRoomSubmissions,
  loadLocalExamRooms,
  parseAzotaText,
  redactRoomForStudent,
  saveExamRoom,
  saveExamSubmission,
  type ExamQuestion,
  type ExamRoom,
  type ExamSubmission,
} from "../../lib/examEngine";
import {
  congThucLoi,
  FORMULA_SNIPPETS,
  kiemCau,
  MAX_DOCX_BYTES,
  parseExTest,
  readDocx,
  SAMPLE_EXAM,
  tuExamQuestion,
  type DocxResult,
} from "../../lib/schooli/tich-hop";
import {
  d10GameStore,
  getTodayDateKey,
  type StudyRewardGrantResult,
} from "../schooli-os/games/gameStore";

type MainTab = "student" | "teacher" | "report";
type ImportMode = "word" | "extest" | "math9bank" | "presets";
type PresetSubMode = "kntt" | "azota";

const SAMPLE_AZOTA_TEXT = `Câu 1: Nghiệm của phương trình $2x - 6 = 0$ là:
*A. $x = 3$
B. $x = -3$
C. $x = 6$
D. $x = 2$
Giải thích: $2x = 6 \\Rightarrow x = 3$.

Câu 2: Phân tích đa thức $x^2 - 9$ thành nhân tử ta được:
A. $(x - 9)(x + 9)$
*B. $(x - 3)(x + 3)$
C. $(x - 3)^2$
D. $(x + 3)^2$
Giải thích: Áp dụng hằng đẳng thức $a^2 - b^2 = (a - b)(a + b)$.`;

const SAMPLE_4_TYPES_EXTEST = String.raw`${SAMPLE_EXAM}

\begin{ex}%[9D4-4]
Một mảnh vườn hình chữ nhật có chu vi $34$ m và diện tích $60\ \text{m}^2$. Tính chiều dài và chiều rộng của mảnh vườn.
\loigiai{Gọi chiều dài là $x$ (m), $8{,}5 < x < 17$. Ta có $x(17 - x) = 60 \Leftrightarrow x^2 - 17x + 60 = 0$, được $x = 12$. Vậy chiều dài $12$ m, chiều rộng $5$ m.}
\end{ex}`;

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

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

function validateQuestionItem(q: ExamQuestion): {
  errors: string[];
  warnings: string[];
} {
  const c = examQuestionToCauHoi(q);
  const issues = kiemCau(c);
  const errors = issues.filter((i) => i.muc === "loi").map((i) => i.noi_dung);
  const warnings = issues
    .filter((i) => i.muc === "canh_bao")
    .map((i) => i.noi_dung);

  const texts = [
    q.prompt,
    q.explanation ?? "",
    ...(q.options ?? []),
    ...(q.statements ?? []).flatMap((s) => [s.content, s.explanation ?? ""]),
  ];
  for (const t of texts) {
    for (const err of congThucLoi(t)) {
      errors.push(`KaTeX lỗi: ${err}`);
    }
  }
  return { errors, warnings };
}

function isQuestionAnswered(
  q: ExamQuestion,
  raw: string | number | undefined
): boolean {
  if (raw === undefined || raw === null) return false;
  const s = String(raw).trim();
  if (!s) return false;
  if (getQuestionType(q) === "dung_sai") {
    return /[ĐDS]/.test(s);
  }
  return true;
}

export default function ExamRoomPage() {
  const [activeTab, setActiveTab] = useState<MainTab>("student");
  const [savedRooms, setSavedRooms] = useState<ExamRoom[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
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
  const [revealAfterSubmit, setRevealAfterSubmit] = useState(true);
  const [questions, setQuestions] = useState<ExamQuestion[]>(
    () => presetPacks[1]?.questions ?? []
  );

  const [importMode, setImportMode] = useState<ImportMode>("word");
  const [presetSubMode, setPresetSubMode] = useState<PresetSubMode>("kntt");
  const [replaceOnImport, setReplaceOnImport] = useState(true);
  const [showAdvancedConfig, setShowAdvancedConfig] = useState(false);
  const [showFormulaBar, setShowFormulaBar] = useState(false);
  const [isDraggingDocx, setIsDraggingDocx] = useState(false);
  const [azotaInput, setAzotaInput] = useState("");
  const [exTestInput, setExTestInput] = useState("");
  const [exTestErrors, setExTestErrors] = useState<string[]>([]);
  const [docxReport, setDocxReport] = useState<DocxResult | null>(null);
  const [docxFileName, setDocxFileName] = useState<string | null>(null);
  const [docxError, setDocxError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedRoom, setPublishedRoom] = useState<ExamRoom | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ==================== STUDENT EXAM STATE ====================
  const [joinCode, setJoinCode] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [activeRoom, setActiveRoom] = useState<ExamRoom | null>(null);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [isTakingExam, setIsTakingExam] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<ExamSubmission | null>(
    null
  );
  const [revealedQuestions, setRevealedQuestions] = useState<
    ExamQuestion[] | null
  >(null);
  const [gradedByServer, setGradedByServer] = useState(false);
  const [studyReward, setStudyReward] = useState<StudyRewardGrantResult | null>(
    null
  );
  const startTimeRef = useRef<number>(0);

  // ==================== REPORT STATE ====================
  const [reportRoomCode, setReportRoomCode] = useState("");
  const [reportSubmissions, setReportSubmissions] = useState<ExamSubmission[]>([]);
  const [loadingReport, setLoadingReport] = useState(false);

  // Kiểm định toàn bộ câu hỏi hiện tại bằng kiemCau() + congThucLoi()
  const questionValidations = useMemo(() => {
    const map = new Map<string, { errors: string[]; warnings: string[] }>();
    for (const q of questions) {
      map.set(q.id, validateQuestionItem(q));
    }
    return map;
  }, [questions]);

  const totalErrorCount = useMemo(() => {
    let count = 0;
    for (const v of questionValidations.values()) count += v.errors.length;
    return count;
  }, [questionValidations]);

  const questionTypeCounts = useMemo(() => {
    const counts = { tn: 0, dung_sai: 0, tra_loi_ngan: 0, tu_luan: 0 };
    for (const q of questions) {
      counts[getQuestionType(q)] += 1;
    }
    return counts;
  }, [questions]);

  // Nạp danh sách phòng cục bộ + mở phòng từ link chia sẻ (?code=...&token=... hoặc ?pack= cũ)
  useEffect(() => {
    const rooms = loadLocalExamRooms();
    setSavedRooms(rooms);
    if (rooms[0]) {
      setReportRoomCode(rooms[0].code);
    }

    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (
        tabParam === "teacher" ||
        tabParam === "report" ||
        tabParam === "student"
      ) {
        setActiveTab(tabParam);
      }

      const codeParam = params.get("code")?.replace(/\D+/g, "").slice(0, 6);
      const tokenParam = params.get("token");
      const packParam = params.get("pack");

      // Luồng chuẩn bảo mật mới: chỉ nhận bản đã giấu đáp án (banGuiHS) từ /api/exam
      if (tokenParam) {
        const qs = new URLSearchParams();
        if (codeParam) qs.set("code", codeParam);
        qs.set("token", tokenParam);
        fetch(`/api/exam?${qs.toString()}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((payload: { room?: ExamRoom } | null) => {
            if (payload?.room) {
              setActiveRoom(payload.room);
              setJoinCode(payload.room.code);
              setActiveTab("student");
              showToast(
                `Đã nạp phòng thi bảo mật ${payload.room.code}: ${payload.room.title}`
              );
            }
          })
          .catch(() => {
            // ignore
          });
        return;
      }

      // Tương thích ngược link ?pack= cũ: lập tức đẩy lên máy chủ để lấy token & bản sạch đáp án
      if (packParam) {
        const decoded = decodeRoomSharePayload(packParam);
        if (decoded) {
          fetch("/api/exam", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "create_room", room: decoded }),
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((payload: { studentRoom?: ExamRoom } | null) => {
              const safe = payload?.studentRoom ?? redactRoomForStudent(decoded);
              setActiveRoom(safe);
              setJoinCode(safe.code);
              setActiveTab("student");
              showToast(`Đã nạp phòng thi ${safe.code}: ${safe.title}`);
            })
            .catch(() => {
              setActiveRoom(redactRoomForStudent(decoded));
              setJoinCode(decoded.code);
              setActiveTab("student");
            });
          return;
        }
      }

      if (codeParam && codeParam.length === 6) {
        setJoinCode(codeParam);
        fetch(`/api/exam?code=${codeParam}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((payload: { room?: ExamRoom } | null) => {
            if (payload?.room) {
              setActiveRoom(payload.room);
              setActiveTab("student");
            } else {
              void findExamRoomByCode(codeParam).then((found) => {
                if (found) {
                  setActiveRoom(redactRoomForStudent(found));
                  setActiveTab("student");
                }
              });
            }
          })
          .catch(() => {
            // ignore
          });
      }
    } catch {
      // ignore
    }
  }, []);

  // Nạp bài nộp cho tab Báo cáo giáo viên (gộp máy chủ + cục bộ/Supabase)
  useEffect(() => {
    if (activeTab !== "report" || !reportRoomCode) return;
    setLoadingReport(true);
    Promise.all([
      loadAllRoomSubmissions(reportRoomCode),
      fetch(`/api/exam?code=${reportRoomCode}&view=report`)
        .then((res) => (res.ok ? res.json() : { submissions: [] }))
        .then((d: { submissions?: ExamSubmission[] }) => d.submissions ?? [])
        .catch(() => [] as ExamSubmission[]),
    ]).then(([localAndDb, serverSubs]) => {
      const merged = new Map<string, ExamSubmission>();
      for (const s of [...serverSubs, ...localAndDb]) merged.set(s.id, s);
      setReportSubmissions(
        Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.submittedAt).getTime() -
            new Date(a.submittedAt).getTime()
        )
      );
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
    if (!isTakingExam || !activeRoom?.antiCheatTabAlert || submissionResult)
      return;
    const onVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitches((prev) => prev + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [isTakingExam, activeRoom, submissionResult]);

  const handleSubmitExam = async (autoSubmit = false) => {
    if (!activeRoom || submitting) return;
    const answeredCount = examQuestions.filter((q) =>
      isQuestionAnswered(q, answers[q.id])
    ).length;
    if (!autoSubmit) {
      const unanswered = examQuestions.length - answeredCount;
      if (
        unanswered > 0 &&
        !window.confirm(
          `Còn ${unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài ngay?`
        )
      ) {
        return;
      }
    }

    setSubmitting(true);
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );

    let graded: ExamSubmission | null = null;
    let revealed: ExamQuestion[] | null = null;
    let serverOk = false;

    // Ưu tiên tuyệt đối: CHẤM Ở MÁY CHỦ (/api/exam) bằng chamBai()
    try {
      const res = await fetch("/api/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade",
          roomCode: activeRoom.code,
          serverToken: activeRoom.serverToken,
          studentName,
          studentClass,
          answers,
          elapsedSeconds,
          tabSwitches,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          submission: ExamSubmission;
          revealed: boolean;
          revealedQuestions: ExamQuestion[] | null;
        };
        graded = data.submission;
        revealed = data.revealed ? data.revealedQuestions : null;
        serverOk = true;
      }
    } catch {
      // fallback nếu phòng cũ chỉ có ở máy cục bộ GV đang thi thử
    }

    if (!graded) {
      const localFull = savedRooms.find((r) => r.code === activeRoom.code);
      const roomToGrade = localFull ?? activeRoom;
      graded = gradeExamSubmission({
        room: roomToGrade,
        studentName,
        studentClass,
        answers,
        elapsedSeconds,
        tabSwitches,
      });
      revealed =
        roomToGrade.revealAfterSubmit !== false ? roomToGrade.questions : null;
    }

    await saveExamSubmission(graded);
    setSubmissionResult(graded);
    setRevealedQuestions(revealed);
    setGradedByServer(serverOk);
    setIsTakingExam(false);
    setSubmitting(false);

    if (graded.correctCount > 0 || graded.score10 >= 5) {
      const reward = d10GameStore.grantStudyReward({
        rewardKey: `exam_room:${activeRoom.code}:${getTodayDateKey()}`,
        source: "practice",
        label: `Phòng thi ${activeRoom.code} (${graded.score10}/10 điểm)`,
        coins: Math.max(15, graded.correctCount * 15),
        passXp: Math.max(20, graded.correctCount * 20),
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

  // ==================== PHẦN 1: DÁN EX_TEST LATEX ====================
  const applyExTestSource = (
    rawText: string,
    mode: "replace" | "append",
    sourceLabel?: string
  ) => {
    const parsed = parseExTest(rawText);
    setExTestErrors(parsed.errors);
    if (parsed.questions.length === 0) {
      showToast(
        parsed.errors[0] ?? "Chưa nhận diện được câu hỏi theo khuôn ex_test."
      );
      return 0;
    }

    const prefix = `ex-${Date.now().toString(36).slice(-4)}`;
    const converted: ExamQuestion[] = parsed.questions.map((q) => {
      const cauHoi = tuExamQuestion(q, {
        tienToId: prefix,
        diem: q.type === "tf" ? 1 : q.type === "mc" ? 0.25 : 0.5,
      });
      return cauHoiToExamQuestion(cauHoi);
    });

    setQuestions((prev) =>
      mode === "replace" ? converted : [...prev, ...converted]
    );
    showToast(
      `${sourceLabel ?? (mode === "replace" ? "Đã nạp mới" : "Đã thêm")} ${converted.length} câu sang cột Xem trước${
        parsed.errors.length > 0
          ? ` (${parsed.errors.length} lưu ý cần kiểm tra)`
          : "!"
      }`
    );
    return converted.length;
  };

  const handleParseExTest = () => {
    applyExTestSource(exTestInput, replaceOnImport ? "replace" : "append");
  };

  const handleLoadSample4Types = () => {
    setExTestInput(SAMPLE_4_TYPES_EXTEST);
    setTitle("Đề mẫu chuẩn 4 dạng (Trắc nghiệm · Đúng/Sai · Trả lời ngắn · Tự luận)");
    applyExTestSource(SAMPLE_4_TYPES_EXTEST, "replace", "Đã nạp đề mẫu 4 dạng:");
  };

  const handleInsertSnippet = (latex: string) => {
    setExTestInput((prev) =>
      prev ? `${prev}${prev.endsWith(" ") ? "" : " "}$${latex}$` : `$${latex}$`
    );
  };

  // ==================== PHẦN 2: NHẬP FILE WORD (.DOCX) ====================
  const processDocxFile = async (file: File) => {
    setDocxError(null);
    setDocxReport(null);
    setDocxFileName(file.name);

    if (!file.name.toLowerCase().endsWith(".docx")) {
      setDocxError("Vui lòng chọn tệp Word định dạng .docx.");
      return;
    }

    if (file.size > MAX_DOCX_BYTES) {
      setDocxError("Tệp lớn quá 10 MB. Vui lòng tách đề thành tệp nhỏ hơn.");
      return;
    }

    try {
      const buf = await file.arrayBuffer();
      const result = readDocx(new Uint8Array(buf));
      setDocxReport(result);
      setExTestInput(result.exTest);
      const cleanName = file.name.replace(/\.docx$/i, "").replace(/[-_]+/g, " ");
      if (cleanName) setTitle(cleanName);
      applyExTestSource(
        result.exTest,
        replaceOnImport ? "replace" : "append",
        `Đã đọc file Word (${result.stats.formulas} công thức Equation) → nạp`
      );
    } catch (err) {
      setDocxError(
        err instanceof Error ? err.message : "Không đọc được tệp .docx."
      );
    }
  };

  const handleDocxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await processDocxFile(file);
  };

  const handleDocxDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingDocx(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processDocxFile(file);
  };

  // ==================== AZOTA PARSER (GIỮ SONG SONG) ====================
  const handleParseAzota = (rawText = azotaInput) => {
    const parsed = parseAzotaText(rawText);
    if (parsed.length === 0) {
      showToast(
        "Chưa nhận diện được câu hỏi. Dùng dạng: Câu 1: ... *A. ... B. ... C. ... D. ..."
      );
      return;
    }
    setQuestions((prev) =>
      replaceOnImport ? parsed : [...prev, ...parsed]
    );
    showToast(
      `${replaceOnImport ? "Đã thay đề bằng" : "Đã thêm"} ${parsed.length} câu kiểu Azota!`
    );
  };

  // ==================== PHÁT HÀNH PHÒNG (LƯU & MÃ HÓA Ở MÁY CHỦ) ====================
  const handlePublishRoom = async () => {
    if (questions.length === 0) {
      showToast("Vui lòng thêm ít nhất 1 câu hỏi trước khi tạo phòng thi.");
      return;
    }
    if (totalErrorCount > 0) {
      showToast(
        `Đề đang có ${totalErrorCount} lỗi kiểm định (xem khung đỏ bên phải). Hãy sửa hoặc xóa câu lỗi trước khi phát mã.`
      );
      return;
    }

    setPublishing(true);
    const baseRoom: ExamRoom = {
      code: generateExamCode6(),
      title: title.trim() || "Bài kiểm tra Điểm 10+",
      teacherName: teacherName.trim() || "Giáo viên Điểm 10+",
      subject,
      grade,
      durationMinutes: Math.max(1, Math.min(180, durationMinutes)),
      shuffleQuestions,
      antiCheatTabAlert,
      revealAfterSubmit,
      questions,
      createdAt: new Date().toISOString(),
    };

    let serverToken: string | undefined;
    try {
      const res = await fetch("/api/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_room", room: baseRoom }),
      });
      if (res.ok) {
        const data = (await res.json()) as { serverToken?: string };
        serverToken = data.serverToken;
      }
    } catch {
      // vẫn lưu cục bộ cho GV
    }

    const finalRoom: ExamRoom = { ...baseRoom, serverToken };
    await saveExamRoom(finalRoom);
    setPublishedRoom(finalRoom);
    setSavedRooms((prev) => [
      finalRoom,
      ...prev.filter((r) => r.code !== finalRoom.code),
    ]);
    setReportRoomCode(finalRoom.code);
    setPublishing(false);
    showToast(`Đã mở phòng thi bảo mật mã ${finalRoom.code}!`);
  };

  const buildShareLink = (room: ExamRoom): string => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://lms.d10hub.io.vn";
    if (room.serverToken) {
      return `${origin}/exam-room?code=${room.code}&token=${room.serverToken}`;
    }
    return `${origin}/exam-room?code=${room.code}`;
  };

  const handleCopyShareLink = async (room: ExamRoom) => {
    let roomToShare = room;
    if (!room.serverToken) {
      try {
        const res = await fetch("/api/exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create_room", room }),
        });
        if (res.ok) {
          const data = (await res.json()) as { serverToken?: string };
          if (data.serverToken) {
            roomToShare = { ...room, serverToken: data.serverToken };
          }
        }
      } catch {
        // ignore
      }
    }
    const url = buildShareLink(roomToShare);
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        `Đã sao chép link bảo mật phòng thi ${roomToShare.code} (đã giấu đáp án)!`
      );
    } catch {
      showToast("Không thể truy cập bộ nhớ tạm — hãy copy thủ công mã phòng.");
    }
  };

  // ==================== HỌC SINH TÌM & VÀO PHÒNG (LUÔN DÙNG BẢN SẠCH ĐÁP ÁN) ====================
  const openStudentRoomSafely = async (room: ExamRoom) => {
    // Đảm bảo máy chủ giữ bản đề đầy đủ để chấm điểm, còn màn HS chỉ giữ bản đã banGuiHS
    if (!room.serverToken) {
      try {
        const res = await fetch("/api/exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create_room", room }),
        });
        if (res.ok) {
          const data = (await res.json()) as { studentRoom?: ExamRoom };
          if (data.studentRoom) {
            setActiveRoom(data.studentRoom);
            setJoinCode(data.studentRoom.code);
            return;
          }
        }
      } catch {
        // fallback redact tại chỗ
      }
    }
    setActiveRoom(redactRoomForStudent(room));
    setJoinCode(room.code);
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.replace(/\D+/g, "").slice(0, 6);
    if (clean.length !== 6) {
      showToast("Vui lòng nhập đủ 6 chữ số mã phòng thi.");
      return;
    }

    // Thử lấy trực tiếp bản sạch đáp án từ máy chủ trước
    try {
      const res = await fetch(`/api/exam?code=${clean}`);
      if (res.ok) {
        const data = (await res.json()) as { room?: ExamRoom };
        if (data.room) {
          setActiveRoom(data.room);
          setSubmissionResult(null);
          setRevealedQuestions(null);
          setStudyReward(null);
          showToast(`Đã tìm thấy phòng ${data.room.code}: ${data.room.title}`);
          return;
        }
      }
    } catch {
      // thử tìm local/Supabase
    }

    const found = await findExamRoomByCode(clean);
    if (!found) {
      showToast(
        `Không tìm thấy phòng ${clean}. Hãy mở trực tiếp link thầy/cô gửi hoặc tạo phòng ở tab Giáo viên.`
      );
      return;
    }
    await openStudentRoomSafely(found);
    setSubmissionResult(null);
    setRevealedQuestions(null);
    setStudyReward(null);
    showToast(`Đã tìm thấy phòng ${found.code}: ${found.title}`);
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
    setRevealedQuestions(null);
    setStudyReward(null);
    setSecondsLeft(activeRoom.durationMinutes * 60);
    startTimeRef.current = Date.now();
    setIsTakingExam(true);
  };

  const handleSetTfChoice = (
    questionId: string,
    stmtIndex: number,
    val: "Đ" | "S"
  ) => {
    setAnswers((prev) => {
      const cur = (prev[questionId] ?? "----").padEnd(4, "-");
      const chars = Array.from(cur).slice(0, 4);
      chars[stmtIndex] = val;
      return { ...prev, [questionId]: chars.join("") };
    });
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
    showToast(`Đã tải xuống bảng điểm CSV phòng ${reportRoom.code}!`);
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const answeredCount = useMemo(
    () =>
      examQuestions.filter((q) => isQuestionAnswered(q, answers[q.id])).length,
    [examQuestions, answers]
  );

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-white px-4 py-3 text-xs md:text-sm font-semibold shadow-xl border border-slate-700 max-w-sm">
          {toast}
        </div>
      )}

      {/* Thanh tiêu đề & điều hướng gọn (1 màn hình làm việc) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight">
                Phòng Thi Mã 6 Số
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-[#005896]">
                <Lock className="w-3 h-3" />
                <span>KaTeX 4 dạng • Chấm máy chủ ACID</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tải file Word (.docx), dán LaTeX ex_test hoặc chọn Kho Toán 9 — giấu đáp án phía học sinh, chấm điểm tự động trên máy chủ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("student")}
                className={
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 " +
                  (activeTab === "student"
                    ? "bg-[#0072bc] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900")
                }
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Học sinh</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("teacher")}
                className={
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 " +
                  (activeTab === "teacher"
                    ? "bg-[#0072bc] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900")
                }
              >
                <FileEdit className="w-3.5 h-3.5" />
                <span>Giáo viên</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("report")}
                className={
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 " +
                  (activeTab === "report"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900")
                }
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Báo cáo</span>
              </button>
            </div>

            <Link
              href="/schooli-os?app=d10-games"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-3 py-2 text-xs font-bold transition"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Ví Games</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pt-5 space-y-5">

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
                      className="rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs md:text-sm px-4 py-2.5 transition cursor-pointer"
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
                            onClick={() => void openStudentRoomSafely(r)}
                            className={
                              "w-full text-left rounded-xl border p-3 text-xs transition cursor-pointer flex items-center justify-between gap-2 " +
                              (activeRoom?.code === r.code
                                ? "border-[#0072bc] bg-sky-50"
                                : "border-slate-200 hover:border-sky-300 bg-slate-50")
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
                            <span className="rounded-lg bg-[#0072bc] text-white font-mono font-extrabold px-2.5 py-1 text-xs shrink-0">
                              {r.code}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {savedRooms.length === 0 && !activeRoom && (
                    <div className="rounded-xl bg-sky-50 border border-sky-200 p-4 text-xs text-sky-950 space-y-2">
                      <p className="font-bold">Chưa có phòng thi nào?</p>
                      <p>
                        Bạn có thể sang tab{" "}
                        <strong>&quot;Giáo viên tạo đề &amp; mở phòng&quot;</strong> để tạo ngay 1 phòng thi LaTeX 4 dạng hoặc nhập file Word <code>.docx</code>!
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("teacher")}
                        className="rounded-lg bg-[#0072bc] text-white font-bold px-3 py-1.5 text-xs cursor-pointer"
                      >
                        Mở trình tạo đề ngay &rarr;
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
                      <div className="rounded-xl bg-sky-50 border border-sky-200 p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#005896] inline-flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            MÃ PHÒNG: {activeRoom.code}
                          </span>
                          <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#0072bc]" />
                            {activeRoom.durationMinutes} phút •{" "}
                            {activeRoom.questions.length} câu
                          </span>
                        </div>
                        <div className="text-sm md:text-base font-extrabold text-slate-900">
                          {activeRoom.title}
                        </div>
                        <div className="text-xs text-slate-600">
                          Giáo viên: {activeRoom.teacherName} • {activeRoom.subject} (
                          {activeRoom.grade})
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
                          <span>
                            Phòng thi ghi nhận số lần chuyển tab; đáp án được khóa và chấm trực tiếp tại máy chủ.
                          </span>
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

            {/* Màn hình đang làm bài thi — hỗ trợ 4 dạng câu + KaTeX + hình SVG đề */}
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
                        {answeredCount}/{examQuestions.length}
                      </strong>{" "}
                      câu
                      {tabSwitches > 0 && (
                        <span className="ml-2 text-rose-600 font-bold">
                          • Rời tab: {tabSwitches} lần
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
                      disabled={submitting}
                      onClick={() => void handleSubmitExam(false)}
                      className="rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs md:text-sm px-4 py-2 transition cursor-pointer"
                    >
                      {submitting ? "Đang chấm..." : "Nộp bài"}
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {examQuestions.map((q, qIdx) => {
                    const qType = getQuestionType(q);
                    const promptImages = (q.images ?? []).filter(
                      (h) => h.vi_tri === "de"
                    );
                    const currentVal = answers[q.id] ?? "";

                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs space-y-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-[#0072bc]">
                            Câu {qIdx + 1}
                          </span>
                          <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-bold">
                            {getQuestionTypeLabel(q)}
                          </span>
                          {q.points !== undefined && (
                            <span className="text-[11px] text-slate-400">
                              ({q.points} điểm)
                            </span>
                          )}
                        </div>

                        <div className="text-sm md:text-base font-semibold text-slate-900 leading-relaxed">
                          <MathContent text={q.prompt} as="div" />
                        </div>

                        {/* Hình vẽ kèm đề bài (chỉ vi_tri === "de", hiển thị bằng thẻ <img>) */}
                        {promptImages.length > 0 && (
                          <div className="flex flex-wrap gap-3 py-1">
                            {promptImages.map((img, i) => (
                              <figure
                                key={`${q.id}-img-${i}`}
                                className="rounded-xl border border-slate-200 bg-white p-2.5"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={img.tep}
                                  alt={img.mo_ta ?? `Hình minh họa câu ${qIdx + 1}`}
                                  className="max-h-56 w-auto object-contain"
                                />
                                {img.mo_ta && (
                                  <figcaption className="text-[11px] text-slate-500 text-center mt-1">
                                    {img.mo_ta}
                                  </figcaption>
                                )}
                              </figure>
                            ))}
                          </div>
                        )}

                        {/* Dạng 1: Trắc nghiệm A–D */}
                        {qType === "tn" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {(q.options ?? ["", "", "", ""]).map((opt, optIdx) => {
                              const letter = OPTION_LABELS[optIdx]!;
                              const picked = currentVal === letter;
                              return (
                                <button
                                  key={`${q.id}-o-${optIdx}`}
                                  type="button"
                                  onClick={() =>
                                    setAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: letter,
                                    }))
                                  }
                                  className={
                                    "flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs md:text-sm transition cursor-pointer " +
                                    (picked
                                      ? "border-[#0072bc] bg-sky-50 text-slate-950 font-bold"
                                      : "border-slate-200 hover:border-sky-300 bg-white text-slate-700")
                                  }
                                >
                                  <span
                                    className={
                                      "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold " +
                                      (picked
                                        ? "bg-[#0072bc] text-white"
                                        : "bg-slate-100 text-slate-700")
                                    }
                                  >
                                    {letter}
                                  </span>
                                  <MathContent text={opt} />
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Dạng 2: Đúng / Sai 4 mệnh đề a–d */}
                        {qType === "dung_sai" && (
                          <div className="space-y-2">
                            {(q.statements ?? []).map((stmt, sIdx) => {
                              const pickedChar = Array.from(
                                currentVal.padEnd(4, "-")
                              )[sIdx];
                              return (
                                <div
                                  key={`${q.id}-st-${stmt.label}`}
                                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                >
                                  <div className="text-xs md:text-sm text-slate-800 flex items-start gap-2">
                                    <span className="font-extrabold text-[#0072bc] shrink-0">
                                      {stmt.label})
                                    </span>
                                    <MathContent text={stmt.content} />
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSetTfChoice(q.id, sIdx, "Đ")
                                      }
                                      className={
                                        "rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer " +
                                        (pickedChar === "Đ"
                                          ? "bg-emerald-600 border-emerald-600 text-white"
                                          : "bg-white border-slate-300 text-slate-700 hover:border-emerald-400")
                                      }
                                    >
                                      Đúng
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSetTfChoice(q.id, sIdx, "S")
                                      }
                                      className={
                                        "rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer " +
                                        (pickedChar === "S"
                                          ? "bg-rose-600 border-rose-600 text-white"
                                          : "bg-white border-slate-300 text-slate-700 hover:border-rose-400")
                                      }
                                    >
                                      Sai
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Dạng 3: Trả lời ngắn (điền số) */}
                        {qType === "tra_loi_ngan" && (
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                inputMode="decimal"
                                value={currentVal}
                                onChange={(e) =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: e.target.value,
                                  }))
                                }
                                placeholder="Nhập đáp số (VD: 12,5 hoặc 12.5)"
                                className="w-full sm:w-64 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-[#0072bc]"
                              />
                              {q.fillRule?.unit && (
                                <span className="text-xs font-semibold text-slate-600">
                                  ({q.fillRule.unit})
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Chấp nhận dấu phẩy hoặc dấu chấm thập phân (VD 12,5 = 12.5).
                              {q.fillRule?.decimalPlaces !== undefined &&
                                ` Làm tròn đến ${q.fillRule.decimalPlaces} chữ số thập phân.`}
                            </p>
                          </div>
                        )}

                        {/* Dạng 4: Tự luận */}
                        {qType === "tu_luan" && (
                          <div className="space-y-1.5">
                            <textarea
                              rows={4}
                              value={currentVal}
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder="Trình bày tóm tắt các bước giải hoặc đáp số của bạn..."
                              className="w-full rounded-xl border border-slate-300 p-3 text-xs md:text-sm text-slate-900 focus:outline-none focus:border-[#0072bc]"
                            />
                            <p className="text-[11px] text-amber-700 font-medium">
                              Câu tự luận không tự chấm điểm khách quan — hệ thống sẽ đưa vào danh sách chờ giáo viên chấm.
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Kết quả sau khi nộp bài */}
            {submissionResult && activeRoom && (
              <div className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {gradedByServer
                        ? "ĐÃ CHẤM TẠI MÁY CHỦ (ACID)"
                        : "ĐÃ CHẤM TỰ ĐỘNG (ACID)"}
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
                      {(submissionResult.pendingTeacherIds?.length ?? 0) > 0 && (
                        <>
                          {" "}
                          • Chờ GV chấm:{" "}
                          <strong>
                            {submissionResult.pendingTeacherIds?.length} câu tự luận
                          </strong>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-center rounded-2xl bg-sky-50 border border-sky-200 px-5 py-3">
                      <div className="text-3xl font-black text-[#0072bc]">
                        {submissionResult.score10.toFixed(1)}
                      </div>
                      <div className="text-[11px] font-bold text-slate-700">
                        ĐIỂM THANG 10
                      </div>
                    </div>
                    <div className="text-center rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3">
                      <div className="text-3xl font-black text-emerald-700">
                        {submissionResult.earnedPoints ?? submissionResult.correctCount}/
                        {submissionResult.maxObjectivePoints ??
                          submissionResult.totalQuestions}
                      </div>
                      <div className="text-[11px] font-bold text-emerald-900">
                        ĐIỂM KHÁCH QUAN
                      </div>
                    </div>
                  </div>
                </div>

                {studyReward && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs md:text-sm font-bold text-amber-950 flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4 text-amber-600 shrink-0" />
                      {studyReward.granted ? (
                        <span>
                          Thưởng Học để cày Game: +{studyReward.coins} Xu • +
                          {studyReward.passXp} Season Pass XP
                          {studyReward.gems > 0
                            ? ` • +${studyReward.gems} Kim Cương`
                            : ""}
                        </span>
                      ) : (
                        <span>
                          Đã ghi nhận thưởng phòng này hôm nay (Ví hiện có{" "}
                          {studyReward.totalCoins} Xu).
                        </span>
                      )}
                    </div>
                    <Link
                      href="/schooli-os?app=d10-games"
                      className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs px-3.5 py-2 transition"
                    >
                      Mở Games D10hub &rarr;
                    </Link>
                  </div>
                )}

                {/* Chi tiết từng câu hỏi — chỉ hiện đáp án & lời giải & hình lời giải nếu GV cho mở */}
                {revealedQuestions ? (
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Chi tiết đáp án &amp; lời giải từng câu:
                    </h3>
                    {revealedQuestions.map((q, idx) => {
                      const qType = getQuestionType(q);
                      const given = String(submissionResult.answers[q.id] ?? "");
                      const qScore = submissionResult.perQuestionScores?.[q.id];
                      const isPending =
                        submissionResult.pendingTeacherIds?.includes(q.id);
                      const isFull =
                        !isPending &&
                        qScore !== undefined &&
                        qScore.max > 0 &&
                        qScore.earned >= qScore.max - 1e-6;
                      const solImages = (q.images ?? []).filter(
                        (h) => h.vi_tri === "loi_giai"
                      );

                      return (
                        <div
                          key={q.id}
                          className={
                            "rounded-xl border p-4 text-xs md:text-sm space-y-2 " +
                            (isPending
                              ? "border-amber-200 bg-amber-50/50"
                              : isFull
                                ? "border-emerald-200 bg-emerald-50/50"
                                : "border-rose-200 bg-rose-50/50")
                          }
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {isPending ? (
                                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                              ) : isFull ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              )}
                              <span>
                                Câu {idx + 1} ({getQuestionTypeLabel(q)})
                              </span>
                            </div>
                            <span className="text-xs font-extrabold text-slate-700">
                              {isPending
                                ? "Chờ GV chấm"
                                : `${qScore?.earned ?? 0}/${qScore?.max ?? q.points ?? 1} điểm`}
                            </span>
                          </div>

                          <div className="text-slate-900">
                            <MathContent text={q.prompt} as="div" />
                          </div>

                          {qType === "tn" && q.options && (
                            <div className="text-slate-700">
                              Bạn chọn:{" "}
                              <strong>{given || "Chưa chọn"}</strong> • Đáp án
                              đúng:{" "}
                              <strong className="text-emerald-800">
                                {q.correctIndex !== undefined
                                  ? `${OPTION_LABELS[q.correctIndex]}. `
                                  : ""}
                                {q.correctIndex !== undefined && (
                                  <MathContent text={q.options[q.correctIndex]!} />
                                )}
                              </strong>
                            </div>
                          )}

                          {qType === "dung_sai" && q.statements && (
                            <div className="space-y-1 text-xs">
                              <div className="text-slate-700">
                                Bạn chọn: <strong>{given || "----"}</strong> •
                                Đáp án chuẩn:{" "}
                                <strong className="text-emerald-800">
                                  {q.statements
                                    .map((s) => (s.isCorrect ? "Đ" : "S"))
                                    .join("")}
                                </strong>
                              </div>
                              {q.statements.map((st) => (
                                <div key={st.label} className="text-slate-600 pl-2">
                                  <strong>
                                    {st.label}) [{st.isCorrect ? "Đúng" : "Sai"}]
                                  </strong>{" "}
                                  <MathContent text={st.content} />
                                  {st.explanation && (
                                    <span className="text-slate-500">
                                      {" "}
                                      — <MathContent text={st.explanation} />
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {qType === "tra_loi_ngan" && (
                            <div className="text-slate-700">
                              Bạn điền: <strong>{given || "(bỏ trống)"}</strong>{" "}
                              • Đáp án đúng:{" "}
                              <strong className="text-emerald-800">
                                {q.shortAnswer}
                                {q.fillRule?.unit ? ` ${q.fillRule.unit}` : ""}
                              </strong>
                            </div>
                          )}

                          {qType === "tu_luan" && (
                            <div className="space-y-1 text-slate-700">
                              <div>
                                Bài làm của bạn:{" "}
                                <span className="italic">
                                  {given || "(chưa nhập)"}
                                </span>
                              </div>
                              {q.essayAnswer && (
                                <div>
                                  Đáp số tham khảo:{" "}
                                  <strong className="text-emerald-800">
                                    <MathContent text={q.essayAnswer} />
                                  </strong>
                                </div>
                              )}
                            </div>
                          )}

                          {q.explanation && (
                            <div className="rounded-lg bg-white/80 border border-slate-200 p-2.5 text-xs text-slate-700">
                              <strong className="text-[#0072bc]">Lời giải: </strong>
                              <MathContent text={q.explanation} />
                            </div>
                          )}

                          {/* Hình lời giải CHỈ xuất hiện sau khi nộp bài & được mở lời giải */}
                          {solImages.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {solImages.map((img, i) => (
                                <figure
                                  key={`${q.id}-sol-img-${i}`}
                                  className="rounded-lg border border-slate-200 bg-white p-2"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={img.tep}
                                    alt={img.mo_ta ?? "Hình minh họa lời giải"}
                                    className="max-h-48 w-auto object-contain"
                                  />
                                  {img.mo_ta && (
                                    <figcaption className="text-[11px] text-slate-500 text-center mt-1">
                                      {img.mo_ta}
                                    </figcaption>
                                  )}
                                </figure>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>
                      Giáo viên đang tắt chế độ xem đáp án ngay sau khi nộp. Điểm số của bạn đã được lưu vào báo cáo lớp học.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmissionResult(null);
                      setRevealedQuestions(null);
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Xem báo cáo lớp học</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: GIÁO VIÊN TẠO ĐỀ (2 CỘT GỌN, CỘT PHẢI STICKY) ==================== */}
        {activeTab === "teacher" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* CỘT TRÁI (7/12): Thanh cấu hình mảnh + 1 khu Chọn nguồn đề duy nhất (4 tab) */}
            <div className="lg:col-span-7 space-y-4">
              {/* Khối 1: Thanh thông tin đề siêu gọn */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Tên đề kiểm tra
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Nhập tên đề kiểm tra..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#0072bc]"
                    />
                  </div>
                  <div className="w-full sm:w-28 shrink-0">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                      Thời gian (phút)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={durationMinutes}
                      onChange={(e) =>
                        setDurationMinutes(Number(e.target.value) || 15)
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:border-[#0072bc]"
                    />
                  </div>
                </div>

                {/* Công tắc dạng chip gọn 1 hàng + nút mở rộng tùy chọn phụ */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <label
                      className={
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold cursor-pointer transition " +
                        (shuffleQuestions
                          ? "border-sky-300 bg-sky-50 text-[#005896]"
                          : "border-slate-200 bg-slate-50 text-slate-600")
                      }
                    >
                      <input
                        type="checkbox"
                        checked={shuffleQuestions}
                        onChange={(e) => setShuffleQuestions(e.target.checked)}
                        className="accent-[#0072bc]"
                      />
                      <span>Trộn câu hỏi</span>
                    </label>
                    <label
                      className={
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold cursor-pointer transition " +
                        (antiCheatTabAlert
                          ? "border-sky-300 bg-sky-50 text-[#005896]"
                          : "border-slate-200 bg-slate-50 text-slate-600")
                      }
                    >
                      <input
                        type="checkbox"
                        checked={antiCheatTabAlert}
                        onChange={(e) => setAntiCheatTabAlert(e.target.checked)}
                        className="accent-[#0072bc]"
                      />
                      <span>Đếm chuyển tab</span>
                    </label>
                    <label
                      className={
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold cursor-pointer transition " +
                        (revealAfterSubmit
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-slate-50 text-slate-600")
                      }
                    >
                      <input
                        type="checkbox"
                        checked={revealAfterSubmit}
                        onChange={(e) => setRevealAfterSubmit(e.target.checked)}
                        className="accent-emerald-600"
                      />
                      <span>Mở lời giải sau nộp</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedConfig((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0072bc] cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{showAdvancedConfig ? "Thu gọn" : "GV · Môn · Khối"}</span>
                    {showAdvancedConfig ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {showAdvancedConfig && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Giáo viên phụ trách
                      </label>
                      <input
                        type="text"
                        value={teacherName}
                        onChange={(e) => setTeacherName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Môn học
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Khối lớp
                      </label>
                      <input
                        type="text"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Khối 2: 1 Khu duy nhất — Chọn nguồn đề (4 tab gọn 1 hàng) */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
                {/* Thanh 4 tab ngang */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-200 bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() => setImportMode("word")}
                    className={
                      "px-3 py-3 text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 border-b-2 " +
                      (importMode === "word"
                        ? "border-[#0072bc] bg-white text-[#0072bc]"
                        : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60")
                    }
                  >
                    <FileUp className="w-4 h-4 shrink-0" />
                    <span>File Word (.docx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("extest")}
                    className={
                      "px-3 py-3 text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 border-b-2 " +
                      (importMode === "extest"
                        ? "border-[#0072bc] bg-white text-[#0072bc]"
                        : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60")
                    }
                  >
                    <FileCode2 className="w-4 h-4 shrink-0" />
                    <span>LaTeX (ex_test)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("math9bank")}
                    className={
                      "px-3 py-3 text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 border-b-2 " +
                      (importMode === "math9bank"
                        ? "border-[#0072bc] bg-white text-[#0072bc]"
                        : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60")
                    }
                  >
                    <Database className="w-4 h-4 shrink-0" />
                    <span>Kho Toán 9</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("presets")}
                    className={
                      "px-3 py-3 text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 border-b-2 " +
                      (importMode === "presets"
                        ? "border-[#0072bc] bg-white text-[#0072bc]"
                        : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60")
                    }
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>SGK &amp; Azota</span>
                  </button>
                </div>

                {/* Nội dung tab đang chọn */}
                <div className="p-4 sm:p-5 space-y-4">
                  {/* TAB A: FILE WORD (.DOCX) — Kéo thả & tự đẩy sang Xem trước */}
                  {importMode === "word" && (
                    <div className="space-y-4">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".docx"
                        onChange={(e) => void handleDocxUpload(e)}
                        className="hidden"
                      />

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingDocx(true);
                        }}
                        onDragLeave={() => setIsDraggingDocx(false)}
                        onDrop={(e) => void handleDocxDrop(e)}
                        onClick={() => fileInputRef.current?.click()}
                        className={
                          "rounded-2xl border-2 border-dashed p-7 text-center transition cursor-pointer space-y-2.5 " +
                          (isDraggingDocx
                            ? "border-[#0072bc] bg-sky-50"
                            : "border-slate-300 bg-slate-50/70 hover:border-[#0072bc] hover:bg-sky-50/40")
                        }
                      >
                        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0072bc]/10 text-[#0072bc] flex items-center justify-center">
                          <Upload className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-extrabold text-slate-900">
                            Kéo thả file Word (.docx) vào đây hoặc bấm để chọn
                          </p>
                          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                            Hỗ trợ tệp ≤ 10 MB, công thức Word Equation, tự nhận diện đáp án gạch chân / chữ đỏ / tô nền và tự đẩy thẳng sang cột <strong>Xem trước</strong> bên phải.
                          </p>
                        </div>
                        <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] text-white font-bold text-xs px-4 py-2 shadow-2xs">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Chọn file .docx từ máy</span>
                          </span>
                        </div>
                      </div>

                      {/* Chế độ Thay đề / Thêm câu + nút dùng thử nhanh 1 bấm */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-slate-600">
                            Khi nạp file:
                          </span>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                            <input
                              type="radio"
                              name="import-behavior-word"
                              checked={replaceOnImport}
                              onChange={() => setReplaceOnImport(true)}
                              className="accent-[#0072bc]"
                            />
                            <span>Tạo đề mới (thay thế)</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                            <input
                              type="radio"
                              name="import-behavior-word"
                              checked={!replaceOnImport}
                              onChange={() => setReplaceOnImport(false)}
                              className="accent-[#0072bc]"
                            />
                            <span>Thêm vào đề</span>
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={handleLoadSample4Types}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0072bc] hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Thử ngay đề mẫu 4 dạng</span>
                        </button>
                      </div>

                      {docxError && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-semibold">
                          {docxError}
                        </div>
                      )}

                      {docxReport && (
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-emerald-950">
                              ✓ Đã đọc {docxFileName ?? "file Word"}:{" "}
                              {docxReport.stats.questions} câu •{" "}
                              {docxReport.stats.formulas} công thức Equation •{" "}
                              {docxReport.stats.images} hình
                              {docxReport.stats.mathType > 0 && (
                                <span className="text-rose-700">
                                  {" "}
                                  • {docxReport.stats.mathType} MathType chưa đọc
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setImportMode("extest")}
                              className="rounded-lg bg-white border border-emerald-300 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            >
                              Sửa mã LaTeX &rarr;
                            </button>
                          </div>
                          {docxReport.warnings.length > 0 && (
                            <ul className="list-disc pl-5 text-amber-900 space-y-0.5">
                              {docxReport.warnings.map((w, i) => (
                                <li key={i}>{w}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB B: DÁN LATEX (EX_TEST) */}
                  {importMode === "extest" && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-600">
                          Dán mã khuôn <code>ex_test</code> (hỗ trợ{" "}
                          <code>\choice</code>, <code>\choiceTF</code>,{" "}
                          <code>\shortans</code>, <code>\loigiai</code>).
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowFormulaBar((v) => !v)}
                            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                          >
                            {showFormulaBar
                              ? "Ẩn thanh công thức"
                              : "+ Chèn nhanh LaTeX"}
                          </button>
                          <button
                            type="button"
                            onClick={handleLoadSample4Types}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 hover:bg-sky-100 px-2.5 py-1 text-xs font-bold text-[#005896] cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Nạp đề mẫu 4 dạng</span>
                          </button>
                        </div>
                      </div>

                      {showFormulaBar && (
                        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                          {FORMULA_SNIPPETS.slice(0, 10).map((s) => (
                            <button
                              key={s.label}
                              type="button"
                              onClick={() => handleInsertSnippet(s.latex)}
                              className="rounded border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-300 px-2 py-1 text-[11px] font-medium text-slate-700 cursor-pointer"
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <textarea
                        rows={9}
                        value={exTestInput}
                        onChange={(e) => setExTestInput(e.target.value)}
                        placeholder={
                          "Dán mã LaTeX (\\begin{ex}...\\end{ex}) vào đây, hoặc bấm nút \"Nạp đề mẫu 4 dạng\" ở góc trên để xem ngay kết quả bên cột phải..."
                        }
                        className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-[#0072bc]"
                      />

                      {exTestErrors.length > 0 && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
                          <div className="font-bold">
                            Lưu ý từ bộ đọc ex_test:
                          </div>
                          {exTestErrors.map((err, i) => (
                            <div key={i}>• {err}</div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-3 text-xs">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                            <input
                              type="radio"
                              name="import-behavior-ex"
                              checked={replaceOnImport}
                              onChange={() => setReplaceOnImport(true)}
                              className="accent-[#0072bc]"
                            />
                            <span>Thay đề mới</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                            <input
                              type="radio"
                              name="import-behavior-ex"
                              checked={!replaceOnImport}
                              onChange={() => setReplaceOnImport(false)}
                              className="accent-[#0072bc]"
                            />
                            <span>Thêm vào đề</span>
                          </label>
                        </div>

                        <button
                          type="button"
                          onClick={handleParseExTest}
                          disabled={!exTestInput.trim()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0072bc] hover:bg-[#005896] disabled:opacity-40 text-white font-bold text-xs px-4 py-2.5 shadow-2xs transition cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {replaceOnImport
                              ? "Tách & thay sang Xem trước →"
                              : "Tách & thêm sang Xem trước →"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB C: KHO TOÁN 9 (57 NÚT KNTT · 54 DẠNG TS10 · VẼ .VE) */}
                  {importMode === "math9bank" && (
                    <Math9BankPanel
                      onAddQuestions={(newQs, label, mode) => {
                        setQuestions((prev) =>
                          mode === "replace" ? newQs : [...prev, ...newQs]
                        );
                        showToast(label);
                      }}
                    />
                  )}

                  {/* TAB D: BỘ ĐỀ CHUẨN SGK KNTT & DÁN KIỂU AZOTA */}
                  {importMode === "presets" && (
                    <div className="space-y-3.5">
                      <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-xs">
                        <button
                          type="button"
                          onClick={() => setPresetSubMode("kntt")}
                          className={
                            "px-3 py-1.5 rounded-md font-bold transition cursor-pointer inline-flex items-center gap-1.5 " +
                            (presetSubMode === "kntt"
                              ? "bg-white text-[#0072bc] shadow-2xs"
                              : "text-slate-600 hover:text-slate-900")
                          }
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Bộ đề chuẩn SGK KNTT ({presetPacks.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPresetSubMode("azota")}
                          className={
                            "px-3 py-1.5 rounded-md font-bold transition cursor-pointer inline-flex items-center gap-1.5 " +
                            (presetSubMode === "azota"
                              ? "bg-white text-[#0072bc] shadow-2xs"
                              : "text-slate-600 hover:text-slate-900")
                          }
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Dán nhanh kiểu Azota (*A.)</span>
                        </button>
                      </div>

                      {presetSubMode === "kntt" ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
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
                                showToast(
                                  `Đã nạp ${pack.questions.length} câu từ "${pack.title}" sang Xem trước!`
                                );
                              }}
                              className="rounded-xl border border-slate-200 hover:border-[#0072bc] bg-slate-50/70 hover:bg-sky-50/60 p-3 text-left transition cursor-pointer"
                            >
                              <div className="text-xs font-extrabold text-slate-900 line-clamp-2">
                                {pack.title}
                              </div>
                              <div className="text-[11px] font-semibold text-[#005896] mt-1">
                                {pack.questions.length} câu •{" "}
                                {pack.durationMinutes} phút
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-slate-500">
                              Đánh dấu <code>*</code> trước đáp án đúng (VD:{" "}
                              <code>*A. $x = 3$</code>), hỗ trợ KaTeX trong{" "}
                              <code>$...$</code>.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setAzotaInput(SAMPLE_AZOTA_TEXT);
                                handleParseAzota(SAMPLE_AZOTA_TEXT);
                              }}
                              className="text-xs font-bold text-[#0072bc] hover:underline shrink-0 cursor-pointer"
                            >
                              Nạp mẫu Azota
                            </button>
                          </div>
                          <textarea
                            rows={7}
                            value={azotaInput}
                            onChange={(e) => setAzotaInput(e.target.value)}
                            placeholder={SAMPLE_AZOTA_TEXT}
                            className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-[#0072bc]"
                          />
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={!azotaInput.trim()}
                              onClick={() => handleParseAzota()}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0072bc] hover:bg-[#005896] disabled:opacity-40 text-white font-bold text-xs px-4 py-2.5 transition cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Tách &amp; nạp sang Xem trước →</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* CỘT PHẢI (5/12): LUÔN GHIM CỐ ĐỊNH (STICKY) — Xem trước KaTeX + Kiểm định + Phát hành mã 6 số */}
            <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
              {publishedRoom && (
                <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-4 text-white shadow-md space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-emerald-100 uppercase flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>PHÒNG THI BẢO MẬT ĐÃ MỞ</span>
                    </div>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                      {publishedRoom.questions.length} câu •{" "}
                      {publishedRoom.durationMinutes}p
                    </span>
                  </div>
                  <div className="text-3xl font-mono font-black tracking-widest">
                    {publishedRoom.code}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(publishedRoom)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-3 py-2 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy link gửi lớp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void openStudentRoomSafely(publishedRoom).then(() =>
                          setActiveTab("student")
                        );
                      }}
                      className="rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs px-3.5 py-2 transition cursor-pointer"
                    >
                      Thi thử &rarr;
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col overflow-hidden">
                {/* Đầu cột Xem trước */}
                <div className="px-4 py-3.5 border-b border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="text-sm font-extrabold text-slate-900">
                        Xem trước đề ({questions.length} câu)
                      </h2>
                      {questions.length > 0 &&
                        (totalErrorCount > 0 ? (
                          <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5 text-[10px] font-bold">
                            {totalErrorCount} lỗi
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                            Hợp lệ
                          </span>
                        ))}
                    </div>
                    {questions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuestions([]);
                          setExTestErrors([]);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="Xóa toàn bộ câu trong đề hiện tại"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa hết</span>
                      </button>
                    )}
                  </div>

                  {/* Thống kê nhanh 4 dạng câu */}
                  {questions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      {questionTypeCounts.tn > 0 && (
                        <span className="rounded bg-sky-50 border border-sky-200 text-[#005896] px-2 py-0.5">
                          {questionTypeCounts.tn} Trắc nghiệm
                        </span>
                      )}
                      {questionTypeCounts.dung_sai > 0 && (
                        <span className="rounded bg-violet-50 border border-violet-200 text-violet-800 px-2 py-0.5">
                          {questionTypeCounts.dung_sai} Đúng/Sai
                        </span>
                      )}
                      {questionTypeCounts.tra_loi_ngan > 0 && (
                        <span className="rounded bg-teal-50 border border-teal-200 text-teal-800 px-2 py-0.5">
                          {questionTypeCounts.tra_loi_ngan} Trả lời ngắn
                        </span>
                      )}
                      {questionTypeCounts.tu_luan > 0 && (
                        <span className="rounded bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5">
                          {questionTypeCounts.tu_luan} Tự luận
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Danh sách câu hỏi xem trước (cuộn độc lập) */}
                <div className="p-3.5 space-y-2.5 max-h-[calc(100vh-320px)] min-h-[260px] overflow-y-auto bg-slate-50/40">
                  {questions.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-700">
                        Đề hiện đang trống
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Hãy tải file Word (.docx), bấm <strong>Nạp đề mẫu 4 dạng</strong> hoặc chọn câu từ Kho Toán 9 ở cột bên trái — câu hỏi sẽ hiện ngay tại đây.
                      </p>
                    </div>
                  ) : (
                    questions.map((q, idx) => {
                      const qType = getQuestionType(q);
                      const check = questionValidations.get(q.id);
                      const hasErr = (check?.errors.length ?? 0) > 0;

                      return (
                        <div
                          key={q.id}
                          className={
                            "rounded-xl border p-3 text-xs space-y-2 bg-white " +
                            (hasErr
                              ? "border-rose-300 bg-rose-50/40"
                              : "border-slate-200")
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-extrabold text-[#0072bc]">
                                  Câu {idx + 1}
                                </span>
                                <span className="rounded bg-sky-100 text-[#005896] px-1.5 py-0.5 text-[10px] font-bold">
                                  {getQuestionTypeLabel(q)}
                                </span>
                                {q.status && q.status !== "da_duyet" && (
                                  <span className="rounded bg-amber-100 text-amber-900 px-1.5 py-0.5 text-[10px] font-bold">
                                    {q.status === "mau"
                                      ? "Mẫu thử"
                                      : "Chưa duyệt"}
                                  </span>
                                )}
                              </div>
                              <div className="font-medium text-slate-900 leading-relaxed">
                                <MathContent text={q.prompt} as="div" />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setQuestions((prev) =>
                                  prev.filter((item) => item.id !== q.id)
                                )
                              }
                              className="text-slate-400 hover:text-rose-600 font-bold shrink-0 cursor-pointer px-1"
                              title="Xóa câu này"
                            >
                              ✕
                            </button>
                          </div>

                          {/* Xem trước hình SVG (nếu có) */}
                          {q.images && q.images.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {q.images.map((img, i) => (
                                <div
                                  key={`${q.id}-pv-img-${i}`}
                                  className="rounded border border-slate-200 bg-slate-50 p-1.5 text-center"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={img.tep}
                                    alt={img.mo_ta ?? "Hình câu hỏi"}
                                    className="max-h-24 w-auto object-contain mx-auto"
                                  />
                                  <span className="text-[10px] text-slate-500">
                                    {img.vi_tri === "de"
                                      ? "Hình đề"
                                      : "Hình lời giải"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Chi tiết đáp án theo từng dạng */}
                          {qType === "tn" && q.options && (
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
                                  {OPTION_LABELS[optIdx]}.{" "}
                                  <MathContent text={opt} />
                                  {optIdx === q.correctIndex ? " ✓" : ""}
                                </div>
                              ))}
                            </div>
                          )}

                          {qType === "dung_sai" && q.statements && (
                            <div className="space-y-1 text-[11px]">
                              {q.statements.map((st) => (
                                <div key={st.label} className="text-slate-700">
                                  <span
                                    className={
                                      "font-bold mr-1 " +
                                      (st.isCorrect
                                        ? "text-emerald-700"
                                        : "text-rose-700")
                                    }
                                  >
                                    {st.label}) [{st.isCorrect ? "Đ" : "S"}]
                                  </span>
                                  <MathContent text={st.content} />
                                </div>
                              ))}
                            </div>
                          )}

                          {qType === "tra_loi_ngan" && (
                            <div className="text-[11px] font-bold text-emerald-700">
                              Đáp số: {q.shortAnswer ?? "(chưa có)"}
                              {q.fillRule?.unit ? ` ${q.fillRule.unit}` : ""}
                            </div>
                          )}

                          {qType === "tu_luan" && (
                            <div className="text-[11px] text-slate-600">
                              Câu tự luận (chờ GV chấm)
                              {q.essayAnswer && (
                                <>
                                  {" "}
                                  • Đáp số:{" "}
                                  <strong className="text-emerald-700">
                                    <MathContent text={q.essayAnswer} />
                                  </strong>
                                </>
                              )}
                            </div>
                          )}

                          {/* Báo lỗi kiemCau / KaTeX */}
                          {hasErr && (
                            <div className="rounded-lg bg-rose-100/80 border border-rose-300 p-2 text-[11px] text-rose-800 space-y-0.5">
                              {check!.errors.map((err, i) => (
                                <div key={i} className="flex items-start gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span>{err}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Nút Phát hành luôn ghim sẵn dưới chân cột Xem trước */}
                <div className="p-3.5 border-t border-slate-200 bg-white space-y-1.5">
                  {totalErrorCount > 0 && (
                    <p className="text-[11px] font-bold text-rose-600 text-center">
                      Hãy sửa hoặc xóa {totalErrorCount} lỗi kiểm định ở trên để mở khóa phát hành
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={
                      publishing || questions.length === 0 || totalErrorCount > 0
                    }
                    onClick={() => void handlePublishRoom()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0072bc] hover:bg-[#005896] disabled:opacity-40 text-white font-extrabold text-xs md:text-sm px-4 py-3 shadow-sm transition cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>
                      {publishing
                        ? "Đang khởi tạo phòng bảo mật..."
                        : `Phát hành mã 6 số (${questions.length} câu • ${durationMinutes}p)`}
                    </span>
                  </button>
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
                <span className="text-xs font-bold text-slate-600">
                  Chọn phòng thi:
                </span>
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
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Tổng bài nộp
                    </div>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {analytics.totalSubmissions}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Điểm trung bình
                    </div>
                    <div className="text-2xl font-black text-[#0072bc] mt-1">
                      {analytics.avgScore10.toFixed(2)} / 10
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Cao nhất / Thấp nhất
                    </div>
                    <div className="text-2xl font-black text-emerald-700 mt-1">
                      {analytics.maxScore10.toFixed(1)} /{" "}
                      {analytics.minScore10.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200 p-4">
                    <div className="text-xs text-slate-500 font-semibold">
                      Phổ điểm (Giỏi · Khá · TB · Yếu)
                    </div>
                    <div className="text-sm font-extrabold text-slate-800 mt-2">
                      Giỏi {analytics.distribution.excellent} • Khá{" "}
                      {analytics.distribution.good} • TB{" "}
                      {analytics.distribution.average} • Yếu{" "}
                      {analytics.distribution.needsHelp}
                    </div>
                  </div>
                </div>

                {/* Top câu học sinh sai nhiều nhất */}
                <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-2xs space-y-3">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-5 h-5 text-[#0072bc]" />
                    <span>
                      Chẩn đoán lỗ hổng — Câu hỏi học sinh sai nhiều nhất
                    </span>
                  </h2>
                  <div className="space-y-2.5">
                    {analytics.hardestQuestions.slice(0, 5).map((stat) => (
                      <div key={stat.questionId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-800 truncate">
                            Câu {stat.questionIndex}:{" "}
                            <MathContent text={stat.prompt} />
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
                            Sai {stat.wrongCount}/{stat.totalAttempts} (
                            {stat.wrongRate}%)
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
                    <span>
                      Bảng điểm chi tiết ({reportSubmissions.length} học sinh)
                    </span>
                  </h2>
                  <table className="w-full text-left text-xs md:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Họ và tên</th>
                        <th className="py-2 pr-3">Lớp</th>
                        <th className="py-2 pr-3">Đạt tối đa</th>
                        <th className="py-2 pr-3">Tự luận chờ chấm</th>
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
                          <td className="py-2.5 pr-3 text-slate-600">
                            {s.studentClass}
                          </td>
                          <td className="py-2.5 pr-3">
                            {s.correctCount}/{s.totalQuestions}
                          </td>
                          <td className="py-2.5 pr-3 text-amber-700 font-semibold">
                            {s.pendingTeacherIds?.length ?? 0}
                          </td>
                          <td className="py-2.5 pr-3 font-black text-[#0072bc]">
                            {s.score10.toFixed(2)}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600">
                            {formatTimer(s.elapsedSeconds)}
                          </td>
                          <td
                            className={
                              "py-2.5 font-bold " +
                              (s.tabSwitches > 0
                                ? "text-rose-600"
                                : "text-emerald-600")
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
