import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type { FreeVideoEngineId } from "../../../../lib/freeMediaHub";

export const maxDuration = 60;

interface VideoRequestBody {
  task?: "text-to-video" | "image-to-video" | "optimize-prompt";
  prompt?: string;
  imageDataUrl?: string; // data:image/...;base64,... (tùy chọn cho Image-to-Video)
  engine?: FreeVideoEngineId;
  aspectRatio?: "16:9" | "9:16" | "1:1";
  durationSec?: number;
  targetStudio?: string;
}

function cleanKey(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim().replace(/^["']|["']$/g, "");
}

function getFirstGeminiKey(): string {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
  ];
  for (const k of candidates) {
    const cleaned = cleanKey(k);
    if (cleaned.length > 10) return cleaned;
  }
  return "";
}

async function refineEnglishPrompt(
  rawPrompt: string,
  mode: "video" | "studio",
  studioHint?: string
): Promise<string> {
  const key = getFirstGeminiKey();
  if (!key) return rawPrompt;
  try {
    const ai = new GoogleGenAI({ apiKey: key, httpOptions: { timeout: 6_000 } });
    const instruction =
      mode === "studio"
        ? `Rewrite this Vietnamese creative request into ONE polished, production-ready English prompt tailored for ${studioHint || "modern AI image/video generator"} (under 65 words, vivid visuals, lighting, camera motion if video, no quotes, no preamble): "${rawPrompt}"`
        : `Translate and refine this Vietnamese video request into ONE concise, vivid cinematic English video-generation prompt with smooth camera motion and natural physics (under 45 words, no quotes, no explanation): "${rawPrompt}"`;
    const res = await Promise.race([
      ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        store: false,
        input: instruction,
      }),
      new Promise<never>((_, rej) =>
        setTimeout(() => rej(new Error("timeout")), 5_500)
      ),
    ]);
    const out = (res.output_text || "").trim().replace(/^["']|["']$/g, "");
    if (out.length >= 8 && out.length <= 480) return out;
  } catch {
    // Giữ nguyên prompt gốc nếu dịch chậm
  }
  return rawPrompt;
}

async function uploadDataUrlToGradio(
  spaceBase: string,
  imageDataUrl: string
): Promise<{ path: string; url: string; orig_name: string; mime_type: string; meta: { _type: "gradio.FileData" } } | null> {
  const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match || !match[2]) return null;
  const mime = match[1] || "image/jpeg";
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  const bytes = Buffer.from(match[2], "base64");
  const form = new FormData();
  form.append("files", new Blob([bytes], { type: mime }), `input.${ext}`);

  const upRes = await fetch(`${spaceBase}/gradio_api/upload`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(12_000),
  });
  if (!upRes.ok) return null;
  const paths = (await upRes.json()) as string[];
  const uploadedPath = paths[0];
  if (!uploadedPath) return null;
  return {
    path: uploadedPath,
    url: `${spaceBase}/gradio_api/file=${uploadedPath}`,
    orig_name: `input.${ext}`,
    mime_type: mime,
    meta: { _type: "gradio.FileData" },
  };
}

