# HANDOFF-AI: tích hợp phần hay của Schooli vào lms.d10hub

Tệp này viết cho một AI lập trình (hoặc lập trình viên) sẽ nối gói này vào trang https://lms.d10hub.io.vn.
Đọc hết tệp trước khi sửa mã của trang. Tài liệu cho người đọc là `doc-ban-giao/` (Word, PDF) và `README.md`.

## 0. Bối cảnh ngắn

- Trang lms.d10hub ("Điểm 10+ Online (Schooli OS)") đang chạy thật: khóa học, Kho Tri Thức, phòng thi mã 6 số, iChat AI, Lớp Live, trò chơi/XP.
- Schooli là nền tảng dạy học số của Điểm 10+. Gói này lấy phần lõi Schooli đã có test (TypeScript thuần, không giao diện) và mẫu dữ liệu của kho Toán 9, để bù 6 phần trang còn thiếu.
- **Người viết gói chưa thấy mã nguồn của lms.d10hub.** Mọi chỗ "cắm vào trang" dưới đây là giả định, phải dò mã trang trước (mục 2).
- Mã trong `src/schooli-core/` chép nguyên từ nhánh `duet/s01-schooli-ban-dau` (commit `99c5a26`) của repo diem10-online, thư mục `schooli/apps/classroom/src/core`. `src/hinh/ve-hinh.ts` chép nguyên từ `LMS_TS10/web/lib/ve-hinh.ts` cùng repo. Không sửa hai thư mục này; cần đổi thì bọc ở `src/tich-hop/`.

## 1. Chạy gói

```bash
npm install
npm run kiem        # tsc --noEmit + vitest: phải ra 11 tệp, 119 test đạt
npm run tao-hinh    # chỉ khi đổi tệp mau/hinh/*.ve: vẽ lại *.svg
```

Node 20 trở lên. Gói chỉ cần `katex` và `fflate` khi chạy; còn lại là công cụ test.

## 2. Dò mã trang trước khi cắm

Trả lời 6 câu này và ghi vào mô tả PR của trang:

1. Khung gì? Xem `package.json` của trang: có `next` (Next.js), `vite`, `nuxt`...? Next.js thì xem có thư mục `app/` (App Router) hay `pages/`.
2. Dữ liệu ở đâu? Tìm `createClient(` của `@supabase/supabase-js`, hoặc API riêng. Ghi tên bảng câu hỏi, đề, bài làm nếu có.
3. Chấm điểm đang làm ở đâu? Nếu đáp án đang được gửi xuống trình duyệt HS thì đó là lỗi cần sửa trước (mục 4).
4. Trang đã nạp KaTeX/MathJax chưa? Đang hiện công thức bằng gì?
5. Kho Tri Thức lưu chuyên đề theo mã nào? Trang hiện dùng các mã như `math-09-quadratic-viete` (xem `mau/bang-noi-chuyen-de.csv`).
6. Lớp Live đang dùng gì (Jitsi, Zoom, khác)?

Chép gói vào trang như một thư mục thư viện, ví dụ `lib/schooli/` (giữ nguyên cấu trúc `schooli-core/`, `hinh/`, `tich-hop/`), rồi import từ `lib/schooli/tich-hop`. Thêm `katex` và `fflate` vào dependencies của trang. Chạy test của gói trong CI của trang.

## 3. Bản đồ tệp

