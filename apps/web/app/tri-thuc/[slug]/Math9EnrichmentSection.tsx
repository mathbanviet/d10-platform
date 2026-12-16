"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  ShieldAlert,
} from "lucide-react";
import MathContent from "../../../components/MathContent";
import type { Math9TopicEnrichment } from "../../../lib/math9CatalogServer";
import { TEN_LOAI } from "../../../lib/schooli/tich-hop";

interface Math9EnrichmentSectionProps {
  enrichment: Math9TopicEnrichment;
}

export default function Math9EnrichmentSection({
  enrichment,
}: Math9EnrichmentSectionProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allQuestions = [
    ...enrichment.approvedQuestions,
    ...enrichment.sampleQuestions,
  ];

  return (
    <div className="space-y-6">
      {/* Khối 1: Dạng thi vào 10 & 57 Nút kiến thức Toán 9 */}
      <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0072bc] shrink-0" />
            <span>Dạng thi vào 10 &amp; Bản đồ nút kiến thức Toán 9</span>
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
            <span>Đang kiểm định (AI đề xuất)</span>
          </span>
        </div>

        <p className="text-xs text-slate-500">
          Các nút kiến thức và tiểu dạng bên dưới được nối từ bản đồ Toán 9 KNTT ↔ 54 dạng TS10 TP.HCM (trạng thái{" "}
          <code>AI_DE_XUAT</code> — đang chờ giáo viên tổ Toán kiểm định chính thức).
          {enrichment.note ? ` Ghi chú: ${enrichment.note}.` : ""}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {enrichment.nodes.map((n) => (
            <div
              key={n.node_id}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="rounded bg-[#0072bc] text-white font-mono font-bold text-[11px] px-2 py-0.5">
                  {n.node_id}
                </span>
                <div className="flex items-center gap-1.5">
                  {n.muc_thuong_gap && (
                    <span className="rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] px-1.5 py-0.5">
                      {n.muc_thuong_gap}
                    </span>
                  )}
                  <span className="rounded bg-amber-100 text-amber-900 font-semibold text-[10px] px-1.5 py-0.5">
                    {n.trang_thai_kiem_dinh === "AI_DE_XUAT"
                      ? "Đang kiểm định"
                      : n.trang_thai_kiem_dinh}
                  </span>
                </div>
              </div>
              <div className="text-xs md:text-sm font-bold text-slate-900 leading-snug">
                {n.ten_dang}
              </div>
              {n.phuong_phap_de_xuat && (
                <div className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Phương pháp: </strong>
                  {n.phuong_phap_de_xuat}
                </div>
              )}
            </div>
          ))}
        </div>

        {enrichment.subTypes.length > 0 && (
          <div className="pt-1 space-y-2">
            <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
              Tiểu dạng hay gặp trong đề TS10 TP.HCM
            </h3>
            <div className="flex flex-wrap gap-2">
              {enrichment.subTypes.map((st) => (
                <div
                  key={st.tieu_dang_id}
                  className="rounded-lg border border-sky-200 bg-sky-50/60 px-3 py-1.5 text-xs text-slate-800"
                >
                  <strong className="text-[#005896]">{st.tieu_dang_id}</strong>
                  {st.ma_ts10 ? ` (${st.ma_ts10})` : ""}: {st.ten}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Khối 2: Mã lỗi chuẩn & Bài luyện theo dạng (có hình SVG & KaTeX) */}
      {(enrichment.errorCodes.length > 0 || allQuestions.length > 0) && (
        <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-4">
          <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[#0072bc] shrink-0" />
            <span>Mã lỗi hay mắc &amp; Bài luyện theo dạng (Toán 9)</span>
          </h2>

          {enrichment.errorCodes.length > 0 && (
            <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3.5 space-y-2">
              <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Danh mục mã lỗi cần tránh ({enrichment.errorCodes.length} mã):</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {enrichment.errorCodes.map((err) => (
                  <div
                    key={err.ma_loi}
                    className="text-xs text-amber-950/90 flex items-start gap-1.5"
                  >
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 shrink-0">
                      {err.ma_loi}
                    </code>
                    <span>{err.ten}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {allQuestions.length > 0 && (
            <div className="space-y-3">
              {enrichment.approvedQuestions.length === 0 && (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Các câu bên dưới là <strong>câu mẫu thử nghiệm</strong> (trạng thái <code>mau</code> / <code>chua_duyet</code>) dùng để đối chiếu định dạng KaTeX &amp; hình SVG, chờ giáo viên duyệt kho thật.
                </div>
              )}

              {allQuestions.map((c, idx) => {
                const isOpen = Boolean(revealedIds[c.id]);
                const promptImgs = (c.hinh ?? []).filter(
                  (h) => h.vi_tri === "de"
                );
                const solImgs = (c.hinh ?? []).filter(
                  (h) => h.vi_tri === "loi_giai"
                );

                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5 text-xs md:text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-[#0072bc]">
                          Bài {idx + 1}
                        </span>
                        <span className="rounded bg-sky-100 text-[#005896] px-2 py-0.5 text-[10px] font-bold">
                          {TEN_LOAI[c.loai]}
                        </span>
                        <span className="rounded bg-slate-200 text-slate-700 px-2 py-0.5 text-[10px] font-semibold">
                          {c.nhan.ma_nut} • {c.nhan.muc_do}
                        </span>
                        {c.nhan.dang_ts10 && (
                          <span className="rounded bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[10px] font-semibold">
                            {c.nhan.dang_ts10}
                          </span>
                        )}
                        <span className="rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-[10px] font-bold">
                          {c.trang_thai === "da_duyet"
                            ? "Đã duyệt"
                            : "Mẫu thử — đang kiểm định"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleReveal(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-sky-50 hover:border-sky-300 px-2.5 py-1 text-xs font-bold text-[#005896] cursor-pointer"
                      >
                        {isOpen ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Ẩn lời giải</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem đáp án &amp; lời giải</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="text-slate-900 font-medium leading-relaxed">
                      <MathContent text={c.noi_dung} as="div" />
                    </div>

                    {/* Hình ở đề bài */}
                    {promptImgs.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {promptImgs.map((h, i) => (
                          <figure
                            key={`${c.id}-pimg-${i}`}
                            className="rounded-lg border border-slate-200 bg-white p-2"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={h.tep}
                              alt={h.mo_ta ?? "Hình vẽ bài tập"}
                              className="max-h-48 w-auto object-contain"
                            />
                            {h.mo_ta && (
                              <figcaption className="text-[11px] text-slate-500 text-center mt-1">
                                {h.mo_ta}
                              </figcaption>
                            )}
                          </figure>
                        ))}
                      </div>
                    )}

                    {/* Phương án trắc nghiệm / Mệnh đề Đúng-Sai */}
                    {c.loai === "tn" && c.phuong_an && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        {(["A", "B", "C", "D"] as const).map((k) => (
                          <div
                            key={k}
                            className={
                              "rounded-lg border px-2.5 py-1.5 " +
                              (isOpen && c.dap_an === k
                                ? "border-emerald-400 bg-emerald-50 font-bold text-emerald-900"
                                : "border-slate-200 bg-white text-slate-700")
                            }
                          >
                            <strong>{k}.</strong>{" "}
                            <MathContent text={c.phuong_an![k]} />
                          </div>
                        ))}
                      </div>
                    )}

                    {c.loai === "dung_sai" && c.menh_de && (
                      <div className="space-y-1 text-xs">
                        {c.menh_de.map((m) => (
                          <div
                            key={m.nhan}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-800"
                          >
                            <strong className="text-[#0072bc] mr-1">
                              {m.nhan})
                            </strong>
                            <MathContent text={m.noi_dung} />
                            {isOpen && m.dap_an && (
                              <span
                                className={
                                  "ml-2 font-bold " +
                                  (m.dap_an === "Đ"
                                    ? "text-emerald-700"
                                    : "text-rose-700")
                                }
                              >
                                [{m.dap_an === "Đ" ? "Đúng" : "Sai"}]
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Đáp án + lời giải + hình lời giải (chỉ mở khi bấm nút) */}
                    {isOpen && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs space-y-2">
                        {c.dap_an && (
                          <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              Đáp án: <MathContent text={c.dap_an} />
                            </span>
                          </div>
                        )}
                        {c.loi_giai && (
                          <div className="text-slate-700 leading-relaxed">
                            <strong>Lời giải: </strong>
                            <MathContent text={c.loi_giai} />
                          </div>
                        )}
                        {c.menh_de?.some((m) => m.loi_giai) && (
                          <div className="space-y-1 text-slate-700">
                            {c.menh_de.map(
                              (m) =>
                                m.loi_giai && (
                                  <div key={`lg-${m.nhan}`}>
                                    <strong>{m.nhan})</strong>{" "}
                                    <MathContent text={m.loi_giai} />
                                  </div>
                                )
                            )}
                          </div>
                        )}
                        {solImgs.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {solImgs.map((h, i) => (
                              <figure
                                key={`${c.id}-simg-${i}`}
                                className="rounded-lg border border-slate-200 bg-white p-2"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={h.tep}
                                  alt={h.mo_ta ?? "Hình minh họa lời giải"}
                                  className="max-h-48 w-auto object-contain"
                                />
                                {h.mo_ta && (
                                  <figcaption className="text-[11px] text-slate-500 text-center mt-1">
                                    {h.mo_ta}
                                  </figcaption>
                                )}
                              </figure>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
