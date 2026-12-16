"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Ban,
  Check,
  ImagePlus,
  Layers,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import {
  ACCESSORY_OPTIONS,
  BACKGROUND_PRESETS,
  COLOR_FILTERS,
  DEFAULT_VIDEO_EFFECTS,
  isVideoEffectsActive,
  MAKEUP_PRESETS,
  type MakeupPresetMeta,
  type VideoEffectsState,
} from "./videoEffectsEngine";

interface VideoEffectsDrawerProps {
  effects: VideoEffectsState;
  onChangeEffects: (next: VideoEffectsState) => void;
  previewStream: MediaStream | null;
  camEnabled: boolean;
  onEnableCameraForEffect: () => void;
  statusNote?: string;
  onClose: () => void;
}

type EffectTab = "background" | "filter" | "appearance";

function MeetSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={
        "relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer border " +
        (checked
          ? "bg-[#a8c7fa] border-[#a8c7fa]"
          : "bg-[#3c4043] border-[#5f6368]")
      }
    >
      <span
        className={
          "absolute top-0.5 w-5 h-5 rounded-full flex items-center justify-center transition-transform shadow " +
          (checked
            ? "translate-x-5 bg-[#062e6f] text-[#a8c7fa]"
            : "translate-x-0.5 bg-[#9aa0a6] text-[#202124]")
        }
      >
        {checked ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
      </span>
    </button>
  );
}