| Tệp | Dùng cho phần |
|---|---|
| `src/tich-hop/cau-hoi.ts` | Kiểu `CauHoi` chung (4 dạng), `kiemCau`, `banGuiHS`, `duocHienChoHS` — mọi phần |
| `src/tich-hop/chuyen-doi.ts` | Đổi ExamQuestion ↔ CauHoi, gói MathBank → CauHoi — phần 1, 2, 3 |
| `src/tich-hop/cham.ts` | `chamCau`, `chamBai` (dùng `scoreObjective` của Schooli) — phần 1, 3 |
| `src/tich-hop/hien-thi.ts` | `hienNoiDung`: chữ + LaTeX → HTML an toàn — phần 1, 3, 5 |
| `src/tich-hop/index.ts` | Cửa vào duy nhất, chỉ import từ đây |
| `src/schooli-core/exam.ts` | `parseExTest` (khuôn ex_test), `hideAnswers`, `splitMath` — phần 1 |
| `src/schooli-core/docx.ts` | `readDocx` (Word → ex_test, cần `DOMParser`) — phần 2 |
| `src/schooli-core/assignments.ts` | `scoreObjective`, `tfPoints`, `sameShortAnswer`, vòng giao/nộp/chữa bài — phần 1, 3 |
| `src/schooli-core/formula.ts` | `renderFormula` (KaTeX, `trust: false`, tối đa 1000 ký tự) |
| `src/schooli-core/geometry.ts`, `graph.ts` | Hình học/đồ thị của bảng giảng Schooli — tham khảo cho phần 4 |
| `src/schooli-core/room.ts`, `pairing.ts`, `board.ts`, `lifecycle.ts`, `quiz.ts` | Lớp Live của Schooli — chỉ cho phần 6, chưa dùng |
| `src/hinh/ve-hinh.ts` | Ngôn ngữ vẽ hình → SVG (`veSvg`) và TikZ (`sangTikz`) — phần 4 |
| `mau/cau-hoi.schema.json` | JSON Schema của `CauHoi` |
| `mau/cau-mau.json` | 16 câu GIẢ (5 TN, 4 Đúng/Sai, 4 trả lời ngắn, 3 tự luận), 3 câu có hình |
| `mau/goi-mau.json` | Gói giả theo định dạng `goi.json` của kho MathBank |
| `mau/de-mau-ex-test.tex` + `.ket-qua.json` | Đề LaTeX giả 4 câu và kết quả mong đợi |
| `mau/de-mau-equation.docx` | Đề Word giả 4 câu, công thức gõ bằng Insert > Equation |
| `mau/hinh/*.ve`, `*.svg` | 3 hình mẫu: mã vẽ và SVG đã vẽ |
| `mau/kho-toan9/*.csv` | Bản đồ kiến thức Toán 9: 57 nút, 54 dạng TS10 TP.HCM, 65 mã lỗi, 6 tiểu dạng |
| `mau/bang-noi-chuyen-de.csv` | Nối chuyên đề của trang với nút kho |
| `tests/mau.test.ts`, `tests/hinh.test.ts` | Tiêu chí đạt của mẫu và phần tích hợp |

## 4. Ranh giới (không được vượt)

1. **Chấm ở máy chủ.** Bản câu đầy đủ (có `dap_an`, `loi_giai`) chỉ ở máy chủ. Trình duyệt HS chỉ nhận `banGuiHS(c)` (hoặc `hideAnswers(q)` với ExamQuestion). Đáp án và lời giải chỉ gửi xuống sau khi GV bấm hiện.
2. **Chỉ câu `da_duyet` được hiện cho HS** (`duocHienChoHS`). Câu trong `mau/` là `mau`, câu mới nạp là `chua_duyet`: chỉ dùng để thử và cho GV duyệt.
3. **Kho chỉ đọc.** Trang đọc kho, không ghi ngược vào kho MathBank. Supabase phía trình duyệt chỉ dùng khóa công khai (anon/publishable) kèm RLS; không bao giờ đưa khóa quản trị (service_role) vào mã trang hay vào gói này.
4. **Không lưu ảnh HS thật** khi thử. Ảnh bài làm chỉ dùng ảnh giả cho đến khi anh Hành chốt chỗ lưu và thời gian giữ.
5. **Phần 6 (Lớp Live) chờ anh Hành duyệt** (chọn Jitsi hay Zoom, đăng nhập, chi phí). Không làm phần 6 khi chưa có chữ duyệt.
6. Không gửi dữ liệu HS, đề thật hay khóa nào ra dịch vụ ngoài khi thử.

## 5. Sáu phần, theo thứ tự làm

### Phần 1 — Dán đề LaTeX, 4 dạng câu, hiện công thức

