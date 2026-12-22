"use client";

import { useMemo, useRef, useState } from "react";
import { FileUp, GitCompare } from "lucide-react";
import { WdButton, WdModal } from "./wdUi";
import { listDocs, loadDoc } from "./docStorage";
import {
  compareResultToHtml,
  compareTexts,
  extractPlainTextFromJson,
} from "./compareEngine";

export interface CompareModalProps {
  currentDocId: string;
  currentText: string;
  onInsertHtml: (html: string) => void;
  onClose: () => void;
}

/** Hộp thoại So sánh 2 văn bản (Compare Documents) tô đỏ phần xóa và tô xanh phần thêm mới. */
export function CompareModal({
  currentDocId,
  currentText,
  onInsertHtml,
  onClose,
}: CompareModalProps) {
  const otherDocs = useMemo(
    () => listDocs().filter((d) => d.id !== currentDocId),
    [currentDocId]
  );
  const [otherText, setOtherText] = useState("");
  const [otherLabel, setOtherLabel] = useState("Bản đối chiếu");
  const fileRef = useRef<HTMLInputElement>(null);

  const result = useMemo(
    () => compareTexts(otherText, currentText),
    [currentText, otherText]
  );

  const handleSelectSaved = (id: string) => {
    const doc = loadDoc(id);
    if (!doc) return;
    setOtherLabel(doc.title);
    setOtherText(extractPlainTextFromJson(doc.json));
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setOtherLabel(f.name);
    if (f.name.toLowerCase().endsWith(".docx")) {
      const buf = await f.arrayBuffer();
      const mammothMod = await import("mammoth");
      const res = await mammothMod.extractRawText({ arrayBuffer: buf });
      setOtherText(res.value || "");
    } else {
      setOtherText(await f.text());
    }
  };

  return (
    <WdModal
      title="So sánh 2 văn bản (Compare Documents)"
      width={720}
      onClose={onClose}
      footer={
        <>
          <WdButton onClick={onClose}>Đóng</WdButton>
          <WdButton
            primary
            disabled={!otherText.trim()}
            onClick={() => {
              onInsertHtml(compareResultToHtml(result));
              onClose();
            }}
          >
            Chèn bản so sánh vào tài liệu
          </WdButton>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <input
          ref={fileRef}
          type="file"
          accept=".docx,.txt,.md"
          className="hidden"
          onChange={handleUploadFile}
        />

        {/* Chọn nguồn văn bản gốc để so sánh */}
        <div className="flex flex-wrap items-center gap-2 rounded border border-slate-200 bg-slate-50 p-2">
          <GitCompare className="h-4 w-4 text-[#185abd]" />
          <span className="font-semibold text-slate-700">Văn bản gốc:</span>
          {otherDocs.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => handleSelectSaved(e.target.value)}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-xs"
            >
              <option value="" disabled>
                -- Chọn tài liệu đã lưu --
              </option>
              {otherDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1 rounded border border-[#185abd] bg-white px-2.5 py-1 text-xs font-medium text-[#185abd] hover:bg-[#e8f0fa]"
          >
            <FileUp className="h-3.5 w-3.5" /> Chọn tệp (.docx / .txt)
          </button>
          <span className="ml-auto text-[11px] text-slate-500">
            Đang so sánh với: <strong>{otherLabel}</strong>
          </span>
        </div>

        {/* Ô dán trực tiếp văn bản gốc */}
        <div>
          <label className="mb-1 block font-medium text-slate-600">
            Hoặc dán trực tiếp nội dung văn bản gốc vào đây:
          </label>
          <textarea
            rows={4}
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            placeholder="Dán nội dung bản thảo cũ để đối chiếu với tài liệu hiện tại..."
            className="w-full rounded border border-slate-300 p-2 text-xs focus:border-[#185abd] focus:outline-none"
          />
        </div>

        {/* Kết quả so sánh trực quan */}
        <div className="rounded border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="font-semibold text-slate-700">Kết quả đối chiếu:</span>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                +{result.addedWords} từ thêm
              </span>
              <span className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-800">
                -{result.deletedWords} từ xóa
              </span>
              <span className="text-slate-500">
                {result.unchangedWords} từ giữ nguyên
              </span>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto leading-relaxed text-slate-800">
            {!otherText.trim() ? (
              <p className="py-4 text-center text-slate-400">
                Chọn tệp hoặc dán văn bản gốc ở trên để xem sự khác biệt.
              </p>
            ) : (
              result.tokens.map((tok, idx) => {
                if (tok.type === "del") {
                  return (
                    <span
                      key={idx}
                      className="mx-0.5 rounded bg-rose-100 px-1 text-rose-700 line-through"
                    >
                      {tok.text}
                    </span>
                  );
                }
                if (tok.type === "add") {
                  return (
                    <span
                      key={idx}
                      className="mx-0.5 rounded bg-emerald-100 px-1 text-emerald-800 underline"
                    >
                      {tok.text}
                    </span>
                  );
                }
                return <span key={idx}> {tok.text} </span>;
              })
            )}
          </div>
        </div>
      </div>
    </WdModal>
  );
}
