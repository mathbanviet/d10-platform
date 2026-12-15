import React from "react";
import Link from "next/link";
import {
  Atom,
  BookOpen,
  Calculator,
  Dna,
  FlaskConical,
  Globe,
  Laptop,
  Microscope,
  ArrowRight,
  Zap,
} from "lucide-react";
import PageBanner from "../../components/PageBanner";

type SubjectIconKey =
  | "math"
  | "literature"
  | "english"
  | "cs"
  | "science"
  | "physics"
  | "chemistry"
  | "biology";

interface SubjectCard {
  slug: string;
  name: string;
  desc: string;
  iconKey: SubjectIconKey;
  badge?: "HOT" | "NEW";
}

interface CourseLevelGroup {
  id: string;
  title: string;
  subtitle: string;
  accentBar: string;
  cardGradient: string;
  subjects: SubjectCard[];
}

function SubjectIcon({ iconKey, className }: { iconKey: SubjectIconKey; className?: string }) {
  switch (iconKey) {
    case "math":
      return <Calculator className={className} />;
    case "literature":
      return <BookOpen className={className} />;
    case "english":
      return <Globe className={className} />;
    case "cs":
      return <Laptop className={className} />;
    case "science":
      return <Microscope className={className} />;
    case "physics":
      return <Zap className={className} />;
    case "chemistry":
      return <FlaskConical className={className} />;
    case "biology":
      return <Dna className={className} />;
    default:
      return <Atom className={className} />;
  }
}

const CATEGORIES: CourseLevelGroup[] = [
  {
    id: "cap-3",
    title: "Trung học phổ thông (Lớp 10 – 12)",
    subtitle: "Lộ trình bám sát SGK Kết Nối Tri Thức, ôn thi Tốt nghiệp THPT & Đánh giá năng lực (HSA/TSA).",
    accentBar: "bg-[#0072bc]",
    cardGradient: "from-[#005896] via-[#0072bc] to-[#0284c7]",
    subjects: [
      { slug: "toan", name: "Toán học THPT", desc: "Đạo hàm, Tích phân, Oxyz & Luyện đề THPT", iconKey: "math", badge: "HOT" },
      { slug: "ngu-van", name: "Ngữ Văn THPT", desc: "Đọc hiểu, Nghị luận văn học & Nghị luận xã hội", iconKey: "literature" },
      { slug: "tieng-anh", name: "Tiếng Anh Global Success", desc: "Ngữ pháp, từ vựng & luyện đề chuẩn định dạng mới", iconKey: "english", badge: "HOT" },
      { slug: "vat-ly", name: "Vật lý THPT", desc: "Dao động, Sóng, Điện học & Vật lí nhiệt", iconKey: "physics" },
      { slug: "hoa-hoc", name: "Hóa học IUPAC", desc: "Danh pháp mới GDPT 2018 & Bảo toàn mol", iconKey: "chemistry", badge: "NEW" },
      { slug: "sinh-hoc", name: "Sinh học THPT", desc: "Di truyền học, Tiến hóa & Sinh thái học", iconKey: "biology" },
      { slug: "tin-hoc", name: "Tin học THPT", desc: "Lập trình Python, SQL, Mạng & Thiết kế web", iconKey: "cs", badge: "NEW" },
    ],
  },
  {
    id: "cap-2",
    title: "Trung học cơ sở (Lớp 6 – 9)",
    subtitle: "Chắc gốc từ lớp 6–8 và bứt phá điểm 9–10 kỳ thi tuyển sinh vào lớp 10 công lập / chuyên.",
    accentBar: "bg-emerald-600",
    cardGradient: "from-[#0f766e] via-[#0d9488] to-[#0284c7]",
    subjects: [
      { slug: "toan", name: "Toán học THCS", desc: "Số học, Đa thức, Phương trình, Viète & Hình học", iconKey: "math", badge: "HOT" },
      { slug: "ngu-van", name: "Ngữ Văn THCS", desc: "Phân tích văn bản & kỹ năng viết đoạn, viết bài", iconKey: "literature" },
      { slug: "tieng-anh", name: "Tiếng Anh THCS", desc: "Chuẩn bộ sách Global Success Lớp 6–9", iconKey: "english" },
      { slug: "khoa-hoc-tu-nhien", name: "Khoa học Tự nhiên", desc: "Tích hợp Vật lí – Hóa học – Sinh học GDPT 2018", iconKey: "science", badge: "NEW" },
      { slug: "tin-hoc", name: "Tin học THCS", desc: "Excel, Scratch, Tư duy thuật toán & Tin học văn phòng", iconKey: "cs" },
    ],
  },
  {
    id: "tieu-hoc",
    title: "Tiểu học (Lớp 1 – 5)",
    subtitle: "Xây nền tảng tư duy Toán – Tiếng Việt – Tiếng Anh nhẹ nhàng, trực quan và hứng thú.",
    accentBar: "bg-amber-500",
    cardGradient: "from-[#0369a1] via-[#0284c7] to-[#0891b2]",
    subjects: [
      { slug: "toan", name: "Toán Tiểu học", desc: "Số học cơ bản, giải toán có lời văn & tư duy", iconKey: "math" },
      { slug: "tieng-viet", name: "Tiếng Việt", desc: "Đọc hiểu, luyện từ và câu, tập làm văn", iconKey: "literature" },
      { slug: "tieng-anh", name: "Tiếng Anh Tiểu học", desc: "Phát âm chuẩn, từ vựng theo chủ đề gần gũi", iconKey: "english" },
      { slug: "tin-hoc", name: "Tin học & Scratch", desc: "Làm quen máy tính và lập trình kéo thả Scratch", iconKey: "cs", badge: "NEW" },
    ],
  },
];