- **Đầu vào:** chữ GV dán theo khuôn ex_test (`\begin{ex}…\end{ex}`, `\choice`, `\choiceTF`, `\shortans{}`, `\loigiai{}`, `\True`).
- **Đầu ra:** danh sách `CauHoi` trạng thái `chua_duyet`, màn xem trước hiện công thức, danh sách lỗi.
- **Dùng:** `parseExTest` → `tuExamQuestion(q, { nhan, diem })` → `kiemCau` → `hienNoiDung`.
- **Cắm vào trang:** màn GV tạo đề/phòng thi. Next.js: phần đọc chạy được ở trình duyệt (không cần đáp án bí mật vì đây là màn GV); lưu xuống máy chủ qua API của trang.
- **Test:** `npx vitest run tests/mau.test.ts -t "phần 1"`.
- **Đạt khi:**
  - Dán `mau/de-mau-ex-test.tex` thì hiện 4 câu: TN đáp án A, Đúng/Sai `ĐĐSĐ`, trả lời ngắn `113,0`, một câu tự luận; không báo lỗi.
  - Công thức `$x_1^2 + x_2^2$` hiện thành công thức KaTeX, không hiện chữ thô.
  - Dán `<script>alert(1)</script>` thì hiện nguyên văn dạng chữ, không chạy.
  - Công thức sai (ví dụ `$\frac{1}{$`) hiện khung đỏ nhạt, trang không vỡ.
  - Câu TN có hai phương án trùng hoặc thiếu đáp án thì `kiemCau` báo lỗi và không cho lưu `da_duyet`.

### Phần 2 — Nhập đề Word

- **Đầu vào:** tệp .docx ≤ 10 MB (`MAX_DOCX_BYTES`). Công thức phải gõ bằng Insert > Equation. Đáp án TN gạch chân, tô đỏ hoặc tô nền; Đúng/Sai tô đỏ mệnh đề đúng; "Đáp số:" cho trả lời ngắn; "Lời giải:" cho lời giải.
- **Đầu ra:** chữ ex_test (đưa vào màn phần 1), ảnh trong tệp, cảnh báo, thống kê.
- **Dùng:** `readDocx(bytes)` → `.exTest` → luồng phần 1.
- **Cắm vào trang:** nút "Nhập Word" trên màn phần 1. `readDocx` cần `DOMParser`: có sẵn ở trình duyệt; nếu chạy trên máy chủ Node thì cần `jsdom` hoặc `@xmldom/xmldom` (gói test bằng jsdom).
- **Test:** `npx vitest run tests/mau.test.ts -t "phần 2"` và `src/schooli-core/docx.test.ts`.
- **Đạt khi:**
  - Nhập `mau/de-mau-equation.docx` ra 4 câu: TN đáp án B, Đúng/Sai `a, c` đúng, trả lời ngắn `16`, một tự luận; `x²` thành `{x}^{2}`, phân số thành `\dfrac{1}{2}`, căn thành `\sqrt{49}`.
  - Tệp có MathType: hiện cảnh báo "[MathType chưa đọc]" kèm số chỗ, không im lặng bỏ.
  - Chữ đứng trước "Câu 1." (tiêu đề đề thi) hiện thành một câu thừa: màn xem trước phải cho GV xóa câu đó.

### Phần 3 — Kho đề Toán 9 (HK2, TS10) từ kho MathBank

- **Đầu vào:** tệp `goi.json` của kho MathBank (định dạng như `mau/goi-mau.json`).
- **Đầu ra:** `CauHoi[]` gắn nhãn nút kiến thức, dạng TS10, mức độ, mã lỗi; chấm được bằng `chamBai`.
- **Dùng:** `tuGoiMathBank(g)` → `kiemCau` → lưu; khi HS làm bài: máy chủ giữ bản đủ, gửi `banGuiHS`; nộp xong máy chủ gọi `chamBai(ds, traLoi)`.
- **Cắm vào trang:** bước đầu đặt các tệp JSON tĩnh trong thư mục dữ liệu của trang (không cần bảng mới); khi ổn mới đưa vào cơ sở dữ liệu. Câu trả lời HS lưu dạng: TN `"B"`, Đúng/Sai `"ĐSĐS"` (ô bỏ trống ghi `-`), trả lời ngắn là số như HS gõ.
- **Test:** `npx vitest run tests/mau.test.ts -t "chấm|MathBank"`.
- **Đạt khi:**
  - `goi-mau.json` ra 6 câu id `MAU-GOI-01-b1a` … `b4b`, đều `chua_duyet`, câu tự luận giữ đề chung "Cho phương trình …".
  - Đúng/Sai chấm theo bậc: đúng 1/2/3/4 ý được 0,1 / 0,25 / 0,5 / 1 phần điểm câu.
  - Trả lời ngắn `113.0`, `113,0` và `113` cùng đúng khi đáp án `113,0`; `113,1` sai.
  - Câu tự luận vào danh sách `cho_gv_cham`, không tự cho điểm.
  - Bản gửi HS không có `dap_an`, `loi_giai`, hình lời giải (kiểm bằng xem mạng trong DevTools).

