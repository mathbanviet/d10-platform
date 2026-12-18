export const maxDuration = 30;

// Proxy tải video: trình duyệt không tự tải tệp ở tên miền khác (thuộc tính download bị bỏ qua),
// nên máy chủ lấy tệp rồi trả về kèm Content-Disposition: attachment.
// Chỉ cho phép tệp video do Gradio phục vụ trên *.hf.space để tránh bị lợi dụng truy cập địa chỉ tùy ý.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url") || "";
  const rawName = searchParams.get("name") || "video-ai-d10";
  const safeName =
    rawName.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) ||
    "video-ai-d10";

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return new Response("Địa chỉ video không hợp lệ", { status: 400 });
  }

  const hostOk = /^[a-z0-9-]+\.hf\.space$/i.test(target.hostname);
  const pathOk = target.pathname.startsWith("/gradio_api/file=");
  if (target.protocol !== "https:" || !hostOk || !pathOk) {
    return new Response("Chỉ hỗ trợ tải video tạo từ Hugging Face Space", { status: 400 });
  }

  try {
    const upstream = await fetch(target.toString(), {
      signal: AbortSignal.timeout(25_000),
    });
    const contentType = upstream.headers.get("content-type") || "video/mp4";
    if (!upstream.ok || !upstream.body || !/^video\//i.test(contentType)) {
      return new Response("Không lấy được tệp video (có thể đã hết hạn)", { status: 502 });
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${safeName}.mp4"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response("Hết thời gian lấy tệp video", { status: 504 });
  }
}
