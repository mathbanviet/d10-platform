# TÀI LIỆU TỔNG QUAN KIẾN TRÚC, CÔNG CỤ XÂY DỰNG & CHIẾN LƯỢC SEO — `d10-platform` (`lms.d10hub.io.vn`)

> **Mục đích tài liệu:** Cung cấp bản tóm tắt đầy đủ, chính xác theo mã nguồn thực tế cho bất kỳ AI Agent / kỹ sư nào tiếp nhận, phân tích hoặc mở rộng dự án **Điểm 10⁺ Online | Schooli OS** (`https://lms.d10hub.io.vn`).
> **Cập nhật:** 29/12/2026 | **Nhánh chính:** `main` (`https://github.com/mathbanviet/d10-platform`)

---

## 1. TỔNG QUAN SẢN PHẨM & HỆ TƯ DUY KIẾN TRÚC (MMP 2.0)

**Điểm 10⁺ Online (`d10-platform`)** là nền tảng LMS & Siêu ứng dụng giáo dục sạch 100% quảng cáo cho học sinh Việt Nam (Lớp 6–12, chuẩn SGK *Kết nối tri thức với cuộc sống*), kết hợp 5 trụ cột:
1. **Kho Giải SGK 3 Tầng + Lý thuyết trọng tâm + Hình vẽ SVG chuẩn sách in** (`/giai-sgk`).
2. **Máy tính khoa học trực tuyến `huy-990 PRO / 880BTG Plus`** (`/calculator` & cụm hướng dẫn bấm máy `/huong-dan-cas`).
3. **Gia sư AI `iChat`** (`/ichat`) & **Kho Tri thức / Đề thi tự chấm** (`/tri-thuc`, `/tong-quan`, `/practice`, `/exam-room`).
4. **Siêu ứng dụng mô phỏng điện thoại `Schooli OS`** (`/schooli-os`, hỗ trợ PWA, Android APK, iOS `.mobileconfig`) tích hợp **WordDocs 365**, **ExcelSheets 365**, **D10 Game Center** (6 game Canvas), **Hệ sinh thái Dược – Y tế Pharma (Zero-PII + FEFO)**, **PDF / Media / Camera Studio**.
5. **Hệ thống thưởng nội bộ không quy đổi tiền mặt**: `1 CP = 10 KC = 100 Vàng = 1.000 Bạc = 10.000 Xu`.

**Triết lý thiết kế (MMP 2.0 — Multiverse Mesh Programming):**
- **Data-First (Mesh Nodes):** Tách toàn bộ tri thức (SGK, hướng dẫn CAS, đề thi, công thức) thành các tệp JSON / TypeScript độc lập, sẵn sàng sinh tĩnh SSG và phục vụ AI Agent.
- **Lazy Collapse:** Nhúng widget nặng (máy tính iframe `?embed=1`, Canvas game, 3D) ở chế độ tải trễ để HTML lõi siêu nhẹ cho Googlebot và thiết bị di động.
- **Self-Healing Multi-Provider AI:** API `/api/chat` tự động fallback `Gemini → DeepSeek → OpenAI`.
- **ACID Boundary:** Khóa chặt logic xác định cho hệ thống Pharma (Zero-PII, xuất kho FEFO, audit log bất biến) và engine tính toán CAS.

---

## 2. CÔNG CỤ, PHẦN MỀM & TECH STACK XÂY DỰNG WEB

### 2.1. Lõi Framework & Monorepo
| Thành phần | Công cụ / Phiên bản thực tế | Vai trò trong dự án |
| :--- | :--- | :--- |
| **Monorepo Orchestrator** | **Turborepo `2.10.13`** + **npm workspaces (`npm 11.x`)** | Quản lý đa gói (`apps/web`, `apps/docs`, `packages/ui`, `packages/schooli`, configs) và cache build/typecheck/lint. |
| **Runtime** | **Node.js `>= 24`** | Môi trường chạy dev, build SSG và script kiểm chứng toán học/schema. |
| **Web Framework** | **Next.js `16.3.4`** (App Router + Turbopack) | Sinh trang tĩnh SSG (`generateStaticParams`), API Route Handlers, Metadata API, `sitemap.ts`, `robots.ts`. |
| **UI Library** | **React `19.2.8`** & **TypeScript `7.0.2`** (`strict: true`, `noUncheckedIndexedAccess: true`) | Xây dựng giao diện an toàn kiểu tuyệt đối. |
| **Styling & Icons** | **Tailwind CSS `v4.3.3`** + CSS Modules cục bộ + **Lucide React `1.67.0`** | Layout responsive mobile-first; CSS Modules cho module phức tạp (`calculator`, `schooli-os`). |
| **Code Quality** | **ESLint `10.9.1`** (`--max-warnings 0`) + **Prettier `3.9.6`** | Bắt buộc 0 lỗi TypeScript và 0 warning ESLint trước khi push. |

