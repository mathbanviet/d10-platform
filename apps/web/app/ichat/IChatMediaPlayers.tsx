"use client";

import { useState, useRef, useEffect } from "react";
import { Download, Film, Music, Pause, Play, Sparkles } from "lucide-react";
import type { MusicSpec, VideoStoryboard } from "./ichatWorkspaceTypes";

/* -------------------------------------------------------------------------- */
/* 1. BỘ TỔNG HỢP NHẠC AI (WEB AUDIO API + XUẤT FILE .WAV 0Đ MÁY CHỦ)         */
/* -------------------------------------------------------------------------- */
const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  "C#": 1,
  DB: 1,
  D: 2,
  "D#": 3,
  EB: 3,
  E: 4,
  F: 5,
  "F#": 6,
  GB: 6,
  G: 7,
  "G#": 8,
  AB: 8,
  A: 9,
  "A#": 10,
  BB: 10,
  B: 11,
};

function noteToFreq(rawNote: string): number {
  const n = rawNote.trim().toUpperCase();
  if (!n || n === "REST" || n === "R" || n === "-") return 0;
  const match = n.match(/^([A-G][#B]?)(-?\d)$/);
  if (!match) return 0;
  const pitch = match[1] || "C";
  const octave = Number(match[2] ?? "4");
  const semitone = NOTE_SEMITONES[pitch];
  if (semitone === undefined) return 0;
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.getChannelData(0);
  const byteLength = 44 + samples.length * 2;
  const arrayBuffer = new ArrayBuffer(byteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

function renderMusicToContext(
  ctx: BaseAudioContext,
  spec: MusicSpec,
  startOffsetSec: number
): number {
  const bpm = Math.max(55, Math.min(180, Number(spec.bpm) || 92));
  const beatSec = 60 / bpm;

  const master = ctx.createGain();
  master.gain.value = 0.72;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value =
    spec.style === "lofi"
      ? 1400
      : spec.style === "ambient"
        ? 1800
        : spec.style === "chiptune"
          ? 4200
          : 2800;
  master.connect(filter);
  filter.connect(ctx.destination);

  const waveType: OscillatorType =
    spec.style === "chiptune"
      ? "square"
      : spec.style === "ambient"
        ? "sine"
        : spec.style === "lofi"
          ? "triangle"
          : "triangle";

  let cursor = startOffsetSec;
  for (const ev of spec.notes) {
    const dur = Math.max(0.15, (Number(ev.beats) || 1) * beatSec);
    const freq = noteToFreq(ev.note);
    if (freq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, cursor);

      gain.gain.setValueAtTime(0.001, cursor);
      gain.gain.linearRampToValueAtTime(0.32, cursor + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, cursor + dur * 0.96);

      osc.connect(gain);
      gain.connect(master);
      osc.start(cursor);
      osc.stop(cursor + dur + 0.04);
    }

    if (Array.isArray(ev.chord) && ev.chord.length > 0) {
      for (const chordNote of ev.chord.slice(0, 4)) {
        const cf = noteToFreq(chordNote);
        if (cf <= 0) continue;
        const cosc = ctx.createOscillator();
        const cgain = ctx.createGain();
        cosc.type = "sine";
        cosc.frequency.setValueAtTime(cf, cursor);
        cgain.gain.setValueAtTime(0.001, cursor);
        cgain.gain.linearRampToValueAtTime(0.09, cursor + 0.05);
        cgain.gain.exponentialRampToValueAtTime(0.001, cursor + dur * 1.4);
        cosc.connect(cgain);
        cgain.connect(master);
        cosc.start(cursor);
        cosc.stop(cursor + dur * 1.45);
      }
    }

    cursor += dur;
  }

  return cursor - startOffsetSec + 0.5;
}

export function MusicPlayerCard({ spec }: { spec: MusicSpec }) {
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopPlayback = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
    setPlaying(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (ctxRef.current) void ctxRef.current.close();
    };
  }, []);

  const handleTogglePlay = () => {
    if (playing) {
      stopPlayback();
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;
    const totalSec = renderMusicToContext(ctx, spec, ctx.currentTime + 0.04);
    const startAt = performance.now();
    setPlaying(true);

    const tick = () => {
      const elapsed = (performance.now() - startAt) / 1000;
      const pct = Math.min(100, (elapsed / Math.max(0.5, totalSec)) * 100);
      setProgress(pct);
      if (elapsed >= totalSec) {
        stopPlayback();
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleExportWav = async () => {
    setExporting(true);
    try {
      const sampleRate = 22050;
      const bpm = Math.max(55, Math.min(180, Number(spec.bpm) || 92));
      const totalBeats = spec.notes.reduce((acc, n) => acc + (Number(n.beats) || 1), 0);
      const durationSec = Math.max(2, (totalBeats * 60) / bpm + 0.9);
      const offline = new OfflineAudioContext(
        1,
        Math.ceil(durationSec * sampleRate),
        sampleRate
      );
      renderMusicToContext(offline, spec, 0.05);
      const rendered = await offline.startRendering();
      const wavBlob = encodeWavFromAudioBuffer(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${spec.title.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF_-]+/g, "-").slice(0, 36) || "ichat-music"}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mt-2.5 rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-amber-50 p-3.5 shadow-xs space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Music className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{spec.title}</p>
            <p className="text-[11px] text-slate-500">
              Phong cách: <strong className="uppercase">{spec.style}</strong> •{" "}
              {spec.bpm} BPM • {spec.notes.length} nốt • {spec.mood}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full shrink-0">
          Web Audio 0đ
        </span>
      </div>

      {/* Thanh sóng & tiến trình */}
      <div className="h-2 w-full rounded-full bg-rose-100 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold px-3.5 py-2 transition cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? "Dừng phát" : "Nghe bản nhạc"}</span>
        </button>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void handleExportWav()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold px-3.5 py-2 transition cursor-pointer disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exporting ? "Đang xuất WAV..." : "Tải nhạc .WAV"}</span>
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. BỘ DỰNG VIDEO AI (STORYBOARD + KEN BURNS SLIDESHOW + XUẤT .WEBM 0Đ)     */
/* -------------------------------------------------------------------------- */
function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  img: HTMLImageElement | null,
  caption: string,
  title: string,
  sceneIdx: number,
  totalScenes: number,
  t: number // 0..1 trong cảnh
) {
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, width, height);

  if (img) {
    // Hiệu ứng Ken Burns phóng nhẹ 1.0 -> 1.08
    const zoom = 1 + t * 0.08;
    const scale = Math.max(width / img.width, height / img.height) * zoom;
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#005896");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Lớp phủ dưới cho phụ đề dễ đọc
  const bottomGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
  bottomGrad.addColorStop(0, "rgba(15, 23, 42, 0)");
  bottomGrad.addColorStop(1, "rgba(15, 23, 42, 0.88)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, height * 0.62, width, height * 0.38);

  // Badge góc trên
  ctx.fillStyle = "rgba(0, 114, 188, 0.88)";
  ctx.fillRect(24, 22, 164, 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(`ĐIỂM 10⁺ • Cảnh ${sceneIdx + 1}/${totalScenes}`, 34, 42);

  // Tiêu đề nhỏ
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = "600 15px sans-serif";
  ctx.fillText(title.slice(0, 56), 24, height - 74);

  // Phụ đề chính
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  const words = caption.split(" ");
  let line = "";
  let y = height - 42;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > width - 48 && line) {
      ctx.fillText(line, 24, y);
      line = w;
      y += 28;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 24, y);
}

export function VideoStoryboardCard({
  storyboard,
}: {
  storyboard: VideoStoryboard;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!playing) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % Math.max(1, storyboard.scenes.length));
    }, 3200);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [playing, storyboard.scenes.length]);

  const handleExportWebm = async () => {
    if (typeof MediaRecorder === "undefined") {
      setExportMsg("Trình duyệt hiện tại chưa hỗ trợ xuất WebM.");
      return;
    }
    setExporting(true);
    setExportMsg("Đang dựng từng khung hình HD...");
    try {
      const width = storyboard.aspectRatio === "9:16" ? 540 : 960;
      const height = storyboard.aspectRatio === "9:16" ? 960 : 540;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas lỗi");

      const loadedImgs = await Promise.all(
        storyboard.scenes.map((s) =>
          s.imageUrl ? loadImageSafe(s.imageUrl) : Promise.resolve(null)
        )
      );

      const stream = canvas.captureStream(24);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      recorder.start();
      const fps = 20;
      for (let i = 0; i < storyboard.scenes.length; i++) {
        const scene = storyboard.scenes[i]!;
        const frames = Math.max(24, Math.round((scene.durationSec || 3) * fps));
        setExportMsg(`Đang kết xuất cảnh ${i + 1}/${storyboard.scenes.length}...`);
        for (let f = 0; f < frames; f++) {
          drawSceneFrame(
            ctx,
            width,
            height,
            loadedImgs[i] ?? null,
            scene.caption,
            storyboard.title,
            i,
            storyboard.scenes.length,
            f / frames
          );
          await new Promise((r) => setTimeout(r, 1000 / fps));
        }
      }
      recorder.stop();
      const blob = await donePromise;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${storyboard.title.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF_-]+/g, "-").slice(0, 36) || "ichat-video"}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setExportMsg("Đã xuất xong tệp video .WebM!");
    } catch {
      setExportMsg("Không thể xuất video trên thiết bị này.");
    } finally {
      setExporting(false);
    }
  };

  const currentScene = storyboard.scenes[activeIdx] || storyboard.scenes[0];

  return (
    <div className="mt-2.5 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-3.5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              {storyboard.title}
            </p>
            <p className="text-[11px] text-slate-500">
              {storyboard.scenes.length} cảnh AI • Tỉ lệ {storyboard.aspectRatio}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full shrink-0">
          <Sparkles className="w-3 h-3" />
          <span>Video AI 0đ</span>
        </span>
      </div>

      {/* Khung xem trước cảnh hiện tại */}
      {currentScene && (
        <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video border border-slate-200">
          {currentScene.imageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={currentScene.imageUrl}
              alt={currentScene.caption}
              className="w-full h-full object-cover transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#005896] to-slate-900 flex items-center justify-center text-white text-xs font-semibold px-4 text-center">
              {currentScene.caption}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-3 text-white">
            <p className="text-xs sm:text-sm font-bold">{currentScene.caption}</p>
            <p className="text-[11px] text-sky-100 mt-0.5 line-clamp-2">
              {currentScene.voiceover}
            </p>
          </div>
          <span className="absolute top-2 left-2 bg-[#0072bc]/90 text-white text-[10px] font-bold px-2 py-0.5 rounded">
            Cảnh {activeIdx + 1}/{storyboard.scenes.length}
          </span>
        </div>
      )}

      {/* Thanh chọn nhanh từng cảnh */}
      <div className="grid grid-cols-3 gap-2">
        {storyboard.scenes.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => setActiveIdx(idx)}
            className={
              "rounded-lg border p-1.5 text-left transition cursor-pointer " +
              (idx === activeIdx
                ? "border-violet-600 bg-violet-50"
                : "border-slate-200 bg-white hover:border-violet-300")
            }
          >
            <p className="text-[10px] font-bold text-violet-700">Cảnh {idx + 1}</p>
            <p className="text-[11px] text-slate-700 truncate">{sc.caption}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold px-3.5 py-2 transition cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? "Tạm dừng" : "Phát xem trước"}</span>
        </button>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void handleExportWebm()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold px-3.5 py-2 transition cursor-pointer disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exporting ? "Đang dựng WebM..." : "Xuất Video .WebM"}</span>
        </button>
        {exportMsg && (
          <span className="text-[11px] font-medium text-violet-700">{exportMsg}</span>
        )}
      </div>
    </div>
  );
}
