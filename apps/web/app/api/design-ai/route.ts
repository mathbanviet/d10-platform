import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export interface DesignAiAction {
  type:
    | "adjust_color"
    | "apply_filter"
    | "add_text"
    | "update_text"
    | "set_background"
    | "layer_style"
    | "smart_harmonize"
    | "remove_bg"
    | "add_shape"
    | "lut_preset"
    | "generate_image";
  // adjust_color
  brightness?: number;
  contrast?: number;
  saturation?: number;
  hue?: number;
  gamma?: number;
  redShift?: number;
  greenShift?: number;
  blueShift?: number;
  // apply_filter
  filterId?: string;
  // add_text / update_text
  text?: string;
  xRatio?: number;
  yRatio?: number;
  wRatio?: number;
  hRatio?: number;
  fontSize?: number;
  color?: string;
  bgColor?: string;
  warp?: "none" | "arc" | "wave" | "flag";
  align?: "left" | "center" | "right";
  bold?: boolean;
  // set_background
  fromColor?: string;
  toColor?: string;
  // layer_style
  preset?: string;
  // smart_harmonize
  intensity?: number;
  // add_shape
  shape?: "rect" | "circle" | "star" | "arrow" | "badge";
  fill?: string;
  // lut_preset
  lut?: string;
  // generate_image (Text-to-Image)
  imagePrompt?: string;
  layerName?: string;
  aspectRatio?: string;
}

interface DesignAiRequestBody {
  prompt?: string;
  mode?: "ps26" | "design26" | "batch-csv";
  docSummary?: string;
  headers?: string[];
  rowCount?: number;
  byokProvider?: "auto" | "gemini" | "openai";
  byokKey?: string;
}

const FALLBACK_GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
] as const;