### 2.2. Thư viện Chuyên ngành & Học thuật
- **Hiển thị Toán học chuẩn sách in:** `katex` (`0.16.22` / `0.18.7`), `react-markdown`, `remark-math`, `rehype-katex`, `react-latex-next`.
- **Soạn thảo văn bản & Tài liệu Office (WordDocs 365 / PDF Studio):** `@tiptap/react` (`3.35.2` + bộ extension table/image/highlight/sub/sup), `docx` (`9.17.0`), `mammoth` (`1.13.1`), `pdf-lib` (`1.17.1`), `pdfjs-dist` (`6.5.438`), `ag-psd`, `fflate`.
- **AI, Thị giác máy tính & Lớp học trực tuyến:** `@google/genai` (`3.9.0`), `@mediapipe/tasks-vision` (`1.4.0`), `@jitsi/react-sdk` (`1.4.4`).
- **Cơ sở dữ liệu & Hạ tầng:** `@supabase/supabase-js` (`2.116.0`, có sẵn migration SQL Pharma FEFO trong `supabase/migrations/`), **GitHub** (quản lý mã nguồn nhánh `main`), **Vercel** (tự động CI/CD triển khai ra `https://lms.d10hub.io.vn`).

### 2.3. Quy trình Công cụ & Phần mềm Sản xuất Nội dung
- **IDE & AI Coding Assistant:** **VS Code** kết hợp **Google Antigravity** (AI Agent tự đọc PDF gốc, vẽ SVG vector chuẩn xác bằng toán học tọa độ, kiểm chứng phép tính bằng Node.js, chạy `check-types` / `lint` / `build` và đẩy Git).
- **Kho nguồn SGK chính thống:** **Google Drive** (kết nối qua CLI `gdrive readonly` để tải PDF gốc SGK Toán Kết nối tri thức Tập 1 & Tập 2, đọc từng trang ảnh bằng Vision để đảm bảo **0% bỏ sót bài tập**).
- **Hình vẽ toán học & 3D:** Tự vẽ **SVG vector thuần** (`apps/web/components/sgk/SgkDiagrams.tsx`) chuẩn quy ước SGK (nét liền/nét đứt, dấu căn `<SvgSqrt />`, cạnh/góc cần tìm nét liền đỏ + `?`, đồ thị hàm số, sơ đồ cây xác suất, hình không gian 3D).

---

## 3. SƠ LƯỢC CẤU TRÚC THƯ MỤC DỰ ÁN (`d10-platform`)

