"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Flame,
  Lightbulb,
  MessageSquare,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  User,
  X,
  ZoomIn,
} from "lucide-react";
import type { EditorialPost, PostImage } from "../../../lib/posts";
import {
  D10_CURRENCY_RATE_TEXT,
  D10_CURRENCY_TIERS,
  XU_PER_CP,
  XU_PER_KC,
  formatD10Wallet,
  splitXuToWallet,
} from "../../../lib/d10Currency";
import { d10GameStore } from "../../schooli-os/games/gameStore";
import ExamDiagram from "./ExamDiagrams";

interface PostDetailClientProps {
  post: EditorialPost;
  related: EditorialPost[];
  latest: EditorialPost[];
  hasStaticPdf: boolean;
  availableImages: PostImage[];
}

interface RewardVault {
  /** Tổng rương khóa tính bằng Xu (1 CP = 10 KC = 100 Vàng = 1.000 Bạc = 10.000 Xu) */
  totalLockedXu: number;
  unlockedXu: number;
  completedKeys: string[];
}

const VAULT_STORAGE_KEY = "d10_reward_vault_v2";
const QUESTION_BONUS_XU = XU_PER_KC; // +1 KC (= 10 Vàng = 100 Bạc = 1.000 Xu) mỗi câu
const INITIAL_VAULT: RewardVault = {
  totalLockedXu: XU_PER_CP, // 1 CP = 10 KC = 100 Vàng = 1.000 Bạc = 10.000 Xu
  unlockedXu: 0,
  completedKeys: [],
};

function loadVault(): RewardVault {
  if (typeof window === "undefined") return INITIAL_VAULT;
  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return INITIAL_VAULT;
    const parsed = JSON.parse(raw) as Partial<RewardVault>;
    return {
      totalLockedXu:
        typeof parsed.totalLockedXu === "number"
          ? parsed.totalLockedXu
          : XU_PER_CP,
      unlockedXu: typeof parsed.unlockedXu === "number" ? parsed.unlockedXu : 0,
      completedKeys: Array.isArray(parsed.completedKeys)
        ? parsed.completedKeys
        : [],
    };
  } catch {
    return INITIAL_VAULT;
  }
}

function saveVault(vault: RewardVault): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // ignore
  }
}

function formatDateVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Render nội dung toán học bằng KaTeX + Markdown. */
function MathText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={"prose prose-slate max-w-none " + className}>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </div>
  );
}

