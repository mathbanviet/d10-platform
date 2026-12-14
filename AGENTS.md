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