function cleanKey(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim().replace(/^["']|["']$/g, "");
}

const SYSTEM_PROMPT = `Bạn là AI Copilot điều khiển trực tiếp phần mềm đồ họa Photosop 26 pro & Design 26 Pro qua JSON.
CHỈ TRẢ VỀ DUY NHẤT 1 KHỐI JSON HỢP LỆ (không markdown, không giải thích thừa ngoài JSON) theo cấu trúc:
{
  "explanation": "Mô tả ngắn bằng tiếng Việt 1-2 câu về những gì AI vừa áp dụng",
  "actions": [ ...danh sách 1 đến 4 hành động... ]
}

Các loại action hợp lệ:
1. {"type":"adjust_color","brightness":-80..80,"contrast":-80..80,"saturation":-100..100,"hue":-180..180,"gamma":0.4..2.2,"redShift":-50..50,"greenShift":-50..50,"blueShift":-50..50}
2. {"type":"apply_filter","filterId":"gaussian-blur|motion-blur|radial-blur|sharpen|invert|desaturate|auto-contrast|auto-tone|auto-color|posterize|threshold|noise|pixelate|wave|twirl|spherize|clouds|lens-flare|emboss|find-edges|solarize|oil-paint|vignette|3d-extrude|3d-anaglyph|3d-perspective"}
3. {"type":"add_text","text":"Nội dung","xRatio":0.06..0.85,"yRatio":0.06..0.85,"fontSize":20..120,"color":"#ffffff","bgColor":"transparent","warp":"none|arc|wave|flag","bold":true}
4. {"type":"update_text","text":"...","xRatio":0..0.9,"yRatio":0..0.9,"fontSize":20..120,"color":"#fde047","align":"left|center|right"}
5. {"type":"set_background","fromColor":"#0f172a","toColor":"#0284c7"}
6. {"type":"layer_style","preset":"soft-shadow|deep-shadow|neon-cyan|neon-gold|neon-pink|neon-emerald|white-glow|red-fire|blue-shadow|none"}
7. {"type":"smart_harmonize","intensity":0.3..1.0}
8. {"type":"remove_bg"}
9. {"type":"add_shape","shape":"rect|circle|star|arrow|badge","fill":"#facc15","xRatio":0.1..0.8,"yRatio":0.1..0.8,"wRatio":0.15..0.5,"hRatio":0.1..0.4}
10. {"type":"lut_preset","lut":"studio-bright|cinema-teal|vintage-warm|bw-contrast|golden-hour|duotone-d10|hdr-pop|none"}
11. {"type":"generate_image","imagePrompt":"Detailed English prompt describing subject, lighting, photography style, high quality","layerName":"Tên lớp ngắn gọn tiếng Việt","aspectRatio":"16:9|1:1|3:4|4:3|9:16"}

Quy tắc:
- QUAN TRỌNG NHẤT: Nếu người dùng yêu cầu TẠO ẢNH, VẼ ẢNH, TẠO HÌNH, SINH ẢNH mới (ví dụ "tạo ảnh 1 cô gái hàn", "vẽ phong cảnh Đà Lạt", "tạo hình con mèo", "ảnh sản phẩm..."), BẮT BUỘC dùng action "generate_image" với "imagePrompt" mô tả thật đẹp, chi tiết bằng tiếng Anh (nhiếp ảnh chân thực hoặc minh họa đúng yêu cầu). TUYỆT ĐỐI KHÔNG dùng add_text để viết chữ thay cho ảnh!
- Nếu người dùng nhắc "điện ảnh / cinema" trên ảnh sẵn có, kết hợp adjust_color (contrast +18, saturation -8, blueShift +12, brightness -12) + apply_filter vignette (hoặc lut_preset cinema-teal).
- Nếu nhắc "khớp ánh sáng / bóng đổ / hòa nền / harmonize", dùng smart_harmonize.
- Nếu nhắc "tách nền / xóa phông", dùng remove_bg.
- Nếu nhắc "thêm chữ / tiêu đề / viết chữ" ở góc trên trái -> xRatio: 0.06, yRatio: 0.08; giữa -> xRatio: 0.25, yRatio: 0.42; dưới -> xRatio: 0.15, yRatio: 0.78.`;

function extractJsonObject(raw: string): {
  explanation: string;
  actions: DesignAiAction[];
} | null {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1)) as {
      explanation?: unknown;
      actions?: unknown;
    };
    if (!Array.isArray(parsed.actions)) return null;
    const validActions = parsed.actions.filter(
      (a): a is DesignAiAction =>
        Boolean(a && typeof a === "object" && typeof (a as { type?: unknown }).type === "string")
    );
    if (validActions.length === 0) return null;
    return {
      explanation:
        typeof parsed.explanation === "string" && parsed.explanation.trim()
          ? parsed.explanation.trim()
          : "AI Copilot đã phân tích và áp dụng chỉnh sửa theo yêu cầu của bạn.",
      actions: validActions.slice(0, 6),
    };
  } catch {
    return null;
  }
}