export default function PostDetailClient({
  post,
  related,
  latest,
  hasStaticPdf,
  availableImages,
}: PostDetailClientProps) {
  const [studyMode, setStudyMode] = useState<"editorial" | "practice">("editorial");
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<number, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<PostImage | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);

  // Đồng hồ đếm ngược 90 phút cho chế độ Tự luyện
  const defaultSeconds = (post.durationMinutes ?? 90) * 60;
  const [secondsLeft, setSecondsLeft] = useState(defaultSeconds);
  const [timerRunning, setTimerRunning] = useState(false);

  // Rương thưởng 5 bậc CP – KC – Vàng – Bạc – Xu & Streak
  const [vault, setVault] = useState<RewardVault>(INITIAL_VAULT);
  const [streakDays, setStreakDays] = useState(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setVault(loadVault());
    const syncProfile = () => {
      const p = d10GameStore.getProfile();
      setStreakDays(Math.max(1, p.streakDays));
    };
    syncProfile();
    return d10GameStore.subscribe(syncProfile);
  }, []);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleCopyLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setCopiedLink(true);
        showToast("Đã sao chép liên kết bài viết để chia sẻ Zalo!");
        setTimeout(() => setCopiedLink(false), 2000);
      })
      .catch(() => undefined);
  };

  const handleCompleteQuestion = (qNum: number) => {
    const key = `${post.slug}#q${qNum}`;
    if (vault.completedKeys.includes(key)) {
      showToast(`Bạn đã nhận thưởng cho Câu ${qNum} rồi!`);
      return;
    }
    const nextVault: RewardVault = {
      totalLockedXu: vault.totalLockedXu,
      unlockedXu: Math.min(vault.totalLockedXu, vault.unlockedXu + QUESTION_BONUS_XU),
      completedKeys: [...vault.completedKeys, key],
    };
    setVault(nextVault);
    saveVault(nextVault);
    showToast(`+1 KC (10 Vàng = 1.000 Xu) đã được mở khóa từ Câu ${qNum}!`);
  };

  /** Xuất ảnh thẻ thành tích PNG (HTML5 Canvas) để học sinh gửi khoe Phụ huynh qua Zalo. */
  const handleExportParentCard = () => {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Nền gradient xanh Điểm 10+
    const grad = ctx.createLinearGradient(0, 0, 1080, 600);
    grad.addColorStop(0, "#004d95");
    grad.addColorStop(0.55, "#0072bc");
    grad.addColorStop(1, "#0ea5e9");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 600);

    // Khung thẻ trắng bên trong
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(42, 42, 996, 516, 26);
    ctx.fill();

    // Header badge
    ctx.fillStyle = "#0072bc";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("ĐIỂM 10+ ONLINE • THẺ THÀNH TÍCH HỌC TẬP", 84, 105);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(post.headerBrand || "THẦY HUY DOMINGO", 740, 105);

    // Đường kẻ mảnh
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(84, 128);
    ctx.lineTo(996, 128);
    ctx.stroke();

    // Tiêu đề đề thi
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 30px sans-serif";
    const shortTitle =
      post.title.length > 56 ? `${post.title.slice(0, 54)}...` : post.title;
    ctx.fillText(shortTitle, 84, 185);

    ctx.fillStyle = "#475569";
    ctx.font = "20px sans-serif";
    ctx.fillText(
      `Môn: ${post.subject} • Lớp ${post.grades.join(", ")} • Ngày cập nhật: ${formatDateVi(new Date().toISOString())}`,
      84,
      225
    );

    // 3 ô chỉ số
    const completedInPost = post.questions.filter((q) =>
      vault.completedKeys.includes(`${post.slug}#q${q.number}`)
    ).length;

    const boxes = [
      {
        label: "RƯƠNG THƯỞNG ĐÃ MỞ",
        value: formatD10Wallet(vault.unlockedXu),
        bg: "#fef3c7",
        color: "#b45309",
      },
      {
        label: "CHUỖI DAILY STREAK",
        value: `${streakDays} ngày`,
        bg: "#fee2e2",
        color: "#b91c1c",
      },
      {
        label: "TIẾN ĐỘ ĐỀ NÀY",
        value: `${completedInPost}/${post.questions.length} câu`,
        bg: "#dcfce7",
        color: "#15803d",
      },
    ];

    boxes.forEach((b, idx) => {
      const bx = 84 + idx * 312;
      ctx.fillStyle = b.bg;
      ctx.beginPath();
      ctx.roundRect(bx, 265, 288, 155, 18);
      ctx.fill();

      ctx.fillStyle = "#475569";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(b.label, bx + 22, 312);

      ctx.fillStyle = b.color;
      ctx.font = "bold 36px sans-serif";
      ctx.fillText(b.value, bx + 22, 375);
    });

    // Footer lời nhắn Phụ huynh
    ctx.fillStyle = "#334155";
    ctx.font = "italic 20px sans-serif";
    ctx.fillText(
      "Chúc mừng con đã duy trì thói quen tự luyện mỗi ngày cùng Điểm 10+ Online!",
      84,
      478
    );
    ctx.fillStyle = "#64748b";
    ctx.font = "18px sans-serif";
    ctx.fillText("lms.d10hub.io.vn • Hệ sinh thái Học tập & Khảo thí Số", 84, 518);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `the-thanh-tich-d10-${post.slug.slice(0, 24)}.png`;
    a.click();
    showToast("Đã tải Thẻ thành tích PNG để gửi Ba/Mẹ qua Zalo!");
  };

  const completedInThisPost = post.questions.filter((q) =>
    vault.completedKeys.includes(`${post.slug}#q${q.number}`)
  ).length;
  const vaultPct = Math.min(
    100,
    Math.round((vault.unlockedXu / Math.max(1, vault.totalLockedXu)) * 100)
  );
  const walletBreakdown = splitXuToWallet(vault.unlockedXu);

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 print:bg-white print:pb-0">
      {/* Stylesheet chuẩn trình bày SGK Kết nối tri thức & bản in PDF 14pt */}
      <style jsx global>{`
        .kntt-solution h4 {
          margin-top: 1rem;
          margin-bottom: 0.35rem;
          font-size: 16px;
          font-weight: 800;
          color: #004d95;
          line-height: 1.5;
        }
        .kntt-solution h4:first-child {
          margin-top: 0.25rem;
        }
        .kntt-solution h4 .katex,
        .kntt-solution strong .katex {
          font-weight: 700;
        }
        .kntt-solution p {
          margin-top: 0.35rem;
          margin-bottom: 0.35rem;
        }
        .kntt-solution ul {
          margin-top: 0.35rem;
          margin-bottom: 0.45rem;
          padding-left: 1.35rem;
          list-style-type: disc;
        }
        .kntt-solution li {
          margin-top: 0.25rem;
          margin-bottom: 0.25rem;
        }
        .kntt-solution .katex-display {
          text-align: left !important;
          margin: 0.55rem 0 0.65rem 0 !important;
          padding: 0.25rem 0 0.35rem 1rem;
          max-width: 100%;
          overflow-x: auto;
          overflow-y: hidden;
          -webkit-overflow-scrolling: touch;
        }
        .kntt-solution .katex-display > .katex {
          display: inline-block !important;
          text-align: left !important;
          white-space: nowrap !important;
        }
        .kntt-solution .katex-display > .katex > .katex-html {
          white-space: nowrap !important;
        }
        @media (max-width: 640px) {
          .kntt-solution .katex-display {
            padding-left: 0.25rem;
            font-size: 0.92em;
          }
        }
        @media print {
          header,
          footer,
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            font-size: 14pt !important;
            line-height: 1.65 !important;
            color: #000000 !important;
          }
          .print-article {
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
          }
          .print-article p,
          .print-article li {
            font-size: 14pt !important;
          }
        }
      `}</style>

      {toastMsg && (
        <div className="no-print fixed bottom-5 right-5 z-[9600] rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Thanh Breadcrumb báo điện tử */}
      <div className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/" className="hover:text-[#0072bc]">
              Trang chủ
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/tong-quan" className="hover:text-[#0072bc]">
              Kho đề &amp; Tin tức
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/tri-thuc" className="hover:text-[#0072bc]">
              Kho Tri Thức
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-[#004d95]">{post.category}</span>
          </div>
          <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#004d95]">
            {post.headerBrand}
          </span>
        </div>
      </div>

      {/* Bố cục 2 cột chuẩn Báo điện tử + LMS */}
      <div className="mx-auto mt-6 grid max-w-[1180px] grid-cols-1 gap-7 px-4 lg:grid-cols-[minmax(0,780px)_300px] lg:justify-between">
        {/* CỘT TRÁI: NỘI DUNG BÀI BÁO & LỜI GIẢI CHI TIẾT */}
        <article className="print-article rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-8">
          {/* Meta dòng đầu */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-[#004d95]">
                {post.subject} • Lớp {post.grades.join(", ")}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateVi(post.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <User className="h-3.5 w-3.5 text-[#0072bc]" />
                {post.author}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="no-print inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#0072bc] hover:text-[#0072bc] cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Chia sẻ Zalo</span>
                </>
              )}
            </button>
          </div>

          {/* Tiêu đề H1 & Sapo in đậm */}
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {post.title}
          </h1>

          <p className="mt-4 border-l-4 border-[#004d95] bg-slate-50 py-3 pl-4 pr-3 text-[16px] font-semibold leading-[1.7] text-slate-800">
            {post.sapo}
          </p>

          {/* Badges thông tin nhanh */}
          <div className="mt-4 flex flex-wrap gap-2">
            {post.durationMinutes && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-800">
                <Clock className="h-3.5 w-3.5" />
                {post.durationMinutes} phút
              </span>
            )}
            {post.badges.map((badge) => (
              <span
                key={badge}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                {badge}
              </span>
            ))}
          </div>

          {/* Thanh hành động nhanh (Quick Action Bar) */}
          <div className="no-print mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <a
              href="#de-bai"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#0072bc] hover:text-[#0072bc]"
            >
              <FileText className="h-3.5 w-3.5" />
              Xem đề bài
            </a>
            <a
              href="#loi-giai"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#004d95] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#003b73]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Lời giải chi tiết
            </a>
            {hasStaticPdf && post.pdfUrl ? (
              <a
                href={post.pdfUrl}
                download
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                Tải PDF bản in (14pt)
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStudyMode("editorial");
                  setTimeout(() => window.print(), 120);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                In / Lưu PDF (14pt)
              </button>
            )}
            <button
              type="button"
              onClick={() => setCalcOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f59e0b] px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <Calculator className="h-3.5 w-3.5" />
              Mở huy-990 PRO
            </button>
          </div>

          {/* PHẦN 1: ĐỀ BÀI CHÍNH THỨC */}
          <section id="de-bai" className="mt-8 scroll-mt-24">
            <h2 className="flex items-center gap-2 border-b-2 border-[#004d95] pb-2 text-xl font-extrabold text-[#004d95]">
              <FileText className="h-5 w-5" />
              <span>Phần 1. Đề bài chính thức</span>
            </h2>

            {availableImages.length > 0 && (
              <div className="mt-4 space-y-5">
                {availableImages.map((img, i) => (
                  <figure
                    key={img.src}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxImg(img)}
                      className="group relative block w-full cursor-zoom-in"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.src}
                        alt={img.caption}
                        className="w-full object-contain"
                      />
                      <span className="no-print absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold text-white opacity-90 group-hover:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5" />
                        Phóng to ảnh {i + 1}
                      </span>
                    </button>
                    <figcaption className="px-4 py-2.5 text-center text-xs italic text-slate-600">
                      {img.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {/* Bảng tóm tắt đề bằng KaTeX để học sinh đọc sắc nét trên mọi màn hình & bản in */}
            {post.questions.length > 0 && (
              <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5">
                {post.questions.map((q) => (
                  <div
                    key={`prompt-${q.number}`}
                    className="border-b border-slate-200/80 pb-3 last:border-b-0 last:pb-0"
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded bg-[#004d95] px-2 py-0.5 text-xs font-bold text-white">
                        Câu {q.number}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        ({q.points})
                      </span>
                    </div>
                    <MathText
                      text={q.prompt.replace(/\n/g, "  \n")}
                      className="text-[16px] leading-[1.75] text-slate-800"
                    />
                    {q.svgDiagram && (
                      <ExamDiagram
                        diagramId={q.svgDiagram}
                        caption={q.diagramCaption}
                        variant="prompt"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PHẦN 2: HƯỚNG DẪN GIẢI CHI TIẾT */}
          <section id="loi-giai" className="mt-10 scroll-mt-24">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#004d95] pb-2">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#004d95]">
                <BookOpen className="h-5 w-5" />
                <span>Phần 2. Hướng dẫn giải chi tiết</span>
              </h2>

              {/* Công tắc chuyển chế độ Đọc liền mạch / Tự luyện */}
              {post.questions.length > 0 && (
                <div className="no-print inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setStudyMode("editorial")}
                    className={
                      "rounded-md px-3 py-1 transition cursor-pointer " +
                      (studyMode === "editorial"
                        ? "bg-white text-[#004d95] shadow-2xs"
                        : "text-slate-600 hover:text-slate-900")
                    }
                  >
                    Đọc liền mạch
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudyMode("practice")}
                    className={
                      "rounded-md px-3 py-1 transition cursor-pointer " +
                      (studyMode === "practice"
                        ? "bg-[#f59e0b] text-slate-950 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900")
                    }
                  >
                    Chế độ Tự luyện
                  </button>
                </div>
              )}
            </div>

            {/* Thanh đồng hồ đếm ngược 90 phút khi bật Chế độ Tự luyện */}
            {studyMode === "practice" && post.questions.length > 0 && (
              <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-amber-600" />
                  <div>
                    <div className="text-xs font-bold text-amber-900">
                      Đồng hồ tự luyện ({post.durationMinutes ?? 90} phút)
                    </div>
                    <div className="font-mono text-xl font-extrabold text-amber-700">
                      {formatTimer(secondsLeft)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#004d95] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#003b73] cursor-pointer"
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Tạm dừng
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Bắt đầu làm bài
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft(defaultSeconds);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                  </button>
                </div>
              </div>
            )}

            {/* Pha 1 (Đăng nóng): Nếu chưa có mảng questions -> nhúng PDF trực tiếp */}
            {post.questions.length === 0 ? (
              hasStaticPdf && post.pdfUrl ? (
                <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                  <iframe
                    src={post.pdfUrl}
                    title={`PDF lời giải ${post.title}`}
                    className="h-[780px] w-full"
                  />
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                  Lời giải chi tiết đang được cập nhật. Bạn có thể bấm{" "}
                  <Link
                    href={`/ichat?q=${encodeURIComponent(`Hướng dẫn giải ${post.title}`)}`}
                    className="font-bold text-[#0072bc] underline"
                  >
                    Hỏi Gia sư AI iChat
                  </Link>{" "}
                  để được hỗ trợ ngay!
                </div>
              )
            ) : (
              /* Pha 2 (Chuẩn SEO & Tương tác): Render từng câu bằng KaTeX */
              <div className="mt-5 space-y-6">
                {post.questions.map((q) => {
                  const isCompleted = vault.completedKeys.includes(
                    `${post.slug}#q${q.number}`
                  );
                  const hintVisible = Boolean(openHints[q.number]);
                  const solVisible =
                    studyMode === "editorial" || Boolean(openSolutions[q.number]);

                  return (
                    <div
                      key={q.number}
                      id={`cau-${q.number}`}
                      className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#004d95] px-2.5 py-1 text-xs font-extrabold text-white">
                            Câu {q.number}
                          </span>
                          <span className="text-xs font-bold text-slate-500">
                            ({q.points})
                          </span>
                          {isCompleted && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Đã tự luyện (+1 KC)
                            </span>
                          )}
                        </div>

                        <div className="no-print flex items-center gap-1.5">
                          <Link
                            href={`/ichat?q=${encodeURIComponent(
                              `Giảng lại dễ hiểu Câu ${q.number} (${post.title}): ${q.prompt}`
                            )}`}
                            className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#004d95] hover:bg-sky-100"
                          >
                            <MessageSquare className="h-3 w-3" />
                            Hỏi iChat câu này
                          </Link>
                        </div>
                      </div>

                      {/* Đề câu hỏi */}
                      <div className="mt-3">
                        <MathText
                          text={q.prompt.replace(/\n/g, "  \n")}
                          className="text-[16px] font-medium leading-[1.75] text-slate-900"
                        />
                      </div>

                      {/* Nút Gợi ý & Mở lời giải ở Chế độ Tự luyện */}
                      {studyMode === "practice" && (
                        <div className="no-print mt-3 flex flex-wrap items-center gap-2">
                          {q.hint && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenHints((prev) => ({
                                  ...prev,
                                  [q.number]: !prev[q.number],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                            >
                              <Lightbulb className="h-3.5 w-3.5" />
                              {hintVisible ? "Ẩn gợi ý" : "Xem gợi ý"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSolutions((prev) => ({
                                ...prev,
                                [q.number]: !prev[q.number],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#004d95] hover:bg-blue-100 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {solVisible ? "Ẩn lời giải" : "Xem lời giải chi tiết"}
                            {solVisible ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}

                      {/* Hộp Gợi ý */}
                      {q.hint && (studyMode === "editorial" || hintVisible) && (
                        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-950">
                          <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-700">
                            <Lightbulb className="h-3.5 w-3.5" />
                            Gợi ý hướng giải
                          </div>
                          <MathText
                            text={q.hint}
                            className="text-[15px] leading-relaxed"
                          />
                        </div>
                      )}

                      {/* Khối Lời giải chi tiết */}
                      {solVisible && (
                        <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                          <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                            Lời giải chi tiết (Chuẩn SGK Kết nối tri thức)
                          </div>
                          {q.svgDiagram && (
                            <ExamDiagram
                              diagramId={q.svgDiagram}
                              caption={q.diagramCaption}
                              variant="solution"
                            />
                          )}
                          <div className="kntt-solution space-y-1.5">
                            {q.solution.map((step, sIdx) => (
                              <MathText
                                key={sIdx}
                                text={step}
                                className="text-[16px] leading-[1.8] text-slate-800"
                              />
                            ))}
                          </div>
                          <div className="no-print mt-3 flex justify-end border-t border-emerald-200/60 pt-2.5">
                            <button
                              type="button"
                              onClick={() => handleCompleteQuestion(q.number)}
                              className={
                                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer " +
                                (isCompleted
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-[#f59e0b] text-slate-950 hover:bg-amber-400")
                              }
                            >
                              <Shield className="h-3.5 w-3.5" />
                              {isCompleted
                                ? "Đã nhận +1 KC (10 Vàng)"
                                : "Đánh dấu đã hiểu (+1 KC = 10 Vàng)"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Chữ ký tác giả căn phải */}
          <div className="mt-8 flex items-center justify-end border-t border-slate-100 pt-4">
            <div className="text-right">
              <div className="text-sm font-extrabold text-[#004d95]">
                {post.author}
              </div>
              <div className="text-xs text-slate-500">
                Hệ sinh thái Học tập &amp; Khảo thí Số Điểm 10⁺ Online
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="no-print mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Từ khóa:</span>
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/tong-quan?q=${encodeURIComponent(tag)}`}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#004d95]"
              >
                #{tag}
              </Link>
            ))}
          </div>

          {/* Hộp CTA cuối bài */}
          <div className="no-print mt-6 rounded-2xl bg-gradient-to-r from-[#004d95] to-[#0072bc] p-5 text-white">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-base font-extrabold">
                  Chưa hiểu bước giải nào trong đề này?
                </h3>
                <p className="mt-1 text-xs text-sky-100">
                  Hỏi ngay Gia sư AI iChat 24/7 hoặc kết nối trực tiếp nhóm học tập Thầy Huy Domingo.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/ichat?q=${encodeURIComponent(`Hỗ trợ giải thích ${post.title}`)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  <MessageSquare className="h-4 w-4" />
                  Hỏi Gia sư AI iChat
                </Link>
                <a
                  href="tel:0933398787"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  Liên hệ Zalo / Hotline
                </a>
              </div>
            </div>
          </div>

          {/* Bài viết liên quan */}
          {related.length > 0 && (
            <section className="no-print mt-8 border-t border-slate-200 pt-6">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">
                Đề thi &amp; Bài viết liên quan
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {related.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/bai-viet/${item.slug}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 hover:border-[#0072bc] hover:bg-white transition"
                  >
                    <div className="text-[11px] font-bold text-[#0072bc]">
                      {item.category} • {formatDateVi(item.publishedAt)}
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900 line-clamp-2">
                      {item.title}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* CỘT PHẢI: SIDEBAR BÁM DÍNH (Mục lục + Quân Huy D10 + Công cụ nhanh) */}
        <aside className="no-print space-y-5 lg:sticky lg:top-24 lg:self-start">
          {/* 1. Rương thưởng 5 bậc CP – KC – Vàng – Bạc – Xu */}
          <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Award className="h-4 w-4 text-amber-600" />
                Rương thưởng CP • KC
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                <Flame className="h-3 w-3" />
                {streakDays} ngày
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="text-xl font-black text-[#004d95]">
                {formatD10Wallet(vault.unlockedXu)}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                / {formatD10Wallet(vault.totalLockedXu)}
              </span>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                style={{ width: `${vaultPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#0072bc] transition-all"
              />
            </div>

            {/* Thanh phân rã 5 bậc CP – KC – Vàng – Bạc – Xu */}
            <div className="mt-2.5 grid grid-cols-5 gap-1">
              {D10_CURRENCY_TIERS.map((tier) => (
                <div
                  key={tier.key}
                  className={
                    "rounded-md border px-1 py-1 text-center " + tier.badgeClass
                  }
                  title={`1 ${tier.fullLabel} = ${tier.xuValue.toLocaleString("vi-VN")} Xu`}
                >
                  <div className="text-[11px] font-black leading-none">
                    {walletBreakdown[tier.key]}
                  </div>
                  <div className="mt-0.5 text-[9px] font-bold leading-none">
                    {tier.shortLabel}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              Hoàn thành mỗi câu tự luyện mở khóa <strong>+1 KC (10 Vàng)</strong> ({completedInThisPost}/{post.questions.length} câu đề này).
            </p>
            <p className="mt-1 rounded bg-white/80 px-2 py-1 text-[10px] font-semibold text-slate-500 border border-slate-200/70">
              Quy đổi: {D10_CURRENCY_RATE_TEXT}
            </p>

            <button
              type="button"
              onClick={handleExportParentCard}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#004d95] px-3 py-2 text-xs font-bold text-white hover:bg-[#003b73] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Xuất thẻ thành tích cho Phụ huynh
            </button>
          </div>

          {/* 2. Mục lục nhanh (Table of Contents) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Mục lục bài viết
            </h3>
            <nav className="mt-2.5 space-y-1.5 text-xs">
              <a
                href="#de-bai"
                className="block rounded px-2 py-1 font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#004d95]"
              >
                1. Đề bài chính thức
              </a>
              <a
                href="#loi-giai"
                className="block rounded px-2 py-1 font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#004d95]"
              >
                2. Hướng dẫn giải chi tiết
              </a>
              {post.questions.map((q) => (
                <a
                  key={q.number}
                  href={`#cau-${q.number}`}
                  className="block rounded py-1 pl-5 pr-2 text-slate-600 hover:bg-slate-100 hover:text-[#004d95]"
                >
                  • Câu {q.number} ({q.points})
                </a>
              ))}
            </nav>
          </div>

          {/* 3. Công cụ học tập nhanh */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Công cụ hỗ trợ ngay
            </h3>
            <button
              type="button"
              onClick={() => setCalcOpen(true)}
              className="flex w-full items-center justify-between rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-bold text-[#004d95] hover:bg-sky-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Máy tính huy-990 PRO
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <Link
              href={`/ichat?q=${encodeURIComponent(`Hỏi bài từ ${post.title}`)}`}
              className="flex w-full items-center justify-between rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Hỏi Gia sư AI iChat
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Copy className="h-4 w-4" />
                Sao chép link bài viết
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 4. Đề thi mới nhất */}
          {latest.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Đề thi mới nhất
                </h3>
                <Link
                  href="/tong-quan"
                  className="text-[11px] font-bold text-[#0072bc] hover:underline"
                >
                  Xem tất cả
                </Link>
              </div>
              <ul className="mt-2.5 divide-y divide-slate-100">
                {latest.map((item) => (
                  <li key={item.slug} className="py-2 first:pt-0 last:pb-0">
                    <Link
                      href={`/bai-viet/${item.slug}`}
                      className={
                        "block text-xs font-semibold leading-snug hover:text-[#0072bc] " +
                        (item.slug === post.slug
                          ? "text-[#004d95] font-bold"
                          : "text-slate-700")
                      }
                    >
                      {item.title}
                    </Link>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {item.category} • {formatDateVi(item.publishedAt)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Ngăn kéo trượt Máy tính huy-990 PRO (Lazy mount khi bấm mở) */}
      {calcOpen && (
        <div className="no-print fixed inset-0 z-[9400] flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#004d95] px-4 py-2.5 text-white">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Calculator className="h-4 w-4 text-amber-300" />
                <span>Máy tính huy-990 PRO</span>
              </div>
              <button
                type="button"
                onClick={() => setCalcOpen(false)}
                className="rounded p-1 hover:bg-white/15 cursor-pointer"
                title="Đóng máy tính"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              src="/calculator?embed=1"
              title="Máy tính huy-990 PRO"
              className="flex-1 w-full border-0"
            />
          </div>
        </div>
      )}

      {/* Lightbox phóng to ảnh đề gốc */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="no-print fixed inset-0 z-[9500] flex items-center justify-center bg-black/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] max-w-4xl overflow-auto rounded-xl bg-white p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              className="absolute right-3 top-3 rounded-full bg-slate-900/80 p-1.5 text-white hover:bg-slate-900 cursor-pointer"
              title="Đóng ảnh"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImg.src}
              alt={lightboxImg.caption}
              className="max-h-[82vh] w-auto object-contain"
            />
            <p className="mt-2 text-center text-xs italic text-slate-600">
              {lightboxImg.caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
