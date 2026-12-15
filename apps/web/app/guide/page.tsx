import Link from "next/link";
import type { Metadata } from "next";
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  Gamepad2,
  LogIn,
  MessageSquare,
  Phone,
} from "lucide-react";
import PageBanner from "../../components/PageBanner";

export const metadata: Metadata = {
  title: "Hướng dẫn Đăng nhập & Học tập | Điểm 10⁺",
  description:
    "Hướng dẫn sử dụng trọn bộ hệ sinh thái Điểm 10+ Online: Đăng nhập nhanh, Kho Tri Thức KNTT + CAS, Phòng luyện, Phòng thi mã 6 số, iChat AI và Games D10hub.",
};

const GUIDE_STEPS = [
  {
    step: "01",
    icon: LogIn,
    title: "Đăng nhập siêu tốc không cần mật khẩu",
    bullets: [
      "Nhấp vào nút Đăng nhập ở góc phải phía trên màn hình.",
      "Không cần ghi nhớ mật khẩu phức tạp — hệ thống lưu hồ sơ 1 lần ngay trên thiết bị của bạn.",
      "Điền đúng Họ tên, SĐT Zalo và Khối lớp để đồng bộ đúng tọa độ chương trình SGK Kết Nối Tri Thức.",
    ],
  },
  {
    step: "02",
    icon: BookOpen,
    title: "Tra cứu Kho Tri Thức KNTT & Kiểm chứng CAS 0đ",
    bullets: [
      "Truy cập mục Kho Tri Thức để xem công thức trọng tâm, ví dụ giải từng bước và lỗi hay sai theo từng lớp (Lớp 6–12).",
      "Dùng hộp kiểm chứng CAS huy-990 PRO trực tiếp trên trang bài học để phân tích đa thức, khai triển, chia đa thức hoặc giải phương trình chính xác tuyệt đối.",
      "Làm Quiz tự chấm cuối mỗi bài học để cộng ngay +35 Xu và +45 Season Pass XP vào Ví chung.",
    ],
    cta: { label: "Mở Kho Tri Thức", href: "/tri-thuc" },
  },
  {
    step: "03",
    icon: ClipboardCheck,
    title: "Luyện đề & Vào Phòng thi mã 6 số",
    bullets: [
      "Vào Phòng luyện để rèn đề theo chương/bài, xem điểm thang 10 và nhận Xu thưởng theo số câu đúng.",
      "Với Phòng thi mã 6 số: Giáo viên có thể tạo đề trong 10 giây (từ ngân hàng KNTT hoặc dán văn bản kiểu Azota), gửi mã 6 số/link vào nhóm lớp và xuất bảng điểm Excel CSV kèm thống kê câu sai nhiều nhất.",
    ],
    cta: { label: "Mở Phòng thi 6 số", href: "/exam-room" },
  },
  {
    step: "04",
    icon: MessageSquare,
    title: "Hỏi đáp 24/7 cùng Gia sư AI iChat & Máy tính huy-990 PRO",
    bullets: [
      "Trong iChat, chọn đúng Môn học và Khối lớp để AI giải sát chương trình đang học, tự vẽ đồ thị 2D, hình học và kiểm chứng kết quả Toán bằng CAS.",
      "Mở Máy tính huy-990 PRO (24+ chế độ Toán–Lý–Hóa–Sinh) trực tiếp trên trình duyệt mà không cần cài đặt.",
    ],
    cta: { label: "Mở iChat AI", href: "/ichat" },
  },
  {
    step: "05",
    icon: Gamepad2,
    title: "Vòng lặp Học để cày Game với Games D10hub & Schooli OS",
    bullets: [
      "Mọi lượt làm bài đúng ở Phòng luyện, Daily Streak và Quiz đều tự động cộng Xu, Season Pass XP và hồi Tim vào 1 Ví chung của Games D10hub.",
      "Dùng Xu tích lũy để mở khóa trang phục, khung ảnh và thử sức ở 6 tựa game giải trí lành mạnh ngay trên Schooli OS (hoàn toàn không Pay-to-Win).",
    ],
    cta: { label: "Mở Games D10hub", href: "/schooli-os?app=d10-games" },
  },
];

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      <PageBanner
        eyebrow="Hỗ trợ học viên & Giáo viên"
        title="Hướng dẫn Đăng ký & Học tập trên Điểm 10⁺"
        description="Từng bước làm chủ toàn bộ hệ sinh thái học tập thông minh: Kho Tri Thức, Phòng thi mã 6 số, Máy tính huy-990 PRO, iChat AI và Schooli OS."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Hướng dẫn" },
        ]}
        actions={
          <Link
            href="/calculator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
          >
            <Calculator className="w-4 h-4" />
            <span>Mở huy-990 PRO</span>
          </Link>
        }
      />

      <div className="max-w-4xl mx-auto px-4 pt-8 space-y-5">
        {GUIDE_STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <section
              key={item.step}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 text-[#0072bc] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0072bc]">
                      Bước {item.step}
                    </span>
                    <h2 className="text-base md:text-lg font-bold text-slate-900">
                      {item.title}
                    </h2>
                  </div>
                </div>

                {item.cta && (
                  <Link
                    href={item.cta.href}
                    className="hidden sm:inline-flex items-center rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#005896] text-xs font-bold px-3 py-1.5 transition shrink-0"
                  >
                    {item.cta.label} &rarr;
                  </Link>
                )}
              </div>

              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 leading-relaxed">
                {item.bullets.map((b, idx) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>
            </section>
          );
        })}

        <div className="bg-white rounded-xl border border-sky-200 p-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              Cần giáo viên tư vấn lộ trình trực tiếp?
            </h3>
            <p className="text-xs md:text-sm text-slate-600">
              Đội ngũ tư vấn Điểm 10⁺ hỗ trợ xếp lộ trình học từ Lớp 6 đến Ôn thi Tốt nghiệp THPT &amp; ĐGNL.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href="tel:0933398787"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:border-[#0072bc] text-slate-800 font-semibold text-xs px-4 py-2.5 transition"
            >
              <Phone className="w-4 h-4 text-[#f59e0b]" />
              <span>0933 39 8787</span>
            </a>
            <a
              href="https://zalo.me/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs px-4 py-2.5 transition"
            >
              Chat Zalo Tư vấn
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
