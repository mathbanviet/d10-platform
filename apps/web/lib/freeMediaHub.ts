export type FreeImageEngineId =
  | "auto"
  | "flux-schnell"
  | "z-image-turbo"
  | "qwen-image"
  | "flux-merged"
  | "flux-dev";

export type FreeVideoEngineId =
  | "ltx-video"
  | "wan2.2-faster"
  | "storyboard-webm";

export type ImageStylePresetId =
  | "natural"
  | "photoreal"
  | "poster"
  | "anime"
  | "3d-concept"
  | "edu-diagram";

export interface FreeImageEngineInfo {
  id: FreeImageEngineId;
  name: string;
  tag: string;
  desc: string;
  speed: string;
}

export interface ImageStylePresetInfo {
  id: ImageStylePresetId;
  label: string;
  promptSuffix: string;
}

export interface FreeVideoEngineInfo {
  id: FreeVideoEngineId;
  name: string;
  tag: string;
  desc: string;
  supportsImageToVideo: boolean;
}

export interface ExternalFreeStudio {
  id: string;
  category: "image" | "video" | "avatar";
  name: string;
  badge: string;
  highlight: string;
  freeTier: string;
  url: string;
  promptHint: string;
}

export const FREE_IMAGE_ENGINES: FreeImageEngineInfo[] = [
  {
    id: "auto",
    name: "Tự động đa động cơ (6 Space 0đ)",
    tag: "Khuyên dùng",
    desc: "Tự chọn nhanh nhất & tự chuyển tuyến nếu máy chủ bận",
    speed: "3–6 giây",
  },
  {
    id: "flux-schnell",
    name: "FLUX.1-schnell (Black Forest Labs)",
    tag: "Chân thực",
    desc: "Da người, bàn tay, ánh sáng tự nhiên, siêu nhanh",
    speed: "3–5 giây",
  },
  {
    id: "z-image-turbo",
    name: "Tongyi Z-Image-Turbo",
    tag: "Chân dung Á Đông",
    desc: "Cực nét, ánh sáng điện ảnh & chân dung Việt/Á đẹp tự nhiên",
    speed: "4–7 giây",
  },
  {
    id: "qwen-image",
    name: "Qwen-Image (Typography & Poster)",
    tag: "Chữ rõ nét",
    desc: "Mạnh về thiết kế Poster, Logo, bảng hiệu có chữ rõ ràng",
    speed: "8–14 giây",
  },
  {
    id: "flux-merged",
    name: "FLUX.1-merged (Đa phong cách)",
    tag: "Anime · 3D",
    desc: "Linh hoạt cho Concept Art, 3D, minh họa sáng tạo & Anime",
    speed: "5–9 giây",
  },
  {
    id: "flux-dev",
    name: "FLUX.1-dev (Chi tiết cao nhất)",
    tag: "Studio HD",
    desc: "Độ sâu ánh sáng và chi tiết nhiếp ảnh sắc sảo nhất",
    speed: "10–18 giây",
  },
];

export const IMAGE_STYLE_PRESETS: ImageStylePresetInfo[] = [
  {
    id: "natural",
    label: "Tự nhiên",
    promptSuffix: "balanced natural lighting, crisp high detail, clean composition",
  },
  {
    id: "photoreal",
    label: "Nhiếp ảnh chân thực",
    promptSuffix:
      "candid DSLR 85mm photography, realistic skin texture, natural daylight, shallow depth of field, 8k",
  },
  {
    id: "poster",
    label: "Poster & Chữ rõ (Ideogram style)",
    promptSuffix:
      "modern graphic design poster layout, bold clean typography, professional editorial advertising composition",
  },
  {
    id: "anime",
    label: "Anime / Manga (SeaArt style)",
    promptSuffix:
      "high quality Japanese anime illustration, vibrant cel shading, detailed eyes, studio anime film aesthetic",
  },
  {
    id: "3d-concept",
    label: "3D / Concept Art (Leonardo style)",
    promptSuffix:
      "cinematic 3D concept art render, dramatic volumetric lighting, rich PBR materials, Unreal Engine 5 quality",
  },
  {
    id: "edu-diagram",
    label: "Minh họa Giáo dục SGK",
    promptSuffix:
      "clean modern educational textbook illustration, bright harmonious colors, friendly clear visual storytelling",
  },
];