function extractVideoUrlFromSse(sseTxt: string, spaceBase: string): string | null {
  if (/event:\s*error/i.test(sseTxt)) return null;
  const dataLines = sseTxt
    .split(/\r?\n/)
    .filter((ln) => ln.startsWith("data:"));
  const lastData = dataLines[dataLines.length - 1]
    ?.replace(/^data:\s*/, "")
    .trim();
  if (!lastData || !lastData.startsWith("[")) return null;
  try {
    const arr = JSON.parse(lastData) as unknown[];
    const first = arr[0] as
      | {
          url?: string;
          path?: string;
          video?: { url?: string; path?: string };
        }
      | undefined;
    if (!first) return null;
    const directUrl = first.video?.url || first.url;
    if (directUrl && directUrl.startsWith("http")) return directUrl;
    const path = first.video?.path || first.path;
    if (path) return `${spaceBase}/gradio_api/file=${path}`;
  } catch {
    return null;
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as VideoRequestBody;
    const task = body.task || "text-to-video";
    const prompt = (body.prompt || "").trim();

    // 1. Tối ưu prompt tiếng Việt -> tiếng Anh chuẩn cho các Studio miễn phí bên ngoài (Kling, Veo, Leonardo, Ideogram...)
    if (task === "optimize-prompt") {
      if (!prompt) {
        return NextResponse.json(
          { ok: false, error: "Vui lòng nhập ý tưởng cần tối ưu." },
          { status: 400 }
        );
      }
      const optimized = await refineEnglishPrompt(
        prompt,
        "studio",
        body.targetStudio
      );
      return NextResponse.json({ ok: true, optimizedPrompt: optimized });
    }

    if (!prompt && !body.imageDataUrl) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng nhập mô tả video hoặc đính kèm ảnh nguồn." },
        { status: 400 }
      );
    }

    const englishPrompt = await refineEnglishPrompt(
      prompt || "smooth natural cinematic camera motion bringing this scene alive",
      "video"
    );
    const engine: FreeVideoEngineId = body.engine || "ltx-video";
    const ratio = body.aspectRatio || "16:9";
    const [vidW, vidH] =
      ratio === "9:16" ? [480, 704] : ratio === "1:1" ? [576, 576] : [704, 512];
    const duration = Math.max(2, Math.min(4, Number(body.durationSec) || 2.5));
    const errors: string[] = [];

    // 2. Nhánh Wan 2.2 Faster AOTI (Chuyên Image-to-Video điện ảnh 0đ)
    if (
      body.imageDataUrl &&
      (engine === "wan2.2-faster" || task === "image-to-video")
    ) {
      const wanBase = "https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space";
      try {
        const uploaded = await uploadDataUrlToGradio(wanBase, body.imageDataUrl);
        if (uploaded) {
          const callRes = await fetch(`${wanBase}/gradio_api/call/generate_video`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              data: [
                uploaded,
                englishPrompt,
                6,
                "worst quality, blurry, jittery, distorted, watermark, deformed hands",
                Math.min(3.5, Math.max(2, duration)),
                1,
                1,
                42,
                true,
              ],
            }),
            signal: AbortSignal.timeout(14_000),
          });
          if (callRes.ok) {
            const { event_id } = (await callRes.json()) as { event_id?: string };
            if (event_id) {
              const sseRes = await fetch(
                `${wanBase}/gradio_api/call/generate_video/${event_id}`,
                { signal: AbortSignal.timeout(40_000) }
              );
              if (sseRes.ok) {
                const videoUrl = extractVideoUrlFromSse(
                  await sseRes.text(),
                  wanBase
                );
                if (videoUrl) {
                  return NextResponse.json({
                    ok: true,
                    videoUrl,
                    usedModel: "Wan 2.2 Faster AOTI (MP4 0đ)",
                    refinedPrompt: englishPrompt,
                  });
                }
              }
            }
          }
          errors.push("Wan 2.2 tạm bận hàng đợi");
        }
      } catch (err) {
        errors.push(
          err instanceof Error ? `Wan 2.2: ${err.message.slice(0, 80)}` : "Wan 2.2 timeout"
        );
      }
    }

    // 3. Nhánh LTX-Video Distilled (Text-to-Video & Image-to-Video siêu tốc 0đ -> .MP4 thật)
    const ltxBase = "https://lightricks-ltx-video-distilled.hf.space";
    try {
      const uploadedLtx = body.imageDataUrl
        ? await uploadDataUrlToGradio(ltxBase, body.imageDataUrl)
        : null;
      const endpoint = uploadedLtx ? "image_to_video" : "text_to_video";
      const modeStr = uploadedLtx ? "image-to-video" : "text-to-video";

      const callRes = await fetch(`${ltxBase}/gradio_api/call/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [
            englishPrompt,
            "worst quality, inconsistent motion, blurry, jittery, distorted",
            uploadedLtx,
            null,
            vidH,
            vidW,
            modeStr,
            Math.round(duration),
            9,
            42,
            true,
            1,
            true,
          ],
        }),
        signal: AbortSignal.timeout(14_000),
      });
      if (callRes.ok) {
        const { event_id } = (await callRes.json()) as { event_id?: string };
        if (event_id) {
          const sseRes = await fetch(
            `${ltxBase}/gradio_api/call/${endpoint}/${event_id}`,
            { signal: AbortSignal.timeout(42_000) }
          );
          if (sseRes.ok) {
            const videoUrl = extractVideoUrlFromSse(
              await sseRes.text(),
              ltxBase
            );
            if (videoUrl) {
              return NextResponse.json({
                ok: true,
                videoUrl,
                usedModel: uploadedLtx
                  ? "LTX-Video Distilled (Ảnh→Video MP4 0đ)"
                  : "LTX-Video Distilled (Video AI MP4 0đ)",
                refinedPrompt: englishPrompt,
              });
            }
          }
        }
      }
      errors.push("LTX-Video tạm bận hàng đợi");
    } catch (err) {
      errors.push(
        err instanceof Error ? `LTX-Video: ${err.message.slice(0, 80)}` : "LTX-Video timeout"
      );
    }

    return NextResponse.json({
      ok: false,
      error: `Máy chủ video AI miễn phí đang quá tải hoặc đã hết lượt GPU trong ngày (${errors.join(" • ") || "hết thời gian chờ"}). Bạn thử lại sau ít phút, hoặc dùng nút "Tạo video" trong menu + của iChat (storyboard 3 cảnh, xuất .WebM), hoặc mở tab "Studio miễn phí" để dùng Kling, Hailuo, Veo.`,
      refinedPrompt: englishPrompt,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Lỗi máy chủ tạo video AI.",
      },
      { status: 500 }
    );
  }
}
