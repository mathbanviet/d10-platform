# Gói tích hợp Schooli → lms.d10hub (16/12/2026)

Gói gửi cho nhân viên tích hợp và AI lập trình của họ.

- `HANDOFF-AI.md`: hướng dẫn từng bước cho AI (đầu vào, đầu ra, tệp dùng, cách thử, tiêu chí đạt, ranh giới).
- `doc-ban-giao/`: bản bàn giao cho người đọc (Word và PDF).
- `src/`: mã lõi Schooli (TypeScript, không giao diện) và lớp nối cho trang.
- `mau/`: câu hỏi mẫu giả, đề mẫu LaTeX và Word, hình mẫu, bản đồ kiến thức Toán 9.
- `tests/`: kiểm tra tự động.

Chạy thử: cài Node 20+, rồi `npm install` và `npm run kiem` (11 tệp test, 119 test đạt).

Câu trong `mau/` là câu giả để thử, chưa qua giáo viên duyệt, không đưa cho học sinh.
Gói không chứa khóa, mật khẩu, tệp .env hay dữ liệu học sinh.
