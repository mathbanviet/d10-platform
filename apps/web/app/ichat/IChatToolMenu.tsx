"use client";

import { useState, useRef, useEffect } from "react";
import {
  BookOpen,
  Brain,
  ChevronRight,
  Code2,
  FileCode2,
  Globe,
  GraduationCap,
  HardDrive,
  Image as ImageIcon,
  MoreHorizontal,
  Music,
  Paperclip,
  Pencil,
  Sparkles,
  UserCheck,
  Video,
} from "lucide-react";
import type { IChatToolMode } from "./ichatWorkspaceTypes";

interface IChatToolMenuProps {
  open: boolean;
  onClose: () => void;
  activeTool: IChatToolMode;
  thinkingMode: boolean;
  memoryEnabled: boolean;
  onUploadFiles: () => void;
  onOpenDriveKnowledge: () => void;
  onOpenSketch: () => void;
  onOpenNotebooks: () => void;
  onOpenCodeImport: () => void;
  onOpenFreeHub: () => void;
  onSelectTool: (tool: IChatToolMode) => void;
  onToggleThinking: () => void;
  onToggleMemory: () => void;
}

export default function IChatToolMenu({
  open,
  onClose,
  activeTool,
  thinkingMode,
  memoryEnabled,
  onUploadFiles,
  onOpenDriveKnowledge,
  onOpenSketch,
  onOpenNotebooks,
  onOpenCodeImport,
  onOpenFreeHub,
  onSelectTool,
  onToggleThinking,
  onToggleMemory,
}: IChatToolMenuProps) {
  const [subMenu, setSubMenu] = useState<"none" | "upload" | "more">("none");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSubMenu("none");
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSubMenu("none");
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, onClose]);

  if (!open) return null;

  const pickTool = (tool: IChatToolMode) => {
    onSelectTool(activeTool === tool ? "none" : tool);
    setSubMenu("none");
    onClose();
  };

  const runAction = (fn: () => void) => {
    setSubMenu("none");
    onClose();
    fn();
  };

  return (
    <div
      ref={menuRef}
      className="absolute bottom-full left-0 mb-2 z-50 flex items-end gap-2"
    >
      {/* MENU CHÍNH */}
      <div className="w-[264px] rounded-2xl bg-white border border-slate-200 shadow-xl py-2 text-[13px] text-slate-800">
        {/* Nhóm 1: Tải lên & Nguồn tri thức */}
        <button
          type="button"
          onClick={() => runAction(onUploadFiles)}
          className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 transition cursor-pointer"
        >
          <span className="flex items-center gap-2.5 font-medium">
            <Paperclip className="w-4 h-4 text-slate-600" />
            <span>Tải tệp & ảnh lên</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
            Ctrl+U
          </span>
        </button>

        <button
          type="button"
          onClick={() => runAction(onOpenDriveKnowledge)}
          className="w-full px-3.5 py-2 flex items-center gap-2.5 font-medium hover:bg-slate-100 transition cursor-pointer"
        >
          <HardDrive className="w-4 h-4 text-[#0072bc]" />
          <span>Thêm từ Kho Tri Thức / Drive</span>
        </button>

        <button
          type="button"
          onMouseEnter={() => setSubMenu("upload")}
          onClick={() => setSubMenu((s) => (s === "upload" ? "none" : "upload"))}
          className={
            "w-full px-3.5 py-2 flex items-center justify-between font-medium transition cursor-pointer " +
            (subMenu === "upload" ? "bg-sky-50 text-[#005896]" : "hover:bg-slate-100")
          }
        >
          <span className="flex items-center gap-2.5">
            <MoreHorizontal className="w-4 h-4 text-slate-500" />
            <span>Lựa chọn tải lên khác</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <div className="my-1.5 border-t border-slate-100" />

        {/* Nhóm 2: Công cụ AI đa phương thức */}
        <button
          type="button"
          onMouseEnter={() => setSubMenu("none")}
          onClick={() => pickTool("web_search")}
          className={
            "w-full px-3.5 py-2 flex items-center justify-between font-medium transition cursor-pointer " +
            (activeTool === "web_search"
              ? "bg-sky-50 text-[#0072bc] font-semibold"
              : "hover:bg-slate-100")
          }
        >
          <span className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-sky-600" />
            <span>Tìm kiếm trên Google</span>
          </span>
          {activeTool === "web_search" && (
            <span className="text-[10px] font-bold bg-[#0072bc] text-white px-1.5 py-0.5 rounded-full">
              Bật
            </span>
          )}
        </button>

        <button
          type="button"
          onMouseEnter={() => setSubMenu("none")}
          onClick={() => pickTool("image")}
          className={
            "w-full px-3.5 py-2 flex items-center justify-between font-medium transition cursor-pointer " +
            (activeTool === "image"
              ? "bg-teal-50 text-teal-700 font-semibold"
              : "hover:bg-slate-100")
          }
        >
          <span className="flex items-center gap-2.5">
            <ImageIcon className="w-4 h-4 text-teal-600" />
            <span>Tạo hình ảnh</span>
          </span>
          {activeTool === "image" && (
            <span className="text-[10px] font-bold bg-teal-600 text-white px-1.5 py-0.5 rounded-full">
              Bật
            </span>
          )}
        </button>

        <button
          type="button"
          onMouseEnter={() => setSubMenu("none")}
          onClick={() => pickTool("video")}
          className={
            "w-full px-3.5 py-2 flex items-center justify-between font-medium transition cursor-pointer " +
            (activeTool === "video"
              ? "bg-violet-50 text-violet-700 font-semibold"
              : "hover:bg-slate-100")
          }
        >
          <span className="flex items-center gap-2.5">
            <Video className="w-4 h-4 text-violet-600" />
            <span>Tạo video</span>
          </span>
          {activeTool === "video" && (
            <span className="text-[10px] font-bold bg-violet-600 text-white px-1.5 py-0.5 rounded-full">
              Bật
            </span>
          )}
        </button>

        <button
          type="button"
          onMouseEnter={() => setSubMenu("none")}
          onClick={() => pickTool("music")}
          className={
            "w-full px-3.5 py-2 flex items-center justify-between font-medium transition cursor-pointer " +
            (activeTool === "music"
              ? "bg-rose-50 text-rose-700 font-semibold"
              : "hover:bg-slate-100")
          }
        >
          <span className="flex items-center gap-2.5">
            <Music className="w-4 h-4 text-rose-500" />
            <span>Tạo nhạc</span>
          </span>
          {activeTool === "music" && (
            <span className="text-[10px] font-bold bg-rose-500 text-white px-1.5 py-0.5 rounded-full">
              Bật
            </span>
          )}
        </button>

        <div className="my-1.5 border-t border-slate-100" />

        <button
          type="button"
          onMouseEnter={() => setSubMenu("none")}
          onClick={() => runAction(onOpenFreeHub)}
          className="w-full px-3.5 py-2 flex items-center gap-2.5 font-medium hover:bg-slate-100 transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Kho ảnh &amp; video AI miễn phí</span>
        </button>

        {/* Nhóm 3: Các công cụ khác */}
        <button
          type="button"
          onMouseEnter={() => setSubMenu("more")}
          onClick={() => setSubMenu((s) => (s === "more" ? "none" : "more"))}
          className={
            "w-full px-3.5 py-2 flex items-center justify-between font-medium transition cursor-pointer " +
            (subMenu === "more" ? "bg-sky-50 text-[#005896]" : "hover:bg-slate-100")
          }
        >
          <span className="flex items-center gap-2.5">
            <MoreHorizontal className="w-4 h-4 text-slate-500" />
            <span>Các công cụ khác</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* SUBMENU 1: Lựa chọn tải lên khác */}
      {subMenu === "upload" && (
        <div className="w-[238px] rounded-2xl bg-white border border-slate-200 shadow-xl py-2 text-[13px] text-slate-800 mb-20">
          <button
            type="button"
            onClick={() => runAction(onOpenSketch)}
            className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 transition cursor-pointer"
          >
            <Pencil className="w-4 h-4 text-emerald-600" />
            <div className="text-left">
              <p className="font-medium leading-tight">Vẽ phác thảo (Sketch)</p>
              <p className="text-[11px] text-slate-400">Vẽ hình / sơ đồ đính kèm ảnh</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => runAction(onOpenNotebooks)}
            className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-600" />
            <div className="text-left">
              <p className="font-medium leading-tight">Sổ ghi chú</p>
              <p className="text-[11px] text-slate-400">Đính kèm ghi chú đã lưu</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => runAction(onOpenCodeImport)}
            className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 transition cursor-pointer"
          >
            <Code2 className="w-4 h-4 text-indigo-600" />
            <div className="text-left">
              <p className="font-medium leading-tight">Nhập mã (Code)</p>
              <p className="text-[11px] text-slate-400">Dán Python, HTML, SQL, LaTeX...</p>
            </div>
          </button>
        </div>
      )}

      {/* SUBMENU 2: Các công cụ khác (Canvas, Deep Research, Học có hướng dẫn, Think, Trí thông minh cá nhân) */}
      {subMenu === "more" && (
        <div className="w-[260px] rounded-2xl bg-white border border-slate-200 shadow-xl py-2 text-[13px] text-slate-800">
          <button
            type="button"
            onClick={() => pickTool("canvas")}
            className={
              "w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 transition cursor-pointer " +
              (activeTool === "canvas" ? "bg-sky-50 text-[#0072bc] font-semibold" : "")
            }
          >
            <span className="flex items-center gap-2.5">
              <FileCode2 className="w-4 h-4 text-blue-600" />
              <span>Canvas (Soạn & Xem trước)</span>
            </span>
            {activeTool === "canvas" && (
              <span className="w-2 h-2 rounded-full bg-[#0072bc]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => pickTool("deep_research")}
            className={
              "w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 transition cursor-pointer " +
              (activeTool === "deep_research"
                ? "bg-indigo-50 text-indigo-700 font-semibold"
                : "")
            }
          >
            <span className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Deep Research</span>
            </span>
            {activeTool === "deep_research" && (
              <span className="w-2 h-2 rounded-full bg-indigo-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => pickTool("guided_learning")}
            className={
              "w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 transition cursor-pointer " +
              (activeTool === "guided_learning"
                ? "bg-emerald-50 text-emerald-700 font-semibold"
                : "")
            }
          >
            <span className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>Học có hướng dẫn</span>
            </span>
            {activeTool === "guided_learning" && (
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleThinking();
              setSubMenu("none");
              onClose();
            }}
            className={
              "w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 transition cursor-pointer " +
              (thinkingMode ? "bg-amber-50 text-amber-800 font-semibold" : "")
            }
          >
            <span className="flex items-center gap-2.5">
              <Brain className="w-4 h-4 text-amber-600" />
              <span>Suy luận sâu (Think)</span>
            </span>
            <span
              className={
                "text-[10px] font-bold px-1.5 py-0.5 rounded-full " +
                (thinkingMode
                  ? "bg-amber-500 text-white"
                  : "bg-slate-100 text-slate-500")
              }
            >
              {thinkingMode ? "Bật" : "Tắt"}
            </span>
          </button>

          <div className="my-1.5 border-t border-slate-100" />

          <button
            type="button"
            onClick={onToggleMemory}
            className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 transition cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-left">
              <UserCheck className="w-4 h-4 text-[#0072bc] shrink-0" />
              <span>
                <span className="block font-medium leading-tight">
                  Trí thông minh cá nhân
                </span>
                <span className="block text-[10px] text-slate-400">Labs • Ghi nhớ hồ sơ</span>
              </span>
            </span>
            <span
              className={
                "w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 " +
                (memoryEnabled ? "bg-[#0072bc] justify-end" : "bg-slate-300 justify-start")
              }
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
