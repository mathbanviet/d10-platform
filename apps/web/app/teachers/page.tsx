/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { BookOpen, ChevronDown, Filter, Users } from "lucide-react";
import PageBanner from "../../components/PageBanner";

interface TeacherItem {
  slug: string;
  name: string;
  role: string;
  image: string;
  slogan: string;
  stats: {
    courses: string;
    students: string;
  };
  subjects: string[];
  filterSubject: string[];
  filterGrade: string[];
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [selectedGrade, setSelectedGrade] = useState("all");

  useEffect(() => {
    const sheetUrl =
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vSjdYHhNTm00PIA9BEBwTUu9ZinkRQ-VfdaPm3qDvXpqGYkhPMX_4dz3vkvXB38a4sDL_Ezm_zZ2tcp/pub?output=tsv";

    fetch(sheetUrl)
      .then((res) => res.text())
      .then((text) => {
        const lines = text.split("\n");
        const data: TeacherItem[] = [];
        const dataLines = lines.slice(1);

        for (const line of dataLines) {
          if (!line || typeof line !== "string" || line.trim() === "") continue;
          const cols = line.split("\t");
          data.push({
            slug: cols[0] ? cols[0].trim() : "",
            name: cols[1] ? cols[1].trim() : "Giáo viên",
            role: cols[2] ? cols[2].trim() : "Đang cập nhật",
            image: cols[3] ? cols[3].trim() : "https://via.placeholder.com/512",
            slogan: cols[4] ? cols[4].trim() : "",
            stats: {
              courses: cols[5] ? cols[5].trim() : "0",
              students: cols[6] ? cols[6].trim() : "0",
            },
            subjects: cols[7] ? cols[7].split(",").map((s) => s.trim()).filter(Boolean) : [],
            filterSubject: cols[8] ? cols[8].split(",").map((s) => s.trim()).filter(Boolean) : [],
            filterGrade: cols[9] ? cols[9].split(",").map((s) => s.trim()).filter(Boolean) : [],
          });
        }
        setTeachers(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Lỗi khi tải:", err);
        setLoading(false);
      });
  }, []);

  const filteredTeachers = teachers.filter((teacher) => {
    const matchSubject =
      selectedSubject === "all" || teacher.filterSubject.includes(selectedSubject);
    const matchGrade =
      selectedGrade === "all" || teacher.filterGrade.includes(selectedGrade);
    return matchSubject && matchGrade;
  });

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-20">
      <PageBanner
        eyebrow="Đội ngũ chuyên môn Điểm 10+"
        title="Đội ngũ Giáo viên Điểm 10⁺ Online"
        description="Hội tụ những người thầy tận tâm, giàu kinh nghiệm luyện thi THCS – THPT, đồng hành cùng học sinh trên hành trình bứt phá điểm số."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Giáo viên" },
        ]}
        actions={
          <Link
            href="/live-class"
            className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm px-4 py-2.5 transition"
          >
            Tham gia Lớp Live
          </Link>
        }
      />

      <div className="max-w-[1350px] mx-auto px-4 pt-6">
        {/* Thanh lọc chuẩn sạch */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase">
              <Filter className="w-4 h-4 text-[#0072bc]" />
              <span>Lọc giáo viên:</span>
            </span>

            <div className="relative">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="appearance-none bg-slate-50 border border-slate-200 hover:border-[#0072bc] text-slate-800 text-xs md:text-sm font-semibold py-2 pl-3.5 pr-9 rounded-lg focus:outline-none focus:border-[#0072bc] cursor-pointer"
              >
                <option value="all">Tất cả môn học</option>
                <option value="toan">Toán học</option>
                <option value="van">Ngữ văn</option>
                <option value="anh">Tiếng Anh</option>
                <option value="hoa">Hóa học</option>
                <option value="ly">Vật lý</option>
                <option value="khtn">Khoa học Tự nhiên</option>
                <option value="tin">Tin học</option>
              </select>
              <ChevronDown className="pointer-events-none w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="relative">
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="appearance-none bg-slate-50 border border-slate-200 hover:border-[#0072bc] text-slate-800 text-xs md:text-sm font-semibold py-2 pl-3.5 pr-9 rounded-lg focus:outline-none focus:border-[#0072bc] cursor-pointer"
              >
                <option value="all">Tất cả cấp học</option>
                <option value="thcs">Khối THCS</option>
                <option value="thpt">Khối THPT</option>
              </select>
              <ChevronDown className="pointer-events-none w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <span className="text-xs text-slate-500">
            Hiển thị <strong className="text-slate-800">{filteredTeachers.length}</strong> giáo viên
          </span>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 py-16 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0072bc] mx-auto mb-3" />
            <p className="text-sm text-slate-600 font-medium">
              Đang tải danh sách đội ngũ giáo viên...
            </p>
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 py-14 text-center text-sm text-slate-500">
            Không tìm thấy giáo viên phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredTeachers.map((teacher, idx) => (
              <div
                key={teacher.slug || idx}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col"
              >
                <div className="h-60 bg-slate-100 overflow-hidden relative">
                  <img
                    src={teacher.image || "https://via.placeholder.com/512"}
                    alt={teacher.name || "Ảnh giáo viên"}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors">
                    {teacher.name}
                  </h3>
                  <p
                    className="text-[#0072bc] font-medium text-xs mt-0.5 mb-3 line-clamp-1"
                    title={teacher.role}
                  >
                    {teacher.role}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {teacher.subjects.map((sub, i) => (
                      <span
                        key={i}
                        className="bg-sky-50 text-[#005896] text-[11px] font-semibold px-2 py-0.5 rounded border border-sky-200/80"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>

                  <p className="text-slate-600 italic text-xs leading-relaxed mb-4 flex-1 line-clamp-3">
                    {teacher.slogan}
                  </p>

                  <div className="grid grid-cols-2 border-t border-slate-100 pt-3 mb-4 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#0072bc]" />
                      <span>
                        <strong className="text-slate-900">{teacher.stats.courses}</strong> khóa
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        <strong className="text-slate-900">{teacher.stats.students}</strong> HV
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/teachers/${teacher.slug || "#"}`}
                    className="block w-full text-center bg-[#0072bc] hover:bg-[#005896] text-white font-semibold text-xs py-2.5 rounded-lg transition-colors mt-auto"
                  >
                    Xem hồ sơ giáo viên
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
