"use client";

import { useState } from "react";
import { Play, Zap } from "lucide-react";
import type { Editor } from "@tiptap/core";
import type { DocSettings } from "./wordTypes";
import { WORD_MACROS, runWordMacro } from "./macroEngine";
import { WdButton, WdModal } from "./wdUi";

export interface MacroModalProps {
  editor: Editor | null;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onClose: () => void;
}

/** Hộp thoại Macro / Tự động hóa (JSON Action Pipeline thay thế VBA). */
export function MacroModal({
  editor,
  settings,
  updateSettings,
  onClose,
}: MacroModalProps) {
  const [status, setStatus] = useState<string | null>(null);

  const handleRun = (id: string) => {
    const msg = runWordMacro(id, editor, settings, updateSettings);
    setStatus(msg);
  };

  return (
    <WdModal
      title="Macro & Tự động hóa (JSON Action Pipeline)"
      width={580}
      onClose={onClose}
      footer={<WdButton onClick={onClose}>Đóng</WdButton>}
    >
      <div className="space-y-2.5 text-xs">
        <p className="text-slate-600">
          Chạy chuỗi lệnh định dạng tự động 1-chạm trực tiếp trên cây tài liệu JSON — nhanh, an toàn và không cần mã VBA phức tạp:
        </p>

        <div className="space-y-2">
          {WORD_MACROS.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span className="font-semibold text-slate-800">{m.name}</span>
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-[#185abd]">
                    {m.badge}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{m.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => handleRun(m.id)}
                className="flex shrink-0 items-center gap-1 rounded-md bg-[#185abd] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f4490]"
              >
                <Play className="h-3 w-3" /> Chạy
              </button>
            </div>
          ))}
        </div>

        {status && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            ✓ {status}
          </div>
        )}
      </div>
    </WdModal>
  );
}
