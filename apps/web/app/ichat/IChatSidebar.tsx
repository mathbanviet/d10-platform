"use client";

import { useState } from "react";
import {
  BookOpen,
  FolderOpen,
  MessageSquare,
  PanelLeftClose,
  Pin,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type {
  ChatSession,
  NotebookItem,
  PersonalMemory,
} from "./ichatWorkspaceTypes";

interface IChatSidebarProps {
  open: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onTogglePinSession: (id: string) => void;
  notebooks: NotebookItem[];
  onOpenNotebooks: () => void;
  onAttachNotebook: (nb: NotebookItem) => void;
  libraryCount: number;
  onOpenLibrary: () => void;
  memory: PersonalMemory;
  onOpenMemory: () => void;
}

export default function IChatSidebar({
  open,
  onClose,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onTogglePinSession,
  notebooks,
  onOpenNotebooks,
  onAttachNotebook,
  libraryCount,
  onOpenLibrary,
  memory,
  onOpenMemory,
}: IChatSidebarProps) {
  const [query, setQuery] = useState("");

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filteredSessions = [...sessions]
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    })
    .filter((s) =>
      !q
        ? true
        : s.title.toLowerCase().includes(q) ||
          s.messages.some((m) => m.text.toLowerCase().includes(q))
    );

  return (
    <aside className="w-[268px] shrink-0 bg-[#f8fafc] border-r border-slate-200 flex flex-col h-full select-none">
      {/* Đầu sidebar */}
      <div className="p-3 border-b border-slate-200/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onNewChat}
          className="flex-1 inline-flex items-center gap-2 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-[#0072bc] px-3 py-2 text-xs font-bold text-slate-800 shadow-2xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#0072bc]" />
          <span>Cuộc trò chuyện mới</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Thu gọn thanh bên"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Tìm kiếm hội thoại */}
      <div className="px-3 pt-2.5 pb-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm lịch sử trò chuyện..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-[#0072bc]"
          />
        </div>
      </div>

      {/* Nhóm phím tắt Thư viện & Cá nhân hóa */}
      <div className="px-2.5 space-y-0.5 pb-2 border-b border-slate-200/70">
        <button
          type="button"
          onClick={onOpenLibrary}
          className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#0072bc]" />
            <span>Thư viện (Ảnh · Canvas)</span>
          </span>
          {libraryCount > 0 && (
            <span className="text-[10px] font-bold bg-sky-100 text-[#005896] px-1.5 py-0.5 rounded-full">
              {libraryCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onOpenMemory}
          className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-teal-600" />
            <span>Trí thông minh cá nhân</span>
          </span>
          <span
            className={
              "text-[10px] font-bold px-1.5 py-0.5 rounded-full " +
              (memory.enabled
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-200 text-slate-500")
            }
          >
            {memory.enabled ? "Bật" : "Tắt"}
          </span>
        </button>
      </div>

      {/* Khu vực cuộn: Sổ ghi chú + Lịch sử gần đây */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-4">
        {/* Sổ ghi chú (Notebooks / Projects) */}
        <div>
          <div className="flex items-center justify-between px-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Sổ ghi chú
            </span>
            <button
              type="button"
              onClick={onOpenNotebooks}
              className="text-[11px] font-bold text-[#0072bc] hover:underline cursor-pointer"
            >
              + Quản lý
            </button>
          </div>
          <div className="space-y-0.5">
            {notebooks.slice(0, 4).map((nb) => (
              <button
                key={nb.id}
                type="button"
                onClick={() => onAttachNotebook(nb)}
                title="Bấm để đính kèm Sổ ghi chú này vào câu hỏi hiện tại"
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-sky-50 hover:text-[#005896] transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">{nb.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tất cả cuộc trò chuyện */}
        <div>
          <div className="flex items-center justify-between px-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Gần đây ({filteredSessions.length})
            </span>
          </div>
          {filteredSessions.length === 0 ? (
            <p className="px-2.5 py-2 text-[11px] text-slate-400 italic">
              Chưa có cuộc trò chuyện nào khớp.
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredSessions.map((sess) => {
                const isActive = sess.id === activeSessionId;
                return (
                  <div
                    key={sess.id}
                    className={
                      "group flex items-center gap-1 rounded-lg px-2 py-1.5 transition " +
                      (isActive
                        ? "bg-sky-100/90 text-[#005896] font-semibold"
                        : "text-slate-700 hover:bg-slate-200/60")
                    }
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSession(sess.id)}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left text-xs cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{sess.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePinSession(sess.id)}
                      title={sess.pinned ? "Bỏ ghim" : "Ghim lên đầu"}
                      className={
                        "p-1 rounded transition cursor-pointer " +
                        (sess.pinned
                          ? "text-amber-600 opacity-100"
                          : "opacity-0 group-hover:opacity-100 text-slate-400 hover:text-amber-600")
                      }
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(sess.id)}
                      title="Xóa cuộc trò chuyện"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Chân sidebar */}
      <div className="p-2.5 border-t border-slate-200/80 bg-white/70 flex items-center justify-between text-[11px] text-slate-600">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-full bg-[#0072bc] text-white font-black text-[11px] flex items-center justify-center shrink-0">
            10⁺
          </span>
          <div className="min-w-0">
            <p className="font-bold text-slate-800 truncate">Điểm 10⁺ Pro</p>
            <p className="text-[10px] text-emerald-600 font-semibold">
              Miễn phí • Đa phương thức
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