```text
d10-platform/
├── apps/
│   ├── web/                              # Ứng dụng chính (port 3000) -> lms.d10hub.io.vn
│   │   ├── app/
│   │   │   ├── layout.tsx                # Layout chung + metadata mặc định
│   │   │   ├── AppChromeGuard.tsx        # Tự ẩn Header/Footer khi ?embed=1 / PWA / iframe
│   │   │   ├── sitemap.ts                # Sitemap XML động (tự động gom SGK, CAS, Bài viết, Tri thức)
│   │   │   ├── robots.ts                 # Khai báo allow/disallow & trỏ về sitemap.xml
│   │   │   ├── giai-sgk/                 # HỆ THỐNG GIẢI SGK 3 TẦNG (SSG 100%)
│   │   │   │   ├── page.tsx              # Hub chọn lớp & chọn bộ sách (có thanh Lớp 6 -> 12)
│   │   │   │   ├── SgkShellLayout.tsx    # Khung 3 cột (Mục lục trái - Nội dung - Đề thi & Máy tính)
│   │   │   │   └── [bookSlug]/
│   │   │   │       ├── page.tsx          # Tầng 1: Mục lục sách (Tập 1 + Tập 2) + CollectionPage JSON-LD
│   │   │   │       └── [slug]/page.tsx   # Tầng 2 & 3: Tổng hợp bài học / Lý thuyết / Chi tiết từng bài lẻ
│   │   │   ├── huong-dan-cas/            # PROGRAMMATIC SEO MÁY TÍNH huy-990 PRO (SSG 100%)
│   │   │   │   ├── page.tsx              # Hub tổng hợp hướng dẫn bấm máy theo môn/lớp
│   │   │   │   └── [slug]/page.tsx       # Chi tiết từng dạng bấm phím + HowTo/FAQ JSON-LD + iframe CAS
│   │   │   ├── tim-kiem/[querySlug]/     # Search Landing Pages có bộ lọc noindex chống Thin Content
│   │   │   ├── calculator/               # Máy tính huy-990 PRO (layout.tsx riêng metadata + CAS/2D/3D)
│   │   │   ├── ichat/                    # Gia sư AI iChat (layout.tsx riêng metadata)
│   │   │   ├── practice/                 # Phòng luyện đề tự chấm (layout.tsx riêng metadata)
│   │   │   ├── schooli-os/               # Siêu ứng dụng Schooli OS (layout.tsx riêng metadata)
│   │   │   │   ├── pharma/               # 4 app Dược – Y tế (HIS, POS FEFO, PharmaCalc, MedCard)
│   │   │   │   └── games/                # D10 Game Center (6 game Canvas + 1 ví chung)
│   │   │   ├── tri-thuc/                 # Kho Tri Thức KNTT (/tri-thuc/[slug])
│   │   │   ├── bai-viet/ & tong-quan/    # Đề thi kiểm tra & lời giải chi tiết chuẩn biên tập
│   │   │   ├── worddocs/ & excelsheets/  # Bộ công cụ Office 365 trên web
│   │   │   ├── pdf-studio/, media-studio/, camera-studio/, live-class/, courses/, ...
│   │   │   └── api/                      # Route Handlers: chat, lead, ios-profile, pwa-icon
│   │   ├── components/
│   │   │   ├── sgk/SgkDiagrams.tsx       # Kho hàng trăm hình vẽ SVG 2D/3D/đồ thị/sơ đồ cây
│   │   │   └── seo/
│   │   │       ├── SeoFaqSection.tsx     # Khối FAQ HTML5 <details>/<summary> + FAQPage JSON-LD
│   │   │       └── RelatedSeoLinks.tsx   # Khối liên kết chéo 3 chiều (SGK <-> CAS <-> Luyện đề/AI)
│   │   ├── data/sgk/                     # KHO DỮ LIỆU GIẢI SGK CHUẨN SCHEMA SgkLessonFile
│   │   │   ├── toan-9-kntt/              # 10 chương | 54/54 bài (100%) | 32 lý thuyết | 337 bài tập
│   │   │   ├── toan-11-kntt/             # 9 chương  | 20/42 bài (đang nạp tiếp) | 16 lý thuyết | 142 bài tập
│   │   │   └── toan-12-kntt/             # 6 chương  | 25/25 bài (100%) | 19 lý thuyết | 213 bài tập
│   │   └── lib/
│   │       ├── sgkStore.ts               # Bộ đọc, chuẩn hóa & định tuyến 3 tầng cho dữ liệu SGK
│   │       ├── casGuides.ts              # 14+ hướng dẫn bấm máy huy-990 PRO + hàm gợi ý liên quan
│   │       ├── quantumMesh.ts            # Hằng số SITE_BASE_URL & lưới nút tri thức
│   │       └── posts.ts                  # Quản lý bài viết đề thi kiểm tra
│   └── docs/                             # App phụ Turborepo starter
├── packages/
│   ├── ui/                               # Thư viện UI dùng chung (@repo/ui)
│   ├── schooli/                          # Gói lõi dùng chung (@repo/schooli)
│   ├── eslint-config/ & typescript-config/
└── supabase/migrations/                  # Schema SQL 12 bảng Pharma POS/HIS + hàm FEFO
```

