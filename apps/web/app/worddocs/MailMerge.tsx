"use client";

import { useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { Upload, FileText, Copy } from "lucide-react";
import type { RecipientData, StoredDoc } from "./wordTypes";
import { parseCsv, safeFileName, applyMergeToJson } from "./wordUtils";
import { exportDocx } from "./docExport";
import { RSmall, WdButton, WdModal, inputCls } from "./wdUi";

export interface MailMergeProps {
  doc: StoredDoc;
  editor: Editor | null;
  onClose: () => void;
  onDocChanged: (doc: StoredDoc) => void;
}

/** Mail merge: nhập CSV người nhận, trộn {{field}} vào văn bản, xuất nhiều bản. */
export function MailMerge({ doc, editor, onClose, onDocChanged }: MailMergeProps) {
  const [fields, setFields] = useState<string[]>(doc.recipients?.fields ?? []);
  const [rows, setRows] = useState<Record<string, string>[]>(doc.recipients?.rows ?? []);
  const [csvText, setCsvText] = useState("");
  const [previewRow, setPreviewRow] = useState(0);
  const [previewJson, setPreviewJson] = useState<JSONContent | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadCsv = (text: string) => {
    const parsed = parseCsv(text);
    setFields(parsed.fields);
    setRows(parsed.rows);
    setPreviewJson(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then(loadCsv).catch(() => window.alert("Không đọc được file CSV."));
  };

  const applyPreview = () => {
    if (!rows.length) return;
    const row = rows[previewRow] ?? rows[0];
    if (!row) return;
    if (!editor) return;
    const merged = applyMergeToJson(doc.json, row);
    setPreviewJson(merged);
    editor.chain().focus().setContent(merged).run();
  };

  const downloadMerged = async () => {
    if (!rows.length) return;
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row) continue;
      const merged = applyMergeToJson(doc.json, row);
      await exportDocx(merged, `${safeFileName(doc.title)}-${i + 1}`);
    }
    onDocChanged({ ...doc, recipients: { fields, rows } });
  };

  const copyPreviewJson = () => {
    if (!previewJson) return;
    window.navigator.clipboard?.writeText(JSON.stringify(previewJson));
  };

  return (
    <WdModal
      title="Mail merge (trộn thư)"
      onClose={onClose}
      width={720}
      footer={
        <>
          <WdButton onClick={onClose}>Hủy</WdButton>
          <WdButton primary onClick={downloadMerged}>
            Xuất tất cả ({rows.length || 0} bản)
          </WdButton>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <RSmall icon={Upload} label="Chọn CSV…" onClick={() => fileRef.current?.click()} />
          <RSmall icon={FileText} label="Dán CSV" onClick={() => {
            const t = window.prompt("Dán nội dung CSV (dòng 1 là tiêu đề cột):");
            if (t) loadCsv(t);
          }} />
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={onFile}
            className="hidden"
          />
        </div>

        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="Ten,Email,Dia chi&#10;An,an@example.com,Ha Noi"
          className={inputCls + " h-24 font-mono text-[12px]"}
          aria-label="Nội dung CSV"
        />
        <div className="flex gap-2">
          <WdButton onClick={() => csvText && loadCsv(csvText)}>Nhập từ ô</WdButton>
        </div>

        {fields.length > 0 && (
          <>
            <div className="text-[12px] text-slate-600">
              Trường: <strong>{fields.join(" · ")}</strong>
            </div>

            {previewJson && (
              <div className="rounded border border-slate-200 bg-slate-50 p-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Xem trước bản {previewRow + 1}</span>
                  <RSmall icon={Copy} label="Sao chép JSON" onClick={copyPreviewJson} />
                </div>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-[11px]">
                  {JSON.stringify(previewJson, null, 0).slice(0, 400)}
                </pre>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[12px]">
                Bản:
                <input
                  type="number"
                  min={1}
                  max={rows.length || 1}
                  value={previewRow + 1}
                  onChange={(e) =>
                    setPreviewRow(Math.max(0, Math.min((rows.length || 1) - 1, Number(e.target.value) - 1)))
                  }
                  className="ml-1 h-7 w-16 rounded border border-slate-300 px-1"
                />
              </label>
              <WdButton onClick={applyPreview}>Áp dụng vào editor</WdButton>
            </div>

            <div className="max-h-40 overflow-auto rounded border border-slate-200">
              <table className="w-full text-[11px]">
                <thead className="bg-slate-100">
                  <tr>
                    {fields.map((f) => (
                      <th key={f} className="px-2 py-1 text-left font-semibold">{f}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 20).map((r, i) => (
                    <tr
                      key={i}
                      className={
                        "cursor-pointer " +
                        (i === previewRow ? "bg-[#c9dbf2]" : "hover:bg-slate-50")
                      }
                      onClick={() => setPreviewRow(i)}
                    >
                      {fields.map((f) => (
                        <td key={f} className="px-2 py-1">{r[f] ?? ""}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </WdModal>
  );
}