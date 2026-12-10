export const dynamic = "force-dynamic";

const APP_URL = "https://lms.d10hub.io.vn/schooli-os";
const APP_NAME = "Schooli OS";

export async function GET(request: Request) {
  let iconBlock = "";

  // Tự lấy ảnh biểu tượng 180x180 sẵn có để gắn vào hồ sơ cài đặt
  try {
    const origin = new URL(request.url).origin;
    const iconRes = await fetch(`${origin}/api/pwa-icon?size=180`);
    if (iconRes.ok) {
      const arrayBuffer = await iconRes.arrayBuffer();
      const base64Icon = Buffer.from(arrayBuffer).toString("base64");
      iconBlock = `
      <key>Icon</key>
      <data>${base64Icon}</data>`;
    }
  } catch {
    // Bỏ qua nếu không tải được icon, hồ sơ vẫn cài đặt bình thường
  }

  const mobileConfigXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>${iconBlock}
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>${APP_NAME}</string>
      <key>PayloadDescription</key>
      <string>Gắn biểu tượng ${APP_NAME} mở tràn màn hình</string>
      <key>PayloadDisplayName</key>
      <string>${APP_NAME}</string>
      <key>PayloadIdentifier</key>
      <string>vn.io.d10hub.lms.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>A1B2C3D4-E5F6-47A8-9B0C-1D2E3F4A5B6C</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${APP_URL}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Cài đặt nhanh ứng dụng ${APP_NAME} lên màn hình chính</string>
  <key>PayloadDisplayName</key>
  <string>${APP_NAME}</string>
  <key>PayloadIdentifier</key>
  <string>vn.io.d10hub.lms.profile</string>
  <key>PayloadOrganization</key>
  <string>Diem 10+ Online</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>F1E2D3C4-B5A6-4987-8123-456789ABCDEF</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`;

  return new Response(mobileConfigXml, {
    status: 200,
    headers: {
      "Content-Type": "application/x-apple-aspen-config; charset=utf-8",
      "Content-Disposition": 'attachment; filename="schooli-os.mobileconfig"',
      "Cache-Control": "no-store",
    },
  });
}