---

## 4. TOÀN BỘ CHIẾN LƯỢC & KIẾN TRÚC SEO ĐANG TRIỂN KHAI TRÊN WEB

Hệ thống SEO của `lms.d10hub.io.vn` kết hợp **Kiến trúc Giải SGK 3 Tầng (học hỏi ưu điểm VietJack/Loigiaihay nhưng sạch quảng cáo)** với **5 chiến lược Programmatic SEO quy mô lớn (chuẩn mô hình Shopee/Lazada chuyển hóa sang EdTech)**:

### 4.1. Kiến trúc SSG 100% & Kỹ thuật On-page Cốt lõi
1. **Static Site Generation (`generateStaticParams`) toàn diện:**
   - Hơn **764+ trang tĩnh HTML** được sinh sẵn lúc build (toàn bộ văn bản đề bài, công thức KaTeX, hình vẽ SVG, lời giải, FAQ và liên kết nội bộ đều nằm sẵn trong mã nguồn HTML trả về cho Googlebot).
2. **Tiêu đề bắt từ khóa dài (Long-tail `<title>`) chuẩn hành vi tìm kiếm học sinh:**
   - Trang từng bài tập lẻ: `Giải [Bài X] trang [Y] [Môn] [Lớp] Tập [1/2] Kết nối tri thức | Điểm 10⁺ Online`
   - Trang Lý thuyết: `Lý thuyết [Tên bài] (Tập [1/2]) | Điểm 10⁺ Online`
   - Trang Hướng dẫn bấm máy: `Cách bấm máy tính [Tên dạng toán] lớp [Lớp] trên huy-990 PRO | Điểm 10⁺ Online`
3. **Chống trùng `<title>` ở các trang Client Component (`"use client"`):**
   - Tách riêng Server `layout.tsx` xuất `metadata`, `canonical` và `openGraph` độc lập cho `/calculator`, `/ichat`, `/practice`, `/schooli-os`.
4. **Canonical & OpenGraph đầy đủ:** Mọi trang SGK, CAS, công cụ đều có `alternates.canonical` trỏ về domain chuẩn `https://lms.d10hub.io.vn/...` và thẻ `openGraph` để hiển thị đẹp khi chia sẻ Facebook/Zalo.

### 4.2. Hệ thống Structured Data (JSON-LD Rich Snippets) — 5 loại Schema
- **`BreadcrumbList`**: Có mặt trên mọi trang Giải SGK và Hướng dẫn CAS để hiển thị đường dẫn phân cấp trên Google Search.
- **`CollectionPage`**: Gắn trên trang Mục lục sách (`/giai-sgk/[bookSlug]`) và trang Hub bấm máy (`/huong-dan-cas`).
- **`Article`**: Gắn trên toàn bộ trang Tổng hợp bài học, trang Lý thuyết và trang Chi tiết từng bài tập lẻ.
- **`HowTo`**: Gắn trên toàn bộ trang `/huong-dan-cas/[slug]` mô tả từng bước bấm phím (`HowToStep`).
- **`FAQPage`**: Sinh tự động cùng khối HTML5 `<details>/<summary>` trong `SeoFaqSection.tsx` (không ẩn sau React state `onClick` để Googlebot đọc trọn vẹn 100%).

### 4.3. Programmatic SEO & Lợi thế Cạnh tranh Độc quyền
- **Cụm `/huong-dan-cas/[slug]`:** Khai thác lợi thế độc quyền mà các trang giải bài truyền thống không có — học sinh đọc hướng dẫn bấm phím và **bấm thử trực tiếp ngay trên máy tính `huy-990 PRO`** (nhúng dạng `<iframe src="/calculator?embed=1" loading="lazy" />`).
- **Tách tải trọng JS cho Googlebot:** Phần nội dung học thuật render hoàn toàn trên Server; iframe máy tính được gắn `loading="lazy"` và các ứng dụng nặng (Game/Studio) tách riêng route.