export default function CoursesPage() {
  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      <PageBanner
        eyebrow="Hệ thống đào tạo chuẩn GDPT 2018"
        title="Danh mục Khóa học Điểm 10⁺ Online"
        description="Lộ trình học tập cá nhân hóa bám sát SGK Kết Nối Tri Thức từ Tiểu học đến THPT Quốc Gia, tích hợp Phòng luyện, Kho Tri Thức CAS và Gia sư AI iChat."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Khóa học" },
        ]}
        actions={
          <>
            <Link
              href="/tri-thuc"
              className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm px-4 py-2.5 transition"
            >
              Mở Kho Tri Thức KNTT
            </Link>
            <Link
              href="/practice"
              className="rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
            >
              Vào Phòng luyện
            </Link>
          </>
        }
      />

      <div className="max-w-[1350px] mx-auto px-4 pt-8 space-y-10">
        {CATEGORIES.map((category) => (
          <section key={category.id} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center gap-3">
                  <span className={`w-1 h-6 rounded-full ${category.accentBar}`} />
                  <span>{category.title}</span>
                </h2>
                <p className="text-xs md:text-sm text-slate-500 mt-1 ml-4">
                  {category.subtitle}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500 ml-4 sm:ml-0">
                {category.subjects.length} môn học
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {category.subjects.map((subject) => (
                <Link
                  key={`${category.id}-${subject.slug}`}
                  href={`/courses/${category.id}/${subject.slug}`}
                  className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <div
                    className={`h-28 bg-gradient-to-br ${category.cardGradient} p-4 text-white flex flex-col justify-between relative overflow-hidden`}
                  >
                    <div className="flex items-center justify-between">
                      {subject.badge ? (
                        <span
                          className={
                            "px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-xs " +
                            (subject.badge === "HOT"
                              ? "bg-[#e11d48] text-white"
                              : "bg-sky-300 text-slate-950")
                          }
                        >
                          {subject.badge}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-sky-100 uppercase tracking-wider">
                          Chuẩn KNTT
                        </span>
                      )}
                      <span className="bg-white/95 text-[#005896] text-[10px] font-extrabold px-2 py-0.5 rounded-xs">
                        D10+ LMS
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      <h3 className="text-base font-extrabold leading-tight">
                        {subject.name}
                      </h3>
                      <SubjectIcon
                        iconKey={subject.iconKey}
                        className="w-8 h-8 text-white/30 shrink-0"
                      />
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {subject.desc}
                    </p>
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0072bc]">
                      <span>Xem lộ trình chi tiết</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