### Phần 4 — Hình vẽ SVG cho câu hỏi

- **Đầu vào:** mã vẽ (xem `mau/hinh/*.ve`; lệnh: điểm `A(0,0)`, `doan AB`, `dut CH`, `tron O A`, `vuong AHC`, `nhan A duoi`, `truc x0 x1 y0 y1`, `ham y = x^2 [a,b]`, `chieu A`).
- **Đầu ra:** SVG nền trắng, không có script; bản TikZ để in đề.
- **Dùng:** `docMa(ma)` → `m.loi` rỗng → `veSvg(m)`; `sangTikz(m)` khi xuất PDF/LaTeX.
- **Cắm vào trang:** lưu tệp `.svg` (đã vẽ sẵn) cạnh câu; trường `hinh[].tep` trỏ tới tệp, `ma_ve` giữ mã gốc để sửa. Hiện bằng `<img src="….svg">`, không chèn SVG thô vào DOM nếu SVG đến từ người dùng.
- **Test:** `npx vitest run tests/hinh.test.ts`.
- **Đạt khi:** 3 hình mẫu vẽ không lỗi, SVG khớp tệp đã lưu, không có `<script>`/`on…=`; câu `mau-ds-04` hiện tam giác vuông tại A khi HS làm bài, câu `mau-tln-04` chỉ hiện parabol sau khi GV mở lời giải.

### Phần 5 — Kho Tri Thức Toán 9

- **Đầu vào:** `mau/kho-toan9/KNOWLEDGE-MAP.csv` (57 nút), `TS10-HCM-DANG.csv`, `ERROR-CODES.csv`, `TIEU-DANG.csv`; `mau/bang-noi-chuyen-de.csv`.
- **Đầu ra:** trang chuyên đề của Kho Tri Thức có danh sách dạng (nút), phương pháp, lỗi hay gặp, và câu luyện tập lọc theo `nhan.ma_nut`.
- **Cắm vào trang:** dùng `bang-noi-chuyen-de.csv` để gắn nút vào chuyên đề hiện có của trang; 5 nhóm `(chua_co_tren_trang)` là chỗ trang chưa có chuyên đề (y = ax², căn thức, bất phương trình, thống kê–xác suất, phần trăm).
- **Test:** `npx vitest run tests/mau.test.ts -t "bảng nối|nhãn"`.
- **Đạt khi:** mở chuyên đề `math-09-he-phuong-trinh` thấy 4 nút `K9-HE-01` … `K9-HE-04`; mọi mã trong câu mẫu tìm thấy trong CSV.
- **Lưu ý bắt buộc:** mọi nút đang ở trạng thái `AI_DE_XUAT` (AI đề xuất, chưa GV kiểm định). Trang phải hiện nhãn "đang kiểm định" hoặc chỉ hiện cho GV, cho đến khi anh Hành duyệt.

### Phần 6 — Lớp Live kiểu Schooli (CHƯA LÀM)

- Chờ anh Hành chọn Jitsi hay Zoom, chốt đăng nhập và chi phí. Mã tham khảo: `room.ts`, `pairing.ts`, `board.ts`, `lifecycle.ts`, `quiz.ts` và test của chúng. Không cắm khi chưa có chữ duyệt.

## 6. Chưa biết / còn thiếu

- Mã nguồn lms.d10hub: chưa thấy, nên chưa biết khung, bảng dữ liệu, chỗ chấm điểm hiện tại.
- Câu thật của kho: gói chỉ có câu giả. Gói câu thật nào đã được GV duyệt để đưa lên trang thì anh Hành chốt.
- Bản đồ kiến thức chưa kiểm định (xem phần 5).
- `de-mau-equation.docx` dựng bằng mã, đã đọc đúng bằng `readDocx`, nhưng chưa mở thử bằng Microsoft Word.
- `readDocx` chưa đọc công thức MathType và hình EMF/WMF.
- Bảng nối chuyên đề là đề xuất của AI theo tên chuyên đề trên trang ngày 16/12/2026; GV cần xem lại.

## 7. Khi xong mỗi phần

Chạy `npm run kiem` của gói và test của trang; ghi vào PR: phần nào, tiêu chí nào đã đạt (chép danh sách "Đạt khi"), chỗ nào lệch giả định ở mục 2.
