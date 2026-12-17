import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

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
  byokProvider?: "auto" | "gemini" | "openai";
  byokKey?: string;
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
    const byokProvider = body.byokProvider ?? "auto";
    const byokKey = cleanKey(body.byokKey);
    const geminiKeys = collectGeminiKeys(byokProvider, byokKey);

    // ==================== 0. TEXT-TO-IMAGE (TẠO ẢNH TỪ VĂN BẢN) ====================
    if (task === "text-to-image") {
      if (!prompt) {
        return NextResponse.json(
          { ok: false, error: "Vui lòng nhập mô tả hình ảnh cần tạo." },
          { status: 400 }
        );
      }

      // 0a. Nhánh BYOK OpenAI (gpt-image-1 / dall-e-3) nếu người dùng chọn OpenAI Key
      if (byokProvider === "openai" && byokKey.length > 10) {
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
            }
          } catch {
            // thử model tiếp theo
          }
        }
      }

      // 0b. Nhánh Gemini Nano Banana (BYOK Gemini Key -> xoay vòng GEMINI_API_KEY..5)
      let lastErrDetail = "";
      const fullPrompt = `${prompt}. High quality, crisp details, balanced natural lighting, no unwanted text watermark.`;
      for (const apiKey of geminiKeys) {
        const isUserKey = Boolean(byokKey && apiKey === byokKey);
        const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 42_000 } });
        for (const modelName of IMAGE_EDIT_MODELS) {
          try {
            const interaction = await ai.interactions.create({
              model: modelName,
              response_modalities: ["image"],
              store: false,
              input: fullPrompt,
            });
            const img = extractImageFromInteraction(interaction);
            if (img) {
              return NextResponse.json({
                ok: true,
                imageDataUrl: `data:${img.mimeType};base64,${img.data}`,
                usedModel: isUserKey ? `BYOK Gemini (${modelName})` : modelName,
              });
            }
          } catch (err) {
            lastErrDetail =
              err instanceof Error ? err.message.slice(0, 140) : "Lỗi kết nối model ảnh";
          }
        }
      }

      return NextResponse.json({
        ok: false,
        error:
          geminiKeys.length === 0
            ? "Chưa có Gemini/OpenAI API Key để tạo ảnh — hãy bấm nút BYOK và dán API Key của bạn!"
            : `Không tạo được ảnh từ API Key hiện tại (${lastErrDetail || "hết hạn mức tạo ảnh của Google AI"}). Hãy dán Gemini Key (đã bật tạo ảnh) hoặc OpenAI Key vào nút BYOK!`,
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
      const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 38_000 } });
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