### 4.4. Mạng lưới Liên kết Nội bộ 3 Chiều (Cross-Silo Internal Linking)
- Component `<RelatedSeoLinks />` gắn tự động ở cuối mọi trang Giải SGK và Hướng dẫn bấm máy, tạo vòng lặp crawl khép kín:
  - **Chiều 1 (Tuần tự):** Nút `← Bài trước` / `Bài tiếp theo →` và danh sách tối đa 6 bài cùng chương/bài học.
  - **Chiều 2 (Giải SGK ↔ Bấm máy CAS):** Tự động chấm điểm theo `topicTags` và `grade` để gợi ý 4 hướng dẫn bấm máy `huy-990 PRO` sát nhất với bài học đang xem.
  - **Chiều 3 (Chuyển đổi hệ sinh thái):** Dẫn link trực tiếp sang `/calculator`, `/practice` (luyện đề tự chấm), `/ichat` (hỏi Gia sư AI).

### 4.5. Search Landing Pages có kiểm soát chống Thin Content (`/tim-kiem/[querySlug]`)
- Tìm kiếm hợp nhất không dấu trên cả 4 nguồn dữ liệu: **Giải SGK + Hướng dẫn CAS + Kho Tri Thức + Đề thi**.
- **Bộ lọc chất lượng tự động:** Chỉ bật `robots: { index: true, follow: true }` khi `results.length >= 3 && queryText.length >= 3`; các truy vấn vô nghĩa hoặc ít kết quả tự động gắn `noindex, follow` để bảo vệ Crawl Budget.

### 4.6. Sitemap & Robots Động
- **`/sitemap.xml` (`apps/web/app/sitemap.ts`):** Tự động cập nhật mỗi lần thêm bài học JSON hoặc hướng dẫn CAS mới với thang ưu tiên rõ ràng (`1.0` trang chủ → `0.95` Hub SGK → `0.94` Sách SGK & Hub CAS → `0.92` Lý thuyết → `0.90` Bài lẻ & CAS chi tiết).
- **`/robots.txt` (`apps/web/app/robots.ts`):** Cho phép crawl `/`, `/tri-thuc`, `/api/knowledge`; chặn `/api/chat`, `/api/lead`; khai báo rõ `Sitemap: https://lms.d10hub.io.vn/sitemap.xml`.

---

## 5. QUY ƯỚC BẮT BUỘC KHI AI KHÁC TIẾP TỤC PHÁT TRIỂN

1. **Lệnh kiểm chứng trước khi commit:**
   - `npx turbo run check-types --filter=web` (bắt buộc 0 lỗi TypeScript).
   - `npx turbo run lint --filter=web` (bắt buộc 0 warning với `--max-warnings 0`).
   - `npx turbo run build --filter=web` (kiểm chứng SSG toàn bộ khi xong một chương/tập lớn).
2. **Schema dữ liệu SGK (`SgkLessonFile` trong `apps/web/lib/sgkStore.ts`):**
   - Bắt buộc có `lessonSlug` (không dùng `slug` ở root), `bookSlug`, `chapterId`, `volume`, `items`.
   - Trong mỗi phần tử `items`: `prompt` phải là `string` (dùng `\n` xuống dòng), `solution` là `string[]`.
   - Khi thêm sách mới (ví dụ Toán 8/10), tạo `apps/web/data/sgk/<bookSlug>/book.json` và nối link trên thanh chọn lớp ở `apps/web/app/giai-sgk/page.tsx` và `SgkShellLayout.tsx`.
3. **Quy ước hình vẽ SVG (`SgkDiagrams.tsx`):**
   - Không vẽ badge tiêu đề thừa hay chú thích dài dòng; dùng `<SvgSqrt />` cho dấu căn; cạnh/góc cần tìm vẽ nét liền đỏ (`#dc2626`) kèm dấu `?`.
4. **Lộ trình nội dung kế tiếp:**
   - Hoàn thiện nốt **Toán 11 KNTT** (còn Bài 17 + Cuối chương 5 Tập 1, và Tập 2 Chương 6–9).
   - Mở rộng thêm **Toán 8, Toán 10 KNTT** và bổ sung thêm chuyên đề Hóa học / Vật lí / Sinh học vào `lib/casGuides.ts`.
   - Nộp lại `sitemap.xml` và gửi *Request Indexing* trên Google Search Console sau mỗi đợt bổ sung chương mới.