/** Biểu tượng gương mặt Trang điểm mini giống hệt lưới Trang điểm của Google Meet */
function MakeupFacePreview({
  preset,
  active,
  onClick,
}: {
  preset: MakeupPresetMeta;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={preset.label}
      className={
        "group relative aspect-square rounded-2xl bg-[#f1f3f4] p-1.5 flex flex-col items-center justify-center transition cursor-pointer overflow-hidden " +
        (active
          ? "ring-2 ring-[#a8c7fa] ring-offset-2 ring-offset-[#28292c]"
          : "hover:ring-2 hover:ring-white/40")
      }
    >
      <svg viewBox="0 0 80 80" className="w-full h-full">
        <defs>
          <radialGradient id={`blush-${preset.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={preset.blushColor} stopOpacity="0.6" />
            <stop offset="100%" stopColor={preset.blushColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Phấn mắt */}
        <ellipse cx="26" cy="31" rx="9" ry="4.5" fill={preset.eyeColor} opacity="0.7" />
        <ellipse cx="54" cy="31" rx="9" ry="4.5" fill={preset.eyeColor} opacity="0.7" />
        {/* Hàng mi */}
        <path
          d="M 18 32 Q 26 35 34 32"
          fill="none"
          stroke="#334155"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 46 32 Q 54 35 62 32"
          fill="none"
          stroke="#334155"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Má hồng */}
        <circle cx="21" cy="46" r="11" fill={`url(#blush-${preset.id})`} />
        <circle cx="59" cy="46" r="11" fill={`url(#blush-${preset.id})`} />
        {/* Môi */}
        <path
          d="M 30 57 Q 36 53 40 56 Q 44 53 50 57 Q 40 65 30 57 Z"
          fill={preset.lipColor}
        />
      </svg>
      <span className="absolute bottom-0.5 inset-x-0.5 truncate text-[9px] font-bold text-slate-700 bg-white/80 rounded px-1 text-center opacity-0 group-hover:opacity-100 transition">
        {preset.label}
      </span>
    </button>
  );
}

/**
 * Ngăn kéo "Nền và hiệu ứng" chuẩn Google Meet (3 tab: Nền · Bộ lọc · Giao diện)
 * Chạy 100% trên trình duyệt người dùng (0đ hạ tầng).
 */
export default function VideoEffectsDrawer({
  effects,
  onChangeEffects,
  previewStream,
  camEnabled,
  onEnableCameraForEffect,
  statusNote,
  onClose,
}: VideoEffectsDrawerProps) {
  const [tab, setTab] = useState<EffectTab>("background");
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const videoEl = previewVideoRef.current;
    if (!videoEl) return;
    if (previewStream && camEnabled) {
      videoEl.srcObject = previewStream;
      void videoEl.play().catch(() => {});
    } else {
      videoEl.srcObject = null;
    }
  }, [previewStream, camEnabled]);

  const applyEffect = (patch: Partial<VideoEffectsState>) => {
    const next = { ...effects, ...patch };
    onChangeEffects(next);
    if (!camEnabled && isVideoEffectsActive(next)) {
      onEnableCameraForEffect();
    }
  };

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        applyEffect({
          backgroundMode: "custom",
          customBackgroundUrl: reader.result,
          backgroundPresetId: null,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const hasAnyEffect = isVideoEffectsActive(effects);
  const newBgs = BACKGROUND_PRESETS.filter((b) => b.category === "new");
  const proBgs = BACKGROUND_PRESETS.filter((b) => b.category === "pro");
  const natureBgs = BACKGROUND_PRESETS.filter((b) => b.category === "nature");

  return (
    <div className="bg-[#202124] border border-[#3c4043] rounded-2xl flex flex-col h-full overflow-hidden shadow-2xl text-white">
      {/* Tiêu đề */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#3c4043] shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#a8c7fa]" />
          <h3 className="text-sm font-bold text-[#e8eaed]">Nền và hiệu ứng</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Đóng bảng Nền và hiệu ứng"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Khung xem trước camera giống ảnh Google Meet */}
      <div className="px-3.5 pt-3 pb-2 shrink-0">
        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#17181a] border border-[#3c4043] flex items-center justify-center">
          {camEnabled && previewStream ? (
            <video
              ref={previewVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <p className="text-[11px] text-[#bdc1c6] text-center px-6 leading-relaxed">
              Máy ảnh của bạn đang tắt. Khi bạn chọn một hiệu ứng, máy ảnh sẽ tự
              động bật để xem trước.
            </p>
          )}

          {/* Nút lớp xếp chồng xóa nhanh mọi hiệu ứng */}
          <button
            type="button"
            onClick={() => onChangeEffects(DEFAULT_VIDEO_EFFECTS)}
            disabled={!hasAnyEffect}
            title={
              hasAnyEffect
                ? "Tắt tất cả nền và hiệu ứng"
                : "Chưa bật hiệu ứng nào"
            }
            className={
              "absolute bottom-2 right-2 w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer " +
              (hasAnyEffect
                ? "bg-[#1a73e8] text-white hover:bg-[#1557b0] shadow-lg"
                : "bg-[#28292c]/90 text-[#8ab4f8] opacity-65 cursor-default")
            }
          >
            <Layers className="w-4 h-4" />
          </button>

          {statusNote && (
            <div className="absolute top-1.5 left-1.5 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-sky-200 max-w-[85%] truncate">
              {statusNote}
            </div>
          )}
        </div>
      </div>

      {/* 3 Tab: Nền · Bộ lọc · Giao diện */}
      <div className="grid grid-cols-3 border-b border-[#3c4043] px-2 shrink-0">
        {[
          { id: "background" as const, label: "Nền" },
          { id: "filter" as const, label: "Bộ lọc" },
          { id: "appearance" as const, label: "Giao diện" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={
              "py-2.5 text-xs font-bold transition relative cursor-pointer " +
              (tab === item.id
                ? "text-[#a8c7fa]"
                : "text-[#9aa0a6] hover:text-white")
            }
          >
            {item.label}
            {tab === item.id && (
              <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#a8c7fa]" />
            )}
          </button>
        ))}
      </div>

      {/* Nội dung cuộn từng Tab */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === "background" && (
          <>
            {/* Hiệu ứng làm mờ và phông nền cá nhân (4 ô xanh Google Meet) */}
            <div className="rounded-xl bg-[#28292c] p-3 space-y-2.5">
              <p className="text-[11px] font-bold text-[#e8eaed]">
                Hiệu ứng làm mờ và phông nền cá nhân
              </p>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeEffects({
                      ...effects,
                      backgroundMode: "none",
                      backgroundPresetId: null,
                    })
                  }
                  title="Tắt phông nền"
                  className={
                    "aspect-square rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition cursor-pointer " +
                    (effects.backgroundMode === "none"
                      ? "bg-[#1a73e8] text-white ring-2 ring-[#a8c7fa]"
                      : "bg-[#174ea6] hover:bg-[#1a73e8] text-sky-100")
                  }
                >
                  <Ban className="w-4 h-4" />
                  <span>Tắt</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyEffect({
                      backgroundMode: "blur-light",
                      backgroundPresetId: null,
                    })
                  }
                  title="Làm mờ nhẹ hậu cảnh"
                  className={
                    "aspect-square rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition cursor-pointer " +
                    (effects.backgroundMode === "blur-light"
                      ? "bg-[#1a73e8] text-white ring-2 ring-[#a8c7fa]"
                      : "bg-[#174ea6] hover:bg-[#1a73e8] text-sky-100")
                  }
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Mờ nhẹ</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyEffect({
                      backgroundMode: "blur-strong",
                      backgroundPresetId: null,
                    })
                  }
                  title="Làm mờ mạnh hậu cảnh"
                  className={
                    "aspect-square rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition cursor-pointer " +
                    (effects.backgroundMode === "blur-strong"
                      ? "bg-[#1a73e8] text-white ring-2 ring-[#a8c7fa]"
                      : "bg-[#174ea6] hover:bg-[#1a73e8] text-sky-100")
                  }
                >
                  <Wand2 className="w-4 h-4" />
                  <span>Mờ sâu</span>
                </button>
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  title="Tải ảnh nền từ máy tính"
                  className={
                    "aspect-square rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition cursor-pointer " +
                    (effects.backgroundMode === "custom"
                      ? "bg-[#1a73e8] text-white ring-2 ring-[#a8c7fa]"
                      : "bg-[#174ea6] hover:bg-[#1a73e8] text-sky-100")
                  }
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>Tải ảnh</span>
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBg}
                  className="hidden"
                />
              </div>
            </div>

            {/* Nhóm Lớp học & Thư viện */}
            <div className="rounded-xl bg-[#28292c] p-3 space-y-2">
              <p className="text-[11px] font-bold text-[#e8eaed]">Lớp học &amp; Thư viện</p>
              <div className="grid grid-cols-4 gap-2">
                {newBgs.map((bg) => {
                  const active =
                    effects.backgroundMode === "preset" &&
                    effects.backgroundPresetId === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        applyEffect({
                          backgroundMode: "preset",
                          backgroundPresetId: bg.id,
                        })
                      }
                      title={bg.label}
                      className={
                        "relative aspect-square rounded-xl overflow-hidden border transition cursor-pointer " +
                        (active
                          ? "border-[#a8c7fa] ring-2 ring-[#a8c7fa]"
                          : "border-transparent hover:border-white/50")
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={bg.imageUrl}
                        alt={bg.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nhóm Chuyên nghiệp */}
            <div className="rounded-xl bg-[#28292c] p-3 space-y-2">
              <p className="text-[11px] font-bold text-[#e8eaed]">Chuyên nghiệp</p>
              <div className="grid grid-cols-4 gap-2">
                {proBgs.map((bg) => {
                  const active =
                    effects.backgroundMode === "preset" &&
                    effects.backgroundPresetId === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        applyEffect({
                          backgroundMode: "preset",
                          backgroundPresetId: bg.id,
                        })
                      }
                      title={bg.label}
                      className={
                        "relative aspect-square rounded-xl overflow-hidden border transition cursor-pointer " +
                        (active
                          ? "border-[#a8c7fa] ring-2 ring-[#a8c7fa]"
                          : "border-transparent hover:border-white/50")
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={bg.imageUrl}
                        alt={bg.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nhóm Thiên nhiên */}
            <div className="rounded-xl bg-[#28292c] p-3 space-y-2">
              <p className="text-[11px] font-bold text-[#e8eaed]">Thiên nhiên</p>
              <div className="grid grid-cols-4 gap-2">
                {natureBgs.map((bg) => {
                  const active =
                    effects.backgroundMode === "preset" &&
                    effects.backgroundPresetId === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        applyEffect({
                          backgroundMode: "preset",
                          backgroundPresetId: bg.id,
                        })
                      }
                      title={bg.label}
                      className={
                        "relative aspect-square rounded-xl overflow-hidden border transition cursor-pointer " +
                        (active
                          ? "border-[#a8c7fa] ring-2 ring-[#a8c7fa]"
                          : "border-transparent hover:border-white/50")
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={bg.imageUrl}
                        alt={bg.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === "filter" && (
          <>
            <div className="rounded-xl bg-[#28292c] p-3 space-y-2.5">
              <p className="text-[11px] font-bold text-[#e8eaed]">
                Bộ lọc màu hình ảnh
              </p>
              <div className="grid grid-cols-3 gap-2">
                {COLOR_FILTERS.map((cf) => {
                  const active = effects.colorFilter === cf.id;
                  return (
                    <button
                      key={cf.id}
                      type="button"
                      onClick={() => applyEffect({ colorFilter: cf.id })}
                      className={
                        "rounded-xl p-2 flex flex-col items-center gap-1.5 bg-[#33363b] hover:bg-[#3e4248] transition cursor-pointer border " +
                        (active
                          ? "border-[#a8c7fa] ring-1 ring-[#a8c7fa]"
                          : "border-transparent")
                      }
                    >
                      <span
                        className="w-10 h-10 rounded-full border border-white/25 shadow-inner"
                        style={{ background: cf.swatch }}
                      />
                      <span className="text-[10px] font-semibold text-[#e8eaed]">
                        {cf.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-[#28292c] p-3 space-y-2.5">
              <p className="text-[11px] font-bold text-[#e8eaed]">
                Phụ kiện &amp; Khung lớp học
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ACCESSORY_OPTIONS.map((acc) => {
                  const active = effects.accessory === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => applyEffect({ accessory: acc.id })}
                      className={
                        "rounded-xl p-2.5 flex flex-col items-center gap-1 bg-[#33363b] hover:bg-[#3e4248] transition cursor-pointer border " +
                        (active
                          ? "border-[#a8c7fa] ring-1 ring-[#a8c7fa]"
                          : "border-transparent")
                      }
                    >
                      <span className="text-2xl leading-none">{acc.emoji}</span>
                      <span className="text-[10px] font-semibold text-[#e8eaed] text-center">
                        {acc.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === "appearance" && (
          <>
            {/* 1. Cải thiện chân dung / Làm mịn da */}
            <div className="rounded-xl bg-[#28292c] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#e8eaed]">
                    Cải thiện chân dung
                  </p>
                  <p className="text-[11px] text-[#9aa0a6] mt-0.5 leading-snug">
                    Làm mịn da và cải thiện nhẹ nhàng diện mạo của bạn
                  </p>
                </div>
                <MeetSwitch
                  checked={effects.portraitRetouch}
                  onChange={(checked) =>
                    applyEffect({ portraitRetouch: checked })
                  }
                />
              </div>

              {effects.portraitRetouch && (
                <label className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[#bdc1c6]">
                  <span>Độ mịn da ({effects.retouchLevel}%)</span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={effects.retouchLevel}
                    onChange={(e) =>
                      applyEffect({ retouchLevel: Number(e.target.value) })
                    }
                    className="w-36 accent-[#a8c7fa]"
                  />
                </label>
              )}
            </div>

            {/* 2. Trang điểm (Lưới 8 kiểu giống Google Meet) */}
            <div className="rounded-xl bg-[#28292c] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#e8eaed]">Trang điểm</p>
                {effects.makeupPreset !== "none" && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeEffects({ ...effects, makeupPreset: "none" })
                    }
                    className="text-[11px] font-semibold text-[#a8c7fa] hover:underline cursor-pointer"
                  >
                    Tắt trang điểm
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {MAKEUP_PRESETS.map((mk) => (
                  <MakeupFacePreview
                    key={mk.id}
                    preset={mk}
                    active={effects.makeupPreset === mk.id}
                    onClick={() =>
                      applyEffect({
                        makeupPreset:
                          effects.makeupPreset === mk.id ? "none" : mk.id,
                      })
                    }
                  />
                ))}
              </div>
            </div>

            {/* 3. Ánh sáng chuyên nghiệp */}
            <div className="rounded-xl bg-[#28292c] p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#e8eaed]">
                  Ánh sáng chuyên nghiệp
                </p>
                <p className="text-[11px] text-[#9aa0a6] mt-0.5 leading-snug">
                  Giúp mọi người dễ nhìn thấy bạn khi ngược sáng hoặc thiếu sáng
                </p>
              </div>
              <MeetSwitch
                checked={effects.proLighting}
                onChange={(checked) => applyEffect({ proLighting: checked })}
              />
            </div>

            {/* 4. Giao diện studio */}
            <div className="rounded-xl bg-[#28292c] p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#e8eaed]">
                  Giao diện studio
                </p>
                <p className="text-[11px] text-[#9aa0a6] mt-0.5 leading-snug">
                  Tăng độ nét, độ tương phản và chiều sâu chuẩn phòng thu
                </p>
              </div>
              <MeetSwitch
                checked={effects.studioLook}
                onChange={(checked) => applyEffect({ studioLook: checked })}
              />
            </div>

            {/* 5. Lấy khung hình */}
            <div className="rounded-xl bg-[#28292c] p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#e8eaed]">
                  Lấy khung hình
                </p>
                <p className="text-[11px] text-[#9aa0a6] mt-0.5 leading-snug">
                  Đưa bạn vào chính giữa màn hình một cách cân đối
                </p>
              </div>
              <MeetSwitch
                checked={effects.autoFrame}
                onChange={(checked) => applyEffect({ autoFrame: checked })}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
