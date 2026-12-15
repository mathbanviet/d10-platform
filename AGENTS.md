# AGENTS.md — Hướng dẫn cho AI Agent (d10-platform)

## 1. Quy tắc giao tiếp
- **Luôn trả lời bằng Tiếng Việt** trong mọi cuộc trò chuyện, giải thích, kế hoạch và báo cáo (giữ nguyên Tiếng Anh cho tên tệp, mã nguồn, câu lệnh, thuật ngữ kỹ thuật chuyên ngành).
- Trình bày ngắn gọn, rõ ràng, nêu rõ file đã đọc/sửa và kết quả kiểm chứng.

## 2. Bản đồ dự án (Monorepo Map)
`d10-platform` là monorepo **Turborepo + npm workspaces** (`Node >= 24`, `Next.js 16`, `React 19`, `TypeScript 7`, `Tailwind CSS v4`).

- `apps/web` (**App chính — Điểm 10⁺ Online & Schooli OS**, port `3000`):
  - `app/layout.tsx`, `app/AppChromeGuard.tsx`: Layout chung; `AppChromeGuard` tự ẩn Header/Footer khi chạy PWA standalone, `?embed=1`, hoặc trong iframe của Schooli OS.
  - `app/schooli-os/`: Siêu ứng dụng mô phỏng điện thoại (`page.tsx`, `osData.ts`, `BuiltinApps.tsx`, `InstallCenter.tsx` cho PWA/APK/iOS profile).
  - `app/schooli-os/pharma/`: Hệ sinh thái Dược – Y tế gồm 4 ứng dụng kết nối qua `pharmaLiveStore` (Zero-PII handoff):
    - `PharmaHisApp.tsx` + `core/hisEngine.ts`: Khám bệnh HIS, ICD-10, đơn thuốc điện tử e-Rx, đồng chi trả BHYT.
    - `PharmaPosApp.tsx` + `core/posEngine.ts`: Bán lẻ nhà thuốc theo lô **FEFO**, kiểm tra an toàn lâm sàng, void audit, chốt ca.
    - `PharmaCalcApp.tsx` + `pharmaEngine.ts`: Tính CrCl, liều theo cân nặng, BMI/BSA, pha loãng (ẩn danh).
    - `MedCardApp.tsx`: Phiếu hướng dẫn dùng thuốc ẩn danh, hỗ trợ in an toàn.
    - `core/catalogEngine.ts`, `core/types.ts`: Danh mục thuốc/hoạt chất, quy đổi đơn vị, engine FEFO & cảnh báo lâm sàng.
  - `app/schooli-os/games/`: **D10 Game Center** gồm 6 game HTML5 Canvas toàn màn hình Portal (`D10ArenaGame`, `D10RoyaleGame`, `SquadOpsGame`, `D10CrushGame`, `D10CraftGame`, `D10StudioGame`), `D10GameHubApp` (Season Pass, 1 Ví chung, Kho đồ không Pay-to-Win, Phòng mã 6 số), `gameStore.ts`, `soundFx.ts`, `spriteUtils.ts` + bộ ảnh Sprite/Splash trong `public/games/`.
  - `app/calculator/`: Máy tính khoa học **huy-990 PRO / 880BTG Plus** (24+ chế độ Toán–Lý–Hóa–Sinh KNTT, `NaturalEditor`, CAS, đồ thị 2D/3D, Oxyz, skin `ifunSkins`).
  - Các phân hệ LMS & tiện ích: `/courses`, `/practice`, `/teachers`, `/live-class` (Jitsi + PeerJS), `/ichat` (Trợ lý AI), `/edutok`, `/daily-streak`, `/apps-new`, `/pdf-studio` (`pdf-lib`), `/media-studio`, `/camera-studio` (+ `modules/camera-studio/`).
  - `app/api/`: Route Handlers gồm `chat` (Gemini -> DeepSeek -> OpenAI), `lead` (Google Sheets webhook), `ios-profile` (`.mobileconfig`), `pwa-icon` (`next/og`).
  - `lib/supabase.ts`: Khởi tạo Supabase client (hiện các màn hình vẫn đang dùng seed/in-memory/`localStorage`).
  - `public/`: `manifest.json`, `sw.js`, `downloads/schooli-os.apk`, `.well-known/assetlinks.json`.