/** Bộ phân tích ý định tiếng Việt cục bộ 0đ (Self-Healing fallback khi không có mạng / hết quota) */
function localIntentFallback(prompt: string): {
  explanation: string;
  actions: DesignAiAction[];
} {
  const p = prompt.toLowerCase();
  const actions: DesignAiAction[] = [];
  const notes: string[] = [];

  // Ưu tiên nhận diện ý định TẠO ẢNH MỚI (Text-to-Image)
  if (
    /(tạo\s*(hình\s*)?ảnh|tạo\s*hình|vẽ\s*(cho|giúp|1|một|hình|ảnh|bức)|sinh\s*ảnh|generate\s*image)/i.test(
      p
    ) &&
    !p.includes("chữ") &&
    !p.includes("hiệu ứng")
  ) {
    return {
      explanation: `Đang khởi tạo hình ảnh AI từ mô tả: "${prompt}" và chèn thành Layer ảnh mới.`,
      actions: [
        {
          type: "generate_image",
          imagePrompt: `High-quality detailed photograph or illustration: ${prompt}. Natural studio lighting, crisp focus, rich realistic textures, no text watermark.`,
          layerName: prompt.slice(0, 26),
          aspectRatio: "16:9",
        },
      ],
    };
  }

  if (/(tách nền|xóa phông|xoa phong|tach nen|remove bg)/.test(p)) {
    actions.push({ type: "remove_bg" });
    notes.push("tách nền AI trong suốt");
  }
  if (/(khớp sáng|hòa nền|bóng đổ 3d|harmonize|bong do|đổ bóng thực)/.test(p)) {
    actions.push({ type: "smart_harmonize", intensity: 0.75 });
    notes.push("tự khớp ánh sáng nền & tạo bóng đổ 3D");
  }
  if (/(điện ảnh|dien anh|cinema|phim)/.test(p)) {
    actions.push({
      type: "adjust_color",
      brightness: p.includes("tối") ? -15 : -8,
      contrast: 18,
      saturation: -10,
      blueShift: 12,
      redShift: -4,
    });
    actions.push({ type: "apply_filter", filterId: "vignette" });
    actions.push({ type: "lut_preset", lut: "cinema-teal" });
    notes.push("chỉnh tone màu điện ảnh + tối góc Vignette");
  } else if (/(nắng vàng|hoàng hôn|ấm áp|am ap|vintage|cổ điển)/.test(p)) {
    actions.push({
      type: "adjust_color",
      brightness: 6,
      contrast: 10,
      saturation: 14,
      redShift: 16,
      blueShift: -12,
    });
    actions.push({ type: "lut_preset", lut: "golden-hour" });
    notes.push("tăng tông nắng vàng ấm áp");
  } else if (/(đen trắng|den trang|b&w|grayscale)/.test(p)) {
    actions.push({ type: "apply_filter", filterId: "desaturate" });
    actions.push({ type: "apply_filter", filterId: "auto-contrast" });
    notes.push("chuyển đen trắng tương phản nghệ thuật");
  } else if (/(sáng hơn|sang hon|tăng sáng)/.test(p)) {
    actions.push({ type: "adjust_color", brightness: 18, contrast: 8 });
    notes.push("tăng độ sáng +18%");
  } else if (/(tối hơn|toi hon|giảm sáng)/.test(p)) {
    actions.push({ type: "adjust_color", brightness: -18, contrast: 10 });
    notes.push("giảm độ sáng -18%");
  }

  if (/(sắc nét|sac net|làm nét|sharpen|hd)/.test(p)) {
    actions.push({ type: "apply_filter", filterId: "sharpen" });
    notes.push("làm sắc nét Unsharp Mask HD");
  }
  if (/(sơn dầu|son dau|tranh vẽ|oil)/.test(p)) {
    actions.push({ type: "apply_filter", filterId: "oil-paint" });
    notes.push("áp hiệu ứng tranh sơn dầu");
  }
  if (/(3d|đùn khối|anaglyph)/.test(p)) {
    actions.push({
      type: "apply_filter",
      filterId: p.includes("đỏ") || p.includes("anaglyph") ? "3d-anaglyph" : "3d-extrude",
    });
    notes.push("tạo hiệu ứng khối 3D");
  }
  if (/(làm mờ|lam mo|blur)/.test(p)) {
    actions.push({ type: "apply_filter", filterId: "gaussian-blur" });
    notes.push("làm mờ Gaussian Blur");
  }
  if (/(bóng mềm|đổ bóng|neon|phát sáng)/.test(p)) {
    const preset = p.includes("vàng")
      ? "neon-gold"
      : p.includes("hồng")
        ? "neon-pink"
        : p.includes("neon") || p.includes("xanh")
          ? "neon-cyan"
          : "soft-shadow";
    actions.push({ type: "layer_style", preset });
    notes.push(`áp Layer Style (${preset})`);
  }

  // Phát hiện yêu cầu thêm chữ / tiêu đề trong ngoặc kép hoặc sau từ "chữ / tiêu đề"
  const quoteMatch = prompt.match(/["“”'‘’]([^"“”'‘’]{2,60})["“”'‘’]/);
  if (quoteMatch?.[1] || /(thêm chữ|them chu|tiêu đề|tieu de)/.test(p)) {
    const txt = quoteMatch?.[1]?.trim() || "ĐIỂM 10⁺ STUDIO";
    const xRatio = p.includes("trái") ? 0.06 : p.includes("phải") ? 0.56 : 0.22;
    const yRatio = p.includes("trên") ? 0.08 : p.includes("dưới") ? 0.78 : 0.42;
    const color = p.includes("vàng")
      ? "#fde047"
      : p.includes("đỏ")
        ? "#ef4444"
        : p.includes("đen")
          ? "#0f172a"
          : "#ffffff";
    actions.push({
      type: "add_text",
      text: txt,
      xRatio,
      yRatio,
      fontSize: 54,
      color,
      warp: p.includes("cong") || p.includes("vòng cung") ? "arc" : "none",
      bold: true,
    });
    notes.push(`thêm chữ "${txt}"`);
  }

  if (actions.length === 0) {
    actions.push({ type: "apply_filter", filterId: "auto-tone" });
    actions.push({ type: "adjust_color", contrast: 12, saturation: 10 });
    notes.push("tự động cân sáng Auto Tone & tăng độ tươi màu");
  }

  return {
    explanation: `Đã tự động thực thi: ${notes.join(", ")}.`,
    actions,
  };
}

