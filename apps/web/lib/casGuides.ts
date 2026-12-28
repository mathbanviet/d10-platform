export interface CasGuideFaq {
  question: string;
  answer: string;
}

export interface CasGuideItem {
  slug: string;
  title: string;
  shortTitle: string;
  subject: "Toán" | "Vật lí" | "Hóa học" | "Sinh học";
  grades: number[];
  modeCode: string;
  modeLabel: string;
  summary: string;
  topicTags: string[];
  relatedSgkBookSlug?: string;
  relatedSgkLessonSlug?: string;
  exampleProblem: string;
  keySequence: string[];
  exampleResult: string;
  tips: string[];
  faqs: CasGuideFaq[];
  updatedAt: string;
}

export const CAS_GUIDES: CasGuideItem[] = [
  {
    slug: "giai-he-phuong-trinh-bac-nhat-hai-an-lop-9",
    title: "Cách bấm máy tính giải hệ phương trình bậc nhất hai ẩn lớp 9",
    shortTitle: "Giải hệ PT bậc nhất 2 ẩn",
    subject: "Toán",
    grades: [9, 10],
    modeCode: "EQN-2",
    modeLabel: "Hệ phương trình 2 ẩn",
    summary:
      "Hướng dẫn bấm máy tính huy-990 PRO / Casio 880BTG giải nhanh hệ phương trình bậc nhất hai ẩn ax + by = c, nhận biết hệ vô nghiệm và vô số nghiệm trong 5 giây.",
    topicTags: ["he-phuong-trinh", "toan-9", "dai-so", "phuong-trinh"],
    relatedSgkBookSlug: "toan-9-kntt",
    relatedSgkLessonSlug: "bai-1-khai-niem-phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an",
    exampleProblem: "Giải hệ phương trình: 2x + 3y = 7 và x - y = 1.",
    keySequence: [
      "Mở máy tính huy-990 PRO → chọn nút MENU → chọn chế độ Hệ PT / Phương trình.",
      "Chọn Hệ phương trình bậc nhất 2 ẩn (ax + by = c).",
      "Nhập lần lượt hệ số dòng 1: 2 [=] 3 [=] 7 [=].",
      "Nhập lần lượt hệ số dòng 2: 1 [=] -1 [=] 1 [=].",
      "Nhấn [=] để xem nghiệm x = 2, nhấn [▼] để xem y = 1.",
    ],
    exampleResult: "Hệ phương trình có nghiệm duy nhất (x; y) = (2; 1).",
    tips: [
      "Luôn chuyển vế đưa hệ về đúng dạng chuẩn ax + by = c (hệ số tự do c ở vế phải) trước khi nhập.",
      "Nếu máy báo Vô nghiệm (No Solution) hoặc Vô số nghiệm (Infinite Sol), hãy kiểm tra lại tỉ lệ a/a' = b/b'.",
    ],
    faqs: [
      {
        question: "Hệ phương trình có phân số hoặc căn thức thì nhập thế nào trên huy-990 PRO?",
        answer:
          "Bạn có thể bấm trực tiếp phím phân số [a/b] hoặc phím căn [√] ngay tại từng ô hệ số, máy tự tính chính xác dạng phân số rút gọn.",
      },
      {
        question: "Làm sao biết hệ phương trình vô nghiệm hay vô số nghiệm khi bấm máy?",
        answer:
          "Khi định thức D = 0, máy sẽ báo trực tiếp 'Vô nghiệm' nếu hai đường thẳng song song hoặc 'Vô số nghiệm' nếu hai đường thẳng trùng nhau.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "giai-phuong-trinh-bac-hai-mot-an-va-dinh-li-viete",
    title: "Cách bấm máy tính giải phương trình bậc hai một ẩn & kiểm tra Vi-ét",
    shortTitle: "Giải PT bậc 2 & Vi-ét",
    subject: "Toán",
    grades: [9, 10],
    modeCode: "QUAD",
    modeLabel: "Phương trình bậc 2",
    summary:
      "Hướng dẫn bấm máy huy-990 PRO giải phương trình bậc hai ax² + bx + c = 0, tìm giá trị lớn nhất/nhỏ nhất của parabol và kiểm chứng tổng tích nghiệm theo định lí Vi-ét.",
    topicTags: ["phuong-trinh-bac-hai", "viete", "toan-9", "dai-so"],
    relatedSgkBookSlug: "toan-9-kntt",
    relatedSgkLessonSlug: "bai-19-phuong-trinh-bac-hai-mot-an",
    exampleProblem: "Giải phương trình x² - 5x + 6 = 0 và tìm tổng, tích hai nghiệm.",
    keySequence: [
      "Chọn MENU → Phương trình → Đa thức bậc 2 (ax² + bx + c = 0).",
      "Nhập hệ số: a = 1 [=], b = -5 [=], c = 6 [=].",
      "Nhấn [=] để đọc nghiệm x₁ = 3, x₂ = 2.",
      "Nhấn tiếp [▼] để xem toạ độ đỉnh parabol (Giá trị nhỏ nhất y = -1/4 tại x = 5/2).",
    ],
    exampleResult: "Phương trình có 2 nghiệm phân biệt x₁ = 3, x₂ = 2; S = x₁ + x₂ = 5, P = x₁x₂ = 6.",
    tips: [
      "Nếu phương trình có nghiệm phức chứa chữ i, chứng tỏ Δ < 0 nên phương trình vô nghiệm trên tập số thực ℝ.",
    ],
    faqs: [
      {
        question: "Máy tính có tìm luôn đỉnh Parabol y = ax² + bx + c không?",
        answer:
          "Có. Sau khi hiện x₁, x₂, bạn bấm mũi tên xuống [▼] sẽ thấy ngay hoành độ và tung độ cực trị (đỉnh Parabol).",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "giai-he-phuong-trinh-bac-nhat-ba-an",
    title: "Cách bấm máy tính giải hệ phương trình bậc nhất ba ẩn x, y, z",
    shortTitle: "Giải hệ PT bậc nhất 3 ẩn",
    subject: "Toán",
    grades: [10, 11, 12],
    modeCode: "EQN-3",
    modeLabel: "Hệ phương trình 3 ẩn",
    summary:
      "Bấm máy nhanh hệ 3 phương trình 3 ẩn trên huy-990 PRO phục vụ tìm phương trình mặt cầu, mặt phẳng Oxyz Toán 12 và cân bằng phản ứng Hóa học.",
    topicTags: ["he-phuong-trinh", "oxyz", "mat-cau", "toan-12"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-17-phuong-trinh-mat-cau",
    exampleProblem: "Giải hệ: x + y + z = 6; 2x - y + z = 3; x + 2y - z = 2.",
    keySequence: [
      "Chọn MENU → Hệ phương trình → 3 ẩn (ax + by + cz = d).",
      "Nhập ma trận hệ số 3×4 theo từng dòng, kết thúc mỗi số bằng [=].",
      "Nhấn [=] để xem x = 1, y = 2, z = 3.",
    ],
    exampleResult: "Nghiệm duy nhất (x; y; z) = (1; 2; 3).",
    tips: [
      "Ứng dụng cực mạnh khi tìm tâm và bán kính mặt cầu đi qua 4 điểm trong Toán 12 Chương 5.",
    ],
    faqs: [
      {
        question: "Nếu một phương trình bị khuyết ẩn y thì nhập số mấy?",
        answer: "Bạn phải nhập hệ số 0 cho ẩn bị khuyết đó để không bị lệch cột hệ số.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-dao-ham-tai-mot-diem-va-khao-sat-ham-so-lop-12",
    title: "Cách bấm máy tính tính đạo hàm tại một điểm & tìm cực trị hàm số lớp 12",
    shortTitle: "Tính đạo hàm & Cực trị",
    subject: "Toán",
    grades: [11, 12],
    modeCode: "DERIV",
    modeLabel: "Đạo hàm & Khảo sát",
    summary:
      "Hướng dẫn bấm phím d/dx trên huy-990 PRO để tính đạo hàm tại điểm x₀, kiểm tra nhanh phương trình tiếp tuyến và khoảng đồng biến, nghịch biến Toán 11–12.",
    topicTags: ["dao-ham", "cuc-tri", "khao-sat-ham-so", "toan-12", "toan-11"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-1-tinh-don-dieu-va-cuc-tri-cua-ham-so",
    exampleProblem: "Tính đạo hàm của f(x) = x³ - 3x² + 2 tại x = 2.",
    keySequence: [
      "Nhấn phím [SHIFT] + [∫] để gọi toán tử đạo hàm d/dx(□)|_{x=□}.",
      "Nhập biểu thức x³ - 3x² + 2 vào khung hàm số.",
      "Chuyển con trỏ sang ô x = rồi nhập 2.",
      "Nhấn [=] để nhận ngay kết quả f'(2) = 0.",
    ],
    exampleResult: "f'(2) = 0 (x = 2 là điểm cực tiểu của hàm số).",
    tips: [
      "Khi đạo hàm hàm lượng giác (sin, cos, tan), bắt buộc chuyển máy sang đơn vị Rađian (RAD) trước khi bấm.",
    ],
    faqs: [
      {
        question: "Làm sao kiểm tra nhanh kết quả đạo hàm f'(x) mình tự tính đúng hay sai?",
        answer:
          "Thay một giá trị bất kì như x = 1,23 vào biểu thức bạn tính rồi trừ đi giá trị d/dx trên máy tại x = 1,23; nếu hiệu bằng 0 là chính xác.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-tich-phan-xac-dinh-va-dien-tich-hinh-phang-lop-12",
    title: "Cách bấm máy tính tính tích phân xác định & diện tích hình phẳng lớp 12",
    shortTitle: "Tích phân & Diện tích",
    subject: "Toán",
    grades: [12],
    modeCode: "INTEGRAL",
    modeLabel: "Tích phân xác định",
    summary:
      "Hướng dẫn bấm phím ∫ trên huy-990 PRO tính tích phân xác định, diện tích hình phẳng có giá trị tuyệt đối và thể tích khối tròn xoay Toán 12 Chương 4.",
    topicTags: ["tich-phan", "nguyen-ham", "dien-tich", "the-tich", "toan-12"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-12-tich-phan",
    exampleProblem: "Tính tích phân I = ∫ từ 0 đến 2 của (3x² + 2x) dx.",
    keySequence: [
      "Nhấn phím tích phân [∫] trên bàn phím huy-990 PRO.",
      "Nhập hàm số 3x² + 2x vào dấu tích phân.",
      "Dùng phím mũi tên nhập cận dưới 0 và cận trên 2.",
      "Nhấn [=] để nhận ngay kết quả I = 12.",
    ],
    exampleResult: "I = 12.",
    tips: [
      "Để tính diện tích hình phẳng giới hạn bởi f(x) và g(x), dùng phím [Abs] (giá trị tuyệt đối): ∫|f(x) - g(x)|dx.",
    ],
    faqs: [
      {
        question: "Tại sao bấm tích phân hàm lượng giác bị sai kết quả?",
        answer:
          "Lỗi phổ biến nhất là quên chuyển đơn vị góc từ Độ (DEG) sang Rađian (RAD). Luôn kiểm tra biểu tượng 'R' trên thanh trạng thái máy tính.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tim-gia-tri-lon-nhat-nho-nhat-bang-table-lop-12",
    title: "Cách bấm máy tính tìm GTLN, GTNN của hàm số bằng bảng giá trị TABLE",
    shortTitle: "Tìm GTLN, GTNN (TABLE)",
    subject: "Toán",
    grades: [10, 11, 12],
    modeCode: "TABLE",
    modeLabel: "Bảng giá trị TABLE",
    summary:
      "Dùng chế độ TABLE trên huy-990 PRO quét bảng giá trị f(x) trên đoạn [a; b] để tìm nhanh giá trị lớn nhất, nhỏ nhất và tập giá trị hàm số lượng giác.",
    topicTags: ["gtln-gtnn", "table", "ham-so", "toan-12", "toan-11"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-2-gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so",
    exampleProblem: "Tìm GTLN và GTNN của y = x³ - 3x + 1 trên đoạn [-2; 2].",
    keySequence: [
      "Chọn MENU → Bảng giá trị (TABLE).",
      "Nhập f(x) = x³ - 3x + 1 → nhấn [=].",
      "Thiết lập Start = -2, End = 2, Step = (2 - (-2))/20 = 0,2.",
      "Duyệt cột f(x) để đọc GTLN = 3 (tại x = -1 và x = 2), GTNN = -1 (tại x = 1 và x = -2).",
    ],
    exampleResult: "max f(x) = 3; min f(x) = -1 trên [-2; 2].",
    tips: [
      "Công thức chọn bước nhảy đẹp: Step = (End - Start) / 20 (hoặc / 29 nếu tắt g(x)).",
    ],
    faqs: [
      {
        question: "Với đoạn [0; 2π] của hàm lượng giác nên chọn Step bằng bao nhiêu?",
        answer: "Nên chuyển sang chế độ RAD và đặt Step = π/12 (tương ứng mỗi bước 15°) để đi qua mọi góc đặc biệt.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-tich-co-huong-va-goc-vecto-khong-gian-oxyz-lop-12",
    title: "Cách bấm máy tính tích có hướng, tích vô hướng và góc vectơ Oxyz lớp 12",
    shortTitle: "Vectơ Oxyz & Tích có hướng",
    subject: "Toán",
    grades: [12],
    modeCode: "VECTOR",
    modeLabel: "Vectơ 3D Oxyz",
    summary:
      "Hướng dẫn nhập vectơ 3 chiều trên huy-990 PRO để tính tích có hướng [u, v] tìm vectơ pháp tuyến mặt phẳng, tính diện tích tam giác và góc giữa hai đường thẳng Oxyz.",
    topicTags: ["vecto", "oxyz", "mat-phang", "duong-thang", "toan-12"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-14-phuong-trinh-mat-phang",
    exampleProblem: "Tìm tích có hướng của u = (1; 2; -1) và v = (2; -1; 3).",
    keySequence: [
      "Chọn MENU → Vectơ (VECTOR) → tạo VctA (kích thước 3): nhập (1; 2; -1).",
      "Tạo VctB (kích thước 3): nhập (2; -1; 3).",
      "Quay về màn hình tính, bấm [VctA] × [VctB] [=].",
      "Đọc kết quả tích có hướng (5; -5; -5).",
    ],
    exampleResult: "[u, v] = (5; -5; -5) — có thể chọn vectơ pháp tuyến gọn n = (1; -1; -1).",
    tips: [
      "Diện tích tam giác ABC bằng 1/2 độ dài tích có hướng |[AB, AC]|; bấm Abs(VctA × VctB) / 2.",
    ],
    faqs: [
      {
        question: "Làm sao tính góc giữa hai vectơ trong Oxyz trên huy-990 PRO?",
        answer:
          "Dùng lệnh Angle(VctA, VctB) trong menu OPTN của chế độ Vectơ để ra trực tiếp số đo góc theo độ hoặc rađian.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-so-trung-binh-phuong-sai-do-lech-chuan-thong-ke",
    title: "Cách bấm máy tính số trung bình, phương sai, độ lệch chuẩn mẫu ghép nhóm",
    shortTitle: "Thống kê 1 biến (s², s)",
    subject: "Toán",
    grades: [10, 11, 12],
    modeCode: "STAT-1",
    modeLabel: "Thống kê 1 biến",
    summary:
      "Bật cột tần số Frequency trên huy-990 PRO để tính nhanh số trung bình x̄, phương sai s² và độ lệch chuẩn s của mẫu số liệu ghép nhóm Toán 11 & Toán 12 Chương 3.",
    topicTags: ["thong-ke", "phuong-sai", "do-lech-chuan", "mau-ghep-nhom", "toan-12", "toan-11"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-10-phuong-sai-va-do-lech-chuan",
    exampleProblem: "Tính số trung bình và độ lệch chuẩn cho 3 nhóm có giá trị đại diện 5, 15, 25 với tần số 4, 10, 6.",
    keySequence: [
      "Bật cột tần số (Frequency: ON) trong cài đặt Thống kê.",
      "Chọn MENU → Thống kê (STAT) → 1 biến.",
      "Nhập cột x (giá trị đại diện): 5, 15, 25; nhập cột Freq (tần số): 4, 10, 6.",
      "Chọn OPTN → Tính 1 biến: đọc x̄ = 16, σ²x = 49 (phương sai) và σx = 7 (độ lệch chuẩn).",
    ],
    exampleResult: "x̄ = 16; s² = 49; s = 7.",
    tips: [
      "Trong chương trình SGK KNTT, phương sai mẫu ghép nhóm chia cho n (ứng với kí hiệu σ²x trên máy tính, không phải s²x chia n - 1).",
    ],
    faqs: [
      {
        question: "Trên máy tính có hai kí hiệu σx và sx, thi Toán 12 lấy cái nào?",
        answer:
          "Theo SGK Toán 12 Kết nối tri thức, phương sai chia cho cỡ mẫu n nên bạn luôn đọc giá trị σ²x (phương sai) và σx (độ lệch chuẩn).",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-gioi-han-day-so-va-gioi-han-ham-so-lop-11",
    title: "Cách bấm máy tính kiểm tra giới hạn dãy số và giới hạn hàm số lớp 11",
    shortTitle: "Tính giới hạn (CALC)",
    subject: "Toán",
    grades: [11, 12],
    modeCode: "CALC-LIM",
    modeLabel: "Giới hạn với CALC",
    summary:
      "Mẹo dùng phím CALC thay giá trị x = x₀ ± 10⁻⁷ hoặc x = 10⁹ trên huy-990 PRO để kiểm chứng tức thì giới hạn hữu hạn, giới hạn một bên và giới hạn vô cực Toán 11 Chương 5.",
    topicTags: ["gioi-han", "day-so", "ham-so", "toan-11"],
    relatedSgkBookSlug: "toan-11-kntt",
    relatedSgkLessonSlug: "bai-16-gioi-han-cua-ham-so",
    exampleProblem: "Kiểm tra nhanh giới hạn lim_{x → 0} (√(x² + 9) - 3) / x².",
    keySequence: [
      "Nhập nguyên biểu thức (√(x² + 9) - 3) / x² vào màn hình tính thường.",
      "Nhấn phím [CALC], nhập x = 0.0001 (hoặc 10⁻⁴) rồi nhấn [=].",
      "Máy trả về 0,16666666... chính là phân số 1/6.",
    ],
    exampleResult: "lim = 1/6 ≈ 0,166667.",
    tips: [
      "Giới hạn phải x → x₀⁺: nhập x₀ + 10⁻⁶; giới hạn trái x → x₀⁻: nhập x₀ - 10⁻⁶.",
      "Giới hạn khi x → +∞: nhập 10⁸; khi x → -∞: nhập -10⁸.",
    ],
    faqs: [
      {
        question: "Tại sao nhập x = 10⁻¹² đôi khi máy báo 0 dù giới hạn khác 0?",
        answer:
          "Do sai số làm tròn dấu phẩy động khi bình phương 10⁻¹² thành 10⁻²⁴. Với biểu thức có căn bậc hai, chỉ nên chọn 10⁻⁴ đến 10⁻⁶.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "doi-don-vi-do-radian-va-giai-phuong-trinh-luong-giac-lop-11",
    title: "Cách bấm máy tính đổi độ sang rađian và giải phương trình lượng giác lớp 11",
    shortTitle: "Độ ↔ Rađian & Lượng giác",
    subject: "Toán",
    grades: [11],
    modeCode: "TRIG",
    modeLabel: "Lượng giác & RAD/DEG",
    summary:
      "Hướng dẫn đổi nhanh giữa độ (°) và rađian (rad), bấm arcsin/arccos/arctan tìm nghiệm phương trình lượng giác cơ bản Toán 11 Chương 1.",
    topicTags: ["luong-giac", "radian", "phuong-trinh-luong-giac", "toan-11"],
    relatedSgkBookSlug: "toan-11-kntt",
    relatedSgkLessonSlug: "bai-4-phuong-trinh-luong-giac-co-ban",
    exampleProblem: "Tìm góc α (rad) thoả mãn sin α = √3/2 và đổi 315° sang rađian.",
    keySequence: [
      "Chuyển đơn vị góc sang RAD trên thanh công cụ huy-990 PRO.",
      "Nhấn [SHIFT] + [sin] nhập √3/2 [=] → nhận kết quả π/3.",
      "Để đổi 315° sang rađian: nhập 315 × π / 180 [=] → nhận 7π/4.",
    ],
    exampleResult: "arcsin(√3/2) = π/3; 315° = 7π/4 rad.",
    tips: [
      "Nhấn phím [° ' \"] để chuyển số thập phân độ sang dạng Độ – Phút – Giây (ví dụ 29,79° → 29°47'24\").",
    ],
    faqs: [
      {
        question: "Bấm cot(x) và arccot(m) trên máy tính như thế nào?",
        answer: "Dùng công thức cot(x) = 1 / tan(x); để tìm x từ cot(x) = m (m ≠ 0), bấm SHIFT + tan(1/m).",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-tong-cap-so-cong-cap-so-nhan-bang-sigma-lop-11",
    title: "Cách bấm máy tính tính tổng cấp số cộng, cấp số nhân bằng phím tổng Σ",
    shortTitle: "Tổng dãy số (Phím Σ)",
    subject: "Toán",
    grades: [11],
    modeCode: "SIGMA",
    modeLabel: "Tổng hữu hạn Σ",
    summary:
      "Hướng dẫn bấm phím tổng xích-ma Σ trên huy-990 PRO kiểm tra ngay tổng n số hạng đầu của cấp số cộng, cấp số nhân và dãy số bất kì Toán 11 Chương 2.",
    topicTags: ["day-so", "cap-so-cong", "cap-so-nhan", "toan-11"],
    relatedSgkBookSlug: "toan-11-kntt",
    relatedSgkLessonSlug: "bai-6-cap-so-cong",
    exampleProblem: "Tính tổng 50 số hạng đầu của cấp số cộng uₙ = 2n + 3.",
    keySequence: [
      "Nhấn [SHIFT] + [log] (hoặc phím Σ) để gọi toán tử tổng ∑_{x=□}^{□}(□).",
      "Nhập công thức số hạng tổng quát 2x + 3 vào dấu ngoặc.",
      "Nhập cận dưới x = 1, cận trên 50 → nhấn [=].",
    ],
    exampleResult: "S₅₀ = 2 700.",
    tips: [
      "Có thể dùng phím Σ để kiểm chứng nhanh mọi bài toán tính tổng Sn trong trắc nghiệm Chương 2.",
    ],
    faqs: [
      {
        question: "Nếu tổng có cận trên lớn như n = 1000 thì máy có tính được không?",
        answer:
          "Được, huy-990 PRO tính tổng đến vài nghìn số hạng chỉ trong tích tắc; với cấp số nhân có q lớn nên dùng công thức Sₙ = u₁(qⁿ - 1)/(q - 1) để tránh tràn số.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tinh-xac-suat-to-hop-chinh-hop-va-cong-thuc-bayes-lop-12",
    title: "Cách bấm máy tính tổ hợp nCr, chỉnh hợp nPr và xác suất Bayes lớp 11–12",
    shortTitle: "Tổ hợp, Chỉnh hợp & Bayes",
    subject: "Toán",
    grades: [10, 11, 12],
    modeCode: "PROB",
    modeLabel: "Tổ hợp & Xác suất",
    summary:
      "Hướng dẫn bấm nCr, nPr, giai thừa n! và lưu biến Ans/A/B trên huy-990 PRO để tính nhanh xác suất có điều kiện, xác suất toàn phần và công thức Bayes Toán 12 Chương 6.",
    topicTags: ["xac-suat", "bayes", "to-hop", "toan-12", "toan-11"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-19-cong-thuc-xac-suat-toan-phan-va-cong-thuc-bayes",
    exampleProblem: "Tính P(A|B) = (0,03 × 0,95) / (0,03 × 0,95 + 0,97 × 0,01) dưới dạng phân số tối giản.",
    keySequence: [
      "Bấm phím phân số [a/b].",
      "Nhập tử số: 0.03 × 0.95.",
      "Nhập mẫu số: 0.03 × 0.95 + 0.97 × 0.01.",
      "Nhấn [=] để ra phân số tối giản 285/382, nhấn [S⇔D] để đổi sang 0,7461.",
    ],
    exampleResult: "P(A|B) = 285/382 ≈ 0,7461 (74,61%).",
    tips: [
      "Luôn nhập trực tiếp cả biểu thức Bayes trên 1 phân số để tránh sai số làm tròn trung gian.",
    ],
    faqs: [
      {
        question: "Phím nCr và nPr dùng khi nào?",
        answer: "Dùng nCr (tổ hợp) khi chọn không kể thứ tự, dùng nPr (chỉnh hợp) khi chọn có sắp thứ tự.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "rut-gon-bieu-thuc-can-bac-hai-va-tim-x-lop-9",
    title: "Cách bấm máy tính kiểm tra rút gọn căn bậc hai & căn bậc ba lớp 9",
    shortTitle: "Kiểm tra rút gọn căn thức",
    subject: "Toán",
    grades: [9],
    modeCode: "CAS-RAD",
    modeLabel: "CAS Căn thức & Rút gọn",
    summary:
      "Hướng dẫn dùng chế độ CAS và phím CALC trên huy-990 PRO để trục căn thức ở mẫu, rút gọn biểu thức chứa căn bậc hai và kiểm tra lỗi sai dấu Toán 9 Chương 3.",
    topicTags: ["can-bac-hai", "rut-gon", "toan-9", "dai-so"],
    relatedSgkBookSlug: "toan-9-kntt",
    relatedSgkLessonSlug: "bai-7-can-bac-hai-va-can-thuc-bac-hai",
    exampleProblem: "Rút gọn biểu thức A = √(7 - 4√3) + √(7 + 4√3).",
    keySequence: [
      "Nhập trực tiếp √(7 - 4√3) + √(7 + 4√3) trên màn hình huy-990 PRO.",
      "Nhấn [=] để nhận ngay kết quả chính xác bằng 4.",
      "Với biểu thức chứa biến x, dùng phím [CALC] thay x = 2,5 vào (Đề bài - Kết quả rút gọn): nếu ra 0 là đúng.",
    ],
    exampleResult: "A = (2 - √3) + (2 + √3) = 4.",
    tips: [
      "Nhớ điều kiện √(A²) = |A|: nếu A < 0 thì √(A²) = -A.",
    ],
    faqs: [
      {
        question: "Làm sao tách căn lồng √(a ± b√c) bằng máy tính?",
        answer: "Giải phương trình bậc hai X² - aX + (b²c)/4 = 0 để tìm hai số m, n sao cho √(a ± b√c) = |√m ± √n|.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "giai-tam-giac-vuong-va-he-thuc-luong-lop-9",
    title: "Cách bấm máy tính sin, cos, tan và giải tam giác vuông lớp 9",
    shortTitle: "Tỉ số lượng giác góc nhọn",
    subject: "Toán",
    grades: [9],
    modeCode: "TRIG-9",
    modeLabel: "Tỉ số lượng giác lớp 9",
    summary:
      "Hướng dẫn chuyển máy về chế độ Độ (DEG), tính cạnh và góc nhọn trong tam giác vuông chuẩn SGK Toán 9 Kết nối tri thức Chương 4.",
    topicTags: ["luong-giac", "tam-giac-vuong", "toan-9", "hinh-hoc"],
    relatedSgkBookSlug: "toan-9-kntt",
    relatedSgkLessonSlug: "bai-11-ti-so-luong-giac-cua-goc-nhon",
    exampleProblem: "Cho tam giác ABC vuông tại A, AB = 5 cm, AC = 12 cm. Tính góc B (làm tròn đến phút).",
    keySequence: [
      "Đảm bảo máy đang ở chế độ Độ (DEG).",
      "Vì tan B = AC / AB = 12 / 5, nhấn [SHIFT] + [tan] nhập 12/5 [=].",
      "Nhấn phím [° ' \"] để đổi sang độ và phút: 67°22'48\" ≈ 67°23'.",
    ],
    exampleResult: "∠B ≈ 67°23'.",
    tips: [
      "Luôn kiểm tra biểu tượng 'D' (DEG) trên màn hình khi giải bài hình học lớp 9.",
    ],
    faqs: [
      {
        question: "Tại sao bấm sin(30) lại ra số âm -0,988?",
        answer: "Vì máy đang ở chế độ Rađian (RAD). Hãy bấm chuyển sang chế độ Độ (DEG) thì sin(30°) = 0,5.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "ve-do-thi-ham-so-2d-va-tim-giao-diem-online",
    title: "Cách vẽ đồ thị hàm số 2D, parabol, hàm lượng giác & tìm giao điểm trực quan",
    shortTitle: "Vẽ đồ thị 2D trực quan",
    subject: "Toán",
    grades: [9, 10, 11, 12],
    modeCode: "GRAPH-2D",
    modeLabel: "Đồ thị 2D",
    summary:
      "Hướng dẫn dùng chế độ Đồ thị 2D trên huy-990 PRO để vẽ đồng thời nhiều đồ thị hàm số (bậc nhất, bậc hai, bậc ba, phân thức, lượng giác) và đọc trực tiếp toạ độ giao điểm.",
    topicTags: ["do-thi", "ham-so", "parabol", "toan-9", "toan-11", "toan-12"],
    relatedSgkBookSlug: "toan-12-kntt",
    relatedSgkLessonSlug: "bai-4-khao-sat-su-bien-thien-va-ve-do-thi-cua-ham-so",
    exampleProblem: "Vẽ đồ thị y = x³ - 3x + 1 và đường thẳng y = 1 để đếm số nghiệm.",
    keySequence: [
      "Mở huy-990 PRO → chọn chế độ Đồ thị 2D.",
      "Nhập hàm f₁(x) = x^3 - 3x + 1 và hàm f₂(x) = 1.",
      "Phóng to/thu nhỏ để quan sát 3 giao điểm tại x = -√3, x = 0 và x = √3.",
    ],
    exampleResult: "Đồ thị cắt đường thẳng y = 1 tại 3 điểm phân biệt.",
    tips: [
      "Rất hữu ích khi biện luận số nghiệm phương trình f(x) = m theo tham số m.",
    ],
    faqs: [
      {
        question: "Có thể vẽ đồ thị hàm phân thức có tiệm cận đứng như y = (2x - 1)/(x - 1) không?",
        answer: "Có, công cụ Đồ thị 2D trên huy-990 PRO tự động nhận diện điểm gián đoạn và hiển thị hai nhánh đồ thị rõ ràng.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "giai-phuong-trinh-bat-phuong-trinh-mu-logarit-lop-11",
    title: "Cách bấm máy tính logarit, phương trình và bất phương trình mũ – lôgarit lớp 11",
    shortTitle: "Mũ & Lôgarit (log_a b)",
    subject: "Toán",
    grades: [11, 12],
    modeCode: "LOG-EXP",
    modeLabel: "Mũ & Lôgarit",
    summary:
      "Hướng dẫn bấm phím log_□(□), ln, eˣ và SHIFT+SOLVE trên huy-990 PRO để giải phương trình mũ – lôgarit và rút gọn biểu thức lũy thừa Toán 11 Chương 6.",
    topicTags: ["logarit", "mu", "luy-thua", "toan-11"],
    relatedSgkBookSlug: "toan-11-kntt",
    relatedSgkLessonSlug: "bai-21-phuong-trinh-bat-phuong-trinh-mu-va-logarit",
    exampleProblem: "Giải phương trình 2^(x + 1) = 10 và tìm nghiệm gần đúng.",
    keySequence: [
      "Biến đổi x + 1 = log₂(10) ⇒ x = log₂(10) - 1.",
      "Nhấn phím [log_□(□)], nhập cơ số 2 và biểu thức 10, sau đó trừ 1 [=].",
      "Nhận kết quả x ≈ 2,3219.",
    ],
    exampleResult: "x = log₂(5) ≈ 2,3219.",
    tips: [
      "Luôn kiểm tra điều kiện xác định của biểu thức trong dấu logarit (f(x) > 0) sau khi bấm SOLVE.",
    ],
    faqs: [
      {
        question: "Hàm log không ghi cơ số trên máy tính là cơ số mấy?",
        answer: "log(x) là lôgarit thập phân (cơ số 10), còn ln(x) là lôgarit tự nhiên (cơ số e ≈ 2,71828).",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "tong-hop-dao-dong-dieu-hoa-bang-so-phuc-vat-li-11",
    title: "Cách bấm máy tính tổng hợp hai dao động điều hòa bằng số phức (Vật lí 11)",
    shortTitle: "Tổng hợp dao động (Số phức)",
    subject: "Vật lí",
    grades: [11, 12],
    modeCode: "COMPLEX",
    modeLabel: "Số phức & Dao động",
    summary:
      "Hướng dẫn dùng chế độ Số phức (CMPLX) dạng lượng giác A∠φ trên huy-990 PRO để tổng hợp hai dao động điều hoà trong 3 giây cho cả Vật lí 11 và Toán 11.",
    topicTags: ["dao-dong", "so-phuc", "vat-li-11", "luong-giac", "toan-11"],
    relatedSgkBookSlug: "toan-11-kntt",
    relatedSgkLessonSlug: "bai-2-cong-thuc-luong-giac",
    exampleProblem: "Tổng hợp x₁ = 2cos(πt/3 + π/6) và x₂ = 2cos(πt/3 - π/3).",
    keySequence: [
      "Chuyển máy sang chế độ Số phức (COMPLEX) và đơn vị góc RAD.",
      "Nhập 2∠(\u03c0/6) + 2∠(-\u03c0/3).",
      "Chuyển kết quả về dạng cực r∠φ → nhận ngay 2√2 ∠(-π/12).",
    ],
    exampleResult: "Biên độ A = 2√2 cm, pha ban đầu φ = -π/12 rad.",
    tips: [
      "Phải chắc chắn cả hai dao động đều ở dạng hàm cos cùng tần số góc ω trước khi bấm.",
    ],
    faqs: [
      {
        question: "Nếu một dao động cho dạng hàm sin thì làm thế nào?",
        answer: "Đổi sin(ωt + φ) = cos(ωt + φ - π/2) rồi mới nhập vào chế độ Số phức.",
      },
    ],
    updatedAt: "2026-12-28",
  },
  {
    slug: "giai-phuong-trinh-bang-shift-solve-va-phan-tich-thua-so",
    title: "Cách dùng SHIFT + SOLVE tìm nghiệm phương trình & phân tích thừa số nguyên tố",
    shortTitle: "Tìm nghiệm SOLVE & FACT",
    subject: "Toán",
    grades: [6, 7, 8, 9, 10, 11, 12],
    modeCode: "SOLVE-FACT",
    modeLabel: "SOLVE & Phân tích thừa số",
    summary:
      "Hướng dẫn bấm SHIFT+SOLVE giải nhanh phương trình bất kì (chứa căn, phân thức, mũ) và dùng phím FACT phân tích một số nguyên ra thừa số nguyên tố.",
    topicTags: ["solve", "phuong-trinh", "thua-so-nguyen-to", "toan-9"],
    relatedSgkBookSlug: "toan-9-kntt",
    exampleProblem: "Tìm nghiệm dương của √(x + 3) + x = 3 và phân tích 360 ra thừa số nguyên tố.",
    keySequence: [
      "Nhập phương trình √(x + 3) + x = 3 (dùng dấu [=] màu đỏ ALPHA+CALC).",
      "Nhấn [SHIFT] + [SOLVE], nhập giá trị khởi tạo x = 1 → nhấn [=] ra nghiệm x = 1.",
      "Để phân tích 360: nhập 360 [=] → nhấn [SHIFT] + [FACT] → 2³ × 3² × 5.",
    ],
    exampleResult: "Nghiệm x = 1; 360 = 2³ · 3² · 5.",
    tips: [
      "Nếu phương trình có nhiều nghiệm, hãy thử thay đổi giá trị khởi tạo (ví dụ -10, 0, 10) hoặc chia biểu thức cho (x - x₁) để dò nghiệm tiếp theo.",
    ],
    faqs: [
      {
        question: "Kết quả L-R = 0 sau khi bấm SOLVE có ý nghĩa gì?",
        answer: "L-R là hiệu giữa vế trái và vế phải tại nghiệm vừa tìm được; L-R = 0 khẳng định nghiệm tìm được là chính xác.",
      },
    ],
    updatedAt: "2026-12-28",
  },
];

export function getAllCasGuides(): CasGuideItem[] {
  return CAS_GUIDES;
}

export function getCasGuideBySlug(slug: string): CasGuideItem | null {
  return CAS_GUIDES.find((g) => g.slug === slug) ?? null;
}

export function getRelatedCasGuides(
  tags: string[],
  grade?: number,
  excludeSlug?: string,
  limit = 4
): CasGuideItem[] {
  const tagSet = new Set(tags.map((t) => t.toLowerCase()));
  const scored = CAS_GUIDES.filter((g) => g.slug !== excludeSlug).map((g) => {
    let score = 0;
    for (const t of g.topicTags) {
      if (tagSet.has(t.toLowerCase())) score += 3;
    }
    if (grade && g.grades.includes(grade)) score += 2;
    return { guide: g, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.guide);
}