- `apps/docs` (port `3001`): App Next.js mẫu từ Turborepo starter (chưa phát triển nội dung).
- `packages/ui` (`@repo/ui`): Thư viện UI dùng chung (`button`, `card`, `code`).
- `packages/eslint-config`, `packages/typescript-config`: Cấu hình ESLint 10 và TypeScript dùng chung.
- `supabase/migrations/`: `20261211_pharma_his_core.sql` (schema 12 bảng Pharma POS/HIS + hàm `fn_preview_fefo_allocation`).

## 3. Lệnh thường dùng
Chạy từ thư mục gốc monorepo:
- Dev toàn bộ / chỉ `web`: `npm run dev` hoặc `npx turbo run dev --filter=web`
- Build toàn bộ / chỉ `web`: `npm run build` hoặc `npx turbo run build --filter=web`
- Kiểm tra kiểu (TypeScript): `npm run check-types`
- Lint (không chấp nhận warning): `npm run lint` (`eslint --max-warnings 0`)
- Format code: `npm run format`

> Hiện chưa có bộ test tự động (`vitest`/`jest`/`playwright`). Khi hoàn tất thay đổi code, ưu tiên kiểm chứng bằng `npx turbo run check-types --filter=web` và `npx turbo run lint --filter=web`.

## 4. Quy ước code & nguyên tắc quan trọng
- **TypeScript nghiêm ngặt**: Kế thừa `strict: true` và `noUncheckedIndexedAccess: true` từ `@repo/typescript-config`; tránh thêm `// @ts-nocheck` hay `any` mới.
- **ESLint strict**: `eslint --max-warnings 0` đang bật — mọi warning (kể cả biến môi trường chưa khai báo qua `turbo/no-undeclared-env-vars`) đều làm fail lint.
- **Biến môi trường**: Khi thêm biến `process.env.*` mới, phải khai báo đồng bộ trong `turbo.json` (`globalEnv` và `tasks.build.env`). Không commit file `.env*` hay lộ API key.
- **UI & Styling**: Dùng Tailwind CSS v4 cho layout/trang chính; giữ CSS Modules cục bộ cho module phức tạp (`calculator`, `schooli-os`). Đảm bảo trang mới trong `apps/web` tương thích tốt khi ẩn Header/Footer qua `AppChromeGuard` (`?embed=1` / iframe Schooli OS).
- **Bảo mật & Dữ liệu Y tế (Pharma)**:
  - Tuân thủ kiến trúc **Zero-PII** khi truyền dữ liệu giữa HIS, POS, PharmaCalc và MedCard.
  - Luôn `escapeHtml` nội dung người dùng khi sinh HTML in phiếu/hóa đơn.
  - Không phá vỡ luật an toàn FEFO (chặn xuất lô hết hạn, giữ audit trail khi hủy hóa đơn/điều chỉnh tồn).
- **Git**: Commit theo chuẩn Conventional Commits (`feat(scope): ...`, `fix(scope): ...`) như lịch sử hiện tại trên nhánh `main`.

## 5. Hệ tư duy kiến trúc ưu tiên: MMP 2.0 (Multiverse Mesh Programming) & AI-Native

Khi thiết kế, tái cấu trúc hoặc viết mã cho dự án web (Next.js / TypeScript / Vercel / GitHub / Supabase / AI), luôn tuân thủ quy trình suy luận 2 bước sau:
- **Bước 1 — Tư duy theo MMP 2.0 trước tiên**: Phân tích bài toán qua 4 trụ cột MMP 2.0 bên dưới trước khi nghĩ đến kiến trúc nguyên khối (Monolithic) truyền thống.
- **Bước 2 — Kiểm định ngân sách & chọn cách hiệu quả nhất**: Đối chiếu với Biên giới áp dụng và Ngân sách tài nguyên (`C_total ≤ C_budget`). Nếu cách truyền thống đơn giản hơn, ít rủi ro hơn hoặc rẻ tài nguyên hơn rõ rệt cho tác vụ nhỏ, hãy chỉ rõ lý do đánh đổi và chọn phương án hiệu quả nhất (không lạm dụng kỹ thuật phức tạp khi chưa cần).