export const FREE_VIDEO_ENGINES: FreeVideoEngineInfo[] = [
  {
    id: "ltx-video",
    name: "LTX-Video Distilled (MP4 thật 0đ)",
    tag: "Chuyển động thật",
    desc: "Tạo clip video MP4 mượt từ văn bản hoặc ảnh trong ~8–18 giây",
    supportsImageToVideo: true,
  },
  {
    id: "wan2.2-faster",
    name: "Wan 2.2 Faster AOTI (Ảnh → Video MP4)",
    tag: "Điện ảnh Wan",
    desc: "Thổi hồn chuyển động điện ảnh cho bức ảnh hiện có (Image-to-Video)",
    supportsImageToVideo: true,
  },
  {
    id: "storyboard-webm",
    name: "Storyboard 3 cảnh + Phụ đề (.WebM)",
    tag: "Ổn định 100%",
    desc: "Tự viết kịch bản 3 cảnh, vẽ ảnh FLUX & ghép video có phụ đề trên trình duyệt",
    supportsImageToVideo: false,
  },
];

export const EXTERNAL_FREE_STUDIOS: ExternalFreeStudio[] = [
  // --- NHÓM TẠO ẢNH MIỄN PHÍ ---
  {
    id: "gemini-nano-banana",
    category: "image",
    name: "Google Gemini (Nano Banana Pro)",
    badge: "Toàn diện nhất",
    highlight: "Hiểu tiếng Việt cực tốt, sửa ảnh theo hội thoại, viết chữ rõ nét",
    freeTier: "Miễn phí giới hạn lượt/ngày",
    url: "https://gemini.google.com/app",
    promptHint: "natural conversational Vietnamese or English image prompt with crisp text rendering",
  },
  {
    id: "chatgpt-image",
    category: "image",
    name: "ChatGPT (GPT Image / GPT-4o)",
    badge: "Hiểu lệnh phức tạp",
    highlight: "Chuyển đổi phong cách từ ảnh tải lên, sửa từng chi tiết theo ngữ cảnh",
    freeTier: "Có gói miễn phí hằng ngày",
    url: "https://chatgpt.com/",
    promptHint: "detailed structured scene prompt with clear lighting and style cues",
  },
  {
    id: "bing-designer",
    category: "image",
    name: "Microsoft Bing / Designer",
    badge: "Không giới hạn chậm",
    highlight: "15 lượt nhanh miễn phí/tháng, sau đó vẫn tạo không giới hạn tốc độ thường",
    freeTier: "Miễn phí tài khoản Microsoft",
    url: "https://www.bing.com/images/create",
    promptHint: "vivid descriptive English prompt focusing on subject, atmosphere and art style",
  },
  {
    id: "leonardo-ai",
    category: "image",
    name: "Leonardo AI",
    badge: "150 Token/ngày",
    highlight: "Mạnh về Concept Art, 3D, ánh sáng chất liệu & ảnh mẫu tham chiếu",
    freeTier: "150 Fast Tokens miễn phí mỗi ngày",
    url: "https://app.leonardo.ai/",
    promptHint: "cinematic 3D/concept art prompt with lighting, camera lens, and texture keywords",
  },
  {
    id: "ideogram",
    category: "image",
    name: "Ideogram",
    badge: "Poster & Logo",
    highlight: "Vua thiết kế poster, logo và chèn chữ typography siêu chuẩn",
    freeTier: "Có credit miễn phí hằng tuần",
    url: "https://ideogram.ai/",
    promptHint: "graphic design poster prompt with exact quoted text and typography layout",
  },
  {
    id: "adobe-firefly",
    category: "image",
    name: "Adobe Firefly",
    badge: "An toàn bản quyền",
    highlight: "Mạnh về Generative Fill, mở rộng khung hình, sạch bản quyền thương mại",
    freeTier: "Credit miễn phí mỗi tháng",
    url: "https://firefly.adobe.com/",
    promptHint: "clean commercial photography or illustration prompt with studio lighting",
  },
  {
    id: "seaart-duck-canva",
    category: "image",
    name: "SeaArt AI / Duck.ai / Canva AI",
    badge: "Anime · Riêng tư · Slide",
    highlight: "SeaArt mạnh Anime/3D; Duck.ai riêng tư không cần đăng ký; Canva ghép thẳng slide",
    freeTier: "Năng lượng miễn phí hằng ngày",
    url: "https://www.seaart.ai/",
    promptHint: "stylized anime or graphic layout prompt with vivid palette",
  },
  // --- NHÓM TẠO VIDEO NGẮN AI MIỄN PHÍ ---
  {
    id: "kling-ai",
    category: "video",
    name: "Kling AI",
    badge: "66 Credit/ngày",
    highlight: "Chuyển động nhân vật tự nhiên, khuôn mặt chân thực & lip-sync",
    freeTier: "Credit miễn phí hằng ngày/tháng (720p)",
    url: "https://klingai.com/",
    promptHint: "cinematic video prompt with natural subject motion, camera pan/dolly and ambient lighting",
  },
  {
    id: "hailuo-minimax",
    category: "video",
    name: "Hailuo AI (MiniMax)",
    badge: "Hành động điện ảnh",
    highlight: "Rất mạnh cảnh chuyển động mạnh, ánh sáng điện ảnh mượt mà",
    freeTier: "Credit miễn phí dùng thử cho tài khoản mới",
    url: "https://hailuoai.video/",
    promptHint: "dynamic cinematic film shot with smooth camera movement and dramatic lighting",
  },
  {
    id: "google-veo-flow",
    category: "video",
    name: "Google Veo (Flow / Gemini)",
    badge: "Có âm thanh gốc",
    highlight: "Độ chân thực đỉnh cao kèm tạo âm thanh, lời thoại & hiệu ứng gốc",
    freeTier: "Có lượt miễn phí giới hạn theo tài khoản Google",
    url: "https://labs.google/fx/tools/flow",
    promptHint: "photorealistic cinematic video prompt describing both visuals, camera motion and natural soundscape",
  },
  {
    id: "runway-gen4",
    category: "video",
    name: "Runway (Gen-4)",
    badge: "Điều khiển góc máy",
    highlight: "Chỉnh sửa góc máy, inpainting cảnh quay và giữ nhất quán nhân vật",
    freeTier: "Credit miễn phí ban đầu (clip 720p)",
    url: "https://app.runwayml.com/",
    promptHint: "precise camera direction video prompt (tracking shot, slow zoom, rack focus)",
  },
  {
    id: "luma-dream-machine",
    category: "video",
    name: "Luma Dream Machine / Ray",
    badge: "Sản phẩm & Kiến trúc",
    highlight: "Tốt cho cảnh sản phẩm, kiến trúc, vật lý và lia máy êm",
    freeTier: "Bản nháp miễn phí giới hạn theo đợt",
    url: "https://lumalabs.ai/dream-machine",
    promptHint: "smooth architectural or product showcase shot with realistic physics and soft light",
  },
  {
    id: "pixverse-pika",
    category: "video",
    name: "PixVerse & Pika",
    badge: "Clip nhanh & Hiệu ứng",
    highlight: "Tạo nhanh clip ngắn, hiệu ứng sáng tạo mạng xã hội (hỗ trợ cả âm thanh)",
    freeTier: "Lượt miễn phí hằng ngày",
    url: "https://app.pixverse.ai/",
    promptHint: "engaging short-form video prompt with snappy visual hook and crisp motion",
  },
  // --- NHÓM AVATAR & DỰNG VIDEO TỪ KỊCH BẢN ---
  {
    id: "capcut-heygen-invideo",
    category: "avatar",
    name: "CapCut AI · HeyGen · InVideo AI",
    badge: "Thuyết trình & Dựng phim",
    highlight: "CapCut dựng clip/phụ đề tự động; HeyGen tạo người dẫn ảo MC khớp khẩu hình; InVideo dựng từ kịch bản",
    freeTier: "CapCut miễn phí rộng rãi; HeyGen 1–3 video/tháng",
    url: "https://www.capcut.com/",
    promptHint: "structured educational video script with hook, 3 clear talking points and call to action",
  },
];
