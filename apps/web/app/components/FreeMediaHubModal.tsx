"use client";

import { useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  ImageIcon,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  EXTERNAL_FREE_STUDIOS,
  FREE_IMAGE_ENGINES,
  FREE_VIDEO_ENGINES,
  IMAGE_STYLE_PRESETS,
  type FreeImageEngineId,
  type FreeVideoEngineId,
  type ImageStylePresetId,
} from "../../lib/freeMediaHub";

export interface FreeMediaHubModalProps {
  open: boolean;
  onClose: () => void;
  /** Gọi khi tạo xong ảnh; trả ảnh về nơi dùng (chèn layer / thêm vào chat). */
  onImageReady?: (dataUrl: string, prompt: string, model: string) => void;
  /** Nhãn nút hành động sau khi có ảnh, ví dụ "Chèn thành Layer". */
  imageActionLabel?: string;
  /** Khởi tạo prompt từ nơi gọi. */
  initialPrompt?: string;
  initialTab?: "image" | "video" | "studios";
}

type Tab = "image" | "video" | "studios";

export default function FreeMediaHubModal({
  open,
  onClose,
  onImageReady,
  imageActionLabel = "Dùng ảnh này",
  initialPrompt = "",
  initialTab = "image",
}: FreeMediaHubModalProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [engine, setEngine] = useState<FreeImageEngineId>("auto");
  const [style, setStyle] = useState<ImageStylePresetId>("natural");
  const [ratio, setRatio] = useState<"1:1" | "16:9" | "9:16" | "3:4">("1:1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ url: string; model: string } | null>(null);

  const [videoEngine, setVideoEngine] = useState<FreeVideoEngineId>("ltx-video");
  const [videoRatio, setVideoRatio] = useState<"16:9" | "9:16" | "1:1">("16:9");
  const [sourceImage, setSourceImage] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoModel, setVideoModel] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [studioFilter, setStudioFilter] = useState<"image" | "video" | "avatar">("image");
  const [studioPrompt, setStudioPrompt] = useState("");
  const [studioBusy, setStudioBusy] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  if (!open) return null;

  const generateImage = async () => {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/design-ai/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "text-to-image",
          prompt: prompt.trim(),
          aspectRatio: ratio,
          imageEngine: engine,
          stylePreset: style,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        imageDataUrl?: string;
        usedModel?: string;
        error?: string;
      };
      if (data.ok && data.imageDataUrl) {
        setResult({ url: data.imageDataUrl, model: data.usedModel || "AI" });
      } else {
        setError(data.error || "Chưa tạo được ảnh, bạn thử lại sau vài giây nhé.");
      }
    } catch {
      setError("Lỗi kết nối khi tạo ảnh.");
    } finally {
      setBusy(false);
    }
  };

  const generateVideo = async () => {
    if ((!prompt.trim() && !sourceImage) || busy) return;
    setBusy(true);
    setError("");
    setVideoUrl("");
    try {
      const res = await fetch("/api/design-ai/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: sourceImage ? "image-to-video" : "text-to-video",
          prompt: prompt.trim(),
          imageDataUrl: sourceImage || undefined,
          engine: videoEngine,
          aspectRatio: videoRatio,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        videoUrl?: string;
        usedModel?: string;
        error?: string;
      };
      if (data.ok && data.videoUrl) {
        setVideoUrl(data.videoUrl);
        setVideoModel(data.usedModel || "Video AI");
      } else {
        setError(data.error || "Chưa tạo được video.");
      }
    } catch {
      setError("Lỗi kết nối khi tạo video.");
    } finally {
      setBusy(false);
    }
  };

  const pickSourceImage = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setSourceImage(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const copyOptimized = async (studioId: string, studioName: string) => {
    if (!studioPrompt.trim() || studioBusy) return;
    setStudioBusy(true);
    try {
      const res = await fetch("/api/design-ai/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "optimize-prompt",
          prompt: studioPrompt.trim(),
          targetStudio: studioName,
        }),
      });
      const data = (await res.json()) as { optimizedPrompt?: string };
      await navigator.clipboard.writeText(data.optimizedPrompt || studioPrompt);
      setCopiedId(studioId);
      setTimeout(() => setCopiedId(""), 2200);
    } catch {
      // bỏ qua nếu trình duyệt chặn clipboard
    } finally {
      setStudioBusy(false);
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "image", label: "Tạo ảnh" },
    { id: "video", label: "Tạo video" },
    { id: "studios", label: "Studio miễn phí" },
  ];

  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col text-slate-800">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0072bc]" />
            <h3 className="font-bold text-sm">Kho tạo ảnh &amp; video AI miễn phí</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 flex gap-2 border-b border-slate-100 pb-2.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError("");
              }}
              className={
                "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer " +
                (tab === t.id
                  ? "bg-[#0072bc] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200")
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          {tab !== "studios" && (
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                tab === "image"
                  ? "Mô tả bức ảnh muốn tạo (tiếng Việt cũng được, hệ thống tự dịch)..."
                  : "Mô tả cảnh video muốn tạo, hoặc chọn ảnh nguồn bên dưới để làm cho ảnh chuyển động..."
              }
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:border-[#0072bc]"
            />
          )}

          {tab === "image" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {FREE_IMAGE_ENGINES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setEngine(e.id)}
                    className={
                      "text-left rounded-xl border p-2.5 transition cursor-pointer " +
                      (engine === e.id
                        ? "border-[#0072bc] bg-sky-50"
                        : "border-slate-200 hover:border-sky-300")
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{e.name}</span>
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded shrink-0">
                        {e.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {e.desc} · {e.speed}
                    </p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as ImageStylePresetId)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                >
                  {IMAGE_STYLE_PRESETS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <select
                  value={ratio}
                  onChange={(e) => setRatio(e.target.value as typeof ratio)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="1:1">Vuông 1:1</option>
                  <option value="16:9">Ngang 16:9</option>
                  <option value="9:16">Dọc 9:16</option>
                  <option value="3:4">Chân dung 3:4</option>
                </select>
                <button
                  type="button"
                  disabled={busy || !prompt.trim()}
                  onClick={() => void generateImage()}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#0072bc] hover:bg-[#005896] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                  <span>{busy ? "Đang vẽ..." : "Tạo ảnh"}</span>
                </button>
              </div>

              {result && (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.url}
                    alt={prompt}
                    className="rounded-xl border border-slate-200 max-h-[360px] w-auto object-contain bg-slate-100"
                  />
                  <p className="text-[11px] text-slate-500">Động cơ: {result.model}</p>
                  <div className="flex flex-wrap gap-2">
                    {onImageReady && (
                      <button
                        type="button"
                        onClick={() => {
                          onImageReady(result.url, prompt.trim(), result.model);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{imageActionLabel}</span>
                      </button>
                    )}
                    <a
                      href={result.url}
                      download="ai-image.webp"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải ảnh</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSourceImage(result.url);
                        setTab("video");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-violet-100 hover:bg-violet-200 text-violet-700 text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Biến ảnh này thành video</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "video" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {FREE_VIDEO_ENGINES.filter((v) => v.id !== "storyboard-webm").map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVideoEngine(v.id)}
                    className={
                      "text-left rounded-xl border p-2.5 transition cursor-pointer " +
                      (videoEngine === v.id
                        ? "border-violet-600 bg-violet-50"
                        : "border-slate-200 hover:border-violet-300")
                    }
                  >
                    <span className="text-xs font-bold block">{v.name}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">{v.desc}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {videoEngine === "wan2.2-faster" && !sourceImage && (
                  <p className="w-full text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    Wan 2.2 chỉ biến ảnh thành video. Chưa chọn ảnh nguồn nên hệ thống sẽ dùng LTX-Video để tạo từ mô tả.
                  </p>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    pickSourceImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 hover:border-violet-500 text-xs font-bold px-3 py-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{sourceImage ? "Đổi ảnh nguồn" : "Chọn ảnh nguồn (tùy chọn)"}</span>
                </button>
                {sourceImage && (
                  <button
                    type="button"
                    onClick={() => setSourceImage("")}
                    className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Bỏ ảnh nguồn
                  </button>
                )}
                <select
                  value={videoRatio}
                  onChange={(e) => setVideoRatio(e.target.value as typeof videoRatio)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="16:9">Ngang 16:9</option>
                  <option value="9:16">Dọc 9:16</option>
                  <option value="1:1">Vuông 1:1</option>
                </select>
                <button
                  type="button"
                  disabled={busy || (!prompt.trim() && !sourceImage)}
                  onClick={() => void generateVideo()}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                  <span>{busy ? "Đang dựng (10–40 giây)..." : "Tạo video"}</span>
                </button>
              </div>

              {sourceImage && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={sourceImage}
                  alt="Ảnh nguồn"
                  className="h-24 w-auto rounded-lg border border-slate-200 object-cover"
                />
              )}

              {videoUrl && (
                <div className="space-y-2">
                  <video
                    src={videoUrl}
                    controls
                    autoPlay
                    loop
                    className="rounded-xl border border-slate-200 max-h-[360px] w-full bg-black"
                  />
                  <p className="text-[11px] text-slate-500">Động cơ: {videoModel}</p>
                  <a
                    href={`/api/design-ai/video/download?url=${encodeURIComponent(videoUrl)}&name=video-ai-d10`}
                    download="video-ai-d10.mp4"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải video MP4 về máy</span>
                  </a>
                </div>
              )}
            </>
          )}

          {tab === "studios" && (
            <>
              <p className="text-xs text-slate-600">
                Các dịch vụ này cần mở trên trang riêng của họ. Nhập ý tưởng bằng tiếng Việt, bấm
                &quot;Sao chép prompt&quot; để hệ thống viết lại thành prompt tiếng Anh chuẩn cho
                từng nền tảng, rồi bấm &quot;Mở&quot; và dán vào.
              </p>
              <textarea
                rows={2}
                value={studioPrompt}
                onChange={(e) => setStudioPrompt(e.target.value)}
                placeholder="Ý tưởng của bạn (VD: Sinh viên cười trong sân trường mùa thu)..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:border-[#0072bc]"
              />
              <div className="flex gap-2">
                {(
                  [
                    ["image", "Tạo ảnh"],
                    ["video", "Tạo video"],
                    ["avatar", "Người dẫn ảo & dựng phim"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStudioFilter(id)}
                    className={
                      "px-3 py-1 rounded-full text-xs font-semibold cursor-pointer " +
                      (studioFilter === id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {EXTERNAL_FREE_STUDIOS.filter((s) => s.category === studioFilter).map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{s.name}</span>
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full shrink-0">
                        {s.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{s.highlight}</p>
                    <p className="text-[11px] text-emerald-700 font-semibold">{s.freeTier}</p>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={studioBusy || !studioPrompt.trim()}
                        onClick={() => void copyOptimized(s.id, s.name)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs font-bold px-3 py-1.5 cursor-pointer"
                      >
                        {copiedId === s.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === s.id ? "Đã sao chép" : "Sao chép prompt"}</span>
                      </button>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white text-xs font-bold px-3 py-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Mở {s.name.split(" ")[0]}</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
