import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { IMAGE_STYLE_PRESETS } from "../../../../lib/freeMediaHub";

export const maxDuration = 60;

export interface DecomposedTextBlock {
  text: string;
  xPct: number; // 0..1
  yPct: number; // 0..1
  wPct: number; // 0.05..1
  hPct: number; // 0.03..0.5
  color: string;
  bgColor?: string;
  fontSizeRatio: number; // tỷ lệ so với chiều cao ảnh (0.02..0.16)
  bold?: boolean;
  align?: "left" | "center" | "right";
}

interface VisionRequestBody {
  task?: "generative-fill" | "outpaint" | "decompose-ocr" | "text-to-image";
  imageBase64?: string; // không kèm prefix data:...;base64,
  mimeType?: string;
  prompt?: string;
  aspectRatio?: string;
  selectionDesc?: string;
  byokProvider?: "auto" | "gemini" | "openai" | "huggingface";
  byokKey?: string;
  imageEngine?: string;
  stylePreset?: string;
}

const IMAGE_EDIT_MODELS = [
  "gemini-nano-banana-2.1",
  "gemini-3.1-flash-image",
  "gemini-2.5-flash-image",
] as const;

const VISION_OCR_MODELS = [
  "gemini-4-hydrogen",
  "gemini-4-neon",
  "gemini-3.5-flash-lite",
] as const;

function cleanKey(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim().replace(/^["']|["']$/g, "");
}

function collectGeminiKeys(byokProvider?: string, byokKey?: string): string[] {
  const userKey = cleanKey(byokKey);
  const raw =
    byokProvider === "gemini" && userKey.length > 10
      ? [userKey]
      : [
          userKey,
          process.env.GEMINI_API_KEY,
          process.env.GEMINI_API_KEY_1,
          process.env.GEMINI_API_KEY_2,
          process.env.GEMINI_API_KEY_3,
          process.env.GEMINI_API_KEY_4,
          process.env.GEMINI_API_KEY_5,
        ];
  return Array.from(new Set(raw.map(cleanKey).filter((k) => k.length > 10)));
}

function extractImageFromInteraction(interaction: unknown): {
  data: string;
  mimeType: string;
} | null {
  const obj = interaction as {
    steps?: {
      type?: string;
      content?: { type?: string; data?: string; mime_type?: string }[];
    }[];
    outputs?: { type?: string; data?: string; mime_type?: string }[];
  };

  if (Array.isArray(obj.steps)) {
    for (const step of obj.steps) {
      if (step.type === "model_output" && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item.type === "image" && typeof item.data === "string" && item.data.length > 100) {
            return { data: item.data, mimeType: item.mime_type || "image/png" };
          }
        }
      }
    }
  }
  if (Array.isArray(obj.outputs)) {
    for (const item of obj.outputs) {
      if (item.type === "image" && typeof item.data === "string" && item.data.length > 100) {
        return { data: item.data, mimeType: item.mime_type || "image/png" };
      }
    }
  }
  return null;
}