### 5.1. Bốn Nguyên lý Cốt lõi (Ánh xạ thực chiến Web & AI-Native)
1. **Lưới nút tọa độ & Định tuyến theo Ý định (Mesh Nodes + Intent Routing · Data-First)**:
   - Tách dữ liệu tri thức khỏi giao diện thành các nút dữ liệu độc lập, có cấu trúc (JSON/Markdown/OOP kế thừa nút chuẩn trên GitHub hoặc bảng chuẩn hóa) để phục vụ qua API Routes / Edge và sẵn sàng cho tác tử AI (Schema JSON-LD / MCP).
   - Giao tiếp giữa các module qua **Ý định (Intent)** hoặc sự kiện bất đồng bộ, tránh hard-code phụ thuộc chéo nguyên khối.
2. **Thu gọn hàm sóng & Kinh tế học Tính toán (Lazy Collapse · `C_total ≤ C_budget`)**:
   - Chỉ tải mã/tài nguyên (`next/dynamic`, tách Sprite/Canvas) và chỉ chạy tính toán nặng tại đúng thời điểm người dùng quan sát; tạm dừng vòng lặp khi ẩn tab.
   - Với AI: **không nhồi Mega-Prompt**. Chỉ nạp đúng **Micro-Prompt** của nút tọa độ liên quan và ưu tiên **Generative UI** (trả về khối tương tác: biểu đồ, bảng so sánh, bài tập động) thay vì vẽ sẵn hàng chục màn hình tĩnh.
3. **Cô lập Bất biến & Đa vũ trụ Tự phục hồi (Immutable Sandbox + Self-Healing)**:
   - Dữ liệu gốc là bất biến; mọi thao tác biến đổi lớn đều chạy thử/kiểm định trên bản sao nhẹ (Copy-on-Write / dry-run) trước khi ghi vào dòng chính.
   - Với dịch vụ ngoài & AI: thiết kế đa nhánh dự phòng (multi-provider fallback `Gemini / DeepSeek / OpenAI`, xoay vòng key, kiểm chứng chéo bằng engine xác định như CAS khi cần), chỉ mở rộng nhánh song song khi nằm trong `C_budget`.
4. **Giao thoa Xây dựng (Constructive Interference · Caching & Tái sử dụng)**:
   - Tái sử dụng engine/kết quả trung gian giữa các phân hệ (tránh viết trùng logic).
   - Áp dụng bộ nhớ đệm đa tầng theo khóa định danh nút tọa độ để giảm độ trễ và cắt chi phí API lặp lại.

### 5.2. Biên giới Áp dụng Bắt buộc (ACID Boundary)
- **Dùng MMP 2.0** cho: lớp học liệu/tri thức, định tuyến ý định, giao diện động (Generative UI), gợi ý/phân tích AI, caching, thương mại tác tử, đồng bộ trạng thái phản ứng (Eventual Consistency).
- **Khóa chặt nhất quán mạnh (ACID / Deterministic)** cho: hạch toán tài chính, thanh toán, trừ lô kho FEFO & Audit Log bất biến (Pharma), ví giao dịch, và chấm điểm thi chính thức — chỉ dùng MMP cho lớp phân tích/suy luận bên ngoài.

### 5.3. Quy tắc Phản hồi khi Đề xuất Giải pháp
Trước khi code tính năng mới hoặc tái cấu trúc lớn, hãy trình bày ngắn gọn trong 3 dòng:
1. **Góc nhìn MMP 2.0**: Cách tổ chức theo Nút dữ liệu / Lazy / Sandbox / Cache.
2. **Kiểm tra Biên giới & Ngân sách (`C_budget`)**: Có chạm vùng ACID không? Chi phí độ phức tạp có xứng đáng không?
3. **Phương án chốt hiệu quả nhất**: Chọn MMP 2.0 thuần, lai (Hybrid), hay cổ điển tối giản — và thực thi ngay.