function cleanCsvOutput(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:csv|text)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l.includes(","));
  if (lines.length < 2) return null;
  return lines.join("\n");
}

function buildLocalBatchCsvFallback(
  prompt: string,
  headers: string[],
  rowCount: number
): string {
  const cols =
    headers.length > 0
      ? headers
      : ["Nhan", "TieuDe", "MoTa", "MonHoc", "MauNen", "MauNen2"];
  const palettes: [string, string][] = [
    ["#003a66", "#0284c7"],
    ["#1e1b4b", "#4f46e5"],
    ["#064e3b", "#10b981"],
    ["#7c2d12", "#f59e0b"],
    ["#4c1d95", "#9333ea"],
    ["#831843", "#ec4899"],
  ];
  const topic = prompt.slice(0, 42).replace(/"/g, "'");
  const safeCount = Math.max(3, Math.min(20, rowCount || 6));
  const lines: string[] = [cols.join(",")];

  for (let i = 0; i < safeCount; i++) {
    const [c1, c2] = palettes[i % palettes.length]!;
    const cells = cols.map((col, idx) => {
      const k = col.toLowerCase();
      if (k.includes("maunen2") || k.includes("grad")) return `"${c2}"`;
      if (k.includes("mau") || k.includes("bg")) return `"${c1}"`;
      if (k.includes("nhan") || k.includes("tag"))
        return `"ĐIỂM 10⁺ ONLINE • PHẦN ${String(i + 1).padStart(2, "0")}"`;
      if (k.includes("tieude") || k.includes("title") || idx === 0)
        return `"${topic.toUpperCase()}\\nBÀI ${String(i + 1).padStart(2, "0")}"`;
      if (k.includes("mota") || k.includes("desc"))
        return `"Kiến thức trọng tâm & bài tập luyện đề chuẩn SGK KNTT • Số ${i + 1}"`;
      return `"MỤC ${String(i + 1).padStart(2, "0")}\\nĐIỂM 10⁺"`;
    });
    lines.push(cells.join(","));
  }
  return lines.join("\n");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as DesignAiRequestBody;
    const prompt = (body.prompt ?? "").trim();
    if (!prompt) {
      return NextResponse.json(
        { error: "Vui lòng nhập yêu cầu chỉnh sửa ảnh hoặc thiết kế." },
        { status: 400 }
      );
    }

    const byokProvider = body.byokProvider ?? "auto";
    const byokKey = cleanKey(body.byokKey);

    // Chế độ sinh bảng dữ liệu CSV hàng loạt (Giai đoạn 3 — Data-Driven Batch AI)
    if (body.mode === "batch-csv") {
      const targetHeaders =
        Array.isArray(body.headers) && body.headers.length > 0
          ? body.headers.slice(0, 10)
          : ["Nhan", "TieuDe", "MoTa", "MonHoc", "MauNen", "MauNen2"];
      const rowCount = Math.max(2, Math.min(30, Number(body.rowCount ?? 6)));

      const batchSysPrompt = `Bạn là chuyên gia biên tập nội dung đồ họa giáo dục cho hệ thống Điểm 10⁺ Online.
Hãy xuất DUY NHẤT một bảng CSV chuẩn RFC-4180 (không markdown, không giải thích thừa).
- Dòng 1 phải là đúng tiêu đề cột sau: ${targetHeaders.join(",")}
- Sinh đúng ${rowCount} dòng dữ liệu tiếng Việt ngắn gọn, sắc nét, không trùng lặp.
- Bọc các ô chứa dấu phẩy hoặc xuống dòng trong dấu ngoặc kép "...". Dùng \\n nếu muốn ngắt xuống 2 dòng đẹp mắt trong tiêu đề.
- Nếu có cột MauNen / MauNen2, điền mã màu hex hài hòa và đa dạng giữa các dòng (ví dụ "#003a66", "#0284c7", "#064e3b", "#10b981", "#4c1d95", "#9333ea").`;

      const batchUserPrompt = `Chủ đề cần tạo hàng loạt (${rowCount} thiết kế): ${prompt}`;

      // 1) BYOK OpenAI
      if (byokProvider === "openai" && byokKey.length > 10) {
        try {
          const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${byokKey}`,
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              temperature: 0.5,
              messages: [
                { role: "system", content: batchSysPrompt },
                { role: "user", content: batchUserPrompt },
              ],
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              choices?: { message?: { content?: string } }[];
            };
            const csv = cleanCsvOutput(data.choices?.[0]?.message?.content ?? "");
            if (csv) {
              return NextResponse.json({
                csv,
                explanation: `Đã sinh bảng ${rowCount} dòng bằng BYOK OpenAI.`,
                usedModel: "BYOK OpenAI (gpt-4o-mini)",
              });
            }
          }
        } catch {
          // rơi xuống fallback
        }
      }

      // 2) Gemini (ưu tiên BYOK -> xoay vòng hệ thống)
      const batchKeys = Array.from(
        new Set(
          (byokProvider === "gemini" && byokKey.length > 10
            ? [byokKey]
            : [
                byokKey,
                process.env.GEMINI_API_KEY,
                process.env.GEMINI_API_KEY_1,
                process.env.GEMINI_API_KEY_2,
                process.env.GEMINI_API_KEY_3,
                process.env.GEMINI_API_KEY_4,
                process.env.GEMINI_API_KEY_5,
              ]
          )
            .map(cleanKey)
            .filter((k) => k.length > 10)
        )
      );

      for (const apiKey of batchKeys) {
        const isUserKey = Boolean(byokKey && apiKey === byokKey);
        const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 22_000 } });
        for (const modelName of FALLBACK_GEMINI_MODELS) {
          try {
            const interaction = await ai.interactions.create({
              model: modelName,
              input: batchUserPrompt,
              system_instruction: batchSysPrompt,
              store: false,
            });
            const csv = cleanCsvOutput(interaction.output_text || "");
            if (csv) {
              return NextResponse.json({
                csv,
                explanation: `Đã tạo bảng dữ liệu ${rowCount} dòng sẵn sàng xuất ZIP.`,
                usedModel: isUserKey ? `BYOK Gemini (${modelName})` : modelName,
              });
            }
          } catch {
            // thử model/key tiếp
          }
        }
      }

      // 3) DeepSeek dự phòng
      const dsKey = cleanKey(process.env.DEEPSEEK_API_KEY);
      if (dsKey.length > 10) {
        try {
          const res = await fetch("https://api.deepseek.com/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${dsKey}`,
            },
            body: JSON.stringify({
              model: "deepseek-chat",
              temperature: 0.5,
              messages: [
                { role: "system", content: batchSysPrompt },
                { role: "user", content: batchUserPrompt },
              ],
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              choices?: { message?: { content?: string } }[];
            };
            const csv = cleanCsvOutput(data.choices?.[0]?.message?.content ?? "");
            if (csv) {
              return NextResponse.json({
                csv,
                explanation: `Đã tạo bảng ${rowCount} dòng bằng DeepSeek.`,
                usedModel: "DeepSeek Chat",
              });
            }
          }
        } catch {
          // rơi xuống local
        }
      }

      // 4) Local fallback 0đ
      return NextResponse.json({
        csv: buildLocalBatchCsvFallback(prompt, targetHeaders, rowCount),
        explanation: `Đã tạo khung bảng ${rowCount} dòng tức thì bằng bộ mẫu cục bộ (0đ).`,
        usedModel: "D10 Local Batch Generator (0đ)",
      });
    }

    const mode = body.mode === "design26" ? "design26" : "ps26";
    const docSummary = (body.docSummary ?? "").slice(0, 1400);

    const userInput = [
      `Chế độ hiện tại: ${mode === "ps26" ? "Photosop 26 pro (Raster Bitmap)" : "Design 26 Pro (JSON Layout)"}`,
      docSummary ? `Ngữ cảnh tài liệu hiện tại:\n${docSummary}` : "",
      `Yêu cầu người dùng: ${prompt}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    // 1. Nhánh BYOK OpenAI nếu người dùng tự chọn OpenAI Key cá nhân
    if (byokProvider === "openai" && byokKey.length > 10) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${byokKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.2,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: userInput },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          const parsed = extractJsonObject(data.choices?.[0]?.message?.content ?? "");
          if (parsed) {
            return NextResponse.json({
              ...parsed,
              usedModel: "BYOK OpenAI (gpt-4o-mini)",
            });
          }
        }
      } catch {
        // rơi xuống fallback an toàn
      }
    }

    // 2. Nhánh Gemini (ưu tiên BYOK Gemini Key -> xoay vòng GEMINI_API_KEY hệ thống)
    const rawKeys =
      byokProvider === "gemini" && byokKey.length > 10
        ? [byokKey]
        : [
            byokKey,
            process.env.GEMINI_API_KEY,
            process.env.GEMINI_API_KEY_1,
            process.env.GEMINI_API_KEY_2,
            process.env.GEMINI_API_KEY_3,
            process.env.GEMINI_API_KEY_4,
            process.env.GEMINI_API_KEY_5,
          ];
    const geminiKeys = Array.from(
      new Set(rawKeys.map(cleanKey).filter((k) => k.length > 10))
    );

    for (let i = 0; i < geminiKeys.length; i++) {
      const apiKey = geminiKeys[i];
      if (!apiKey) continue;
      const isUserKey = Boolean(byokKey && apiKey === byokKey);
      const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 18_000 } });

      for (const modelName of FALLBACK_GEMINI_MODELS) {
        try {
          const interaction = await ai.interactions.create({
            model: modelName,
            input: userInput,
            system_instruction: SYSTEM_PROMPT,
            store: false,
          });
          const parsed = extractJsonObject(interaction.output_text || "");
          if (parsed) {
            return NextResponse.json({
              ...parsed,
              usedModel: isUserKey ? `BYOK Gemini (${modelName})` : modelName,
            });
          }
        } catch {
          // thử model/key kế tiếp
        }
      }
    }

    // 3. Nhánh dự phòng DeepSeek / OpenAI của hệ thống
    const deepseekKey = cleanKey(process.env.DEEPSEEK_API_KEY);
    if (deepseekKey.length > 10) {
      try {
        const res = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${deepseekKey}`,
          },
          body: JSON.stringify({
            model: "deepseek-chat",
            temperature: 0.2,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: userInput },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          const parsed = extractJsonObject(data.choices?.[0]?.message?.content ?? "");
          if (parsed) {
            return NextResponse.json({ ...parsed, usedModel: "DeepSeek Chat" });
          }
        }
      } catch {
        // rơi xuống fallback cục bộ
      }
    }

    // 4. Tự phục hồi (Self-Healing) bằng Bộ phân tích ý định tiếng Việt 0đ
    const localResult = localIntentFallback(prompt);
    return NextResponse.json({
      ...localResult,
      usedModel: "D10 Local Intent Engine (0đ)",
    });
  } catch {
    return NextResponse.json(
      { error: "Lỗi xử lý AI Copilot — vui lòng thử lại." },
      { status: 500 }
    );
  }
}