function parseDecomposeJson(raw: string): {
  dominantBgColor: string;
  hasSubject: boolean;
  textBlocks: DecomposedTextBlock[];
} | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const s = cleaned.indexOf("{");
  const e = cleaned.lastIndexOf("}");
  if (s < 0 || e <= s) return null;
  try {
    const parsed = JSON.parse(cleaned.slice(s, e + 1)) as {
      dominantBgColor?: unknown;
      hasSubject?: unknown;
      textBlocks?: unknown;
    };
    const blocks: DecomposedTextBlock[] = Array.isArray(parsed.textBlocks)
      ? parsed.textBlocks
          .filter(
            (b): b is Record<string, unknown> =>
              Boolean(b && typeof b === "object" && typeof (b as { text?: unknown }).text === "string")
          )
          .map((b): DecomposedTextBlock => ({
            text: String(b.text).trim(),
            xPct: Math.max(0, Math.min(0.92, Number(b.xPct ?? 0.08))),
            yPct: Math.max(0, Math.min(0.92, Number(b.yPct ?? 0.1))),
            wPct: Math.max(0.08, Math.min(0.96, Number(b.wPct ?? 0.5))),
            hPct: Math.max(0.03, Math.min(0.45, Number(b.hPct ?? 0.1))),
            color:
              typeof b.color === "string" && b.color.startsWith("#")
                ? b.color
                : "#ffffff",
            bgColor:
              typeof b.bgColor === "string" && b.bgColor.startsWith("#")
                ? b.bgColor
                : "transparent",
            fontSizeRatio: Math.max(
              0.02,
              Math.min(0.14, Number(b.fontSizeRatio ?? 0.055))
            ),
            bold: b.bold !== false,
            align:
              b.align === "center" || b.align === "right" ? b.align : "left",
          }))
          .filter((b) => b.text.length > 0)
          .slice(0, 14)
      : [];

    return {
      dominantBgColor:
        typeof parsed.dominantBgColor === "string" &&
        parsed.dominantBgColor.startsWith("#")
          ? parsed.dominantBgColor
          : "#0f172a",
      hasSubject: parsed.hasSubject !== false,
      textBlocks: blocks,
    };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as VisionRequestBody;
    const task = body.task;
    const prompt = (body.prompt ?? "").trim();
    const byokKey = cleanKey(body.byokKey);
    // Nếu người dùng chưa dán key thật (>10 ký tự) thì luôn tự động dùng chế độ hệ thống ("auto")
    const byokProvider = byokKey.length > 10 ? (body.byokProvider ?? "auto") : "auto";
    const geminiKeys = collectGeminiKeys(byokProvider, byokKey);

    // ==================== 0. TEXT-TO-IMAGE (TẠO ẢNH TỪ VĂN BẢN) ====================
    if (task === "text-to-image") {
      if (!prompt) {
        return NextResponse.json(
          { ok: false, error: "Vui lòng nhập mô tả hình ảnh cần tạo." },
          { status: 400 }
        );
      }

      // Tự dịch & tối ưu prompt Tiếng Việt -> Tiếng Anh nhiếp ảnh (~0.8s) để FLUX.1-schnell vẽ chuẩn đẹp hơn hẳn
      let renderPrompt = prompt;
      if (/[\u00C0-\u1EF9]/.test(prompt) && geminiKeys.length > 0) {
        try {
          const translatorAi = new GoogleGenAI({
            apiKey: geminiKeys[0]!,
            httpOptions: { timeout: 5_000 },
          });
          const tr = await Promise.race([
            translatorAi.interactions.create({
              model: "gemini-3.5-flash-lite",
              store: false,
              input: `Translate and refine this Vietnamese image request into ONE concise, vivid, photorealistic or artistic English image-generation prompt (under 45 words, no quotes, no explanation): "${prompt}"`,
            }),
            new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 4_500)),
          ]);
          const translated = (tr.output_text || "").trim().replace(/^["']|["']$/g, "");
          if (translated.length >= 8 && translated.length <= 360) {
            renderPrompt = translated;
          }
        } catch {
          // giữ nguyên prompt gốc nếu dịch chậm
        }
      }

      const styleSuffix = IMAGE_STYLE_PRESETS.find(
        (s) => s.id === body.stylePreset
      )?.promptSuffix;
      if (styleSuffix && body.stylePreset !== "natural") {
        renderPrompt = `${renderPrompt}, ${styleSuffix}`;
      }

      // 0a. Nhánh Hugging Face FLUX.1-schnell ZeroGPU (Miễn phí 0đ, siêu nhanh ~4 giây!)
      const hfToken =
        byokProvider === "huggingface" && byokKey.length > 10
          ? byokKey
          : cleanKey(process.env.HF_TOKEN);
      let hfLastError = "";

      const resolveSize = (ratio?: string): [number, number] => {
        if (ratio === "16:9") return [1024, 576];
        if (ratio === "9:16") return [576, 1024];
        if (ratio === "3:4") return [768, 1024];
        if (ratio === "4:3") return [896, 672];
        return [832, 832];
      };

      const tryHuggingFace = async (): Promise<{
        imageDataUrl: string;
        usedModel: string;
      } | null> => {
        const isUserHf = byokProvider === "huggingface" && byokKey.length > 10;
        const [imgW, imgH] = resolveSize(body.aspectRatio);

        // Danh sách các Space FLUX.1-schnell ZeroGPU công khai dự phòng (đều chuẩn /gradio_api/call/infer)
        const ratioKey = body.aspectRatio || "1:1";
        const zImageRes: Record<string, string> = {
          "16:9": "1280x720 ( 16:9 )",
          "9:16": "720x1280 ( 9:16 )",
          "3:4": "864x1152 ( 3:4 )",
          "4:3": "1152x864 ( 4:3 )",
          "1:1": "1024x1024 ( 1:1 )",
        };
        const qwenRatio = ["1:1", "16:9", "9:16", "4:3", "3:4"].includes(ratioKey)
          ? ratioKey
          : "1:1";
        type SpaceDef = {
          id: string;
          base: string;
          endpoint: string;
          label: string;
          data: unknown[];
        };
        const allSpaces: SpaceDef[] = [
          {
            id: "flux-schnell",
            base: "https://black-forest-labs-flux-1-schnell.hf.space",
            endpoint: "infer",
            label: "FLUX.1-schnell (ZeroGPU 0đ)",
            data: [renderPrompt, 0, true, imgW, imgH, 4],
          },
          {
            id: "z-image-turbo",
            base: "https://tongyi-mai-z-image-turbo.hf.space",
            endpoint: "generate",
            label: "Z-Image-Turbo (0đ)",
            data: [renderPrompt, zImageRes[ratioKey] || zImageRes["1:1"], 42, 8, 3.0, true, null],
          },
          {
            id: "qwen-image",
            base: "https://qwen-qwen-image.hf.space",
            endpoint: "infer",
            label: "Qwen-Image (0đ)",
            data: [renderPrompt, 0, true, qwenRatio, 4.0, 30, false],
          },
          {
            id: "flux-merged",
            base: "https://multimodalart-flux-1-merged.hf.space",
            endpoint: "infer",
            label: "FLUX.1-merged (0đ)",
            data: [renderPrompt, 0, true, imgW, imgH, 3.5, 8],
          },
          {
            id: "flux-schnell-backup",
            base: "https://evalstate-flux1-schnell.hf.space",
            endpoint: "infer",
            label: "FLUX.1-schnell Backup (0đ)",
            data: [renderPrompt, 0, true, imgW, imgH, 4],
          },
          {
            id: "flux-dev",
            base: "https://black-forest-labs-flux-1-dev.hf.space",
            endpoint: "infer",
            label: "FLUX.1-dev (0đ)",
            data: [renderPrompt, 0, true, imgW, imgH, 3.5, 20],
          },
        ];
        const preferred = body.imageEngine && body.imageEngine !== "auto"
          ? allSpaces.filter((s) => s.id === body.imageEngine)
          : [];
        const zeroGpuSpaces: SpaceDef[] = [
          ...preferred,
          ...allSpaces.filter((s) => !preferred.includes(s)),
        ];

        // Thử chế độ công khai trước (tránh lỗi fine-grained token chạm quota Space), nếu fail mới thử kèm token
        const authModes: (string | null)[] = isUserHf
          ? [hfToken || null, null]
          : [null, hfToken.length > 10 ? hfToken : null];

        for (const space of zeroGpuSpaces) {
          for (const authTok of authModes) {
            try {
              const reqHeaders: Record<string, string> = {
                "Content-Type": "application/json",
                ...(authTok ? { Authorization: `Bearer ${authTok}` } : {}),
              };
              const getHeaders: Record<string, string> = authTok
                ? { Authorization: `Bearer ${authTok}` }
                : {};

              const callRes = await fetch(`${space.base}/gradio_api/call/${space.endpoint}`, {
                method: "POST",
                headers: reqHeaders,
                body: JSON.stringify({ data: space.data }),
                signal: AbortSignal.timeout(12_000),
              });
              if (!callRes.ok) {
                hfLastError = `Space HTTP ${callRes.status}`;
                continue;
              }
              const { event_id } = (await callRes.json()) as { event_id?: string };
              if (!event_id) continue;

              const sseRes = await fetch(
                `${space.base}/gradio_api/call/${space.endpoint}/${event_id}`,
                {
                  headers: getHeaders,
                  signal: AbortSignal.timeout(26_000),
                }
              );
              if (!sseRes.ok) {
                hfLastError = `Space SSE HTTP ${sseRes.status}`;
                continue;
              }
              const sseTxt = await sseRes.text();
              if (/event:\s*error/i.test(sseTxt)) {
                hfLastError = "ZeroGPU Space tạm bận hoặc chạm giới hạn phiên";
                continue;
              }
              const dataLines = sseTxt
                .split(/\r?\n/)
                .filter((ln) => ln.startsWith("data:"));
              const lastData = dataLines[dataLines.length - 1]
                ?.replace(/^data:\s*/, "")
                .trim();
              if (lastData && lastData.startsWith("[")) {
                type FileLike = { url?: string; path?: string; image?: FileLike };
                const arr = JSON.parse(lastData) as unknown[];
                let first = arr[0] as FileLike | FileLike[] | undefined;
                if (Array.isArray(first)) first = first[0];
                const fileObj: FileLike | undefined = first?.image || first;
                const fileUrl =
                  fileObj?.url ||
                  (fileObj?.path ? `${space.base}/gradio_api/file=${fileObj.path}` : "");
                if (fileUrl) {
                  const imgRes = await fetch(fileUrl, {
                    headers: getHeaders,
                    signal: AbortSignal.timeout(12_000),
                  });
                  if (imgRes.ok) {
                    const ct = (imgRes.headers.get("content-type") || "image/webp").split(";")[0];
                    const buf = Buffer.from(await imgRes.arrayBuffer());
                    if (buf.byteLength > 2000) {
                      return {
                        imageDataUrl: `data:${ct};base64,${buf.toString("base64")}`,
                        usedModel: space.label,
                      };
                    }
                  }
                }
              }
            } catch (err) {
              hfLastError =
                err instanceof Error ? err.message.slice(0, 120) : "Timeout FLUX ZeroGPU";
            }
          }
        }

        // Dự phòng nếu có HF PRO / pre-paid credits (fal-ai router)
        if (hfToken.length > 10) {
          try {
            const res = await fetch(
              "https://router.huggingface.co/fal-ai/fal-ai/flux/schnell",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${hfToken}`,
                },
                body: JSON.stringify({ prompt: renderPrompt }),
                signal: AbortSignal.timeout(15_000),
              }
            );
            if (res.ok) {
              const j = (await res.json()) as {
                images?: { url?: string }[];
              };
              const url = j.images?.[0]?.url;
              if (url) {
                const imgRes = await fetch(url, { signal: AbortSignal.timeout(12_000) });
                if (imgRes.ok) {
                  const ct = (imgRes.headers.get("content-type") || "image/jpeg").split(";")[0];
                  const buf = Buffer.from(await imgRes.arrayBuffer());
                  if (buf.byteLength > 2000) {
                    return {
                      imageDataUrl: `data:${ct};base64,${buf.toString("base64")}`,
                      usedModel: isUserHf ? "BYOK HF fal-ai (FLUX)" : "HF fal-ai (FLUX)",
                    };
                  }
                }
              }
            }
          } catch {
            // bỏ qua
          }
        }
        return null;
      };

      if (byokProvider === "huggingface") {
        if (byokKey.length <= 10) {
          return NextResponse.json({
            ok: false,
            error:
              "⚠️ Bạn đang chọn 'HF Free (Ảnh 0đ)' nhưng chưa dán token hf_... vào ô BYOK!",
          });
        }
        const hfRes = await tryHuggingFace();
        if (hfRes) {
          return NextResponse.json({ ok: true, ...hfRes });
        }
        return NextResponse.json({
          ok: false,
          error: `⚠️ Máy chủ tạo ảnh đang tạm bận (${hfLastError || "vui lòng thử lại sau vài giây"}).`,
        });
      }

      // Chế độ tự động: luôn ưu tiên cụm đa Space FLUX.1-schnell ZeroGPU 0đ (không phụ thuộc Gemini Free Tier limit: 0)
      if (byokProvider === "auto") {
        const hfRes = await tryHuggingFace();
        if (hfRes) {
          return NextResponse.json({ ok: true, ...hfRes });
        }
      }

      // 0b. Nhánh BYOK OpenAI (gpt-image-1 / dall-e-3) nếu người dùng chọn OpenAI Key
      if (byokProvider === "openai" && byokKey.length > 10) {
        let openAiErr = "";
        for (const openAiModel of ["gpt-image-1", "dall-e-3"] as const) {
          try {
            const res = await fetch("https://api.openai.com/v1/images/generations", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${byokKey}`,
              },
              body: JSON.stringify({
                model: openAiModel,
                prompt,
                size: "1024x1024",
                ...(openAiModel === "dall-e-3" ? { response_format: "b64_json" } : {}),
              }),
              signal: AbortSignal.timeout(28_000),
            });
            if (res.ok) {
              const data = (await res.json()) as {
                data?: { b64_json?: string; url?: string }[];
              };
              const b64 = data.data?.[0]?.b64_json;
              if (b64 && b64.length > 100) {
                return NextResponse.json({
                  ok: true,
                  imageDataUrl: `data:image/png;base64,${b64}`,
                  usedModel: `BYOK OpenAI (${openAiModel})`,
                });
              }
            } else {
              openAiErr = `HTTP ${res.status}: ${(await res.text()).slice(0, 120)}`;
            }
          } catch (err) {
            openAiErr = err instanceof Error ? err.message.slice(0, 100) : "Lỗi OpenAI";
          }
        }
        return NextResponse.json({
          ok: false,
          error: `⚠️ OpenAI Key chưa tạo được ảnh (${openAiErr || "kiểm tra số dư/quyền key"}).`,
        });
      }

      // 0c. Nhánh Gemini Nano Banana (v1beta + fail-fast chống 504 Timeout trên Vercel!)
      let lastErrDetail = "";
      let isFreeTierLimitZero = false;
      const deadline = Date.now() + 26_000;
      const fullPrompt = `${prompt}. High quality, crisp details, balanced natural lighting, no unwanted text watermark.`;
      const keysToTry =
        byokProvider === "gemini" && byokKey.length > 10
          ? [byokKey]
          : geminiKeys.slice(0, 2);

      outerGemini: for (const apiKey of keysToTry) {
        if (Date.now() > deadline) break;
        const isUserKey = Boolean(byokKey && apiKey === byokKey);
        const ai = new GoogleGenAI({
          apiKey,
          apiVersion: "v1beta",
          httpOptions: { timeout: 14_000 },
        });
        for (const modelName of IMAGE_EDIT_MODELS) {
          if (Date.now() > deadline) break outerGemini;
          try {
            const interaction = await Promise.race([
              ai.interactions.create({
                model: modelName,
                response_modalities: ["image"],
                store: false,
                input: fullPrompt,
              }),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error("Quá thời gian chờ model tạo ảnh")), 14_000)
              ),
            ]);
            const img = extractImageFromInteraction(interaction);
            if (img) {
              return NextResponse.json({
                ok: true,
                imageDataUrl: `data:${img.mimeType};base64,${img.data}`,
                usedModel: isUserKey ? `BYOK Gemini (${modelName})` : modelName,
              });
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : "Lỗi kết nối model ảnh";
            lastErrDetail = msg.slice(0, 140);
            if (/limit:\s*0|free tier/i.test(msg)) {
              isFreeTierLimitZero = true;
              // Nếu là khóa Free Tier bị Google chặn limit: 0 -> thoát nhanh sau 1 lần để không treo 60s gây 504!
              if (!isUserKey) break outerGemini;
            }
          }
        }
      }

      // Self-Healing: Nếu Gemini BYOK bị Free Tier limit: 0 thì tự cứu sang cụm FLUX ZeroGPU 0đ luôn
      if (byokProvider !== "auto") {
        const hfFallback = await tryHuggingFace();
        if (hfFallback) {
          return NextResponse.json({ ok: true, ...hfFallback });
        }
      }

      return NextResponse.json({
        ok: false,
        error: hfLastError
          ? `⚠️ Máy chủ tạo ảnh AI đang tạm bận (${hfLastError}). Bạn hãy bấm Gửi lại sau vài giây nhé!`
          : isFreeTierLimitZero
            ? "⚠️ Khóa Gemini miễn phí đang bị Google giới hạn tạo ảnh và máy chủ FLUX 0đ tạm quá tải. Vui lòng thử lại sau vài giây!"
            : `⚠️ Hiện chưa tạo được ảnh (${lastErrDetail || "máy chủ đang bận"}). Vui lòng thử lại sau vài giây nhé!`,
      });
    }

    const imageBase64 = (body.imageBase64 ?? "").trim();
    const mimeType = body.mimeType || "image/jpeg";

    if (!task || imageBase64.length < 100) {
      return NextResponse.json(
        { ok: false, error: "Thiếu dữ liệu ảnh hoặc loại tác vụ AI." },
        { status: 400 }
      );
    }

    if (geminiKeys.length === 0) {
      return NextResponse.json({
        ok: false,
        fallbackLocal: true,
        error:
          "Chưa có GEMINI_API_KEY (hoặc bạn có thể dán key cá nhân vào mục BYOK). Đang chuyển sang chế độ xử lý cục bộ 0đ!",
      });
    }

    // ==================== 1. DECOMPOSE-OCR (BUNG ẢNH PHẲNG THÀNH ĐA LỚP) ====================
    if (task === "decompose-ocr") {
      const ocrPrompt = `Phân tích hình ảnh thiết kế/poster/ảnh bìa này để "bung" thành các lớp chỉnh sửa được (Decompose-to-Layers).
CHỈ TRẢ VỀ 1 KHỐI JSON HỢP LỆ duy nhất:
{
  "dominantBgColor": "#hex màu nền chủ đạo",
  "hasSubject": true hoặc false (có người/vật thể nổi bật để tách lớp riêng hay không),
  "textBlocks": [
    {
      "text": "Nội dung chữ chính xác 100% (giữ tiếng Việt có dấu)",
      "xPct": 0.08,
      "yPct": 0.12,
      "wPct": 0.55,
      "hPct": 0.10,
      "color": "#hex màu chữ",
      "bgColor": "transparent hoặc #hex nếu chữ nằm trong hộp nút màu",
      "fontSizeRatio": 0.06,
      "bold": true,
      "align": "left|center|right"
    }
  ]
}
Lưu ý: xPct, yPct, wPct, hPct là tọa độ chuẩn hóa trong khoảng 0..1 theo kích thước ảnh. Gộp các dòng thuộc cùng một tiêu đề thành 1 block (ngăn bằng \\n). Nếu ảnh không có chữ nào thì trả textBlocks: [].`;

      for (const apiKey of geminiKeys) {
        const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 24_000 } });
        for (const modelName of VISION_OCR_MODELS) {
          try {
            const interaction = await ai.interactions.create({
              model: modelName,
              store: false,
              input: [
                { type: "image", data: imageBase64, mime_type: mimeType },
                { type: "text", text: ocrPrompt },
              ],
            });
            const parsed = parseDecomposeJson(interaction.output_text || "");
            if (parsed) {
              return NextResponse.json({
                ok: true,
                ...parsed,
                usedModel: modelName,
              });
            }
          } catch {
            // thử model / key tiếp theo
          }
        }
      }

      return NextResponse.json({
        ok: false,
        fallbackLocal: true,
        error:
          "AI Vision OCR tạm thời bận — hệ thống sẽ vẫn tách Chủ thể & Hậu cảnh cục bộ 0đ cho bạn!",
      });
    }

    // ==================== 2. GENERATIVE FILL / INPAINT & OUTPAINT ====================
    const editInstruction =
      task === "outpaint"
        ? `Mở rộng khung ảnh (Outpainting) liền mạch, tự nhiên vào toàn bộ phần viền màu trắng/xám xung quanh ảnh gốc. Giữ nguyên 100% nội dung, ánh sáng, phối cảnh của bức ảnh ở trung tâm. ${prompt ? `Yêu cầu bổ sung: ${prompt}` : "Tự suy luận bối cảnh thiên nhiên/phòng/nền khớp hoàn toàn với ảnh gốc."}`
        : `Chỉnh sửa ảnh chuyên nghiệp (Photoshop Generative Fill / Inpainting). Trong ảnh có vùng được đánh dấu khung/màu đỏ bán trong suốt${body.selectionDesc ? ` (${body.selectionDesc})` : ""}. HÃY CHỈ THAY ĐỔI ĐÚNG BÊN TRONG VÙNG ĐƯỢC ĐÁNH DẤU đó theo yêu cầu: "${prompt || "Xóa sạch vật thể trong vùng chọn và lấp đầy bằng hậu cảnh xung quanh thật tự nhiên"}". Giữ nguyên 100% mọi chi tiết, ánh sáng, màu sắc ngoài vùng chọn và xóa bỏ mọi nét viền đánh dấu đỏ.`;

    for (const apiKey of geminiKeys) {
      const ai = new GoogleGenAI({
        apiKey,
        apiVersion: "v1beta",
        httpOptions: { timeout: 38_000 },
      });
      for (const modelName of IMAGE_EDIT_MODELS) {
        try {
          const interaction = await ai.interactions.create({
            model: modelName,
            response_modalities: ["image"],
            store: false,
            input: [
              { type: "image", data: imageBase64, mime_type: mimeType },
              { type: "text", text: editInstruction },
            ],
          });
          const img = extractImageFromInteraction(interaction);
          if (img) {
            return NextResponse.json({
              ok: true,
              imageDataUrl: `data:${img.mimeType};base64,${img.data}`,
              usedModel: modelName,
            });
          }
        } catch {
          // thử model / key tiếp theo
        }
      }
    }

    return NextResponse.json({
      ok: false,
      fallbackLocal: true,
      error:
        "Mô hình tạo ảnh AI (Nano Banana) đang bận hoặc hết hạn mức key hiện tại — bạn có thể dán Gemini API Key vào mục BYOK hoặc dùng công cụ Content-Aware 0đ cục bộ!",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Lỗi máy chủ khi xử lý AI Vision / Image." },
      { status: 500 }
    );
  }
}
